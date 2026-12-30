// Les quatre onglets de la barre du bas, la page d'un pirate, la recherche et le sélecteur.
import { FILES, fileGrid } from './fichiers.js';
import { BUTINS, COLLECTIONS, FEED, FRESH, INSTANTS, ME, MISSIONS, PIRATES, TOOLS, byButin, byId, cote, levelName, variation } from './data.js';
import { ago, change, compact, find, plain } from './lib.js';
import { butinImage } from './art.js';
import { $, PILL, art, badge, backHead, butinRow, button, coin, demo, face, go, guide, h, help, icon, link, list, mini, move, pirateRow, points, reel, report, say, section, sheet, sr, state, tabs, tall, todo, tools } from './ui.js';
import { openInstant } from './social.js';

const followed = new Set(['lyra']);
const hiddenPirates = new Set();
let feed = [...FEED];
let freshShown = false;
let stepHidden = false;

function menu() {
  const entry = (screen, name, ic, values = {}) => h('li', {}, h('a', { className: 'px-row', href: `#${screen}`, onclick: () => { Object.assign(state, values); $('dialog').close(); } }, icon(ic), h('b', {}, name)));
  sheet(ME.name, [h('ul', { className: 'px-list', role: 'list' }, entry('pirate', 'Ma page publique', 'pirates', { pirate: 'toi' }), entry('root', 'ROOT, le jeu', 'epreuve'), entry('evolution', 'Niveaux', 'tendance'), entry('amis', 'Amis et discussions', 'message'), entry('fichiers', 'Fichiers partagés', 'butin'), entry('publications', 'Publications', 'message'), entry('missions', 'Missions', 'epreuve'), entry('mes-donnees', 'Mes données', 'appareil'), entry('quiz', 'Quiz facultatifs', 'coeur'), entry('notifications', 'Notifications', 'cloche'), entry('sons', 'Sons et vibrations', 'activite'), entry('code-pirate', 'Le code du pirate', 'bouclier'), entry('regles-pirate', 'Règles et sanctions', 'bouclier')),
    h('p', { className: 'px-sub' }, 'Sur le vrai site, ce menu mène aussi au Hub, à Ma page, aux Galaxies et aux Règles.'),
    button(state.guide ? 'Couper le Guide' : 'Réactiver le Guide', () => { state.guide = !state.guide; $('dialog').close(); window.dispatchEvent(new Event('hashchange')); })]);
}
const head = (id, title, balance, ...items) => h('div', { className: 'px-head' },
  h('button', { type: 'button', className: 'px-me', 'aria-label': `${ME.name} : ouvrir le menu`, onclick: menu }, face(ME), balance && h('span', {}, h('small', { className: 'px-sub' }, 'Ton coffre'), h('br'), h('b', {}, balance))),
  h('h1', { id: `titre-${id}`, className: 'sr-only', tabindex: '-1' }, title), tools(...items));

const people = () => PIRATES.filter((p) => !hiddenPirates.has(p.id));
const faces = () => section('suivre', 'Pirates à suivre', 'P1', 'explorer', reel('faces', 'Pirates à suivre', ...people().map((p) =>
  link('pirate', { pirate: p.id }, { className: 'px-facebtn' }, face(p, 'l'), h('span', {}, h('span', { className: 'px-cut' }, p.name), badge(p.badge))))));
const missionCard = (m) => link('missions', {}, { className: 'px-card px-mini' }, h('span', { className: 'px-round' }, icon('epreuve')),
  h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, m.name), h('span', { className: 'px-dim' }, `niveau ${m.level} · ${m.xp} XP · ${m.done} réussites`)));
const exchanges = (butins = BUTINS.slice(0, 4)) => section('echanges', 'Échanges de ton équipage', 'P4', 'equipage', reel('', 'Échanges de ton équipage', ...butins.map((b) =>
  link('butin', { butin: b.id }, { className: 'px-card' }, h('span', { className: 'px-mini' }, coin(b), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, b.name), points(b))),
    h('span', { className: 'px-foot' }, h('span', { className: 'px-stack' }, face(byId(b.creator), 's'), face(byId(b.holder), 's')), h('span', { className: 'px-cut' }, h('b', {}, byId(b.creator).name), b.creator === b.holder ? ' a publié' : ' a transféré'), h('span', { className: 'px-dim' }, ago(b.minutes)))))));
