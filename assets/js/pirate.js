// La page publique d'un pirate : /pirate.html?nom=pseudo. Un membre caché et un pseudo inconnu donnent le même message.
import { requireAccount } from './guard.js';
import { mountGuide } from './guide.js';
import { mountSearch } from './search.js';
import { supabase } from './supabase-client.js';
import { drawVerified } from './identity.js';
import { element, pirateError, showFace } from './pirate-list.js';
import { clearState, showError, showLoading, showSuccess } from './ui.js';
import './fond.js';

const REASONS = ['Image d’une autre personne', 'Contenu haineux, sexuel ou illégal', 'Se fait passer pour quelqu’un', 'Copie d’une œuvre', 'Autre problème'];
const $ = (id) => document.getElementById(id);
await requireAccount({ route: 'hub' });
mountSearch();
mountGuide($('guide'), {
  world: 'pirate',
  message: 'voici ce que ce pirate a choisi de montrer.',
  help: {
    title: 'La page d’un pirate',
    what: 'La photo, le pseudo, le badge, le niveau, la bio et « À propos » d’un membre qui a choisi d’apparaître.',
    limits: 'Jamais son email. « Vérifié » dit que le compte est confirmé, pas qui est la personne.',
    legal: 'Signale une photo volée ou illégale : une personne regardera. On ne dit pas qui a signalé.',
  },
});

function askReport(pirate) {
  const reason = element('select', { id: 'reason', required: true }, element('option', { value: '', textContent: 'Choisis un motif' }), ...REASONS.map((text) => element('option', { value: text, textContent: text })));
  const problem = element('p', { className: 'field-error', id: 'reason-error' });
  problem.setAttribute('role', 'alert');
  reason.setAttribute('aria-describedby', 'reason-error');
  const send = element('button', { type: 'submit', className: 'button primary', textContent: 'Envoyer' });
  const cancel = element('button', { type: 'button', className: 'button', textContent: 'Annuler' });
  const form = element('form', { method: 'dialog', noValidate: true }, element('h2', { id: 'report-title', textContent: 'Signaler cette photo' }),
    element('p', { textContent: 'Une personne regardera. Aucune sanction n’est automatique, et on ne dit pas qui a signalé.' }),
    element('div', { className: 'field' }, element('label', { htmlFor: 'reason', textContent: 'Motif' }), reason, problem), element('div', { className: 'confirm-actions' }, cancel, send));
  const dialog = element('dialog', { className: 'glass help' }, form);
  dialog.setAttribute('aria-labelledby', 'report-title');
  dialog.addEventListener('close', () => dialog.remove());
  cancel.addEventListener('click', () => dialog.close());
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (send.disabled) return;
    if (!reason.value) { problem.textContent = 'Choisis un motif.'; reason.focus(); return; }
    send.disabled = true;
    const { error } = await supabase.rpc('report_image', { p_member: pirate.id, p_reason: reason.value });
    send.disabled = false;
    if (error) { problem.textContent = pirateError(error); return; }
    dialog.close();
    $('report').hidden = true;
    showSuccess($('status'), 'Signalement envoyé. Merci : une personne va regarder.');
  });
  document.body.append(dialog);
  dialog.showModal();
}

showLoading($('status'));
try {
  const { data: pirate, error } = await supabase.rpc('pirate_page', { p_username: new URLSearchParams(window.location.search).get('nom') ?? '' });
  if (error) throw error;
  if (!pirate) {
    showError($('status'), 'Aucun pirate visible ici. Le pseudo n’existe pas, ou ce membre a choisi de rester caché.');
  } else {
    clearState($('status'));
    document.title = `${pirate.username} — WAPPπY`;
    showFace($('face'), { ...pirate, avatar: pirate.character?.avatar });
    $('name').textContent = pirate.username;
    if (pirate.verified) drawVerified($('badge'));
    $('role').textContent = [pirate.character?.name, `Niveau ${pirate.level}`, pirate.title].filter(Boolean).join(' — ');
    $('bio').textContent = pirate.bio || 'Pas encore de bio.';
    $('about').textContent = pirate.about || 'Rien pour le moment.';
    $('mine').hidden = !pirate.mine;
    $('report').hidden = pirate.mine || !pirate.has_image;
    $('report').addEventListener('click', () => askReport(pirate));
    $('sheet').hidden = false;
  }
} catch (error) {
  showError($('status'), pirateError(error));
}
