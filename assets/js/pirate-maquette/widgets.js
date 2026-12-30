// Le hub composé par le membre : cartes à ranger, à retirer, et chacune se charge seule. Et les deux tâches.
import { FRIENDS, ME, MISSIONS, ROOT, TITLES, byButin, byId, stepOf } from './data.js';
import { bubble } from './personnage.js';
import { backHead, box, button, coin, demo, guide, h, help, link, say, todo } from './ui.js';

const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const step = ROOT[stepOf(ME.level)];
const online = FRIENDS.filter((f) => byId(f.id).online);
const CARDS = {
  root: ['Ma progression', () => [h('p', { className: 'px-word' }, step.word), h('p', {}, `${ME.trials} épreuves sur 7 · niveau ${ME.level} ${TITLES[ME.level]}`), h('a', { className: 'button', href: '#root' }, 'Continuer')]],
  epreuve: ['L’épreuve du jour', () => [h('p', {}, h('b', {}, MISSIONS[0].name)), h('p', { className: 'px-sub' }, `${MISSIONS[0].xp} XP`), h('a', { className: 'button', href: '#missions' }, 'Ouvrir')]],
  amis: ['Amis en ligne', () => [h('ul', { className: 'pp-people', role: 'list' }, online.map((f) => h('li', {}, bubble(f.id, 'content'), h('span', {}, byId(f.id).name))))]],
  salon: ['Dernier salon', () => [h('p', {}, h('b', {}, 'La grande place')), h('p', { className: 'px-sub' }, '2 nouveaux messages'), h('a', { className: 'button', href: '#salons' }, 'Y aller')]],
  butin: ['Mon dernier butin', () => { throw new Error('panne simulée'); }],
  echos: ['Échos récents', () => [h('p', {}, '« Vérifie la source. »'), h('p', { className: 'px-sub' }, 'partie WAPPπY')]],
};
let order = Object.keys(CARDS);
let repaired = false;

function card(id, redraw) {
  const [title, fill] = CARDS[id];
  const body = h('div', { className: 'wg-body', 'aria-busy': 'true' }, h('span', { className: 'wg-shape' }), h('span', { className: 'wg-shape short' }));
  const load = async () => {
    await wait(120 * (order.indexOf(id) + 1));
    body.setAttribute('aria-busy', 'false');
    try { body.replaceChildren(...(id === 'butin' && repaired ? [link('butin', { butin: 'boussole' }, { className: 'px-row' }, coin(byButin('boussole')), h('b', {}, byButin('boussole').name))] : fill())); }
    catch { body.replaceChildren(h('p', { className: 'px-error' }, 'Cette carte n’a pas pu se charger. Le reste du hub marche.'), button('Réessayer', () => { repaired = true; load(); })); }
  };
  load();
  const move = (by) => () => { const i = order.indexOf(id); [order[i], order[i + by]] = [order[i + by], order[i]]; redraw(id, by < 0 ? 'avant' : 'après'); };
  const at = order.indexOf(id);
  return h('li', { className: 'px-box wg', 'data-card': id }, h('h2', {}, title), body, h('div', { className: 'px-tags' }, h('button', { type: 'button', className: 'px-chip', disabled: at === 0, 'aria-label': `Avancer la carte ${title}`, onclick: move(-1) }, '←'), h('button', { type: 'button', className: 'px-chip', disabled: at === order.length - 1, 'aria-label': `Reculer la carte ${title}`, onclick: move(1) }, '→'),
    h('button', { type: 'button', className: 'px-chip', 'aria-label': `Retirer la carte ${title}`, onclick: () => { order = order.filter((x) => x !== id); redraw(); say(`« ${title} » est retirée. Tu peux la remettre plus bas.`); } }, 'Retirer')));
}
const task = (when, name, done, of, xp) => box(when, [demo('P5')], h('p', {}, h('b', {}, name)), h('div', { className: 'px-meter', role: 'progressbar', 'aria-label': name, 'aria-valuemin': '0', 'aria-valuemax': String(of), 'aria-valuenow': String(done) }, h('i', { style: `width: ${(done / of) * 100}%` })), h('p', { className: 'px-sub' }, `${done} sur ${of}, compté par la base · ${xp}`));

export function widgets() {
  const grid = h('ul', { className: 'wg-grid', role: 'list' });
  const back = h('div', { className: 'px-tags' });
  const draw = (moved) => {
    grid.replaceChildren(...order.map((id) => card(id, draw)));
    const gone = Object.keys(CARDS).filter((id) => !order.includes(id));
    back.replaceChildren(...(gone.length ? gone.map((id) => h('button', { type: 'button', className: 'px-chip', onclick: () => { order.push(id); draw(id); } }, `Remettre : ${CARDS[id][0]}`)) : [h('span', {}, 'Toutes les cartes sont affichées.')]));
    if (moved) grid.querySelector(`[data-card=${moved}] button:not([disabled])`)?.focus();
  };
  draw();
  const duties = h('div', { className: 'px-two' }, task('La tâche du jour', 'Lire un Décodage en entier', 0, 1, '10 XP pour la première vraie action du jour'), task('La tâche de la semaine', 'Trouver la source de trois images', 1, 3, 'XP de la mission, une seule fois'));
  return [backHead('mon-hub', 'Mon hub', help('Ranger les cartes de ton hub, et voir tes deux tâches.', 'L’ordre est gardé dans ce navigateur. Une carte en panne ne bloque pas les autres.', 'Aucune série à tenir, aucun compte à rebours, aucune relance.')),
    guide('déplace une carte avec ses flèches, ou retire-la.'), duties, h('label', { className: 'px-check px-box' }, h('input', { type: 'checkbox', checked: true, onchange: (event) => { duties.hidden = !event.target.checked; } }), h('span', {}, 'Afficher les tâches. Une tâche non faite disparaît sans rien enlever.')),
    grid, h('section', { className: 'px-box' }, h('h2', {}, 'Cartes retirées', demo('P2')), back, todo('liste des cartes à valider par Eykem'))];
}
