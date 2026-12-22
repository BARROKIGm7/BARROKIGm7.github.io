// Sondage des plateformes (assets/js/lib/survey.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NONE, PLATFORMS, exclusive, saveSurvey, surveyError } from '../assets/js/lib/survey.js';

test('huit plateformes et « aucune », la même liste que la base', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0005_sondage.sql', import.meta.url), 'utf8');
  const allowed = sql.match(/_platforms\(\) returns text\[\][\s\S]*?array\[([^\]]+)\]/)[1].match(/\w+/g);
  assert.equal(allowed.length, 9);
  assert.deepEqual(PLATFORMS.map(([value]) => value), allowed);
  assert.equal(allowed.at(-1), NONE);
});

test('au moins une réponse', () => {
  assert.match(surveyError([]), /au moins une/);
  assert.equal(surveyError(['x']), '');
  assert.equal(surveyError([NONE]), '');
});

test('« aucune » exclut les autres, et inversement', () => {
  const boxes = PLATFORMS.map(([value]) => ({ value, checked: false }));
  const checked = () => boxes.filter((box) => box.checked).map(({ value }) => value);
  const toggle = (value) => {
    const box = boxes.find((candidate) => candidate.value === value);
    box.checked = !box.checked;
    exclusive(boxes, box);
  };
  toggle('discord'); toggle('x');
  assert.deepEqual(checked(), ['discord', 'x']);
  toggle(NONE);
  assert.deepEqual(checked(), [NONE]);
  toggle('tiktok');
  assert.deepEqual(checked(), ['tiktok']);
  toggle('tiktok');
  assert.deepEqual(checked(), []);
});

test('réponse envoyée à la base ; un refus remonte', async () => {
  const sent = [];
  const base = (error) => ({ rpc: async (...call) => { sent.push(call); return { error }; } });
  await saveSurvey(base(null), ['discord']);
  assert.deepEqual(sent, [['save_platforms', { p_platforms: ['discord'] }]]);
  await assert.rejects(saveSurvey(base(new Error('refus')), ['discord']), /refus/);
});
