// Ferramentas de pixel art feitas em código.
// Desenhamos com formas suaves numa tela pequena e depois "pixelizamos":
// limiar de transparência, cores presas a uma paleta e contorno de 1 pixel.

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// ── cores ──
export function hex2rgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgb2hex([r, g, b]) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, t) {
  const A = hex2rgb(a), B = hex2rgb(b);
  return rgb2hex(A.map((v, i) => v + (B[i] - v) * t));
}
// sombra: escurece puxando para um tom frio; luz: clareia puxando para quente
export const shade = (c, t = 0.28) => mix(c, '#2a1f4a', t);
export const light = (c, t = 0.3) => mix(c, '#fff6e0', t);
export const OUTLINE = '#1c1428';

// ── pós-processamento ──
// palette: lista de hex; outline: cor do contorno (null = sem contorno)
export function pixelize(c, { palette = null, outline = OUTLINE, threshold = 100, innerOutline = false } = {}) {
  const g = c.getContext('2d');
  const { width: w, height: h } = c;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const pal = palette ? [...new Set(palette)].map(hex2rgb) : null;
  const solid = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    if (d[i + 3] < threshold) { d[i + 3] = 0; continue; }
    d[i + 3] = 255;
    solid[p] = 1;
    if (pal) {
      let best = 0, bd = 1e9;
      for (let k = 0; k < pal.length; k++) {
        const q = pal[k];
        const dr = d[i] - q[0], dg = d[i + 1] - q[1], db = d[i + 2] - q[2];
        const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
        if (dist < bd) { bd = dist; best = k; }
      }
      d[i] = pal[best][0]; d[i + 1] = pal[best][1]; d[i + 2] = pal[best][2];
    }
  }
  if (outline) {
    const o = hex2rgb(outline);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (solid[p]) continue;
      const n = (x > 0 && solid[p - 1]) || (x < w - 1 && solid[p + 1]) || (y > 0 && solid[p - w]) || (y < h - 1 && solid[p + w]);
      if (n) { const i = p * 4; d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255; }
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Matriz de Bayer 4x4 para pontilhado.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

// Degradê vertical em faixas, com pontilhado entre elas (estilo 16 bits).
export function ditherGradient(g, x0, y0, w, h, stops, bands = 10) {
  // stops: [[t, hex], ...] ordenados
  const cols = [];
  for (let i = 0; i <= bands; i++) cols.push(hex2rgb(sample(stops, i / bands)));
  const img = g.getImageData(x0, y0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const t = (y / Math.max(1, h - 1)) * bands;
    const b = Math.floor(t), f = t - b;
    for (let x = 0; x < w; x++) {
      const c = cols[Math.min(bands, f > bayer(x + x0, y + y0) ? b + 1 : b)];
      const i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(img, x0, y0);
}
function sample(stops, t) {
  for (let i = 0; i < stops.length - 1; i++) {
    const [ta, ca] = stops[i], [tb, cb] = stops[i + 1];
    if (t <= tb) return mix(ca, cb, (t - ta) / Math.max(1e-6, tb - ta));
  }
  return stops[stops.length - 1][1];
}

// Pontilhado de uma cor sobre uma região (para sombras suaves em cenários).
export function ditherRect(g, x0, y0, w, h, color, amount) {
  const [r, gg, b] = hex2rgb(color);
  const img = g.getImageData(x0, y0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (bayer(x + x0, y + y0) < amount) {
      const i = (y * w + x) * 4;
      if (d[i + 3] === 0) continue;
      d[i] = r; d[i + 1] = gg; d[i + 2] = b;
    }
  }
  g.putImageData(img, x0, y0);
}

// Aleatório determinístico (para cenários iguais a cada carregamento).
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Formas
export function ell(g, x, y, rx, ry, color, rot = 0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  g.fill();
}
export function poly(g, pts, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fill();
}
export function rect(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

// Cache de imagens (dataURL) geradas.
const cache = new Map();
export function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}
export function clearCache(prefix) { for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k); }
