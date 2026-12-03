// Interface em HTML sobre o 3D: diálogos, escolhas, painéis e avisos.
import { CHARACTERS } from './data/characters.js';
import { CREATURES, RANKS, VALORES, MOVES, affinity } from './data/creatures.js';
import { TYPES, pairEffect } from './data/types.js';
import { CITIES } from './data/cities.js';
import { state, applyEffects, save, getArt, setArt } from './state.js';
import { portrait, clearPortrait } from './models.js';

const $ = sel => document.querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ───────────── Diálogo ─────────────
let dialogBusy = false;
export const isDialogOpen = () => dialogBusy;

function speakerInfo(q) {
  if (!q) return null;
  if (q.startsWith('c:')) {
    const id = q.slice(2);
    return { nome: CREATURES[id].nome, img: portrait('c', id, CREATURES[id]) };
  }
  const c = CHARACTERS[q];
  return { nome: c ? c.apelido : q, img: c ? portrait('p', q, c) : null };
}

function showLine(q, texto) {
  return new Promise(resolve => {
    const box = $('#dialog');
    box.classList.remove('hidden');
    const sp = speakerInfo(q);
    box.querySelector('.d-portrait').style.display = sp?.img ? '' : 'none';
    if (sp?.img) box.querySelector('.d-portrait').src = sp.img;
    box.querySelector('.d-name').textContent = sp ? sp.nome : '';
    box.querySelector('.d-name').style.display = sp ? '' : 'none';
    box.classList.toggle('narration', !sp);
    const tEl = box.querySelector('.d-text');
    tEl.textContent = '';
    box.querySelector('.d-choices').innerHTML = '';
    box.querySelector('.d-next').style.visibility = 'hidden';
    let i = 0, done = false;
    const full = texto;
    const timer = setInterval(() => {
      i += 2;
      tEl.textContent = full.slice(0, i);
      if (i >= full.length) finish();
    }, 16);
    function finish() {
      clearInterval(timer);
      tEl.textContent = full;
      done = true;
      box.querySelector('.d-next').style.visibility = 'visible';
    }
    const advance = (e) => {
      if (e.type === 'keydown' && !['Enter', ' ', 'e', 'E'].includes(e.key)) return;
      e.preventDefault?.();
      if (!done) { finish(); return; }
      box.removeEventListener('click', advance);
      window.removeEventListener('keydown', advance);
      resolve();
    };
    setTimeout(() => {
      box.addEventListener('click', advance);
      window.addEventListener('keydown', advance);
    }, 120);
  });
}

function showChoices(q, texto, opcoes) {
  return new Promise(resolve => {
    const box = $('#dialog');
    box.classList.remove('hidden');
    const sp = speakerInfo(q);
    box.querySelector('.d-portrait').style.display = sp?.img ? '' : 'none';
    if (sp?.img) box.querySelector('.d-portrait').src = sp.img;
    box.querySelector('.d-name').textContent = sp ? sp.nome : '';
    box.querySelector('.d-name').style.display = sp ? '' : 'none';
    box.classList.toggle('narration', !sp);
    box.querySelector('.d-text').textContent = texto || '';
    box.querySelector('.d-next').style.visibility = 'hidden';
    const wrap = box.querySelector('.d-choices');
    wrap.innerHTML = '';
    const keyH = e => {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= opcoes.length) pick(n - 1);
    };
    const pick = i => {
      window.removeEventListener('keydown', keyH);
      wrap.innerHTML = '';
      resolve(i);
    };
    opcoes.forEach((o, i) => {
      const b = el('button', 'choice', `<span class="k">${i + 1}</span> ${esc(o.t)}`);
      if (o.dica) b.title = o.dica;
      b.onclick = ev => { ev.stopPropagation(); pick(i); };
      wrap.appendChild(b);
    });
    window.addEventListener('keydown', keyH);
  });
}

export function hideDialog() { $('#dialog').classList.add('hidden'); }

