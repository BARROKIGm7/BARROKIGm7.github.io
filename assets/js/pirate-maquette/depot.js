// Déposer un butin et suivre ses dépôts. L'image est vraiment réencodée et hachée ici, mais rien n'est envoyé.
import { BUTINS, ME, MINE } from './data.js';
import { LOOK_LIMIT, gap, look, sha256, shortId } from './lib.js';
import { butinImage } from './art.js';
import { backHead, box, button, demo, guide, h, help, icon, list, say, sheet, state, todo } from './ui.js';

const MAX = 5_242_880;
let draft = null;

// Réencode en WebP : l'original et ses données cachées (position, appareil, date) ne sortent jamais de la page.
async function encode(source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = h('canvas', { width: Math.round(image.naturalWidth * scale), height: Math.round(image.naturalHeight * scale) });
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
  if (blob?.type !== 'image/webp') throw new Error('Ce navigateur ne sait pas créer de WebP. Essaie avec Firefox ou Chrome.');
  if (blob.size > MAX) throw new Error('Image trop lourde après conversion : 5 Mo au plus.');
  return { blob, size: [image.naturalWidth, image.naturalHeight] };
}
// Les empreintes viennent du fichier WebP final, relu : c'est lui que l'admin recalculera.
async function prints(blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = h('canvas', { width: bitmap.width, height: bitmap.height });
  const pen = canvas.getContext('2d');
  pen.drawImage(bitmap, 0, 0);
  return { print: await sha256(await blob.arrayBuffer()), look: look(pen.getImageData(0, 0, bitmap.width, bitmap.height).data, bitmap.width, bitmap.height) };
}
let known = null;
const registered = () => { known ??= Promise.all(BUTINS.map(async (b) => ({ name: b.name, ...await prints((await encode(butinImage(b))).blob) }))); return known; };
const refresh = () => window.dispatchEvent(new Event('hashchange'));

// Image d'exemple, dessinée ici, sans rapport avec celles du registre.
function sampleImage() {
  const canvas = h('canvas', { width: 640, height: 640 });
  const pen = canvas.getContext('2d');
  for (let i = 0; i < 64; i += 1) { pen.fillStyle = `hsl(${(i * 47) % 360} 60% ${12 + ((i * 29) % 60)}%)`; pen.fillRect((i % 8) * 80, Math.floor(i / 8) * 80, 80, 80); }
  return canvas.toDataURL('image/png');
}

