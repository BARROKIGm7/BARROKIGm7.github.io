// Bruit et couleurs pour peindre les nébuleuses. Logique pure.
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const luminance = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

// Bruit de valeur lissé, sur plusieurs échelles (de 0 à 1). `random` : Math.random ou une suite à graine.
export function makeNoise(random) {
  const table = Float32Array.from({ length: 4096 }, () => random());
  const at = (x, y) => table[((y & 63) << 6) | (x & 63)];
  const value = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const u = smooth(x - x0), v = smooth(y - y0);
    return mix(mix(at(x0, y0), at(x0 + 1, y0), u), mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), u), v);
  };
  return (x, y) => value(x, y) * 0.53 + value(x * 2.1 + 9, y * 2.1) * 0.27 + value(x * 4.3, y * 4.3 + 5) * 0.13 + value(x * 9, y * 9) * 0.07;
}
