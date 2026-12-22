// Le portail de l'accueil (demande 63) : un vrai bouton qui s'ouvre sur un voyage de 7 secondes à
// travers l'univers, puis mène à la connexion, ou directement à la suite si une session existe déjà.
// Le voyage ne se passe pas (décision d'Eykem) : ni bouton, ni clic, ni Échap.
// Mouvement réduit : un fondu doux de 7 s vers une image fixe.
import { startGalaxy } from './galaxy.js';
import { ambiance } from './ambiance.js';
import { markArrival } from './lib/arrival.js';

const TRAVEL_MS = 7400;
const FADE_MS = 7000;
// Le voyage, en millisecondes : accélération, traversée, puis ralentissement avant l'arrivée.
const SCRIPT = [
  [0, (galaxy) => galaxy.setMode('portail')],
  [500, (galaxy) => galaxy.show('nebula', { x: -0.22, y: 0.1, born: -7, size: 1.5 })],
  [1500, (galaxy) => galaxy.setMode('lumiere')],
  [2300, (galaxy) => galaxy.show('galaxy', { x: 0.24, y: 0.14, size: 0.3, shape: 'spirale', life: 3 })],
  [4300, (galaxy) => galaxy.show('blackhole', { x: -0.2, y: 0.04, vx: -0.03, size: 0.1, life: 3.4 })],
  [5500, (galaxy) => { if (opening.url !== '/hub.html') galaxy.setMode('voyage'); }],   // vers le hub, c'est lui qui freine
];
const SHIPS_FROM = 1200;
const SHIPS_EVERY = 480;
const portal = document.querySelector('#portal');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let opening = null;

const withTimeout = (promise, ms) => Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);

// Même logique que guard.js : sans session, la connexion ; sinon la page qui convient au compte.
// En cas de doute, auth.html sait déjà rediriger une session existante.
async function destination() {
  try {
    const { supabase } = await import('./supabase-client.js');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return '/auth.html';
    const { fetchMe, homeFor } = await import('./account.js');
    const me = await withTimeout(fetchMe(), 2500);
    return me ? homeFor(me) : '/auth.html';
  } catch {
    return '/auth.html';
  }
}

function go() {
  if (!opening || opening.leaving) return;
  opening.leaving = true;
  opening.target.then((url) => {
    if (url === '/hub.html') markArrival();
    window.location.assign(url);
  });
}

// Annonce pour les lecteurs d'écran : l'attente est normale, et sa durée est connue.
function announce() {
  const line = document.createElement('p');
  line.className = 'sr-only';
  line.setAttribute('role', 'status');
  document.body.append(line);
  setTimeout(() => { line.textContent = 'Le portail s’ouvre. Le voyage dure 7 secondes, puis la page suivante arrive.'; }, 50);
}

function open() {
  if (opening) return;                               // le voyage est lancé : rien ne l'interrompt
  opening = { target: destination(), leaving: false };
  opening.target.then((url) => { opening.url = url; });
  ambiance?.play('voyage');
  portal.setAttribute('aria-busy', 'true');
  announce();

  // L'intérieur du portail révèle l'univers : un cercle qui part du cadre et couvre l'écran.
  const rect = portal.getBoundingClientRect();
  const veil = document.createElement('div');
  veil.className = 'portal-veil';
  veil.style.setProperty('--cx', `${rect.left + rect.width / 2}px`);
  veil.style.setProperty('--cy', `${rect.top + rect.height / 2}px`);
  veil.style.setProperty('--r0', `${rect.width * 0.32}px`);
  const canvas = document.createElement('canvas');
  canvas.className = 'portal-galaxy';
  canvas.setAttribute('aria-hidden', 'true');
  veil.append(canvas);
  document.body.append(veil);
  document.documentElement.classList.add('travelling');
  const galaxy = startGalaxy(canvas, { mode: 'voyage', toggle: false, always: true });
  portal.classList.add('opening');
  requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.add('open')));

  if (reduced.matches) { setTimeout(go, FADE_MS); return; }
  if (galaxy) {
    for (const [at, act] of SCRIPT) setTimeout(act, at, galaxy);
    setTimeout(() => {
      const timer = setInterval(() => galaxy.show('ships'), SHIPS_EVERY);
      setTimeout(() => clearInterval(timer), TRAVEL_MS - SHIPS_FROM - 700);
    }, SHIPS_FROM);
  }
  setTimeout(go, TRAVEL_MS);
}

if (portal) {
  portal.hidden = false;
  portal.addEventListener('click', open);

  // Tic discret du terminal : quand le son s'active sur l'accueil, et au focus du portail.
  const ticks = () => [0, 140, 280].forEach((delay) => setTimeout(() => ambiance?.play('tick'), delay));
  ambiance?.onChange((state) => { if (state.enabled) ticks(); });
  portal.addEventListener('focus', () => ambiance?.play('tick'));
  portal.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') ambiance?.play('tick'); });

  // Retour arrière depuis la page suivante : le portail se referme.
  window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });
}
