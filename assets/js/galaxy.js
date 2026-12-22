// Dessin du fond galactique (canvas 2D, sans bibliothèque). La logique est dans galaxy-core.js.
// Du plus loin au plus proche : nébuleuses, galaxies, étoiles, trou noir, plans de grille qu'on
// traverse, grilles en fil de fer, grille temporelle, vaisseaux, échos. Les échos sont dessinés sur des toiles, jamais en HTML.
// Toutes les mesures sont en pixels CSS ; la densité de pixels est appliquée par setTransform.
import {
  HORIZON, NEAR, calm, cameraAngles, cameraMatrix, createWorld, echoAppearance, fog, galaxyFade, gridRotation,
  gridShape, groundHeight, launchShips, setDensity, setMode, setView, shipPosition, showSight, sightFade, step, timeGridPulse,
} from './galaxy-core.js';
import { SHIPS, paintSight } from './galaxy-sprites.js';

const MOBILE = '(max-width: 767px), (pointer: coarse)';
const STORAGE_KEY = 'wappity-fond';
const QUALITY = [1, 0.7, 0.5, 0.35];       // qualité adaptative : on allège par paliers
const SLOW_FRAME_MS = 20;
const MEASURE_MS = 2000;
// Grille temporelle, et ses deux reflets plus lointains : trois vitesses apparentes, donc de la profondeur.
const PLANES = [{ lift: 0, wide: 1, glow: 1 }, { lift: 22, wide: 2, glow: 0.55 }, { lift: -13, wide: 2, glow: 0.45 }];
const TRAILS = ['120 255 214', '140 190 255', '255 170 226'];   // traînées des moteurs
const BANDS = 6;                           // tranches de profondeur de la grille temporelle

const storage = {
  get() { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } },
  set(value) { try { localStorage.setItem(STORAGE_KEY, value); } catch { /* choix non mémorisé */ } },
};

function readColors() {
  const css = getComputedStyle(document.documentElement);
  const read = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return {
    bg: read('--bg', '#050806'),
    star: read('--galaxy-star', '#d7eee2'),
    accent: read('--accent', '#39ff88'),
    grid: read('--galaxy-grid', '#5fd4c0'),
    time: read('--galaxy-time', '#39ff88'),
    eveil: read('--echo-eveil', '#9ff0bf'),
    personnage: read('--echo-personnage', '#9fe3f0'),
    wappity: read('--echo-wappity', '#ece6d8'),
  };
}

// Densité selon l'écran : environ 1 200 étoiles et 8 grilles sur ordinateur, 400 et 4 sur téléphone.
function baseDensity(mobile) {
  const area = window.innerWidth * window.innerHeight;
  if (mobile) {
    const k = Math.min(1.3, Math.max(0.7, area / (390 * 844)));
    return { stars: Math.round(400 * k), grids: 4, gates: 4, galaxyPoints: 180, echoMin: 5, echoMax: 7, half: 8, rare: 1.8, nebulae: false };
  }
  const k = Math.min(1.25, Math.max(0.6, area / (1440 * 900)));
  return { stars: Math.round(1200 * k), grids: 8, gates: 5, galaxyPoints: 420, echoMin: 10, echoMax: 16, half: 12, rare: 1, nebulae: true };
}

function makeToggle() {
  const ns = 'http://www.w3.org/2000/svg';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'fond-toggle';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const [name, d] of [['icon-pause', 'M9 6.5v11M15 6.5v11'], ['icon-play', 'M8.5 6v12l9.5-6z']]) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('class', name);
    path.setAttribute('d', d);
    svg.append(path);
  }
  button.append(svg);
  // Dans le pied de page : en bas à droite, sans jamais recouvrir le formulaire au défilement.
  const footer = document.querySelector('.site-footer');
  if (!footer) button.classList.add('floating');
  (footer ?? document.body).append(button);
  return button;
}

