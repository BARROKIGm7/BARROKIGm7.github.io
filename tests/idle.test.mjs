// La session admin se ferme après 1 heure sans activité ou 12 heures en tout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDLE_MS, SESSION_MS, sessionOver, sessionStart } from '../assets/js/lib/idle.js';

const token = (claims) => `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.y`;
test('fin de session', () => {
  const now = 1_800_000_000_000;
  assert.deepEqual([IDLE_MS, SESSION_MS], [3_600_000, 43_200_000]);
  assert.equal(sessionOver({ now, last: now - IDLE_MS + 1, start: now - SESSION_MS + 1 }), false);
  assert.equal(sessionOver({ now, last: now - IDLE_MS, start: 0 }), true, 'inactif');
  assert.equal(sessionOver({ now, last: now, start: now - SESSION_MS }), true, 'douze heures');
  assert.equal(sessionOver({ now, last: now, start: 0 }), false, 'début inconnu : la base tranche');
});
test('début de session lu dans le jeton', () => {
  assert.equal(sessionStart(token({ amr: [{ method: 'totp', timestamp: 200 }, { method: 'password', timestamp: 100 }], n: 'é?>' })), 100_000);
  for (const bad of ['', 'x', token({}), token({ amr: 'non' })]) assert.equal(sessionStart(bad), 0);
});
