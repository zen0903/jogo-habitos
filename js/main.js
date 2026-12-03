import * as stage from './stage.js';
import * as ui from './ui.js';
import * as audio from './audio.js';
import * as screens from './screens.js';
import { bustURL } from './art/portraits.js';
import { creatureURL } from './art/creatures.js';
import { hasSave, load, resetSave, state } from './state.js';
import { startNewGame, continueGame, setTitleHandler, debug } from './story.js';

const title = document.getElementById('title');

function showTitle() {
  ui.closePanel();
  ui.hideDialog();
  screens.clearScreen();
  document.getElementById('link').classList.add('hidden');
  stage.clearActors();
  stage.petals(false);
  stage.clearTint(10);
  stage.setBg('castelo', 'dia', { fade: 0 });
  stage.addActor('t_umb', creatureURL('umbrelis', 64), { x: 84, y: 98, h: 40, z: 1, cls: 'idle', flip: true });
  stage.addActor('t_zenny', bustURL('zenny', 'serio'), { x: 25, y: 104, h: 62, z: 2 });
  stage.addActor('t_klaus', bustURL('klaus', 'sorriso'), { x: 9, y: 104, h: 50, z: 1 });
  audio.music('castelo');
  title.classList.remove('hidden');
  title.querySelector('.continuar').style.display = hasSave() ? '' : 'none';
  title.querySelector('.som').textContent = audio.isMuted() ? '🔇' : '🔊';
}
setTitleHandler(showTitle);

const leaveTitle = () => { title.classList.add('hidden'); stage.clearActors(); };
title.querySelector('.novo').onclick = () => {
  audio.unlock(); audio.sfx('select');
  if (hasSave() && !confirm('Começar um novo jogo apaga o progresso salvo (os seus desenhos continuam). Continuar?')) return;
  resetSave(); leaveTitle(); startNewGame();
};
title.querySelector('.continuar').onclick = () => {
  audio.unlock(); audio.sfx('select');
  if (!load()) return;
  leaveTitle(); continueGame();
};
title.querySelector('.codice').onclick = () => {
  audio.unlock();
  ['musgalho', 'brasinho', 'brisote', 'gotelo', 'faiscolo', 'zumbrilho', 'lontrina', 'luminea', 'peconhela', 'brumacervo', 'escamorra', 'solarion', 'pedrisco', 'zefirante']
    .forEach(id => { if (!state.vistos.includes(id)) state.vistos.push(id); });
  ui.openCodex();
};
title.querySelector('.autor').onclick = () => { audio.unlock(); ui.openAuthor(); };
title.querySelector('.tipos').onclick = () => { audio.unlock(); ui.openTypes(); };
title.querySelector('.som').onclick = e => { audio.unlock(); e.target.textContent = audio.toggleMute() ? '🔇' : '🔊'; audio.music('castelo'); };
// o áudio só pode começar depois de um toque
window.addEventListener('pointerdown', () => { audio.unlock(); if (!title.classList.contains('hidden')) audio.music('castelo'); }, { once: true });

window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.isPanelOpen()) document.querySelector('.p-close')?.click();
});

showTitle();
document.getElementById('loading').remove();
if (location.search.includes('debug')) window.__jogo = { state: () => state, debug, ui, stage, screens };
