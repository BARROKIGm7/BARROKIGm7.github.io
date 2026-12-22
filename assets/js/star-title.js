// Titre galactique : les lettres sont formées d'étoiles et de minuscules galaxies, sur une seule
// toile posée par-dessus le vrai texte (qui reste dans la page pour les lecteurs d'écran, et
// s'affiche tel quel sans JavaScript ou en contraste forcé).
// Scintillement doux ; survol ou toucher : les points tournent un peu, en spirale, autour de leur
// lettre. Mouvement réduit : image fixe. Onglet caché ou titre hors de l'écran : arrêt.
const COLORS = ['#8ab8ff', '#b9a2ff', '#ff9fdc', '#ffffff'];   // toutes au-delà de 4,5:1 sur le fond
const PAD = 12;            // place autour des lettres pour les halos
const REST_MS = 80;        // au repos, le scintillement est lent : 12 images par seconde suffisent
const SPIN_MS = 33;        // en spirale : 30
const TOUCH_MS = 2500;

export function startStarTitle(title, { reduced }) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;
  canvas.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'star-text';
  label.append(...title.childNodes);
  title.append(label, canvas);

  // Halo doux de chaque couleur, dessiné une seule fois.
  const halos = COLORS.map((color) => {
    const sprite = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
    const pen = sprite.getContext('2d');
    const glow = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, color);
    glow.addColorStop(0.35, `${color}66`);
    glow.addColorStop(1, `${color}00`);
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 64, 64);
    return sprite;
  });

  let stars = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let timer = 0;
  let last = 0;
  let time = 0;
  let spin = 0;            // 0 : au repos, 1 : spirale
  let spinTarget = 0;
  let visible = true;
  let touchTimer = 0;

  // Dessine le texte hors écran, puis place un point par petite case couverte par une lettre.
  function build() {
    const box = label.getBoundingClientRect();
    const style = getComputedStyle(label);
    const size = parseFloat(style.fontSize);
    if (!box.width || !size) return;
    width = Math.ceil(box.width) + PAD * 2;
    height = Math.ceil(box.height) + PAD * 2;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const text = label.textContent.trim();
    const mask = document.createElement('canvas');
    mask.width = width * 2;
    mask.height = height * 2;
    const ink = mask.getContext('2d', { willReadFrequently: true });
    ink.scale(2, 2);
    ink.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    ink.textBaseline = 'middle';
    ink.fillText(text, PAD, height / 2);
    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
    const covered = (x, y) => pixels[(Math.round(y * 2) * mask.width + Math.round(x * 2)) * 4 + 3] > 110;

    const letter = ink.measureText(text).width / text.length;   // police à chasse fixe
    const step = Math.max(1.5, size / 26);
    stars = [];
    for (let y = PAD / 2; y < height - PAD / 2; y += step) {
      for (let x = PAD / 2; x < width - PAD / 2; x += step) {
        const px = x + (Math.random() - 0.5) * step * 0.7;
        const py = y + (Math.random() - 0.5) * step * 0.7;
        if (!covered(px, py)) continue;
        const cx = PAD + (Math.floor((px - PAD) / letter) + 0.5) * letter;
        const cy = height / 2;
        // Nappes de couleur qui glissent d'une lettre à l'autre, avec quelques étoiles blanches.
        const hue = Math.sin(px / letter * 1.1 + py / size * 2) + Math.random() * 0.9 - 0.45;
        const chance = Math.random();
        stars.push({
          x: px, y: py,
          distance: Math.hypot(px - cx, py - cy), angle: Math.atan2(py - cy, px - cx), cx, cy,
          color: chance < 0.2 ? 3 : hue < -0.35 ? 0 : hue < 0.4 ? 1 : 2,
          radius: step * (0.5 + Math.random() * 0.22), phase: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 1.6,
          kind: chance > 0.992 ? 'galaxy' : chance > 0.965 ? 'bright' : chance > 0.85 ? 'twinkling' : 'star',
        });
      }
    }
    draw();
  }

  // Une minuscule galaxie : un disque de lumière incliné et deux bras fins autour d'un cœur blanc.
  function drawGalaxy(x, y, radius, turn, halo) {
    context.save();
    context.translate(x, y);
    context.rotate(-0.4);
    context.scale(1, 0.55);
    context.drawImage(halo, -radius * 1.7, -radius * 1.7, radius * 3.4, radius * 3.4);
    context.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    context.lineWidth = radius * 0.2;
    context.lineCap = 'round';
    context.beginPath();
    for (const arm of [0, Math.PI]) {
      for (let i = 0; i <= 12; i += 1) {
        const a = arm + turn + i * 0.24;
        const r = radius * (0.25 + i / 16);
        if (i) context.lineTo(Math.cos(a) * r, Math.sin(a) * r); else context.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    }
    context.stroke();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  // Spirale légère : le retard augmente avec la distance au centre de la lettre.
  function place(star) {
    if (spin < 0.01) return [star.x, star.y];
    const angle = star.angle + spin * 0.13 * Math.sin(time * 1.6 - star.distance * 0.14);
    return [star.cx + Math.cos(angle) * star.distance, star.cy + Math.sin(angle) * star.distance];
  }

  // Un seul tracé par couleur pour toutes les étoiles : beaucoup moins coûteux qu'un par étoile.
  function fillStars() {
    const paths = COLORS.map(() => new Path2D());
    for (const star of stars) {
      const [x, y] = place(star);
      paths[star.color].moveTo(x + star.radius, y);
      paths[star.color].arc(x, y, star.radius, 0, Math.PI * 2);
    }
    context.globalAlpha = 0.85;
    paths.forEach((path, index) => { context.fillStyle = COLORS[index]; context.fill(path); });
  }

  function draw() {
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    fillStars();

    // Par-dessus : les étoiles qui scintillent, les plus vives avec leur halo, et les galaxies.
    for (const star of stars) {
      if (star.kind === 'star') continue;
      const [x, y] = place(star);
      const twinkle = 0.5 + 0.5 * Math.sin(time * star.speed + star.phase);
      if (star.kind === 'galaxy') {
        context.globalAlpha = 0.75 + 0.25 * twinkle;
        drawGalaxy(x, y, star.radius * 4, time * 0.5 + star.phase, halos[star.color]);
        continue;
      }
      if (star.kind === 'bright') {
        const reach = star.radius * (5 + twinkle * 2);
        context.globalAlpha = 0.35 + 0.35 * twinkle;
        context.drawImage(halos[star.color], x - reach, y - reach, reach * 2, reach * 2);
      }
      context.globalAlpha = star.kind === 'bright' ? 1 : twinkle;
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(x, y, star.radius * (star.kind === 'bright' ? 1.35 : 1.1), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  // Une minuterie plutôt qu'un réveil à chaque image de l'écran : le navigateur dort entre deux.
  function tick() {
    timer = 0;
    if (document.hidden || reduced.matches) return;   // arrêté entre-temps
    const now = performance.now();
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    spin += (spinTarget - spin) * Math.min(1, dt * 4);
    draw();
    schedule();
  }
  function schedule() {
    if (timer || !visible || document.hidden || reduced.matches) return;
    timer = setTimeout(() => requestAnimationFrame(tick), spin > 0.01 || spinTarget ? SPIN_MS : REST_MS);
  }
  function refresh() {
    if (reduced.matches) { spin = spinTarget = 0; draw(); }
    last = 0;
    schedule();
  }

  title.addEventListener('pointerenter', () => { clearTimeout(touchTimer); spinTarget = 1; });
  title.addEventListener('pointerleave', ({ pointerType }) => {
    clearTimeout(touchTimer);
    if (pointerType === 'mouse') spinTarget = 0;
    else touchTimer = setTimeout(() => { spinTarget = 0; }, TOUCH_MS);
  });
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); }).observe(title);

  // Les lettres sont lues une fois la police chargée ; sinon elles auraient la forme d'une autre.
  document.fonts.load(`800 40px ${getComputedStyle(label).fontFamily}`, label.textContent).catch(() => {}).then(() => {
    build();
    title.classList.add('star-ready');
    let known = `${label.offsetWidth}x${label.offsetHeight}`;
    new ResizeObserver(() => {
      const now = `${label.offsetWidth}x${label.offsetHeight}`;
      if (now !== known) { known = now; build(); }
    }).observe(label);
    refresh();
  });
}
