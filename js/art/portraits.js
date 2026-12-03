// Retratos de busto em pixel art, gerados a partir da aparência de cada personagem.
// Tamanho base: 96 x 104 pixels. Expressões: neutro, sorriso, riso, serio, surpreso, triste, bravo.
import { canvas, pixelize, shade, light, mix, ell, poly, OUTLINE, cached, clearCache } from './px.js';
import { CHARACTERS } from '../data/characters.js';
import { getArt } from '../state.js';

export const BUST_W = 96, BUST_H = 104;
const DARK = '#2a1d33';

export function bustURL(id, e = 'neutro') {
  const art = getArt()['p_' + id];
  if (art) return art;
  return cached(`bust:${id}:${e}`, () => drawBustCanvas(CHARACTERS[id].aparencia, e).toDataURL());
}
// Rosto recortado (para listas e fichas).
export function faceURL(id, e = 'neutro') {
  const art = getArt()['p_' + id];
  if (art) return art;
  return cached(`face:${id}:${e}`, () => {
    const b = drawBustCanvas(CHARACTERS[id].aparencia, e);
    const c = canvas(56, 56);
    c.getContext('2d').drawImage(b, 20, 6, 56, 56, 0, 0, 56, 56);
    return c.toDataURL();
  });
}
export function clearPortraits(id) { clearCache(`bust:${id}`); clearCache(`face:${id}`); }

export function drawBustCanvas(ap, e = 'neutro') {
  const c = canvas(BUST_W, BUST_H);
  const g = c.getContext('2d');
  const P = palette(ap);
  // enquadramento mais fechado: rosto maior no quadro
  g.translate(BUST_W / 2, 0); g.scale(1.22, 1.22); g.translate(-BUST_W / 2, -3);
  drawBust(g, ap, e, P);
  return pixelize(c, { palette: Object.values(P) });
}

function palette(ap) {
  const iris = ap.olhos || '#5a3a2a';
  const gold = '#f0c040';
  return {
    skin: ap.pele, skinS: shade(ap.pele, 0.2), skinL: light(ap.pele, 0.35), skinD: mix(ap.pele, '#6a2a3a', 0.45),
    hair: ap.cabelo, hairS: shade(ap.cabelo, 0.32), hairL: light(ap.cabelo, 0.38), hairD: shade(ap.cabelo, 0.6),
    cloth: ap.roupa, clothS: shade(ap.roupa, 0.3), clothL: light(ap.roupa, 0.22),
    trim: ap.roupa2, trimS: shade(ap.roupa2, 0.25), trimL: light(ap.roupa2, 0.3),
    white: '#ffffff', eyeW: '#f2eefc', iris, irisS: shade(iris, 0.45), irisL: light(iris, 0.35),
    dark: DARK, mouth: '#8a3646', tongue: '#e0707a', blush: mix(ap.pele, '#ff5a74', 0.3),
    gold, goldS: shade(gold, 0.3), gem: ap.gema || '#6ec8ff',
  };
}

