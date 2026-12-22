// Fond galactique infini : logique pure, sans DOM (testée par tests/galaxy-core.test.mjs).
// La caméra avance sans fin vers +z. Tout objet dépassé renaît au loin avec de nouveaux
// paramètres tirés au hasard : aucune boucle, aucune liste figée. galaxy.js dessine ce monde.

// Mêmes caractères que la pluie de rain.js (un test vérifie qu'ils restent identiques).
export const GLYPHS = '01アイウエオカキクケコサシスセソタチツテトπ<>[]{}/*+=';

export const NEAR = 2;          // plus près, un objet est derrière la caméra : il renaît
export const FAR = 120;         // profondeur où naissent étoiles et grilles
export const HORIZON = 90;      // fin de la grille temporelle, dans la brume
export const SPEED = 3.2;       // unités par seconde
export const ECHO_PX_MIN = 11;
export const ECHO_PX_MAX = 20;
export const ECHO_ALPHA_MAX = 0.5;
export const DECODE_SECONDS = 1;
// L'univers vivant : délais en secondes, tirés au hasard entre les deux bornes.
export const SHIP_EVERY = [3, 8];
export const SIGHT_EVERY = [15, 40];
export const JUMP_EVERY = [60, 180];
export const JUMP_SECONDS = [1, 2];
export const SHIPS_MAX = 6;
export const WARP_SPEED = 38;     // un saut ajoute cette allure à celle du mode
export const SHIP_KINDS = ['dard', 'raie', 'pi', 'losange'];
export const GRID_KINDS = ['sphere', 'cube', 'ring', 'plane'];

// Modes du fond : facteurs appliqués en douceur (vitesse de la caméra, grille temporelle,
// étoiles, galaxie, grilles en fil de fer). rate : vitesse de la transition.
export const MODES = {
  voyage: { speed: 1, grid: 1, stars: 1, galaxy: 1, shapes: 1, rate: 1.2 },
  neant: { speed: 0.04, grid: 0, stars: 0.35, galaxy: 0.55, shapes: 0.2, rate: 0.8 },
  plongee: { speed: 30, grid: 0.4, stars: 1.3, galaxy: 1, shapes: 1, rate: 2.5 },
  portail: { speed: 16, grid: 0.6, stars: 1.2, galaxy: 1, shapes: 1, rate: 3 },
  arrivee: { speed: 1, grid: 1, stars: 1, galaxy: 1, shapes: 1, rate: 2.4 },   // comme voyage, en freinant plus fort
  lumiere: { speed: 42, grid: 0.9, stars: 1.6, galaxy: 1, shapes: 1.2, rate: 2.2 },
};

const TAU = Math.PI * 2;
const MAX_STEP = 0.1;           // un onglet qui revient ne fait pas sauter le monde
const ECHO_RECENT = 12;          // un écho vu récemment attend son tour

// Générateur pseudo-aléatoire à graine (mulberry32) : même graine, même monde.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const range = (rng, min, max) => min + rng() * (max - min);
const sign = (rng) => (rng() < 0.5 ? -1 : 1);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

// --- Monde -------------------------------------------------------------
export function createWorld({ seed, width = 1280, height = 800, stars = 1200, grids = 8,
  gates = 5, galaxyPoints = 420, echoMax = 6, echoMin = Math.ceil(echoMax * 0.7), reduced = false, mode = 'voyage',
  rare = 1, nebulae = true }) {
  const rng = mulberry32(seed);
  const world = {
    seed, rng, reduced, echoMax, echoMin, galaxyPoints,
    time: 0, camZ: 0, view: null, pace: MODES[mode].speed, warp: 0,
    rare, nebulae,                 // téléphone : apparitions plus espacées, sans nébuleuse
    drift: {
      roll: range(rng, 0.04, 0.08), rollSpeed: range(rng, 0.03, 0.055), rollPhase: rng() * TAU,
      yaw: range(rng, 0.025, 0.05), yawSpeed: range(rng, 0.02, 0.045), yawPhase: rng() * TAU,
      pitch: range(rng, 0.012, 0.025), pitchSpeed: range(rng, 0.025, 0.05), pitchPhase: rng() * TAU,
    },
    vortex: sign(rng),
    ground: {
      y: -range(rng, 5, 6.5), spacing: 4, amp: range(rng, 0.35, 0.7),
      waveK: range(rng, 0.05, 0.09), waveSpeed: range(rng, 0.35, 0.6), phase: rng() * TAU,
      pulsePeriod: 4, pulseTravel: 3,
    },
    stars: [], grids: [], gates: [], echoes: [], recent: [], still: false,
    ships: [], sights: [], jump: null, scripted: false,
    nextEchoAt: 0.8,
    mode, look: { ...MODES[mode] }, target: MODES[mode],
  };
  setView(world, width, height);
  setDensity(world, { stars, grids, gates });
  world.galaxy = makeGalaxy(world, true);
  // Une suite de hasard par sorte d'apparition : elles ne dépendent ni des échos, ni de la fluidité.
  const [ships, sights, jumps, scenery] = [1, 2, 3, 4].map((n) => mulberry32((seed ^ Math.imul(n, 0x9e3779b1)) >>> 0));
  world.life = {
    ships, sights, jumps,
    shipAt: range(ships, 1.5, 4) * rare, sightAt: range(sights, 5, 14) * rare, jumpAt: range(jumps, ...JUMP_EVERY),
  };
  // L'image fixe du mouvement réduit : une nébuleuse et une galaxie.
  world.scenery = ['nebula', 'galaxy'].map((kind) => makeSight(scenery, kind, 0));
  return world;
}