export function publish() {
  const view = h('fieldset', { className: 'px-box' }, h('legend', { className: 'sr-only' }, 'Maquette : voir comme'), h('div', { className: 'px-chips' }, h('span', { className: 'px-sub' }, 'Voir comme'),
    [[false, 'sans le droit'], [true, 'avec le droit de créer']].map(([right, name]) => h('button', { type: 'button', className: 'px-chip', 'aria-pressed': String(state.right === right), onclick: () => { state.right = right; refresh(); } }, name))));
  const top = [backHead('publier', 'Déposer un butin', help('Déposer une image que tu as créée, puis la faire valider.', 'Une cote mesure la popularité. Ce n’est jamais un prix.', 'Pendant le test, l’admin donne le « droit de créer ». Plus tard, ce sera le niveau 7. La base vérifie, pas cet écran.')), view];
  if (!state.right) return [...top, box('Le dépôt est en test', [demo('P4')], h('p', {}, 'Seuls les membres autorisés par l’admin peuvent déposer un butin pour l’instant.'), h('p', { id: 'pourquoi', className: 'px-sub' }, 'Bouton grisé : la base refuserait aussi depuis la console.'),
    h('div', { className: 'px-actions' }, h('button', { type: 'button', className: 'button', 'aria-disabled': 'true', 'aria-describedby': 'pourquoi', onclick: () => say('Droit de créer requis (démo).') }, icon('verrou'), 'Créer un butin'), h('a', { className: 'button primary', href: '#explorer' }, 'Voir les butins')))];

  const error = h('p', { className: 'px-error', role: 'alert' });
  const print = h('div', { className: 'px-print', 'aria-live': 'polite' }, 'Choisis une image pour calculer ses empreintes.');
  const preview = h('div', { className: 'px-box' }, h('h2', {}, 'Aperçu de la carte', demo('P4')), h('p', { className: 'px-empty' }, 'L’image apparaîtra ici.'));
  const name = h('input', { id: 'butin-nom', maxLength: 40, oninput: () => paint() });
  const tags = h('input', { id: 'butin-tags', maxLength: 80, 'aria-describedby': 'tags-aide', oninput: () => paint() });
  const about = h('textarea', { id: 'butin-texte', rows: 3, maxLength: 280 });
  const mine = h('input', { type: 'checkbox', id: 'butin-droits' });
  const tagList = () => tags.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5);
  draft = null;
  function paint() {
    if (!draft) return;
    preview.replaceChildren(h('h2', {}, 'Aperçu de la carte', demo('P4')), h('img', { className: 'px-art', src: draft.url, alt: 'Aperçu de ton image' }), h('b', {}, name.value || 'Sans titre'), h('p', { className: 'px-dim' }, `créé par ${ME.name}`), h('div', { className: 'px-tags' }, tagList().map((t) => h('span', {}, t))), h('p', {}, h('b', {}, shortId(draft.print)), ' · identifiant court'));
  }
  async function take(source) {
    error.textContent = '';
    draft = null;
    print.textContent = 'Conversion et calcul en cours…';
    try {
      const { blob, size } = await encode(source);
      if (Math.min(...size) < 512) throw new Error(`Image trop petite : ${size.join(' × ')}. Il faut 512 pixels au moins.`);
      const made = await prints(blob);
      const list = await registered();
      const close = list.map((b) => ({ name: b.name, bits: gap(b.look, made.look) })).sort((a, b) => a.bits - b.bits)[0];
      print.replaceChildren(h('p', {}, `WebP, ${Math.ceil(blob.size / 1024)} Ko, métadonnées effacées.`), h('p', {}, h('b', {}, 'SHA-256 : '), made.print), h('p', {}, h('b', {}, 'Empreinte visuelle : '), made.look), h('p', {}, `Butin le plus proche : ${close.name}, ${close.bits} bits d’écart sur 64.`));
      if (list.some((b) => b.print === made.print)) throw new Error('Cette image est déjà au registre : la base refuserait ce doublon exact.');
      if (close.bits <= LOOK_LIMIT) throw new Error(`Image trop proche de « ${close.name} », déjà au registre : la base la refuserait.`);
      draft = { ...made, url: URL.createObjectURL(blob) };
      paint();
    } catch (problem) {
      if (!print.querySelector('p')) print.textContent = 'Aucune empreinte.';
      error.textContent = problem.name === 'EncodingError' ? 'Cette image ne s’ouvre pas.' : problem.message;
    }
  }
  const file = h('input', { type: 'file', id: 'butin-image', accept: 'image/png,image/jpeg,image/webp', 'aria-describedby': 'image-aide', onchange: async () => {
    const [image] = file.files;
    if (!image) return;
    if (!/^image\/(png|jpeg|webp)$/.test(image.type)) { error.textContent = 'PNG, JPEG ou WebP seulement.'; return; }
    const url = URL.createObjectURL(image);
    await take(url);
    URL.revokeObjectURL(url);
  } });
  const send = () => {
    const problem = !draft ? ['Choisis d’abord une image acceptée.', file] : name.value.trim().length < 3 ? ['Donne un titre de 3 caractères au moins.', name] : !mine.checked ? ['Confirme que tu as créé cette image ou que tu en as les droits.', mine] : null;
    if (problem) { [error.textContent] = problem; problem[1].focus(); return; }
    MINE.unshift({ name: name.value.trim(), url: draft.url, print: draft.print, status: 'attente', when: 'maintenant', tags: tagList() });
    draft = null;
    window.location.hash = 'mes-butins';
    say('Envoyé à la validation (démo, rien n’est enregistré).');
  };
  const field = (id, label, input, note) => h('div', { className: 'px-field' }, h('label', { htmlFor: id }, label), input, note);
  return [...top, guide('choisis une image à toi. Tout se passe dans ton navigateur jusqu’à l’envoi.'), h('div', { className: 'px-two' }, h('div', { className: 'px-panel' },
    box('1. L’image', [demo('P4')], h('p', { className: 'px-sub', id: 'image-aide' }, 'PNG, JPEG ou WebP, 512 pixels au moins de chaque côté. Elle est convertie en WebP ici : la position, l’appareil et la date cachés dans la photo sont effacés.'),
      h('div', { className: 'px-actions' }, h('label', { className: 'button primary px-file' }, 'Choisir une image', file), button('Image d’exemple', () => take(sampleImage())), button('Essayer un doublon', () => take(butinImage(BUTINS[0]).replaceAll('%22400%22', '%22640%22'))))),
    box('2. Les empreintes', [], h('p', { className: 'px-sub' }, 'SHA-256 : le même fichier est refusé. Empreinte visuelle : une copie retouchée est refusée. ', todo(`seuil proposé : ${LOOK_LIMIT} bits`)), print),
    box('3. La description', [], field('butin-nom', 'Titre', name), field('butin-tags', 'Étiquettes', tags, h('p', { className: 'px-sub', id: 'tags-aide' }, 'Cinq au plus, séparées par des virgules.')), field('butin-texte', 'Description, avec la source si besoin', about)),
    box('4. Tes droits', [], h('label', { className: 'px-check' }, mine, h('span', {}, 'J’ai créé cette image ou j’en ai les droits.')), h('p', { className: 'px-sub' }, 'Si le butin est validé, ton pseudo, ton avatar et ton badge sont affichés avec lui, et son inscription au registre est définitive.'), error, button('Envoyer à la validation (démo)', send, 'primary'))), preview)];
}

