// Modelos 3D provisórios, montados em código com formas simples e
// sombreamento "toon". Se o autor enviar um desenho, ele substitui o modelo.
import * as THREE from '../vendor/three.module.js';
import { getArt } from './state.js';

// Gradiente de 3 tons para o visual "cartoon".
const gradTex = (() => {
  const data = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

const matCache = new Map();
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradTex, ...opts });
  matCache.set(key, m);
  return m;
}
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1a1426, side: THREE.BackSide });

// Mesh com contorno (casca invertida um pouco maior).
export function part(geo, color, { outline = true, glow = null, shadow = true } = {}) {
  const g = new THREE.Group();
  const mat = glow ? toon(color, { emissive: new THREE.Color(glow), emissiveIntensity: 0.35 }) : toon(color);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow;
  g.add(m);
  if (outline) {
    const o = new THREE.Mesh(geo, outlineMat);
    o.scale.setScalar(1.06);
    g.add(o);
  }
  return g;
}

const S = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const C = (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s);
const K = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);

// ───────────────────────── PERSONAGENS ─────────────────────────
export function buildCharacter(ap, id) {
  const art = id && getArt()['p_' + id];
  if (art) return billboard(art, 1.7 * (ap.altura || 1));

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const h = ap.altura || 1;
  const slim = ap.magro ? 0.75 : 1;

  // pernas
  for (const sx of [-0.12, 0.12]) {
    const leg = part(C(0.07 * slim, 0.08 * slim, 0.45), ap.roupa2 || '#444');
    leg.position.set(sx, 0.23, 0);
    body.add(leg);
    const shoe = part(S(0.09, 8, 6), '#2a2230');
    shoe.scale.set(1, 0.6, 1.4);
    shoe.position.set(sx, 0.04, 0.03);
    body.add(shoe);
  }
  // tronco (túnica)
  const torso = part(C(0.2 * slim, 0.28 * slim, 0.55, 12), ap.roupa);
  torso.position.y = 0.72;
  body.add(torso);
  const belt = part(C(0.24 * slim, 0.24 * slim, 0.06, 12), ap.roupa2 || '#ccc', { outline: false });
  belt.position.y = 0.55;
  body.add(belt);
  // braços
  for (const sx of [-1, 1]) {
    const arm = part(C(0.055, 0.06, 0.42), ap.roupa);
    arm.position.set(sx * 0.27 * slim, 0.74, 0);
    arm.rotation.z = sx * 0.12;
    body.add(arm);
    const hand = part(S(0.06, 8, 6), ap.pele, { outline: false });
    hand.position.set(sx * 0.3 * slim, 0.52, 0);
    body.add(hand);
  }
  // cabeça (estilo chibi: grande)
  const head = new THREE.Group();
  head.position.y = 1.22;
  body.add(head);
  head.add(part(S(0.27, 16, 12), ap.pele));
  // olhos
  for (const sx of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(S(0.035, 8, 6), toon('#1a1426'));
    eye.position.set(sx, 0.0, 0.245);
    eye.scale.set(1, 1.35, 0.6);
    head.add(eye);
  }
  // cabelo
  const hair = buildHair(ap.cabeloForma, ap.cabelo);
  head.add(hair);

  body.scale.setScalar(h);
  root.userData.body = body;
  root.userData.head = head;
  return root;
}

function buildHair(forma, cor) {
  const g = new THREE.Group();
  const cap = part(new THREE.SphereGeometry(0.29, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), cor);
  cap.position.set(0, 0.03, -0.02);
  g.add(cap);
  if (forma === 'liso') {
    const fr = part(new THREE.BoxGeometry(0.46, 0.12, 0.08), cor, { outline: false });
    fr.position.set(0, 0.14, 0.23);
    fr.rotation.x = 0.25;
    g.add(fr);
    const back = part(new THREE.BoxGeometry(0.5, 0.3, 0.12), cor, { outline: false });
    back.position.set(0, -0.05, -0.2);
    g.add(back);
  } else if (forma === 'bagunçado') {
    for (let i = 0; i < 6; i++) {
      const sp = part(K(0.08, 0.2, 6), cor, { outline: false });
      const a = (i / 6) * Math.PI * 2;
      sp.position.set(Math.cos(a) * 0.18, 0.22, Math.sin(a) * 0.18);
      sp.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      g.add(sp);
    }
  } else if (forma === 'cachos') {
    for (let i = 0; i < 9; i++) {
      const b = part(S(0.09, 8, 6), cor, { outline: false });
      const a = (i / 9) * Math.PI * 2;
      b.position.set(Math.cos(a) * 0.24, 0.12 + (i % 2) * 0.06, Math.sin(a) * 0.22 - 0.02);
      g.add(b);
    }
  } else if (forma === 'longo') {
    const back = part(new THREE.BoxGeometry(0.5, 0.6, 0.14), cor, { outline: false });
    back.position.set(0, -0.2, -0.19);
    g.add(back);
  } else if (forma === 'penteado') {
    const top = part(S(0.16, 10, 8), cor, { outline: false });
    top.scale.set(1.6, 0.6, 1.2);
    top.position.set(0.05, 0.24, 0.05);
    g.add(top);
  }
  return g;
}

