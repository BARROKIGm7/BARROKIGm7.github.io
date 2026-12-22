// L'entrée par le portail : un voyage de 7 s qu'on ne peut pas passer, et sa version en mouvement réduit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';

test('voyage d’entrée', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  const travel = async (page) => {
    await page.goto(site);
    await page.waitFor('location.pathname === "/" && document.querySelector("#portal")?.hidden === false', 'accueil');
    await page.evaluate('document.querySelector("#portal").click()');
    const start = Date.now();
    page.elapsed = () => Date.now() - start;
    return async () => {
      await page.waitFor('location.pathname === "/auth.html"', 'arrivée');
      return Date.now() - start;
    };
  };
  const here = (page) => page.evaluate('location.pathname');

  await Promise.all([
    t.test('7 s au moins ; ni clic, ni Échap, ni Entrée ne l’abrègent', async (t) => {
      const page = await openPage(t);
      await page.goto(site);
      await page.evaluate('try { localStorage.setItem("wappity-fond", "pause") } catch {}');   // un fond mis en pause n'arrête pas le voyage
      const arrival = await travel(page);
      assert.equal(await page.evaluate('document.querySelectorAll(".portal-veil").length'), 1);
      assert.doesNotMatch(await page.evaluate('document.body.innerText'), /passer/i, 'aucun bouton « Passer »');
      await page.waitFor('[...document.querySelectorAll("[role=status]")].some((node) => /7 secondes/.test(node.textContent))', 'annonce');
      let checks = 0;
      for (let i = 0; i < 5; i += 1) {
        await sleep(900);
        await page.evaluate('document.querySelector("#portal").click(); document.querySelector(".portal-veil").click()');
        for (const key of ['Escape', 'Enter', ' ']) await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: { Escape: 27, Enter: 13, ' ': 32 }[key] });
        for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: 200, y: 200, button: 'left', clickCount: 1 });
        const place = await here(page);
        if (page.elapsed() > 7000) break;            // machine chargée : le voyage a pu finir normalement
        assert.equal(place, '/', 'toujours en voyage');
        checks += 1;
      }
      assert.ok(checks >= 1, 'essais faits pendant le voyage');
      const duration = await arrival();
      t.diagnostic(`arrivée après ${duration} ms`);
      assert.ok(duration >= 7000, `${duration} ms`);
    }),
    t.test('mouvement réduit : fondu de 7 s, image fixe', async (t) => {
      const page = await openPage(t);
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      const arrival = await travel(page);
      const look = () => page.evaluate('getComputedStyle(document.querySelector(".portal-veil")).opacity + "|" + document.querySelector(".portal-galaxy").toDataURL()');
      await sleep(1500);
      const [first, image] = (await look()).split('|');
      await sleep(2500);
      const [second, same] = (await look()).split('|');
      assert.ok(Number(first) < 0.45 && Number(second) > Number(first) && Number(second) < 0.95, `fondu progressif : ${first}, ${second}`);
      assert.equal(same, image, 'rien ne bouge');
      assert.ok(await arrival() >= 6900);
    }),
  ]);
});
