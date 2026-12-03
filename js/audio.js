// Trilha sonora chiptune original, tocada em tempo real (sem arquivos de áudio).
let ctx = null, master = null, musicGain = null, sfxGain = null;
let muted = localStorage.getItem('chaos-gaia-mudo') === '1';
let current = null, timer = null;

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
  } catch { ctx = null; }
}
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('chaos-gaia-mudo', muted ? '1' : '0');
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

const NOTES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function freq(n) {
  const m = /^([A-G]#?)(\d)$/.exec(n);
  if (!m) return 0;
  return 440 * Math.pow(2, (NOTES[m[1]] + (+m[2] + 1) * 12 - 69) / 12);
}
function tone(f, t, dur, type, gain, out, { slide = 0, attack = 0.01, release = 0.08 } = {}) {
  if (!ctx || !f) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.linearRampToValueAtTime(f * slide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, t + Math.max(attack, dur - release));
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g); g.connect(out);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(t, dur, gain, out) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf; g.gain.value = gain; s.connect(g); g.connect(out); s.start(t);
}

// Faixas: cada voz é uma string "nota:duração" (duração em colcheias; "-" = pausa).
const TRACKS = {
  castelo: { bpm: 92, voices: [
    ['square', 0.09, 'E5:2 G5:2 C6:3 B5:1 A5:2 G5:2 E5:4 F5:2 A5:2 G5:3 F5:1 E5:2 D5:2 C5:4 E5:2 G5:2 C6:3 D6:1 E6:2 D6:2 C6:2 A5:2 B5:2 G5:2 A5:2 B5:2 C6:8'],
    ['triangle', 0.22, 'C3:4 G3:4 A2:4 E3:4 F2:4 C3:4 G2:4 G3:4 C3:4 G3:4 A2:4 E3:4 F2:4 G2:4 C3:8'],
  ] },
  noite: { bpm: 70, voices: [
    ['triangle', 0.16, 'A4:1 C5:1 E5:1 A5:1 E5:1 C5:1 G4:1 B4:1 D5:1 G5:1 D5:1 B4:1 F4:1 A4:1 C5:1 F5:1 C5:1 A4:1 E4:1 G#4:1 B4:1 E5:1 B4:1 G#4:1'],
    ['square', 0.05, '-:6 E5:6 -:6 D5:6 -:6 C5:6 -:6 B4:6'],
    ['triangle', 0.18, 'A2:6 G2:6 F2:6 E2:6'],
  ] },
  tensao: { bpm: 84, voices: [
    ['triangle', 0.22, 'D2:1 D2:1 D2:1 D2:1 D2:1 D2:1 C2:1 C2:1 A#1:1 A#1:1 A#1:1 A#1:1 A1:1 A1:1 A1:1 A1:1'],
    ['square', 0.06, 'D5:4 F5:2 E5:2 D5:4 A4:4 A#4:4 A4:2 G4:2 A4:8'],
  ] },
  cerimonia: { bpm: 80, voices: [
    ['triangle', 0.15, 'F5:2 A5:2 C6:4 A5:2 G5:2 F5:4 E5:2 G5:2 A#5:4 A5:2 G5:2 A5:8 F5:2 A5:2 C6:4 D6:2 C6:2 A5:4 G5:2 A5:2 A#5:2 G5:2 F5:8'],
    ['square', 0.04, 'F4:1 C5:1 A4:1 C5:1 F4:1 C5:1 A4:1 C5:1 E4:1 C5:1 G4:1 C5:1 F4:1 C5:1 A4:1 C5:1'],
    ['triangle', 0.18, 'F2:8 C2:8 A#1:8 F2:8'],
  ] },
  umbrelis: { bpm: 60, voices: [
    ['triangle', 0.16, 'E4:3 F4:3 E4:2 -:2 B4:3 C5:3 B4:2 -:2 E5:4 D5:2 C5:2 B4:6 -:2'],
    ['square', 0.035, 'E3:1 B3:1 E4:1 F4:1 E4:1 B3:1 E3:1 B3:1'],
    ['sine', 0.2, 'E2:16 F2:8 E2:8'],
  ] },
  batalha: { bpm: 148, voices: [
    ['square', 0.07, 'G4:1 A#4:1 D5:2 C5:1 A#4:1 A4:2 G4:1 A4:1 A#4:2 C5:2 D5:4 D5:1 F5:1 G5:2 F5:1 D#5:1 D5:2 C5:1 D5:1 D#5:2 A4:2 G4:4'],
    ['triangle', 0.24, 'G2:1 G3:1 G2:1 G3:1 D#2:1 D#3:1 D#2:1 D#3:1 F2:1 F3:1 F2:1 F3:1 D2:1 D3:1 D2:1 D3:1'],
    ['noise', 0.06, 'x:2 x:2 x:2 x:2'],
  ] },
};

