// Client Supabase unique, partagé par toutes les pages.
// La page doit charger la bibliothèque AVANT ses modules :
//   <script src="/assets/vendor/supabase/supabase.js" defer></script>
import './return.js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';

if (!window.supabase?.createClient) {
  throw new Error('Bibliothèque Supabase absente : charge /assets/vendor/supabase/supabase.js avant ce module.');
}

// PKCE : l'adresse de retour ne porte qu'un code à usage unique, inutilisable sans le secret gardé
// dans ce navigateur. Le retour est traité par auth.js, pas par la bibliothèque (detectSessionInUrl).
export const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { flowType: 'pkce', detectSessionInUrl: false },
});
