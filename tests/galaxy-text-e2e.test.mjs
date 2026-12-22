// Texte galactique du hub (titre et noms des galaxies) : vrai texte gardé, lisible, animé seulement quand il le faut.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

// Contraste de chaque texte sur le fond du site, #050806 : pire pixel à l'intérieur des lettres.
const CONTRAST = `Math.min(...[...document.querySelectorAll('.galaxy-text')].map((title) => {
  const canvas = title.querySelector('canvas'), label = title.querySelector('.galaxy-text-label');
  const ratio = canvas.width / canvas.clientWidth, style = getComputedStyle(label), mask = document.createElement('canvas');
  mask.width = canvas.width; mask.height = canvas.height;
  const ink = mask.getContext('2d'); ink.scale(ratio, ratio); ink.textBaseline = 'middle';
  ink.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily; ink.fillText(label.textContent, 12, canvas.clientHeight / 2);
  const read = (node) => node.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const letters = read(mask), dots = read(canvas);
  const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const light = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  let worst = Infinity;
  for (let i = 0; i < letters.length; i += 4) if (letters[i + 3] > 250) worst = Math.min(worst, light(dots[i], dots[i + 1], dots[i + 2]));
  return (worst + 0.05) / (light(5, 8, 6) + 0.05); }))`;

test('texte galactique', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const [site, page] = await Promise.all([startSite(t), openPage(t)]);
  await mockBackend(page, member());
  const size = (width) => page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
  const image = (selector = '#doors canvas') => page.evaluate(`document.querySelector('${selector}').toDataURL()`);
  await size(320);
  await enter(page, site, '/hub.html', { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue' });
  await page.waitFor('document.querySelector("#doors").classList.contains("galaxy-text-ready")', 'titre prêt');
  await page.evaluate('document.querySelector("#doors").scrollIntoView({ block: "center" })');

  assert.equal(await page.evaluate('document.querySelector("#doors").textContent'), 'Galaxies');
  assert.equal(await page.evaluate('document.querySelectorAll("#doors canvas[aria-hidden=true]").length'), 1);

  assert.deepEqual(JSON.parse(await page.evaluate('JSON.stringify([...document.querySelectorAll(".door h3")].map((name) => name.textContent + name.querySelectorAll("canvas[aria-hidden=true]").length))')),
    ['WAKE_UP1', 'La Machine1', 'Le Labyrinthe1'], 'chaque galaxie');

  for (const width of [320, 768, 1280]) {
    await size(width);
    await sleep(400);
    // L'image doit avoir été refaite pour cette taille de police, sinon on comparerait deux tailles.
    await page.waitFor(`[...document.querySelectorAll('.galaxy-text')].every((title) => title.querySelector('canvas').style.width
      === Math.ceil(title.querySelector('.galaxy-text-label').getBoundingClientRect().width) + 24 + 'px')`, `${width} px : textes refaits`);
    const contrast = await page.evaluate(CONTRAST);
    t.diagnostic(`${width} px : contraste du pire pixel ${contrast.toFixed(1)}:1`);
    assert.ok(contrast >= 4.5, `${width} px : ${contrast}`);
    assert.equal(await page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, `${width} px : pas de débordement`);
  }

  const changes = async (from, label) => {          // jusqu'à 10 s : la machine peut être chargée
    for (let i = 0; i < 50; i += 1) { if (await image() !== from) return; await sleep(200); }
    assert.fail(label);
  };
  await changes(await image(), 'il scintille');

  await page.evaluate(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'))`);
  const paused = [await image(), await image('#pill-canvas')];
  await sleep(400);
  assert.deepEqual([await image(), await image('#pill-canvas')], paused, 'onglet caché : titre et pilule en pause');
  await page.evaluate('delete document.hidden; document.dispatchEvent(new Event("visibilitychange"))');
  await changes(paused[0], 'il repart');

  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(200);
  const still = await image();
  await page.evaluate('document.querySelector("#doors").dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }))');
  await sleep(400);
  assert.equal(await image(), still, 'mouvement réduit : image fixe, même au survol');
});