export function music(name) {
  if (current === name) return;
  current = name;
  clearTimeout(timer);
  if (!ctx || !name || !TRACKS[name]) return;
  const tr = TRACKS[name];
  const beat = 60 / tr.bpm / 2; // colcheia
  const voices = tr.voices.map(([type, gain, seq]) => ({ type, gain, notes: seq.split(' ').map(s => { const [n, d] = s.split(':'); return [n, +d]; }) }));
  const loopLen = Math.max(...voices.map(v => v.notes.reduce((a, [, d]) => a + d, 0)));
  let start = ctx.currentTime + 0.1;
  const schedule = () => {
    if (current !== name) return;
    for (const v of voices) {
      let t = start, total = 0;
      while (total < loopLen) {
        for (const [n, d] of v.notes) {
          if (total >= loopLen) break;
          if (v.type === 'noise') { if (n !== '-') noise(t, 0.05, v.gain, musicGain); }
          else if (n !== '-') tone(freq(n), t, d * beat * 0.95, v.type, v.gain, musicGain);
          t += d * beat; total += d;
        }
      }
    }
    start += loopLen * beat;
    timer = setTimeout(schedule, Math.max(50, (start - ctx.currentTime - 0.3) * 1000));
  };
  schedule();
}
export function stopMusic() { current = null; clearTimeout(timer); }

export function sfx(name) {
  if (!ctx) return;
  const t = ctx.currentTime + 0.01, o = sfxGain;
  switch (name) {
    case 'blip': tone(880, t, 0.03, 'square', 0.05, o); break;
    case 'select': tone(660, t, 0.05, 'square', 0.12, o); tone(990, t + 0.05, 0.06, 'square', 0.1, o); break;
    case 'back': tone(500, t, 0.06, 'square', 0.1, o, { slide: 0.7 }); break;
    case 'hit': noise(t, 0.12, 0.35, o); tone(180, t, 0.12, 'square', 0.15, o, { slide: 0.5 }); break;
    case 'super': noise(t, 0.2, 0.4, o); tone(300, t, 0.2, 'sawtooth', 0.15, o, { slide: 0.4 }); tone(900, t + 0.05, 0.15, 'square', 0.08, o); break;
    case 'weak': tone(200, t, 0.12, 'triangle', 0.25, o, { slide: 0.8 }); break;
    case 'heal': ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => tone(freq(n), t + i * 0.07, 0.1, 'triangle', 0.2, o)); break;
    case 'move': tone(420, t, 0.04, 'triangle', 0.15, o); break;
    case 'crystal': ['E6', 'B5', 'G#6', 'E7'].forEach((n, i) => tone(freq(n), t + i * 0.12, 0.6, 'sine', 0.12, o)); break;
    case 'rumble': noise(t, 0.8, 0.25, o); tone(60, t, 0.8, 'sawtooth', 0.12, o, { slide: 0.6 }); break;
    case 'vinculo': ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => tone(freq(n), t + i * 0.09, 0.5, 'square', 0.07, o)); tone(freq('C4'), t, 1.2, 'triangle', 0.25, o); break;
    case 'vitoria': ['G5', 'G5', 'G5', 'D#6', 'F6', 'G6'].forEach((n, i) => tone(freq(n), t + [0, 0.12, 0.24, 0.36, 0.6, 0.84][i], i === 5 ? 0.8 : 0.1, 'square', 0.09, o)); break;
    case 'recusa': tone(freq('E4'), t, 0.25, 'triangle', 0.25, o); tone(freq('D#4'), t + 0.25, 0.5, 'triangle', 0.25, o); break;
  }
}
