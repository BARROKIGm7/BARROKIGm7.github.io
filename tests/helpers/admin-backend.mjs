// Base simulée pour admin.html : réponses de la forme exacte des fonctions de 0012, et facteurs TOTP.
// Le bon code est 123456. La connexion Realtime est remplacée dans la page : rien ne sort du navigateur.
import { member, session } from './backend.mjs';
import { POLICY_VERSION } from '../../assets/js/config.js';

const ids = (n) => `22222222-2222-4222-8222-${String(n).padStart(12, '0')}`;
const minutesAgo = (n) => new Date(Date.now() - n * 60_000).toISOString();
const token = (aal) => {
  const { access_token: jwt, ...rest } = session();
  const [head, body, sign] = jwt.split('.');
  const claims = { ...JSON.parse(Buffer.from(body, 'base64url')), aal, amr: [{ method: 'totp', timestamp: Math.floor(Date.now() / 1000) }] };
  return { ...rest, access_token: [head, Buffer.from(JSON.stringify(claims)).toString('base64url'), sign].join('.') };
};
const wave = (n, k) => Array.from({ length: n }, (_, i) => Math.round((Math.sin(i / 2 + k) + 1.2) * (k + 2)));
const COUNTS = { '24h': 24, '7j': 7, '30j': 30, '1an': 52 };

// Un faux WebSocket : accepte l'abonnement, et window.fakeInsert() annonce une nouvelle ligne du journal.
const SOCKET = `window.WebSocket = class extends EventTarget {
  static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
  constructor(url) { super(); this.url = url; this.readyState = 0; setTimeout(() => { this.readyState = 1; this.onopen?.({}); }, 5); }
  reply(join, ref, topic, event, payload) { this.onmessage?.({ data: JSON.stringify(this.list ? [join, ref, topic, event, payload] : { topic, event, payload, ref, join_ref: join }) }); }
  send(data) {
    const m = JSON.parse(data); this.list = Array.isArray(m);
    const [join, ref, topic, event, payload] = this.list ? m : [m.join_ref, m.ref, m.topic, m.event, m.payload];
    const changes = (payload?.config?.postgres_changes ?? []).map((c, i) => ({ ...c, id: i + 1 }));
    setTimeout(() => this.reply(join, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: changes } }), 5);
    if (event === 'phx_join') window.fakeInsert = () => this.reply(null, null, topic, 'postgres_changes', { ids: [1], data: { type: 'INSERT', schema: 'public', table: 'activity_log', commit_timestamp: new Date().toISOString(), columns: [{ name: 'id', type: 'int8' }], record: { id: 999 }, errors: null } });
  }
  close() { this.readyState = 3; this.onclose?.({}); }
};`;

