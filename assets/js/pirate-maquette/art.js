// Images des butins de démo : dessins originaux, écrits en SVG et affichés comme de simples images.
const SHAPES = {
  boussole: '<circle cx="100" cy="100" r="52"/><path d="M100 60l12 40-12 40-12-40zM60 100l40-9 40 9-40 9z"/><circle cx="100" cy="100" r="5"/>',
  carte: '<path d="M48 74l27 38 26-34 24 44 28-46"/><circle cx="48" cy="74" r="6"/><circle cx="75" cy="112" r="5"/><circle cx="101" cy="78" r="8"/><circle cx="125" cy="122" r="5"/><circle cx="153" cy="76" r="6"/>',
  cle: '<circle cx="74" cy="76" r="25"/><circle cx="74" cy="76" r="9"/><path d="M92 94l54 54M128 130l13-13M140 142l12-12"/>',
  lanterne: '<path d="M78 72h44l9 62H69zM84 72a16 18 0 0 1 32 0M66 142h68M100 126c-13-9-8-20 0-30 8 10 13 21 0 30z"/>',
  sextant: '<path d="M100 50L56 130a86 86 0 0 0 88 0zM100 50l14 92M70 122a64 64 0 0 0 60 0"/><circle cx="100" cy="50" r="7"/>',
  perle: '<circle cx="100" cy="100" r="30"/><ellipse cx="100" cy="100" rx="66" ry="17" transform="rotate(-18 100 100)"/><path d="M100 28v26M100 146v26M88 88a17 17 0 0 1 12-7"/>',
  voile: '<path d="M100 42v96M108 48c34 20 40 52 38 78h-38zM92 62c-22 16-32 38-34 64h34zM50 140h100l-16 18H66z"/>',
  journal: '<path d="M100 66c-14-10-32-12-50-10v82c18-2 36 0 50 10 14-10 32-12 50-10V56c-18-2-36 0-50 10zM100 66v82M64 78h22M64 94h22M114 78h22M114 94h22"/>',
};
export function butinSvg({ id, hue }) {
  const stars = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 67 + hue) % 200}" cy="${(i * 41 + hue * 3) % 200}" r="${(i % 3) * 0.4 + 0.5}" fill="#fff" opacity="${0.25 + (i % 4) * 0.15}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400"><defs><radialGradient id="g" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="hsl(${hue} 70% 32%)"/><stop offset=".55" stop-color="hsl(${(hue + 40) % 360} 60% 14%)"/><stop offset="1" stop-color="#040706"/></radialGradient></defs><rect width="200" height="200" fill="url(#g)"/>${stars}<ellipse cx="100" cy="100" rx="88" ry="26" fill="none" stroke="hsl(${hue} 80% 70%)" stroke-opacity=".3" transform="rotate(-24 100 100)"/><g fill="hsl(${hue} 70% 60% / .16)" stroke="hsl(${hue} 85% 78%)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${SHAPES[id]}</g></svg>`;
}
export const butinImage = (butin) => `data:image/svg+xml,${encodeURIComponent(butinSvg(butin))}`;
