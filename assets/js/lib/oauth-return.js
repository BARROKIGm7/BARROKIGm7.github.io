// Retour de connexion (Discord, lien reçu par email). Logique pure, testée par node --test.
// Lit ce que l'adresse transporte : un code à usage unique (PKCE), un jeton (ancien format) ou une
// erreur. Ces valeurs ne sont jamais affichées ni journalisées.
const CODE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Rend null si l'adresse n'est pas un retour de connexion.
export function readReturn({ search = '', hash = '' }) {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  const error = fragment.get('error_code') || query.get('error_code') || fragment.get('error') || query.get('error');
  const recovery = fragment.get('type') === 'recovery';
  if (error) return { kind: 'error', error, recovery };
  const code = query.get('code');
  if (code && CODE.test(code)) return { kind: 'code', code, recovery };
  if (fragment.get('access_token') && fragment.get('refresh_token')) {
    return { kind: 'token', tokens: { access_token: fragment.get('access_token'), refresh_token: fragment.get('refresh_token') }, recovery };
  }
  return null;
}

const isLoginPage = (pathname) => /^\/auth(\.html)?$/.test(pathname);

// Retour arrivé ailleurs que sur auth.html (Supabase retombe sur l'accueil si l'adresse demandée
// n'est pas autorisée) : l'adresse où le faire traiter. Sinon null.
export function forwardTo(location) {
  if (isLoginPage(location.pathname) || !readReturn(location)) return null;
  return `/auth.html${location.search}${location.hash}`;
}

// Récupère la session. Rend { session, recovery, error }.
export async function completeReturn(auth, back) {
  if (back.kind === 'code') {
    const { data, error } = await auth.exchangeCodeForSession(back.code);
    return { session: data?.session ?? null, recovery: data?.redirectType === 'recovery', error };
  }
  // Un jeton peut venir d'un lien envoyé par n'importe qui : il ne remplace jamais une session ouverte,
  // sauf pour un nouveau mot de passe demandé par email.
  const { data: { session: current } } = await auth.getSession();
  if (current && !back.recovery) return { session: current, recovery: false, error: null };
  const { data, error } = await auth.setSession(back.tokens);
  return { session: data?.session ?? null, recovery: back.recovery, error };
}
