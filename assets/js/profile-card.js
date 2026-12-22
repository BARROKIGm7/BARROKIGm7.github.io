// La carte du profil, en haut du hub et de Ma page : son menu, et la barre compacte qui reste calée en haut.
// Elle ne disparaît jamais au défilement : une fois en haut de l'écran, elle y reste, et la page qui monte
// recouvre peu à peu ses détails, jusqu'à ne laisser qu'une barre. Sa place reste réservée dans la page
// (.profile-slot) : rien ne saute. Le défilement seul la resserre ; aucune animation n'est nécessaire.
const BAR = 62;    // hauteur de la barre, bordures comprises (64 px au plus)
const GAP = 4;     // petit espace au-dessus

export function mountProfileCard() {
  const card = document.querySelector('.profile');
  const slot = card.parentElement;
  const root = document.documentElement;
  let full = 0;

  function place() {
    const top = parseFloat(getComputedStyle(document.body).paddingTop) + GAP;   // encoche comprise
    const stuck = card.classList.contains('stuck');
    if (!stuck) full = card.getBoundingClientRect().height;   // sans arrondi : rien ne saute d'un pixel
    // Carte plus haute que l'écran (téléphone couché) : elle attend d'y tenir, pour rester lisible en entier.
    const wait = Math.max(0, full - (window.innerHeight - top));
    const box = slot.getBoundingClientRect();
    const pin = box.top + wait < top;
    if (pin !== stuck) {
      slot.style.height = pin ? `${full}px` : '';
      card.classList.toggle('stuck', pin);
      root.classList.toggle('card-stuck', pin);
    }
    if (!pin) return;
    const narrow = window.innerWidth < 700;
    const left = narrow ? parseFloat(getComputedStyle(document.body).paddingLeft) + 8 : box.left;
    const sound = document.querySelector('.sound')?.getBoundingClientRect();   // toujours visible, en haut à droite
    const right = Math.min(narrow ? window.innerWidth - 8 : box.right, sound ? sound.left - 8 : Infinity);
    card.style.setProperty('--pin-top', `${top}px`);
    card.style.setProperty('--pin-left', `${left}px`);
    card.style.setProperty('--pin-width', `${right - left}px`);
    card.style.setProperty('--pin-height', `${Math.max(BAR, box.bottom - top)}px`);
  }
  // La taille de la carte a pu changer : on la remet dans la page, on mesure, on replace.
  function refresh() {
    card.classList.remove('stuck');
    root.classList.remove('card-stuck');
    slot.style.height = '';
    place();
  }
  window.addEventListener('scroll', place, { passive: true });
  window.addEventListener('resize', refresh);
  document.fonts?.ready.then(refresh);
  // Un lien des détails reçoit le focus au clavier alors qu'il est recouvert : on remonte à la carte entière.
  card.querySelector('.profile-more').addEventListener('focusin', () => {
    if (card.classList.contains('stuck')) slot.scrollIntoView({ block: 'start', behavior: 'instant' });
  });

  // --- Menu : un clic sur l'avatar ou le pseudo ---
  const opener = document.querySelector('#identity');
  const menu = document.querySelector('#identity-menu');
  function toggleMenu(open, { focus = false } = {}) {
    menu.hidden = !open;
    opener.setAttribute('aria-expanded', String(open));
    if (focus) (open ? menu.querySelector('a') : opener).focus({ preventScroll: true });
  }
  opener.addEventListener('click', () => toggleMenu(menu.hidden, { focus: menu.hidden }));
  menu.addEventListener('click', ({ target }) => { if (target.closest('a')) toggleMenu(false); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !menu.hidden) toggleMenu(false, { focus: true }); });
  document.addEventListener('pointerdown', ({ target }) => { if (!menu.hidden && !menu.contains(target) && !opener.contains(target)) toggleMenu(false); });
  menu.addEventListener('focusout', ({ relatedTarget }) => {
    if (relatedTarget && !menu.contains(relatedTarget) && relatedTarget !== opener) toggleMenu(false);
  });

  refresh();
  return { refresh };
}
