// Criaturas divinas em pixel art, desenhadas a partir de `modelo` (js/data/creatures.js).
// Espaço de desenho: 64 x 64, criatura olhando para a esquerda, chão em y = 60.
import { canvas, pixelize, shade, light, ell, poly, cached, clearCache, mix } from './px.js';
import { CREATURES } from '../data/creatures.js';
import { getArt } from '../state.js';

const EYE = '#1c1428';

export function creatureURL(id, size = 64) {
  const art = getArt()['c_' + id];
  if (art) return art;
  return cached(`cr:${id}:${size}`, () => drawCreatureCanvas(CREATURES[id].modelo, size).toDataURL());
}
export function creatureCanvas(id, size = 64) {
  const key = `crc:${id}:${size}`;
  return cached(key, () => {
    const art = getArt()['c_' + id];
    if (art) {
      const c = canvas(size, size);
      const img = new Image();
      img.onload = () => {
        const g = c.getContext('2d');
        const s = Math.min(size / img.width, size / img.height);
        g.imageSmoothingEnabled = false;
        g.drawImage(img, (size - img.width * s) / 2, size - img.height * s, img.width * s, img.height * s);
      };
      img.src = art;
      return c;
    }
    return drawCreatureCanvas(CREATURES[id].modelo, size);
  });
}
export function clearCreature(id) { clearCache(`cr:${id}`); clearCache(`crc:${id}`); }

export function drawCreatureCanvas(m, size = 64) {
  const c = canvas(size, size);
  const g = c.getContext('2d');
  g.scale(size / 64, size / 64);
  const P = {
    a: m.cor1, aS: shade(m.cor1, 0.3), aL: light(m.cor1, 0.3),
    b: m.cor2, bS: shade(m.cor2, 0.25),
    c: m.cor3, cS: shade(m.cor3, 0.3), cL: light(m.cor3, 0.4),
    w: '#ffffff', e: EYE, wood: '#8a6a4a',
  };
  const draw = { quad, felino: quad, ave, serpente, bolinha }[m.forma] || bolinha;
  draw(g, m, P);
  return pixelize(c, { palette: Object.values(P), threshold: 110 });
}

function eye(g, x, y, r, P, big = false) {
  ell(g, x, y, r * 0.8, r, P.e);
  g.fillStyle = P.w;
  g.fillRect(Math.round(x - r * 0.5), Math.round(y - r * 0.6), big ? 2 : 1, big ? 2 : 1);
  if (big) g.fillRect(Math.round(x + r * 0.2), Math.round(y + r * 0.3), 1, 1);
}