// ───────────────────────── CRIATURAS ─────────────────────────
export function buildCreature(c, id) {
  const art = id && getArt()['c_' + id];
  const m = c.modelo;
  if (art) return billboard(art, 1.4 * m.tam);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const glow = m.brilho;

  if (m.forma === 'quad' || m.forma === 'felino') {
    const cat = m.forma === 'felino';
    const torso = part(S(0.4, 14, 10), m.cor1);
    torso.scale.set(0.8, 0.75, 1.3);
    torso.position.y = 0.62;
    body.add(torso);
    const belly = part(S(0.3, 12, 8), m.cor2, { outline: false });
    belly.scale.set(0.8, 0.6, 1.2);
    belly.position.set(0, 0.52, 0.04);
    body.add(belly);
    for (const [x, z] of [[-0.18, 0.3], [0.18, 0.3], [-0.18, -0.3], [0.18, -0.3]]) {
      const leg = part(C(0.07, 0.06, 0.45), m.cor1);
      leg.position.set(x, 0.24, z);
      body.add(leg);
      const paw = part(S(0.075, 8, 6), m.cor2, { outline: false });
      paw.position.set(x, 0.03, z + 0.02);
      body.add(paw);
    }
    const neck = part(C(0.12, 0.16, 0.3), m.cor1);
    neck.position.set(0, 0.85, 0.42);
    neck.rotation.x = 0.5;
    body.add(neck);
    const head = new THREE.Group();
    head.position.set(0, 1.02, 0.58);
    body.add(head);
    const hd = part(S(0.22, 14, 10), m.cor1);
    hd.scale.set(1, 0.95, cat ? 1 : 1.15);
    head.add(hd);
    const snout = part(S(0.11, 10, 8), m.cor2, { outline: false });
    snout.position.set(0, -0.05, 0.19);
    snout.scale.set(1.1, 0.8, 1);
    head.add(snout);
    addEyes(head, 0.21, 0.07, 0.04);
    if (m.chifres === 'asas') {
      for (const sx of [-1, 1]) {
        const wing = part(K(0.09, 0.55, 5), m.cor3, { glow });
        wing.position.set(sx * 0.14, 0.3, -0.05);
        wing.rotation.set(-0.5, 0, sx * -0.6);
        head.add(wing);
        const tip = part(K(0.06, 0.32, 5), m.cor2, { glow });
        tip.position.set(sx * 0.34, 0.42, -0.12);
        tip.rotation.set(-0.3, 0, sx * -1.1);
        head.add(tip);
      }
    } else if (m.chifres === 'galhos') {
      for (const sx of [-1, 1]) {
        const a = part(C(0.025, 0.035, 0.4, 6), '#8a6a4a', { outline: false });
        a.position.set(sx * 0.12, 0.3, -0.05);
        a.rotation.z = sx * -0.4;
        head.add(a);
        const fl = part(S(0.06, 8, 6), m.cor3, { outline: false });
        fl.position.set(sx * 0.22, 0.48, -0.05);
        head.add(fl);
      }
    }
    if (m.orelhas || cat) {
      for (const sx of [-1, 1]) {
        const ear = part(K(0.08, m.orelhas === 'redonda' ? 0.1 : 0.2, 4), m.cor1);
        ear.position.set(sx * 0.13, 0.2, -0.02);
        ear.rotation.z = sx * -0.25;
        head.add(ear);
        if (m.orelhas === 'tufo') {
          const tuft = part(K(0.025, 0.14, 4), m.cor3, { outline: false, glow });
          tuft.position.set(sx * 0.15, 0.37, -0.02);
          head.add(tuft);
        }
      }
    }
    if (m.coroa) {
      for (let i = 0; i < 5; i++) {
        const sp = part(K(0.03, 0.12, 4), m.cor3, { outline: false, glow });
        const a = (i / 5) * Math.PI - Math.PI / 2;
        sp.position.set(Math.sin(a) * 0.12, 0.24, Math.cos(a) * 0.06 - 0.05);
        head.add(sp);
      }
    }
    if (m.crina || m.juba) {
      const mane = part(S(m.juba ? 0.3 : 0.18, 12, 8), m.juba ? m.cor3 : m.cor2, { glow });
      mane.scale.set(m.juba ? 1.2 : 0.5, m.juba ? 1.1 : 1, m.juba ? 0.6 : 1.4);
      mane.position.set(0, m.juba ? 0.98 : 0.95, m.juba ? 0.45 : 0.3);
      body.add(mane);
    }
    if (m.casco) {
      const shell = part(new THREE.SphereGeometry(0.48, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.cor2, { glow });
      shell.scale.set(0.95, 0.9, 1.25);
      shell.position.y = 0.66;
      body.add(shell);
      for (let i = 0; i < 4; i++) {
        const sp = part(K(0.07, 0.16, 5), m.cor3, { outline: false, glow });
        sp.position.set(0, 1.05, -0.3 + i * 0.2);
        body.add(sp);
      }
    }
    if (m.asas) addMothWings(body, m, 0.85, -0.05, 1);
    addTail(body, m, -0.5, 0.65);
  } else if (m.forma === 'ave') {
    const b = part(S(0.4, 14, 10), m.cor1);
    b.scale.set(0.9, 0.95, 1.1);
    b.position.y = 0.55;
    body.add(b);
    const chest = part(S(0.28, 12, 8), m.cor2, { outline: false });
    chest.position.set(0, 0.5, 0.18);
    body.add(chest);
    const head = new THREE.Group();
    head.position.set(0, 0.95, 0.12);
    body.add(head);
    head.add(part(S(0.24, 12, 10), m.cor1));
    const beak = part(K(0.07, 0.22, 6), m.cor3);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.28);
    head.add(beak);
    addEyes(head, 0.2, 0.09, 0.04);
    if (m.crista) {
      for (let i = 0; i < 3; i++) {
        const f = part(K(0.04, 0.2, 4), m.cor2, { outline: false });
        f.position.set(0, 0.24, -0.05 - i * 0.07);
        f.rotation.x = -0.5 - i * 0.2;
        head.add(f);
      }
    }
    for (const sx of [-1, 1]) {
      const wing = part(S(0.25, 10, 8), m.cor1);
      wing.scale.set(0.3, 0.7, 1.1);
      wing.position.set(sx * 0.36, 0.6, -0.05);
      wing.rotation.z = sx * 0.3;
      body.add(wing);
      body.userData['asa' + sx] = wing;
      const leg = part(C(0.025, 0.025, 0.25, 6), m.cor3, { outline: false });
      leg.position.set(sx * 0.12, 0.12, 0.05);
      body.add(leg);
    }
    const tail = part(K(0.15, 0.4, 5), m.cor1);
    tail.rotation.x = -2.2;
    tail.position.set(0, 0.5, -0.45);
    body.add(tail);
  } else if (m.forma === 'serpente') {
    const segs = 7;
    for (let i = 0; i < segs; i++) {
      const t = i / (segs - 1);
      const r = 0.28 - t * 0.16;
      const seg = part(S(r, 12, 8), i % 2 ? m.cor1 : m.cor1);
      seg.position.set(Math.sin(t * Math.PI * 1.6) * 0.3, 0.3 + (1 - t) * 0.6, 0.3 - t * 1.3);
      body.add(seg);
      body.userData['seg' + i] = seg;
    }
    const head = new THREE.Group();
    head.position.set(0, 1.15, 0.55);
    body.add(head);
    const hd = part(S(0.26, 14, 10), m.cor1);
    hd.scale.set(1, 0.9, 1.3);
    head.add(hd);
    addEyes(head, 0.23, 0.11, 0.08);
    for (const sx of [-1, 1]) {
      const fin = part(K(0.08, 0.35, 4), m.cor2, { glow });
      fin.position.set(sx * 0.2, 0.15, -0.15);
      fin.rotation.set(-0.8, 0, sx * -0.7);
      head.add(fin);
    }
    if (m.crina) {
      for (let i = 0; i < 5; i++) {
        const f = part(S(0.1, 8, 6), m.cor2, { outline: false, glow });
        f.position.set(0, 1.25 - i * 0.12, 0.3 - i * 0.2);
        body.add(f);
      }
    }
  } else { // bolinha
    const b = part(S(0.42, 16, 12), m.cor1);
    b.scale.set(1, 0.92, 1);
    b.position.y = 0.42;
    body.add(b);
    const face = part(S(0.3, 12, 8), m.cor2, { outline: false });
    face.position.set(0, 0.42, 0.18);
    face.scale.set(1, 0.9, 0.6);
    body.add(face);
    const head = new THREE.Group();
    head.position.set(0, 0.45, 0.2);
    body.add(head);
    addEyes(head, 0.2, 0.12, m.olhosGrandes ? 0.07 : 0.045);
    for (const sx of [-1, 1]) {
      const foot = part(S(0.1, 8, 6), m.cor2);
      foot.scale.set(1, 0.6, 1.3);
      foot.position.set(sx * 0.2, 0.05, 0.08);
      body.add(foot);
    }
    if (m.espinhos) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const sp = part(K(0.06, 0.2, 5), i % 3 ? m.cor1 : m.cor3, { outline: false });
        sp.position.set(Math.cos(a) * 0.32, 0.55 + Math.sin(i) * 0.12, Math.sin(a) * 0.32 - 0.08);
        sp.lookAt(sp.position.x * 3, 2, sp.position.z * 3 - 0.3);
        sp.rotateX(Math.PI / 2);
        body.add(sp);
      }
    }
    if (m.casco) {
      const shell = part(new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.cor2);
      shell.position.set(0, 0.45, -0.08);
      shell.scale.set(1, 0.9, 1);
      body.add(shell);
    }
    if (m.antenas) {
      for (const sx of [-1, 1]) {
        const a = part(C(0.015, 0.015, 0.3, 4), m.cor2, { outline: false });
        a.position.set(sx * 0.12, 0.9, 0.05);
        a.rotation.z = sx * -0.4;
        body.add(a);
        const t = part(S(0.05, 8, 6), m.cor3, { outline: false, glow });
        t.position.set(sx * 0.19, 1.04, 0.05);
        body.add(t);
      }
    }
    if (m.asas) addMothWings(body, m, 0.6, -0.15, 0.8);
  }

  if (glow) {
    const light = new THREE.PointLight(glow, 0.6, 3);
    light.position.y = 0.8;
    root.add(light);
  }
  body.scale.setScalar(m.tam);
  root.userData.body = body;
  root.userData.forma = m.forma;
  return root;
}

