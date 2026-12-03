// Cenários em pixel art (320 x 180), pintados em código.
import { canvas, ditherGradient, ditherRect, rng, ell, poly, rect, mix, shade, light, hex2rgb, cached } from './px.js';

export const SW = 320, SH = 180;

export function sceneURL(id, opts = {}) {
  const key = `bg:${id}:${opts.hora || 'dia'}`;
  return cached(key, () => sceneCanvas(id, opts).toDataURL());
}

export function sceneCanvas(id, { hora = 'dia' } = {}) {
  const c = canvas(SW, SH);
  const g = c.getContext('2d');
  const s = SCENES[id] || SCENES.castelo;
  const R = rng(id.length * 977 + 13);
  s.base(g, R, hora);
  if (hora === 'noite') { night(g); s.noite?.(g, rng(7)); }
  if (hora === 'amanhecer') warm(g, 0.22);
  return c;
}

// ── filtros de hora ──
function night(g) {
  const img = g.getImageData(0, 0, SW, SH), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    d[i] = 18 + l * 70; d[i + 1] = 22 + l * 72; d[i + 2] = 60 + l * 120;
  }
  g.putImageData(img, 0, 0);
}
function warm(g, t) {
  const img = g.getImageData(0, 0, SW, SH), d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i] + (255 - d[i]) * t * 0.6; d[i + 1] = d[i + 1] * (1 - t * 0.1) + 40 * t; d[i + 2] = d[i + 2] * (1 - t * 0.35); }
  g.putImageData(img, 0, 0);
}
function stars(g, R, n = 70, maxY = 90) {
  for (let i = 0; i < n; i++) {
    const x = R() * SW | 0, y = R() * maxY | 0;
    rect(g, x, y, 1, 1, R() < 0.2 ? '#fff6c8' : '#cfd8ff');
    if (R() < 0.08) { rect(g, x - 1, y, 3, 1, '#9aa8e8'); rect(g, x, y - 1, 1, 3, '#9aa8e8'); rect(g, x, y, 1, 1, '#ffffff'); }
  }
}
function moon(g, x, y, r) {
  ell(g, x, y, r + 3, r + 3, '#3a3f7a');
  ell(g, x, y, r, r, '#fff4d0');
  ell(g, x + r * 0.3, y - r * 0.2, r * 0.3, r * 0.25, '#e8dcb0');
  ell(g, x - r * 0.35, y + r * 0.3, r * 0.2, r * 0.18, '#e8dcb0');
}
function glow(g, x, y, r, color) {
  for (let k = 3; k >= 1; k--) { g.globalAlpha = 0.12 * k; ell(g, x, y, r * (4 - k) / 2, r * (4 - k) / 2, color); }
  g.globalAlpha = 1;
}

