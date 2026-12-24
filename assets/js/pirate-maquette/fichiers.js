// Fichiers partagés : une liste blanche, un contrôle sur les octets, une seule carte pour tous les endroits.
// Le fichier choisi est lu dans la page : rien n'est envoyé.
import { BUTINS, byId } from './data.js';
import { butinImage } from './art.js';
import { backHead, box, button, demo, guide, h, help, icon, report, say, sheet, todo } from './ui.js';

const MO = 1_048_576;
const CODE = ['js', 'mjs', 'ts', 'css', 'py', 'sql', 'json', 'yml', 'yaml', 'toml', 'c', 'h', 'cpp', 'java', 'go', 'rs', 'php', 'rb'];
export const KINDS = {
  image: { name: 'Image', ext: ['png', 'jpg', 'jpeg', 'webp'], max: 5 * MO }, pdf: { name: 'PDF', ext: ['pdf'], max: 5 * MO },
  texte: { name: 'Texte', ext: ['txt', 'md'], max: MO }, code: { name: 'Code', ext: CODE, max: MO }, csv: { name: 'Tableau', ext: ['csv'], max: MO },
  audio: { name: 'Audio', ext: ['mp3', 'ogg', 'webm'], max: 5 * MO }, video: { name: 'Vidéo', ext: ['mp4', 'webm'], max: 15 * MO },
};
const REFUSED = [
  [['exe', 'msi', 'apk', 'jar', 'sh', 'bash', 'bat', 'cmd', 'ps1', 'vbs', 'com', 'scr', 'deb', 'dmg'], 'Ce fichier peut lancer un programme sur l’appareil de ton ami.'],
  [['zip', 'rar', '7z', 'tar', 'gz'], 'Nous ne savons pas encore regarder dans une archive. Envoie les fichiers un par un.'],
  [['docm', 'xlsm', 'pptm'], 'Ce document peut contenir des macros, donc du code. Exporte-le en PDF.'],
  [['svg'], 'Un SVG peut contenir du code qui s’exécute chez celui qui le regarde. Exporte-le en PNG.'],
  [['html', 'htm', 'xhtml', 'xml'], 'Une page web peut contenir du code. Copie le texte dans un fichier .txt.'],
];
const extension = (name) => (name.includes('.') ? name.split('.').pop().toLowerCase() : '');
export const weight = (bytes) => (bytes >= MO ? `${(bytes / MO).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.ceil(bytes / 1024))} Ko`);
export function cleanName(name) {
  const ext = extension(name).replace(/[^a-z0-9]/g, '');
  const stem = (ext ? name.slice(0, name.lastIndexOf('.')) : name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
  return `${stem || 'fichier'}${ext ? `.${ext}` : ''}`;
}
// Ce que disent les octets, sans croire ni le nom ni le navigateur.
export function sniff(bytes) {
  const ascii = (from, to) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n' || (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) || (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP')) return ['image'];
  if (ascii(0, 5) === '%PDF-') return ['pdf'];
  if (ascii(0, 4) === 'OggS' || ascii(0, 3) === 'ID3' || (bytes[0] === 0xff && [0xfb, 0xf3, 0xf2].includes(bytes[1]))) return ['audio'];
  if (ascii(4, 8) === 'ftyp') return /^(isom|iso\d|mp4\d|avc1|M4V |MSNV)/.test(ascii(8, 12)) ? ['video'] : [];
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return ['audio', 'video'];
  if (bytes.includes(0)) return [];
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return []; }
  return /^\s*(#!|<\?xml|<!doctype|<!--|<html|<svg|<script)/i.test(text) ? [] : ['texte', 'code', 'csv'];
}
export function inspect(name, bytes) {
  const ext = extension(name);
  const no = REFUSED.find(([list]) => list.includes(ext));
  if (no) return { error: no[1] };
  const allowed = Object.keys(KINDS).filter((kind) => KINDS[kind].ext.includes(ext));
  if (!allowed.length) return { error: 'Ce type n’est pas dans la liste. Acceptés : images, PDF, texte, code, CSV, audio et vidéo.' };
  const real = sniff(bytes);
  const kind = allowed.find((k) => real.includes(k));
  if (!kind) return { error: `Ce fichier dit être un .${ext}, mais son contenu est différent.` };
  if (bytes.length > KINDS[kind].max) return { error: `Fichier trop lourd : ${weight(bytes.length)}. Limite pour ce type : ${weight(KINDS[kind].max)}.` };
  return { kind };
}

