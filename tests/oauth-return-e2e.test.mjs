// Retour de Discord dans un vrai navigateur, avec un Supabase et un Discord simulés : aucun compte réel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';

const code = '0f0e0d0c-1111-4222-8333-444455556666';
const base64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const expires = Math.floor(Date.now() / 1000) + 3600;
const user = { id: '11111111-1111-4111-8111-111111111111', email: 'test@test.local', user_metadata: { full_name: 'Néo Test' } };
const accessToken = `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ sub: user.id, exp: expires })}.c2lnbmF0dXJl`;
const session = { access_token: accessToken, refresh_token: 'jeton-de-test', token_type: 'bearer', expires_in: 3600, expires_at: expires, user };
const newMember = { id: user.id, username: 'user_1a2b3c4d', pill: 'none', status: 'active', policy_accepted_at: null };

test('retour de Discord, où que Supabase renvoie', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  const page = await openPage(t);
  const calls = [];
  const consoleText = [];
  let returnTo;

  page.on('Runtime.consoleAPICalled', ({ args }) => consoleText.push(JSON.stringify(args)));
  page.on('Fetch.requestPaused', ({ requestId, request }) => {
    const url = new URL(request.url);
    calls.push({ method: request.method, path: url.pathname, query: url.searchParams, body: request.postData });
    const reply = (status, body, headers = {}) => page.send('Fetch.fulfillRequest', {
      requestId, responseCode: status, body: Buffer.from(JSON.stringify(body)).toString('base64'),
      responseHeaders: Object.entries({ 'content-type': 'application/json', 'access-control-allow-origin': '*',
        'access-control-allow-headers': '*, authorization', 'access-control-allow-methods': '*', ...headers })
        .map(([name, value]) => ({ name, value })),
    });
    if (request.method === 'OPTIONS') return reply(200, {});
    if (url.pathname.endsWith('/settings')) return reply(200, { external: { discord: true } });
    if (url.pathname.endsWith('/authorize')) return reply(302, {}, { location: returnTo });
    if (url.pathname.endsWith('/token')) return reply(200, session);
    if (url.pathname.endsWith('/user')) return reply(200, user);
    if (url.pathname.endsWith('/rpc/me')) return reply(200, newMember);
    if (url.pathname.endsWith('/rpc/username_available')) return reply(200, true);
    return reply(200, []);
  });
  await page.send('Runtime.enable');
  await page.send('Fetch.enable', { patterns: [{ urlPattern: 'https://*.supabase.co/*' }] });

  const clean = 'location.search === "" && location.hash === ""';
  const statusSays = (text) => `location.pathname === "/auth.html" && ${clean} && document.querySelector("#status")?.textContent.includes(${JSON.stringify(text)})`;
  const onboarding = `location.pathname === "/onboarding.html" && ${clean} && document.querySelector("#contenu")?.hidden === false`;

  await t.test('annulation renvoyée sur l’accueil : message sur auth.html, adresse effacée', async () => {
    await page.goto(`${site}/?error=access_denied&error_description=x#error=access_denied`);
    await page.waitFor(statusSays('annulée ou refusée'), 'message d’annulation');
  });

  await t.test('code sans secret dans ce navigateur : message clair, aucune demande de session', async () => {
    await page.goto(`${site}/hub.html?code=${code}`);
    await page.waitFor(statusSays('navigateur où tu l’as demandé'), 'message PKCE');
    assert.ok(!calls.some(({ path }) => path.endsWith('/token')));
  });

  await t.test('clic sur Discord, retour sur l’accueil avec un code : « Finaliser ton entrée »', async () => {
    returnTo = `${site}/?code=${code}`;
    await page.evaluate('document.querySelector("[data-oauth=discord]").click()');
    await page.waitFor(onboarding, 'Finaliser ton entrée');
    const { query } = calls.find(({ path }) => path.endsWith('/authorize'));
    assert.equal(query.get('redirect_to'), `${site}/auth.html`);
    assert.equal(query.get('code_challenge_method'), 's256');
    const exchange = calls.filter(({ method, path }) => method === 'POST' && path.endsWith('/token'));
    assert.equal(exchange.length, 1, 'un seul échange');
    const body = JSON.parse(exchange[0].body);
    assert.equal(body.auth_code, code);
    assert.equal(createHash('sha256').update(body.code_verifier).digest('base64url'), query.get('code_challenge'));
  });

  await t.test('ancien format, jeton dans l’adresse d’une page publique : même parcours', async () => {
    await page.evaluate('localStorage.clear()');
    await page.goto(`${site}/regles.html#access_token=${accessToken}&refresh_token=jeton-de-test&token_type=bearer`);
    await page.waitFor(onboarding, 'Finaliser ton entrée');
  });

  await t.test('sondage coché sur « Finaliser ton entrée » : envoyé après l’acceptation des règles', async () => {
    await page.waitFor('document.querySelector("#username").value === "Neo_Test"', 'pseudo proposé');
    await page.evaluate(`document.querySelector("#rules").click(); document.querySelector("#adult").click();
      document.querySelector("[name=platforms][value=snapchat]").click();
      document.querySelector("#onboarding [type=submit]").click()`);
    const sent = () => calls.filter(({ method, path }) => method === 'POST' && /accept_policy|save_platforms/.test(path));
    await page.waitFor('localStorage.getItem("wappity-sondage") === null && document.querySelector("#status")?.textContent !== ""', 'envoi');
    for (let i = 0; i < 50 && sent().length < 2; i += 1) await page.evaluate('new Promise((done) => setTimeout(done, 50))');
    assert.deepEqual(sent().map(({ path }) => path.split('/').pop()), ['accept_policy', 'save_platforms']);
    assert.deepEqual(JSON.parse(sent()[1].body), { p_platforms: ['snapchat'] });
  });

  await t.test('ni code ni jeton dans la page ou la console', async () => {
    const seen = consoleText.join() + await page.evaluate('document.documentElement.outerHTML');
    for (const secret of [code, accessToken, 'jeton-de-test']) assert.ok(!seen.includes(secret));
  });
});