// Change de mode. Mouvement réduit : le nouveau mode s'applique d'un coup (rien ne bouge).
export function setMode(world, mode, instant = false) {
  if (!MODES[mode]) throw new Error(`Mode inconnu : ${mode}`);
  world.mode = mode;
  world.target = MODES[mode];
  if (instant || world.reduced) world.look = { ...MODES[mode] };
}

export function setView(world, width, height) {
  world.view = { width, height, focal: 0.75 * Math.max(width, height) };
}

// Ajoute ou retire des objets (qualité adaptative, taille d'écran).
export function setDensity(world, { stars, grids, gates = world.gates.length }) {
  while (world.stars.length > stars) world.stars.pop();
  while (world.stars.length < stars) world.stars.push(makeStar(world, true));
  while (world.grids.length > grids) world.grids.pop();
  while (world.grids.length < grids) world.grids.push(makeGrid(world, true));
  while (world.gates.length > gates) world.gates.pop();
  while (world.gates.length < gates) world.gates.push(makeGate(world));
}

// Profondeur de naissance : partout au départ, puis toujours au loin.
const birthZ = (world, initial, nearest) =>
  world.camZ + (initial ? range(world.rng, nearest, FAR) : FAR - range(world.rng, 0, 10));

// Courants d'étoiles qui s'enroulent autour de l'axe du voyage (plus vite près de l'axe).
function makeStar(world, initial) {
  const rng = world.rng;
  const r = 3 + 57 * Math.sqrt(rng());
  return {
    r, a: rng() * TAU, z: birthZ(world, initial, NEAR),
    w: world.vortex * (0.012 + 0.5 / (r + 8)) * range(rng, 0.7, 1.3),
    size: range(rng, 0.6, 1.6), lum: range(rng, 0.35, 1), tint: rng() < 0.15 ? 1 : 0,
    twinkle: range(rng, 0.8, 3.2), phase: rng() * TAU,
  };
}

// Plans de grille dressés face à la caméra : on les traverse l'un après l'autre, sans fin.
function makeGate(world) {
  const rng = world.rng;
  const last = Math.max(world.camZ + 6, ...world.gates.map((gate) => gate.z));
  return {
    z: last + range(rng, 20, 28), roll: range(rng, -0.4, 0.4), spin: sign(rng) * range(rng, 0.004, 0.02),
    x: range(rng, -4, 4), y: range(rng, -3, 3), spacing: range(rng, 7, 10), accent: rng() < 0.4,
  };
}

// Structures en fil de fer, toujours à l'écart de l'axe (le formulaire reste lisible).
function makeGrid(world, initial) {
  const rng = world.rng;
  const size = range(rng, 2.5, 7);
  const angle = rng() * TAU;
  const distance = range(rng, 14, 40) + size;
  return {
    kind: GRID_KINDS[Math.floor(rng() * GRID_KINDS.length)],
    size,
    x: Math.cos(angle) * distance, y: Math.sin(angle) * distance * 0.7,
    z: birthZ(world, initial, 25),
    rx: rng() * TAU, ry: rng() * TAU, rz: rng() * TAU,
    sx: sign(rng) * range(rng, 0.04, 0.2), sy: sign(rng) * range(rng, 0.04, 0.2), sz: range(rng, -0.08, 0.08),
    vx: range(rng, -0.25, 0.25), vy: range(rng, -0.2, 0.2), vz: range(rng, -0.6, 0.6),
    accent: rng() < 0.35,
  };
}

