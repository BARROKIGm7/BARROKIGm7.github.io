// Fond galactique : logique pure (node --test).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  JUMP_SECONDS, SHIPS_MAX, WARP_SPEED,
  ECHO_ALPHA_MAX, ECHO_PX_MAX, ECHO_PX_MIN, GLYPHS, NEAR, createWorld, echoAppearance,
  MODES, mulberry32, setMode, step, wrapText,
} from '../assets/js/galaxy-core.js';

const RESERVE = Array.from({ length: 30 }, (_, i) => ({
  texte: `Écho numéro ${i} : une phrase assez longue pour être coupée en plusieurs lignes`,
  partie: ['eveil', 'personnage', 'wappity'][i % 3],
}));
const DT = 1 / 30;

const snapshot = (world) => JSON.stringify({
  time: world.time, camZ: world.camZ, stars: world.stars, grids: world.grids,
  galaxy: world.galaxy, echoes: world.echoes, gates: world.gates, ships: world.ships, sights: world.sights, jump: world.jump,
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

test('mode néant : la caméra ralentit presque jusqu’à l’arrêt et la grille temporelle s’éteint', () => {
  const world = createWorld({ seed: 31 });
  setMode(world, 'neant');
  run(world, 15);
  assert.ok(world.look.speed < 0.06, `vitesse ${world.look.speed}`);
  assert.ok(world.look.grid < 0.01, `grille ${world.look.grid}`);
  const z = world.camZ;
  run(world, 10);
  assert.ok(world.camZ - z < 2, 'presque immobile');
  assert.ok(world.camZ - z > 0, 'jamais tout à fait figé');
});

test('plongée : la caméra fonce, sans fuite d’objets ni objet derrière elle', () => {
  const world = createWorld({ seed: 33, stars: 800, grids: 6 });
  setMode(world, 'plongee');
  run(world, 20, RESERVE, (w) => {
    assert.equal(w.stars.length, 800);
    assert.equal(w.grids.length, 6);
    for (const star of w.stars) assert.ok(star.z - w.camZ >= NEAR);
    for (const echo of w.echoes) assert.ok(echo.z - w.camZ > NEAR);
  });
  assert.ok(world.look.speed > MODES.plongee.speed * 0.9);
});

test('mouvement réduit : un changement de mode s’applique d’un coup, sans mouvement', () => {
  const world = createWorld({ seed: 35, reduced: true });
  setMode(world, 'neant');
  assert.deepEqual(world.look, { ...MODES.neant });
  step(world, DT, RESERVE);                         // pose les échos fixes, une fois
  const before = snapshot(world);
  run(world, 5);
  assert.equal(snapshot(world), before);
  assert.throws(() => setMode(world, 'inconnu'));
});

// --- L'univers vivant ---
const APPARITIONS = ['galaxy', 'blackhole', 'nebula', 'meteor'];

// Suit chaque vaisseau et chaque apparition pendant `seconds`, une seule fois chacun.
function watch(world, seconds, dt = DT) {
  const seen = new Set();
  const log = { ships: [], sights: [], jumps: [], maxShips: 0, maxSights: 0 };
  for (let i = 0; i < Math.round(seconds / dt); i += 1) {
    step(world, dt, RESERVE);
    for (const [name, list] of [['ships', world.ships], ['sights', world.sights], ['jumps', world.jump ? [world.jump] : []]]) {
      for (const item of list) if (!seen.has(item)) { seen.add(item); log[name].push(item); }
    }
    log.maxShips = Math.max(log.maxShips, world.ships.length);
    log.maxSights = Math.max(log.maxSights, world.sights.length);
    assert.ok(world.sights.filter(({ kind }) => kind === 'galaxy' || kind === 'blackhole').length <= 1, 'jamais deux au premier plan');
  }
  return log;
}
const gaps = (items) => [...new Set(items.map(({ born }) => born))].map((born, i, all) => born - (all[i - 1] ?? born)).slice(1);

test('univers vivant : 10 minutes simulées, vaisseaux et apparitions bornés, aux bons rythmes', () => {
  const kinds = new Set();
  let squads = 0;
  for (const seed of [1, 2, 3, 4]) {
    const world = createWorld({ seed, stars: 60, grids: 2, echoMax: 16 });
    const log = watch(world, 600);
    assert.ok(log.maxShips <= SHIPS_MAX && log.maxSights <= 3, `vaisseaux ${log.maxShips}, apparitions ${log.maxSights}`);
    assert.equal(world.gates.length, 5);
    assert.ok(log.ships.length >= 75 && log.ships.length <= 400, `${log.ships.length} vaisseaux`);
    for (const { life } of log.ships) assert.ok(life >= 0.5 && life <= 1.5, 'traversée de 0,5 à 1,5 s');
    for (const gap of gaps(log.ships)) assert.ok(gap >= 3 - 1e-6 && gap <= 8 + 1e-6, `vaisseaux espacés de ${gap} s`);
    for (const gap of gaps(log.sights)) assert.ok(gap >= 15 - 1e-6 && gap <= 40 + 1e-6, `apparitions espacées de ${gap} s`);
    for (const { life } of log.jumps) assert.ok(life >= JUMP_SECONDS[0] && life <= JUMP_SECONDS[1]);
    assert.ok(log.jumps.length >= 3 && log.jumps.length <= 10, `${log.jumps.length} sauts`);
    squads += gaps(log.ships).length + 1 < log.ships.length ? 1 : 0;
    log.sights.forEach(({ kind }) => kinds.add(kind));
  }
  assert.deepEqual([...kinds].sort(), [...APPARITIONS].sort(), 'toutes les sortes passent');
  assert.equal(squads, 4, 'des escadrilles aussi');
});

test('même graine, mêmes apparitions, même quand l’appareil est plus lent', () => {
  const trace = (dt) => {
    const log = watch(createWorld({ seed: 77, stars: 40, grids: 2, echoMax: 16 }), 300, dt);
    return JSON.stringify([log.ships.map(({ born, kind, from }) => [born, kind, from]), log.sights.map(({ born, kind, seed }) => [born, kind, seed]), log.jumps]);
  };
  assert.equal(trace(1 / 30), trace(1 / 30));
  assert.equal(trace(1 / 60), trace(1 / 20));
  const other = watch(createWorld({ seed: 78, stars: 40, grids: 2 }), 60);
  assert.notEqual(JSON.stringify(other.ships), JSON.stringify(watch(createWorld({ seed: 77, stars: 40, grids: 2 }), 60).ships));
});

test('mouvement réduit : aucun vaisseau, aucune apparition, aucun saut ; une nébuleuse et une galaxie fixes', () => {
  const world = createWorld({ seed: 5, reduced: true });
  const log = watch(world, 600);
  assert.deepEqual([log.ships.length, log.sights.length, log.jumps.length, world.camZ], [0, 0, 0, 0]);
  assert.deepEqual(world.scenery.map(({ kind }) => kind), ['nebula', 'galaxy']);
});

test('téléphone : moins d’apparitions, jamais de nébuleuse', () => {
  const count = (options) => watch(createWorld({ seed: 12, stars: 40, grids: 2, ...options }), 600);
  const phone = count({ rare: 1.8, nebulae: false, width: 390, height: 844 });
  const desk = count({});
  assert.ok(phone.ships.length < desk.ships.length && phone.sights.length < desk.sights.length);
  assert.ok(!phone.sights.some(({ kind }) => kind === 'nebula'));
});

test('échos : 10 à 16 sur ordinateur, 5 à 7 sur téléphone, une fois l’écran rempli', () => {
  for (const [options, min, max] of [[{ echoMin: 10, echoMax: 16 }, 10, 16], [{ echoMin: 5, echoMax: 7, width: 390, height: 844 }, 5, 7]]) {
    const world = createWorld({ seed: 8, stars: 40, grids: 2, ...options });
    run(world, 8);
    let low = 0;
    let steps = 0;
    run(world, 300, RESERVE, (w) => { steps += 1; low += w.echoes.length < min ? 1 : 0; assert.ok(w.echoes.length <= max); });
    assert.ok(low / steps < 0.05, `sous ${min} pendant ${((low / steps) * 100).toFixed(1)} % du temps`);   // après un saut, ils reviennent en 2 s environ
  }
});

test('saut à la vitesse de la lumière : bref, en douceur, puis retour au calme ; jamais dans le néant', () => {
  const world = createWorld({ seed: 4, stars: 40, grids: 2 });
  let peak = 0;
  let previous = world.pace;
  run(world, 200, RESERVE, (w) => {
    peak = Math.max(peak, w.pace);
    assert.ok(Math.abs(w.pace - previous) < WARP_SPEED * 0.2, 'pas d’à-coup');
    previous = w.pace;
  });
  assert.ok(peak > WARP_SPEED * 0.8, `allure ${peak}`);
  const calmWorld = createWorld({ seed: 4, stars: 40, grids: 2, mode: 'neant' });
  assert.equal(watch(calmWorld, 300).jumps.length, 0);
});

test('on traverse les plans de grille l’un après l’autre, sans trou', () => {
  const world = createWorld({ seed: 6, stars: 40, grids: 2 });
  let crossed = 0;
  let nearest = Math.min(...world.gates.map(({ z }) => z));
  run(world, 60, RESERVE, (w) => {
    const next = Math.min(...w.gates.map(({ z }) => z));
    if (next > nearest) crossed += 1;
    nearest = next;
    assert.ok(next > w.camZ && next - w.camZ < 40, 'toujours un plan devant, tout proche');
  });
  assert.ok(crossed >= 5, `${crossed} plans en une minute`);
});
