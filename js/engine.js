// Motor básico: renderizador, troca de cenas, laço de animação e utilidades.
import * as THREE from '../vendor/three.module.js';

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.getElementById('game').appendChild(renderer.domElement);

let current = null;
const clock = new THREE.Clock();

export function setScene(s) {
  if (current?.dispose) current.dispose();
  current = s;
  resize();
}
export const getScene = () => current;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  if (current?.camera) {
    current.camera.aspect = w / h;
    current.camera.updateProjectionMatrix();
  }
  current?.resize?.(w, h);
}
window.addEventListener('resize', resize);

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (current) {
    current.update?.(dt, t);
    renderer.render(current.scene, current.camera);
  }
}
loop();

// Céu em degradê (estilo "dia claro" ou "noite").
export function makeSky(top, bottom, radius = 400) {
  const geo = new THREE.SphereGeometry(radius, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP).y; gl_FragColor = vec4(mix(bottom, top, smoothstep(-0.05, 0.5, h)), 1.); }',
  });
  return new THREE.Mesh(geo, mat);
}

// Nuvens fofas.
export function makeClouds(n = 14, spread = 160, y = 55) {
  const g = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (let i = 0; i < n; i++) {
    const c = new THREE.Group();
    const parts = 3 + Math.floor(Math.random() * 3);
    for (let j = 0; j < parts; j++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 3, 10, 8), mat);
      m.position.set(j * 4 - parts * 2, Math.random() * 2, Math.random() * 3);
      m.scale.y = 0.6;
      c.add(m);
    }
    const a = Math.random() * Math.PI * 2;
    const r = spread * (0.5 + Math.random() * 0.5);
    c.position.set(Math.cos(a) * r, y + Math.random() * 20, Math.sin(a) * r);
    g.add(c);
  }
  return g;
}

// Converte evento de ponteiro em coordenadas normalizadas.
export function ndc(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  return new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
}

export function project(obj3dOrVec, camera) {
  const v = obj3dOrVec.isVector3 ? obj3dOrVec.clone() : obj3dOrVec.getWorldPosition(new THREE.Vector3());
  v.project(camera);
  return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight, behind: v.z > 1 };
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));
