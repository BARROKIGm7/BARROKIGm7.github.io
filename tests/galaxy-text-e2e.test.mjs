// Texte galactique du hub (titre et noms des galaxies) : vrai texte gardé, lisible, animé seulement quand il le faut.
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

// La photo a des zones sombres : ce qui doit rester lisible partout, c'est le contour des lettres.
// Pour chaque point du bord d'une lettre, le point le plus clair à 2 px autour ; on garde le pire bord.
const CONTRAST = `Math.min(...[...document.querySelectorAll('.galaxy-text')].map((title) => {
  const canvas = title.querySelector('canvas'), label = title.querySelector('.galaxy-text-label');
  const { width, height } = canvas, ratio = width / canvas.clientWidth, style = getComputedStyle(label), mask = document.createElement('canvas');
  mask.width = width; mask.height = height;
  const ink = mask.getContext('2d'); ink.scale(ratio, ratio); ink.textBaseline = 'middle'; ink.lineJoin = 'round';
  ink.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily; const size = parseFloat(style.fontSize); ink.lineWidth = size > 40 ? size / 24 : 0.4;
  ink.fillText(label.textContent, 26, canvas.clientHeight / 2); ink.strokeText(label.textContent, 26, canvas.clientHeight / 2);
  const read = (node) => node.getContext('2d').getImageData(0, 0, width, height).data;
  const letters = read(mask), dots = read(canvas), inside = (x, y) => letters[(y * width + x) * 4 + 3] > 127;
  const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const light = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  let worst = Infinity;
  for (let y = 2; y < height - 2; y += 1) for (let x = 2; x < width - 2; x += 1) {
    if (!inside(x, y) || (inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1))) continue;
    let best = 0;
    for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) {
      const o = ((y + j) * width + x + i) * 4;
      best = Math.max(best, light(dots[o], dots[o + 1], dots[o + 2]) * dots[o + 3] / 255);
    }
    worst = Math.min(worst, best);
  }
  return (worst + 0.05) / (light(5, 8, 6) + 0.05); }))`;

