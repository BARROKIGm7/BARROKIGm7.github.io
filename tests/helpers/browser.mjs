// Site local et navigateur de test, sans dépendance (protocole DevTools). Node 22 ou plus.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export const CHROME = process.env.CHROME ?? ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync);

export async function startSite(t) {
  const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1'],
    { cwd: new URL('../..', import.meta.url), stdio: ['ignore', 'pipe', 'ignore'] });
  t.after(() => server.kill());
  const [line] = await once(server.stdout, 'data');
  return `http://localhost:${String(line).match(/port (\d+)/)[1]}`;
}

export async function openPage(t, preferences = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'wappity-e2e-'));
  mkdirSync(join(profile, 'Default'));
  writeFileSync(join(profile, 'Default', 'Preferences'), JSON.stringify(preferences));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  t.after(async () => {
    const closed = once(chrome, 'close');
    chrome.kill();
    await closed;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  });

  let log = '';
  for await (const chunk of chrome.stderr.iterator({ destroyOnReturn: false })) {
    log += chunk;
    if (/ws:\/\/\S+/.test(log)) break;
  }
  chrome.stderr.resume();
  const { host } = new URL(log.match(/ws:\/\/\S+/)[0]);
  const targets = await (await fetch(`http://${host}/json/list`)).json();
  const socket = new WebSocket(targets.find(({ type }) => type === 'page').webSocketDebuggerUrl);
  await once(socket, 'open');
  t.after(() => socket.close());

  let id = 0;
  const pending = new Map();
  const listeners = new Map();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    listeners.get(message.method)?.(message.params);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  });
  const send = (method, params = {}) => new Promise((resolve) => {
    pending.set(++id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true, userGesture: true })).result?.result?.value;
  const waitFor = async (expression, label) => {
    const limit = Date.now() + 20_000;
    while (Date.now() < limit) {
      if (await evaluate(expression) === true) return;
      await sleep(100);
    }
    assert.fail(`${label} — page : ${await evaluate('location.href + " | " + document.body.innerText.slice(0, 300)')}`);
  };
  const on = (method, listener) => listeners.set(method, listener);
  return { evaluate, waitFor, send, on, goto: (url) => send('Page.navigate', { url }), reload: () => send('Page.reload') };
}
