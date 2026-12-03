// Interface: diálogos, escolhas, painéis e avisos.
import { CHARACTERS } from './data/characters.js';
import { CREATURES, RANKS, VALORES, MOVES, affinity } from './data/creatures.js';
import { TYPES, pairEffect } from './data/types.js';
import { CITIES } from './data/cities.js';
import { state, applyEffects, save, getArt, setArt } from './state.js';
import { bustURL, faceURL, clearPortraits } from './art/portraits.js';
import { creatureURL, clearCreature } from './art/creatures.js';
import { sceneURL } from './art/scenes.js';
import * as audio from './audio.js';

const $ = sel => document.querySelector(sel);
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));

// Parceiro visível de cada personagem neste momento da história.
export function partnerOf(id) {
  if (id === 'zenny') return state.parceiro;
  if (id === 'klaus') return state.flags.klaus_contrato ? 'zefirante' : null;
  return CHARACTERS[id]?.parceiro || null;
}

// ───────────── Diálogo ─────────────
let busy = false;
let lastSpeaker = null;
export const isDialogOpen = () => busy;
let textSpeed = +(localStorage.getItem('chaos-gaia-vel') || 40); // caracteres por segundo

function setSpeaker(q, e) {
  const sp = $('#dialog .d-speaker');
  const bust = sp.querySelector('.d-bust'), partner = sp.querySelector('.d-partner');
  const box = $('#dialog');
  if (!q) { sp.classList.add('hidden'); box.classList.add('narration'); lastSpeaker = null; return; }
  box.classList.remove('narration');
  sp.classList.remove('hidden');
  let nome;
  if (q.startsWith('c:')) {
    const id = q.slice(2);
    nome = CREATURES[id].nome;
    bust.src = creatureURL(id, 64); bust.classList.add('creature');
    partner.classList.add('hidden');
  } else {
    const c = CHARACTERS[q];
    nome = c ? c.apelido : q;
    bust.src = bustURL(q, e || 'neutro'); bust.classList.remove('creature');
    const p = partnerOf(q);
    partner.classList.toggle('hidden', !p);
    if (p) partner.src = creatureURL(p, 64);
  }
  const right = q === 'zenny';
  sp.classList.toggle('right', right);
  box.classList.toggle('right', right);
  $('#dialog .d-name').textContent = nome;
  if (lastSpeaker !== q) { sp.classList.remove('enter'); void sp.offsetWidth; sp.classList.add('enter'); }
  lastSpeaker = q;
}

function showLine(q, e, texto) {
  return new Promise(resolve => {
    const box = $('#dialog');
    box.classList.remove('hidden');
    setSpeaker(q, e);
    const tEl = box.querySelector('.d-text');
    tEl.textContent = '';
    box.querySelector('.d-choices').innerHTML = '';
    const next = box.querySelector('.d-next');
    next.style.visibility = 'hidden';
    let i = 0, done = false;
    const step = 1000 / textSpeed;
    const timer = setInterval(() => {
      i++;
      tEl.textContent = texto.slice(0, i);
      if (i % 3 === 0 && texto[i] !== ' ') audio.sfx('blip');
      if (i >= texto.length) finish();
    }, step);
    function finish() { clearInterval(timer); tEl.textContent = texto; done = true; next.style.visibility = 'visible'; }
    const advance = ev => {
      if (ev.type === 'keydown' && !['Enter', ' ', 'e', 'E'].includes(ev.key)) return;
      ev.preventDefault?.();
      if (!done) { finish(); return; }
      box.removeEventListener('pointerdown', advance);
      window.removeEventListener('keydown', advance);
      resolve();
    };
    setTimeout(() => { box.addEventListener('pointerdown', advance); window.addEventListener('keydown', advance); }, 150);
  });
}

function showChoices(q, e, texto, opcoes) {
  return new Promise(resolve => {
    const box = $('#dialog');
    box.classList.remove('hidden');
    setSpeaker(q, e);
    box.querySelector('.d-text').textContent = texto || '';
    box.querySelector('.d-next').style.visibility = 'hidden';
    const wrap = box.querySelector('.d-choices');
    wrap.innerHTML = '';
    const keyH = ev => { const n = parseInt(ev.key, 10); if (n >= 1 && n <= opcoes.length) pick(n - 1); };
    const pick = i => { window.removeEventListener('keydown', keyH); wrap.innerHTML = ''; audio.sfx('select'); resolve(i); };
    opcoes.forEach((o, i) => {
      const b = el('button', 'choice', `<span class="k">${i + 1}</span>${esc(o.t)}`);
      b.onpointerdown = ev => ev.stopPropagation();
      b.onclick = ev => { ev.stopPropagation(); pick(i); };
      wrap.appendChild(b);
    });
    window.addEventListener('keydown', keyH);
  });
}

