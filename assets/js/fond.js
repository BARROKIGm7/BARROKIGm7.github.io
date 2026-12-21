// Fond galactique et échos, partagés par auth.html, wake.html et hub.html.
// (Le moteur de son de l'étape 3b s'appellera ambiance.js : ne pas confondre.)
import { startGalaxy } from './galaxy.js';
import { startEchos } from './echos.js';

const canvas = document.querySelector('#galaxy');
if (canvas) {
  let galaxy = null;
  const feed = startEchos({ onChange: () => galaxy?.refresh() });
  galaxy = startGalaxy(canvas, { reserve: () => feed.reserve });
}
