// L'observatoire complet (docs/OBSERVATOIRE.md) : files uniques, fiche d'un membre, catalogues, interrupteurs, chiffres.
import { PIRATES, TITLES, byId } from './data.js';
import { bubble } from './personnage.js';
import { topicKey } from './texte.js';
import { $, backHead, badge, box, button, demo, guide, h, help, say, sheet, tabs, todo } from './ui.js';

const journal = ['hier · avertissement · demo_mira · « Lien publicitaire répété »'];
// Tout geste demande un motif, montré au membre, puis une ligne au journal. `phrase` : à recopier si c'est irréversible.
function act(title, target, done, { phrase = null, note = null } = {}) {
  const reason = h('textarea', { id: 'geste-motif', rows: 2, maxLength: 180 });
  const typed = h('input', { id: 'geste-phrase', autocomplete: 'off' });
  const error = h('p', { className: 'px-error', role: 'alert' });
  sheet(`${title} : ${target}`, [note && h('p', {}, note), h('div', { className: 'px-field' }, h('label', { htmlFor: 'geste-motif' }, 'Motif, montré au membre (5 à 180 caractères)'), reason), phrase && h('div', { className: 'px-field' }, h('label', { htmlFor: 'geste-phrase' }, `Action irréversible : recopie « ${phrase} »`), typed), error,
    button(title, () => {
      if (reason.value.trim().length < 5) { error.textContent = 'Écris un motif de 5 caractères au moins.'; reason.focus(); return; }
      if (phrase && typed.value.trim() !== phrase) { error.textContent = 'La phrase ne correspond pas.'; typed.focus(); return; }
      journal.unshift(`maintenant · ${title.toLowerCase()} · ${target} · « ${reason.value.trim()} »`); $('dialog').close(); done(reason.value.trim()); say('Fait et noté au journal (démo).');
    }, phrase ? 'danger' : 'primary')]);
}
const TYPES = ['Tous', 'Écho', 'Butin', 'Publication', 'Message', 'Fichier', 'Photo', 'Équipage', 'Certification', 'Personnage'];
let queue = [
  { id: 1, file: 'valider', type: 'Écho', who: 'altair', when: 'il y a 2 h', title: 'Une carte n’est pas le territoire.', context: 'Proposé depuis un extrait validé.' },
  { id: 2, file: 'valider', type: 'Butin', who: 'rigel', when: 'il y a 3 h', title: 'Perle de quasar', context: 'Aucun doublon. Empreintes recalculées.' },
  { id: 3, file: 'valider', type: 'Certification', who: 'lyra', when: 'hier', title: 'Demande de certification', context: 'Niveau 7 : la règle demande le niveau 10.' },
  { id: 4, file: 'valider', type: 'Équipage', who: 'orion', when: 'hier', title: 'Équipage des Archives', context: 'Créé par l’admin pendant l’amorçage.' },
  { id: 8, file: 'valider', type: 'Publication', who: 'nova', when: 'il y a 10 min', title: 'Passage proche d’une source protégée', context: 'Ressemble à « Carnet du veilleur ». Valider seulement si c’est écrit avec d’autres mots.' },
  { id: 9, file: 'signaler', type: 'Publication', who: 'mira', when: 'il y a 40 min', title: 'Regardez tous #promo', context: 'Lien publicitaire · 2 signalements. Avant : rien. Après : une réponse de demo_nova, « Quelle est la source ? »' },
  { id: 5, file: 'signaler', type: 'Message', who: 'mira', when: 'il y a 20 min', title: 'Message dans un salon privé', context: 'Harcèlement · 1 signalement', hidden: ['demo_nova : Laisse-moi tranquille.', 'demo_mira : (message signalé)', 'demo_nova : Je te bloque.'] },
  { id: 6, file: 'signaler', type: 'Photo', who: 'cassio', when: 'il y a 1 h', title: 'Photo de profil', context: 'Image d’une autre personne · 2 signalements' },
  { id: 7, file: 'signaler', type: 'Fichier', who: 'cassio', when: 'hier', title: 'carte.webp', context: 'Copie d’une œuvre · 1 signalement' },
];
let kind = 'Tous';
function lane(file, redraw) {
  const signal = file === 'signaler';
  const items = queue.filter((q) => q.file === file && (kind === 'Tous' || q.type === kind));
  const close = (q) => () => { queue = queue.filter((x) => x !== q); redraw(); };
  const filter = h('select', { id: 'file-type', onchange: () => { kind = filter.value; redraw(); } }, TYPES.map((t) => h('option', { value: t }, t)));
  filter.value = kind;
  return [h('div', { className: 'px-box px-field' }, h('label', { htmlFor: 'file-type' }, 'Type d’objet'), filter), ...(items.length ? items.map((q) => {
    const context = h('div');
    if (q.hidden) context.append(button('Lire le message signalé et son contexte', () => { context.replaceChildren(h('ul', {}, q.hidden.map((t) => h('li', {}, t)))); journal.unshift(`maintenant · message signalé lu · ${byId(q.who).name}`); say('Lecture notée au journal, visible du membre (démo).'); }));
    return h('article', { className: 'px-box' }, h('div', { className: 'px-id' }, bubble(q.who), h('div', {}, h('p', {}, h('b', {}, q.title), ' ', demo('P2')), h('p', { className: 'px-sub' }, `${q.type} · ${byId(q.who).name} · ${q.when}`), h('p', {}, q.context))), context,
      h('div', { className: 'px-actions' }, button(signal ? 'Rien d’interdit' : 'Valider', () => act(signal ? 'Classer' : 'Valider', q.title, close(q)), 'primary'), button(signal ? 'Retirer' : 'Refuser', () => act(signal ? 'Retirer' : 'Refuser', q.title, close(q)), 'danger'), button('Mettre en attente', () => { q.wait = true; redraw(); say('En attente. Le membre voit « en cours d’examen ».'); })), q.wait ? h('p', { className: 'px-sub' }, 'En attente.') : null);
  }) : [h('p', { className: 'px-box px-empty' }, 'Rien à regarder ici.')])];
}
function member(redraw) {
  const pick = h('select', { id: 'fiche', onchange: () => { member.id = pick.value; redraw(); } }, PIRATES.map((p) => h('option', { value: p.id }, p.name)));
  pick.value = member.id ?? 'mira';
  const p = byId(pick.value);
  const gesture = (title, options) => button(title, () => act(title, p.name, redraw, options), options?.phrase ? 'danger' : '');
  const facts = [['Niveau', `${p.level} · ${TITLES[p.level]}`], ['Pilule', p.pill === 'red' ? 'rouge' : 'bleue'], ['En ligne', p.online ? 'oui' : 'non'], ['Dernier pays', 'Burkina Faso'], ['Butins', p.id === 'lyra' ? '3' : '0'], ['Signalements reçus', p.id === 'mira' ? '1' : '0'], ['Signalements envoyés', '0'], ['Équipages', p.id === 'nova' || p.id === 'lyra' ? '1' : '0']];
  return [h('div', { className: 'px-box px-field' }, h('label', { htmlFor: 'fiche' }, 'Membre'), pick), h('section', { className: 'px-box' }, h('div', { className: 'px-id' }, bubble(p.id), h('div', {}, h('h2', {}, p.name, badge(p.badge), demo('P2')), h('p', { className: 'px-sub' }, 'L’ouverture de cette fiche est notée, et le membre le voit.'))), h('dl', { className: 'px-stats' }, facts.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b))))),
    box('Gestes', [demo('P2')], h('div', { className: 'px-actions' }, gesture('Avertir'), gesture('Geler l’XP 7 jours'), gesture('Suspendre'), gesture('Donner le droit de créer'), gesture('Accorder un badge'), gesture('Retirer un badge'), gesture('Baisser d’un niveau', { phrase: `baisser ${p.name}`, note: 'Seulement pour une triche prouvée. Décris la preuve dans le motif.' })), h('p', { className: 'px-sub' }, 'Ses messages privés n’apparaissent pas ici, et il n’y a aucun moyen de les ouvrir.')),
    box('Son historique', [demo('P2')], h('ul', {}, journal.filter((t) => t.includes(p.name)).map((t) => h('li', {}, t))), journal.some((t) => t.includes(p.name)) ? null : h('p', { className: 'px-empty' }, 'Aucune décision.'))];
}
const SWITCHES = [['salons', 'Salons', 'Les salons sont en pause. Tes messages sont gardés.'], ['publications', 'Publications', 'Les publications sont en pause.'], ['butins', 'Création de butins', 'La création de butins est en pause. Tes butins ne changent pas.'], ['fichiers', 'Envoi de fichiers', 'L’envoi de fichiers est en pause.'], ['globe', 'Carte des amis', 'La carte est en pause. Personne n’y apparaît.'], ['quiz', 'Quiz', 'Les quiz sont en pause.'], ['alertes', 'Notifications', 'Les notifications sont en pause.'], ['terminal', 'Terminal de ROOT', 'Le terminal se repose.'], ['site', 'Tout le site : maintenance', 'WAPPπY est en maintenance. Rien n’est perdu, reviens un peu plus tard.']];
const off = new Set();
function switches(redraw) {
  return [box('Interrupteurs', [demo('P2')], h('p', { className: 'px-sub' }, 'Couper met en pause et n’efface rien. La base refuse l’action, pas seulement la page.'), h('ul', { className: 'px-list', role: 'list' }, SWITCHES.map(([id, name, text]) => h('li', {}, h('div', { className: 'px-row' }, h('span', { className: 'px-lines' }, h('b', {}, name), h('span', { className: off.has(id) ? 'down' : 'px-dim' }, off.has(id) ? `En pause. Le membre lit : « ${text} »` : 'En marche')), h('span', { className: 'px-actions' }, button(off.has(id) ? 'Remettre' : 'Couper', () => act(off.has(id) ? 'Remettre' : 'Couper', name, () => { if (!off.delete(id)) off.add(id); redraw(); }, id === 'site' && !off.has(id) ? { phrase: 'maintenance' } : {}))))))))];
}
const CATALOGUES = [['Quiz : domaines et questions', 12, 'P3'], ['Pièces de personnages', 47, 'P2'], ['Salons et rôles', 6, 'P2'], ['Sujets interdits', 6, 'P2'], ['Pays par fonction', 4, 'P2'], ['Niveaux et conditions', 13, 'P5'], ['Sources et flux', 5, 'P2']];
const versions = ['30/12 à 18:02 · Sujets interdits · un sujet ajouté'];
let topics = [['promo', 'Interdit', 'publicité'], ['deces_annonce', 'Hors des sujets en vue', 'rumeur sur une personne']];
function topicList(redraw) {
  const name = h('input', { id: 'sujet-nom', maxLength: 41 });
  const state = h('select', { id: 'sujet-etat' }, ['Interdit', 'Hors des sujets en vue'].map((t) => h('option', { value: t }, t)));
  const add = () => { const key = topicKey(name.value.trim()); if (!key) { say('Un sujet : 2 à 30 lettres, chiffres ou tirets bas.'); return; } act('Bloquer le sujet', `#${key}`, (why) => { topics = [[key, state.value, why], ...topics.filter(([k]) => k !== key)]; redraw(); }); };
  return box('Sujets des publications', [demo('P2')], h('p', { className: 'px-sub' }, 'Interdit : la base refuse la publication et donne le motif. Hors des sujets en vue : on peut l’écrire, il n’est jamais mis en avant.'),
    h('ul', { className: 'px-list', role: 'list' }, topics.map(([key, kind, why]) => h('li', {}, h('div', { className: 'px-row' }, h('span', { className: 'px-lines' }, h('b', {}, `#${key}`), h('span', { className: 'px-dim' }, `${kind} · motif : ${why}`)), button('Libérer', () => act('Libérer', `#${key}`, () => { topics = topics.filter(([k]) => k !== key); redraw(); })))))),
    h('div', { className: 'px-field' }, h('label', { htmlFor: 'sujet-nom' }, 'Sujet'), name), h('div', { className: 'px-field' }, h('label', { htmlFor: 'sujet-etat' }, 'Décision'), state), button('Ajouter ce sujet', add));
}
function catalogues(redraw) {
  return [topicList(redraw), box('Catalogues', [demo('P2')], h('ul', { className: 'px-list', role: 'list' }, CATALOGUES.map(([name, n, phase]) => h('li', {}, h('div', { className: 'px-row' }, h('span', { className: 'px-lines' }, h('b', {}, name), h('span', { className: 'px-dim' }, `${n} entrées · ${phase}`)), h('span', { className: 'px-actions' }, button('Modifier', () => act('Modifier', name, () => { versions.unshift(`maintenant · ${name} · modification de démonstration`); redraw(); }))))))) ),
    box('Dernières modifications', [demo('P2')], h('ul', { className: 'px-list', role: 'list' }, versions.map((v, i) => h('li', {}, h('div', { className: 'px-row' }, h('span', { className: 'px-lines' }, v), h('span', { className: 'px-actions' }, button('Annuler cette modification', () => { versions.splice(i, 1); redraw(); say('Version précédente remise (démo).'); })))))), todo('durée de garde des versions à valider'))];
}
const DAY = [['Membres', '128', '+3'], ['Connexions', '41', '+6'], ['Pays', '5', '='], ['Messages', '212', '+40'], ['Publications', '9', '−2'], ['Butins', '2', '+1'], ['Signalements', '3', '+2'], ['Erreurs', '1', '=']];
const LIMITS = [['Inscriptions en une heure', 20], ['Signalements en un jour', 10], ['Erreurs en dix minutes', 15], ['Stockage occupé, en %', 60], ['Heures depuis la dernière purge', 30]];
function figures() {
  const save = () => { const url = URL.createObjectURL(new Blob([['chiffre;aujourd’hui;écart', ...DAY.map((d) => d.join(';'))].join('\n')], { type: 'text/csv' })); h('a', { href: url, download: 'chiffres-demo.csv' }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000); say('Chiffres exportés (démo).'); };
  return [box('Aujourd’hui', [demo('P2')], h('dl', { className: 'px-stats' }, DAY.map(([a, b, c]) => h('div', {}, h('dt', {}, a), h('dd', {}, b, h('small', { className: 'px-dim' }, ` ${c}`))))), h('p', { className: 'px-sub' }, 'Les courbes existent déjà dans l’observatoire réel : elles seront réutilisées.'), button('Exporter en CSV', save)),
    box('Seuils d’alerte', [demo('P2')], h('p', { className: 'px-sub' }, 'Au-delà, une alerte arrive dans la cloche. Rien n’est puni tout seul.'), ...LIMITS.map(([name, n], i) => h('div', { className: 'px-field' }, h('label', { htmlFor: `seuil-${i}` }, name), h('input', { type: 'number', id: `seuil-${i}`, value: n, min: 1, max: 500 }))), todo('seuils à valider par Eykem'))];
}
export function management() {
  const render = (i) => { const redraw = () => document.querySelectorAll('#gestion [role=tab]')[i].click(); return [() => lane('valider', redraw), () => lane('signaler', redraw), () => member(redraw), () => catalogues(redraw), () => switches(redraw), figures, () => [box('Journal', [demo('P2')], h('ul', {}, journal.map((t) => h('li', {}, t))))]][i](); };
  return [backHead('gestion', 'Observatoire : gestion', help('Tout ce que l’admin valide, règle et met en pause.', 'Aucune action de masse sans un second accord. Rien n’est puni automatiquement.', 'Double authentification. L’admin ne lit un message privé que s’il a été signalé, et cette lecture est notée.')),
    guide('commence par « À valider », puis « Signalements ».'), ...tabs('Gestion', [['À valider', 'coche'], ['Signalements', 'bouclier'], ['Fiche d’un membre', 'pirates'], ['Catalogues', 'coffre'], ['Interrupteurs', 'nuage'], ['Chiffres et seuils', 'tendance'], ['Journal', 'activite']], render),
    h('p', { className: 'px-actions' }, h('a', { className: 'button', href: '#observatoire' }, 'Voir l’écran de discipline déjà validé'))];
}
