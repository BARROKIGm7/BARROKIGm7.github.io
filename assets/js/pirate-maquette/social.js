// Écrans des phases suivantes : évolution, règles, publication, registre, missions, amis, observatoire.
import { butinImage } from './art.js';
import { FILES, fileCard, fileGrid, filesAdmin, picker } from './fichiers.js';
import { ALERTS, BUTINS, CHAT, DECISIONS, FRIENDS, LEVELS, LOGINS, ME, MISSIONS, PIRATES, PRINCIPLES, REPORTS, ROOT, SEEN, TITLES, levelName, stepOf, variation, byButin, byId, cote } from './data.js';
import { ago, chain, compact, firstBroken, sha256, shortId } from './lib.js';
import { butinSvg } from './art.js';
import { countries, rights } from './membres.js';
import { matches, quizAdmin } from './quiz.js';
import { $, art, badge, backHead, box, button, coin, demo, face, guide, h, help, icon, link, list, move, points, reel, report, s, say, section, sheet, sr, state, tabs, todo } from './ui.js';

const steps = (items) => h('ol', { className: 'px-steps' }, items);

// --- Niveaux et ROOT : une seule progression --------------------------------
const next = () => LEVELS[ME.level + 1];
const missing = () => next().xp - ME.xp;
const xpBar = () => { const from = LEVELS[ME.level].xp; return h('div', { className: 'px-meter', role: 'progressbar', 'aria-label': 'XP vers le niveau suivant', 'aria-valuemin': String(from), 'aria-valuemax': String(next().xp), 'aria-valuenow': String(ME.xp) }, meter((ME.xp - from) / (next().xp - from))); };
function meter(part) { const bar = h('i'); bar.style.width = `${Math.round(part * 100)}%`; return bar; }
const dots = (done) => h('span', { className: 'px-dots', 'aria-hidden': 'true' }, Array.from({ length: 7 }, (_, k) => h('i', { className: k < done ? 'on' : '' })));
const levelsOf = (step) => step.levels.map((n) => `${n} ${TITLES[n]}`).join(' · ');
const check = (ok, text) => h('li', { className: ok ? 'done' : '' }, h('span', { className: 'no' }, ok ? icon('coche') : '…'), h('span', {}, text, sr(ok ? ' : fait' : ' : à faire')));
const conditions = () => steps([check(ME.xp >= next().xp, `XP : ${ME.xp} sur ${next().xp.toLocaleString('fr-FR')}`), check(ME.trials >= 3, `Épreuves 1 à 3 de l’étape : ${Math.min(ME.trials, 3)} sur 3`), check(ME.days >= next().days, `Ancienneté : ${ME.days} jours sur ${next().days}`), check(true, 'Bonne conduite : aucune sanction depuis 90 jours')]);

