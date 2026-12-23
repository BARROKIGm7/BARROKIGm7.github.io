// Chiffres clés, courbes, répartitions, outils : tout vient de admin_stats() et admin_overview().
import { bars, h, number, s, spark, timeChart } from './charts.js';
import { $, card, empty, facts, rpc } from './kit.js';

const PERIODS = { '24h': ['24 dernières heures', 'par heure', 'la veille'], '7j': ['7 derniers jours', 'par jour', 'la semaine d’avant'],
  '30j': ['30 derniers jours', 'par jour', 'le mois d’avant'], '1an': ['12 derniers mois', 'par semaine', 'l’année d’avant'] };
const LABELS = { '24h': '24 h', '7j': '7 j', '30j': '30 j', '1an': '1 an' };
const KPIS = [['signups', 'Inscriptions'], ['active', 'Membres actifs'], ['logins', 'Connexions'], ['tools', 'Usages d’outils'], ['echos', 'Échos validés'], ['alerts', 'Alertes', true]];
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
const month = new Intl.DateTimeFormat('fr-FR', { month: 'short' });

// Le nom de chaque point. Les jours sont ceux du calendrier local, comme dans la base (changement d'heure compris).
export function points(period, from, count) {
  const start = new Date(from);
  return Array.from({ length: count }, (_, i) => {
    if (period === '24h') {
      const hour = new Date(start.getTime() + i * 3_600_000).getHours();
      return { tick: `${hour} h`, full: `${hour} h – ${(hour + 1) % 24} h` };
    }
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i * (period === '1an' ? 7 : 1));
    if (period === '1an') return { tick: month.format(date), full: `semaine du ${day.format(date)} ${date.getFullYear()}` };
    return { tick: (period === '7j' ? weekday : day).format(date), full: day.format(date) };
  });
}

function trend(now, before, period, upIsBad) {
  const words = `par rapport à ${PERIODS[period][2]}`;
  if (now === before) return h('p', { className: 'trend' }, `= stable ${words}`);
  const up = now > before;
  const change = before ? `${number.format(Math.round((Math.abs(now - before) / before) * 100))} %` : number.format(now);
  return h('p', { className: 'trend' }, h('strong', { className: up === Boolean(upIsBad) ? 'bad' : 'good' }, h('span', { ariaHidden: 'true' }, up ? '▲ ' : '▼ '),
    h('span', { className: 'sr-only' }, up ? 'en hausse de ' : 'en baisse de '), change), ` ${words}`);
}

function astrolabe(hours) {
  const max = Math.max(...hours, 1);
  const at = (r, a) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
  $('astrolabe').replaceChildren(
    s('g', { class: 'plate' }, s('circle', { r: 104 }), s('circle', { r: 58 }), s('circle', { r: 99, class: 'ticks' })),
    s('g', { class: 'rays' }, ...hours.map((value, i) => s('path', { d: `M${at(62, (i / 24) * 2 * Math.PI)}L${at(62 + 32 * (value / max), (i / 24) * 2 * Math.PI)}` }))),
    s('g', { class: 'rete' }, s('circle', { r: 34, cy: -14 }), s('circle', { r: 20, cy: -26 }), s('path', { d: 'M-50 0H50M0 -50V50M-35 35L0 0l35 35M-12 -44l12 -8 12 8' }), s('path', { class: 'star', d: 'M30 -30l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2zM-34 -12l1.500 4 4 1.500 -4 1.500 -1.500 4 -1.500 -4 -4 -1.500 4 -1.500z' })),
    s('g', { class: 'alidade' }, s('path', { d: 'M0 -56L3 0 0 56 -3 0z' })), s('circle', { class: 'pin', r: 3.5 }));
}

export function mountFigures() {
  let period = '7j';
  const charts = [['signups', 'Inscriptions', 'inscriptions', 'columns'], ['active', 'Membres actifs', 'membres actifs', 'line'], ['logins', 'Connexions', 'connexions', 'line'],
    ['echos', 'Échos validés', 'échos validés', 'columns'], ['alerts', 'Alertes', 'alertes', 'columns'], ['tools', 'Usages d’outils', 'usages', 'columns']]
    .map(([name, title, unit, kind]) => ({ name, set: timeChart(document.querySelector(`[data-chart="${name}"]`), { title, unit, kind }) }));

  const refresh = card('chiffres', async () => {
    const wanted = period;
    const [stats, today] = await Promise.all([rpc('admin_stats', { p_period: wanted, p_tz: zone }), rpc('admin_stats', { p_period: '24h', p_tz: zone })]);
    return () => {
      const [label, by] = PERIODS[wanted];
      const names = points(wanted, stats.from, stats.signups.series.length);
      document.querySelectorAll('[data-period]').forEach((node) => { node.textContent = `${label}, ${by}`; });
      $('kpis').replaceChildren(...KPIS.map(([name, title, upIsBad]) => h('li', { className: 'kpi glass' }, h('h3', {}, title),
        h('p', { className: 'kpi-value' }, number.format(stats[name].now)), spark(stats[name].series), trend(stats[name].now, stats[name].before, wanted, upIsBad))));
      charts.forEach(({ name, set }) => set(stats[name].series, names, label));
      $('tools').replaceChildren(stats.tools_by.length ? bars(stats.tools_by.map(({ tool, total }) => ({ name: tool, value: total })))
        : h('ul', { className: 'plain' }, empty('Aucun usage sur cette période. Les outils de La Machine ne sont pas encore construits : leurs usages arriveront ici.')));
      astrolabe(today.logins.series);
    };
  });
  $('periods').append(...Object.entries(LABELS).map(([id, label]) => h('label', {}, h('input', { type: 'radio', name: 'period', value: id, checked: id === period }), h('span', {}, label))));
  $('periods').addEventListener('change', (event) => { period = event.target.value; refresh(); });
  return refresh;
}

// Répartitions du jour, à partir de admin_overview().
export function drawToday(overview) {
  $('total').textContent = `${number.format(overview.members)} membres au total${overview.suspended ? `, dont ${number.format(overview.suspended)} suspendus` : ''}.`;
  const { pills } = overview;
  $('pills').replaceChildren(bars([['Rouge', pills.red, 'pill-red'], ['Bleue', pills.blue, 'pill-blue'], ['Pas choisie', pills.none, 'pill-none']].map(([name, value, tone]) => ({ name, value, tone })), { total: overview.members }));
  $('levels').replaceChildren(bars(overview.levels.map(({ level, title, n }) => ({ name: `${level}. ${title}`, value: n })), { total: overview.members }));
  $('survey').replaceChildren(bars(overview.survey.map(({ platform, total }) => ({ name: platform === 'aucune' ? 'Aucune' : platform, value: Number(total) }))));
  const { content } = overview;
  $('content').replaceChildren(facts([['Fragments publiés', content.fragments], ['Fragments en brouillon', content.fragments_draft], ['Théories sans Décodage', '0 (la base les refuse)'],
    ['Énigmes publiées', content.enigmes], ['Énigmes en brouillon', content.enigmes_draft], ['Énigmes résolues', content.solved]]));
}
