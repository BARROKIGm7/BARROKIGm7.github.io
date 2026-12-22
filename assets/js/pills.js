// Les deux pilules en 3D, rendu maison en canvas 2D : capsules éclairées (dégradé cylindrique,
// reflet spéculaire, liseré), rotation lente, lévitation, ombre douce et reflet sur un sol
// invisible, parallaxe à la souris (ordinateur seulement). Les vrais <button> sont posés dessus :
// le canvas lit leur position et dessine chaque pilule au-dessus de son libellé.

function rgb(hex) {
  const value = hex.trim().replace('#', '');
  const full = value.length === 3 ? [...value].map((c) => c + c).join('') : value;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = ([r, g, b], [r2, g2, b2], k) => `rgb(${Math.round(r + (r2 - r) * k)}, ${Math.round(g + (g2 - g) * k)}, ${Math.round(b + (b2 - b) * k)})`;
const mix3 = ([r, g, b], [r2, g2, b2], k) => [r + (r2 - r) * k, g + (g2 - g) * k, b + (b2 - b) * k];
const rgba = (c, a) => `rgba(${typeof c === 'string' ? c.slice(4, -1) : c.map(Math.round).join(', ')}, ${Math.max(0, Math.min(1, a))})`;
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

// Capsule de cristal dont l'axe pointe dans la direction 3D (dx, dy, dz) : projetée, c'est un
// « stade » orienté, plus court quand l'axe fuit vers l'écran. Matière : corps translucide,
// facettes longitudinales, reflets internes, éclats, lueur intérieure qui pulse, liseré de lumière
// et halo coloré. `pulse` (0 à 1) et `time` sont figés en mouvement réduit.
function drawCapsule(context, { x, y, radius, length, axis, color, glow, alpha = 1, pulse = 0.5, time = 0, full = true }) {
  const [dx, dy, dz] = axis;
  const projected = Math.hypot(dx, dy) || 1e-6;
  const half = Math.max(0, (length / 2 - radius) * projected);
  const angle = Math.atan2(dx, dy);
  const light = mix(color, WHITE, 0.55);
  context.save();
  context.globalAlpha = alpha;
  context.translate(x, y);
  context.rotate(-angle);

  const shape = () => {
    context.beginPath();
    context.arc(0, -half, radius, Math.PI, 0);
    context.lineTo(radius, half);
    context.arc(0, half, radius, 0, Math.PI);
    context.closePath();
  };

  // Halo coloré autour (plus fort quand la pilule est ciblée), en lumière additive.
  if (full) {
    const reach = radius * (2.6 + glow * 0.8);
    const halo = context.createRadialGradient(0, 0, radius * 0.6, 0, 0, half + reach);
    const strength = 0.16 + pulse * 0.06 + glow * 0.22;
    halo.addColorStop(0, rgba(color, strength));
    halo.addColorStop(0.45, rgba(color, strength * 0.35));
    halo.addColorStop(1, rgba(color, 0));
    context.globalCompositeOperation = 'lighter';
    context.fillStyle = halo;
    context.fillRect(-reach - radius, -half - reach - radius, (reach + radius) * 2, (half + reach + radius) * 2);
    context.globalCompositeOperation = 'source-over';
  }

  // Corps translucide : on devine le néant derrière, la couleur se concentre sur les bords.
  const body = context.createLinearGradient(-radius, 0, radius, 0);
  body.addColorStop(0, rgba(mix3(color, BLACK, 0.45), 0.92));
  body.addColorStop(0.18, rgba(color, 0.62));
  body.addColorStop(0.5, rgba(mix3(color, BLACK, 0.25), 0.4));
  body.addColorStop(0.82, rgba(color, 0.62));
  body.addColorStop(1, rgba(mix3(color, BLACK, 0.5), 0.92));
  shape();
  context.fillStyle = body;
  context.fill();

  context.save();
  shape();
  context.clip();

  // Lueur intérieure qui pulse doucement.
  const coreAlpha = 0.32 + pulse * 0.22 + glow * 0.25;
  const core = context.createRadialGradient(0, 0, 0, 0, 0, half + radius);
  core.addColorStop(0, rgba(light, coreAlpha));
  core.addColorStop(0.5, rgba(color, coreAlpha * 0.5));
  core.addColorStop(1, rgba(color, 0));
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = core;
  context.fillRect(-radius, -half - radius, radius * 2, (half + radius) * 2);

  // Facettes longitudinales : bandes alternées claires et sombres, comme un cristal taillé.
  const edges = [-1, -0.62, -0.22, 0.2, 0.6, 1];
  for (let i = 0; i < edges.length - 1; i += 1) {
    const left = edges[i] * radius;
    const width = (edges[i + 1] - edges[i]) * radius;
    const facing = Math.cos((edges[i] + edges[i + 1]) * 0.5 * 1.3 + 0.55);  // lumière en haut à gauche
    context.fillStyle = facing > 0 ? `rgba(255, 255, 255, ${0.05 + facing * 0.11})` : `rgba(0, 0, 0, ${-facing * 0.22})`;
    context.globalCompositeOperation = facing > 0 ? 'lighter' : 'source-over';
    context.fillRect(left, -half - radius, width, (half + radius) * 2);
  }
  context.globalCompositeOperation = 'source-over';

  if (full) {
    // Arêtes des facettes, et taille en chevron sur les deux bouts.
    context.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    context.lineWidth = 0.75;
    context.beginPath();
    for (const edge of edges.slice(1, -1)) {
      const ex = edge * radius;
      const cap = Math.sqrt(Math.max(0, 1 - edge * edge)) * radius * 0.55;
      context.moveTo(ex, -half - cap);
      context.lineTo(ex, half + cap);
    }
    for (const end of [-1, 1]) {
      context.moveTo(-radius, end * half);
      context.lineTo(0, end * (half + radius * 0.62));
      context.lineTo(radius, end * half);
    }
    context.moveTo(-radius * 0.98, 0);
    context.lineTo(radius * 0.98, 0);
    context.stroke();

    // Reflets internes : un trait lumineux parallèle à l'axe, et un reflet inversé en bas à droite.
    const streak = context.createLinearGradient(0, -half - radius, 0, half + radius);
    streak.addColorStop(0, 'rgba(255, 255, 255, 0)');
    streak.addColorStop(0.3, 'rgba(255, 255, 255, 0.42)');
    streak.addColorStop(0.7, 'rgba(255, 255, 255, 0.1)');
    streak.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = streak;
    context.fillRect(-radius * 0.5, -half - radius * 0.6, radius * 0.12, (half + radius * 0.6) * 2);
    const inner = context.createRadialGradient(radius * 0.35, half * 0.6 + radius * 0.2, 0, radius * 0.35, half * 0.6 + radius * 0.2, radius * 0.8);
    inner.addColorStop(0, rgba(light, 0.35));
    inner.addColorStop(1, rgba(light, 0));
    context.globalCompositeOperation = 'lighter';
    context.fillStyle = inner;
    context.fillRect(-radius, -half - radius, radius * 2, (half + radius) * 2);
    context.globalCompositeOperation = 'source-over';
  }

  // Reflet spéculaire principal.
  const sx = -radius * 0.38;
  const sy = -half * 0.55 - radius * 0.25;
  const spec = context.createRadialGradient(sx, sy, 0, sx, sy, radius * 0.9);
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  spec.addColorStop(0.22, 'rgba(255, 255, 255, 0.28)');
  spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = spec;
  context.fillRect(-radius, -half - radius, radius * 2, (half + radius) * 2);
  context.restore();

  // Le bout le plus proche de nous un peu plus clair.
  if (full && dz < 0) {
    shape();
    const ends = context.createLinearGradient(0, -half - radius, 0, half + radius);
    ends.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    ends.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    context.fillStyle = ends;
    context.fill();
  }

  // Liseré de lumière sur les bords.
  shape();
  const rim = context.createLinearGradient(-radius, -half - radius, radius, half + radius);
  rim.addColorStop(0, `rgba(255, 255, 255, ${0.65 + glow * 0.3})`);
  rim.addColorStop(0.5, rgba(light, 0.35 + glow * 0.3));
  rim.addColorStop(1, rgba(color, 0.55 + glow * 0.35));
  context.strokeStyle = rim;
  context.lineWidth = 1.2 + glow * 0.6;
  context.stroke();

  // Éclats : de petites étoiles à quatre branches qui scintillent sur la surface.
  if (full) {
    const sparks = [[-0.45, -0.55, 0], [0.4, -0.1, 2.1], [-0.15, 0.5, 4.2], [0.55, 0.75, 1.3]];
    context.globalCompositeOperation = 'lighter';
    for (const [u, v, phase] of sparks) {
      const twinkle = Math.max(0, Math.sin(time * 1.7 + phase)) ** 3;
      const a = 0.15 + twinkle * (0.75 + glow * 0.1);
      const size = radius * (0.12 + twinkle * 0.18);
      const px = u * radius;
      const py = v * (half + radius * 0.5);
      context.fillStyle = `rgba(255, 255, 255, ${a})`;
      context.beginPath();
      context.moveTo(px, py - size);
      context.lineTo(px + size * 0.18, py - size * 0.18);
      context.lineTo(px + size, py);
      context.lineTo(px + size * 0.18, py + size * 0.18);
      context.lineTo(px, py + size);
      context.lineTo(px - size * 0.18, py + size * 0.18);
      context.lineTo(px - size, py);
      context.lineTo(px - size * 0.18, py - size * 0.18);
      context.closePath();
      context.fill();
    }
    context.globalCompositeOperation = 'source-over';
  }
  context.restore();
}

function pillColors() {
  const css = getComputedStyle(document.documentElement);
  return { red: rgb(css.getPropertyValue('--pill-red') || '#ff4d5e'), blue: rgb(css.getPropertyValue('--pill-blue') || '#4da3ff') };
}

// Axe de la capsule, incliné, qui tourne lentement autour de la verticale.
const axisFor = (tilt, spin) => [Math.sin(tilt) * Math.cos(spin), Math.cos(tilt), Math.sin(tilt) * Math.sin(spin)];

// Une seule pilule de cristal, décorative (carte de profil) : même matière que la scène.
// Mouvement réduit : une image fixe. Onglet caché : arrêt.
export function startCrystal(canvas, pill, { reduced }) {
  const context = canvas.getContext('2d');
  const color = pillColors()[pill];
  if (!context || !color) return;
  let frame = 0;
  let last = 0;
  let time = 0;

  function draw() {
    const size = canvas.clientWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = Math.round(size * dpr);
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, size, size);
    const still = reduced.matches;
    const length = size * 0.7;   // le reste laisse la place au halo
    drawCapsule(context, {
      x: size / 2, y: size / 2, radius: length / 4.6, length, color, glow: 0.2,
      axis: still ? axisFor(1.05, 0.5) : axisFor(1.05 + 0.08 * Math.sin(time * 0.3), 0.5 + time * 0.35),
      pulse: still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 1.3), time: still ? 0.6 : time,
    });
  }
  function tick(now) {
    frame = 0;
    time += last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    draw();
    schedule();
  }
  function schedule() {
    if (!frame && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
  }
  function restart() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    draw();
    schedule();
  }
  document.addEventListener('visibilitychange', restart);
  reduced.addEventListener('change', restart);
  window.addEventListener('resize', draw);
  restart();
}

