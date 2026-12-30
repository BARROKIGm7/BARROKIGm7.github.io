// Les salons (docs/SALONS.md) : liste, fil et présents. Tout reste en mémoire, rien n'est envoyé.
import { ME, byId } from './data.js';
import { FILES, fileCard, picker } from './fichiers.js';
import { plain } from './lib.js';
import { bubble } from './personnage.js';
import { $, backHead, badge, box, button, demo, guide, h, help, icon, link, report, say, sheet, sr, todo } from './ui.js';

const EMOJIS = [['✨', 'étincelle'], ['🧭', 'boussole'], ['🔥', 'feu'], ['👀', 'yeux'], ['💚', 'cœur vert']];
const ROLES = { fondateur: 'Fondateur', moderateur: 'Modérateur', membre: 'Membre', lecteur: 'Lecteur seul' };
const RIGHTS = [['Lire', 1, 1, 1, 1], ['Écrire, réagir', 1, 1, 1, 0], ['Envoyer un fichier', 1, 1, 1, 0], ['Épingler', 1, 1, 0, 0], ['Inviter', 1, 1, 0, 0], ['Exclure du salon', 1, 1, 0, 0], ['Changer les rôles, fermer le salon', 1, 0, 0, 0]];
const KINDS = { ouvert: 'Ouverts à tous', galaxie: 'Galaxies et domaines', equipage: 'Équipages', direct: 'Messages directs' };
let ids = 0;
const line = (who, at, text, more = {}) => ({ id: `m${ids += 1}`, who, at, text, likes: {}, thread: [], ...more });
const SALONS = [
  { id: 'place', kind: 'ouvert', name: 'La grande place', about: 'Pour se dire bonjour et demander son chemin.', icon: 'pirates', role: 'membre', unread: 2, notify: 'mentions', slow: 0, people: ['lyra', 'altair', 'nova', 'orion', 'rigel', 'toi'],
    pin: 'Une info te choque ? Cherche sa source avant de la partager.',
    lines: [line('rigel', '20:41', 'Bienvenue aux nouveaux. Commencez par l’énigme d’accueil.', { likes: { '✨': ['lyra', 'nova'] } }), line('nova', '20:44', 'Quelqu’un a trouvé la date de la photo du phare ?', { thread: [line('orion', '20:46', 'L’ombre dit fin d’après-midi, déjà.'), line('nova', '20:47', 'Bien vu, je note.')] }),
      line('altair', '20:52', 'Oui, dans les archives du port.', { reply: 'nova', quote: 'Quelqu’un a trouvé la date de la photo du phare ?', file: 'image' }), line('cassio', '20:55', '', { removed: true }), line('lyra', '21:02', '@demo_toi tu avais raison pour la source.', { mention: true, edited: true })] },
  { id: 'aide', kind: 'ouvert', name: 'Le quai des questions', about: 'Aucune question n’est bête.', icon: 'aide', role: 'membre', unread: 0, notify: 'rien', slow: 30, people: ['rigel', 'mira', 'toi'], pin: 'Dis ce que tu as déjà essayé.', lines: [line('mira', '18:10', 'Où se trouve le Décodage d’un extrait ?'), line('rigel', '18:12', 'Juste sous l’extrait : deuxième couche.')] },
  { id: 'defense', kind: 'galaxie', name: 'Défense', about: 'Cybersécurité défensive, sur soi ou avec autorisation.', icon: 'bouclier', role: 'moderateur', unread: 0, notify: 'tout', slow: 10, people: ['orion', 'altair', 'toi'], pin: 'Jamais de test sans accord écrit.', lines: [line('orion', '19:30', 'Votre méthode pour trier des alertes ?'), line('toi', '19:34', 'Je garde l’heure, la source et le doute.')] },
  { id: 'symboles', kind: 'galaxie', name: 'Symboles', about: 'Histoire des signes, avec les sources.', icon: 'epreuve', role: null, people: ['orion', 'lyra'], pin: '', lines: [] },
  { id: 'nebuleuse', kind: 'equipage', name: 'Équipage Nébuleuse', about: 'Privé, sur invitation.', icon: 'equipage', role: 'fondateur', unread: 1, notify: 'tout', slow: 0, people: ['lyra', 'nova', 'toi'], pin: 'Réunion samedi : trois sources chacun.', lines: [line('nova', 'hier', 'J’ai deux sources sur trois.')] },
  { id: 'dm-lyra', kind: 'direct', name: 'demo_lyra', about: 'Entre amis seulement.', icon: 'message', role: 'membre', unread: 0, notify: 'tout', slow: 0, people: ['lyra', 'toi'], pin: '', lines: [line('lyra', '21:05', 'Regarde la page 12, tout est là.', { file: 'pdf' }), line('toi', '21:07', 'Merci, je lis ce soir.')] },
];
const drafts = new Map();
const blocked = new Set();
const prefs = { typing: false, seen: false, suggest: true };
let current = null;
let older = 0;
let sanction = false;
const MORE = ['Première traversée, bonjour à tous.', 'Le vent se lève sur la nébuleuse.', 'Source ajoutée au carnet.', 'Relu, et corrigé.'];

