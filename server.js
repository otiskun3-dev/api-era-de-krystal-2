require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API_SECRET = process.env.API_SECRET || 'mudar-esse-segredo';

app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

function readJSON(file) {
  const fp = path.join(DATA_DIR, file);
  if (!fs.existsSync(fp)) return null;
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { return null; }
}
function writeJSON(file, data) { fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2), 'utf8'); }
function getFichas() { return readJSON('fichas.json') || { fichas: {} }; }
function saveFichas(data) { writeJSON('fichas.json', data); }
function getClasses() { return readJSON('classes.json') || { classes: [] }; }
function getBestiario() { return readJSON('bestiario.json') || { criaturas: [] }; }

// ── XP TABLE ──────────────────────────────────────────────────────────────────
const XP_TABLE = [0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000,405000,460000,520000,580000,640000];
function xpForNextLevel(nivel) { return XP_TABLE[nivel] || null; }

// ── PERÍCIAS DEFINIÇÃO ────────────────────────────────────────────────────────
const PERICIAS_DEF = {
  corpo: [
    { id: 'atletismo',    nome: 'Atletismo',    cat: 'Corpo', attr: 'FOR' },
    { id: 'acrobacia',    nome: 'Acrobacia',    cat: 'Corpo', attr: 'DES' },
    { id: 'iniciativa',   nome: 'Iniciativa',   cat: 'Corpo', attr: 'DES' },
    { id: 'furtividade',  nome: 'Furtividade',  cat: 'Corpo', attr: 'DES' },
  ],
  mente: [
    { id: 'conhecimento', nome: 'Conhecimento (Ofício)', cat: 'Mente', attr: 'INT' },
    { id: 'conducao',     nome: 'Condução',     cat: 'Mente', attr: 'DES' },
    { id: 'intuicao',     nome: 'Intuição',     cat: 'Mente', attr: 'SAB' },
    { id: 'percepcao',    nome: 'Percepção',    cat: 'Mente', attr: 'SAB' },
    { id: 'sobrevivencia',nome: 'Sobrevivência',cat: 'Mente', attr: 'SAB' },
    { id: 'medicina',     nome: 'Medicina',     cat: 'Mente', attr: 'SAB' },
  ],
  fala: [
    { id: 'intimidacao',  nome: 'Intimidação',  cat: 'Fala',  attr: 'CAR' },
    { id: 'adestrar',     nome: 'Adestrar Animais', cat: 'Fala', attr: 'SAB' },
    { id: 'enganacao',    nome: 'Enganação',    cat: 'Fala',  attr: 'CAR' },
    { id: 'diplomacia',   nome: 'Diplomacia',   cat: 'Fala',  attr: 'CAR' },
  ]
};
const TODAS_PERICIAS = [...PERICIAS_DEF.corpo, ...PERICIAS_DEF.mente, ...PERICIAS_DEF.fala];

function pericias_zeradas() {
  const p = {};
  TODAS_PERICIAS.forEach(x => p[x.id] = 0);
  return p;
}

// ── CALC ──────────────────────────────────────────────────────────────────────
function calcHP(classeData, atributos) {
  const conMod = Math.floor(((atributos.CON || 10) - 10) / 2);
  return (classeData.hp_base || 0) + conMod * (classeData.tipo === 'corpo-a-corpo' ? 6 : 3);
}
function calcMP(classeData, atributos) {
  const intMod = Math.floor(((atributos.INT || 10) - 10) / 2);
  const sabMod = Math.floor(((atributos.SAB || 10) - 10) / 2);
  const bonus = (classeData.tipo === 'distancia' || classeData.tipo === 'suporte') ? Math.max(intMod, sabMod) * 12 : Math.max(intMod, sabMod) * 6;
  return (classeData.mp_base || 0) + bonus;
}
function calcCA(atributos, bonus_ca = 0) {
  const desMod = Math.floor(((atributos.DES || 10) - 10) / 2);
  return 10 + desMod + bonus_ca;
}

function authRequired(req, res, next) {
  if (req.headers['x-api-secret'] !== API_SECRET) return res.status(401).json({ error: 'Não autorizado' });
  next();
}

// ── ROUTES ────────────────────────────────────────────────────────────────────
app.get('/', (req, res) => res.json({ status: 'ok', service: 'RPG API v2' }));

// Definição das perícias (para o front)
app.get('/api/pericias', (req, res) => res.json({ pericias: PERICIAS_DEF, todas: TODAS_PERICIAS }));