// Executa um roteiro (lista de passos). Ver js/story.js para o formato.
export async function run(steps) {
  dialogBusy = true;
  try {
    await runSteps(steps);
  } finally {
    hideDialog();
    dialogBusy = false;
  }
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
    if (s.call) { hideDialog(); await s.call(); }
    if (s.t !== undefined && !s.escolha) {
      const texto = typeof s.t === 'function' ? s.t(state) : s.t;
      await showLine(s.q, texto);
    }
    if (s.escolha) {
      const opcoes = s.escolha.filter(o => !o.se || o.se(state));
      const texto = typeof s.t === 'function' ? s.t(state) : s.t;
      const i = await showChoices(s.q, texto, opcoes);
      const o = opcoes[i];
      if (o.fx) { applyEffects(o.fx); notifyFx(o.fx); }
      if (o.ir) await runSteps(o.ir);
    }
  }
}

function notifyFx(fx) {
  if (fx.pista) toast('📓 Nova pista no diário: ' + fx.pista.titulo);
  if (fx.ver) toast('📖 Códice atualizado');
}

// ───────────── Avisos e HUD ─────────────
export function toast(msg, ms = 2800) {
  const t = el('div', 'toast', esc(msg));
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 500);
}

export function setObjective(txt) {
  const o = $('#objective');
  o.innerHTML = txt ? `<b>Objetivo</b>${esc(txt)}` : '';
  o.style.display = txt ? '' : 'none';
}

export function setHud(visible) { $('#hud').classList.toggle('hidden', !visible); }

let promptCb = null;
export function setPrompt(label, cb) {
  const p = $('#prompt');
  promptCb = cb;
  if (!label) { p.classList.add('hidden'); return; }
  p.textContent = label;
  p.classList.remove('hidden');
}
export function triggerPrompt() { if (promptCb && !$('#prompt').classList.contains('hidden')) promptCb(); }

export function fade(toBlack = true, ms = 500) {
  const f = $('#fade');
  f.style.transitionDuration = ms + 'ms';
  f.classList.toggle('on', toBlack);
  return new Promise(r => setTimeout(r, ms));
}

export async function titleCard(titulo, sub = '') {
  const c = $('#card');
  c.innerHTML = `<div class="c-title">${esc(titulo)}</div><div class="c-sub">${esc(sub)}</div>`;
  c.classList.add('on');
  await new Promise(r => setTimeout(r, 2200));
  c.classList.remove('on');
  await new Promise(r => setTimeout(r, 600));
}

// ───────────── Painéis ─────────────
export function openPanel(titulo, contentEl, { onClose, wide } = {}) {
  closePanel();
  const p = el('div', 'panel' + (wide ? ' wide' : ''));
  const head = el('div', 'p-head', `<h2>${esc(titulo)}</h2>`);
  const x = el('button', 'p-close', '✕');
  x.onclick = () => { closePanel(); onClose?.(); };
  head.appendChild(x);
  p.appendChild(head);
  const body = el('div', 'p-body');
  body.appendChild(contentEl);
  p.appendChild(body);
  $('#panel-layer').appendChild(p);
  $('#panel-layer').classList.remove('hidden');
  p._onClose = onClose;
  return p;
}
export function closePanel() {
  const layer = $('#panel-layer');
  layer.innerHTML = '';
  layer.classList.add('hidden');
}
export const isPanelOpen = () => !$('#panel-layer').classList.contains('hidden');

const typeChip = t => `<span class="chip" style="background:${TYPES[t].cor}">${TYPES[t].icone} ${TYPES[t].nome}</span>`;
const rankChip = r => `<span class="chip rank" style="background:${RANKS[r].cor}">${'★'.repeat(RANKS[r].estrelas)} ${RANKS[r].nome}</span>`;
const STAT_NAMES = { pv: 'PV', atq: 'Ataque', def: 'Defesa', mag: 'Místico', res: 'Resistência', vel: 'Velocidade', mov: 'Movimento' };