export function evolution() {
  return [backHead('evolution', 'Niveaux', help('Tes conditions pour avancer, et tous les niveaux.', 'Atteindre l’XP ne suffit pas : il faut aussi les épreuves, l’ancienneté et une bonne conduite.', 'Aucun niveau ni XP ne s’achète. La base vérifie tout.')),
    h('div', { className: 'px-two' }, box(`Niveau ${ME.level} · ${TITLES[ME.level]}`, [demo('P5')], xpBar(), h('h3', {}, `Pour devenir ${TITLES[ME.level + 1]}`), conditions(), h('div', { className: 'px-actions' }, h('a', { className: 'button primary', href: '#root' }, 'Continuer dans ROOT'), h('a', { className: 'button', href: '#code-pirate' }, 'Le code du pirate'))),
      box('Badges', [demo('P1')], h('p', {}, badge('verifie'), ' ', h('b', {}, 'Vérifié'), ' : une distinction que tu demandes toi-même. L’admin l’accorde ou la refuse, avec un motif. Aucun niveau ne l’exige.'), h('p', {}, badge('certifie'), ' ', h('b', {}, 'Certifié'), ' : possible dès le niveau 10, accordé et retiré par l’admin, avec un motif.'), h('p', { className: 'px-sub' }, 'Un badge ne s’achète pas.'), button('Demander la certification', () => say('Demande notée (démo). L’admin répondra avec un motif.')))),
    box('Les niveaux 0 à 12', [demo('P5'), todo('conditions à valider par Eykem')], steps(LEVELS.map((l, i) => h('li', { className: i < ME.level ? 'done' : i === 12 ? 'locked' : '', 'aria-current': i === ME.level ? 'step' : false }, h('span', { className: 'no' }, i === 12 ? icon('verrou') : i),
      h('details', { className: 'px-level', open: i === ME.level }, h('summary', {}, h('b', {}, `${i} ${TITLES[i]}`), h('span', { className: 'px-dim' }, ` ${ROOT[stepOf(i)].word} · ${l.xp.toLocaleString('fr-FR')} XP · ${l.days ? `${l.days} j` : 'dès le départ'}`)),
        h('p', {}, h('b', {}, 'Entrer : '), l.enter), h('p', {}, h('b', {}, 'Faire : '), l.act), h('p', {}, h('b', {}, 'Débloque : '), l.unlock), l.who ? h('p', {}, h('b', {}, 'Personnage : '), l.who) : null)))))];
}
// ROOT tel qu'il serait dans le hub, au-dessus de Galaxies. Le hub réel n'est pas modifié.
export function root() {
  const at = stepOf(ME.level);
  const step = ROOT[at];
  const line = h('p', { className: 'px-term' }, h('span', { 'aria-hidden': 'true' }, 'root@wappity:~# '), 'verifier --source "une rumeur" --avant-de-partager');
  return [backHead('root', 'ROOT, dans le hub', help('Le jeu : l’étape en cours, tes épreuves et ton prochain pas.', 'Une épreuve ne compte qu’une fois.', 'Chaque réussite est vérifiée par la base, jamais par la page.')),
    h('section', { className: 'px-hero', 'aria-label': 'Ton profil' }, h('div', { className: 'px-me' }, face(ME), h('span', {}, h('b', {}, ME.name), ' ', badge(ME.badge), h('br'), h('span', { className: 'px-dim' }, `niveau ${ME.level} · ${TITLES[ME.level]}`)))),
    h('section', { className: 'px-box px-game' }, h('h2', {}, 'ROOT', demo('P5')),
      h('div', { className: 'px-now' }, h('p', { className: 'px-dim' }, `Étape ${at + 1} sur 7`), h('p', { className: 'px-word' }, step.word), h('p', {}, step.text), h('p', { className: 'px-count' }, h('b', {}, `${ME.trials}/7`), dots(ME.trials), h('span', { className: 'px-dim' }, 'épreuves')), h('p', {}, `Prochaine : ${step.trials[ME.trials]}`),
        xpBar(), h('p', { className: 'px-sub' }, `Encore ${missing()} XP avant ${TITLES[ME.level + 1]}.`), h('a', { className: 'button primary px-go', href: '#missions' }, 'Continuer')),
      h('div', { className: 'px-termbox' }, h('p', { className: 'px-dim' }, 'terminal de ROOT · DÉMO · pilule rouge'), line),
      steps(ROOT.map((r, i) => { const last = i === 6; return h('li', { className: last ? 'locked' : i < at ? 'done' : '', 'aria-current': i === at ? 'step' : false }, h('span', { className: 'no' }, last ? icon('verrou') : i < at ? icon('coche') : i + 1), h('b', {}, r.word), h('span', { className: 'px-sub' }, r.text ?? 'Étape verrouillée, texte caché.'),
        last ? h('span', { className: 'px-dim' }, levelsOf(r)) : h('details', { className: 'px-level' }, h('summary', {}, h('span', { className: 'px-dim' }, `niveaux ${levelsOf(r)} · ${i < at ? 7 : i === at ? ME.trials : 0}/7`)), h('ol', {}, r.trials.map((t, k) => h('li', { className: i < at || (i === at && k < ME.trials) ? 'up' : '' }, t, i < at || (i === at && k < ME.trials) ? ' ✓' : ''))), h('p', { className: 'px-sub' }, `Les épreuves 1 à 3 ouvrent ${TITLES[r.levels[1]]}, les 4 à 7 ouvrent ${TITLES[r.levels[1] + 1]}.`))); })), todo('noms des épreuves à valider par Eykem')),
    section('galaxies-demo', 'Galaxies', 'P5', null, reel('', 'Galaxies', ...['WAKE_UP', 'La Machine', 'Le Labyrinthe'].map((name) => h('div', { className: 'px-card px-mini' }, h('span', { className: 'px-lines' }, h('b', {}, name), h('span', { className: 'px-dim' }, 'inchangé, sous ROOT')))))), matches(), box('Quiz facultatifs', [demo('P3')], h('p', {}, 'Une planche à part : ni XP, ni butin, ni rappel.'), h('a', { className: 'button', href: '#quiz' }, 'Ouvrir les quiz'))];
}
export function code() {
  return [backHead('code-pirate', 'Le code du pirate', help('Les dix principes dont découlent toutes les règles.', 'Une règle qui contredit un principe doit être signalée et corrigée.', 'Le texte complet des règles du site fait foi.')), guide('ces dix principes passent avant tout le reste.'),
    h('section', { className: 'px-box' }, steps(PRINCIPLES.map(([name, text], i) => h('li', {}, h('span', { className: 'no' }, 'abcdefghij'[i]), h('b', {}, name), h('span', { className: 'px-sub' }, text)))), h('div', { className: 'px-actions' }, h('a', { className: 'button primary', href: '#evolution' }, 'Voir les niveaux'), h('a', { className: 'button', href: '#regles-pirate' }, 'Règles et sanctions'))), h('p', { className: 'px-legend' }, 'Principes écrits par Eykem. ', demo('P1'))];
}

