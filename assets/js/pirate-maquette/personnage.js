// Personnages : pièces libres (Jonna, CC0) recolorées par CSS, accessoires dessinés par WAPPπY. Aucune image.
import { PARTS } from '../../vendor/dicebear-jonna/jonna.js';
import { ME, TITLES } from './data.js';
import { backHead, box, button, demo, guide, h, help, s, say, todo } from './ui.js';

// Accessoires et décors : les nôtres.
const p = (d, a = {}) => ['path', { d, fill: 'none', stroke: '$ink', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...a }];
export const OURS = {
  orbite: { name: 'Orbite', level: 0, front: [p('M14 96c30 26 140 22 172-14', { stroke: '$glow', 'stroke-width': 4 }), ['circle', { cx: 178, cy: 88, r: 8, fill: '$glow', stroke: '$ink', 'stroke-width': 3 }]], back: [p('M14 96C2 74 60 52 104 50s96 8 82 32', { stroke: '$glow', 'stroke-width': 4, opacity: 0.45 })] },
  bandeau: { name: 'Cache-œil de la Vigie', level: 1, front: [p('M54 62l92 34', { 'stroke-width': 4 }), p('M96 78c10-3 22 0 24 8s-6 16-13 15-13-13-11-23z', { fill: '$ink' }), ['circle', { cx: 108, cy: 88, r: 3, fill: '$glow' }]] },
  'longue-vue': { name: 'Longue-vue', level: 3, front: [['g', { transform: 'rotate(-14 60 88)' }, [['rect', { x: -6, y: 80, width: 34, height: 22, rx: 4, fill: '$glow', stroke: '$ink', 'stroke-width': 3 }], ['rect', { x: 26, y: 83, width: 30, height: 16, fill: '#8a5a1e', stroke: '$ink', 'stroke-width': 3 }], ['rect', { x: 54, y: 81, width: 26, height: 20, rx: 4, fill: '$glow', stroke: '$ink', 'stroke-width': 3 }]]]] },
  tricorne: { name: 'Tricorne du Néant', level: 5, front: [p('M34 62c10-34 34-48 62-48s56 14 68 46c-30-12-98-14-130 2z', { fill: '#101a2e' }), p('M42 56c32-13 86-12 114 0', { stroke: '$glow' }), p('M99 24l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z', { fill: '$glow', 'stroke-width': 0 })] },
  comete: { name: 'Comète d’épaule', level: 8, front: [p('M158 150c14-10 24-26 28-44', { stroke: '$glow', 'stroke-width': 5, opacity: 0.6 }), ['circle', { cx: 154, cy: 154, r: 11, fill: '$glow', stroke: '$ink', 'stroke-width': 3 }]] },
};
// Couleurs : la palette galactique pour la tenue, des teintes naturelles et galactiques pour le reste.
export const COLORS = {
  skin: ['#7d4a38', '#a0643e', '#cd884b', '#f2ba8f', '#fccca6', '#7fc8b8'], hair: ['#241d22', '#4a2c1f', '#9b3025', '#aab3c7', '#7e5bd2', '#39c5a0'],
  clothes: ['#1f6b4a', '#2b3f7a', '#5a3b8f', '#8f2f45', '#d9a441', '#dfe9e4'], glow: ['#39ff88', '#ffd36b', '#4da3ff', '#ff7ad9'],
};
const WORDS = { skin: ['brun', 'cuivre', 'ambre', 'sable', 'clair', 'jade'], hair: ['nuit', 'châtain', 'braise', 'argent', 'violet', 'aurore'], clothes: ['forêt', 'abysse', 'nébuleuse', 'grenat', 'or', 'brume'], glow: ['vert', 'or', 'bleu', 'rose'] };
const NAMES = {
  hair: ['Cheveux ou coiffe', { afro: 'Nébuleuse', boxBraids: 'Tresses', buzz: 'Ras', coiledKnots: 'Nœuds', cornrows: 'Sillons', curly: 'Boucles', headscarf: 'Voile', headwrap: 'Étoffe nouée', locs: 'Locs', long: 'Longs', ponytail: 'Queue de comète', quiff: 'Vague', turban: 'Turban', wavy: 'Ondes' }],
  clothes: ['Tenue', { hoodie: 'Capuche de veille', kurta: 'Tunique', vee: 'Marinière', workVest: 'Gilet de pont', turtleneck: 'Col de brume', scarf: 'Écharpe', blazer: 'Veste de bord' }],
  bust: ['Silhouette', { slim: 'Fine', medium: 'Moyenne', broad: 'Large' }], head: ['Visage', { round: 'Rond', slim: 'Fin', square: 'Carré', full: 'Plein' }],
  extra: ['Détail', { '': 'Aucun', square: 'Lunettes', hearingAid: 'Appareil auditif', beard: 'Barbe', freckles: 'Taches de rousseur', vitiligo: 'Vitiligo' }],
};
// Poses : seuls les yeux, les sourcils et la bouche changent. L'accessoire reste.
export const POSES = { repos: ['Au repos', 'tapered', 'smile', 'soft'], content: ['Content', 'happy', 'laugh', 'raised'], recherche: ['En recherche', 'aside', 'content', 'raised'], absent: ['Absent', 'asleep', 'flat', 'flat'] };

