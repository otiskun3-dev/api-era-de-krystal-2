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

// ─── DATA LAYER (JSON files) ─────────────────────────────────────────────────

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

function readJSON(file) {
  const fp = path.join(DATA_DIR, file);
  if (!fs.existsSync(fp)) return null;
  return JSON.parse(fs.readFileSync(fp, 'utf8'));
}

function writeJSON(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2), 'utf8');
}

// Seed default data if not exists
function seedDefaults() {
  if (!fs.existsSync(path.join(DATA_DIR, 'classes.json'))) {
    writeJSON('classes.json', {
      classes: [
        {
          id: 'guerreiro',
          nome: 'Guerreiro',
          descricao_curta: 'Mestre das armas e combate físico',
          descricao: 'O Guerreiro é especialista em combate corpo-a-corpo e à distância. Usa armaduras pesadas e domina uma vasta gama de armas.',
          atributo_primario: 'FOR',
          hp_base: 12,
          subclasses: [
            { id: 'campeao', nome: 'Campeão', descricao: 'Especialista em golpes críticos devastadores.' },
            { id: 'cavaleiro', nome: 'Cavaleiro de Batalha', descricao: 'Combina magia arcana com habilidade marcial.' },
          ],
          habilidades: [
            { nivel: 1, nome: 'Estilo de Combate', descricao: 'Escolha uma especialização de combate.' },
            { nivel: 2, nome: 'Surto de Ação', descricao: 'Realiza uma ação adicional no turno.' },
            { nivel: 5, nome: 'Ataque Extra', descricao: 'Ataca duas vezes por ação.' },
          ],
        },
        {
          id: 'mago',
          nome: 'Mago',
          descricao_curta: 'Conjurador de magias arcanas poderosas',
          descricao: 'O Mago estuda os segredos da magia arcana há anos. Possui um grimório repleto de feitiços.',
          atributo_primario: 'INT',
          hp_base: 6,
          subclasses: [
            { id: 'evocador', nome: 'Evocador', descricao: 'Especializado em magias de dano elementar.' },
            { id: 'necromante', nome: 'Necromante', descricao: 'Controla as forças da vida e da morte.' },
          ],
          habilidades: [
            { nivel: 1, nome: 'Conjuração Arcana', descricao: 'Lança magias do grimório.' },
            { nivel: 2, nome: 'Recuperação Arcana', descricao: 'Recupera espaços de magia durante descanso.' },
            { nivel: 6, nome: 'Magia do Grimório', descricao: 'Aprende magias de outras escolas.' },
          ],
        },
        {
          id: 'ladino',
          nome: 'Ladino',
          descricao_curta: 'Especialista em furtividade e ataques precisos',
          descricao: 'O Ladino confia em habilidade e astúcia. É mestre em furtividade, disfarce e ataques surpresa.',
          atributo_primario: 'DES',
          hp_base: 8,
          subclasses: [
            { id: 'assassino', nome: 'Assassino', descricao: 'Mata com eficiência antes de ser visto.' },
            { id: 'trapaceiro', nome: 'Trapaceiro Arcano', descricao: 'Combina magia com ardil.' },
          ],
          habilidades: [
            { nivel: 1, nome: 'Ataque Furtivo', descricao: 'Causa dano extra contra inimigos desprevenidos.' },
            { nivel: 2, nome: 'Ação Ardilosa', descricao: 'Usa ação bônus para esquivar ou desengajar.' },
            { nivel: 5, nome: 'Incapacitar', descricao: 'Atordoa inimigos com golpe preciso.' },
          ],
        },
        {
          id: 'clerigo',
          nome: 'Clérigo',
          descricao_curta: 'Servo divino com poderes de cura e proteção',
          descricao: 'O Clérigo canaliza poder divino para curar aliados, afastar mortos-vivos e enfrentar o mal.',
          atributo_primario: 'SAB',
          hp_base: 8,
          subclasses: [
            { id: 'vida', nome: 'Domínio da Vida', descricao: 'Mestre da cura e restauração.' },
            { id: 'guerra', nome: 'Domínio da Guerra', descricao: 'Guerreiro sagrado em nome de seu deus.' },
          ],
          habilidades: [
            { nivel: 1, nome: 'Canalizar Divindade', descricao: 'Usa o poder divino para efeitos especiais.' },
            { nivel: 2, nome: 'Afastar Mortos-vivos', descricao: 'Expulsa criaturas não-mortas.' },
            { nivel: 5, nome: 'Destruir Mortos-vivos', descricao: 'Destrói mortos-vivos fracos automaticamente.' },
          ],
        },
      ],
    });
  }

  if (!fs.existsSync(path.join(DATA_DIR, 'bestiario.json'))) {
    writeJSON('bestiario.json', {
      criaturas: [
        { id: 'goblin', nome: 'Goblin', tipo: 'Humanoide', hp: 7, defesa: 13, ataque: '+4', dano: '1d6+2 cortante', nivel_perigo: '1/4', descricao: 'Pequenos humanoídes traiçoeiros que vivem em tribos.' },
        { id: 'lobo', nome: 'Lobo', tipo: 'Besta', hp: 11, defesa: 13, ataque: '+4', dano: '2d4+2 perfurante', nivel_perigo: '1/4', descricao: 'Lobo selvagem de grande porte. Ataca em matilha.' },
        { id: 'ogro', nome: 'Ogro', tipo: 'Gigante', hp: 59, defesa: 11, ataque: '+6', dano: '2d8+4 esmagamento', nivel_perigo: '2', descricao: 'Gigante bruto e estúpido, mas devastador no combate.' },
        { id: 'dragon', nome: 'Dragão Jovem', tipo: 'Dragão', hp: 178, defesa: 18, ataque: '+10', dano: '2d10+6 + sopro de fogo 12d6', nivel_perigo: '10', descricao: 'Dragão em plena força, dominador de territórios.' },
        { id: 'esqueleto', nome: 'Esqueleto', tipo: 'Morto-vivo', hp: 13, defesa: 13, ataque: '+4', dano: '1d6+2 perfurante', nivel_perigo: '1/4', descricao: 'Ossos animados por magia necromântica.' },
      ],
    });
  }

  if (!fs.existsSync(path.join(DATA_DIR, 'fichas.json'))) {
    writeJSON('fichas.json', { fichas: {} });
  }
}

