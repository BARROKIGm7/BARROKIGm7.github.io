// La règle de légèreté, mesurée : chaque page est ouverte à froid, compressée comme sur GitHub Pages.
// Le poids est toujours vérifié. Le temps dépend de la charge de l'ordinateur : il n'est vérifié que si on le
// demande, seul :   TEMPS=1 node --test tests/poids.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CHROME } from './helpers/browser.mjs';
import { startPackedSite, weigh } from './helpers/weigh.mjs';

const LIMITS = JSON.parse(readFileSync(new URL('plafonds.json', import.meta.url), 'utf8'));
const TIMED = Boolean(process.env.TEMPS);
const PAGES = [
  { path: '/404.html', kind: 'texte' }, { path: '/regles.html', kind: 'texte' }, { path: '/confidentialite.html', kind: 'texte' },
  { path: '/index.html', kind: 'entree' }, { path: '/auth.html', kind: 'entree' },
  { path: '/onboarding.html', kind: 'compte', who: 'membre', changes: { policy_version: null, policy_accepted_at: null } },
  { path: '/wake.html', kind: 'compte', who: 'membre', changes: { pill: 'none' } },
  { path: '/hub.html', kind: 'compte', who: 'membre' }, { path: '/ma-page.html', kind: 'compte', who: 'membre' },
  { path: '/pirates.html', kind: 'compte', who: 'membre' }, { path: '/pirate.html', query: '?p=demo_altair', kind: 'compte', who: 'membre' },
  { path: '/admin.html', kind: 'compte', who: 'admin' },
  { path: '/admin-maquette.html', kind: 'maquette' }, { path: '/pirate-maquette.html', kind: 'maquette' },
];

test('aucune page oubliée par la pesée', () => {
  const pages = readdirSync(new URL('..', import.meta.url)).filter((name) => name.endsWith('.html')).map((name) => `/${name}`);
  assert.deepEqual(PAGES.map(({ path }) => path).sort(), pages.sort());
});

test('aucune page ne dépasse son plafond', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const site = await startPackedSite(t);
  const rest = [...PAGES];
  const work = async () => {
    for (let page = rest.shift(); page; page = rest.shift()) {
      const { path, query = '', kind } = page;
      await t.test(path, async (t) => {
        const { first, bytes, files, useful, list } = await weigh(t, site, { ...page, path: path + query });
        const [depart, tout] = [first, bytes].map((n) => Math.round(n / 1024));
        t.diagnostic(`${path} | ${depart} Ko | ${tout} Ko | ${files} fichiers | ${useful} ms`);
        const heavy = `les plus lourds : ${list.slice(0, 4).map((f) => `${f.url} ${Math.round(f.bytes / 1024)} Ko`).join(', ')}`;
        assert.ok(depart <= LIMITS[kind].depart, `${path} : ${depart} Ko au départ, plafond ${LIMITS[kind].depart} Ko ; ${heavy}`);
        assert.ok(tout <= LIMITS[kind].tout, `${path} : ${tout} Ko en tout, plafond ${LIMITS[kind].tout} Ko ; ${heavy}`);
        // Une machine chargée ne peut qu'ajouter du temps : au-delà du plafond, on mesure une seconde fois et on garde le meilleur.
        const best = TIMED && useful > LIMITS[kind].utile ? Math.min(useful, (await weigh(t, site, { ...page, path: path + query })).useful) : useful;
        if (best !== useful) t.diagnostic(`${path} | seconde mesure : ${best} ms`);
        if (TIMED) assert.ok(best <= LIMITS[kind].utile, `${path} : affichage utile en ${best} ms, plafond ${LIMITS[kind].utile} ms`);
      });
    }
  };
  await Promise.all(Array.from({ length: TIMED ? 1 : 3 }, work));
});
