// « Ma page » : voir son profil, et l'éditer (adresse ma-page.html#modifier).
// La base vérifie tout (0006 et 0007) : niveau du personnage, pseudo, longueurs, dossier de
// l'image. Les textes du membre passent par textContent : jamais de HTML.
import { requireAccount } from './guard.js';
import { fetchMe, logout } from './account.js';
import { supabase } from './supabase-client.js';
import { translateError } from './lib/auth-errors.js';
import { usernameError } from './lib/credentials.js';
import { ABOUT_MAX, BIO_MAX, IMAGE_SIZE, characterAvatar, cropSquare, encodeAvatar, hasProfiles, imageError } from './lib/profile.js';
import { mountSurvey, saveSurvey } from './lib/survey.js';
import { clearState, showError, showLoading, showSuccess } from './ui.js';
import { avatarPath, drawVerified, loadImage, showIdentity } from './identity.js';
import { mountProfileCard } from './profile-card.js';
import { mountSearch } from './search.js';
import { mountGuide } from './guide.js';
import { describe } from './lib/events.js';
import './fond.js';

const $ = (selector) => document.querySelector(selector);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const LOOT_LEVEL = 7;
const status = $('#status');
const form = $('#edit');
const editStatus = $('#edit-status');
const username = $('#edit-username');
const bio = $('#edit-bio');
const about = $('#edit-about');
const listed = $('#edit-listed');
const survey = mountSurvey($('#edit-platforms'));

let me = await requireAccount({ route: 'hub' });
const ready = hasProfiles(me);

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

const guide = mountGuide($('#guide'), {
  world: 'ma-page',
  message: 'cette page est à toi. « Éditer mon profil » change ton personnage, ta photo et tes textes.',
  tour: [
    { target: '#card', text: 'ton profil, comme les autres le verront si tu choisis d’apparaître dans Pirates.' },
    { target: '#edit-link', text: 'ici, tu changes tout. Rien n’est enregistré avant l’aperçu et ton accord.' },
    { target: '#badges', text: 'tes badges. La base les calcule : personne ne peut se les donner.' },
  ],
  help: {
    title: 'Ma page',
    what: 'Ton personnage ou ta photo, ton pseudo, ta bio, « À propos », tes badges et ta réponse au sondage.',
    limits: 'Une photo est réduite à 256 pixels et ses données cachées sont effacées dans ton navigateur ; ce que l’on voit dessus, lui, reste visible. « Vérifié » veut dire compte confirmé par Discord et règles acceptées, pas identité contrôlée.',
    legal: 'N’utilise pas la photo d’une autre personne sans son accord, ni une image protégée. Tu restes caché tant que tu ne choisis pas d’apparaître dans Pirates.',
  },
});

// --- Voir -------------------------------------------------------------------
const card = mountProfileCard();
mountSearch();
$('#menu-logout').addEventListener('click', async ({ currentTarget: button }) => {
  button.disabled = true;
  try { await logout(); } catch (error) { showError(status, translateError(error)); status.scrollIntoView({ block: 'nearest' }); button.disabled = false; }
});
function show() {
  showIdentity(me, { reduced });
  $('#role').textContent = [me.character?.name, `Niveau ${me.level}`, me.title].filter(Boolean).join(' — ');
  const fill = (node, text, empty) => {
    node.textContent = text || empty;
    node.classList.toggle('empty', !text);
  };
  fill($('#bio'), me.bio, 'Pas encore de bio.');
  fill($('#about'), me.about, 'Rien pour le moment. Raconte ce qui t’amène ici.');
  $('#listed').textContent = me.listed ? 'Ton profil apparaît dans Pirates.' : 'Ton profil est caché : toi seul peux voir cette page.';

  const verified = element('span', { className: 'badge' });
  drawVerified(verified, '');
  $('#badge-list').replaceChildren(element('li', { className: me.verified ? '' : 'missing' }, verified,
    element('span', {}, element('strong', { textContent: me.verified ? 'Vérifié — obtenu. ' : 'Vérifié — pas encore. ' }),
      me.verified ? 'Ton compte est confirmé par Discord et tu as accepté les règles.'
        : 'Il s’obtient en entrant avec « Continuer avec Discord ». Un email seul ne suffit pas encore.')));
  card.refresh();
  $('#loot-hint').textContent = `S’ouvre au niveau ${LOOT_LEVEL}. Tu es au niveau ${me.level}.`;
}