// Galaxie lointaine à bras en spirale logarithmique (r = e^(b·θ)).
function makeGalaxy(world, initial) {
  const rng = world.rng;
  const arms = 2 + Math.floor(rng() * 3);
  const twist = range(rng, 0.18, 0.36);
  const sense = sign(rng);
  const thetaMax = 3 * Math.PI;
  const span = Math.exp(twist * thetaMax) - 1;
  const points = [];
  for (let i = 0; i < world.galaxyPoints; i += 1) {
    if (rng() < 0.18) {
      points.push({ r: 0.14 * Math.sqrt(rng()), a: rng() * TAU, lum: range(rng, 0.6, 1) });
      continue;
    }
    const theta = rng() * thetaMax;
    const r = (Math.exp(twist * theta) - 1) / span;
    const jitter = (rng() + rng() - 1) * 0.35 * (1 - 0.5 * r);
    points.push({
      r: clamp(r + (rng() - 0.5) * 0.04, 0, 1),
      a: sense * theta + (i % arms) * (TAU / arms) + jitter,
      lum: range(rng, 0.25, 0.85) * (1 - 0.4 * r),
    });
  }
  const life = range(rng, 150, 260);
  return {
    arms, twist, sense, points,
    x: range(rng, -0.3, 0.3), y: range(rng, 0.08, 0.3) * sign(rng),
    radius: range(rng, 0.12, 0.2), tilt: range(rng, 0.35, 0.8), angle: rng() * TAU,
    rotation: rng() * TAU, spin: sense * range(rng, 0.006, 0.016),
    age: initial ? life * range(rng, 0.15, 0.5) : 0, life,
  };
}

// Apparition et disparition douces de la galaxie (elle renaît ailleurs, autrement).
export const galaxyFade = (galaxy) => smooth(galaxy.age / 20) * smooth((galaxy.life - galaxy.age) / 20);

// --- L'univers vivant ----------------------------------------------------
// Vaisseaux : trajets donnés dans le repère de la caméra (x, y, profondeur), traversée en 0,5 à 1,5 s.
// Certains passent au loin, d'autres frôlent la caméra ; parfois une escadrille de 2 ou 3.
export function launchShips(world, at = world.time) {
  const rng = world.life.ships;
  const count = rng() < 0.22 ? 2 + Math.floor(rng() * 2) : 1;
  const near = rng() < 0.38;
  const side = sign(rng);
  const away = rng() < 0.5;
  const life = range(rng, 0.5, 1.5);
  const kind = SHIP_KINDS[Math.floor(rng() * SHIP_KINDS.length)];
  const depths = near ? [range(rng, 45, 70), range(rng, 7, 11)] : [range(rng, 34, 60), range(rng, 34, 60)];
  if (near && away) depths.reverse();
  const heights = [range(rng, -0.75, 0.75), range(rng, -0.75, 0.75)];
  const size = near ? range(rng, 0.8, 1.2) : range(rng, 1.1, 1.8);
  const tint = Math.floor(rng() * 3);
  const { width, height, focal } = world.view;
  const point = (index, dx, dy) => {
    const z = depths[index];
    return [(index ? side : -side) * 1.3 * (z * width) / (2 * focal) + dx, heights[index] * (z * height) / (2 * focal) + dy, z];
  };
  for (let i = 0; i < count && world.ships.length < SHIPS_MAX; i += 1) {
    const rank = Math.ceil(i / 2) * (i % 2 ? 1 : -1);          // en V derrière le premier
    const dx = -side * Math.abs(rank) * size * 2.6;
    const dy = rank * size * 1.7;
    world.ships.push({ kind, size, tint, near, born: at, life, bank: range(rng, 0.55, 0.95), from: point(0, dx, dy), to: point(1, dx, dy) });
  }
}

export function shipPosition(world, ship, back = 0) {
  const t = (world.time - ship.born - back) / ship.life;
  return ship.from.map((value, index) => value + (ship.to[index] - value) * t);
}

