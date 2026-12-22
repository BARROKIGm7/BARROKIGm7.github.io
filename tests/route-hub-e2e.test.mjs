// La Route du hub : sept étapes, l'étape du membre en bleu, Sland verrouillée pour tous.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

test('la Route', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const page = await openPage(t);
  const { state } = await mockBackend(page, member());
  const site = await startSite(t);
  for (const level of [0, 3, 5, 12]) {
    state.me.level = level;
    await enter(page, site, '/hub.html', { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue' });
    const steps = JSON.parse(await page.evaluate(`JSON.stringify([...document.querySelectorAll('#path-steps li')].map((li) => ({
      word: li.querySelector('.path-word').textContent.trim().replace(/\\s+/g, ' '), now: li.getAttribute('aria-current'), color: getComputedStyle(li).borderLeftColor, all: li.textContent })))`));
    assert.deepEqual(steps.map(({ word }) => word), ['[01] WAKE UP', '[02] QUESTION', '[03] LEARNING', '[04] BUILD', '[05] MASTER', '[06] TRANSCEND', '[] Sland']);
    assert.deepEqual(steps.flatMap(({ now }, i) => (now ? [i] : [])), [Math.min(level, 5)], `niveau ${level}`);
    assert.equal(steps[Math.min(level, 5)].color, 'rgb(77, 163, 255)');
    assert.match(steps[6].all, /verrouillée, texte caché/);
  }
  assert.equal(await page.evaluate('document.querySelector("#path-title").textContent + "|" + /ton chemin/i.test(document.body.textContent)'), 'Route|false');
  assert.equal(await page.evaluate('!!document.querySelector(".locked .path-lock") && !document.querySelector(".locked a, .locked button")'), true);
});
