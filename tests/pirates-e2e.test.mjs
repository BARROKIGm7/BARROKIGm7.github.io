// Pirates : la liste, la page publique, « Signaler la photo » et la recherche, à la souris, au toucher et au clavier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { PIRATES, enter, member, mockBackend } from './helpers/backend.mjs';

const seen = { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue', 'wappity-visite-ma-page': 'vue' };
const text = (selector) => `document.querySelector('${selector}').textContent`;
const fits = `[document.documentElement.scrollWidth <= innerWidth ? '' : 'débordement', ...[...document.querySelectorAll('main :is(a.pirate-row, button, a.button, input, select), .site-nav a, dialog[open] :is(a, button, input, select)')].filter((e) => e.checkVisibility()).map((e) => { const b = e.getBoundingClientRect(); return b.height >= 43.5 && b.left >= 0 && b.right <= innerWidth + 0.5 ? '' : (e.id || e.className || e.textContent) + ' ' + [b.left, b.right, b.height].map(Math.round); })].filter(Boolean).join(' | ')`;

test('pirates', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  await Promise.all([
    ...[320, 768, 1280].map((width) => t.test(`liste, page et signalement, ${width} px`, async (t) => {
      const page = await openPage(t);
      await page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 1000 });
      const { state, calls } = await mockBackend(page, member());
      const is = async (expression, label) => assert.equal(await page.evaluate(expression), true, label);
      const sized = async (label) => assert.equal(await page.evaluate(fits), '', label);
      await enter(page, site, '/pirates.html', seen);
      await page.waitFor('document.querySelectorAll("#pirates li").length === 2', 'liste');
      await is(`${text('#count')} === '2 pirates affichés.' && document.querySelector('#more').hidden`, 'compte');
      await is(`${text('#pirates .pirate-bio')} === '<b>Je lis les étoiles.</b>' && !document.querySelector('#pirates b')`, 'bio en texte simple');
      await is(`document.querySelectorAll('#pirates .badge:not([hidden])').length === 1 && document.querySelector('.site-nav [aria-current]').dataset.tab === 'pirates'`, 'badge et onglet');
      await sized('liste : largeur et zones tactiles');
      await page.evaluate(`(() => { const f = document.querySelector('#filter'); f.value = 'zzz'; f.dispatchEvent(new Event('input')); })()`);
      await page.waitFor(`/Personne avec ce pseudo/.test(${text('#count')})`, 'aucun résultat');
      await page.evaluate(`(() => { const f = document.querySelector('#filter'); f.value = ''; f.dispatchEvent(new Event('input')); })()`);
      await page.waitFor('document.querySelectorAll("#pirates li").length === 2', 'liste revenue');
      await page.evaluate('document.querySelector("#pirates a").click()');
      await page.waitFor('location.pathname === "/pirate.html" && document.querySelector("#sheet")?.hidden === false', 'page');
      await is(`${text('#name')} === 'demo_altair' && ${text('#about')} === 'Ligne 1\\nLigne 2' && ${text('#role')} === 'La Vigie — Niveau 3 — Décrypteur' && document.title.startsWith('demo_altair')`, 'contenu');
      await is(`!/pilule|@|XP/i.test(document.querySelector('#sheet').textContent)`, 'ni pilule, ni email, ni XP');
      await sized('page : largeur et zones tactiles');
      await page.evaluate('document.querySelector("#report").click(); document.querySelector("dialog[open] [type=submit]").click()');
      await is(`document.activeElement.id === 'reason' && /motif/.test(${text('#reason-error')})`, 'motif exigé');
      await sized('fenêtre : largeur et zones tactiles');
      assert.equal(calls.filter(({ path }) => path.endsWith('report_image')).length, 0);
      state.reportsFull = true;
      await page.evaluate('document.querySelector("#reason").value = "Copie d’une œuvre"; document.querySelector("dialog[open] [type=submit]").click()');
      await page.waitFor(`/Trop de signalements/.test(${text('#reason-error')})`, 'refus expliqué');
      state.reportsFull = false;
      await page.evaluate('document.querySelector("dialog[open] [type=submit]").click()');
      await page.waitFor(`/Signalement envoyé/.test(${text('#status')}) && !document.querySelector('dialog[open]') && document.querySelector('#report').hidden`, 'envoyé');
      assert.deepEqual(JSON.parse(calls.filter(({ path }) => path.endsWith('report_image')).at(-1).body), { p_member: PIRATES[0].id, p_reason: 'Copie d’une œuvre' });
    })),
    t.test('membre caché, base pas prête, suite de la liste', async (t) => {
      const page = await openPage(t);
      const { state } = await mockBackend(page, member());
      await enter(page, site, '/pirates.html', seen);
      await page.goto(`${site}/pirate.html?nom=membre_cache`);
      await page.waitFor('document.querySelector("#status")?.dataset.state === "error"', 'introuvable');
      assert.match(await page.evaluate(text('#status')), /n’existe pas, ou ce membre a choisi de rester caché/);
      assert.equal(await page.evaluate('document.querySelector("#sheet").hidden'), true);
      state.noPirates = true;
      await page.goto(`${site}/pirates.html`);
      await page.waitFor('document.querySelector("#status")?.dataset.state === "error"', 'pas prête');
      assert.match(await page.evaluate(text('#status')), /ouvre bientôt/);
      Object.assign(state, { noPirates: false, pirates: Array.from({ length: 41 }, (_, i) => ({ ...PIRATES[1], username: `p_${String(i).padStart(3, '0')}` })) });
      await page.goto(`${site}/pirates.html`);
      await page.waitFor('document.querySelectorAll("#pirates li").length === 30 && !document.querySelector("#more").hidden', 'trente');
      await page.evaluate('document.querySelector("#more").click()');
      await page.waitFor('document.querySelectorAll("#pirates li").length === 41 && document.querySelector("#more").hidden', 'la suite');
      assert.equal(await page.evaluate('new Set([...document.querySelectorAll("#pirates strong")].map((e) => e.textContent)).size === 41 && document.activeElement.textContent.includes("p_030")'), true, 'sans doublon, focus sur la suite');
    }),
    t.test('recherche : Ctrl + K, « / », menu, flèches, Échap', async (t) => {
      const page = await openPage(t);
      await mockBackend(page, member());
      await enter(page, site, '/hub.html', seen);
      const key = async (name, code, vk, modifiers = 0, chars) => { for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: name, code, windowsVirtualKeyCode: vk, modifiers, ...(chars && type === 'keyDown' && { text: chars }) }); };
      const open = 'document.querySelector("dialog.search").open && document.activeElement.id === "search-all"';
      await key('k', 'KeyK', 75, 2);
      assert.equal(await page.evaluate(open), true, 'Ctrl + K');
      await page.send('Input.insertText', { text: 'demo_altaire' });
      await page.waitFor('document.querySelectorAll(".search-results a").length > 0', 'résultats');
      await key('Escape', 'Escape', 27);
      assert.equal(await page.evaluate('document.querySelector("dialog.search").open'), false, 'Échap');
      await key('/', 'Slash', 191, 0, '/');
      assert.equal(await page.evaluate(`JSON.stringify([document.querySelector('dialog.search').open, document.activeElement.id, document.querySelector('#search-all').value])`), '[true,"search-all",""]', '« / » ouvre, sans s’écrire');
      await page.send('Input.insertText', { text: 'confid' });
      await page.waitFor('/1 résultat\\./.test(document.querySelector("dialog.search [role=status]").textContent)', 'une page');
      await key('ArrowDown', 'ArrowDown', 40);
      assert.equal(await page.evaluate('document.activeElement.getAttribute("href")'), '/confidentialite.html', 'flèche');
      await key('Escape', 'Escape', 27);
      await page.evaluate('document.querySelector("#identity").click(); document.querySelector("#menu-search").click()');
      assert.equal(await page.evaluate(`${open} && document.querySelector('#identity-menu').hidden`), true, 'depuis le menu, au toucher');
      await page.send('Input.insertText', { text: 'demo_nova' });
      await page.waitFor('document.querySelectorAll(".search-results a").length === 1', 'pirates');
      await key('Enter', 'Enter', 13, 0, '\r');
      await page.waitFor('location.pathname === "/pirate.html" && document.querySelector("#sheet")?.hidden === false', 'Entrée ouvre le premier');
    }),
  ]);
});
