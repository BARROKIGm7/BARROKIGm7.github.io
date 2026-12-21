// Dessin du fond galactique (canvas 2D, sans bibliothèque). La logique est dans galaxy-core.js.
// Quatre couches, du plus loin au plus proche : galaxie et courants d'étoiles, grilles en fil
// de fer, grille temporelle, échos. Les échos sont dessinés avec fillText, jamais en HTML.
// Toutes les mesures sont en pixels CSS ; la densité de pixels est appliquée par setTransform.
import {
  HORIZON, NEAR, cameraAngles, cameraMatrix, createWorld, echoAppearance, fog, galaxyFade,
  gridRotation, gridShape, groundHeight, setDensity, setMode, setView, step, timeGridPulse,
} from './galaxy-core.js';

const MOBILE = '(max-width: 767px), (pointer: coarse)';
const STORAGE_KEY = 'wappity-fond';
const QUALITY = [1, 0.7, 0.5, 0.35];       // qualité adaptative : on allège par paliers
const SLOW_FRAME_MS = 20;
const MEASURE_MS = 2000;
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
    return { stars: Math.round(400 * k), grids: 4, galaxyPoints: 180, echoMax: 3, half: 8 };
  }
  const k = Math.min(1.25, Math.max(0.6, area / (1440 * 900)));
  return { stars: Math.round(1200 * k), grids: 8, galaxyPoints: 420, echoMax: 6, half: 12 };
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

