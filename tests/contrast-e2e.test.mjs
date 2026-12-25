// Lisibilité sur l'univers vivant : contraste du pire pixel sous chaque texte, avec nébuleuse, trou
// noir et vaisseaux juste derrière, et pendant un saut à la vitesse de la lumière.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

const MIN = 4.5;
const PAGES = [['/hub.html', { verified: true }], ['/ma-page.html', { bio: 'Une bio' }], ['/pirates.html', {}], ['/pirate.html?nom=demo_altair', {}], ['/wake.html', { pill: 'none' }], ['/onboarding.html', { policy_accepted_at: null }], ['/auth.html', null], ['/admin-maquette.html', null, '/assets/js/admin-maquette/main.js']];
const seen = { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue', 'wappity-visite-ma-page': 'vue' };

// Place la scène, note les textes visibles (sans ceux qu'un élément fixe recouvre), puis les rend transparents.
const scene = (k) => `(() => {
  const w = fond.world; w.sights = []; w.jump = null;
  Object.assign(fond.show('nebula'), { x: ${[-0.2, 0.2, 0, -0.1][k]}, y: 0, life: 60, born: w.time - 20 });
  Object.assign(fond.show('blackhole'), { x: ${[-0.2, 0.2, 0, -0.1][k]}, y: ${[-0.2, 0.1, -0.38, 0.3][k]}, life: 60, born: w.time - 10, size: 0.085 });
  w.ships = []; for (let i = 0; i < 4; i += 1) fond.show('ships');
  w.ships.forEach((ship, i) => { ship.life = 1; ship.born = w.time - 0.3 - 0.1 * i; });
  if (${k === 3}) w.jump = { born: w.time - 0.6, life: 2 };
  scrollTo(0, ${k} * Math.max(0, document.documentElement.scrollHeight - innerHeight) / 3);
  dispatchEvent(new Event('scroll'));   // la carte du profil se cale tout de suite, comme avant l'affichage
  window.texts = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, parent = node.parentElement;
    if (!node.data.trim() || parent.closest('script, .sr-only, .galaxy-text, svg, noscript, [aria-hidden=true]') || !parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let opacity = 1; for (let up = parent; up; up = up.parentElement) opacity *= Number(getComputedStyle(up).opacity);
    const range = document.createRange(); range.selectNodeContents(node);
    for (const box of range.getClientRects()) {
      const clip = parent.closest('.profile.stuck .profile-more')?.getBoundingClientRect();   // ligne coupée par la barre : invisible
      if (clip && (box.top < clip.top || box.bottom > clip.bottom)) continue;
      if (box.top < 0 || box.bottom > innerHeight || box.width < 3) continue;
      const covered = Array.from({ length: 48 }, (_, i) => [1 + (i % 16) * (box.width - 2) / 15, 1 + Math.floor(i / 16) * (box.height - 2) / 2]).some(([dx, dy]) => {
        const top = document.elementFromPoint(box.x + dx, box.y + dy); return top && !top.contains(parent) && !parent.contains(top); });
      if (!covered) texts.push([box.x, box.y, box.width, box.height, getComputedStyle(parent).color, node.data.trim().slice(0, 40), opacity]);
    }
  }
  document.adoptedStyleSheets = [still, clear];
})(); 0`;

const measure = (png) => `(() => { window.ratios = null; document.adoptedStyleSheets = [still];
  const image = new Image(); image.onload = () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const pen = canvas.getContext('2d', { willReadFrequently: true }); pen.drawImage(image, 0, 0);
    const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const light = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    window.ratios = JSON.stringify(texts.map(([x, y, width, height, color, text, opacity]) => {
      const ink = color.match(/[\\d.]+/g).map(Number); let worst = 99;
      const { data } = pen.getImageData(Math.max(0, x | 0), y | 0, Math.max(1, width | 0), Math.max(1, height | 0));
      for (let i = 0; i < data.length; i += 4) {
        const back = light(data[i], data[i + 1], data[i + 2]);
        const front = light(...[0, 1, 2].map((c) => ink[c] * opacity + data[i + c] * (1 - opacity)));
        worst = Math.min(worst, (Math.max(back, front) + 0.05) / (Math.min(back, front) + 0.05));
      }
      return [text, worst];
    })); };
  image.src = 'data:image/png;base64,${png}'; })(); 0`;

test('textes lisibles sur l’univers (pire pixel)', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  // Deux tailles, et les pages en deux groupes : quatre navigateurs en parallèle.
  const half = Math.ceil(PAGES.length / 2);
  const runs = [[1280, 800, false], [360, 740, true]].flatMap((size) => [[...size, PAGES.slice(0, half)], [...size, PAGES.slice(half)]]);
  await Promise.all(runs.map(([width, height, mobile, pages]) => t.test(`${width} px : ${pages.map(([path]) => path).join(' ')}`, async (t) => {
    const page = await openPage(t);
    const { state } = await mockBackend(page, member());
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    for (const [path, me, module = '/assets/js/fond.js'] of pages) {
      if (me) {
        state.me = member(me);
        await enter(page, site, path, seen, path === '/wake.html' || path === '/onboarding.html' ? '' : undefined);
      } else {
        await page.goto(`${site}/404.html`);
        await page.waitFor('location.pathname === "/404.html"', 'préparation');
        await page.evaluate('localStorage.clear()');
        await page.goto(`${site}${path}`);
        await page.waitFor(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete"`, path);
      }
      await page.evaluate(`import('${module}').then(({ fond }) => { window.fond = fond; window.clear = new CSSStyleSheet(); window.still = new CSSStyleSheet();
        still.replaceSync('*, *::before, *::after { transition: none !important }'); document.adoptedStyleSheets = [still];   // positions notées = positions photographiées
        clear.replaceSync('*, *::before, *::after, *::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; transition: none !important }'); window.prepared = true; }); 0`);
      await page.waitFor('window.prepared === true', 'fond');
      // Sur la page des pilules, le texte s'écrit lettre par lettre et pousse la page : on attend sa fin.
      if (path === '/wake.html') await page.waitFor('!!document.querySelector(".wake-text.done")', 'texte écrit');
      await sleep(1200);
      const worst = new Map();
      for (let k = 0; k < 4; k += 1) {
        await page.evaluate(scene(k));
        await sleep(80);
        const { result } = await page.send('Page.captureScreenshot', { format: 'png' });
        await page.evaluate(measure(result.data));
        await page.waitFor('!!window.ratios', 'mesure');
        for (const [text, ratio] of JSON.parse(await page.evaluate('window.ratios'))) worst.set(text, Math.min(ratio, worst.get(text) ?? 99));
      }
      const sorted = [...worst].sort((a, b) => a[1] - b[1]);
      assert.ok(sorted.length > 5, `${path} : textes trouvés`);
      t.diagnostic(`${path} : ${sorted.length} textes, pire contraste ${sorted[0][1].toFixed(1)}:1`);
      assert.ok(sorted[0][1] >= MIN, `${path} : ${JSON.stringify(sorted.filter(([, ratio]) => ratio < MIN).slice(0, 8))}`);
    }
  })));
});

// Titres de page : plusieurs mondes tirés (graines fixées, donc reproductibles), avec la nébuleuse et le trou noir
// amenés sous le titre, puis un fond tout blanc, pire que tout monde possible : seul un voile fixe le supporte.
const SEEDS = [1, 7, 42, 1234, 99_991, 3_000_000_019];
const behindTitle = (k) => `(() => {
  const w = fond.world, range = document.createRange(); range.selectNodeContents(document.querySelector('main h1')); const box = range.getBoundingClientRect(); w.sights = []; w.ships = []; w.jump = null;
  const x = (box.x + box.width / 2 - innerWidth / 2) / innerWidth, y = (box.y + box.height / 2 - innerHeight / 2) / innerHeight;
  Object.assign(fond.show(${k === 1} ? 'blackhole' : 'nebula'), { x, y, life: 60, born: w.time - 20, ...(${k === 1} ? { size: 0.085 } : {}) });
  document.querySelector('canvas.galaxy').style.filter = ${k === 2} ? 'brightness(0) invert(1)' : '';   // k = 2 : fond tout blanc
  scrollTo(0, 0);
  window.texts = [[box.x, box.y, box.width, box.height, getComputedStyle(document.querySelector('main h1')).color, 'titre', 1]];
  document.adoptedStyleSheets = [still, clear];
})(); 0`;
test('titres de page lisibles sur plusieurs mondes tirés', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  await Promise.all([[1280, 800, false], [360, 740, true]].map(([width, height, mobile]) => t.test(`${width} px`, async (t) => {
    const page = await openPage(t);
    await mockBackend(page, member({ bio: 'Une bio' }));
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await page.send('Page.enable');
    const worst = [];
    let script = null;
    for (const seed of SEEDS) {
      if (script) await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: script });
      ({ result: { identifier: script } } = await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const real = crypto.getRandomValues.bind(crypto); crypto.getRandomValues = (a) => { real(a); if (a instanceof Uint32Array && a.length === 1) a[0] = ${seed}; return a; }; }` }));
      for (const path of ['/ma-page.html', '/hub.html']) {
        await enter(page, site, path, seen);
        await page.evaluate(`import('/assets/js/fond.js').then(({ fond }) => { window.fond = fond; window.clear = new CSSStyleSheet(); window.still = new CSSStyleSheet();
          still.replaceSync('*, *::before, *::after { transition: none !important }');
          clear.replaceSync('* { color: transparent !important; text-shadow: none !important; transition: none !important }'); window.prepared = true; }); 0`);
        await page.waitFor('window.prepared === true', 'fond');
        assert.equal(await page.evaluate('fond.world.seed'), seed, 'monde choisi par le test');
        for (const k of [0, 1, 2]) {
          await page.evaluate(behindTitle(k));
          await sleep(80);
          const { result } = await page.send('Page.captureScreenshot', { format: 'png' });
          await page.evaluate(measure(result.data));
          await page.waitFor('!!window.ratios', 'mesure');
          worst.push([JSON.parse(await page.evaluate('window.ratios'))[0][1], path, k === 2 ? 'fond blanc' : `graine ${seed}`]);
        }
      }
    }
    worst.sort((a, b) => a[0] - b[0]);
    t.diagnostic(`${SEEDS.length} mondes : pire titre ${worst[0][0].toFixed(1)}:1 (${worst[0][1]}, ${worst[0][2]})`);
    assert.ok(worst[0][0] >= MIN, JSON.stringify(worst.filter(([ratio]) => ratio < MIN)));
  })));
});