// --- Règles du pirate --------------------------------------------------------
const CODE = [
  ['Ta trace, pas celle des autres', 'Ne cherche, ne compile et ne publie rien sur une personne privée.', '§4'],
  ['Une autorisation écrite', 'Les outils servent sur tes comptes et tes systèmes, ou avec un accord écrit.', '§3'],
  ['Pas de harcèlement', 'Ni menace, ni chantage, ni exposition de quelqu’un.', '§4'],
  ['Rien d’illégal', 'Ni achat, ni vente, ni recherche de produits ou services illégaux.', '§4'],
  ['Des images à toi', 'Pas l’image d’une autre personne sans son accord, pas d’œuvre protégée, pas de contenu haineux ou sexuel.', '§4'],
  ['Un compte par personne', '18 ans ou plus. Ne te fais pas passer pour quelqu’un d’autre.', '§2 et §4'],
  ['Une faille ? Signale-la', 'Ne contourne pas les protections de WAPPπY.', '§4 et §10'],
];
export function rules() {
  return [backHead('regles-pirate', 'Règles du pirate', help('Le résumé du code de conduite et des sanctions.', 'Le texte complet des règles fait foi.', 'Aucune sanction n’est automatique : une personne décide.')),
    guide('en cas de doute, demande avant d’agir. Le texte complet est dans les Règles du site.'),
    h('div', { className: 'px-two' },
      box('Code de conduite', [], steps(CODE.map(([name, text, ref], i) => h('li', {}, h('span', { className: 'no' }, i + 1), h('b', {}, name), h('span', { className: 'px-sub' }, `${text} (règles ${ref})`)))),
        h('h3', {}, 'Règles proposées pour la suite ', todo()), h('ul', {}, ['Butins : tu publies seulement ce que tu as créé ou ce que tu as le droit d’utiliser.', 'Cote : pas de visites organisées ni de faux comptes pour la faire monter.', 'Discussions et instants : les mêmes règles que partout, même entre amis.'].map((t) => h('li', {}, t))), h('div', { className: 'px-actions' }, h('a', { className: 'button', href: '#code-pirate' }, 'Le code du pirate'), h('a', { className: 'button', href: '/regles.html' }, 'Règles complètes'))),
      box('Sanctions graduées', [demo('P2')], steps([
        ['Avertissement', 'Motif écrit, visible dans « Mon historique ». Rien n’est bloqué.'], ['XP gelée', 'Tu gardes tout, mais tu ne gagnes plus d’XP pendant 7 jours.'],
        ['Suspension avec motif', 'Tu lis le motif à ta prochaine visite. Un abus grave y mène directement.'], ['Retour à un niveau inférieur', 'Seulement en cas de triche prouvée. La preuve est décrite dans le motif.'],
        ['Suppression du compte', 'Pour un abus grave ou répété (règles §7).']].map(([name, text], i) => h('li', {}, h('span', { className: 'no' }, i + 1), h('b', {}, name), h('span', { className: 'px-sub' }, text)))), todo('durées à valider par Eykem'),
      h('h3', {}, 'Contester'), h('p', {}, 'Tu peux contester chaque décision par le contact des règles (§10). Proposé : 30 jours pour contester, réponse sous 14 jours, et ta réponse gardée avec la décision. ', todo()),
      h('h3', {}, 'Ce que voit un pirate averti'), h('p', { className: 'px-guide' }, h('strong', {}, 'Avertissement. '), 'Motif : lien publicitaire répété. Rien n’est bloqué. Tu peux contester.'),
      button('Contester (démo)', () => sheet('Contester une décision', [h('div', { className: 'px-field' }, h('label', { htmlFor: 'contester' }, 'Explique ce qui s’est passé'), h('textarea', { id: 'contester', rows: 4, maxLength: 500 })), button('Envoyer', () => { $('dialog').close(); say('Contestation notée (démo, rien n’est envoyé).'); }, 'primary')]))))];
}