// Apparitions : place en fractions de l'écran (0 : le centre), taille en fraction du petit côté.
function makeSight(rng, kind, at) {
  const sight = {
    kind, born: at, seed: Math.floor(rng() * 2 ** 31),
    x: sign(rng) * range(rng, 0.2, 0.42), y: range(rng, -0.36, 0.36), angle: range(rng, -0.9, 0.9),
    vx: range(rng, -0.004, 0.004), vy: range(rng, -0.003, 0.003),
  };
  if (kind === 'galaxy') {
    return { ...sight, shape: rng() < 0.68 ? 'spirale' : 'elliptique', size: range(rng, 0.17, 0.34), tilt: range(rng, 0.22, 0.95),
      spin: sign(rng) * range(rng, 0.02, 0.05), life: range(rng, 16, 26) };
  }
  if (kind === 'blackhole') return { ...sight, size: range(rng, 0.05, 0.085), tilt: range(rng, 0.2, 0.36), life: range(rng, 15, 24) };
  if (kind === 'nebula') return { ...sight, x: sight.x * 0.8, size: range(rng, 1.1, 1.7), tilt: range(rng, 0.6, 0.85), hue: Math.floor(rng() * 3), life: range(rng, 38, 60) };
  return { ...sight, size: range(rng, 0.25, 0.5), life: range(rng, 0.7, 1.1) };   // étoile filante
}

// Une nébuleuse ou une étoile filante reste à l'arrière-plan ; galaxie et trou noir sont devant.
const isFront = (sight) => sight.kind === 'galaxy' || sight.kind === 'blackhole';

export function showSight(world, kind, at = world.time) {
  const sight = makeSight(world.life.sights, kind, at);
  world.sights.push(sight);
  return sight;
}

function nextSight(world, at) {
  const draw = world.life.sights();
  let kind = draw < 0.36 ? 'galaxy' : draw < 0.56 ? 'blackhole' : draw < 0.8 && world.nebulae ? 'nebula' : 'meteor';
  if (isFront({ kind }) && world.sights.some(isFront)) kind = 'meteor';
  if (kind === 'nebula' && world.sights.some((sight) => sight.kind === 'nebula')) kind = 'meteor';
  showSight(world, kind, at);
}

export function sightFade(world, sight) {
  if (world.reduced) return 1;
  const age = world.time - sight.born;
  const edge = sight.kind === 'nebula' ? 8 : sight.kind === 'meteor' ? sight.life / 2 : Math.min(2.5, sight.life / 5);
  return smooth(age / edge) * smooth((sight.life - age) / edge);
}

function live(world) {
  const { life, time } = world;
  const alive = (item) => time - item.born < item.life;
  world.ships = world.ships.filter(alive);
  world.sights = world.sights.filter(alive);
  while (time >= life.shipAt) { launchShips(world, life.shipAt); life.shipAt += range(life.ships, ...SHIP_EVERY) * world.rare; }
  while (time >= life.sightAt) { if (!world.scripted) nextSight(world, life.sightAt); life.sightAt += range(life.sights, ...SIGHT_EVERY) * world.rare; }

  // Le saut à la vitesse de la lumière : seulement en voyage normal.
  while (time >= life.jumpAt) {
    if (world.mode === 'voyage') world.jump = { born: life.jumpAt, life: range(life.jumps, ...JUMP_SECONDS) };
    life.jumpAt += range(life.jumps, ...JUMP_EVERY);
  }
  if (world.jump && !alive(world.jump)) world.jump = null;
  const age = world.jump ? time - world.jump.born : 0;
  world.warp = world.jump ? smooth(age / 0.4) * smooth((world.jump.life - age) / 0.5) : 0;
}

// Tout s'arrête (mouvement réduit demandé en cours de route).
export function calm(world) {
  world.ships = [];
  world.sights = [];
  world.jump = null;
  world.warp = 0;
}

// --- Caméra ------------------------------------------------------------
export function cameraAngles(world) {
  const { drift: d, time: t } = world;
  return {
    roll: d.roll * Math.sin(t * d.rollSpeed + d.rollPhase),
    yaw: d.yaw * Math.sin(t * d.yawSpeed + d.yawPhase),
    pitch: d.pitch * Math.sin(t * d.pitchSpeed + d.pitchPhase),
  };
}

