// Parcours réel dans Chrome ou Chromium, sans dépendance (protocole DevTools). Node 22 ou plus.
// Utilise un compte de private/comptes-test.json (ignoré par git) ; ignoré s'il est absent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const ACCOUNTS = new URL('../private/comptes-test.json', import.meta.url);
const CHROME = process.env.CHROME ?? ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync);
const skip = !existsSync(ACCOUNTS) ? 'private/comptes-test.json absent' : !CHROME && 'Chrome ou Chromium absent';

async function startSite(t) {
  const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1'],
    { cwd: new URL('..', import.meta.url), stdio: ['ignore', 'pipe', 'ignore'] });
  t.after(() => server.kill());
  const [line] = await once(server.stdout, 'data');
  return `http://localhost:${String(line).match(/port (\d+)/)[1]}`;
}

async function openPage(t, preferences = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'wappity-e2e-'));
  mkdirSync(join(profile, 'Default'));
  writeFileSync(join(profile, 'Default', 'Preferences'), JSON.stringify(preferences));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  t.after(async () => {
    const closed = once(chrome, 'close');
    chrome.kill();
    await closed;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  });

  let log = '';
  for await (const chunk of chrome.stderr.iterator({ destroyOnReturn: false })) {
    log += chunk;
    if (/ws:\/\/\S+/.test(log)) break;
  }
  chrome.stderr.resume();
  const { host } = new URL(log.match(/ws:\/\/\S+/)[0]);
  const targets = await (await fetch(`http://${host}/json/list`)).json();
  const socket = new WebSocket(targets.find(({ type }) => type === 'page').webSocketDebuggerUrl);
  await once(socket, 'open');
  t.after(() => socket.close());

  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  });
  const send = (method, params = {}) => new Promise((resolve) => {
    pending.set(++id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true, userGesture: true })).result?.result?.value;
  const waitFor = async (expression, label) => {
    const limit = Date.now() + 20_000;
    while (Date.now() < limit) {
      if (await evaluate(expression) === true) return;
      await sleep(100);
    }
    assert.fail(`${label} — page : ${await evaluate('location.href + " | " + document.body.innerText.slice(0, 300)')}`);
  };
  return { evaluate, waitFor, goto: (url) => send('Page.navigate', { url }), reload: () => send('Page.reload') };
}

const onAuth = 'location.pathname === "/auth.html" && document.readyState === "complete"';
const connected = (name) =>
  `location.pathname === "/wake.html" || location.pathname === "/hub.html"
    ? !document.querySelector("#contenu").hidden && document.querySelector("#username").textContent === ${JSON.stringify(name)}
    : false`;

async function enterAndLogin(page, site, account) {
  await page.goto(site);
  await page.waitFor('Boolean(document.querySelector("a.button")) && location.pathname === "/"', 'accueil');
  await page.evaluate('document.querySelector("a.button").click()');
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
