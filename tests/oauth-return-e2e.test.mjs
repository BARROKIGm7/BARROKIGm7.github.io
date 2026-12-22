// Retour de Discord dans un vrai navigateur, avec un Supabase et un Discord simulés : aucun compte réel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { POLICY_VERSION } from '../assets/js/config.js';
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
  let member = newMember;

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
    if (url.pathname.endsWith('/rpc/me')) return reply(200, member);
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

  await t.test('retour arrière depuis Discord : le bouton marche encore', async (t) => {
    returnTo = `${site}/404.html`;   // tient lieu de page Discord
    const departures = () => calls.filter(({ path }) => path.endsWith('/authorize')).length;
    await page.evaluate('window.before = true; document.querySelector("[data-oauth=discord]").click()');
    await page.waitFor('location.pathname === "/404.html" && document.readyState === "complete"', 'départ');
    await page.evaluate('history.back()');
    await page.waitFor('location.pathname === "/auth.html" && document.readyState === "complete"', 'retour');
    // Machine très chargée : Chrome recharge parfois la page au lieu de la ressortir de son cache.
    if (await page.evaluate('window.before') !== true) t.diagnostic('page rechargée : le cache de retour arrière n’a pas servi cette fois');
    await page.waitFor('!document.querySelector("[data-oauth=discord]").disabled && document.querySelector("#status").hidden', 'bouton de nouveau actif');
    await page.evaluate('document.querySelector("[data-oauth=discord]").click()');
    await page.waitFor('location.pathname === "/404.html"', 'second départ');
    assert.equal(departures(), 2);
    await page.goto(`${site}/auth.html`);
    await page.waitFor('location.pathname === "/auth.html" && document.readyState === "complete"', 'connexion');
  });

  await t.test('clic sur Discord, retour sur l’accueil avec un code : « Finaliser ton entrée »', async () => {
    returnTo = `${site}/?code=${code}`;
    await page.evaluate('document.querySelector("[data-oauth=discord]").click()');
    await page.waitFor(onboarding, 'Finaliser ton entrée');
    const { query } = calls.findLast(({ path }) => path.endsWith('/authorize'));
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
      document.querySelector("#onboarding [type=submit]").click()`);
    await page.waitFor('document.querySelector("#platforms-error").textContent === "Coche au moins une case."', 'réponse obligatoire');
    assert.ok(!calls.some(({ path }) => /confirm_adult|accept_policy/.test(path)), 'rien n’est envoyé sans réponse');
    member = { ...newMember, username: 'Neo_Test', policy_accepted_at: '2026-12-22T10:00:00Z', policy_version: POLICY_VERSION, survey_answered: true };
    await page.evaluate(`for (const value of ["snapchat", "aucune", "x", "youtube"]) document.querySelector("[name=platforms][value=" + value + "]").click();
      document.querySelector("#onboarding [type=submit]").click()`);
    const sent = () => calls.filter(({ method, path }) => method === 'POST' && /confirm_adult|accept_policy|save_platforms/.test(path));
    await page.waitFor('location.pathname === "/wake.html" && document.querySelector("#contenu")?.hidden === false', 'pilules');
    assert.deepEqual(sent().map(({ path }) => path.split('/').pop()), ['confirm_adult', 'accept_policy', 'save_platforms']);
    assert.deepEqual(JSON.parse(sent()[2].body), { p_platforms: ['x', 'youtube'] });
  });

  await t.test('compte déjà créé : la question est posée une fois, avant d’entrer', async () => {
    member = { ...member, pill: 'blue', survey_answered: false };
    await page.goto(`${site}/hub.html`);
    await page.waitFor('location.pathname === "/hub.html" && !!document.querySelector("#guard-platforms")', 'question');
    assert.equal(await page.evaluate('document.querySelector("#contenu").hidden'), true);
    await page.evaluate('document.querySelector("#guard form [type=submit], #guard form button").click()');
    await page.waitFor('document.querySelector("#guard-platforms-error").textContent !== ""', 'réponse obligatoire');
    await page.evaluate('document.querySelector("#guard [value=aucune]").click(); document.querySelector("#guard form button").click()');
    await page.waitFor('document.querySelector("#contenu").hidden === false', 'hub');
    assert.deepEqual(JSON.parse(calls.findLast(({ method, path }) => method === 'POST' && path.endsWith('/save_platforms')).body), { p_platforms: ['aucune'] });
    member = { ...member, survey_answered: true };
    await page.evaluate('window.before = true');
    await page.reload();
    await page.waitFor('!window.before && document.querySelector("#contenu")?.hidden === false && !document.querySelector("#guard-platforms")', 'plus de question');
  });

  await t.test('18 ans jamais enregistrés : demandés une fois, avant d’entrer', async () => {
    const sent = () => calls.filter(({ method, path }) => method === 'POST' && path.endsWith('/confirm_adult')).length;
    const before = sent();
    member = { ...member, adult_confirmed: false };
    await page.goto(`${site}/hub.html`);
    await page.waitFor('!!document.querySelector("#guard-adult")', 'question');
    assert.equal(await page.evaluate('document.querySelector("#contenu").hidden'), true);
    await page.evaluate('document.querySelector("#guard form button").click()');
    await page.waitFor('document.querySelector("#guard form").textContent.includes("réservé aux personnes de 18 ans")', 'case obligatoire');
    assert.equal(sent(), before, 'rien n’est envoyé sans la case');
    await page.evaluate('document.querySelector("#guard-adult").click(); document.querySelector("#guard form button").click()');
    await page.waitFor('document.querySelector("#contenu").hidden === false', 'hub');
    assert.equal(sent(), before + 1);
    member = { ...member, adult_confirmed: true };
  });

  await t.test('inscription par email : la case des 18 ans part avec le compte', async () => {
    await page.evaluate('localStorage.clear()');
    await page.goto(`${site}/auth.html`);
    await page.waitFor('location.pathname === "/auth.html" && document.querySelectorAll("#signup [name=platforms]").length > 0', 'inscription');
    await page.evaluate(`document.querySelector('#signup-username').value = 'Neo_Test'; document.querySelector('#signup-email').value = 'neo@test.local';
      document.querySelector('#signup-password').value = 'Pilule-Rouge-42-Zion!'; document.querySelector('#signup-rules').click();
      document.querySelector('#signup [value=aucune]').click(); document.querySelector('#signup [type=submit]').click()`);
    await page.waitFor('document.querySelector("#signup-adult-error").textContent !== ""', 'case obligatoire');
    const signups = () => calls.filter(({ method, path }) => method === 'POST' && path.endsWith('/signup'));
    assert.equal(signups().length, 0);
    await page.evaluate(`document.querySelector('#signup-adult').click(); document.querySelector('#signup [type=submit]').click()`);
    for (let i = 0; i < 100 && !signups().length; i += 1) await new Promise((done) => { setTimeout(done, 100); });
    assert.deepEqual(JSON.parse(signups()[0].body).data, { username: 'Neo_Test', policy_version: POLICY_VERSION, adult: true });
  });

  await t.test('ni code ni jeton dans la page ou la console', async () => {
    const seen = consoleText.join() + await page.evaluate('document.documentElement.outerHTML');
    for (const secret of [code, accessToken, 'jeton-de-test']) assert.ok(!seen.includes(secret));
  });
});
