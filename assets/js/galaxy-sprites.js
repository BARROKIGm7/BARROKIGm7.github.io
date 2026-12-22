// Images de l'univers vivant, peintes par le code, une seule fois hors écran, puis réutilisées :
// galaxies, nébuleuses, disque d'accrétion. Et les silhouettes des vaisseaux, dessinées pour WAPPπY.
import { mulberry32 } from './galaxy-core.js';
import { makeNoise, mix, smooth } from './lib/noise.js';

const TAU = Math.PI * 2;

function sheet(width, height, paint) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  paint(canvas.getContext('2d'), width, height);
  return canvas;
}

function glow(pen, x, y, radius, stops) {
  const gradient = pen.createRadialGradient(x, y, 0, x, y, radius);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  pen.fillStyle = gradient;
  pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// Galaxie vue de face (galaxy.js l'incline). Spirale : bras logarithmiques ; elliptique : un halo.
function paintGalaxy(sight) {
  const rng = mulberry32(sight.seed);
  return sheet(320, 320, (pen, size) => {
    const c = size / 2;
    pen.globalCompositeOperation = 'lighter';
    if (sight.shape === 'elliptique') {
      glow(pen, c, c, c, [[0, 'rgb(255 240 214 / 0.95)'], [0.12, 'rgb(255 214 170 / 0.55)'], [0.45, 'rgb(214 160 190 / 0.16)'], [1, 'rgb(120 120 220 / 0)']]);
      for (let i = 0; i < 700; i += 1) {
        const r = c * 0.95 * rng() ** 1.7, a = rng() * TAU;
        pen.fillStyle = `rgb(255 232 214 / ${0.15 + rng() * 0.45})`;
        pen.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, 1.2, 1.2);
      }
      return;
    }
    const arms = 2 + Math.floor(rng() * 3), twist = 0.2 + rng() * 0.14, sense = rng() < 0.5 ? 1 : -1;
    const span = Math.exp(twist * 3 * Math.PI) - 1;
    const arm = (theta) => (Math.exp(twist * theta) - 1) / span;
    glow(pen, c, c, c, [[0, 'rgb(126 110 255 / 0.3)'], [0.6, 'rgb(90 90 220 / 0.1)'], [1, 'rgb(60 60 180 / 0)']]);
    for (let i = 0; i < 2100; i += 1) {
      const theta = rng() * 3 * Math.PI, spread = (rng() + rng() - 1) * 0.42;
      const r = arm(theta) * c * 0.92, a = sense * theta + (i % arms) * (TAU / arms) + spread;
      const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, hue = rng();
      const color = r < c * 0.25 ? '255 226 190' : hue < 0.5 ? '142 178 255' : hue < 0.8 ? '196 160 255' : '255 150 214';
      if (i % 9 === 0) glow(pen, x, y, 7 + rng() * 9, [[0, `rgb(${color} / 0.16)`], [1, `rgb(${color} / 0)`]]);
      pen.fillStyle = `rgb(${color} / ${0.25 + rng() * 0.6})`;
      pen.fillRect(x, y, 0.8 + rng() * 0.9, 0.8 + rng() * 0.9);
    }
    glow(pen, c, c, c * 0.34, [[0, 'rgb(255 248 230 / 1)'], [0.2, 'rgb(255 226 180 / 0.7)'], [1, 'rgb(255 180 150 / 0)']]);
  });
}

const HUES = [[[60, 90, 230], [190, 80, 220]], [[30, 150, 170], [80, 90, 235]], [[210, 60, 150], [110, 70, 230]]];

// Nuage doux et coloré : petit, donc rapide à peindre ; l'agrandir le rend plus doux encore.
function paintNebula(sight) {
  const noise = makeNoise(mulberry32(sight.seed));
  const [low, high] = HUES[sight.hue];
  return sheet(200, 140, (pen, width, height) => {
    const image = pen.createImageData(width, height);
    for (let j = 0; j < height; j += 1) for (let i = 0; i < width; i += 1) {
      const u = (i / width - 0.5) * 2, v = (j / height - 0.5) * 2;
      const warp = noise(i / 40, j / 40);
      const gas = noise(i / 26 + warp * 3, j / 26 - warp * 2);
      const edge = smooth((1 - Math.hypot(u, v) + (warp - 0.5) * 0.9) / 0.75) * smooth((1 - Math.abs(u)) / 0.35) * smooth((1 - Math.abs(v)) / 0.35);
      const tone = smooth((noise(i / 60 + 30, j / 60) - 0.3) / 0.4);
      const o = (j * width + i) * 4;
      const bright = smooth((gas - 0.55) / 0.3);
      for (let k = 0; k < 3; k += 1) image.data[o + k] = mix(mix(low[k], high[k], tone), 235, bright * 0.4);
      image.data[o + 3] = 255 * edge * smooth((gas - 0.24) / 0.5);
    }
    pen.putImageData(image, 0, 0);
  });
}

// Disque d'accrétion vu de face : anneaux de feu, plus clairs vers le trou.
function paintDisk(sight) {
  const rng = mulberry32(sight.seed);
  return sheet(256, 256, (pen, size) => {
    const c = size / 2;
    pen.lineCap = 'round';
    for (let i = 0; i < 260; i += 1) {
      const k = rng() ** 1.4, r = c * mix(0.4, 0.97, k), start = rng() * TAU;
      const [red, green, blue] = k < 0.25 ? [255, 244, 222] : k < 0.6 ? [255, 186, 110] : [232, 104, 150];
      pen.strokeStyle = `rgb(${red} ${green} ${blue} / ${mix(0.55, 0.1, k)})`;
      pen.lineWidth = 0.8 + rng() * 2.4;
      pen.beginPath();
      pen.arc(c, c, r, start, start + 0.5 + rng() * 2.2);
      pen.stroke();
    }
  });
}

const PAINTERS = { galaxy: paintGalaxy, nebula: paintNebula, blackhole: paintDisk };
export const paintSight = (sight) => PAINTERS[sight.kind]?.(sight) ?? null;

// Silhouettes vues de dessus, le nez vers la droite, de -1 à 1. Une moitié suffit : l'autre est son reflet.
const half = {
  dard: [[1, 0], [0.15, 0.09], [-0.2, 0.36], [-0.62, 0.42], [-0.45, 0.13], [-0.85, 0.08], [-0.78, 0]],
  raie: [[0.5, 0], [0.3, 0.3], [-0.25, 0.62], [-0.9, 1], [-0.42, 0.42], [-0.55, 0.2], [-0.38, 0]],
  pi: [[0.95, 0], [0.62, 0.2], [0.55, 0.72], [0.3, 0.78], [0.2, 0.44], [-0.9, 0.4], [-0.9, 0.22], [0.1, 0.16], [0, 0]],
  losange: [[1, 0], [0.35, 0.26], [0.1, 0.6], [-0.2, 0.34], [-0.75, 0.24], [-0.6, 0]],
};
const ENGINES = { dard: [[-0.8, 0]], raie: [[-0.45, 0.14], [-0.45, -0.14]], pi: [[-0.9, 0.31], [-0.9, -0.31]], losange: [[-0.65, 0.12], [-0.65, -0.12]] };

export const SHIPS = Object.fromEntries(Object.entries(half).map(([kind, points]) => {
  const hull = new Path2D();
  [...points, ...points.slice(1, -1).reverse().map(([x, y]) => [x, -y])].forEach(([x, y], index) => (index ? hull.lineTo(x, y) : hull.moveTo(x, y)));
  hull.closePath();
  return [kind, { hull, engines: ENGINES[kind] }];
}));
