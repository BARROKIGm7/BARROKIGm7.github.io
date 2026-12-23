// La porte : double authentification TOTP. Première fois : QR code et code à 6 chiffres ; ensuite, un code à
// chaque nouvelle session de l'observatoire. Ce n'est que l'écran : la base refuse tout sans un code récent.
// Le QR code et le secret ne sont jamais journalisés ni gardés : ils quittent la page dès le code accepté.
import { supabase } from '../supabase-client.js';
import { logout } from '../account.js';
import { h } from './charts.js';
import { SESSION_KEY, button, words } from './kit.js';

const check = async (query) => { const { data, error } = await query; if (error) throw error; return data; };

function codeForm({ label = 'Code à 6 chiffres', submit, send }) {
  const code = h('input', { className: 'code', id: 'code', name: 'code', inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 7, required: true });
  const error = h('p', { className: 'field-error', role: 'alert', id: 'code-error' });
  const go = h('button', { type: 'submit', className: 'button primary' }, submit);
  code.setAttribute('aria-describedby', 'code-error');
  const form = h('form', { noValidate: true, method: 'post' }, h('label', { htmlFor: 'code' }, label), code, error, go);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (go.disabled) return;
    const digits = code.value.replace(/\s/g, '');
    if (!/^\d{6}$/.test(digits)) { error.textContent = 'Écris les 6 chiffres affichés par ton application.'; code.focus(); return; }
    go.disabled = true;
    go.setAttribute('aria-busy', 'true');
    error.textContent = '';
    try { await send(digits); } catch (problem) { error.textContent = words(problem); code.select(); code.focus(); }
    go.disabled = false;
    go.removeAttribute('aria-busy');
  });
  return form;
}

// Enregistre un appareil. Rend le contenu à afficher ; `done` est appelé quand son premier code est accepté.
export async function enrollDevice(done) {
  const { all } = await check(supabase.auth.mfa.listFactors());
  // Un enregistrement commencé puis abandonné ne protège rien : on le remplace.
  for (const { id, status } of all) if (status === 'unverified') await check(supabase.auth.mfa.unenroll({ factorId: id }));
  const name = `Appareil du ${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date())}`;
  const { id: factorId, totp } = await check(supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: name, issuer: 'WAPPITY' }));
  const drawing = totp.qr_code.slice(totp.qr_code.indexOf(',') + 1);
  return [
    h('ol', {}, h('li', {}, 'Installe une application de codes sur ton téléphone, par exemple Aegis (Android, libre) ou 2FAS (Android et iPhone).'),
      h('li', {}, 'Dans l’application, ajoute un compte et vise ce QR code.')),
    h('img', { className: 'qr', src: `data:image/svg+xml;utf-8,${encodeURIComponent(drawing)}`, alt: 'QR code à viser avec ton application de codes', width: 240, height: 240 }),
    h('details', {}, h('summary', {}, 'Impossible de viser ? Recopie la clé'), h('code', { className: 'secret' }, totp.secret)),
    h('p', { className: 'sub' }, 'Ne montre ce QR code à personne et n’en fais pas de capture : il suffit pour fabriquer tes codes.'),
    codeForm({ submit: 'Activer', send: async (code) => { await check(supabase.auth.mfa.challengeAndVerify({ factorId, code })); await done(); } }),
  ];
}

async function open(root) {
  try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* stockage bloqué : le code sera redemandé à chaque visite */ }
  const { data } = await supabase.auth.getSession();
  await supabase.realtime.setAuth(data.session?.access_token);   // le journal en direct est lu avec le nouveau jeton
  root.replaceChildren();
  root.hidden = true;
}

// Rend la main quand la base peut reconnaître l'admin.
export async function unlock(root) {
  const panel = (title, ...content) => {
    const heading = h('h1', { tabIndex: -1 }, title);
    root.replaceChildren(heading, ...content, h('p', {}, button('Se déconnecter', logout, 'button')));
    root.hidden = false;
    heading.focus();
  };
  root.replaceChildren(h('p', { className: 'state', role: 'status' }, 'Chargement…'));
  root.hidden = false;
  try {
    const { totp } = await check(supabase.auth.mfa.listFactors());     // appareils déjà validés seulement
    const { currentLevel } = await check(supabase.auth.mfa.getAuthenticatorAssuranceLevel());
    let asked = false;
    try { asked = sessionStorage.getItem(SESSION_KEY) === '1'; } catch { /* stockage bloqué */ }
    if (totp.length && currentLevel === 'aal2' && asked) return await open(root);

    return await new Promise((resolve, reject) => {
      const done = async () => { await open(root); resolve(); };
      if (!totp.length) {
        enrollDevice(done).then((content) => panel('Protège l’observatoire', h('p', {}, 'Une seule fois : relie ton téléphone. Ensuite, un code à 6 chiffres sera demandé à chaque visite.'), ...content)).catch(reject);
        return;
      }
      // Plusieurs appareils : le code de n'importe lequel suffit.
      const send = async (code) => {
        let refusal;
        for (const { id } of totp) {
          try { await check(supabase.auth.mfa.challengeAndVerify({ factorId: id, code })); return done(); } catch (error) { refusal = error; if (error.code !== 'mfa_verification_failed') throw error; }
        }
        throw refusal;
      };
      panel('Ton code, s’il te plaît', h('p', {}, 'Ouvre ton application de codes et écris les 6 chiffres affichés pour WAPPITY.'), codeForm({ submit: 'Entrer', send }));
      root.querySelector('#code').focus();
    });
  } catch (error) {
    panel('Impossible de vérifier', h('p', { className: 'state', 'data-state': 'error', role: 'alert' }, words(error)), h('p', {}, button('Réessayer', () => window.location.reload(), 'button primary')));
    return new Promise(() => {});
  }
}
