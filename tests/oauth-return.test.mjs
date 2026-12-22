// Retour de connexion : lecture de l'adresse, renvoi vers auth.html, échange (assets/js/lib/oauth-return.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { completeReturn, forwardTo, readReturn } from '../assets/js/lib/oauth-return.js';
import { localhostFor } from '../assets/js/lib/route.js';
import { translateError } from '../assets/js/lib/auth-errors.js';

const code = '0f0e0d0c-1111-4222-8333-444455556666';
const at = (href) => new URL(href, 'http://localhost:8080');

test('adresse de retour : code, jeton, erreur, ou rien', () => {
  assert.deepEqual(readReturn(at(`/?code=${code}`)), { kind: 'code', code, recovery: false });
  assert.deepEqual(readReturn(at('/#access_token=a&refresh_token=r&type=recovery')),
    { kind: 'token', tokens: { access_token: 'a', refresh_token: 'r' }, recovery: true });
  assert.equal(readReturn(at('/?error=access_denied&error_code=bad_oauth_state')).error, 'bad_oauth_state');
  assert.equal(readReturn(at('/#error=access_denied')).error, 'access_denied');
  for (const href of ['/', '/?code=promo', '/hub.html#rouge', '/auth.html#motif=connexion', '/#access_token=seul']) {
    assert.equal(readReturn(at(href)), null, href);
  }
});

test('retour sur une autre page : envoyé à auth.html, une seule fois', () => {
  assert.equal(forwardTo(at(`/?code=${code}`)), `/auth.html?code=${code}`);
  assert.equal(forwardTo(at('/regles.html#access_token=a&refresh_token=r')), '/auth.html#access_token=a&refresh_token=r');
  assert.equal(forwardTo(at(`/auth.html?code=${code}`)), null);
  assert.equal(forwardTo(at(`/auth?code=${code}`)), null, 'GitHub Pages sert aussi /auth');
  assert.equal(forwardTo(at('/hub.html')), null);
});

test('toutes les pages chargent return.js avant les autres modules', () => {
  const root = new URL('..', import.meta.url);
  for (const page of readdirSync(root).filter((name) => name.endsWith('.html'))) {
    const [first] = readFileSync(new URL(page, root), 'utf8').match(/<script type="module" src="[^"]+"/);
    assert.match(first, /\/assets\/js\/return\.js/, page);
  }
});

test('échange : code, mot de passe oublié, jeton qui ne remplace pas une session ouverte', async () => {
  const auth = (current, redirectType = null) => ({
    exchangeCodeForSession: async (value) => ({ data: { session: { via: value }, redirectType }, error: null }),
    getSession: async () => ({ data: { session: current } }),
    setSession: async (tokens) => ({ data: { session: { via: tokens.access_token } }, error: null }),
  });
  const tokens = { access_token: 'a', refresh_token: 'r' };
  assert.deepEqual(await completeReturn(auth(null), { kind: 'code', code }), { session: { via: code }, recovery: false, error: null });
  assert.equal((await completeReturn(auth(null, 'recovery'), { kind: 'code', code })).recovery, true);
  assert.equal((await completeReturn(auth(null), { kind: 'token', tokens })).session.via, 'a');
  assert.equal((await completeReturn(auth({ via: 'moi' }), { kind: 'token', tokens })).session.via, 'moi');
  assert.equal((await completeReturn(auth({ via: 'moi' }), { kind: 'token', tokens, recovery: true })).session.via, 'a');
});

test('0.0.0.0 devient localhost ; les autres adresses ne bougent pas', () => {
  assert.equal(localhostFor('http://0.0.0.0:8080/auth.html#motif=connexion'), 'http://localhost:8080/auth.html#motif=connexion');
  assert.equal(localhostFor('http://localhost:8080/auth.html'), null);
  assert.equal(localhostFor('https://barrokigm7.github.io/auth.html'), null);
});

test('lien ouvert dans un autre navigateur : message clair', () => {
  assert.match(translateError({ code: 'pkce_code_verifier_not_found' }), /navigateur où tu l’as demandé/);
  assert.match(translateError({ code: 'wrong_origin' }), /adresse habituelle/);
});
