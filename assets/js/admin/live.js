// Le direct : connectés, journal, alertes. Le journal arrive par Supabase Realtime ; la règle RLS de la table y
// vérifie aussi le rôle et le code. Si le direct ne s'ouvre pas, une relecture toutes les 30 s prend le relais.
import { supabase } from '../supabase-client.js';
import { EVENTS } from '../lib/events.js';
import { h, number } from './charts.js';
import { $, ago, ask, button, card, empty, fullDate, icon, rpc, stamp, toast, who } from './kit.js';
import { actions } from './members.js';

const HOUR = 3_600_000;
const EVERY_MS = 30_000;
const FIRST = window.matchMedia('(max-width: 699px)').matches ? 5 : window.matchMedia('(min-width: 1500px)').matches ? 14 : 10;
const reading = (id) => $(id).matches(':hover, :focus-within') || $('sheet').open;   // on ne bouge pas ce qui est lu ou cliqué

export function mountLive() {
  const filters = $('journal-filters');
  filters.elements.type.append(...Object.entries(EVENTS).map(([value, name]) => h('option', { value }, name)));
  let shown = FIRST;
  let live = true;
  let connected = false;
  let newest = 0;

  const online = card('connectes', async () => {
    const rows = await rpc('admin_online');
    return () => {
      $('online-count').textContent = number.format(rows.length);
      $('online').replaceChildren(...rows.map(({ id, username, avatar, page, since }) => h('li', {}, who({ id, username, avatar }),
        h('span', { className: 'what' }, h('code', {}, page), ` depuis ${ago(since)}`), actions(id, username))));
      if (!rows.length) $('online').replaceChildren(empty('Personne en ce moment.'));
    };
  });

  const journal = card('journal', async () => {
    const { member, type, span } = filters.elements;
    let query = supabase.from('activity_feed').select('id,user_id,username,event,detail,created_at,target_id,target_name')
      .gte('created_at', new Date(Date.now() - span.value * HOUR).toISOString());
    const name = member.value.trim().replace(/[^A-Za-z0-9_.-]/g, '');   // seuls caractères permis dans un pseudo
    if (name) query = query.or(`username.ilike."%${name}%",target_name.ilike."%${name}%"`);
    if (type.value) query = query.eq('event', type.value);
    const rows = await ask(query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(0, shown));
    return () => {
      const lines = rows.slice(0, shown);
      $('events').replaceChildren(...lines.map((line) => {
        const about = line.target_id ?? line.user_id;
        return h('li', { className: newest && line.id > newest ? 'new' : '' }, h('time', { dateTime: line.created_at, title: fullDate(line.created_at) }, stamp(line.created_at)),
          who({ id: line.user_id, username: line.username }), h('span', { className: 'what' }, h('b', { className: 'type' }, EVENTS[line.event] ?? line.event),
            line.detail && ` ${line.detail}`, line.target_name && ` (${line.target_name})`), actions(about, line.target_name ?? line.username));
      }));
      newest = Math.max(newest, ...lines.map(({ id }) => id));
      if (!lines.length) $('events').replaceChildren(empty('Aucune ligne pour ces filtres. ', button('Effacer les filtres', () => { filters.reset(); return journal(); })));
      $('more').hidden = rows.length <= shown;
      status();
    };
  });

  const SEVERITY = { critique: 'Critique', serieux: 'Sérieux', attention: 'À surveiller' };
  const alerts = card('alertes', async () => {
    const rows = await rpc('admin_alerts');
    return () => {
      $('alerts').replaceChildren(...rows.map((alert) => h('li', { className: `alert ${alert.severity}` },
        h('p', { className: 'alert-head' }, h('span', { className: 'severity' }, icon('alerte'), SEVERITY[alert.severity]), h('strong', {}, alert.rule), h('span', { className: 'sub' }, `${alert.tool}, il y a ${ago(alert.created_at)}`)),
        alert.detail && h('p', { className: 'alert-detail' }, alert.detail),
        h('div', { className: 'alert-row' }, who({ id: alert.user_id, username: alert.username }), actions(alert.user_id, alert.username), button('Classer sans suite', async () => {
          await rpc('admin_close_alert', { p_id: alert.id });
          toast('Alerte classée. Action notée au journal.');
          await Promise.all([alerts(), journal()]);
          $('alertes').focus();
        })))));
      if (!rows.length) $('alerts').replaceChildren(empty('Aucune alerte. Elles arriveront avec les outils de La Machine : aucun ne tourne encore.'));
    };
  });

  function status() {
    $('live-state').textContent = !live ? 'En pause : la liste ne bouge plus.' : connected ? '● En direct' : 'Relecture toutes les 30 secondes';
    $('live').textContent = live ? 'Mettre en pause' : 'Reprendre le direct';
    $('live').setAttribute('aria-pressed', String(live));
  }
  let timer = 0;
  let waiting = false;     // des lignes sont arrivées pendant la lecture
  const arrived = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!live || document.hidden) return;
      if (reading('events')) { waiting = true; return; }
      waiting = false;
      journal();
      if (!reading('online')) online();
    }, 800);
  };
  $('events').addEventListener('pointerleave', () => { if (waiting) arrived(); });
  $('events').addEventListener('focusout', () => { if (waiting) arrived(); });

  filters.addEventListener('submit', (event) => event.preventDefault());
  let typing = 0;
  filters.addEventListener('input', () => { clearTimeout(typing); shown = FIRST; newest = 0; typing = setTimeout(journal, 300); });
  $('more').addEventListener('click', () => { shown += 20; journal(); });
  $('live').addEventListener('click', () => { live = !live; status(); if (live) journal(); });

  supabase.channel('observatoire-journal')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_log' }, arrived)
    .subscribe((state) => { connected = state === 'SUBSCRIBED'; status(); });
  setInterval(() => {
    if (document.hidden) return;
    if (!reading('online')) online();
    if (live && !connected && !reading('events')) journal();
  }, EVERY_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { online(); if (live) journal(); } });
  status();
  return { refresh: () => Promise.all([online(), journal(), alerts()]), journal, isLive: () => connected };
}
