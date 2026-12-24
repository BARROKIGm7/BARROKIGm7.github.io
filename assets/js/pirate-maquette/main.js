// Maquette de l'espace pirate : une page, un écran par adresse (#accueil, #equipage…). Aucune connexion.
import { startGalaxy } from '../galaxy.js';
import { PHASES } from './data.js';
import { $ } from './ui.js';
import { accueil, coffre, equipage, explorer, openSearch, pirate } from './screens.js';
import { butin, chat, code, evolution, friends, missions, observatory, prepare, root, rules } from './social.js';
import { myButins, publish } from './depot.js';
import { consent, myData } from './membres.js';
import { files } from './fichiers.js';
import { quiz } from './quiz.js';
import { notifications, sounds, startSounds } from './sons.js';

const ECHOES = ['WAKE_UP', 'Vérifie la source.', 'RED_PILL = CURIOSITY'].map((texte) => ({ texte, partie: 'wappity' }));
startGalaxy($('galaxy'), { reserve: () => ECHOES });

// Écran → fonction, onglet allumé dans la barre du bas, largeur de lecture.
const SCREENS = {
  accueil: [accueil, 'accueil'], equipage: [equipage, 'equipage', true], explorer: [explorer, 'explorer', true], coffre: [coffre, 'coffre'],
  pirate: [pirate, 'explorer'], butin: [butin, 'explorer'], publier: [publish, 'coffre'], 'mes-butins': [myButins, 'coffre', true], accord: [consent, null, true], 'mes-donnees': [myData, 'coffre'], quiz: [quiz, null, true], sons: [sounds, null], notifications: [notifications, null, true], evolution: [evolution, 'coffre'], 'regles-pirate': [rules, 'coffre'],
  root: [root, null, true], 'code-pirate': [code, 'coffre', true],
  missions: [missions, 'accueil', true], amis: [friends, 'equipage'], fichiers: [files, 'equipage', true], discussion: [chat, 'equipage', true], observatoire: [observatory, null],
};
let shown = null;
function show() {
  const wanted = window.location.hash.slice(1);
  if (wanted === 'contenu') return;
  const name = SCREENS[wanted] ? wanted : 'accueil';
  const [render, tab, narrow] = SCREENS[name];
  if ($('dialog').open) $('dialog').close();
  for (const id of Object.keys(SCREENS)) { $(id).hidden = id !== name; if (id !== name) $(id).replaceChildren(); }
  $(name).classList.toggle('narrow', Boolean(narrow));
  $(name).replaceChildren(...render().filter(Boolean));
  document.querySelectorAll('.px-bar a').forEach((a) => { if (a.hash === `#${tab}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('jump').value = name;
  document.title = `DÉMO · ${$(`titre-${name}`).textContent} — WAPPπY`;
  if (shown && shown !== name) { window.scrollTo(0, 0); $(`titre-${name}`).focus({ preventScroll: true }); }
  shown = name;
}
$('jump').addEventListener('change', () => { window.location.hash = $('jump').value; });
$('open-search').addEventListener('click', openSearch);
document.addEventListener('keydown', (event) => {
  const typing = event.target.closest?.('input, textarea, select, [contenteditable]');
  const quick = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k';
  if (!quick && (event.key !== '/' || typing || event.ctrlKey || event.metaKey || event.altKey)) return;
  event.preventDefault();
  openSearch();
});
$('legende').textContent = `Chaque puce « DÉMO · P… » dit quand le bloc aura de vraies données. ${Object.entries(PHASES).map(([id, text]) => `${id} : ${text}`).join(' · ')}.`;
await prepare().catch(() => {});   // sans https ni localhost, pas d'empreinte : le reste marche quand même
startSounds();
window.addEventListener('hashchange', show);
show();
document.body.dataset.ready = 'oui';
