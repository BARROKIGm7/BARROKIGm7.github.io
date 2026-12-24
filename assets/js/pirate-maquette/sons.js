// Sons, vibrations et notifications : réglage, essais et centre de notifications. Sons fabriqués ici, sans fichier.
import { NOTICES, SOUNDS } from './data.js';
import { $, backHead, box, button, demo, guide, h, help, icon, list, say, sr, todo } from './ui.js';

const prefs = { on: false, volume: 25, terminal: false, quiet: true, from: '22:00', to: '07:00', push: false };
let audio = null;
let busyUntil = 0;
const GAP_MS = 120;           // silence minimum entre deux sons

const minutes = (text) => { const [a, b] = text.split(':').map(Number); return a * 60 + b; };
// Heures calmes, même à cheval sur minuit.
export const isQuiet = (now, from, to) => { const [n, a, b] = [now, from, to].map(minutes); return a <= b ? n >= a && n < b : n >= a || n < b; };
const quietNow = () => prefs.quiet && isQuiet(new Date().toTimeString().slice(0, 5), prefs.from, prefs.to);

// Rend la raison d'un silence, ou rien si le son est parti.
function play(sound, trial = false) {
  if (!prefs.on) return 'Sons coupés : active-les d’abord.';
  if (document.hidden) return 'Onglet en arrière-plan : silence.';
  if (!trial && quietNow()) return 'Heures calmes : silence.';
  if (performance.now() < busyUntil) return 'Un son à la fois.';
  audio ??= new AudioContext();
  busyUntil = performance.now() + sound.ms + GAP_MS;
  const start = audio.currentTime + 0.01;
  const end = start + sound.ms / 1000;
  const wave = audio.createOscillator();
  const level = audio.createGain();
  wave.type = sound.wave;
  sound.notes.forEach((hz, i) => wave.frequency.setValueAtTime(hz, start + (i * sound.ms) / sound.notes.length / 1000));
  level.gain.setValueAtTime(0, start);
  level.gain.linearRampToValueAtTime((prefs.volume / 100) * 0.3, start + 0.01);
  level.gain.linearRampToValueAtTime(0, end);
  wave.connect(level).connect(audio.destination);
  wave.start(start);
  wave.stop(end);
  if (sound.buzz) navigator.vibrate?.(sound.buzz);
  return '';
}
function paintSwitch() {
  const b = $('sound');
  b.setAttribute('aria-pressed', String(prefs.on));
  b.textContent = prefs.on ? 'Sons : oui' : 'Sons : non';
}
function setOn(on) { prefs.on = on; paintSwitch(); say(on ? 'Sons et vibrations activés, volume bas.' : 'Sons et vibrations coupés.'); if (window.location.hash === '#sons') window.dispatchEvent(new Event('hashchange')); }
export function startSounds() { $('sound').addEventListener('click', () => setOn(!prefs.on)); paintSwitch(); paintBell(); $('bell').addEventListener('click', () => { window.location.hash = 'notifications'; }); }

