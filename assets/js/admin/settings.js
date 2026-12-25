// Règles et versions, réglages (terminal de ROOT, futures sources, appareils), état du système.
import { POLICY_VERSION } from '../config.js';
import { supabase } from '../supabase-client.js';
import { h, number } from './charts.js';
import { enrollDevice } from './gate.js';
import { $, ask, button, card, closeSheet, empty, facts, field, fullDate, openSheet, plural, rpc, select, sheetForm, toast } from './kit.js';

export function mountSettings({ draw, isLive, changed }) {
  const refresh = card('systeme', async () => {
    const start = performance.now();
    const overview = await rpc('admin_overview');
    const delay = Math.round(performance.now() - start);
    const { totp } = await ask(supabase.auth.mfa.listFactors());
    return () => {
      draw(overview);
      const { system, policy } = overview;
      const purge = system.last_purge;
      $('system').replaceChildren(facts([['Supabase', `✓ répond en ${number.format(delay)} ms`], ['Dernière migration', system.schema_version ?? 'inconnue'],
        ['Journal en direct', isLive() ? '✓ ouvert' : system.realtime ? 'publié, pas encore connecté sur cette page' : '✗ table non publiée'],
        ['Double authentification', '✓ code vérifié par la base (12 heures au plus)'],
        ['Effacement automatique', system.cron?.active ? '✓ chaque nuit (pg_cron)' : 'à chaque connexion d’un membre (pg_cron absent)'],
        ['Dernier effacement', purge ? `${fullDate(purge.at)}, ${plural(purge.rows, 'ligne')}` : 'pas encore'],
        ['Vieilles sessions', purge?.sessions === undefined ? 'migration 0013 pas encore lancée' : purge.sessions < 0 ? '✗ Supabase refuse l’effacement' : `✓ ${plural(purge.sessions, 'session')} au dernier passage`],
        ['Taille de la base', `${number.format(Math.round(system.database_bytes / 104_857.6) / 10)} Mo`], ['Lignes du journal', number.format(system.log_rows)]]));

      const same = policy.current === POLICY_VERSION;
      $('policy').replaceChildren(facts([['En vigueur dans la base', policy.current], ['Affichée par le site', `${POLICY_VERSION} ${same ? '✓' : '✗ différente : mets le site ou la base à jour'}`],
        ...policy.versions.map(({ version, n }) => [version ? `Acceptée : ${version}` : 'Jamais acceptées', `${plural(n, 'membre')}${version && version !== policy.current ? ', à la prochaine visite la nouvelle sera demandée' : ''}`]),
        ['Usages d’outils', '90 jours, puis totaux sans nom'], ['Reste du journal', '12 mois'], ['Présence', 'effacée après 3 minutes']]));

      $('root-switch').checked = overview.terminal !== false;
      $('feed-list').replaceChildren(...overview.feeds.map((feed) => h('li', {}, h('a', { href: feed.url, target: '_blank', rel: 'noopener noreferrer' }, `${feed.title} (nouvel onglet)`),
        ` ${feed.kind === 'theorie' ? 'théorie, étiquetée' : 'actualité'} `, button('Retirer', async () => { await rpc('admin_remove_feed', { p_id: feed.id }); toast('Flux retiré.'); await refresh(); changed(); }, 'act danger'))));
      if (!overview.feeds.length) $('feed-list').replaceChildren(empty('Aucune source pour l’instant. Le terminal montre ses lignes de démonstration.'));

      $('device-list').replaceChildren(...totp.map(({ id, friendly_name: name, created_at: at }) => h('li', {}, h('span', {}, `${name || 'Appareil'} (ajouté le ${fullDate(at)}) `), totp.length > 1 && button('Retirer', () => removeDevice(id, name), 'act danger'))));
      $('device-hint').textContent = totp.length > 1 ? 'Le code de n’importe lequel de ces appareils suffit.' : 'Un seul appareil : ajoute-en un second (tablette, ancien téléphone) pour ne pas perdre l’accès.';
    };
  });

  function removeDevice(factorId, name) {
    sheetForm('Retirer cet appareil ?', [h('p', {}, `Ses codes ne marcheront plus : ${name}.`)], { submit: 'Retirer', className: 'button danger', send: async () => {
      await ask(supabase.auth.mfa.unenroll({ factorId }));
      toast('Appareil retiré.');
      await refresh();
    } });
  }
  $('device-add').addEventListener('click', async ({ currentTarget: node }) => {
    node.disabled = true;
    try {
      const content = await enrollDevice(async () => { closeSheet(); toast('Second appareil ajouté.'); await refresh(); });
      openSheet('Ajouter un appareil', ...content, h('div', { className: 'confirm-actions' }, button('Annuler', closeSheet, 'button')));
    } catch (error) { toast(error.code === 'P0001' ? error.message : 'Impossible d’ajouter un appareil. Recharge la page et réessaie.'); }
    node.disabled = false;
  });
  $('root-switch').addEventListener('change', async ({ target }) => {
    const wanted = target.checked;
    target.disabled = true;
    try { await rpc('admin_set_terminal', { p_on: wanted }); toast(wanted ? 'Terminal de ROOT allumé.' : 'Terminal de ROOT éteint pour tout le monde.'); changed(); } catch { target.checked = !wanted; toast('Le réglage n’a pas été enregistré. Réessaie.'); }
    target.disabled = false;
    target.focus();
  });
  $('feed-add').addEventListener('click', () => sheetForm('Ajouter une future source', [
    h('p', {}, 'Rien n’est lu pour l’instant : cette liste prépare le terminal. Choisis des flux libres et sérieux.'),
    field('Nom', h('input', { type: 'text', name: 'name', maxLength: 80 })), field('Adresse', h('input', { type: 'url', name: 'url', placeholder: 'https://', maxLength: 300 })),
    field('Type', select('kind', { actualite: 'Actualité cyber', theorie: 'Théorie (sera étiquetée comme telle)' }, 'actualite')),
  ], { submit: 'Ajouter', send: async ({ name, url, kind }) => { await rpc('admin_add_feed', { p_title: name.value, p_url: url.value, p_kind: kind.value }); toast('Source ajoutée à la liste.'); await refresh(); changed(); } }));
  return refresh;
}
