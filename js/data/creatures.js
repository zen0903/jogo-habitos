// CRIATURAS DIVINAS (nome provisório da categoria)
// Todas as criaturas abaixo são PROVISÓRIAS, feitas para o autor ajustar,
// renomear e redesenhar. O campo `modelo` descreve a forma 3D provisória.
//
// Ranques: 0 comum, 1 rara, 2 mítica, 3 lendária.
// Lore provisória: comuns e raras vivem em bandos; míticas são poucas;
// cada lendária é única no mundo.

export const RANKS = [
  { id: 'comum',    nome: 'Comum',    cor: '#9aa5b1', estrelas: 1 },
  { id: 'rara',     nome: 'Rara',     cor: '#4fa3e0', estrelas: 2 },
  { id: 'mitica',   nome: 'Mítica',   cor: '#b06be0', estrelas: 3 },
  { id: 'lendaria', nome: 'Lendária', cor: '#f0b52b', estrelas: 4 },
];

// Os seis valores que uma criatura procura num parceiro.
export const VALORES = {
  coragem:     'Coragem',
  sabedoria:   'Sabedoria',
  lealdade:    'Lealdade',
  curiosidade: 'Curiosidade',
  gentileza:   'Gentileza',
  ambicao:     'Ambição',
};

// Formatos de alcance dos golpes (usados no tabuleiro):
// 'adj'    casas vizinhas (cima, baixo, lados)
// 'linha2' até 2 casas em linha reta
// 'linha3' até 3 casas em linha reta
// 'diag'   casas vizinhas, incluindo diagonais
// 'dist2'  qualquer casa a exatamente 2 de distância
// 'cruz'   alvo vizinho + área em cruz ao redor do alvo
// 'self'   o próprio usuário (cura/reforço)

