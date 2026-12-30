// Décision d'Eykem du 30/12/2026 (docs/CHAINE-BUTINS.md) : la chaîne ne s'ouvre QUE sur butins.html, le jour où cette page existera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { SUPABASE_URL } from '../assets/js/config.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
  .trim().split('\n').filter((path) => existsSync(new URL(path, root)));
const NODE = 'https://sepolia.base.org';
const CHAIN_PAGE = 'butins.html';
const COMMON = ["'self'", "'none'", SUPABASE_URL, SUPABASE_URL.replace('https:', 'wss:')];
const PASSWORDS = 'https://api.pwnedpasswords.com';

test('connect-src : aucune adresse hors de la liste décidée, la chaîne seulement sur butins.html', () => {
  for (const page of files.filter((name) => name.endsWith('.html'))) {
    const csp = read(page).match(/http-equiv="Content-Security-Policy"[^>]*content="([^"]+)"/)?.[1] ?? '';
    const allowed = [...COMMON, page === CHAIN_PAGE ? NODE : PASSWORDS];
    const connect = csp.match(/connect-src ([^;]+)/)?.[1].trim().split(/\s+/);
    assert.ok(connect, `${page} : connect-src absent`);
    for (const address of connect) assert.ok(allowed.includes(address), `${page} : ${address} n'est pas autorisée`);
  }
});

test('l’adresse de la chaîne n’apparaît dans aucune autre page', () => {
  for (const page of files.filter((name) => name.endsWith('.html') && name !== CHAIN_PAGE)) assert.doesNotMatch(read(page), /base\.org/i, page);
});

test('les pages d’essai restent hors du dépôt', () => {
  assert.deepEqual(files.filter((name) => name.startsWith('essais/')), []);
});
