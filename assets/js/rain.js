// Pluie de caractères décorative. Coupée si prefers-reduced-motion, en pause si l'onglet est caché.
const GLYPHS = '01アイウエオカキクケコサシスセソタチツテトπ<>[]{}/*+=';
const CELL = 18;
const FRAME_MS = 60;
const SMALL_SCREEN = '(max-width: 767px), (max-height: 480px)'; // pluie allégée

export function startRain(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const theme = getComputedStyle(document.documentElement);
  const background = theme.getPropertyValue('--bg').trim();
  const accent = theme.getPropertyValue('--accent').trim();
  const smallScreen = window.matchMedia(SMALL_SCREEN);
  let spacing = CELL;
  let drops = [];
  let frameId = 0;
  let lastFrame = 0;

  function resize() {
    // Sur mobile, la barre d'adresse change la hauteur au défilement : inutile de tout redessiner.
    if (canvas.width === window.innerWidth && canvas.height >= window.innerHeight) return;
    spacing = smallScreen.matches ? CELL * 2 : CELL;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const rows = Math.ceil(canvas.height / CELL);
    drops = Array.from({ length: Math.ceil(canvas.width / spacing) }, () => Math.floor(Math.random() * rows));
  }

  function draw(now) {
    frameId = requestAnimationFrame(draw);
    if (now - lastFrame < (smallScreen.matches ? FRAME_MS * 2 : FRAME_MS)) return;
    lastFrame = now;

    context.globalAlpha = 0.09;
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalAlpha = 1;
    context.fillStyle = accent;
    context.font = `${CELL - 3}px monospace`;

    drops.forEach((row, column) => {
      const glyph = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      context.fillText(glyph, column * spacing, row * CELL);
      const finished = row * CELL > canvas.height && Math.random() > 0.97;
      drops[column] = finished ? 0 : row + 1;
    });
  }

  function update() {
    cancelAnimationFrame(frameId);
    canvas.hidden = reducedMotion.matches;
    if (!reducedMotion.matches && !document.hidden) frameId = requestAnimationFrame(draw);
  }

  resize();
  update();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
}
