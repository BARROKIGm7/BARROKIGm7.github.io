// Texte galactique : de vraies photos de galaxies et de nébuleuses (NASA, ESA ; docs/CREDITS.md) vivent à
// l'intérieur des lettres. Elles tournent très lentement, se resserrent ou s'ouvrent, et passent de l'une
// à l'autre en fondu ; des étoiles s'y rassemblent en spirale, en amas ou en anneau, scintillent, et
// quelques-unes s'échappent. Chaque texte commence par sa photo, donnée par data-photo.
// Une petite toile par texte, posée sur le vrai texte : il reste dans la page pour les lecteurs
// d'écran, et s'affiche tel quel sans JavaScript, sans l'image ou en contraste forcé.
// La photo garde ses zones sombres : c'est le liseré lumineux qui rend les lettres lisibles partout.
// Survol ou toucher : la rotation accélère un peu. Mouvement réduit : une seule photo, fixe. Onglet
// caché ou texte hors de l'écran : arrêt.

const PAD = 26;                     // place autour des lettres pour le halo et les étoiles qui s'échappent
const FRAME_MS = 60;                // tout est lent : une quinzaine d'images par seconde suffisent
const TOUCH_MS = 2500;
const TURN = 0.022;                 // rotation de la photo, en radians par seconde
const PHOTO_S = 16;                 // durée d'une photo, fondu compris
const FADE_S = 6;
const FORM_S = 13;                  // durée d'une forme d'étoiles (spirale, amas, anneau), passage compris
const MORPH_S = 6;
const TAU = Math.PI * 2;
const STARS = ['#ffffff', '#cfe0ff', '#ffe3c4', '#ecd2ff'];

const smooth = (value) => { const t = Math.min(1, Math.max(0, value)); return t * t * (3 - 2 * t); };
const between = (min, max) => min + Math.random() * (max - min);

// Où se place une étoile dans chaque forme, dans un disque de rayon 1.
const FORMS = [
  (star) => [star.u, star.arm * Math.PI + star.u * 5.4 + star.jitter],
  (star) => [star.u * star.u * 0.55, star.a],
  (star) => [0.72 + star.jitter * 0.45, star.a],
];

// Grandes lettres un peu épaissies : la photo se voit mieux. Les petites se toucheraient.
const thicken = (size) => (size > 40 ? size / 24 : 0.4);

