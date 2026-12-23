// Présence : cette page dit à la base « je suis là, sur cette page », une fois par minute tant qu'elle est visible.
// Seul l'admin la lit, et la base l'efface après trois minutes sans nouvelles (POLICY.md, section 6).
// Seul le chemin part : jamais les paramètres ni ce qui suit le #.
import { supabase } from './supabase-client.js';

const EVERY_MS = 60_000;
let timer = 0;

export function startPresence() {
  if (timer) return;
  const ping = () => { if (!document.hidden) supabase.rpc('ping', { p_page: window.location.pathname }).then(() => {}, () => {}); };
  timer = setInterval(ping, EVERY_MS);
  document.addEventListener('visibilitychange', ping);
  ping();
}