export const LOOKS = {
  toi: { bust: 'medium', head: 'round', hair: 'locs', clothes: 'workVest', extra: '', own: 'orbite', skin: 1, hair_: 0, clothes_: 1, glow: 0 },
  lyra: { bust: 'slim', head: 'slim', hair: 'headwrap', clothes: 'kurta', extra: '', own: 'comete', skin: 0, hair_: 4, clothes_: 2, glow: 1 },
  altair: { bust: 'medium', head: 'square', hair: 'quiff', clothes: 'hoodie', extra: 'square', own: 'longue-vue', skin: 3, hair_: 1, clothes_: 0, glow: 1 },
  nova: { bust: 'slim', head: 'round', hair: 'ponytail', clothes: 'vee', extra: 'freckles', own: 'bandeau', skin: 4, hair_: 2, clothes_: 3, glow: 3 },
  orion: { bust: 'broad', head: 'full', hair: 'turban', clothes: 'blazer', extra: 'beard', own: '', skin: 2, hair_: 0, clothes_: 1, glow: 2 },
  cassio: { bust: 'medium', head: 'slim', hair: 'cornrows', clothes: 'turtleneck', extra: '', own: '', skin: 0, hair_: 0, clothes_: 4, glow: 0 },
  rigel: { bust: 'broad', head: 'square', hair: 'buzz', clothes: 'scarf', extra: 'hearingAid', own: 'tricorne', skin: 5, hair_: 3, clothes_: 2, glow: 1 },
  mira: { bust: 'slim', head: 'round', hair: 'headscarf', clothes: 'vee', extra: '', own: '', skin: 2, hair_: 5, clothes_: 0, glow: 2 },
};

let serial = 0;
const paint = (value) => (typeof value === 'string' && value[0] === '$' ? `var(--pp-${value.slice(1)}, currentColor)` : value);
export function character(who, pose = 'repos', look = LOOKS[who] ?? LOOKS.toi) {
  const id = `pp${serial += 1}`;
  const [, eyes, mouth, eyebrows] = POSES[pose];
  const chosen = { bust: look.bust, head: look.head, hair: look.hair, clothes: look.clothes, eyes, mouth, eyebrows, nose: 'soft',
    glasses: look.extra === 'square' ? 'square' : null, hearingAid: look.extra === 'hearingAid' ? 'behindEar' : null, facialHair: look.extra === 'beard' ? 'full' : null, details: ['freckles', 'vitiligo'].includes(look.extra) ? look.extra : null };
  const build = ([tag, attributes, children = []]) => {
    if (tag[0] === '@') { const part = PARTS[tag.slice(1)]?.[chosen[tag.slice(1)]]; return part ? s('g', attributes ? { transform: attributes } : {}, ...part.map(build)) : ''; }
    const own = Object.fromEntries(Object.entries(attributes).map(([k, v]) => [k, k === 'id' ? `${id}${v}` : k === 'clip-path' ? v.replace('#', `#${id}`) : paint(v)]));
    return s(tag, own, ...children.map(build));
  };
  const extra = OURS[look.own];
  const node = s('svg', { viewBox: '0 0 200 200', class: `pp ${pose}`, 'aria-hidden': 'true', fill: 'none' }, ...(extra?.back ?? []).map(build), build(['@bust', '']), build(['@hair', '']), ...(extra?.front ?? []).map(build));
  const set = (name, value) => node.style.setProperty(`--pp-${name}`, value);
  set('ink', '#0a120e'); set('skin', COLORS.skin[look.skin]); set('hair', COLORS.hair[look.hair_]); set('headwear', COLORS.hair[look.hair_]); set('clothes', COLORS.clothes[look.clothes_]);
  set('glow', COLORS.glow[look.glow]); set('accent', COLORS.glow[look.glow]); set('glasses', '#0a120e'); set('hearingAid', COLORS.glow[look.glow]);
  return node;
}
export const bubble = (who, pose = 'repos') => h('span', { className: 'pp-face' }, character(who, pose));