// ── quadrúpedes e felinos ──
function quad(g, m, P) {
  const cat = m.forma === 'felino';
  // asas de mariposa atrás do corpo
  if (m.asas === 'mariposa') {
    for (const [dx, k] of [[6, P.cS], [0, P.c]]) {
      g.fillStyle = k;
      g.beginPath(); g.moveTo(36, 30); g.bezierCurveTo(44 + dx, 2, 64, 4, 60, 22); g.bezierCurveTo(58, 30, 48, 32, 36, 32); g.fill();
      g.beginPath(); g.moveTo(38, 34); g.bezierCurveTo(52 + dx, 30, 62, 44, 52, 46); g.bezierCurveTo(46, 46, 40, 40, 38, 34); g.fill();
    }
    ell(g, 50, 16, 3, 3, P.b); ell(g, 54, 40, 2, 2, P.b);
    ell(g, 50, 16, 1.4, 1.4, P.cL);
  }
  // pernas do lado de lá
  for (const x of [22, 42]) { leg(g, x + 5, 40, P.aS); ell(g, x + 5.5, 58, 3.5, 2, P.aS); }
  // cauda
  tail(g, m, P, cat);
  // corpo
  ell(g, 36, 40, 17, 10.5, P.a);
  ell(g, 36, 35, 13, 4, P.aL);
  ell(g, 34, 46, 12, 4.5, P.b);
  if (m.casco) {
    g.fillStyle = P.b;
    g.beginPath(); g.ellipse(37, 38, 18, 13, 0, Math.PI, 0); g.fill();
    g.strokeStyle = P.bS; g.lineWidth = 1.2;
    for (const x of [28, 37, 46]) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x - 2, 38); g.stroke(); }
    for (let i = 0; i < 4; i++) poly(g, [26 + i * 7, 27 - (i % 2), 29 + i * 7, 19, 32 + i * 7, 27 - (i % 2)], P.c);
  }
  // constelações na pelagem
  if (m.coroa) {
    g.fillStyle = P.cL;
    for (const [x, y] of [[30, 36], [34, 39], [39, 35], [44, 38], [41, 42]]) g.fillRect(x, y, 1, 1);
    g.strokeStyle = P.c; g.lineWidth = 0.5;
    g.beginPath(); g.moveTo(30.5, 36.5); g.lineTo(34.5, 39.5); g.lineTo(39.5, 35.5); g.lineTo(44.5, 38.5); g.stroke();
  }
  // pernas do lado de cá
  for (const x of [18, 38]) {
    leg(g, x + 5, 42, P.a);
    ell(g, x + 5, 58, 4, 2.4, P.b);
  }
  // pescoço e cabeça
  poly(g, [9, 24, 17, 15, 30, 32, 26, 44], P.a);
  poly(g, [15, 20, 19, 17, 27, 32, 22, 34], P.aL);
  if (m.juba || m.crina) {
    const k = m.juba ? P.c : P.b;
    for (let i = 0; i < (m.juba ? 9 : 5); i++) {
      const a = m.juba ? (i / 9) * Math.PI * 2 : -0.4 + i * 0.35;
      const cx = m.juba ? 14 : 22 + i * 2, cy = m.juba ? 22 : 24 + i * 2.5;
      const r = m.juba ? 11 : 4;
      poly(g, [cx + Math.cos(a - 0.3) * (r - 5), cy + Math.sin(a - 0.3) * (r - 5), cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3), cx + Math.cos(a + 0.3) * (r - 5), cy + Math.sin(a + 0.3) * (r - 5)], i % 2 ? k : shade(k, 0.15));
    }
  }
  const hx = 14, hy = 22;
  ell(g, hx, hy, cat ? 9 : 8.5, cat ? 8.5 : 7.5, P.a);
  ell(g, hx - 2, hy - 3, 5, 2.5, P.aL);
  if (cat) {
    ell(g, hx - 5, hy + 3, 4.5, 3.5, P.b);
    g.fillStyle = P.e; g.fillRect(hx - 8, hy + 1, 2, 1);
  } else {
    ell(g, hx - 7, hy + 2, 5, 3.6, P.b);
    g.fillStyle = P.e; g.fillRect(hx - 11, hy + 1, 1, 1);
  }
  eye(g, hx - 1, hy - 1, 2.6, P, true);
  // orelhas
  if (cat || m.orelhas) {
    const tall = m.orelhas === 'redonda' ? 3 : 7;
    for (const dx of [2, 7]) {
      poly(g, [hx + dx - 4, hy - 5, hx + dx, hy - 5 - tall, hx + dx + 3, hy - 5], dx === 2 ? P.a : P.aS);
      if (m.orelhas === 'tufo') poly(g, [hx + dx - 1, hy - 4 - tall, hx + dx, hy - 10 - tall, hx + dx + 1, hy - 4 - tall], P.c);
    }
  }
  if (m.coroa) for (let i = 0; i < 4; i++) poly(g, [hx - 5 + i * 3.4, hy - 6, hx - 3.5 + i * 3.4, hy - 12 - (i % 2) * 2, hx - 2 + i * 3.4, hy - 6], P.c);
  if (m.chifres === 'asas') {
    for (const [dx, k] of [[4, P.cS], [0, P.c]]) {
      g.fillStyle = k;
      g.beginPath(); g.moveTo(hx + 2 + dx, hy - 5); g.quadraticCurveTo(hx + 4 + dx, hy - 22, hx + 18 + dx, hy - 20);
      g.lineTo(hx + 12 + dx, hy - 16); g.lineTo(hx + 16 + dx, hy - 13); g.lineTo(hx + 9 + dx, hy - 11); g.closePath(); g.fill();
    }
    ell(g, hx + 8, hy - 15, 2, 2, P.b);
  } else if (m.chifres === 'galhos') {
    g.strokeStyle = P.wood; g.lineWidth = 1.5;
    for (const dx of [2, 6]) {
      g.beginPath(); g.moveTo(hx + dx, hy - 6); g.lineTo(hx + dx + 2, hy - 16); g.lineTo(hx + dx + 6, hy - 20); g.moveTo(hx + dx + 2, hy - 13); g.lineTo(hx + dx - 2, hy - 18); g.stroke();
      ell(g, hx + dx + 6, hy - 20, 2, 2, P.c); ell(g, hx + dx - 2, hy - 18, 1.6, 1.6, P.c);
    }
  }
}

