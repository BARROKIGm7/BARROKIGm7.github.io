// Le terminal de ROOT : toutes les 7 à 10 s, une ligne s'écrit comme du code, puis s'efface et laisse la place.
// Pour l'instant, des lignes de DÉMONSTRATION écrites ici, sans aucune source extérieure. Plus tard, elles
// viendront de la base, qui vérifiera elle-même la pilule rouge (docs/PROMPTS.md, étape 10).
// Le texte animé est caché aux lecteurs d'écran, qui reçoivent une phrase fixe : rien n'est lu en boucle.
// Tout suit le temps écoulé, pas un nombre d'étapes : un tour dure pareil sur une machine lente ou rapide.
// Mouvement réduit : une ligne fixe. Onglet caché, terminal hors de l'écran ou bouton pause : arrêt.
const LINES = [
  "scan --galaxie M51 | grep signal  # 3 échos, 0 certitude",
  "if (tu_y_crois) { verifie(la_source); }",
  "diff rumeur.txt preuve.txt  # 41 lignes manquantes",
  "whoami  # bonne question",
  "ping subconscient  # réponse en 7 nuits",
  "while (doute) { apprends(); }  # boucle infinie, et c'est bien",
  "decode --couche 2 --source ???  # pilule rouge acceptée",
  "cat /dev/univers | head -n 1  # « regarde mieux »",
];
const CYCLE_MS = [7000, 10000];
const TYPE_MS = 38;
const ERASE_MS = 11;
const BLANK_MS = 300;
const DOTS = ['M9 6.5v11M15 6.5v11', 'M8.5 6v12l9.5-6z'];

const element = (tag, properties = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
};

export function startRootTerminal(list, { reduced, lines = LINES }) {
  const text = element('span');
  const screen = element('p', { className: 'root-screen', ariaHidden: 'true' },
    element('span', { className: 'root-prompt', textContent: 'root:~# ' }), text, element('span', { className: 'cursor' }));
  const pause = element('button', { type: 'button', className: 'root-pause' });
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.append(shape);
  pause.append(icon);
  const item = element('li', { className: 'root-terminal' },
    element('div', { className: 'root-bar' }, element('span', { className: 'root-name', textContent: 'transmission' }), element('strong', { className: 'root-demo', textContent: 'DÉMO' }), pause),
    element('p', { className: 'sr-only', textContent: 'Terminal de démonstration : des lignes d’exemple s’y écrivent, elles ne contiennent aucune information réelle.' }),
    screen);
  list.children[3].after(item);           // au centre des sept étapes

  let paused = false;
  let visible = false;
  let frame = 0;
  let last = 0;                           // instant de l'image précédente, 0 après un arrêt
  let elapsed = 0;                        // temps passé dans ce tour, pauses non comprises
  let index = Math.floor(Math.random() * lines.length);
  const newCycle = () => CYCLE_MS[0] + Math.random() * (CYCLE_MS[1] - CYCLE_MS[0]);
  let cycle = newCycle();

  const isRunning = () => visible && !paused && !document.hidden && !reduced.matches;
  // Un tour : écrire, laisser lire, effacer, un blanc. Combien de lettres à cet instant ?
  function shownAt(ms, length) {
    const erase = cycle - BLANK_MS - length * ERASE_MS;
    return Math.max(0, Math.min(length, ms < erase ? Math.floor(ms / TYPE_MS) : length - Math.ceil((ms - erase) / ERASE_MS)));
  }
  function draw(now) {
    if (last) elapsed += now - last;
    last = now;
    if (elapsed >= cycle) {
      elapsed = (elapsed - cycle) % cycle;                                                          // le retard ne s'ajoute pas
      cycle = newCycle();
      index = (index + 1 + Math.floor(Math.random() * (lines.length - 1))) % lines.length;   // jamais deux fois la même de suite
    }
    const words = lines[index].slice(0, shownAt(elapsed, lines[index].length));
    if (text.textContent !== words) text.textContent = words;
    frame = requestAnimationFrame(draw);
  }
  function update() {
    cancelAnimationFrame(frame);
    last = 0;
    if (reduced.matches) text.textContent = lines[index];
    pause.hidden = reduced.matches;
    pause.setAttribute('aria-label', paused ? 'Reprendre le terminal' : 'Mettre le terminal en pause');
    shape.setAttribute('d', DOTS[Number(paused)]);
    if (isRunning()) frame = requestAnimationFrame(draw);
  }
  pause.addEventListener('click', () => { paused = !paused; update(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(item);
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', update);
  update();
}
