// Garde-fous de toutes les pages et de tout le dépôt publié : à relancer avant chaque mise en ligne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { POLICY_VERSION } from '../assets/js/config.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
  .trim().split('\n').filter((path) => existsSync(new URL(path, root)));
const code = files.filter((name) => /^assets\/js\/.*\.js$/.test(name)).map(read).join('\n');
const pages = readdirSync(root).filter((name) => name.endsWith('.html'));

test('chaque page : CSP stricte, langue, titre, lien d’évitement, rien en ligne', () => {
  for (const page of pages) {
    const html = read(page);
    const csp = html.match(/http-equiv="Content-Security-Policy"[^>]*content="([^"]+)"/)?.[1];
    assert.ok(csp, `${page} : pas de CSP`);
    assert.match(csp, /default-src '(self|none)'/, page);
    assert.doesNotMatch(csp, /unsafe-|\*(?!\.supabase)|data: *;? *script/, page);
    assert.match(html, /<html lang="fr"/, page);
    assert.match(html, /<title>[^<]+<\/title>/, page);
    assert.doesNotMatch(html, /<style|\sstyle=|\son[a-z]+="|<script(?![^>]*\ssrc=)/, `${page} : code ou style en ligne`);
    if (page !== 'index.html') assert.match(html, /class="skip-link" href="#contenu"/, page);
  }
});

test('chaque lien et chaque fichier appelé par une page existe', () => {
  for (const page of pages) {
    for (const [, url] of read(page).matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(url)) continue;
      const [path, hash] = url.split('#');
      const target = path === '' ? page : path === '/' ? 'index.html' : path.replace(/^\//, '').replace(/\?.*$/, '');
      assert.ok(existsSync(new URL(target, root)), `${page} → ${url}`);
      // Une adresse comme #modifier peut aussi être une vue ouverte par le code.
      if (hash && target.endsWith('.html')) assert.ok(read(target).includes(`id="${hash}"`) || code.includes(`'#${hash}'`), `${page} → ${url}`);
    }
  }
});

test('le code du site n’écrit jamais de HTML brut', () => {
  for (const path of files.filter((name) => /^assets\/js\/.*\.js$/.test(name))) {
    assert.doesNotMatch(read(path), /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(/, path);
  }
});

test('rien de privé ni de secret dans les fichiers à publier', () => {
  for (const path of files) {
    assert.doesNotMatch(path, /(^|\/)(private\/|PRIVE-|\.env$|\.env\.(?!example))|\.pdf$/i, path);
    if (/\.(woff2|webp|png|jpe?g)$/.test(path) || path.startsWith('assets/vendor/')) continue;
    assert.doesNotMatch(read(path), /sb_secret_[A-Za-z0-9_-]{10}|-----BEGIN [A-Z ]*PRIVATE KEY-----\s+[A-Za-z0-9+/]|gh[pousr]_[A-Za-z0-9]{30}/, path);
    for (const [jwt] of read(path).matchAll(/eyJ[\w-]{10,}\.eyJ[\w-]{10,}/g)) {
      assert.doesNotMatch(Buffer.from(jwt.split('.')[1], 'base64url').toString(), /service_role/, path);
    }
  }
});

test('la version des règles est la même partout', () => {
  const migrations = files.filter((name) => name.startsWith('supabase/migrations/')).sort();
  const inBase = migrations.flatMap((name) => [...read(name).matchAll(/function public\._policy_version\(\)[\s\S]*?'(\d{4}-\d\d-\d\d)'/g)]).at(-1)[1];
  assert.equal(inBase, POLICY_VERSION);
  for (const path of ['POLICY.md', 'regles.html', 'confidentialite.html']) assert.ok(read(path).includes(POLICY_VERSION), path);
});
