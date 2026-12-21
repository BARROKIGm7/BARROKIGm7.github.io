// Fond galactique : logique pure (node --test).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ECHO_ALPHA_MAX, ECHO_PX_MAX, ECHO_PX_MIN, GLYPHS, NEAR, createWorld, echoAppearance,
  mulberry32, step, wrapText,
} from '../assets/js/galaxy-core.js';

const RESERVE = Array.from({ length: 30 }, (_, i) => ({
  texte: `Écho numéro ${i} : une phrase assez longue pour être coupée en plusieurs lignes`,
  partie: ['eveil', 'personnage', 'wappity'][i % 3],
}));
const DT = 1 / 30;

const snapshot = (world) => JSON.stringify({
  time: world.time, camZ: world.camZ, stars: world.stars, grids: world.grids,
  galaxy: world.galaxy, echoes: world.echoes,
});

function run(world, seconds, reserve = RESERVE, onStep = () => {}) {
  for (let i = 0; i < Math.round(seconds / DT); i += 1) {
    step(world, DT, reserve);
    onStep(world);
  }
}

test('mulberry32 : même graine, même suite ; graines différentes, suites différentes', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const c = mulberry32(43);
  const first = Array.from({ length: 5 }, a);
  assert.deepEqual(first, Array.from({ length: 5 }, b));
  assert.notDeepEqual(first, Array.from({ length: 5 }, c));
  assert.ok(first.every((x) => x >= 0 && x < 1));
});

test('10 minutes simulées : même nombre d’objets, tous devant la caméra, échos dans les limites', () => {
  const world = createWorld({ seed: 7, stars: 1200, grids: 8, echoMax: 6 });
  let maxEchoes = 0;
  let count = 0;
  run(world, 600, RESERVE, (w) => {
    count += 1;
    maxEchoes = Math.max(maxEchoes, w.echoes.length);
    if (count % 30) return;                        // vérification complète une fois par seconde simulée
    assert.equal(w.stars.length, 1200);
    assert.equal(w.grids.length, 8);
    for (const star of w.stars) assert.ok(star.z - w.camZ >= NEAR, 'étoile derrière la caméra');
    for (const grid of w.grids) assert.ok(grid.z - w.camZ > NEAR, 'grille derrière la caméra');
    for (const echo of w.echoes) {
      assert.ok(echo.z - w.camZ > NEAR, 'écho derrière la caméra');
      const look = echoAppearance(w, echo);
      assert.ok(look.px >= ECHO_PX_MIN && look.px <= ECHO_PX_MAX, `taille ${look.px}`);
      assert.ok(look.alpha <= ECHO_ALPHA_MAX + 1e-9, `opacité ${look.alpha}`);
    }
  });
  assert.ok(maxEchoes <= 6, `au plus 6 échos (vu ${maxEchoes})`);
  assert.ok(maxEchoes >= 3, 'les échos apparaissent bien');
  assert.ok(world.camZ > 1000, 'la caméra avance sans fin');
});

test('le monde change avec le temps (et la galaxie finit par renaître)', () => {
  const world = createWorld({ seed: 11 });
  const before = snapshot(world);
  const galaxy = world.galaxy;
  run(world, 10);
  assert.notEqual(snapshot(world), before);
  run(world, 300);
  assert.notEqual(world.galaxy, galaxy, 'une nouvelle galaxie est née');
});

test('deux graines, deux mondes ; la même graine, le même monde', () => {
  const a = createWorld({ seed: 1 });
  const b = createWorld({ seed: 1 });
  const c = createWorld({ seed: 2 });
  assert.equal(snapshot(a), snapshot(b));
  assert.notEqual(snapshot(a), snapshot(c));
  run(a, 30);
  run(b, 30);
  assert.equal(snapshot(a), snapshot(b));
});

test('mouvement réduit : rien ne bouge, échos posés une fois et déjà décodés', () => {
  const world = createWorld({ seed: 5, reduced: true, echoMax: 6 });
  step(world, DT, RESERVE);
  const still = snapshot(world);
  assert.equal(world.echoes.length, 6);
  run(world, 60);
  assert.equal(snapshot(world), still);
  for (const echo of world.echoes) assert.deepEqual(echoAppearance(world, echo).lines, echo.lines);
});

test('un écho ne revient pas deux fois de suite, même avec une petite réserve', () => {
  const small = [{ texte: 'Alpha', partie: 'eveil' }, { texte: 'Bêta', partie: 'wappity' }];
  const world = createWorld({ seed: 9, echoMax: 1 });
  const born = [];
  let previous = null;
  run(world, 600, small, (w) => {
    const current = w.echoes[0] ?? null;
    if (current && current !== previous) born.push(current.text);
    previous = current;
  });
  assert.ok(born.length > 10, `assez d’échos observés (${born.length})`);
  for (let i = 1; i < born.length; i += 1) assert.notEqual(born[i], born[i - 1]);
});

test('jamais plus d’échos que la limite (3 sur téléphone)', () => {
  const world = createWorld({ seed: 3, stars: 400, grids: 4, echoMax: 3, width: 390, height: 844 });
  run(world, 300, RESERVE, (w) => assert.ok(w.echoes.length <= 3));
});

test('aucune taille de texte au-dessus de 20 px, ni en dessous de 11, sur tous les écrans', () => {
  for (const [width, height] of [[320, 568], [1280, 800], [3840, 2160]]) {
    const world = createWorld({ seed: width, width, height });
    run(world, 120, RESERVE, (w) => {
      for (const echo of w.echoes) {
        const { px } = echoAppearance(w, echo);
        assert.ok(px >= ECHO_PX_MIN && px <= ECHO_PX_MAX, `${width}x${height} : ${px}px`);
      }
    });
  }
});

test('un écho se décode en une seconde environ', () => {
  const world = createWorld({ seed: 21, echoMax: 1 });
  const reserve = [{ texte: "S'éveiller, c'est décoder", partie: 'wappity' }];
  while (!world.echoes.length) step(world, DT, reserve);
  const echo = world.echoes[0];
  assert.notDeepEqual(echoAppearance(world, echo).lines, echo.lines, 'brouillé à la naissance');
  run(world, 1.05, reserve);
  assert.deepEqual(echoAppearance(world, echo).lines, echo.lines, 'lisible après une seconde');
});

test('les phrases sont coupées en lignes courtes', () => {
  const sentence = 'Le travail se fait « sur trois plans » : matière, esprit et morale';
  const lines = wrapText(sentence, 24);
  assert.ok(lines.every((line) => line.length <= 24));
  assert.equal(lines.join(' '), sentence);
  assert.ok(wrapText('x'.repeat(200), 24).length <= 4);
});

test('les caractères brouillés sont ceux de la pluie (rain.js)', () => {
  const rain = readFileSync(new URL('../assets/js/rain.js', import.meta.url), 'utf8');
  assert.ok(rain.includes(`const GLYPHS = '${GLYPHS}';`));
});