// mode : 'voyage' (2b), 'neant' (pilules), 'portail' (accueil) ; toggle : bouton pause ou non.
export function startGalaxy(canvas, { reserve = () => [], mode = 'voyage', toggle: withToggle = true } = {}) {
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
    stars: base.stars, grids: base.grids, galaxyPoints: base.galaxyPoints,
    echoMax: base.echoMax, reduced: reducedQuery.matches, mode,
  });

  let dpr = 1;
  let level = 0;
  let paused = storage.get() === 'pause';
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
    world.echoMax = base.echoMax;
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
  const point = [0, 0, 0];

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

  // Courants d'étoiles : regroupés par couleur et par éclat pour peu de changements d'état.
  // Quand la caméra fonce (portail, plongée), les étoiles s'étirent en traits.
  const starBuckets = Array.from({ length: 10 }, () => []);
  const tail = [0, 0, 0];
  function drawStars(matrix) {
    const { width, height } = world.view;
    const { speed, stars: shine } = world.look;
    const streak = speed > 3 ? Math.min(28, speed * 0.6) : 0;
    for (const bucket of starBuckets) bucket.length = 0;
    for (const s of world.stars) {
      const x = s.r * Math.cos(s.a);
      const y = s.r * Math.sin(s.a);
      if (!toScreen(matrix, x, y, s.z - world.camZ, point)) continue;
      const [sx, sy, cz] = point;
      if (sx < -4 || sy < -4 || sx > width + 4 || sy > height + 4) continue;
      const light = Math.min(1, fog(cz, 0.018) * s.lum * shine);
      if (light < 0.04) continue;
      const bucket = starBuckets[s.tint * 5 + Math.min(4, Math.floor(light * 5))];
      if (streak && toScreen(matrix, x, y, s.z - world.camZ + streak, tail)) bucket.push(sx, sy, tail[0], tail[1]);
      else if (!streak) bucket.push(sx, sy, Math.min(2.2, Math.max(0.6, s.size * (0.55 + 12 / cz))));
    }
    starBuckets.forEach((bucket, index) => {
      if (!bucket.length) return;
      context.globalAlpha = 0.14 + (index % 5) * 0.14;
      context.beginPath();
      if (streak) {
        context.strokeStyle = index >= 5 ? colors.accent : colors.star;
        context.lineWidth = 1;
        for (let i = 0; i < bucket.length; i += 4) { context.moveTo(bucket[i], bucket[i + 1]); context.lineTo(bucket[i + 2], bucket[i + 3]); }
        context.stroke();
      } else {
        context.fillStyle = index >= 5 ? colors.accent : colors.star;
        for (let i = 0; i < bucket.length; i += 3) context.rect(bucket[i], bucket[i + 1], bucket[i + 2], bucket[i + 2]);
        context.fill();
      }
    });
  }

  // Grilles galactiques : traits plus fins et plus sombres au loin.
  const from = [0, 0, 0];
  const to = [0, 0, 0];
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
      context.globalAlpha = 0.3 * light;
      context.lineWidth = Math.min(1.2, Math.max(0.5, 26 / depth));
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
  function drawTimeGrid(matrix) {
    const fade = world.look.grid;
    if (fade < 0.01) return;
    const spacing = world.ground.spacing * (mobile ? 1.25 : 1);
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
        if (toScreen(matrix, wx, groundHeight(world, wx, zs[k]), zs[k] - world.camZ, point)) {
          points[o] = point[0]; points[o + 1] = point[1]; points[o + 2] = point[2];
        }
      }
    }
    const paths = Array.from({ length: BANDS }, () => []);
    const segment = (a, b) => {
      if (!points[a + 2] || !points[b + 2]) return;
      const depth = (points[a + 2] + points[b + 2]) / 2;
      const index = Math.min(BANDS - 1, Math.floor(((depth - NEAR) / (HORIZON - NEAR)) * BANDS));
      paths[index].push(points[a], points[a + 1], points[b], points[b + 1]);
    };
    for (let c = 0; c < columns; c += 1) {
      for (let k = 0; k < rows; k += 1) {
        const o = (c * rows + k) * 3;
        if (k + 1 < rows) segment(o, o + 3);
        if (c + 1 < columns) segment(o, o + rows * 3);
      }
    }
    context.strokeStyle = colors.time;
    paths.forEach((path, index) => {
      if (!path.length) return;
      const depth = NEAR + ((index + 0.5) / BANDS) * (HORIZON - NEAR);
      context.globalAlpha = (0.2 * Math.exp(-depth * 0.03) + 0.02) * fade;
      context.lineWidth = Math.max(0.5, 1.1 - index * 0.12);
      context.beginPath();
      for (let i = 0; i < path.length; i += 4) { context.moveTo(path[i], path[i + 1]); context.lineTo(path[i + 2], path[i + 3]); }
      context.stroke();
    });

    const pulse = timeGridPulse(world);
    if (pulse === null) return;
    context.lineWidth = 1.1;
    for (let k = 0; k < rows; k += 1) {
      const glow = Math.exp(-((((zs[k] - world.camZ) - pulse) / 4) ** 2));
      if (glow < 0.05) continue;
      context.globalAlpha = 0.22 * glow * Math.exp(-pulse * 0.025) * fade;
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
  function drawEchoes(matrix) {
    if (!world.echoes.length) return;
    const roll = cameraAngles(world).roll;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const echo of world.echoes) {
      const look = echoAppearance(world, echo);
      if (look.alpha < 0.01) continue;
      if (!toScreen(matrix, echo.x, echo.y, echo.z - world.camZ, point)) continue;
      const angle = echo.tilt - roll;
      const squeeze = Math.cos(echo.yaw);             // légère rotation en profondeur
      const cos = Math.cos(angle) * dpr;
      const sin = Math.sin(angle) * dpr;
      context.setTransform(cos * squeeze, sin * squeeze, -sin, cos, point[0] * dpr, point[1] * dpr);
      context.globalAlpha = look.alpha;
      context.fillStyle = colors[echo.partie] || colors.wappity;
      context.font = `400 ${look.px}px "JetBrains Mono", monospace`;
      const lineHeight = look.px * 1.3;
      look.lines.forEach((line, index) => {
        context.fillText(line, 0, (index - (look.lines.length - 1) / 2) * lineHeight);
      });
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw() {
    const matrix = cameraMatrix(world, parallax.x, parallax.y);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.globalAlpha = 1;
    context.fillStyle = colors.bg;
    context.fillRect(0, 0, world.view.width, world.view.height);
    drawGalaxy(matrix);
    drawStars(matrix);
    drawGrids(matrix);
    drawTimeGrid(matrix);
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
    world,
  };
}
