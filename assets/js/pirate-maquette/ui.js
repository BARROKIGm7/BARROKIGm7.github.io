// Composants partagés par tous les écrans de la maquette. Aucun HTML brut : tout passe par h().
import { h, s } from '../admin/charts.js';
import { PHASES, byButin, byId, cote, levelName, variation } from './data.js';
import { ago, change, compact } from './lib.js';
import { butinImage } from './art.js';

export { h, s };
export const $ = (id) => document.getElementById(id);
export const state = { pirate: 'lyra', butin: 'boussole', friend: 'lyra', period: 1, right: false, guide: true };

export function icon(name) {
  return s('svg', { class: 'px-icon', 'aria-hidden': 'true' }, s('use', { href: `#i-${name}` }));
}
export const demo = (phase) => h('span', { className: 'demo', title: `Données inventées. Phase ${phase} : ${PHASES[phase]}` }, `DÉMO · ${phase}`);
export const todo = (text = 'à valider par Eykem') => h('span', { className: 'todo' }, text);
export const sr = (text) => h('span', { className: 'sr-only' }, text);
export const go = (screen, values = {}) => { Object.assign(state, values); window.location.hash = screen; };
export const link = (screen, values, properties, ...children) =>
  h('a', { href: `#${screen}`, ...properties, onclick: () => { Object.assign(state, values); if (window.location.hash === `#${screen}`) window.dispatchEvent(new Event('hashchange')); } }, ...children);
export function say(text) { $('toast').textContent = text; clearTimeout(say.timer); say.timer = setTimeout(() => { $('toast').textContent = ''; }, 5000); }

// Vérifié : hexagone. Certifié : étoile à huit pointes. La forme compte autant que la couleur.
export function badge(kind) {
  if (!kind) return null;
  const shape = kind === 'certifie' ? 'M12 1l3 3.6 4.700-.6.500 4.700L24 12l-3.800 3.300-.5 4.700-4.700-.6L12 23l-3-3.600-4.700.600-.5-4.700L0 12l3.800-3.300.5-4.700 4.700.6z' : 'M12 1.800l8.800 5.100v10.200L12 22.200l-8.800-5.100V6.900z';
  return h('span', { className: `px-badge ${kind}` }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: shape, fill: 'currentColor' }),
    s('path', { d: 'M7.600 12.300l3 3 5.800-6.200', fill: 'none', stroke: '#050806', 'stroke-width': '2.400', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })), sr(kind === 'certifie' ? 'Certifié' : 'Vérifié'));
}
export const face = (pirate, size = '', spot = null) => h('span', { className: `px-face ${size}` }, h('img', { src: pirate.avatar, alt: '', width: 96, height: 96 }), spot && h('span', { className: 'spot' }, icon(spot)));
export const coin = (butin, size = '') => h('img', { className: `px-coin ${size}`, src: butinImage(butin), alt: '', width: 48, height: 48 });
export const art = (butin) => h('img', { className: 'px-art', src: butinImage(butin), alt: `Image du butin ${butin.name}`, width: 400, height: 400 });
export const move = (butin, days = state.period) => { const { way, text, words } = change(variation(butin, days)); return h('span', { className: `px-change ${way}` }, h('span', { 'aria-hidden': 'true' }, text), sr(words)); };
export const points = (butin) => h('span', {}, compact(cote(butin)), h('span', { className: 'px-dim' }, ' pts'));

export function tools(...items) {
  return h('div', { className: 'px-tools' }, items.map(([name, label, action, text]) => h('button', { type: 'button', 'aria-label': label, title: label, onclick: action }, text ?? icon(name))));
}
export const section = (id, title, phase, more, ...children) => h('section', { className: 'px-sec', 'aria-labelledby': id },
  h('header', {}, h('h2', { id }, more ? h('a', { className: 'px-more', href: `#${more}` }, title, icon('chevron')) : title), demo(phase)), ...children);
export const guide = (text) => (state.guide ? h('p', { className: 'px-guide' }, h('strong', {}, '> GUIDE : '), text) : null);

export function tabs(label, items, render, start = 0) {
  const panel = h('div', { className: 'px-panel', role: 'tabpanel', tabindex: '-1' });
  const buttons = items.map((item, i) => { const [name, ic] = [item].flat(); return h('button', { type: 'button', role: 'tab', onclick: () => pick(i) }, ic && icon(ic), name); });
  function pick(i, focus = false) {
    buttons.forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
    panel.setAttribute('aria-label', buttons[i].textContent);
    panel.replaceChildren(...[render(i)].flat().filter(Boolean));
    if (focus) buttons[i].focus();
    const list = buttons[i].parentElement;
    if (list) list.scrollLeft = buttons[i].offsetLeft - 60;
  }
  const list = h('div', { className: 'px-tabs', role: 'tablist', 'aria-label': label, onkeydown: (event) => {
    const now = buttons.indexOf(document.activeElement);
    const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: buttons.length - 1 }[event.key];
    if (next === undefined || now < 0) return;
    event.preventDefault();
    pick((next + buttons.length) % buttons.length, true);
  } }, buttons);
  pick(start);
  return [list, panel];
}
export const box = (title, chips, ...children) => h('section', { className: 'px-box' }, h('h2', {}, title, ...chips), ...children);
export const reel = (kind, label, ...items) => h('div', { className: `px-reel ${kind}`, role: 'group', 'aria-label': label, tabindex: '0' }, ...items);

