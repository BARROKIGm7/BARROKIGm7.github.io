// Texte galactique : l'intérieur des lettres est rempli d'une matière de galaxie (nébuleuse, bras de
// spirale, étoiles), générée ici, sans aucune image, qui dérive lentement à travers les lettres.
// Une petite toile par texte, posée sur le vrai texte : il reste dans la page pour les lecteurs
// d'écran, et s'affiche tel quel sans JavaScript ou en contraste forcé.
// Survol ou toucher : la matière tourne un peu. Mouvement réduit : texture fixe. Onglet caché ou
// texte hors de l'écran : arrêt.
const PAD = 12;                     // place autour des lettres pour le halo
const FRAME_MS = 66;                // dérive lente : 15 images par seconde suffisent
const TOUCH_MS = 2500;
const TILE = { width: 960, height: 560, scale: 3 };   // la nébuleuse est douce : calculée au tiers
const LIGHT_MIN = 0.24;             // luminance minimale de la matière : plus de 4,5:1 sur le fond

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

// Bruit de valeur lissé, sur plusieurs échelles.
function makeNoise() {
  const table = Float32Array.from({ length: 4096 }, Math.random);
  const at = (x, y) => table[((y & 63) << 6) | (x & 63)];
  const value = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const u = smooth(x - x0), v = smooth(y - y0);
    return mix(mix(at(x0, y0), at(x0 + 1, y0), u), mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), u), v);
  };
  return (x, y) => value(x, y) * 0.53 + value(x * 2.1 + 9, y * 2.1) * 0.27 + value(x * 4.3, y * 4.3 + 5) * 0.13 + value(x * 9, y * 9) * 0.07;
}

const BLUE = [0.16, 0.42, 1], VIOLET = [0.5, 0.22, 0.98], PINK = [1, 0.3, 0.72], WHITE = [1, 0.95, 1];

// La matière, peinte une seule fois et partagée par tous les textes de la page.
function paintMatter(dpr) {
  const { width, height, scale } = TILE;
  const cloud = document.createElement('canvas');
  cloud.width = width / scale;
  cloud.height = height / scale;
  const pen = cloud.getContext('2d');
  const image = pen.createImageData(cloud.width, cloud.height);
  const noise = makeNoise();
  const spirals = [[0.27, 0.5], [0.72, 0.46]].map(([x, y], index) => ({
    x: x * width, y: y * height, turn: Math.random() * 6.28, sense: index ? 1 : -1,
  }));
  for (let j = 0; j < cloud.height; j += 1) {
    for (let i = 0; i < cloud.width; i += 1) {
      const x = i * scale, y = j * scale;
      // Le bruit se tord lui-même : filaments et volutes.
      const warp = noise(x / 90, y / 90);
      const gas = noise(x / 30 + warp * 3.6, y / 30 - warp * 2.8);
      const tone = noise(x / 105 + 20 + warp, y / 105 + 7);
      let arms = 0, core = 0;
      for (const s of spirals) {
        const dx = x - s.x, dy = (y - s.y) * 1.5;
        const r = Math.hypot(dx, dy);
        const wave = Math.cos(2 * (Math.atan2(dy, dx) * s.sense - Math.log(r / 9 + 1) * 2.7 + s.turn));
        arms = Math.max(arms, smooth((wave + 0.25) / 1.1) * Math.exp(-r / 150) * (0.55 + gas));
        core = Math.max(core, Math.exp(-((r / 24) ** 2)));
      }
      const pink = smooth((tone - 0.5) / 0.16), blue = smooth((0.5 - tone) / 0.14);
      const light = 0.5 + 0.95 * smooth((gas - 0.34) / 0.4);
      const glow = Math.min(1, smooth((gas - 0.55) / 0.2) * 0.7 + arms * 0.75 + core);
      const hue = [0, 1, 2].map((k) => mix(mix(VIOLET[k], BLUE[k], blue), PINK[k], pink));
      const color = hue.map((v, k) => Math.min(1, mix(v * light, WHITE[k], glow)));
      // Les creux restent lisibles : éclaircis dans leur propre couleur, jamais vers le noir.
      const pale = hue.map((v) => mix(v, 1, 0.5));
      const lum = luminance(...color);
      const lift = lum < LIGHT_MIN ? Math.min(1, ((LIGHT_MIN - lum) / (luminance(...pale) - lum)) * 1.25) : 0;
      const o = (j * cloud.width + i) * 4;
      color.forEach((v, k) => { image.data[o + k] = 255 * mix(v, pale[k], lift); });
      image.data[o + 3] = 255;
    }
  }
  pen.putImageData(image, 0, 0);

  const matter = document.createElement('canvas');
  matter.width = width * dpr;
  matter.height = height * dpr;
  const ink = matter.getContext('2d');
  ink.imageSmoothingQuality = 'high';
  ink.scale(dpr, dpr);
  ink.drawImage(cloud, 0, 0, width, height);
  ink.fillStyle = '#ffffff';
  for (let i = 0; i < 5200; i += 1) {
    ink.globalAlpha = 0.35 + Math.random() * 0.65;
    const size = 0.3 + Math.random() ** 3 * 0.8;
    ink.beginPath();
    ink.arc(Math.random() * width, Math.random() * height, size, 0, Math.PI * 2);
    ink.fill();
  }
  const sparks = Array.from({ length: 420 }, () => ({
    x: Math.random() * width, y: Math.random() * height, size: 0.7 + Math.random() * 0.9,
    speed: 0.8 + Math.random() * 1.8, phase: Math.random() * 6.28,
  }));
  return { matter, sparks };
}

