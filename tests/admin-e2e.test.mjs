// L'observatoire (admin.html) avec une base simulée. Les refus, eux, sont prouvés sur une vraie base par
// supabase/tests/95_observatoire.sql : ici, on vérifie l'accès, la porte à code et chaque bouton.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member } from './helpers/backend.mjs';
import { adminBackend } from './helpers/admin-backend.mjs';

const skip = !CHROME && 'Chrome ou Chromium absent';
const SEEN = { 'wappity-visite-admin': 'vue', 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue', 'wappity-visite-ma-page': 'vue' };
const root = new URL('../', import.meta.url);
const SHOTS = process.env.CAPTURES;

test('admin.html : non indexée, et aucune autre page n’y mène', () => {
  const page = readFileSync(new URL('admin.html', root), 'utf8');
  assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(page, /type="password"|MAQUETTE|DÉMO/);
  const files = [...readdirSync(root).filter((name) => /\.(html|txt|xml)$/.test(name) && name !== 'admin.html'),
    ...readdirSync(new URL('assets/js/', root)).filter((name) => name.endsWith('.js')).map((name) => `assets/js/${name}`)];
  for (const name of files) assert.doesNotMatch(readFileSync(new URL(name, root), 'utf8'), /(href|location)[^\n]*\/admin\.html|Disallow: \/admin/, name);
});

async function start(t, site, options) {
  const page = await openPage(t);
  const errors = [];
  page.on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text));
  await page.send('Runtime.enable');
  await page.send('Page.enable');
  const backend = await adminBackend(page, options);
  const is = async (expression, label) => assert.equal(await page.evaluate(expression), true, label);
  const click = (selector, text) => page.evaluate(`[...document.querySelectorAll('${selector}')].find((b) => ${text ? `b.textContent.trim().startsWith(${JSON.stringify(text)})` : 'true'}).click()`);
  const type = (selector, value) => page.evaluate(`(() => { const f = document.querySelector('${selector}'); f.value = ${JSON.stringify(value)}; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  const called = (name) => backend.calls.filter(({ path }) => path.endsWith(`/rpc/${name}`)).map(({ body }) => JSON.parse(body || '{}'));
  const until = async (condition, label) => { for (let i = 0; i < 100; i += 1) { if (condition()) return; await new Promise((r) => setTimeout(r, 50)); } assert.fail(label); };
  return { page, errors, is, click, type, called, until, ...backend };
}
const unlock = async ({ page, type, click }) => {
  await page.waitFor('!!document.querySelector("#code")', 'code demandé');
  await type('#code', '123456');
  await click('#gate [type=submit]');
  await page.waitFor('document.body.dataset.ready === "true"', 'observatoire ouvert');
};

test('l’observatoire dans le navigateur', { skip }, async (t) => {
  const site = await startSite(t);
  await Promise.all([
    t.test('un membre est renvoyé au hub, sans aucun appel admin', async (t) => {
      const one = await start(t, site, { me: member(), factors: [] });
      await enter(one.page, site, '/404.html', SEEN, '').catch(() => {});
      await one.page.goto(`${site}/admin.html`);
      await one.page.waitFor('location.pathname === "/hub.html"', 'retour au hub');
      assert.equal(one.calls.filter(({ path }) => /admin_|activity_feed|\/factors/.test(path)).length, 0);
    }),

    t.test('première fois : QR code, mauvais code, puis bon code', async (t) => {
      const one = await start(t, site, { factors: [{ id: 'vieux', status: 'unverified' }] });
      await enter(one.page, site, '/admin.html', SEEN, '#code');
      await one.is('document.querySelector("img.qr").naturalWidth > 0 && document.querySelector("#observatory").hidden', 'QR code affiché, observatoire fermé');
      assert.equal(one.calls.filter(({ path }) => /rpc\/admin_/.test(path)).length, 0, 'aucun appel admin avant le code');
      assert.ok(one.calls.some(({ method, path }) => method === 'DELETE' && path.endsWith('/factors/vieux')), 'ancien essai remplacé');
      await one.type('#code', '12');
      await one.click('#gate [type=submit]');
      await one.is('document.querySelector("#code-error").textContent.includes("6 chiffres")', 'code incomplet');
      await one.type('#code', '000000');
      await one.click('#gate [type=submit]');
      await one.page.waitFor('document.querySelector("#code-error").textContent.startsWith("Ce code n’est pas le bon")', 'mauvais code expliqué');
      await unlock(one);
      await one.is('!document.querySelector("img.qr") && !document.body.innerHTML.includes("SECRETDETEST")', 'QR code et clé retirés de la page');
      assert.deepEqual(one.errors, []);
    }),

    t.test('la base refuse : le code est redemandé, rien ne s’affiche', async (t) => {
      const one = await start(t, site, { refuse: true });
      await enter(one.page, site, '/admin.html', SEEN, '#code');
      await one.type('#code', '123456');
      await one.click('#gate [type=submit]');
      await one.until(() => one.called('admin_open').length === 1, 'ouverture demandée');
      await one.page.waitFor('!!document.querySelector("#code") && document.querySelector("#code").value === ""', 'code redemandé');
      await one.is('document.querySelector("#observatory").hidden', 'observatoire fermé');
    }),

    ...[390, 1280, 1920].map((width) => t.test(`sections et mise en page, ${width} px`, async (t) => {
      const one = await start(t, site);
      await one.page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 700 });
      await enter(one.page, site, '/admin.html', SEEN, '#code');
      if (SHOTS) await shot(one.page, `porte-${width}`);
      await unlock(one);
      await one.page.waitFor('![...document.querySelectorAll(".card .state")].some((n) => !n.hidden)', 'toutes les cartes chargées');
      for (const period of ['24h', '7j', '30j', '1an']) {
        await one.page.evaluate(`document.querySelector('[name=period][value="${period}"]').click()`);
        const n = { '24h': 24, '7j': 7, '30j': 30, '1an': 52 }[period];
        await one.page.waitFor(`document.querySelectorAll('.chart').length === 6 && [...document.querySelectorAll('.equivalent')].every((d) => d.querySelectorAll('tbody tr').length === ${n})`, `courbes ${period}`);
        await one.is('document.documentElement.scrollWidth <= innerWidth', `aucun débordement ${period}`);
      }
      const small = await one.page.evaluate(`[...document.querySelectorAll('button, .tabbar a, .rail li a, summary, select, input')].filter((e) => e.checkVisibility() && !e.closest('.periods, .check') && !e.closest('canvas')).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.id || e.textContent).join(' | ')`);
      assert.equal(small, '', 'cibles de 44 px');
      await one.is('[...document.querySelectorAll(".rail li a")].every((a) => document.querySelector(a.hash) && a.textContent.trim())', 'sections reliées');
      if (width === 390) { await one.click('#all-sections'); await one.is('document.querySelector("#rail").checkVisibility()', 'menu ouvert'); if (SHOTS) await shot(one.page, 'menu-390'); await one.click('#all-sections'); }
      if (SHOTS) { await shot(one.page, `admin-${width}`, true); await one.click('#member-list .act', 'Voir'); await one.page.waitFor('document.querySelector("#sheet").open', 'fiche'); await shot(one.page, `membre-${width}`); }
      assert.deepEqual(one.errors, []);
    })),

    t.test('chaque bouton agit', async (t) => {
      const one = await start(t, site);
      const { page, click, type, called, is, until, state, calls } = one;
      const toast = (text) => page.waitFor(`document.querySelector('#toast').textContent.includes(${JSON.stringify(text)})`, `message : ${text}`);
      const submit = () => click('#sheet [type=submit]');
      await enter(page, site, '/admin.html', SEEN, '#code');
      await unlock(one);

      // Journal : filtres, pause, arrivée en direct
      await type('[name=member]', 'neo,x)');
      await until(() => calls.some(({ query }) => query.includes('username.ilike."%neox%"')), 'filtre membre nettoyé');
      await type('#journal-filters [name=type]', 'login');
      await until(() => calls.some(({ query }) => query.includes('event=eq.login')), 'filtre type');
      await type('[name=member]', ''); await type('#journal-filters [name=type]', '');
      await page.waitFor('document.querySelector("#live-state").textContent.includes("En direct")', 'direct ouvert');
      state.feed.unshift({ ...state.feed[0], id: 999, detail: 'arrivée en direct' });
      await page.evaluate('window.fakeInsert()');
      await page.waitFor('document.querySelector("#events").textContent.includes("arrivée en direct")', 'ligne arrivée sans recharger');
      await click('#live'); await is('document.querySelector("#live").getAttribute("aria-pressed") === "false"', 'pause');
      await click('#live');

      // Suspension : motif exigé, message, action
      await click('#member-list .act', 'Suspendre'); await page.waitFor('!!document.querySelector("#motif")', 'fiche de suspension');
      await submit(); await page.waitFor('document.querySelector("#sheet .field-error").textContent === "Choisis un motif."', 'motif exigé');
      assert.equal(called('admin_suspend').length, 0);
      await type('#motif', 'Automatisation abusive');
      await is('document.querySelector("#sheet blockquote").textContent.endsWith("Automatisation abusive")', 'aperçu du message');
      await submit(); await toast('est suspendu');
      assert.equal(called('admin_suspend')[0].p_reason, 'Automatisation abusive');
      await page.waitFor('[...document.querySelectorAll("#member-list .act")].some((b) => b.textContent.startsWith("Réactiver"))', 'membre marqué suspendu');
      await click('#member-list .act', 'Réactiver'); await toast('réactivé');

      // Fiche : historique, rôle, lien de réinitialisation
      await click('#member-list .act', 'Voir'); await page.waitFor('document.querySelector("#sheet").textContent.includes("Historique")', 'fiche');
      await click('#sheet .button', 'Changer le rôle'); await type('#role', 'admin'); await submit(); await toast('maintenant admin');
      assert.equal(called('admin_update_user')[0].p_role, 'admin');
      await click('#member-list .act', 'Voir'); await page.waitFor('document.querySelector("#sheet").textContent.includes("Historique")', 'fiche');
      await click('#sheet .button', 'Envoyer un lien'); await submit(); await toast('Lien envoyé');
      const recover = calls.find(({ path }) => path.endsWith('/auth/v1/recover'));
      assert.deepEqual(Object.keys(JSON.parse(recover.body)), ['email']);
      await page.evaluate('document.querySelector("#sheet").close()');

      // Échos : lot avec une ligne refusée par la base, modification, ajout, validés
      await page.waitFor('document.querySelectorAll("#echo-list li").length === 3', 'échos');
      await click('#echo-all'); await click('#echo-approve'); await toast('2 échos validés');
      assert.deepEqual(called('admin_review_echos')[0], { p_ids: [1, 2, 3], p_statut: 'valide' });
      await page.waitFor('document.querySelector("#echo-list .refused")?.textContent.includes("réponse")', 'refus expliqué sur sa ligne');
      await click('#echo-list .act', 'Modifier'); await type('#echo-texte', 'Texte corrigé'); await submit(); await toast('Texte modifié');
      await click('#echo-list .act', 'Refuser'); await toast('refusé');
      await click('#echo-add'); await type('#echo-texte', 'Une phrase'); await submit(); await toast('Phrase ajoutée');
      await type('[name=statut]', 'valide'); await page.waitFor('[...document.querySelectorAll("#echo-list .act")].some((b) => b.textContent === "Éteindre")', 'validés');
      await click('#echo-list .act', 'Éteindre'); await toast('éteint'); await click('#echo-list .act', 'Montrer à tous'); await toast('visible');

      // Sources : fiche, faux PDF refusé, vrai PDF envoyé, retrait
      await click('#source-add'); await submit(); await page.waitFor('document.querySelector("#sheet .field-error").textContent === "Donne un titre."', 'titre exigé');
      const put = (content) => page.evaluate(`(() => { const d = new DataTransfer(); d.items.add(new File([${JSON.stringify(content)}], 'x.pdf', { type: 'application/pdf' })); document.querySelector('#sheet [type=file]').files = d.files; })()`);
      await type('#sheet [name=title]', 'L’Œuvre au noir'); await put('pas un pdf'); await submit();
      await page.waitFor('document.querySelector("#sheet .field-error").textContent.includes("pas un PDF")', 'faux PDF refusé');
      await put('%PDF-1.7 test'); await submit(); await toast('PDF déposé');
      assert.equal(called('admin_save_source')[0].p_id, 'l-oeuvre-au-noir');
      assert.ok(calls.some(({ method, path }) => method === 'POST' && path.endsWith('/storage/v1/object/sources/l-oeuvre-au-noir.pdf')), 'envoyé dans le bucket privé');
      await click('#source-list .act', 'Retirer le PDF'); await submit(); await toast('PDF retiré');

      // Signalements, alertes, réglages
      await click('#report-list .act', 'Retirer l’image'); await toast('Image retirée');
      await page.waitFor('document.querySelector("#report-list").textContent.includes("Aucune image")', 'file vide');
      await click('#alerts .act', 'Classer sans suite'); await toast('Alerte classée');
      await click('#root-switch'); await toast('éteint pour tout le monde');
      assert.deepEqual(called('admin_set_terminal'), [{ p_on: false }]);
      // Portefeuilles : ouvrir demande une confirmation, couper est immédiat
      const shown = (on) => page.waitFor(`document.querySelector('#wallet-switch').checked === ${on} && !document.querySelector('#wallet-switch').disabled`, `interrupteur ${on ? 'ouvert' : 'coupé'}`);
      await shown(false); await is('document.querySelector("#wallet-hint").textContent.includes("réseau de test") && document.querySelector("#wallet-hint").textContent.includes("3 adresses chez 2 membres")', 'réseau et totaux');
      await click('#wallet-switch'); await is('!document.querySelector("#wallet-switch").checked', 'rien ne bouge avant la confirmation');
      await submit(); await page.waitFor('document.querySelector("#sheet .field-error").textContent.startsWith("Confirme d")', 'refus de la base montré');
      await click('#sheet [name=announced]'); await submit(); await toast('portefeuilles ouvert'); await shown(true);
      await click('#wallet-switch'); await toast('coupé pour tout le monde'); await shown(false);
      assert.deepEqual(called('admin_set_wallet_link'), [{ p_on: true, p_announced: false }, { p_on: true, p_announced: true }, { p_on: false, p_announced: false }]);
      await click('#feed-add'); await type('#sheet [name=name]', 'CERT-FR'); await type('#sheet [name=url]', 'https://www.cert.ssi.gouv.fr/feed/'); await submit(); await toast('ajoutée à la liste');
      await click('#feed-list .act', 'Retirer'); await toast('Flux retiré');
      await click('#device-add'); await page.waitFor('!!document.querySelector("#sheet img.qr")', 'second appareil');
      await type('#sheet #code', '123456'); await click('#sheet form [type=submit]'); await toast('Second appareil');
      await page.waitFor('document.querySelectorAll("#device-list .act").length === 2', 'deux appareils');
      await click('#device-list .act', 'Retirer'); await submit(); await toast('Appareil retiré');

      // Panne : erreur visible, puis « Réessayer »
      state.broken = 'admin_list_users';
      await type('[name=search]', 'lyra'); await page.waitFor('document.querySelector("#membres .state[data-state=error]")?.hidden === false', 'erreur visible');
      state.broken = null;
      await click('#membres .state .act', 'Réessayer'); await page.waitFor('document.querySelector("#membres .state").hidden && document.querySelectorAll("#member-list li").length === 1', 'relu');

      await click('#logout'); await page.waitFor('location.pathname === "/auth.html"', 'déconnexion');
      assert.deepEqual(one.errors, []);
    }),

    t.test('portefeuilles pas encore dans la base : interrupteur éteint et expliqué, le reste marche', async (t) => {
      const one = await start(t, site);
      one.state.wallets = null;
      await enter(one.page, site, '/admin.html', SEEN, '#code');
      await unlock(one);
      await one.page.waitFor('document.querySelector("#wallet-hint").textContent.startsWith("Pas encore installé")', 'expliqué');
      await one.is('document.querySelector("#wallet-switch").disabled && !document.querySelector("#wallet-switch").checked && document.querySelector("#reglages .state, #systeme .state").hidden', 'interrupteur éteint, réglages lisibles');
      assert.deepEqual(one.errors, []);
    }),

    t.test('membre suspendu : lit son motif ; membre actif : lit son historique', async (t) => {
      const one = await start(t, site, { me: member({ status: 'suspended', suspended_reason: 'Automatisation abusive' }) });
      await enter(one.page, site, '/404.html', SEEN, '').catch(() => {});
      await one.page.goto(`${site}/hub.html`);
      await one.page.waitFor('document.querySelector("#guard").textContent.includes("Motif : Automatisation abusive")', 'motif lu');
      one.state.me = member();
      await one.page.goto(`${site}/ma-page.html`);
      await one.page.waitFor('document.querySelectorAll("#history-list li").length === 2', 'historique');
      await one.is('document.querySelector("#history-list").textContent.includes("Action de l’admin sur ton compte : réactivation")', 'action de l’admin visible');
      assert.deepEqual(one.called('ping')[0], { p_page: '/ma-page.html' }, 'présence : le chemin seulement');
      one.state.me = member({ root_terminal: false });
      await one.page.goto(`${site}/hub.html`);
      await one.page.waitFor('!!document.querySelector("#guide .guide-actions")', 'hub');
      await one.is('!document.querySelector(".root-terminal")', 'terminal éteint par l’admin');
      if (SHOTS) { one.state.me = member(); await one.page.goto(`${site}/ma-page.html`); await one.page.waitFor('document.querySelectorAll("#history-list li").length === 2', 'h'); await one.page.evaluate('document.querySelector("#history").scrollIntoView()'); await shot(one.page, 'historique'); }
    }),
  ]);
});

async function shot(page, name, whole = false) {
  mkdirSync(SHOTS, { recursive: true });
  await new Promise((r) => setTimeout(r, 600));
  const { result } = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: whole });
  writeFileSync(`${SHOTS}/${name}.png`, Buffer.from(result.data, 'base64'));
}
