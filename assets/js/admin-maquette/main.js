// MAQUETTE de l'accueil de l'admin. Tout se passe dans cette page : rien n'est lu, envoyé ni enregistré.
import { startGalaxy } from '../galaxy.js';
import { mountGuide } from '../guide.js';
import { HOUR, MOTIFS, PERIODS, TOOLS, TYPES, buckets, createDemo } from './data.js';
import { bars, h, number, s, spark, timeChart } from '../admin/charts.js';

const $ = (id) => document.getElementById(id);
const demo = createDemo();
const suspended = new Map();
const reported = new Map();
let period = '7j';
let tool = TOOLS[0].id;
let live = true;
const FIRST = window.matchMedia('(max-width: 699px)').matches ? 5 : window.matchMedia('(min-width: 1500px)').matches ? 17 : 10;
let shown = FIRST;

const ECHOES = ['Comprendre avant de modifier', 'WAKE_UP', 'Rien ne se perd', 'On apprend à vérifier', 'S’éveiller, c’est décoder'].map((texte) => ({ texte, partie: 'wappity' }));
export const fond = startGalaxy($('galaxy'), { reserve: () => ECHOES });
const pause = document.querySelector('.fond-toggle');   // dans l'en-tête : il ne recouvre jamais une ligne
if (pause) $('tableau').append(pause);

