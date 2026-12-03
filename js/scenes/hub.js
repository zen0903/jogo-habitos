// O castelo de Etérea: pátio explorável em 3D.
import * as THREE from '../../vendor/three.module.js';
import { makeSky, makeClouds, ndc, project, renderer } from '../engine.js';
import { buildCharacter, buildCreature, animate, part, toon } from '../models.js';
import { CHARACTERS } from '../data/characters.js';
import { CREATURES } from '../data/creatures.js';
import * as ui from '../ui.js';
import { state } from '../state.js';

const keys = {};
window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key.toLowerCase() === 'e') ui.triggerPrompt(); });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

export function createHub({ hora = 'dia', npcs = [], spots = [], spawn = [0, 14], onMenu } = {}) {
  const night = hora === 'noite';
  const scene = new THREE.Scene();
  scene.add(night ? makeSky('#0d1033', '#3a2d63') : makeSky('#3d8fe0', '#cfeaff'));
  scene.fog = new THREE.Fog(night ? '#1c1a40' : '#cfe6ff', 45, 140);
  if (!night) scene.add(makeClouds());

  const hemi = new THREE.HemisphereLight(night ? 0x6a70c0 : 0xffffff, night ? 0x202040 : 0x7a9a5a, night ? 0.9 : 1.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(night ? 0x9aaaff : 0xfff2d8, night ? 0.6 : 2.2);
  sun.position.set(night ? -20 : 25, 40, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  if (night) {
    const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
    moon.position.set(-60, 70, -150);
    scene.add(moon);
    const stars = new THREE.BufferGeometry();
    const pts = [];
    for (let i = 0; i < 600; i++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * 0.45 * Math.PI;
      pts.push(Math.cos(a) * Math.cos(b) * 350, Math.sin(b) * 350 + 10, Math.sin(a) * Math.cos(b) * 350);
    }
    stars.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2 })));
  }

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 600);
  const colliders = []; // {x,z,r} círculos ou {minx,maxx,minz,maxz}

  buildWorld(scene, colliders, night);

  // ── Jogador (Zenny) e parceiro ──
  const player = buildCharacter(CHARACTERS.zenny.aparencia, 'zenny');
  player.position.set(spawn[0], 0, spawn[1]);
  player.rotation.y = Math.PI;
  scene.add(player);
  let partner = null;
  if (state.parceiro) {
    partner = buildCreature(CREATURES[state.parceiro], state.parceiro);
    partner.position.set(spawn[0] + 1.2, 0, spawn[1] + 1);
    partner.scale.setScalar(0.8);
    scene.add(partner);
  }

  // ── NPCs ──
  const labelsEl = document.getElementById('labels');
  labelsEl.innerHTML = '';
  const npcObjs = [];
  function addNpc(n) {
    const isCreature = n.criatura;
    const obj = isCreature ? buildCreature(CREATURES[n.id], n.id) : buildCharacter(CHARACTERS[n.id].aparencia, n.id);
    obj.position.set(n.pos[0], 0, n.pos[1]);
    obj.rotation.y = n.rot ?? 0;
    scene.add(obj);
    colliders.push({ x: n.pos[0], z: n.pos[1], r: 0.6, npc: true });
    const label = document.createElement('div');
    label.className = 'label';
    labelsEl.appendChild(label);
    const rec = { ...n, obj, label, phase: Math.random() * 5 };
    if (n.parceiro) {
      const p = buildCreature(CREATURES[n.parceiro], n.parceiro);
      p.position.set(n.pos[0] + 1.1, 0, n.pos[1] - 0.6);
      p.rotation.y = obj.rotation.y;
      p.scale.setScalar(0.75);
      scene.add(p);
      rec.partnerObj = p;
    }
    npcObjs.push(rec);
    return rec;
  }
  npcs.forEach(addNpc);
  const spotObjs = spots.map(s => {
    const label = document.createElement('div');
    label.className = 'label spot';
    labelsEl.appendChild(label);
    const marker = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.07, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.8 }));
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(s.pos[0], 0.06, s.pos[1]);
    scene.add(marker);
    return { ...s, label, marker };
  });

  // ── Controles ──
  const target = { active: false, x: 0, z: 0 };
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ray = new THREE.Raycaster();
  let paused = false;
  const onDown = ev => {
    if (paused || ui.isDialogOpen() || ui.isPanelOpen()) return;
    ray.setFromCamera(ndc(ev), camera);
    // clicou num NPC?
    for (const n of npcObjs) {
      if (ray.intersectObject(n.obj, true).length) {
        target.active = true; target.x = n.pos[0]; target.z = n.pos[1] + 1.4; target.npc = n;
        return;
      }
    }
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(ground, p)) { target.active = true; target.x = p.x; target.z = p.z; target.npc = null; }
  };
  renderer.domElement.addEventListener('pointerdown', onDown);

  const camOff = new THREE.Vector3(0, 5.2, 10);
  const camLook = new THREE.Vector3();
  camera.position.copy(player.position).add(camOff);

  let near = null;
  function interact(it) {
    if (!it) return;
    target.active = false;
    ui.setPrompt(null);
    if (it.obj) {
      // NPC vira para Zenny
      const dx = player.position.x - it.obj.position.x, dz = player.position.z - it.obj.position.z;
      it.obj.rotation.y = Math.atan2(dx, dz);
      player.rotation.y = Math.atan2(-dx, -dz);
    }
    paused = true;
    Promise.resolve(it.acao?.()).finally(() => { paused = false; });
  }

  function collide(x, z) {
    for (const c of colliders) {
      if (c.r != null) {
        const dx = x - c.x, dz = z - c.z;
        if (dx * dx + dz * dz < (c.r + 0.35) ** 2) return true;
      } else if (x > c.minx - 0.35 && x < c.maxx + 0.35 && z > c.minz - 0.35 && z < c.maxz + 0.35) return true;
    }
    return false;
  }

  function update(dt, t) {
    let mx = 0, mz = 0;
    const busy = paused || ui.isDialogOpen() || ui.isPanelOpen();
    if (!busy) {
      if (keys.w || keys.arrowup) mz -= 1;
      if (keys.s || keys.arrowdown) mz += 1;
      if (keys.a || keys.arrowleft) mx -= 1;
      if (keys.d || keys.arrowright) mx += 1;
      if (mx || mz) target.active = false;
      else if (target.active) {
        const dx = target.x - player.position.x, dz = target.z - player.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.25) {
          target.active = false;
          if (target.npc) interact(target.npc);
        } else { mx = dx / d; mz = dz / d; }
      }
    }
    const len = Math.hypot(mx, mz);
    const moving = len > 0;
    if (moving) {
      const sp = 5.2 * dt;
      mx /= len; mz /= len;
      const nx = player.position.x + mx * sp, nz = player.position.z + mz * sp;
      if (!collide(nx, nz)) { player.position.x = nx; player.position.z = nz; }
      else if (!collide(nx, player.position.z)) player.position.x = nx;
      else if (!collide(player.position.x, nz)) player.position.z = nz;
      else target.active = false;
      const ang = Math.atan2(mx, mz);
      player.rotation.y = lerpAngle(player.rotation.y, ang, Math.min(1, dt * 12));
    }
    animate(player, t, moving);
    if (partner) {
      // ao lado e um pouco atrás de Zenny
      const ry = player.rotation.y;
      const back = new THREE.Vector3(Math.sin(ry) * -0.6 + Math.cos(ry) * 1.3, 0, Math.cos(ry) * -0.6 - Math.sin(ry) * 1.3).add(player.position);
      const d = partner.position.distanceTo(back);
      const pm = d > 0.3;
      if (pm) partner.position.lerp(back, Math.min(1, dt * 3.5));
      partner.rotation.y = lerpAngle(partner.rotation.y, player.rotation.y, dt * 5);
      animate(partner, t, pm && d > 0.6, 1.3);
    }

    camLook.copy(player.position).add(new THREE.Vector3(0, 1.8, -5));
    camera.position.lerp(new THREE.Vector3().copy(player.position).add(camOff), Math.min(1, dt * 4));
    camera.lookAt(camLook);

    // proximidade
    near = null;
    let best = 2.4;
    for (const n of npcObjs) {
      animate(n.obj, t, false, n.phase);
      if (n.partnerObj) animate(n.partnerObj, t, false, n.phase + 1);
      const d = Math.hypot(n.pos[0] - player.position.x, n.pos[1] - player.position.z);
      if (d < best && n.acao) { best = d; near = n; }
    }
    for (const s of spotObjs) {
      s.marker.material.opacity = 0.5 + Math.sin(t * 3) * 0.3;
      const d = Math.hypot(s.pos[0] - player.position.x, s.pos[1] - player.position.z);
      if (d < (s.raio || 1.8) && d < best + 0.5) { best = d; near = s; }
    }
    if (!busy && near) ui.setPrompt(near.prompt || (near.obj ? `💬 Falar com ${near.nome || CHARACTERS[near.id]?.apelido || CREATURES[near.id]?.nome}` : near.nome), () => interact(near));
    else ui.setPrompt(null);

    // rótulos
    for (const n of npcObjs) {
      const p = project(new THREE.Vector3(n.pos[0], 2.35 * (CHARACTERS[n.id]?.aparencia.altura || 0.9), n.pos[1]), camera);
      const d = Math.hypot(n.pos[0] - player.position.x, n.pos[1] - player.position.z);
      n.label.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      n.label.style.display = p.behind || d > 16 ? 'none' : '';
      n.label.innerHTML = (n.marca ? '<span class="bang">❗</span>' : '') + (n.nome || CHARACTERS[n.id]?.apelido || CREATURES[n.id]?.nome);
    }
    for (const s of spotObjs) {
      const p = project(new THREE.Vector3(s.pos[0], 1.4, s.pos[1]), camera);
      const d = Math.hypot(s.pos[0] - player.position.x, s.pos[1] - player.position.z);
      s.label.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      s.label.style.display = p.behind || d > 18 ? 'none' : '';
      s.label.innerHTML = (s.marca ? '<span class="bang">❗</span>' : '') + s.nome;
    }
    state.pos = [player.position.x, player.position.z];
  }

  function dispose() {
    renderer.domElement.removeEventListener('pointerdown', onDown);
    labelsEl.innerHTML = '';
    ui.setPrompt(null);
  }

  // API para a história mudar NPCs
  const api = {
    scene, camera, update, dispose,
    setMark(id, on) { const n = npcObjs.find(x => x.id === id) || spotObjs.find(x => x.id === id); if (n) n.marca = on; },
    player,
  };
  return api;
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// ───────────────────── Construção do cenário ─────────────────────
function buildWorld(scene, colliders, night) {
  const grass = toon(night ? '#3c6a4a' : '#7cc55a');
  const g = new THREE.Mesh(new THREE.CircleGeometry(220, 48), grass);
  g.rotation.x = -Math.PI / 2;
  g.receiveShadow = true;
  scene.add(g);

  // colinas ao redor
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
    const r = 70 + Math.random() * 50;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(18 + Math.random() * 16, 16, 10), toon(night ? '#2f5a40' : (i % 2 ? '#6ab84e' : '#8fd06a')));
    hill.scale.y = 0.35 + Math.random() * 0.2;
    hill.position.set(Math.cos(a) * r, -2, Math.sin(a) * r);
    scene.add(hill);
  }
  // montanhas distantes
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.85 + (i / 8) * Math.PI * 0.7;
    const m = new THREE.Mesh(new THREE.ConeGeometry(30 + Math.random() * 15, 50 + Math.random() * 30, 6), toon(night ? '#2a2f55' : '#7d9fd0'));
    m.position.set(Math.cos(a) * 170, 15, Math.sin(a) * 170);
    scene.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(10, 14, 6), toon('#f4f8ff'));
    cap.position.set(m.position.x, m.position.y + m.geometry.parameters.height / 2 - 6, m.position.z);
    scene.add(cap);
  }

  // caminho de pedra
  const pathMat = toon(night ? '#9a94a8' : '#e8dcc0');
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4, 42), pathMat);
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.02, 4);
  path.receiveShadow = true;
  scene.add(path);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(7, 32), pathMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.025, 0);
  plaza.receiveShadow = true;
  scene.add(plaza);
  for (const [x, w] of [[-12, 20], [12, 20]]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(w, 3), pathMat);
    side.rotation.x = -Math.PI / 2;
    side.position.set(x, 0.022, -12.5);
    scene.add(side);
  }

  // ── Castelo ──
  const stone = night ? '#b8b0c8' : '#f1ead8';
  const stone2 = night ? '#8c84a0' : '#d8ccb0';
  const roof = night ? '#3a4380' : '#4d6bc8';
  const castle = new THREE.Group();
  scene.add(castle);
  const keep = part(new THREE.BoxGeometry(26, 12, 12), stone);
  keep.position.set(0, 6, -22);
  castle.add(keep);
  colliders.push({ minx: -13, maxx: 13, minz: -28, maxz: -16 });
  const keepRoof = part(new THREE.ConeGeometry(16, 8, 4), roof);
  keepRoof.rotation.y = Math.PI / 4;
  keepRoof.scale.set(1.15, 1, 0.55);
  keepRoof.position.set(0, 16, -22);
  castle.add(keepRoof);
  // torre central alta
  const tower = part(new THREE.CylinderGeometry(3.2, 3.6, 22, 16), stone);
  tower.position.set(0, 11, -25);
  castle.add(tower);
  const tRoof = part(new THREE.ConeGeometry(4.2, 9, 16), roof);
  tRoof.position.set(0, 26.5, -25);
  castle.add(tRoof);
  // torres dos quatro tronos (Aeris, Hidrus, Floris, Litus)
  const throneColors = ['#9fd8ff', '#3f8cff', '#5cc95c', '#b5874f'];
  [[-15, -16], [15, -16], [-15, -28], [15, -28]].forEach(([x, z], i) => {
    const tw = part(new THREE.CylinderGeometry(2.4, 2.7, 17, 14), stone);
    tw.position.set(x, 8.5, z);
    castle.add(tw);
    colliders.push({ x, z, r: 2.8 });
    const r = part(new THREE.ConeGeometry(3.2, 7, 14), roof);
    r.position.set(x, 20.5, z);
    castle.add(r);
    const flag = part(new THREE.BoxGeometry(1.6, 1, 0.05), throneColors[i], { outline: false });
    flag.position.set(x + 0.8, 25, z);
    castle.add(flag);
    const pole = part(new THREE.CylinderGeometry(0.05, 0.05, 2.4), '#444', { outline: false });
    pole.position.set(x, 24.6, z);
    castle.add(pole);
  });
  // portas e janelas
  const doorMat = '#6b4a3a';
  const doors = [[0, 'grande'], [-9, ''], [9, '']];
  doors.forEach(([x, k]) => {
    const w = k ? 3.2 : 2, h = k ? 5 : 3.4;
    const d = part(new THREE.BoxGeometry(w, h, 0.4), doorMat);
    d.position.set(x, h / 2, -15.9);
    castle.add(d);
    const arch = part(new THREE.CylinderGeometry(w / 2, w / 2, 0.42, 16, 1, false, 0, Math.PI), doorMat);
    arch.rotation.x = Math.PI / 2;
    arch.rotation.z = Math.PI / 2;
    arch.rotation.y = Math.PI / 2;
    arch.position.set(x, h, -15.9);
    castle.add(arch);
  });
  for (let i = -4; i <= 4; i++) {
    if (i === 0 || Math.abs(i) === 3) continue;
    for (const y of [5, 9]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.6), new THREE.MeshBasicMaterial({ color: night ? 0xffd27a : 0x5a7ab8 }));
      win.position.set(i * 2.8, y, -15.95);
      castle.add(win);
    }
  }
  // varanda/escadaria
  const stairs = part(new THREE.BoxGeometry(8, 0.5, 2.5), stone2);
  stairs.position.set(0, 0.25, -14.8);
  castle.add(stairs);

  // ── Muralha do pátio ──
  const wallH = 3.2;
  const walls = [
    [-28, 0, 1.5, 32], [28, 0, 1.5, 32],  // laterais
    [-16, 26, 22, 1.5], [16, 26, 22, 1.5], // frente (com portão no meio)
  ];
  walls.forEach(([x, z, w, d]) => {
    const wall = part(new THREE.BoxGeometry(w, wallH, d), stone2);
    wall.position.set(x, wallH / 2, z - (d > 20 ? 0 : 0));
    if (d > 20) wall.position.z = z + 0;
    scene.add(wall);
    colliders.push({ minx: x - w / 2, maxx: x + w / 2, minz: wall.position.z - d / 2, maxz: wall.position.z + d / 2 });
    // ameias
    const n = Math.floor(Math.max(w, d) / 2);
    for (let i = 0; i < n; i++) {
      const m = part(new THREE.BoxGeometry(0.8, 0.8, 0.8), stone2, { outline: false });
      if (w > d) m.position.set(x - w / 2 + 1 + i * 2, wallH + 0.4, wall.position.z);
      else m.position.set(x, wallH + 0.4, wall.position.z - d / 2 + 1 + i * 2);
      scene.add(m);
    }
  });
  // paredes laterais ligando ao castelo
  for (const sx of [-1, 1]) {
    const w = part(new THREE.BoxGeometry(14, wallH, 1.5), stone2);
    w.position.set(sx * 21, wallH / 2, -16);
    scene.add(w);
    colliders.push({ minx: sx * 21 - 7, maxx: sx * 21 + 7, minz: -16.75, maxz: -15.25 });
  }
  // portão
  for (const sx of [-1, 1]) {
    const p = part(new THREE.CylinderGeometry(1.2, 1.4, 6, 10), stone);
    p.position.set(sx * 4.5, 3, 26);
    scene.add(p);
    colliders.push({ x: sx * 4.5, z: 26, r: 1.4 });
    const c = part(new THREE.ConeGeometry(1.6, 2.4, 10), roof);
    c.position.set(sx * 4.5, 7.2, 26);
    scene.add(c);
  }
  colliders.push({ minx: -3.5, maxx: 3.5, minz: 28.5, maxz: 30 }); // limite além do portão
  colliders.push({ minx: -30, maxx: 30, minz: 30, maxz: 31 });

  // ── Fonte central ──
  const basin = part(new THREE.CylinderGeometry(3, 3.3, 0.8, 24), stone);
  basin.position.y = 0.4;
  scene.add(basin);
  colliders.push({ x: 0, z: 0, r: 3.2 });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.1, 24), toon('#5ab0ff', { emissive: new THREE.Color('#2a70c0'), emissiveIntensity: 0.3 }));
  water.position.y = 0.75;
  scene.add(water);
  const col = part(new THREE.CylinderGeometry(0.35, 0.5, 2.4, 10), stone);
  col.position.y = 1.6;
  scene.add(col);
  const bowl = part(new THREE.CylinderGeometry(1.1, 0.5, 0.5, 16), stone);
  bowl.position.y = 2.9;
  scene.add(bowl);

  // ── Jardim (oeste) ──
  const flowerCols = ['#ff7aa8', '#ffd84a', '#ffffff', '#b28cff', '#ff9a5d'];
  for (let i = 0; i < 140; i++) {
    const x = -24 + Math.random() * 16, z = -10 + Math.random() * 24;
    if (Math.abs(x + 15) < 2.5 && Math.abs(z - 2) < 2.5) continue;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), toon(flowerCols[i % flowerCols.length]));
    f.position.set(x, 0.25, z);
    scene.add(f);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.25, 4), toon('#3a8a3a'));
    st.position.set(x, 0.12, z);
    scene.add(st);
  }
  // sebes
  [[-20, -8, 8], [-20, 12, 8], [-10, 14, 4]].forEach(([x, z, w]) => {
    const h = part(new THREE.BoxGeometry(w, 1.2, 1.2), night ? '#2a5a3a' : '#3f9a4a');
    h.position.set(x, 0.6, z);
    scene.add(h);
    colliders.push({ minx: x - w / 2, maxx: x + w / 2, minz: z - 0.6, maxz: z + 0.6 });
  });
  // árvores
  const treeSpots = [[-24, -12], [-22, 18], [-6, 20], [24, 18], [22, -10], [-25, 4], [25, 6], [7, 21]];
  treeSpots.forEach(([x, z]) => addTree(scene, x, z, night, colliders));
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, r = 36 + Math.random() * 30;
    addTree(scene, Math.cos(a) * r, Math.sin(a) * r, night);
  }

  // ── Pátio de treino (leste) ──
  const sand = new THREE.Mesh(new THREE.CircleGeometry(6, 24), toon(night ? '#8a7a68' : '#e9d29a'));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(15, 0.03, 4);
  sand.receiveShadow = true;
  scene.add(sand);
  [[18, 1], [19, 6], [12, 8]].forEach(([x, z]) => {
    const post = part(new THREE.CylinderGeometry(0.15, 0.15, 1.8), '#8a6a4a');
    post.position.set(x, 0.9, z);
    scene.add(post);
    const dummy = part(new THREE.SphereGeometry(0.45, 10, 8), '#d8b880');
    dummy.position.set(x, 1.9, z);
    scene.add(dummy);
    const arm = part(new THREE.CylinderGeometry(0.08, 0.08, 1.4), '#8a6a4a');
    arm.rotation.z = Math.PI / 2;
    arm.position.set(x, 1.4, z);
    scene.add(arm);
    colliders.push({ x, z, r: 0.5 });
  });

  // ── Lanternas ──
  [[-3, 10], [3, 10], [-3, 18], [3, 18], [-6, -6], [6, -6]].forEach(([x, z]) => {
    const p = part(new THREE.CylinderGeometry(0.1, 0.12, 2.6), '#3a3040');
    p.position.set(x, 1.3, z);
    scene.add(p);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: night ? 0xffd27a : 0xfff4d0 }));
    lamp.position.set(x, 2.75, z);
    scene.add(lamp);
    if (night) {
      const l = new THREE.PointLight(0xffc870, 6, 9, 1.6);
      l.position.set(x, 2.7, z);
      scene.add(l);
    }
    colliders.push({ x, z, r: 0.25 });
  });
}

function addTree(scene, x, z, night, colliders) {
  const t = new THREE.Group();
  const trunk = part(new THREE.CylinderGeometry(0.3, 0.45, 2.4, 8), '#7a5a3a');
  trunk.position.y = 1.2;
  t.add(trunk);
  const leafCol = night ? '#2a5a40' : ['#4fae4f', '#5cc05c', '#3f9a5a'][Math.floor(Math.random() * 3)];
  for (let i = 0; i < 3; i++) {
    const l = part(new THREE.SphereGeometry(1.5 - i * 0.3, 10, 8), leafCol);
    l.position.set((Math.random() - 0.5) * 0.6, 2.8 + i * 0.9, (Math.random() - 0.5) * 0.6);
    t.add(l);
  }
  t.position.set(x, 0, z);
  const s = 0.9 + Math.random() * 0.5;
  t.scale.setScalar(s);
  scene.add(t);
  colliders?.push({ x, z, r: 0.6 * s });
}
