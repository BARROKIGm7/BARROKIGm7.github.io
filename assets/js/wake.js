// WAKE_UP : la scène des pilules (demandes 20 et 65), dans le néant.
// La base décide : choose_pill refuse rouge → bleue. L'interface l'explique proprement.
import { requireAccount, wantsRed } from './guard.js';
import { logout } from './account.js';
import { supabase } from './supabase-client.js';
import { translateError } from './lib/auth-errors.js';
import { clearState, showError, showLoading } from './ui.js';
import { ambiance } from './ambiance.js';
import { fond } from './fond.js';
import { startPills } from './pills.js';

const LINES = [
  'Tu peux encore choisir.',
  'Bleue : tu restes à la surface.',
  'Rouge : tu vois jusqu’où va le terrier. C’est définitif.',
];
const RED_ONLY = [
  'Tu es à la surface.',
  'Rouge : tu vois jusqu’où va le terrier. C’est définitif.',
];
const LEAVE_MS = 1600;
const FADE_MS = 300;

const $ = (selector) => document.querySelector(selector);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const status = $('#status');
const buttons = [...document.querySelectorAll('.pill-choice')];
const dialog = $('#confirm-red');

const me = await requireAccount({ route: 'wake' });
$('#username').textContent = me.username;
const redOnly = me.pill === 'blue' && wantsRed();
if (redOnly) {
  $('.pill-choice[data-pill="blue"]').hidden = true;
  $('.pills').classList.add('single');
}

// --- Texte qui s'écrit lettre par lettre, façon terminal -----------------
const lines = redOnly ? RED_ONLY : LINES;
$('#wake-sr').replaceChildren(...lines.map((text) => Object.assign(document.createElement('p'), { textContent: text })));
const typed = $('#wake-text');
async function type() {
  for (const text of lines) {
    const line = document.createElement('p');
    typed.append(line);
    if (reduced.matches) { line.textContent = text; continue; }
    for (let i = 1; i <= text.length; i += 1) {
      line.textContent = text.slice(0, i);
      if (i % 3 === 0) ambiance?.play('tick');
      await new Promise((resolve) => setTimeout(resolve, 32));
    }
    await new Promise((resolve) => setTimeout(resolve, 380));
  }
  typed.classList.add('done');
}

// --- Pilules -------------------------------------------------------------
const pills = startPills($('#pills'), buttons, { reduced });
for (const button of buttons) {
  const sound = `pill-${button.dataset.pill}`;
  button.addEventListener('focus', () => ambiance?.play(sound));
  button.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') ambiance?.play(sound); });
}

function setBusy(busy) {
  for (const button of buttons) button.disabled = busy;
}

async function choose(pill) {
  setBusy(true);
  showLoading(status, 'Choix en cours…');
  const { error } = await supabase.rpc('choose_pill', { p_pill: pill });
  if (error) {
    showError(status, translateError(error));
    setBusy(false);
    return;
  }
  clearState(status);
  ambiance?.play(pill);
  // Plongée dans la galaxie, puis le hub. Mouvement réduit : fondu.
  document.body.classList.add(reduced.matches ? 'scene-fade' : 'scene-dive');
  if (!reduced.matches) fond?.setMode('plongee');
  setTimeout(() => window.location.replace('/hub.html'), reduced.matches ? FADE_MS : LEAVE_MS);
}

$('.pill-choice[data-pill="blue"]').addEventListener('click', () => choose('blue'));
$('.pill-choice[data-pill="red"]').addEventListener('click', () => {
  dialog.showModal();
  $('#confirm-back').focus();
});
$('#confirm-back').addEventListener('click', () => dialog.close('back'));
$('#confirm-go').addEventListener('click', () => {
  ambiance?.play('glitch');
  dialog.close('red');
  choose('red');
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'red') $('.pill-choice[data-pill="red"]').focus();
});

const logoutButton = $('#logout');
logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;
  try {
    await logout();
  } catch (error) {
    showError(status, translateError(error));
    logoutButton.disabled = false;
  }
});

pills?.redraw();
type();
