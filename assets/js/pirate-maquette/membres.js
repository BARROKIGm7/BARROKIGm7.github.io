// Accord, « Mes données », et ce que l'admin règle : droits de créer et restrictions par pays.
import { COLLECTED, COUNTRIES, FEATURES, MY_LOGINS, PIRATES, RIGHTS } from './data.js';
import { $, backHead, badge, box, button, demo, face, guide, h, help, list, say, sheet, sr, todo } from './ui.js';

const table = (label, heads, rows) => h('div', { className: 'px-scroll', tabindex: '0', role: 'region', 'aria-label': label }, h('table', { className: 'px-table' }, h('thead', {}, h('tr', {}, heads.map((t) => h('th', { scope: 'col' }, t)))),
  h('tbody', {}, rows.map(([first, ...rest]) => h('tr', {}, h('th', { scope: 'row' }, first), rest.map((t) => h('td', {}, t)))))));
const IP = () => h('p', { className: 'px-guide' }, h('strong', {}, 'Adresse IP. '), 'WAPPπY ne l’écrit dans aucune de ses tables. Elle sert seulement, au moment de la connexion, à déduire ton pays.');
const HOST = () => h('p', { className: 'px-sub' }, 'Supabase, notre service d’authentification, la garde de son côté avec ta session et dans son journal, pour la sécurité de ton compte.');

export function consent() {
  const yes = h('input', { type: 'checkbox', id: 'accord' });
  const error = h('p', { className: 'px-error', role: 'alert' });
  const accept = () => { if (!yes.checked) { error.textContent = 'Coche la case si tu es d’accord.'; yes.focus(); return; } say('Accord noté (démo). La collecte commencerait maintenant, pas avant.'); window.location.hash = 'mes-donnees'; };
  return [backHead('accord', 'Les règles changent', help('Te dire ce que WAPPπY enregistre avant de commencer.', 'Sans ton accord, rien de nouveau n’est enregistré, mais l’espace connecté reste fermé.', 'Tu peux télécharger tes données ou demander leur suppression, même si tu refuses.')),
    guide('lis le résumé. Rien de nouveau n’est enregistré avant ton accord.'),
    box('Ce que WAPPπY enregistre', [demo('P2')], table('Ce que WAPPπY enregistre', ['Donnée', 'Pourquoi', 'Combien de temps', 'Qui la voit'], COLLECTED), IP(), HOST(),
      h('h3', {}, 'Jamais'), h('ul', {}, ['Ta position GPS.', 'Une empreinte de ton appareil.', 'L’adresse complète de la page d’où tu viens.'].map((t) => h('li', {}, t)))),
    box('Ton accord', [], h('label', { className: 'px-check' }, yes, h('span', {}, 'J’ai lu et j’accepte les nouvelles règles et la confidentialité.')), error, h('div', { className: 'px-actions' }, button('Accepter et continuer', accept, 'primary'), button('Refuser', () => sheet('Tu peux refuser', [h('p', {}, 'Rien de nouveau n’est enregistré. L’espace connecté reste fermé tant que la nouvelle version n’est pas acceptée.'), h('a', { className: 'button', href: '#mes-donnees' }, 'Télécharger ou supprimer mes données')]))), h('p', { className: 'px-sub' }, h('a', { href: '/regles.html' }, 'Règles complètes'), ' · ', h('a', { href: '/confidentialite.html' }, 'Confidentialité')))];
}

