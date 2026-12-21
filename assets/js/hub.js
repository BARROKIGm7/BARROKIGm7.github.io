// Le hub : carte de profil (rpc('me')), les trois portes, et pour un compte bleu un lien discret
// vers la pilule rouge. Les mondes pas encore construits affichent « bientôt ».
import { requireAccount } from './guard.js';
import { logout } from './account.js';
import { translateError } from './lib/auth-errors.js';
import { showError } from './ui.js';
import './fond.js';

const $ = (selector) => document.querySelector(selector);
const PILLS = { red: 'Pilule rouge', blue: 'Pilule bleue' };

const me = await requireAccount({ route: 'hub' });

$('#username').textContent = me.username;
const pill = $('#pill');
pill.textContent = PILLS[me.pill] ?? 'Aucune pilule';
pill.dataset.pill = me.pill;
$('#level').textContent = `Niveau ${me.level}`;
$('#title').textContent = me.title ?? '';

const xp = Number(me.xp) || 0;
const bar = $('#xp-bar');
if (me.next_level_xp) {
  bar.max = me.next_level_xp;
  bar.value = Math.min(xp, me.next_level_xp);
  $('#xp-text').textContent = `${xp} / ${me.next_level_xp} XP vers le niveau suivant`;
} else {
  bar.max = 1;
  bar.value = 1;
  $('#xp-text').textContent = `${xp} XP — niveau maximal atteint`;
}

$('#red-path').hidden = me.pill !== 'blue';

const button = $('#logout');
button.addEventListener('click', async () => {
  button.disabled = true;
  try {
    await logout();
  } catch (error) {
    showError($('#status'), translateError(error));
    button.disabled = false;
  }
});
