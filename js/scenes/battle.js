// Batalha tática em grade (inspirada no gênero de táticas por turnos).
// Cada unidade é uma dupla: um personagem e sua criatura divina.
import * as THREE from '../../vendor/three.module.js';
import { makeSky, makeClouds, ndc, project, renderer, sleep } from '../engine.js';
import { buildCreature, buildCharacter, animate, part, toon, portrait } from '../models.js';
import { CREATURES, MOVES } from '../data/creatures.js';
import { CHARACTERS } from '../data/characters.js';
import { TYPES, effectiveness } from '../data/types.js';

const MAPS = {
  // g grama, f flores, p pedra (bloqueia), a água (só Água/Ar), s areia
  patio: [
    'gggfgggggs',
    'gfgggpgggs',
    'gggaagggss',
    'ggpaagfgss',
    'gggggggpss',
    'sfgggggggs',
    'ssgggfgggs',
  ],
};

const ALC = {
  adj:    (u, x, y) => manhattan(u, x, y) === 1,
  diag:   (u, x, y) => Math.max(Math.abs(u.x - x), Math.abs(u.y - y)) === 1,
  dist2:  (u, x, y) => manhattan(u, x, y) === 2,
  cruz:   (u, x, y) => { const d = manhattan(u, x, y); return d >= 1 && d <= 2; },
  self:   (u, x, y) => u.x === x && u.y === y,
};
const manhattan = (u, x, y) => Math.abs(u.x - x) + Math.abs(u.y - y);

