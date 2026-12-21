import { supabase } from './supabase-client.js';
import { POLICY_VERSION } from './config.js';
import { canStoreSession, dropSession, fetchMe, homeFor, logEvent } from './account.js';
import { translateError } from './lib/auth-errors.js';
import { PASSWORD_MIN, isValidUsername, passwordStrength } from './lib/credentials.js';
import { clearState, showError, showLoading, showSuccess } from './ui.js';

const $ = (selector) => document.querySelector(selector);
const status = $('#status');
const views = { login: $('#login'), signup: $('#signup'), forgot: $('#forgot'), recovery: $('#recovery') };
const tabs = [$('#tab-login'), $('#tab-signup')];
const urlParams = new URLSearchParams(window.location.hash.slice(1));
const REASONS = {
  deconnexion: 'Tu es déconnecté.',
  connexion: 'Connecte-toi pour continuer. Si tu l’étais déjà, ta session a expiré.',
  expiree: 'Ta session a expiré. Reconnecte-toi.',
};
const STORAGE_BLOCKED = 'Ton navigateur bloque le stockage de ce site : la connexion serait perdue à la page suivante. '
  + 'Autorise les cookies et données de site pour cette adresse, puis recharge la page.';
let recovering = urlParams.get('type') === 'recovery';

// --- L'œil : afficher ou masquer le mot de passe -------------------------
function setRevealed(toggle, revealed) {
  const input = document.getElementById(toggle.getAttribute('aria-controls'));
  const hadFocus = document.activeElement === input;
  const { selectionStart: start, selectionEnd: end } = input;
  input.type = revealed ? 'text' : 'password';
  if (hadFocus && start !== null) input.setSelectionRange(start, end);   // le curseur ne bouge pas
  toggle.setAttribute('aria-pressed', String(revealed));
  toggle.setAttribute('aria-label', revealed ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
}

const hidePasswords = (root = document) => {
  for (const toggle of root.querySelectorAll('.reveal[aria-pressed="true"]')) setRevealed(toggle, false);
};

for (const toggle of document.querySelectorAll('.reveal')) {
  // Souris ou toucher : le champ garde le focus et la position du curseur.
  toggle.addEventListener('pointerdown', (event) => {
    if (document.activeElement === document.getElementById(toggle.getAttribute('aria-controls'))) event.preventDefault();
  });
  toggle.addEventListener('click', () => setRevealed(toggle, toggle.getAttribute('aria-pressed') !== 'true'));
}

// --- Vues et onglets -------------------------------------------------
function show(name) {
  hidePasswords();
  for (const [key, view] of Object.entries(views)) view.hidden = key !== name;
  $('#tabs').hidden = name === 'recovery';
  const active = name === 'signup' ? 'signup' : 'login';
  for (const tab of tabs) {
    const selected = tab.id === `tab-${active}`;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  clearState(status);
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => show(tab.id.slice(4)));
  tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const other = tabs[1 - index];
    show(other.id.slice(4));
    other.focus();
  });
}
$('#to-forgot').addEventListener('click', () => { show('forgot'); $('#forgot-email').focus(); });
$('#to-login').addEventListener('click', () => { show('login'); $('#login-email').focus(); });

// --- Champs ----------------------------------------------------------
function setFieldError(input, message) {
  $(`#${input.id}-error`).textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

// checks : [champ, message d'erreur ou '']. Rend true si tout est bon.
function validate(checks) {
  for (const [input, message] of checks) setFieldError(input, message);
  const firstInvalid = checks.find(([, message]) => message);
  firstInvalid?.[0].focus();
  return !firstInvalid;
}

const emailError = (input) => (input.value.trim() && input.validity.valid ? '' : 'Entre une adresse email valide.');
const newPasswordError = (input) =>
  (input.value.length < PASSWORD_MIN ? `Le mot de passe doit avoir au moins ${PASSWORD_MIN} caractères.` : '');

function watchStrength(input, meter, personal = () => []) {
  const update = () => {
    const { score, label } = passwordStrength(input.value, personal());
    meter.dataset.score = score;
    meter.lastElementChild.textContent = input.value ? label : '';
  };
  input.addEventListener('input', update);
  update();
}

// Un seul envoi à la fois ; toute erreur devient un message en français.
function onSubmit(form, handler) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hidePasswords(form);                 // le mot de passe repasse en masqué à l'envoi
    const submit = form.querySelector('[type="submit"]');
    if (submit.disabled) return;
    if (!canStoreSession()) {
      showError(status, STORAGE_BLOCKED);
      return;
    }
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    clearState(status);
    try {
      await handler();
    } catch (error) {
      showError(status, translateError(error));
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
    }
  });
}

async function enter() {
  const me = await fetchMe();
  if (!me) {
    await dropSession();
    throw new Error('profil absent');
  }
  window.location.replace(homeFor(me));
}

