// Client Supabase unique, partagé par toutes les pages.
// La page doit charger la bibliothèque AVANT ses modules :
//   <script src="/assets/vendor/supabase/supabase.js" defer></script>
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';

if (!window.supabase?.createClient) {
  throw new Error('Bibliothèque Supabase absente : charge /assets/vendor/supabase/supabase.js avant ce module.');
}

export const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