const SOURCE = '# Compte les mots d’un texte\ndef compter(texte):\n    mots = texte.split()\n    return len(mots)\n\nprint(compter("Vérifie la source"))';
export const FILES = {
  image: { kind: 'image', name: 'boussole.webp', size: 184_320, url: () => butinImage(BUTINS[0]), alt: 'Dessin d’une boussole, image de démonstration.' },
  image2: { kind: 'image', name: 'carte.webp', size: 201_000, url: () => butinImage(BUTINS[1]), alt: 'Deuxième dessin de démonstration.' },
  pdf: { kind: 'pdf', name: 'verifier-une-source.pdf', size: 420_000, text: 'Vérifier une source\n\n1. Qui parle ?\n2. Quand ?\n3. Où est l’original ?' },
  code: { kind: 'code', name: 'compter.py', size: 142, text: SOURCE },
  csv: { kind: 'csv', name: 'sources.csv', size: 210, text: 'titre,annee,etat\nLettre A,1912,verifiee\nPhoto B,1954,douteuse\nNote C,1978,verifiee' },
  audio: { kind: 'audio', name: 'note-vocale.ogg', size: 96_000 }, video: { kind: 'video', name: 'demonstration.mp4', size: 6_400_000 },
};
const ICONS = { image: 'butin', pdf: 'coffre', texte: 'message', code: 'epreuve', csv: 'tout', audio: 'activite', video: 'vues' };