export async function startGalaxyText(titles, { reduced }) {
  if (navigator.connection?.saveData) return;   // économie de données demandée : le texte simple, sans photo
  const small = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  // Deux tailles par photo : 640 px sur téléphone, même tenu en largeur, 1024 px au-delà. C'est la taille de l'écran qui
  // décide, pas sa densité : presque tous les téléphones sont denses, et prendraient la grande avec un srcset ordinaire.
  const phone = window.matchMedia('(max-width: 767px), (max-height: 500px) and (pointer: coarse)').matches;
  const sized = (url) => (phone ? url.replace(/\.webp$/, '-640.webp') : url);
  // Les photos sont partagées par tous les textes : aucune n'est demandée deux fois.
  const photos = new Map();
  const load = (url) => {
    if (!photos.has(url)) {
      const entry = { image: null };
      const image = new Image();
      image.src = sized(url);
      entry.ready = image.decode().then(() => { entry.image = image; return true; }, () => false);
      photos.set(url, entry);
    }
    return photos.get(url);
  };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const items = [...titles].map((title, index) => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'galaxy-text-label';
    label.append(...title.childNodes);
    title.append(label, canvas);
    return { title, label, canvas, context: canvas.getContext('2d'), index, visible: false, spin: 0, spinTarget: 0, turn: 0, size: '', sparks: [] };
  }).filter((item) => item.context);
  if (!items.length) return;

  // Les lettres sont lues une fois la police chargée ; sinon elles auraient la forme d'une autre.
  await document.fonts.load(`800 40px ${getComputedStyle(items[0].label).fontFamily}`, 'Galaxies').catch(() => {});
  const urls = [...new Set(items.map(({ title }) => title.dataset.photo))];
  let time = 0;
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
      pen.lineWidth = thicken(parseFloat(style.fontSize));
      paint(pen, item.label.textContent.trim(), PAD, item.height / 2);
      return layer;
    };
    item.shape = sheet((pen, ...at) => { pen.fillText(...at); pen.strokeText(...at); });
    item.rim = sheet((pen, ...at) => {
      // Le contour des lettres épaissies, sans rien poser à l'intérieur.
      const edge = Math.max(1.15, parseFloat(style.fontSize) / 56);
      const thick = pen.lineWidth;
      pen.strokeStyle = '#f3edff';
      pen.lineWidth = thick + edge * 2;
      pen.strokeText(...at);
      pen.globalCompositeOperation = 'destination-out';
      pen.lineWidth = thick;
      pen.strokeText(...at);
      pen.fillText(...at);
    });
    item.halo = sheet((pen, ...at) => {
      pen.shadowColor = '#020308';
      pen.shadowBlur = 9 * dpr;
      pen.fillStyle = '#020308';
      for (let i = 0; i < 3; i += 1) pen.fillText(...at);
    });
    // Le halo coloré, qui respire sous le halo sombre.
    item.glow = sheet((pen, ...at) => {
      pen.shadowColor = '#8f6bff';
      pen.shadowBlur = 20 * dpr;
      pen.fillStyle = '#8f6bff';
      for (let i = 0; i < 2; i += 1) pen.fillText(...at);
    });
    scatter(item);
    draw(item);
  }

  // Étoiles des formes, points de départ des étincelles : tirés une fois par taille de texte.
  function scatter(item) {
    const { width, height } = item.canvas;
    const { data } = item.shape.getContext('2d').getImageData(0, 0, width, height);
    const seeds = [];
    for (let tries = 0; tries < 4000 && seeds.length < 160; tries += 1) {
      const x = Math.floor(Math.random() * width), y = Math.floor(Math.random() * height);
      if (data[(y * width + x) * 4 + 3] > 128) seeds.push([x / dpr, y / dpr]);
    }
    const count = Math.round(Math.min(130, item.width * 0.32) * (small ? 0.6 : 1));
    item.stars = Array.from({ length: count }, (_, i) => ({
      u: Math.sqrt(Math.random()), a: Math.random() * TAU, arm: i % 2, jitter: between(-0.3, 0.3),
      size: between(0.5, 1.3), color: STARS[i % STARS.length], beat: between(0.8, 2.6), phase: Math.random() * TAU }));
    item.glints = seeds.slice(0, Math.max(4, Math.round(count / 9))).map(([x, y]) => ({ x, y, beat: between(0.35, 0.9), phase: Math.random() * TAU, size: between(2, 4.2) }));
    item.seeds = seeds;
    item.sparks = [];
  }

  function draw(item) {
    const { context: pen, width, height, index } = item;
    if (!item.shape || !item.photo) return;
    const still = reduced.matches;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'copy';
    pen.drawImage(item.shape, 0, 0);
    pen.globalCompositeOperation = 'source-atop';

    // La photo du moment, puis la suivante en fondu par-dessus.
    const turnOf = Math.floor(time / PHOTO_S);
    const mix = still ? 0 : smooth((time % PHOTO_S - (PHOTO_S - FADE_S)) / FADE_S);
    const photoAt = (step) => photos.get(urls[(index + step) % urls.length])?.image;
    paintPhoto(item, (!still && photoAt(turnOf)) || item.photo, still ? 0 : turnOf);
    if (mix > 0 && photoAt(turnOf + 1)) { pen.globalAlpha = mix; paintPhoto(item, photoAt(turnOf + 1), turnOf + 1); }
    if (!still) paintStars(item);

    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
    pen.drawImage(item.rim, 0, 0);
    if (!still) paintSparks(item);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'destination-over';
    pen.drawImage(item.halo, 0, 0);
    pen.globalAlpha = still ? 0.5 : 0.5 + 0.28 * Math.sin(time * 0.7 + index * 1.3);
    pen.drawImage(item.glow, 0, 0);
    pen.globalAlpha = 1;
  }

  // La photo couvre toujours le texte, quel que soit son angle ; elle se resserre et s'ouvre lentement.
  function paintPhoto({ context: pen, width, height, index, turn }, photo, step) {
    const reach = Math.hypot(width, height) / 2;
    const zoom = 1.04 + 0.2 * (1 - Math.cos(time * 0.13 + index * 1.7));
    const scale = (reach * 2 * zoom) / Math.min(photo.naturalWidth, photo.naturalHeight);
    const w = photo.naturalWidth * scale, h = photo.naturalHeight * scale;
    pen.setTransform(dpr, 0, 0, dpr, (width / 2) * dpr, (height / 2) * dpr);
    pen.rotate((time * TURN + turn) * ((index + step) % 2 ? -1 : 1));
    pen.translate(Math.sin(time * 0.05 + index * 1.9) * (w / 2 - reach) * 0.6, Math.sin(time * 0.037 + index * 2.7) * (h / 2 - reach) * 0.6);
    pen.drawImage(photo, -w / 2, -h / 2, w, h);
  }

  // La matière change de forme : une spirale se resserre en amas, l'amas s'ouvre en anneau…
  function paintStars({ context: pen, width, height, index, stars, turn }) {
    const clock = time / FORM_S + index;
    const from = FORMS[Math.floor(clock) % FORMS.length], to = FORMS[(Math.floor(clock) + 1) % FORMS.length];
    const mix = smooth(((clock % 1) * FORM_S - (FORM_S - MORPH_S)) / MORPH_S);
    const spin = time * 0.11 + turn * 2;
    pen.setTransform(dpr, 0, 0, dpr, (width / 2) * dpr, (height / 2) * dpr);
    for (const star of stars) {
      const [r0, a0] = from(star), [r1, a1] = to(star);
      const x = (r0 * Math.cos(a0 + spin) * (1 - mix) + r1 * Math.cos(a1 + spin) * mix) * width * 0.5;
      const y = (r0 * Math.sin(a0 + spin) * (1 - mix) + r1 * Math.sin(a1 + spin) * mix) * height * 0.42;
      pen.globalAlpha = 0.5 + 0.5 * Math.sin(time * star.beat + star.phase);
      pen.fillStyle = star.color;
      pen.beginPath();
      pen.arc(x, y, star.size, 0, TAU);
      pen.fill();
    }
  }

  // Par-dessus : quelques éclats à quatre branches, et les étoiles qui s'échappent des lettres.
  function paintSparks({ context: pen, glints, sparks, seeds }) {
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.strokeStyle = pen.fillStyle = '#ffffff';
    pen.lineWidth = 0.8;
    for (const glint of glints) {
      const light = Math.max(0, Math.sin(time * glint.beat + glint.phase)) ** 10;
      if (light < 0.05) continue;
      const arm = glint.size * (0.5 + light);
      pen.globalAlpha = light;
      pen.beginPath();
      pen.moveTo(glint.x - arm, glint.y); pen.lineTo(glint.x + arm, glint.y);
      pen.moveTo(glint.x, glint.y - arm); pen.lineTo(glint.x, glint.y + arm);
      pen.stroke();
    }
    const most = Math.ceil(glints.length * 1.2);
    if (sparks.length < most && seeds.length && Math.random() < 0.25) {
      const [x, y] = seeds[Math.floor(Math.random() * seeds.length)];
      const angle = -Math.PI / 2 + between(-1.3, 1.3);
      const speed = between(4, 10);
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, born: time, life: between(2.5, 5), size: between(0.5, 1.1), color: STARS[Math.floor(Math.random() * STARS.length)] });
    }
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const spark = sparks[i], age = time - spark.born;
      if (age > spark.life) { sparks.splice(i, 1); continue; }
      pen.globalAlpha = Math.sin((age / spark.life) * Math.PI) * 0.9;
      pen.fillStyle = spark.color;
      pen.beginPath();
      pen.arc(spark.x + spark.vx * age, spark.y + spark.vy * age, spark.size, 0, TAU);
      pen.fill();
    }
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
      item.turn += item.spin * dt * 0.35;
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
    // La photo n'est demandée qu'à l'approche du texte. Si elle manque, le vrai texte reste affiché.
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      const own = load(item.title.dataset.photo);
      if (!await own.ready) return;   // image absente : le vrai texte reste affiché
      item.photo = own.image;
      build(item);
      item.title.classList.add('galaxy-text-ready');
    }, { rootMargin: '600px' });
    near.observe(item.title);
    new ResizeObserver(() => {
      if (item.size !== `${item.label.offsetWidth}x${item.label.offsetHeight}`) build(item);
    }).observe(item.label);
  }
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', () => { for (const item of items) draw(item); refresh(); });
  refresh();
}
