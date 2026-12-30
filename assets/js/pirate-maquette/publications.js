// Les publications (docs/PUBLICATIONS.md) : écrire, mentionner, classer par sujet, citer une source. Rien n'est envoyé.
import { ME, PIRATES, byId } from './data.js';
import { FILES, fileCard, picker } from './fichiers.js';
import { plain } from './lib.js';
import { MAX, MAX_MENTIONS, MAX_TOPICS, mentions, pieces, sharedRun, size, topicKey, topics, trending } from './texte.js';
import { $, ago, backHead, badge, box, button, demo, face, guide, h, help, icon, link, report, say, sheet, sr, tabs, todo } from './ui.js';

const EMOJIS = [['✨', 'étincelle'], ['🧭', 'boussole'], ['🔥', 'feu'], ['👀', 'yeux'], ['💚', 'cœur vert']];
const REPLY = { tous: 'Tout le monde', amis: 'Mes amis', cites: 'Seulement les personnes mentionnées' };
const SCOPE = { tous: 'Tous les membres', amis: 'Mes amis' };
const WINDOW = 10;                      // minutes pour modifier
const FRIEND = ['lyra', 'altair', 'nova'];
// Qui accepte d'être mentionné, et l'ancienneté (données inventées). « orion » : amis seulement ; « cassio » : personne ; « mira » m'a bloqué.
const ACCEPTS = { orion: 'amis', cassio: 'personne', mira: 'bloque' };
const DAYS = { lyra: 90, altair: 40, nova: 22, orion: 61, cassio: 30, rigel: 200, mira: 3, toi: 26 };
const SOURCES = {
  carnet: { kind: 'PDF', title: 'Carnet du veilleur', author: 'Auteur de démonstration', idea: true, about: 'Vérifier demande de la patience : on avance par petites étapes.', text: 'La lanterne du veilleur éclaire seulement le pas suivant du marcheur patient.' },
  echo: { kind: 'Écho', title: 'Vérifie la source', author: 'WAPPπY', about: 'Un de nos échos : remonter à la première publication avant de partager.' },
  phares: { kind: 'Lien', title: 'Les phares oubliés', author: 'Site de démonstration', theory: 'Non prouvé : aucune archive ne confirme le récit.', about: 'Le site raconte que des phares ont été effacés des cartes.' },
};
let ids = 0;
const post = (who, minutes, text, more = {}) => ({ id: `p${ids += 1}`, who, minutes, text, scope: 'tous', reply: 'tous', likes: {}, shares: [], answers: [], ...more });
const POSTS = [
  post('altair', 12, 'J’ai retrouvé la première publication de la photo du phare : elle a trois ans. #vérification #images', { file: 'image', likes: { '👀': ['lyra', 'nova'] }, shares: ['lyra'], answers: [post('nova', 8, '@demo_altair tu as cherché par image ou par texte ?')] }),
  post('lyra', 48, 'Une carte ancienne ne ment pas, mais elle choisit. Qui l’a commandée ? #Éveil #cartes', { ref: 'echo', reply: 'amis', likes: { '✨': ['orion', 'rigel', 'altair'] } }),
  post('orion', 95, 'Lu ce matin. L’idée est belle, la preuve manque. #eveil #vérification', { ref: 'phares' }),
  post('rigel', 130, 'Première règle : note la date. #vérification', { chain: ['Deuxième règle : note qui parle.', 'Troisième règle : note ce que tu ne sais pas.'] }),
  post('mira', 160, 'Regardez tous #promo #vérification', { }),
  post('cassio', 300, '', { removed: 'moderation', reason: 'Harcèlement' }),
  post('toi', 4300, 'Mon carnet de sources est en ligne. #vérification', { pinned: true, edited: '27/12 à 19:06' }),
];
POSTS.splice(3, 0, post('nova', 110, 'À lire avant de partager quoi que ce soit.', { quote: POSTS[0] }));
const FORBIDDEN = { promo: 'publicité' };          // tenu dans l'observatoire, onglet Catalogues
const drafts = new Map();
const blocked = new Set();
const sent = [];
const prefs = { mention: 'tous' };
let subject = null;
let redraw = () => {};