// --- Un butin et son registre --------------------------------------------------
let register = null;
export async function prepare() {
  for (const b of BUTINS) b.print = await sha256(butinSvg(b));
  const line = (b, action, from, to, date) => ({ date, action, butin: b.print, from, to });
  const created = BUTINS.map((b, i) => line(b, 'création', null, `compte-${b.creator}`, `2027-0${1 + (i % 3)}-1${i}`));
  const checked = BUTINS.map((b, i) => line(b, 'validation', `compte-${b.creator}`, `compte-${b.creator}`, `2027-0${1 + (i % 3)}-2${i}`));
  const moved = BUTINS.filter((b) => b.holder !== b.creator).map((b, i) => line(b, 'transfert', `compte-${b.creator}`, `compte-${b.holder}`, `2027-04-0${i + 1}`));
  register = await chain([...created, ...checked, ...moved]);
}
const spark = (b) => { const v = Array.from({ length: 30 }, (_, i) => cote(b, 29 - i)); const [low, high] = [Math.min(...v), Math.max(...v)]; return s('svg', { class: 'px-spark', viewBox: '0 0 80 24', 'aria-hidden': 'true' }, s('path', { d: v.map((x, i) => `${i ? 'L' : 'M'}${(i / 29) * 80} ${22 - ((x - low) / (high - low || 1)) * 20}`).join('') })); };
function curve(b) {
  const values = Array.from({ length: 30 }, (_, i) => cote(b, 29 - i));
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${(i / 29) * 300} ${74 - ((v - low) / (high - low || 1)) * 66}`).join('');
  return h('div', {}, s('svg', { class: 'px-curve', viewBox: '0 0 300 80', preserveAspectRatio: 'none', role: 'img', 'aria-label': `Cote sur 30 jours : de ${values[0]} à ${values[29]} points` }, s('path', { d })), h('p', { className: 'px-dim' }, `il y a 30 j : ${compact(values[0])} pts · aujourd’hui : ${compact(values[29])} pts`));
}
export function butin() {
  const b = byButin(state.butin);
  const person = (role, id) => link('pirate', { pirate: id }, { className: 'px-row' }, face(byId(id)), h('span', { className: 'px-lines' }, h('span', { className: 'px-dim' }, role), h('span', {}, h('b', { className: 'px-cut' }, byId(id).name), badge(byId(id).badge))));
  const result = h('p', { role: 'status' });
  const rows = h('ol', { className: 'px-steps' });
  let copy = register && structuredClone(register);
  const paint = (broken = 0) => rows.replaceChildren(...(copy ?? []).filter((x) => x.butin === b.print || x.falsified).map((x) => h('li', {}, h('span', { className: 'no' }, x.no), h('b', {}, `${x.action} · ${x.date}`), h('span', { className: 'px-sub' }, x.action === 'validation' ? 'par l’admin' : x.from ? `de ${x.from} à ${x.to}` : `par ${x.to}`),
    h('span', { className: 'px-print' }, `précédente ${x.previous.slice(0, 16)}… → empreinte ${x.print.slice(0, 16)}…`), broken && x.no >= broken ? h('span', { className: 'down' }, x.no === broken ? '✕ entrée modifiée' : '✕ dépend d’une entrée fausse') : null)));
  const verify = async () => { const broken = await firstBroken(copy); result.className = broken ? 'down' : 'up'; result.textContent = broken ? `✕ Chaîne cassée à l’entrée ${broken} : quelqu’un a réécrit le registre.` : `✓ ${copy.length} entrées recalculées dans ton navigateur : la chaîne est intacte.`; paint(broken); };
  const cheat = async () => { copy = structuredClone(register); const target = copy.find((x) => x.butin === b.print); target.to = 'compte-tricheur'; target.falsified = true; await verify(); };
  paint();
  return [backHead('butin', 'Butin', help('La carte d’un butin et son historique.', 'L’identifiant court sert à reconnaître. Seule l’empreinte complète prouve.', 'Le registre garde un identifiant de compte, jamais un pseudo ni un email.')),
    h('div', { className: 'px-two' }, h('section', { className: 'px-box' }, art(b), h('h2', {}, b.name, demo('P4')), h('div', {}, person('Créateur', b.creator), b.holder !== b.creator ? person('Détenteur', b.holder) : null),
      h('p', {}, h('b', {}, b.print ? shortId(b.print) : '#……'), h('span', { className: 'px-dim' }, ' · identifiant court de l’empreinte')), h('div', { className: 'px-tags' }, b.tags.map((t) => h('span', {}, t))), h('p', {}, b.text), h('p', { className: 'px-sub' }, h('b', {}, 'Notes du créateur : '), b.notes),
      h('div', { className: 'px-cote' }, h('span', { className: variation(b, 1) > 0 ? 'up' : variation(b, 1) < 0 ? 'down' : 'flat' }, h('b', { className: 'px-big' }, compact(cote(b)), ' pts')), move(b, 1), h('span', { className: 'px-dim' }, 'depuis hier')), curve(b),
      h('div', { className: 'px-actions' }, button('Vérifier', () => { rows.closest('section').scrollIntoView({ block: 'start' }); verify(); }, 'primary'), button('Signaler', () => report(`butin ${b.name}`), 'danger'))),
    h('div', { className: 'px-panel' }, box('Cote de popularité', [demo('P4')], h('p', {}, move(b, 7), h('span', { className: 'px-dim' }, ' sur 7 j   '), move(b, 30), h('span', { className: 'px-dim' }, ' sur 30 j')),
      h('p', { className: 'px-sub' }, 'Visites uniques des 30 derniers jours : un membre compte une fois par jour, sauf le créateur, l’admin et les comptes récents. Calculée une fois par jour. La liste des visiteurs n’est montrée à personne. Ni prix, ni placement. ', todo('formule à valider par Eykem'))),
    box('Registre', [demo('P4')], h('p', { className: 'px-sub' }, 'Chaque entrée contient l’empreinte de la précédente. En changer une casse toutes les suivantes. Ce registre est hébergé par WAPPπY : il n’est pas décentralisé.'), h('p', { className: 'px-print' }, b.print ?? 'Empreinte indisponible hors https ou localhost.'), rows, result,
      h('div', { className: 'px-actions' }, button('Vérifier la chaîne', () => { copy = structuredClone(register); verify(); }), button('Simuler une triche', cheat)))))];
}

// --- Missions ---------------------------------------------------------------------
export function missions() {
  const open = (m) => {
    if (m.level > ME.level) { say('Niveau trop bas (démo).'); return; }
    const error = h('p', { className: 'px-error', role: 'alert' });
    const choices = m.a.map((text, i) => { const input = h('input', { type: 'radio', name: 'reponse', value: String(i) }); return h('label', { className: 'px-check' }, input, h('span', {}, text)); });
    sheet(m.name, [h('p', {}, demo('P5'), ` ${m.kind} · ${m.xp} XP · ${m.source}`), h('p', {}, h('b', {}, m.q)), ...choices, error, button('Répondre', () => { if (!$('dialog').querySelector('input:checked')) { error.textContent = 'Choisis une réponse.'; return; } $('dialog').close(); say('Réponse reçue. Sur le vrai site, c’est la base qui la vérifie et donne l’XP.'); }, 'primary'), h('p', { className: 'px-sub' }, 'La bonne réponse n’est pas dans cette page : seule la base la connaît, hachée.')]);
  };
  return [backHead('missions', 'Missions', help('Des questions et des épreuves tirées des sources validées.', 'Une réussite compte une seule fois.', 'La question est rédigée pour WAPPπY : jamais une page de livre copiée.')), guide('commence par « Transmission interceptée » : elle est ouverte à tous.'),
    section('dispo', 'Disponibles', 'P5', null, list('Missions', MISSIONS.map((m) => h('button', { type: 'button', className: 'px-row', onclick: () => open(m) }, h('span', { className: 'px-round' }, icon('epreuve')), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, m.name), h('span', { className: 'px-dim' }, `${m.kind} · niveau ${m.level}`)), h('span', { className: 'end' }, `${m.xp} XP`, h('span', { className: 'px-dim' }, `${m.done} réussites`)))))),
    box('D’où viennent les questions', [], h('p', {}, 'Une source validée par l’admin, puis une question rédigée et relue, puis publiée. Une théorie est toujours posée avec son Décodage.'))];
}

// --- Amis, discussion, instants ------------------------------------------------------
const settings = { online: true, distance: false };
export function friends() {
  const requests = list('Demandes', [h('div', { className: 'px-row' }, face(byId('mira')), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, 'demo_mira'), h('span', { className: 'px-dim' }, 'veut devenir ton ami')), button('Accepter', (event) => { event.target.closest('li').replaceChildren(h('p', { className: 'px-empty' }, 'Vous êtes amis (démo).')); }, 'primary'))]);
  const all = h('div');
  const paint = () => all.replaceChildren(list('Amis', FRIENDS.map((f) => { const p = byId(f.id); const seen = settings.online && p.online; const image = face(p); if (seen) image.append(h('span', { className: 'live' })); return link('discussion', { friend: f.id }, { className: 'px-row' }, image, h('span', { className: 'px-lines' }, h('span', {}, h('b', { className: 'px-cut' }, p.name), badge(p.badge)), h('span', { className: 'px-dim px-cut' }, f.last)), h('span', { className: 'end px-dim' }, h('span', { className: seen ? 'up' : '' }, seen ? 'en ligne' : settings.online ? 'hors ligne' : '—'), h('span', {}, settings.distance && f.distance ? f.distance : ''))); })));
  const toggle = (key, text) => { const input = h('input', { type: 'checkbox', checked: settings[key], onchange: () => { settings[key] = input.checked; paint(); } }); return h('label', { className: 'px-check' }, input, h('span', {}, text)); };
  paint();
  return [backHead('amis', 'Amis', help('Tes amis, qui est en ligne et vos discussions.', 'Amis : accepté des deux côtés. Suivre : à sens unique, sans discussion.', 'Jamais de GPS ni de position précise. Tu peux tout couper à tout moment.')),
    h('div', { className: 'px-two' }, h('div', { className: 'px-panel' }, section('demandes', 'Demandes', 'P2', null, requests), section('mes-amis', 'Mes amis', 'P2', null, all)),
      box('Ce que mes amis voient', [demo('P2')], toggle('online', 'Montrer quand je suis en ligne, à mes amis seulement. Coupé, c’est le mode invisible : je ne vois plus les autres non plus.'), todo('réciprocité à valider par Eykem'),
        toggle('distance', 'Montrer une distance approximative : même ville, même pays ou loin. Il faut que mon ami l’active aussi.'), h('p', { className: 'px-sub' }, 'Coupée par défaut. Proposé : tu choisis toi-même ta ville et ton pays dans une liste, rien n’est déduit de ton appareil. '), todo()))];
}
export function chat() {
  const p = byId(state.friend);
  const lines = h('ol', { className: 'px-chat' });
  const add = (m) => { const mine = m.from === 'toi'; lines.append(h('li', { className: mine ? 'mine' : '' }, h('p', {}, sr(mine ? 'Toi : ' : `${p.name} : `), m.text, h('small', {}, m.at)), mine ? null : h('button', { type: 'button', className: 'px-x', 'aria-label': `Options du message : ${m.text}`, onclick: () => sheet('Ce message', [button('Signaler ce message', () => report(`message de ${p.name}`), 'danger'), button(`Bloquer ${p.name}`, () => block(), 'danger')]) }, icon('points')))); if (m.files) lines.append(h('li', { className: `px-attach ${mine ? 'mine' : ''}` }, fileGrid(m.files.map((f) => FILES[f] ?? f), { mine }))); };
  const block = () => { $('dialog').close(); form.replaceChildren(h('p', { className: 'px-empty' }, `${p.name} est bloqué (démo). Plus aucun message dans les deux sens.`)); };
  CHAT.forEach(add);
  const input = h('input', { 'aria-label': `Message à ${p.name}`, placeholder: 'Ton message', maxLength: 500, autocomplete: 'off' });
  const form = h('form', { className: 'px-say', onsubmit: (event) => { event.preventDefault(); if (!input.value.trim()) return; add({ from: 'toi', text: input.value.trim(), at: 'maintenant' }); input.value = ''; } }, input, h('button', { type: 'submit', className: 'px-round', 'aria-label': 'Envoyer' }, icon('envoyer')));
  const attach = button('Joindre un fichier', () => sheet('Joindre un fichier', [demo('P2'), ...picker((item) => { $('dialog').close(); add({ from: 'toi', text: item.name, at: 'maintenant', files: [item] }); }, 'piece')]));
  return [backHead('discussion', p.name, help('Une discussion entre deux amis.', 'Les messages ne sont pas chiffrés de bout en bout : l’admin peut lire un message signalé.', 'Bloquer et signaler sont sur chaque message.')), h('section', { className: 'px-box' }, h('p', {}, demo('P2'), ' ', p.online ? h('span', { className: 'up' }, 'en ligne') : h('span', { className: 'px-dim' }, 'hors ligne')), lines, form, attach),
    h('p', { className: 'px-box px-sub' }, 'Proposé : messages gardés 12 mois, ou effacés quand l’un des deux supprime la discussion ; un message signalé est gardé jusqu’à la décision. ', todo())];
}
export function openInstant(item) {
  if (!item) { sheet('Ajouter un instant', [demo('P3'), h('p', {}, 'Une image ou une phrase, vue par tes amis pendant 24 h, puis effacée.'), h('p', {}, 'Un instant signalé est gardé jusqu’à la décision de l’admin. ', todo()), button('D’accord', () => $('dialog').close(), 'primary')]); return; }
  sheet(byId(item.who).name, [h('p', {}, demo('P3'), ` disparaît dans ${item.left}`), fileCard({ kind: 'image', name: 'instant.webp', size: 150_000, url: () => butinImage(byButin(item.butin)), alt: byButin(item.butin).name }), h('p', {}, item.text)], 'instant');
}

// --- Observatoire : la discipline vue par l'admin -----------------------------------------
const log = [...DECISIONS];
function decide(kind, target, done) {
  const reason = h('textarea', { id: 'motif', rows: 2, minLength: 5, maxLength: 180 });
  const error = h('p', { className: 'px-error', role: 'alert' });
  sheet(`${kind} : ${target}`, [h('div', { className: 'px-field' }, h('label', { htmlFor: 'motif' }, 'Motif, montré au membre (5 à 180 caractères)'), reason), error, button(kind, () => { const text = reason.value.trim(); if (text.length < 5) { error.textContent = 'Écris un motif de 5 caractères au moins.'; reason.focus(); return; } log.unshift(`maintenant · ${kind.toLowerCase()} · ${target} · « ${text} »`); $('dialog').close(); done(text); say('Décision notée au journal (démo).'); }, 'primary')]);
}
const rowOf = (image, title, detail, phase, ...actions) => { const node = h('div', { className: 'px-box' }, h('div', { className: 'px-id' }, image, h('div', {}, h('p', {}, h('b', {}, title), ' ', demo(phase)), h('p', { className: 'px-sub' }, detail))), h('div', { className: 'px-actions' }, actions.map(([text, target, kind]) => button(text, () => decide(text, target, () => node.remove()), kind)))); return node; };
export function observatory() {
  const redraw = (i) => () => document.querySelectorAll('#observatoire [role=tab]')[i].click();
  const render = (i) => {
    if (i === 6) return rights(decide, redraw(6));
    if (i === 9) return filesAdmin(decide, redraw(9));
    if (i === 8) return quizAdmin(redraw(8));
    if (i === 7) return countries(decide, redraw(7));
    if (i === 0) return [...REPORTS.map((r) => rowOf(face(byId(r.who)), `${r.what} de ${byId(r.who).name}`, `${r.reason} · ${r.total} signalement${r.total > 1 ? 's' : ''}`, r.phase, ['Retirer', byId(r.who).name, 'danger'], ['Avertir', byId(r.who).name], ['Geler l’XP', byId(r.who).name], ['Suspendre', byId(r.who).name, 'danger'], ['Classer', byId(r.who).name]))];
    if (i === 1) return ALERTS.map((a) => rowOf(face(byId(a.who)), `${a.level} · ${byId(a.who).name}`, a.rule, a.phase, ['Avertir', byId(a.who).name], ['Geler l’XP', byId(a.who).name], ['Suspendre', byId(a.who).name, 'danger'], ['Classer', byId(a.who).name]));
    if (i === 2) return [h('p', { className: 'px-guide' }, 'Regarde deux choses : les droits sur l’image et le contenu. Au clic sur Valider, ton navigateur relit l’image et recalcule les deux empreintes. Si elles diffèrent, la validation est refusée.'), rowOf(coin(byButin('perle')), 'Perle de quasar', `${byButin('perle').print ? shortId(byButin('perle').print) : ''} · par demo_rigel, droit de créer · aucun doublon`, 'P4', ['Valider', 'Perle de quasar', 'primary'], ['Refuser', 'Perle de quasar', 'danger']),
      box('Tous les butins', [demo('P4')], h('div', { className: 'px-scroll', tabindex: '0', role: 'region', 'aria-label': 'Tous les butins' }, h('table', { className: 'px-table' }, h('thead', {}, h('tr', {}, ['Butin', 'Créateur', 'Détenteur', 'Cote', 'Sur 7 j', 'Courbe', 'Futur prix'].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, BUTINS.map((b) => h('tr', {}, h('th', { scope: 'row' }, link('butin', { butin: b.id }, {}, b.name)), h('td', {}, byId(b.creator).name), h('td', {}, byId(b.holder).name), h('td', {}, points(b)), h('td', {}, move(b, 7)), h('td', {}, spark(b)), h('td', { className: 'px-dim' }, 'aucun (P7)')))))), h('p', { className: 'px-sub' }, 'Futur prix : vide jusqu’à la phase P7. Il ne sera fixé que par le vendeur et l’acheteur.'))];
    if (i === 5) return [box('Qui est en ligne', [demo('P2')], h('ul', { className: 'px-list', role: 'list' }, [...PIRATES].sort((x, y) => SEEN[x.id] - SEEN[y.id]).map((p) => { const image = face(p); if (!SEEN[p.id]) image.append(h('span', { className: 'live' })); return h('li', {}, h('div', { className: 'px-row' }, image, h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, p.name), h('span', { className: SEEN[p.id] ? 'px-dim' : 'up' }, SEEN[p.id] ? `vu ${ago(SEEN[p.id])}` : 'en ligne')))); })), h('p', { className: 'px-sub' }, 'L’admin voit tous les membres et leur pays, jamais la distance entre deux membres. Un membre ne verra que ses amis, s’ils l’acceptent (P2).'))];
    if (i === 3) return [box('Dernières connexions', [demo('P2')], h('div', { className: 'px-scroll', tabindex: '0', role: 'region', 'aria-label': 'Dernières connexions' }, h('table', { className: 'px-table' }, h('thead', {}, h('tr', {}, ['Pirate', 'Quand', 'Appareil', 'Système', 'Navigateur', 'Langue', 'Fuseau', 'Pays', 'Provenance'].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, LOGINS.map(([first, ...rest]) => h('tr', {}, h('th', { scope: 'row' }, first), rest.map((t) => h('td', {}, t))))))),
      h('p', { className: 'px-sub' }, 'Appareil, système et navigateur : lus dans le navigateur, donc falsifiables. Pays : déduit au moment de la connexion, l’adresse IP n’entre dans aucune table de WAPPπY ; Supabase la garde avec la session. Un VPN peut le fausser. Provenance : le nom du site seulement, à la première arrivée. Ouvrir cette liste est noté au journal. Effacé après 12 mois, comme les autres connexions.'))];
    return [box('Journal des décisions', [demo('P2')], h('ul', {}, log.map((t) => h('li', {}, t))), h('p', { className: 'px-sub' }, 'Chaque décision reste écrite, avec son motif et sa contestation éventuelle.'))];
  };
  return [backHead('observatoire', 'Observatoire : discipline', help('Ce que l’admin voit et décide.', 'Une alerte n’est qu’un indice : aucune sanction n’est automatique.', 'Double authentification exigée. Chaque action de l’admin est journalisée.')),
    h('dl', { className: 'px-stats' }, [['Signalements ouverts', REPORTS.length], ['Alertes ouvertes', ALERTS.length], ['Butins à valider', 1], ['Contestations', 0]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, String(b))))),
    ...tabs('Discipline', [['Signalements', 'bouclier'], ['Alertes', 'cloche'], ['Butins', 'butin'], ['Connexions', 'appareil'], ['Décisions', 'coche'], ['En ligne', 'pirates'], ['Droits', 'butin'], ['Pays', 'nuage'], ['Quiz', 'coeur'], ['Fichiers', 'coffre']], render)];
}
export { PIRATES, points };
