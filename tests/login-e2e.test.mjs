// Parcours réel dans Chrome ou Chromium, sans dépendance (helpers/browser.mjs).
// Utilise un compte de private/comptes-test.json (ignoré par git) ; ignoré s'il est absent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';

const ACCOUNTS = new URL('../private/comptes-test.json', import.meta.url);
const skip = !existsSync(ACCOUNTS) ? 'private/comptes-test.json absent' : !CHROME && 'Chrome ou Chromium absent';

const onAuth = 'location.pathname === "/auth.html" && document.readyState === "complete"';
const connected = (name) =>
  `location.pathname === "/wake.html" || location.pathname === "/hub.html"
    ? !document.querySelector("#contenu").hidden && document.querySelector("#username").textContent === ${JSON.stringify(name)}
    : false`;

// Le compte de test ne répond pas au sondage (il fausserait les totaux) et ne déclare pas d'âge :
// on fait comme si c'était fait, sans rien écrire dans la base.
async function skipSurvey(page) {
  page.on('Fetch.requestPaused', async ({ requestId }) => {
    const { result } = await page.send('Fetch.getResponseBody', { requestId });
    const text = result?.base64Encoded ? Buffer.from(result.body, 'base64').toString() : result?.body ?? '';
    if (!text.includes('"survey_answered"')) return page.send('Fetch.continueRequest', { requestId });
    const body = JSON.stringify({ ...JSON.parse(text), survey_answered: true, adult_confirmed: true });
    return page.send('Fetch.fulfillRequest', { requestId, responseCode: 200, body: Buffer.from(body).toString('base64'),
      responseHeaders: [{ name: 'content-type', value: 'application/json' }, { name: 'access-control-allow-origin', value: '*' }] });
  });
  await page.send('Fetch.enable', { patterns: [{ urlPattern: '*/rest/v1/rpc/me', requestStage: 'Response' }] });
}

async function enterAndLogin(page, site, account) {
  await skipSurvey(page);
  await page.goto(site);
  await page.waitFor('location.pathname === "/" && !document.querySelector("#portal").hidden', 'accueil');
  await page.evaluate('document.querySelector("#portal").click()');
  await page.waitFor(onAuth, 'page de connexion');
  await page.evaluate(`document.querySelector("#login-email").value = ${JSON.stringify(account.email)};
    document.querySelector("#login-password").value = ${JSON.stringify(account.password)};
    document.querySelector("#login [type=submit]").click()`);
}

test('parcours de connexion', { skip, concurrency: true }, async (t) => {
  const [account] = JSON.parse(readFileSync(ACCOUNTS, 'utf8'));
  const site = await startSite(t);

  await Promise.all([
    t.test('connexion → page protégée → rechargement → toujours connecté → déconnexion', async (t) => {
      const page = await openPage(t);
      await enterAndLogin(page, site, account);
      // Nouvelle version des règles : le compte de test l'accepte sur place, comme tout le monde.
      const asked = '[...document.querySelectorAll("form button")].find((node) => node.textContent === "Accepter et continuer")';
      await page.waitFor(`!!(${asked}) || (${connected(account.username)})`, 'règles ou page protégée');
      if (await page.evaluate(`!!(${asked})`)) {
        t.diagnostic('nouvelle version des règles demandée, puis acceptée');
        await page.evaluate(`(() => { const send = ${asked}; send.form.querySelectorAll('[type=checkbox]').forEach((box) => box.click()); send.click(); })()`);
      }
      await page.waitFor(connected(account.username), 'page protégée après connexion');
      await page.evaluate('window.beforeReload = true');
      await page.reload();
      await page.waitFor(`!window.beforeReload && (${connected(account.username)})`, 'toujours connecté après rechargement');
      assert.equal(await page.evaluate('location.origin'), site);

      await page.evaluate('document.querySelector("#logout").click()');
      await page.waitFor(`${onAuth} && document.querySelector("#status").textContent === "Tu es déconnecté."`, 'déconnexion expliquée');
    }),
    t.test('stockage bloqué : message clair, pas de renvoi silencieux', async (t) => {
      const page = await openPage(t, { profile: { default_content_setting_values: { cookies: 2 } } });
      await enterAndLogin(page, site, account);
      await page.waitFor('document.querySelector("#status").textContent.includes("bloque le stockage")', 'message de stockage');
      assert.equal(await page.evaluate('location.pathname'), '/auth.html');
    }),
  ]);
});