export function hideDialog() { $('#dialog').classList.add('hidden'); lastSpeaker = null; }

// Executa um roteiro. Formato dos passos em js/story.js.
export async function run(steps) {
  const wasBusy = busy;
  busy = true;
  document.body.classList.add('talking');
  try { await runSteps(steps); }
  finally { if (!wasBusy) { hideDialog(); busy = false; document.body.classList.remove('talking'); } }
}

async function runSteps(steps) {
  for (const s of steps) {
    if (!s) continue;
    if (s.se !== undefined) {
      const ok = typeof s.se === 'function' ? s.se(state) : !!s.se;
      await runSteps(ok ? (s.entao || []) : (s.senao || []));
      continue;
    }
    if (s.fx) { applyEffects(s.fx); notifyFx(s.fx); }
    if (s.musica !== undefined) audio.music(s.musica);
    if (s.sfx) audio.sfx(s.sfx);
    if (s.call) { if (s.esconder) hideDialog(); await s.call(); }
    if (s.pausa) { hideDialog(); await wait(s.pausa); }
    if (s.t !== undefined && !s.escolha) await showLine(s.q, s.e, typeof s.t === 'function' ? s.t(state) : s.t);
    if (s.escolha) {
      const opcoes = s.escolha.filter(o => !o.se || o.se(state));
      const i = await showChoices(s.q, s.e, typeof s.t === 'function' ? s.t(state) : s.t, opcoes);
      const o = opcoes[i];
      if (o.fx) { applyEffects(o.fx); notifyFx(o.fx); }
      if (o.ir) await runSteps(o.ir);
    }
  }
}

function notifyFx(fx) {
  if (fx.pista) toast('📓 Nova anotação no diário: ' + fx.pista.titulo);
  if (fx.ver) toast('📖 Códice atualizado');
}

// ───────────── Avisos ─────────────
export function toast(msg, ms = 3000) {
  const t = el('div', 'toast', esc(msg));
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 500);
}
export function fade(toBlack = true, ms = 500) {
  const f = $('#fade');
  f.style.transitionDuration = ms + 'ms';
  f.classList.toggle('on', toBlack);
  return wait(ms);
}
export async function titleCard(titulo, sub = '', ms = 2600) {
  const c = $('#card');
  c.innerHTML = `<div class="c-title">${esc(titulo)}</div><div class="c-sub">${esc(sub)}</div>`;
  c.classList.add('on');
  await wait(ms);
  c.classList.remove('on');
  await wait(700);
}
export function banner(txt, ms = 1600, cls = '') {
  const b = el('div', 'banner ' + cls, esc(txt));
  $('#toasts').before(b);
  setTimeout(() => b.classList.add('out'), ms);
  setTimeout(() => b.remove(), ms + 500);
}

// ───────────── Painéis ─────────────
export function openPanel(titulo, contentEl, { onClose, wide } = {}) {
  closePanel(true);
  const p = el('div', 'panel' + (wide ? ' wide' : ''));
  const head = el('div', 'p-head', `<h2>${esc(titulo)}</h2>`);
  const x = el('button', 'p-close', '✕');
  x.onclick = () => { audio.sfx('back'); closePanel(); onClose?.(); };
  head.appendChild(x);
  p.appendChild(head);
  const body = el('div', 'p-body');
  body.appendChild(contentEl);
  p.appendChild(body);
  $('#panel-layer').appendChild(p);
  $('#panel-layer').classList.remove('hidden');
  return p;
}
export function closePanel() {
  const layer = $('#panel-layer');
  layer.innerHTML = '';
  layer.classList.add('hidden');
}
export const isPanelOpen = () => !$('#panel-layer').classList.contains('hidden');
export function waitPanelClose() {
  return new Promise(r => { const iv = setInterval(() => { if (!isPanelOpen()) { clearInterval(iv); r(); } }, 150); });
}

