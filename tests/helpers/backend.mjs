// Supabase simulé dans le navigateur de test : aucun compte réel, aucune écriture réelle.
// `state.me` est le membre connecté ; `calls` garde les requêtes. Les règles, elles, sont testées
// sur une vraie base par supabase/tests/.
import { POLICY_VERSION } from '../../assets/js/config.js';

const base64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const ID = '11111111-1111-4111-8111-111111111111';

export const CHARACTERS = [
  ['vigie', 'La Vigie', 'Voit venir ce que les autres ratent.', 0], ['decodeur', 'Le Décodeur', 'Lit derrière les signes.', 0],
  ['corsaire', 'La Corsaire', 'Prend le large, mais respecte les règles.', 0], ['alchimiste', 'L’Alchimiste', 'Change le doute en savoir.', 1],
  ['cartographe', 'Le Cartographe', 'Dessine ce que personne n’a relié.', 3], ['capitaine', 'Capitaine du Néant', 'A traversé la galaxie, et en est revenu.', 5],
].map(([id, name, tagline, level_min]) => ({ id, name, tagline, level_min, avatar: `/assets/pirates/${id}.svg` }));

export const member = (changes = {}) => ({
  id: ID, username: 'Neo_Test', pill: 'red', xp: 20, level: 0, title: 'Dormeur', next_level_xp: 50, role: 'user', status: 'active',
  policy_version: POLICY_VERSION, policy_current: POLICY_VERSION, policy_accepted_at: '2026-12-22T10:00:00Z', survey_answered: true, adult_confirmed: true,
  character: null, bio: '', about: '', listed: false, verified: false, has_image: false, ...changes });

// Les pirates visibles. Comme 0014_pirates.sql : un membre caché n'en sort jamais.
export const PIRATES = [
  { id: '22222222-2222-4222-8222-222222222222', username: 'demo_altair', bio: '<b>Je lis les étoiles.</b>', about: 'Ligne 1\nLigne 2', level: 3, title: 'Décrypteur', avatar: '/assets/pirates/vigie.svg', verified: true, has_image: true },
  { id: '33333333-3333-4333-8333-333333333333', username: 'demo_nova', bio: '', about: '', level: 0, title: 'Dormeur', avatar: null, verified: false, has_image: false },
];

export async function mockBackend(page, me) {
  const state = { me, platforms: ['discord'], image: null, taken: 'deja_pris', failUpload: false };
  const calls = [];
  page.on('Fetch.requestPaused', ({ requestId, request }) => {
    const path = new URL(request.url).pathname;
    const { method } = request;
    if (method !== 'OPTIONS') calls.push({ method, path, body: request.postData });
    const reply = (status, body, type = 'application/json') => page.send('Fetch.fulfillRequest', {
      requestId, responseCode: status, body: (type === 'application/json' ? Buffer.from(JSON.stringify(body)) : body).toString('base64'),
      responseHeaders: Object.entries({ 'content-type': type, 'access-control-allow-origin': '*',
        'access-control-allow-headers': '*, authorization', 'access-control-allow-methods': '*' }).map(([name, value]) => ({ name, value })) });
    if (method === 'OPTIONS') return reply(200, {});
    if (path.endsWith('/rpc/me')) return reply(200, state.me);
    if (path.endsWith('/rpc/list_pirates')) {
      if (state.noPirates) return reply(404, { code: 'PGRST202', message: 'introuvable' });
      const { p_search: search, p_after: after } = JSON.parse(request.postData);
      const all = state.pirates ?? PIRATES;
      return reply(200, search ? all.filter(({ username }) => username.includes(search.slice(0, 8))).slice(0, 8) : all.filter(({ username }) => !after || username > after).slice(0, 30));
    }
    if (path.endsWith('/rpc/pirate_page')) {
      const found = PIRATES.find(({ username }) => username === JSON.parse(request.postData).p_username.toLowerCase());
      return reply(200, found ? { ...found, mine: false, character: found.avatar && { name: 'La Vigie', tagline: '', avatar: found.avatar } } : null);
    }
    if (path.endsWith('/rpc/report_image')) return state.reportsFull ? reply(400, { code: 'P0001', message: "Trop de signalements aujourd'hui. Réessaie demain." }) : reply(200, null);
    if (path.endsWith('/pirate_profiles')) return reply(200, CHARACTERS);
    if (path.endsWith('/platform_interests')) return reply(200, state.platforms.map((platform) => ({ platform })));
    if (path.endsWith('/rpc/save_platforms')) { state.platforms = JSON.parse(request.postData).p_platforms; return reply(200, null); }
    if (path.endsWith('/rpc/save_my_profile')) {
      const sent = JSON.parse(request.postData);
      if (sent.p_username === state.taken) return reply(409, { code: '23505', message: 'duplicate key' });
      const character = CHARACTERS.find(({ id }) => id === sent.p_character);
      if (character?.level_min > state.me.level) return reply(400, { code: 'P0001', message: `Ce personnage se débloque au niveau ${character.level_min}.` });
      Object.assign(state.me, { username: sent.p_username, bio: sent.p_bio, about: sent.p_about, listed: sent.p_listed, ...(character && { character }) });
      return reply(200, null);
    }
    if (path.includes('/storage/v1/object/')) {
      if (method === 'GET') return state.image ? reply(200, state.image, 'image/webp') : reply(400, { message: 'absent' });
      if (method === 'DELETE') { state.me.has_image = false; return reply(200, []); }
      if (state.failUpload) return reply(500, { message: 'panne' });
      state.me.has_image = true;
      return reply(200, { Key: path });
    }
    return reply(200, []);
  });
  await page.send('Fetch.enable', { patterns: [{ urlPattern: 'https://*.supabase.co/*' }] });
  return { state, calls };
}

// Session simulée, au format de supabase-js.
export function session() {
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const token = `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ sub: ID, exp: expires })}.c2lnbmF0dXJl`;
  return { access_token: token, refresh_token: 'jeton-de-test', token_type: 'bearer', expires_in: 3600, expires_at: expires, user: { id: ID, email: 'test@test.local' } };
}

// Ouvre la page `path` avec une session simulée déjà enregistrée dans ce navigateur.
// `sign` : ce qui prouve que la page est prête ('' pour les pages sans Guide).
export async function enter(page, site, path, storage = {}, sign = '.guide-actions') {
  await page.goto(`${site}/404.html`);
  await page.waitFor('location.pathname === "/404.html" && document.readyState === "complete"', 'préparation');
  await page.evaluate(`(async () => {
    const { SUPABASE_URL } = await import('/assets/js/config.js');
    localStorage.setItem('sb-' + new URL(SUPABASE_URL).hostname.split('.')[0] + '-auth-token', ${JSON.stringify(JSON.stringify(session()))});
    for (const [key, value] of Object.entries(${JSON.stringify(storage)})) localStorage.setItem(key, value);
    window.sessionReady = true;
  })(); 0`);
  await page.waitFor('window.sessionReady === true', 'session simulée');
  await page.goto(`${site}${path}`);
  await page.waitFor(`location.pathname === ${JSON.stringify(path.split(/[?#]/)[0])} && document.querySelector('#contenu')?.hidden === false && ${sign ? `!!document.querySelector('${sign}')` : 'true'}`, path);
}
