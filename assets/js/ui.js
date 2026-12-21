// États visibles communs : chargement, succès, erreur.
// Les messages passent par textContent : jamais d'HTML venu de l'extérieur.

const STATES = ['loading', 'success', 'error'];

export function setState(element, state, message) {
  if (!STATES.includes(state)) throw new Error(`État inconnu : ${state}`);
  element.classList.add('state');
  element.dataset.state = state;
  element.setAttribute('role', state === 'error' ? 'alert' : 'status');
  element.hidden = false;
  element.textContent = message;
}

export const showLoading = (element, message = 'Chargement…') => setState(element, 'loading', message);
export const showSuccess = (element, message) => setState(element, 'success', message);
export const showError = (element, message = 'Une erreur est survenue. Réessaie dans un instant.') =>
  setState(element, 'error', message);

export function clearState(element) {
  element.hidden = true;
  element.textContent = '';
  delete element.dataset.state;
}
