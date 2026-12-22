// L'arrivée en douceur dans le hub : l'univers file encore pendant la vérification du compte, ralentit
// en 1,7 s (les traits redeviennent des étoiles, les plans de grille s'espacent), puis les panneaux
// apparaissent l'un après l'autre. Mouvement réduit : un simple fondu de 300 ms.
// À importer avant fond.js : c'est lui qui lit la vitesse de départ sur la toile.
import { takeArrival } from './lib/arrival.js';

const SLOW_MS = 1700;
const STEP_MS = 220;
const FADE_MS = 800;
const GROUPS = ['.hub > h1, #guide', '.profile', '#next-step', '#path', '#galaxies', '.door', '.hub-actions, .site-footer'];

const arriving = takeArrival();
const reducedNow = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (arriving && !reducedNow) document.querySelector('#galaxy').dataset.mode = 'lumiere';

// Rend une promesse tenue quand ROOT est à l'écran (tout de suite s'il n'y a pas d'arrivée à jouer).
export function playArrival(fond) {
  if (!arriving) return Promise.resolve();
  if (reducedNow) {
    document.querySelector('#contenu').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    return Promise.resolve();
  }
  // Fond mis en pause par le membre : rien ne ralentit, donc rien à attendre.
  const paused = document.querySelector('.fond-toggle')?.getAttribute('aria-pressed') === 'true';
  const start = paused ? 0 : SLOW_MS;
  fond?.setMode('arrivee');
  setTimeout(() => fond?.setMode('voyage'), start);

  let rank = 0;
  let root;
  const animations = GROUPS.flatMap((selector) => {
    const nodes = [...document.querySelectorAll(selector)];
    return nodes.map((node) => {
      const animation = node.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }],
        { duration: FADE_MS, delay: start + rank * STEP_MS, fill: 'backwards', easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
      if (selector === '.door' || node === nodes.at(-1)) rank += 1;
      if (selector === '#path') root = animation;
      return animation;
    });
  });
  // Un clic ou une touche : tout s'affiche, on ne fait jamais attendre quelqu'un qui agit.
  const finish = () => { for (const animation of animations) animation.finish(); };
  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(type, finish, { capture: true, once: true });
    animations.at(-1).finished.then(() => document.removeEventListener(type, finish, true)).catch(() => {});
  }
  return root.finished.catch(() => {});
}