function leg(g, x, top, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - 4, top); g.lineTo(x + 4, top);
  g.quadraticCurveTo(x + 4, top + 8, x + 2.6, 58); g.lineTo(x - 2.6, 58);
  g.quadraticCurveTo(x - 4.4, top + 8, x - 4, top);
  g.fill();
}

function tail(g, m, P, cat) {
  const t = m.cauda;
  if (!t) return;
  g.strokeStyle = P.a; g.lineCap = 'round';
  if (t === 'longa') {
    g.lineWidth = 3.5; g.beginPath(); g.moveTo(50, 38); g.bezierCurveTo(60, 36, 60, 22, 56, 16); g.stroke();
    ell(g, 56, 15, 2.6, 2.6, P.c);
  } else if (t === 'pluma') {
    g.fillStyle = P.b; g.beginPath(); g.moveTo(50, 36); g.quadraticCurveTo(64, 30, 62, 18); g.quadraticCurveTo(58, 32, 50, 40); g.fill();
  } else if (t === 'chama') {
    g.lineWidth = 3; g.beginPath(); g.moveTo(50, 40); g.quadraticCurveTo(58, 40, 58, 32); g.stroke();
    poly(g, [55, 34, 58, 20, 62, 30, 60, 36], P.c); poly(g, [57, 33, 58, 26, 60, 32], P.cL);
  } else if (t === 'tufo') {
    g.lineWidth = 2; g.beginPath(); g.moveTo(50, 38); g.quadraticCurveTo(60, 38, 58, 28); g.stroke();
    ell(g, 58, 27, 3.4, 3.4, P.c);
  } else {
    poly(g, [50, 36, 58, 34, 52, 42], P.a);
  }
  g.lineCap = 'butt';
}

// ── aves ──
function ave(g, m, P) {
  poly(g, [44, 40, 62, 34, 60, 46], P.aS);
  poly(g, [44, 42, 62, 42, 54, 50], P.a);
  g.fillStyle = P.c; g.fillRect(28, 50, 2, 8); g.fillRect(34, 50, 2, 8);
  g.fillRect(25, 57, 6, 2); g.fillRect(31, 57, 6, 2);
  ell(g, 34, 40, 15, 13, P.a);
  ell(g, 28, 44, 9, 9, P.b);
  ell(g, 32, 33, 9, 4, P.aL);
  ell(g, 40, 40, 11, 7.5, P.aS, -0.3);
  ell(g, 40, 38, 9, 5, P.a, -0.3);
  ell(g, 22, 25, 10, 9.5, P.a);
  ell(g, 20, 21, 5, 2.5, P.aL);
  poly(g, [13, 24, 3, 28, 13, 30], P.c);
  poly(g, [13, 27, 5, 28, 13, 30], P.cS);
  eye(g, 18, 23, 2.4, P, true);
  if (m.crista) for (let i = 0; i < 3; i++) poly(g, [24 + i * 3, 16, 30 + i * 4, 6 + i * 2, 28 + i * 3, 17], i === 1 ? P.b : P.aS);
}

