// Tipos provisórios. Os quatro primeiros vêm dos quatro tronos Teonis
// (Aeris, Hidrus, Floris, Litus). O autor pode renomear ou trocar à vontade.

export const TYPES = {
  ar:     { nome: 'Ar',     trono: 'Aeris',  cor: '#9fd8ff', icone: '🌬️' },
  agua:   { nome: 'Água',   trono: 'Hidrus', cor: '#3f8cff', icone: '💧' },
  flora:  { nome: 'Flora',  trono: 'Floris', cor: '#5cc95c', icone: '🌿' },
  terra:  { nome: 'Terra',  trono: 'Litus',  cor: '#b5874f', icone: '⛰️' },
  fogo:   { nome: 'Fogo',   trono: null,     cor: '#ff7a3d', icone: '🔥' },
  luz:    { nome: 'Luz',    trono: null,     cor: '#ffd84a', icone: '☀️' },
  sombra: { nome: 'Sombra', trono: null,     cor: '#6b4fa3', icone: '🌑' },
  runa:   { nome: 'Runa',   trono: null,     cor: '#e05cc8', icone: '✴️' },
};

// Vantagens: atacante -> lista de tipos contra os quais é forte (x1.5).
// A relação inversa é fraca (x0.67).
export const STRONG = {
  agua:   ['fogo', 'terra'],
  fogo:   ['flora', 'ar'],
  flora:  ['terra', 'agua'],
  terra:  ['fogo', 'luz'],
  ar:     ['flora', 'runa'],
  luz:    ['sombra', 'ar'],
  sombra: ['runa', 'luz'],
  runa:   ['luz', 'agua'],
};

export function effectiveness(atkType, defTypes) {
  let mult = 1;
  for (const d of defTypes) {
    if (STRONG[atkType]?.includes(d)) mult *= 1.5;
    else if (STRONG[d]?.includes(atkType)) mult *= 0.67;
  }
  return mult;
}
