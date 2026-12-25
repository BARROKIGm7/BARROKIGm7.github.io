// Menu du profil et pilule de cristal, dans Chromium et Firefox, avec de vrais clics de souris.
// Et le cas du 22/12 : un ancien script gardé par le navigateur, servi autrefois sans consigne de cache.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SUPABASE_URL } from '../assets/js/config.js';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { FIREFOX, openFirefox } from './helpers/firefox.mjs';
import { CHARACTERS, member, session } from './helpers/backend.mjs';

// Supabase simulé dans la page elle-même : marche pareil dans les deux navigateurs.
const script = (me) => `(() => {
  if (!location.host) return;
  localStorage.setItem('sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token', ${JSON.stringify(JSON.stringify(session()))});
  for (const key of ['wappity-chemin', 'wappity-visite-hub', 'wappity-visite-ma-page']) localStorage.setItem(key, 'vu');
  const send = window.fetch;
  window.fetch = async (url, options) => {
    const address = String(url.url ?? url);
    if (!address.startsWith('${SUPABASE_URL}')) return send(url, options);
    const body = address.includes('/rpc/me') ? ${JSON.stringify(me)} : address.includes('/pirate_profiles') ? ${JSON.stringify(CHARACTERS)} : [];
    return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
  };
})()`;

const browsers = [
  ['Chromium', CHROME, async (t, source) => {
    const page = await openPage(t);
    await page.send('Page.enable');
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source });
    page.click = async (selector) => {
      const [x, y] = JSON.parse(await page.evaluate(`(() => { const node = document.querySelector(${JSON.stringify(selector)});
        node.scrollIntoView({ block: 'center' }); const box = node.getBoundingClientRect(); return JSON.stringify([box.x + box.width / 2, box.y + box.height / 2]); })()`));
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    };
    return page;
  }],
  ['Firefox', FIREFOX, async (t, source) => {
    const page = await openFirefox(t);
    await page.send('script.addPreloadScript', { functionDeclaration: `() => { ${source} }` });
    return page;
  }],
];

for (const [name, path, open] of browsers) {
  test(`${name} : clic sur l’avatar, menu, édition, pilule de cristal`, { skip: !path && `${name} absent` }, async (t) => {
    const [site, page] = await Promise.all([startSite(t), open(t, script(member({ verified: true })))]);
    await page.goto(`${site}/hub.html`);
    await page.waitFor('document.querySelector("#contenu")?.hidden === false && !!document.querySelector(".guide-actions")', 'hub');
    // La pilule est là, et elle est rouge.
    assert.equal(await page.evaluate(`(() => { const canvas = document.querySelector('#pill-canvas');
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height); let red = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 150 && data[i] > data[i + 2] + 40) red += 1;
      return !document.querySelector('#pill').hidden && canvas.getBoundingClientRect().width > 60 && red > 200; })()`), true, 'pilule visible');
    await page.click('#avatar');
    await page.waitFor('!document.querySelector("#identity-menu").hidden', 'menu ouvert');
    assert.equal(await page.evaluate('[...document.querySelectorAll("#identity-menu li")].map((item) => item.textContent.trim()).join()'),
      'Éditer mon profil,Ma page,Rechercher,Se déconnecter');
    await page.click('#identity-menu a[href$="#modifier"]');
    await page.waitFor('location.pathname === "/ma-page.html" && document.querySelector("#edit")?.hidden === false && document.querySelectorAll(".character").length === 6', 'édition ouverte');
  });

  test(`${name} : un script gardé d’un ancien serveur ne survit pas`, { skip: !path && `${name} absent` }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), 'wappity-ancien-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    mkdirSync(join(root, 'tools'));
    cpSync(new URL('../tools/serve.py', import.meta.url), join(root, 'tools', 'serve.py'));
    const write = (file, text, hours) => {
      writeFileSync(join(root, file), text);
      const time = Date.now() / 1000 - hours * 3600;
      utimesSync(join(root, file), time, time);
    };
    const start = async (...args) => {
      const server = spawn('python3', args, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] });
      t.after(() => server.kill());
      return { server, port: String((await once(server.stdout, 'data'))[0]).match(/(?:port |localhost:)(\d+)/)[1] };
    };
    write('index.html', '<!doctype html><title>x</title><script type="module" src="main.js"></script>', 14);
    write('main.js', 'document.title = "ancien";', 14);
    const page = await open(t, '0');
    const before = await start('-u', '-m', 'http.server', '0', '--bind', '127.0.0.1');
    await page.goto(`http://localhost:${before.port}/`);
    await page.waitFor('document.title === "ancien"', 'ancien serveur');
    before.server.kill();
    await once(before.server, 'close');
    write('main.js', 'document.title = "nouveau";', 1);
    await start('tools/serve.py', before.port);
    await page.evaluate('setTimeout(() => location.reload()); 0');
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if (name === 'Chromium') {   // il garde aussi une copie en mémoire dans l'onglet : la page doit être rouverte
      await page.goto('about:blank');
      await page.goto(`http://localhost:${before.port}/`);
    }
    await page.waitFor('document.title === "nouveau"', 'nouveau script');
  });
}