function drawBust(g, ap, e, P) {
  const cx = 48, cy = 44;
  const fw = ap.rosto === 'fino' ? 16.5 : ap.rosto === 'largo' ? 20 : 18.5; // meia largura do rosto
  const fl = ap.rosto === 'fino' ? 4 : 0;                                    // rosto mais comprido
  const S = { cx, cy, fw, fl };

  hairBack(g, ap, S, P);
  torso(g, ap, S, P);
  // pescoço
  g.fillStyle = P.skin;
  g.fillRect(cx - 6, cy + 18 + fl, 12, 16);
  g.fillStyle = P.skinS;
  g.fillRect(cx - 6, cy + 18 + fl, 12, 6);
  collar(g, ap, S, P);
  // orelhas
  for (const s of [-1, 1]) {
    ell(g, cx + s * (fw + 0.5), cy + 4, 3, 4.5, P.skin);
    ell(g, cx + s * (fw + 0.8), cy + 4.5, 1.3, 2.5, P.skinS);
  }
  head(g, S, P);
  if (ap.rugas) {
    g.strokeStyle = P.skinS; g.lineWidth = 1;
    line(g, cx - 14, cy + 9, cx - 11, cy + 12); line(g, cx + 14, cy + 9, cx + 11, cy + 12);
  }
  face(g, ap, e, S, P);
  if (ap.barbicha) {
    g.fillStyle = P.hair;
    g.beginPath(); g.moveTo(cx - 4, cy + 22 + fl); g.lineTo(cx + 4, cy + 22 + fl); g.lineTo(cx + 1, cy + 33 + fl); g.closePath(); g.fill();
  }
  if (ap.barba) {
    g.fillStyle = P.hair;
    g.beginPath();
    g.moveTo(cx - fw + 2, cy + 8); g.quadraticCurveTo(cx - fw + 2, cy + 30, cx, cy + 40);
    g.quadraticCurveTo(cx + fw - 2, cy + 30, cx + fw - 2, cy + 8);
    g.quadraticCurveTo(cx + 8, cy + 20, cx, cy + 20); g.quadraticCurveTo(cx - 8, cy + 20, cx - fw + 2, cy + 8);
    g.fill();
    g.fillStyle = P.mouth; g.fillRect(cx - 3, cy + 18, 6, 1);
  }
  hairFront(g, ap, S, P);
  if (ap.acessorio?.includes('diadema')) {
    g.fillStyle = P.gold; g.fillRect(cx - fw, cy - 13, fw * 2, 2);
    g.fillStyle = P.goldS; g.fillRect(cx - fw, cy - 11, fw * 2, 1);
    ell(g, cx, cy - 12, 2.2, 2.4, P.gem);
    g.fillStyle = P.white; g.fillRect(cx - 1, cy - 13, 1, 1);
  }
}

function head(g, { cx, cy, fw, fl }, P) {
  const path = () => {
    g.beginPath();
    g.moveTo(cx - fw, cy - 6);
    g.bezierCurveTo(cx - fw - 0.5, cy + 9, cx - fw + 4, cy + 17 + fl, cx - 7, cy + 22 + fl);
    g.quadraticCurveTo(cx, cy + 27 + fl, cx + 7, cy + 22 + fl);
    g.bezierCurveTo(cx + fw - 4, cy + 17 + fl, cx + fw + 0.5, cy + 9, cx + fw, cy - 6);
    g.bezierCurveTo(cx + fw, cy - 28, cx - fw, cy - 28, cx - fw, cy - 6);
  };
  path(); g.fillStyle = P.skin; g.fill();
  g.save(); path(); g.clip();
  ell(g, cx + fw + 3, cy + 6, 7, 22, P.skinS);           // sombra lateral
  ell(g, cx, cy - 15, fw + 4, 9, P.skinS);               // sombra da franja
  ell(g, cx - 9, cy + 9, 4, 3, P.skinL);                 // brilho na bochecha
  g.restore();
  path(); g.strokeStyle = P.skinD; g.lineWidth = 1; g.stroke();
}

