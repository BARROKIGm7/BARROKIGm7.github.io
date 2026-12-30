// Le tempo est écrit une seule fois, dans :root de base.css (docs/IMMERSION.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const folder = new URL('../assets/css/', import.meta.url);
const sheets = readdirSync(folder).filter((name) => name.endsWith('.css')).map((name) => [name, readFileSync(new URL(name, folder), 'utf8')]);
const each = (kind, look) => { for (const [name, css] of sheets) for (const [, value] of css.matchAll(new RegExp(`[\\s;{]${kind}:([^;}]+)`, 'g'))) look(value.trim(), name); };

test('aucune durée ni courbe écrite à la main dans une transition ou une animation', () => {
  for (const kind of ['transition', 'animation', '(?:transition|animation)-(?:duration|delay)']) {
    each(kind, (value, name) => assert.doesNotMatch(value, /\d(ms|s)\b|cubic-bezier/, `${name} : ${value}`));
  }
});

test('les transitions n’animent que transform et opacity ; le portail, grand moment, a droit à clip-path', () => {
  each('transition', (value, name) => {
    if (value.startsWith('none')) return;
    for (const part of value.replace(/\([^)]*\)/g, '').split(',')) assert.match(part.trim(), /^(transform|opacity|clip-path) /, `${name} : ${value}`);
  });
});

test('les images-clés n’animent que transform et opacity', () => {
  for (const [name, css] of sheets) {
    for (const [, body] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})*)/g)) {
      for (const [, property] of body.matchAll(/([a-z-]+)\s*:/g)) assert.match(property, /^(transform|opacity)$/, `${name} : ${property}`);
    }
  }
});

test('durées ordinaires : 600 ms au plus, dans l’ordre', () => {
  const css = sheets.find(([name]) => name === 'base.css')[1];
  const read = (name) => Number(css.match(new RegExp(`--tempo-${name}: (\\d+)ms`))[1]);
  const times = ['touch', 'state', 'panel', 'max'].map(read);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.ok(times.at(-1) <= 600);
});