// ── elementos ──
function sky(g, top, bottom, h = 120) { ditherGradient(g, 0, 0, SW, h, [[0, top], [1, bottom]], 9); }
function cloud(g, x, y, s = 1) {
  const parts = [[0, 0, 12, 6], [10, -4, 10, 7], [20, 0, 11, 6], [-9, 2, 8, 4], [30, 2, 7, 4]];
  for (const [dx, dy, rx, ry] of parts) ell(g, x + dx * s, y + dy * s + 2, rx * s, ry * s, '#c9dcf2');
  for (const [dx, dy, rx, ry] of parts) ell(g, x + dx * s, y + dy * s, rx * s, ry * s, '#ffffff');
}
function mountains(g, R, y, color, cap = true) {
  let x = -20;
  while (x < SW + 20) {
    const w = 40 + R() * 50, h = 22 + R() * 28;
    poly(g, [x, y, x + w / 2, y - h, x + w, y], color);
    poly(g, [x + w / 2, y - h, x + w, y, x + w * 0.62, y], shade(color, 0.12));
    if (cap) poly(g, [x + w / 2, y - h, x + w / 2 - w * 0.12, y - h + h * 0.3, x + w / 2 + w * 0.13, y - h + h * 0.3], '#f2f6ff');
    x += w * 0.7;
  }
}
function hills(g, y, color, amp = 6, f = 0.03, off = 0) {
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, SH);
  for (let x = 0; x <= SW; x += 4) g.lineTo(x, y + Math.sin(x * f + off) * amp + Math.sin(x * f * 2.3 + off) * amp * 0.4);
  g.lineTo(SW, SH); g.fill();
}
export function tree(g, x, y, s = 1, color = '#4fae4f', blossom = false) {
  rect(g, x - 2 * s, y - 12 * s, 4 * s, 12 * s, '#7a5236');
  rect(g, x, y - 12 * s, 2 * s, 12 * s, '#5e3d28');
  const c1 = blossom ? '#ffb8d0' : color, c2 = blossom ? '#f08ab0' : shade(color, 0.3), c3 = blossom ? '#ffe4ee' : light(color, 0.3);
  ell(g, x, y - 18 * s, 11 * s, 9 * s, c2);
  ell(g, x - 5 * s, y - 20 * s, 8 * s, 7 * s, c1);
  ell(g, x + 5 * s, y - 19 * s, 8 * s, 7 * s, c1);
  ell(g, x, y - 25 * s, 8 * s, 6 * s, c1);
  ell(g, x - 3 * s, y - 27 * s, 4 * s, 2.5 * s, c3);
}
function flowers(g, R, x0, y0, w, h, n, cols = ['#ff7aa8', '#ffd84a', '#ffffff', '#b28cff']) {
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * w | 0, y = y0 + R() * h | 0;
    rect(g, x, y, 1, 2, '#3f8a3a');
    rect(g, x - 1, y - 1, 3, 1, cols[i % cols.length]); rect(g, x, y - 2, 1, 3, cols[i % cols.length]);
    rect(g, x, y - 1, 1, 1, '#fff3a0');
  }
}
function grassTexture(g, R, x0, y0, w, h, base) {
  rect(g, x0, y0, w, h, base);
  ditherRect(g, x0, y0, w, h, shade(base, 0.12), 0.18);
  for (let i = 0; i < w * h / 60; i++) {
    const x = x0 + R() * w | 0, y = y0 + R() * h | 0;
    rect(g, x, y, 1, 2, shade(base, 0.25)); rect(g, x + 1, y + 1, 1, 1, light(base, 0.2));
  }
}
// torre cilíndrica com telhado cônico
function tower(g, x, top, bottom, w, wall = '#f1ead8', roof = '#4d6bc8', flag = null) {
  rect(g, x, top, w, bottom - top, wall);
  rect(g, x, top, Math.max(1, w * 0.25), bottom - top, light(wall, 0.25));
  rect(g, x + w * 0.65, top, w * 0.35, bottom - top, shade(wall, 0.14));
  for (let y = top + 8; y < bottom - 6; y += 12) rect(g, x + w / 2 - 1, y, 3, 5, '#3a4a7a');
  const rh = w * 1.2;
  poly(g, [x - 2, top + 1, x + w / 2, top - rh, x + w + 2, top + 1], roof);
  poly(g, [x + w / 2, top - rh, x + w + 2, top + 1, x + w * 0.62, top + 1], shade(roof, 0.25));
  poly(g, [x - 2, top + 1, x + w / 2, top - rh, x + w * 0.22, top + 1], light(roof, 0.25));
  if (flag) {
    rect(g, x + w / 2, top - rh - 9, 1, 9, '#4a3a3a');
    poly(g, [x + w / 2 + 1, top - rh - 9, x + w / 2 + 9, top - rh - 7, x + w / 2 + 1, top - rh - 4], flag);
  }
}
function battlement(g, x, y, w, color) { for (let i = x; i < x + w - 2; i += 5) rect(g, i, y - 3, 3, 3, color); }
const STONE = '#f1ead8', STONE2 = '#d8ccb0', ROOF = '#4d6bc8';
const THRONES = ['#9fd8ff', '#3f8cff', '#5cc95c', '#b5874f'];