// Mini-carte : image, nom, badge, puis cote et variation sur une ligne.
export const mini = (b) => link('butin', { butin: b.id }, { className: 'px-card px-mini' }, coin(b),
  h('span', { className: 'px-lines' }, h('span', {}, h('b', { className: 'px-cut' }, b.name), badge(byId(b.creator).badge)), h('span', {}, points(b), move(b))));
export const butinRow = (b) => link('butin', { butin: b.id }, { className: 'px-row' }, coin(b),
  h('span', { className: 'px-lines' }, h('span', {}, h('b', { className: 'px-cut' }, b.name), h('span', { className: 'px-dim' }, b.symbol)), h('span', { className: 'px-dim' }, h('span', { className: 'px-cut' }, `par ${byId(b.creator).name}`), badge(byId(b.creator).badge))),
  h('span', { className: 'end' }, points(b), move(b)));
export const PILL = { red: 'pilule rouge', blue: 'pilule bleue' };
export const pirateRow = (p) => link('pirate', { pirate: p.id }, { className: 'px-row' }, face(p),
  h('span', { className: 'px-lines' }, h('span', {}, h('b', { className: 'px-cut' }, p.name), badge(p.badge)), h('span', { className: 'px-dim' }, levelName(p.level))),
  h('span', { className: 'end px-dim' }, h('span', {}, PILL[p.pill]), h('span', {}, `${compact(p.followers)} abonnés`)));
export const list = (label, items) => h('ul', { className: 'px-list', role: 'list', 'aria-label': label }, items.map((item) => h('li', {}, item)));
export const tall = (b) => link('butin', { butin: b.id }, { className: 'px-card px-tall' }, art(b), h('span', { className: 'px-rare' }, b.rarity),
  h('span', { className: 'px-lines' }, h('span', {}, h('b', { className: 'px-cut' }, b.name)), h('span', { className: 'px-dim' }, h('span', { className: 'px-cut' }, byId(b.creator).name), badge(byId(b.creator).badge)), h('span', {}, points(b), move(b))));

// Fenêtre : Échap ferme, le focus revient au bouton d'origine (comportement natif de <dialog>).
export function sheet(title, content, kind = '') {
  const box = $('dialog');
  if (box.open) box.close();
  box.className = `px-dialog ${kind}`;
  box.replaceChildren(h('header', {}, h('h2', { id: 'dialog-titre' }, title), h('button', { type: 'button', className: 'px-x', 'aria-label': 'Fermer', onclick: () => box.close() }, icon('fermer'))),
    h('div', { className: 'content' }, ...[content].flat().filter(Boolean)));
  box.showModal();
  return box;
}
export const help = (what, limits, frame) => ['aide', 'Aide sur cet écran', () => sheet('Aide', [h('h3', {}, 'Ce que ça fait'), h('p', {}, what), h('h3', {}, 'Les limites'), h('p', {}, limits), h('h3', {}, 'Le cadre'), h('p', {}, frame)])];
export const button = (text, onclick, kind = '') => h('button', { type: 'button', className: `button ${kind}`, onclick }, text);

// Signaler : un motif est toujours demandé, l'envoi est simulé.
export function report(what) {
  const reason = h('select', { id: 'signal-motif' }, ['Choisis un motif', 'Image d’une autre personne', 'Contenu haineux, sexuel ou illégal', 'Harcèlement', 'Se fait passer pour quelqu’un', 'Copie d’une œuvre'].map((t, i) => h('option', { value: i ? t : '' }, t)));
  const error = h('p', { className: 'px-error', role: 'alert' });
  sheet(`Signaler : ${what}`, [h('p', {}, 'Une personne regardera. Aucune sanction n’est automatique, et on ne dit pas qui a signalé.'),
    h('div', { className: 'px-field' }, h('label', { htmlFor: 'signal-motif' }, 'Motif'), reason), error,
    button('Envoyer le signalement', () => { if (!reason.value) { error.textContent = 'Choisis un motif.'; reason.focus(); return; } $('dialog').close(); say('Signalement noté (démo, rien n’est envoyé).'); }, 'primary')]);
}
export const backHead = (id, title, ...items) => h('div', { className: 'px-head' }, h('div', { className: 'px-back' },
  h('button', { type: 'button', className: 'px-round', 'aria-label': 'Retour', onclick: () => (window.history.length > 1 ? window.history.back() : go('accueil')) }, icon('retour')), h('h1', { id: `titre-${id}`, tabindex: '-1' }, title)), items.length ? tools(...items) : null);
export { ago, byButin };