export function myData() {
  const city = h('input', { type: 'checkbox', onchange: () => { where.hidden = !city.checked; } });
  const where = h('div', { className: 'px-field', hidden: true }, h('label', { htmlFor: 'ville' }, 'Ta ville, choisie par toi'), h('select', { id: 'ville' }, ['Choisis', 'Ouagadougou', 'Bobo-Dioulasso', 'Genève', 'Paris'].map((t) => h('option', {}, t))));
  const download = () => { const url = URL.createObjectURL(new Blob([JSON.stringify({ demo: true, connexions: MY_LOGINS }, null, 2)], { type: 'application/json' })); const a = h('a', { href: url, download: 'mes-donnees-demo.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); say('Fichier de démonstration téléchargé.'); };
  const erase = () => sheet('Demander la suppression', [h('p', {}, 'L’admin reçoit ta demande et te répond. Tes connexions, ton profil et tes dépôts sont effacés.'), h('p', {}, 'Le registre des butins ne peut pas être modifié : il garde un numéro sans lien avec toi. ', todo()), button('Envoyer la demande', () => { $('dialog').close(); say('Demande notée (démo, rien n’est envoyé).'); }, 'danger')]);
  return [backHead('mes-donnees', 'Mes données', help('Voir, télécharger et faire supprimer ce qui te concerne.', 'Le pays est indicatif : un VPN le change.', 'Toi seul et l’admin voyez ces connexions. Chaque consultation par l’admin est notée.')),
    guide('une connexion que tu ne reconnais pas ? Change ton mot de passe.'),
    box('Mes connexions', [demo('P2')], table('Mes connexions', ['Date', 'Appareil', 'Pays'], MY_LOGINS), h('p', { className: 'px-sub' }, 'Effacées après 12 mois.'), IP(), HOST()),
    h('div', { className: 'px-two' }, box('Ma position', [demo('P2')], h('p', {}, 'Le pays seulement, par défaut. Jamais de GPS.'), h('label', { className: 'px-check' }, city, h('span', {}, 'Ajouter une ville approximative')), where),
      box('Mes droits', [demo('P2')], h('div', { className: 'px-actions' }, button('Télécharger mes données', download, 'primary'), button('Demander la suppression', erase, 'danger')), h('p', { className: 'px-sub' }, 'Burkina Faso : loi n° 037-2026/ALP, autorité ARCOD. Europe : RGPD. ', todo('à vérifier par un juriste')))),
    box('Dans ton pays', [demo('P2')], h('p', {}, h('b', {}, 'Création de butins : bloquée (exemple). '), 'Motif : « En attente de l’avis d’un juriste pour ce pays. »'), h('p', { className: 'px-sub' }, 'Tu te trouves ailleurs ? Écris au contact des règles : le pays trouvé peut être faux.'))];
}

// --- Panneaux de l'observatoire ------------------------------------------------
// « decide » demande un motif et écrit au journal, comme pour les sanctions.
export function rights(decide, redraw) {
  return [box('Droit de créer des butins', [demo('P4')], h('p', { className: 'px-sub' }, 'Pendant le test seulement. Le niveau 7 prendra le relais.'), list('Droit de créer', PIRATES.map((p) => { const on = RIGHTS.has(p.id); return h('div', { className: 'px-row' }, face(p), h('span', { className: 'px-lines' }, h('span', {}, h('b', { className: 'px-cut' }, p.name), badge(p.badge)), h('span', { className: on ? 'up' : 'px-dim' }, on ? '✓ peut créer' : 'ne peut pas créer')),
    button(on ? 'Retirer' : 'Autoriser', () => decide(on ? 'Retirer le droit de créer' : 'Autoriser à créer', p.name, () => { if (on) RIGHTS.delete(p.id); else RIGHTS.add(p.id); redraw(); }), on ? 'danger' : '')); })))];
}
export function countries(decide, redraw) {
  return [h('p', { className: 'px-guide' }, 'Un blocage vaut pour le pays trouvé à la connexion. Il est indicatif : un VPN le change, et « inconnu » est possible.'),
    ...COUNTRIES.map((c) => box(c.name, [demo('P2')], list(`Fonctions : ${c.name}`, FEATURES.map(([id, name]) => { const why = c.blocked[id]; return h('div', { className: 'px-row' }, h('span', { className: 'px-lines' }, h('b', {}, name), h('span', { className: why ? 'down' : 'up' }, why ? `✕ bloqué : ${why}` : '✓ autorisé')),
      button(why ? 'Autoriser' : 'Bloquer', () => decide(`${why ? 'Autoriser' : 'Bloquer'} « ${name} »`, c.name, (reason) => { if (why) delete c.blocked[id]; else c.blocked[id] = reason; redraw(); }), why ? '' : 'danger')); })))), h('p', { className: 'px-sub' }, 'Le membre lit le motif à la place de la fonction. ', sr('Fin des pays.'))];
}
