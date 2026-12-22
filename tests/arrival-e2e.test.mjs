// L'arrivée en douceur dans le hub : seulement après une entrée, dans l'ordre, et jamais au retour de Ma page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

const seen = { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue', 'wappity-visite-ma-page': 'vue' };
const running = 'document.getAnimations().filter((a) => a.effect.getKeyframes().some((k) => "translate" in k) && a.playState === "running").length';
// Note à chaque image la vitesse de l'univers et l'opacité des panneaux, dès l'ouverture de la page.
const RECORD = `(() => { if (location.pathname !== '/hub.html') return; window.log = [];
  const tick = async () => { const main = document.querySelector('#contenu');
    if (!window.fondReady && document.body?.classList.contains('has-fond')) { window.fondReady = true; import('/assets/js/fond.js').then(({ fond }) => { window.fond = fond; }); }
    if (main && !main.hidden && window.fond) log.push({ at: performance.now(), pace: fond.world.look.speed, alpha: ['.profile', '#path', '#galaxies'].map((s) => Number(getComputedStyle(document.querySelector(s)).opacity)) });
    requestAnimationFrame(tick); }; tick(); })()`;

test('arrivée dans le hub', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  await Promise.all([
    t.test('après le portail : l’univers freine, puis les panneaux arrivent un par un ; pas au retour de Ma page', async (t) => {
      const page = await openPage(t);
      await page.send('Page.enable');
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: RECORD });
      await mockBackend(page, member());
      await enter(page, site, '/hub.html', seen);
      assert.equal(await page.evaluate(running), 0, 'entrée directe : rien');
      await page.goto(`${site}/`);
      await page.waitFor('location.pathname === "/" && document.querySelector("#portal")?.hidden === false', 'accueil');
      await page.evaluate('document.querySelector("#portal").click()');
      await page.waitFor(`location.pathname === "/hub.html" && window.log?.length > 0 && log.at(-1).alpha.every((a) => a === 1)`, 'panneaux arrivés');
      const log = JSON.parse(await page.evaluate('JSON.stringify(log)'));
      const start = log[0].at;
      const when = (test) => log.find(test).at - start;
      assert.ok(log[0].pace > 20, `encore rapide au départ : ${log[0].pace}`);
      assert.ok(log.every(({ pace }, i) => !i || pace <= log[i - 1].pace + 0.01), 'la vitesse ne fait que baisser');
      const slowed = when(({ pace }) => pace < 2.5);
      const shown = [0, 1, 2].map((i) => when(({ alpha }) => alpha[i] > 0.5));
      t.diagnostic(`ralenti en ${slowed | 0} ms ; carte ${shown[0] | 0}, ROOT ${shown[1] | 0}, Galaxies ${shown[2] | 0} ms`);
      assert.ok(shown[0] >= 1500, 'les panneaux attendent la fin du freinage');
      assert.ok(shown[0] < shown[1] && shown[1] < shown[2], 'dans l’ordre');

      await page.goto(`${site}/ma-page.html`);
      await page.waitFor('location.pathname === "/ma-page.html" && document.querySelector("#contenu")?.hidden === false && !!document.querySelector("#back-hub")', 'Ma page');
      await page.evaluate('document.querySelector("#back-hub").click()');
      await page.waitFor('location.pathname === "/hub.html" && window.log?.length > 0', 'retour');
      assert.deepEqual(JSON.parse(await page.evaluate('JSON.stringify([log[0].alpha, log[0].pace < 1.1])')), [[1, 1, 1], true], 'affiché d’un coup, sans ralenti');
    }),
    t.test('une touche affiche tout ; mouvement réduit : simple fondu', async (t) => {
      const page = await openPage(t);
      await mockBackend(page, member());
      await enter(page, site, '/ma-page.html', seen);
      const arrive = async () => {
        await page.evaluate('sessionStorage.setItem("wappity-arrivee", "1")');
        await page.goto(`${site}/hub.html`);
        await page.waitFor('location.pathname === "/hub.html" && document.querySelector("#contenu")?.hidden === false && !!document.querySelector(".guide-actions")', 'hub');
      };
      await arrive();
      assert.ok(await page.evaluate(running) > 5);
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await sleep(100);
      assert.equal(await page.evaluate(`${running} + "|" + getComputedStyle(document.querySelector('#galaxies')).opacity`), '0|1');
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await arrive();
      assert.equal(await page.evaluate(running), 0, 'aucun déplacement');
      await sleep(400);
      assert.equal(await page.evaluate('getComputedStyle(document.querySelector("#contenu")).opacity'), '1');
    }),
  ]);
});