export async function startGalaxyText(titles, { reduced }) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const items = [...titles].map((title, index) => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'galaxy-text-label';
    label.append(...title.childNodes);
    title.append(label, canvas);
    return { title, label, canvas, context: canvas.getContext('2d'), index, visible: true, spin: 0, spinTarget: 0, turn: 0, size: '' };
  }).filter((item) => item.context);
  if (!items.length) return;

  // Les lettres sont lues une fois la police chargée ; sinon elles auraient la forme d'une autre.
  await document.fonts.load(`800 40px ${getComputedStyle(items[0].label).fontFamily}`, 'Galaxies').catch(() => {});
  const { matter, sparks } = paintMatter(dpr);
  let time = 20 + Math.random() * 200;
  let timer = 0;
  let last = 0;

  // Prépare les lettres : la forme pleine, puis le liseré clair et le halo sombre.
  function build(item) {
    const box = item.label.getBoundingClientRect();
    const style = getComputedStyle(item.label);
    if (!box.width) return;
    item.size = `${item.label.offsetWidth}x${item.label.offsetHeight}`;
    item.width = Math.ceil(box.width) + PAD * 2;
    item.height = Math.ceil(box.height) + PAD * 2;
    item.canvas.width = Math.round(item.width * dpr);
    item.canvas.height = Math.round(item.height * dpr);
    item.canvas.style.width = `${item.width}px`;
    item.canvas.style.height = `${item.height}px`;
    const sheet = (paint) => {
      const layer = document.createElement('canvas');
      layer.width = item.canvas.width;
      layer.height = item.canvas.height;
      const pen = layer.getContext('2d');
      pen.scale(dpr, dpr);
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      pen.textBaseline = 'middle';
      pen.lineJoin = 'round';
      paint(pen, item.label.textContent.trim(), PAD, item.height / 2);
      return layer;
    };
    item.shape = sheet((pen, ...at) => pen.fillText(...at));
    item.rim = sheet((pen, ...at) => {
      pen.strokeStyle = 'rgb(236 228 255 / 0.8)';
      pen.lineWidth = Math.max(0.6, parseFloat(style.fontSize) / 62);
      pen.strokeText(...at);
    });
    item.halo = sheet((pen, ...at) => {
      pen.shadowColor = '#020308';
      pen.shadowBlur = 9 * dpr;
      pen.fillStyle = '#020308';
      for (let i = 0; i < 3; i += 1) pen.fillText(...at);
    });
    draw(item);
  }

  function draw(item) {
    const { context: pen, width, height, index } = item;
    if (!item.shape) return;
    // La fenêtre du texte se promène lentement dans la matière, sans jamais en atteindre le bord.
    const reachX = Math.max(0, (TILE.width - width) / 2 - 40);
    const reachY = Math.max(0, (TILE.height - height) / 2 - 90);
    const x = TILE.width / 2 + Math.sin(time * 0.021 + index * 1.9) * reachX;
    const y = TILE.height / 2 + Math.sin(time * 0.033 + index * 2.7) * reachY;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'copy';
    pen.drawImage(item.shape, 0, 0);
    pen.globalCompositeOperation = 'source-atop';
    pen.setTransform(dpr, 0, 0, dpr, (width / 2) * dpr, (height / 2) * dpr);
    pen.rotate(Math.sin(item.turn) * 0.22);
    pen.translate(-x, -y);
    pen.drawImage(matter, 0, 0, TILE.width, TILE.height);
    pen.fillStyle = '#ffffff';
    for (const star of sparks) {
      if (Math.abs(star.x - x) > width / 2 || Math.abs(star.y - y) > height / 2) continue;
      const shine = Math.max(0, Math.sin(time * star.speed + star.phase));
      if (shine < 0.05) continue;
      pen.globalAlpha = shine * 0.28;
      pen.beginPath(); pen.arc(star.x, star.y, star.size * 2.6, 0, Math.PI * 2); pen.fill();
      pen.globalAlpha = shine;
      pen.beginPath(); pen.arc(star.x, star.y, star.size, 0, Math.PI * 2); pen.fill();
    }
    pen.globalAlpha = 1;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalCompositeOperation = 'source-over';
    pen.drawImage(item.rim, 0, 0);
    pen.globalCompositeOperation = 'destination-over';
    pen.drawImage(item.halo, 0, 0);
  }

  // Une seule minuterie pour tous les textes : le navigateur dort entre deux images.
  function tick() {
    timer = 0;
    if (document.hidden || reduced.matches) return;
    const now = performance.now();
    const dt = last ? Math.min(0.2, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    for (const item of items) {
      item.spin += (item.spinTarget - item.spin) * Math.min(1, dt * 3);
      item.turn += item.spin * dt * 0.9;
      if (item.visible) draw(item);
    }
    schedule();
  }
  function schedule() {
    if (timer || document.hidden || reduced.matches || !items.some((item) => item.visible)) return;
    timer = setTimeout(() => requestAnimationFrame(tick), FRAME_MS);
  }
  function refresh() { last = 0; schedule(); }

  for (const item of items) {
    let touchTimer = 0;
    item.title.addEventListener('pointerenter', () => { clearTimeout(touchTimer); item.spinTarget = 1; });
    item.title.addEventListener('pointerleave', ({ pointerType }) => {
      clearTimeout(touchTimer);
      if (pointerType === 'mouse') item.spinTarget = 0;
      else touchTimer = setTimeout(() => { item.spinTarget = 0; }, TOUCH_MS);
    });
    new IntersectionObserver(([entry]) => { item.visible = entry.isIntersecting; refresh(); }).observe(item.title);
    build(item);
    item.title.classList.add('galaxy-text-ready');
    new ResizeObserver(() => {
      if (item.size !== `${item.label.offsetWidth}x${item.label.offsetHeight}`) build(item);
    }).observe(item.label);
  }
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  refresh();
}
