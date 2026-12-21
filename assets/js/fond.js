// Fond galactique et échos, partagés par auth.html, wake.html et hub.html.
// (Le son est ailleurs : assets/js/ambiance.js.)
import { startGalaxy } from './galaxy.js';
import { startEchos } from './echos.js';

// La page choisit le mode de départ : <canvas id="galaxy" data-mode="neant">.
// Les autres modules importent `fond` (null s'il n'y a pas de canvas) pour changer de mode.
const canvas = document.querySelector('#galaxy');
let galaxy = null;
if (canvas) {
  const feed = startEchos({ onChange: () => galaxy?.refresh() });
  galaxy = startGalaxy(canvas, { reserve: () => feed.reserve, mode: canvas.dataset.mode || 'voyage' });
}
export const fond = galaxy;
