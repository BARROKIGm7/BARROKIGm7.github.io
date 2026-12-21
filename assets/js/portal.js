// Le portail de l'accueil (demande 63) : un vrai bouton qui s'ouvre sur la galaxie en 1,5 s,
// puis mène à la connexion, ou directement à la suite si une session existe déjà.
// Un second clic ou Échap passe l'animation. Mouvement réduit : simple fondu de 300 ms.
import { startGalaxy } from './galaxy.js';
import { ambiance } from './ambiance.js';

const OPEN_MS = 1500;
const FADE_MS = 300;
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
  opening.target.then((url) => window.location.assign(url));
}

function open() {
  if (opening) { go(); return; }                     // second clic : on passe l'animation
  opening = { target: destination(), leaving: false };
  ambiance?.play('portal');
  portal.setAttribute('aria-busy', 'true');

  if (reduced.matches) {
    document.body.classList.add('portal-fade');
    setTimeout(go, FADE_MS);
    return;
  }

  // L'intérieur du portail révèle la galaxie : un cercle qui part du cadre et couvre l'écran.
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
  const galaxy = startGalaxy(canvas, { mode: 'voyage', toggle: false });
  galaxy?.setMode('portail');                        // la caméra accélère à travers
  portal.classList.add('opening');
  requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.add('open')));
  setTimeout(go, OPEN_MS);
}

if (portal) {
  portal.hidden = false;
  portal.addEventListener('click', open);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && opening) go(); });

  // Tic discret du terminal : quand le son s'active sur l'accueil, et au focus du portail.
  const ticks = () => [0, 140, 280].forEach((delay) => setTimeout(() => ambiance?.play('tick'), delay));
  ambiance?.onChange((state) => { if (state.enabled) ticks(); });
  portal.addEventListener('focus', () => ambiance?.play('tick'));
  portal.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') ambiance?.play('tick'); });

  // Retour arrière depuis la page suivante : le portail se referme.
  window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });
}
