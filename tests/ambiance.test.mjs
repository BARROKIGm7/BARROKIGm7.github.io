// Moteur de son : état (node --test) avec un faux AudioContext. Aucune synthèse réelle ici.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_VOLUME, MAX_GAIN, STORAGE_ON, STORAGE_VOLUME, clampVolume, createAmbiance } from '../assets/js/ambiance.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), data };
}

function fakeAudio() {
  const created = [];
  class FakeAudioContext {
    constructor() { this.state = 'suspended'; this.resumed = 0; this.suspended = 0; created.push(this); }
    resume() { this.state = 'running'; this.resumed += 1; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; this.suspended += 1; return Promise.resolve(); }
  }
  const levels = [];
  const played = [];
  const graph = () => ({ start() {}, setLevel: (v) => levels.push(v), play: (name) => played.push(name), stop() {} });
  return { FakeAudioContext, created, levels, played, graph };
}

const make = (storage = memoryStorage(), audio = fakeAudio()) =>
  ({ audio, storage, ambiance: createAmbiance({ AudioContextClass: audio.FakeAudioContext, storage, graph: audio.graph, log: () => {} }) });

test('coupé par défaut, volume par défaut bas', () => {
  const { ambiance } = make();
  assert.equal(ambiance.enabled, false);
  assert.equal(ambiance.volume, DEFAULT_VOLUME);
  assert.ok(DEFAULT_VOLUME * MAX_GAIN <= 0.25);
});

test('aucun AudioContext avant un geste, même si le son était activé à la visite précédente', () => {
  const { ambiance, audio } = make(memoryStorage({ [STORAGE_ON]: 'on' }));
  assert.equal(ambiance.enabled, true);
  assert.equal(ambiance.play('tick'), false);
  ambiance.setVolume(0.8);
  assert.equal(audio.created.length, 0, 'pas de contexte sans geste');
  ambiance.gesture();
  assert.equal(audio.created.length, 1);
  assert.equal(ambiance.context.state, 'running');
});

test('son coupé : un geste ne crée pas de contexte et aucun son ne joue', () => {
  const { ambiance, audio } = make();
  ambiance.gesture();
  ambiance.gesture();
  assert.equal(audio.created.length, 0);
  assert.equal(ambiance.play('portal'), false);
  assert.deepEqual(audio.played, []);
});

test('activer depuis un clic crée un seul contexte ; les sons jouent ; couper les rend muets', () => {
  const { ambiance, audio } = make();
  ambiance.toggle();
  ambiance.toggle();
  ambiance.toggle();
  assert.equal(audio.created.length, 1, 'un seul AudioContext pour la page');
  assert.equal(ambiance.play('portal'), true);
  ambiance.toggle();
  assert.equal(ambiance.play('portal'), false);
  assert.equal(audio.levels.at(-1), 0);
  assert.deepEqual(audio.played, ['portal']);
});

test('choix mémorisés : son et volume relus à la visite suivante', () => {
  const storage = memoryStorage();
  const first = make(storage).ambiance;
  first.toggle();
  first.setVolume(0.65);
  assert.equal(storage.data.get(STORAGE_ON), 'on');
  assert.equal(storage.data.get(STORAGE_VOLUME), '0.65');
  const second = make(storage).ambiance;
  assert.equal(second.enabled, true);
  assert.equal(second.volume, 0.65);
  second.toggle();
  assert.equal(make(storage).ambiance.enabled, false);
});

test('volume borné entre 0 et 1, gain général jamais au-dessus de MAX_GAIN', () => {
  assert.equal(clampVolume(4), 1);
  assert.equal(clampVolume(-2), 0);
  assert.equal(clampVolume('abc'), DEFAULT_VOLUME);
  const { ambiance, audio } = make(memoryStorage({ [STORAGE_VOLUME]: '9' }));
  assert.equal(ambiance.volume, 1);
  ambiance.toggle();
  ambiance.setVolume(50);
  assert.ok(audio.levels.every((v) => v >= 0 && v <= MAX_GAIN), audio.levels.join(','));
});

test('onglet caché : suspendu et muet ; au retour, reprise', () => {
  const { ambiance } = make();
  ambiance.toggle();
  ambiance.setHidden(true);
  assert.equal(ambiance.context.state, 'suspended');
  assert.equal(ambiance.play('tick'), false);
  ambiance.setHidden(false);
  assert.equal(ambiance.context.state, 'running');
  assert.equal(ambiance.play('tick'), true);
});

test('stockage bloqué ou Web Audio absente : aucune erreur, le site reste muet', () => {
  const broken = { getItem() { throw new Error('bloqué'); }, setItem() { throw new Error('bloqué'); } };
  const ambiance = createAmbiance({ AudioContextClass: undefined, storage: broken, log: () => {} });
  ambiance.toggle();
  ambiance.setVolume(0.2);
  assert.equal(ambiance.hasContext, false);
  assert.equal(ambiance.play('tick'), false);
  const failing = createAmbiance({ AudioContextClass: class { constructor() { throw new Error('refusé'); } }, storage: null, log: () => {} });
  failing.toggle();
  assert.equal(failing.play('tick'), false);
});