// ─────────────────────────── CENAS ───────────────────────────
const SCENES = {
  castelo: {
    base(g, R) {
      sky(g, '#4a8fe0', '#cde9ff', 122);
      cloud(g, 30, 22, 1); cloud(g, 210, 14, 0.8); cloud(g, 270, 40, 0.6); cloud(g, 120, 34, 0.5);
      mountains(g, R, 104, '#94acd8');
      hills(g, 104, '#86c862', 5, 0.035, 1);
      hills(g, 112, '#74b852', 4, 0.05, 3);
      // castelo
      const cx = 168;
      rect(g, cx - 72, 96, 144, 44, STONE2);
      battlement(g, cx - 72, 96, 144, STONE2);
      tower(g, cx - 48, 66, 100, 14, STONE, ROOF, THRONES[2]);
      tower(g, cx + 34, 66, 100, 14, STONE, ROOF, THRONES[3]);
      rect(g, cx - 34, 62, 68, 60, STONE);
      rect(g, cx + 18, 62, 16, 60, shade(STONE, 0.12));
      poly(g, [cx - 38, 63, cx, 44, cx + 38, 63], ROOF);
      poly(g, [cx, 44, cx + 38, 63, cx + 8, 63], shade(ROOF, 0.25));
      tower(g, cx - 8, 34, 70, 16, STONE, ROOF, '#f0c040');
      for (let i = 0; i < 4; i++) {
        const x = cx - 26 + i * 15 + (i > 1 ? 6 : 0);
        rect(g, x, 70, 5, 14, THRONES[i]); poly(g, [x, 84, x + 2.5, 88, x + 5, 84], THRONES[i]);
      }
      for (const x of [cx - 26, cx - 12, cx + 8, cx + 22]) for (const y of [92, 104]) rect(g, x, y, 3, 6, '#3a4a7a');
      rect(g, cx - 7, 110, 14, 12, '#6b4a3a'); ell(g, cx, 110, 7, 6, '#6b4a3a'); rect(g, cx - 1, 106, 1, 16, '#4a3226');
      tower(g, cx - 80, 84, 142, 18, STONE, ROOF, THRONES[0]);
      tower(g, cx + 62, 84, 142, 18, STONE, ROOF, THRONES[1]);
      // chão
      grassTexture(g, R, 0, 140, SW, 40, '#8fd06a');
      poly(g, [cx - 8, 140, cx + 8, 140, cx + 40, SH, cx - 40, SH], '#e8dcc0');
      poly(g, [cx + 4, 140, cx + 8, 140, cx + 40, SH, cx + 26, SH], '#d8ccb0');
      flowers(g, R, 0, 146, 110, 30, 40); flowers(g, R, 220, 146, 100, 30, 40);
      tree(g, 22, 178, 1.6); tree(g, 52, 160, 1.1, '#5cbd5c'); tree(g, 296, 178, 1.7, '#3f9a5a'); tree(g, 266, 158, 1.0);
    },
    noite(g, R) {
      stars(g, R, 80, 80); moon(g, 60, 26, 10);
      const cx = 168;
      for (const x of [cx - 26, cx - 12, cx + 8, cx + 22]) for (const y of [92, 104]) { glow(g, x + 1, y + 3, 5, '#ffcf6a'); rect(g, x, y, 3, 6, '#ffd27a'); }
      for (const [x, y] of [[cx - 42, 80], [cx + 40, 80], [cx - 72, 100], [cx + 70, 100], [cx - 1, 50]]) { glow(g, x, y + 2, 5, '#ffcf6a'); rect(g, x - 1, y, 3, 5, '#ffd27a'); }
    },
  },

  jardim: {
    base(g, R) {
      sky(g, '#5aa0ea', '#d8f0ff', 60);
      rect(g, 0, 20, SW, 70, STONE2);
      for (let x = 10; x < SW; x += 40) { rect(g, x, 34, 14, 24, '#5a7ab8'); ell(g, x + 7, 34, 7, 6, '#5a7ab8'); rect(g, x + 6, 28, 2, 30, STONE2); }
      battlement(g, 0, 20, SW, STONE2);
      rect(g, 0, 58, SW, 3, shade(STONE2, 0.15));
      grassTexture(g, R, 0, 88, SW, 92, '#8fd06a');
      for (const x of [20, 250]) { rect(g, x, 80, 50, 12, '#3f9a4a'); rect(g, x, 80, 50, 3, '#5cbd5c'); }
      ell(g, 160, 150, 80, 22, '#e8dcc0');
      ell(g, 160, 128, 34, 10, '#c8bca0'); ell(g, 160, 126, 32, 9, STONE); ell(g, 160, 125, 26, 6, '#5ab0ff'); ell(g, 156, 124, 10, 2, '#bfe6ff');
      rect(g, 156, 100, 8, 24, STONE); rect(g, 160, 100, 4, 24, STONE2); ell(g, 160, 100, 12, 4, STONE);
      for (let i = 0; i < 5; i++) rect(g, 150 + i * 5, 104 + (i % 2) * 3, 1, 18, '#9fd8ff');
      flowers(g, R, 0, 98, 120, 60, 90); flowers(g, R, 210, 98, 110, 60, 90);
      tree(g, 30, 150, 1.4); tree(g, 290, 150, 1.5, '#5cbd5c'); tree(g, 100, 104, 0.9, '#3f9a5a', true);
    },
    noite(g, R) { stars(g, R, 40, 20); for (let x = 10; x < SW; x += 40) { glow(g, x + 7, 44, 7, '#ffcf6a'); rect(g, x + 2, 36, 10, 20, '#ffd27a'); rect(g, x + 6, 28, 2, 30, '#6a6a8a'); } },
  },

  patio: {
    base(g, R) {
      sky(g, '#5aa0ea', '#d8f0ff', 70);
      cloud(g, 220, 18, 0.8);
      rect(g, 0, 40, SW, 52, STONE2); battlement(g, 0, 40, SW, STONE2);
      tower(g, 24, 30, 92, 22, STONE, ROOF, THRONES[1]); tower(g, 274, 30, 92, 22, STONE, ROOF, THRONES[0]);
      for (const x of [90, 150, 210]) { rect(g, x, 50, 10, 26, THRONES[(x / 60 | 0) % 4]); poly(g, [x, 76, x + 5, 81, x + 10, 76], THRONES[(x / 60 | 0) % 4]); }
      rect(g, 0, 92, SW, 88, '#ecd9a0'); ditherRect(g, 0, 92, SW, 88, '#dcc68a', 0.3);
      for (let i = 0; i < 60; i++) rect(g, R() * SW | 0, 95 + R() * 85 | 0, 2, 1, '#c8b07a');
      for (const [x, y, s] of [[70, 150, 1.2], [250, 140, 1], [170, 120, 0.8]]) {
        rect(g, x - 1 * s, y - 30 * s, 3 * s, 30 * s, '#8a6a4a'); rect(g, x - 10 * s, y - 22 * s, 20 * s, 3 * s, '#8a6a4a');
        ell(g, x, y - 32 * s, 6 * s, 6 * s, '#d8b880'); ell(g, x - 1, y - 33 * s, 3 * s, 3 * s, '#e8cc98');
        ell(g, x, y - 18 * s, 7 * s, 9 * s, '#d8b880');
      }
      rect(g, 290, 100, 24, 40, '#7a5236'); for (let i = 0; i < 4; i++) rect(g, 293 + i * 5, 96, 2, 40, '#b8b8c8');
    },
  },

  sala: {
    base(g, R) {
      rect(g, 0, 0, SW, SH, '#d8ccb0');
      rect(g, 0, 0, SW, 100, '#e8dcc4');
      for (let y = 0; y < 100; y += 8) rect(g, 0, y, SW, 1, '#d4c6aa');
      // vitral
      ell(g, 160, 40, 30, 30, '#8a7a5a'); ell(g, 160, 40, 27, 27, '#6aa8e8');
      for (let a = 0; a < 8; a++) { g.strokeStyle = '#8a7a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(160, 40); g.lineTo(160 + Math.cos(a * Math.PI / 4) * 27, 40 + Math.sin(a * Math.PI / 4) * 27); g.stroke(); }
      for (let a = 0; a < 4; a++) { ell(g, 160 + Math.cos(a * Math.PI / 2 + 0.4) * 15, 40 + Math.sin(a * Math.PI / 2 + 0.4) * 15, 5, 5, THRONES[a]); }
      ell(g, 160, 40, 7, 7, '#f0c040'); ell(g, 160, 40, 4, 4, '#fff3b0');
      // colunas e estandartes
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const x = 160 + s * (130 - i * 26), w = 16 - i * 2, top = 8 + i * 6, bot = 130 - i * 8;
        rect(g, x - w / 2, top, w, bot - top, STONE); rect(g, x - w / 2, top, w / 4, bot - top, '#fffaf0'); rect(g, x + w / 4, top, w / 4, bot - top, STONE2);
        rect(g, x - w / 2 - 2, top, w + 4, 4, STONE2); rect(g, x - w / 2 - 2, bot - 4, w + 4, 4, STONE2);
        if (i < 3) { const bx = x - s * (w / 2 + 8) - 4; rect(g, bx, top + 20, 9, 36 - i * 6, THRONES[i + (s > 0 ? 1 : 0)]); poly(g, [bx, top + 56 - i * 6, bx + 4.5, top + 62 - i * 6, bx + 9, top + 56 - i * 6], THRONES[i + (s > 0 ? 1 : 0)]); }
      }
      // piso em perspectiva (xadrez)
      for (let row = 0; row < 10; row++) {
        const y0 = 100 + row * row * 0.8 + row * 1.5, y1 = 100 + (row + 1) * (row + 1) * 0.8 + (row + 1) * 1.5;
        const n = 14;
        for (let k = -n; k < n; k++) {
          const w0 = 12 + row * 3, w1 = 12 + (row + 1) * 3;
          const col = (k + row) % 2 ? '#e8dcc0' : '#b8a684';
          poly(g, [160 + k * w0, y0, 160 + (k + 1) * w0, y0, 160 + (k + 1) * w1, y1, 160 + k * w1], col);
        }
      }
      poly(g, [150, 100, 170, 100, 196, SH, 124, SH], '#9a2236'); poly(g, [152, 100, 155, 100, 128, SH, 124, SH], '#c83a4e');
      rect(g, 110, 96, 100, 6, '#c8b898'); rect(g, 110, 96, 100, 2, '#e8dcc0');
    },
  },

  biblioteca: {
    base(g, R) {
      rect(g, 0, 0, SW, SH, '#5a3a28');
      const books = ['#a83a3a', '#3a6aa8', '#3a8a4a', '#c8a03a', '#7a4aa0', '#d8d0c0', '#8a5a3a'];
      for (let sh = 0; sh < 3; sh++) {
        const x0 = sh * 110 + (sh === 1 ? 70 : 0), w = sh === 1 ? 40 : 100;
        if (sh === 1) continue;
        rect(g, x0, 0, w, 150, '#6b4630');
        for (let y = 10; y < 140; y += 26) {
          rect(g, x0 + 4, y, w - 8, 22, '#3a2418');
          let x = x0 + 5;
          while (x < x0 + w - 8) { const bw = 3 + (R() * 4 | 0), bh = 14 + (R() * 7 | 0); const col = books[R() * books.length | 0]; rect(g, x, y + 22 - bh, bw, bh, col); rect(g, x, y + 22 - bh, 1, bh, light(col, 0.3)); rect(g, x, y + 24 - bh, bw, 1, '#f0c040'); x += bw + (R() < 0.15 ? 3 : 0); }
          rect(g, x0 + 2, y + 22, w - 4, 4, '#8a5a3a');
        }
      }
      // janela central com luz
      rect(g, 120, 10, 80, 100, '#4a3020'); rect(g, 126, 16, 68, 88, '#9fd0ff'); ditherGradient(g, 126, 16, 68, 88, [[0, '#7ab8f0'], [1, '#e0f4ff']], 5);
      rect(g, 158, 16, 4, 88, '#4a3020'); rect(g, 126, 58, 68, 4, '#4a3020');
      g.globalAlpha = 0.18; poly(g, [126, 104, 194, 104, 240, SH, 90, SH], '#fff6c0'); g.globalAlpha = 1;
      rect(g, 0, 150, SW, 30, '#7a4e32'); for (let x = 0; x < SW; x += 20) rect(g, x, 150, 1, 30, '#5a3a28');
      rect(g, 120, 136, 80, 8, '#8a5a3a'); rect(g, 124, 144, 4, 20, '#6b4630'); rect(g, 192, 144, 4, 20, '#6b4630');
      rect(g, 140, 128, 18, 8, '#e8e0c8'); rect(g, 149, 128, 1, 8, '#c8b898');
      rect(g, 176, 126, 3, 10, '#f0e8d0'); ell(g, 177.5, 124, 1.5, 2.5, '#ffcf3a');
      // escada
      g.strokeStyle = '#a07a52'; g.lineWidth = 2; g.beginPath(); g.moveTo(60, 160); g.lineTo(80, 10); g.moveTo(74, 160); g.lineTo(94, 10); g.stroke();
      for (let y = 20; y < 160; y += 14) { const t = (160 - y) / 150; rect(g, 60 + t * 20, y, 15, 2, '#a07a52'); }
    },
    noite(g) { glow(g, 177, 124, 10, '#ffcf6a'); ell(g, 177.5, 124, 1.5, 2.5, '#ffcf3a'); },
  },

  aposentos: {
    base(g, R, hora) {
      rect(g, 0, 0, SW, SH, '#c8b8a0'); ditherRect(g, 0, 0, SW, 130, '#bcaa90', 0.25);
      rect(g, 0, 130, SW, 50, '#8a6a4a'); for (let x = 0; x < SW; x += 24) rect(g, x, 130, 1, 50, '#6b4e36');
      rect(g, 0, 128, SW, 3, '#6b4e36');
      // janela
      rect(g, 196, 30, 60, 56, '#6b4e36');
      const skyTop = hora === 'amanhecer' ? '#e89aa0' : '#7ab8f0', skyBot = hora === 'amanhecer' ? '#ffd8a0' : '#d8f0ff';
      ditherGradient(g, 200, 34, 52, 48, [[0, skyTop], [1, skyBot]], 5);
      rect(g, 225, 34, 2, 48, '#6b4e36'); rect(g, 200, 57, 52, 2, '#6b4e36');
      tower(g, 230, 62, 82, 6, STONE, ROOF);
      // cama simples
      rect(g, 30, 110, 120, 30, '#6b4e36'); rect(g, 34, 100, 112, 22, '#e8e0d0'); rect(g, 70, 100, 76, 24, '#4a5a8a'); rect(g, 70, 100, 76, 3, '#6a7ab0');
      ell(g, 50, 104, 14, 6, '#ffffff'); rect(g, 26, 88, 8, 52, '#6b4e36');
      // baú, mesa, vela
      rect(g, 170, 112, 40, 26, '#8a5a3a'); rect(g, 170, 112, 40, 4, '#a07a52'); rect(g, 188, 120, 4, 4, '#f0c040');
      rect(g, 262, 104, 40, 4, '#8a5a3a'); rect(g, 266, 108, 3, 30, '#6b4e36'); rect(g, 296, 108, 3, 30, '#6b4e36');
      rect(g, 278, 94, 4, 10, '#f0e8d0'); ell(g, 280, 92, 1.5, 2.5, '#ffcf3a');
      rect(g, 266, 98, 10, 6, '#c8b898'); // livro
      rect(g, 40, 40, 30, 22, '#8a6a4a'); rect(g, 42, 42, 26, 18, '#e8dcc0'); // quadro de tarefas
      for (let i = 0; i < 4; i++) rect(g, 45, 45 + i * 4, 14 + (i % 2) * 6, 1, '#8a7a6a');
    },
    noite(g, R) {
      ditherGradient(g, 200, 34, 52, 48, [[0, '#101040'], [1, '#2a2a6a']], 4);
      rect(g, 225, 34, 2, 48, '#3a3050'); rect(g, 200, 57, 52, 2, '#3a3050');
      for (let i = 0; i < 8; i++) rect(g, 202 + R() * 48 | 0, 36 + R() * 20 | 0, 1, 1, '#ffffff');
      glow(g, 280, 92, 26, '#ffbf5a'); ell(g, 280, 92, 1.5, 2.5, '#ffdf6a');
    },
  },

  quarto_klaus: {
    base(g, R) {
      rect(g, 0, 0, SW, SH, '#e8e0f0'); ditherRect(g, 0, 0, SW, 120, '#dcd2e8', 0.2);
      for (let x = 0; x < SW; x += 32) rect(g, x, 0, 2, 120, '#d0c4e0');
      for (const x of [30, 230]) {
        rect(g, x, 14, 60, 90, '#c8b8a0'); ditherGradient(g, x + 4, 18, 52, 82, [[0, '#6aaaf0'], [1, '#d8f0ff']], 5);
        rect(g, x + 29, 18, 2, 82, '#c8b8a0'); cloud(g, x + 14, 40, 0.35);
        rect(g, x - 8, 8, 14, 100, '#5a8ad0'); rect(g, x + 54, 8, 14, 100, '#5a8ad0'); rect(g, x - 8, 8, 4, 100, '#7ab0ee'); rect(g, x + 54, 8, 4, 100, '#7ab0ee');
      }
      rect(g, 0, 120, SW, 60, '#a8845a'); ditherRect(g, 0, 120, SW, 60, '#9a7a52', 0.2);
      ell(g, 160, 152, 110, 20, '#4a6ab0'); ell(g, 160, 152, 100, 16, '#6a8ad0'); ell(g, 160, 152, 30, 5, '#9fd8ff');
      // cama de dossel
      rect(g, 116, 30, 4, 100, '#8a6a4a'); rect(g, 200, 30, 4, 100, '#8a6a4a'); rect(g, 112, 26, 96, 8, '#5a8ad0');
      rect(g, 120, 34, 80, 6, '#7ab0ee'); for (let x = 120; x < 200; x += 8) poly(g, [x, 40, x + 4, 46, x + 8, 40], '#7ab0ee');
      rect(g, 120, 96, 80, 28, '#eef1f8'); rect(g, 140, 96, 60, 28, '#7ab8ee'); rect(g, 140, 96, 60, 3, '#9fd8ff'); ell(g, 130, 100, 9, 5, '#ffffff');
      rect(g, 120, 60, 80, 40, '#d8ccb0');
    },
  },

  telhado: {
    base(g, R) {
      ditherGradient(g, 0, 0, SW, SH, [[0, '#0c0c30'], [0.6, '#2a2a6a'], [1, '#4a3a7a']], 10);
      stars(g, R, 140, 120);
      moon(g, 250, 40, 16);
      // cidade e torres ao longe
      for (let i = 0; i < 26; i++) { const x = i * 13, h = 8 + R() * 18; rect(g, x, 130 - h, 12, h + 10, '#1c1a40'); if (R() < 0.6) rect(g, x + 4, 132 - h + 4, 2, 2, '#ffd27a'); }
      tower(g, 60, 70, 140, 12, '#2a2850', '#1c1c48'); rect(g, 65, 80, 2, 3, '#ffd27a');
      // telhado em primeiro plano
      poly(g, [0, 150, SW, 120, SW, SH, 0, SH], '#3a4680');
      for (let i = 0; i < 16; i++) { g.strokeStyle = '#2a3468'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 154 + i * 4); g.lineTo(SW, 124 + i * 4); g.stroke(); }
      rect(g, 0, 148, SW, 0, '#000');
      g.strokeStyle = '#5a68a8'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 150); g.lineTo(SW, 120); g.stroke();
    },
  },

  primavera: {
    base(g, R) {
      sky(g, '#7ab0f0', '#ffe0ec', 100);
      cloud(g, 40, 20, 0.7); cloud(g, 250, 30, 0.6);
      mountains(g, R, 92, '#a8b8e0');
      hills(g, 92, '#94d070', 4, 0.04, 2);
      grassTexture(g, R, 0, 96, SW, 84, '#86c862');
      // árvores floridas ao fundo
      for (let i = 0; i < 9; i++) tree(g, 10 + i * 38, 100 + (i % 2) * 4, 1.1, '#4fae4f', true);
      // círculo de pedra
      ell(g, 160, 148, 120, 28, '#d8ccb0'); ell(g, 160, 148, 112, 24, '#e8dcc0'); ell(g, 160, 150, 40, 10, '#f1ead8');
      for (let a = 0; a < 4; a++) ell(g, 160 + Math.cos(a * Math.PI / 2 + 0.8) * 26, 150 + Math.sin(a * Math.PI / 2 + 0.8) * 6, 4, 2, ['#ff9ac0', '#ffd84a', '#ff9a5d', '#9fd8ff'][a]);
      flowers(g, R, 0, 160, 50, 18, 20, ['#ff9ac0', '#ffffff']); flowers(g, R, 270, 160, 50, 18, 20, ['#ff9ac0', '#ffffff']);
      tree(g, 14, 178, 1.6, '#4fae4f', true); tree(g, 306, 178, 1.7, '#4fae4f', true);
      for (let i = 0; i < 50; i++) rect(g, R() * SW | 0, R() * 170 | 0, 2, 1, '#ffc0d8');
    },
  },

  mapa: {
    base(g, R) {
      ditherGradient(g, 0, 0, SW, SH, [[0, '#3a86c8'], [0.5, '#4a9ad8'], [1, '#3a86c8']], 8);
      for (let i = 0; i < 40; i++) rect(g, R() * SW | 0, R() * SH | 0, 4, 1, '#7ab8e8');
      // Feéra ao norte
      ell(g, 160, -6, 70, 14, '#c9b6e8'); ell(g, 160, -8, 64, 10, '#d8c8f0');
      // ilha de Gaia
      const pts = [];
      for (let a = 0; a < Math.PI * 2; a += 0.12) {
        const r = 1 + Math.sin(a * 3 + 1) * 0.06 + Math.sin(a * 7) * 0.04 + (R() - 0.5) * 0.03;
        pts.push(160 + Math.cos(a) * 118 * r, 92 + Math.sin(a) * 78 * r);
      }
      poly(g, pts.map((v, i) => i % 2 ? v + 3 : v), '#2a6aa8');
      poly(g, pts, '#e8d89a');
      poly(g, pts.map((v, i) => i % 2 ? 92 + (v - 92) * 0.96 : 160 + (v - 160) * 0.96), '#9ed37a');
      // deserto central-leste
      ell(g, 220, 112, 34, 20, '#e8d49a'); ell(g, 214, 108, 20, 10, '#f0dca8');
      // montanhas
      for (const [x, y] of [[90, 60], [102, 56], [114, 62], [230, 50], [242, 46]]) { poly(g, [x - 8, y + 6, x, y - 8, x + 8, y + 6], '#8a7a6a'); poly(g, [x, y - 8, x + 8, y + 6, x + 2, y + 6], '#6a5a4a'); poly(g, [x - 3, y - 3, x, y - 8, x + 3, y - 3], '#ffffff'); }
      // florestas
      for (let i = 0; i < 26; i++) { const x = 60 + R() * 60, y = 110 + R() * 40; ell(g, x, y, 4, 4, '#3f8a3a'); ell(g, x - 1, y - 1, 2, 2, '#5cad4a'); }
      for (let i = 0; i < 14; i++) { const x = 140 + R() * 40, y = 30 + R() * 16; ell(g, x, y, 4, 4, '#4f9a5a'); }
      // rio
      g.strokeStyle = '#4a9ad8'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 92); g.bezierCurveTo(130, 110, 100, 120, 64, 128); g.stroke();
      // ilhas a oeste
      ell(g, 34, 122, 7, 5, '#9ed37a'); ell(g, 44, 136, 4, 3, '#9ed37a');
    },
  },
};