export const CREATURES = {
  // ───────── LENDÁRIAS ─────────
  zefirante: {
    nome: 'Zefirante', rank: 3, tipos: ['vento', 'luz'],
    descricao: 'Cervo celeste de chifres em forma de asas. Por tradição, responde aos herdeiros do trono Aeris.',
    natureza: 'Altiva', valores: ['coragem', 'ambicao', 'lealdade'],
    stats: { pv: 92, atq: 78, def: 70, mag: 95, res: 80, vel: 96, mov: 4 },
    golpes: ['vendaval', 'lanca_de_luz', 'corrente_ascendente', 'investida'],
    modelo: { forma: 'quad', cor1: '#f4f7ff', cor2: '#cfe6ff', cor3: '#ffd84a', tam: 1.35, chifres: 'asas', crina: true, cauda: 'pluma', brilho: '#bfe4ff' },
  },
  umbrelis: {
    nome: 'Umbrelis', rank: 3, tipos: ['sombra'],
    descricao: 'Lince coroado com asas de mariposa e constelações rúnicas na pelagem. Ninguém registra uma aparição sua em cerimônias há séculos. É a única criatura de Sombra conhecida.',
    natureza: 'Silenciosa', valores: ['sabedoria', 'curiosidade', 'gentileza'],
    stats: { pv: 86, atq: 70, def: 68, mag: 104, res: 92, vel: 90, mov: 4 },
    golpes: ['runa_vinculante', 'veu_da_noite', 'garra_umbral', 'olhar_sereno'],
    modelo: { forma: 'felino', cor1: '#1d1830', cor2: '#3a2d63', cor3: '#e05cc8', tam: 1.25, orelhas: 'tufo', asas: 'mariposa', cauda: 'longa', coroa: true, brilho: '#e05cc8' },
  },
  hidrovante: {
    nome: 'Hidrovante', rank: 3, tipos: ['agua'],
    descricao: 'Serpente-cavalo das marés, de crina feita de espuma. Parceira de Erick Teonis, do trono Hidrus.',
    natureza: 'Tempestuosa', valores: ['lealdade', 'coragem', 'gentileza'],
    stats: { pv: 100, atq: 88, def: 82, mag: 86, res: 76, vel: 80, mov: 4 },
    golpes: ['mare_alta', 'jato', 'investida', 'nevoa'],
    modelo: { forma: 'serpente', cor1: '#2f7fe0', cor2: '#bfe8ff', cor3: '#ffffff', tam: 1.4, crina: true, brilho: '#7fd0ff' },
  },

  // ───────── MÍTICAS ─────────
  solarion: {
    nome: 'Solárion', rank: 2, tipos: ['luz', 'fogo'],
    descricao: 'Filhote de leão solar com juba de raios. Parceiro de Benjamin Sólen, da linhagem de Apolo.',
    natureza: 'Radiante', valores: ['gentileza', 'coragem', 'sabedoria'],
    stats: { pv: 84, atq: 82, def: 66, mag: 88, res: 70, vel: 78, mov: 4 },
    golpes: ['raio_solar', 'brasa', 'investida', 'canto_de_aurora'],
    modelo: { forma: 'felino', cor1: '#ffbe3b', cor2: '#fff1b8', cor3: '#ff7a3d', tam: 1.05, juba: true, cauda: 'tufo', brilho: '#ffd84a' },
  },
  brumacervo: {
    nome: 'Brumacervo', rank: 2, tipos: ['grama', 'vento'],
    descricao: 'Corça das névoas do norte, vista perto de Celthos. Musgo e flores brotam por onde passa.',
    natureza: 'Tímida', valores: ['gentileza', 'curiosidade', 'sabedoria'],
    stats: { pv: 80, atq: 60, def: 70, mag: 86, res: 88, vel: 84, mov: 4 },
    golpes: ['esporos', 'vendaval', 'raizes', 'olhar_sereno'],
    modelo: { forma: 'quad', cor1: '#9ccf8a', cor2: '#e8f5d8', cor3: '#f7a8c8', tam: 1.1, chifres: 'galhos', cauda: 'curta', brilho: '#d8ffd0' },
  },
  escamorra: {
    nome: 'Escamorra', rank: 2, tipos: ['terra', 'fogo'],
    descricao: 'Draco-tartaruga de casco vulcânico. Lembra as lendas dos seis dragões das planícies do centro.',
    natureza: 'Teimosa', valores: ['coragem', 'lealdade', 'ambicao'],
    stats: { pv: 104, atq: 90, def: 100, mag: 60, res: 70, vel: 46, mov: 3 },
    golpes: ['investida', 'tremor', 'brasa', 'casco'],
    modelo: { forma: 'quad', cor1: '#6b4a3a', cor2: '#2d2420', cor3: '#ff7a3d', tam: 1.2, casco: true, cauda: 'curta', brilho: '#ff9a5d' },
  },

  // ───────── RARAS ─────────
  corvelio: {
    nome: 'Corvélio', rank: 1, tipos: ['vento'],
    descricao: 'Corvo de penas acetinadas, astuto e orgulhoso. Parceiro de Rory Glyphon.',
    natureza: 'Ardilosa', valores: ['ambicao', 'coragem', 'curiosidade'],
    stats: { pv: 66, atq: 74, def: 54, mag: 64, res: 56, vel: 92, mov: 5 },
    golpes: ['bico_agudo', 'vendaval', 'corrente_ascendente', 'investida'],
    modelo: { forma: 'ave', cor1: '#23202e', cor2: '#4a3f6b', cor3: '#ffcf4a', tam: 0.9, crista: true, brilho: null },
  },
  lontrina: {
    nome: 'Lontrina', rank: 1, tipos: ['agua'],
    descricao: 'Lontra brincalhona que guarda pedras brilhantes. Vive nos canais de Acquária.',
    natureza: 'Brincalhona', valores: ['curiosidade', 'gentileza', 'lealdade'],
    stats: { pv: 70, atq: 66, def: 60, mag: 66, res: 62, vel: 80, mov: 4 },
    golpes: ['jato', 'investida', 'nevoa', 'mare_alta'],
    modelo: { forma: 'quad', cor1: '#8a5a3c', cor2: '#e8cfb0', cor3: '#3f8cff', tam: 0.75, orelhas: 'redonda', cauda: 'longa', brilho: null },
  },
  luminea: {
    nome: 'Lumínea', rank: 1, tipos: ['luz', 'vento'],
    descricao: 'Mariposa de luz que dança nas noites de primavera dos jardins de Etérea.',
    natureza: 'Sonhadora', valores: ['gentileza', 'sabedoria', 'curiosidade'],
    stats: { pv: 58, atq: 40, def: 50, mag: 84, res: 76, vel: 82, mov: 5 },
    golpes: ['lanca_de_luz', 'canto_de_aurora', 'vendaval', 'olhar_sereno'],
    modelo: { forma: 'bolinha', cor1: '#fff4c2', cor2: '#ffd84a', cor3: '#ffffff', tam: 0.65, asas: 'mariposa', antenas: true, brilho: '#fff1a0' },
  },

  peconhela: {
    nome: 'Peçonhela', rank: 1, tipos: ['venenoso'],
    descricao: 'Pequena serpente-flor de pétalas violeta. O perfume é doce; a picada, nem tanto.',
    natureza: 'Desconfiada', valores: ['sabedoria', 'ambicao', 'lealdade'],
    stats: { pv: 64, atq: 62, def: 58, mag: 76, res: 66, vel: 72, mov: 4 },
    golpes: ['toxina', 'presa_toxica', 'raizes', 'investida'],
    modelo: { forma: 'serpente', cor1: '#9a5ad0', cor2: '#e8c8f0', cor3: '#ff8ac8', tam: 0.8, crina: true, brilho: null },
  },

  // ───────── COMUNS ─────────
  faiscolo: {
    nome: 'Faíscolo', rank: 0, tipos: ['eletrico'],
    descricao: 'Esquilo de pelo arrepiado que acumula eletricidade nas tempestades de verão.',
    natureza: 'Agitada', valores: ['curiosidade', 'coragem', 'ambicao'],
    stats: { pv: 56, atq: 60, def: 46, mag: 68, res: 50, vel: 84, mov: 5 },
    golpes: ['faisca', 'choque', 'investida', 'corrente_ascendente'],
    modelo: { forma: 'bolinha', cor1: '#ffd23a', cor2: '#fff3c0', cor3: '#3a2a4a', tam: 0.55, orelhas: true, raio: true, brilho: null },
  },
  zumbrilho: {
    nome: 'Zumbrilho', rank: 0, tipos: ['inseto'],
    descricao: 'Besourinho de asas transparentes que zumbe uma melodia diferente para cada pessoa.',
    natureza: 'Curiosa', valores: ['curiosidade', 'gentileza', 'lealdade'],
    stats: { pv: 58, atq: 62, def: 60, mag: 48, res: 52, vel: 70, mov: 4 },
    golpes: ['ferrao', 'enxame', 'investida', 'casco'],
    modelo: { forma: 'bolinha', cor1: '#6fae3a', cor2: '#d8f0a0', cor3: '#c8e8ff', tam: 0.5, asas: 'inseto', antenas: true, listras: true, brilho: null },
  },
  musgalho: {
    nome: 'Musgalho', rank: 0, tipos: ['grama'],
    descricao: 'Ouriço de musgo que dorme nos canteiros. Dizem que quem o encontra terá boa colheita.',
    natureza: 'Preguiçosa', valores: ['gentileza', 'lealdade', 'sabedoria'],
    stats: { pv: 64, atq: 52, def: 66, mag: 56, res: 60, vel: 44, mov: 3 },
    golpes: ['raizes', 'esporos', 'investida', 'casco'],
    modelo: { forma: 'bolinha', cor1: '#5cad5c', cor2: '#c9e8a8', cor3: '#ff8fb0', tam: 0.6, espinhos: true, brilho: null },
  },
  pedrisco: {
    nome: 'Pedrisco', rank: 0, tipos: ['terra'],
    descricao: 'Besouro de casco de pedra. Trabalhador e teimoso.',
    natureza: 'Firme', valores: ['lealdade', 'coragem', 'ambicao'],
    stats: { pv: 70, atq: 64, def: 76, mag: 36, res: 50, vel: 40, mov: 3 },
    golpes: ['investida', 'tremor', 'casco', 'raizes'],
    modelo: { forma: 'bolinha', cor1: '#9a8a78', cor2: '#5a4e44', cor3: '#d9c9a8', tam: 0.6, casco: true, antenas: true, brilho: null },
  },
  brasinho: {
    nome: 'Brasinho', rank: 0, tipos: ['fogo'],
    descricao: 'Salamandra de brasa que gosta de lareiras. Muito comum nas cozinhas dos castelos.',
    natureza: 'Inquieta', valores: ['coragem', 'curiosidade', 'ambicao'],
    stats: { pv: 58, atq: 66, def: 48, mag: 64, res: 46, vel: 70, mov: 4 },
    golpes: ['brasa', 'investida', 'bico_agudo', 'raio_solar'],
    modelo: { forma: 'quad', cor1: '#ff6b3d', cor2: '#ffd0a0', cor3: '#ffd84a', tam: 0.6, cauda: 'chama', brilho: '#ff9a5d' },
  },
  brisote: {
    nome: 'Brisote', rank: 0, tipos: ['vento'],
    descricao: 'Pardalzinho redondo que pega carona nas correntes de vento.',
    natureza: 'Alegre', valores: ['curiosidade', 'gentileza', 'coragem'],
    stats: { pv: 54, atq: 56, def: 44, mag: 58, res: 50, vel: 86, mov: 5 },
    golpes: ['bico_agudo', 'vendaval', 'investida', 'corrente_ascendente'],
    modelo: { forma: 'ave', cor1: '#c9e4ff', cor2: '#ffffff', cor3: '#ffb84a', tam: 0.55, brilho: null },
  },
  gotelo: {
    nome: 'Gotelo', rank: 0, tipos: ['agua'],
    descricao: 'Sapo de orvalho que canta antes da chuva.',
    natureza: 'Calma', valores: ['sabedoria', 'gentileza', 'lealdade'],
    stats: { pv: 66, atq: 50, def: 56, mag: 62, res: 64, vel: 52, mov: 3 },
    golpes: ['jato', 'nevoa', 'investida', 'mare_alta'],
    modelo: { forma: 'bolinha', cor1: '#4fb0e0', cor2: '#c8f0ff', cor3: '#ffd84a', tam: 0.55, olhosGrandes: true, brilho: null },
  },
};