export const typeChip = t => `<span class="chip" style="--c:${TYPES[t].cor}">${TYPES[t].icone} ${TYPES[t].nome}</span>`;
export const rankChip = r => `<span class="chip rank" style="--c:${RANKS[r].cor}">${'★'.repeat(RANKS[r].estrelas)} ${RANKS[r].nome}</span>`;
export const stars = v => { const n = Math.round(v * 5); return '<span class="stars">' + '★'.repeat(n) + '☆'.repeat(5 - n) + '</span>'; };
const STAT_NAMES = { pv: 'PV', atq: 'Ataque', def: 'Defesa', mag: 'Místico', res: 'Resistência', vel: 'Velocidade', mov: 'Movimento' };
const ALCANCE = { adj: 'Vizinho', diag: 'Vizinho + diagonais', linha2: 'Linha até 2', linha3: 'Linha até 3', dist2: 'A 2 casas', cruz: 'Área em cruz', self: 'Si mesmo' };

// ── Códice ──
export function openCodex(startId) {
  const wrap = el('div', 'codex');
  const filters = el('div', 'filters');
  const split = el('div', 'c-split');
  const list = el('div', 'c-list');
  const detail = el('div', 'c-detail');
  split.append(list, detail);
  wrap.append(filters, split);
  const f = { tipo: '', rank: '', ordem: 'rank' };
  filters.innerHTML = `
    <select data-k="tipo"><option value="">Todos os tipos</option>${Object.entries(TYPES).map(([k, t]) => `<option value="${k}">${t.icone} ${t.nome}</option>`).join('')}</select>
    <select data-k="rank"><option value="">Todos os ranques</option>${RANKS.map((r, i) => `<option value="${i}">${r.nome}</option>`).join('')}</select>
    <select data-k="ordem"><option value="rank">Ordenar: ranque</option><option value="nome">Ordenar: nome</option>
      ${Object.entries(STAT_NAMES).map(([k, n]) => `<option value="${k}">Ordenar: ${n}</option>`).join('')}</select>`;
  const tb = el('button', 'btn small ghost', '🔥 Tabela de tipos');
  tb.onclick = () => openTypes();
  filters.appendChild(tb);
  filters.querySelectorAll('select').forEach(s => s.onchange = () => { f[s.dataset.k] = s.value; render(); });
  let sel = startId || null;
  function render() {
    let ids = Object.keys(CREATURES).filter(id => state.vistos.includes(id));
    if (f.tipo) ids = ids.filter(id => CREATURES[id].tipos.includes(f.tipo));
    if (f.rank !== '') ids = ids.filter(id => CREATURES[id].rank === +f.rank);
    ids.sort((a, b) => {
      const A = CREATURES[a], B = CREATURES[b];
      if (f.ordem === 'nome') return A.nome.localeCompare(B.nome);
      if (f.ordem === 'rank') return B.rank - A.rank || A.nome.localeCompare(B.nome);
      return B.stats[f.ordem] - A.stats[f.ordem];
    });
    list.innerHTML = `<div class="count">${state.vistos.length} de ${Object.keys(CREATURES).length} registradas</div>`;
    ids.forEach(id => {
      const c = CREATURES[id];
      const it = el('button', 'c-item' + (id === sel ? ' sel' : ''),
        `<img class="px" src="${creatureURL(id, 64)}"><div><b>${esc(c.nome)}</b><br>${c.tipos.map(t => TYPES[t].icone).join('')} <small style="color:${RANKS[c.rank].cor}">${'★'.repeat(RANKS[c.rank].estrelas)}</small>${state.parceiro === id ? ' 🤝' : ''}</div>`);
      it.onclick = () => { sel = id; audio.sfx('blip'); render(); };
      list.appendChild(it);
    });
    if (!sel && ids.length) sel = ids[0];
    renderDetail();
  }
  function renderDetail() {
    if (!sel) { detail.innerHTML = '<p>Nenhuma criatura registrada.</p>'; return; }
    const c = CREATURES[sel];
    const af = affinity(state.valores, c);
    const owner = Object.keys(CHARACTERS).find(k => k !== 'zenny' && partnerOf(k) === sel);
    const mine = state.parceiro === sel;
    detail.innerHTML = `
      <div class="d-top">
        <img class="big px" src="${creatureURL(sel, 64)}">
        <div>
          <h3>${esc(c.nome)}</h3>
          <div>${c.tipos.map(typeChip).join(' ')} ${rankChip(c.rank)}</div>
          <p class="desc">${esc(c.descricao)}</p>
          <p><b>Natureza:</b> ${esc(c.natureza)}<br>
          <b>Procura num parceiro:</b> ${c.valores.map(v => VALORES[v]).join(' › ')}<br>
          ${mine ? `<b>Parceira de:</b> Zenny 🤝 · Vínculo ${state.vinculo}%` : owner ? `<b>Parceira de:</b> ${esc(CHARACTERS[owner].apelido)}` : `<b>Afinidade com Zenny:</b> ${stars(af)}`}</p>
        </div>
      </div>
      <h4>Status</h4>
      <div class="stats">${Object.entries(STAT_NAMES).map(([k, n]) => {
        const v = c.stats[k]; const max = k === 'mov' ? 6 : 110;
        return `<div class="stat"><span>${n}</span><div class="bar"><i style="width:${Math.min(100, v / max * 100)}%"></i></div><b>${v}</b></div>`;
      }).join('')}</div>
      <h4>Golpes</h4>
      <table class="moves"><tr><th>Golpe</th><th>Tipo</th><th>Categoria</th><th>Poder</th><th>Alcance</th></tr>
      ${c.golpes.map(g => { const m = MOVES[g]; return `<tr><td>${esc(m.nome)}</td><td>${typeChip(m.tipo)}</td><td>${{ fis: 'Físico', mag: 'Místico', sup: 'Suporte' }[m.cat]}</td><td>${m.poder || '—'}</td><td>${ALCANCE[m.alcance]}</td></tr>`; }).join('')}
      </table>
      <div class="art-row"></div>`;
    detail.querySelector('.art-row').appendChild(artUploader('c', sel, () => render()));
  }
  render();
  openPanel('Códice das Criaturas Divinas', wrap, { wide: true });
}

