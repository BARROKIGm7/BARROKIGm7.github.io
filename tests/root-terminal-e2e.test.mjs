// Le terminal de ROOT : pilule rouge seulement, une ligne toutes les 7 à 10 s, DÉMO, sans gêner personne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

const seen = { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue' };
const text = 'document.querySelector(".root-screen > span:nth-child(2)").textContent';

test('terminal de ROOT', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  await Promise.all([
    t.test('il écrit, efface et recommence en 7 à 10 s ; pause ; mouvement réduit', async (t) => {
      const page = await openPage(t);
      await page.send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
      const { calls } = await mockBackend(page, member());
      await enter(page, site, '/hub.html', seen);
      await page.evaluate(`(() => { const span = document.querySelector('.root-screen > span:nth-child(2)'); window.starts = []; window.heights = new Set(); let before = '';
        new MutationObserver(() => { const now = span.textContent; if (now.length === 1 && before.length === 0) starts.push(performance.now()); before = now; heights.add(document.querySelector('#path').offsetHeight); })
          .observe(span, { childList: true, characterData: true, subtree: true });
        document.querySelector('.root-terminal').scrollIntoView({ block: 'center' }); })()`);
      for (const count of [1, 2]) await page.waitFor(`starts.length >= ${count}`, `départ ${count}`);   // 20 s au plus chacun
      const turns = JSON.parse(await page.evaluate('JSON.stringify(starts.slice(1).map((at, i) => at - starts[i]))'));
      t.diagnostic(`durée des tours : ${turns.map((turn) => `${(turn / 1000).toFixed(1)} s`).join(', ')}`);
      assert.ok(turns.length >= 1 && turns.every((turn) => turn > 6700 && turn < 11000), `tours : ${turns}`);
      assert.equal(await page.evaluate('heights.size'), 1, 'la page ne bouge pas');
      assert.equal(await page.evaluate('document.querySelector(".root-demo").textContent'), 'DÉMO');
      assert.equal(await page.evaluate('document.querySelector(".root-screen").getAttribute("aria-hidden") === "true" && !document.querySelector(".root-terminal [aria-live]")'), true);
      assert.ok(!calls.some(({ path }) => /rss|ligne|terminal/.test(path)), 'aucune source');
      await page.evaluate('document.querySelector(".root-pause").click()');
      const still = await page.evaluate(text);
      await sleep(1200);
      assert.equal(await page.evaluate(text), still, 'en pause');
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await sleep(200);
      const fixed = await page.evaluate(text);
      await sleep(800);
      assert.ok(fixed.length > 10 && await page.evaluate(text) === fixed, 'texte fixe');
    }),
    t.test('pilule bleue : pas de terminal', async (t) => {
      const page = await openPage(t);
      await mockBackend(page, member({ pill: 'blue' }));
      await enter(page, site, '/hub.html', seen);
      assert.equal(await page.evaluate('!document.querySelector(".root-terminal") && document.querySelectorAll("#path-steps li").length === 7'), true);
    }),
  ]);
});
