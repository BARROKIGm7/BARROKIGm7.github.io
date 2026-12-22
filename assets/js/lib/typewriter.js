// Écriture façon terminal, partagée par l'accueil (boot.js) et le hub (hub.js).
// Le texte réel reste dans la page (lecteurs d'écran) ; on n'anime qu'une copie visuelle posée
// exactement par-dessus (`host` doit être en position relative), masquée aux lecteurs d'écran.
// Un clic, une touche ou un toucher affiche tout d'un coup. Rend une promesse résolue à la fin.

export function typeOver(target, { host = target, duration = 10000, linePause = 4, blankPause = 8 } = {}) {
  return new Promise((resolve) => {
    const typed = target.cloneNode(true);
    typed.removeAttribute('id');
    typed.classList.add('typed-copy');
    typed.setAttribute('aria-hidden', 'true');
    typed.querySelectorAll('.cursor, [id]').forEach((node) => (node.classList.contains('cursor') ? node.remove() : node.removeAttribute('id')));

    // Chaque ligne : ses nœuds texte, vidés, et son poids dans la frise.
    const lines = [...typed.children].map((line) => {
      const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push({ node: walker.currentNode, text: walker.currentNode.data });
      for (const item of nodes) item.node.data = '';
      const length = nodes.reduce((sum, item) => sum + item.text.length, 0);
      return { line, nodes, length, weight: length ? length + linePause : blankPause, shown: 0 };
    });
    const total = lines.reduce((sum, item) => sum + item.weight, 0) || 1;

    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    target.classList.add('is-typing');
    host.append(typed);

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
      target.classList.remove('is-typing');
      for (const type of ['pointerdown', 'keydown']) document.removeEventListener(type, finish, true);
      resolve();
    }

    function tick(now) {
      if (!begin) begin = now;
      let budget = ((now - begin) / duration) * total;
      let current = null;
      for (const item of lines) {
        show(item, Math.max(0, Math.min(item.length, Math.floor(budget))));
        if (!current && budget < item.weight) current = item;
        budget -= item.weight;
      }
      if (!current) { finish(); return; }
      current.line.append(cursor);
      frame = requestAnimationFrame(tick);
    }

    for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, finish, true);
    frame = requestAnimationFrame(tick);
  });
}