const mentionable = (p) => !blocked.has(p.id) && (ACCEPTS[p.id] === undefined || (ACCEPTS[p.id] === 'amis' && FRIEND.includes(p.id)));
const reachable = (name) => PIRATES.find((p) => p.name === name && mentionable(p));
const who = (id) => (id === 'toi' ? ME : byId(id));
const mayAnswer = (p) => p.who === 'toi' || p.reply === 'tous' || (p.reply === 'amis' && FRIEND.includes(p.who)) || (p.reply === 'cites' && mentions(p.text).includes(ME.name));
const rich = (text) => pieces(text).map((x) => {
  if (x.topic) return h('button', { type: 'button', className: 'pb-topic', onclick: () => open(x.topic) }, x.text);
  const p = x.mention && (reachable(x.mention) || (x.mention === ME.name && ME));
  return p ? link('pirate', { pirate: p.id }, { className: 'sl-at' }, x.text) : x.text;
});
function open(key) { subject = key; if ($('dialog').open) $('dialog').close(); redraw(1); $('publications').querySelector('.pb-subject')?.focus(); }

// Une source citée : titre, auteur, idée reformulée. Une théorie montre toujours son Décodage.
function reference(id) {
  const x = SOURCES[id];
  return h('button', { type: 'button', className: 'pb-ref', onclick: () => sheet(x.title, [demo('P2'), h('p', { className: 'px-sub' }, `${x.kind} · ${x.author} · source validée`), h('h3', {}, 'L’idée, avec nos mots'), h('p', {}, x.about),
    x.theory && h('h3', {}, 'Décodage'), x.theory && h('p', {}, x.theory), h('p', { className: 'px-sub' }, 'Sur le vrai site, ce bouton ouvre la source dans WAKE_UP, selon tes droits.')]) },
  icon('chaine'), h('span', {}, h('b', {}, x.idea ? `Inspiré de ${x.title}, ${x.author}` : `${x.title}, ${x.author}`), h('small', {}, x.theory ? `Théorie · Décodage : ${x.theory}` : `${x.kind} · source validée`)));
}
const small = (p) => (p.removed || blocked.has(p.who) ? h('p', { className: 'sl-quote' }, p.removed ? 'Publication retirée.' : 'Publication non disponible.')
  : h('div', { className: 'sl-quote' }, h('b', {}, p.who === 'toi' ? 'Toi' : who(p.who).name), p.edited ? ' · modifié' : '', h('p', {}, p.text)));

