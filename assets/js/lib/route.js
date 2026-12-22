// Routage des comptes et adresse de retour OAuth. Logique pure, testée par node --test.
// La vraie protection reste dans la base (RLS, RPC) : ceci ne fait que guider l'interface.

export const ONBOARDING = '/onboarding.html';

// Où va un compte qui vient d'entrer : finaliser son entrée (règles jamais acceptées, par exemple
// un premier passage par Discord), sinon la scène des pilules, sinon le hub.
export function homeFor(me) {
  if (!me.policy_accepted_at) return ONBOARDING;
  return me.pill === 'none' ? '/wake.html' : '/hub.html';
}

// Rend l'adresse où ce compte doit aller depuis la page `route`, ou null s'il est au bon endroit.
//   route 'onboarding' : seulement tant que les règles n'ont jamais été acceptées ;
//   route 'wake'       : sans pilule (ou compte bleu qui suit le lien de la pilule rouge) ;
//   route 'hub'        : avec une pilule.
export function routeFor(me, route, red = false) {
  if (!me.policy_accepted_at) return route === 'onboarding' ? null : ONBOARDING;
  if (route === 'onboarding') return homeFor(me);
  if (route === 'wake' && me.pill !== 'none' && !(me.pill === 'blue' && red)) return '/hub.html';
  if (route === 'hub' && me.pill === 'none') return '/wake.html';
  return null;
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

// Adresse de retour après Discord : auth.html sur SITE_URL ; en local (localhost), sur l'adresse
// locale, pour pouvoir tester avant la mise en ligne. Toute autre origine retombe sur SITE_URL.
// Supabase n'accepte que les adresses inscrites dans ses « Redirect URLs ».
export function oauthRedirect(siteUrl, currentOrigin) {
  let base = new URL(siteUrl).origin;
  try {
    const current = new URL(currentOrigin);
    if (LOCAL_HOSTS.has(current.hostname) && /^https?:$/.test(current.protocol)) base = current.origin;
  } catch {
    // origine illisible : on garde SITE_URL
  }
  return `${base}/auth.html`;
}

// `python3 -m http.server` affiche http://0.0.0.0:8080/ : même serveur que localhost, mais Supabase
// n'autorise pas cette adresse et le retour se ferait ailleurs. Rend l'adresse localhost, ou null.
export function localhostFor(href) {
  const url = new URL(href);
  if (url.hostname !== '0.0.0.0') return null;
  url.hostname = 'localhost';
  return url.href;
}

// Proposition de pseudo à partir du nom Discord (jamais imposée) : seuls les caractères permis
// par la base sont gardés ; vide si le résultat est trop court.
export function suggestUsername(raw) {
  const cleaned = String(raw ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^A-Za-z0-9_.-]/g, '')
    .slice(0, 24);
  return cleaned.length >= 3 ? cleaned : '';
}

// Les pseudos créés automatiquement par la base (« user_ » + 8 caractères) ne sont pas proposés.
export const isAutomaticUsername = (name) => /^user_[0-9a-f]{8}$/.test(name ?? '');
