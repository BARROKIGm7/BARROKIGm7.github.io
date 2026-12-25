// Navigation entre les pages de compte : hub, Ma page, galaxies, règles, à la souris et au clavier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

const seen = { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue', 'wappity-visite-ma-page': 'vue' };
const ready = (path) => `location.pathname === ${JSON.stringify(path)} && document.querySelector('#contenu')?.hidden === false && !!document.querySelector('.site-nav')`;
const active = `[...document.querySelectorAll('.site-nav a[aria-current]')].map((link) => link.dataset.tab).join()`;

test('navigation', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  await Promise.all([
    ...[[360, 740], [740, 360], [1280, 800]].map(([width, height]) => t.test(`${width} × ${height}`, async (t) => {
      const page = await openPage(t);
      await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 1000 });
      await mockBackend(page, member({ verified: true, username: 'Un_Pseudo_Tres_Long_2026' }));
      const click = async (selector) => {
        const [x, y] = JSON.parse(await page.evaluate(`(() => { const b = document.querySelector('${selector}').getBoundingClientRect(); return JSON.stringify([b.x + b.width / 2, b.y + b.height / 2]); })()`));
        for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      };
      const tab = async (id) => { // au clavier : Tab depuis le haut de la page jusqu'à l'onglet, puis Entrée
        await page.evaluate('document.activeElement?.blur(); document.querySelector(".site-header a").focus()');
        for (let i = 0; i < 7 && await page.evaluate('document.activeElement.dataset.tab') !== id; i += 1) {
          for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        }
        assert.equal(await page.evaluate('document.activeElement.dataset.tab'), id, 'atteint avec Tab');
        for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' && { text: '\r' }) });
      };
      await enter(page, site, '/hub.html', seen);
      assert.equal(await page.evaluate(active), 'hub');
      // Souris : hub → Ma page → hub, puis au clavier.
      await click('.site-nav [data-tab=ma-page]');
      await page.waitFor(ready('/ma-page.html'), 'Ma page');
      assert.equal(await page.evaluate(active), 'ma-page');
      await click('#back-hub');
      await page.waitFor(ready('/hub.html'), 'retour au hub');
      await tab('ma-page');
      await page.waitFor(ready('/ma-page.html'), 'Ma page au clavier');
      await tab('hub');
      await page.waitFor(ready('/hub.html'), 'hub au clavier');
      // Galaxies : depuis une autre page, le titre arrive à l'écran, sous la barre du profil.
      await click('.site-nav [data-tab=ma-page]');
      await page.waitFor(ready('/ma-page.html'), 'Ma page');
      await click('.site-nav [data-tab=galaxies]');
      await page.waitFor(`${ready('/hub.html')} && ${active} === 'galaxies' && document.activeElement.id === 'galaxies'`, 'galaxies');
      await sleep(400);
      assert.equal(await page.evaluate(`document.querySelector('#galaxies').getBoundingClientRect().top >= document.querySelector('.profile').getBoundingClientRect().bottom - 1`), true, 'titre visible');
      // La barre calée et la navigation ne se couvrent pas : chaque élément reste cliquable, en haut, au milieu et en bas de page.
      for (const y of [0, 300, 1e6]) {
        await page.evaluate(`scrollTo(0, ${y})`);
        await sleep(300);
        assert.equal(await page.evaluate(`JSON.stringify([...document.querySelectorAll('.site-nav a, .sound-toggle'), ...(${y} ? document.querySelectorAll('.profile.stuck .avatar, .profile.stuck .crystal, .profile.stuck .badge') : [])].filter((node) => {
          const b = node.getBoundingClientRect(), top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
          return !(top && (node.contains(top) || top.contains(node)) && !(top.closest('.site-nav') && !node.closest('.site-nav')) && b.left >= 0 && b.right <= innerWidth && (!node.matches('a') || (b.height >= 44 && b.width >= 44))); }).map((node) => node.className || node.dataset.tab))`), '[]', `rien de couvert à ${y}`);
      }
      // En bas de page, le pied de page n'est pas caché par la pilule.
      assert.equal(await page.evaluate(`(() => { const nav = document.querySelector('.site-nav').getBoundingClientRect(); return innerWidth >= 1100 || document.querySelector('.site-footer').getBoundingClientRect().bottom <= nav.top; })()`), true, 'pied de page visible');
      assert.equal(await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'pas de débordement');
      await click('.site-nav [data-tab=regles]');
      await page.waitFor(`location.pathname === '/regles.html' && ${active} === 'regles'`, 'règles');
    })),
    t.test('sans session, les règles n’ont pas de barre de compte', async (t) => {
      const page = await openPage(t);
      await page.goto(`${site}/regles.html`);
      await page.waitFor('document.readyState === "complete" && !!document.querySelector(".sound")', 'règles');
      assert.equal(await page.evaluate('!document.querySelector(".site-nav")'), true);
    }),
  ]);
});
