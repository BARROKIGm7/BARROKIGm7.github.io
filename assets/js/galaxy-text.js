// Texte galactique : une vraie photo de galaxie ou de nébuleuse (NASA, ESA ; docs/CREDITS.md) à
// l'intérieur des lettres, qui glisse très lentement. L'image de chaque texte est donnée par data-photo.
// Une petite toile par texte, posée sur le vrai texte : il reste dans la page pour les lecteurs
// d'écran, et s'affiche tel quel sans JavaScript, sans l'image ou en contraste forcé.
// La photo garde ses zones sombres : c'est le liseré lumineux qui rend les lettres lisibles partout.
// Survol ou toucher : la photo tourne un peu. Mouvement réduit : photo fixe. Onglet caché ou
// texte hors de l'écran : arrêt.

const PAD = 12;                     // place autour des lettres pour le halo
const FRAME_MS = 66;                // glissement lent : 15 images par seconde suffisent
const TOUCH_MS = 2500;
const TURN = 0.12;                  // rotation au survol, en radians au plus
const ROOM = 1.3;                   // la photo est plus large que le texte : la place de glisser

// Grandes lettres un peu épaissies : la photo se voit mieux. Les petites se toucheraient.
const thicken = (size) => (size > 40 ? size / 24 : 0.4);

export async function startGalaxyText(titles, { reduced }) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const items = [...titles].map((title, index) => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'galaxy-text-label';
    label.append(...title.childNodes);
    title.append(label, canvas);
    return { title, label, canvas, context: canvas.getContext('2d'), index, visible: false, spin: 0, spinTarget: 0, turn: 0, size: '' };
  }).filter((item) => item.context);
  if (!items.length) return;

  // Les lettres sont lues une fois la police chargée ; sinon elles auraient la forme d'une autre.
  await document.fonts.load(`800 40px ${getComputedStyle(items[0].label).fontFamily}`, 'Galaxies').catch(() => {});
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
    draw(item);
  }

  function draw(item) {
    const { context: pen, width, height, index } = item;
    if (!item.shape || !item.photo) return;
    // La photo couvre toujours le texte, même tournée : elle glisse dans la place qui reste.
    const { naturalWidth, naturalHeight } = item.photo;
    const spanX = width + height * TURN, spanY = height + width * TURN;
    const scale = Math.max((spanX * ROOM) / naturalWidth, (spanY * ROOM) / naturalHeight);
    const photoWidth = naturalWidth * scale, photoHeight = naturalHeight * scale;
    const x = photoWidth / 2 + Math.sin(time * 0.05 + index * 1.9) * (photoWidth - spanX) / 2;
    const y = photoHeight / 2 + Math.sin(time * 0.037 + index * 2.7) * (photoHeight - spanY) / 2 * 0.6;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'copy';
    pen.drawImage(item.shape, 0, 0);
    pen.globalCompositeOperation = 'source-atop';
    pen.setTransform(dpr, 0, 0, dpr, (width / 2) * dpr, (height / 2) * dpr);
    pen.rotate(Math.sin(item.turn) * TURN);
    pen.translate(-x, -y);
    pen.drawImage(item.photo, 0, 0, photoWidth, photoHeight);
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
    // La photo n'est demandée qu'à l'approche du texte. Si elle manque, le vrai texte reste affiché.
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      const photo = new Image();
      photo.src = item.title.dataset.photo;
      try { await photo.decode(); } catch { return; }
      item.photo = photo;
      build(item);
      item.title.classList.add('galaxy-text-ready');
    }, { rootMargin: '600px' });
    near.observe(item.title);
    new ResizeObserver(() => {
      if (item.size !== `${item.label.offsetWidth}x${item.label.offsetHeight}`) build(item);
    }).observe(item.label);
  }
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  refresh();
}
