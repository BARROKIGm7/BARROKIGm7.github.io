// Fabrique supabase/propositions/portefeuilles.vecteurs.sql : les vecteurs qui prouvent, ou démentent, le calcul écrit en SQL.
// viem n'entre pas dans le dépôt. Dans un dossier à part : npm install viem ; et décompresser KeccakKAT-3.zip (keccak.team/obsolete).
//   node tools/portefeuilles/vecteurs.mjs <dossier avec node_modules> <dossier KeccakKAT> > supabase/propositions/portefeuilles.vecteurs.sql
// Tirage fixe : le même fichier à chaque fois. Les clés ne servent qu'ici et ne sont pas écrites dans le fichier.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , modules, kat] = process.argv;
const need = createRequire(join(resolve(modules), 'x.js'));
const load = (name) => import(pathToFileURL(need.resolve(name)));
const { keccak256, toHex, hashMessage, recoverMessageAddress } = await load('viem');
const { privateKeyToAccount, publicKeyToAddress } = await load('viem/accounts');
const { secp256k1 } = await import(pathToFileURL(createRequire(need.resolve('viem')).resolve('@noble/curves/secp256k1')));

const N = 115792089237316195423570985008687907852837564279074904382605163141518161494337n;
const P = 115792089237316195423570985008687907853269984665640564039457584007908834671663n;
const Point = secp256k1.ProjectivePoint ?? secp256k1.Point;
const mod = (a, m = N) => ((a % m) + m) % m;
const pow = (b, e, m) => { let r = 1n; for (b = mod(b, m); e; e >>= 1n) { if (e & 1n) r = r * b % m; b = b * b % m; } return r; };
const inv = (a) => pow(a, N - 2n, N);
const h64 = (a) => a.toString(16).padStart(64, '0');
let turn = 0;
const rnd = () => BigInt(keccak256(toHex(`WAPPITY vecteurs ${turn += 1}`)));
const pick = (list) => list[Number(rnd() % BigInt(list.length))];
const key = () => mod(rnd(), N - 1n) + 1n;
const account = (d) => privateKeyToAccount(`0x${h64(d)}`);
const pack = (r, s, v) => `0x${h64(r)}${h64(s)}${v.toString(16).padStart(2, '0')}`;
const split = (sig) => [BigInt(sig.slice(0, 66)), BigInt(`0x${sig.slice(66, 130)}`), parseInt(sig.slice(130), 16)];
const recover = async (message, signature) => { try { return (await recoverMessageAddress({ message, signature })).toLowerCase(); } catch { return null; } };

const rows = [];
const add = (kind, message, signature, address, want) => rows.push([kind, Buffer.from(message, 'utf8').toString('hex'), signature, address.toLowerCase(), want]);
const siwe = (name, d) => `barrokigm7.github.io wants you to sign in with your Ethereum account:\n${account(d).address}\n\nRattacher cette adresse au compte WAPPITY ${name}.\n\nURI: https://barrokigm7.github.io/\nVersion: 1\nChain ID: 84532\nNonce: ${h64(rnd()).slice(32)}\nIssued At: 2026-12-30T12:00:00Z\nExpiration Time: 2026-12-30T12:05:00Z`;
const words = ['Éveil', 'à l’été', 'WAPPπY', 'çà et là', 'œuvre', 'Ünïcödé', '海賊', '🏴‍☠️', 'مرحبا', 'e\u0301', 'butin', '\t', '\r\n', '\n', '\n\n', ' ', '"', "'", '\\', '%s', '\u00a0'];
const text = () => Array.from({ length: 1 + Number(rnd() % 14n) }, () => pick(words)).join(pick(['', ' ', '\n']));

