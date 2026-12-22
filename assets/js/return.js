// Chargé par toutes les pages : si l'on revient d'une connexion ailleurs que sur auth.html, on y
// envoie le retour, seul endroit où il est traité. replace() : l'adresse d'arrivée, avec son code,
// ne reste pas dans l'historique.
import { forwardTo } from './lib/oauth-return.js';

const target = forwardTo(window.location);
if (target) {
  window.location.replace(target);
  await new Promise(() => {});   // les modules qui dépendent de celui-ci ne démarrent pas entre-temps
}