// --- Mon historique : mes lignes du journal, et les actions de l'admin sur mon compte --------
const moment = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
let oldest = null;
async function loadHistory() {
  const more = $('#history-more');
  more.disabled = true;
  showLoading($('#history-status'));
  const { data, error } = await supabase.rpc('my_history', oldest ? { p_before: oldest } : {});
  more.disabled = false;
  if (error) {
    showError($('#history-status'), translateError(error));
    more.textContent = 'Réessayer';
    more.hidden = false;
    return;
  }
  clearState($('#history-status'));
  $('#history-list').append(...data.map((line) => element('li', {}, element('time', { dateTime: line.created_at, textContent: moment.format(new Date(line.created_at)) }),
    element('span', { textContent: line.by_admin ? `Action de l’admin sur ton compte : ${line.detail}` : describe(line) }))));
  if (!oldest && !data.length) $('#history-list').append(element('li', { className: 'empty', textContent: 'Rien pour le moment.' }));
  oldest = data.at(-1)?.created_at ?? oldest;
  more.textContent = 'Voir plus ancien';
  more.hidden = data.length < 20;
}
$('#history-more').addEventListener('click', loadHistory);
if (me.policy_current) loadHistory(); else $('#history').hidden = true;   // la fonction arrive avec la migration 0012

$('#create-loot').addEventListener('click', () => {
  guide.say(`un butin est une création que tu publies et signes. Ça s’ouvrira au niveau ${LOOT_LEVEL}, dans une prochaine version ; tu es au niveau ${me.level}. D’ici là, gagne de l’XP : une connexion par jour, puis les extraits, les outils et les énigmes.`);
});

// --- Éditer : image personnelle ------------------------------------------------
const crop = { bitmap: null, zoom: $('#crop-zoom'), x: $('#crop-x'), y: $('#crop-y'), canvas: $('#crop-canvas') };
const fileInput = $('#image-file');
let savedImage = null;     // adresse locale de l'image déjà enregistrée
let usePhoto = false;      // la photo, ou le personnage
let picking = 0;           // numéro du dernier fichier choisi
let characters = [];
let platforms = null;      // réponse actuelle au sondage ; null si elle n'a pas pu être lue

const characterChoice = () => form.elements.character?.value || null;

function drawCrop() {
  if (!crop.bitmap) return;
  const { sx, sy, side } = cropSquare(crop.bitmap.width, crop.bitmap.height,
    { zoom: Number(crop.zoom.value), x: Number(crop.x.value), y: Number(crop.y.value) });
  const context = crop.canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.clearRect(0, 0, IMAGE_SIZE, IMAGE_SIZE);
  context.drawImage(crop.bitmap, sx, sy, side, side, 0, 0, IMAGE_SIZE, IMAGE_SIZE);
}

function dropFile() {
  crop.bitmap?.close();
  crop.bitmap = null;
  fileInput.value = '';
  $('#crop').hidden = true;
}

function setError(input, message) {
  $(`#${input.id === 'image-file' ? 'image' : input.id}-error`).textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

async function pick(file) {
  if (!file) return;
  const turn = ++picking;
  setError(fileInput, '');
  let message = imageError(file.size, new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  let bitmap = null;
  if (!message) {
    try { bitmap = await createImageBitmap(file); } catch { message = 'Cette image est illisible. Essaie avec une autre.'; }
  }
  if (turn !== picking) { bitmap?.close(); return; }   // un autre fichier a été choisi entre-temps
  if (message) { fileInput.value = ''; setError(fileInput, message); return; }   // la photo d'avant reste
  dropFile();
  crop.bitmap = bitmap;
  crop.zoom.value = 1;
  crop.x.value = crop.y.value = 0.5;
  $('#crop').hidden = false;
  usePhoto = true;
  clearState(editStatus);
  drawCrop();
  preview();
}
fileInput.addEventListener('change', () => pick(fileInput.files[0]));
// Entrée ouvre le choix du fichier dans tous les navigateurs, sans envoyer le formulaire.
fileInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); fileInput.click(); } });
$('#image-change').addEventListener('click', () => fileInput.click());