// ── Envio de desenho do autor ──
export function artUploader(kind, id, onChange) {
  const box = el('div', 'uploader');
  const key = (kind === 'c' ? 'c_' : 'p_') + id;
  const has = !!getArt()[key];
  box.innerHTML = `
    <span>${has ? '🎨 Usando o <b>seu desenho</b>.' : '🧩 Arte provisória. Envie o seu desenho para substituir.'}</span>
    <label class="btn small">${has ? 'Trocar desenho' : 'Enviar desenho'}<input type="file" accept="image/*" hidden></label>
    ${has ? '<button class="btn small ghost rm">Voltar ao provisório</button>' : ''}`;
  const clear = () => kind === 'c' ? clearCreature(id) : clearPortraits(id);
  box.querySelector('input').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const url = await shrinkImage(file, 512);
    if (!setArt(key, url)) { toast('Não foi possível salvar: armazenamento cheio.'); return; }
    clear();
    toast('Desenho salvo! Ele passa a aparecer no jogo.');
    onChange?.();
  };
  const rm = box.querySelector('.rm');
  if (rm) rm.onclick = () => { setArt(key, null); clear(); onChange?.(); };
  return box;
}
function shrinkImage(file, max) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      res(cv.toDataURL('image/png'));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  });
}

// ── Personagens ──
const relLabel = v => v >= 80 ? '💛 Muito próxima' : v >= 60 ? '🙂 Boa' : v >= 40 ? '😐 Neutra' : v >= 20 ? '😒 Tensa' : '😠 Hostil';
export function openCharacters() {
  const wrap = el('div', 'chars');
  const render = () => {
    wrap.innerHTML = '';
    Object.keys(CHARACTERS).forEach(id => {
      const c = CHARACTERS[id];
      const p = partnerOf(id);
      const card = el('div', 'char-card', `
        <img class="px" src="${bustURL(id)}">
        <div class="cc-info">
          <h3>${esc(c.nome)}</h3>
          <small>${esc(c.papel)}${c.idade ? ` · ${c.idade} anos` : ''}</small>
          <p>${esc(c.descricao)}</p>
          <p>${c.potencial != null && (id !== 'zenny' || state.flags.teste_feito) ? `<b>Potencial:</b> ${rankChip(c.potencial)}` : ''}
          ${p ? `<br><b>Parceiro:</b> ${esc(CREATURES[p].nome)}` : ''}
          ${id !== 'zenny' && state.rel[id] != null ? `<br><b>Relação com Zenny:</b> ${relLabel(state.rel[id])}` : ''}
          ${c.aparencia.provisoria ? '<br><i>Aparência provisória</i>' : ''}</p>
        </div>`);
      card.querySelector('.cc-info').appendChild(artUploader('p', id, render));
      wrap.appendChild(card);
    });
  };
  render();
  openPanel('Personagens de Gaia', wrap, { wide: true });
}

