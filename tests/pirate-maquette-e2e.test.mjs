// Maquette de l'espace pirate : données inventées, aucune connexion possible, tout au clavier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHROME, openPage, startSite } from './helpers/browser.mjs';
import { ago, chain, change, compact, find, firstBroken, gap, look, match, mayPass, shortId } from '../assets/js/pirate-maquette/lib.js';
import { mentions, pieces, sharedRun, size, topicKey, topics, trending } from '../assets/js/pirate-maquette/texte.js';
import { isQuiet } from '../assets/js/pirate-maquette/sons.js';
import { KINDS, cleanName, inspect } from '../assets/js/pirate-maquette/fichiers.js';
import { BUTINS, LEVELS, ROOT, SOUNDS, TITLES, cote, stepOf } from '../assets/js/pirate-maquette/data.js';

const SCREENS = ['accueil', 'equipage', 'explorer', 'coffre', 'pirate', 'butin', 'publier', 'mes-butins', 'accord', 'mes-donnees', 'quiz', 'notifications', 'fichiers', 'sons', 'root', 'evolution', 'code-pirate', 'regles-pirate', 'missions', 'amis', 'discussion', 'observatoire', 'salons', 'personnage', 'globe', 'mon-hub', 'publications', 'gestion'];
const clean = (text) => text.replace(/[\u202f\u00a0]/g, ' ');

test('nombres, variation et temps', () => {
  assert.equal(clean(compact(1284)), '1 284');
  assert.equal(clean(compact(81_500_000)), '81,5 M');
  assert.deepEqual([change(2.6), change(-1.4), change(0)].map(({ way, text }) => [way, text]), [['up', '▲ +2,6 %'], ['down', '▼ −1,4 %'], ['flat', '= 0 %']]);
  assert.deepEqual([0, 25, 140, 2900].map(ago), ['maintenant', 'il y a 25 min', 'il y a 2 h', 'il y a 2 j']);
  assert.deepEqual(BUTINS.map((b) => cote(b)), BUTINS.map((b) => cote(b)), 'cote sans hasard');
});

test('niveaux : un contenu qui manque ne bloque pas, une panne n’ouvre aucun niveau', () => {
  const content = { enigmes: 20, galaxies: 3, missions: 3, decodages: 1 };
  const member = { xp: 12000, days: 400, sanctioned: false, proofs: {}, enigmes: 0, galaxies: 0, missions: 0, decodages: 0 };
  const full = { ...content };
  const five = { xp: 1200, days: 30, enigmes: 20 };
  assert.equal(mayPass(five, { ...member, enigmes: 8 }, { ...full, enigmes: 8 }).ok, true, 'tout ce qui est publié suffit');
  assert.equal(mayPass(five, { ...member, enigmes: 8 }, full).ok, false);
  assert.equal(mayPass(five, member, { ...full, enigmes: 0 }).ok, true, 'rien de publié : condition remplie');
  // Panne : comptage absent, vide ou faux. Aucun niveau qui compte un contenu ne s'ouvre.
  for (const broken of [null, undefined, {}, { ...full, enigmes: null }, { ...full, enigmes: NaN }, { ...full, enigmes: -1 }]) assert.equal(mayPass(five, member, broken).ok, false, JSON.stringify(broken));
  for (const kind of Object.keys(content)) assert.equal(mayPass({ xp: 0, days: 0, [kind]: content[kind] }, { ...member, ...content }, null).ok, false, kind);
  // Jamais adaptées : XP, ancienneté, bonne conduite, compte confirmé, validation d'Eykem, épreuve finale. Même sans aucun contenu.
  const none = { enigmes: 0, galaxies: 0, missions: 0, decodages: 0 };
  assert.deepEqual(mayPass({ xp: 1200, days: 30 }, { xp: 0, days: 0 }, none).reasons, ['xp', 'ancienneté', 'bonne conduite']);
  for (const proof of ['compte confirmé', 'validation d’Eykem', 'épreuve finale']) assert.deepEqual(mayPass({ xp: 0, days: 0, proofs: [proof] }, member, none).reasons, [proof]);
});