function card(p, answer = false) {
  if (p.removed) return h('article', { className: 'px-box sl-gone' }, h('p', {}, p.removed === 'auteur' ? 'Publication retirée par son auteur.' : `Publication retirée par la modération. Motif : ${p.reason.toLowerCase()}.`));
  const me = p.who === 'toi';
  const name = me ? 'Toi' : who(p.who).name;
  const likes = Object.entries(p.likes).filter(([, list]) => list.length);
  const like = (e) => { const list = p.likes[e] ?? []; p.likes[e] = list.includes('toi') ? list.filter((x) => x !== 'toi') : [...list, 'toi']; redraw(); };
  return h('article', { className: 'px-post', 'aria-label': `Publication de ${name}` }, face(who(p.who)), h('div', { className: 'body' },
    h('div', { className: 'who' }, h('p', {}, link('pirate', { pirate: p.who }, {}, name), ' ', badge(who(p.who).badge), h('span', { className: 'px-dim' }, ` · ${ago(p.minutes)}${p.edited ? ` · modifié le ${p.edited}` : ''}${p.scope === 'amis' ? ' · amis seulement' : ''}${p.pinned ? ' · épinglée' : ''}`)),
      h('button', { type: 'button', className: 'px-x', 'aria-label': `Options de la publication de ${name} : ${p.text.slice(0, 30)}`, onclick: () => options(p, answer) }, icon('points'))),
    p.waiting ? h('p', { className: 'px-guide' }, h('strong', {}, 'En attente. '), 'Toi seul la vois. Une personne va la relire. Tu peux aussi la reformuler.') : null,
    p.text ? h('p', { className: 'pb-text' }, rich(p.text)) : null, p.chain ? h('ol', { className: 'pb-chain' }, p.chain.map((t) => h('li', {}, rich(t)))) : null, p.file ? fileCard(FILES[p.file] ?? p.file, { mine: me }) : null, p.quote ? small(p.quote) : null, p.ref ? reference(p.ref) : null,
    likes.length ? h('div', { className: 'sl-under' }, likes.map(([e, list]) => h('button', { type: 'button', className: 'px-chip', 'aria-pressed': String(list.includes('toi')), 'aria-label': `${EMOJIS.find(([x]) => x === e)[1]} : ${list.length}`, onclick: () => like(e) }, `${e} ${list.length}`))) : null,
    p.waiting ? null : h('div', { className: 'px-react' }, answer ? null : h('button', { type: 'button', onclick: () => talk(p) }, icon('message'), 'Répondre', p.answers.length ? ` ${p.answers.length}` : ''),
      answer || p.scope === 'amis' ? null : h('button', { type: 'button', onclick: () => share(p) }, icon('haut'), 'Reprendre', p.shares.length ? ` ${p.shares.length}` : ''),
      h('button', { type: 'button', onclick: () => sheet('Réagir', [h('div', { className: 'px-tags', role: 'group', 'aria-label': 'Réagir' }, EMOJIS.map(([e, label]) => h('button', { type: 'button', className: 'px-chip', 'aria-label': `Réagir : ${label}`, onclick: () => { $('dialog').close(); like(e); } }, e)))]) }, icon('coeur'), 'Réagir'))));
}
function share(p) {
  const mine = p.shares.includes('toi');
  sheet('Reprendre', [demo('P2'), h('p', { className: 'px-sub' }, 'Si l’auteur retire sa publication, elle disparaît aussi de ta reprise.'),
    button(mine ? 'Annuler ma reprise' : 'Reprendre telle quelle', () => { p.shares = mine ? p.shares.filter((x) => x !== 'toi') : [...p.shares, 'toi']; $('dialog').close(); redraw(); say(mine ? 'Reprise annulée.' : 'Reprise. Tes abonnés la verront (démo).'); }, 'primary'),
    button('Citer, avec ton mot', () => sheet('Citer', composer(`cite-${p.id}`, { quote: p })))]);
}
function talk(p) {
  sheet('Réponses', [demo('P2'), small(p), h('div', { className: 'px-feed' }, p.answers.filter((x) => !blocked.has(x.who)).map((x) => card(x, true))),
    ...(mayAnswer(p) ? composer(`rep-${p.id}`, { parent: p }) : [h('p', { className: 'px-guide' }, h('strong', {}, 'Réponses limitées. '), `L’auteur a choisi : ${REPLY[p.reply].toLowerCase()}.`)])]);
}
function options(p, answer) {
  const me = p.who === 'toi';
  const act = (text, action, kind) => button(text, () => { $('dialog').close(); action(); }, kind);
  const late = p.minutes > WINDOW;
  sheet('Cette publication', me ? [
    late ? h('p', { className: 'px-sub' }, `Une publication se modifie pendant ${WINDOW} minutes. Ce délai est passé.`) : button('Modifier', () => edit(p)),
    !answer && act(p.pinned ? 'Ne plus épingler' : 'Épingler sur ma page', () => { const on = !p.pinned; POSTS.forEach((x) => { if (x.who === 'toi') x.pinned = false; }); p.pinned = on; redraw(); say(on ? 'Épinglée. Une seule à la fois.' : 'Retirée de l’épingle.'); }),
    !answer && !p.waiting && button('Ajouter une suite', () => sheet('Ajouter une suite', composer(`suite-${p.id}`, { chain: p }))),
    act('Supprimer', () => { Object.assign(p, { removed: 'auteur', text: '', chain: null, file: null, ref: null, quote: null }); redraw(); say('Publication retirée partout, reprises comprises.'); }, 'danger'),
  ] : [act('Signaler', () => report(`publication de ${who(p.who).name}`), 'danger'), act(`Bloquer ${who(p.who).name}`, () => { blocked.add(p.who); redraw(); say(`${who(p.who).name} est bloqué. Personne n’est prévenu.`); }, 'danger')]);
}
function edit(p) {
  const area = h('textarea', { id: 'corriger', rows: 4, maxLength: MAX, value: p.text });
  const error = h('p', { className: 'px-error', role: 'alert' });
  sheet('Modifier', [h('p', { className: 'px-sub' }, 'La marque « modifié » sera visible. L’ancienne version est gardée pour la modération seulement.'), h('div', { className: 'px-field' }, h('label', { htmlFor: 'corriger' }, 'Ta publication'), area), error,
    button('Garder', () => { const c = check(area.value.trim()); if (c.stop) { error.textContent = c.stop; return; } Object.assign(p, { text: area.value.trim(), edited: new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }), waiting: Boolean(c.source) }); $('dialog').close(); redraw(); }, 'primary')]);
}