app.get('/api/classes', (req, res) => {
  const data = getClasses();
  res.json({ classes: data.classes.map(c => ({ id: c.id, nome: c.nome, descricao: c.descricao, tipo: c.tipo, atributo_primario: c.atributo_primario, atributo_secundario: c.atributo_secundario, hp_base: c.hp_base, mp_base: c.mp_base, subclasses: c.subclasses?.map(s => ({ id: s.id, nome: s.nome, descricao: s.descricao })) || [] })) });
});
app.get('/api/classes/:id', (req, res) => {
  const c = getClasses().classes.find(c => c.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Classe não encontrada' });
  res.json({ classe: c });
});
app.get('/api/classes/:id/nivel/:nivel', (req, res) => {
  const c = getClasses().classes.find(c => c.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Classe não encontrada' });
  const n = c.niveis?.find(n => n.nivel === parseInt(req.params.nivel));
  if (!n) return res.status(404).json({ error: 'Nível não encontrado' });
  res.json({ nivel: n, classe: { id: c.id, nome: c.nome } });
});

app.get('/api/bestiario', (req, res) => res.json(getBestiario()));
app.get('/api/bestiario/:nome', (req, res) => {
  const nome = decodeURIComponent(req.params.nome).toLowerCase();
  const c = getBestiario().criaturas.find(c => c.nome.toLowerCase().includes(nome) || c.id?.toLowerCase().includes(nome));
  if (!c) return res.status(404).json({ error: 'Criatura não encontrada' });
  res.json({ criatura: c });
});

// GET ficha
app.get('/api/ficha/:discordId', (req, res) => {
  const f = getFichas().fichas[req.params.discordId];
  if (!f) return res.status(404).json({ error: 'Ficha não encontrada' });
  res.json({ personagem: f });
});

// POST criar ficha
app.post('/api/ficha', (req, res) => {
  const { discord_id, personagem } = req.body;
  if (!discord_id || !personagem) return res.status(400).json({ error: 'discord_id e personagem são obrigatórios' });
  for (const f of ['nome', 'classe_id', 'atributos']) {
    if (!personagem[f]) return res.status(400).json({ error: `Campo obrigatório: ${f}` });
  }
  const classesData = getClasses();
  const cls = classesData.classes.find(c => c.id === personagem.classe_id);
  if (!cls) return res.status(400).json({ error: 'Classe inválida' });

  // Validar atributos: 12 pontos, máx 3 por atributo
  const attrs = personagem.atributos;
  const gastos = Object.values(attrs).reduce((a, v) => a + Math.max(0, (v || 10) - 10), 0);
  const maxAttr = Math.max(...Object.values(attrs).map(v => (v || 10) - 10));
  if (gastos > 12) return res.status(400).json({ error: `Atributos excedem 12 pontos (usou ${gastos})` });
  if (maxAttr > 3) return res.status(400).json({ error: 'Máximo de 3 pontos por atributo na criação' });

  // Validar perícias: 16 pontos, máx 5 por perícia
  const pericias = personagem.pericias || pericias_zeradas();
  const pGastos = Object.values(pericias).reduce((a, v) => a + (v || 0), 0);
  const maxPericia = Math.max(...Object.values(pericias).map(v => v || 0));
  if (pGastos > 16) return res.status(400).json({ error: `Perícias excedem 16 pontos (usou ${pGastos})` });
  if (maxPericia > 5) return res.status(400).json({ error: 'Máximo de 5 pontos por perícia na criação' });

  const hp_max = calcHP(cls, attrs);
  const mp_max = calcMP(cls, attrs);
  const ca = calcCA(attrs);

  const data = getFichas();
  data.fichas[discord_id] = {
    discord_id,
    nome: personagem.nome,
    idade: personagem.idade || '',
    altura: personagem.altura || '',
    origem: personagem.origem || '',
    classe_id: personagem.classe_id,
    classe_nome: cls.nome,
    subclasse_id: null,
    subclasse_nome: null,
    nivel: 1,
    xp: 0,
    atributos: { FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10, ...attrs },
    pericias: { ...pericias_zeradas(), ...pericias },
    hp_max, hp_atual: hp_max,
    mp_max, mp_atual: mp_max,
    ca,
    deslocamento: personagem.deslocamento || 6,
    background: personagem.background || '',
    habilidades_aprendidas: [],
    habilidades_opcionais_iniciais: personagem.habilidades_opcionais || [],
    inventario: cls.itens_iniciais || [],
    moedas: 0,
    pontos_atributo_pendentes: 0,
    pontos_pericia_pendentes: 0,
    criado_em: new Date().toISOString(),
    atualizado_em: new Date().toISOString(),
  };
  saveFichas(data);
  res.json({ success: true, message: 'Ficha criada!', personagem: data.fichas[discord_id] });
});

// PATCH editar
app.patch('/api/ficha/:discordId/editar', (req, res) => {
  const data = getFichas();
  const f = data.fichas[req.params.discordId];
  if (!f) return res.status(404).json({ error: 'Ficha não encontrada' });

  for (const campo of ['nome', 'background', 'deslocamento', 'idade', 'altura', 'origem', 'moedas']) {
    if (req.body[campo] !== undefined) f[campo] = req.body[campo];
  }
  if (req.body.atributos) {
    Object.assign(f.atributos, req.body.atributos);
    const cls = getClasses().classes.find(c => c.id === f.classe_id);
    if (cls) {
      const nh = calcHP(cls, f.atributos); const nm = calcMP(cls, f.atributos);
      f.hp_atual = Math.min(f.hp_atual + (nh - f.hp_max), nh);
      f.hp_max = nh; f.mp_max = nm;
      f.mp_atual = Math.min(f.mp_atual, nm);
      f.ca = calcCA(f.atributos);
    }
  }
  if (req.body.pericias) Object.assign(f.pericias, req.body.pericias);

  f.atualizado_em = new Date().toISOString();
  saveFichas(data);
  res.json({ success: true, personagem: f });
});

// PATCH HP/MP
app.patch('/api/ficha/:discordId/hp', (req, res) => {
  const data = getFichas();
  const f = data.fichas[req.params.discordId];
  if (!f) return res.status(404).json({ error: 'Ficha não encontrada' });
  if (req.body.hp_atual !== undefined) f.hp_atual = Math.max(0, Math.min(req.body.hp_atual, f.hp_max));
  if (req.body.mp_atual !== undefined) f.mp_atual = Math.max(0, Math.min(req.body.mp_atual, f.mp_max));
  f.atualizado_em = new Date().toISOString();
  saveFichas(data);
  res.json({ success: true, hp_atual: f.hp_atual, mp_atual: f.mp_atual });
});

// POST XP
app.post('/api/ficha/:discordId/xp', (req, res) => {
  const data = getFichas();
  const f = data.fichas[req.params.discordId];
  if (!f) return res.status(404).json({ error: 'Ficha não encontrada' });
  f.xp = (f.xp || 0) + parseInt(req.body.quantidade || 0);
  const xpProx = xpForNextLevel(f.nivel);
  f.atualizado_em = new Date().toISOString();
  saveFichas(data);
  res.json({ success: true, xp: f.xp, nivel: f.nivel, pode_subir_nivel: xpProx !== null && f.xp >= xpProx && f.nivel < 25 });
});

// GET levelup info
app.get('/api/ficha/:discordId/levelup', (req, res) => {
  const f = getFichas().fichas[req.params.discordId];
  if (!f) return res.status(404).json({ error: 'Ficha não encontrada' });
  const proximoNivel = f.nivel + 1;
  if (proximoNivel > 25) return res.status(400).json({ error: 'Nível máximo atingido' });
  const xpNec = xpForNextLevel(f.nivel);
  if (xpNec !== null && f.xp < xpNec) return res.status(400).json({ error: `XP insuficiente. Necessário: ${xpNec}` });
  const cls = getClasses().classes.find(c => c.id === f.classe_id);
  if (!cls) return res.status(400).json({ error: 'Classe inválida' });
  const nivelData = cls.niveis?.find(n => n.nivel === proximoNivel);

  // Nível ímpar = 2 pontos de atributo; par = 2 pontos de perícia
  const tipo_pontos = proximoNivel % 2 !== 0 ? 'atributo' : 'pericia';
  const qtd_pontos = 2;

  const habs = (nivelData?.habilidades || []).filter(h => !h.requisito || f.habilidades_aprendidas.some(a => a.id === h.requisito));
  const desbloqueia_subclasse = proximoNivel === 6 && !f.subclasse_id;

  res.json({
    nivel_atual: f.nivel, proximo_nivel: proximoNivel,
    escolhas: nivelData?.escolhas || 1,
    bonus_atributos: nivelData?.bonus_atributos || null,
    habilidades_disponiveis: habs,
    desbloqueia_subclasse,
    subclasses_disponiveis: desbloqueia_subclasse ? cls.subclasses || [] : null,
    tipo_pontos, qtd_pontos,
    pericias_def: TODAS_PERICIAS,
    personagem: { nome: f.nome, classe: f.classe_nome }
  });
});

// POST levelup confirmar
app.post('/api/ficha/:discordId/levelup', (req, res) => {
  const data = getFichas();
  const f = data.fichas[req.params.discordId];
  if (!f) return res.status(404).json({ error: 'Ficha não encontrada' });
  const proxNivel = f.nivel + 1;
  if (proxNivel > 25) return res.status(400).json({ error: 'Nível máximo' });
  const cls = getClasses().classes.find(c => c.id === f.classe_id);
  const nivelData = cls?.niveis?.find(n => n.nivel === proxNivel);
  const { habilidades_escolhidas = [], subclasse_id, pontos_atributo, pontos_pericia } = req.body;

  // Habilidades
  const maxE = nivelData?.escolhas || 1;
  if (habilidades_escolhidas.length > maxE) return res.status(400).json({ error: `Máximo ${maxE} habilidades` });
  for (const habId of habilidades_escolhidas) {
    const hab = nivelData?.habilidades?.find(h => h.id === habId);
    if (!hab) return res.status(400).json({ error: `Habilidade inválida: ${habId}` });
    if (!f.habilidades_aprendidas.some(h => h.id === habId)) f.habilidades_aprendidas.push({ ...hab, nivel_aprendido: proxNivel });
  }

  // Bônus automáticos
  if (nivelData?.bonus_atributos) {
    const b = nivelData.bonus_atributos;
    if (b.HP) { f.hp_max += b.HP; f.hp_atual += b.HP; }
    if (b.MP) { f.mp_max += b.MP; f.mp_atual += b.MP; }
    ['FOR','DES','CON','INT','SAB','CAR'].forEach(a => { if (b[a]) f.atributos[a] = (f.atributos[a] || 10) + b[a]; });
  }

  // Pontos de nível ímpar = atributos (2 pts)
  if (proxNivel % 2 !== 0 && pontos_atributo) {
    const gastos = Object.values(pontos_atributo).reduce((s, v) => s + v, 0);
    if (gastos > 2) return res.status(400).json({ error: 'Máximo 2 pontos de atributo' });
    Object.entries(pontos_atributo).forEach(([k, v]) => { if (f.atributos[k] !== undefined) f.atributos[k] += v; });
    // Recalcular HP/MP/CA
    if (cls) { f.hp_max = calcHP(cls, f.atributos); f.hp_atual = Math.min(f.hp_atual, f.hp_max); f.mp_max = calcMP(cls, f.atributos); f.ca = calcCA(f.atributos); }
  }

  // Pontos de nível par = perícias (2 pts)
  if (proxNivel % 2 === 0 && pontos_pericia) {
    const gastos = Object.values(pontos_pericia).reduce((s, v) => s + v, 0);
    if (gastos > 2) return res.status(400).json({ error: 'Máximo 2 pontos de perícia' });
    Object.entries(pontos_pericia).forEach(([k, v]) => { if (f.pericias[k] !== undefined) f.pericias[k] += v; });
  }

  // Subclasse no nível 6
  if (proxNivel === 6 && subclasse_id && !f.subclasse_id) {
    const sub = cls?.subclasses?.find(s => s.id === subclasse_id);
    if (!sub) return res.status(400).json({ error: 'Subclasse inválida' });
    f.subclasse_id = subclasse_id; f.subclasse_nome = sub.nome;
  }

  // HP/MP por nível
  f.hp_max += cls?.tipo === 'corpo-a-corpo' ? 8 : 4;
  f.hp_atual += cls?.tipo === 'corpo-a-corpo' ? 8 : 4;
  f.mp_max += cls?.mp_por_nivel || 0;
  f.mp_atual += cls?.mp_por_nivel || 0;

  f.nivel = proxNivel;
  f.atualizado_em = new Date().toISOString();
  saveFichas(data);
  res.json({ success: true, nivel: f.nivel, personagem: f, subclasse: f.subclasse_nome });
});

// GET habilidades
app.get('/api/ficha/:discordId/habilidades', (req, res) => {
  const f = getFichas().fichas[req.params.discordId];
  if (!f) return res.status(404).json({ error: 'Ficha não encontrada' });
  const cls = getClasses().classes.find(c => c.id === f.classe_id);
  const subHabs = () => {
    if (!f.subclasse_id || !cls) return [];
    const sub = cls.subclasses?.find(s => s.id === f.subclasse_id);
    return (sub?.habilidades_exclusivas || []).filter(h => h.nivel <= f.nivel);
  };
  res.json({
    habilidades_iniciais: cls?.habilidades_iniciais || [],
    habilidades_opcionais: (cls?.habilidades_opcionais_iniciais || []).filter(h => f.habilidades_opcionais_iniciais?.includes(h.id)),
    habilidades_aprendidas: f.habilidades_aprendidas || [],
    subclasse_habilidades: subHabs()
  });
});

app.delete('/api/ficha/:discordId', authRequired, (req, res) => {
  const data = getFichas();
  if (!data.fichas[req.params.discordId]) return res.status(404).json({ error: 'Ficha não encontrada' });
  delete data.fichas[req.params.discordId];
  saveFichas(data);
  res.json({ success: true });
});

app.get('/api/fichas', authRequired, (req, res) => {
  const data = getFichas();
  res.json({ total: Object.keys(data.fichas).length, fichas: data.fichas });
});

app.listen(PORT, () => console.log(`✅ RPG API v2 na porta ${PORT}`));
