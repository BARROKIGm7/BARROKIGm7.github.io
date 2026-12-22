// La carte du profil reste visible au défilement : barre compacte, menu, rien de caché dessous.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

const seen = { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue', 'wappity-visite-ma-page': 'vue' };
const box = (selector) => `document.querySelector('${selector}').getBoundingClientRect()`;

test('carte du profil toujours visible', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  await Promise.all([[360, 740, false], [740, 360, true], [1280, 800, true]].map(([width, height, reduced]) => t.test(`${width} × ${height}`, async (t) => {
    const page = await openPage(t);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 1000 });
    if (reduced) await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await mockBackend(page, member({ verified: true, pill: 'blue', username: 'Un_Pseudo_Tres_Long_2026', bio: 'Une bio.', about: 'Ligne\n'.repeat(30) }));
    const is = async (expression, label) => assert.equal(await page.evaluate(expression), true, label);
    const scroll = async (y) => { await page.evaluate(`scrollTo(0, ${y})`); await sleep(350); };
    for (const path of ['/hub.html', '/ma-page.html']) {
      await enter(page, site, path, seen);
      await sleep(400);
      const total = await page.evaluate('document.documentElement.scrollHeight');
      const full = await page.evaluate(`${box('.profile')}.height`);
      const tall = full > height - 10;   // carte plus haute que l'écran : elle se cale plus tard
      await is('!document.querySelector(".profile").classList.contains("stuck")', `${path} : normale en haut`);
      // À chaque hauteur, l'identité reste à l'écran et la page garde sa longueur.
      const start = await page.evaluate(`${box('.profile-slot')}.top`);
      for (const y of [start + 20, start + full / 2, start + full, 1e6]) {
        await scroll(y);
        if (tall && y < start + full) continue;
        await is(`['#avatar', '#username', '#badge', '#pill'].every((s) => { const b = document.querySelector(s).getBoundingClientRect(); return b.top >= 0 && b.bottom <= 70 && b.left >= 0 && b.right <= innerWidth; })`, `${path} : identité visible à ${y}`);
        assert.equal(await page.evaluate('document.documentElement.scrollHeight'), total, `${path} : rien ne saute à ${y}`);
      }
      await is(`${box('.profile')}.height <= 64 && ${box('.profile')}.top >= 0`, `${path} : barre de 64 px au plus`);
      await is(`${box('.profile')}.right <= ${box('.sound')}.left || ${box('.profile')}.bottom <= ${box('.sound')}.top`, `${path} : le bouton du son reste libre`);
      await is(`document.documentElement.scrollWidth <= innerWidth`, 'pas de débordement');
      // Le vrai clic au milieu de l'avatar ouvre le menu, entier et cliquable.
      const [x, y] = JSON.parse(await page.evaluate(`JSON.stringify([${box('#avatar')}.x + 22, ${box('#avatar')}.y + 22])`));
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      await is(`[...document.querySelectorAll('#identity-menu a, #identity-menu button')].every((node) => { const b = node.getBoundingClientRect(); return b.height >= 44 && b.right <= innerWidth && node.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); })`, `${path} : menu cliquable`);
      await page.evaluate('document.querySelector("#identity").click()');
      // Le focus clavier remonte sans se cacher sous la barre.
      await page.evaluate(`window.links = [...document.querySelectorAll('#contenu a, #contenu button')].filter((n) => n.checkVisibility() && !n.closest('.profile, .guide')).reverse(); 0`);
      await is(`links.every((node) => { node.focus(); return node.getBoundingClientRect().top >= ${box('.profile')}.bottom - 1; })`, `${path} : focus jamais caché`);
      const detail = path === '/hub.html' ? '#red-path a' : '#edit-link';
      await scroll(1e6);
      await page.evaluate(`document.querySelector('${detail}').focus({ preventScroll: true })`);
      await sleep(350);
      await is(`(() => { const b = ${box(detail)}; return document.querySelector('${detail}').contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); })()`, `${path} : détail visible au focus`);
      await scroll(0);
      assert.equal(await page.evaluate(`${box('.profile')}.height`), full, `${path} : taille normale de retour`);
    }
  })));
});
