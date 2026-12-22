// Moteur de son de WAPPπY (étape 3b) : tout est synthétisé par la Web Audio API, sans fichier
// ni bibliothèque. Son COUPÉ par défaut ; un seul AudioContext, créé au premier geste de
// l'utilisateur et seulement si le son est activé ; pause quand l'onglet est caché.
// Aucune information ne passe uniquement par le son.

export const STORAGE_ON = 'wappity-son';
export const STORAGE_VOLUME = 'wappity-volume';
export const DEFAULT_VOLUME = 0.4;
export const MAX_GAIN = 0.5;           // volume général bas : 100 % du curseur = gain 0,5

export function clampVolume(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(1, Math.max(0, number)) : DEFAULT_VOLUME;
}

// --- État (logique testable, sans DOM) -----------------------------------
export function createAmbiance({ AudioContextClass, storage, graph = buildGraph, log = console.debug }) {
  const read = (key) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };
  const write = (key, value) => { try { storage?.setItem(key, value); } catch { /* choix non mémorisé */ } };

  let enabled = read(STORAGE_ON) === 'on';
  const stored = read(STORAGE_VOLUME);
  let volume = stored === null ? DEFAULT_VOLUME : clampVolume(stored);
  let gestured = false;
  let hidden = false;
  let context = null;
  let sound = null;
  const listeners = new Set();

  function ensureContext() {
    if (context || !AudioContextClass) return;
    try {
      context = new AudioContextClass();
      sound = graph(context, volume * MAX_GAIN);
    } catch (error) {
      log('Son indisponible :', error?.message ?? error);   // le site reste muet, sans erreur
      context = null;
      sound = null;
      AudioContextClass = null;
    }
  }

  function apply() {
    const audible = enabled && gestured && !hidden;
    if (audible) ensureContext();
    if (!context) return;
    if (audible) {
      context.resume?.();
      sound?.setLevel(volume * MAX_GAIN);
      sound?.start();
    } else {
      sound?.setLevel(0);
      if (hidden) context.suspend?.();
    }
  }

  function notify() { for (const listener of listeners) listener(api); }

  const api = {
    get enabled() { return enabled; },
    get volume() { return volume; },
    get hasContext() { return context !== null; },
    get context() { return context; },
    // À appeler depuis un vrai geste (clic, toucher, touche) : avant, aucun AudioContext.
    gesture() {
      if (gestured) return;
      gestured = true;
      apply();
    },
    setEnabled(on) {
      enabled = Boolean(on);
      write(STORAGE_ON, enabled ? 'on' : 'off');
      apply();
      notify();
    },
    toggle() {
      api.gesture();
      api.setEnabled(!enabled);
    },
    setVolume(value) {
      volume = clampVolume(value);
      write(STORAGE_VOLUME, String(volume));
      if (enabled && context) sound?.setLevel(volume * MAX_GAIN);
      notify();
    },
    setHidden(value) {
      hidden = Boolean(value);
      apply();
    },
    // Joue un son d'évènement s'il est audible ; rend false sinon (le site ne dépend jamais du son).
    play(name, options) {
      if (!enabled || !gestured || hidden || !context || !sound) return false;
      try { sound.play(name, options); } catch (error) { log('Son non joué :', name, error?.message); return false; }
      return true;
    },
    onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
  return api;
}

// --- Synthèse : les ondes célestes et les sons d'évènements ------------------
const random = (min, max) => min + Math.random() * (max - min);

function setPosition(panner, x, y, z, time) {
  if (panner.positionX) {
    panner.positionX.setTargetAtTime(x, time, 0.4);
    panner.positionY.setTargetAtTime(y, time, 0.4);
    panner.positionZ.setTargetAtTime(z, time, 0.4);
  } else {
    panner.setPosition(x, y, z);
  }
}

function makePanner(context, x = 0, y = 0, z = -1) {
  const panner = context.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 1;
  panner.rolloffFactor = 0.4;
  if (panner.positionX) {
    panner.positionX.value = x;
    panner.positionY.value = y;
    panner.positionZ.value = z;
  } else {
    panner.setPosition(x, y, z);
  }
  return panner;
}

// Réponse impulsionnelle générée : bruit stéréo qui décroît sur 5 secondes (longue réverbération).
function makeImpulse(context, seconds = 5) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  return buffer;
}