seedDefaults();

// ─── AUTH MIDDLEWARE ─────────────────────────────────────────────────────────

function authRequired(req, res, next) {
  const secret = req.headers['x-api-secret'];
  if (secret !== API_SECRET) {
    return res.status(401).json({ error: 'Não autorizado' });
  }
  next();
}

// ─── ROUTES ──────────────────────────────────────────────────────────────────

// Healthcheck
app.get('/', (req, res) => res.json({ status: 'ok', service: 'RPG API' }));

// GET /api/classes
app.get('/api/classes', (req, res) => {
  const data = readJSON('classes.json');
  res.json(data);
});

// GET /api/classes/:id
app.get('/api/classes/:id', (req, res) => {
  const data = readJSON('classes.json');
  const cls = data.classes.find(c => c.id === req.params.id);
  if (!cls) return res.status(404).json({ error: 'Classe não encontrada' });
  res.json({ classe: cls });
});

// GET /api/bestiario
app.get('/api/bestiario', (req, res) => {
  const data = readJSON('bestiario.json');
  res.json(data);
});

// GET /api/bestiario/:nome
app.get('/api/bestiario/:nome', (req, res) => {
  const data = readJSON('bestiario.json');
  const nome = decodeURIComponent(req.params.nome).toLowerCase();
  const criatura = data.criaturas.find(c =>
    c.nome.toLowerCase().includes(nome) || c.id.toLowerCase().includes(nome)
  );
  if (!criatura) return res.status(404).json({ error: 'Criatura não encontrada' });
  res.json({ criatura });
});

// GET /api/ficha/:discordId
app.get('/api/ficha/:discordId', (req, res) => {
  const data = readJSON('fichas.json');
  const ficha = data.fichas[req.params.discordId];
  if (!ficha) return res.status(404).json({ error: 'Ficha não encontrada' });
  res.json({ personagem: ficha });
});

// POST /api/ficha — criar/atualizar ficha (chamado pelo site)
app.post('/api/ficha', (req, res) => {
  const { discord_id, personagem } = req.body;

  if (!discord_id || !personagem) {
    return res.status(400).json({ error: 'discord_id e personagem são obrigatórios' });
  }

  const required = ['nome', 'classe', 'atributos'];
  for (const field of required) {
    if (!personagem[field]) {
      return res.status(400).json({ error: `Campo obrigatório: ${field}` });
    }
  }

  const data = readJSON('fichas.json');
  data.fichas[discord_id] = {
    ...personagem,
    discord_id,
    atualizado_em: new Date().toISOString(),
  };
  writeJSON('fichas.json', data);

  res.json({ success: true, message: 'Ficha salva com sucesso!' });
});

// DELETE /api/ficha/:discordId (protegido)
app.delete('/api/ficha/:discordId', authRequired, (req, res) => {
  const data = readJSON('fichas.json');
  if (!data.fichas[req.params.discordId]) {
    return res.status(404).json({ error: 'Ficha não encontrada' });
  }
  delete data.fichas[req.params.discordId];
  writeJSON('fichas.json', data);
  res.json({ success: true });
});

// GET /api/fichas (admin - protegido)
app.get('/api/fichas', authRequired, (req, res) => {
  const data = readJSON('fichas.json');
  res.json({ total: Object.keys(data.fichas).length, fichas: data.fichas });
});

// ─── START ───────────────────────────────────────────────────────────────────

app.listen(PORT, () => console.log(`✅ API rodando na porta ${PORT}`));