function face(g, ap, e, { cx, cy, fw }, P) {
  const ey = cy + 5;
  const dx = fw > 17 ? 9 : 8;
  const forma = ap.olhosForma || 'grande';
  let h = forma === 'fino' ? 3.4 : forma === 'afiado' ? 4.2 : forma === 'calmo' ? 3.6 : 5;
  if (e === 'surpreso') h += 1.2;
  if (e === 'riso') h -= 1.6;
  for (const s of [-1, 1]) eye(g, cx + s * dx, ey, h, s, forma, e, P);
  // sobrancelhas
  g.strokeStyle = P.hairD; g.lineWidth = 1.6;
  for (const s of [-1, 1]) {
    const bx = cx + s * dx, by = ey - h - 4.5;
    let inner = 0, outer = 0;
    if (e === 'surpreso') { inner = -2; outer = -2; }
    if (e === 'triste') { inner = -2; outer = 1; }
    if (e === 'bravo' || e === 'serio') { inner = 2; outer = -0.5; }
    if (forma === 'afiado') inner += 1;
    line(g, bx - s * 1.5, by + inner, bx + s * 4.5, by + outer);
  }
  // nariz
  g.fillStyle = P.skinS; g.fillRect(cx + 1, cy + 12, 1, 2);
  // bochechas
  if (['sorriso', 'riso'].includes(e) || ap.corado) {
    for (const s of [-1, 1]) ell(g, cx + s * (dx + 3), cy + 12, 3, 1.4, P.blush);
  }
  // boca
  const my = cy + 18;
  g.strokeStyle = P.mouth; g.lineWidth = 1.2;
  if (e === 'sorriso') { g.beginPath(); g.moveTo(cx - 3.5, my - 1); g.quadraticCurveTo(cx, my + 2.5, cx + 3.5, my - 1); g.stroke(); }
  else if (e === 'riso') {
    g.fillStyle = P.mouth; g.beginPath(); g.moveTo(cx - 4, my - 1); g.lineTo(cx + 4, my - 1); g.quadraticCurveTo(cx, my + 6, cx - 4, my - 1); g.fill();
    ell(g, cx, my + 2.2, 2, 1, P.tongue);
  }
  else if (e === 'surpreso') ell(g, cx, my + 0.5, 1.6, 2.2, P.mouth);
  else if (e === 'triste') { g.beginPath(); g.moveTo(cx - 3, my + 1); g.quadraticCurveTo(cx, my - 1.5, cx + 3, my + 1); g.stroke(); }
  else if (e === 'bravo') { g.beginPath(); g.moveTo(cx - 3.5, my + 1); g.lineTo(cx, my); g.lineTo(cx + 3.5, my + 1); g.stroke(); }
  else if (e === 'serio') line(g, cx - 2.5, my, cx + 2.5, my);
  else line(g, cx - 2, my, cx + 2, my);
}

function eye(g, x, y, h, s, forma, e, P) {
  // branco
  ell(g, x, y, 4.6, h, P.eyeW);
  // íris
  const ih = Math.max(2.6, h * 0.95);
  ell(g, x - s * 0.3, y + 0.4, 3.2, ih, P.iris);
  ell(g, x - s * 0.3, y - ih * 0.35, 3.2, ih * 0.5, P.irisS);
  ell(g, x - s * 0.3, y + ih * 0.5, 2, ih * 0.3, P.irisL);
  ell(g, x - s * 0.3, y + 0.4, 1.4, ih * 0.45, P.dark);
  g.fillStyle = P.white;
  g.fillRect(Math.round(x - s * 0.3 - 2), Math.round(y - ih * 0.5), 2, 2);
  g.fillRect(Math.round(x - s * 0.3 + 1), Math.round(y + ih * 0.4), 1, 1);
  // pálpebra superior (cobre a parte de cima em olhos finos e calmos)
  const lid = forma === 'fino' ? 1.2 : forma === 'calmo' ? 1.8 : forma === 'afiado' ? 0.8 : 0;
  if (lid) {
    g.fillStyle = P.skin;
    g.beginPath();
    g.moveTo(x - 6, y - h - 3); g.lineTo(x + 6, y - h - 3);
    g.lineTo(x + 6, y - h + lid + (forma === 'afiado' ? (s > 0 ? -1 : 1) * 1.2 : 0));
    g.lineTo(x - 6, y - h + lid + (forma === 'afiado' ? (s > 0 ? 1 : -1) * 1.2 : 0));
    g.closePath(); g.fill();
  }
  // cílios superiores
  g.strokeStyle = P.dark; g.lineWidth = 1.8;
  const top = y - h + lid;
  g.beginPath();
  if (forma === 'afiado') {
    g.moveTo(x - s * 4.5, top + 0.5 + (s > 0 ? 1.5 : 1.5)); g.lineTo(x + s * 5, top - 0.5);
  } else {
    g.moveTo(x - s * 4.8, top + 1.4);
    g.quadraticCurveTo(x, top - 1.6, x + s * 5.2, top + 0.4);
  }
  g.stroke();
  // asinha externa
  g.fillStyle = P.dark;
  g.beginPath(); g.moveTo(x + s * 4, top); g.lineTo(x + s * 6.4, top - 1.2); g.lineTo(x + s * 5.4, top + 2); g.closePath(); g.fill();
  // cílio inferior
  g.strokeStyle = P.dark; g.lineWidth = 0.9;
  line(g, x + s * 2, y + h - 0.2, x + s * 4.4, y + h - 1.2);
}

