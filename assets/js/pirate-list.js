// Les pirates visibles : lecture dans la base, et une même ligne pour la liste et la recherche.
// La base ne rend que les membres qui ont choisi d'apparaître (0014_pirates.sql).
import { supabase } from './supabase-client.js';
import { drawVerified, loadImage } from './identity.js';
import { translateError } from './lib/auth-errors.js';
import { NEUTRAL_AVATAR } from './lib/profile.js';

export const PAGE = 30;
export const element = (tag, properties = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
};
export const pirateLink = (username) => `/pirate.html?nom=${encodeURIComponent(username)}`;
// Fonction absente : la migration 0014 n'est pas encore lancée.
export const pirateError = (error) => (error?.code === 'PGRST202' ? 'Pirates ouvre bientôt : la base n’est pas encore prête.' : translateError(error));

export async function listPirates({ search = '', after = null } = {}) {
  const { data, error } = await supabase.rpc('list_pirates', { p_search: search || null, p_after: after });
  if (error) throw error;
  return data;
}
export function showFace(image, pirate) {
  image.src = pirate.avatar ?? NEUTRAL_AVATAR;
  loadImage(pirate).then((url) => { if (url) image.src = url; }).catch(() => {});
}
export function pirateRow(pirate) {
  const image = element('img', { className: 'avatar', alt: '', width: 48, height: 48 });
  showFace(image, pirate);
  const badge = element('span', { className: 'badge', hidden: true });
  if (pirate.verified) drawVerified(badge);
  return element('a', { className: 'pirate-row', href: pirateLink(pirate.username) }, image,
    element('span', {}, element('span', { className: 'pirate-name' }, element('strong', { textContent: pirate.username }), badge),
      element('small', { textContent: [`niveau ${pirate.level}`, pirate.title].filter(Boolean).join(' · ') }),
      ...(pirate.bio ? [element('small', { className: 'pirate-bio', textContent: pirate.bio })] : [])));
}
