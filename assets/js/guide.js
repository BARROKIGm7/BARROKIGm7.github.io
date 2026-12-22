// Le Guide, façon terminal : « > GUIDE : … ». Réutilisable par toutes les pages :
//   const guide = mountGuide(section, { world, message, tour: [{ target, text }], help: { title, what, limits, legal } });
//   guide.say('…');
// - il se coupe et se réactive (choix gardé dans ce navigateur) ;
// - une courte visite à la première entrée dans chaque galaxie, passable, jamais rejouée seule ;
// - le bouton « ? » reste là même Guide coupé : ce que fait l'écran, ses limites, son cadre.
const OFF = 'wappity-guide';
const visitKey = (world) => `wappity-visite-${world}`;
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

export function mountGuide(host, { world, message, tour = [], help }) {
  let enabled = read(OFF) !== 'off';
  let current = message;
  let position = -1;      // étape de la visite, -1 hors visite
  let target = null;

  const text = element('span');
  const line = element('p', { className: 'guide-line' },
    element('strong', {}, element('span', { ariaHidden: 'true', textContent: '> ' }), 'GUIDE : '), text);
  line.setAttribute('aria-live', 'polite');
  const next = element('button', { type: 'button', className: 'link-button strong' });
  const skip = element('button', { type: 'button', className: 'link-button', textContent: 'Passer la visite' });
  const toggle = element('button', { type: 'button', className: 'link-button' });
  const question = element('button', { type: 'button', className: 'help-button', textContent: '?' });
  question.setAttribute('aria-label', 'Aide sur cet écran');

  const replay = element('button', { type: 'button', className: 'button', textContent: 'Revoir la visite' });
  const close = element('button', { type: 'button', className: 'button primary', textContent: 'Fermer' });
  const title = element('h2', { id: `aide-${world}`, textContent: help.title });
  const dialog = element('dialog', { className: 'glass help' }, title,
    element('h3', { textContent: 'Ce que ça fait' }), element('p', { textContent: help.what }),
    element('h3', { textContent: 'Les limites' }), element('p', { textContent: help.limits }),
    element('h3', { textContent: 'Le cadre' }), element('p', { textContent: help.legal }),
    element('div', { className: 'confirm-actions' }, ...(tour.length ? [replay] : []), close));
  dialog.setAttribute('aria-labelledby', title.id);

  function render() {
    const touring = position >= 0;
    target?.classList.remove('guide-target');
    target = touring ? document.querySelector(tour[position].target) : null;
    host.classList.toggle('touring', touring);
    line.hidden = !enabled;
    text.textContent = touring ? `(${position + 1}/${tour.length}) ${tour[position].text}` : current;
    next.hidden = skip.hidden = !touring;
    next.textContent = position === tour.length - 1 ? 'Terminer' : 'Suivant';
    toggle.hidden = touring;
    toggle.textContent = enabled ? 'Couper le Guide' : 'Activer le Guide';
    if (target) {
      target.classList.add('guide-target');
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (position > 0) target.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'instant' });
    }
  }
  function stop() {
    const focused = document.activeElement === next || document.activeElement === skip;
    position = -1;
    render();
    host.scrollIntoView({ block: 'nearest' });
    if (focused) toggle.focus();
  }

  next.addEventListener('click', () => {
    if (position === tour.length - 1) { stop(); return; }
    position += 1;
    render();
  });
  skip.addEventListener('click', stop);
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    write(OFF, enabled ? null : 'off');
    render();
  });
  question.addEventListener('click', () => dialog.showModal());
  close.addEventListener('click', () => dialog.close());
  replay.addEventListener('click', () => {
    dialog.close();
    enabled = true;
    position = 0;
    render();
    next.focus();
  });

  host.replaceChildren(line, element('div', { className: 'guide-actions' }, next, skip, toggle, question), dialog);
  // Stockage bloqué : pas de visite automatique, elle reviendrait à chaque page.
  if (enabled && tour.length && !read(visitKey(world)) && write(visitKey(world), 'vue')) position = 0;
  render();

  return {
    // Une réponse à une action de l'utilisateur : elle s'affiche même Guide coupé.
    say(words) {
      position = -1;
      current = words;
      render();
      line.hidden = false;
      host.scrollIntoView({ block: 'nearest' });
    },
  };
}