// ── Corpo e roupa ──
function torso(g, ap, { cx, cy, fl }, P) {
  const sw = 30 * (ap.ombro || 1);
  const top = cy + 30 + fl;
  const path = () => {
    g.beginPath();
    g.moveTo(cx - 8, top - 2);
    g.quadraticCurveTo(cx - sw + 4, top, cx - sw, top + 14);
    g.lineTo(cx - sw - 6, 104); g.lineTo(cx + sw + 6, 104);
    g.lineTo(cx + sw, top + 14);
    g.quadraticCurveTo(cx + sw - 4, top, cx + 8, top - 2);
    g.closePath();
  };
  path(); g.fillStyle = P.cloth; g.fill();
  g.save(); path(); g.clip();
  ell(g, cx + sw + 4, top + 30, 14, 40, P.clothS);
  g.fillStyle = P.clothL; g.fillRect(cx - sw - 2, top + 12, 3, 40);
  if (ap.acessorio?.includes('capa')) {
    g.fillStyle = P.trim;
    g.beginPath(); g.moveTo(cx - sw - 8, top + 6); g.quadraticCurveTo(cx - sw + 6, top - 4, cx - 6, top + 4);
    g.lineTo(cx - 14, 104); g.lineTo(cx - sw - 8, 104); g.closePath(); g.fill();
    g.fillStyle = P.trimS;
    g.beginPath(); g.moveTo(cx - 14, top + 10); g.lineTo(cx - 6, top + 4); g.lineTo(cx - 14, 104); g.lineTo(cx - 20, 104); g.closePath(); g.fill();
    ell(g, cx - 10, top + 6, 3, 3, P.gold);
  }
  g.restore();
}

function collar(g, ap, { cx, cy, fl }, P) {
  const top = cy + 30 + fl;
  const st = ap.roupaEstilo || 'jaqueta';
  if (st === 'servo') {
    // camisa branca de gola alta sob o colete escuro
    poly(g, [cx - 8, top - 3, cx + 8, top - 3, cx + 6, top + 6, cx, top + 10, cx - 6, top + 6], P.white);
    poly(g, [cx - 9, top - 1, cx - 2, top + 14, cx - 14, top + 30, cx - 18, top + 4], P.clothS);
    poly(g, [cx + 9, top - 1, cx + 2, top + 14, cx + 14, top + 30, cx + 18, top + 4], P.clothS);
    for (let i = 0; i < 3; i++) ell(g, cx, top + 16 + i * 7, 1.2, 1.2, P.gold);
    ell(g, cx - 18, top + 14, 2.2, 2.2, P.gold); // insígnia Glyphon
  } else if (st === 'principe') {
    poly(g, [cx - 10, top - 4, cx + 10, top - 4, cx + 9, top + 4, cx - 9, top + 4], P.trim);
    g.fillStyle = P.trimS; g.fillRect(cx - 9, top + 3, 18, 1);
    g.fillStyle = P.trim; g.fillRect(cx - 1, top + 4, 2, 40);
    for (let i = 0; i < 4; i++) ell(g, cx + 4, top + 10 + i * 7, 1.3, 1.3, P.gold);
    poly(g, [cx - 30, top + 6, cx - 18, top + 2, cx - 16, top + 8, cx - 28, top + 12], P.gold);
    poly(g, [cx + 30, top + 6, cx + 18, top + 2, cx + 16, top + 8, cx + 28, top + 12], P.gold);
  } else if (st === 'manto') {
    poly(g, [cx - 9, top - 3, cx + 9, top - 3, cx, top + 18], P.skinS);
    poly(g, [cx - 10, top - 3, cx - 1, top + 20, cx - 4, top + 24, cx - 16, top + 2], P.trim);
    poly(g, [cx + 10, top - 3, cx + 1, top + 20, cx + 4, top + 24, cx + 16, top + 2], P.trim);
    g.fillStyle = P.trim; g.fillRect(cx - 30, top + 34, 60, 4);
  } else if (st === 'vestido') {
    ell(g, cx, top + 2, 13, 6, P.white);
    ell(g, cx, top - 1, 8, 4, P.skin);
    g.fillStyle = P.trim; g.fillRect(cx - 2, top + 6, 4, 3);
  } else {
    poly(g, [cx - 9, top - 3, cx + 9, top - 3, cx + 3, top + 12, cx - 3, top + 12], P.trimL);
    poly(g, [cx - 9, top - 2, cx - 3, top + 12, cx - 10, top + 26, cx - 16, top + 3], P.trim);
    poly(g, [cx + 9, top - 2, cx + 3, top + 12, cx + 10, top + 26, cx + 16, top + 3], P.trim);
  }
}