// --- Connexion -------------------------------------------------------
onSubmit(views.login, async () => {
  const email = $('#login-email');
  const password = $('#login-password');
  if (!validate([[email, emailError(email)], [password, password.value ? '' : 'Entre ton mot de passe.']])) return;

  showLoading(status, 'Connexion…');
  const { error } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: password.value });
  if (error) throw error;
  await logEvent('login');
  await enter();
});

// --- Inscription -----------------------------------------------------
const username = $('#signup-username');
const usernameHint = $('#signup-username-status');
const USERNAME_RULE = 'De 3 à 24 caractères : lettres sans accent, chiffres, _ . -';
const USERNAME_TAKEN = 'Ce pseudo est déjà pris.';

async function isAvailable(name) {
  const { data, error } = await supabase.rpc('username_available', { p_username: name });
  if (error) throw error;
  return data;
}

let usernameTimer;
username.addEventListener('input', () => {
  clearTimeout(usernameTimer);
  const name = username.value;
  usernameHint.textContent = '';
  setFieldError(username, name && !isValidUsername(name) ? USERNAME_RULE : '');
  if (!isValidUsername(name)) return;

  usernameTimer = setTimeout(async () => {
    usernameHint.textContent = 'Vérification…';
    let hint = '';
    let taken = false;
    try {
      taken = !(await isAvailable(name));
      if (!taken) hint = 'Pseudo disponible.';
    } catch {
      hint = 'Vérification impossible pour le moment.';
    }
    if (username.value !== name) return; // réponse en retard : le pseudo a changé
    usernameHint.textContent = hint;
    setFieldError(username, taken ? USERNAME_TAKEN : '');
  }, 400);
});

const signupPassword = $('#signup-password');
watchStrength(signupPassword, $('#signup-strength'), () => [username.value, $('#signup-email').value.split('@')[0]]);

onSubmit(views.signup, async () => {
  const email = $('#signup-email');
  const rules = $('#signup-rules');
  const adult = $('#signup-adult');
  const name = username.value;
  if (!validate([
    [username, isValidUsername(name) ? '' : USERNAME_RULE],
    [email, emailError(email)],
    [signupPassword, newPasswordError(signupPassword)],
    [rules, rules.checked ? '' : 'Tu dois accepter les règles pour t’inscrire.'],
    [adult, adult.checked ? '' : 'WAPPπY est réservé aux personnes de 18 ans ou plus.'],
  ])) return;

  showLoading(status, 'Création du compte…');
  if (!(await isAvailable(name))) {
    clearState(status);
    validate([[username, USERNAME_TAKEN]]);
    return;
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.value.trim(),
    password: signupPassword.value,
    options: { data: { username: name, policy_version: POLICY_VERSION }, emailRedirectTo: `${window.location.origin}/auth.html` },
  });
  if (error) throw error;
  if (data.session) {
    window.location.replace('/wake.html');
    return;
  }
  views.signup.reset();
  signupPassword.dispatchEvent(new Event('input'));
  usernameHint.textContent = '';
  showSuccess(status, 'Compte créé : vérifie tes emails et ouvre le lien de confirmation.');
});

// --- Mot de passe oublié ---------------------------------------------
onSubmit(views.forgot, async () => {
  const email = $('#forgot-email');
  if (!validate([[email, emailError(email)]])) return;
  showLoading(status, 'Envoi…');
  const { error } = await supabase.auth.resetPasswordForEmail(email.value.trim(), {
    redirectTo: `${window.location.origin}/auth.html`,
  });
  if (error) throw error;
  showSuccess(status, 'Si un compte existe avec cet email, un lien de réinitialisation vient de partir.');
});

const newPassword = $('#recovery-password');
watchStrength(newPassword, $('#recovery-strength'));

onSubmit(views.recovery, async () => {
  if (!validate([[newPassword, newPasswordError(newPassword)]])) return;
  showLoading(status, 'Enregistrement…');
  const { error } = await supabase.auth.updateUser({ password: newPassword.value });
  if (error) throw error;
  await logEvent('login');
  await enter();
});

// --- Arrivée sur la page ---------------------------------------------
supabase.auth.onAuthStateChange((event) => {
  if (event !== 'PASSWORD_RECOVERY') return;
  recovering = true;
  show('recovery');
});

async function start() {
  if (!canStoreSession()) {
    showError(status, STORAGE_BLOCKED);
    return;
  }
  const linkError = urlParams.get('error_code');
  const { data: { session } } = await supabase.auth.getSession();
  if (linkError) {
    show('forgot');
    showError(status, translateError({ code: linkError }));
  } else if (recovering) {
    show(session ? 'recovery' : 'forgot');
    if (!session) showError(status, translateError({ code: 'otp_expired' }));
  } else if (session) {
    showLoading(status, 'Tu es déjà connecté, redirection…');
    await enter().catch((error) => showError(status, translateError(error)));
  } else {
    const reason = REASONS[urlParams.get('motif')];
    if (reason) {
      showSuccess(status, reason);
      history.replaceState(null, '', window.location.pathname);
    }
  }
}
start();
