// Pèse une page et mesure son premier affichage utile, comme sur un téléphone modeste au premier passage.
// Le serveur compresse en gzip et garde 10 minutes, comme GitHub Pages. Il ne sert que les pages et assets/.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { gzipSync } from 'node:zlib';
import { openPage } from './browser.mjs';
import { member, mockBackend, session } from './backend.mjs';
import { adminBackend } from './admin-backend.mjs';

const ROOT = new URL('../../', import.meta.url);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const PACKED = ['.html', '.js', '.css', '.svg'];

// Réseau et processeur simulés : 1,6 Mbit/s, 150 ms d'aller-retour, processeur quatre fois plus lent.
export const SLOW = { latency: 150, downloadThroughput: 1_600_000 / 8, uploadThroughput: 750_000 / 8, offline: false };
const CPU = 4;

export async function startPackedSite(t) {
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    const name = path === '/' ? '/index.html' : path;
    if (!/^\/(assets\/[\w./-]+|[\w-]+\.html)$/.test(name) || name.includes('..')) { response.writeHead(404).end(); return; }
    try {
      const body = await readFile(new URL(`.${name}`, ROOT));
      const ext = extname(name);
      const packed = PACKED.includes(ext);
      response.writeHead(200, { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'cache-control': 'max-age=600', ...(packed && { 'content-encoding': 'gzip' }) });
      response.end(packed ? gzipSync(body) : body);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(() => { server.closeAllConnections(); server.close(); });
  return `http://localhost:${server.address().port}`;
}

// L'affichage est « utile » quand un titre du contenu principal, ou une pilule, est vraiment visible à l'écran.
const WATCH = `{ const look = () => {
  const main = document.querySelector('main');
  const title = main && [...main.querySelectorAll('h1, h2, .pill-choice')].find((e) => e.textContent.trim() && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.classList.contains('sr-only') && e.getBoundingClientRect().width > 2);
  if (title) window.usefulAt = Math.round(performance.now()); else requestAnimationFrame(look);
}; requestAnimationFrame(look); }`;

// who : 'visiteur', 'membre' (avec des changements éventuels) ou 'admin'.
export async function weigh(t, site, { path, who = 'visiteur', changes = {}, device = 'telephone' }) {
  const page = await openPage(t);
  const files = new Map();
  let counting = false;
  let last = Date.now();
  page.on('Network.requestWillBeSent', ({ requestId, request }) => { if (counting && request.url.startsWith(site)) files.set(requestId, { url: request.url.slice(site.length), bytes: 0 }); });
  page.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => { const file = files.get(requestId); if (file) { file.bytes = encodedDataLength; file.done = true; last = Date.now(); } });
  page.on('Network.loadingFailed', ({ requestId }) => { const file = files.get(requestId); if (file) { file.done = file.failed = true; last = Date.now(); } });
  const phone = device === 'telephone';
  await page.send('Emulation.setDeviceMetricsOverride', { width: phone ? 390 : 1280, height: phone ? 844 : 800, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
  if (phone) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.send('Network.enable');
  await page.send('Page.enable');
  if (who === 'admin') await adminBackend(page);
  else if (who === 'membre') await mockBackend(page, member(changes));
  await page.goto(`${site}/404.html`);
  await page.waitFor('location.pathname === "/404.html" && document.readyState === "complete"', 'préparation');
  if (who !== 'visiteur') {
    await page.evaluate(`(async () => { const { SUPABASE_URL } = await import('/assets/js/config.js');
      localStorage.setItem('sb-' + new URL(SUPABASE_URL).hostname.split('.')[0] + '-auth-token', ${JSON.stringify(JSON.stringify(session()))}); window.sessionReady = true; })(); 0`);
    await page.waitFor('window.sessionReady === true', 'session simulée');
  }
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH });
  await page.send('Network.clearBrowserCache');
  await page.send('Network.emulateNetworkConditions', SLOW);
  await page.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  counting = true;
  await page.goto(`${site}${path}`);
  await page.waitFor(`location.pathname === ${JSON.stringify(path.split(/[?#]/)[0])} && window.usefulAt > 0`, `${path} : affichage utile`);
  if (who === 'admin') {   // la porte à code s'affiche d'abord ; ensuite seulement, l'observatoire se charge
    await page.waitFor('!!document.querySelector("#code")', 'code demandé');
    await page.evaluate(`(() => { const f = document.querySelector('#code'); f.value = '123456'; f.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#gate [type=submit]').click(); })()`);
    await page.waitFor('document.body.dataset.ready === "true"', 'observatoire ouvert');
  }
  // Plus rien ne part ni n'arrive. Un fichier encore en route pèserait 0 : on l'attend, et on refuse une pesée incomplète.
  const quiet = async () => {
    const limit = Date.now() + 30_000;
    while (Date.now() - last < 2000 || [...files.values()].some((file) => !file.done)) {
      if (Date.now() > limit) break;
      await sleep(200);
    }
    const missing = [...files.values()].filter((file) => !file.done || file.failed).map((file) => file.url);
    if (missing.length) throw new Error(`${path} : pesée incomplète, fichiers non reçus : ${missing.join(', ')}`);
  };
  await quiet();
  const useful = await page.evaluate('window.usefulAt');
  const first = [...files.values()].reduce((n, f) => n + f.bytes, 0);
  // Puis la page entière, parcourue jusqu'en bas : ce qui attendait d'être vu se charge.
  last = Date.now();
  await page.evaluate(`(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); } })(); 0`);
  await quiet();
  const list = [...files.values()].sort((a, b) => b.bytes - a.bytes);
  return { path, first, bytes: list.reduce((n, f) => n + f.bytes, 0), files: list.length, useful, list };
}