// ── Diário ──
export function openJournal() {
  const wrap = el('div', 'journal');
  const cats = { misterio: '❓ Mistérios', pessoa: '👤 Pessoas', lugar: '📍 Lugares', criatura: '🐾 Criaturas' };
  let filtro = '';
  const render = () => {
    wrap.innerHTML = '';
    const bar = el('div', 'filters');
    bar.innerHTML = `<button class="btn small ${filtro === '' ? '' : 'ghost'}" data-c="">Tudo (${state.diario.length})</button>` +
      Object.entries(cats).map(([k, n]) => `<button class="btn small ${filtro === k ? '' : 'ghost'}" data-c="${k}">${n} (${state.diario.filter(d => d.cat === k).length})</button>`).join('');
    bar.querySelectorAll('button').forEach(b => b.onclick = () => { filtro = b.dataset.c; render(); });
    wrap.appendChild(bar);
    const items = state.diario.filter(d => !filtro || d.cat === filtro);
    if (!items.length) wrap.appendChild(el('p', 'muted', 'Nada anotado ainda.'));
    items.forEach(d => wrap.appendChild(el('div', 'clue cat-' + d.cat, `<b>${esc(d.titulo)}</b><p>${esc(d.texto)}</p>`)));
    const v = el('div', 'valores');
    const max = Math.max(1, ...Object.values(state.valores));
    v.innerHTML = '<h4>Aptidões de Zenny (reveladas pelas suas escolhas)</h4>' + Object.entries(VALORES).map(([k, n]) =>
      `<div class="stat"><span>${n}</span><div class="bar"><i style="width:${state.valores[k] / max * 100}%"></i></div><b>${state.valores[k]}</b></div>`).join('') +
      `<p class="muted">Reputação na corte: ${state.reputacao}/100</p>`;
    wrap.appendChild(v);
  };
  render();
  openPanel('Diário de Investigação', wrap, { wide: true });
}

// ── Mapa ──
export function openMap() {
  const wrap = el('div', 'map');
  const m = el('div', 'gaia-map');
  m.innerHTML = `<img class="px" src="${sceneURL('mapa')}">` + CITIES.map(c =>
    `<button class="city ${c.nome ? '' : 'unknown'} ${c.id === 'eterea' ? 'here' : ''}" data-id="${c.id}" style="left:${10 + c.x * 0.8}%;top:${8 + c.y * 0.86}%"><i></i><span>${c.nome || '?'}</span></button>`).join('');
  const info = el('div', 'map-info muted', 'Toque numa cidade.');
  wrap.append(m, info);
  m.querySelectorAll('.city').forEach(b => b.onclick = () => {
    audio.sfx('blip');
    const c = CITIES.find(x => x.id === b.dataset.id);
    info.innerHTML = c.nome
      ? `<b>${esc(c.nome)}</b>${c.familia ? ` · família ${esc(c.familia)}` : ' · família <i>a escrever</i>'}<br>${esc(c.desc || '')}<br><small>${c.id === 'eterea' ? 'Você está aqui.' : 'Exploração no Ato 2.'}</small>`
      : `<b>Cidade sem nome</b><br>${esc(c.desc || '')}<br><small>✍️ Esperando o autor escrever esta cidade.</small>`;
  });
  openPanel('Mapa de Gaia, a Nação do Oeste', wrap, { wide: true });
}

// ── Tabela de tipos ──
export function openTypes() {
  const wrap = el('div', 'types');
  const ids = Object.keys(TYPES);
  const cell = (a, d) => {
    const v = pairEffect(a, d);
    const cls = v === 0 ? 'zero' : v > 1 ? 'sup' : v < 1 ? 'nv' : 'neu';
    return `<td class="${cls}" title="${TYPES[a].nome} → ${TYPES[d].nome}">${v === 0 ? '0' : v > 1 ? '×1,5' : v < 1 ? '×0,67' : ''}</td>`;
  };
  wrap.innerHTML = `
    <p class="muted">Linha = tipo do <b>golpe</b>. Coluna = tipo de <b>quem recebe</b>.
    Na batalha, o dano aparece em <b class="t-normal">amarelo</b> (normal), <b class="t-weak">cinza</b> (reduzido) e <b class="t-super">vermelho</b> (super eficaz).</p>
    <div class="t-scroll"><table class="tmatrix">
      <tr><th></th>${ids.map(d => `<th>${TYPES[d].icone}<br><small>${TYPES[d].nome}</small></th>`).join('')}</tr>
      ${ids.map(a => `<tr><th class="rowh" style="background:${TYPES[a].cor}">${TYPES[a].icone} ${TYPES[a].nome}</th>${ids.map(d => cell(a, d)).join('')}</tr>`).join('')}
    </table></div>
    <div class="t-desc">${ids.filter(k => TYPES[k].desc).map(k => `<p>${typeChip(k)} ${esc(TYPES[k].desc)}</p>`).join('')}</div>`;
  openPanel('Tabela de Tipos', wrap, { wide: true });
}