function makeNoise(context, seconds = 3) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function lfo(context, frequency, depth, target) {
  const osc = context.createOscillator();
  osc.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.value = depth;
  osc.connect(gain).connect(target);
  osc.start();
  return osc;
}

export function buildGraph(context) {
  const master = context.createGain();
  master.gain.value = 0;
  const compressor = context.createDynamicsCompressor();
  master.connect(compressor).connect(context.destination);

  const reverb = context.createConvolver();
  reverb.buffer = makeImpulse(context, 5);
  const reverbReturn = context.createGain();
  reverbReturn.gain.value = 0.55;
  reverb.connect(reverbReturn).connect(master);

  // Sortie d'une voix : un sec vers le maître, un envoi vers la réverbération.
  const route = (node, wet = 0.5) => {
    node.connect(master);
    const send = context.createGain();
    send.gain.value = wet;
    node.connect(send).connect(reverb);
  };

  const noise = makeNoise(context, 3);
  let started = false;
  let orbitTimer = 0;
  let eventTimers = [];

  // La nappe : quintes et octaves, désaccord et filtre qui respirent très lentement.
  function startPad() {
    const now = context.currentTime;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.6;
    lfo(context, 0.031, 650, filter.frequency);
    const pad = context.createGain();
    pad.gain.setValueAtTime(0, now);
    pad.gain.linearRampToValueAtTime(0.16, now + 6);
    const panner = makePanner(context, 0, 0, -2);
    filter.connect(pad).connect(panner);
    route(panner, 0.7);
    // 55 Hz et ses quintes et octaves ; les voix hautes restent audibles sur un téléphone.
    const voices = [[55, 0.5, 'sine'], [82.5, 0.32, 'sine'], [110, 0.3, 'triangle'], [165, 0.2, 'triangle'],
      [220, 0.14, 'triangle'], [330, 0.08, 'sine'], [440, 0.05, 'sine'], [660, 0.025, 'sine']];
    for (const [frequency, gainValue, type] of voices) {
      const osc = context.createOscillator();
      osc.type = type;
      osc.frequency.value = frequency;
      lfo(context, random(0.04, 0.11), random(4, 9), osc.detune);
      const gain = context.createGain();
      gain.gain.value = gainValue;
      osc.connect(gain).connect(filter);
      osc.start();
    }

    // Le souffle cosmique : bruit filtré qui balaie lentement.
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1300;
    band.Q.value = 1.1;
    lfo(context, 0.017, 900, band.frequency);
    const breath = context.createGain();
    breath.gain.setValueAtTime(0, now);
    breath.gain.linearRampToValueAtTime(0.045, now + 8);
    const breathPanner = makePanner(context, 2, 0, 0);
    source.connect(band).connect(breath).connect(breathPanner);
    route(breathPanner, 0.8);
    source.start();

    // Le tout tourne lentement autour de l'auditeur (un tour par minute environ).
    let angle = 0;
    orbitTimer = setInterval(() => {
      angle += 0.026;
      const t = context.currentTime;
      setPosition(panner, Math.cos(angle) * 2, 0.3 * Math.sin(angle * 0.5), Math.sin(angle) * 2, t);
      setPosition(breathPanner, Math.cos(-angle * 1.3 + 2) * 2.5, 0, Math.sin(-angle * 1.3 + 2) * 2.5, t);
    }, 250);
  }

  // Sifflements descendants (« whistlers ») : une onde qui glisse de l'aigu vers le grave,
  // parfois suivie d'un écho plus étalé, comme après un rebond dans la magnétosphère.
  function whistler(delay = 0, spread = 1) {
    const t = context.currentTime + delay;
    const duration = random(1.4, 2.4) * spread;
    const osc = context.createOscillator();
    osc.type = 'sine';
    const curve = new Float32Array(32);
    const high = random(4200, 6500);
    const low = random(500, 900);
    for (let i = 0; i < curve.length; i += 1) curve[i] = low + (high - low) / Math.sqrt(1 + 30 * (i / (curve.length - 1)));
    osc.frequency.setValueCurveAtTime(curve, t, duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.035 / spread, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    const panner = makePanner(context, random(-3, 3), random(0, 1.5), random(-3, 1));
    osc.connect(gain).connect(panner);
    route(panner, 0.9);
    osc.start(t);
    osc.stop(t + duration + 0.1);
  }

  // Chœur (« chorus ») : de courts gazouillis montants, en grappe.
  function chorus() {
    const count = Math.floor(random(6, 12));
    const panner = makePanner(context, random(-3, 3), random(0, 1), random(-3, 0));
    route(panner, 0.85);
    for (let i = 0; i < count; i += 1) {
      const t = context.currentTime + random(0, 3);
      const duration = random(0.15, 0.35);
      const osc = context.createOscillator();
      const start = random(900, 1500);
      osc.frequency.setValueAtTime(start, t);
      osc.frequency.exponentialRampToValueAtTime(start * random(1.6, 2.2), t + duration);
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.018, t + duration * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain).connect(panner);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    }
  }

  function schedule(fn, min, max) {
    const timer = setTimeout(() => {
      if (context.state === 'running') fn();
      schedule(fn, min, max);
    }, random(min, max) * 1000);
    eventTimers.push(timer);
  }

  // --- Sons d'évènements ---
  function tone({ frequency, type = 'sine', gain: peak = 0.05, attack = 0.01, decay = 0.6, x = 0, y = 0, z = -1, wet = 0.4, glide }) {
    const t = context.currentTime;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);
    if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t + attack + decay);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    const panner = makePanner(context, x, y, z);
    osc.connect(gain).connect(panner);
    route(panner, wet);
    osc.start(t);
    osc.stop(t + attack + decay + 0.05);
  }

  function burst({ duration = 0.02, frequency = 3000, type = 'highpass', gain: peak = 0.04, x = 0, wet = 0.15 }) {
    const t = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    const panner = makePanner(context, x, 0, -1);
    source.connect(filter).connect(gain).connect(panner);
    route(panner, wet);
    source.start(t, random(0, 2));
    source.stop(t + duration + 0.02);
  }

  const events = {
    // Ouverture du portail : une onde qui gonfle.
    portal() {
      tone({ frequency: 70, glide: 220, type: 'sine', gain: 0.22, attack: 1.1, decay: 1.2, z: -1, wet: 0.8 });
      tone({ frequency: 140, glide: 440, type: 'triangle', gain: 0.06, attack: 1.1, decay: 1, wet: 0.9 });
      const t = context.currentTime;
      const source = context.createBufferSource();
      source.buffer = noise;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(200, t);
      filter.frequency.exponentialRampToValueAtTime(4000, t + 1.3);
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      source.connect(filter).connect(gain);
      route(gain, 0.9);
      source.start(t);
      source.stop(t + 2.3);
    },
    // Voyage d'entrée (7 s) : le portail, puis une onde céleste qui monte, culmine et retombe.
    voyage() {
      events.portal();
      const t = context.currentTime;
      const swell = (frequency, ratio, peak, type, x) => {
        const osc = context.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, t + 0.6);
        osc.frequency.exponentialRampToValueAtTime(frequency * ratio, t + 5.6);
        osc.frequency.exponentialRampToValueAtTime(frequency * ratio * 0.75, t + 7.4);
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.0001, t + 0.6);
        gain.gain.exponentialRampToValueAtTime(peak, t + 5.4);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 7.6);
        const panner = makePanner(context, x, 0.4, -1);
        setPosition(panner, -x, 0.4, -0.4, t + 6);
        osc.connect(gain).connect(panner);
        route(panner, 0.9);
        osc.start(t + 0.6);
        osc.stop(t + 7.7);
      };
      // Une quinte et ses octaves, un peu désaccordées : un chœur plutôt qu'une sirène.
      swell(55, 2, 0.16, 'sine', 0);
      swell(110.4, 2, 0.07, 'triangle', -1.5);
      swell(164.6, 2, 0.05, 'triangle', 1.5);
      swell(329.8, 2, 0.022, 'sine', -2.5);
      swell(494, 2, 0.012, 'sine', 2.5);
      whistler(4.6, 1.3);
    },
    // Tic discret du terminal.
    tick() { burst({ duration: 0.018, frequency: 3500, gain: 0.03 }); },
    // Pilules au survol ou au focus : la rouge à gauche, la bleue à droite.
    'pill-red'() { tone({ frequency: 392, type: 'triangle', gain: 0.05, attack: 0.04, decay: 0.7, x: -2.5, z: -0.5 }); },
    'pill-blue'() { tone({ frequency: 523.25, type: 'triangle', gain: 0.05, attack: 0.04, decay: 0.7, x: 2.5, z: -0.5 }); },
    // Glitch à la confirmation.
    glitch() {
      const t = context.currentTime;
      for (let i = 0; i < 7; i += 1) {
        const osc = context.createOscillator();
        osc.type = 'square';
        osc.frequency.value = random(90, 1600);
        const gain = context.createGain();
        const at = t + i * 0.028;
        gain.gain.setValueAtTime(0.035, at);
        gain.gain.setValueAtTime(0, at + 0.022);
        osc.connect(gain);
        route(gain, 0.2);
        osc.start(at);
        osc.stop(at + 0.03);
      }
      burst({ duration: 0.2, frequency: 1200, type: 'bandpass', gain: 0.04 });
    },
    // Choix : onde grave pour la rouge, carillon calme pour la bleue.
    red() {
      tone({ frequency: 41.2, glide: 55, type: 'sine', gain: 0.3, attack: 0.6, decay: 2.8, wet: 0.7 });
      tone({ frequency: 82.4, glide: 110, type: 'triangle', gain: 0.08, attack: 0.6, decay: 2.4, x: -1, wet: 0.8 });
      tone({ frequency: 61.7, type: 'sine', gain: 0.12, attack: 0.8, decay: 2.6, x: 1, wet: 0.8 });
    },
    blue() {
      for (const [ratio, peak] of [[1, 0.07], [2.76, 0.03], [5.4, 0.015]]) {
        tone({ frequency: 659.25 * ratio, type: 'sine', gain: peak, attack: 0.005, decay: 2.6, x: 1.5, wet: 0.7 });
      }
    },
  };

  return {
    start() {
      if (started) return;
      started = true;
      startPad();
      schedule(() => {
        whistler();
        if (Math.random() < 0.5) whistler(random(1.5, 2.5), 1.6);
      }, 10, 26);
      schedule(chorus, 16, 34);
    },
    setLevel(value) {
      const t = context.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(value, t, 0.25);
    },
    play(name, options) {
      events[name]?.(options);
    },
    stop() {
      clearInterval(orbitTimer);
      for (const timer of eventTimers) clearTimeout(timer);
      eventTimers = [];
    },
  };
}