const best = (id, title, items) => section(id, title, 'P4', 'explorer', reel('three', title, ...items.map(mini)));
const byMove = [...BUTINS].sort((a, b) => variation(b, 1) - variation(a, 1));
const byCote = [...BUTINS].sort((a, b) => cote(b) - cote(a));

const official = () => BUTINS.filter((b) => b.creator === 'rigel');
function homeTab(i) {
  if (i === 0) return [best('tendances', 'Tendances', byMove), exchanges(), faces(), best('meilleurs', 'Meilleurs butins', byCote)];
  if (i === 1) return [exchanges(official().slice(-3)), best('off', 'Créations officielles', official())];
  if (i === 3) return [section('epreuves', 'Épreuves du moment', 'P5', 'missions', reel('', 'Épreuves', ...MISSIONS.map(missionCard))), faces()];
  return [
    section('categories', 'Catégories', 'P4', 'explorer', reel('wide', 'Catégories', ...COLLECTIONS.map((c) => h('a', { className: 'px-card', href: '#explorer' }, h('span', { className: 'px-fan' }, c.items.slice(0, 3).map((b) => h('img', { src: butinImage(b), alt: '', width: 120, height: 120 }))), h('span', { className: 'px-mini' }, h('b', { className: 'px-cut' }, c.name)))))),
    section('ajouts', 'Derniers ajouts', 'P4', 'explorer', reel('wide', 'Derniers ajouts', ...BUTINS.slice(0, 4).map((b) => link('butin', { butin: b.id }, { className: 'px-card' }, h('span', { className: 'px-mini' }, coin(b), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, b.name), h('span', { className: 'px-dim px-cut' }, b.collection), h('span', { className: 'px-dim' }, `${b.rarity} · ${compact(cote(b))} pts`))), h('span', { className: 'px-foot' }, face(byId(b.creator), 's'), h('span', { className: 'px-cut' }, byId(b.creator).name), h('span', { className: 'px-dim' }, ago(b.minutes))))))),
    section('cotes', 'Meilleures cotes', 'P4', 'explorer', reel('tall', 'Meilleures cotes', ...byCote.map(tall))),
    section('populaires', 'Objets populaires', 'P4', 'explorer', reel('tall', 'Objets populaires', ...byMove.map((b) => link('butin', { butin: b.id }, { className: 'px-card px-tall' }, art(b), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, b.name)))))),
  ];
}
export function accueil() {
  const step = !stepHidden && h('section', { className: 'px-step', 'aria-label': 'Ton prochain pas' }, h('div', {}, h('b', {}, 'Ton prochain pas'), h('p', { className: 'px-sub' }, 'Encore 340 XP avant Maître. Ta prochaine épreuve t’attend dans ROOT.'), h('a', { className: 'button', href: '#root' }, 'Continuer')),
    h('img', { src: butinImage(byButin('boussole')), alt: '' }), h('button', { type: 'button', className: 'px-x', 'aria-label': 'Masquer', onclick: () => { stepHidden = true; step.remove(); } }, icon('fermer')));
  return [head('accueil', 'Accueil', null, ['cadeau', 'Récompenses de missions', () => sheet('Récompenses', [demo('P5'), h('p', {}, 'Rien à ouvrir pour l’instant. Une mission réussie donne de l’XP, jamais de l’argent.'), h('a', { className: 'button', href: '#missions', onclick: () => $('dialog').close() }, 'Voir les missions')])],
    ['cloche', 'Notifications', () => sheet('Notifications', [demo('P2'), h('p', {}, 'demo_mira veut devenir ton ami.'), h('p', {}, 'demo_lyra a publié « Carte de Cassiopée ».')])],
    help('Un aperçu de l’équipage, des butins et des épreuves.', 'La cote mesure des visites. Ce n’est ni un prix ni un placement.', 'Seuls les pirates qui ont choisi d’apparaître sont montrés.')),
  h('section', { className: 'px-hero', 'aria-label': 'Ton coffre' }, h('div', {}, h('small', {}, 'Ton coffre '), demo('P4'), h('span', { className: 'px-big' }, '2', h('span', {}, ' butins'))), button('Relier un portefeuille', wallet, 'primary')), step,
  ...tabs('Accueil', [['Tout', 'tout'], ['WAPPπY', 'pi'], ['Butins', 'butin'], ['Épreuves', 'epreuve']], homeTab)];
}
export function wallet() {
  sheet('Relier un portefeuille', [h('p', {}, demo('P6'), ' Pas encore possible. Ce sera d’abord sur un réseau de test, sans aucune valeur réelle.'), h('p', {}, 'WAPPπY ne détient jamais d’argent et ne te demandera JAMAIS ta phrase secrète.'), h('p', {}, 'L’argent réel (P7) attendra l’avis d’un juriste et la validation d’Eykem.'), button('J’ai compris', () => $('dialog').close(), 'primary')]);
}