const STATUS = { attente: ['En attente', 'flat'], valide: ['✓ Validé', 'up'], refuse: ['✕ Refusé', 'down'] };
export function myButins() {
  const open = (b) => sheet(b.name, [h('img', { className: 'px-art', src: b.url ?? butinImage(b.image), alt: `Image du butin ${b.name}` }), h('p', { className: STATUS[b.status][1] }, STATUS[b.status][0]), b.reason && h('p', {}, h('b', {}, 'Motif : '), b.reason),
    b.status === 'refuse' && h('p', { className: 'px-sub' }, 'Tu peux déposer une nouvelle version ou contester par le contact des règles.'), b.status === 'attente' && h('p', { className: 'px-sub' }, 'Une personne regarde les droits sur l’image et le contenu. Tu peux encore retirer ce dépôt.')]);
  return [backHead('mes-butins', 'Mes butins', help('Tes dépôts et la décision de l’admin.', 'Un butin en attente ou refusé n’est vu que par toi et l’admin.', 'Un refus a toujours un motif, et tu peux le contester.')),
    guide('un refus n’est pas une sanction. Lis le motif, corrige et recommence.'),
    h('section', { className: 'px-box' }, h('h2', {}, 'Mes dépôts', demo('P4')), list('Mes dépôts', MINE.map((b) => h('button', { type: 'button', className: 'px-row', onclick: () => open(b) }, h('img', { className: 'px-coin', src: b.url ?? butinImage(b.image), alt: '', width: 48, height: 48 }),
      h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, b.name), h('span', { className: 'px-dim' }, b.reason ? `Motif : ${b.reason}` : b.when)), h('span', { className: `end ${STATUS[b.status][1]}` }, STATUS[b.status][0])))), h('div', { className: 'px-actions' }, h('a', { className: 'button primary', href: '#publier' }, 'Déposer un butin')))];
}
