// Accueil : le texte d'entrée s'écrit comme un terminal qui démarre (~10 s).
// Le texte complet est dans la page dès le départ (lecteurs d'écran) : ici, on n'anime qu'une
// copie visuelle posée exactement par-dessus, masquée aux lecteurs d'écran. Un clic, une touche ou
// un toucher affiche tout d'un coup ; le portail reste utilisable. Mouvement réduit : rien ne bouge.
const DURATION_MS = 10000;
const LINE_PAUSE = 4;     // poids d'une fin de ligne, en « caractères »
const BLANK_PAUSE = 8;    // poids d'une ligne vide

const boot = document.querySelector('#boot');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start() {
  const typed = boot.cloneNode(true);
  typed.removeAttribute('id');
  typed.classList.add('boot-typed');
  typed.setAttribute('aria-hidden', 'true');
  typed.querySelector('.cursor')?.remove();

  // Chaque ligne : ses nœuds texte, vidés, et le poids de la ligne dans la frise.
  const lines = [...typed.children].map((line) => {
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push({ node: walker.currentNode, text: walker.currentNode.data });
    for (const item of nodes) item.node.data = '';
    const length = nodes.reduce((sum, item) => sum + item.text.length, 0);
    return { line, nodes, length, weight: length ? length + LINE_PAUSE : BLANK_PAUSE, shown: 0 };
  });
  const total = lines.reduce((sum, item) => sum + item.weight, 0);

  const cursor = document.createElement('span');
  cursor.className = 'cursor';
  boot.classList.add('typing');
  boot.append(typed);

  let begin = 0;
  let frame = 0;
  let done = false;

  function show(item, count) {
    if (item.shown === count) return;
    item.shown = count;
    let left = count;
    for (const part of item.nodes) {
      const take = Math.min(left, part.text.length);
      part.node.data = part.text.slice(0, take);
      left -= take;
    }
  }

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    typed.remove();
    boot.classList.remove('typing');
    for (const type of ['pointerdown', 'keydown']) document.removeEventListener(type, finish, true);
  }

  function tick(now) {
    if (!begin) begin = now;
    let budget = ((now - begin) / DURATION_MS) * total;
    let current = null;
    for (const item of lines) {
      const count = Math.max(0, Math.min(item.length, Math.floor(budget)));
      show(item, count);
      if (!current && budget < item.weight) current = item;
      budget -= item.weight;
    }
    if (!current) { finish(); return; }
    current.line.append(cursor);
    frame = requestAnimationFrame(tick);
  }

  for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, finish, true);
  frame = requestAnimationFrame(tick);
}

// Quand le texte défile dans son cadre (paysage bas), le cadre devient atteignable au clavier.
const terminal = document.querySelector('#terminal');
function scrollable() {
  if (!terminal) return;
  if (terminal.scrollHeight > terminal.clientHeight + 1) terminal.setAttribute('tabindex', '0');
  else terminal.removeAttribute('tabindex');
}
window.addEventListener('resize', scrollable);
scrollable();

if (boot && !reduced) start();