// Déposer une image sur le bloc. À côté, le navigateur quitterait la page pour l'ouvrir : on l'en empêche.
const photoZone = $('#photo');
const overPhoto = (event) => !form.hidden && photoZone.contains(event.target);
window.addEventListener('dragover', (event) => {
  if (form.hidden || !event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = overPhoto(event) ? 'copy' : 'none';
  photoZone.classList.toggle('dropping', overPhoto(event));
});
window.addEventListener('dragleave', (event) => { if (!event.relatedTarget) photoZone.classList.remove('dropping'); });
window.addEventListener('drop', (event) => {
  photoZone.classList.remove('dropping');
  if (form.hidden || !event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  if (overPhoto(event)) pick(event.dataTransfer.files[0]);
});
for (const slider of [crop.zoom, crop.x, crop.y]) slider.addEventListener('input', () => { drawCrop(); preview(); });

// Glisser l'image au doigt ou à la souris ; les curseurs font la même chose au clavier.
let drag = null;
crop.canvas.addEventListener('pointerdown', (event) => {
  crop.canvas.setPointerCapture(event.pointerId);
  drag = { left: event.clientX, top: event.clientY, x: Number(crop.x.value), y: Number(crop.y.value) };
});
crop.canvas.addEventListener('pointermove', (event) => {
  if (!drag || !crop.bitmap) return;
  const { width, height } = crop.bitmap;
  const { side } = cropSquare(width, height, { zoom: Number(crop.zoom.value) });
  const scale = side / crop.canvas.clientWidth;
  if (width > side) crop.x.value = drag.x - ((event.clientX - drag.left) * scale) / (width - side);
  if (height > side) crop.y.value = drag.y - ((event.clientY - drag.top) * scale) / (height - side);
  drawCrop();
  preview();
});
for (const name of ['pointerup', 'pointercancel']) crop.canvas.addEventListener(name, () => { drag = null; });

// Le réencodage ne garde que les pixels : ni GPS, ni appareil, ni date.
async function encodeImage() {
  const blob = await encodeAvatar((type, quality) => new Promise((resolve) => crop.canvas.toBlob(resolve, type, quality)));
  if (!blob) throw new Error('image');
  return blob;
}

// Un pseudo se change une fois tous les 30 jours : la base décide, l'écran le dit avant l'essai.
const USERNAME_HINT = $('#edit-username-hint').textContent;
function showUsernameRule() {
  const next = me.username_next_change && new Date(me.username_next_change);
  username.readOnly = Boolean(next);
  $('#edit-username-hint').textContent = next
    ? `Tu as changé de pseudo il y a moins de 30 jours. Prochain changement possible le ${next.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`
    : `${USERNAME_HINT} Un changement tous les 30 jours au plus ; ton ancien pseudo te reste réservé pendant ce temps.`;
}

$('#image-remove').addEventListener('click', () => {
  picking += 1;
  dropFile();
  setError(fileInput, '');
  usePhoto = false;
  preview();
  $('#image-change').focus();   // le bouton « Retirer » vient de disparaître
  if (me.has_image) showSuccess(editStatus, 'Ta photo sera supprimée quand tu enregistreras.');
});

// --- Éditer : personnages, textes, aperçu ----------------------------------------
function listCharacters() {
  $('#character-list').replaceChildren(...characters.map(({ id, name, tagline, avatar, level_min: level }) => {
    const locked = level > me.level && id !== me.character?.id;
    const input = element('input', { type: 'radio', name: 'character', value: id, disabled: locked, checked: id === me.character?.id });
    return element('label', { className: locked ? 'character locked' : 'character' }, input,
      element('img', { src: avatar, alt: '', width: 72, height: 72, className: 'avatar' }),
      element('strong', { textContent: name }), element('small', { textContent: locked ? `Verrouillé : niveau\u00a0${level}` : tagline }));
  }));
}

function preview() {
  $('#image-remove').hidden = !usePhoto;
  $('#edit-bio-count').textContent = `${bio.value.length} / ${BIO_MAX} caractères`;
  $('#edit-about-count').textContent = `${about.value.length} / ${ABOUT_MAX} caractères. Texte simple.`;
  $('#preview-username').textContent = username.value.trim() || '…';
  $('#preview-bio').textContent = bio.value.trim();
  $('#preview-about').textContent = about.value.trim();
  $('#preview-listed').textContent = listed.checked ? 'Visible dans Pirates.' : 'Profil caché : toi seul peux voir ta page.';
  const chosen = characters.find(({ id }) => id === characterChoice())?.avatar ?? characterAvatar(me);
  const shown = (usePhoto && (crop.bitmap ? crop.canvas.toDataURL() : savedImage)) || chosen;
  $('#preview-avatar').src = shown;
  $('#photo-avatar').src = shown;
}
form.addEventListener('input', preview);
form.addEventListener('change', preview);
bio.addEventListener('keydown', (event) => { if (event.key === 'Enter') event.preventDefault(); });   // une seule ligne

async function openEditor() {
  clearState(status);
  if (!ready) {
    showError(status, 'L’édition du profil n’est pas encore ouverte : la base de données attend une mise à jour.');
    return;
  }
  $('#view').hidden = $('#card-more').hidden = true;   // pendant l'édition, la carte reste une simple barre
  card.refresh();
  form.hidden = false;
  form.reset();
  dropFile();
  setError(username, '');
  setError(fileInput, '');
  username.value = me.username;
  showUsernameRule();
  bio.value = me.bio;
  about.value = me.about;
  listed.checked = me.listed;
  picking += 1;
  usePhoto = me.has_image;
  preview();
  $('#edit-title').focus();
  window.scrollTo(0, 0);
  showLoading(editStatus, 'Chargement des personnages…');
  const save = $('#save');
  save.disabled = true;
  try {
    const [list, answers, image] = await Promise.all([
      supabase.from('pirate_profiles').select('id, name, tagline, avatar, level_min').order('position'),
      supabase.from('platform_interests').select('platform'),
      loadImage(me).catch(() => null),
    ]);
    if (list.error) throw list.error;
    characters = list.data;
    if (savedImage) URL.revokeObjectURL(savedImage);
    savedImage = image;
    platforms = answers.error ? null : answers.data.map(({ platform }) => platform);
    $('#edit-platforms').hidden = !platforms;
    survey.set(platforms ?? []);
    listCharacters();
    clearState(editStatus);
    save.disabled = false;
  } catch (error) {
    showError(editStatus, `${translateError(error)} Ferme l’édition et rouvre-la pour réessayer.`);
  }
  preview();
}

function closeEditor() {
  form.hidden = true;
  $('#view').hidden = $('#card-more').hidden = false;
  dropFile();
  show();
}

function route() {
  if (window.location.hash === '#modifier') openEditor();
  else if (!form.hidden) closeEditor();
}
function leaveEditor() {
  window.history.replaceState(null, '', window.location.pathname);
  closeEditor();
  $('#edit-link').focus();
}
$('#cancel').addEventListener('click', leaveEditor);
window.addEventListener('hashchange', route);

// --- Enregistrer --------------------------------------------------------------
async function saveImage(blob) {
  const files = supabase.storage.from('avatars');
  const { error } = blob
    ? await files.upload(avatarPath(me), blob, { upsert: true, contentType: blob.type, cacheControl: '0' })
    : await files.remove([avatarPath(me)]);
  if (error) throw error;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const save = $('#save');
  if (save.disabled) return;
  const name = username.value.trim();
  setError(username, usernameError(name));
  setError(fileInput, '');
  const missing = platforms && survey.check();
  const invalid = [username, fileInput].find((input) => input.hasAttribute('aria-invalid')) ?? missing;
  if (invalid) { invalid.focus(); return; }

  save.disabled = true;
  save.setAttribute('aria-busy', 'true');
  showLoading(editStatus, 'Enregistrement…');
  try {
    let blob = null;
    if (usePhoto && crop.bitmap) {
      try { blob = await encodeImage(); } catch {
        setError(fileInput, 'Ton navigateur n’arrive pas à préparer cette image. Essaie avec une autre, ou garde ton personnage.');
        clearState(editStatus);
        fileInput.focus();
        return;
      }
    }
    const { error } = await supabase.rpc('save_my_profile', {
      p_username: name, p_character: characterChoice(), p_bio: bio.value, p_about: about.value, p_listed: listed.checked });
    if (error?.code === '23505') {
      setError(username, 'Ce pseudo est déjà pris ou réservé.');
      clearState(editStatus);
      username.focus();
      return;
    }
    if (error?.code === '23514') {
      showError(editStatus, 'Un texte contient un caractère invisible ou dépasse la limite. Corrige-le, puis réessaie.');
      return;
    }
    if (error) throw error;

    // Le profil est enregistré ; un échec ici se dit, sans prétendre que tout a échoué.
    const problems = [];
    if (blob || (!usePhoto && me.has_image)) await saveImage(blob).catch(() => problems.push('ta photo'));
    const answers = survey.answers();
    if (platforms && [...answers].sort().join() !== [...platforms].sort().join()) await saveSurvey(supabase, answers).catch(() => problems.push('ta réponse au sondage'));

    me = await fetchMe();
    if (problems.length) {
      showError(editStatus, `Ton profil est enregistré, mais pas ${problems.join(' ni ')}. Réessaie dans un instant.`);
      return;
    }
    leaveEditor();
    showSuccess(status, 'Ton profil est enregistré.');
    status.scrollIntoView({ block: 'nearest' });
  } catch (error) {
    showError(editStatus, translateError(error));
  } finally {
    save.disabled = false;
    save.removeAttribute('aria-busy');
  }
});

show();
route();
