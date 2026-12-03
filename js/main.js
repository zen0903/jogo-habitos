import * as THREE from '../vendor/three.module.js';
import { setScene, makeSky, makeClouds } from './engine.js';
import { buildCreature, buildCharacter, animate, part, toon } from './models.js';
import { CREATURES } from './data/creatures.js';
import { CHARACTERS } from './data/characters.js';
import * as ui from './ui.js';
import { hasSave, load, resetSave, state } from './state.js';
import { startNewGame, continueGame, setTitleHandler, debug } from './story.js';

function titleScene() {
  const scene = new THREE.Scene();
  scene.add(makeSky('#3d8fe0', '#ffe2ef'));
  scene.add(makeClouds(16, 120, 30));
  scene.fog = new THREE.Fog('#ffe2ef', 30, 140);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7a9a5a, 1.6));
  const sun = new THREE.DirectionalLight(0xfff2d8, 2);
  sun.position.set(8, 20, 12);
  sun.castShadow = true;
  scene.add(sun);
  const g = new THREE.Mesh(new THREE.CircleGeometry(150, 40), toon('#86cf62'));
  g.rotation.x = -Math.PI / 2;
  g.receiveShadow = true;
  scene.add(g);
  // castelo ao longe
  const keep = part(new THREE.BoxGeometry(14, 8, 6), '#f1ead8');
  keep.position.set(0, 4, -48);
  scene.add(keep);
  [[-8, -48], [8, -48], [0, -50]].forEach(([x, z], i) => {
    const t = part(new THREE.CylinderGeometry(i === 2 ? 2.2 : 1.6, i === 2 ? 2.5 : 1.8, i === 2 ? 18 : 12, 12), '#f1ead8');
    t.position.set(x, (i === 2 ? 18 : 12) / 2, z);
    scene.add(t);
    const r = part(new THREE.ConeGeometry(i === 2 ? 3 : 2.3, 6, 12), '#4d6bc8');
    r.position.set(x, (i === 2 ? 18 : 12) + 3, z);
    scene.add(r);
  });
  for (let i = 0; i < 30; i++) {
    const a = Math.PI + Math.random() * Math.PI, r = 16 + Math.random() * 30;
    const t = part(new THREE.SphereGeometry(1.4 + Math.random(), 10, 8), Math.random() < 0.4 ? '#ffc0d8' : '#5cb85c');
    t.position.set(Math.cos(a) * r, 2.5, Math.sin(a) * r - 8);
    scene.add(t);
    const tr = part(new THREE.CylinderGeometry(0.25, 0.35, 2.5, 8), '#7a5a3a');
    tr.position.set(t.position.x, 1.2, t.position.z);
    scene.add(tr);
  }
  const zenny = buildCharacter(CHARACTERS.zenny.aparencia, 'zenny');
  zenny.position.set(-0.8, 0, 2);
  zenny.rotation.y = 0.3;
  scene.add(zenny);
  const umb = buildCreature(CREATURES.umbrelis, 'umbrelis');
  umb.position.set(1.4, 0, 1.2);
  umb.rotation.y = -0.5;
  umb.scale.setScalar(0.9);
  scene.add(umb);
  const klaus = buildCharacter(CHARACTERS.klaus.aparencia, 'klaus');
  klaus.position.set(-2.8, 0, 0.6);
  klaus.rotation.y = 0.5;
  scene.add(klaus);
  const zef = buildCreature(CREATURES.zefirante, 'zefirante');
  zef.position.set(-4.6, 0, -0.8);
  zef.rotation.y = 0.6;
  scene.add(zef);
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 500);
  return {
    scene, camera,
    update(dt, t) {
      camera.position.set(Math.sin(t * 0.1) * 1.5 - 1, 1.2, 12.5);
      camera.lookAt(-1, 2.9, 0);
      animate(zenny, t, false, 0); animate(klaus, t, false, 1);
      animate(umb, t, false, 2); animate(zef, t, false, 3);
    },
  };
}

function showTitle() {
  ui.closePanel();
  ui.hideDialog();
  ui.setHud(false);
  ui.setObjective('');
  document.getElementById('battle-ui').classList.add('hidden');
  document.getElementById('labels').innerHTML = '';
  setScene(titleScene());
  const t = document.getElementById('title');
  t.classList.remove('hidden');
  const cont = t.querySelector('.continuar');
  cont.style.display = hasSave() ? '' : 'none';
}
setTitleHandler(showTitle);

document.querySelector('#title .novo').onclick = () => {
  if (hasSave() && !confirm('Começar um novo jogo apaga o progresso salvo (os seus desenhos continuam). Continuar?')) return;
  resetSave();
  document.getElementById('title').classList.add('hidden');
  startNewGame();
};
document.querySelector('#title .continuar').onclick = () => {
  if (!load()) return;
  document.getElementById('title').classList.add('hidden');
  continueGame();
};
document.querySelector('#title .autor').onclick = () => ui.openAuthor();
document.querySelector('#title .codice').onclick = () => {
  ['musgalho', 'brasinho', 'brisote', 'gotelo', 'lontrina', 'luminea', 'brumacervo', 'escamorra', 'solarion', 'pedrisco']
    .forEach(id => { if (!state.vistos.includes(id)) state.vistos.push(id); });
  ui.openCodex();
};

document.getElementById('btn-menu').onclick = () => ui.openMenu(showTitle);
document.getElementById('btn-diario').onclick = () => ui.openJournal();
document.getElementById('btn-codice').onclick = () => ui.openCodex();
document.getElementById('prompt').onclick = () => ui.triggerPrompt();
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (ui.isPanelOpen()) document.querySelector('.p-close')?.click(); else if (!document.getElementById('hud').classList.contains('hidden')) ui.openMenu(showTitle); }
  if ((e.key === 'j' || e.key === 'J') && !ui.isDialogOpen() && !ui.isPanelOpen() && !document.getElementById('hud').classList.contains('hidden')) ui.openJournal();
});

showTitle();
document.getElementById('loading').remove();
if (location.search.includes('debug')) window.__jogo = { state: () => state, debug, ui };
