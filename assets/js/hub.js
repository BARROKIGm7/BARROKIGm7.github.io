// Le hub : carte de profil (rpc('me')), les trois portes, et pour un compte bleu un lien discret
// vers la pilule rouge. Les galaxies pas encore construites affichent « bientôt ».
import { requireAccount } from './guard.js';
import { logout } from './account.js';
import { translateError } from './lib/auth-errors.js';
import { showError } from './ui.js';
import './fond.js';
import { typeOver } from './lib/typewriter.js';
import { pathStates } from './lib/path.js';
import { nextStep } from './lib/profile.js';
import { showIdentity } from './identity.js';
import { mountGuide } from './guide.js';
import { startGalaxyText } from './galaxy-text.js';

const $ = (selector) => document.querySelector(selector);
const PATH_SEEN = 'wappity-chemin';   // la Route s'écrit une seule fois, à la première arrivée

const me = await requireAccount({ route: 'hub' });

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
showIdentity(me, { reduced });
startGalaxyText(document.querySelectorAll('.galaxy-text'), { reduced });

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

// --- La Route : une étape par niveau (0 à 5), puis Sland, verrouillée pour tous ------
const states = pathStates(me.level);
for (const step of document.querySelectorAll('#path-steps li[data-level]')) {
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

// --- Menu du profil : un clic sur l'avatar ou le pseudo --------------------------
const opener = $('#identity');
const menu = $('#identity-menu');
function toggleMenu(open, { focus = false } = {}) {
  menu.hidden = !open;
  opener.setAttribute('aria-expanded', String(open));
  if (focus) (open ? menu.querySelector('a') : opener).focus();
}
opener.addEventListener('click', () => toggleMenu(menu.hidden, { focus: menu.hidden }));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !menu.hidden) toggleMenu(false, { focus: true }); });
document.addEventListener('pointerdown', ({ target }) => { if (!menu.hidden && !menu.contains(target) && !opener.contains(target)) toggleMenu(false); });
menu.addEventListener('focusout', ({ relatedTarget }) => {
  if (relatedTarget && !menu.contains(relatedTarget) && relatedTarget !== opener) toggleMenu(false);
});

// --- Ton prochain pas et le Guide -----------------------------------------------
const step = nextStep(me);
$('#next-text').textContent = step.text;
$('#next-link').textContent = step.label;
$('#next-link').href = step.href;
mountGuide($('#guide'), {
  world: 'hub',
  message: 'suis « Ton prochain pas », ou touche ton avatar pour ouvrir ta page.',
  tour: [
    { target: '.profile', text: 'voici ta carte. Touche ton avatar ou ton pseudo pour ouvrir ton menu.' },
    { target: '#next-step', text: 'ici, une seule chose à faire à la fois : ton prochain pas.' },
    { target: '#path', text: 'ta Route : l’étape bleue est la tienne, et Sland reste scellée. L’XP vient de ce que tu fais, elle ne s’achète pas.' },
    { target: '.doors', text: 'les galaxies. Elles ouvrent une par une ; « bientôt » veut dire pas encore.' },
  ],
  help: {
    title: 'Le hub',
    what: 'Ton point de départ : ton profil, ton niveau, ton prochain pas et les galaxies de WAPPπY.',
    limits: 'Les galaxies marquées « bientôt » ne sont pas encore ouvertes. Le badge « Vérifié » dit que le compte est confirmé par Discord et a accepté les règles ; il ne contrôle pas l’identité de la personne.',
    legal: 'Tout ce que tu fais ici suit les règles d’utilisation : tu t’entraînes sur toi, sur tes systèmes, ou avec une autorisation.',
  },
});

for (const button of [$('#logout'), $('#menu-logout')]) button.addEventListener('click', async () => {
  button.disabled = true;
  try {
    await logout();
  } catch (error) {
    showError($('#status'), translateError(error));
    button.disabled = false;
  }
});
