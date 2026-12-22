// Le hub : carte de profil (rpc('me')), les trois portes, et pour un compte bleu un lien discret
// vers la pilule rouge. Les mondes pas encore construits affichent « bientôt ».
import { requireAccount } from './guard.js';
import { logout } from './account.js';
import { translateError } from './lib/auth-errors.js';
import { showError } from './ui.js';
import './fond.js';
import { typeOver } from './lib/typewriter.js';
import { pathStates } from './lib/path.js';
import { startCrystal } from './pills.js';

const $ = (selector) => document.querySelector(selector);
const PILLS = { red: 'Pilule rouge', blue: 'Pilule bleue' };
const PATH_SEEN = 'wappity-chemin';   // le chemin s'écrit une seule fois, à la première arrivée

const me = await requireAccount({ route: 'hub' });

$('#username').textContent = me.username;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
if (PILLS[me.pill]) {
  $('#pill').hidden = false;
  $('#pill-text').textContent = PILLS[me.pill];
  startCrystal($('#pill-canvas'), me.pill, { reduced });
}
$('#level').textContent = `Niveau ${me.level}`;
$('#title').textContent = me.title ?? '';

const xp = Number(me.xp) || 0;
const bar = $('#xp-bar');
if (me.next_level_xp) {
  bar.max = me.next_level_xp;
  bar.value = Math.min(xp, me.next_level_xp);
  $('#xp-text').textContent = `${xp} / ${me.next_level_xp} XP vers le niveau suivant`;
} else {
  bar.max = 1;
  bar.value = 1;
  $('#xp-text').textContent = `${xp} XP — niveau maximal atteint`;
}

$('#red-path').hidden = me.pill !== 'blue';

// --- Ton chemin : une étape par niveau (0 à 5) -------------------------------
const states = pathStates(me.level);
for (const step of document.querySelectorAll('#path-steps li')) {
  const stepState = states[Number(step.dataset.level)];
  const state = step.querySelector('.path-state');
  if (stepState === 'done') {
    step.classList.add('done');
    state.textContent = ' (étape franchie)';
  } else if (stepState === 'current') {
    step.setAttribute('aria-current', 'step');
    step.querySelector('.path-title').textContent = me.title ?? '';
    state.textContent = ' (étape actuelle)';
  } else {
    step.classList.add('next');
  }
}

function firstVisit() {
  try {
    if (localStorage.getItem(PATH_SEEN)) return false;
    localStorage.setItem(PATH_SEEN, 'vu');
    return true;
  } catch {
    return false;   // stockage bloqué : affichage direct, sans rejouer à chaque visite
  }
}
if (!reduced.matches && firstVisit()) {
  typeOver($('#path-steps'), { host: $('.path-wrap'), duration: 4000, linePause: 3 });
}

const button = $('#logout');
button.addEventListener('click', async () => {
  button.disabled = true;
  try {
    await logout();
  } catch (error) {
    showError($('#status'), translateError(error));
    button.disabled = false;
  }
});
