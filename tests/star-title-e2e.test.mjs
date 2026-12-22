// Titre « Galaxies » du hub : vrai texte gardé, lisible, animé seulement quand il le faut.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

// Contraste moyen des lettres (partie couverte par le vrai texte) sur le fond du site, #050806.
const CONTRAST = `(() => {
  const canvas = document.querySelector('#doors canvas'), label = document.querySelector('.star-text');
  const ratio = canvas.width / canvas.clientWidth, style = getComputedStyle(label), mask = document.createElement('canvas');
  mask.width = canvas.width; mask.height = canvas.height;
  const ink = mask.getContext('2d'); ink.scale(ratio, ratio); ink.textBaseline = 'middle';
  ink.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily; ink.fillText(label.textContent, 12, canvas.clientHeight / 2);
  const read = (node) => node.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const letters = read(mask), dots = read(canvas), back = [5, 8, 6];
  const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const light = (c) => 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]);
  let sum = 0, count = 0;
  for (let i = 0; i < letters.length; i += 4) if (letters[i + 3] > 250) { const a = dots[i + 3] / 255;
    sum += light(back.map((b, k) => dots[i + k] * a + b * (1 - a))); count += 1; }
  return (sum / count + 0.05) / (light(back) + 0.05); })()`;

test('titre « Galaxies »', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const [site, page] = await Promise.all([startSite(t), openPage(t)]);
  await mockBackend(page, member());
  const size = (width) => page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
  const image = (selector = '#doors canvas') => page.evaluate(`document.querySelector('${selector}').toDataURL()`);
  await size(320);
  await enter(page, site, '/hub.html', { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue' });
  await page.waitFor('document.querySelector("#doors").classList.contains("star-ready")', 'titre prêt');
  await page.evaluate('document.querySelector("#doors").scrollIntoView({ block: "center" })');

  assert.equal(await page.evaluate('document.querySelector("#doors").textContent'), 'Galaxies');
  assert.equal(await page.evaluate('document.querySelectorAll("#doors canvas[aria-hidden=true]").length'), 1);

  for (const width of [320, 768, 1280]) {
    await size(width);
    await sleep(400);
    const contrast = await page.evaluate(CONTRAST);
    t.diagnostic(`${width} px : contraste moyen ${contrast.toFixed(1)}:1`);
    assert.ok(contrast >= 4.5, `${width} px : ${contrast}`);
    assert.equal(await page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, `${width} px : pas de débordement`);
  }

  const first = await image();
  await sleep(400);
  assert.notEqual(await image(), first, 'il scintille');

  await page.evaluate(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'))`);
  const paused = [await image(), await image('#pill-canvas')];
  await sleep(400);
  assert.deepEqual([await image(), await image('#pill-canvas')], paused, 'onglet caché : titre et pilule en pause');
  await page.evaluate('delete document.hidden; document.dispatchEvent(new Event("visibilitychange"))');
  await sleep(400);
  assert.notEqual(await image(), paused[0], 'il repart');

  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(200);
  const still = await image();
  await page.evaluate('document.querySelector("#doors").dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }))');
  await sleep(400);
  assert.equal(await image(), still, 'mouvement réduit : image fixe, même au survol');
});