// 1. Vraies signatures.
const real = [];
const sign = async (kind, d, message) => { const s = await account(d).signMessage({ message }); real.push([message, s, account(d).address, d]); add(kind, message, s, account(d).address, 'oui'); };
for (let i = 0; i < 200; i += 1) { const d = key(); await sign('message EIP-4361', d, siwe(`pirate_${i}`, d)); }
for (let i = 0; i < 250; i += 1) await sign('accents, emojis, retours à la ligne', key(), text());
for (let n = 0; n <= 249; n += 1) await sign('longueurs 0 à 249', key(), 'é'.repeat(n % 7).slice(0, n >> 1) + 'x'.repeat(n - 2 * Math.min(n % 7, n >> 1)));   // n octets exactement
for (const d of [1n, 2n, 3n, 4n, 5n, 7n, N - 1n, N - 2n, N - 3n, (N - 1n) / 2n, (N + 1n) / 2n, 2n ** 255n, 2n ** 128n]) await sign('clés aux bornes', d, `clé ${d % 97n}`);

// 2. Points pièges : la signature repose sur R = ±1·G, ±2·G… que l'addition générale ne sait pas traiter.
for (let i = 1n; i <= 40n; i += 1n) for (const k of [i, N - i]) {
  const d = key(), message = `point piège ${i} ${text()}`, R = Point.BASE.multiply(k).toAffine(), r = mod(R.x);
  let s = mod(inv(k) * (BigInt(hashMessage(message)) + r * d)), v = Number(R.y & 1n);
  if (s > N / 2n) { s = N - s; v = 1 - v; }
  add('R = ± petit multiple de G', message, pack(r, s, 27 + v), account(d).address, 'oui');
}

// 3. r et s près des bornes : la clé publique est déduite de la signature, qui est donc valable pour elle.
const onCurve = (x) => { const y2 = mod(x * x * x + 7n, P); return pow(y2, (P - 1n) / 2n, P) === 1n; };
const bounds = [], outside = [];
for (let x = 1n; bounds.length < 25; x += 1n) (onCurve(x) ? bounds : outside).push(x);
for (let x = N - 1n, c = 0; c < 25; x -= 1n) if (onCurve(x)) { bounds.push(x); c += 1; } else outside.push(x);
for (const r of bounds) for (const v of [27, 28]) for (const s of [1n, 2n, N / 2n - 1n, N / 2n]) {
  if ((r + s + BigInt(v)) % 2n && s !== 1n && s !== N / 2n) continue;
  const message = `borne ${text()}`, a = await recover(message, pack(r, s, v));
  if (a) add('r et s aux bornes', message, pack(r, s, v), a, 'oui');
}

// 4. Fausses signatures. « non » : l'adresse retrouvée doit différer ou manquer. « nul » : aucune adresse ne doit sortir.
const some = (n) => Array.from({ length: n }, () => pick(real));
for (const [m, s, a] of some(120)) { const bit = Number(rnd() % 512n), b = Buffer.from(s.slice(2), 'hex'); b[bit >> 3] ^= 1 << (bit & 7); add('un bit de la signature changé', m, `0x${b.toString('hex')}`, a, 'non'); }
for (const [m, s, a] of some(60)) add('message modifié', pick([`${m} `, `${m}\n`, ` ${m}`, `${m}é`, `é${m}`]), s, a, 'non');
for (const [m, s, a] of real.filter(([m]) => /[\n\u0301é]/.test(m)).slice(0, 60)) { const other = m.includes('\n') ? m.replace('\n', '\r\n') : m.normalize(m === m.normalize('NFC') ? 'NFD' : 'NFC'); if (other !== m) add('retour à la ligne ou accent réécrit', other, s, a, 'non'); }
for (const [m, s] of some(60)) add('signature d’une autre personne', m, s, account(key()).address, 'non');
for (const [m, s, a] of some(40)) { const [r, t, v] = split(s); add('parité inversée', m, pack(r, t, 55 - v), a, 'non'); }
for (const [m, s, a] of some(60)) { const [r, t, v] = split(s); add('double à s haut', m, pack(r, N - t, 55 - v), a, 'nul'); }
for (const [m, s, a] of some(12)) { const [r, t, v] = split(s);
  for (const [R, T] of [[0n, t], [r, 0n], [0n, 0n], [N, t], [N + 1n, t], [P - 1n, t], [P, t], [2n ** 256n - 1n, t], [r, N], [r, N - 1n], [r, N / 2n + 1n], [r, 2n ** 256n - 1n]]) add('r ou s hors bornes', m, pack(R, T, v), a, 'nul');
  for (const V of [2, 3, 4, 26, 29, 30, 35, 36, 128, 255]) add('v interdit', m, pack(r, t, V), a, 'nul');
  for (const bad of ['0x', s.slice(2), s.slice(0, -2), `${s}00`, ` ${s}`, `${s} `, `${s.slice(0, 20)}g${s.slice(21)}`, `0x${h64(r)}`]) add('forme illisible', m, bad, a, 'nul'); }