test('fichiers : les octets décident, pas le nom', () => {
  const bytes = (text) => new TextEncoder().encode(text);
  const png = new Uint8Array([0x89, 80, 78, 71, 13, 10, 26, 10, 0, 0]);
  assert.equal(inspect('photo.png', png).kind, 'image');
  assert.equal(inspect('notes.txt', bytes('Vérifie la source.')).kind, 'texte');
  assert.equal(inspect('outil.py', bytes('print(1)')).kind, 'code');
  assert.equal(inspect('film.webm', new Uint8Array([0x1a, 0x45, 0xdf, 0xa3])).kind, 'audio', 'la piste reste à lire en P2');
  for (const [name, data] of [['photo.png', bytes('<svg onload="x()">')], ['photo.png', bytes('MZ')], ['notes.txt', bytes('  <!DOCTYPE html>')], ['notes.txt', bytes('<svg>')], ['a.txt', bytes('#!/bin/sh')], ['a.csv', new Uint8Array([65, 0, 66])], ['a.txt', new Uint8Array([0xff, 0xfe])], ['photo.png', bytes('%PDF-1.7')]]) assert.match(inspect(name, data).error, /contenu est différent/, name);
  for (const name of ['a.exe', 'a.sh', 'a.zip', 'a.docm', 'a.svg', 'a.html', 'a.png.exe']) assert.ok(inspect(name, png).error, name);
  assert.match(inspect('a.inconnu', png).error, /pas dans la liste/);
  assert.match(inspect('long.txt', new Uint8Array(KINDS.texte.max + 1).fill(65)).error, /trop lourd/);
  assert.equal(cleanName('../Été à la mer (1).PNG'), 'Ete-a-la-mer-1.png');
  assert.ok(cleanName(`${'a'.repeat(300)}.txt`).length <= 80);
});

test('ROOT suit les niveaux 0 à 12, sept épreuves par étape, exigences qui montent', () => {
  assert.equal(TITLES.length, 13);
  assert.deepEqual(TITLES.map((_, n) => stepOf(n)), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6]);
  assert.ok(ROOT.slice(0, 6).every(({ trials }) => trials.length === 7));
  assert.equal(ROOT[6].text, null, 'le texte de Sland reste caché');
  for (let n = 1; n < 13; n += 1) {
    assert.ok(LEVELS[n].xp > LEVELS[n - 1].xp && LEVELS[n].days >= LEVELS[n - 1].days, `niveau ${n}`);
    assert.ok(LEVELS[n].days === 0 || LEVELS[n].xp / 60 <= LEVELS[n].days, `niveau ${n} : atteignable avec 60 XP par jour`);
  }
});

test('recherche tolérante aux fautes et aux accents', () => {
  assert.equal(match('meteo', 'Météo'), 0);
  assert.equal(match('lira', 'demo_lyra'), 2);
  assert.equal(match('boussolle', 'Boussole du Néant'), 2);
  assert.equal(match('l', 'demo_lyra'), -1);
  assert.equal(match('zzzz', 'demo_lyra'), -1);
  assert.deepEqual(find('sextan', ['Clé', 'Sextant fantôme'], (x) => x), ['Sextant fantôme']);
});