// --- Équipage : le fil -------------------------------------------------
function post(item) {
  if (item.kind === 'suggestions') return h('section', { className: 'px-box', 'aria-label': 'Pirates à suivre' }, h('h2', {}, 'Pirates à suivre', demo('P1'), h('a', { className: 'px-more', href: '#explorer' }, 'Tout voir')), reel('tall', 'Pirates à suivre', ...people().filter((p) => p.id !== 'lyra').map(followCard)));
  const who = byId(item.who);
  const b = item.butin && byButin(item.butin);
  const m = item.mission && MISSIONS.find(({ id }) => id === item.mission);
  const c = item.collection && COLLECTIONS.find(({ name }) => name === item.collection);
  let liked = false;
  const likes = h('span', {}, item.likes || '');
  const like = h('button', { type: 'button', 'aria-label': 'J’aime', 'aria-pressed': 'false', onclick: () => { liked = !liked; like.setAttribute('aria-pressed', String(liked)); likes.textContent = item.likes + Number(liked) || ''; } }, icon('coeur'), likes);
  const target = b ? link('butin', { butin: b.id }, { className: 'px-tag' }, coin(b, 's'), h('span', { className: 'px-cut' }, b.symbol)) : m ? h('a', { className: 'px-tag', href: '#missions' }, h('span', { className: 'px-cut' }, m.name)) : h('b', {}, c.name, ' ', badge(byId(c.creator).badge), ' ', move(c, 7));
  const node = h('article', { className: 'px-post' }, face(who, '', m ? 'epreuve' : 'butin'), h('div', { className: 'body' },
    h('div', { className: 'who' }, h('p', {}, link('pirate', { pirate: who.id }, {}, who.name), h('span', { className: 'px-dim' }, `${item.n ? ` et ${item.n} autres` : ''} · ${ago(item.minutes)}`), h('br'), `${item.verb[item.n ? 1 : 0]} `, target),
      h('button', { type: 'button', className: 'px-x', 'aria-label': `Options pour l’activité de ${who.name}`, onclick: () => sheet('Options', [button('Masquer cette activité', () => { node.remove(); $('dialog').close(); }), button(`Ne plus suivre ${who.name}`, () => { followed.delete(who.id); $('dialog').close(); say(`Tu ne suis plus ${who.name} (démo).`); }), button('Signaler', () => report(`activité de ${who.name}`), 'danger')]) }, icon('points'))),
    item.kind === 'image' ? link('butin', { butin: b.id }, { className: 'px-solo' }, art(b)) : null,
    item.files ? fileGrid(item.files.map((f) => FILES[f])) : null,
    item.kind === 'galerie' ? h('div', { className: 'px-gallery' }, c.items.map((x) => link('butin', { butin: x.id }, {}, art(x)))) : null,
    b && item.kind !== 'image' ? link('butin', { butin: b.id }, { className: 'px-inset' }, coin(b), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, b.name), h('span', { className: 'px-dim px-cut' }, b.collection)), h('span', { className: 'end' }, h('span', { className: 'px-dim' }, 'Cote'), points(b), move(b))) : null,
    m ? h('a', { className: 'px-inset', href: '#missions' }, icon('epreuve'), h('span', { className: 'px-lines' }, h('b', {}, m.name), h('span', { className: 'px-dim' }, `${m.kind} · niveau ${m.level}`)), h('span', { className: 'end' }, h('span', { className: 'px-dim' }, 'Gain'), `${m.xp} XP`)) : null,
    item.text ? h('p', { className: 'px-sub' }, item.text) : null,
    h('div', { className: 'px-react' }, like, item.views ? h('span', {}, icon('vues'), item.views, sr(' vues')) : null)));
  return node;
}
function followCard(p) {
  const follow = button(followed.has(p.id) ? 'Suivi' : 'Suivre', () => { if (!followed.delete(p.id)) followed.add(p.id); follow.textContent = followed.has(p.id) ? 'Suivi' : 'Suivre'; follow.setAttribute('aria-pressed', String(followed.has(p.id))); });
  follow.setAttribute('aria-label', `Suivre ${p.name}`);
  const card = h('div', { className: 'px-card px-follow' }, h('button', { type: 'button', className: 'px-x', 'aria-label': `Masquer ${p.name}`, onclick: () => { hiddenPirates.add(p.id); card.remove(); } }, icon('fermer')),
    face(p, 'l'), h('span', { className: 'px-lines' }, h('span', {}, h('b', { className: 'px-cut' }, p.name), badge(p.badge))), h('span', { className: 'px-dim' }, `${p.followers.toLocaleString('fr-FR')} abonnés`), follow);
  return card;
}
let onlyButin = null;
function feedTab(i) {
  if (i === 5) return [h('p', { className: 'px-sub' }, demo('P1')), list('Pirates', people().map(pirateRow))];
  const keep = [() => true, (x) => followed.has(x.who), (x) => x.collection === undefined && x.butin && byButin(x.butin).creator === 'rigel', (x) => x.butin || x.collection, (x) => x.mission][i];
  const items = feed.filter((x) => (x.kind === 'suggestions' ? i === 0 && !onlyButin : keep(x) && (!onlyButin || x.butin === onlyButin)));
  const box = h('div', { className: 'px-feed' }, items.length ? items.map(post) : h('div', { className: 'px-empty' }, h('p', {}, 'Rien ici pour l’instant.'), h('a', { className: 'button', href: '#explorer' }, 'Explorer les butins')));
  const fresh = i === 0 && !freshShown && !onlyButin && h('button', { type: 'button', className: 'px-new', onclick: () => { feed = [...FRESH, ...feed]; freshShown = true; fresh.remove(); box.prepend(...FRESH.map(post)); say('2 nouvelles activités affichées.'); } }, icon('haut'), h('span', { className: 'px-stack' }, face(byId('cassio'), 's'), face(byId('rigel'), 's')), '2 nouveaux');
  return [i === 0 ? h('div', { className: 'px-sec' }, h('header', {}, h('h2', {}, 'Instants'), demo('P3')), h('div', { className: 'px-rings' }, h('button', { type: 'button', className: 'add', onclick: () => openInstant(null) }, face(ME), 'Ajouter'), INSTANTS.map((x) => h('button', { type: 'button', onclick: () => openInstant(x) }, face(byId(x.who)), byId(x.who).name, sr(`, reste ${x.left}`))))) : null,
    fresh, h('p', {}, demo(i === 4 ? 'P5' : 'P4'), onlyButin ? ` Filtré : ${byButin(onlyButin).name}` : ''), box];
}
export function equipage() {
  return [head('equipage', 'Équipage', null, ['activite', 'Mon activité', () => sheet('Mon activité', [demo('P2'), h('p', {}, 'hier · mission « Transmission interceptée » réussie · 15 XP'), h('p', { className: 'px-sub' }, 'Visible par les autres seulement si tu l’acceptes dans Ma page.')])], ['filtre', 'Filtrer le fil par butin', selector],
    help('L’activité des pirates qui ont accepté de la montrer.', 'Le fil ne bouge jamais tout seul : tu décides d’afficher les nouveautés.', 'Tu peux masquer, ne plus suivre ou signaler avec le menu à trois points.')),
  h('p', { className: 'px-actions' }, h('a', { className: 'button primary', href: '#publications' }, 'Écrire une publication')),
  ...tabs('Équipage', ['Pour toi', 'Mon équipage', 'WAPPπY', 'Butins', 'Épreuves', 'Pirates'], feedTab)];
}