for (const r of outside.slice(0, 20).concat(outside.slice(-20))) add('r qui n’est pas sur la courbe', `hors courbe ${r % 1000n}`, pack(r, key() / 2n, 27), account(key()).address, 'nul');
for (let i = 0; i < 40; i += 1) { const message = `infini ${text()}`; let k = i < 6 ? BigInt(i + 1) : key(), s = mod(BigInt(hashMessage(message)) * inv(k)); if (s > N / 2n) { s = N - s; k = N - k; }
  const R = Point.BASE.multiply(k).toAffine(); add('somme à l’infini', message, pack(mod(R.x), s, 27 + Number(R.y & 1n)), account(key()).address, 'nul'); }

// 5. La même signature, écrite autrement par certains portefeuilles : v à 0 ou 1, ou lettres majuscules. Elle doit passer.
for (const [m, s, a] of some(60)) { const [r, t, v] = split(s); add('v écrit 0 ou 1', m, pack(r, t, v - 27), a, 'oui'); add('signature en majuscules', m, `0x${s.slice(2).toUpperCase()}`, a, 'oui'); }

// viem doit être d'accord avec chaque « oui » et chaque « non ». Il est moins strict que nous pour certains « nul » : s haut, par exemple.
for (const [kind, m, s, a, want] of rows) { const got = await recover(Buffer.from(m, 'hex').toString(), s); if ((want === 'oui') !== (got === a) && want !== 'nul') throw new Error(`viem n'est pas d'accord : ${kind}`); }

// Les vecteurs officiels de Keccak-256, publiés par ses auteurs : seulement les messages en octets entiers.
const official = (file, most) => [...readFileSync(join(kat, file), 'utf8').matchAll(/Len = (\d+)\s+Msg = ([0-9A-F]+)\s+(?:Squeezed|MD) = ([0-9A-F]+)/g)]
  .filter(([, bits]) => bits % 8 === 0).slice(0, most).map(([, bits, msg, md]) => [bits / 8, bits === '0' ? '' : msg.toLowerCase(), md.slice(0, 64).toLowerCase()]);
const hashes = [...official('ShortMsgKAT_256.txt'), ...official('LongMsgKAT_256.txt', Number(process.env.LONGS ?? 6))];
for (const [, m, h] of hashes) if (keccak256(`0x${m}`) !== `0x${h}`) throw new Error('viem n’est pas d’accord avec un vecteur officiel');

// Multiples de G, de -90 à 90, pour l'addition de points.
const multiples = []; for (let i = 1n; i <= 90n; i += 1n) for (const k of [i, -i]) { const q = Point.BASE.multiply(mod(k)).toAffine(); multiples.push([k, q.x, q.y]); }

const table = (name, columns, list) => `create temp table ${name} (${columns});\ncopy ${name} from stdin;\n${list.map((row) => row.map((v) => String(v).replace(/\\/g, '\\\\').replace(/\t/g, '\\t')).join('\t')).join('\n')}\n\\.\n`;
process.stdout.write(`-- FICHIER FABRIQUÉ par tools/portefeuilles/vecteurs.mjs : ne pas modifier à la main. Lu par portefeuilles.vecteurs.test.sql.
-- Empreintes : vecteurs officiels de l'équipe Keccak (KeccakKAT-3). Signatures : viem ${JSON.parse(readFileSync(join(resolve(modules), 'node_modules/viem/package.json'))).version}.
${table('v_hash', 'octets int, message text, empreinte text', hashes)}${table('v_sign', 'genre text, message text, signature text, adresse text, attendu text', rows)}${table('v_point', 'k int, x numeric, y numeric', multiples)}`);
