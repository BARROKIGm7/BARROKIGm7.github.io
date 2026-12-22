// Accueil : le texte d'entrée s'écrit comme un terminal qui démarre (~10 s).
// Le texte complet est dans la page dès le départ (lecteurs d'écran) : seule une copie visuelle
// est animée (lib/typewriter.js). Un clic, une touche ou un toucher affiche tout d'un coup ; le
// portail reste utilisable. Mouvement réduit : rien ne bouge.
import { typeOver } from './lib/typewriter.js';

const boot = document.querySelector('#boot');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Quand le texte défile dans son cadre (paysage bas), le cadre devient atteignable au clavier.
const terminal = document.querySelector('#terminal');
function scrollable() {
  if (!terminal) return;
  if (terminal.scrollHeight > terminal.clientHeight + 1) terminal.setAttribute('tabindex', '0');
  else terminal.removeAttribute('tabindex');
}
window.addEventListener('resize', scrollable);
scrollable();

if (boot && !reduced) typeOver(boot, { duration: 10000 });