// --- Sélecteur : une fenêtre pour choisir un butin ---------------------
export function selector() {
  let family = null;
  const results = h('div', { className: 'px-sec' });
  const input = h('input', { type: 'search', placeholder: 'Chercher un butin', 'aria-label': 'Chercher un butin', oninput: () => draw() });
  const chips = h('div', { className: 'px-chips' }, h('button', { type: 'button', className: 'px-chip', onclick: () => draw(null) }, 'Tout'), COLLECTIONS.map((c) => h('button', { type: 'button', className: 'px-chip', 'aria-label': c.name, title: c.name, onclick: () => draw(c.name) }, coin(c.items[0]))));
  function draw(next = family) {
    family = next;
    [...chips.children].forEach((chip, i) => chip.setAttribute('aria-pressed', String(i ? COLLECTIONS[i - 1].name === family : family === null)));
    const items = (input.value.length > 1 ? find(input.value, byCote, (b) => b.name) : byCote).filter((b) => !family || b.collection === family);
    results.replaceChildren(h('h3', {}, 'Populaires'), items.length ? list('Butins', items.map((b) => h('button', { type: 'button', className: 'px-row', onclick: () => { onlyButin = b.id; $('dialog').close(); window.dispatchEvent(new Event('hashchange')); } }, coin(b), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, b.name), h('span', { className: 'px-dim' }, b.symbol)), h('span', { className: 'end' }, points(b), move(b))))) : h('p', { className: 'px-empty' }, 'Aucun butin. Essaie un autre mot.'));
  }
  draw(null);
  sheet('Choisir un butin', [h('div', { className: 'px-find' }, icon('longue-vue'), input), chips, onlyButin ? button('Enlever le filtre', () => { onlyButin = null; $('dialog').close(); window.dispatchEvent(new Event('hashchange')); }) : null, results], 'full');
  input.focus();
}

