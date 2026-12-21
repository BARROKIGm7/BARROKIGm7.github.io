// Provisoire : wake.html et hub.html jusqu'à l'étape 3.
import { requireAccount } from './guard.js';
import { logout } from './account.js';
import { translateError } from './lib/auth-errors.js';
import { showError } from './ui.js';

const me = await requireAccount();
document.querySelector('#username').textContent = me.username;

const button = document.querySelector('#logout');
button.addEventListener('click', async () => {
  button.disabled = true;
  try {
    await logout();
  } catch (error) {
    showError(document.querySelector('#status'), translateError(error));
    button.disabled = false;
  }
});
