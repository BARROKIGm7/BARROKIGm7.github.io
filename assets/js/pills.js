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
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

// Capsule dont l'axe pointe dans la direction 3D (dx, dy, dz) : projetée, c'est un « stade »
// orienté, plus court quand l'axe fuit vers l'écran.
function drawCapsule(context, { x, y, radius, length, axis, color, glow, alpha = 1 }) {
  const [dx, dy, dz] = axis;
  const projected = Math.hypot(dx, dy) || 1e-6;
  const half = Math.max(0, (length / 2 - radius) * projected);
  const angle = Math.atan2(dx, dy);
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

  // Corps : dégradé cylindrique (lumière venant d'en haut à gauche).
  const body = context.createLinearGradient(-radius, 0, radius, 0);
  body.addColorStop(0, mix(color, BLACK, 0.7));
  body.addColorStop(0.22, mix(color, BLACK, 0.15));
  body.addColorStop(0.4, mix(color, WHITE, 0.28));
  body.addColorStop(0.58, mix(color, BLACK, 0.05));
  body.addColorStop(1, mix(color, BLACK, 0.78));
  context.shadowColor = mix(color, WHITE, 0.1);
  context.shadowBlur = 14 + glow * 34;
  shape();
  context.fillStyle = body;
  context.fill();
  context.shadowBlur = 0;

  // Bout le plus proche de nous un peu plus clair, l'autre dans l'ombre.
  const near = dz > 0 ? -1 : 1;
  const ends = context.createLinearGradient(0, -half - radius, 0, half + radius);
  ends.addColorStop(0, `rgba(255, 255, 255, ${near < 0 ? 0.1 : 0})`);
  ends.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  ends.addColorStop(1, `rgba(0, 0, 0, ${near < 0 ? 0.35 : 0.15})`);
  shape();
  context.fillStyle = ends;
  context.fill();

  // Reflet spéculaire.
  const sx = -radius * 0.38;
  const sy = -half * 0.55 - radius * 0.25;
  const spec = context.createRadialGradient(sx, sy, 0, sx, sy, radius * 0.95);
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
  spec.addColorStop(0.25, 'rgba(255, 255, 255, 0.25)');
  spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
  shape();
  context.fillStyle = spec;
  context.fill();

  // Jointure de la capsule et liseré fin.
  context.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-radius * 0.98, 0);
  context.lineTo(radius * 0.98, 0);
  context.stroke();
  shape();
  context.strokeStyle = `rgba(255, 255, 255, ${0.1 + glow * 0.25})`;
  context.stroke();
  context.restore();
}

export function startPills(canvas, buttons, { reduced }) {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const css = getComputedStyle(document.documentElement);
  const colors = { red: rgb(css.getPropertyValue('--pill-red') || '#ff4d5e'), blue: rgb(css.getPropertyValue('--pill-blue') || '#4da3ff') };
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
      const axis = [Math.sin(tilt) * Math.cos(spin), Math.cos(tilt), Math.sin(tilt) * Math.sin(spin)];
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
      drawCapsule(context, { x, y, radius: radius * scale, length: length * scale, axis, color, glow: 0, alpha: 0.09 });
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

      drawCapsule(context, { x, y, radius: radius * scale, length: length * scale, axis, color, glow: s.glow });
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