// Pedestais da cerimônia (posição em % da tela, para posicionar as criaturas).
export function ceremonySlots(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const a = Math.PI * (1.05 + t * 0.9);
    out.push({ x: 50 + Math.cos(a) * 40, y: 74 + Math.sin(a) * 15 });
  }
  return out;
}
export const SCENE_IDS = Object.keys(SCENES);

// Cristal do Teste de Potencial, numa cor.
import { pixelize } from './px.js';
export function crystalURL(color) {
  return cached('crystal:' + color, () => {
    const c = canvas(32, 56), g = c.getContext('2d');
    ell(g, 16, 50, 13, 5, '#d8ccb0'); rect(g, 6, 40, 20, 10, '#f1ead8'); rect(g, 6, 40, 5, 10, '#fffaf0'); rect(g, 20, 40, 6, 10, '#d8ccb0');
    poly(g, [16, 2, 27, 20, 16, 40, 5, 20], color);
    poly(g, [16, 2, 27, 20, 16, 22], light(color, 0.45));
    poly(g, [16, 22, 27, 20, 16, 40], shade(color, 0.25));
    poly(g, [16, 2, 16, 22, 5, 20], light(color, 0.2));
    rect(g, 11, 12, 2, 5, '#ffffff');
    return pixelize(c, { palette: [color, light(color, 0.45), shade(color, 0.25), light(color, 0.2), '#ffffff', '#d8ccb0', '#f1ead8', '#fffaf0'] }).toDataURL();
  });
}
