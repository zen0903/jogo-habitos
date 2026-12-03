// Estado do jogo e salvamento local (no navegador do jogador).

const SAVE_KEY = 'chaos-gaia-save-v1';
const ART_KEY = 'chaos-gaia-desenhos-v1';

export function newState() {
  return {
    versao: 1,
    capitulo: 'prologo',       // prologo, vespera, teste, noite, cerimonia, escandalo, duelo, fim_ato1
    flags: {},
    valores: { coragem: 0, sabedoria: 0, lealdade: 0, curiosidade: 0, gentileza: 0, ambicao: 0 },
    rel: { klaus: 50, erick: 50, rory: 30, alice: 50, benjamin: 40 },
    reputacao: 50,             // como a corte vê Zenny
    parceiro: null,            // id da criatura de Zenny
    vinculo: 0,                // vínculo de Zenny com o parceiro (0..100)
    tentativas: [],            // criaturas que recusaram Zenny
    vistos: ['zefirante', 'hidrovante', 'corvelio'],  // criaturas no códice
    diario: [],                // pistas: { id, titulo, texto, cat }
    pos: null,
    hora: 'dia',
  };
}

export let state = newState();

export function setState(s) { state = s; }

export function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}

export function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    state = Object.assign(newState(), JSON.parse(raw));
    return true;
  } catch { return false; }
}

export function resetSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch {}
  state = newState();
}

// ── Efeitos aplicados por escolhas de diálogo ──
export function applyEffects(fx = {}) {
  if (fx.valores) for (const [k, v] of Object.entries(fx.valores)) state.valores[k] = (state.valores[k] || 0) + v;
  if (fx.rel) for (const [k, v] of Object.entries(fx.rel)) state.rel[k] = clamp((state.rel[k] ?? 50) + v, 0, 100);
  if (fx.reputacao) state.reputacao = clamp(state.reputacao + fx.reputacao, 0, 100);
  if (fx.flag) for (const f of [].concat(fx.flag)) state.flags[f] = true;
  if (fx.pista) addClue(fx.pista);
  if (fx.ver) for (const c of [].concat(fx.ver)) if (!state.vistos.includes(c)) state.vistos.push(c);
}

export function addClue(p) {
  if (state.diario.some(d => d.id === p.id)) return false;
  state.diario.push(p);
  return true;
}

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// ── Desenhos do autor (imagens enviadas pelo jogador) ──
let artCache = null;
export function getArt() {
  if (artCache) return artCache;
  try { artCache = JSON.parse(localStorage.getItem(ART_KEY) || '{}'); } catch { artCache = {}; }
  return artCache;
}
export function setArt(id, dataUrl) {
  const a = getArt();
  if (dataUrl) a[id] = dataUrl; else delete a[id];
  try { localStorage.setItem(ART_KEY, JSON.stringify(a)); return true; }
  catch { return false; }
}
