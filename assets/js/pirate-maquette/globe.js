// La carte des amis : des zones entières, jamais un point. Dessin SVG léger, sans bibliothèque.
import { WORLD } from '../../vendor/natural-earth/world.js';
import { bubble } from './personnage.js';
import { backHead, box, button, demo, guide, h, help, s, say, todo } from './ui.js';

const me = { on: false, city: false, hidden: false };
// Ce que la base rendrait : des amis qui ont dit oui eux aussi, et une zone. Jamais de coordonnées.
const ZONES = [{ zone: 'BF', who: [['lyra', 'même ville'], ['altair', 'même pays']] }, { zone: 'CH', who: [['nova', 'autre pays']] }];

function map() {
  const active = me.on && !me.hidden;
  const busy = new Set(active ? ZONES.map((z) => z.zone) : []);
  return s('svg', { viewBox: '0 0 948 440', class: 'gl-map', role: 'img', 'aria-label': active ? `Carte par pays. Pays allumés : ${[...busy].map((z) => WORLD[z][0]).join(', ')}.` : 'Carte par pays. Aucun pays allumé.' },
    ...Object.entries(WORLD).map(([code, [, d]]) => s('path', { d, class: busy.has(code) ? 'on' : '' })));
}
export function globe() {
  const area = h('div', { className: 'px-panel' });
  const draw = () => {
    const live = me.on && !me.hidden;
    const check = (key, text, off = false) => h('label', { className: 'px-check' }, h('input', { type: 'checkbox', checked: me[key], disabled: off, onchange: (event) => { me[key] = event.target.checked; draw(); area.querySelector('.px-guide')?.focus?.(); } }), h('span', {}, text));
    area.replaceChildren(
      h('p', { className: 'px-guide', role: 'status' }, h('strong', {}, live ? 'Tu es sur la carte. ' : 'Tu n’es pas sur la carte. '), live ? `3 amis peuvent voir : ${me.city ? 'Ouagadougou, Burkina Faso' : 'Burkina Faso'}. Personne d’autre.` : 'Personne ne voit ta zone, et tu ne vois pas celle des autres.'),
      h('section', { className: 'px-box' }, h('h2', {}, 'Où sont mes amis', demo('P3')), map(),
        live ? h('ul', { className: 'gl-zones', role: 'list' }, ZONES.map((z) => h('li', {}, h('h3', {}, WORLD[z.zone][0]), h('ul', { role: 'list' }, z.who.map(([id, near]) => h('li', {}, bubble(id), h('span', {}, `demo_${id}`), h('span', { className: 'px-dim' }, near === 'même ville' && !me.city ? 'même pays' : near))))))) : h('p', { className: 'px-empty' }, me.hidden ? 'Mode invisible.' : 'Active la carte pour voir les amis qui l’ont activée aussi.'),
        h('div', { className: 'px-actions' }, live || me.hidden ? button(me.hidden ? 'Revenir sur la carte' : 'Devenir invisible', () => { me.hidden = !me.hidden; draw(); say(me.hidden ? 'Tu as quitté la carte. Personne n’est prévenu.' : 'Tu es de nouveau sur la carte.'); }, 'primary') : button('Activer la carte', () => { me.on = true; draw(); }, 'primary'))),
      box('Ce que je partage', [demo('P3')], check('on', 'Montrer mon pays à mes amis qui montrent aussi le leur'), check('city', 'Ajouter ma ville, choisie dans une liste', !me.on), h('p', { className: 'px-sub' }, 'Jamais de position GPS, de rue ni de point. La ville s’écrit en toutes lettres : elle n’est pas placée sur la carte.'), h('p', { className: 'px-sub' }, 'L’admin n’a pas cette carte. ', todo('réciprocité à valider par Eykem'))));
  };
  draw();
  return [backHead('globe', 'La carte', help('Voir dans quels pays sont tes amis.', 'Une zone est un pays entier. Un très petit pays peut manquer sur le dessin : il reste dans la liste.', 'Coupée par défaut. Il faut l’accord des deux amis.')), area,
    h('p', { className: 'px-box px-sub' }, 'Contours : Natural Earth, domaine public. Les frontières suivent leur choix et ne sont pas une prise de position de WAPPπY.')];
}