// Matrice monde -> caméra (lacet, tangage, puis roulis). extra* : parallaxe de la souris.
export function cameraMatrix(world, extraYaw = 0, extraPitch = 0) {
  const angles = cameraAngles(world);
  const yaw = angles.yaw + extraYaw;
  const pitch = angles.pitch + extraPitch;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(angles.roll), sr = Math.sin(angles.roll);
  // Rlacet, puis Rtangage, puis Rroulis, composés à la main.
  const a = [cy, 0, -sy, -sp * sy, cp, -sp * cy, cp * sy, sp, cp * cy];
  return [
    cr * a[0] - sr * a[3], cr * a[1] - sr * a[4], cr * a[2] - sr * a[5],
    sr * a[0] + cr * a[3], sr * a[1] + cr * a[4], sr * a[2] + cr * a[5],
    a[6], a[7], a[8],
  ];
}

// Projette un point relatif à la caméra. Rend null derrière la caméra.
export function project(matrix, view, x, y, z) {
  const cx = matrix[0] * x + matrix[1] * y + matrix[2] * z;
  const cy = matrix[3] * x + matrix[4] * y + matrix[5] * z;
  const cz = matrix[6] * x + matrix[7] * y + matrix[8] * z;
  if (cz < NEAR * 0.5) return null;
  return { x: view.width / 2 + (view.focal * cx) / cz, y: view.height / 2 - (view.focal * cy) / cz, depth: cz };
}

// Brume exponentielle, avec un fondu là où naissent les objets.
export const fog = (depth, density = 0.02) => Math.exp(-depth * density) * smooth((FAR - depth) / 12);

// --- Grille temporelle -------------------------------------------------
export function groundHeight(world, x, z) {
  const g = world.ground;
  const t = world.time;
  return g.y + g.amp * Math.sin(z * g.waveK + t * g.waveSpeed + g.phase)
    + g.amp * 0.5 * Math.sin(x * 0.09 + t * 0.3 + g.phase * 2);
}

// Battement d'horloge : profondeur du front lumineux, ou null entre deux battements.
export function timeGridPulse(world) {
  const g = world.ground;
  const phase = (world.time % g.pulsePeriod) / g.pulseTravel;
  return phase > 1 ? null : NEAR + phase * (HORIZON - NEAR);
}

// --- Formes en fil de fer (segments unitaires, mis en cache) ---------------
const shapes = new Map();

function circle(out, radius, y, steps = 16) {
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * TAU;
    const b = ((i + 1) / steps) * TAU;
    out.push(radius * Math.cos(a), y, radius * Math.sin(a), radius * Math.cos(b), y, radius * Math.sin(b));
  }
}

function buildShape(kind) {
  const s = [];
  if (kind === 'sphere') {
    for (const lat of [-0.66, -0.33, 0, 0.33, 0.66]) circle(s, Math.cos(lat * Math.PI / 2), Math.sin(lat * Math.PI / 2));
    for (let m = 0; m < 6; m += 1) {
      const lon = (m / 6) * Math.PI;
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * TAU;
        const b = ((i + 1) / 16) * TAU;
        s.push(Math.cos(a) * Math.cos(lon), Math.sin(a), Math.cos(a) * Math.sin(lon),
          Math.cos(b) * Math.cos(lon), Math.sin(b), Math.cos(b) * Math.sin(lon));
      }
    }
  } else if (kind === 'cube') {
    const ticks = [-1, 0, 1];
    for (const u of ticks) for (const v of ticks) for (const [p, q] of [[-1, 0], [0, 1]]) {
      s.push(p, u, v, q, u, v);   // treillis : 9 lignes par axe, en deux segments
      s.push(u, p, v, u, q, v);
      s.push(u, v, p, u, v, q);
    }
  } else if (kind === 'ring') {
    circle(s, 1, 0, 24);
    circle(s, 0.78, 0, 24);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      s.push(0.78 * Math.cos(a), 0, 0.78 * Math.sin(a), Math.cos(a), 0, Math.sin(a));
    }
  } else {
    for (let i = 0; i <= 6; i += 1) {
      const u = -1 + i / 3;
      for (let k = 0; k < 4; k += 1) {
        const v0 = -1 + k / 2;
        const v1 = -1 + (k + 1) / 2;
        s.push(u, 0, v0, u, 0, v1, v0, 0, u, v1, 0, u);
      }
    }
  }
  return Float32Array.from(s);
}

export function gridShape(kind) {
  if (!shapes.has(kind)) shapes.set(kind, buildShape(kind));
  return shapes.get(kind);
}

