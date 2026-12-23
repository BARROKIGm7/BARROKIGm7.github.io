// Les pièces communes de l'observatoire : appels à la base, fiches, messages, identité d'un membre.
// Tout texte venu de la base passe par h() (textContent) : jamais de HTML.
import { supabase } from '../supabase-client.js';
import { translateError } from '../lib/auth-errors.js';
import { h, number, s } from './charts.js';

export const $ = (id) => document.getElementById(id);
export const never = () => new Promise(() => {});
export const SESSION_KEY = 'wappity-observatoire';   // sessionStorage : le code a été demandé dans cet onglet

const HOUR = 3_600_000;
const clock = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const dated = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const full = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
export const fullDate = (time) => (time ? full.format(new Date(time)) : 'jamais');
export const stamp = (time) => (Date.now() - new Date(time) < 12 * HOUR ? clock : dated).format(new Date(time));
export function ago(time) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(time)) / 60_000));
  if (minutes < 1) return 'moins d’une minute';
  if (minutes < 60) return `${minutes} min`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}` : `${Math.floor(minutes / 1440)} j`;
}
export const plural = (n, one, many = `${one}s`) => `${number.format(n)} ${n > 1 ? many : one}`;

// Les messages des fonctions admin sont écrits en français pour cette page : on les montre tels quels.
export const words = (error) => (error?.code === 'P0001' && error.message ? error.message : translateError(error));

// Une lecture ou une action. La base a le dernier mot : si elle ne reconnaît plus l'admin, on redemande le code.
export async function ask(query) {
  const { data, error } = await query;
  if (!error) return data;
  if (/^Réservé à l'admin/.test(error.message ?? '')) {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.reload();
    return never();
  }
  throw error;
}
export const rpc = (name, args) => ask(supabase.rpc(name, args));

let toastTimer = 0;
export function toast(text) {
  $('toast').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 7000);
}

// Un bouton occupé pendant son action, et une erreur toujours visible.
export function button(text, action, className = 'act') {
  const node = h('button', { type: 'button', className }, text);
  node.addEventListener('click', async () => {
    if (node.getAttribute('aria-busy') === 'true') return;
    node.setAttribute('aria-busy', 'true');
    try { await action(); } catch (error) { toast(words(error)); }
    node.removeAttribute('aria-busy');
  });
  return node;
}
export const icon = (name) => s('svg', { class: 'icon', 'aria-hidden': 'true' }, s('use', { href: `#i-${name}` }));
export const facts = (pairs) => h('dl', { className: 'facts' }, pairs.flatMap(([name, value]) => [h('dt', {}, name), h('dd', {}, value instanceof Node ? value : String(value))]));
export const empty = (...content) => h('li', { className: 'empty' }, ...content);

// Une carte qui se charge : chargement, contenu, ou erreur avec « Réessayer ».
export function card(id, load) {
  const state = h('p', { className: 'state', role: 'status' });
  $(id).querySelector('.card-head').after(state);
  let turn = 0;
  let loaded = false;
  return async function refresh() {
    const mine = ++turn;
    if (!loaded) { state.hidden = false; state.dataset.state = 'loading'; state.replaceChildren('Chargement…'); }
    $(id).setAttribute('aria-busy', 'true');
    try {
      const show = await load();
      if (mine !== turn) return;     // une lecture plus récente est partie
      show();
      loaded = true;
      state.hidden = true;
    } catch (error) {
      if (mine !== turn) return;
      state.hidden = false;
      state.dataset.state = 'error';
      state.replaceChildren(words(error), ' ', button('Réessayer', refresh));
    } finally {
      if (mine === turn) $(id).removeAttribute('aria-busy');
    }
  };
}

// --- La fiche (fenêtre) -------------------------------------------------------
const sheet = $('sheet');
export function openSheet(title, ...content) {
  sheet.replaceChildren(h('header', { className: 'card-head' }, h('h2', { id: 'sheet-title', tabIndex: -1 }, title)), ...content);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
export const closeSheet = () => sheet.close();
sheet.addEventListener('click', (event) => { if (event.target === sheet) closeSheet(); });

// Un formulaire dans la fiche : `send` renvoie une promesse ; l'erreur s'affiche dessous, rien n'est perdu.
export function sheetForm(title, fields, { submit, className = 'button primary', send }) {
  const error = h('p', { className: 'field-error', role: 'alert' });
  const go = h('button', { type: 'submit', className }, submit);
  const form = h('form', { noValidate: true, className: 'reason' }, ...fields, error,
    h('div', { className: 'confirm-actions' }, button('Annuler', closeSheet, 'button'), go));
  form.addEventListener('input', () => { error.textContent = ''; });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (go.disabled) return;
    go.disabled = true;
    go.setAttribute('aria-busy', 'true');
    try { await send(form.elements); closeSheet(); } catch (problem) { error.textContent = problem instanceof Error && !problem.code && !problem.status && problem.name === 'Error' ? problem.message : words(problem); }
    go.disabled = false;
    go.removeAttribute('aria-busy');
  });
  openSheet(title, form);
  return form;
}
export const field = (label, input) => h('label', {}, label, input);
export const select = (name, options, value) => h('select', { name }, Object.entries(options).map(([id, text]) => h('option', { value: id, selected: id === value }, text)));

// --- Identité : la même sur chaque ligne ----------------------------------------
export const known = new Map();   // membres déjà lus : id → ligne de admin_list_users
export function who({ id, username, avatar, status }) {
  const member = known.get(id);
  return h('span', { className: 'who' }, h('img', { src: avatar ?? member?.avatar ?? '/assets/pirates/neutre.svg', alt: '', width: 32, height: 32 }),
    h('span', {}, h('strong', {}, username ?? 'compte supprimé'), (status ?? member?.status) === 'suspended' && h('em', { className: 'flag' }, 'Suspendu')));
}
