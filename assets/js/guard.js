// Garde des pages protégées : confort d'interface, la vraie protection est dans la base (RLS).
// La page contient <div id="guard"></div> et <main id="contenu" hidden>.
//   const me = await requireAccount();   // ne rend la main que si l'accès est accordé
//   requireAccount({ route: 'wake' })   // sans pilule : ici ; avec une pilule : hub.html
//   requireAccount({ route: 'hub' })    // avec une pilule : ici ; sans pilule : wake.html
//   requireAccount({ route: 'onboarding' })   // règles jamais acceptées (premier passage Discord)
// Un compte qui n'a jamais accepté les règles est envoyé sur « Finaliser ton entrée », et nulle
// part ailleurs. Exception aux pilules : un compte bleu qui suit wake.html#rouge.
// La logique de routage est dans lib/route.js (testée).
import { supabase } from './supabase-client.js';
import { POLICY_VERSION } from './config.js';
import { fetchMe, logout } from './account.js';
import { translateError } from './lib/auth-errors.js';
import { confirmAdult } from './lib/adult.js';
import { routeFor } from './lib/route.js';
import { mountSurvey, saveSurvey } from './lib/survey.js';
import { startPresence } from './presence.js';
import { showError, showLoading } from './ui.js';

const never = () => new Promise(() => {});

// Retour arrière après déconnexion : le navigateur peut réafficher la page depuis son cache.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) window.location.reload();
});

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

function button(label, action) {
  const status = element('p', { hidden: true });
  const control = element('button', { type: 'button', className: 'button', textContent: label });
  control.addEventListener('click', async () => {
    control.disabled = true;
    try {
      await action();
    } catch (error) {
      showError(status, translateError(error));
      control.disabled = false;
    }
  });
  return element('div', {}, control, status);
}

function showPanel(root, title, ...children) {
  const heading = element('h1', { textContent: title, tabIndex: -1 });
  root.replaceChildren(element('section', { className: 'page glass' }, heading, ...children));
  heading.focus();
}

function askPolicy(root) {
  return new Promise((resolve) => {
    const rules = element('input', { type: 'checkbox', required: true });
    const adult = element('input', { type: 'checkbox', required: true });
    const link = element('a', { href: '/regles.html', target: '_blank', rel: 'noopener noreferrer', textContent: 'règles d’utilisation (nouvel onglet)' });
    const status = element('p', { hidden: true });
    const submit = element('button', { className: 'button primary', textContent: 'Accepter et continuer' });
    const form = element('form', { method: 'post', noValidate: true },
      element('label', { className: 'check' }, rules, element('span', {}, 'J’ai lu et j’accepte les ', link)),
      element('label', { className: 'check' }, adult, element('span', { textContent: 'J’ai 18 ans ou plus' })),
      submit, status);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!rules.checked || !adult.checked) {
        showError(status, 'Coche les deux cases pour continuer.');
        return;
      }
      submit.disabled = true;
      showLoading(status);
      try {
        await confirmAdult(supabase);
        const { error } = await supabase.rpc('accept_policy', { p_version: POLICY_VERSION });
        if (error) throw error;
        resolve();
      } catch (error) {
        showError(status, translateError(error));
        submit.disabled = false;
      }
    });

    showPanel(root, 'Les règles d’utilisation',
      element('p', { textContent: `Pour continuer, lis et accepte la version ${POLICY_VERSION} des règles.` }),
      form, button('Se déconnecter', logout));
  });
}

// Compte créé avant la migration 0010 : sa confirmation n'a jamais été enregistrée, on la demande une fois.
function askAdult(root) {
  return new Promise((resolve) => {
    const adult = element('input', { type: 'checkbox', required: true, id: 'guard-adult' });
    const status = element('p', { hidden: true });
    const submit = element('button', { className: 'button primary', textContent: 'Confirmer et continuer' });
    const form = element('form', { method: 'post', noValidate: true },
      element('label', { className: 'check' }, adult, element('span', { textContent: 'J’ai 18 ans ou plus' })), submit, status);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      if (!adult.checked) {
        showError(status, 'WAPPπY est réservé aux personnes de 18 ans ou plus.');
        adult.focus();
        return;
      }
      submit.disabled = true;
      showLoading(status, 'Enregistrement…');
      try {
        await confirmAdult(supabase);
        resolve();
      } catch (error) {
        showError(status, translateError(error));
        submit.disabled = false;
      }
    });

    showPanel(root, 'Confirme ton âge',
      element('p', { textContent: 'WAPPπY est réservé aux adultes. La question n’est posée qu’une fois : seule la date de ta confirmation est enregistrée, ni ton âge ni ta date de naissance.' }),
      form, button('Se déconnecter', logout));
  });
}

