// Batalha tática em 2D: tabuleiro isométrico com alturas, duplas (personagem +
// criatura), vínculo, habilidades de guerreiro e golpes com alcances diferentes.
import { CREATURES, MOVES } from '../data/creatures.js';
import { CHARACTERS } from '../data/characters.js';
import { TYPES, effectiveness } from '../data/types.js';
import { creatureCanvas, creatureURL } from '../art/creatures.js';
import { faceURL } from '../art/portraits.js';
import { canvas as mkCanvas, hex2rgb, shade, light, bayer } from '../art/px.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';

// ── mapas: terreno (g grama, f flores, s areia, a água, p pedra) e altura (0-2) ──
const MAPS = {
  patio: {
    t: ['sssgggggss', 'sggfgpggss', 'sggggggfgs', 'ggpaaggggs', 'gggaaggpgs', 'sgfgggggfs', 'ssggggggss', 'sssggggsss'],
    h: ['0000110000', '0001110000', '0001100000', '0000000110', '0000000110', '0000000000', '0000000000', '0000000000'],
  },
  treino: {
    t: ['ssssssss', 'ssgssgss', 'sggpgggs', 'sggggggs', 'sgggpggs', 'ssggggss', 'ssssssss'],
    h: ['00000000', '00000000', '00011000', '00011000', '00000000', '00000000', '00000000'],
  },
};
const TILE = {
  g: ['#8fd06a', '#80c45e'], f: ['#9ad874', '#8bcc66'], s: ['#ecd9a0', '#e2cd92'],
  a: ['#4ea6f0', '#5ab0ff'], p: ['#8fd06a', '#80c45e'],
};
const TW = 16, TH = 8, ZH = 6; // meia largura, meia altura, altura por nível

// ── fonte de dígitos 3x5 ──
const DIG = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111',
  '-': '000000111000000', '+': '000010111010000', '%': '101001010100101',
};
function drawNum(g, str, x, y, color, s = 1) {
  str = String(str);
  const w = str.length * 4 * s - s;
  const x0 = Math.round(x - w / 2);
  for (const [dx, dy, col] of [[-1, 0, '#1c1428'], [1, 0, '#1c1428'], [0, -1, '#1c1428'], [0, 1, '#1c1428'], [0, 0, color]]) {
    g.fillStyle = col;
    [...str].forEach((ch, i) => {
      const b = DIG[ch]; if (!b) return;
      for (let k = 0; k < 15; k++) if (b[k] === '1') g.fillRect(x0 + i * 4 * s + (k % 3) * s + dx * s, Math.round(y) + Math.floor(k / 3) * s + dy * s, s, s);
    });
  }
}

const manhattan = (a, x, y) => Math.abs(a.x - x) + Math.abs(a.y - y);