// ── serpentes ──
function serpente(g, m, P) {
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pts.push([58 - t * 34 + Math.sin(t * Math.PI * 1.4) * 8, 56 - t * 30 - Math.sin(t * Math.PI) * 4, 3 + t * 6]);
  }
  for (const [x, y, r] of pts) ell(g, x, y + 1.5, r, r * 0.85, P.aS);
  for (const [x, y, r] of pts) ell(g, x, y, r, r * 0.85, P.a);
  for (const [x, y, r] of pts) ell(g, x - r * 0.2, y + r * 0.5, r * 0.6, r * 0.3, P.b);
  for (const [x, y, r] of pts) ell(g, x + r * 0.1, y - r * 0.45, r * 0.5, r * 0.22, P.aL);
  if (m.crina) for (let i = 4; i <= 14; i += 2) { const [x, y, r] = pts[i]; ell(g, x + 2, y - r + 1, 3, 2.4, P.c); }
  const hx = 16, hy = 20;
  for (const dx of [6, 2]) poly(g, [hx + dx, hy - 2, hx + dx + 10, hy - 14, hx + dx + 6, hy + 2], dx === 6 ? P.bS : P.b);
  ell(g, hx, hy, 10, 8, P.a);
  ell(g, hx - 6, hy + 3, 6, 4, P.b);
  ell(g, hx - 1, hy - 4, 5, 2, P.aL);
  eye(g, hx - 1, hy - 1, 2.6, P, true);
  g.fillStyle = P.e; g.fillRect(hx - 10, hy + 2, 1, 1);
}

// ── bolinhas (corpo redondo, de frente) ──
function bolinha(g, m, P) {
  if (m.asas === 'mariposa' || m.asas === 'inseto') {
    const k1 = m.asas === 'inseto' ? mix(P.c, '#ffffff', 0.5) : P.c;
    for (const s of [-1, 1]) {
      ell(g, 32 + s * 17, 22, 12, 9, k1, s * 0.5);
      ell(g, 32 + s * 15, 38, 8, 6, m.asas === 'inseto' ? k1 : P.b, s * -0.4);
    }
  }
  if (m.antenas) {
    g.strokeStyle = P.aS; g.lineWidth = 1.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 5, 24); g.quadraticCurveTo(32 + s * 8, 12, 32 + s * 13, 10); g.stroke(); ell(g, 32 + s * 13, 10, 2.6, 2.6, P.c); }
  }
  for (const s of [-1, 1]) ell(g, 32 + s * 10, 57, 6, 3.5, P.bS);
  ell(g, 32, 41, 20, 17, P.a);
  ell(g, 28, 32, 10, 5, P.aL);
  ell(g, 32, 47, 13, 9, P.b);
  if (m.espinhos) {
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (1.05 + i * 0.09);
      poly(g, [32 + Math.cos(a - 0.12) * 17, 41 + Math.sin(a - 0.12) * 15, 32 + Math.cos(a) * 25, 41 + Math.sin(a) * 23, 32 + Math.cos(a + 0.12) * 17, 41 + Math.sin(a + 0.12) * 15], i % 2 ? P.a : P.aS);
    }
    ell(g, 20, 26, 2.4, 2.4, P.c); ell(g, 41, 24, 2, 2, P.c);
  }
  if (m.casco) {
    g.fillStyle = P.b;
    g.beginPath(); g.ellipse(32, 38, 21, 17, 0, Math.PI, 0); g.fill();
    g.strokeStyle = P.bS; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(32, 21); g.lineTo(32, 38); g.moveTo(20, 26); g.lineTo(24, 38); g.moveTo(44, 26); g.lineTo(40, 38); g.stroke();
    ell(g, 26, 26, 4, 2, light(m.cor2, 0.3));
  }
  if (m.listras) {
    g.fillStyle = P.c;
    for (const y of [30, 36]) g.fillRect(16, y, 32, 2);
  }
  if (m.raio) poly(g, [36, 18, 30, 30, 35, 30, 29, 42, 41, 26, 35, 26, 40, 18], P.c);
  const big = m.olhosGrandes;
  for (const s of [-1, 1]) {
    ell(g, 32 + s * 7, 38, big ? 4.2 : 3.2, big ? 5 : 4, P.e);
    g.fillStyle = P.w;
    g.fillRect(32 + s * 7 - 2, 35, 2, 2);
    g.fillRect(32 + s * 7 + 1, 40, 1, 1);
  }
  g.strokeStyle = P.e; g.lineWidth = 1;
  g.beginPath(); g.moveTo(29, 46); g.quadraticCurveTo(32, 48.5, 35, 46); g.stroke();
  if (m.presas) { g.fillStyle = P.w; g.fillRect(29, 46, 1, 2); g.fillRect(34, 46, 1, 2); }
}