export function createBattle({ mapa = 'patio', aliados, inimigos, onEnd, titulo = 'Duelo', forcaInimiga = 1 }) {
  const grid = MAPS[mapa].map(r => r.split(''));
  const H = grid.length, W = grid[0].length;
  const scene = new THREE.Scene();
  scene.add(makeSky('#4b9be8', '#d8efff'));
  scene.add(makeClouds(10, 120, 40));
  scene.fog = new THREE.Fog('#d8efff', 40, 140);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7a9a5a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.2);
  sun.position.set(10, 25, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15 });
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 500);

  const ox = -(W - 1) / 2, oz = -(H - 1) / 2;
  const toWorld = (x, y) => new THREE.Vector3(ox + x, 0, oz + y);

  // chão ao redor
  const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 40), toon('#7cc55a'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.31;
  ground.receiveShadow = true;
  scene.add(ground);
  const base = part(new THREE.BoxGeometry(W + 0.6, 0.6, H + 0.6), '#d8ccb0');
  base.position.y = -0.56;
  scene.add(base);
  // muralha ao fundo (castelo)
  const wall = part(new THREE.BoxGeometry(30, 4, 1.2), '#f1ead8');
  wall.position.set(0, 1.7, oz - 4);
  scene.add(wall);
  for (const x of [-12, 12]) {
    const t = part(new THREE.CylinderGeometry(1.4, 1.6, 9, 12), '#f1ead8');
    t.position.set(x, 4.2, oz - 4);
    scene.add(t);
    const r = part(new THREE.ConeGeometry(2, 4, 12), '#4d6bc8');
    r.position.set(x, 10.7, oz - 4);
    scene.add(r);
  }

  // casas do tabuleiro
  const tiles = [];
  const tileMat = {
    g: [toon('#8fd06a'), toon('#80c45e')], f: [toon('#9ad874'), toon('#8bcc66')],
    s: [toon('#ecd9a0'), toon('#e2cd92')], a: [toon('#5ab0ff'), toon('#4ea6f5')], p: [toon('#a8a0a0'), toon('#a0989a')],
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = grid[y][x];
    const h = k === 'a' ? 0.12 : 0.25;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.97, h, 0.97), tileMat[k][(x + y) % 2]);
    const p = toWorld(x, y);
    m.position.set(p.x, h / 2 - 0.25 + (k === 'a' ? -0.05 : 0), p.z);
    m.receiveShadow = true;
    m.userData = { x, y };
    scene.add(m);
    tiles.push(m);
    if (k === 'p') {
      const rock = part(new THREE.DodecahedronGeometry(0.42, 0), '#9a9090');
      rock.position.set(p.x, 0.3, p.z);
      rock.scale.y = 0.8;
      scene.add(rock);
    }
    if (k === 'f') for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), toon(['#ff7aa8', '#ffd84a', '#fff'][i % 3]));
      f.position.set(p.x + (Math.random() - 0.5) * 0.7, 0.05, p.z + (Math.random() - 0.5) * 0.7);
      scene.add(f);
    }
  }
  // camada de destaque
  const hl = [];
  const hlGeo = new THREE.PlaneGeometry(0.9, 0.9);
  function clearHL() { hl.forEach(m => scene.remove(m)); hl.length = 0; }
  function mark(list, color, opacity = 0.45) {
    for (const [x, y] of list) {
      const m = new THREE.Mesh(hlGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      const p = toWorld(x, y);
      m.position.set(p.x, 0.02, p.z);
      scene.add(m);
      hl.push(m);
    }
  }

  // ── unidades ──
  const units = [];
  const uiRoot = document.getElementById('battle-ui');
  uiRoot.innerHTML = `
    <div class="b-banner"></div>
    <div class="b-info hidden"></div>
    <div class="b-actions hidden"></div>
    <div class="b-help">Toque numa das suas duplas (anel azul) para mover e agir.</div>
    <button class="btn b-end">Encerrar turno</button>
    <div class="b-floats"></div>`;
  uiRoot.classList.remove('hidden');
  const banner = uiRoot.querySelector('.b-banner');
  const info = uiRoot.querySelector('.b-info');
  const actions = uiRoot.querySelector('.b-actions');
  const help = uiRoot.querySelector('.b-help');
  const floats = uiRoot.querySelector('.b-floats');
  const endBtn = uiRoot.querySelector('.b-end');

  function makeUnit(def, lado) {
    const c = CREATURES[def.criatura];
    const obj = buildCreature(c, def.criatura);
    const p = toWorld(def.x, def.y);
    obj.position.copy(p);
    obj.rotation.y = lado === 'aliado' ? Math.PI : 0;
    scene.add(obj);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: lado === 'aliado' ? 0x3f8cff : 0xff4f5a }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    obj.add(ring);
    // personagem pequeno atrás da criatura
    const pc = buildCharacter(CHARACTERS[def.personagem].aparencia, def.personagem);
    pc.scale.setScalar(0.42);
    pc.position.set(0.32, 0, lado === 'aliado' ? -0.3 : 0.3);
    obj.add(pc);
    const maxpv = Math.round(c.stats.pv * 1.3 + 20);
    const bar = document.createElement('div');
    bar.className = 'hpbar ' + lado;
    bar.innerHTML = '<i></i>';
    uiRoot.appendChild(bar);
    const u = {
      ...def, lado, c, obj, pc, bar, maxpv, pv: maxpv,
      st: { ...c.stats }, buffs: { def: 0, vel: 0 }, agiu: false, vivo: true, phase: Math.random() * 5,
    };
    units.push(u);
    return u;
  }
  aliados.forEach(d => makeUnit(d, 'aliado'));
  inimigos.forEach(d => makeUnit(d, 'inimigo'));

  const unitAt = (x, y) => units.find(u => u.vivo && u.x === x && u.y === y);
  const passable = (u, x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const k = grid[y][x];
    if (k === 'p') return false;
    if (k === 'a' && !u.c.tipos.some(t => t === 'agua' || t === 'vento')) return false;
    return true;
  };
  function reachable(u) {
    const mov = u.st.mov + u.buffs.vel;
    const seen = new Map([[u.x + ',' + u.y, 0]]);
    const q = [[u.x, u.y, 0]];
    while (q.length) {
      const [x, y, d] = q.shift();
      if (d >= mov) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, key = nx + ',' + ny;
        if (!passable(u, nx, ny) || seen.has(key)) continue;
        const occ = unitAt(nx, ny);
        if (occ && occ.lado !== u.lado) continue;
        seen.set(key, d + 1);
        q.push([nx, ny, d + 1]);
      }
    }
    return [...seen.keys()].map(k => k.split(',').map(Number)).filter(([x, y]) => !unitAt(x, y) || (x === u.x && y === u.y));
  }
  function targetsFor(u, moveId, from = u) {
    const m = MOVES[moveId];
    const out = [];
    if (m.alcance === 'linha2' || m.alcance === 'linha3') {
      const n = m.alcance === 'linha2' ? 2 : 3;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 1; i <= n; i++) {
        const x = from.x + dx * i, y = from.y + dy * i;
        if (x < 0 || y < 0 || x >= W || y >= H || grid[y][x] === 'p') break;
        out.push([x, y]);
      }
      return out;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ALC[m.alcance]({ x: from.x, y: from.y }, x, y)) out.push([x, y]);
    return out;
  }
  function affected(moveId, tx, ty) {
    const m = MOVES[moveId];
    if (m.alcance === 'cruz') return [[tx, ty], [tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]];
    return [[tx, ty]];
  }
  function calcDamage(a, d, moveId, rand = true) {
    const m = MOVES[moveId];
    const A = m.cat === 'fis' ? a.st.atq : a.st.mag;
    const D = (m.cat === 'fis' ? d.st.def : d.st.res) * (1 + 0.25 * d.buffs.def);
    const eff = effectiveness(m.tipo, d.c.tipos);
    const stab = a.c.tipos.includes(m.tipo) ? 1.2 : 1;
    const flor = grid[a.y][a.x] === 'f' && m.tipo === 'grama' ? 1.2 : 1;
    const r = (rand ? 0.9 + Math.random() * 0.2 : 1) * (a.lado === 'inimigo' ? forcaInimiga : 1);
    const dmg = eff === 0 ? 0 : Math.max(1, Math.round(m.poder * 0.5 * (A / D) * eff * stab * flor * r));
    return { dmg, eff };
  }

  // ── câmera ──
  const camTarget = new THREE.Vector3(0, 0, 0.6);
  function placeCam() {
    const aspect = window.innerWidth / window.innerHeight;
    const dist = aspect < 1 ? 15 / aspect * 0.75 : 11.5;
    camera.position.set(0, dist * 0.85, dist * 0.78);
    camera.lookAt(camTarget);
  }
  placeCam();

  // ── interação ──
  let fase = 'jogador'; // jogador | inimigo | fim
  let sel = null, modo = null, origem = null, golpeSel = null;
  const ray = new THREE.Raycaster();

  function showInfo(u) {
    if (!u) { info.classList.add('hidden'); return; }
    info.classList.remove('hidden');
    const pc = CHARACTERS[u.personagem];
    info.innerHTML = `
      <div class="bi-top">
        <img src="${portrait('p', u.personagem, pc)}"><img src="${portrait('c', u.criatura, u.c)}">
        <div><b>${pc.apelido}</b> & <b>${u.c.nome}</b><br>${u.c.tipos.map(t => `<span class="chip" style="background:${TYPES[t].cor}">${TYPES[t].icone} ${TYPES[t].nome}</span>`).join(' ')}</div>
      </div>
      <div class="bi-hp"><div class="bar"><i style="width:${u.pv / u.maxpv * 100}%"></i></div> ${u.pv}/${u.maxpv} PV</div>
      <small>Atq ${u.st.atq} · Def ${u.st.def} · Míst ${u.st.mag} · Res ${u.st.res} · Mov ${u.st.mov + u.buffs.vel}${u.buffs.def ? ` · Defesa+${u.buffs.def}` : ''}</small>`;
  }

  function onDown(ev) {
    if (fase !== 'jogador') return;
    ray.setFromCamera(ndc(ev), camera);
    // clique em unidade tem prioridade
    let tx = null, ty = null;
    for (const u of units) if (u.vivo && ray.intersectObject(u.obj, true).length) { tx = u.x; ty = u.y; break; }
    if (tx == null) {
      const hit = ray.intersectObjects(tiles)[0];
      if (!hit) return;
      ({ x: tx, y: ty } = hit.object.userData);
    }
    clickTile(tx, ty);
  }
  renderer.domElement.addEventListener('pointerdown', onDown);

  function clickTile(x, y) {
    const u = unitAt(x, y);
    if (modo === null || modo === 'escolher') {
      if (u) showInfo(u);
      if (u && u.lado === 'aliado' && !u.agiu) {
        sel = u; origem = { x: u.x, y: u.y }; modo = 'mover';
        clearHL(); mark(reachable(u), 0x3f8cff);
        help.textContent = `Escolha para onde ${u.c.nome} vai (ou toque nele mesmo para ficar).`;
      }
      return;
    }
    if (modo === 'mover') {
      const ok = reachable(sel).some(([a, b]) => a === x && b === y);
      if (!ok) { if (u && u.lado === 'aliado' && !u.agiu) { modo = null; clickTile(x, y); } return; }
      clearHL();
      moveUnit(sel, x, y).then(() => { modo = 'agir'; showActions(); });
      return;
    }
    if (modo === 'alvo') {
      const ts = targetsFor(sel, golpeSel);
      if (!ts.some(([a, b]) => a === x && b === y)) return;
      const m = MOVES[golpeSel];
      if (m.cat !== 'sup') {
        const hits = affected(golpeSel, x, y).map(([a, b]) => unitAt(a, b)).filter(t => t && t.lado !== sel.lado);
        if (!hits.length) return;
      }
      clearHL();
      actions.classList.add('hidden');
      doAttack(sel, golpeSel, x, y).then(() => finishUnit(sel));
    }
  }

  function showActions() {
    actions.classList.remove('hidden');
    actions.innerHTML = '';
    help.textContent = 'Escolha um golpe.';
    sel.c.golpes.forEach(g => {
      const m = MOVES[g];
      const ts = targetsFor(sel, g);
      const enemies = m.cat === 'sup' ? [sel] : ts.flatMap(([x, y]) => affected(g, x, y)).map(([x, y]) => unitAt(x, y)).filter(t => t && t.lado !== sel.lado);
      let hint = '';
      if (m.cat !== 'sup' && enemies.length) {
        const best = Math.max(...enemies.map(e => effectiveness(m.tipo, e.c.tipos)));
        hint = best === 0 ? '<em class="nv">Sem efeito</em>' : best > 1 ? '<em class="sup">Super eficaz!</em>' : best < 1 ? '<em class="nv">Pouco eficaz</em>' : '';
      }
      const b = document.createElement('button');
      b.className = 'b-move';
      b.disabled = m.cat !== 'sup' && !enemies.length;
      b.innerHTML = `<span class="chip" style="background:${TYPES[m.tipo].cor}">${TYPES[m.tipo].icone}</span> ${m.nome} <small>${m.poder ? 'Poder ' + m.poder : efeitoNome(m.efeito)}</small> ${hint}`;
      b.onclick = () => {
        golpeSel = g;
        if (m.cat === 'sup') { actions.classList.add('hidden'); clearHL(); doAttack(sel, g, sel.x, sel.y).then(() => finishUnit(sel)); return; }
        modo = 'alvo';
        clearHL();
        mark(targetsFor(sel, g), 0xff5a5a, 0.4);
        help.textContent = `Toque no alvo de ${m.nome}.`;
      };
      actions.appendChild(b);
    });
    const w = document.createElement('button');
    w.className = 'b-move ghost';
    w.textContent = '⏸ Esperar';
    w.onclick = () => { actions.classList.add('hidden'); clearHL(); finishUnit(sel); };
    actions.appendChild(w);
    const c = document.createElement('button');
    c.className = 'b-move ghost';
    c.textContent = '↩ Desfazer movimento';
    c.onclick = () => {
      actions.classList.add('hidden'); clearHL();
      setPos(sel, origem.x, origem.y);
      modo = null; sel = null; help.textContent = 'Toque numa das suas duplas.';
    };
    actions.appendChild(c);
  }
  const efeitoNome = e => ({ cura: 'Cura', 'def+': 'Defesa ↑', 'vel+': 'Movimento ↑' }[e] || '');

  function setPos(u, x, y) {
    u.x = x; u.y = y;
    u.obj.position.copy(toWorld(x, y));
  }
  async function moveUnit(u, x, y) {
    const from = u.obj.position.clone();
    const to = toWorld(x, y);
    u.x = x; u.y = y;
    if (from.distanceTo(to) < 0.01) return;
    u.moving = true;
    u.obj.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    const dur = 160 * from.distanceTo(to) + 120;
    const t0 = performance.now();
    await new Promise(res => {
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / dur);
        u.obj.position.lerpVectors(from, to, k);
        if (k < 1) requestAnimationFrame(step); else res();
      };
      step();
    });
    u.moving = false;
  }

  function floatText(u, txt, cls) {
    const d = document.createElement('div');
    d.className = 'float ' + (cls || '');
    d.textContent = txt;
    const p = project(u.obj.position.clone().add(new THREE.Vector3(0, 1.6, 0)), camera);
    d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
    floats.appendChild(d);
    setTimeout(() => d.remove(), 1300);
  }

  async function doAttack(a, moveId, tx, ty) {
    const m = MOVES[moveId];
    showBanner(`${a.c.nome} usou ${m.nome}!`, 900);
    // investida visual
    const home = a.obj.position.clone();
    const tgt = toWorld(tx, ty);
    if (!(tx === a.x && ty === a.y)) a.obj.rotation.y = Math.atan2(tgt.x - home.x, tgt.z - home.z);
    await lunge(a.obj, home, tgt, m.cat === 'fis' ? 0.45 : 0.15);
    projectile(home, tgt, TYPES[m.tipo].cor, m.cat);
    await sleep(260);
    if (m.cat === 'sup') {
      if (m.efeito === 'cura') { const h = Math.round(a.maxpv * 0.35); a.pv = Math.min(a.maxpv, a.pv + h); floatText(a, '+' + h, 'heal'); }
      if (m.efeito === 'def+') { a.buffs.def = Math.min(2, a.buffs.def + 1); floatText(a, 'Defesa ↑', 'buff'); }
      if (m.efeito === 'vel+') { a.buffs.vel = Math.min(1, a.buffs.vel + 1); floatText(a, 'Movimento ↑', 'buff'); }
      await sleep(500);
      return;
    }
    const hits = affected(moveId, tx, ty).map(([x, y]) => unitAt(x, y)).filter(t => t && t.lado !== a.lado);
    for (const d of hits) {
      const { dmg, eff } = calcDamage(a, d, moveId);
      d.pv = Math.max(0, d.pv - dmg);
      if (eff === 0) { floatText(d, 'Sem efeito', 'imune'); showBanner(`Não afeta ${d.c.nome}…`, 900); await sleep(500); continue; }
      floatText(d, '-' + dmg, eff > 1 ? 'super' : eff < 1 ? 'weak' : '');
      if (eff > 1) showBanner('Super eficaz!!', 900, 'super');
      else if (eff < 1) showBanner('Não foi muito eficaz…', 900);
      shake(d.obj);
      if (d.pv <= 0) {
        d.vivo = false;
        await sleep(400);
        floatText(d, 'Rendido', 'ko');
        fadeOut(d);
      }
    }
    await sleep(650);
  }

  function lunge(obj, home, tgt, amt) {
    const dir = tgt.clone().sub(home).setY(0);
    if (dir.length() > 0) dir.normalize().multiplyScalar(amt);
    const t0 = performance.now();
    return new Promise(res => {
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 300);
        const s = Math.sin(k * Math.PI);
        obj.position.set(home.x + dir.x * s, home.y + s * 0.15, home.z + dir.z * s);
        if (k < 1) requestAnimationFrame(step); else { obj.position.copy(home); res(); }
      };
      step();
    });
  }
  function projectile(from, to, color, cat) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(cat === 'fis' ? 0.15 : 0.22, 10, 8), new THREE.MeshBasicMaterial({ color }));
    const a = from.clone().setY(0.8), b = to.clone().setY(0.8);
    m.position.copy(a);
    scene.add(m);
    const light = new THREE.PointLight(color, 3, 4);
    m.add(light);
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 260);
      m.position.lerpVectors(a, b, k);
      m.position.y += Math.sin(k * Math.PI) * 0.5;
      m.scale.setScalar(1 + k);
      if (k < 1) requestAnimationFrame(step); else setTimeout(() => scene.remove(m), 120);
    };
    step();
  }
  function shake(obj) {
    const base = obj.position.clone();
    const t0 = performance.now();
    const step = () => {
      const k = (performance.now() - t0) / 350;
      obj.position.x = base.x + Math.sin(k * 40) * 0.08 * (1 - k);
      if (k < 1) requestAnimationFrame(step); else obj.position.copy(base);
    };
    step();
  }
  function fadeOut(u) {
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 600);
      u.obj.scale.setScalar(1 - k * 0.6);
      u.obj.position.y = -k * 0.3;
      if (k < 1) requestAnimationFrame(step); else { u.obj.visible = false; u.bar.style.display = 'none'; }
    };
    step();
  }

  let bannerTimer = null;
  function showBanner(txt, ms = 1400, cls = '') {
    banner.textContent = txt;
    banner.className = 'b-banner on ' + cls;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.remove('on'), ms);
  }

  function finishUnit(u) {
    u.agiu = true;
    sel = null; modo = null;
    help.textContent = 'Toque numa das suas duplas (anel azul) para mover e agir.';
    if (checkEnd()) return;
    if (units.filter(x => x.lado === 'aliado' && x.vivo && !x.agiu).length === 0) enemyPhase();
  }
  endBtn.onclick = () => { if (fase === 'jogador' && modo !== 'alvo') { clearHL(); actions.classList.add('hidden'); sel = null; modo = null; enemyPhase(); } };

  function checkEnd() {
    const al = units.some(u => u.lado === 'aliado' && u.vivo);
    const en = units.some(u => u.lado === 'inimigo' && u.vivo);
    if (al && en) return false;
    fase = 'fim';
    clearHL();
    actions.classList.add('hidden');
    showBanner(en ? 'Derrota…' : 'Vitória!', 2500, en ? '' : 'super');
    setTimeout(() => onEnd?.(en ? 'derrota' : 'vitoria'), 2200);
    return true;
  }

  async function enemyPhase() {
    fase = 'inimigo';
    endBtn.disabled = true;
    help.textContent = 'Vez do adversário…';
    showBanner('Vez do adversário', 1100);
    await sleep(1100);
    for (const e of units.filter(u => u.lado === 'inimigo' && u.vivo)) {
      if (fase === 'fim') return;
      const plan = planEnemy(e);
      showInfo(e);
      if (plan.move) await moveUnit(e, plan.move[0], plan.move[1]);
      await sleep(200);
      if (plan.golpe) await doAttack(e, plan.golpe, plan.tx, plan.ty);
      if (checkEnd()) return;
      await sleep(250);
    }
    units.forEach(u => { u.agiu = false; });
    fase = 'jogador';
    endBtn.disabled = false;
    help.textContent = 'Toque numa das suas duplas (anel azul) para mover e agir.';
    showBanner('Sua vez!', 1100);
  }

  function planEnemy(e) {
    const opts = reachable(e);
    let best = { score: -1 };
    const ox0 = e.x, oy0 = e.y;
    for (const [mx, my] of opts) {
      e.x = mx; e.y = my;
      for (const g of e.c.golpes) {
        const m = MOVES[g];
        if (m.cat === 'sup') {
          const s = m.efeito === 'cura' ? (e.pv < e.maxpv * 0.45 ? 40 : -1) : (e.buffs.def < 1 && m.efeito === 'def+' ? 8 : 2);
          if (s > best.score) best = { score: s, move: [mx, my], golpe: g, tx: mx, ty: my };
          continue;
        }
        for (const [tx, ty] of targetsFor(e, g)) {
          const hits = affected(g, tx, ty).map(([x, y]) => unitAt(x, y)).filter(t => t && t.lado !== e.lado);
          if (!hits.length) continue;
          let s = 0;
          for (const h of hits) { const d = calcDamage(e, h, g, false).dmg; s += d + (d >= h.pv ? 40 : 0); }
          if (s <= 0) continue;
          if (s > best.score) best = { score: s, move: [mx, my], golpe: g, tx, ty };
        }
      }
    }
    e.x = ox0; e.y = oy0;
    if (best.score >= 0) return best;
    // aproximar do aliado mais próximo
    const foes = units.filter(u => u.lado !== e.lado && u.vivo);
    let bm = null, bd = 1e9;
    for (const [mx, my] of opts) for (const f of foes) { const d = manhattan(f, mx, my); if (d < bd) { bd = d; bm = [mx, my]; } }
    return { move: bm };
  }

  // ── laço ──
  function update(dt, t) {
    for (const u of units) {
      if (!u.vivo) continue;
      animate(u.obj, t, !!u.moving, u.phase);
      const p = project(u.obj.position.clone().add(new THREE.Vector3(0, 1.45, 0)), camera);
      u.bar.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      u.bar.firstChild.style.width = (u.pv / u.maxpv * 100) + '%';
      u.bar.classList.toggle('done', u.lado === 'aliado' && u.agiu && fase === 'jogador');
    }
  }

  setTimeout(() => showBanner(titulo + ': Sua vez!', 1800), 300);

  return {
    scene, camera, update,
    resize: placeCam,
    dispose() {
      renderer.domElement.removeEventListener('pointerdown', onDown);
      uiRoot.innerHTML = '';
      uiRoot.classList.add('hidden');
    },
  };
}
