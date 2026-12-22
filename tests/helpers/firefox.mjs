// Firefox de test, profil jetable, sans dépendance (WebDriver BiDi).
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export const FIREFOX = process.env.FIREFOX ?? ['/usr/bin/firefox-esr', '/usr/bin/firefox'].find(existsSync);

export async function openFirefox(t) {
  const profile = mkdtempSync(join(tmpdir(), 'wappity-firefox-'));
  const firefox = spawn(FIREFOX, ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', '0', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  t.after(async () => {
    const closed = once(firefox, 'close');
    firefox.kill();
    await closed;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  });
  let log = '';
  firefox.stderr.on('data', (chunk) => { log += chunk; });
  for (let i = 0; i < 200 && !/ws:\/\/\S+/.test(log); i += 1) await sleep(100);

  const socket = new WebSocket(`${log.match(/ws:\/\/\S+/)[0]}/session`);
  await once(socket, 'open');
  t.after(() => socket.close());
  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, ({ error, message, result }) => (error ? reject(new Error(`${method} : ${message}`)) : resolve(result)));
    socket.send(JSON.stringify({ id, method, params }));
  });

  await send('session.new', { capabilities: {} });
  const { contexts: [{ context }] } = await send('browsingContext.getTree');
  const evaluate = async (expression) =>
    (await send('script.evaluate', { expression, target: { context }, awaitPromise: false })).result?.value;
  return {
    evaluate, send,
    goto: (url) => send('browsingContext.navigate', { context, url, wait: 'complete' }),
    async waitFor(expression, label) {
      for (let i = 0; i < 100; i += 1) {
        if (await evaluate(expression).catch(() => false) === true) return;
        await sleep(100);
      }
      throw new Error(`${label} — ${await evaluate('location.href + " | " + document.querySelector("#status")?.textContent')}`);
    },
    // Vrai clic de souris : il échoue si un autre élément recouvre la cible.
    async click(selector) {
      const [x, y] = JSON.parse(await evaluate(`(() => { const node = document.querySelector(${JSON.stringify(selector)});
        node.scrollIntoView({ block: 'center' }); const box = node.getBoundingClientRect();
        return JSON.stringify([Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]); })()`));
      await send('input.performActions', { context, actions: [{ type: 'pointer', id: 'souris', actions: [
        { type: 'pointerMove', x, y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }, { type: 'pointerUp', button: 0 }] }] });
    },
  };
}
