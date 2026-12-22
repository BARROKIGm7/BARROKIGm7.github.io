// Chaque nom importé par les fichiers de assets/js existe dans le module visé.
// C'est le moteur JavaScript qui relie les modules, comme le navigateur, sans exécuter leur code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const JS = fileURLToPath(new URL('../assets/js', import.meta.url));
const LINKER = `
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
const root = process.argv[1];
const files = readdirSync(root, { recursive: true }).filter((name) => name.endsWith('.js'));
const problems = [];
for (const name of files) {
  const cache = new Map();
  const load = (file) => {
    if (!cache.has(file)) cache.set(file, new vm.SourceTextModule(readFileSync(file, 'utf8'), { identifier: relative(root, file) }));
    return cache.get(file);
  };
  try {
    await load(join(root, name)).link((specifier, parent) => load(resolve(dirname(join(root, parent.identifier)), specifier)));
  } catch (error) { problems.push(name + ' : ' + error.message); }
}
console.log(JSON.stringify({ count: files.length, problems }));
`;

function check(root) {
  const { stdout, stderr } = spawnSync(process.execPath,
    ['--experimental-vm-modules', '--input-type=module', '-e', LINKER, root], { encoding: 'utf8' });
  assert.ok(stdout, stderr);
  return JSON.parse(stdout);
}

test('tous les imports de assets/js existent', () => {
  const { count, problems } = check(JS);
  assert.ok(count > 0);
  assert.deepEqual(problems, []);
});

test('un export disparu est bien détecté', (t) => {
  const copy = mkdtempSync(join(tmpdir(), 'wappity-imports-'));
  t.after(() => rmSync(copy, { recursive: true, force: true }));
  cpSync(JS, copy, { recursive: true });
  const route = join(copy, 'lib', 'route.js');
  writeFileSync(route, readFileSync(route, 'utf8').replace('export function localhostFor', 'function localhostFor'));
  assert.match(check(copy).problems.join('\n'), /auth\.js : .*localhostFor/);
});