// --- Explorer -----------------------------------------------------------
let explorerFilter = 0;
function explorerTab(i) {
  if (i === 2) return [h('p', { className: 'px-sub' }, demo('P1'), ' Seulement les membres qui ont choisi d’y apparaître.'), list('Pirates', people().map(pirateRow))];
  if (i === 1) return [h('p', {}, demo('P4')), list('Collections', COLLECTIONS.map((c) => link('butin', { butin: c.items[0].id }, { className: 'px-row' }, coin(c.items[0]), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, c.name), h('span', { className: 'px-dim' }, h('span', { className: 'px-cut' }, byId(c.creator).name), badge(byId(c.creator).badge))), h('span', { className: 'end' }, points(c), move(c)))))];
  const box = h('div');
  const filters = [['Tendances', 'tendance', () => [...BUTINS].sort((a, b) => variation(b, state.period) - variation(a, state.period))], ['Moins de 500 pts', 'butin', () => byCote.filter((b) => cote(b) < 500)], ['Certifiés', 'bouclier', () => byCote.filter((b) => byId(b.creator).badge === 'certifie')]];
  const chips = h('div', { className: 'px-chips' }, filters.map(([name, ic], j) => h('button', { type: 'button', className: 'px-chip', onclick: () => pick(j) }, icon(ic), name)));
  function pick(j) { explorerFilter = j; [...chips.children].forEach((chip, k) => chip.setAttribute('aria-pressed', String(k === j))); const items = filters[j][2](); box.replaceChildren(items.length ? list('Butins', items.map(butinRow)) : h('p', { className: 'px-empty' }, 'Aucun butin avec ce filtre.')); }
  pick(explorerFilter);
  return [chips, h('p', { className: 'px-sub' }, demo('P4'), ' La cote compte des visites. Ce n’est pas un prix.'), box];
}
export function explorer() {
  const periods = [1, 7, 30];
  return [head('explorer', 'Explorer', null, ['', `Période : ${state.period} j. Changer`, () => { state.period = periods[(periods.indexOf(state.period) + 1) % 3]; window.dispatchEvent(new Event('hashchange')); say(`Variation sur ${state.period} j.`); }, `${state.period} j`],
    ['filtre', 'Trier', () => sheet('Trier les butins', [button('Par hausse de la cote', () => { explorerFilter = 0; $('dialog').close(); window.dispatchEvent(new Event('hashchange')); }), button('Créateurs certifiés d’abord', () => { explorerFilter = 2; $('dialog').close(); window.dispatchEvent(new Event('hashchange')); })])],
    help('Tous les butins, collections et pirates visibles.', '▲ et ▼ comparent la cote d’aujourd’hui à celle du début de la période choisie.', 'La cote mesure l’intérêt des visiteurs, jamais une valeur en argent.')),
  ...tabs('Explorer', ['Butins', 'Collections', 'Pirates'], explorerTab)];
}

