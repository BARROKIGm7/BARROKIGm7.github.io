// Hub et « Ma page » dans un vrai navigateur, avec un Supabase simulé (helpers/backend.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { enter, member, mockBackend } from './helpers/backend.mjs';

const KEYS = { Enter: 13, Escape: 27, Tab: 9 };
async function press(page, key) {
  const event = { key, code: key, windowsVirtualKeyCode: KEYS[key], ...(key === 'Enter' && { text: '\r' }) };
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...event });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
}
const js = JSON.stringify;
const fill = (page, selector, value) => page.evaluate(`(() => { const node = document.querySelector(${js(selector)});
  node.value = ${js(value)}; node.dispatchEvent(new Event('input', { bubbles: true })); })()`);
const click = (page, selector) => page.evaluate(`document.querySelector(${js(selector)}).click()`);
const editing = '!document.querySelector("#edit").hidden && !document.querySelector("#save").disabled';

test('hub et Ma page', { skip: !CHROME && 'Chrome ou Chromium absent', concurrency: true }, async (t) => {
  const site = await startSite(t);
  const quiet = { 'wappity-chemin': 'vu', 'wappity-visite-hub': 'vue', 'wappity-visite-ma-page': 'vue' };

  await Promise.all([
    t.test('hub : ordre avatar, pseudo, badge, pilule ; menu au clavier ; visite une seule fois', async (t) => {
      const page = await openPage(t);
      await mockBackend(page, member({ verified: true, pill: 'blue' }));
      await enter(page, site, '/hub.html', { 'wappity-chemin': 'vu' });

      assert.match(await page.evaluate('document.querySelector(".guide-line").textContent'), /GUIDE : \(1\/4\)/);
      for (let i = 0; i < 4; i += 1) await click(page, '.guide .strong');
      assert.equal(await page.evaluate('!!document.querySelector(".guide-target, .touring")'), false);
      await page.reload();
      await page.waitFor('/Ton prochain pas/.test(document.querySelector(".guide-line")?.textContent)', 'visite déjà vue');

      assert.equal(await page.evaluate(`(() => { const left = (s) => document.querySelector(s).getBoundingClientRect().left;
        const all = ['#avatar', '#username', '#badge', '#pill'].map(left); return all.join() === [...all].sort((a, b) => a - b).join(); })()`), true);
      assert.equal(await page.evaluate('document.querySelector("#badge").textContent + "|" + document.querySelector("#pill").textContent'), 'Compte vérifié|Pilule bleue');
      assert.equal(await page.evaluate('document.querySelector("#next-link").textContent'), 'Choisir mon personnage');

      const open = '!document.querySelector("#identity-menu").hidden && document.querySelector("#identity").getAttribute("aria-expanded") === "true"';
      await page.evaluate('document.querySelector("#identity").focus()');
      await press(page, 'Enter');
      await page.waitFor(`${open} && document.activeElement.textContent === "Éditer mon profil"`, 'menu ouvert au clavier');
      assert.equal(await page.evaluate(`[document.querySelector('#identity'), ...document.querySelectorAll('#identity-menu a, #identity-menu button')]
        .every((node) => node.getBoundingClientRect().height >= 44)`), true);
      await press(page, 'Escape');
      await page.waitFor('document.querySelector("#identity-menu").hidden && document.activeElement.id === "identity"', 'Échap ferme');
      await press(page, 'Enter');
      await page.waitFor(open, 'rouvert');
      await press(page, 'Enter');
      await page.waitFor(`location.pathname === "/ma-page.html" && ${editing}`, 'Ma page en mode édition');
    }),

    t.test('pilule : rien sans pilule connue, fixe en mouvement réduit', async (t) => {
      const page = await openPage(t);
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      const { state } = await mockBackend(page, member());
      await enter(page, site, '/hub.html', quiet);
      const image = () => page.evaluate('document.querySelector("#pill-canvas").toDataURL()');
      const first = await image();
      assert.ok(first.length > 1000, 'pilule dessinée');
      await new Promise((resolve) => setTimeout(resolve, 400));
      assert.equal(await image(), first, 'immobile');
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
      await new Promise((resolve) => setTimeout(resolve, 600));
      assert.notEqual(await image(), first, 'elle tourne');
      state.me.pill = 'inconnue';
      await page.evaluate('window.before = true');
      await page.reload();
      await page.waitFor('!window.before && document.querySelector("#contenu")?.hidden === false && document.querySelector("#username").textContent !== ""', 'rechargé');
      assert.equal(await page.evaluate('document.querySelector("#pill").hidden'), true);
    }),

    t.test('édition : verrouillés, aperçu, texte jamais lu comme du HTML, pseudo pris, sondage', async (t) => {
      const page = await openPage(t);
      const { state, calls } = await mockBackend(page, member());
      await enter(page, site, '/ma-page.html', quiet);
      await click(page, '#create-loot');
      assert.match(await page.evaluate('document.querySelector(".guide-line").textContent'), /niveau 7/);
      await click(page, '#edit-link');
      await page.waitFor(editing, 'édition');
      assert.equal(await page.evaluate('[...document.querySelectorAll(".character")].map((node) => node.querySelector("input").disabled).join()'), 'false,false,false,true,true,true');
      assert.match(await page.evaluate('document.querySelector(".character.locked").textContent'), /Verrouillé : niveau\s1/);
      assert.equal(await page.evaluate('document.querySelector("#edit-listed").checked'), false, 'caché par défaut');
      assert.equal(await page.evaluate('document.querySelector("#edit-platforms [value=discord]").checked'), true, 'réponse actuelle cochée');

      const attack = '<img src=x onerror="window.hacked=1">';
      await click(page, '[name=character][value=vigie]');
      await fill(page, '#edit-bio', attack);
      await fill(page, '#edit-about', 'Ligne 1\nLigne 2');
      assert.equal(await page.evaluate('document.querySelector("#preview-bio").textContent'), attack);
      assert.match(await page.evaluate('document.querySelector("#preview-avatar").src'), /vigie\.svg$/);
      assert.ok(!calls.some(({ path }) => path.endsWith('save_my_profile')), 'rien n’est envoyé avant d’enregistrer');

      await fill(page, '#edit-username', 'deja_pris');
      await click(page, '#save');
      await page.waitFor('document.querySelector("#edit-username-error").textContent === "Ce pseudo est déjà pris ou réservé."', 'pseudo pris');
      await fill(page, '#edit-username', 'Trinite');
      await click(page, '#edit-platforms [value=x]');
      await page.waitFor('!document.querySelector("#save").disabled', 'prêt');
      await click(page, '#save');
      await page.waitFor('document.querySelector("#status").textContent === "Ton profil est enregistré." && document.querySelector("#edit").hidden', 'enregistré');
      assert.deepEqual(JSON.parse(calls.findLast(({ path }) => path.endsWith('save_my_profile')).body),
        { p_username: 'Trinite', p_character: 'vigie', p_bio: attack, p_about: 'Ligne 1\nLigne 2', p_listed: false });
      assert.deepEqual(state.platforms, ['discord', 'x']);
      assert.equal(await page.evaluate('document.querySelector("#username").textContent + "|" + document.querySelector("#bio").textContent'), `Trinite|${attack}`);
      assert.equal(await page.evaluate('!!window.hacked || !!document.querySelector("#bio img")'), false);

      // Champ débloqué à la main dans la console : la base refuse, le message est clair.
      await click(page, '#edit-link');
      await page.waitFor(editing, 'édition');
      await page.evaluate('(() => { const node = document.querySelector("[value=capitaine]"); node.disabled = false; node.click(); })()');
      await click(page, '#save');
      await page.waitFor('document.querySelector("#edit-status").textContent === "Ce personnage se débloque au niveau 5."', 'refus expliqué');
    }),

    t.test('photo : WebP carré de 256 px, sans métadonnées ; faux fichier et panne expliqués ; suppression', async (t) => {
      const page = await openPage(t);
      const { state, calls } = await mockBackend(page, member());
      await enter(page, site, '/ma-page.html#modifier', quiet);
      await page.waitFor(editing, 'édition');
      // Garde une copie de ce qui part vers le stockage.
      await page.evaluate(`(() => { const send = window.fetch; window.fetch = async (url, options) => {
        const file = options?.body instanceof FormData && [...options.body.values()].find((value) => value instanceof Blob);
        if (file) window.sent = [...new Uint8Array(await file.arrayBuffer())]; return send(url, options); }; })()`);
      const choose = (make) => page.evaluate(`(async () => { const parts = await (${make})(); const list = new DataTransfer();
        list.items.add(new File(parts, 'photo.jpg', { type: 'image/jpeg' })); const input = document.querySelector('#image-file');
        input.files = list.files; input.dispatchEvent(new Event('change', { bubbles: true })); })(); 0`);
      // L'avatar ouvre le choix du fichier : à la souris, avec Entrée, et par « Changer la photo ».
      await page.send('Page.enable');
      await page.send('Page.setInterceptFileChooserDialog', { enabled: true });
      let opened = 0;
      page.on('Page.fileChooserOpened', () => { opened += 1; });
      const openedAfter = async (action, label) => { const before = opened; await action(); await new Promise((done) => setTimeout(done, 400)); assert.equal(opened, before + 1, label); };
      await openedAfter(() => click(page, '.photo-choose'), 'clic sur l’avatar');
      await openedAfter(async () => { await page.evaluate('document.querySelector("#image-file").focus()'); await press(page, 'Enter'); }, 'Entrée');
      await openedAfter(() => click(page, '#image-change'), 'Changer la photo');
      assert.equal(await page.evaluate(`(() => { const file = document.querySelector('#image-file'); const box = (s) => document.querySelector(s).getBoundingClientRect();
        return file.labels[0].textContent.trim().startsWith('Choisir une photo') && file.tabIndex === 0 && file.offsetWidth <= 1 && box('.photo-icon').height >= 44 && box('#image-change').height >= 44 && document.querySelector('#image-remove').hidden; })()`), true);

      await choose(`() => ['<svg xmlns="http://www.w3.org/2000/svg"/>']`);
      await page.waitFor('/PNG, JPEG ou WebP/.test(document.querySelector("#image-error").textContent)', 'faux JPEG refusé');
      await choose('() => [new Uint8Array([0xff, 0xd8, 0xff]), new Uint8Array(2 * 1024 * 1024)]');
      await page.waitFor('/2 Mo/.test(document.querySelector("#image-error").textContent)', 'trop lourd');

      // Un vrai JPEG de 600 × 300, avec un bloc Exif contenant une position.
      await choose(`async () => { const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 300;
        const context = canvas.getContext('2d'); context.fillStyle = '#39ff88'; context.fillRect(0, 0, 600, 300);
        const jpeg = new Uint8Array(await (await new Promise((done) => canvas.toBlob(done, 'image/jpeg'))).arrayBuffer());
        const exif = new TextEncoder().encode('Exif\\0\\0GPSLatitude 46.5197'); const size = exif.length + 2;
        return [jpeg.slice(0, 2), new Uint8Array([0xff, 0xe1, size >> 8, size & 255]), exif, jpeg.slice(2)]; }`);
      await page.waitFor('!document.querySelector("#crop").hidden && document.querySelector("#preview-avatar").src.startsWith("data:")', 'recadrage et aperçu');
      // Glisser-déposer : hors du bloc, rien ; dessus, l'image est prise.
      await click(page, '#image-remove');
      const dropOn = (selector) => page.evaluate(`(async () => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 300;
        canvas.getContext('2d').fillRect(0, 0, 300, 300); const blob = await new Promise((done) => canvas.toBlob(done)); const list = new DataTransfer();
        list.items.add(new File([blob], 'a.png', { type: 'image/png' })); const event = new DragEvent('drop', { dataTransfer: list, bubbles: true, cancelable: true });
        document.querySelector('${selector}').dispatchEvent(event); window.stopped = event.defaultPrevented; })(); 0`);
      await dropOn('#edit-bio');
      await page.waitFor('window.stopped === true && document.querySelector("#crop").hidden', 'hors du bloc');
      await dropOn('.photo-choose');
      await page.waitFor('!document.querySelector("#crop").hidden && document.querySelector("#photo-avatar").src.startsWith("data:")', 'image déposée');
      state.failUpload = true;
      await click(page, '#save');
      await page.waitFor('/enregistré, mais pas ta photo/.test(document.querySelector("#edit-status").textContent) && !document.querySelector("#save").disabled', 'panne expliquée');
      state.failUpload = false;
      await click(page, '#save');
      await page.waitFor('document.querySelector("#edit").hidden', 'enregistré');
      assert.match(calls.findLast(({ path }) => path.includes('/storage/')).path, new RegExp(`/avatars/${state.me.id}/avatar\\.webp$`));
      const sent = Buffer.from(JSON.parse(await page.evaluate('JSON.stringify(window.sent)')));
      assert.equal(sent.toString('latin1', 0, 4) + sent.toString('latin1', 8, 12), 'RIFFWEBP');
      assert.ok(!/Exif|EXIF|GPS|XMP/.test(sent.toString('latin1')), 'aucune métadonnée');
      assert.equal(await page.evaluate('(async () => { const b = await createImageBitmap(new Blob([new Uint8Array(window.sent)])); window.dimensions = b.width + "x" + b.height; })(); 0'), 0);
      await page.waitFor('window.dimensions === "256x256"', 'dimensions');

      state.image = sent;
      await page.evaluate('window.before = true');
      await page.goto(`${site}/hub.html`);
      await page.waitFor('location.pathname === "/hub.html" && document.querySelector("#avatar")?.src.startsWith("blob:")', 'photo dans le hub');
      await page.goto(`${site}/ma-page.html#modifier`);
      await page.waitFor(`location.pathname === "/ma-page.html" && ${editing}`, 'édition');
      await click(page, '#image-remove');
      await click(page, '#save');
      await page.waitFor('document.querySelector("#edit").hidden', 'supprimée');
      assert.ok(calls.some(({ method, path }) => method === 'DELETE' && path.endsWith('/avatars')));
      assert.equal(state.me.has_image, false);
    }),

    t.test('photo en JPEG quand le navigateur ne crée pas de WebP ; pseudo changé depuis moins de 30 jours', async (t) => {
      const page = await openPage(t);
      await mockBackend(page, member({ username_next_change: '2027-01-21T10:00:00Z' }));
      await enter(page, site, '/ma-page.html#modifier', quiet);
      await page.waitFor(editing, 'édition');
      assert.equal(await page.evaluate('document.querySelector("#edit-username").readOnly'), true);
      assert.match(await page.evaluate('document.querySelector("#edit-username-hint").textContent'), /possible le 21 janvier 2027/);
      await page.evaluate(`(() => {
        const toBlob = HTMLCanvasElement.prototype.toBlob;   // comme Safari : du PNG à la place du WebP
        HTMLCanvasElement.prototype.toBlob = function (done, type, quality) { toBlob.call(this, done, type === 'image/webp' ? 'image/png' : type, quality); };
        const send = window.fetch; window.fetch = async (url, options) => {
          const file = options?.body instanceof FormData && [...options.body.values()].find((value) => value instanceof Blob);
          if (file) { window.sentType = file.type; window.sent = [...new Uint8Array(await file.arrayBuffer())]; } return send(url, options); };
        const canvas = document.createElement('canvas'); canvas.width = 500; canvas.height = 400;
        canvas.getContext('2d').fillRect(0, 0, 500, 400);
        toBlob.call(canvas, async (blob) => {
          const jpeg = new Uint8Array(await blob.arrayBuffer()); const exif = new TextEncoder().encode('Exif\\0\\0GPSLatitude 46.5197');
          const list = new DataTransfer(); list.items.add(new File([jpeg.slice(0, 2), new Uint8Array([0xff, 0xe1, 0, exif.length + 2]), exif, jpeg.slice(2)], 'a.jpg', { type: 'image/jpeg' }));
          const input = document.querySelector('#image-file'); input.files = list.files; input.dispatchEvent(new Event('change', { bubbles: true }));
        }, 'image/jpeg'); })()`);
      await page.waitFor('!document.querySelector("#crop").hidden', 'recadrage');
      await click(page, '#save');
      await page.waitFor('document.querySelector("#edit").hidden', 'enregistré');
      const sent = Buffer.from(JSON.parse(await page.evaluate('JSON.stringify(window.sent)')));
      assert.equal(await page.evaluate('window.sentType'), 'image/jpeg');
      assert.ok(sent[0] === 0xff && sent[1] === 0xd8 && sent.length <= 256 * 1024, 'un vrai JPEG de 256 Ko au plus');
      assert.ok(!/Exif|GPS/.test(sent.toString('latin1')), 'aucune métadonnée');
      await page.evaluate('createImageBitmap(new Blob([new Uint8Array(window.sent)])).then((b) => { window.dimensions = b.width + "x" + b.height; }); 0');
      await page.waitFor('window.dimensions === "256x256"', 'dimensions');
    }),

    t.test('migration 0006 pas encore lancée : le hub marche, l’édition l’explique', async (t) => {
      const page = await openPage(t);
      const { character, bio, about, listed, verified, has_image, ...before } = member();
      await mockBackend(page, before);
      await enter(page, site, '/hub.html', quiet);
      assert.match(await page.evaluate('document.querySelector("#avatar").src'), /neutre\.svg$/);
      await page.goto(`${site}/ma-page.html#modifier`);
      await page.waitFor('location.pathname === "/ma-page.html" && /attend une mise à jour/.test(document.querySelector("#status")?.textContent)', 'expliqué');
      assert.equal(await page.evaluate('document.querySelector("#edit").hidden'), true);
    }),
  ]);
});
