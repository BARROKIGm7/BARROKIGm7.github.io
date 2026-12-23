// Maquette de l'admin : données inventées, aucune connexion possible, actions limitées à la page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { PERIODS, TOOLS, buckets, createDemo, share } from '../assets/js/admin-maquette/data.js';

const sum = (values) => values.reduce((a, b) => a + b, 0);
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('chiffres de démo cohérents entre eux', () => {
  const demo = createDemo();
  assert.equal(sum(share(17, [1, 1, 1])), 17);
  for (const period of Object.keys(PERIODS)) {
    const points = buckets(period, demo.now).length;
    for (const name of ['signups', 'active', 'logins', 'echos', 'alerts', 'tools']) assert.equal(demo.series(name, period).now.length, points, `${name} ${period}`);
    assert.equal(sum(TOOLS.map(({ id }) => demo.totals(id, period).now)), demo.totals('tools', period).now, `outils ${period}`);
    for (const { id } of TOOLS) { const { rows, others } = demo.users(id, period); assert.equal(sum(rows.map(({ uses }) => uses)) + others, demo.totals(id, period).now, id); }
    const { now } = demo.totals('active', period);
    assert.ok(now <= demo.total && now >= Math.max(...demo.series('active', period).now), `actifs ${period}`);
  }
  for (const list of [demo.pills, demo.levels]) assert.equal(sum(list.map(({ value }) => value)), demo.total);
});

test('page fermée au réseau, non indexée ; règles expliquées partout de la même façon', () => {
  const page = read('admin-maquette.html');
  assert.match(page, /connect-src 'none'/);
  assert.match(page, /noindex/);
  assert.doesNotMatch(page, /supabase\.(co|js)/);
  for (const path of ['POLICY.md', 'regles.html', 'confidentialite.html']) {
    const text = read(path);
    assert.match(text, /Ce qui est journalisé, et qui le lit/, path);
    for (const word of ['90 jours', 'double authentification', 'Ma page', 'contester', 'mots de passe', '12 mois', 'IP']) assert.ok(text.includes(word), `${path} : ${word}`);
    assert.doesNotMatch(text, /proposé, pas encore en vigueur/, path);
  }
});

test('la maquette dans le navigateur', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  await Promise.all([390, 1280, 1920].map((width) => t.test(`${width} px`, async (t) => {
    const page = await openPage(t);
    const errors = [];
    const outside = [];
    page.on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description));
    page.on('Network.requestWillBeSent', ({ request }) => { if (!request.url.startsWith(site) && !request.url.startsWith('data:')) outside.push(request.url); });
    await page.send('Runtime.enable');
    await page.send('Network.enable');
    await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 700 });
    await page.goto(`${site}/admin-maquette.html`);
    await page.waitFor('document.querySelectorAll("#recent li").length === 5', 'cartes remplies');
    const is = async (expression, label) => assert.equal(await page.evaluate(expression), true, label);

    for (const period of Object.keys(PERIODS)) {
      await page.evaluate(`document.querySelector('[name=period][value="${period}"]').click()`);
      await is(`document.querySelectorAll('.chart').length === 6 && [...document.querySelectorAll('.chart')].every((c) => c.childElementCount > 5)`, `courbes ${period}`);
      await is(`[...document.querySelectorAll('.equivalent')].every((d) => d.querySelectorAll('tbody tr').length === ${buckets(period, Date.now()).length})`, `tableaux ${period}`);
      await is('document.documentElement.scrollWidth <= innerWidth', `aucun débordement ${period}`);
    }
    // Valeur exacte au clavier, égale à celle du tableau.
    await is(`(() => { const box = document.querySelector('[data-chart=logins]'), chart = box.querySelector('.chart'); chart.focus();
      chart.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
      const shown = box.querySelector('.chart-tip strong').textContent, cell = box.querySelector('tbody td').textContent;
      chart.blur(); return shown === cell + ' connexions'; })()`, 'infobulle = tableau');
    await is(`[...document.querySelectorAll('button, .tabbar a, .rail li a, summary, select, input')].filter((e) => e.checkVisibility() && !e.closest('.periods')).every((e) => e.getBoundingClientRect().height >= 43.5)`, 'cibles de 44 px');
    await is(`[...document.querySelectorAll('.rail li a')].every((a) => document.querySelector(a.hash) && a.textContent.trim())`, 'neuf sections reliées');

    // Suspendre : motif obligatoire, message au membre, trace au journal, puis disparition des connectés.
    await page.evaluate(`[...document.querySelectorAll('#online .act')].find((b) => b.textContent === 'Suspendre demo_lyra').click()`);
    await page.evaluate(`document.querySelector('.reason [type=submit]').click()`);
    await is(`document.querySelector('#sheet').open && document.querySelector('#motif-erreur').textContent !== '' && document.activeElement.id === 'motif'`, 'motif exigé');
    await page.evaluate(`(() => { const m = document.querySelector('#motif'); m.selectedIndex = 3; m.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await is(`/Motif : Automatisation abusive\\. Tu peux contester/.test(document.querySelector('.reason blockquote').textContent)`, 'message au membre');
    await page.evaluate(`document.querySelector('.reason [type=submit]').click()`);
    await is(`!document.querySelector('#sheet').open && !document.querySelector('#online').textContent.includes('demo_lyra')`, 'suspendu');
    await is(`document.querySelector('#events').textContent.includes('suspension de demo_lyra : Automatisation abusive')`, 'journalisé');

    // Filtres du journal.
    await page.evaluate(`(() => { const f = document.querySelector('#journal-filters').elements; f.member.value = 'demo_altair'; f.type.value = 'outil'; f.span.value = '720'; f.type.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await is(`(() => { const rows = [...document.querySelectorAll('#events > li')]; return rows.length > 0 && rows.every((r) => r.textContent.includes('demo_altair') && r.querySelector('.type').textContent === 'Outil'); })()`, 'filtres');
    assert.deepEqual(errors, []);
    assert.deepEqual(outside, []);
  })));
});