export const MOVES = {
  investida:           { nome: 'Investida',            tipo: 'terra',  cat: 'fis', poder: 40, alcance: 'adj' },
  bico_agudo:          { nome: 'Bico Agudo',           tipo: 'vento',     cat: 'fis', poder: 45, alcance: 'diag' },
  garra_sombria:       { nome: 'Garra Noturna',        tipo: 'trevas', cat: 'fis', poder: 55, alcance: 'diag' },
  tremor:              { nome: 'Tremor',               tipo: 'terra',  cat: 'fis', poder: 45, alcance: 'cruz' },
  vendaval:            { nome: 'Vendaval',             tipo: 'vento',     cat: 'mag', poder: 50, alcance: 'linha3' },
  corrente_ascendente: { nome: 'Corrente Ascendente',  tipo: 'vento',     cat: 'sup', poder: 0,  alcance: 'self', efeito: 'vel+' },
  lanca_de_luz:        { nome: 'Lança de Luz',         tipo: 'luz',    cat: 'mag', poder: 60, alcance: 'linha2' },
  raio_solar:          { nome: 'Raio Solar',           tipo: 'luz',    cat: 'mag', poder: 55, alcance: 'linha3' },
  canto_de_aurora:     { nome: 'Canto de Aurora',      tipo: 'luz',    cat: 'sup', poder: 0,  alcance: 'self', efeito: 'cura' },
  brasa:               { nome: 'Brasa',                tipo: 'fogo',   cat: 'mag', poder: 50, alcance: 'linha2' },
  jato:                { nome: 'Jato',                 tipo: 'agua',   cat: 'mag', poder: 50, alcance: 'linha3' },
  mare_alta:           { nome: 'Maré Alta',            tipo: 'agua',   cat: 'mag', poder: 45, alcance: 'cruz' },
  nevoa:               { nome: 'Névoa',                tipo: 'agua',   cat: 'sup', poder: 0,  alcance: 'self', efeito: 'def+' },
  raizes:              { nome: 'Raízes',               tipo: 'grama',  cat: 'fis', poder: 45, alcance: 'dist2' },
  esporos:             { nome: 'Esporos',              tipo: 'grama',  cat: 'mag', poder: 45, alcance: 'cruz' },
  casco:               { nome: 'Casco',                tipo: 'terra',  cat: 'sup', poder: 0,  alcance: 'self', efeito: 'def+' },
  garra_umbral:        { nome: 'Garra Umbral',         tipo: 'sombra', cat: 'fis', poder: 55, alcance: 'diag' },
  faisca:              { nome: 'Faísca',               tipo: 'eletrico', cat: 'mag', poder: 50, alcance: 'linha2' },
  choque:              { nome: 'Choque',               tipo: 'eletrico', cat: 'fis', poder: 45, alcance: 'adj' },
  ferrao:              { nome: 'Ferrão',               tipo: 'inseto', cat: 'fis', poder: 45, alcance: 'diag' },
  enxame:              { nome: 'Enxame',               tipo: 'inseto', cat: 'mag', poder: 40, alcance: 'cruz' },
  toxina:              { nome: 'Toxina',               tipo: 'venenoso', cat: 'mag', poder: 50, alcance: 'dist2' },
  presa_toxica:        { nome: 'Presa Tóxica',         tipo: 'venenoso', cat: 'fis', poder: 50, alcance: 'adj' },
  runa_vinculante:     { nome: 'Runa Vinculante',      tipo: 'sombra',   cat: 'mag', poder: 60, alcance: 'dist2' },
  veu_da_noite:        { nome: 'Véu da Noite',         tipo: 'sombra', cat: 'mag', poder: 50, alcance: 'cruz' },
  olhar_sereno:        { nome: 'Olhar Sereno',         tipo: 'luz',   cat: 'sup', poder: 0,  alcance: 'self', efeito: 'cura' },
};

// Chance de um contrato dar certo.
// potencial e rank: 0..3. afinidade: 0..1 (quanto os valores batem).
export function contractChance(potencial, rank, afinidade) {
  if (rank > potencial) return 0.02;               // quase impossível, mas possível
  const folga = potencial - rank;                  // tentar abaixo do potencial é mais fácil
  const base = 0.25 + folga * 0.12;
  return Math.min(0.97, base + afinidade * 0.6);
}

// Afinidade entre os valores do aspirante (pontuação por valor) e os valores
// que a criatura procura (lista em ordem de importância).
export function affinity(aspirante, criatura) {
  const pesos = [0.5, 0.3, 0.2];
  const max = Math.max(1, ...Object.values(aspirante));
  let a = 0;
  criatura.valores.forEach((v, i) => { a += pesos[i] * ((aspirante[v] || 0) / max); });
  return Math.max(0, Math.min(1, a));
}