// ── Cabelo ──
function lock(g, x1, y1, x2, y2, tx, ty, bend = 0, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x1, y1);
  g.quadraticCurveTo((x1 + tx) / 2 + bend, (y1 + ty) / 2, tx, ty);
  g.quadraticCurveTo((x2 + tx) / 2 + bend, (y2 + ty) / 2, x2, y2);
  g.closePath();
  g.fill();
}

function hairBack(g, ap, { cx, cy, fw }, P) {
  const f = ap.cabeloForma;
  if (f === 'liso') {
    g.fillStyle = P.hair;
    g.beginPath(); g.moveTo(cx - fw - 5, cy - 6); g.lineTo(cx - fw - 4, cy + 22); g.lineTo(cx + fw + 4, cy + 22); g.lineTo(cx + fw + 5, cy - 6);
    g.bezierCurveTo(cx + fw + 5, cy - 34, cx - fw - 5, cy - 34, cx - fw - 5, cy - 6); g.fill();
    g.fillStyle = P.hairS; g.fillRect(cx - fw - 4, cy + 12, fw * 2 + 8, 10);
  } else if (f === 'longo') {
    g.fillStyle = P.hair;
    g.beginPath(); g.moveTo(cx - fw - 6, cy - 6); g.lineTo(cx - fw - 10, 104); g.lineTo(cx + fw + 10, 104); g.lineTo(cx + fw + 6, cy - 6);
    g.bezierCurveTo(cx + fw + 6, cy - 34, cx - fw - 6, cy - 34, cx - fw - 6, cy - 6); g.fill();
    g.fillStyle = P.hairS; g.fillRect(cx - fw - 9, cy + 20, fw * 2 + 18, 84);
  } else if (f === 'bagunçado') {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.95 + i * 0.14);
      const r = 24 + (i % 2) * 5;
      lock(g, cx + Math.cos(a - 0.25) * 14, cy - 10 + Math.sin(a - 0.25) * 14, cx + Math.cos(a + 0.25) * 14, cy - 10 + Math.sin(a + 0.25) * 14,
        cx + Math.cos(a) * r, cy - 10 + Math.sin(a) * r, 0, i % 3 ? P.hair : P.hairS);
    }
    ell(g, cx, cy - 12, fw + 3, 17, P.hair);
  } else if (f === 'cachos') {
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * (0.85 + i * 0.11);
      ell(g, cx + Math.cos(a) * (fw + 3), cy - 6 + Math.sin(a) * 20, 6, 6, i % 2 ? P.hair : P.hairS);
    }
    ell(g, cx, cy - 12, fw + 3, 17, P.hair);
  } else {
    ell(g, cx, cy - 11, fw + 3, 17, P.hair);
  }
}