export async function adminBackend(page, { me = member({ username: 'Chef_Test', role: 'admin' }), factors = [{ id: 'tel', status: 'verified' }], refuse = false } = {}) {
  const people = ['orion', 'lyra', 'vega', 'altair', 'nadir', 'zenith', 'cassio', 'rigel', 'mira', 'atlas', 'selene', 'hydra'].map((name, i) => ({
    id: ids(i), username: `test_${name}`, email: `${name}@test.local`, pill: ['red', 'blue', 'none'][i % 3], xp: i * 30, level: i % 5, role: 'user', privileges: [], status: 'active',
    created_at: minutesAgo(i * 900 + 40), last_sign_in_at: minutesAgo(i * 60), last_seen_at: minutesAgo(i * 60), policy_version: POLICY_VERSION, policy_accepted_at: minutesAgo(i * 900),
    suspended_reason: null, suspended_at: null, avatar: `/assets/pirates/${['vigie', 'corsaire', 'decodeur'][i % 3]}.svg`, has_image: false, verified: i % 2 === 0 }));
  const EVENTS = [['login', null], ['tool_open', 'dork-builder'], ['fragment_read', 'pierre-alchimiste'], ['admin_action', 'historique consulté'], ['enigme_failed', 'la-porte'], ['pill_red', null]];
  const state = { me, factors, broken: null, terminal: true, wallets: { open: false, chain: '84532', addresses: 3, members: 2 }, feeds: [], sources: [{ id: 'art-guerre', title: 'L’Art de la guerre', author: 'Sun Tzu', world: 'eveil', kind: 'eveil', nature: 'savoir', rights: 'domaine_public', etat: 'a_valider', storage_path: null, pdf_at: null, created_at: minutesAgo(9000) }],
    feed: Array.from({ length: 40 }, (_, i) => { const [event, detail] = EVENTS[i % 6]; const p = people[i % 12]; const admin = event === 'admin_action';
      return { id: 500 - i, user_id: admin ? me.id : p.id, username: admin ? me.username : p.username, event, detail, created_at: minutesAgo(i * 17 + 1), target_id: admin ? p.id : null, target_name: admin ? p.username : null }; }),
    echos: ['On apprend à vérifier', 'Le doute est une boussole', 'Une phrase avec une réponse'].map((texte, i) => ({ id: i + 1, texte, partie: 'wappity', statut: 'propose', actif: false, public: false, mention: i ? null : 'inspiré d’un livre de test', livre: null, page: null, texte_origine: null })),
    reports: [{ id: people[2].id, username: people[2].username, reasons: ['image choquante'], total: 2, first_at: minutesAgo(80), has_image: true }],
    alerts: [{ id: 7, user_id: people[1].id, username: people[1].username, tool: 'dork-builder', severity: 'serieux', rule: 'Alerte de test', detail: 'Données de test, jamais publiées.', created_at: minutesAgo(12) }] };
  const calls = [];
  const rpc = {
    me: () => state.me, admin_open: () => null, ping: () => null, log_event: () => null,
    my_history: () => [{ id: 2, event: 'admin_action', detail: 'réactivation', created_at: minutesAgo(3), by_admin: true }, { id: 1, event: 'login', detail: null, created_at: minutesAgo(9), by_admin: false }],
    admin_online: () => people.slice(0, 4).map(({ id, username, avatar }, i) => ({ id, username, avatar, page: ['/hub.html', '/ma-page.html'][i % 2], since: minutesAgo(i * 9 + 2) })),
    admin_list_users: ({ p_search: search, p_status: status }) => people.filter((p) => (!search || p.username.includes(search)) && (!status || p.status === status || p.role === status)),
    admin_member_history: ({ p_id: id }) => state.feed.filter((line) => line.user_id === id).map((line) => ({ ...line, by_admin: false })),
    admin_suspend: ({ p_id: id, p_reason: reason }) => { Object.assign(people.find((p) => p.id === id), { status: 'suspended', suspended_reason: reason, suspended_at: minutesAgo(0) }); return null; },
    admin_restore: ({ p_id: id }) => { Object.assign(people.find((p) => p.id === id), { status: 'active', suspended_reason: null }); return null; },
    admin_update_user: () => null, admin_reset_link: ({ p_id: id }) => people.find((p) => p.id === id).email,
    admin_review_echos: ({ p_ids: list, p_statut: statut }) => list.map((id) => { const erreur = id === 3 && statut === 'valide' ? 'Écho refusé : il contient une réponse d’énigme.' : null; if (!erreur) Object.assign(state.echos.find((e) => e.id === id), { statut, actif: statut === 'valide' }); return { id, erreur }; }),
    admin_edit_echo: ({ p_id: id, p_texte: texte }) => { Object.assign(state.echos.find((e) => e.id === id), { texte, statut: 'propose' }); return null; }, admin_add_echo: () => 9,
    admin_set_echo: ({ p_id: id, p_actif: actif, p_public: open }) => { Object.assign(state.echos.find((e) => e.id === id), { actif, public: open }); return null; },
    admin_list_sources: () => state.sources,
    admin_save_source: ({ p_id: id, p_title: title, p_pdf: pdf }) => { state.sources.unshift({ id, title, author: null, world: 'eveil', kind: 'eveil', nature: 'savoir', rights: 'protege', etat: 'depose', storage_path: pdf ? `${id}.pdf` : null, pdf_at: null, pdf_size: 2_400_000, created_at: minutesAgo(0) }); return pdf ? `${id}.pdf` : null; },
    admin_remove_pdf: ({ p_id: id }) => { state.sources.find((s) => s.id === id).pdf_at = null; return `${id}.pdf`; },
    admin_reports: () => state.reports, admin_remove_image: ({ p_member: id }) => { state.reports = []; return `${id}/avatar.webp`; }, admin_dismiss_reports: () => { state.reports = []; return null; },
    admin_alerts: () => state.alerts, admin_close_alert: () => { state.alerts = []; return null; },
    admin_wallets: () => state.wallets,
    admin_set_wallet_link: ({ p_on: on }) => { state.wallets.open = on; return null; },
    admin_set_terminal: ({ p_on: on }) => { state.terminal = on; return null; },
    admin_add_feed: ({ p_title: title, p_url: url, p_kind: kind }) => { state.feeds.push({ id: 1, title, url, kind }); return null; }, admin_remove_feed: () => { state.feeds = []; return null; },
    admin_stats: ({ p_period: period }) => { const n = COUNTS[period]; const hours = { '24h': 1, '7j': 24, '30j': 24, '1an': 168 }[period];
      const stats = Object.fromEntries(['signups', 'logins', 'active', 'echos', 'alerts', 'tools'].map((name, k) => { const series = wave(n, k); const now = series.reduce((a, b) => a + b, 0); return [name, { series, now, before: k % 2 ? now + 7 : Math.round(now / 2) }]; }));
      return { ...stats, from: minutesAgo((n - 1) * hours * 60), tools_by: [{ tool: 'dork-builder', total: stats.tools.now }] }; },
    admin_overview: () => ({ members: 128, suspended: people.filter((p) => p.status === 'suspended').length, pills: { red: 61, blue: 45, none: 22 }, levels: ['Dormeur', 'Éveillé', 'Décodeur', 'Veilleur', 'Alchimiste', 'Gardien'].map((title, level) => ({ level, title, n: [60, 30, 20, 10, 6, 2][level] })),
      survey: ['discord', 'instagram', 'snapchat', 'tiktok', 'x', 'telegram', 'whatsapp', 'youtube', 'aucune'].map((platform, i) => ({ platform, total: 40 - i * 4 })), echos: { propose: 3, valide: 12, refuse: 1 }, reports: 1, alerts: 1,
      content: { fragments: 6, fragments_draft: 2, enigmes: 0, enigmes_draft: 1, solved: 0 }, policy: { current: POLICY_VERSION, versions: [{ version: POLICY_VERSION, n: 100 }, { version: '2026-12-22', n: 26 }, { version: null, n: 2 }] },
      terminal: state.terminal, feeds: state.feeds, tools: ['dork-builder'], system: { schema_version: '0012', last_purge: { at: minutesAgo(600), rows: 12 }, cron: { schedule: '17 3 * * *', active: true }, database_bytes: 13_000_000, log_rows: 512, realtime: true } }),
  };
  page.on('Fetch.requestPaused', ({ requestId, request }) => {
    const url = new URL(request.url);
    const path = url.pathname;
    const { method } = request;
    if (method !== 'OPTIONS') calls.push({ method, path, query: decodeURIComponent(url.search).replaceAll('+', ' '), body: request.postData });
    const reply = (status, body, type = 'application/json') => page.send('Fetch.fulfillRequest', { requestId, responseCode: status, body: Buffer.from(type === 'application/json' ? JSON.stringify(body) : body).toString('base64'),
      responseHeaders: Object.entries({ 'content-type': type, 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, x-client-info, x-supabase-api-version, prefer, x-upsert, cache-control, content-profile, accept-profile, range', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }).map(([name, value]) => ({ name, value })) });
    if (method === 'OPTIONS') return reply(200, {});
    const name = path.match(/\/rpc\/(\w+)$/)?.[1];
    if (name) {
      if (name === 'admin_wallets' && !state.wallets) return reply(404, { code: 'PGRST202', message: name });
      if (name === 'admin_set_wallet_link') { const { p_on: on, p_announced: told } = JSON.parse(request.postData); if (on && !told) return reply(400, { code: 'P0001', message: 'Confirme d\'abord que les règles l\'annoncent.' }); }
      if (name === state.broken) return reply(500, { message: 'panne' });
      if (refuse && name.startsWith('admin_')) return reply(400, { code: 'P0001', message: 'Réservé à l\'admin, avec double authentification.' });
      return rpc[name] ? reply(200, rpc[name](JSON.parse(request.postData || '{}'))) : reply(404, { code: 'PGRST202', message: name });
    }
    if (path.endsWith('/auth/v1/user')) return reply(200, { ...session().user, factors: state.factors.map((f) => ({ factor_type: 'totp', friendly_name: 'Téléphone', created_at: minutesAgo(5000), ...f })) });
    if (path.endsWith('/factors')) { state.factors.push({ id: 'nouveau', status: 'unverified', friendly_name: 'Second' }); return reply(200, { id: 'nouveau', type: 'totp', totp: { qr_code: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#fff"/><path d="M5 5h20v20H5zM35 5h20v20H35zM5 35h20v20H5z" fill="#000"/></svg>', secret: 'SECRETDETEST', uri: 'otpauth://test' } }); }
    if (path.endsWith('/challenge')) return reply(200, { id: 'defi', type: 'totp', expires_at: Math.floor(Date.now() / 1000) + 300 });
    if (path.endsWith('/verify')) {
      if (JSON.parse(request.postData).code !== '123456') return reply(422, { code: 'mfa_verification_failed', error_code: 'mfa_verification_failed', msg: 'Invalid TOTP code entered' });
      state.factors.find(({ id }) => path.includes(`/${id}/`)).status = 'verified';
      return reply(200, token('aal2'));
    }
    if (/\/factors\/[^/]+$/.test(path)) { state.factors = state.factors.filter(({ id }) => !path.endsWith(`/${id}`)); return reply(200, { id: path.split('/').at(-1) }); }
    if (path.endsWith('/activity_feed')) return reply(200, state.feed.slice(0, Number(url.searchParams.get('limit') ?? 20)));
    if (path.endsWith('/rest/v1/echos')) return reply(200, state.echos.filter(({ statut }) => `eq.${statut}` === url.searchParams.get('statut')));
    if (path.includes('/storage/v1/object/')) {
      if (method === 'GET') return reply(200, '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#385"/></svg>', 'image/svg+xml');
      if (method === 'DELETE') return reply(200, [{ name: 'retiré' }]);
      const source = state.sources.find(({ storage_path: file }) => file && path.endsWith(file));
      if (source) source.pdf_at = minutesAgo(0);
      return reply(200, { Key: path, Id: 'x' });
    }
    return reply(200, []);
  });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: SOCKET });
  await page.send('Fetch.enable', { patterns: [{ urlPattern: 'https://*.supabase.co/*' }] });
  return { state, calls };
}