// Matrice de rotation propre d'une grille.
export function gridRotation(grid) {
  const cx = Math.cos(grid.rx), sx = Math.sin(grid.rx);
  const cy = Math.cos(grid.ry), sy = Math.sin(grid.ry);
  const cz = Math.cos(grid.rz), sz = Math.sin(grid.rz);
  return [
    cy * cz, -cy * sz, sy,
    sx * sy * cz + cx * sz, -sx * sy * sz + cx * cz, -sx * cy,
    -cx * sy * cz + sx * sz, cx * sy * sz + sx * cz, cx * cy,
  ];
}

// --- Échos -------------------------------------------------------------
const keyOf = (text) => text.trim().toLowerCase();

// Coupe une phrase en lignes courtes (au plus 4) pour rester petite à l'écran.
export function wrapText(text, maxChars) {
  const lines = [];
  let line = '';
  for (let word of text.split(' ')) {
    while (word.length > maxChars) {
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, maxChars));
      word = word.slice(maxChars);
    }
    if (!word) continue;
    if (line && line.length + 1 + word.length > maxChars) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  if (lines.length > 4) {
    lines.length = 4;
    lines[3] = `${lines[3].slice(0, maxChars - 1)}…`;
  }
  return lines;
}

// Choisit un écho : jamais celui qui vient de passer, ni un écho déjà à l'écran ;
// de préférence un écho qu'on n'a pas vu récemment.
export function pickEcho(world, reserve) {
  const active = new Set(world.echoes.map((echo) => keyOf(echo.text)));
  const last = world.recent[world.recent.length - 1];
  const usable = reserve.filter((item) => item && typeof item.texte === 'string' && item.texte.trim().length >= 2);
  const fresh = usable.filter((item) => !active.has(keyOf(item.texte)) && !world.recent.includes(keyOf(item.texte)));
  const free = usable.filter((item) => !active.has(keyOf(item.texte)) && keyOf(item.texte) !== last);
  const pool = fresh.length ? fresh : free;
  return pool.length ? pool[Math.floor(world.rng() * pool.length)] : null;
}

function makeEcho(world, item, settled) {
  const rng = world.rng;
  const { width, height, focal } = world.view;
  const depth = range(rng, 26, 72);                   // du proche au lointain
  const px = range(rng, 11.5, 15.5);
  const maxChars = width < 520 ? 24 : 36;
  const text = item.texte.trim().replace(/\s+/g, ' ');
  // Parmi quelques places au hasard, la plus éloignée des échos déjà là : ils ne se couvrent pas.
  let place = [0, 0];
  let best = -1;
  for (let i = 0; i < 6; i += 1) {
    const [u, v] = [range(rng, -0.88, 0.88), range(rng, -0.88, 0.88)];
    const gap = Math.min(9, ...world.echoes.map((echo) => {
      const k = (2 * focal) / Math.max(echo.z - world.camZ, NEAR);
      return Math.hypot((echo.x * k / width - u) * (width < 520 ? 0.5 : 1), (echo.y * k / height - v) * 2);
    }));
    if (gap > best) { best = gap; place = [u, v]; }
  }
  return {
    text, partie: item.partie,
    lines: wrapText(text, maxChars),
    mention: item.mention ? wrapText(item.mention, Math.round(maxChars * 1.2)) : [],   // plus petite : plus de lettres par ligne
    x: place[0] * (depth * width) / (2 * focal),
    y: place[1] * (depth * height) / (2 * focal),
    z: world.camZ + depth,
    size: (px * depth) / focal,                       // hauteur du texte en unités du monde
    vx: range(rng, -0.12, 0.12), vy: range(rng, -0.08, 0.08), follow: range(rng, 0.82, 0.9),
    born: settled ? world.time - 60 : world.time, life: settled ? Infinity : range(rng, 13, 19),
    yaw: range(rng, -0.35, 0.35), yawSpeed: range(rng, -0.04, 0.04), tilt: range(rng, -0.06, 0.06),
    noise: Math.floor(rng() * 2 ** 31),
  };
}

function remember(world, text) {
  world.recent.push(keyOf(text));
  if (world.recent.length > ECHO_RECENT) world.recent.shift();
}

function spawnEcho(world, reserve, settled = false) {
  const item = pickEcho(world, reserve);
  if (!item) return false;
  world.echoes.push(makeEcho(world, item, settled));
  remember(world, item.texte);
  return true;
}

