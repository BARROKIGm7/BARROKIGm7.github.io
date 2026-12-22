// Le lien « Aller au contenu » : premier au clavier, lisible au-dessus du logo, assez grand, et utile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage, startSite } from './helpers/browser.mjs';

test('le lien d’évitement est entièrement visible et mène au contenu', async (t) => {
  const [site, page] = await Promise.all([startSite(t), openPage(t)]);
  const press = async (key, code) => {
    for (const type of ['keyDown', 'keyUp']) {
      await page.send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) });
    }
  };
  for (const width of [360, 1280]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height: 740, deviceScaleFactor: 1, mobile: false });
    await page.goto(`${site}/404.html?${width}`);
    await page.waitFor(`document.readyState === 'complete' && innerWidth === ${width}`, 'page prête');
    await press('Tab', 9);
    const seen = JSON.parse(await page.evaluate(`(() => {
      const link = document.activeElement, box = link.getBoundingClientRect();
      const spots = [0.08, 0.3, 0.5, 0.7, 0.92].map((x) => document.elementFromPoint(box.x + box.width * x, box.y + box.height / 2) === link);
      return JSON.stringify({ isLink: link.className === 'skip-link', height: box.height, spots });
    })()`));
    assert.ok(seen.isLink, 'premier élément au clavier');
    assert.ok(seen.height >= 44, `hauteur ${seen.height}`);
    assert.deepEqual(seen.spots, [true, true, true, true, true], `${width} px : rien ne couvre le lien`);
    await press('Enter', 13);
    assert.equal(await page.evaluate('location.hash'), '#contenu');
  }
});