const role = (salon) => (sanction ? 'lecteur' : salon.role);
const writes = (salon) => ['fondateur', 'moderateur', 'membre'].includes(role(salon));
const rules = (salon) => ['fondateur', 'moderateur'].includes(role(salon));

export function salons() {
  const list = h('nav', { className: 'sl-list', 'aria-label': 'Salons' });
  const main = h('section', { className: 'sl-main', 'aria-label': 'Fil du salon' });
  const side = h('aside', { className: 'sl-side', 'aria-label': 'Présents' });
  const root = h('div', { className: 'sl' }, list, main, side);

  function open(id) {
    current = SALONS.find((x) => x.id === id) ?? null;
    older = 0;
    root.classList.toggle('in', Boolean(current));
    drawMain(); drawList(); drawSide();
    if (current) main.querySelector('h2')?.focus();
  }
  function drawList() {
    list.replaceChildren(...Object.entries(KINDS).map(([kind, label]) => h('div', {}, h('h2', {}, label), h('ul', { role: 'list' }, SALONS.filter((x) => x.kind === kind).map((x) => h('li', {}, h('button', { type: 'button', className: 'sl-room', 'aria-current': x === current ? 'true' : false, onclick: () => open(x.id) },
      x.kind === 'direct' ? bubble(x.people[0]) : h('span', { className: 'px-round' }, icon(x.icon)), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, x.name), h('span', { className: 'px-dim px-cut' }, x.role ? x.about : 'À rejoindre')),
      x.notify === 'rien' ? h('span', { className: 'px-dim' }, 'sourdine') : x.unread ? h('span', { className: 'sl-count' }, String(x.unread), sr(' non lus')) : null)))))),
    h('div', { className: 'px-actions' }, button('Créer un salon', create), button('Mes réglages', settings)));
  }
  const create = () => sheet('Créer un salon', [demo('P2'), h('p', {}, 'Rejoindre : dès le premier jour. Créer un salon de domaine : niveau 6. Créer un équipage et son salon : niveau 9.'), h('p', {}, `Tu es au niveau ${ME.level} : encore deux niveaux avant de créer.`), h('p', {}, todo('niveaux à valider par Eykem')), h('a', { className: 'button', href: '#evolution' }, 'Voir les niveaux')]);
  function settings() {
    const check = (key, text) => h('label', { className: 'px-check' }, h('input', { type: 'checkbox', checked: prefs[key], onchange: (event) => { prefs[key] = event.target.checked; if (current) drawSide(); } }), h('span', {}, text));
    sheet('Mes réglages des salons', [demo('P2'), check('typing', 'Montrer « en train d’écrire… »'), check('seen', 'Montrer « vu » quand je lis'), check('suggest', 'Me proposer des pirates proches, et me proposer à eux'),
      h('p', { className: 'px-sub' }, 'Les deux premiers sont coupés par défaut. Coupés, tu ne vois pas non plus ceux des autres. Personne n’est prévenu de ton choix.')]);
  }
  function options(m) {
    const p = m.who === 'toi' ? ME : byId(m.who);
    const mine = m.who === 'toi';
    const act = (text, action, kind) => button(text, () => { $('dialog').close(); action(); }, kind);
    sheet('Ce message', [h('p', { className: 'px-sub' }, m.text.slice(0, 90)), writes(current) && act('Répondre', () => { drafts.set(`${current.id}-reply`, m); drawMain(); main.querySelector('textarea')?.focus(); }), h('div', { className: 'px-tags', role: 'group', 'aria-label': 'Réagir' }, writes(current) ? EMOJIS.map(([e, name]) => h('button', { type: 'button', className: 'px-chip', 'aria-label': `Réagir : ${name}`, onclick: () => { $('dialog').close(); react(m, e); } }, e)) : null),
      act('Ouvrir le fil', () => thread(m)), rules(current) && act('Épingler en haut du salon', () => { current.pin = m.text; drawMain(); say('Message épinglé.'); }),
      mine && act('Modifier', () => { const area = h('textarea', { id: 'correction', rows: 3, maxLength: 1000, value: m.text }); sheet('Modifier ton message', [h('div', { className: 'px-field' }, h('label', { htmlFor: 'correction' }, 'Ton message'), area), button('Garder', () => { m.text = area.value.trim() || m.text; m.edited = true; $('dialog').close(); drawMain(); }, 'primary')]); }),
      mine && act('Supprimer', () => { current.lines = current.lines.filter((x) => x !== m); drawMain(); say('Message supprimé.'); }, 'danger'),
      !mine && act('Signaler ce message', () => report(`message de ${p.name}`), 'danger'), !mine && act(`Bloquer ${p.name}`, () => { blocked.add(m.who); drawMain(); drawSide(); say(`${p.name} est bloqué. Personne n’est prévenu.`); }, 'danger')]);
  }
  function react(m, e) { const who = m.likes[e] ?? []; m.likes[e] = who.includes('toi') ? who.filter((x) => x !== 'toi') : [...who, 'toi']; drawMain(); }
  function thread(m) {
    const field = h('input', { 'aria-label': 'Réponse dans le fil', maxLength: 1000, autocomplete: 'off' });
    const all = h('ol', { className: 'sl-lines' }, [m, ...m.thread].map((x) => row(x, true)));
    sheet('Fil de réponses', [demo('P2'), all, writes(current) ? h('form', { className: 'px-say', onsubmit: (event) => { event.preventDefault(); if (!field.value.trim()) return; const x = line('toi', 'maintenant', field.value.trim()); m.thread.push(x); all.append(row(x, true)); field.value = ''; drawMain(); } }, field, h('button', { type: 'submit', className: 'px-round', 'aria-label': 'Répondre dans le fil' }, icon('envoyer'))) : null]);
  }
  const words = (text) => text.split(/(@demo_\w+)/).map((t) => (t.startsWith('@demo_') ? h('b', { className: 'sl-at' }, t) : t));
  function row(m, inThread = false) {
    if (m.removed) return h('li', { className: 'sl-gone' }, 'Message retiré par la modération.');
    const p = m.who === 'toi' ? ME : byId(m.who);
    return h('li', { className: `sl-line ${m.mention ? 'mention' : ''}` }, bubble(m.who, m.who === 'nova' ? 'recherche' : 'repos'), h('div', { className: 'px-lines' },
      h('p', { className: 'sl-who' }, h('b', {}, m.who === 'toi' ? 'Toi' : p.name), badge(p.badge), h('small', {}, m.at, m.edited ? ' · modifié' : '', m.state === 'refus' ? ' · refusé' : '')),
      m.quote ? h('p', { className: 'sl-quote' }, `${m.reply === 'toi' ? 'Toi' : `demo_${m.reply}`} : ${m.quote}`) : null, m.text ? h('p', {}, words(m.text)) : null, m.file ? fileCard(FILES[m.file] ?? m.file, { mine: m.who === 'toi' }) : null,
      inThread ? null : h('div', { className: 'sl-under' }, Object.entries(m.likes).filter(([, who]) => who.length).map(([e, who]) => h('button', { type: 'button', className: 'px-chip', disabled: !writes(current), 'aria-pressed': String(who.includes('toi')), 'aria-label': `${EMOJIS.find(([x]) => x === e)[1]} : ${who.length}`, onclick: () => react(m, e) }, `${e} ${who.length}`)), m.thread.length ? h('button', { type: 'button', className: 'px-chip', onclick: () => thread(m) }, `${m.thread.length} réponse${m.thread.length > 1 ? 's' : ''}`) : null)),
    inThread ? null : h('button', { type: 'button', className: 'px-x', 'aria-label': `Options du message de ${m.who === 'toi' ? 'toi' : p.name} : ${m.text.slice(0, 40)}`, onclick: () => options(m) }, icon('points')));
  }
  function drawMain() {
    if (!current) { main.replaceChildren(h('p', { className: 'px-empty' }, 'Choisis un salon dans la liste.')); return; }
    const salon = current;
    const head = h('header', { className: 'sl-head' }, h('button', { type: 'button', className: 'px-round sl-back', 'aria-label': 'Retour aux salons', onclick: () => { open(null); list.querySelector('button').focus(); } }, icon('retour')), h('div', { className: 'px-lines' }, h('h2', { tabindex: '-1' }, salon.name, ' ', demo('P2')), h('p', { className: 'px-sub' }, salon.role ? `${ROLES[role(salon)]} · ${salon.slow ? `mode lent, ${salon.slow} s` : 'pas de mode lent'}` : salon.about)),
      salon.role ? h('div', { className: 'px-tools' }, h('button', { type: 'button', 'aria-label': 'Chercher dans ce salon', onclick: search }, icon('longue-vue')), h('button', { type: 'button', 'aria-label': 'Réglages de ce salon', onclick: manage }, icon('points'))) : null);
    if (!salon.role) { main.replaceChildren(head, h('p', {}, 'Tu ne lis un salon qu’après l’avoir rejoint : la base ne donne rien avant.'), button('Rejoindre', () => { Object.assign(salon, { role: 'membre', unread: 0, notify: 'mentions', slow: 0 }); salon.people.push('toi'); salon.lines.push(line('orion', '17:20', 'Le serpent qui se mord la queue : quelle est la plus ancienne source ?')); open(salon.id); say('Salon rejoint.'); }, 'primary')); return; }
    const all = h('ol', { className: 'sl-lines', 'aria-live': 'polite' });
    const shown = salon.lines.filter((m) => !blocked.has(m.who));
    const mark = shown.length - (salon.unread ?? 0);
    all.append(...Array.from({ length: older }, (_, i) => row(line(['orion', 'lyra', 'rigel'][i % 3], 'avant-hier', MORE[i % MORE.length]))), ...shown.flatMap((m, i) => (salon.unread && i === mark ? [h('li', { className: 'sl-new' }, 'Nouveaux messages'), row(m)] : [row(m)])));
    const waiting = drafts.get(`${salon.id}-reply`);
    const field = h('textarea', { rows: 1, maxLength: 1000, 'aria-label': `Message dans ${salon.name}`, placeholder: 'Ton message', value: drafts.get(salon.id) ?? '', oninput: () => drafts.set(salon.id, field.value), onkeydown: (event) => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit(); } } });
    const send = (m, box = null) => { salon.lines.push(m); drafts.delete(salon.id); drafts.delete(`${salon.id}-reply`); drawMain(); if (box) main.querySelector('textarea').focus(); };
    const form = h('form', { className: 'px-say', onsubmit: (event) => { event.preventDefault(); const text = field.value.trim(); if (!text) return; send(line('toi', 'maintenant', text, waiting ? { reply: waiting.who, quote: waiting.text } : {}), true); } },
      h('button', { type: 'button', className: 'px-round', 'aria-label': 'Joindre un fichier', onclick: () => sheet('Joindre un fichier', [demo('P2'), h('p', { className: 'px-sub' }, salon.kind === 'direct' ? 'Entre amis : tous les types de la liste.' : 'Dans les salons : images et PDF pendant le premier mois.'), ...picker((item) => { if (salon.kind !== 'direct' && !['image', 'pdf'].includes(item.kind)) { say('Dans un salon, images et PDF seulement pour l’instant.'); return; } $('dialog').close(); send(line('toi', 'maintenant', '', { file: item })); }, 'piece-salon')]) }, icon('coffre')), field, h('button', { type: 'submit', className: 'px-round', 'aria-label': 'Envoyer' }, icon('envoyer')));
    main.replaceChildren(head, salon.pin ? h('p', { className: 'sl-pin' }, h('b', {}, 'Épinglé '), salon.pin) : '', button('Voir les messages plus anciens', () => { older = Math.min(older + 30, 60); drawMain(); }), all,
      waiting ? h('p', { className: 'sl-quote' }, `Réponse à ${waiting.who === 'toi' ? 'toi' : `demo_${waiting.who}`} : ${waiting.text} `, button('Annuler', () => { drafts.delete(`${salon.id}-reply`); drawMain(); })) : '',
      prefs.typing && writes(salon) ? h('p', { className: 'px-sub' }, 'demo_lyra est en train d’écrire…') : '', writes(salon) ? form : h('p', { className: 'px-guide' }, h('strong', {}, 'Lecture seule. '), sanction ? 'Motif : « liens publicitaires répétés », jusqu’au 6 janvier. Tu peux contester dans les règles.' : 'Ton rôle ici est lecteur.'));
    salon.unread = 0;
  }
  function search() {
    const found = h('ul', { className: 'sl-found', role: 'list', 'aria-live': 'polite' });
    const field = h('input', { type: 'search', id: 'chercher-salon', oninput: () => { const q = plain(field.value); const hits = q.length < 2 ? [] : current.lines.filter((m) => !blocked.has(m.who) && plain(m.text).includes(q)); found.replaceChildren(...(hits.length ? hits.map((m) => h('li', {}, h('b', {}, m.who === 'toi' ? 'Toi' : `demo_${m.who}`), ` · ${m.at} · ${m.text}`)) : [h('li', { className: 'px-dim' }, q.length < 2 ? 'Deux lettres au moins.' : 'Rien trouvé.')])); } });
    sheet('Chercher dans ce salon', [h('div', { className: 'px-field' }, h('label', { htmlFor: 'chercher-salon' }, 'Mot à chercher'), field), found]);
  }
  function manage() {
    const salon = current;
    const notify = h('select', { id: 'alertes', onchange: () => { salon.notify = notify.value; drawList(); } }, [['tout', 'Tous les messages'], ['mentions', 'Mentions seulement'], ['rien', 'Rien (sourdine)']].map(([v, t]) => h('option', { value: v }, t)));
    notify.value = salon.notify;
    const slow = h('select', { id: 'lent', onchange: () => { salon.slow = Number(slow.value); drawMain(); } }, [0, 10, 30, 60, 300].map((n) => h('option', { value: n }, n ? `${n} secondes entre deux messages` : 'Coupé')));
    slow.value = salon.slow;
    sheet(salon.name, [h('p', {}, salon.about), h('div', { className: 'px-field' }, h('label', { htmlFor: 'alertes' }, 'Me prévenir'), notify), rules(salon) ? h('div', { className: 'px-field' }, h('label', { htmlFor: 'lent' }, 'Mode lent'), slow) : null, h('h3', {}, 'Qui peut faire quoi'),
      h('div', { className: 'px-scroll', tabindex: '0', role: 'region', 'aria-label': 'Droits par rôle' }, h('table', { className: 'px-table' }, h('thead', {}, h('tr', {}, ['Action', ...Object.values(ROLES)].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, RIGHTS.map(([name, ...yes]) => h('tr', {}, h('th', { scope: 'row' }, name), yes.map((y) => h('td', {}, y ? 'oui' : 'non'))))))),
      h('p', { className: 'px-sub' }, 'La base vérifie ces droits à chaque message.'), button('Quitter ce salon', () => { $('dialog').close(); salon.role = null; salon.people = salon.people.filter((x) => x !== 'toi'); open(null); say('Salon quitté.'); }, 'danger')]);
  }
  function drawSide() {
    if (!current?.role) { side.replaceChildren(); return; }
    const present = current.people.filter((id) => !blocked.has(id));
    side.replaceChildren(h('h2', {}, `Présents (${present.length})`), h('ul', { role: 'list' }, present.map((id) => h('li', {}, bubble(id), h('span', {}, id === 'toi' ? 'Toi' : `demo_${id}`), h('span', { className: 'px-dim' }, id === 'rigel' ? 'modérateur' : '')))), current.kind !== 'direct' && prefs.suggest ? near() : '');
  }
  function near() {
    const card = h('section', { className: 'sl-near' }, h('h3', {}, 'Proches de toi ', demo('P3')), h('p', {}, bubble('orion', 'content'), h('b', {}, ' demo_orion')), h('p', { className: 'px-sub' }, 'En commun : la défense, le rythme de nuit.'), h('div', { className: 'px-actions' }, button('Proposer un contact', () => { card.replaceChildren(h('p', {}, 'Proposition envoyée (démo). Sans réponse ou refusée, tu ne verras aucune différence.')); }), button('Pas maintenant', () => card.remove()), button('Ne plus rien me proposer', () => { prefs.suggest = false; card.remove(); say('Tu n’apparais plus dans les propositions. Réglable dans « Mes réglages ».'); })));
    return card;
  }
  const test = h('label', { className: 'px-check' }, h('input', { type: 'checkbox', checked: sanction, onchange: (event) => { sanction = event.target.checked; if (current) drawMain(); } }), h('span', {}, 'Démo : voir comme un membre sous sanction'));
  current = null;
  drawList(); drawMain();
  return [backHead('salons', 'Salons', help('Parler à plusieurs, par sujet, par équipage ou entre amis.', 'Les messages ne sont pas chiffrés de bout en bout. Un salon privé n’est lu par l’admin que si un message est signalé.', 'Signaler et Bloquer sont sur chaque message. Les règles du site s’appliquent partout.')),
    guide('choisis un salon. « La grande place » a deux nouveaux messages.'), root, box('Pour essayer', [demo('P2')], test, h('p', { className: 'px-sub' }, 'Durée proposée : 12 mois. ', todo())),
    h('p', { className: 'px-actions' }, link('personnage', {}, { className: 'button' }, 'Changer mon personnage'))];
}
