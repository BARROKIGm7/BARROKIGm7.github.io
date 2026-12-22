import test from 'node:test';
import assert from 'node:assert/strict';
import { pathStates } from '../assets/js/lib/path.js';

test('niveau 0 : première étape actuelle, les autres à venir', () => {
  assert.deepEqual(pathStates(0), ['current', 'next', 'next', 'next', 'next', 'next']);
});
test('niveau 3 : trois étapes franchies, la quatrième actuelle', () => {
  assert.deepEqual(pathStates(3), ['done', 'done', 'done', 'current', 'next', 'next']);
});
test('niveau 5 : dernière étape actuelle ; valeurs hors bornes ramenées', () => {
  assert.deepEqual(pathStates(5), ['done', 'done', 'done', 'done', 'done', 'current']);
  assert.deepEqual(pathStates(9), pathStates(5));
  assert.deepEqual(pathStates(-1), pathStates(0));
  assert.deepEqual(pathStates(undefined), pathStates(0));
});