// --- Coffre --------------------------------------------------------------
export function coffre() {
  const entry = (screen, name, detail, ic) => h('a', { className: 'px-row', href: `#${screen}` }, h('span', { className: 'px-round' }, icon(ic)), h('span', { className: 'px-lines' }, h('b', {}, name), h('span', { className: 'px-dim' }, detail)), icon('chevron'));
  return [head('coffre', 'Coffre', null, ['cloche', 'Notifications', () => sheet('Notifications', [demo('P4'), h('p', {}, 'La cote de « Sextant fantôme » a changé.')])], help('Tes butins, ton évolution et tes règles.', 'Aucun portefeuille n’est relié : tout est de la démonstration.', 'WAPPπY ne détient jamais d’argent et ne demande jamais ta phrase secrète.')),
    h('section', { className: 'px-hero', 'aria-label': 'Ton coffre' }, h('div', {}, h('small', {}, 'Ton coffre '), demo('P4'), h('span', { className: 'px-big' }, '2', h('span', {}, ' butins')), h('small', {}, 'Portefeuille : aucun')), button('Relier un portefeuille', wallet, 'primary')),
    guide('le chemin vers le niveau 7 est dans « Niveaux ».'),
    h('div', { className: 'px-two' }, h('div', { className: 'px-panel' }, section('detenus', 'Butins détenus', 'P4', null, list('Butins détenus', [butinRow(byButin('sextant')), butinRow(byButin('journal'))])),
      section('crees', 'Butins créés', 'P4', null, h('div', { className: 'px-box px-empty' }, h('p', {}, 'Un validé, un en attente, un refusé.'), h('a', { className: 'button', href: '#mes-butins' }, 'Voir mes butins')))),
    section('mon-espace', 'Mon espace', 'P4', null, list('Mon espace', [entry('evolution', 'Niveaux', 'conditions, progression et badges', 'tendance'), entry('missions', 'Missions', '3 disponibles', 'epreuve'), entry('mes-butins', 'Mes butins', 'statut et motif de chaque dépôt', 'butin'), entry('publier', 'Déposer un butin', 'en test, sur autorisation', 'verrou'), entry('mes-donnees', 'Mes données', 'connexions, téléchargement, suppression', 'appareil'), entry('amis', 'Amis', '3 amis, 2 en ligne', 'message'), entry('code-pirate', 'Le code du pirate', 'dix principes, règles et sanctions', 'bouclier')])))];
}

// --- Page publique d'un pirate --------------------------------------------
export function pirate() {
  const p = byId(state.pirate);
  const mine = p.id === 'toi';
  const created = BUTINS.filter((b) => b.creator === p.id);
  const held = BUTINS.filter((b) => b.holder === p.id);
  const follow = button(followed.has(p.id) ? 'Suivi' : 'Suivre', () => { if (!followed.delete(p.id)) followed.add(p.id); follow.textContent = followed.has(p.id) ? 'Suivi' : 'Suivre'; }, 'primary');
  return [backHead('pirate', 'Page du pirate', help('Ce que les autres membres voient de ce pirate.', 'Vérifié est accordé par l’admin, sur demande. Ce n’est pas une preuve d’identité.', 'Jamais l’email. Un pirate qui ne veut plus apparaître disparaît aussitôt d’ici.')),
    h('section', { className: 'px-box' }, h('div', { className: 'px-id' }, face(p, 'xl'), h('div', {}, h('h2', {}, p.name, badge(p.badge), demo('P1')), h('p', { className: 'px-dim' }, `${levelName(p.level)} · ${PILL[p.pill]}`), h('p', {}, p.bio))),
      h('div', { className: 'px-actions' }, ...(mine ? [h('p', { className: 'px-sub' }, 'C’est ta page, vue par les autres.')] : [follow, button('Demander en ami', () => say(`Demande envoyée à ${p.name} (démo).`)), button('Signaler la photo', () => report(`photo de ${p.name}`), 'danger')]))),
    h('dl', { className: 'px-stats' }, [['Abonnés (P2)', p.followers.toLocaleString('fr-FR')], ['Niveau', p.level], ['Butins créés (P4)', created.length], ['Butins détenus (P4)', held.length]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, String(b))))),
    h('div', { className: 'px-two' }, h('div', { className: 'px-panel' }, section('crees-par', 'Butins créés', 'P4', null, created.length ? reel('tall', 'Butins créés', ...created.map(tall)) : h('p', { className: 'px-box px-empty' }, 'Aucun butin créé pour l’instant.')), held.length ? section('detenus-par', 'Butins détenus', 'P4', null, list('Butins détenus', held.map(butinRow))) : null),
      section('apropos', 'À propos', 'P1', null, h('p', { className: 'px-box' }, p.about)))];
}

