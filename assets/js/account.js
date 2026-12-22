// Actions de compte partagées par les pages.
import { supabase } from './supabase-client.js';

export async function fetchMe() {
  const { data, error } = await supabase.rpc('me');
  if (error) throw error;
  return data; // null si le profil n'existe plus
}

// Le journal ne doit jamais bloquer la connexion ou la déconnexion.
export async function logEvent(event, detail) {
  const { error } = await supabase.rpc('log_event', { p_event: event, ...(detail && { p_detail: detail }) });
  if (error) console.warn('Événement non journalisé :', event);
}

// Stockage bloqué par le navigateur : la session serait perdue au changement de page.
export function canStoreSession() {
  try {
    localStorage.setItem('wappity-test', '1');
    localStorage.removeItem('wappity-test');
    return true;
  } catch {
    return false;
  }
}

// Où va un compte qui vient d'entrer (finaliser son entrée, pilules ou hub) : voir lib/route.js.
export { homeFor } from './lib/route.js';

export async function logout() {
  await logEvent('logout');
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  window.location.replace('/auth.html#motif=deconnexion');
}

// Efface une session locale devenue inutilisable (compte supprimé, jeton refusé).
export const dropSession = () => supabase.auth.signOut({ scope: 'local' });
