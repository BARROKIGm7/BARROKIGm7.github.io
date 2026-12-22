import test from 'node:test';
import assert from 'node:assert/strict';
import { translateError } from '../assets/js/lib/auth-errors.js';
import { USERNAME_RULE, isValidUsername, passwordStrength, usernameError } from '../assets/js/lib/credentials.js';

test('pseudo : mêmes règles que la base', () => {
  for (const ok of ['abc', 'A.b_c-9', 'a'.repeat(24)]) assert.ok(isValidUsername(ok), ok);
  for (const ko of ['ab', 'a'.repeat(25), 'a b c', 'éric', '', 'abc\n']) assert.ok(!isValidUsername(ko), ko);
});

test('mot de passe : 12 caractères minimum', () => {
  assert.equal(passwordStrength('Abc123!defg').score, 0);
  assert.equal(passwordStrength('vert plume 9').score, 2);
});

test('mot de passe : courant, répétitif ou personnel = faible', () => {
  assert.equal(passwordStrength('motdepasse2026!').score, 1);
  assert.equal(passwordStrength('aaaaaaaaaaaaaaaaaaaaaaaa').score, 1);
  assert.equal(passwordStrength('Neo-renard-47-lune', ['neo']).score, 1);
});

test('mot de passe : long = solide', () => {
  assert.equal(passwordStrength('cheval lampe nuage orbite').score, 3);
  assert.equal(passwordStrength('Tk7!vRq2#zLm9x').score, 3);
});

test('erreurs traduites, sans détail technique', () => {
  assert.match(translateError({ code: 'invalid_credentials' }), /incorrect/);
  assert.match(translateError({ name: 'AuthRetryableFetchError', status: 0 }), /serveur impossible/);
  assert.match(translateError(new TypeError('Failed to fetch')), /serveur impossible/);
  assert.match(translateError({ status: 429 }), /Trop de tentatives/);
  assert.equal(translateError({ code: 'P0001', message: 'Pas de retour en arrière : la pilule rouge est définitive.' }),
    'Pas de retour en arrière : la pilule rouge est définitive.');
  assert.match(translateError({ code: 'P0001', message: 'détail interne' }), /inattendue/);
  assert.doesNotMatch(translateError({ message: 'relation "x" does not exist' }), /relation/);
  assert.ok(translateError(null));
});

test('pseudo : message d’erreur de « Finaliser ton entrée »', () => {
  assert.equal(usernameError('neo_42'), '');
  assert.equal(usernameError(''), 'Choisis un pseudo.');
  assert.equal(usernameError('ab'), USERNAME_RULE);
  assert.equal(usernameError('éric'), USERNAME_RULE);
});

test('erreurs OAuth (Discord) traduites, sans détail interne', () => {
  assert.match(translateError({ code: 'access_denied' }), /annulée ou refusée/);
  assert.match(translateError({ code: 'bad_oauth_state' }), /n’a pas abouti/);
  assert.match(translateError({ code: 'provider_disabled' }), /pas disponible/);
  assert.match(translateError({ code: 'provider_email_needs_verification' }), /Confirme/);
  const unknown = translateError({ code: 'server_error', message: 'Error getting user email from external provider' });
  assert.match(unknown, /inattendue/);
  assert.doesNotMatch(unknown, /external provider/);
});
