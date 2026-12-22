// Profil de pirate : règles et calculs. Logique pure, testée par node --test.
// Les limites sont aussi vérifiées par la base (0006_profils.sql).
export const BIO_MAX = 160;
export const ABOUT_MAX = 1000;
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const IMAGE_SIZE = 256;
export const NEUTRAL_AVATAR = '/assets/pirates/neutre.svg';

// La migration 0006 est-elle lancée ? Sans elle, me() ne connaît pas ces champs.
export const hasProfiles = (me) => 'listed' in me;

// Avatar à montrer en attendant l'image personnelle, ou à sa place.
export const characterAvatar = (me) => me.character?.avatar ?? NEUTRAL_AVATAR;

// Type réel d'une image d'après ses premiers octets : l'extension et le type annoncé peuvent mentir.
export function imageKind(bytes) {
  const starts = (...values) => values.every((value, index) => bytes[index] === value);
  const text = (from, to) => String.fromCharCode(...bytes.slice(from, to));
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png';
  if (starts(0xff, 0xd8, 0xff)) return 'jpeg';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'webp';
  return null;
}

export function imageError(size, bytes) {
  if (!imageKind(bytes)) return 'Choisis une image PNG, JPEG ou WebP.';
  if (size > IMAGE_MAX_BYTES) return 'Cette image dépasse 2 Mo. Choisis-en une plus légère.';
  return '';
}

// Carré à découper dans l'image : zoom de 1 (le plus grand carré possible) à 4, position de 0 à 1.
export function cropSquare(width, height, { zoom = 1, x = 0.5, y = 0.5 } = {}) {
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const side = Math.min(width, height) / clamp(zoom, 1, 4);
  return { sx: (width - side) * clamp(x, 0, 1), sy: (height - side) * clamp(y, 0, 1), side };
}

// Une seule action proposée à la fois ; elle existe toujours.
export function nextStep(me) {
  const edit = '/ma-page.html#modifier';
  if (hasProfiles(me)) {
    if (!me.character && !me.has_image) return { text: 'Choisis ton personnage : c’est lui qu’on verra à côté de ton pseudo.', label: 'Choisir mon personnage', href: edit };
    if (!me.bio) return { text: 'Présente-toi en une phrase, dans ta bio.', label: 'Écrire ma bio', href: edit };
    if (!me.about) return { text: 'Raconte ce qui t’amène ici, dans « À propos ».', label: 'Compléter ma page', href: edit };
  }
  return { text: 'Les galaxies ouvrent bientôt. En attendant, relis le cadre\u00a0: ce qui est permis, et ce qui ne l’est pas.', label: 'Lire les règles', href: '/regles.html' };
}