// Ce que la base refusera (stop) ou mettra en attente (source).
function check(text, attached = false) {
  const found = topics(text);
  const wrong = found.find((t) => FORBIDDEN[t]);
  const stop = !text && !attached ? 'Écris un mot, ou joins un fichier.' : size(text) > MAX ? `${size(text)} signes : ${MAX} au plus.` : found.length > MAX_TOPICS ? `${found.length} sujets : ${MAX_TOPICS} au plus.` : mentions(text).length > MAX_MENTIONS ? `${MAX_MENTIONS} mentions au plus.` : wrong ? `Le sujet #${wrong} est interdit. Motif : ${FORBIDDEN[wrong]}.` : '';
  return { stop, source: Object.values(SOURCES).find((x) => x.text && sharedRun(text, x.text)) };
}
const load = () => { try { return sessionStorage.getItem('demo-brouillon') ?? ''; } catch { return ''; } };
const keep = (text) => { try { if (text) sessionStorage.setItem('demo-brouillon', text); else sessionStorage.removeItem('demo-brouillon'); } catch { /* stockage refusé : le brouillon reste en mémoire */ } };

function composer(key, { parent = null, quote = null, chain = null } = {}) {
  if (!drafts.has(key)) drafts.set(key, { text: key === 'fil' ? load() : '', scope: 'tous', reply: 'tous', file: null, ref: null });
  const d = drafts.get(key);
  const id = `ecrire-${key}`;
  const count = h('span', { id: `${id}-compte`, className: 'px-dim' });
  const notes = h('div', { className: 'pb-notes', 'aria-live': 'polite' });
  const names = h('div', { className: 'pb-names', role: 'group', 'aria-label': 'Pirates à mentionner', hidden: true });
  const error = h('p', { className: 'px-error', role: 'alert' });
  const extras = h('div', { className: 'pb-notes' });
  const area = h('textarea', { id, rows: parent ? 2 : 3, value: d.text, 'aria-describedby': `${id}-compte`, oninput: () => update(true),
    onkeydown: (event) => { if (names.hidden) return; if (event.key === 'ArrowDown') { event.preventDefault(); names.querySelector('button').focus(); } if (event.key === 'Escape') { event.preventDefault(); names.hidden = true; } } });
  function suggest() {
    const typed = area.value.slice(0, area.selectionStart).match(/(?:^|[\s(])@([A-Za-z0-9_.-]{0,24})$/);
    const q = typed && typed[1].toLowerCase();
    const hits = typed ? PIRATES.filter((p) => mentionable(p) && (p.name.startsWith(q) || p.id.startsWith(q))).slice(0, 5) : [];
    names.hidden = !hits.length;
    names.replaceChildren(...hits.map((p) => h('button', { type: 'button', className: 'px-chip', onclick: () => { const end = area.selectionStart; const start = end - typed[1].length; area.setRangeText(`${p.name} `, start, end, 'end'); names.hidden = true; area.focus(); update(); },
      onkeydown: (event) => { const next = { ArrowDown: event.currentTarget.nextSibling, ArrowUp: event.currentTarget.previousSibling ?? area }[event.key]; if (next) { event.preventDefault(); next.focus(); } if (event.key === 'Escape') { event.preventDefault(); names.hidden = true; area.focus(); } } }, face(p, 's'), p.name)));
  }
  function update(typing = false) {
    d.text = area.value;
    if (key === 'fil') keep(d.text);
    const left = MAX - size(d.text);
    count.textContent = left < 0 ? `${-left} signes en trop` : `${left} signes restants sur ${MAX}`;
    count.className = left < 0 ? 'down' : 'px-dim';
    const c = check(d.text.trim(), true);
    const lost = mentions(typing ? d.text.replace(/@[\w.-]*$/, '') : d.text).some((name) => !reachable(name));
    notes.replaceChildren(...[topics(d.text).length ? `Sujets : ${topics(d.text).map((t) => `#${t}`).join(', ')}` : '', lost && 'Un nom restera du texte simple : il n’existe pas, ou il ne peut pas être mentionné.', c.stop,
      c.source && `Cinq mots de suite viennent de « ${c.source.title} ». Reformule avec tes mots, sinon la publication attendra une relecture.`].filter(Boolean).map((t) => h('p', { className: 'px-sub' }, t)));
    if (typing) suggest();
  }
  function drawExtras() {
    extras.replaceChildren(...[d.file && h('div', {}, fileCard(d.file, { mine: true }), button('Retirer le fichier', () => { d.file = null; drawExtras(); })), d.ref && h('div', {}, reference(d.ref), button('Retirer la source', () => { d.ref = null; drawExtras(); }))].filter(Boolean));
  }
  const choose = (name, label, values) => { const field = h('select', { id: `${id}-${name}`, value: d[name], onchange: () => { d[name] = field.value; } }, Object.entries(values).map(([v, t]) => h('option', { value: v, selected: v === d[name] }, t))); return h('div', { className: 'px-field' }, h('label', { htmlFor: field.id }, label), field); };
  // Une fenêtre ouverte depuis une autre la remplace : on revient ensuite au même brouillon.
  const back = () => { if (parent) talk(parent); else if (quote) sheet('Citer', composer(key, { quote })); else if (chain) sheet('Ajouter une suite', composer(key, { chain })); else { $('dialog').close(); redraw(); $(id)?.focus(); } };
  function preview() {
    const text = area.value.trim();
    const c = check(text, Boolean(d.file || quote));
    if (c.stop) { error.textContent = c.stop; area.focus(); return; }
    const p = post('toi', 0, text, { scope: d.scope, reply: d.reply, file: d.file, ref: d.ref, quote, waiting: Boolean(c.source) });
    sheet('Aperçu', [demo('P2'), h('div', { className: 'pb-preview' }, h('b', {}, 'Toi'), text ? h('p', { className: 'pb-text' }, pieces(text).map((x) => (x.topic || (x.mention && reachable(x.mention)) ? h('b', { className: 'sl-at' }, x.text) : x.text))) : null, d.file ? fileCard(d.file, { mine: true }) : null, quote ? small(quote) : null, d.ref ? reference(d.ref) : null),
      h('p', { className: 'px-sub' }, parent ? 'Ta réponse sera lue par ceux qui voient la publication.' : `Lue par : ${SCOPE[d.scope].toLowerCase()}. Peuvent répondre : ${REPLY[d.reply].toLowerCase()}.`),
      c.source ? h('p', { className: 'px-guide' }, h('strong', {}, 'Relecture. '), `Un passage ressemble à « ${c.source.title} ». La base la gardera en attente.`) : null,
      h('div', { className: 'px-actions' }, button(c.source ? 'Envoyer à la relecture' : 'Publier', () => {
        const now = Date.now();
        if (sent.filter((t) => now - t < 60_000).length >= 5) { say('Cinq publications par minute au plus. Attends un peu : ton brouillon est gardé.'); return; }
        sent.push(now);
        if (parent) parent.answers.push(p); else if (chain && !p.waiting) chain.chain = [...(chain.chain ?? []), text]; else POSTS.unshift(p);
        drafts.delete(key); if (key === 'fil') keep('');
        $('dialog').close(); subject = null; redraw(0);
        say(p.waiting ? 'En attente de relecture. Toi seul la vois.' : 'Publié (démo, rien n’est envoyé).');
      }, 'primary'), button('Revenir au texte', back))]);
  }
  update(); drawExtras();
  const pick = () => sheet('Joindre un fichier', [demo('P2'), h('p', { className: 'px-sub' }, 'Images et PDF seulement, pour commencer.'), ...picker((item) => { if (!['image', 'pdf'].includes(item.kind)) { say('Images et PDF seulement.'); return; } d.file = item; back(); }, 'piece-publication'), button('Revenir au texte', back)]);
  const cite = () => sheet('Citer une source', [demo('P2'), h('p', { className: 'px-sub' }, 'Seulement des sources déjà validées dans l’observatoire. Écris l’idée avec tes mots, sans recopier.'), ...Object.entries(SOURCES).map(([k, x]) => button(`${x.title}, ${x.author}${x.theory ? ' (théorie, avec son Décodage)' : ''}`, () => { d.ref = k; back(); })), button('Revenir au texte', back)]);
  return [quote ? small(quote) : null, h('div', { className: 'px-field pb-write' }, h('label', { htmlFor: id }, parent ? 'Ta réponse' : chain ? 'La suite' : 'Ta publication'), area, names, count), notes, extras, error,
    parent || chain ? null : h('div', { className: 'pb-two' }, choose('scope', 'Qui peut lire', SCOPE), choose('reply', 'Qui peut répondre', REPLY)),
    h('div', { className: 'px-actions' }, chain ? null : button('Joindre un fichier', pick), chain ? null : button('Citer une source', cite), button('Voir l’aperçu', preview, 'primary'))].filter(Boolean);
}

const visible = () => POSTS.filter((p) => !blocked.has(p.who));
function feed() {
  return [h('section', { className: 'px-box' }, h('h2', {}, 'Écrire ', demo('P2')), ...composer('fil')), h('div', { className: 'px-feed' }, visible().map((p) => card(p)))];
}
function subjects() {
  const hot = trending(POSTS, (id) => ({ days: DAYS[id] }), { hidden: Object.keys(FORBIDDEN) });
  const field = h('input', { id: 'chercher-sujet', type: 'search', maxLength: 41 });
  const found = subject ? visible().filter((p) => !p.removed && !p.waiting && topics([p.text, ...(p.chain ?? [])].join('\n')).includes(subject)) : [];
  return [h('form', { className: 'px-box px-field', onsubmit: (event) => { event.preventDefault(); const key = topicKey(field.value.trim()); if (key) open(key); else say('Un sujet : 2 à 30 lettres, chiffres ou tirets bas.'); } }, h('label', { htmlFor: 'chercher-sujet' }, 'Ouvrir un sujet'), field, h('button', { type: 'submit', className: 'button' }, 'Ouvrir')),
    subject ? box(h('span', { className: 'pb-subject', tabindex: '-1' }, `#${subject}`), [demo('P2')], FORBIDDEN[subject] ? h('p', {}, `Ce sujet est interdit. Motif : ${FORBIDDEN[subject]}.`) : h('p', { className: 'px-sub' }, 'Tu vois seulement les publications que tu as le droit de lire.')) : null,
    subject && !FORBIDDEN[subject] ? h('div', { className: 'px-feed' }, found.length ? found.map((p) => card(p)) : h('p', { className: 'px-box px-empty' }, 'Aucune publication sur ce sujet. Écris la première.')) : null,
    box('Sujets en vue', [demo('P3')], h('ul', { className: 'px-list', role: 'list' }, hot.map((x) => h('li', {}, h('button', { type: 'button', className: 'px-row', onclick: () => open(x.key) }, h('b', {}, `#${x.key}`), h('span', { className: 'end px-dim' }, `${x.members} membres`))))), h('p', { className: 'px-sub' }, 'Un membre compte une fois. Les comptes de moins de 14 jours et les robots ne comptent pas. ', todo()))].filter(Boolean);
}
function mine() {
  const all = POSTS.filter((p) => p.who === 'toi').sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  return [h('p', { className: 'px-sub' }, demo('P2'), ' L’épinglée vient en premier, sur ta page aussi.'), h('div', { className: 'px-feed' }, all.length ? all.map((p) => card(p)) : h('p', { className: 'px-empty' }, 'Rien encore.'))];
}
function settings() {
  const pick = h('select', { id: 'qui-mentionne', onchange: () => { prefs.mention = pick.value; say('Réglage gardé (démo).'); } }, [['tous', 'Tout le monde'], ['amis', 'Mes amis seulement'], ['personne', 'Personne']].map(([v, t]) => h('option', { value: v, selected: v === prefs.mention }, t)));
  return [box('Mentions', [demo('P2')], h('div', { className: 'px-field' }, h('label', { htmlFor: 'qui-mentionne' }, 'Qui peut me mentionner'), pick), h('p', { className: 'px-sub' }, 'Celui qui n’a pas le droit voit la même chose que si ton pseudo n’existait pas. Un membre bloqué ne peut jamais te mentionner.')),
    box('Ce que la base limite', [demo('P2')], h('ul', {}, [`${MAX} signes par publication`, `${MAX_TOPICS} sujets et ${MAX_MENTIONS} mentions au plus`, `${WINDOW} minutes pour modifier`, '5 publications par minute, 30 par jour'].map((t) => h('li', {}, t))), todo())];
}
export function publications() {
  subject = null;
  const [list, panel] = tabs('Publications', [['Le fil', 'message'], ['Sujets', 'tendance'], ['Les miennes', 'pirates'], ['Réglages', 'filtre']], (i) => [feed, subjects, mine, settings][i]());
  redraw = (i = [...list.children].findIndex((b) => b.getAttribute('aria-selected') === 'true')) => { const y = window.scrollY; list.children[i].click(); window.scrollTo(0, y); };
  return [backHead('publications', 'Publications', help('Écrire aux membres, mentionner avec @, classer avec #, citer une source validée.', 'Rien n’est chiffré. Une publication se modifie pendant 10 minutes, puis se supprime seulement.', 'Écris avec tes mots : aucun texte protégé recopié. Signaler et Bloquer sont sur chaque publication.')),
    guide('écris une phrase, tape @ pour mentionner, # pour classer, puis regarde l’aperçu.'), list, panel];
}