export function createBattle({ mapa = 'patio', aliados, inimigos, onEnd, titulo = 'Batalha', objetivo = 'Renda todas as duplas adversárias.', forcaInimiga = 1, turnosMax = 12, dicas = null }) {
  const M = MAPS[mapa];
  const W = M.t[0].length, H = M.t.length;
  const terr = (x, y) => M.t[y][x], hgt = (x, y) => +M.h[y][x];
  const CW = (W + H) * TW + 48, CH = (W + H) * TH + 3 * ZH + 70;
  const ox = H * TW + 24, oy = 52;
  const iso = (x, y, h = hgt(x, y)) => ({ x: ox + (x - y) * TW, y: oy + (x + y) * TH - h * ZH });

  // ── DOM ──
  const root = document.getElementById('screen');
  root.innerHTML = '';
  const wrap = ui.el('div', 'battle');
  const cv = mkCanvas(CW, CH);
  cv.className = 'b-canvas px';
  const g = cv.getContext('2d');
  wrap.appendChild(cv);
  wrap.insertAdjacentHTML('beforeend', `
    <div class="b-top"><b>${ui.esc(titulo)}</b><span class="b-obj">${ui.esc(objetivo)}</span><span class="b-turn"></span></div>
    <div class="b-help"></div>
    <div class="b-card hidden"></div>
    <div class="b-cmd hidden"></div>
    <div class="b-preview hidden"></div>
    <div class="b-btns"><button class="btn small ghost b-types">🔥 Tipos</button><button class="btn b-end">Encerrar turno</button></div>`);
  root.appendChild(wrap);
  root.classList.remove('hidden');
  const $ = s => wrap.querySelector(s);
  const help = $('.b-help'), card = $('.b-card'), cmd = $('.b-cmd'), preview = $('.b-preview'), endBtn = $('.b-end');
  $('.b-types').onclick = () => ui.openTypes();
  const setHelp = t => { help.textContent = t; help.style.display = t ? '' : 'none'; };

  function fitCanvas() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.max(1, Math.min(vw / CW, (vh - 40) / CH));
    cv.style.width = CW * s + 'px';
    cv.style.height = CH * s + 'px';
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  // ── tiles pré-renderizados (pixel a pixel) ──
  const tileCache = new Map();
  function tileSprite(k, h, v) {
    const key = k + h + v;
    if (tileCache.has(key)) return tileCache.get(key);
    const depth = 4 + h * ZH;
    const c = mkCanvas(TW * 2 + 1, TH * 2 + depth + 1);
    const t = c.getContext('2d');
    const img = t.createImageData(c.width, c.height), d = img.data;
    const base = hex2rgb(TILE[k][v]);
    const side = k === 's' ? '#c8b07a' : k === 'a' ? '#2f7fc8' : '#7a5a3a';
    const L = hex2rgb(light(side, 0.1)), R = hex2rgb(shade(side, 0.25));
    const dark = hex2rgb(shade(TILE[k][v], 0.18)), lit = hex2rgb(light(TILE[k][v], 0.2));
    const put = (x, y, col) => { const i = (y * c.width + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; };
    for (let y = 0; y <= TH * 2; y++) for (let x = 0; x <= TW * 2; x++) {
      const inside = Math.abs(x - TW) / TW + Math.abs(y - TH) / TH <= 1;
      if (!inside) continue;
      let col = base;
      const n = bayer(x * 3 + v, y * 5);
      if (k === 'g' || k === 'f' || k === 'p') { if (n < 0.12) col = dark; else if (n > 0.94) col = lit; }
      if (k === 's' && n < 0.1) col = dark;
      if (k === 'a' && (x + y * 2) % 9 === 0) col = lit;
      const edge = Math.abs(x - TW) / TW + Math.abs(y - TH) / TH > 0.9;
      if (edge && y > TH) col = dark;
      put(x, y, col);
    }
    for (let x = 0; x <= TW * 2; x++) {
      const ey = x <= TW ? TH + Math.round(x / 2) : TH + Math.round((TW * 2 - x) / 2);
      for (let y = ey + 1; y <= ey + depth && y < c.height; y++) put(x, y, x <= TW ? L : R);
    }
    t.putImageData(img, 0, 0);
    if (k === 'f') {
      const cols = ['#ff7aa8', '#ffd84a', '#ffffff'];
      for (let i = 0; i < 4; i++) { t.fillStyle = cols[i % 3]; t.fillRect(8 + ((i * 7 + v * 5) % 16), 5 + ((i * 3) % 6), 1, 1); }
    }
    tileCache.set(key, c);
    return c;
  }
  const rockSprite = (() => {
    const c = mkCanvas(20, 16), t = c.getContext('2d');
    t.fillStyle = '#1c1428'; t.beginPath(); t.ellipse(10, 9, 9, 7, 0, 0, Math.PI * 2); t.fill();
    t.fillStyle = '#8a8288'; t.beginPath(); t.ellipse(10, 9, 8, 6, 0, 0, Math.PI * 2); t.fill();
    t.fillStyle = '#a8a0a6'; t.beginPath(); t.ellipse(8, 7, 5, 3, 0, 0, Math.PI * 2); t.fill();
    t.fillStyle = '#6a6268'; t.fillRect(10, 11, 6, 2);
    return c;
  })();

  // ── unidades ──
  const units = [];
  function makeUnit(def, lado) {
    const c = CREATURES[def.criatura];
    const vinc = def.vinculo ?? 50;
    const mult = 0.8 + 0.4 * vinc / 100;
    const st = {};
    for (const k of ['atq', 'def', 'mag', 'res', 'vel']) st[k] = Math.round(c.stats[k] * mult);
    st.mov = c.stats.mov;
    const maxpv = Math.round((c.stats.pv * 1.3 + 20) * (0.9 + 0.2 * vinc / 100));
    const sprite = creatureCanvas(def.criatura, 40);
    const u = { ...def, lado, c, st, maxpv, pv: maxpv, vinc, sprite, white: null, hab: CHARACTERS[def.personagem]?.habilidade, habUsada: false,
      buffs: { atk: 0, def: 0, mov: 0, foco: false }, agiu: false, vivo: true, phase: Math.random() * 6, px: 0, py: 0, flash: 0, alpha: 1 };
    const p = iso(u.x, u.y); u.px = p.x; u.py = p.y;
    units.push(u);
    return u;
  }
  aliados.forEach(d => makeUnit(d, 'aliado'));
  inimigos.forEach(d => makeUnit(d, 'inimigo'));
  function whiteOf(u) {
    if (u.white) return u.white;
    const c = mkCanvas(u.sprite.width, u.sprite.height), t = c.getContext('2d');
    t.drawImage(u.sprite, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = '#ffffff'; t.fillRect(0, 0, c.width, c.height);
    return (u.white = c);
  }

  const unitAt = (x, y) => units.find(u => u.vivo && u.x === x && u.y === y);
  const isAir = u => u.c.tipos.includes('vento');
  const passable = (u, fx, fy, x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const k = terr(x, y);
    if (k === 'p') return false;
    if (k === 'a' && !u.c.tipos.some(t => t === 'agua' || t === 'vento')) return false;
    if (!isAir(u) && Math.abs(hgt(x, y) - hgt(fx, fy)) > 1) return false;
    return true;
  };
  function reach(u) {
    const mov = u.st.mov + u.buffs.mov;
    const dist = new Map([[u.x + ',' + u.y, 0]]), par = new Map();
    const q = [[u.x, u.y]];
    while (q.length) {
      const [x, y] = q.shift();
      const d = dist.get(x + ',' + y);
      if (d >= mov) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (dist.has(k) || !passable(u, x, y, nx, ny)) continue;
        const o = unitAt(nx, ny);
        if (o && o.lado !== u.lado) continue;
        dist.set(k, d + 1); par.set(k, x + ',' + y); q.push([nx, ny]);
      }
    }
    const tiles = [...dist.keys()].map(k => k.split(',').map(Number)).filter(([x, y]) => !unitAt(x, y) || (x === u.x && y === u.y));
    return { tiles, par };
  }
  function pathTo(par, u, x, y) {
    const out = [];
    let k = x + ',' + y;
    while (k && k !== u.x + ',' + u.y) { out.unshift(k.split(',').map(Number)); k = par.get(k); }
    return out;
  }
  function targetsFor(u, moveId, from = u) {
    const m = MOVES[moveId], out = [];
    if (m.alcance === 'self') return [[from.x, from.y]];
    if (m.alcance === 'linha2' || m.alcance === 'linha3') {
      const n = m.alcance === 'linha2' ? 2 : 3;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 1; i <= n; i++) {
        const x = from.x + dx * i, y = from.y + dy * i;
        if (x < 0 || y < 0 || x >= W || y >= H || terr(x, y) === 'p') break;
        out.push([x, y]);
      }
      return out;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = manhattan(from, x, y), cheb = Math.max(Math.abs(from.x - x), Math.abs(from.y - y));
      if ((m.alcance === 'adj' && d === 1) || (m.alcance === 'diag' && cheb === 1) || (m.alcance === 'dist2' && d === 2) || (m.alcance === 'cruz' && d >= 1 && d <= 2)) out.push([x, y]);
    }
    return out;
  }
  const affected = (moveId, tx, ty) => MOVES[moveId].alcance === 'cruz' ? [[tx, ty], [tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]] : [[tx, ty]];
  function calc(a, d, moveId, rand = true) {
    const m = MOVES[moveId];
    let eff = effectiveness(m.tipo, d.c.tipos);
    if (a.buffs.foco && eff > 0 && eff < 1) eff = 1;
    const A = (m.cat === 'fis' ? a.st.atq : a.st.mag) * (1 + 0.3 * (a.buffs.atk > 0));
    const D = (m.cat === 'fis' ? d.st.def : d.st.res) * (1 + 0.5 * (d.buffs.def > 0));
    const stab = a.c.tipos.includes(m.tipo) ? 1.2 : 1;
    const alto = hgt(a.x, a.y) > hgt(d.x, d.y) ? 1.15 : 1;
    const flor = terr(a.x, a.y) === 'f' && m.tipo === 'grama' ? 1.2 : 1;
    const foco = a.buffs.foco ? 1.25 : 1;
    const r = (rand ? 0.92 + Math.random() * 0.16 : 1) * (a.lado === 'inimigo' ? forcaInimiga : 1);
    const dmg = eff === 0 ? 0 : Math.max(1, Math.round(m.poder * 0.5 * (A / D) * eff * stab * alto * flor * foco * r));
    return { dmg, eff };
  }

  if (window.__jogo) window.__battle = { units, iso, CW, CH, cv, reach, targetsFor, affected, unitAt };

  // ── estado da interação ──
  let fase = 'jogador', turno = 1;
  let sel = null, modo = null, origem = null, golpeSel = null, alcance = null, pend = null;
  let hl = { move: [], atk: [], area: [], sel: null };
  const floats = [], parts = [];

  function showCard(u) {
    if (!u) { card.classList.add('hidden'); return; }
    card.classList.remove('hidden');
    const pc = CHARACTERS[u.personagem];
    const b = u.buffs;
    card.innerHTML = `
      <div class="bc-top"><img class="px" src="${faceURL(u.personagem)}"><img class="px cr" src="${creatureURL(u.criatura, 64)}">
        <div><b>${ui.esc(pc.apelido)}</b> & <b>${ui.esc(u.c.nome)}</b><br>${u.c.tipos.map(ui.typeChip).join(' ')}
        <div class="bc-link">Vínculo <b>${u.vinc}%</b></div></div></div>
      <div class="bc-hp ${u.lado}"><div class="bar"><i style="width:${u.pv / u.maxpv * 100}%"></i></div><b>${u.pv}/${u.maxpv}</b></div>
      <div class="bc-stats"><span>Atq <b>${u.st.atq}</b></span><span>Def <b>${u.st.def}</b></span><span>Míst <b>${u.st.mag}</b></span><span>Res <b>${u.st.res}</b></span><span>Vel <b>${u.st.vel}</b></span><span>Mov <b>${u.st.mov + b.mov}</b></span></div>
      ${u.hab ? `<div class="bc-hab ${u.habUsada ? 'used' : ''}">✦ <b>${ui.esc(u.hab.nome)}</b>: ${ui.esc(u.hab.desc)}${u.habUsada ? ' (usada)' : ''}</div>` : ''}
      ${b.atk || b.def || b.mov || b.foco ? `<div class="bc-buffs">${b.atk ? '⬆ Ataque ' : ''}${b.def ? '🛡 Defesa ' : ''}${b.mov ? '👣 Movimento ' : ''}${b.foco ? '👁 Olhar Atento' : ''}</div>` : ''}`;
  }

  function clearHL() { hl = { move: [], atk: [], area: [], sel: null }; }
  function resetSel() { sel = null; modo = null; golpeSel = null; pend = null; clearHL(); cmd.classList.add('hidden'); preview.classList.add('hidden'); setHelp(dicas?.selecionar || 'Toque numa das suas duplas (marca azul) para mover e agir.'); }

  // ── clique ──
  function pick(ev) {
    const r = cv.getBoundingClientRect();
    const mx = (ev.clientX - r.left) / r.width * CW, my = (ev.clientY - r.top) / r.height * CH;
    for (const u of [...units].reverse()) {
      if (!u.vivo) continue;
      if (Math.abs(mx - u.px) < 11 && my > u.py - 30 && my < u.py + 4) return [u.x, u.y];
    }
    const order = [];
    for (let s = 0; s < W + H - 1; s++) for (let x = 0; x < W; x++) { const y = s - x; if (y >= 0 && y < H) order.push([x, y]); }
    for (const [x, y] of order.reverse()) {
      const p = iso(x, y);
      if (Math.abs(mx - p.x) / TW + Math.abs(my - p.y) / TH <= 1) return [x, y];
    }
    return null;
  }
  cv.addEventListener('pointerdown', ev => {
    if (fase !== 'jogador' || ui.isDialogOpen() || ui.isPanelOpen()) return;
    const t = pick(ev);
    if (t) clickTile(t[0], t[1]);
  });

  function clickTile(x, y) {
    const u = unitAt(x, y);
    if (!modo) {
      if (u) { showCard(u); audio.sfx('blip'); }
      if (u && u.lado === 'aliado' && !u.agiu) {
        sel = u; origem = { x: u.x, y: u.y }; modo = 'mover';
        alcance = reach(u);
        hl = { move: alcance.tiles, atk: [], area: [], sel: [u.x, u.y] };
        setHelp(dicas?.mover || `Para onde ${u.c.nome} vai? Toque nela mesma para ficar no lugar.`);
      }
      return;
    }
    if (modo === 'mover') {
      if (!alcance.tiles.some(([a, b]) => a === x && b === y)) {
        if (u && u.lado === 'aliado' && !u.agiu) { modo = null; clickTile(x, y); }
        else if (!u) resetSel();
        return;
      }
      const path = pathTo(alcance.par, sel, x, y);
      clearHL();
      modo = 'andando';
      walk(sel, path).then(() => { modo = 'agir'; showCmd(); });
      return;
    }
    if (modo === 'alvo') {
      const ts = targetsFor(sel, golpeSel);
      if (!ts.some(([a, b]) => a === x && b === y)) return;
      const m = MOVES[golpeSel];
      const hits = m.cat === 'sup' ? [sel] : affected(golpeSel, x, y).map(([a, b]) => unitAt(a, b)).filter(t => t && t.lado !== sel.lado);
      if (!hits.length) return;
      if (pend && pend[0] === x && pend[1] === y) { confirmAttack(); return; }
      pend = [x, y];
      hl.area = affected(golpeSel, x, y);
      showPreview(hits);
    }
  }

  function showPreview(hits) {
    const m = MOVES[golpeSel];
    preview.classList.remove('hidden');
    const rows = hits.map(d => {
      const { dmg, eff } = calc(sel, d, golpeSel, false);
      const cls = eff === 0 ? 'weak' : eff > 1 ? 'super' : eff < 1 ? 'weak' : 'normal';
      const lab = eff === 0 ? 'Sem efeito' : eff > 1 ? 'Super eficaz!' : eff < 1 ? 'Reduzido' : 'Normal';
      return `<div class="pv-row"><img class="px" src="${creatureURL(d.criatura, 64)}"><span>${ui.esc(d.c.nome)}</span><b class="t-${cls}">${eff === 0 ? '0' : '≈' + dmg}</b><small class="t-${cls}">${lab}</small><small>${d.pv}/${d.maxpv} PV</small></div>`;
    }).join('');
    preview.innerHTML = `<div class="pv-head">${ui.typeChip(m.tipo)} <b>${ui.esc(m.nome)}</b></div>${rows}
      <div class="pv-btns"><button class="btn small ok">✔ Usar golpe</button><button class="btn small ghost no">✖</button></div>`;
    preview.querySelector('.ok').onclick = confirmAttack;
    preview.querySelector('.no').onclick = () => { pend = null; hl.area = []; preview.classList.add('hidden'); };
    setHelp('Confira o dano previsto. Toque de novo no alvo ou em "Usar golpe".');
  }
  function confirmAttack() {
    const [x, y] = pend;
    preview.classList.add('hidden');
    cmd.classList.add('hidden');
    clearHL();
    modo = 'animando';
    doMove(sel, golpeSel, x, y).then(() => finishUnit(sel));
  }

  function showCmd() {
    cmd.classList.remove('hidden');
    cmd.innerHTML = '';
    showCard(sel);
    setHelp(dicas?.golpe || 'Escolha um golpe.');
    sel.c.golpes.forEach(gid => {
      const m = MOVES[gid];
      const ts = targetsFor(sel, gid);
      const foes = m.cat === 'sup' ? [sel] : ts.flatMap(([x, y]) => affected(gid, x, y)).map(([x, y]) => unitAt(x, y)).filter(t => t && t.lado !== sel.lado);
      let hint = '';
      if (m.cat !== 'sup' && foes.length) {
        const best = Math.max(...foes.map(e => effectiveness(m.tipo, e.c.tipos)));
        hint = best === 0 ? '<em class="t-weak">Sem efeito</em>' : best > 1 ? '<em class="t-super">Super eficaz!</em>' : best < 1 ? '<em class="t-weak">Reduzido</em>' : '';
      }
      const b = ui.el('button', 'b-move', `<span class="chip" style="--c:${TYPES[m.tipo].cor}">${TYPES[m.tipo].icone}</span> ${ui.esc(m.nome)} <small>${m.poder ? 'Poder ' + m.poder : { cura: 'Cura', 'def+': 'Defesa ↑', 'vel+': 'Movimento ↑' }[m.efeito] || ''}</small> ${hint}`);
      b.disabled = m.cat !== 'sup' && !foes.length;
      b.onmouseenter = () => { if (modo === 'agir') hl.atk = ts; };
      b.onmouseleave = () => { if (modo === 'agir') hl.atk = []; };
      b.onclick = () => {
        audio.sfx('select');
        golpeSel = gid; pend = null;
        if (m.cat === 'sup') { pend = [sel.x, sel.y]; confirmAttack(); return; }
        modo = 'alvo';
        hl.atk = ts; hl.area = [];
        setHelp(`Toque no alvo de ${m.nome}.`);
      };
      cmd.appendChild(b);
    });
    if (sel.hab && !sel.habUsada) {
      const hb = ui.el('button', 'b-move hab', `✦ ${ui.esc(sel.hab.nome)} <small>Habilidade (1x por batalha, não gasta a vez)</small>`);
      hb.onclick = () => { useAbility(sel); showCmd(); };
      cmd.appendChild(hb);
    }
    const w = ui.el('button', 'b-move ghost', '⏸ Esperar');
    w.onclick = () => { audio.sfx('select'); finishUnit(sel); };
    const c = ui.el('button', 'b-move ghost', '↩ Voltar');
    c.onclick = () => {
      audio.sfx('back');
      if (modo === 'alvo') { modo = 'agir'; hl.atk = []; hl.area = []; pend = null; preview.classList.add('hidden'); setHelp('Escolha um golpe.'); return; }
      const u = sel; setPos(u, origem.x, origem.y); resetSel();
    };
    cmd.append(w, c);
  }

  function useAbility(u) {
    u.habUsada = true;
    audio.sfx('vinculo');
    ui.banner(`${CHARACTERS[u.personagem].apelido}: ${u.hab.nome}!`, 1500, 'hab');
    const e = u.hab.efeito;
    if (e === 'foco') { u.buffs.foco = true; addFloat(u, '+', '#9fd8ff'); }
    if (e === 'vento') units.filter(a => a.lado === u.lado && a.vivo).forEach(a => { a.buffs.mov = 1; a.movTurns = 2; burst(a, '#9fd8ff'); });
    if (e === 'orgulho') { u.buffs.atk = 2; burst(u, '#ff7a3d'); }
    if (e === 'teimosia') { u.buffs.def = 2; burst(u, '#b5874f'); }
    if (e === 'mare') units.filter(a => a.lado === u.lado && a.vivo && (a === u || manhattan(a, u.x, u.y) === 1)).forEach(a => { const h = Math.round(a.maxpv * 0.3); a.pv = Math.min(a.maxpv, a.pv + h); addFloat(a, '+' + h, '#6cff8a'); burst(a, '#5ab0ff'); });
    showCard(u);
  }

  function setPos(u, x, y) { u.x = x; u.y = y; const p = iso(x, y); u.px = p.x; u.py = p.y; }
  async function walk(u, path) {
    for (const [x, y] of path) {
      const a = { x: u.px, y: u.py }, b = iso(x, y);
      u.flipTo = b.x < a.x ? false : b.x > a.x ? true : u.flipTo;
      audio.sfx('move');
      await tween(140, k => { u.px = a.x + (b.x - a.x) * k; u.py = a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 3; });
      u.x = x; u.y = y;
    }
    setPos(u, u.x, u.y);
  }
  const tween = (ms, f) => new Promise(res => { const t0 = performance.now(); const st = () => { const k = Math.min(1, (performance.now() - t0) / ms); f(k); if (k < 1) requestAnimationFrame(st); else res(); }; st(); });
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function addFloat(u, txt, color, big = false) { floats.push({ x: u.px, y: u.py - 34, txt, color, t: 0, big }); }
  function burst(u, color, n = 18) {
    const c = hex2rgb(color);
    for (let i = 0; i < n; i++) parts.push({ x: u.px, y: u.py - 12, vx: (Math.random() - 0.5) * 70, vy: -Math.random() * 70 - 10, t: 0, c });
  }

  async function doMove(a, moveId, tx, ty) {
    const m = MOVES[moveId];
    ui.banner(`${a.c.nome} usou ${m.nome}!`, 1100);
    const tgt = iso(tx, ty);
    if (!(tx === a.x && ty === a.y)) a.flipTo = tgt.x > a.px;
    const home = { x: a.px, y: a.py };
    await tween(220, k => { const s = Math.sin(k * Math.PI) * (m.cat === 'fis' ? 0.45 : 0.15); a.px = home.x + (tgt.x - home.x) * s; a.py = home.y + (tgt.y - home.y) * s - Math.sin(k * Math.PI) * 4; });
    a.px = home.x; a.py = home.y;
    // projétil
    const col = hex2rgb(TYPES[m.tipo].cor);
    for (let i = 0; i < 14; i++) parts.push({ x: home.x, y: home.y - 14, vx: (tgt.x - home.x) * 2.2 + (Math.random() - 0.5) * 30, vy: (tgt.y - home.y) * 2.2 - 20 + (Math.random() - 0.5) * 30, t: 0, c: col, life: 0.45 });
    await sleep(320);
    if (m.cat === 'sup') {
      if (m.efeito === 'cura') { const h = Math.round(a.maxpv * 0.35); a.pv = Math.min(a.maxpv, a.pv + h); addFloat(a, '+' + h, '#6cff8a'); audio.sfx('heal'); }
      if (m.efeito === 'def+') { a.buffs.def = 2; ui.banner('Defesa aumentou!', 900); audio.sfx('heal'); }
      if (m.efeito === 'vel+') { a.buffs.mov = 1; a.movTurns = 2; ui.banner('Movimento aumentou!', 900); audio.sfx('heal'); }
      burst(a, TYPES[m.tipo].cor);
      await sleep(500);
      return;
    }
    const hits = affected(moveId, tx, ty).map(([x, y]) => unitAt(x, y)).filter(t => t && t.lado !== a.lado);
    for (const d of hits) {
      const { dmg, eff } = calc(a, d, moveId);
      if (eff === 0) { addFloat(d, '0', '#b8b8b8'); ui.banner(`Não afeta ${d.c.nome}…`, 1000); audio.sfx('weak'); continue; }
      d.pv = Math.max(0, d.pv - dmg);
      d.flash = 0.35;
      const color = eff > 1 ? '#ff4a3d' : eff < 1 ? '#b8b8b8' : '#ffd84a';
      addFloat(d, '-' + dmg, color, eff > 1);
      burst(d, TYPES[m.tipo].cor, eff > 1 ? 28 : 14);
      if (eff > 1) { ui.banner('Super eficaz!!', 1000, 'super'); audio.sfx('super'); }
      else if (eff < 1) { ui.banner('Não foi muito eficaz…', 1000); audio.sfx('weak'); }
      else audio.sfx('hit');
      if (d.pv <= 0) {
        d.vivo = false;
        await sleep(350);
        ui.banner(`${CHARACTERS[d.personagem].apelido} e ${d.c.nome} se renderam!`, 1300);
        await tween(500, k => { d.alpha = 1 - k; });
      }
    }
    if (a.buffs.foco) a.buffs.foco = false;
    await sleep(600);
  }

  function finishUnit(u) {
    u.agiu = true;
    resetSel();
    showCard(u);
    if (checkEnd()) return;
    if (!units.some(x => x.lado === 'aliado' && x.vivo && !x.agiu)) enemyPhase();
  }
  endBtn.onclick = () => {
    if (fase !== 'jogador' || modo === 'andando' || modo === 'animando') return;
    if (sel && origem && modo !== null) setPos(sel, origem.x, origem.y);
    resetSel();
    enemyPhase();
  };

  function checkEnd() {
    const al = units.some(u => u.lado === 'aliado' && u.vivo);
    const en = units.some(u => u.lado === 'inimigo' && u.vivo);
    if (al && en) return false;
    fase = 'fim';
    finish(en ? 'derrota' : 'vitoria');
    return true;
  }
  async function finish(res) {
    fase = 'fim';
    resetSel(); setHelp('');
    endBtn.disabled = true;
    audio.stopMusic();
    if (res === 'vitoria') audio.sfx('vitoria');
    ui.banner(res === 'vitoria' ? 'Vitória!' : res === 'derrota' ? 'Derrota…' : 'Tempo esgotado', 2600, res === 'vitoria' ? 'super' : '');
    await sleep(2600);
    onEnd?.(res);
  }

  function tickBuffs(lado) {
    for (const u of units.filter(x => x.lado === lado)) {
      if (u.buffs.atk) u.buffs.atk--;
      if (u.buffs.def) u.buffs.def--;
      if (u.movTurns) { u.movTurns--; if (!u.movTurns) u.buffs.mov = 0; }
    }
  }

  async function enemyPhase() {
    fase = 'inimigo';
    endBtn.disabled = true;
    setHelp('Vez do adversário…');
    ui.banner('Vez do adversário', 1100);
    tickBuffs('aliado');
    await sleep(1100);
    for (const e of units.filter(u => u.lado === 'inimigo' && u.vivo)) {
      if (fase === 'fim') return;
      showCard(e);
      if (e.hab && !e.habUsada && ((e.hab.efeito === 'orgulho' && e.pv < e.maxpv * 0.6) || (e.hab.efeito === 'teimosia' && e.pv < e.maxpv * 0.7))) { useAbility(e); await sleep(900); }
      const plan = planEnemy(e);
      if (plan.path?.length) await walk(e, plan.path);
      await sleep(200);
      if (plan.golpe) await doMove(e, plan.golpe, plan.tx, plan.ty);
      if (checkEnd()) return;
      await sleep(250);
    }
    tickBuffs('inimigo');
    units.forEach(u => { u.agiu = false; });
    turno++;
    if (turno > turnosMax) { finish('tempo'); return; }
    fase = 'jogador';
    endBtn.disabled = false;
    resetSel();
    ui.banner(`Turno ${turno}: sua vez!`, 1200);
  }

  function planEnemy(e) {
    const { tiles, par } = reach(e);
    let best = { score: -1 };
    const x0 = e.x, y0 = e.y;
    for (const [mx, my] of tiles) {
      e.x = mx; e.y = my;
      for (const gid of e.c.golpes) {
        const m = MOVES[gid];
        if (m.cat === 'sup') {
          const s = m.efeito === 'cura' ? (e.pv < e.maxpv * 0.45 ? 45 : -1) : (!e.buffs.def && m.efeito === 'def+' ? 6 : 1);
          if (s > best.score) best = { score: s, to: [mx, my], golpe: gid, tx: mx, ty: my };
          continue;
        }
        for (const [tx, ty] of targetsFor(e, gid)) {
          const hits = affected(gid, tx, ty).map(([x, y]) => unitAt(x, y)).filter(t => t && t.lado !== e.lado);
          if (!hits.length) continue;
          let s = 0;
          for (const h of hits) { const d = calc(e, h, gid, false).dmg; s += d + (d >= h.pv ? 40 : 0); }
          if (s <= 0) continue;
          if (s > best.score) best = { score: s, to: [mx, my], golpe: gid, tx, ty };
        }
      }
    }
    e.x = x0; e.y = y0;
    if (best.score >= 0) return { ...best, path: pathTo(par, e, ...best.to) };
    const foes = units.filter(u => u.lado !== e.lado && u.vivo);
    let bm = null, bd = 1e9;
    for (const [mx, my] of tiles) for (const f of foes) { const d = manhattan(f, mx, my); if (d < bd) { bd = d; bm = [mx, my]; } }
    return { path: bm ? pathTo(par, e, ...bm) : [] };
  }

  // ── desenho ──
  let raf = 0, last = performance.now(), T = 0;
  const hlSet = list => new Set(list.map(([x, y]) => x + ',' + y));
  function draw() {
    raf = requestAnimationFrame(draw);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    g.clearRect(0, 0, CW, CH);
    const mv = hlSet(hl.move), at = hlSet(hl.atk), ar = hlSet(hl.area);
    for (let s = 0; s < W + H - 1; s++) for (let x = 0; x < W; x++) {
      const y = s - x; if (y < 0 || y >= H) continue;
      const k = terr(x, y), h = hgt(x, y), p = iso(x, y);
      g.drawImage(tileSprite(k, h, (x + y) % 2), p.x - TW, p.y - TH);
      if (k === 'a' && Math.sin(T * 3 + x * 2 + y) > 0.85) { g.fillStyle = '#d8f0ff'; g.fillRect(p.x - 3 + ((x * 5) % 6), p.y - 1, 3, 1); }
      const key = x + ',' + y;
      const col = ar.has(key) ? '#ff4a3d' : at.has(key) ? '#ff7a6a' : mv.has(key) ? '#5ab0ff' : null;
      if (col) diamond(p.x, p.y, col, ar.has(key) ? 0.6 : 0.42);
      if (hl.sel && hl.sel[0] === x && hl.sel[1] === y) diamond(p.x, p.y, '#ffe27a', 0.5 + Math.sin(T * 6) * 0.15);
    }
    // objetos e unidades por profundidade
    const draws = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (terr(x, y) === 'p') { const p = iso(x, y); draws.push({ d: x + y, f: () => g.drawImage(rockSprite, p.x - 10, p.y - 12) }); }
    for (const u of units) if (u.alpha > 0.01) draws.push({ d: u.x + u.y + 0.5, f: () => drawUnit(u) });
    draws.sort((a, b) => a.d - b.d).forEach(o => o.f());
    // partículas
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt;
      if (p.t > (p.life || 0.7)) { parts.splice(i, 1); continue; }
      g.fillStyle = `rgb(${p.c[0]},${p.c[1]},${p.c[2]})`; g.fillRect(p.x | 0, p.y | 0, 2, 2);
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.t += dt;
      if (f.t > 1.3) { floats.splice(i, 1); continue; }
      drawNum(g, f.txt, f.x, f.y - Math.min(1, f.t * 3) * 10, f.color, f.big ? 3 : 2);
    }
    $('.b-turn').textContent = `Turno ${turno}/${turnosMax}`;
  }
  function diamond(x, y, color, a) {
    g.globalAlpha = a; g.fillStyle = color;
    g.beginPath(); g.moveTo(x, y - TH + 1); g.lineTo(x + TW - 1, y); g.lineTo(x, y + TH - 1); g.lineTo(x - TW + 1, y); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
  function drawUnit(u) {
    g.globalAlpha = u.alpha;
    const team = u.lado === 'aliado' ? '#3f8cff' : '#ff4f5a';
    g.fillStyle = 'rgba(28,20,40,0.35)'; g.beginPath(); g.ellipse(u.px, u.py + 1, 10, 4, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = team; g.lineWidth = 1; g.beginPath(); g.ellipse(u.px, u.py + 1, 11, 5, 0, 0, Math.PI * 2); g.stroke();
    const bob = u.vivo && !u.agiu ? Math.round(Math.sin(T * 3 + u.phase)) : 0;
    const flip = u.flipTo ?? (u.lado === 'inimigo');
    const sx = Math.round(u.px - 20), sy = Math.round(u.py - 38 + bob);
    const dim = u.agiu && fase === 'jogador' && u.lado === 'aliado';
    g.save();
    if (flip) { g.translate(sx + 40, sy); g.scale(-1, 1); } else g.translate(sx, sy);
    if (dim) g.filter = 'grayscale(0.7) brightness(0.8)';
    g.drawImage(u.sprite, 0, 0);
    g.filter = 'none';
    if (u.flash > 0) { g.globalAlpha = u.alpha * Math.min(1, u.flash * 4); g.drawImage(whiteOf(u), 0, 0); u.flash -= 1 / 60; }
    g.restore();
    g.globalAlpha = u.alpha;
    if (u.vivo) drawNum(g, u.pv, u.px, u.py + 5, u.lado === 'aliado' ? '#7ab8ff' : '#ff8a8a', 1);
    g.globalAlpha = 1;
  }
  draw();

  resetSel();
  setTimeout(() => ui.banner(`${titulo}: sua vez!`, 1600), 300);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fitCanvas);
      root.innerHTML = '';
    },
  };
}