// --- Recherche --------------------------------------------------------------
const recent = [];
export function openSearch() {
  const count = h('p', { className: 'px-sub', role: 'status' });
  const results = h('div', { className: 'px-panel' });
  const input = h('input', { type: 'search', placeholder: 'Pirate, butin, épreuve, outil…', 'aria-label': 'Rechercher', autocomplete: 'off', oninput: draw });
  const row = (ic, name, detail, screen) => h('a', { className: 'px-row', href: `#${screen}` }, h('span', { className: 'px-round' }, icon(ic)), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, name), h('span', { className: 'px-dim' }, detail)));
  const group = (title, phase, rows) => (rows.length ? h('section', { className: 'px-sec' }, h('header', {}, h('h3', {}, title), demo(phase)), list(title, rows)) : null);
  function draw() {
    const q = input.value;
    if (plain(q).length < 2) {
      count.textContent = 'Écris au moins 2 caractères. Les fautes de frappe sont acceptées.';
      results.replaceChildren(...[recent.length ? h('div', { className: 'px-chips' }, recent.map((word) => h('button', { type: 'button', className: 'px-chip', onclick: () => { input.value = word; draw(); input.focus(); } }, word)), h('button', { type: 'button', className: 'px-chip', onclick: () => { recent.length = 0; draw(); input.focus(); } }, 'Effacer')) : null, group('Tendances', 'P4', byMove.slice(0, 3).map(butinRow))].filter(Boolean));
      return;
    }
    const hits = [['Pirates', 'P1', find(q, PIRATES, (p) => p.name).map(pirateRow)], ['Butins', 'P4', find(q, BUTINS, (b) => `${b.name} ${b.symbol}`).map(butinRow)], ['Collections', 'P4', find(q, COLLECTIONS, (c) => c.name).map((c) => row('butin', c.name, byId(c.creator).name, 'explorer'))],
      ['Épreuves', 'P5', find(q, MISSIONS, (m) => m.name).map((m) => row('epreuve', m.name, `niveau ${m.level}`, 'missions'))], ['Outils de La Machine', 'P1', find(q, TOOLS, (t) => t).map((t) => row('filtre', t, 'La Machine', 'accueil'))]];
    const total = hits.reduce((n, [, , rows]) => n + rows.length, 0);
    count.textContent = total ? `${total} résultat${total > 1 ? 's' : ''}` : 'Aucun résultat.';
    results.replaceChildren(...(total ? hits.map((hit) => group(...hit)).filter(Boolean) : [h('p', { className: 'px-guide' }, h('strong', {}, '> GUIDE : '), 'essaie un mot plus court, ou ouvre la liste des pirates.'), h('a', { className: 'button', href: '#explorer', onclick: () => $('dialog').close() }, 'Explorer')]));
  }
  const box = sheet('Recherche', [h('div', { className: 'px-find' }, icon('longue-vue'), input), count, results], 'full');
  results.addEventListener('click', (event) => { if (!event.target.closest('a')) return; const word = input.value.trim(); if (word.length > 1 && !recent.includes(word)) recent.unshift(word); recent.splice(5); box.close(); });
  box.querySelector('.content').addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    const rows = [...results.querySelectorAll('a.px-row')];
    const now = rows.indexOf(document.activeElement);
    if (event.key === 'Enter') { if (document.activeElement === input && rows[0]) { event.preventDefault(); rows[0].click(); } return; }
    event.preventDefault();
    const next = now + (event.key === 'ArrowDown' ? 1 : -1);
    (next < 0 ? input : rows[Math.min(next, rows.length - 1)] ?? input).focus();
  });
  draw();
  input.focus();
}
export { todo, change, go };