const icon = (name) => s('svg', { class: 'icon', 'aria-hidden': 'true' }, s('use', { href: `#i-${name}` }));
const button = (text, onclick, className = 'act') => h('button', { type: 'button', className, onclick }, text);
const ago = (time) => {
  const minutes = Math.max(0, Math.round((Date.now() - time) / 60_000));
  if (minutes < 1) return 'à l’instant';
  if (minutes < 60) return `${minutes} min`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}` : `${Math.floor(minutes / 1440)} j`;
};
const clock = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const dated = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const stamp = (time) => (Date.now() - time < 12 * HOUR ? clock : dated).format(time);

let toastTimer = 0;
function toast(text) {
  $('toast').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 6000);
}
function record(text, member) {
  demo.events.unshift({ time: Date.now(), member, type: 'admin', text, tool: null });
}

// --- Membre : la même identité et les mêmes trois actions sur chaque ligne -------------
function who(member) {
  return h('span', { className: 'who' }, h('img', { src: member.avatar, alt: '', width: 32, height: 32 }),
    h('span', {}, h('strong', {}, member.name), suspended.has(member) && h('em', { className: 'flag' }, 'Suspendu'),
      reported.has(member) && h('em', { className: 'flag' }, 'Signalé')));
}
function actions(member) {
  const name = h('span', { className: 'sr-only' }, ` ${member.name}`);
  const make = (text, run, className) => { const node = button(text, () => run(member), className); node.append(name.cloneNode(true)); return node; };
  return h('span', { className: 'acts' }, make('Voir', openMember), make('Signaler', openReport),
    suspended.has(member) ? make('Réactiver', restore) : make('Suspendre', openSuspend, 'act danger'));
}

function openSheet(title, ...content) {
  const sheet = $('sheet');
  sheet.replaceChildren(h('header', { className: 'card-head' }, h('h2', { id: 'sheet-title' }, title), h('span', { className: 'demo' }, 'DÉMO')), ...content);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const closeSheet = () => $('sheet').close();
$('sheet').addEventListener('click', (event) => { if (event.target === $('sheet')) closeSheet(); });

function openMember(member) {
  const history = demo.events.filter((event) => event.member === member).slice(0, 8);
  const uses = TOOLS.map(({ id, name }) => ({ name, value: demo.users(id, period).rows.find((row) => row.member === member)?.uses ?? 0 })).filter(({ value }) => value);
  openSheet(`Membre : ${member.name}`,
    h('dl', { className: 'facts' }, facts([['Niveau', member.level], ['Pilule', member.pill], ['Inscription', ago(member.joined)],
      ['En ligne', member.page && !suspended.has(member) ? `oui, sur ${member.page}` : 'non'],
      ['État', suspended.has(member) ? `suspendu : ${suspended.get(member)}` : 'actif']])),
    h('h3', {}, `Outils, ${PERIODS[period].label}`), uses.length ? bars(uses) : h('p', { className: 'sub' }, 'Aucun usage sur cette période.'),
    h('h3', {}, 'Dernières actions'), h('ul', { className: 'plain' }, history.map(({ time, type, text }) => h('li', {}, h('time', {}, stamp(time)), ` ${TYPES[type]} : ${text}`))),
    h('p', { className: 'sub' }, 'Le membre voit cette même liste dans « Ma page ».'),
    h('div', { className: 'confirm-actions' }, button('Signaler', () => openReport(member), 'button'),
      suspended.has(member) ? button('Réactiver', () => { closeSheet(); restore(member); }, 'button') : button('Suspendre', () => openSuspend(member), 'button danger'),
      button('Fermer', closeSheet, 'button primary')));
}

// Motif obligatoire dans les deux cas : « Autre » demande en plus une précision.
function reasonForm(member, { intro, submit, className, notice, done }) {
  const select = h('select', { id: 'motif', required: true }, h('option', { value: '' }, 'Choisir un motif'), MOTIFS.map((motif) => h('option', {}, motif)));
  const note = h('textarea', { id: 'precision', rows: 3, maxLength: 300 });
  const error = h('p', { className: 'field-error', id: 'motif-erreur', role: 'alert' });
  const preview = notice && h('blockquote', {});
  const reason = () => [select.value.startsWith('Autre') ? '' : select.value, note.value.trim()].filter(Boolean).join('. ');
  const update = () => { if (preview) preview.textContent = notice(reason() || '…'); };
  const form = h('form', { noValidate: true, className: 'reason' }, h('p', {}, intro),
    h('label', { htmlFor: 'motif' }, 'Motif (obligatoire)'), select, error,
    h('label', { htmlFor: 'precision' }, 'Précision'), note,
    preview && [h('p', { className: 'sub' }, 'Message que recevra le membre :'), preview],
    h('div', { className: 'confirm-actions' }, button('Annuler', closeSheet, 'button'), h('button', { type: 'submit', className }, submit)));
  form.addEventListener('input', () => { error.textContent = ''; select.removeAttribute('aria-invalid'); update(); });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!reason()) {
      error.textContent = select.value ? 'Précise le motif.' : 'Choisis un motif.';
      select.setAttribute('aria-invalid', 'true');
      select.setAttribute('aria-describedby', 'motif-erreur');
      (select.value ? note : select).focus();
      return;
    }
    closeSheet();
    done(reason());
    render();
  });
  update();
  return form;
}
function openReport(member) {
  openSheet(`Signaler ${member.name}`, reasonForm(member, {
    intro: 'Le compte reste actif. Le signalement garde une trace, pour y revenir plus tard.', submit: 'Signaler', className: 'button primary',
    done: (motif) => { reported.set(member, motif); record(`signalement de ${member.name} : ${motif}`, member); toast(`${member.name} est signalé. Action notée au journal de démo.`); },
  }));
}
function openSuspend(member) {
  openSheet(`Suspendre ${member.name}`, reasonForm(member, {
    intro: 'Le membre est déconnecté et ne peut plus entrer. Tu peux le réactiver à tout moment.', submit: 'Suspendre ce compte', className: 'button danger',
    notice: (motif) => `Ton compte WAPPπY est suspendu. Motif : ${motif} Tu peux contester cette décision : explique ta situation par le contact des règles (section 10).`.replace(/([^.!?…]) Tu peux/, '$1. Tu peux'),
    done: (motif) => { suspended.set(member, motif); record(`suspension de ${member.name} : ${motif}`, member); toast(`${member.name} est suspendu (démo). Action notée au journal.`); },
  }));
}
function restore(member) {
  suspended.delete(member);
  record(`réactivation de ${member.name}`, member);
  toast(`${member.name} est réactivé (démo).`);
  render();
}

// --- Chiffres clés ---------------------------------------------------------------------
const KPIS = [['signups', 'Inscriptions'], ['active', 'Membres actifs'], ['logins', 'Connexions'], ['tools', 'Usages d’outils'], ['echos', 'Échos validés'], ['alerts', 'Alertes', true]];
function trend(now, before, upIsBad) {
  const words = `par rapport à ${PERIODS[period].words}`;
  if (now === before) return h('p', { className: 'trend' }, `= stable ${words}`);
  const up = now > before;
  const change = before ? `${number.format(Math.round((Math.abs(now - before) / before) * 100))} %` : number.format(now);
  return h('p', { className: 'trend' }, h('strong', { className: up === Boolean(upIsBad) ? 'bad' : 'good' }, h('span', { ariaHidden: 'true' }, up ? '▲ ' : '▼ '),
    h('span', { className: 'sr-only' }, up ? 'en hausse de ' : 'en baisse de '), change), ` ${words}`);
}
function renderKpis() {
  $('kpis').replaceChildren(...KPIS.map(([name, label, upIsBad]) => {
    const { now, before } = demo.totals(name, period);
    return h('li', { className: 'kpi glass' }, h('h3', {}, label), h('p', { className: 'kpi-value' }, number.format(now)), spark(demo.series(name, period).now), trend(now, before, upIsBad));
  }));
}

// --- Courbes ---------------------------------------------------------------------------
const CHARTS = [['signups', 'signups', 'Inscriptions', 'inscriptions', 'columns'], ['active', 'active', 'Membres actifs', 'membres actifs', 'line'],
  ['logins', 'logins', 'Connexions', 'connexions', 'line'], ['echos-chart', 'echos', 'Échos validés', 'échos validés', 'columns'], ['alerts-chart', 'alerts', 'Alertes', 'alertes', 'columns']]
  .map(([id, name, title, unit, kind]) => ({ name, set: timeChart(document.querySelector(`[data-chart="${id}"]`), { title, unit, kind }) }));
function renderCharts() {
  const points = buckets(period, demo.now);
  const by = { '24h': 'par heure', '7j': 'par jour', '30j': 'par jour', '1an': 'par semaine' }[period];
  document.querySelectorAll('[data-period]').forEach((node) => { node.textContent = `${PERIODS[period].label}, ${by}`; });
  CHARTS.forEach(({ name, set }) => set(demo.series(name, period).now, points, PERIODS[period].label));
}

// --- Outils ----------------------------------------------------------------------------
const toolHost = h('div');
const toolChart = timeChart(toolHost, { title: 'Usages de l’outil', unit: 'usages', kind: 'columns' });
function renderTools() {
  const rows = TOOLS.map((one) => ({ ...one, uses: demo.totals(one.id, period).now }));
  const max = Math.max(...rows.map(({ uses }) => uses), 1);
  const focused = document.activeElement?.closest('#tools');
  $('tools').replaceChildren(...rows.map(({ id, name, uses }) => {
    const fill = h('span', { className: 'bar-fill', ariaHidden: 'true' });
    fill.style.width = `${(uses / max) * 100}%`;
    return h('li', {}, h('button', { type: 'button', className: 'tool', 'aria-pressed': String(id === tool), onclick: () => { tool = id; renderTools(); } },
      h('span', { className: 'bar-name' }, name), h('span', { className: 'bar-track' }, fill), h('span', { className: 'bar-value' }, number.format(uses), h('span', { className: 'sr-only' }, ' usages'))));
  }));
  if (focused) $('tools').querySelector('[aria-pressed="true"]').focus();
  const { name, uses } = rows.find(({ id }) => id === tool);
  const { rows: people, others } = demo.users(tool, period);
  $('tool-detail').replaceChildren(h('h3', {}, `${name} : ${number.format(uses)} usages`), toolHost, h('h4', {}, 'Qui l’utilise'),
    h('ul', { className: 'rows people', role: 'list' }, people.map(({ member, uses: count }) => h('li', {}, who(member), h('span', { className: 'what' }, `${number.format(count)} fois`), actions(member))),
      others > 0 && h('li', { className: 'others' }, `Les autres membres : ${number.format(others)} fois`)),
    h('h4', {}, 'Dernières actions'), h('ul', { className: 'plain' }, demo.lastActions(tool).map(({ time, member, text }) => h('li', {}, h('time', {}, stamp(time)), ` ${member.name} : ${text.split(' : ')[1]}`))));
  toolChart(demo.series(tool, period).now, buckets(period, demo.now), `${name}, ${PERIODS[period].label}`);
}

// --- Direct : connectés, alertes, journal ----------------------------------------------
function renderOnline() {
  const online = demo.members.filter((member) => member.page && !suspended.has(member));
  $('online-count').textContent = number.format(online.length);
  $('online').replaceChildren(...online.map((member) => h('li', {}, who(member), h('span', { className: 'what' }, h('code', {}, member.page), ` depuis ${ago(member.since)}`), actions(member))));
}
const SEVERITY = { critique: 'Critique', serieux: 'Sérieux', attention: 'À surveiller' };
function renderAlerts() {
  $('alerts').replaceChildren(...demo.alerts.map((alert) => h('li', { className: `alert ${alert.severity}` },
    h('p', { className: 'alert-head' }, h('span', { className: 'severity' }, icon('alerte'), SEVERITY[alert.severity]), h('strong', {}, alert.rule), h('span', { className: 'sub' }, `${alert.tool}, il y a ${ago(alert.time)}`)),
    h('p', { className: 'alert-detail' }, alert.detail),
    h('div', { className: 'alert-row' }, who(alert.member), actions(alert.member), button('Classer sans suite', () => {
      demo.alerts.splice(demo.alerts.indexOf(alert), 1);
      record(`alerte classée sans suite : ${alert.rule}`, alert.member);
      render();
      $('alertes').focus();
      toast('Alerte classée. Action notée au journal de démo.');
    })))));
  if (!demo.alerts.length) $('alerts').replaceChildren(h('li', { className: 'empty' }, 'Aucune alerte en attente. Tu peux relire le journal.'));
}
const filters = $('journal-filters');
filters.elements.type.append(...Object.entries(TYPES).map(([value, name]) => h('option', { value }, name)));
$('names').append(...demo.members.map(({ name }) => h('option', { value: name })));
function renderJournal() {
  const { member, type, span } = filters.elements;
  const wanted = member.value.trim().toLowerCase();
  const found = demo.events.filter((event) => (!wanted || event.member.name.includes(wanted)) && (!type.value || event.type === type.value) && Date.now() - event.time < span.value * HOUR);
  $('events').replaceChildren(...found.slice(0, shown).map((event) => h('li', {}, h('time', {}, stamp(event.time)), who(event.member),
    h('span', { className: 'what' }, h('b', { className: 'type' }, TYPES[event.type]), ` ${event.text}`), actions(event.member))));
  if (!found.length) $('events').replaceChildren(h('li', { className: 'empty' }, 'Aucune ligne pour ces filtres. ', button('Effacer les filtres', () => { filters.reset(); renderJournal(); })));
  $('more').hidden = found.length <= shown;
  const count = `${number.format(found.length)} lignes dans cet extrait de démo`;
  if (!live || $('journal-count').textContent === '') $('journal-count').textContent = count;
  $('journal-count').dataset.count = count;
}
filters.addEventListener('submit', (event) => event.preventDefault());
filters.addEventListener('input', () => { shown = FIRST; renderJournal(); $('journal-count').textContent = $('journal-count').dataset.count; });
$('more').addEventListener('click', () => { shown += 20; renderJournal(); });
$('live').addEventListener('click', () => {
  live = !live;
  $('live').textContent = live ? 'Mettre en pause' : 'Reprendre le direct';
  $('live').setAttribute('aria-pressed', String(live));
  $('journal').classList.toggle('paused', !live);
});
// Un nouvel événement toutes les 7 s. La liste ne bouge pas pendant qu'on la lit ou qu'on y clique.
setInterval(() => {
  if (!live || document.hidden || $('sheet').open || $('events').matches(':hover, :focus-within')) return;
  const active = demo.members.filter((member) => member.page && !suspended.has(member));
  if (!active.length) return;
  demo.events.unshift(demo.invent(Date.now(), active[Math.floor(Math.random() * active.length)]));
  renderJournal();
  $('events').firstElementChild?.classList.add('new');
}, 7000);

// --- Les autres cartes -----------------------------------------------------------------
function facts(pairs) { return pairs.flatMap(([name, value]) => [h('dt', {}, name), h('dd', {}, String(value))]); }
const WORKS = ['Déposé', 'En cours', 'À valider', 'Validé'];
const WORK_NAMES = ['œuvre au noir', 'œuvre au blanc', 'œuvre au jaune', 'œuvre au rouge'];
function renderEchos() {
  const decide = (echo, words) => () => {
    demo.echos.splice(demo.echos.indexOf(echo), 1);
    toast(`Écho ${words} (démo).`);
    renderEchos();
    $('echos').focus();
  };
  $('echo-list').replaceChildren(...demo.echos.map((echo) => h('li', {}, h('p', {}, `« ${echo.text} »`), h('p', { className: 'sub' }, `${echo.mention}, page ${echo.page}`),
    h('span', { className: 'acts' }, button('Valider', decide(echo, 'validé')), button('Refuser', decide(echo, 'refusé'), 'act danger'), button('Modifier', () => {
      const field = h('textarea', { id: 'echo-texte', rows: 3, maxLength: 90, value: echo.text });
      openSheet('Modifier l’écho', h('form', { className: 'reason', onsubmit: (event) => {
        event.preventDefault();
        if (field.value.trim().length < 2) { field.focus(); return; }
        echo.text = field.value.trim(); closeSheet(); renderEchos(); toast('Texte modifié (démo). Il reste à valider.');
      } }, h('label', { htmlFor: 'echo-texte' }, 'Texte (90 caractères au plus)'), field, h('div', { className: 'confirm-actions' }, button('Annuler', closeSheet, 'button'), h('button', { type: 'submit', className: 'button primary' }, 'Enregistrer'))));
    })))));
  if (!demo.echos.length) $('echo-list').replaceChildren(h('li', { className: 'empty' }, 'Tout est validé. Dépose un PDF dans Sources pour de nouvelles propositions.'));
}
function renderReports() {
  $('report-list').replaceChildren(...demo.reports.map((report) => h('li', {}, who(report.member), h('span', { className: 'what' }, `${report.reason}, ${report.count} signalement${report.count > 1 ? 's' : ''}`), actions(report.member),
    button('Retirer l’image', () => { demo.reports.splice(demo.reports.indexOf(report), 1); record(`image retirée : ${report.member.name}`, report.member); render(); $('signalements').focus(); toast('Image retirée (démo). Action notée au journal.'); }))));
  if (!demo.reports.length) $('report-list').replaceChildren(h('li', { className: 'empty' }, 'Aucune image signalée.'));
}
function renderRecent() {
  const recent = [...demo.members].sort((a, b) => b.joined - a.joined).slice(0, 5);
  $('recent').replaceChildren(...recent.map((member) => h('li', {}, who(member), h('span', { className: 'what' }, `inscrit il y a ${ago(member.joined)}, niveau ${member.level}`), actions(member))));
}
function renderStatic() {
  $('total').textContent = number.format(demo.total);
  const tones = ['pill-red', 'pill-blue', 'pill-none'];
  $('pills').append(bars(demo.pills.map((pill, i) => ({ ...pill, tone: tones[i] })), { total: demo.total }));
  $('levels').append(bars(demo.levels, { total: demo.total }));
  $('survey').append(bars(demo.survey, { total: demo.total }));
  $('source-list').append(...demo.sources.map(({ name, step }) => h('li', {}, h('strong', {}, name), h('span', { className: 'steps', ariaHidden: 'true' }, WORKS.map((_, i) => h('i', { className: i <= step ? `on work-${step}` : '' }))), h('span', { className: 'sub' }, `${WORKS[step]} (${WORK_NAMES[step]})`))));
  $('system').append(...facts([['Supabase', '✓ joignable, 84 ms'], ['Dernière migration', '0010, confirmation des 18 ans'], ['Journal en direct', '✓ ouvert'], ['Double authentification', '✓ active (aal2)'], ['Dernier effacement', 'cette nuit, 312 lignes']]));
  $('content').append(...facts([['Fragments publiés', 24], ['Fragments en brouillon', 9], ['Théories sans Décodage', '0 (la base les refuse)'], ['Énigmes publiées', 7], ['Énigmes sans réponse', 1]]));
  $('policy').append(...facts([['Version en vigueur', '2026-12-22'], ['Surveillance des outils', 'proposée, pas encore en vigueur'], ['Ce qui est gardé', 'qui, quel outil, quand, type d’action, paramètres utiles'],
    ['Jamais gardé', 'mot de passe, fichier, contenu sans rapport'], ['Journal des outils', '90 jours, puis effacement automatique'], ['Qui le lit', 'l’admin avec double authentification ; chaque membre, le sien']]));
  // Astrolabe : 24 rayons, un par heure. Les mêmes chiffres sont dans la courbe « Connexions ».
  const hours = demo.series('logins', '24h').now;
  const max = Math.max(...hours, 1);
  const at = (r, a) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
  $('astrolabe').append(
    s('g', { class: 'plate' }, s('circle', { r: 104 }), s('circle', { r: 58 }), s('circle', { r: 99, class: 'ticks' })),
    s('g', { class: 'rays' }, ...hours.map((value, i) => s('path', { d: `M${at(62, (i / 24) * 2 * Math.PI)}L${at(62 + 32 * (value / max), (i / 24) * 2 * Math.PI)}` }))),
    s('g', { class: 'rete' }, s('circle', { r: 34, cy: -14 }), s('circle', { r: 20, cy: -26 }), s('path', { d: 'M-50 0H50M0 -50V50M-35 35L0 0l35 35M-12 -44l12 -8 12 8' }), s('path', { class: 'star', d: 'M30 -30l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2zM-34 -12l1.500 4 4 1.500 -4 1.500 -1.500 4 -1.500 -4 -4 -1.500 4 -1.500z' })),
    s('g', { class: 'alidade' }, s('path', { d: 'M0 -56L3 0 0 56 -3 0z' })), s('circle', { class: 'pin', r: 3.5 }));
}

function render() { renderOnline(); renderAlerts(); renderJournal(); renderTools(); renderReports(); renderRecent(); }

$('periods').append(...Object.entries(PERIODS).map(([id, { label }]) => h('label', {}, h('input', { type: 'radio', name: 'period', value: id, checked: id === period }), h('span', {}, label))));
$('periods').addEventListener('change', (event) => { period = event.target.value; renderKpis(); renderCharts(); renderTools(); });

const all = $('all-sections');
const toggleRail = (open) => { $('rail').classList.toggle('open', open); all.setAttribute('aria-expanded', String(open)); };
all.addEventListener('click', () => toggleRail(!$('rail').classList.contains('open')));
$('rail').addEventListener('click', (event) => { if (event.target.closest('a')) toggleRail(false); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && $('rail').classList.contains('open')) { toggleRail(false); all.focus(); } });

renderStatic();
renderKpis();
renderCharts();
renderEchos();
render();
setInterval(() => { if (!$('online').matches(':hover, :focus-within')) renderOnline(); }, 60_000);

mountGuide($('guide'), {
  world: 'admin-maquette',
  message: 'commence par les alertes, puis les échos à valider.',
  tour: [
    { target: '#tableau', text: 'Choisis une période : chiffres, courbes et outils la suivent.' },
    { target: '#alertes', text: 'Les usages suspects arrivent ici. Rien n’est puni sans toi.' },
    { target: '#journal', text: 'Tout ce qui se passe, filtrable. Mets en pause pour lire.' },
  ],
  help: {
    title: 'L’observatoire, en maquette',
    what: 'L’accueil de l’admin : qui est là, ce qui se passe, ce qui demande ton attention. Les boutons agissent, mais seulement dans cette page.',
    limits: 'Tout est inventé et disparaît au rechargement. La page ne peut contacter ni Supabase ni aucun autre service.',
    legal: 'Dans la vraie version, seul l’admin avec double authentification lit ces journaux, et chaque action d’admin est elle-même notée.',
  },
});