let draft = { ...LOOKS.toi };
let pose = 'repos';
export function characterScreen() {
  const stage = h('div', { className: 'pp-stage' });
  const poses = h('div', { className: 'px-tags' });
  const draw = () => { stage.replaceChildren(character('toi', pose, draft)); stage.setAttribute('aria-label', `Ton personnage, ${POSES[pose][0].toLowerCase()}`); };
  stage.setAttribute('role', 'img');
  const choice = (label, items, current, pick) => h('fieldset', { className: 'pp-pick' }, h('legend', {}, label), h('div', { className: 'px-tags' }, items.map(([id, text, extra = {}]) => h('button', { type: 'button', className: 'px-chip', 'aria-pressed': String(current() === id), disabled: extra.locked ?? false, onclick: (event) => {
    pick(id); event.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget))); draw(); } }, extra.color && h('i', { className: 'pp-dot', style: `background: ${extra.color}` }), text))));
  const parts = Object.entries(NAMES).map(([key, [label, names]]) => choice(label, Object.entries(names), () => draft[key], (id) => { draft[key] = id; }));
  const dots = (key, label, field) => choice(label, WORDS[key].map((word, i) => [i, word, { color: COLORS[key][i] }]), () => draft[field], (id) => { draft[field] = id; });
  const own = choice('Accessoire de pirate', [['', 'Aucun'], ...Object.entries(OURS).map(([id, o]) => [id, o.level > ME.level ? `${o.name} · niveau ${o.level} ${TITLES[o.level]}` : o.name, { locked: o.level > ME.level }])], () => draft.own, (id) => { draft.own = id; });
  poses.append(...Object.entries(POSES).map(([id, [name]]) => h('button', { type: 'button', className: 'px-chip', 'aria-pressed': String(id === pose), onclick: (event) => { pose = id; poses.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget))); draw(); } }, name)));
  draw();
  const people = Object.keys(LOOKS).filter((id) => id !== 'toi').map((id, i) => h('li', {}, bubble(id, Object.keys(POSES)[i % 4]), h('span', {}, `demo_${id}`)));
  return [backHead('personnage', 'Ton personnage', help('Composer le personnage qui te représente dans les salons, sur Ma page, dans Pirates et sur la carte.', 'Une pièce verrouillée s’ouvre avec un niveau. Aucune ne s’achète.', 'Un personnage n’est pas une photo : rien n’est lu sur ton visage.')),
    guide('choisis une pièce : le dessin change tout de suite. Rien n’est obligatoire.'),
    h('div', { className: 'px-two' }, h('section', { className: 'px-box' }, h('h2', {}, 'Aperçu', demo('P2')), stage, poses,
      h('div', { className: 'px-actions' }, button('Garder ce personnage', () => { LOOKS.toi = { ...draft }; say('Personnage gardé (démo).'); }, 'primary'), button('Ne pas avoir de personnage', () => say('Ta photo ou ton initiale sera affichée. Personne ne sait que tu as refusé.')))),
    h('section', { className: 'px-box' }, h('h2', {}, 'Les pièces', demo('P2')), ...parts, own)),
    box('Les couleurs', [demo('P2')], dots('skin', 'Peau', 'skin'), dots('hair', 'Cheveux ou coiffe', 'hair_'), dots('clothes', 'Tenue', 'clothes_'), dots('glow', 'Lueur', 'glow'), h('p', { className: 'px-sub' }, 'Les couleurs sont des réglages : aucune nouvelle image n’est chargée.')),
    box('Les autres pirates', [demo('P2')], h('ul', { className: 'pp-people', role: 'list' }, people)),
    h('p', { className: 'px-box px-sub' }, 'Pièces de base : « Jonna », de DiceBear, licence CC0. Accessoires, couleurs et noms : WAPPπY. ', todo('style à valider par Eykem'))];
}
