// Les membres : liste, fiche, rôle, suspension avec motif, historique.
import { SITE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config.js';
import { oauthRedirect } from '../lib/route.js';
import { describe } from '../lib/events.js';
import { h, number } from './charts.js';
import { $, ago, button, card, closeSheet, empty, facts, fullDate, known, openSheet, plural, rpc, select, sheetForm, stamp, toast, who } from './kit.js';

const MOTIFS = ['Recherche sur une personne privée', 'Harcèlement ou exposition d’une personne', 'Automatisation abusive',
  'Tentative d’accès non autorisée', 'Contenu interdit', 'Autre (à préciser)'];
const PILLS = { red: 'rouge', blue: 'bleue', none: 'pas encore choisie' };
const filters = $('member-filters');
let mine = null;
let changed = () => {};

async function find(id) {
  if (!known.has(id)) for (const member of await rpc('admin_list_users')) known.set(member.id, member);
  if (!known.has(id)) throw Object.assign(new Error('Ce membre n’est pas dans les 200 derniers : cherche son pseudo dans Membres.'), { code: 'P0001' });
  return known.get(id);
}

// Les mêmes actions sur chaque ligne où un membre apparaît.
export function actions(id, username) {
  if (!id) return h('span');
  const make = (text, run, className) => { const node = button(text, run, className); node.append(h('span', { className: 'sr-only' }, ` ${username}`)); return node; };
  const suspended = known.get(id)?.status === 'suspended';
  return h('span', { className: 'acts' }, make('Voir', () => openMember(id)),
    id !== mine && (suspended ? make('Réactiver', () => restore(id)) : make('Suspendre', () => openSuspend(id), 'act danger')));
}

export async function openMember(id) {
  const member = await find(id);
  const history = await rpc('admin_member_history', { p_id: id });
  const self = id === mine;
  openSheet(`Membre : ${member.username}`,
    facts([['Email', member.email ?? 'aucun'], ['Rôle', member.role === 'admin' ? 'admin' : 'membre'],
      ['Statut', member.status === 'suspended' ? `suspendu le ${fullDate(member.suspended_at)} : ${member.suspended_reason ?? 'sans motif'}` : 'actif'],
      ['Niveau', `${member.level} (${number.format(member.xp)} XP)`], ['Pilule', PILLS[member.pill]], ['Badge « Vérifié »', member.verified ? 'oui' : 'non'],
      ['Inscription', fullDate(member.created_at)], ['Dernière connexion', fullDate(member.last_sign_in_at)],
      ['Règles acceptées', member.policy_version ? `version ${member.policy_version}, le ${fullDate(member.policy_accepted_at)}` : 'jamais']]),
    h('h3', {}, 'Historique'), h('p', { className: 'sub' }, 'Le membre voit ces mêmes lignes dans « Ma page », et que tu les as lues.'),
    h('ul', { className: 'plain' }, history.map((line) => h('li', {}, h('time', { dateTime: line.created_at }, stamp(line.created_at)), ` ${describe(line)}`))),
    h('div', { className: 'confirm-actions' }, !self && button('Changer le rôle', () => openRole(member), 'button'),
      member.email && button('Envoyer un lien de réinitialisation', () => openReset(member), 'button'),
      !self && (member.status === 'suspended' ? button('Réactiver', async () => { await restore(id); closeSheet(); }, 'button') : button('Suspendre', () => openSuspend(id), 'button danger')),
      button('Fermer', closeSheet, 'button primary')));
}

function openRole(member) {
  sheetForm(`Rôle de ${member.username}`, [
    h('p', {}, 'Un admin lit tout le journal et peut suspendre des comptes. Il lui faudra aussi la double authentification.'),
    h('label', { htmlFor: 'role' }, 'Rôle'), Object.assign(select('role', { user: 'Membre', admin: 'Admin' }, member.role), { id: 'role' }),
  ], { submit: 'Enregistrer le rôle', send: async ({ role }) => {
    if (role.value === member.role) return;
    await rpc('admin_update_user', { p_id: member.id, p_role: role.value });
    toast(`${member.username} est maintenant ${role.value === 'admin' ? 'admin' : 'membre'}. Action notée au journal.`);
    changed();
  } });
}

// Sans secret PKCE : le lien s'ouvrira dans le navigateur du membre, pas dans celui de l'admin.
function openReset(member) {
  sheetForm(`Mot de passe de ${member.username}`, [h('p', {}, 'Supabase lui envoie le lien habituel. Tu ne vois jamais son mot de passe, et rien ne change tant que le membre n’ouvre pas ce lien.')], {
    submit: 'Envoyer le lien', send: async () => {
      const email = await rpc('admin_reset_link', { p_id: member.id });
      const response = await fetch(`${SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(oauthRedirect(SITE_URL, window.location.origin))}`,
        { method: 'POST', headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      if (!response.ok) throw Object.assign(new Error('envoi refusé'), { status: response.status });
      toast(`Lien envoyé à ${member.username}. Action notée au journal.`);
      changed();
    } });
}

async function openSuspend(id) {
  const member = await find(id);
  const motif = h('select', { id: 'motif', name: 'motif' }, h('option', { value: '' }, 'Choisir un motif'), MOTIFS.map((text) => h('option', {}, text)));
  const note = h('textarea', { id: 'precision', name: 'precision', rows: 3, maxLength: 120 });
  const preview = h('blockquote', {});
  const reason = () => [motif.value.startsWith('Autre') ? '' : motif.value, note.value.trim()].filter(Boolean).join('. ');
  const update = () => { preview.textContent = `Ton compte WAPPπY est suspendu. Motif : ${reason() || '…'}`; };
  const form = sheetForm(`Suspendre ${member.username}`, [
    h('p', {}, 'Le compte est bloqué tout de suite, sur toutes les pages. Tu peux le réactiver à tout moment.'),
    h('label', { htmlFor: 'motif' }, 'Motif (obligatoire)'), motif, h('label', { htmlFor: 'precision' }, 'Précision'), note,
    h('p', { className: 'sub' }, 'Ce que le membre lira, avec la façon de contester :'), preview,
  ], { submit: 'Suspendre ce compte', className: 'button danger', send: async () => {
    if (!motif.value) { motif.focus(); throw new Error('Choisis un motif.'); }
    if (!reason()) { note.focus(); throw new Error('Précise le motif.'); }
    await rpc('admin_suspend', { p_id: id, p_reason: reason() });
    toast(`${member.username} est suspendu. Action notée au journal.`);
    known.delete(id);
    changed();
  } });
  form.addEventListener('input', update);
  update();
}

async function restore(id) {
  await rpc('admin_restore', { p_id: id });
  toast('Compte réactivé. Action notée au journal.');
  known.delete(id);
  changed();
}

export function mountMembers({ me, onChange }) {
  mine = me.id;
  const FIRST = 10;
  let shown = FIRST;
  let list = [];
  const draw = () => {
    $('member-list').replaceChildren(...list.slice(0, shown).map((member) => h('li', {}, who(member),
      h('span', { className: 'what' }, [member.role === 'admin' && 'admin', `niveau ${member.level}`, `inscrit il y a ${ago(member.created_at)}`,
        member.status === 'suspended' && member.suspended_reason].filter(Boolean).join(', ')), actions(member.id, member.username))));
    if (!list.length) $('member-list').replaceChildren(empty('Aucun membre pour cette recherche. ', button('Tout afficher', () => { filters.reset(); return refresh(); })));
    $('member-more').hidden = list.length <= shown;
    $('member-count').textContent = list.length === 200 ? 'Les 200 plus récents. Cherche un pseudo ou un email pour les autres.' : plural(list.length, 'membre');
  };
  const refresh = card('membres', async () => {
    const { search, status } = filters.elements;
    const rows = await rpc('admin_list_users', { p_search: search.value || null, p_status: status.value || null });
    return () => { list = rows; for (const member of rows) known.set(member.id, member); draw(); };
  });
  let timer = 0;
  filters.addEventListener('submit', (event) => event.preventDefault());
  filters.addEventListener('input', () => { clearTimeout(timer); shown = FIRST; timer = setTimeout(refresh, 300); });
  $('member-more').addEventListener('click', () => { shown += 20; draw(); });
  changed = () => { refresh(); onChange(); };
  return refresh;
}