export function sounds() {
  const check = (key, text, action) => h('label', { className: 'px-check' }, h('input', { type: 'checkbox', checked: prefs[key], onchange: (event) => { if (action) action(event.target.checked); else prefs[key] = event.target.checked; } }), h('span', {}, text));
  const status = h('p', { role: 'status', className: 'px-sub' });
  const volume = h('input', { type: 'range', id: 'volume', min: 0, max: 100, value: prefs.volume, oninput: () => { prefs.volume = Number(volume.value); shown.textContent = `${prefs.volume} %`; } });
  const shown = h('output', { htmlFor: 'volume' }, `${prefs.volume} %`);
  const hour = (key, label) => h('div', { className: 'px-field' }, h('label', { htmlFor: `heure-${key}` }, label), h('input', { type: 'time', id: `heure-${key}`, value: prefs[key], onchange: (event) => { if (event.target.value) prefs[key] = event.target.value; } }));
  const trial = (sound) => { status.textContent = play(sound, true) || `${sound.name} : ${sound.sees}`; };
  return [backHead('sons', 'Sons et vibrations', help('Régler ce que tu entends et ce que tu sens.', 'Les vibrations ne marchent pas sur iPhone. Elles ne sont donc jamais le seul signal.', 'Chaque son a un équivalent visible. Rien ne se joue au chargement d’une page.')),
    guide('les sons sont coupés au départ. Active-les si tu veux, tout reste compréhensible sans eux.'),
    h('div', { className: 'px-two' }, box('Réglage', [demo('P2')], check('on', 'Sons et vibrations', setOn), h('div', { className: 'px-field' }, h('label', { htmlFor: 'volume' }, 'Volume ', shown), volume), check('terminal', 'Frappe du terminal de ROOT'), button('Essayer', () => trial(SOUNDS[1]), 'primary'), status),
      box('Heures calmes', [demo('P2')], check('quiet', 'Ni son, ni vibration, ni notification hors de la page'), hour('from', 'De'), hour('to', 'À'), h('p', { className: 'px-sub' }, 'Les notifications arrivent quand même dans la cloche, en silence.'))),
    box('Les sons', [demo('P2'), todo('liste à valider par Eykem')], list('Les sons', SOUNDS.map((sound) => h('div', { className: 'px-row' }, h('span', { className: 'px-lines' }, h('b', {}, sound.name), h('span', { className: 'px-sub' }, `${sound.ms} ms · tu vois : ${sound.sees}`)), h('span', { className: 'end' }, h('button', { type: 'button', className: 'button', onclick: () => trial(sound) }, 'Écouter', sr(` : ${sound.name}`)))))), h('p', { className: 'px-sub' }, 'Tous fabriqués par le navigateur à partir de notes écrites pour WAPPπY : aucun fichier, aucun son emprunté.'))];
}

// --- Notifications ----------------------------------------------------------------
const unread = () => NOTICES.filter((n) => !n.read).length;
function paintBell() { const n = unread(); $('bell').replaceChildren(icon('cloche'), h('span', { 'aria-hidden': 'true' }, String(n))); $('bell').setAttribute('aria-label', `Notifications : ${n} non lue${n > 1 ? 's' : ''}`); }
export function notifications() {
  const redraw = () => { paintBell(); window.dispatchEvent(new Event('hashchange')); };
  const arrive = () => { const thread = NOTICES.find((n) => n.thread === 'lyra'); thread.count += 1; thread.read = false; thread.when = 'maintenant'; NOTICES.sort((a, b) => (b === thread) - (a === thread)); play(SOUNDS.find((s) => s.id === 'message')); redraw(); say('Nouveau message de demo_lyra.'); };
  return [backHead('notifications', 'Notifications', help('Ce qui te concerne, au même endroit.', 'Jamais de notification pour tes propres actions. Un même fil est regroupé.', 'Hors de la page : seulement si tu le demandes toi-même.')),
    guide(unread() ? 'ouvre une ligne pour aller au bon endroit.' : 'tout est lu.'),
    h('section', { className: 'px-box' }, h('h2', {}, `${unread()} non lue${unread() > 1 ? 's' : ''}`, demo('P2')), h('div', { className: 'px-actions' }, button('Tout marquer comme lu', () => { NOTICES.forEach((n) => { n.read = true; }); redraw(); }), button('Simuler une arrivée', arrive)),
      list('Notifications', NOTICES.map((n) => h('a', { className: 'px-row', href: `#${n.to}`, onclick: () => { n.read = true; paintBell(); } }, h('span', { className: 'px-round' }, icon(n.icon)), h('span', { className: 'px-lines' }, h('span', {}, h('b', {}, n.text(n.count))), h('span', { className: n.read ? 'px-dim' : 'up' }, n.read ? 'lue' : '● non lue')), h('span', { className: 'end px-dim' }, n.when))))),
    box('Hors de la page', [demo('P2')], h('p', {}, prefs.push ? 'Demandées sur cet appareil (démo).' : 'Coupées. Rien ne te sera demandé à ton arrivée.'), button(prefs.push ? 'Ne plus recevoir' : 'Recevoir sur cet appareil', () => { prefs.push = !prefs.push; redraw(); say('Démo : aucune autorisation n’est demandée au navigateur.'); }), h('p', { className: 'px-sub' }, 'Sur iPhone, elles n’arrivent que si le site est ajouté à l’écran d’accueil.')),
    h('p', {}, h('a', { className: 'button', href: '#sons' }, 'Sons, vibrations et heures calmes'))];
}
