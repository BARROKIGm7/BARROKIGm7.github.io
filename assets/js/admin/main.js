// L'observatoire de l'Alchimiste du Système. Cacher un bouton n'est pas une protection : chaque lecture et chaque
// action est vérifiée par la base (rôle admin, compte actif, code à 6 chiffres de moins de 12 heures).
import { requireAccount } from '../guard.js';
import { logout } from '../account.js';
import { mountGuide } from '../guide.js';
import { fond } from '../fond.js';
import { supabase } from '../supabase-client.js';
import { sessionOver, sessionStart } from '../lib/idle.js';
import { unlock } from './gate.js';
import { mountMembers } from './members.js';
import { mountLive } from './live.js';
import { drawToday, mountFigures } from './figures.js';
import { mountEchos, mountReports, mountSources } from './contents.js';
import { mountSettings } from './settings.js';
import { $, never, rpc, toast, words } from './kit.js';

const me = await requireAccount({ route: 'hub' });
if (me.role !== 'admin') {
  window.location.replace('/hub.html');
  await never();
}
document.title = 'L’observatoire — WAPPπY';
await unlock($('gate'));
// Première action notée : l'ouverture. Si la base ne reconnaît pas l'admin, rpc() redemande le code.
try {
  await rpc('admin_open');
} catch (error) {
  $('gate').hidden = false;
  $('gate').textContent = error.code === 'PGRST202' ? 'La base n’est pas prête : lance d’abord la migration 0012 dans Supabase.' : words(error);
  $('gate').setAttribute('role', 'alert');
  await never();
}
$('observatory').hidden = false;

// Une heure sans rien toucher, ou douze heures en tout : l'observatoire se ferme.
let last = Date.now();
for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove']) document.addEventListener(type, () => { if (!sessionOver({ now: Date.now(), last, start: 0 })) last = Date.now(); }, { passive: true });
async function closeIfOver() {
  const { data } = await supabase.auth.getSession();
  if (!sessionOver({ now: Date.now(), last, start: sessionStart(data.session?.access_token ?? '') })) return;
  $('observatory').hidden = true;          // rien ne reste lisible, même si la déconnexion échoue
  sessionStorage.clear();
  logout().catch(() => window.location.replace('/hub.html'));
}
setInterval(closeIfOver, 30_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) closeIfOver(); });
$('tabbar').hidden = false;

const live = mountLive();
const system = mountSettings({ draw: drawToday, isLive: live.isLive, changed: () => live.journal() });
const figures = mountFigures();
const after = () => { live.journal(); system(); figures(); };     // une action change le journal, les totaux et les courbes
const members = mountMembers({ me, onChange: () => { after(); live.refresh(); } });
const sections = [members, live.refresh, figures, mountEchos(after), mountSources(after), mountReports(after), system];

const pause = document.querySelector('.fond-toggle');
if (pause) $('tableau').append(pause);
if (fond) document.body.classList.add('has-fond');

const all = $('all-sections');
const toggleRail = (open) => { $('rail').classList.toggle('open', open); all.setAttribute('aria-expanded', String(open)); };
all.addEventListener('click', () => toggleRail(!$('rail').classList.contains('open')));
$('rail').addEventListener('click', (event) => { if (event.target.closest('a')) toggleRail(false); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && $('rail').classList.contains('open')) { toggleRail(false); all.focus(); } });
$('logout').addEventListener('click', async ({ currentTarget }) => {
  currentTarget.disabled = true;
  sessionStorage.clear();
  try { await logout(); } catch (error) { toast(words(error)); currentTarget.disabled = false; }
});

mountGuide($('guide'), {
  world: 'admin',
  message: 'commence par les alertes, puis les échos à valider et les signalements.',
  tour: [
    { target: '#tableau', text: 'choisis une période : les chiffres, les courbes et les outils la suivent.' },
    { target: '#journal', text: 'tout ce qui se passe, en direct et filtrable. Mets en pause pour lire.' },
    { target: '#membres', text: 'cherche un membre, lis son historique, suspends avec un motif. Tout ce que tu fais est noté, et le membre le voit.' },
  ],
  help: {
    title: 'L’observatoire',
    what: 'L’accueil de l’admin : qui est là, ce qui se passe, ce qui demande ton attention, et les réglages du site.',
    limits: 'Le journal garde 12 mois, les usages d’outils 90 jours. Les outils de La Machine ne sont pas construits : leurs alertes restent vides. Tu ne vois jamais un mot de passe ni la réponse d’un membre au sondage.',
    legal: 'Ces données servent à protéger le site et ses membres, jamais à autre chose. Lis seulement ce dont tu as besoin : chaque historique ouvert est noté, et le membre le sait.',
  },
});
await Promise.all(sections.map((refresh) => refresh()));
document.body.dataset.ready = 'true';
