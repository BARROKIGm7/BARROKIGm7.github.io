// « Finaliser ton entrée » : premier passage d'un compte créé par Discord (règles jamais acceptées).
// Pseudo (mêmes règles que l'inscription, disponibilité vérifiée), règles et 18 ans, puis
// accept_policy. La base vérifie tout : format et unicité du pseudo, droit de ne modifier que
// son propre pseudo (RLS + droit de colonne). Aucun avatar ni jeton Discord n'est lu ou gardé.
import { requireAccount } from './guard.js';
import { logout, homeFor } from './account.js';
import { supabase } from './supabase-client.js';
import { POLICY_VERSION } from './config.js';
import { translateError } from './lib/auth-errors.js';
import { usernameError } from './lib/credentials.js';
import { isAutomaticUsername, suggestUsername } from './lib/route.js';
import { confirmAdult } from './lib/adult.js';
import { mountSurvey, saveSurvey } from './lib/survey.js';
import { clearState, showError, showLoading } from './ui.js';

const $ = (selector) => document.querySelector(selector);
const form = $('#onboarding');
const status = $('#status');
const username = $('#username');
const usernameHint = $('#username-status');
const rules = $('#rules');
const adult = $('#adult');
const survey = mountSurvey($('#platforms'));
const USERNAME_TAKEN = 'Ce pseudo est déjà pris ou réservé.';

const me = await requireAccount({ route: 'onboarding' });
const isOwn = (name) => name.toLowerCase() === me.username.toLowerCase();

function setFieldError(input, message) {
  $(`#${input.id}-error`).textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

async function isAvailable(name) {
  if (isOwn(name)) return true;   // garder son pseudo actuel est permis
  const { data, error } = await supabase.rpc('username_available', { p_username: name });
  if (error) throw error;
  return data;
}

// Proposition : le pseudo actuel s'il a été choisi, sinon le nom Discord nettoyé (jamais imposé).
async function proposal() {
  if (!isAutomaticUsername(me.username)) return me.username;
  const { data: { session } } = await supabase.auth.getSession();
  const meta = session?.user?.user_metadata ?? {};
  return suggestUsername(meta.custom_claims?.global_name || meta.full_name || meta.user_name || meta.name);
}

let timer;
function checkUsername() {
  clearTimeout(timer);
  const name = username.value;
  usernameHint.textContent = '';
  const problem = name ? usernameError(name) : '';
  setFieldError(username, problem);
  if (!name || problem) return;
  timer = setTimeout(async () => {
    usernameHint.textContent = 'Vérification…';
    let hint = '';
    let taken = false;
    try {
      taken = !(await isAvailable(name));
      if (!taken) hint = isOwn(name) ? 'C’est ton pseudo actuel.' : 'Pseudo disponible.';
    } catch {
      hint = 'Vérification impossible pour le moment.';
    }
    if (username.value !== name) return;   // réponse en retard : le pseudo a changé
    usernameHint.textContent = hint;
    setFieldError(username, taken ? USERNAME_TAKEN : '');
  }, 400);
}
username.addEventListener('input', checkUsername);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  const name = username.value.trim();
  const checks = [
    [username, usernameError(name)],
    [rules, rules.checked ? '' : 'Tu dois accepter les règles pour entrer.'],
    [adult, adult.checked ? '' : 'WAPPπY est réservé aux personnes de 18 ans ou plus.'],
  ];
  for (const [input, message] of checks) setFieldError(input, message);
  const missing = survey.check();
  const invalid = checks.find(([, message]) => message)?.[0] ?? missing;
  if (invalid) { invalid.focus(); return; }

  submit.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  showLoading(status, 'Enregistrement…');
  try {
    if (!isOwn(name)) {
      if (!(await isAvailable(name))) {
        clearState(status);
        setFieldError(username, USERNAME_TAKEN);
        username.focus();
        return;
      }
      const { error } = await supabase.from('profiles').update({ username: name }).eq('id', me.id);
      if (error?.code === '23505') {          // pris entre-temps (index unique de la base)
        clearState(status);
        setFieldError(username, USERNAME_TAKEN);
        username.focus();
        return;
      }
      if (error) throw error;
    }
    await confirmAdult(supabase);             // avant les règles : sans elles, l'entrée reste à finir
    const { error } = await supabase.rpc('accept_policy', { p_version: POLICY_VERSION });
    if (error) throw error;
    await saveSurvey(supabase, survey.answers()).catch(() => {});   // échec : guard.js reposera la question
    window.location.replace(homeFor({ ...me, policy_accepted_at: new Date().toISOString() }));
  } catch (error) {
    showError(status, translateError(error));
  } finally {
    submit.disabled = false;
    submit.removeAttribute('aria-busy');
  }
});

const logoutButton = $('#logout');
logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;
  try {
    await logout();
  } catch (error) {
    showError(status, translateError(error));
    logoutButton.disabled = false;
  }
});

username.value = await proposal().catch(() => '');
if (username.value) checkUsername();
