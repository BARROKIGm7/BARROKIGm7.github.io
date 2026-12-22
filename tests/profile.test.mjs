import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { IMAGE_MAX_BYTES, NEUTRAL_AVATAR, characterAvatar, cropSquare, encodeAvatar, imageError, imageKind, nextStep } from '../assets/js/lib/profile.js';
import { POLICY_VERSION } from '../assets/js/config.js';

const bytes = (...values) => Uint8Array.from(values);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

test('type réel de l’image, pas celui annoncé', () => {
  assert.equal(imageKind(PNG), 'png');
  assert.equal(imageKind(bytes(0xff, 0xd8, 0xff, 0xe1)), 'jpeg');
  assert.equal(imageKind(new TextEncoder().encode('RIFF0000WEBPVP8 ')), 'webp');
  for (const text of ['<svg xmlns="x">', 'GIF89a', 'RIFF0000WAVE', '']) assert.equal(imageKind(new TextEncoder().encode(text)), null, text);
  assert.equal(imageError(IMAGE_MAX_BYTES, PNG), '');
  assert.match(imageError(IMAGE_MAX_BYTES + 1, PNG), /2 Mo/);
  assert.match(imageError(10, bytes(0x3c)), /PNG, JPEG ou WebP/);
});

test('recadrage carré, toujours dans l’image', () => {
  assert.deepEqual(cropSquare(400, 200), { sx: 100, sy: 0, side: 200 });
  assert.deepEqual(cropSquare(400, 200, { zoom: 2, x: 1, y: 1 }), { sx: 300, sy: 100, side: 100 });
  assert.deepEqual(cropSquare(400, 200, { zoom: 0, x: -3, y: 9 }), { sx: 0, sy: 0, side: 200 });
});

test('prochain pas : une seule action, toujours là', () => {
  const me = { listed: false, character: null, has_image: false, bio: '', about: '' };
  const vigie = { avatar: '/x.svg' };
  assert.match(nextStep(me).label, /personnage/);
  assert.match(nextStep({ ...me, has_image: true }).label, /bio/);
  assert.match(nextStep({ ...me, character: vigie, bio: 'a' }).label, /page/);
  for (const full of [{ ...me, character: vigie, bio: 'a', about: 'b' }, {}]) assert.equal(nextStep(full).href, '/regles.html');
  assert.equal(characterAvatar(me), NEUTRAL_AVATAR);
  assert.equal(characterAvatar({ character: vigie }), '/x.svg');
});

test('chaque personnage de la base a son dessin', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0006_profils.sql', import.meta.url), 'utf8');
  const files = [...sql.matchAll(/'(\/assets\/pirates\/[a-z0-9-]+\.svg)'/g)].map(([, path]) => path);
  assert.equal(files.length, 6);
  for (const path of [...files, NEUTRAL_AVATAR]) assert.ok(existsSync(new URL(`..${path}`, import.meta.url)), path);
});

test('image envoyée : WebP d’abord, JPEG sinon, jamais plus de 256 Ko', async () => {
  const blob = (type, size) => ({ type, size });
  assert.equal((await encodeAvatar(async (type) => blob(type, 900))).type, 'image/webp');
  assert.equal((await encodeAvatar(async (type) => blob(type === 'image/webp' ? 'image/png' : type, 900))).type, 'image/jpeg');
  assert.equal((await encodeAvatar(async (type, quality) => blob(type, quality > 0.6 ? 300000 : 200000))).size, 200000);
  assert.equal(await encodeAvatar(async (type) => blob(type, 300000)), null);
  assert.equal(await encodeAvatar(async () => null), null);
});

test('version des règles : la même dans le site, les textes et la base', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  assert.ok(read('supabase/migrations/0007_regles_pseudos.sql').includes(`select '${POLICY_VERSION}'::text`), '_policy_version() de la base');
  for (const path of ['POLICY.md', 'regles.html', 'confidentialite.html', 'assets/js/config.example.js']) assert.ok(read(path).includes(POLICY_VERSION), path);
});
