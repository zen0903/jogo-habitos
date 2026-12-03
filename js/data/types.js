// TIPOS, definidos pelo autor.
// Os quatro primeiros vêm dos quatro tronos Teonis (Aeris, Hidrus, Floris, Litus).
//
// Cada tipo é descrito pelo que os SEUS golpes fazem contra cada defensor:
//   forte  -> dano x1,5 (super eficaz)
//   fraco  -> dano x0,67 (reduzido)
//   imune  -> dano x0 (o defensor não é afetado)
// Quem não aparece na lista recebe dano normal.
// Regra do autor: toda resistência (fraco) tem a vantagem no sentido contrário,
// exceto Grama contra Elétrico (Elétrico é reduzido em Grama, mas Grama não ganha vantagem).

export const TYPES = {
  vento:     { nome: 'Vento',     trono: 'Aeris',  cor: '#9fd8ff', icone: '🌬️' },
  agua:      { nome: 'Água',      trono: 'Hidrus', cor: '#3f8cff', icone: '💧' },
  grama:     { nome: 'Grama',     trono: 'Floris', cor: '#5cc95c', icone: '🌿' },
  terra:     { nome: 'Terra',     trono: 'Litus',  cor: '#b5874f', icone: '⛰️' },
  fogo:      { nome: 'Fogo',      trono: null,     cor: '#ff7a3d', icone: '🔥' },
  luz:       { nome: 'Luz',       trono: null,     cor: '#ffd84a', icone: '☀️' },
  trevas:    { nome: 'Trevas',    trono: null,     cor: '#6b4fa3', icone: '🌑' },
  inseto:    { nome: 'Inseto',    trono: null,     cor: '#a8c43a', icone: '🐛' },
  eletrico:  { nome: 'Elétrico',  trono: null,     cor: '#ffe14a', icone: '⚡' },
  venenoso:  { nome: 'Venenoso',  trono: null,     cor: '#b052d6', icone: '☠️' },
  sombra:    { nome: 'Sombra',    trono: null,     cor: '#8a8fa8', icone: '👻' },
};

export const ATAQUE = {
  vento:    { forte: ['grama', 'inseto'] },
  agua:     { forte: ['terra', 'fogo'] },
  grama:    { forte: ['agua', 'terra'] },
  terra:    { forte: ['fogo', 'luz', 'trevas', 'venenoso'], imune: ['vento'] },
  fogo:     { forte: ['grama', 'inseto', 'vento', 'sombra'], fraco: ['agua', 'terra'] },
  luz:      { forte: ['trevas', 'venenoso'] },
  trevas:   { forte: ['luz'] },
  inseto:   { forte: ['grama'], fraco: ['vento', 'fogo'] },
  eletrico: { forte: ['vento', 'agua'], fraco: ['grama'], imune: ['terra'] },
  venenoso: { forte: ['grama', 'inseto'], fraco: ['terra', 'luz'] },
  sombra:   { forte: ['eletrico', 'terra'], fraco: ['fogo'], imune: ['trevas'] },
};

// Multiplicador de um golpe de tipo `atk` contra um defensor com os tipos `defTypes`.
export function effectiveness(atk, defTypes) {
  const a = ATAQUE[atk] || {};
  let mult = 1;
  for (const d of defTypes) {
    if (a.imune?.includes(d)) return 0;
    if (a.forte?.includes(d)) mult *= 1.5;
    else if (a.fraco?.includes(d)) mult *= 0.67;
  }
  return mult;
}

// Efeito de um único par (para a tabela de tipos): 0, 0.67, 1 ou 1.5.
export function pairEffect(atk, def) { return effectiveness(atk, [def]); }
