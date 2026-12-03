// Cenas de palco: o Salão de Anúncios (Teste de Potencial) e o
// Jardim da Primavera (Cerimônia de Escolha).
import * as THREE from '../../vendor/three.module.js';
import { makeSky, makeClouds } from '../engine.js';
import { buildCharacter, buildCreature, animate, part, toon } from '../models.js';
import { CHARACTERS } from '../data/characters.js';
import { CREATURES, RANKS } from '../data/creatures.js';

export function createStage(mode = 'cerimonia', { publico = [], criaturas = [] } = {}) {
  const scene = new THREE.Scene();
  const indoor = mode === 'teste';
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 600);
  const actors = {};
  const tmpV = new THREE.Vector3();

  if (indoor) {
    scene.background = new THREE.Color('#2a2040');
    scene.add(new THREE.HemisphereLight(0xfff0e0, 0x403050, 1.3));
    const key = new THREE.DirectionalLight(0xfff0d0, 1.4);
    key.position.set(5, 14, 8);
    key.castShadow = true;
    scene.add(key);
    // piso xadrez
    for (let x = -7; x <= 7; x++) for (let z = -9; z <= 5; z++) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.2, 1.98), toon((x + z) % 2 ? '#e8dcc0' : '#bba888'));
      t.position.set(x * 2, -0.1, z * 2);
      t.receiveShadow = true;
      scene.add(t);
    }
    // tapete
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4, 24), toon('#8a2236'));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.02, -2);
    scene.add(rug);
    // colunas e estandartes
    const banners = ['#9fd8ff', '#3f8cff', '#5cc95c', '#b5874f'];
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
      const z = -14 + i * 5;
      const c = part(new THREE.CylinderGeometry(0.7, 0.8, 12, 12), '#f1ead8');
      c.position.set(sx * 8, 6, z);
      scene.add(c);
      const b = part(new THREE.BoxGeometry(1.6, 4, 0.08), banners[i], { outline: false });
      b.position.set(sx * 7.1, 7.5, z);
      b.rotation.y = sx * Math.PI / 2;
      scene.add(b);
    }
    const back = part(new THREE.BoxGeometry(30, 14, 1), '#d8ccb0');
    back.position.set(0, 7, -18);
    scene.add(back);
    // vitral
    const glass = new THREE.Mesh(new THREE.CircleGeometry(3.5, 24), new THREE.MeshBasicMaterial({ color: 0x9fc8ff }));
    glass.position.set(0, 9, -17.4);
    scene.add(glass);
    // cristal do teste
    const pedestal = part(new THREE.CylinderGeometry(1, 1.3, 1.2, 12), '#f1ead8');
    pedestal.position.set(0, 0.6, -6);
    scene.add(pedestal);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), new THREE.MeshToonMaterial({ color: 0xdfe8ff, emissive: 0x8899cc, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 }));
    crystal.position.set(0, 2.4, -6);
    crystal.scale.y = 1.6;
    scene.add(crystal);
    const cLight = new THREE.PointLight(0xaabbff, 4, 12);
    cLight.position.set(0, 2.6, -6);
    scene.add(cLight);
    actors.crystal = { obj: crystal, light: cLight };
  } else {
    scene.add(makeSky('#5aa8ef', '#ffe8f2'));
    scene.add(makeClouds(10));
    scene.fog = new THREE.Fog('#ffe8f2', 50, 150);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x7a9a5a, 1.6));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.2);
    sun.position.set(15, 30, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
    scene.add(sun);
    const g = new THREE.Mesh(new THREE.CircleGeometry(150, 40), toon('#86cf62'));
    g.rotation.x = -Math.PI / 2;
    g.receiveShadow = true;
    scene.add(g);
    // círculo de pedra
    const ring = new THREE.Mesh(new THREE.RingGeometry(9, 10.5, 48), toon('#e8dcc0'));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    scene.add(ring);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(4, 32), toon('#f1ead8'));
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.03;
    scene.add(inner);
    // símbolo das quatro estações
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), toon(['#ff9ac0', '#ffd84a', '#ff9a5d', '#9fd8ff'][i]));
      s.rotation.x = -Math.PI / 2;
      const a = i * Math.PI / 2 + Math.PI / 4;
      s.position.set(Math.cos(a) * 2.6, 0.04, Math.sin(a) * 2.6);
      scene.add(s);
    }
    // árvores floridas de primavera
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 16 + (i % 3) * 3;
      const t = new THREE.Group();
      const trunk = part(new THREE.CylinderGeometry(0.3, 0.45, 2.6, 8), '#7a5a3a');
      trunk.position.y = 1.3;
      t.add(trunk);
      for (let j = 0; j < 4; j++) {
        const l = part(new THREE.SphereGeometry(1.4, 10, 8), j % 2 ? '#ffb8d0' : '#ffd0e0');
        l.position.set(Math.cos(j * 1.7) * 0.9, 3 + (j % 2) * 0.7, Math.sin(j * 1.7) * 0.9);
        t.add(l);
      }
      t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      scene.add(t);
    }
    // pétalas caindo
    const petals = new THREE.Group();
    for (let i = 0; i < 120; i++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshBasicMaterial({ color: 0xffc0d8, side: THREE.DoubleSide }));
      p.position.set((Math.random() - 0.5) * 40, Math.random() * 14, (Math.random() - 0.5) * 40);
      p.userData.v = 0.4 + Math.random() * 0.6;
      petals.add(p);
    }
    scene.add(petals);
    actors.petals = petals;
  }

  // ── pedestais com as criaturas (semicírculo ao fundo) ──
  const n = criaturas.length;
  criaturas.forEach((id, i) => {
    const a = Math.PI + (n === 1 ? Math.PI / 2 : (i / (n - 1)) * Math.PI);
    const x = Math.cos(a) * 9.6, z = Math.sin(a) * 6.8 - 1.5;
    const c = CREATURES[id];
    const ped = part(new THREE.CylinderGeometry(0.9, 1.1, 0.7, 12), '#f1ead8');
    ped.position.set(x, 0.35, z);
    scene.add(ped);
    const gem = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 24), new THREE.MeshBasicMaterial({ color: RANKS[c.rank].cor }));
    gem.rotation.x = -Math.PI / 2;
    gem.position.set(x, 0.72, z);
    scene.add(gem);
    const obj = buildCreature(c, id);
    obj.position.set(x, 0.7, z);
    obj.lookAt(0, 0.7, 2);
    scene.add(obj);
    actors[id] = { obj, base: obj.position.clone(), ped, gem, phase: i, visible: true, state: 'idle' };
  });

  // ── personagens ──
  function place(id, x, z, rotY = Math.PI, partnerId = null) {
    const obj = buildCharacter(CHARACTERS[id].aparencia, id);
    obj.position.set(x, 0, z);
    obj.rotation.y = rotY;
    scene.add(obj);
    actors[id] = { obj, base: obj.position.clone(), phase: Math.random() * 4, state: 'idle' };
    if (partnerId) addPartner(id, partnerId);
    return obj;
  }
  function addPartner(ownerId, cid) {
    const o = actors[ownerId].obj;
    const p = buildCreature(CREATURES[cid], cid);
    p.position.set(o.position.x + 1.1, 0, o.position.z + 0.4);
    p.rotation.y = o.rotation.y;
    p.scale.setScalar(0.75);
    scene.add(p);
    actors['p_' + ownerId] = { obj: p, base: p.position.clone(), phase: Math.random() * 4, state: 'idle' };
  }
  publico.forEach(p => place(p.id, p.pos[0], p.pos[1], p.rot ?? Math.PI, p.parceiro));

  // ── câmera ──
  const camPos = new THREE.Vector3(0, 6, 14);
  const camTarget = new THREE.Vector3(0, 1.2, -2);
  const curLook = camTarget.clone();
  camera.position.copy(camPos);
  let orbit = !indoor;

  const fx = []; // efeitos temporários
  function update(dt, t) {
    for (const [k, a] of Object.entries(actors)) {
      if (!a.obj || k === 'crystal' || k === 'petals') continue;
      if (a.state === 'idle') animate(a.obj, t, false, a.phase);
      else if (a.state === 'recusa') {
        a.obj.rotation.y += dt * 2.5;
        if (a.t0 == null) a.t0 = t;
        if (t - a.t0 > 1.2) { a.state = 'idle'; a.t0 = null; a.obj.lookAt(0, a.obj.position.y, 8); }
      } else if (a.state === 'aceita') {
        animate(a.obj, t, true, a.phase);
      } else if (a.state === 'flutua') {
        a.obj.position.y = a.base.y + 0.6 + Math.sin(t * 2) * 0.25;
        animate(a.obj, t, false, a.phase);
      }
      if (a.moveTo) {
        a.obj.position.lerp(a.moveTo, Math.min(1, dt * 2));
        if (a.obj.position.distanceTo(a.moveTo) < 0.05) a.moveTo = null;
      }
    }
    if (actors.crystal) {
      actors.crystal.obj.rotation.y += dt * 0.8;
      actors.crystal.obj.position.y = 2.4 + Math.sin(t * 1.6) * 0.1;
    }
    if (actors.petals) for (const p of actors.petals.children) {
      p.position.y -= p.userData.v * dt;
      p.position.x += Math.sin(t + p.position.z) * dt * 0.4;
      p.rotation.x += dt; p.rotation.z += dt * 0.7;
      if (p.position.y < 0) p.position.y = 14;
    }
    for (let i = fx.length - 1; i >= 0; i--) { if (fx[i](dt, t)) fx.splice(i, 1); }

    if (orbit) {
      camPos.set(Math.sin(t * 0.08) * 3, 6.5, 14);
    }
    camera.position.lerp(camPos, Math.min(1, dt * 2.2));
    curLook.lerp(camTarget, Math.min(1, dt * 2.5));
    camera.lookAt(curLook);
  }

  const api = {
    scene, camera, update, actors,
    place, addPartner,
    dispose() {},
    focus(id, dist = 4.5, h = 1.6) {
      orbit = false;
      const a = actors[id];
      if (!a) return;
      const p = a.obj.position;
      const dir = new THREE.Vector3(-p.x, 0, 6 - p.z).normalize();
      camPos.set(p.x + dir.x * dist, p.y + h + 1.2, p.z + dir.z * dist);
      camTarget.set(p.x, p.y + h * 0.6, p.z);
    },
    wide() { orbit = !indoor; camPos.set(0, 6.5, 14); camTarget.set(0, 1.2, -2); },
    shot(pos, look) { orbit = false; camPos.set(...pos); camTarget.set(...look); },
    setState(id, s) { if (actors[id]) { actors[id].state = s; actors[id].t0 = null; } },
    moveTo(id, x, z, y) { const a = actors[id]; if (a) a.moveTo = new THREE.Vector3(x, y ?? a.obj.position.y, z); },
    hide(id) { const a = actors[id]; if (a) { a.obj.visible = false; if (a.ped) { a.ped.visible = false; a.gem.visible = false; } } },
    show(id) { const a = actors[id]; if (a) { a.obj.visible = true; if (a.ped) { a.ped.visible = true; a.gem.visible = true; } } },
    crystalColor(hex) {
      const c = actors.crystal;
      if (!c) return;
      c.obj.material.color.set(hex);
      c.obj.material.emissive.set(hex);
      c.light.color.set(hex);
      c.light.intensity = 14;
      const start = performance.now();
      fx.push(() => { const e = (performance.now() - start) / 1000; c.obj.scale.set(1 + Math.sin(e * 8) * 0.08, 1.6, 1); return e > 3; });
    },
    crystalReset() { const c = actors.crystal; if (c) { c.obj.material.color.set('#dfe8ff'); c.obj.material.emissive.set('#8899cc'); c.light.color.set('#aabbff'); c.light.intensity = 4; } },
    burst(id, color) {
      const a = actors[id];
      if (!a) return;
      const g = new THREE.Group();
      const parts = [];
      for (let i = 0; i < 40; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color }));
        m.position.copy(a.obj.position).add(new THREE.Vector3(0, 1, 0));
        m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 4 + 1, (Math.random() - 0.5) * 4);
        g.add(m); parts.push(m);
      }
      scene.add(g);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 32), new THREE.MeshBasicMaterial({ color, transparent: true }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(a.obj.position).add(new THREE.Vector3(0, 0.1, 0));
      scene.add(ring);
      let e = 0;
      fx.push(dt => {
        e += dt;
        for (const p of parts) { p.position.addScaledVector(p.userData.v, dt); p.userData.v.y -= 5 * dt; }
        ring.scale.setScalar(1 + e * 6);
        ring.material.opacity = Math.max(0, 1 - e);
        if (e > 1.4) { scene.remove(g); scene.remove(ring); return true; }
      });
    },
  };
  return api;
}
