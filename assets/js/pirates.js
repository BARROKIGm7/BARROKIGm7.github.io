// Pirates : les membres qui ont choisi d'apparaître, par ordre alphabétique, avec une recherche tolérante.
import { requireAccount } from './guard.js';
import { mountGuide } from './guide.js';
import { mountSearch } from './search.js';
import { PAGE, element, listPirates, pirateError, pirateRow } from './pirate-list.js';
import { clearState, showError, showLoading } from './ui.js';
import './fond.js';

const $ = (id) => document.getElementById(id);
const me = await requireAccount({ route: 'hub' });
const openSearch = mountSearch();
$('open-search').addEventListener('click', openSearch);

let last = null;      // dernier pseudo affiché, pour la suite
let turn = 0;         // une réponse en retard ne remplace jamais une plus récente
async function load({ more = false } = {}) {
  const search = $('filter').value.trim();
  const mine = ++turn;
  $('more').hidden = true;
  if (!more) { $('count').textContent = ''; showLoading($('status')); }
  try {
    const rows = await listPirates({ search, after: more ? last : null });
    if (mine !== turn) return;
    clearState($('status'));
    const items = rows.map((pirate) => element('li', {}, pirateRow(pirate)));
    if (more) { $('pirates').append(...items); items[0]?.querySelector('a').focus(); } else $('pirates').replaceChildren(...items);
    last = rows.at(-1)?.username ?? last;
    $('more').hidden = Boolean(search) || rows.length < PAGE;
    const total = $('pirates').children.length;
    $('count').textContent = total ? `${total} pirate${total > 1 ? 's' : ''} affiché${total > 1 ? 's' : ''}.`
      : search ? 'Personne avec ce pseudo. Essaie un mot plus court.' : 'Personne ne se montre encore. Tu peux être le premier, depuis Ma page.';
  } catch (error) {
    if (mine !== turn) return;
    if (!more) $('pirates').replaceChildren(); else $('more').hidden = false;
    showError($('status'), pirateError(error));
  }
}
let wait = 0;
$('filter').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(load, 250); });
$('more').addEventListener('click', () => load({ more: true }));

mountGuide($('guide'), {
  world: 'pirates',
  message: me.listed ? 'tu apparais dans cette liste. Tu peux te cacher à tout moment, dans Ma page.' : 'tu es caché. Pour apparaître ici, coche la case dans Ma page.',
  help: {
    title: 'Pirates',
    what: 'La liste des membres qui ont choisi d’apparaître. Touche un pirate pour ouvrir sa page. La recherche accepte les fautes de frappe. Au clavier : « / » ou Ctrl + K.',
    limits: 'Un membre caché n’apparaît nulle part. « Vérifié » ne contrôle pas l’identité de la personne.',
    legal: 'Respecte les personnes : pas de copie de profils, pas de harcèlement. Une photo qui pose problème se signale depuis la page du pirate.',
  },
});
await load();
