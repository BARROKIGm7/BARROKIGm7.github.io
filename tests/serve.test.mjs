// tools/serve.py ne sert jamais les fichiers privés ou cachés (copie jetable, faux secrets).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SECRET = 'faux-secret';

test('serve.py : 404 pour les fichiers privés et cachés, 200 pour le site', async (t) => {
  const base = mkdtempSync(join(tmpdir(), 'wappity-serve-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'site');
  const write = (name, text = SECRET) => {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  };
  for (const name of ['private/comptes.json', '.env', '.env.local', 'PRIVE-reponses.md', 'docs/PRIVE-notes.md',
    '.git/config', '.gitignore', 'assets/.cache/x.js', 'assets/.secret', '../dehors.txt']) write(name);
  write('index.html', 'accueil');
  write('assets/js/app.js', 'public');
  write('privateer.html', 'public');
  symlinkSync(join(root, 'private', 'comptes.json'), join(root, 'lien.json'));
  symlinkSync(join(base, 'dehors.txt'), join(root, 'dehors.txt'));
  mkdirSync(join(root, 'tools'));
  cpSync(fileURLToPath(new URL('../tools/serve.py', import.meta.url)), join(root, 'tools', 'serve.py'));

  const server = spawn('python3', ['tools/serve.py', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] });
  t.after(() => server.kill());
  const port = String((await once(server.stdout, 'data'))[0]).match(/localhost:(\d+)/)[1];
  // http.request envoie le chemin tel quel, sans le simplifier comme le ferait fetch.
  const get = (path, method = 'GET') => new Promise((resolve, reject) => {
    request({ host: '127.0.0.1', port, path, method, agent: false }, async (response) => {
      let body = '';
      for await (const chunk of response) body += chunk;
      resolve({ status: response.statusCode, body });
    }).on('error', reject).end();
  });

  for (const path of ['/private', '/private/', '/private/comptes.json', '/PRIVATE/comptes.json', '/.env', '/.env.local', '/.env?x=1',
    '/PRIVE-reponses.md', '/prive-reponses.md', '/docs/PRIVE-notes.md', '/.git', '/.git/', '/.git/config', '/.gitignore',
    '/assets/.cache/x.js', '/assets/.secret', '/%70rivate/comptes.json', '/%2eenv', '/%2Egit/config', '//private/comptes.json',
    '/./private/comptes.json', '/assets/../private/comptes.json', '/assets/%2e%2e/.env', '/assets%2f..%2fprivate%2fcomptes.json',
    '/../dehors.txt', '/lien.json', '/dehors.txt', '/assets/', '/%00']) {
    for (const method of ['GET', 'HEAD']) {
      const { status, body } = await get(path, method);
      assert.equal(status, 404, `${method} ${path}`);
      assert.ok(!body.includes(SECRET), `${method} ${path} : contenu renvoyé`);
    }
  }
  for (const path of ['/', '/index.html', '/assets/js/app.js', '/assets/js/app.js?v=2', '/privateer.html']) {
    assert.equal((await get(path)).status, 200, path);
  }
});