function addEyes(head, z, x, r) {
  for (const sx of [-x, x]) {
    const eye = new THREE.Mesh(S(r, 8, 6), toon('#1a1426'));
    eye.position.set(sx, 0.04, z);
    eye.scale.set(1, 1.3, 0.6);
    head.add(eye);
    const sh = new THREE.Mesh(S(r * 0.35, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sh.position.set(sx + r * 0.3, 0.04 + r * 0.4, z + r * 0.4);
    head.add(sh);
  }
}

function addMothWings(body, m, y, z, s) {
  for (const sx of [-1, 1]) {
    const w = new THREE.Group();
    const top = part(S(0.4, 10, 6), m.cor3, { glow: m.brilho });
    top.scale.set(1.1, 0.75, 0.08);
    top.position.set(sx * 0.35, 0.12, 0);
    w.add(top);
    const bot = part(S(0.28, 10, 6), m.cor2, { glow: m.brilho });
    bot.scale.set(1, 0.8, 0.08);
    bot.position.set(sx * 0.28, -0.22, 0);
    w.add(bot);
    w.position.set(0, y, z);
    w.rotation.y = sx * 0.5;
    w.scale.setScalar(s);
    body.add(w);
    body.userData['asa' + sx] = w;
  }
}

function addTail(body, m, z, y) {
  if (!m.cauda) return;
  const g = new THREE.Group();
  g.position.set(0, y, z);
  if (m.cauda === 'longa') {
    const t = part(C(0.04, 0.07, 0.7, 8), m.cor1);
    t.rotation.x = -0.9;
    t.position.set(0, 0.2, -0.28);
    g.add(t);
    const tip = part(S(0.07, 8, 6), m.cor3, { glow: m.brilho });
    tip.position.set(0, 0.45, -0.55);
    g.add(tip);
  } else if (m.cauda === 'pluma') {
    const t = part(K(0.14, 0.55, 6), m.cor2, { glow: m.brilho });
    t.rotation.x = -2.3;
    t.position.set(0, 0.12, -0.2);
    g.add(t);
  } else if (m.cauda === 'chama') {
    const t = part(K(0.1, 0.4, 6), m.cor3, { glow: '#ffb050' });
    t.rotation.x = -2.0;
    t.position.set(0, 0.1, -0.15);
    g.add(t);
  } else if (m.cauda === 'tufo') {
    const t = part(C(0.03, 0.04, 0.45, 6), m.cor1);
    t.rotation.x = -1.1;
    t.position.set(0, 0.1, -0.2);
    g.add(t);
    const tip = part(S(0.09, 8, 6), m.cor3, { glow: m.brilho });
    tip.position.set(0, 0.2, -0.4);
    g.add(tip);
  } else {
    const t = part(K(0.08, 0.2, 5), m.cor1);
    t.rotation.x = -2.0;
    g.add(t);
  }
  body.add(g);
  body.userData.cauda = g;
}

// Desenho do autor como "cartaz" que sempre olha para a câmera.
const texLoader = new THREE.TextureLoader();
export function billboard(dataUrl, height) {
  const root = new THREE.Group();
  const tex = texLoader.load(dataUrl, t => {
    const ratio = t.image.width / t.image.height;
    sprite.scale.set(height * ratio, height, 1);
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(height, height, 1);
  sprite.position.y = height / 2;
  sprite.center.set(0.5, 0.5);
  const body = new THREE.Group();
  body.add(sprite);
  root.add(body);
  root.userData.body = body;
  root.userData.billboard = true;
  return root;
}

// Animação simples (respirar, andar, bater asas).
export function animate(obj, t, moving = false, phase = 0) {
  const b = obj.userData.body;
  if (!b) return;
  const tt = t + phase;
  if (moving) {
    b.position.y = Math.abs(Math.sin(tt * 10)) * 0.08;
    b.rotation.z = Math.sin(tt * 10) * 0.04;
  } else {
    b.position.y = Math.sin(tt * 2) * 0.025;
    b.rotation.z = 0;
  }
  if (b.userData['asa-1']) {
    const f = obj.userData.forma === 'ave' ? 0.3 : 0.25;
    b.userData['asa-1'].rotation.z = -f - Math.sin(tt * 6) * f;
    b.userData['asa1'].rotation.z = f + Math.sin(tt * 6) * f;
  }
  if (b.userData.cauda) b.userData.cauda.rotation.y = Math.sin(tt * 3) * 0.3;
}

// Retrato (imagem pequena) de um modelo, para fichas e diálogos.
let portraitRenderer = null;
const portraitCache = new Map();
export function portrait(kind, id, data) {
  const art = getArt()[(kind === 'c' ? 'c_' : 'p_') + id];
  if (art) return art;
  const key = kind + id;
  if (portraitCache.has(key)) return portraitCache.get(key);
  if (!portraitRenderer) {
    portraitRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    portraitRenderer.setSize(192, 192);
    portraitRenderer.setPixelRatio(1);
  }
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8888aa, 1.6));
  const dl = new THREE.DirectionalLight(0xffffff, 1.6);
  dl.position.set(2, 3, 4);
  scene.add(dl);
  const obj = kind === 'c' ? buildCreature(data, null) : buildCharacter(data.aparencia, null);
  obj.traverse(o => { if (o.isPointLight) o.intensity = 0; });
  scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  if (kind === 'p') {
    // enquadra o rosto
    const top = box.max.y;
    cam.position.set(0.25, top - 0.25, 1.6);
    cam.lookAt(0, top - 0.32, 0);
  } else {
    const d = Math.max(size.x, size.y, size.z) * 2.1;
    cam.position.set(center.x + d * 0.55, center.y + d * 0.25, center.z + d * 0.85);
    cam.lookAt(center);
  }
  portraitRenderer.render(scene, cam);
  const url = portraitRenderer.domElement.toDataURL();
  portraitCache.set(key, url);
  return url;
}
export function clearPortrait(kind, id) { portraitCache.delete(kind + id); }