// ── Códice das criaturas ──
export function openCodex(startId) {
  const wrap = el('div', 'codex');
  const filters = el('div', 'filters');
  const list = el('div', 'c-list');
  const detail = el('div', 'c-detail');
  wrap.append(filters, el('div', 'c-split'));
  wrap.lastChild.append(list, detail);

  const f = { tipo: '', rank: '', ordem: 'rank' };
  filters.innerHTML = `
    <select data-k="tipo"><option value="">Todos os tipos</option>${Object.entries(TYPES).map(([k, t]) => `<option value="${k}">${t.icone} ${t.nome}</option>`).join('')}</select>
    <select data-k="rank"><option value="">Todos os ranques</option>${RANKS.map((r, i) => `<option value="${i}">${r.nome}</option>`).join('')}</select>
    <select data-k="ordem">
      <option value="rank">Ordenar: ranque</option><option value="nome">Ordenar: nome</option>
      ${Object.entries(STAT_NAMES).map(([k, n]) => `<option value="${k}">Ordenar: ${n}</option>`).join('')}
    </select>`;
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
    const total = Object.keys(CREATURES).length;
    list.innerHTML = `<div class="count">${state.vistos.length} de ${total} registradas</div>`;
    ids.forEach(id => {
      const c = CREATURES[id];
      const it = el('button', 'c-item' + (id === sel ? ' sel' : ''),
        `<img src="${portrait('c', id, c)}"><div><b>${esc(c.nome)}</b><br>${c.tipos.map(t => TYPES[t].icone).join('')} <small style="color:${RANKS[c.rank].cor}">${'★'.repeat(RANKS[c.rank].estrelas)}</small>${state.parceiro === id ? ' <small>🤝</small>' : ''}</div>`);
      it.onclick = () => { sel = id; render(); };
      list.appendChild(it);
    });
    if (!sel && ids.length) sel = ids[0];
    renderDetail();
  }
  function renderDetail() {
    if (!sel) { detail.innerHTML = '<p>Nenhuma criatura registrada.</p>'; return; }
    const c = CREATURES[sel];
    const af = affinity(state.valores, c);
    const owner = Object.entries(CHARACTERS).find(([, p]) => p.parceiro === sel);
    const mine = state.parceiro === sel;
    detail.innerHTML = `
      <div class="d-top">
        <img class="big" src="${portrait('c', sel, c)}">
        <div>
          <h3>${esc(c.nome)}</h3>
          <div>${c.tipos.map(typeChip).join(' ')} ${rankChip(c.rank)}</div>
          <p class="desc">${esc(c.descricao)}</p>
          <p><b>Natureza:</b> ${esc(c.natureza)}<br>
          <b>Procura num parceiro:</b> ${c.valores.map(v => VALORES[v]).join(' › ')}<br>
          ${mine ? `<b>Parceiro de:</b> Zenny 🤝 (vínculo ${state.vinculo})` : owner ? `<b>Parceiro de:</b> ${esc(owner[1].apelido)}` : `<b>Afinidade com Zenny:</b> ${stars(af)}`}</p>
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
    detail.querySelector('.art-row').appendChild(artUploader('c', sel, c, () => render()));
  }
  render();
  openPanel('Códice das Criaturas Divinas', wrap, { wide: true });
}

const ALCANCE = { adj: 'Vizinho', diag: 'Vizinho + diagonais', linha2: 'Linha até 2', linha3: 'Linha até 3', dist2: 'A 2 casas', cruz: 'Área em cruz', self: 'Si mesmo' };
const stars = v => { const n = Math.round(v * 5); return '<span class="stars">' + '★'.repeat(n) + '☆'.repeat(5 - n) + '</span>'; };

// ── Envio de desenho do autor ──
export function artUploader(kind, id, data, onChange) {
  const box = el('div', 'uploader');
  const key = (kind === 'c' ? 'c_' : 'p_') + id;
  const has = !!getArt()[key];
  box.innerHTML = `
    <span>${has ? '🎨 Usando o <b>seu desenho</b>.' : '🧩 Arte provisória. Envie o seu desenho para substituir.'}</span>
    <label class="btn small">${has ? 'Trocar desenho' : 'Enviar desenho'}<input type="file" accept="image/*" hidden></label>
    ${has ? '<button class="btn small ghost rm">Voltar ao provisório</button>' : ''}`;
  box.querySelector('input').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const url = await shrinkImage(file, 512);
    if (!setArt(key, url)) { toast('Não foi possível salvar: armazenamento cheio.'); return; }
    clearPortrait(kind, id);
    toast('Desenho salvo! Aparece no jogo ao entrar numa nova cena.');
    onChange?.();
  };
  const rm = box.querySelector('.rm');
  if (rm) rm.onclick = () => { setArt(key, null); clearPortrait(kind, id); onChange?.(); };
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
export function openCharacters() {
  const wrap = el('div', 'chars');
  const ids = Object.keys(CHARACTERS);
  const render = () => {
    wrap.innerHTML = '';
    ids.forEach(id => {
      const c = CHARACTERS[id];
      const partner = id === 'zenny' ? state.parceiro : c.parceiro;
      const card = el('div', 'char-card', `
        <img src="${portrait('p', id, c)}">
        <div class="cc-info">
          <h3>${esc(c.nome)}</h3>
          <small>${esc(c.papel)}${c.idade ? ` · ${c.idade} anos` : ''}</small>
          <p>${esc(c.descricao)}</p>
          <p>${c.potencial != null ? `<b>Potencial:</b> ${rankChip(c.potencial)}` : ''}
          ${partner ? `<br><b>Parceiro:</b> ${esc(CREATURES[partner].nome)}` : ''}
          ${id !== 'zenny' && state.rel[id] != null ? `<br><b>Relação com Zenny:</b> ${relLabel(state.rel[id])}` : ''}
          ${c.aparencia.provisoria ? '<br><i>Aparência provisória</i>' : ''}</p>
        </div>`);
      card.querySelector('.cc-info').appendChild(artUploader('p', id, c, render));
      wrap.appendChild(card);
    });
  };
  render();
  openPanel('Personagens de Gaia', wrap, { wide: true });
}
const relLabel = v => v >= 80 ? '💛 Muito próxima' : v >= 60 ? '🙂 Boa' : v >= 40 ? '😐 Neutra' : v >= 20 ? '😒 Tensa' : '😠 Hostil';

// ── Diário de investigação ──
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
    items.forEach(d => wrap.appendChild(el('div', 'clue', `<b>${cats[d.cat]?.split(' ')[0] || '•'} ${esc(d.titulo)}</b><p>${esc(d.texto)}</p>`)));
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

// ── Mapa de Gaia ──
export function openMap() {
  const wrap = el('div', 'map');
  wrap.innerHTML = `
  <svg viewBox="0 0 100 100" class="gaia-map">
    <defs><radialGradient id="sea" cx="50%" cy="50%" r="70%"><stop offset="0%" stop-color="#7fc4ef"/><stop offset="100%" stop-color="#3a86c8"/></radialGradient></defs>
    <rect width="100" height="100" fill="url(#sea)"/>
    <path d="M30 4 Q55 0 70 6 Q92 10 94 30 Q98 52 92 70 Q90 90 70 96 Q45 99 30 94 Q20 88 12 78 Q4 70 8 58 Q12 48 8 40 Q6 28 14 20 Q20 8 30 4Z" fill="#9ed37a" stroke="#4f7a3a" stroke-width=".6"/>
    <path d="M58 52 Q72 48 82 58 Q86 70 74 74 Q62 74 58 64Z" fill="#e8d49a" opacity=".85"/>
    <text x="70" y="55.5" font-size="2.4" fill="#7a5a2a" text-anchor="middle">Planícies desertas</text>
    <circle cx="5" cy="70" r="2.6" fill="#9ed37a" stroke="#4f7a3a" stroke-width=".4"/>
    <circle cx="9" cy="78" r="1.8" fill="#9ed37a" stroke="#4f7a3a" stroke-width=".4"/>
    <path d="M38 0 L62 0 L60 3 Q50 5 40 3Z" fill="#c9b6e8" opacity=".8"/>
    <text x="50" y="2.4" font-size="2" fill="#4a3a6a" text-anchor="middle">Feéra (norte)</text>
    ${CITIES.map(c => `
      <g class="city ${c.nome ? '' : 'unknown'}" data-id="${c.id}">
        <circle cx="${c.x}" cy="${c.y}" r="${c.id === 'eterea' ? 3 : 2.2}" fill="${c.nome ? (c.id === 'eterea' ? '#f0b52b' : '#fff') : '#bbb'}" stroke="#2a2040" stroke-width=".5"/>
        <text x="${c.x}" y="${c.y + 5.5}" font-size="3" text-anchor="middle" fill="#1a1426" font-weight="bold">${c.nome || '?'}</text>
      </g>`).join('')}
  </svg>
  <div class="map-info muted">Toque numa cidade.</div>`;
  const info = wrap.querySelector('.map-info');
  wrap.querySelectorAll('.city').forEach(g => g.onclick = () => {
    const c = CITIES.find(x => x.id === g.dataset.id);
    info.innerHTML = c.nome
      ? `<b>${esc(c.nome)}</b>${c.familia ? ` · família ${esc(c.familia)}` : ' · família <i>a escrever</i>'}<br>${esc(c.desc || '')}<br><small>${c.id === 'eterea' ? 'Você está aqui.' : 'Exploração no Ato 2.'}</small>`
      : `<b>Cidade sem nome</b><br>${esc(c.desc || '')}<br><small>✍️ Esperando o autor escrever esta cidade.</small>`;
  });
  openPanel('Mapa de Gaia, a Nação do Oeste (provisório)', wrap, { wide: true });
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
  pend.push('✍️ Idades de Alice e Vicente Glyphon');
  const cArt = Object.keys(CREATURES).filter(id => !art['c_' + id]);
  const pArt = Object.keys(CHARACTERS).filter(id => !art['p_' + id]);
  wrap.innerHTML = `
    <p>Tudo o que ainda está <b>provisório</b> no jogo e espera o seu texto ou desenho. Os desenhos ficam salvos só neste navegador.</p>
    <h4>Para escrever (${pend.length})</h4><ul>${pend.map(p => `<li>${p}</li>`).join('')}</ul>
    <h4>Para desenhar: criaturas (${cArt.length} de ${Object.keys(CREATURES).length})</h4>
    <div class="todo-grid">${cArt.map(id => `<button class="todo" data-k="c" data-id="${id}"><img src="${portrait('c', id, CREATURES[id])}"><span>${esc(CREATURES[id].nome)}</span></button>`).join('')}</div>
    <h4>Para desenhar: personagens (${pArt.length} de ${Object.keys(CHARACTERS).length})</h4>
    <div class="todo-grid">${pArt.map(id => `<button class="todo" data-k="p" data-id="${id}"><img src="${portrait('p', id, CHARACTERS[id])}"><span>${esc(CHARACTERS[id].apelido)}</span></button>`).join('')}</div>`;
  wrap.querySelectorAll('.todo').forEach(b => b.onclick = () => {
    if (b.dataset.k === 'c') { if (!state.vistos.includes(b.dataset.id)) state.vistos.push(b.dataset.id); openCodex(b.dataset.id); }
    else openCharacters();
  });
  openPanel('Arquivo do Autor', wrap, { wide: true });
}

// ── Tabela de tipos ──
export function openTypes() {
  const wrap = el('div', 'types');
  const ids = Object.keys(TYPES);
  const cell = (a, d) => {
    const v = pairEffect(a, d);
    const cls = v === 0 ? 'zero' : v > 1 ? 'sup' : v < 1 ? 'nv' : 'neu';
    const txt = v === 0 ? '0' : v > 1 ? '×1,5' : v < 1 ? '×0,67' : '';
    return `<td class="${cls}" title="${TYPES[a].nome} → ${TYPES[d].nome}">${txt}</td>`;
  };
  wrap.innerHTML = `
    <p class="muted">Linha = tipo do <b>golpe</b>. Coluna = tipo de <b>quem recebe</b>.
    <span class="chip" style="background:#ff6a5a">×1,5 super eficaz</span>
    <span class="chip" style="background:#c9c9c9">×0,67 reduzido</span>
    <span class="chip" style="background:#777;color:#fff">0 sem efeito</span>
    Na batalha, o número de dano aparece em <b style="color:#c8a000">amarelo</b> (normal), <b style="color:#888">cinza</b> (reduzido) e <b style="color:#e0301f">vermelho</b> (super eficaz).</p>
    <div class="t-scroll"><table class="tmatrix">
      <tr><th></th>${ids.map(d => `<th title="${TYPES[d].nome}">${TYPES[d].icone}<br><small>${TYPES[d].nome}</small></th>`).join('')}</tr>
      ${ids.map(a => `<tr><th class="rowh" style="background:${TYPES[a].cor}">${TYPES[a].icone} ${TYPES[a].nome}</th>${ids.map(d => cell(a, d)).join('')}</tr>`).join('')}
    </table></div>`;
  openPanel('Tabela de Tipos', wrap, { wide: true });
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
    ['💾 Salvar', () => { toast(save() ? 'Jogo salvo neste navegador.' : 'Não foi possível salvar.'); }],
    ['🏠 Tela inicial', onTitle],
  ];
  items.forEach(([n, f]) => { const b = el('button', 'btn menu-btn', n); b.onclick = () => { closePanel(); f(); }; wrap.appendChild(b); });
  openPanel('Menu', wrap);
}
