// Une mise à jour du site ne mélange pas un module récent et un ancien resté en cache.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHROME, openPage } from './helpers/browser.mjs';

test('serveur local : après une mise à jour, la page prend les nouveaux modules', { skip: !CHROME && 'Chrome ou Chromium absent' }, async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'wappity-cache-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'tools'));
  cpSync(fileURLToPath(new URL('../tools/serve.py', import.meta.url)), join(root, 'tools', 'serve.py'));
  const write = (name, text, hours) => {
    writeFileSync(join(root, name), text);
    const time = Date.now() / 1000 - hours * 3600;
    utimesSync(join(root, name), time, time);
  };
  write('index.html', '<!doctype html><title>avant</title><script type="module" src="main.js"></script>', 0);
  write('main.js', 'import { a } from "./lib.js"; document.title = a;', 0);
  write('lib.js', 'export const a = "v1";', 14);   // ancien : Chrome le croirait encore frais

  const server = spawn('python3', ['tools/serve.py', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] });
  t.after(() => server.kill());
  const site = `http://localhost:${String((await once(server.stdout, 'data'))[0]).match(/localhost:(\d+)/)[1]}`;
  const page = await openPage(t);
  await page.goto(site);
  await page.waitFor('document.title === "v1"', 'première version');

  write('main.js', 'import { b } from "./lib.js"; document.title = b;', -0.01);
  write('lib.js', 'export const b = "v2";', 1);
  await page.goto('about:blank');
  await page.goto(site);
  await page.waitFor('document.title === "v2"', 'nouvelle version');
  assert.equal(await page.evaluate('document.title'), 'v2');
});