// ── Arquivo do Autor ──
export function openAuthor() {
  const wrap = el('div', 'author');
  const art = getArt();
  const pend = [];
  CITIES.filter(c => !c.nome).forEach(() => pend.push('✍️ Nomear e descrever uma das três cidades sem nome'));
  CITIES.filter(c => c.nome && !c.familia).forEach(c => pend.push(`✍️ Família senhora de ${c.nome}`));
  pend.push('✍️ Nome definitivo da categoria "criaturas divinas"');
  pend.push('✍️ Quem conduz a Cerimônia de Escolha (hoje: Mestre da Cerimônia provisório)');
  pend.push('✍️ Definição completa dos tipos Sombra e Trevas (anjos negros e demônios)');
  pend.push('✍️ Idades de Alice e Vicente Glyphon');
  const cArt = Object.keys(CREATURES).filter(id => !art['c_' + id]);
  const pArt = Object.keys(CHARACTERS).filter(id => !art['p_' + id]);
  wrap.innerHTML = `
    <p>Tudo o que ainda é <b>provisório</b> no jogo e espera o seu texto ou desenho. Os desenhos ficam salvos neste navegador.</p>
    <h4>Para escrever (${pend.length})</h4><ul>${pend.map(p => `<li>${p}</li>`).join('')}</ul>
    <h4>Para desenhar: criaturas (${cArt.length} de ${Object.keys(CREATURES).length})</h4>
    <div class="todo-grid">${cArt.map(id => `<button class="todo" data-k="c" data-id="${id}"><img class="px" src="${creatureURL(id, 64)}"><span>${esc(CREATURES[id].nome)}</span></button>`).join('')}</div>
    <h4>Para desenhar: personagens (${pArt.length} de ${Object.keys(CHARACTERS).length})</h4>
    <div class="todo-grid">${pArt.map(id => `<button class="todo" data-k="p" data-id="${id}"><img class="px" src="${faceURL(id)}"><span>${esc(CHARACTERS[id].apelido)}</span></button>`).join('')}</div>`;
  wrap.querySelectorAll('.todo').forEach(b => b.onclick = () => {
    if (b.dataset.k === 'c') { if (!state.vistos.includes(b.dataset.id)) state.vistos.push(b.dataset.id); openCodex(b.dataset.id); }
    else openCharacters();
  });
  openPanel('Arquivo do Autor', wrap, { wide: true });
}

// ── Menu ──
export function openMenu(onTitle) {
  const wrap = el('div', 'menu-list');
  const items = [
    ['📖 Códice das criaturas', openCodex],
    ['🔥 Tabela de tipos', openTypes],
    ['👥 Personagens', openCharacters],
    ['📓 Diário de investigação', openJournal],
    ['🗺️ Mapa de Gaia', openMap],
    ['🎨 Arquivo do Autor', openAuthor],
    [audio.isMuted() ? '🔇 Som: desligado' : '🔊 Som: ligado', () => { toast(audio.toggleMute() ? 'Som desligado.' : 'Som ligado.'); }],
    [`💬 Velocidade do texto: ${textSpeed <= 25 ? 'lenta' : textSpeed <= 45 ? 'normal' : 'rápida'}`, () => {
      textSpeed = textSpeed <= 25 ? 40 : textSpeed <= 45 ? 80 : 22;
      localStorage.setItem('chaos-gaia-vel', textSpeed);
      toast('Velocidade do texto: ' + (textSpeed <= 25 ? 'lenta' : textSpeed <= 45 ? 'normal' : 'rápida'));
    }],
    ['💾 Salvar', () => { toast(save() ? 'Jogo salvo neste navegador.' : 'Não foi possível salvar.'); }],
    ['🏠 Tela inicial', onTitle],
  ];
  items.forEach(([n, f]) => { const b = el('button', 'btn menu-btn', n); b.onclick = () => { audio.sfx('select'); closePanel(); f(); }; wrap.appendChild(b); });
  openPanel('Menu', wrap);
}