function hairFront(g, ap, { cx, cy, fw }, P) {
  const f = ap.cabeloForma;
  const H = P.hair, Hs = P.hairS;
  const outline = () => { g.strokeStyle = P.hairD; g.lineWidth = 1; };
  if (f === 'liso') {
    ell(g, cx, cy - 16, fw + 3, 13, H);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const x0 = cx - fw - 1 + i * ((fw * 2 + 2) / n);
      const x1 = x0 + (fw * 2 + 2) / n + 1;
      const tip = cy - 1 + (i % 2 ? 1.5 : 0) + (i === 3 ? 1 : 0);
      lock(g, x0, cy - 18, x1, cy - 18, (x0 + x1) / 2 + (i < 3 ? -1 : 1), tip, 0, i % 3 === 1 ? Hs : H);
    }
    for (const s of [-1, 1]) lock(g, cx + s * (fw - 4), cy - 10, cx + s * (fw + 4), cy - 12, cx + s * (fw + 1), cy + 21, s * 1.5, H);
  } else if (f === 'bagunçado') {
    ell(g, cx, cy - 17, fw + 2, 11, H);
    const tips = [[-18, -2, -3], [-11, 1, -2], [-4, 2, 0], [3, 0, 1], [10, 2, 2], [17, -3, 3]];
    tips.forEach(([dx, dy, b], i) => lock(g, cx + dx - 7, cy - 18, cx + dx + 5, cy - 18, cx + dx + b * 1.5, cy + dy, b, i % 2 ? Hs : H));
    lock(g, cx - 4, cy - 24, cx + 6, cy - 24, cx + 4, cy - 34, 2, H);
    lock(g, cx - 14, cy - 20, cx - 4, cy - 24, cx - 16, cy - 31, -2, Hs);
  } else if (f === 'curto') {
    ell(g, cx, cy - 18, fw + 2, 10, H);
    const tips = [[-14, -6, -2], [-7, -4, -1], [0, -5, 1], [7, -6, 2], [13, -8, 3]];
    tips.forEach(([dx, dy, b], i) => lock(g, cx + dx - 6, cy - 20, cx + dx + 5, cy - 20, cx + dx + b * 2.5, cy + dy, b, i % 2 ? Hs : H));
    for (const s of [-1, 1]) lock(g, cx + s * (fw - 2), cy - 12, cx + s * (fw + 2), cy - 12, cx + s * (fw + 0.5), cy + 4, 0, H);
  } else if (f === 'cachos') {
    ell(g, cx, cy - 18, fw + 1, 9, H);
    for (let i = 0; i < 5; i++) ell(g, cx - 14 + i * 7, cy - 10 + (i % 2) * 2, 5, 5, i % 2 ? Hs : H);
    for (let i = 0; i < 5; i++) ell(g, cx - 12 + i * 6, cy - 22, 5, 4, H);
  } else if (f === 'longo') {
    ell(g, cx, cy - 17, fw + 3, 11, H);
    for (const s of [-1, 1]) {
      lock(g, cx, cy - 22, cx + s * (fw + 4), cy - 14, cx + s * (fw + 2), cy + 24, s * 3, H);
      lock(g, cx + s * 2, cy - 20, cx + s * 12, cy - 16, cx + s * 10, cy - 2, s * 2, Hs);
    }
  } else if (f === 'penteado') {
    ell(g, cx, cy - 17, fw + 2, 11, H);
    lock(g, cx - fw, cy - 10, cx + 4, cy - 22, cx + fw + 6, cy - 24, -3, H);
    lock(g, cx - fw + 2, cy - 8, cx - 2, cy - 16, cx + 10, cy - 13, 2, Hs);
    for (const s of [-1, 1]) lock(g, cx + s * (fw - 2), cy - 12, cx + s * (fw + 2), cy - 12, cx + s * (fw + 0.5), cy + 2, 0, H);
  }
  // mechas (linhas de sombra que dão volume)
  if (f !== 'cachos') {
    g.strokeStyle = P.hairS; g.lineWidth = 1;
    for (const [a, b] of [[-0.55, -0.35], [-0.15, -0.05], [0.3, 0.42]]) {
      g.beginPath(); g.moveTo(cx + a * fw * 1.2, cy - 23); g.quadraticCurveTo(cx + a * fw * 1.9, cy - 17, cx + b * fw * 2.2, cy - 8); g.stroke();
    }
  }
  // reflexo ("anel de luz")
  g.strokeStyle = P.hairL; g.lineWidth = 1.4;
  g.beginPath(); g.arc(cx - 3, cy - 10, fw - 2, Math.PI * 1.18, Math.PI * 1.42); g.stroke();
  g.beginPath(); g.arc(cx + 3, cy - 10, fw - 2, Math.PI * 1.58, Math.PI * 1.75); g.stroke();
}

function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