test('registre : une entrée réécrite se voit, même si le tricheur refait son empreinte', async () => {
  const list = await chain([1, 2, 3].map((i) => ({ date: `2027-01-0${i}`, action: 'création', butin: `b${i}`, from: null, to: 'c1' })));
  assert.equal(await firstBroken(list), 0);
  assert.equal(await firstBroken(list.map((x, i) => (i === 1 ? { ...x, to: 'c9' } : x))), 2);
  const [redone] = await chain([{ date: 'x', action: 'création', butin: 'b1', from: null, to: 'c9' }]);
  assert.equal(await firstBroken([redone, ...list.slice(1)]), 2, 'la suite ne colle plus');
  assert.match(shortId(list[0].print), /^#[0-9A-F]{6}$/);
});

test('empreinte visuelle : stable si l’image est éclaircie ou agrandie, différente sinon', () => {
  const draw = (size, light) => { const p = new Uint8ClampedArray(size * size * 4); for (let i = 0; i < size * size; i += 1) { const [x, y] = [Math.floor(((i % size) / size) * 9), Math.floor((Math.floor(i / size) / size) * 8)]; p.fill(((x * 53 + y * 31) % 97) * 2 + light, i * 4, i * 4 + 4); } return p; };
  const base = look(draw(144, 0), 144, 144);
  assert.match(base, /^[0-9a-f]{16}$/);
  assert.ok(gap(base, look(draw(144, 20), 144, 144)) <= 2, 'éclaircie');
  assert.ok(gap(base, look(draw(288, 0), 288, 288)) <= 2, 'agrandie');
  assert.ok(gap(base, look(draw(144, 0).reverse(), 144, 144)) > 10, 'retournée : une autre image pour cette empreinte');
});

test('publications : un sujet n’a qu’une forme, une mention ne prend pas un email, cinq mots recopiés se voient', () => {
  assert.deepEqual(topics('#Éveil #eveil #E\u0301VEIL #WAPPπY #wappity #cœur'), ['eveil', 'wappity', 'coeur']);
  assert.deepEqual(['#12', '#a', `#${'a'.repeat(31)}`, '#été-bleu', '#<b>'].map(topicKey), ['', '', '', '', '']);
  assert.deepEqual(topics('a#non https://exemple.org/#ancre'), []);
  assert.deepEqual(mentions('Merci @Demo_Lyra. écris à a@demo_nova ou @x'), ['demo_lyra']);
  assert.equal(pieces('Oui @demo_lyra. #Éveil !').map((x) => x.text).join(''), 'Oui @demo_lyra. #Éveil !', 'aucun signe perdu');
  assert.equal(size('✨é'), 2);
  const book = 'La lanterne du veilleur éclaire seulement le pas suivant.';
  assert.equal(sharedRun('Il dit : « LA LANTERNE, du veilleur eclaire »', book), 'la lanterne du veilleur eclaire');
  assert.equal(sharedRun('La lanterne du veilleur, puis la nuit', book), null, 'quatre mots');
  const post = (who, text, more) => ({ who, text, scope: 'tous', ...more });
  const people = { a: { days: 30 }, b: { days: 30 }, neuf: { days: 2 }, bot: { days: 99, robot: true }, puni: { days: 99, sanctioned: true } };
  const count = (list, options) => trending(list, (id) => people[id], options);
  assert.deepEqual(count([post('a', '#vrai'), post('a', '#vrai'), post('neuf', '#vrai'), post('bot', '#vrai'), post('puni', '#vrai'), post('b', '#vrai', { scope: 'amis' })]), [], 'un seul membre compte');
  assert.deepEqual(count([post('a', '#vrai'), post('b', '#Vrai')]), [{ key: 'vrai', members: 2 }]);
  assert.deepEqual(count([post('a', '#vrai'), post('b', '#vrai')], { hidden: ['vrai'] }), []);
});

test('sons courts, avec un équivalent visible ; heures calmes à cheval sur minuit', () => {
  for (const { id, ms, sees } of SOUNDS) { assert.ok(ms <= 200 || ['etape', 'niveau'].includes(id), id); assert.ok(sees.length > 5, id); }
  assert.deepEqual(['21:59', '22:00', '03:00', '07:00'].map((now) => isQuiet(now, '22:00', '07:00')), [false, true, true, false]);
  assert.deepEqual(['11:00', '13:00', '14:00'].map((now) => isQuiet(now, '12:00', '14:00')), [false, true, false]);
});

test('page fermée au réseau, non indexée, sans marque ni prix', () => {
  const page = readFileSync(new URL('../pirate-maquette.html', import.meta.url), 'utf8');
  assert.match(page, /connect-src 'none'/);
  assert.match(page, /noindex/);
});

test('la maquette dans le navigateur', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startSite(t);
  // Deux largeurs à la fois : quatre navigateurs de plus fausseraient les tests qui mesurent des durées.
  for (const pair of [[320, 1280], [390, 768]]) await Promise.all(pair.map((width) => t.test(`${width} px`, async (t) => {
      const page = await openPage(t);
      const errors = [];
      const outside = [];
      page.on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description));
      page.on('Network.requestWillBeSent', ({ request }) => { if (!request.url.startsWith(site) && !/^(data|blob):/.test(request.url)) outside.push(request.url); });
      await page.send('Runtime.enable');
      await page.send('Network.enable');
      await page.send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 700 });
      if (width === 390) await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await page.goto(`${site}/pirate-maquette.html`);
      await page.waitFor('document.body.dataset.ready === "oui"', 'maquette prête');
      const is = async (expression, label) => assert.equal(await page.evaluate(expression), true, label);
      const key = async (name, code = name, modifiers = 0) => { for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: name, code, modifiers, windowsVirtualKeyCode: { Enter: 13, Escape: 27, ArrowDown: 40, ArrowRight: 39 }[name] ?? name.toUpperCase().charCodeAt(0), ...(type === 'keyDown' && name === 'Enter' ? { text: '\r' } : {}) }); };

      for (const id of SCREENS) {
        await page.evaluate(`location.hash = '${id}'`);
        await page.waitFor(`!document.getElementById('${id}').hidden && document.getElementById('titre-${id}') !== null`, id);
        const tabs = await page.evaluate(`document.querySelectorAll('#${id} [role=tab]').length`);
        for (let i = 0; i < Math.max(1, tabs); i += 1) {
          if (tabs) await page.evaluate(`document.querySelectorAll('#${id} [role=tab]')[${i}].click()`);
          assert.equal(await page.evaluate(`Math.max(innerWidth, document.documentElement.scrollWidth) <= ${width}`), true, `${id} ${i} : débordement`);
          assert.equal(await page.evaluate(`[...document.querySelectorAll('.px-screen:not([hidden]) :is(button, select, a.button, summary, a.px-row, input[type=text], textarea), .px-bar a, .px-bar button, .px-banner button')].filter((e) => e.checkVisibility() && (e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5)).map((e) => e.textContent + e.className).join('|')`), '', `${id} ${i} : cibles de 44 px`);
          assert.equal(await page.evaluate(`[...document.querySelectorAll('.px-screen:not([hidden]) :is(button, a)')].filter((e) => !(e.textContent.trim() || e.getAttribute('aria-label') || e.querySelector('img[alt]:not([alt=""])'))).length`), 0, `${id} ${i} : tout a un nom`);
          await is(`document.querySelector('#${id}').textContent.includes('DÉMO') || '${id}' === 'publier'`, `${id} ${i} : marqué DÉMO`);
          assert.equal(await page.evaluate(`document.querySelector('#${id}').innerText.match(/\\$|€|\\bETH\\b/)`), null, `${id} ${i} : jamais de prix`);
        }
      }
      // Recherche : Ctrl+K, faute de frappe, flèche, Entrée, puis « / » et Échap qui rend le focus.
      await page.evaluate(`location.hash = 'accueil'`);
      await page.waitFor(`!document.getElementById('accueil').hidden`, 'accueil');
      await key('k', 'KeyK', 2);
      await is(`document.querySelector('#dialog').open && document.activeElement.type === 'search'`, 'Ctrl+K');
      await page.send('Input.insertText', { text: 'altaire' });
      await is(`document.querySelector('#dialog .px-row').textContent.includes('demo_altair')`, 'faute de frappe');
      await key('ArrowDown');
      await is(`document.activeElement.matches('#dialog a.px-row')`, 'flèche');
      await key('Enter');
      await page.waitFor(`location.hash === '#pirate' && document.querySelector('#pirate').textContent.includes('demo_altair') && !document.querySelector('#dialog').open`, 'Entrée ouvre');
      await page.evaluate(`document.querySelector('#open-search').focus()`);
      await key('/', 'Slash');
      await is(`document.querySelector('#dialog').open`, 'barre oblique');
      await key('Escape');
      await is(`!document.querySelector('#dialog').open && document.activeElement.id === 'open-search'`, 'Échap rend le focus');

      // Registre : intact, puis triche détectée.
      await page.evaluate(`location.hash = 'butin'`);
      await page.waitFor(`!document.getElementById('butin').hidden`, 'butin');
      const press = (text) => page.evaluate(`[...document.querySelectorAll('.px-screen:not([hidden]) button, #dialog button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)} && b.checkVisibility()).click()`);
      await press('Vérifier la chaîne');
      await page.waitFor(`/chaîne est intacte/.test(document.querySelector('#butin').textContent)`, 'intacte');
      await press('Simuler une triche');
      await page.waitFor(`/Chaîne cassée/.test(document.querySelector('#butin').textContent)`, 'triche vue');

      // Dépôt : refusé sans le droit, copie refusée, case des droits exigée, puis visible dans « Mes butins ».
      await page.evaluate(`location.hash = 'publier'`);
      await page.waitFor(`document.querySelector('#publier [aria-disabled=true]') !== null`, 'grisé sans le droit');
      await press('avec le droit de créer');
      await press('Essayer un doublon');
      await page.waitFor(`/déjà au registre/.test(document.querySelector('#publier [role=alert]').textContent)`, 'copie refusée');
      await press('Image d’exemple');
      await page.waitFor(`/#[0-9A-F]{6} · identifiant court/.test(document.querySelector('#publier').textContent)`, 'empreinte');
      await page.evaluate(`(() => { document.querySelector('#butin-nom').value = 'Essai'; })()`);
      await press('Envoyer à la validation (démo)');
      await is(`/tu en as les droits/.test(document.querySelector('#publier [role=alert]').textContent)`, 'droits exigés');
      await page.evaluate(`document.querySelector('#butin-droits').click()`);
      await press('Envoyer à la validation (démo)');
      await page.waitFor(`/Essai.*En attente/.test(document.querySelector('#mes-butins').textContent)`, 'en attente dans Mes butins');
      await is(`/Motif : Image prise/.test(document.querySelector('#mes-butins').textContent)`, 'motif du refus visible');

      // Quiz : une réponse cachée ne compte jamais ; seuls les membres d'accord et non bloqués apparaissent.
      await page.evaluate(`location.hash = 'root'`);
      await page.waitFor(`!document.getElementById('root').hidden`, 'hub');
      await is(`!document.querySelector('#correspondances')`, 'pas de section sans réponse');
      await page.evaluate(`location.hash = 'quiz'`);
      await page.waitFor(`!document.getElementById('quiz').hidden`, 'quiz');
      const answer = (id, value, who) => page.evaluate(`(() => { document.querySelectorAll('#quiz input[name=${id}]')[${value}].click(); const s = document.querySelector('#qui-${id}'); s.value = '${who}'; s.dispatchEvent(new Event('change')); })()`);
      await is(`document.querySelector('#qui-age').value === 'personne'`, 'caché par défaut');
      for (const [id, value, who] of [['age', 1, 'personne'], ['ville', 0, 'tous'], ['langue', 0, 'tous'], ['rythme', 1, 'tous']]) await answer(id, value, who);
      await page.evaluate(`document.querySelectorAll('#quiz [role=tab]')[2].click(); document.querySelector('#quiz input[type=checkbox]').click(); location.hash = 'root'`);
      await page.waitFor(`!!document.querySelector('#correspondances')`, 'section présente');
      const matched = await page.evaluate(`document.querySelector('[aria-labelledby=correspondances]').textContent`);
      assert.match(matched, /demo_lyra.*même ville, même langue, même rythme.*100 %/);
      assert.doesNotMatch(matched, /demo_nova|demo_cassio|âge|Ouagadougou/, 'ni refus, ni bloqué, ni réponse cachée');
      await press('Me retirer des comparaisons');
      await is(`!document.querySelector('[aria-labelledby=correspondances]').textContent.includes('demo_lyra')`, 'retiré');

      // Cloche et sons : coupés au départ, tout marquer comme lu, l'interrupteur se voit.
      await is(`document.querySelector('#sound').getAttribute('aria-pressed') === 'false'`, 'sons coupés au départ');
      await page.evaluate(`location.hash = 'notifications'`);
      await page.waitFor(`!document.getElementById('notifications').hidden`, 'cloche');
      await press('Simuler une arrivée');
      await is(`/4 messages de demo_lyra/.test(document.querySelector('#notifications').textContent)`, 'fil regroupé');
      await press('Tout marquer comme lu');
      await is(`document.querySelector('#bell').getAttribute('aria-label') === 'Notifications : 0 non lue'`, 'tout lu');

      // Fichiers : un SVG renommé est refusé, un texte passe ; joindre dans la discussion ; retrait motivé.
      const choose = (sel, name, body) => page.evaluate(`(() => { const d = new DataTransfer(); d.items.add(new File([${JSON.stringify(body)}], '${name}')); const i = document.querySelector('${sel}'); i.files = d.files; i.dispatchEvent(new Event('change')); })()`);
      await page.evaluate(`location.hash = 'fichiers'`);
      await page.waitFor(`!document.getElementById('fichiers').hidden`, 'fichiers');
      await choose('#fichier', 'photo.png', '<svg onload="window.pwned=1"></svg>');
      await page.waitFor(`/Refusé : .*contenu est différent/.test(document.querySelector('#fichiers [role=alert]').textContent)`, 'SVG renommé refusé');
      await choose('#fichier', 'note été.txt', '<b>bonjour</b>');
      await page.waitFor(`!!document.querySelector('#fichier-alt')`, 'texte accepté');
      await press('Ajouter');
      await is(`document.querySelector('#fichiers article').textContent.includes('note-ete.txt') && document.querySelector('#fichiers article code').textContent === '<b>bonjour</b>' && !window.pwned`, 'affiché en texte');
      await page.evaluate(`location.hash = 'discussion'`);
      await page.waitFor(`!document.getElementById('discussion').hidden`, 'discussion');
      await press('Joindre un fichier');
      await choose('#piece', 'liste.csv', 'a,b\n1,2');
      await page.waitFor(`!!document.querySelector('#piece-alt')`, 'csv accepté');
      await page.evaluate(`document.querySelector('#dialog .px-field .button.primary').click()`);
      await is(`!document.querySelector('#dialog').open && [...document.querySelectorAll('#discussion article')].at(-1).textContent.includes('liste.csv')`, 'joint');

      // Accord : rien sans la case.
      await page.evaluate(`location.hash = 'accord'`);
      await page.waitFor(`!document.getElementById('accord').hidden`, 'accord');
      await press('Accepter et continuer');
      await is(`location.hash === '#accord' && document.activeElement.id === 'accord' && /Coche la case/.test(document.querySelector('#accord [role=alert]').textContent)`, 'accord exigé');

      // Discipline : motif obligatoire, décision au journal.
      await page.evaluate(`location.hash = 'observatoire'`);
      await page.waitFor(`!document.getElementById('observatoire').hidden`, 'observatoire');
      await press('Avertir');
      await page.evaluate(`document.querySelector('#dialog .button.primary').click()`);
      await is(`document.querySelector('#dialog').open && document.activeElement.id === 'motif'`, 'motif exigé');
      await page.evaluate(`(() => { document.querySelector('#motif').value = 'Essai de motif'; document.querySelector('#dialog .button.primary').click(); document.querySelectorAll('#observatoire [role=tab]')[4].click(); })()`);
      await is(`document.querySelector('#observatoire').textContent.includes('avertir · demo_cassio · « Essai de motif »')`, 'journalisé');

      // Salons : rien avant d'avoir rejoint, un message part, un bloqué disparaît, une sanction met en lecture seule.
      const go = async (id) => { await page.evaluate(`location.hash = '${id}'`); await page.waitFor(`!!document.getElementById('titre-${id}')`, id); };
      const room = (name) => page.evaluate(`[...document.querySelectorAll('.sl-room')].find((b) => b.textContent.includes('${name}')).click()`);
      await go('salons');
      await room('Symboles');
      await is(`!document.querySelector('.sl-line') && !document.querySelector('.sl-main textarea')`, 'salon non rejoint : ni message, ni saisie');
      await room('La grande place');
      await is(`document.querySelector('.sl-lines').textContent.includes('retiré par la modération')`, 'trace de modération');
      await page.evaluate(`(() => { const f = document.querySelector('.sl-main textarea'); f.value = '<b>essai</b>'; f.dispatchEvent(new Event('input')); })()`);
      await room('Défense');
      await room('La grande place');
      await is(`document.querySelector('.sl-main textarea').value === '<b>essai</b>'`, 'brouillon gardé');
      await page.evaluate(`document.querySelector('.sl-main form').requestSubmit()`);
      await is(`[...document.querySelectorAll('.sl-line')].at(-1).textContent.includes('<b>essai</b>')`, 'envoyé, affiché en texte');
      await page.evaluate(`document.querySelector('[aria-label^="Options du message de demo_nova"]').click()`);
      await press('Bloquer demo_nova');
      await is(`!document.querySelector('.sl-main').textContent.includes('date de la photo du phare ?2') && !document.querySelector('[aria-label^="Options du message de demo_nova"]') && !document.querySelector('.sl-side').textContent.includes('demo_nova')`, 'bloqué invisible');
      await page.evaluate(`document.querySelector('#salons > .px-box input[type=checkbox]').click()`);
      await is(`!document.querySelector('.sl-main textarea') && /Motif/.test(document.querySelector('.sl-main').textContent)`, 'sanction : lecture seule, motif visible');

      // Publications : mention limitée, sujet interdit, source protégée en attente, suppression qui atteint les citations.
      await go('publications');
      const write = (text) => page.evaluate(`(() => { const f = document.querySelector('#ecrire-fil'); f.focus(); f.value = ${JSON.stringify(text)}; f.setSelectionRange(f.value.length, f.value.length); f.dispatchEvent(new Event('input')); })()`);
      const names = () => page.evaluate(`[...document.querySelectorAll('.pb-names:not([hidden]) button')].map((b) => b.textContent).join()`);
      await write('Merci @demo_');
      assert.equal(await names(), 'demo_lyra,demo_altair,demo_nova,demo_rigel', 'ni refus, ni bloqueur dans la liste');
      const hint = async (name) => { await write(`Merci @${name} !`); return page.evaluate(`document.querySelector('.pb-notes').textContent`); };
      assert.equal(await hint('demo_mira'), await hint('demo_nexiste'), 'bloqueur et inconnu : même réponse');
      await write('Merci @demo_ly');
      await key('ArrowDown'); await key('Enter');
      await is(`document.querySelector('#ecrire-fil').value === 'Merci @demo_lyra ' && document.activeElement.id === 'ecrire-fil'`, 'mention au clavier');
      await go('salons'); await go('publications');
      await is(`document.querySelector('#ecrire-fil').value === 'Merci @demo_lyra '`, 'brouillon gardé');
      await write('Achetez #Promo'); await press('Voir l’aperçu');
      await is(`!document.querySelector('#dialog').open && /interdit. Motif/.test(document.querySelector('#publications [role=alert]').textContent)`, 'sujet interdit refusé');
      await write('La lanterne du veilleur éclaire tout'); await press('Voir l’aperçu'); await press('Envoyer à la relecture');
      await is(`/En attente/.test(document.querySelector('#publications .px-feed article').textContent)`, 'relecture');
      await write('<b>essai</b> #Éveil'); await press('Voir l’aperçu'); await press('Publier');
      await is(`document.querySelector('#publications .px-feed .pb-text').textContent === '<b>essai</b> #Éveil' && !document.querySelector('#publications .pb-text > b')`, 'publié en texte');
      await page.evaluate(`document.querySelector('.pb-topic').click()`);
      await is(`document.querySelector('.pb-subject').textContent === '#eveil' && document.querySelector('#publications .px-feed').children.length === 3`, 'une page pour les deux écritures');
      await page.evaluate(`(() => { document.querySelectorAll('#publications [role=tab]')[0].click(); document.querySelector('[aria-label^="Options de la publication de Toi"]').click(); })()`);
      await press('Supprimer');
      await is(`document.querySelector('#publications .px-feed article').textContent === 'Publication retirée par son auteur.'`, 'trace de suppression');

      // Carte : coupée au départ, aucun pays allumé, invisible en un geste.
      await go('globe');
      await is(`!document.querySelector('.gl-map .on') && !document.querySelector('.gl-zones')`, 'coupée au départ');
      await press('Activer la carte');
      await is(`document.querySelectorAll('.gl-map .on').length === 2`, 'deux pays');
      await press('Devenir invisible');
      await is(`!document.querySelector('.gl-map .on') && !document.querySelector('.gl-zones')`, 'invisible');

      // Mon hub : une carte en panne ne bloque pas les autres.
      await go('mon-hub');
      await page.waitFor(`!document.querySelector('#mon-hub [aria-busy=true]')`, 'cartes chargées');
      await is(`document.querySelectorAll('#mon-hub .px-error').length === 1 && document.querySelector('[data-card=echos]').textContent.includes('Vérifie la source')`, 'panne isolée');

      // Gestion : motif exigé, phrase à recopier, message privé fermé tant qu'on ne l'ouvre pas.
      await go('gestion');
      await page.evaluate(`document.querySelectorAll('#gestion [role=tab]')[1].click()`);
      await is(`!document.querySelector('#gestion').textContent.includes('Laisse-moi tranquille')`, 'message signalé fermé');
      await press('Lire le message signalé et son contexte');
      await page.evaluate(`document.querySelectorAll('#gestion [role=tab]')[6].click()`);
      await is(`document.querySelector('#gestion').textContent.includes('message signalé lu')`, 'lecture journalisée');
      await page.evaluate(`document.querySelectorAll('#gestion [role=tab]')[2].click()`);
      await press('Baisser d’un niveau');
      await page.evaluate(`(() => { document.querySelector('#geste-motif').value = 'Triche prouvée'; document.querySelector('#dialog .button.danger').click(); })()`);
      await is(`document.querySelector('#dialog').open && document.activeElement.id === 'geste-phrase'`, 'phrase exigée');
      assert.deepEqual(errors, []);
      assert.deepEqual(outside, []);
    })));
});
