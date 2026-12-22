// Sondage des plateformes (assets/js/lib/survey.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { keepAnswer, sendAnswer } from '../assets/js/lib/survey.js';

function setup(result) {
  const data = new Map();
  const sent = [];
  return {
    sent,
    storage: { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: (key) => data.delete(key) },
    supabase: { rpc: async (name, args) => { sent.push([name, args]); return result(); } },
    waiting: () => data.size,
  };
}

test('réponse envoyée une seule fois', async () => {
  const { storage, supabase, sent, waiting } = setup(() => ({ error: null }));
  keepAnswer(storage, 'moi', ['discord', 'snapchat']);
  await sendAnswer(storage, supabase, 'moi');
  await sendAnswer(storage, supabase, 'moi');
  assert.deepEqual(sent, [['save_platforms', { p_platforms: ['discord', 'snapchat'] }]]);
  assert.equal(waiting(), 0);
});

test('panne ou base pas à jour : la réponse attend, l’entrée n’est pas bloquée', async () => {
  for (const result of [() => ({ error: { code: 'PGRST202' } }), () => { throw new Error('réseau'); }]) {
    const { storage, supabase, waiting } = setup(result);
    keepAnswer(storage, 'moi', ['instagram']);
    await sendAnswer(storage, supabase, 'moi');
    assert.equal(waiting(), 1);
  }
});

test('jamais envoyée avec un autre compte ; rien de coché : rien d’envoyé', async () => {
  const { storage, supabase, sent, waiting } = setup(() => ({ error: null }));
  keepAnswer(storage, 'moi', []);
  assert.equal(waiting(), 0);
  keepAnswer(storage, 'moi', ['discord']);
  await sendAnswer(storage, supabase, 'un autre');
  assert.equal(sent.length, 0);
});

test('mêmes plateformes dans les formulaires et dans la base, aucune cochée d’avance', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const allowed = read('supabase/migrations/0005_sondage.sql').match(/check \(platform in \(([^)]+)\)/)[1].match(/\w+/g);
  for (const page of ['auth.html', 'onboarding.html']) {
    const boxes = read(page).match(/<input name="platforms"[^>]*>/g);
    assert.deepEqual(boxes.map((box) => box.match(/value="(\w+)"/)[1]), allowed, page);
    assert.ok(boxes.every((box) => !/checked|required/.test(box)), page);
  }
});
