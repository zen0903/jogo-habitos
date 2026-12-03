// Telas de navegação: o painel do castelo (lugares + equipe) e a visita a um lugar.
import { CHARACTERS } from './data/characters.js';
import { CREATURES } from './data/creatures.js';
import { state } from './state.js';
import { faceURL, bustURL } from './art/portraits.js';
import { creatureURL } from './art/creatures.js';
import { sceneURL } from './art/scenes.js';
import * as stage from './stage.js';
import * as ui from './ui.js';
import * as audio from './audio.js';

const root = () => document.getElementById('screen');
const DIAS = { 1: 'Véspera da véspera', 2: 'Dia do Teste', 3: 'Dia da Cerimônia' };
const PERIODOS = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };

function forca(id) {
  const p = ui.partnerOf(id);
  if (!p) return null;
  const s = CREATURES[p].stats;
  const v = id === 'zenny' ? state.vinculo : 60;
  return Math.round((s.atq + s.def + s.mag + s.res + s.vel) / 5 * (0.8 + 0.4 * v / 100) * 2);
}

// lugares: [{ id, nome, cena, marca, acao }]
export function castle({ lugares, equipe = ['zenny'], objetivo = '', hora = 'dia', onMenu }) {
  stage.setBg('castelo', hora);
  stage.clearActors();
  const r = root();
  r.innerHTML = '';
  r.classList.remove('hidden');
  const w = ui.el('div', 'castle');
  w.innerHTML = `
    <div class="cs-title"><span class="cs-place">Etérea</span><span class="cs-sub">Castelo dos quatro tronos</span></div>
    <div class="cs-date"><b>Primavera, Ano 4550</b><span>Dia ${state.dia} · ${DIAS[state.dia] || ''} · ${PERIODOS[state.periodo] || ''}</span></div>
    <div class="cs-team"></div>
    ${objetivo ? `<div class="cs-obj"><b>Objetivo</b>${ui.esc(objetivo)}</div>` : ''}
    <div class="cs-places"></div>
    <div class="cs-btns"><button class="btn round" data-a="diario" title="Diário">📓</button><button class="btn round" data-a="codice" title="Códice">📖</button><button class="btn round" data-a="menu" title="Menu">☰</button></div>`;
  r.appendChild(w);
  const team = w.querySelector('.cs-team');
  let total = 0;
  for (const id of equipe) {
    const p = ui.partnerOf(id), f = forca(id);
    if (f) total += f;
    team.insertAdjacentHTML('beforeend', `
      <div class="tm-row"><img class="px face" src="${faceURL(id)}">
        ${p ? `<img class="px cr" src="${creatureURL(p, 64)}">` : '<span class="cr none">—</span>'}
        <div class="tm-info"><b>${ui.esc(CHARACTERS[id].apelido)}</b>${p ? `<small>${ui.esc(CREATURES[p].nome)}${id === 'zenny' ? ` · ${state.vinculo}%` : ''}</small>` : '<small>sem parceiro</small>'}</div>
        <span class="tm-f">${f ?? ''}</span></div>`);
  }
  team.insertAdjacentHTML('beforeend', `<div class="tm-total"><span>Força</span><b>${total || '—'}</b></div>`);
  const places = w.querySelector('.cs-places');
  for (const l of lugares) {
    const b = ui.el('button', 'place' + (l.marca ? ' mark' : ''), `<img class="px" src="${sceneURL(l.cena, { hora: l.hora || hora })}"><span>${l.marca ? '<i>❗</i>' : ''}${ui.esc(l.nome)}</span>`);
    b.onclick = () => { audio.sfx('select'); l.acao(); };
    places.appendChild(b);
  }
  w.querySelector('[data-a="diario"]').onclick = () => ui.openJournal();
  w.querySelector('[data-a="codice"]').onclick = () => ui.openCodex();
  w.querySelector('[data-a="menu"]').onclick = () => onMenu?.();
}

// Visita: cenário + pessoas presentes + ações.
// pessoas: [{ id, marca, acao }], acoes: [{ nome, acao, marca }]
export function visit({ nome, cena, hora = 'dia', pessoas = [], acoes = [], voltar, onMenu }) {
  stage.setBg(cena, hora);
  stage.clearActors();
  const r = root();
  r.innerHTML = '';
  r.classList.remove('hidden');
  const w = ui.el('div', 'visit');
  w.innerHTML = `<div class="cs-title"><span class="cs-place">${ui.esc(nome)}</span></div>
    <div class="v-people"></div><div class="v-actions"></div>
    <div class="cs-btns"><button class="btn round" data-a="diario">📓</button><button class="btn round" data-a="menu">☰</button></div>`;
  r.appendChild(w);
  // personagens aparecem no cenário
  const n = pessoas.length;
  pessoas.forEach((p, i) => {
    const x = n === 1 ? 50 : 28 + (i * 44) / Math.max(1, n - 1);
    const ch = CHARACTERS[p.id];
    if (ch) {
      const part = ui.partnerOf(p.id);
      if (part) stage.addActor('vp_' + p.id, creatureURL(part, 64), { x: x + 9, y: 98, h: 26 * (CREATURES[part].modelo.tam > 1 ? 1.2 : 1), z: 1, cls: 'idle vpartner' });
      stage.addActor('v_' + p.id, bustURL(p.id), { x, y: 100, h: 52, z: 2, cls: 'person' }).onclick = () => { audio.sfx('select'); p.acao(); };
    }
    const b = ui.el('button', 'v-person' + (p.marca ? ' mark' : ''), `<img class="px" src="${faceURL(p.id)}"><span>${p.marca ? '<i>❗</i>' : ''}${ui.esc(ch ? ch.apelido : p.id)}</span>`);
    b.onclick = () => { audio.sfx('select'); p.acao(); };
    w.querySelector('.v-people').appendChild(b);
  });
  for (const a of acoes) {
    const b = ui.el('button', 'btn ghost v-act' + (a.marca ? ' mark' : ''), (a.marca ? '❗ ' : '') + ui.esc(a.nome));
    b.onclick = () => { audio.sfx('select'); a.acao(); };
    w.querySelector('.v-actions').appendChild(b);
  }
  if (voltar) {
    const b = ui.el('button', 'btn v-back', '↩ Voltar ao castelo');
    b.onclick = () => { audio.sfx('back'); voltar(); };
    w.querySelector('.v-actions').appendChild(b);
  }
  w.querySelector('[data-a="diario"]').onclick = () => ui.openJournal();
  w.querySelector('[data-a="menu"]').onclick = () => onMenu?.();
}

export function clearScreen() { const r = root(); r.innerHTML = ''; }
export function hideScreen(h = true) { root().classList.toggle('hidden', h); }
