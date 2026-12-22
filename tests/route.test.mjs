// Routage des comptes et adresse de retour OAuth (assets/js/lib/route.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ONBOARDING, homeFor, isAutomaticUsername, oauthRedirect, routeFor, suggestUsername } from '../assets/js/lib/route.js';

const discordNew = { pill: 'none', policy_accepted_at: null };          // premier passage par Discord
const fresh = { pill: 'none', policy_accepted_at: '2026-12-22T10:00:00Z' };
const blue = { pill: 'blue', policy_accepted_at: '2026-12-22T10:00:00Z' };
const red = { pill: 'red', policy_accepted_at: '2026-12-22T10:00:00Z' };

test('règles jamais acceptées : « Finaliser ton entrée », et nulle part ailleurs', () => {
  assert.equal(homeFor(discordNew), ONBOARDING);
  for (const route of ['wake', 'hub', undefined]) assert.equal(routeFor(discordNew, route), ONBOARDING, String(route));
  assert.equal(routeFor(discordNew, 'wake', true), ONBOARDING, 'même par le lien de la pilule rouge');
  assert.equal(routeFor({ ...red, policy_accepted_at: null }, 'hub'), ONBOARDING, 'même avec une pilule');
  assert.equal(routeFor(discordNew, 'onboarding'), null);
});

test('règles acceptées : on quitte « Finaliser ton entrée » pour le routage habituel', () => {
  assert.equal(routeFor(fresh, 'onboarding'), '/wake.html');
  assert.equal(routeFor(red, 'onboarding'), '/hub.html');
  assert.equal(homeFor(fresh), '/wake.html');
  assert.equal(homeFor(blue), '/hub.html');
});

test('routage des pilules inchangé', () => {
  assert.equal(routeFor(fresh, 'wake'), null);
  assert.equal(routeFor(fresh, 'hub'), '/wake.html');
  assert.equal(routeFor(blue, 'wake'), '/hub.html');
  assert.equal(routeFor(blue, 'wake', true), null, 'compte bleu par le lien rouge');
  assert.equal(routeFor(red, 'wake', true), '/hub.html');
  assert.equal(routeFor(red, 'hub'), null);
});

test('redirectTo : auth.html sur SITE_URL, ou sur localhost pendant les essais', () => {
  const site = 'https://barrokigm7.github.io';
  assert.equal(oauthRedirect(site, 'https://barrokigm7.github.io'), 'https://barrokigm7.github.io/auth.html');
  assert.equal(oauthRedirect(site, 'http://localhost:8080'), 'http://localhost:8080/auth.html');
  assert.equal(oauthRedirect(site, 'http://127.0.0.1:8080'), 'http://127.0.0.1:8080/auth.html');
  assert.equal(oauthRedirect(`${site}/`, 'https://imitation.example'), `${site}/auth.html`, 'autre origine : SITE_URL');
  assert.equal(oauthRedirect(site, 'null'), `${site}/auth.html`);
  assert.equal(oauthRedirect(site, 'file:///home/x'), `${site}/auth.html`);
});

test('pseudo proposé depuis le nom Discord : seulement les caractères permis', () => {
  assert.equal(suggestUsername('Éric Dûpont'), 'Eric_Dupont');
  assert.equal(suggestUsername('neo#0'), 'neo0');
  assert.equal(suggestUsername('ab'), '');
  assert.equal(suggestUsername('🐇🐇'), '');
  assert.equal(suggestUsername(undefined), '');
  assert.equal(suggestUsername('x'.repeat(40)).length, 24);
  assert.ok(isAutomaticUsername('user_1a2b3c4d'));
  assert.ok(!isAutomaticUsername('user_choisi'));
});