test('texte galactique', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const [site, page] = await Promise.all([startSite(t), openPage(t)]);
  await mockBackend(page, member());
  const size = (width) => page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
  const image = (selector = '#galaxies canvas') => page.evaluate(`document.querySelector('${selector}').toDataURL()`);
  const open = () => enter(page, site, '/hub.html', { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue' });

  // Pire cas : des photos entièrement noires. Le liseré doit suffire, où que la vraie photo glisse.
  await size(320);
  await open();
  await page.evaluate(`for (const title of document.querySelectorAll('.galaxy-text')) {
    const night = document.createElement('canvas'); night.width = night.height = 8;
    night.getContext('2d').fillRect(0, 0, 8, 8); title.dataset.photo = night.toDataURL(); }
    document.querySelector('#galaxies').scrollIntoView({ block: 'center' })`);
  await page.waitFor('document.querySelectorAll(".galaxy-text-ready").length === 4', 'lettres noires prêtes');
  for (const width of [320, 768, 1280]) {
    await size(width);
    await sleep(400);
    // L'image doit avoir été refaite pour cette taille de police, sinon on comparerait deux tailles.
    await page.waitFor(`[...document.querySelectorAll('.galaxy-text')].every((title) => title.querySelector('canvas').style.width
      === Math.ceil(title.querySelector('.galaxy-text-label').getBoundingClientRect().width) + 52 + 'px')`, `${width} px : textes refaits`);
    const contrast = await page.evaluate(CONTRAST);
    t.diagnostic(`${width} px : contraste du pire bord ${contrast.toFixed(1)}:1`);
    assert.ok(contrast >= 4.5, `${width} px : ${contrast}`);
    assert.equal(await page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, `${width} px : pas de débordement`);
  }

  await size(320);
  await open();
  const asked = `JSON.stringify(performance.getEntriesByType('resource').map(({ name }) => new URL(name).pathname).filter((path) => path.startsWith('/assets/img/galaxies/')))`;
  await sleep(300);
  assert.equal(await page.evaluate(asked), '[]', 'aucune photo tant que le texte est loin');
  await page.evaluate('document.querySelector("#galaxies").scrollIntoView({ block: "center" })');
  await page.waitFor('document.querySelector("#galaxies").classList.contains("galaxy-text-ready")', 'titre prêt');

  assert.equal(await page.evaluate('document.querySelector("#galaxies").textContent'), 'Galaxies');
  assert.equal(await page.evaluate('document.querySelectorAll("#galaxies canvas[aria-hidden=true]").length'), 1);

  // Une vraie photo différente par nom, chargée depuis le site.
  await page.waitFor('document.querySelectorAll(".galaxy-text-ready").length === 4', 'photos prêtes');
  const photos = JSON.parse(await page.evaluate(asked));
  assert.equal(new Set(photos).size, 4);
  assert.ok(photos.every((path) => path.endsWith('-640.webp')), `téléphone : photos légères seulement ; ${photos}`);
  for (const path of photos) assert.ok(statSync(new URL(`..${path}`, import.meta.url)).size <= 150 * 1024, path);

  assert.deepEqual(JSON.parse(await page.evaluate('JSON.stringify([...document.querySelectorAll(".door h3")].map((name) => name.textContent + name.querySelectorAll("canvas[aria-hidden=true]").length))')),
    ['WAKE_UP1', 'La Machine1', 'Le Labyrinthe1'], 'chaque galaxie');

  // Les photos se relaient en fondu, sans quitter les quatre images vérifiées ; les lettres restent lisibles.
  const samples = [];
  for (let i = 0; i < 6; i += 1) { samples.push(await page.evaluate(CONTRAST)); await sleep(3300); }
  t.diagnostic(`vraies photos, pendant 20 s : pire bord ${Math.min(...samples).toFixed(1)}:1`);
  assert.ok(Math.min(...samples) >= 4.5, samples.join());
  assert.equal(new Set(JSON.parse(await page.evaluate(asked))).size, 4, 'aucune autre image');

  const changes = async (from, label) => {          // jusqu'à 10 s : la machine peut être chargée
    for (let i = 0; i < 50; i += 1) { if (await image() !== from) return; await sleep(200); }
    assert.fail(label);
  };
  await changes(await image(), 'la photo glisse');

  await page.evaluate(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'))`);
  const paused = [await image(), await image('#pill-canvas')];
  await sleep(400);
  assert.deepEqual([await image(), await image('#pill-canvas')], paused, 'onglet caché : titre et pilule en pause');
  await page.evaluate('delete document.hidden; document.dispatchEvent(new Event("visibilitychange"))');
  await changes(paused[0], 'il repart');

  // On attend que la page ait reçu le réglage : 139 ms sur une machine libre, 5,5 s sur un processeur ralenti 20 fois.
  await page.evaluate(`matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => setTimeout(() => { window.calm = true; }, 100)); 0`);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.waitFor('window.calm === true', 'réglage reçu');
  const still = await image();
  await page.evaluate('document.querySelector("#galaxies").dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }))');
  await sleep(400);
  assert.equal(await image(), still, 'mouvement réduit : image fixe, même au survol');
});

// Le téléphone reçoit toujours les photos de 640 px, même dense ou tenu en largeur ; les autres écrans, celles de 1024 px.
test('taille des photos selon l’écran', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const [site, page] = await Promise.all([startSite(t), openPage(t)]);
  await mockBackend(page, member());
  for (const [label, width, height, deviceScaleFactor, mobile, light] of [
    ['téléphone', 390, 844, 2, true, true], ['téléphone très dense', 412, 915, 3.5, true, true], ['téléphone en largeur', 844, 390, 3, true, true],
    ['tablette', 820, 1180, 2, true, false], ['ordinateur', 1280, 800, 1, false, false], ['ordinateur dense', 1440, 900, 2, false, false],
  ]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await enter(page, site, '/hub.html', { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue' });
    await page.evaluate('document.querySelector("#galaxies").scrollIntoView({ block: "center" })');
    await page.waitFor('document.querySelectorAll(".galaxy-text-ready").length === 4', `${label} : photos prêtes`);
    const names = JSON.parse(await page.evaluate(`JSON.stringify(performance.getEntriesByType('resource').map(({ name }) => name).filter((name) => name.includes('/img/galaxies/')))`));
    assert.equal(new Set(names).size, 4, `${label} : une seule taille par photo`);
    assert.ok(names.every((name) => name.endsWith('-640.webp') === light), `${label} : ${names}`);
  }
});