// --- Page : bouton son et volume, gestes, onglet caché -------------------
function icon(paths) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const [className, d] of paths) {
    const path = document.createElementNS(ns, 'path');
    if (className) path.setAttribute('class', className);
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

function mountControls(ambiance) {
  const group = document.createElement('div');
  group.className = 'sound';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Son');

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sound-toggle';
  button.append(icon([
    [null, 'M4 9.5h3.5L12 5.5v13l-4.5-4H4z'],
    ['icon-on', 'M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11'],
    ['icon-off', 'M16 9.5l5 5M21 9.5l-5 5'],
  ]));

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'sound-volume';
  slider.min = '0';
  slider.max = '100';
  slider.step = '5';
  slider.setAttribute('aria-label', 'Volume du son');

  const render = () => {
    const label = ambiance.enabled ? 'Couper le son' : 'Activer le son';
    button.setAttribute('aria-pressed', String(ambiance.enabled));
    button.setAttribute('aria-label', label);
    button.title = label;
    const percent = Math.round(ambiance.volume * 100);
    slider.value = String(percent);
    slider.setAttribute('aria-valuetext', `${percent} %`);
  };

  button.addEventListener('click', () => ambiance.toggle());
  slider.addEventListener('input', () => ambiance.setVolume(Number(slider.value) / 100));
  ambiance.onChange(render);
  render();
  group.append(button, slider);
  document.body.append(group);
}

function startAmbiance() {
  let storage = null;
  try { storage = window.localStorage; } catch { /* stockage bloqué : rien n'est mémorisé */ }
  const ambiance = createAmbiance({ AudioContextClass: window.AudioContext || window.webkitAudioContext, storage });
  mountControls(ambiance);
  const onGesture = () => {
    ambiance.gesture();
    for (const type of ['pointerdown', 'keydown']) document.removeEventListener(type, onGesture, true);
  };
  for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, onGesture, true);
  document.addEventListener('visibilitychange', () => ambiance.setHidden(document.hidden));
  return ambiance;
}

// Une seule instance par page ; null hors navigateur (tests node).
export const ambiance = typeof window !== 'undefined' && typeof document !== 'undefined' ? startAmbiance() : null;
