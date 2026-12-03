// Palco 2D: um "mundo" 16:9 que cobre a tela. Cenário, atores e efeitos
// ficam dentro dele, posicionados em % (assim tudo se alinha ao cenário).
import { sceneURL } from './art/scenes.js';

const world = document.getElementById('world');
const bg = document.getElementById('bg');
const bg2 = document.getElementById('bg2');
const actorsEl = document.getElementById('actors');
const fxEl = document.getElementById('fx');

function fit() {
  const vw = window.innerWidth, vh = window.innerHeight;
  let w = vw, h = vw * 9 / 16;
  if (h < vh) { h = vh; w = vh * 16 / 9; }
  world.style.width = w + 'px';
  world.style.height = h + 'px';
  world.style.left = (vw - w) / 2 + 'px';
  world.style.top = (vh - h) / 2 + 'px';
}
window.addEventListener('resize', fit);
fit();

let curBg = null;
export async function setBg(id, hora = 'dia', { fade = 400 } = {}) {
  const key = id + ':' + hora;
  if (key === curBg) return;
  curBg = key;
  const url = id ? sceneURL(id, { hora }) : '';
  if (!fade || !bg.src) { bg.src = url; bg.style.opacity = url ? 1 : 0; return; }
  bg2.src = url;
  bg2.style.transition = 'none'; bg2.style.opacity = 0;
  await nextFrame();
  bg2.style.transition = `opacity ${fade}ms`; bg2.style.opacity = 1;
  await wait(fade);
  bg.src = url; bg.style.opacity = 1;
  bg2.style.transition = 'none'; bg2.style.opacity = 0;
}
export function clearBg() { curBg = null; bg.removeAttribute('src'); bg.style.opacity = 0; }

// ── atores (imagens posicionadas no cenário) ──
const actors = new Map();
// opts: x, y = posição em % (y é a base/pés), h = altura em % do mundo, flip, z, cls
export function addActor(key, url, { x = 50, y = 90, h = 20, flip = false, z = 1, cls = '', enter = '' } = {}) {
  removeActor(key);
  const el = document.createElement('img');
  el.className = 'actor px ' + cls;
  el.src = url;
  el.style.left = x + '%';
  el.style.top = y + '%';
  el.style.height = h + '%';
  el.style.zIndex = z;
  el.style.setProperty('--flip', flip ? -1 : 1);
  actorsEl.appendChild(el);
  if (enter) { el.classList.add(enter); setTimeout(() => el.classList.remove(enter), 900); }
  actors.set(key, el);
  return el;
}
export function actor(key) { return actors.get(key); }
export function removeActor(key) { const el = actors.get(key); if (el) { el.remove(); actors.delete(key); } }
export function clearActors() { actorsEl.innerHTML = ''; actors.clear(); }
export function moveActor(key, x, y, ms = 800) {
  const el = actors.get(key);
  if (!el) return wait(0);
  el.style.transition = `left ${ms}ms ease-in-out, top ${ms}ms ease-in-out`;
  el.style.left = x + '%'; if (y != null) el.style.top = y + '%';
  return wait(ms);
}
export function anim(key, name, ms = 900) {
  const el = actors.get(key);
  if (!el) return wait(0);
  el.classList.remove(name); void el.offsetWidth; el.classList.add(name);
  setTimeout(() => el.classList.remove(name), ms);
  return wait(ms);
}
export function setActorClass(key, cls, on = true) { actors.get(key)?.classList.toggle(cls, on); }

// ── efeitos ──
export async function flash(color = '#fff', ms = 600, peak = 0.9) {
  const f = document.createElement('div');
  f.className = 'flash';
  f.style.background = color;
  fxEl.appendChild(f);
  await nextFrame();
  f.style.opacity = peak;
  await wait(ms * 0.35);
  f.style.transition = `opacity ${ms * 0.65}ms`;
  f.style.opacity = 0;
  await wait(ms * 0.65);
  f.remove();
}
export function tint(color, opacity = 0.35, ms = 800) {
  let t = fxEl.querySelector('.tint');
  if (!t) { t = document.createElement('div'); t.className = 'tint'; fxEl.appendChild(t); }
  t.style.transition = `opacity ${ms}ms, background ${ms}ms`;
  t.style.background = color;
  t.style.opacity = opacity;
  return wait(ms);
}
export function clearTint(ms = 800) { const t = fxEl.querySelector('.tint'); if (t) { t.style.transition = `opacity ${ms}ms`; t.style.opacity = 0; } return wait(ms); }
export function shake(ms = 500) {
  world.classList.remove('shake'); void world.offsetWidth; world.classList.add('shake');
  setTimeout(() => world.classList.remove('shake'), ms);
  return wait(ms);
}
export function petals(on) {
  let p = fxEl.querySelector('.petals');
  if (!on) { p?.remove(); return; }
  if (p) return;
  p = document.createElement('div');
  p.className = 'petals';
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%';
    s.style.animationDelay = (-Math.random() * 8) + 's';
    s.style.animationDuration = (6 + Math.random() * 5) + 's';
    p.appendChild(s);
  }
  fxEl.appendChild(p);
}
export function freezePetals(on) { fxEl.querySelector('.petals')?.classList.toggle('frozen', on); }

export const wait = ms => new Promise(r => setTimeout(r, ms));
const nextFrame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