export function startPills(canvas, buttons, { reduced }) {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const colors = pillColors();
  const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const state = new Map(buttons.map((button, index) => [button, { glow: 0, target: 0, phase: index * 2.1, spin: index * 1.3 }]));
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  let dpr = 1;
  let frame = 0;
  let last = 0;
  let time = 0;
  let stopped = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    draw();
  }

  function draw() {
    const area = canvas.getBoundingClientRect();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, area.width, area.height);
    for (const button of buttons) {
      if (button.hidden) continue;
      const s = state.get(button);
      const rect = button.getBoundingClientRect();
      const radius = Math.max(12, Math.min(26, rect.width * 0.12));
      const length = radius * 4.6;
      const lift = reduced.matches ? 0 : Math.sin(time * 0.9 + s.phase) * 6;
      const x = rect.left - area.left + rect.width / 2 + parallax.x * 10;
      const baseY = rect.top - area.top + Math.min(rect.height * 0.36, length * 0.75 + 8);
      const y = baseY + lift + parallax.y * 6;
      // Axe incliné qui tourne lentement autour de la verticale.
      const spin = reduced.matches ? s.spin : s.spin + time * 0.35;
      const tilt = 1.05 + (reduced.matches ? 0 : 0.08 * Math.sin(time * 0.3 + s.phase)) + parallax.x * 0.08;
      const axis = axisFor(tilt, spin);
      const color = colors[button.dataset.pill];
      const scale = 1 + s.glow * 0.06;

      // Ombre douce sur le sol invisible : plus petite quand la pilule monte.
      const floor = baseY + length * 0.62;
      const shadow = context.createRadialGradient(x, floor, 0, x, floor, radius * 2.4);
      shadow.addColorStop(0, `rgba(0, 0, 0, ${0.55 - lift * 0.02})`);
      shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.save();
      context.translate(x, floor);
      context.scale(1, 0.28);
      context.translate(-x, -floor);
      context.fillStyle = shadow;
      context.beginPath();
      context.arc(x, floor, radius * 2.4, 0, Math.PI * 2);
      context.fill();
      context.restore();

      // Léger reflet sous le sol, limité à une bande courte pour ne pas toucher le libellé.
      context.save();
      context.beginPath();
      context.rect(x - length, floor, length * 2, length * 0.4);
      context.clip();
      context.translate(0, floor * 2);
      context.scale(1, -1);
      drawCapsule(context, { x, y, radius: radius * scale, length: length * scale, axis, color, glow: 0, alpha: 0.09, full: false });
      context.restore();
      // Le reflet s'efface vers le bas (le canvas ne contient que les pilules).
      const fade = context.createLinearGradient(0, floor + length * 0.1, 0, floor + length * 0.4);
      fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      fade.addColorStop(1, 'rgba(0, 0, 0, 1)');
      context.save();
      context.globalCompositeOperation = 'destination-out';
      context.fillStyle = fade;
      context.fillRect(x - length, floor + length * 0.1, length * 2, length * 0.3 + 1);
      context.restore();

      const pulse = reduced.matches ? 0.5 : 0.5 + 0.5 * Math.sin(time * 1.3 + s.phase);
      drawCapsule(context, { x, y, radius: radius * scale, length: length * scale, axis, color, glow: s.glow, pulse, time: reduced.matches ? 0.6 : time });
    }
  }

  function tick(now) {
    frame = 0;
    if (stopped) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    let moving = false;
    for (const s of state.values()) {
      s.glow += (s.target - s.glow) * Math.min(1, dt * 8);
      if (Math.abs(s.target - s.glow) > 0.01) moving = true;
    }
    parallax.x += (parallax.tx - parallax.x) * Math.min(1, dt * 3);
    parallax.y += (parallax.ty - parallax.y) * Math.min(1, dt * 3);
    draw();
    if (!reduced.matches || moving) schedule();
  }

  const schedule = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(tick); };

  // La pilule ciblée (survol, focus, toucher) s'illumine. En mouvement réduit : sans transition.
  function highlight(button, on) {
    const s = state.get(button);
    s.target = on ? 1 : 0;
    if (reduced.matches) { s.glow = s.target; draw(); } else schedule();
  }
  for (const button of buttons) {
    button.addEventListener('focus', () => highlight(button, true));
    button.addEventListener('blur', () => highlight(button, false));
    button.addEventListener('pointerenter', () => highlight(button, true));
    button.addEventListener('pointerleave', () => { if (document.activeElement !== button) highlight(button, false); });
  }

  window.addEventListener('pointermove', (event) => {
    if (!pointer.matches || reduced.matches || event.pointerType !== 'mouse') return;
    parallax.tx = event.clientX / window.innerWidth - 0.5;
    parallax.ty = event.clientY / window.innerHeight - 0.5;
  }, { passive: true });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = 0; if (!document.hidden && !reduced.matches) schedule(); });
  reduced.addEventListener('change', () => { parallax.tx = parallax.ty = parallax.x = parallax.y = 0; resize(); schedule(); });

  resize();
  schedule();
  return {
    redraw: resize,
    stop() { stopped = true; cancelAnimationFrame(frame); },
  };
}