// Compte créé avant le sondage (ou réponse perdue) : la question est posée une fois, avant d'entrer.
function askSurvey(root) {
  return new Promise((resolve) => {
    const fieldset = element('fieldset', { className: 'survey', id: 'guard-platforms' });
    const survey = mountSurvey(fieldset);
    const status = element('p', { hidden: true });
    const submit = element('button', { className: 'button primary', textContent: 'Continuer' });
    const form = element('form', { method: 'post', noValidate: true }, fieldset, submit, status);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      const missing = survey.check();
      if (missing) {
        missing.focus();
        return;
      }
      submit.disabled = true;
      showLoading(status, 'Enregistrement…');
      try {
        await saveSurvey(supabase, survey.answers());
        resolve();
      } catch (error) {
        showError(status, translateError(error));
        submit.disabled = false;
      }
    });

    showPanel(root, 'Une question avant d’entrer',
      element('p', { textContent: 'Elle n’est posée qu’une fois. Les autres membres ne voient pas ta réponse.' }),
      form, button('Se déconnecter', logout));
  });
}

// Seulement s'il n'y a vraiment aucune session. Le motif est affiché par auth.html.
async function toLogin(reason) {
  window.location.replace(`/auth.html#motif=${reason}`);
  return never();
}

// Panne ou réponse inattendue : on l'explique sur place, sans déconnecter ni rediriger.
function showFailure(root, error) {
  showPanel(root, 'Accès non vérifié',
    element('p', { textContent: translateError(error) }),
    button('Réessayer', () => window.location.reload()));
  return never();
}

const isTokenRefused = (error) => Boolean(error.code?.startsWith('PGRST3'));
const isNetworkError = (error) => error.name === 'AuthRetryableFetchError';

async function fetchMeWithRefresh() {
  try {
    return await fetchMe();
  } catch (error) {
    if (!isTokenRefused(error)) throw error;
    const { error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError) throw refreshError;
    return fetchMe();
  }
}

export const wantsRed = () => window.location.hash === '#rouge';

export async function requireAccount({ route } = {}) {
  const root = document.querySelector('#guard');
  const status = element('p');
  root.replaceChildren(status);
  showLoading(status, 'Vérification de ton accès…');

  // Attend la session restaurée depuis le stockage (et renouvelée si elle a expiré).
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (!session) {
    if (sessionError && isNetworkError(sessionError)) return showFailure(root, sessionError);
    return toLogin(sessionError ? 'expiree' : 'connexion');
  }

  let me;
  try {
    me = await fetchMeWithRefresh();
  } catch (error) {
    // supabase-js efface lui-même une session dont le renouvellement est refusé.
    const { data } = await supabase.auth.getSession();
    return data.session || isNetworkError(error) ? showFailure(root, error) : toLogin('expiree');
  }

  if (!me) {
    showPanel(root, 'Profil introuvable',
      element('p', { textContent: 'Tu es connecté, mais ce compte n’a pas de profil WAPPπY. Déconnecte-toi, puis utilise un autre compte.' }),
      button('Se déconnecter', logout));
    return never();
  }
  if (me.status === 'suspended') {
    showPanel(root, 'Compte suspendu',
      element('p', { textContent: `Ton compte WAPPπY est suspendu. ${me.suspended_reason ? `Motif : ${me.suspended_reason}` : 'Aucun motif n’est enregistré.'}` }),
      element('p', { textContent: 'Tu peux contester cette décision : explique ta situation par le contact indiqué dans les règles, section 10.' }),
      element('p', {}, element('a', { href: '/regles.html', textContent: 'Lire les règles d’utilisation' })),
      button('Se déconnecter', logout));
    return never();
  }
  // Règles déjà acceptées, mais une nouvelle version est parue : on la fait accepter sur place.
  // (Règles jamais acceptées : routeFor envoie sur « Finaliser ton entrée ».)
  // La version en vigueur est celle de la base ; avant la migration 0012, me() ne la dit pas et rien n'est demandé.
  if (me.policy_accepted_at && me.policy_current && me.policy_version !== me.policy_current && route !== 'onboarding') {
    await askPolicy(root);
    return requireAccount({ route });
  }

  const elsewhere = routeFor(me, route, wantsRed());
  if (elsewhere) {
    window.location.replace(elsewhere);
    return never();
  }

  // false seulement : tant que 0010 n'est pas lancée, me() ne dit rien et rien n'est demandé.
  if (route !== 'onboarding' && me.adult_confirmed === false) await askAdult(root);

  // false seulement : tant que 0005 n'est pas lancée, me() ne dit rien et rien n'est demandé.
  if (route !== 'onboarding' && me.survey_answered === false) await askSurvey(root);

  if (me.policy_current && me.policy_accepted_at) startPresence();
  root.replaceChildren();
  document.querySelector('#contenu').hidden = false;
  return me;
}