// Coloration simple : tout passe par des nœuds texte, jamais par du HTML.
const WORDS = /(#[^\n]*|\/\/[^\n]*)|("[^"\n]*"|'[^'\n]*')|\b(def|return|import|from|const|let|function|if|else|for|while|class|select|where|export|async|await)\b/g;
function colour(text) {
  const out = []; let last = 0;
  for (const m of text.matchAll(WORDS)) { out.push(text.slice(last, m.index), h('span', { className: m[1] ? 'c' : m[2] ? 's' : 'k' }, m[0])); last = m.index + m[0].length; }
  return [...out, text.slice(last)];
}
const block = (item, text) => h('pre', { className: 'px-code', tabindex: '0', role: 'region', 'aria-label': `Contenu de ${item.name}` }, h('code', {}, item.kind === 'code' ? colour(text) : text));
async function copy(text) { try { await navigator.clipboard.writeText(text); say('Code copié.'); } catch { say('Copie refusée par le navigateur : sélectionne le texte.'); } }
const page = (item) => h('div', { className: 'px-page' }, item.text.split('\n').map((t, i) => (i ? h('p', {}, t || ' ') : h('b', {}, t))));

function preview(item) {
  if (item.kind === 'image') return h('button', { type: 'button', className: 'px-zoom', 'aria-label': `Agrandir : ${item.alt || item.name}`, onclick: () => sheet(item.name, [h('img', { className: 'px-art', src: item.url(), alt: item.alt || '' }), item.alt && h('p', {}, item.alt)]) }, h('img', { src: item.url(), alt: item.alt || '' }));
  if (item.kind === 'pdf') return item.text ? h('button', { type: 'button', className: 'px-zoom', 'aria-label': `Ouvrir ${item.name}`, onclick: () => sheet(item.name, [demo('P2'), page(item), h('p', { className: 'px-sub' }, 'Sur le vrai site : cadre isolé, scripts du PDF coupés.')]) }, page(item)) : h('p', { className: 'px-sub' }, 'La première page s’affichera ici en P2.');
  if (item.kind === 'csv') {
    const [heads, ...rows] = item.text.trim().split(/\r?\n/).slice(0, 6).map((line) => line.split(/[,;]/).slice(0, 6));
    return [h('div', { className: 'px-scroll', tabindex: '0', role: 'region', 'aria-label': `Premières lignes de ${item.name}` }, h('table', { className: 'px-table' }, h('thead', {}, h('tr', {}, heads.map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, rows.map((r) => h('tr', {}, r.map((t) => h('td', {}, t))))))), h('p', { className: 'px-sub' }, 'Attention : un tableur peut exécuter une formule cachée.')];
  }
  if (item.kind === 'audio' || item.kind === 'video') return item.url ? h(item.kind, { controls: true, preload: 'none', src: item.url(), 'aria-label': item.name }) : h('p', { className: 'px-sub' }, 'Lecteur du navigateur, sans lecture automatique. Pas de fichier de démo : essaie avec le tien, dans « Choisir un fichier ».');
  return [block(item, item.text.split('\n').slice(0, 12).join('\n')), item.kind === 'code' && button('Copier', () => copy(item.text))];
}
function download(item) {
  if (!item.url && !item.text) { say('Pas de fichier réel dans cette démonstration.'); return; }
  const url = item.url ? item.url() : URL.createObjectURL(new Blob([item.text], { type: 'text/plain' }));
  h('a', { href: url, download: item.kind === 'code' || item.kind === 'pdf' ? `${item.name}.txt` : item.name }).click();
  if (!item.url) setTimeout(() => URL.revokeObjectURL(url), 1000);
  say('Télécharge seulement si tu connais l’envoyeur : il n’y a pas d’antivirus.');
}
// La carte unique : discussion, publication et instant.
export function fileCard(item, { mine = false, remove = null } = {}) {
  const card = h('article', { className: `px-file ${item.kind}`, 'aria-label': `${KINDS[item.kind].name} : ${item.name}` },
    h('header', {}, icon(ICONS[item.kind]), h('span', { className: 'px-lines' }, h('b', { className: 'px-cut' }, item.name), h('span', { className: 'px-dim' }, `${KINDS[item.kind].name} · ${weight(item.size)}`))),
    ...[preview(item)].flat().filter(Boolean), item.alt && h('p', { className: 'px-sub' }, item.alt),
    h('div', { className: 'px-actions' }, button('Télécharger', () => download(item)), mine ? button('Supprimer', () => { (remove ?? (() => card.remove()))(); say('Fichier supprimé (démo).'); }, 'danger') : button('Signaler', () => report(`fichier ${item.name}`), 'danger')));
  return card;
}
export const fileGrid = (items, options) => h('div', { className: 'px-files' }, items.map((item) => fileCard(item, options)));

// Joindre : contrôle réel sur les octets, aperçu, description, puis ajout là où on se trouve.
export function picker(onAdd, id = 'fichier') {
  const error = h('p', { className: 'px-error', role: 'alert' });
  const result = h('div', { className: 'px-files', 'aria-live': 'polite' });
  const input = h('input', { type: 'file', id, className: 'px-pick', onchange: async () => {
    error.textContent = ''; result.replaceChildren();
    const file = input.files[0];
    if (!file) return;
    if (file.size > KINDS.video.max) { error.textContent = `Refusé : fichier trop lourd, ${weight(file.size)}. Limite la plus haute : ${weight(KINDS.video.max)}.`; return; }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { kind, error: why } = inspect(file.name, bytes);
    if (why) { error.textContent = `Refusé : ${why}`; return; }
    const item = { kind, name: cleanName(file.name), size: file.size };
    if (['texte', 'code', 'csv'].includes(kind)) item.text = new TextDecoder().decode(bytes);
    else if (kind !== 'pdf') { const url = URL.createObjectURL(new Blob([bytes], { type: file.type })); item.url = () => url; }
    const alt = h('input', { type: 'text', id: `${id}-alt`, maxLength: 200 });
    result.replaceChildren(h('div', { className: 'px-field' }, h('p', {}, h('b', { className: 'px-cut' }, item.name), ` · ${KINDS[kind].name} · ${weight(item.size)}`),
      ['pdf', 'audio', 'video'].includes(kind) && h('p', { className: 'px-sub' }, 'Ce fichier garde ses informations cachées : auteur, appareil, parfois ta position. Vérifie avant d’envoyer.'),
      kind === 'image' && h('p', { className: 'px-sub' }, 'Sur le vrai site, l’image est convertie en WebP et ses informations cachées sont effacées.'),
      h('label', { htmlFor: `${id}-alt` }, 'Description pour ceux qui ne voient pas (facultative)'), alt, button('Ajouter', () => { item.alt = alt.value.trim(); result.replaceChildren(); input.value = ''; onAdd(item); }, 'primary')));
  } });
  return [h('div', { className: 'px-field' }, h('label', { htmlFor: id }, 'Choisir un fichier'), input), error, result];
}

export function files() {
  const mine = h('div', { className: 'px-files' });
  return [backHead('fichiers', 'Fichiers partagés', help('Partager un fichier avec tes amis.', 'Le type est contrôlé, mais il n’y a pas d’antivirus.', 'Envoie seulement ce que tu as le droit de partager. Chaque fichier peut être signalé.')),
    guide('choisis un fichier pour voir le contrôle. Il reste sur ton appareil.'),
    box('Essayer un fichier', [demo('P2')], ...picker((item) => mine.prepend(fileCard(item, { mine: true }))), mine),
    box('La même carte partout', [demo('P2')], fileGrid([FILES.image, FILES.image2]), fileGrid([FILES.pdf, FILES.code, FILES.csv, FILES.audio, FILES.video])),
    box('Ce qui est accepté', [demo('P2')], h('ul', {}, Object.values(KINDS).map((k) => h('li', {}, h('b', {}, k.name), ` : ${k.ext.join(', ')}. ${weight(k.max)} au plus.`))), h('p', { className: 'px-sub' }, 'Par membre : 20 fichiers et 20 Mo par jour, 50 Mo en tout. ', todo())),
    box('Ce qui est refusé', [demo('P2')], h('ul', {}, REFUSED.map(([list, why]) => h('li', {}, h('b', {}, list.slice(0, 5).join(', ')), ` : ${why}`))))];
}

// Observatoire : seulement les fichiers signalés, aperçu masqué au départ.
let reported = [{ id: 'f1', who: 'cassio', reason: 'Copie d’une œuvre', file: FILES.image2 }, { id: 'f2', who: 'mira', reason: 'Contenu haineux, sexuel ou illégal', file: FILES.pdf }];
export function filesAdmin(decide, redraw) {
  const close = (id) => () => { reported = reported.filter((r) => r.id !== id); redraw(); };
  return [box('Fichiers signalés', [demo('P2')], h('p', { className: 'px-sub' }, 'Seuls les fichiers signalés sont visibles ici. Ouvrir un aperçu est noté au journal.'), reported.length ? null : h('p', { className: 'px-empty' }, 'Aucun fichier à regarder.'),
    ...reported.map((r) => { const view = h('div', {}, button(`Afficher l’aperçu de ${r.file.name}`, () => { view.replaceChildren(...[preview(r.file)].flat().filter(Boolean)); say('Ouverture notée au journal (démo).'); }));
      return h('article', { className: 'px-file' }, h('p', {}, h('b', {}, r.file.name), ` · envoyé par ${byId(r.who).name}`), h('p', { className: 'px-dim' }, `Motif : ${r.reason}`), view, h('div', { className: 'px-actions' }, button('Retirer', () => decide('Retirer', r.file.name, close(r.id)), 'danger'), button('Classer', () => decide('Classer', r.file.name, close(r.id))))); }))];
}
