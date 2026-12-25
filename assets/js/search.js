// Recherche partout : Ctrl + K, « / », ou « Rechercher » dans le menu de l'avatar. Pirates visibles et pages du site.
// Rien n'est journalisé ni gardé : le mot cherché part à la base, qui rend des pirates, et c'est tout.
import { element, listPirates, pirateError, pirateRow } from './pirate-list.js';

const PAGES = [['Le hub', '/hub.html', 'accueil profil niveau root'], ['Ma page', '/ma-page.html', 'profil bio photo historique'], ['Modifier mon profil', '/ma-page.html#modifier', 'pseudo personnage photo bio'],
  ['Pirates', '/pirates.html', 'membres liste'], ['Galaxies', '/hub.html#galaxies', 'wake up machine labyrinthe'], ['Règles d’utilisation', '/regles.html', 'sanctions contact'], ['Confidentialité', '/confidentialite.html', 'donnees adresse ip']];
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
export const findPages = (query) => PAGES.filter(([name, , words]) => plain(query).split(/\s+/).every((word) => plain(`${name} ${words}`).includes(word)));

let mounted = null;
export function mountSearch() {
  if (mounted) return mounted;
  const input = element('input', { type: 'search', id: 'search-all', maxLength: 40, autocomplete: 'off' });
  const status = element('p', { className: 'hint' });
  status.setAttribute('role', 'status');
  const results = element('div', { className: 'search-results' });
  const close = element('button', { type: 'button', className: 'button', textContent: 'Fermer' });
  const dialog = element('dialog', { className: 'glass help search' }, element('h2', { id: 'search-title', textContent: 'Recherche' }),
    element('div', { className: 'field' }, element('label', { htmlFor: 'search-all', textContent: 'Un pirate ou une page' }), input), status, results, element('div', { className: 'confirm-actions' }, close));
  dialog.setAttribute('aria-labelledby', 'search-title');
  document.body.append(dialog);
  // Le navigateur garde un instant le focus dans la fenêtre fermée : « / » y serait pris pour du texte.
  const shut = () => { document.activeElement?.blur(); dialog.close(); };

  const group = (title, rows) => (rows.length ? [element('h3', { textContent: title }), element('ul', { className: 'pirates' }, ...rows.map((row) => element('li', {}, row)))] : []);
  let turn = 0;
  let wait = 0;
  async function draw() {
    const mine = ++turn;
    const query = input.value.trim();
    if (query.length < 2) { status.textContent = 'Écris au moins 2 caractères. Les fautes de frappe sont acceptées.'; results.replaceChildren(); return; }
    const pages = findPages(query).map(([name, href]) => element('a', { className: 'pirate-row', href, textContent: name }));
    let pirates = [];
    let problem = '';
    status.textContent = 'Recherche…';
    try { pirates = (await listPirates({ search: query })).map(pirateRow); } catch (error) { problem = ` ${pirateError(error)}`; }
    if (mine !== turn) return;
    const total = pages.length + pirates.length;
    status.textContent = (total ? `${total} résultat${total > 1 ? 's' : ''}.` : problem ? '' : 'Aucun résultat. Essaie un mot plus court.') + problem;
    results.replaceChildren(...group('Pirates', pirates), ...group('Pages', pages));
  }
  input.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(draw, 200); });
  close.addEventListener('click', () => shut());
  results.addEventListener('click', ({ target }) => { if (target.closest('a')) shut(); });   // une ancre de la même page
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.preventDefault(); shut(); return; }   // sinon le premier Échap ne fait que vider le champ
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    const rows = [...results.querySelectorAll('a')];
    const now = rows.indexOf(document.activeElement);
    if (event.key === 'Enter') { if (document.activeElement === input && rows[0]) { event.preventDefault(); rows[0].click(); } return; }
    if (now < 0 && document.activeElement !== input) return;
    event.preventDefault();
    const next = now + (event.key === 'ArrowDown' ? 1 : -1);
    (next < 0 ? input : rows[Math.min(next, rows.length - 1)] ?? input).focus();
  });
  mounted = () => { if (document.querySelector('dialog[open]')) return; input.value = ''; draw(); dialog.showModal(); input.focus(); };
  document.addEventListener('keydown', (event) => {
    const quick = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k';
    const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest?.('input, textarea, select, [contenteditable]');
    if (!quick && !slash) return;
    event.preventDefault();
    mounted();
  });
  const menu = document.querySelector('#identity-menu');
  if (menu) {
    const open = element('button', { type: 'button', id: 'menu-search', textContent: 'Rechercher' });
    open.addEventListener('click', () => { document.querySelector('#identity').click(); mounted(); });
    menu.querySelector('li:last-child').before(element('li', {}, open));
  }
  return mounted;
}