// mode : 'voyage' (2b), 'neant' (pilules), 'portail' et 'lumiere' (entrée) ; toggle : bouton pause
// ou non ; always : ignore une pause mémorisée (voyage d'entrée).
export function startGalaxy(canvas, { reserve = () => [], mode = 'voyage', toggle: withToggle = true, always = false } = {}) {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return null;

  const mobileQuery = window.matchMedia(MOBILE);
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const colors = readColors();
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];   // un monde différent à chaque visite

  let mobile = mobileQuery.matches;
  let base = baseDensity(mobile);
  const world = createWorld({
    seed, width: window.innerWidth, height: window.innerHeight,
    stars: base.stars, grids: base.grids, gates: base.gates, galaxyPoints: base.galaxyPoints,
    echoMin: base.echoMin, echoMax: base.echoMax, rare: base.rare, nebulae: base.nebulae, reduced: reducedQuery.matches, mode,
  });

  world.scripted = always;               // voyage d'entrée : portal.js choisit les apparitions

  let dpr = 1;
  let level = 0;
  let paused = !always && storage.get() === 'pause';
  let fontsReady = false;
  let frameId = 0;
  let last = 0;
  let measureStart = 0;
  let measureSum = 0;
  let measureCount = 0;
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const toggle = withToggle ? makeToggle() : document.createElement('button');

  // --- Taille et qualité ------------------------------------------------
  function applyDensity() {
    const factor = QUALITY[level];
    setDensity(world, { stars: Math.round(base.stars * factor), grids: Math.max(2, Math.round(base.grids * factor)) });
  }

  function resize() {
    mobile = mobileQuery.matches;
    base = baseDensity(mobile);
    dpr = Math.min(window.devicePixelRatio || 1, mobile || level >= 2 ? 1 : 1.5);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    setView(world, window.innerWidth, window.innerHeight);
    world.echoMin = base.echoMin;
    world.echoMax = base.echoMax;
    world.rare = base.rare;
    world.nebulae = base.nebulae && level < 2;
    applyDensity();
    if (!isRunning()) draw();
  }

  // Si une image prend plus de 20 ms en moyenne sur 2 s, on allège.
  function measure(now, elapsed) {
    if (elapsed > 250) { measureStart = now; measureSum = 0; measureCount = 0; return; }
    if (!measureStart) measureStart = now;
    measureSum += elapsed;
    measureCount += 1;
    if (now - measureStart < MEASURE_MS) return;
    if (measureSum / measureCount > SLOW_FRAME_MS && level < QUALITY.length - 1) {
      level += 1;
      if (level === 2) resize(); else applyDensity();
    }
    measureStart = now;
    measureSum = 0;
    measureCount = 0;
  }

  // --- Dessin -------------------------------------------------------------
  const toScreen = (matrix, x, y, z, out) => {
    const cz = matrix[6] * x + matrix[7] * y + matrix[8] * z;
    if (cz < NEAR) return false;
    const { width, height, focal } = world.view;
    out[0] = width / 2 + (focal * (matrix[0] * x + matrix[1] * y + matrix[2] * z)) / cz;
    out[1] = height / 2 - (focal * (matrix[3] * x + matrix[4] * y + matrix[5] * z)) / cz;
    out[2] = cz;
    return true;
  };
  // Trait dessiné comme un rectangle tourné : la carte graphique en regroupe des milliers, alors
  // qu'un tracé (stroke) de même longueur est recalculé à chaque image. Finir par straight().
  const bar = (x0, y0, x1, y1, thickness) => {
    const dx = x1 - x0, dy = y1 - y0;
    const length = Math.hypot(dx, dy);
    if (length < 0.4) return;
    const k = (thickness / length) * dpr;
    context.setTransform(dx * dpr, dy * dpr, -dy * k, dx * k, x0 * dpr, y0 * dpr);
    context.fillRect(0, -0.5, 1, 1);
  };
  const straight = () => context.setTransform(dpr, 0, 0, dpr, 0, 0);
  const point = [0, 0, 0];
  const from = [0, 0, 0];
  const to = [0, 0, 0];

  // Galaxie lointaine : à l'infini, seule la rotation de la caméra la déplace.
  const galaxyBuckets = [[], [], []];
  function drawGalaxy(matrix) {
    const g = world.galaxy;
    const alpha = galaxyFade(g) * (0.45 + 0.55 * world.look.galaxy);
    if (alpha < 0.01) return;
    const { width, height, focal } = world.view;
    const dx = g.x * 2.2;
    const dy = g.y * 2.2;
    const cz = matrix[6] * dx + matrix[7] * dy + matrix[8];
    if (cz <= 0.1) return;
    const cx = width / 2 + (focal * (matrix[0] * dx + matrix[1] * dy + matrix[2])) / cz;
    const cy = height / 2 - (focal * (matrix[3] * dx + matrix[4] * dy + matrix[5])) / cz;
    const radius = g.radius * Math.min(width, height) * world.look.galaxy;
    const turn = g.angle - cameraAngles(world).roll;
    const cosT = Math.cos(turn);
    const sinT = Math.sin(turn);
    for (const bucket of galaxyBuckets) bucket.length = 0;
    for (const p of g.points) {
      const a = p.a + g.rotation;
      const lx = p.r * Math.cos(a) * radius;
      const ly = p.r * Math.sin(a) * radius * g.tilt;
      galaxyBuckets[p.lum < 0.4 ? 0 : p.lum < 0.7 ? 1 : 2].push(cx + lx * cosT - ly * sinT, cy + lx * sinT + ly * cosT);
    }
    context.fillStyle = colors.star;
    galaxyBuckets.forEach((bucket, index) => {
      context.globalAlpha = alpha * (0.14 + index * 0.13);
      context.beginPath();
      for (let i = 0; i < bucket.length; i += 2) context.rect(bucket[i], bucket[i + 1], 1.1, 1.1);
      context.fill();
    });
  }

  // --- Apparitions lointaines : à l'infini, elles suivent la rotation de la caméra. ---
  const sprites = new WeakMap();
  const spriteOf = (sight) => {
    if (!sprites.has(sight)) sprites.set(sight, paintSight(sight));   // peinte une fois, hors écran
    return sprites.get(sight);
  };
  function sightCenter(matrix, sight, slide = 0) {
    const { width, height, focal } = world.view;
    const age = world.reduced ? 0 : world.time - sight.born;
    const dx = ((sight.x + sight.vx * age + slide) * width) / focal;
    const dy = ((sight.y + sight.vy * age) * height) / focal;
    toScreen(matrix, dx * NEAR * 2, dy * NEAR * 2, NEAR * 2, point);
    return [point[0], point[1], age];
  }

  function drawFar(matrix, kind) {
    const small = Math.min(world.view.width, world.view.height);
    for (const sight of world.reduced ? world.scenery : world.sights) {
      if (sight.kind !== kind) continue;
      const fade = sightFade(world, sight);
      if (fade < 0.01) continue;
      const [x, y, age] = sightCenter(matrix, sight);
      const roll = cameraAngles(world).roll;
      context.save();
      context.translate(x, y);
      context.rotate(sight.angle - roll);
      if (kind === 'nebula') {
        const size = sight.size * Math.max(small, world.view.width * 0.6) * (1 + age * 0.004);
        context.globalAlpha = 0.3 * fade;
        context.drawImage(spriteOf(sight), -size / 2, -size * sight.tilt / 2, size, size * sight.tilt);
      } else {
        const size = sight.size * small * (1 + age * 0.012) * 2;
        context.globalAlpha = 0.8 * fade;
        context.scale(1, sight.tilt);
        context.rotate(age * sight.spin);
        context.drawImage(spriteOf(sight), -size / 2, -size / 2, size, size);
      }
      context.restore();
    }
  }

  // Trou noir : disque noir, anneau de lumière, disque d'accrétion qui passe derrière puis devant.
  let lens = null;                       // { x, y, r } : drawStars dévie les étoiles autour de lui
  function findLens(matrix) {
    lens = null;
    const sight = world.sights.find(({ kind }) => kind === 'blackhole');
    if (!sight) return;
    const [x, y, age] = sightCenter(matrix, sight);
    const fade = sightFade(world, sight);
    lens = { sight, x, y, fade, age, r: sight.size * Math.min(world.view.width, world.view.height) * (1 + age * 0.01) * (0.4 + 0.6 * fade) };
  }
  function drawBlackHole() {
    if (!lens || lens.fade < 0.01) return;
    const { sight, x, y, r, fade, age } = lens;
    const disk = () => {
      context.save();
      context.scale(1, sight.tilt);
      context.rotate(age * 0.7);
      context.drawImage(spriteOf(sight), -r * 3, -r * 3, r * 6, r * 6);
      context.restore();
    };
    context.save();
    context.translate(x, y);
    context.rotate(sight.angle * 0.5 - cameraAngles(world).roll);
    context.globalAlpha = fade;
    const halo = context.createRadialGradient(0, 0, r, 0, 0, r * 3.4);
    halo.addColorStop(0, 'rgb(255 186 130 / 0.75)');
    halo.addColorStop(0.12, 'rgb(255 140 110 / 0.34)');
    halo.addColorStop(0.4, 'rgb(214 90 160 / 0.14)');
    halo.addColorStop(1, 'rgb(90 60 180 / 0)');
    context.fillStyle = halo;
    context.fillRect(-r * 3.4, -r * 3.4, r * 6.8, r * 6.8);
    disk();
    context.fillStyle = '#000000';
    context.beginPath(); context.arc(0, 0, r * 1.02, 0, Math.PI * 2); context.fill();
    for (const [radius, line, color] of [[1.07, 0.09, 'rgb(255 242 220 / 0.95)'], [1.14, 0.05, 'rgb(255 190 130 / 0.5)']]) {
      context.strokeStyle = color;
      context.lineWidth = r * line;
      context.beginPath(); context.arc(0, 0, r * radius, 0, Math.PI * 2); context.stroke();
    }
    context.beginPath(); context.rect(-r * 3.2, 0, r * 6.4, r * 3.2); context.clip();
    disk();
    context.restore();
  }

  function drawMeteors(matrix) {
    for (const sight of world.sights) {
      if (sight.kind !== 'meteor') continue;
      const [x, y, age] = sightCenter(matrix, sight);
      const length = sight.size * Math.min(world.view.width, world.view.height);
      const [cos, sin] = [Math.cos(sight.angle) * -Math.sign(sight.x), -Math.abs(Math.sin(sight.angle))];
      const head = (age / sight.life) * length * 1.6;
      const [hx, hy] = [x + cos * head, y - sin * head];
      const trail = context.createLinearGradient(hx, hy, hx - cos * length * 0.6, hy + sin * length * 0.6);
      trail.addColorStop(0, 'rgb(255 255 255 / 0.95)');
      trail.addColorStop(1, 'rgb(150 190 255 / 0)');
      context.globalAlpha = sightFade(world, sight);
      context.strokeStyle = trail;
      context.lineWidth = 1.8;
      context.beginPath(); context.moveTo(hx, hy); context.lineTo(hx - cos * length * 0.6, hy + sin * length * 0.6); context.stroke();
    }
  }

  // Vaisseaux : la traînée d'abord, puis la coque sombre cernée de lumière, et les moteurs.
  function drawShips() {
    const { width, height, focal } = world.view;
    const seen = ([x, y, z]) => [width / 2 + (focal * x) / z, height / 2 - (focal * y) / z];
    for (const ship of world.ships) {
      const now = shipPosition(world, ship);
      const before = shipPosition(world, ship, Math.min(world.time - ship.born, 0.2 * ship.life + 0.04));
      if (now[2] < NEAR || before[2] < NEAR) continue;
      const [x, y] = seen(now);
      const [bx, by] = seen(before);
      const scale = (ship.size * focal) / now[2];
      const color = TRAILS[ship.tint];
      const trail = context.createLinearGradient(x, y, bx, by);
      trail.addColorStop(0, `rgb(${color} / 0.9)`);
      trail.addColorStop(0.25, `rgb(${color} / 0.35)`);
      trail.addColorStop(1, `rgb(${color} / 0)`);
      context.globalAlpha = 1;
      context.strokeStyle = trail;
      context.lineCap = 'round';
      context.lineWidth = Math.min(9, Math.max(1.4, scale * 0.16));
      context.beginPath(); context.moveTo(x, y); context.lineTo(bx, by); context.stroke();

      const { hull, engines } = SHIPS[ship.kind];
      context.save();
      context.translate(x, y);
      context.rotate(Math.atan2(y - by, x - bx));
      context.scale(scale, scale * ship.bank);
      context.fillStyle = '#16232b';
      context.fill(hull);
      context.strokeStyle = 'rgb(226 246 255 / 0.9)';
      context.lineWidth = Math.max(0.03, 0.9 / scale);
      context.stroke(hull);
      for (const [ex, ey] of engines) {
        context.fillStyle = `rgb(${color} / 0.45)`;
        context.beginPath(); context.arc(ex, ey, 0.2, 0, Math.PI * 2); context.fill();
        context.fillStyle = '#ffffff';
        context.beginPath(); context.arc(ex, ey, 0.09, 0, Math.PI * 2); context.fill();
      }
      context.restore();
    }
    context.lineCap = 'butt';
  }

  // Plans de grille dressés, traversés l'un après l'autre : plus clairs et plus épais en approchant.
  function drawGates(matrix) {
    for (const gate of world.gates) {
      const depth = gate.z - world.camZ;
      const light = fog(depth, 0.02) * Math.min(1, (depth - NEAR) / 9) * world.look.shapes;
      if (light < 0.02) continue;
      const cos = Math.cos(gate.roll), sin = Math.sin(gate.roll);
      const reach = gate.spacing * 6;
      const thickness = Math.min(2.4, Math.max(0.7, 34 / depth));
      const line = (x0, y0, x1, y1) => {
        if (!toScreen(matrix, gate.x + x0 * cos - y0 * sin, gate.y + x0 * sin + y0 * cos, depth, from)
          || !toScreen(matrix, gate.x + x1 * cos - y1 * sin, gate.y + x1 * sin + y1 * cos, depth, to)) return;
        bar(from[0], from[1], to[0], to[1], thickness);
      };
      context.fillStyle = gate.accent ? colors.accent : colors.grid;
      context.globalAlpha = Math.min(0.5, 0.62 * light) * (1 - 0.35 * Math.min(1, world.pace / 35));
      for (let i = -6; i <= 6; i += 1) {
        line(i * gate.spacing, -reach, i * gate.spacing, reach);
        line(-reach, i * gate.spacing, reach, i * gate.spacing);
      }
    }
    straight();
  }

  // Courants d'étoiles : regroupés par couleur et par éclat pour peu de changements d'état.
  // Quand la caméra fonce (portail, plongée), les étoiles s'étirent en traits.
  const starBuckets = Array.from({ length: 10 }, () => []);
  const tail = [0, 0, 0];
  function drawStars(matrix) {
    const { width, height } = world.view;
    const { pace: speed, look: { stars: shine } } = world;
    const rush = Math.min(1, speed / 35);          // pleine vitesse : la lumière l'emporte sur la grille
    const streak = speed > 3 ? Math.min(46, speed * 0.9) : 0;
    for (const bucket of starBuckets) bucket.length = 0;
    for (const s of world.stars) {
      const x = s.r * Math.cos(s.a);
      const y = s.r * Math.sin(s.a);
      if (!toScreen(matrix, x, y, s.z - world.camZ, point)) continue;
      let [sx, sy, cz] = point;
      if (lens && !streak) {              // le trou noir écarte la lumière qui passe près de lui
        const dx = sx - lens.x, dy = sy - lens.y, d = Math.hypot(dx, dy) || 1;
        if (d < lens.r * 6) {
          const k = (d + Math.sqrt(d * d + 7 * lens.r * lens.r * lens.fade)) / (2 * d);
          sx = lens.x + dx * k;
          sy = lens.y + dy * k;
        }
      }
      if (sx < -4 || sy < -4 || sx > width + 4 || sy > height + 4) continue;
      const light = Math.min(1, fog(cz, 0.018) * s.lum * shine * (0.72 + 0.4 * Math.sin(world.time * s.twinkle + s.phase)));
      if (light < 0.04) continue;
      const bucket = starBuckets[s.tint * 5 + Math.min(4, Math.floor(light * 5))];
      if (streak && toScreen(matrix, x, y, s.z - world.camZ + streak, tail)) bucket.push(sx, sy, tail[0], tail[1]);
      else if (!streak) bucket.push(sx, sy, Math.min(2.8, Math.max(0.9, s.size * (0.7 + 15 / cz))));
    }
    starBuckets.forEach((bucket, index) => {
      if (!bucket.length) return;
      context.globalAlpha = Math.min(1, 0.16 + (index % 5) * 0.17 + rush * 0.28);
      context.fillStyle = index >= 5 ? colors.accent : colors.star;
      if (streak) for (let i = 0; i < bucket.length; i += 4) bar(bucket[i], bucket[i + 1], bucket[i + 2], bucket[i + 3], speed > 20 ? 2 : 1);
      else for (let i = 0; i < bucket.length; i += 3) context.fillRect(bucket[i], bucket[i + 1], bucket[i + 2], bucket[i + 2]);
    });
    straight();
  }

  // Grilles galactiques : traits plus fins et plus sombres au loin.
  function drawGrids(matrix) {
    for (const g of world.grids) {
      const depth = g.z - world.camZ;
      const light = fog(depth, 0.022) * world.look.shapes;
      if (light < 0.03) continue;
      const r = gridRotation(g);
      const shape = gridShape(g.kind);
      const end = (i, out) => {
        const lx = shape[i] * g.size;
        const ly = shape[i + 1] * g.size;
        const lz = shape[i + 2] * g.size;
        return toScreen(matrix,
          r[0] * lx + r[1] * ly + r[2] * lz + g.x,
          r[3] * lx + r[4] * ly + r[5] * lz + g.y,
          r[6] * lx + r[7] * ly + r[8] * lz + depth, out);
      };
      context.strokeStyle = g.accent ? colors.accent : colors.grid;
      context.globalAlpha = Math.min(0.75, 0.8 * light);
      context.lineWidth = Math.min(2.2, Math.max(0.7, 38 / depth));
      context.beginPath();
      for (let i = 0; i < shape.length; i += 6) {
        if (!end(i, from) || !end(i + 3, to)) continue;
        context.moveTo(from[0], from[1]);
        context.lineTo(to[0], to[1]);
      }
      context.stroke();
    }
  }

  // Grille temporelle : plan infini qui avance, ondule, et bat comme une horloge.
  function drawTimeGrid(matrix, { lift, wide, glow: strength }) {
    const fade = world.look.grid * strength * (1 - 0.4 * Math.min(1, world.pace / 35));
    if (fade < 0.01) return;
    const spacing = world.ground.spacing * (mobile ? 1.25 : 1) * wide;
    const half = level >= 2 ? Math.min(base.half, 8) : base.half;
    const first = Math.ceil((world.camZ + NEAR + 1) / spacing) * spacing;
    const zs = [];
    for (let z = first; z <= world.camZ + HORIZON; z += spacing) zs.push(z);
    const rows = zs.length;
    const columns = half * 2 + 1;
    const points = new Float64Array(columns * rows * 3);   // x, y, profondeur (0 = invisible)
    for (let c = 0; c < columns; c += 1) {
      const wx = (c - half) * spacing;
      for (let k = 0; k < rows; k += 1) {
        const o = (c * rows + k) * 3;
        if (toScreen(matrix, wx, lift ? world.ground.y + lift : groundHeight(world, wx, zs[k]), zs[k] - world.camZ, point)) {
          points[o] = point[0]; points[o + 1] = point[1]; points[o + 2] = point[2];
        }
      }
    }
    const paths = Array.from({ length: BANDS }, () => []);
    const { width, height } = world.view;
    const segment = (a, b) => {
      if (!points[a + 2] || !points[b + 2]) return;
      const [ax, ay, bx, by] = [points[a], points[a + 1], points[b], points[b + 1]];
      if (Math.max(ax, bx) < 0 || Math.min(ax, bx) > width || Math.max(ay, by) < 0 || Math.min(ay, by) > height) return;   // hors de l'écran
      const depth = (points[a + 2] + points[b + 2]) / 2;
      const index = Math.min(BANDS - 1, Math.floor(((depth - NEAR) / (HORIZON - NEAR)) * BANDS));
      paths[index].push(ax, ay, bx, by);
    };
    // Le sol ondule doucement : des traits de deux ou trois cases suffisent. Les plans lointains sont droits.
    const alongZ = lift ? rows - 1 : 2;
    const alongX = lift ? columns - 1 : 3;
    for (let c = 0; c < columns; c += 1) for (let k = 0; k < rows - 1; k += k < 4 ? 1 : alongZ) segment((c * rows + k) * 3, (c * rows + Math.min(rows - 1, k < 4 ? k + 1 : k + alongZ)) * 3);
    for (let k = 0; k < rows; k += 1) for (let c = 0; c < columns - 1; c += alongX) segment((c * rows + k) * 3, (Math.min(columns - 1, c + alongX) * rows + k) * 3);
    context.fillStyle = colors.time;
    paths.forEach((path, index) => {
      const depth = NEAR + ((index + 0.5) / BANDS) * (HORIZON - NEAR);
      context.globalAlpha = (0.58 * Math.exp(-depth * 0.03) + 0.05) * fade;
      const thickness = Math.max(0.6, 2 - index * 0.28);
      for (let i = 0; i < path.length; i += 4) bar(path[i], path[i + 1], path[i + 2], path[i + 3], thickness);
    });
    straight();

    const pulse = timeGridPulse(world);
    if (pulse === null || lift) return;
    context.strokeStyle = colors.time;
    context.lineWidth = 1.8;
    for (let k = 0; k < rows; k += 1) {
      const glow = Math.exp(-((((zs[k] - world.camZ) - pulse) / 4) ** 2));
      if (glow < 0.05) continue;
      context.globalAlpha = 0.4 * glow * Math.exp(-pulse * 0.025) * fade;
      context.beginPath();
      let open = false;
      for (let c = 0; c < columns; c += 1) {
        const o = (c * rows + k) * 3;
        if (!points[o + 2]) { open = false; continue; }
        if (open) context.lineTo(points[o], points[o + 1]); else context.moveTo(points[o], points[o + 1]);
        open = true;
      }
      context.stroke();
    }
  }

  // Échos : petits, discrets, en perspective, qui se décodent en apparaissant.
  // Chaque écho est écrit une fois sur sa propre toile, puis recopié : réécrit seulement quand ses
  // lettres changent (décodage) ou quand sa taille à l'écran a vraiment bougé.
  const echoSheets = new WeakMap();
  function echoSheet(echo, look) {
    const text = look.lines.join('\n');
    const known = echoSheets.get(echo);
    if (known && known.text === text && known.dpr === dpr && Math.abs(look.px / known.px - 1) < 0.06) return known;
    const canvas = known?.canvas ?? document.createElement('canvas');
    const pen = canvas.getContext('2d');
    const font = `400 ${look.px}px "JetBrains Mono", monospace`;
    pen.font = font;
    const lineHeight = look.px * 1.3;
    // Sous la phrase, en plus petit : le livre dont elle vient (« inspiré de… »).
    const small = font.replace(`${look.px}px`, `${look.px * 0.82}px`);
    const textWidth = Math.max(...look.lines.map((line) => pen.measureText(line).width));
    pen.font = small;
    const width = Math.max(textWidth, ...echo.mention.map((line) => pen.measureText(line).width)) + 4;
    const textHeight = lineHeight * look.lines.length + 2;
    const height = textHeight + lineHeight * 0.9 * echo.mention.length + 2;
    canvas.width = Math.ceil(width * dpr);
    canvas.height = Math.ceil(height * dpr);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.font = font;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = colors[echo.partie] || colors.wappity;
    look.lines.forEach((line, index) => pen.fillText(line, width / 2, 2 + (index + 0.5) * lineHeight));
    pen.font = small;
    pen.globalAlpha = 0.8;
    echo.mention.forEach((line, index) => pen.fillText(line, width / 2, textHeight + (index + 0.5) * lineHeight * 0.9));
    pen.globalAlpha = 1;
    const sheet = { canvas, text, dpr, px: look.px, width: canvas.width / dpr, height: canvas.height / dpr };
    echoSheets.set(echo, sheet);
    return sheet;
  }
  function drawEchoes(matrix) {
    const roll = cameraAngles(world).roll;
    for (const echo of world.echoes) {
      const look = echoAppearance(world, echo);
      if (look.alpha < 0.01) continue;
      if (!toScreen(matrix, echo.x, echo.y, echo.z - world.camZ, point)) continue;
      const sheet = echoSheet(echo, look);
      const angle = echo.tilt - roll;
      const scale = (look.px / sheet.px) * dpr;
      const squeeze = Math.cos(echo.yaw);             // légère rotation en profondeur
      const cos = Math.cos(angle) * scale;
      const sin = Math.sin(angle) * scale;
      context.setTransform(cos * squeeze, sin * squeeze, -sin, cos, point[0] * dpr, point[1] * dpr);
      context.globalAlpha = look.alpha;
      context.drawImage(sheet.canvas, -sheet.width / 2, -sheet.height / 2, sheet.width, sheet.height);
    }
    straight();
  }

  function draw() {
    const matrix = cameraMatrix(world, parallax.x, parallax.y);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.globalAlpha = 1;
    context.fillStyle = colors.bg;
    context.fillRect(0, 0, world.view.width, world.view.height);
    drawFar(matrix, 'nebula');
    drawGalaxy(matrix);
    drawFar(matrix, 'galaxy');
    findLens(matrix);
    drawStars(matrix);
    drawMeteors(matrix);
    drawGates(matrix);
    drawGrids(matrix);
    for (const plane of level >= 2 ? PLANES.slice(0, 1) : mobile ? PLANES.slice(0, 2) : PLANES) drawTimeGrid(matrix, plane);
    drawBlackHole();                                    // un corps plein : la grille ne se voit pas à travers
    drawShips();
    drawEchoes(matrix);
    context.globalAlpha = 1;
  }

  // --- Boucle -------------------------------------------------------------
  const echoReserve = () => (fontsReady ? reserve() : []);
  const isRunning = () => !paused && !document.hidden && !world.reduced;

  function frame(now) {
    frameId = requestAnimationFrame(frame);
    const elapsed = last ? now - last : 0;
    last = now;
    if (elapsed) measure(now, elapsed);
    const ease = Math.min(1, elapsed / 500);
    parallax.x += (parallax.tx - parallax.x) * ease;
    parallax.y += (parallax.ty - parallax.y) * ease;
    step(world, elapsed / 1000, echoReserve());
    draw();
  }

  function update() {
    if (isRunning()) {
      if (!frameId) { last = 0; measureStart = 0; frameId = requestAnimationFrame(frame); }
    } else {
      cancelAnimationFrame(frameId);
      frameId = 0;
      if (world.reduced) step(world, 0, echoReserve());
      draw();                                           // une image fixe reste affichée
    }
    toggle.hidden = world.reduced;                      // rien à mettre en pause : pas de bouton
    toggle.setAttribute('aria-pressed', String(paused));
    const label = paused ? 'Reprendre le fond' : 'Mettre le fond en pause';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    storage.set(paused ? 'pause' : 'lecture');
    update();
  });

  // Parallaxe : souris sur ordinateur seulement ; rien ne dépend du survol.
  window.addEventListener('pointermove', (event) => {
    if (!pointerQuery.matches || world.reduced || event.pointerType !== 'mouse') return;
    parallax.tx = (event.clientX / window.innerWidth - 0.5) * 0.04;
    parallax.ty = -(event.clientY / window.innerHeight - 0.5) * 0.025;
  }, { passive: true });

  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(resize);
  });
  document.addEventListener('visibilitychange', update);
  reducedQuery.addEventListener('change', () => {
    world.reduced = reducedQuery.matches;
    world.still = false;
    world.echoes = [];
    calm(world);
    parallax.x = parallax.y = parallax.tx = parallax.ty = 0;
    update();
  });

  // La police doit être prête avant d'écrire les échos.
  document.fonts.load('400 16px "JetBrains Mono"').catch(() => {}).finally(() => {
    fontsReady = true;
    if (!isRunning()) update();
  });

  document.body.classList.add('has-fond');
  resize();
  update();

  return {
    // Nouveaux échos arrivés : l'image fixe (mouvement réduit) les reçoit une fois.
    refresh() { if (world.reduced && !world.still) update(); },
    // Néant, plongée, portail… Le mode s'installe en douceur (d'un coup en mouvement réduit).
    setMode(name) {
      setMode(world, name);
      if (!isRunning()) draw();
    },
    // Voyage d'entrée et tests : faire apparaître quelque chose tout de suite.
    show(kind, { born = 0, ...changes } = {}) {        // born : âge de départ, négatif, en secondes
      if (world.reduced) return null;
      if (kind === 'ships') return launchShips(world);
      return Object.assign(showSight(world, kind), changes, { born: world.time + born });
    },
    draw,
    world,
  };
}
