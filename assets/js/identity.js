// Identité d'un membre, partout dans le même ordre : avatar, pseudo, badge, pilule.
// Éléments attendus dans la page : #avatar, #username, #badge, #pill (#pill-canvas, #pill-text).
import { supabase } from './supabase-client.js';
import { startCrystal } from './pills.js';
import { characterAvatar } from './lib/profile.js';

const PILLS = { red: 'Pilule rouge', blue: 'Pilule bleue' };
const SVG = 'http://www.w3.org/2000/svg';

// Un seul nom de fichier par compte, même quand l'image est un JPEG (son vrai type est enregistré à part).
export const avatarPath = (me) => `${me.id}/avatar.webp`;

// « Vérifié » : un hexagone et une coche. La forme compte autant que la couleur.
export function drawVerified(badge, label = 'Compte vérifié') {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const shape = (d, attributes) => {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    for (const [name, value] of Object.entries(attributes)) path.setAttribute(name, value);
    svg.append(path);
  };
  shape('M12 1.8l8.8 5.1v10.2L12 22.2l-8.8-5.1V6.9z', { fill: 'currentColor' });
  shape('M7.6 12.3l3 3 5.8-6.2', { fill: 'none', stroke: '#050806', 'stroke-width': '2.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  badge.replaceChildren(svg, Object.assign(document.createElement('span'), { className: 'sr-only', textContent: label }));
  badge.hidden = false;
}

// Image personnelle, lue avec le compte connecté (bucket privé) ; rend son adresse locale ou null.
export async function loadImage(me) {
  if (!me.has_image) return null;
  const { data } = await supabase.storage.from('avatars').download(avatarPath(me));
  return data ? URL.createObjectURL(data) : null;
}

let crystal = false;
export function showIdentity(me, { reduced }) {
  const $ = (selector) => document.querySelector(selector);
  $('#username').textContent = me.username;
  $('#badge').hidden = true;
  if (me.verified) drawVerified($('#badge'));

  // Le personnage d'abord ; l'image personnelle le remplace dès qu'elle est lue.
  const avatar = $('#avatar');
  avatar.src = characterAvatar(me);
  loadImage(me).then((url) => { if (url) avatar.src = url; }).catch(() => {});

  if (PILLS[me.pill] && !crystal) {
    crystal = true;
    $('#pill').hidden = false;
    $('#pill-text').textContent = PILLS[me.pill];
    startCrystal($('#pill-canvas'), me.pill, { reduced });
  }
}
