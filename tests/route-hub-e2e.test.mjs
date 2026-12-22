// ROOT, dans le hub : sept étapes, l'étape du membre en bleu, Sland verrouillée pour tous.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

test('ROOT', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const page = await openPage(t);
  const { state } = await mockBackend(page, member());
  const site = await startSite(t);
  for (const level of [0, 3, 5, 12]) {
    state.me.level = level;
    await enter(page, site, '/hub.html', { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue' });
    const steps = JSON.parse(await page.evaluate(`JSON.stringify([...document.querySelectorAll('#path-steps li:not(.root-terminal)')].map((li) => ({
      word: li.querySelector('.path-word').textContent.trim().replace(/\\s+/g, ' '), now: li.getAttribute('aria-current'), color: getComputedStyle(li).borderLeftColor, all: li.textContent })))`));
    assert.deepEqual(steps.map(({ word }) => word), ['[01] WAKE UP', '[02] QUESTION', '[03] LEARNING', '[04] BUILD', '[05] MASTER', '[06] TRANSCEND', '[] Sland']);
    assert.deepEqual(steps.flatMap(({ now }, i) => (now ? [i] : [])), [Math.min(level, 5)], `niveau ${level}`);
    assert.equal(steps[Math.min(level, 5)].color, 'rgb(77, 163, 255)');
    assert.match(steps[6].all, /verrouillée, texte caché/);
  }
  assert.equal(await page.evaluate('document.querySelector("#path-title").textContent'), 'ROOT');
  assert.match(await page.evaluate('document.querySelector("[data-level=\\"0\\"]").textContent'), /Prends conscience — de l'inconscient au subconscient\./);
  // Sland se voit vraiment : à l'écran, avec son cadenas dessiné.
  assert.equal(await page.evaluate(`(() => { const step = document.querySelector('#path-steps .locked'); step.scrollIntoView({ block: 'center' });
    const box = step.getBoundingClientRect(), lock = step.querySelector('.path-lock').getBoundingClientRect(); return step.checkVisibility() && box.height > 20 && lock.width > 10 && box.top < innerHeight; })()`), true, 'Sland visible');
  // Aucun ancien nom à l'écran, sur aucune page, ni dans les textes que le Guide affichera.
  const old = /ton chemin|\bRoutes?\b/;
  for (const path of ['/hub.html', '/ma-page.html', '/regles.html', '/confidentialite.html', '/404.html', '/admin-maquette.html', '/auth.html', '/wake.html', '/onboarding.html', '/index.html']) {
    const html = await (await fetch(site + path)).text();
    assert.doesNotMatch(html.replace(/<!--[^]*?-->|<[^>]+>/g, ' '), old, path);
  }
  const root = new URL('../assets/js/', import.meta.url);
  for (const file of readdirSync(root, { recursive: true }).filter((name) => name.endsWith('.js'))) {
    const code = readFileSync(new URL(file, root), 'utf8').split('\n').map((line) => line.replace(/^\s*\/\/.*|\s\/\/ .*/, '')).join('\n');
    assert.doesNotMatch(code, old, file);
  }
  assert.equal(await page.evaluate('!!document.querySelector(".locked .path-lock") && !document.querySelector(".locked a, .locked button")'), true);
});
