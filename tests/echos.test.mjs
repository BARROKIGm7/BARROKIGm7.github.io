// Réserve des échos : logique pure (node --test), sans réseau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FALLBACK, MIN_CALL_MS, RESERVE_MAX, createEchoFeed } from '../assets/js/echos.js';

const quiet = () => {};
const item = (texte, partie = 'eveil') => ({ texte, partie });

function clock(start = 1_000_000) {
  let time = start;
  return { now: () => time, advance: (ms) => { time += ms; } };
}

test('fusion sans doublon (casse et espaces ignorés)', () => {
  const feed = createEchoFeed({ fetchEchos: async () => [], log: quiet });
  feed.merge([item('Rien ne se perd'), item('La Machine', 'wappity')]);
  feed.merge([item('rien ne se PERD'), item('  La   Machine ', 'wappity'), item('Dormeur', 'personnage')]);
  const keys = feed.reserve.map((e) => e.texte.toLowerCase());
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(feed.reserve.length, 3);
  assert.equal(feed.reserve.at(-1).texte, 'Dormeur');
});

test('les entrées invalides sont ignorées', () => {
  const feed = createEchoFeed({ fetchEchos: async () => [], log: quiet });
  feed.merge([null, { texte: 3, partie: 'eveil' }, item('ok?', 'inconnue'), item('x'), item('y'.repeat(91)), item('Valide')]);
  assert.deepEqual(feed.reserve, [item('Valide')]);
});

test('réserve plafonnée : les plus anciens sortent', () => {
  const feed = createEchoFeed({ fetchEchos: async () => [], log: quiet });
  feed.merge(Array.from({ length: RESERVE_MAX - 10 }, (_, i) => item(`ancien ${i}`)));
  feed.merge(Array.from({ length: 30 }, (_, i) => item(`nouveau ${i}`)));
  assert.equal(feed.reserve.length, RESERVE_MAX);
  assert.equal(feed.reserve[0].texte, 'ancien 20');
  assert.equal(feed.reserve.at(-1).texte, 'nouveau 29');
});

test('au plus un appel par minute', async () => {
  const time = clock();
  let calls = 0;
  const feed = createEchoFeed({ fetchEchos: async () => { calls += 1; return [item(`écho ${calls}`)]; }, now: time.now, log: quiet });
  assert.equal(await feed.refresh(), true);
  assert.equal(await feed.refresh(), false);
  time.advance(MIN_CALL_MS - 1);
  assert.equal(await feed.refresh(), false);
  assert.equal(calls, 1);
  time.advance(1);
  assert.equal(await feed.refresh(), true);
  assert.equal(calls, 2);
});

test('secours utilisé quand l’appel échoue, puis remplacé au tour suivant', async () => {
  const time = clock();
  let fail = true;
  const logs = [];
  const feed = createEchoFeed({
    fetchEchos: async () => { if (fail) throw new Error('réseau'); return [item('Phrase de la base')]; },
    now: time.now, log: (...args) => logs.push(args),
  });
  assert.equal(await feed.refresh(), false);
  assert.deepEqual(feed.reserve, FALLBACK);
  assert.equal(logs.length, 1, 'un seul message console.debug, rien à l’écran');
  fail = false;
  time.advance(MIN_CALL_MS);
  assert.equal(await feed.refresh(), true);
  assert.equal(feed.reserve.at(-1).texte, 'Phrase de la base');
});

test('secours aussi quand la base ne rend rien, mais jamais par-dessus une réserve remplie', async () => {
  const time = clock();
  let answer = [];
  const feed = createEchoFeed({
    fetchEchos: async () => { if (answer === 'panne') throw new Error('x'); return answer; },
    now: time.now, log: quiet,
  });
  await feed.refresh();
  assert.equal(feed.reserve.length, FALLBACK.length);
  answer = [item('A'), item('B')];
  time.advance(MIN_CALL_MS);
  await feed.refresh();
  const before = feed.reserve.length;
  answer = 'panne';
  time.advance(MIN_CALL_MS);
  await feed.refresh();
  assert.equal(feed.reserve.length, before);
});

test('le secours reprend nos mots de 0004', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0004_echos.sql', import.meta.url), 'utf8');
  for (const { texte } of FALLBACK) assert.ok(sql.includes(`('${texte.replaceAll("'", "''")}', 'wappity', true)`), texte);
});

test('mention du livre : gardée si elle est propre, absente sinon', () => {
  const feed = createEchoFeed({ fetchEchos: async () => [] });
  feed.merge([{ ...item('Une idée'), mention: '  inspiré de  Livre, Auteur ' }, { ...item('Sans mention'), mention: null }, { ...item('Trop longue'), mention: 'm'.repeat(121) }]);
  assert.deepEqual(feed.reserve, [{ ...item('Une idée'), mention: 'inspiré de Livre, Auteur' }, item('Sans mention'), item('Trop longue')]);
});