// Bruit déterministe pour le brouillage (pas de Math.random : même graine, même monde).
function hash(a, b, c) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c, 0x27d4eb2f);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return (h ^ (h >>> 12)) >>> 0;
}

// Ce que galaxy.js doit dessiner pour un écho : taille (11 à 20 px), opacité (0,5 au plus),
// lignes en cours de décodage (caractères brouillés qui se stabilisent lettre par lettre).
export function echoAppearance(world, echo) {
  const depth = Math.max(echo.z - world.camZ, NEAR);
  const px = clamp((echo.size * world.view.focal) / depth, ECHO_PX_MIN, ECHO_PX_MAX);
  const age = world.time - echo.born;
  if (world.reduced) return { px, alpha: 0.4, lines: echo.lines, depth };

  const fade = Math.min(smooth(age / 1.2), smooth((echo.life - age) / 3));
  const alpha = ECHO_ALPHA_MAX * fade * (0.7 + 0.3 * smooth((60 - depth) / 25));
  const total = echo.lines.reduce((sum, line) => sum + line.length, 0) || 1;
  const tick = Math.floor(age * 14);
  let index = 0;
  const lines = echo.lines.map((line) => {
    let out = '';
    for (const char of line) {
      const resolveAt = DECODE_SECONDS * (0.75 * (index / total) + 0.25 * (hash(echo.noise, index, 7) / 4294967296));
      out += char === ' ' || age >= resolveAt ? char : GLYPHS[hash(echo.noise, index, tick) % GLYPHS.length];
      index += 1;
    }
    return out;
  });
  return { px, alpha, lines, depth };
}

// --- Avancer le temps --------------------------------------------------
// reserve : échos disponibles [{ texte, partie, mention }], fournis par echos.js.
export function step(world, dt, reserve = []) {
  if (world.reduced) {
    // Mouvement réduit : une seule image fixe. Les échos sont posés une fois, déjà décodés.
    if (!world.still && reserve.length) {
      while (world.echoes.length < world.echoMax && spawnEcho(world, reserve, true));
      world.still = true;
    }
    return;
  }

  const delta = clamp(Number.isFinite(dt) ? dt : 0, 0, MAX_STEP);
  world.time += delta;
  const ease = 1 - Math.exp(-delta * world.target.rate);
  for (const key of ['speed', 'grid', 'stars', 'galaxy', 'shapes']) {
    world.look[key] += (world.target[key] - world.look[key]) * ease;
  }
  live(world);
  world.pace = world.look.speed + world.warp * WARP_SPEED;
  const travel = SPEED * world.pace * delta;
  world.camZ += travel;
  const { camZ, time } = world;

  for (const star of world.stars) {
    star.a += star.w * delta;
    if (star.z - camZ < NEAR) Object.assign(star, makeStar(world, false));
  }

  for (const grid of world.grids) {
    grid.x += grid.vx * delta;
    grid.y += grid.vy * delta;
    grid.z += grid.vz * delta;
    grid.rx += grid.sx * delta;
    grid.ry += grid.sy * delta;
    grid.rz += grid.sz * delta;
    if (grid.z - camZ < NEAR + grid.size * 1.8) Object.assign(grid, makeGrid(world, false));
  }

  for (const gate of world.gates) {
    gate.roll += gate.spin * delta;
    if (gate.z - camZ < NEAR) Object.assign(gate, makeGate(world));
  }

  const galaxy = world.galaxy;
  galaxy.age += delta;
  galaxy.rotation += galaxy.spin * delta;
  if (galaxy.age > galaxy.life) world.galaxy = makeGalaxy(world, false);

  for (const echo of world.echoes) {
    echo.x += echo.vx * delta;
    echo.y += echo.vy * delta;
    echo.z += travel * echo.follow;   // l'écho suit la caméra : il n'approche que lentement
    echo.yaw += echo.yawSpeed * delta;
  }
  world.echoes = world.echoes.filter((echo) => time - echo.born < echo.life && echo.z - camZ > NEAR);

  if (time >= world.nextEchoAt) {
    // Trop peu d'échos : le suivant vient vite ; sinon, il se fait attendre un peu.
    world.nextEchoAt = time + (world.echoes.length < world.echoMin ? range(world.rng, 0.15, 0.5) : range(world.rng, 0.6, 2));
    if (world.echoes.length < world.echoMax) spawnEcho(world, reserve);
  }
}
