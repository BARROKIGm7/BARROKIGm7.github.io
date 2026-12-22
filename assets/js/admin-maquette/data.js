// MAQUETTE : données entièrement inventées, fabriquées ici. Aucune connexion, aucun vrai membre.
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

export const PERIODS = {
  '24h': { label: '24 h', span: 24 * HOUR, words: 'les 24 h d’avant' },
  '7j': { label: '7 j', span: 7 * DAY, words: 'les 7 jours d’avant' },
  '30j': { label: '30 j', span: 30 * DAY, words: 'les 30 jours d’avant' },
  '1an': { label: '1 an', span: 364 * DAY, words: 'l’année d’avant' },
};

export const TOOLS = [
  ['dork', 'Dork Builder', 9], ['images', 'Images (EXIF)', 6.5], ['exposition', 'Exposition', 5.2], ['outils', 'Encodage et empreintes', 4.4],
  ['arsenal', 'Arsenal', 3.6], ['menaces', 'Menaces', 2.1], ['tor', 'Darknet et Tor', 1.7], ['mobile', 'Labo mobile', 1.1],
].map(([id, name, weight]) => ({ id, name, weight }));

export const TYPES = {
  inscription: 'Inscription', connexion: 'Connexion', pilule: 'Pilule', enigme: 'Énigme', echo: 'Écho', outil: 'Outil', admin: 'Admin',
};

export const MOTIFS = [
  'Recherche sur une personne privée', 'Harcèlement ou exposition d’une personne', 'Automatisation abusive',
  'Tentative d’accès non autorisée', 'Contenu interdit', 'Autre (à préciser)',
];

// Hasard reproductible : la maquette montre les mêmes chiffres à chaque visite.
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sum = (values) => values.reduce((total, value) => total + value, 0);

// Répartit un total entier selon des poids : la somme des parts est toujours exacte.
export function share(total, weights) {
  const all = sum(weights);
  const exact = weights.map((weight) => (total * weight) / all);
  const parts = exact.map(Math.floor);
  const order = exact.map((value, i) => [value - parts[i], i]).sort((a, b) => b[0] - a[0]);
  for (let i = 0, left = total - sum(parts); i < left; i += 1) parts[order[i][1]] += 1;
  return parts;
}

const DAYS = 728;
const HOURS = [1, 1, 0.5, 0.3, 0.3, 0.5, 1, 2, 3, 3, 4, 4, 5, 4, 3, 3, 4, 5, 7, 8, 9, 8, 5, 3];

// Une série : un total par jour sur deux ans, et le détail des 48 dernières heures (mêmes totaux).
function makeSeries(seed, mean, now) {
  const next = random(seed);
  const days = Array.from({ length: DAYS }, (_, i) => {
    const growth = 0.25 + 1.5 * (i / DAYS) ** 1.6;
    const wave = 1 + 0.22 * Math.sin((i / 7) * 2 * Math.PI) + 0.18 * Math.sin(i / 41);
    const value = mean * growth * wave * (0.6 + 0.8 * next());
    return Math.floor(value) + (next() < value % 1 ? 1 : 0);
  });
  const hour = new Date(now).getHours();
  const weights = Array.from({ length: 24 }, (_, i) => HOURS[(hour + i + 1) % 24] * (0.6 + 0.8 * next()));
  return { days, hours: [...share(days[DAYS - 2], weights), ...share(days[DAYS - 1], weights)] };
}
const weekly = (days, merge) => Array.from({ length: days.length / 7 }, (_, i) => merge(days.slice(i * 7, i * 7 + 7)));

function cut(series, period, merge = sum) {
  if (period === '24h') return { now: series.hours.slice(24), before: series.hours.slice(0, 24) };
  if (period === '1an') { const weeks = weekly(series.days, merge); return { now: weeks.slice(52), before: weeks.slice(0, 52) }; }
  const n = period === '7j' ? 7 : 30;
  return { now: series.days.slice(-n), before: series.days.slice(-2 * n, -n) };
}

const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' });
const month = new Intl.DateTimeFormat('fr-FR', { month: 'short' });

// Pour chaque point : l'étiquette courte de l'axe, et la date complète de l'infobulle et du tableau.
export function buckets(period, now) {
  if (period === '24h') {
    return Array.from({ length: 24 }, (_, i) => {
      const hour = new Date(now - (23 - i) * HOUR).getHours();
      return { tick: `${hour} h`, full: `${hour} h – ${(hour + 1) % 24} h` };
    });
  }
  if (period === '1an') {
    return Array.from({ length: 52 }, (_, i) => {
      const start = new Date(now - (52 - i) * 7 * DAY + DAY);
      return { tick: month.format(start), full: `semaine du ${day.format(start)} ${start.getFullYear()}` };
    });
  }
  const n = period === '7j' ? 7 : 30;
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(now - (n - 1 - i) * DAY);
    return { tick: (period === '7j' ? weekday : day).format(date), full: day.format(date) };
  });
}

const PEOPLE = [
  ['demo_orion', 'corsaire', 3, 'rouge', '/machine/dorks', 42], ['demo_lyra', 'decodeur', 4, 'rouge', '/labyrinthe/', 18],
  ['demo_vega', 'vigie', 1, 'bleue', '/eveil/', 7], ['demo_altair', 'cartographe', 3, 'rouge', '/machine/images', 65],
  ['demo_nadir', 'neutre', 0, 'bleue', '/hub.html', 2], ['demo_zenith', 'alchimiste', 2, 'rouge', '/ma-page.html', 11],
  ['demo_cassio', 'corsaire', 2, 'bleue', '/machine/exposition', 27], ['demo_rigel', 'capitaine', 5, 'rouge', null, 0],
  ['demo_mira', 'vigie', 1, 'bleue', null, 0], ['demo_atlas', 'decodeur', 2, 'rouge', null, 0],
  ['demo_selene', 'neutre', 0, 'aucune', null, 0], ['demo_hydra', 'alchimiste', 1, 'rouge', null, 0],
];

export function createDemo(now = Date.now()) {
  const next = random(404);
  const pick = (list) => list[Math.floor(next() * list.length)];
  const members = PEOPLE.map(([name, avatar, level, pill, page, minutes], i) => ({
    name, avatar: `/assets/pirates/${avatar}.svg`, level, pill, page, since: now - minutes * 60_000, joined: now - [9, 160, 95, 210, 0.4, 41, 27, 330, 3, 64, 1.2, 17][i] * DAY,
  }));

  const base = {
    signups: makeSeries(11, 1.4, now), logins: makeSeries(12, 31, now), echos: makeSeries(13, 0.5, now), alerts: makeSeries(14, 0.45, now),
  };
  const active = makeSeries(12, 19, now);
  const tools = Object.fromEntries(TOOLS.map(({ id, weight }, i) => [id, makeSeries(30 + i, weight, now)]));
  const total = sum(base.signups.days);
  const widest = (values) => Math.round(Math.max(...values) * 1.6);   // actifs différents sur une semaine

  function series(name, period) {
    if (name === 'active') return cut(active, period, widest);
    if (name in base) return cut(base[name], period);
    if (name !== 'tools') return cut(tools[name], period);
    const all = TOOLS.map(({ id }) => cut(tools[id], period));
    const add = (key) => all[0][key].map((_, i) => sum(all.map((one) => one[key][i])));
    return { now: add('now'), before: add('before') };
  }

  // Un membre actif deux jours de suite ne compte qu'une fois : ce total n'est pas la somme de la courbe.
  function totals(name, period) {
    if (name !== 'active') { const { now: a, before: b } = series(name, period); return { now: sum(a), before: sum(b) }; }
    const n = { '24h': 1, '7j': 7, '30j': 30, '1an': 364 }[period];
    const factor = { '24h': 1, '7j': 1.6, '30j': 2.4, '1an': 5 }[period];
    const distinct = (end) => Math.min(sum(base.signups.days.slice(0, end)), Math.round(Math.max(...active.days.slice(end - n, end)) * factor));
    return { now: distinct(DAYS), before: distinct(DAYS - n) };
  }

  // Qui utilise l'outil : cinq membres de démo, puis « les autres ». La somme est celle de l'outil.
  function users(id, period) {
    const offset = TOOLS.findIndex((tool) => tool.id === id);
    const count = totals(id, period).now;
    const parts = share(count, [24, 17, 12, 8, 5, 34]);
    return {
      rows: parts.slice(0, 5).map((uses, i) => ({ member: members[(offset * 2 + i) % members.length], uses })).filter(({ uses }) => uses),
      others: parts[5],
    };
  }

  const ACTIONS = {
    dork: ['requête composée (3 filtres)', 'recette « mon site » ouverte', 'requête ouverte dans un onglet'],
    images: ['lecture EXIF (1 image)', 'nettoyage EXIF (2 images)'], exposition: ['vérification de mot de passe', 'format d’un numéro vérifié'],
    outils: ['empreinte SHA-256 calculée', 'texte encodé en Base64', 'jeton JWT décodé'], arsenal: ['fiche ouverte', 'catalogue filtré'],
    menaces: ['fiche « hameçonnage » lue'], tor: ['fiche « adresses v3 » lue'], mobile: ['parcours ADB commencé'],
  };
  function invent(time, member = pick(members)) {
    const type = pick(['connexion', 'connexion', 'outil', 'outil', 'outil', 'outil', 'enigme', 'enigme', 'echo', 'pilule']);
    const tool = pick(TOOLS);
    const text = {
      connexion: () => pick(['par email', 'avec Discord']), outil: () => `${tool.name} : ${pick(ACTIONS[tool.id])}`,
      enigme: () => pick(['énigme résolue (+40 XP)', 'mauvaise réponse', 'indice demandé']), echo: () => pick(['écho lu', 'écho ouvert vers son extrait']),
      pilule: () => (member.pill === 'rouge' ? pick(['bleue → rouge', 'rouge choisie']) : 'bleue choisie'),
    }[type]();
    return { time, member, type, text, tool: type === 'outil' ? tool.id : null };
  }
  const events = Array.from({ length: 260 }, (_, i) => invent(now - 40_000 - (i / 260) ** 2.6 * 30 * DAY))
    .concat(members.map((member) => ({ time: member.joined, member, type: 'inscription', text: 'compte créé, règles acceptées', tool: null })))
    .filter((event) => event.time >= event.member.joined).sort((a, b) => b.time - a.time);
  // Chaque outil montre au moins ses dernières actions, même les moins utilisés.
  const lastActions = (id) => events.filter(({ tool }) => tool === id).slice(0, 4);

  const alerts = [
    ['critique', 'Cible qui ressemble à une personne privée', 'demo_orion', 'Dork Builder', 'La requête contenait un prénom, un nom et une ville. Le texte exact n’est pas affiché.', 6],
    ['serieux', 'Trop de requêtes d’un coup', 'demo_altair', 'Images (EXIF)', '64 actions en 2 minutes. Seuil : 20 par minute.', 24],
    ['serieux', 'Mot interdit par les règles', 'demo_cassio', 'Dork Builder', 'Mot de la liste « achat illégal » (règles, section 4).', 71],
    ['attention', 'Trop de requêtes d’un coup', 'demo_hydra', 'Exposition', '26 vérifications en 1 minute. Seuil : 20 par minute.', 190],
  ].map(([severity, rule, name, tool, detail, minutes], i) => ({
    id: i, severity, rule, tool, detail, time: now - minutes * 60_000, member: members.find((member) => member.name === name) }));

  return {
    now, members, total, events, alerts, series, totals, users, lastActions, invent,
    pills: share(total, [46, 41, 13]).map((value, i) => ({ name: ['Rouge', 'Bleue', 'Pas encore choisie'][i], value })),
    levels: share(total, [38, 27, 17, 10, 6, 2]).map((value, i) => ({
      name: `${i} · ${['Dormeur', 'Éveillé', 'Chercheur', 'Initié', 'Décodeur', 'Alchimiste du Système'][i]}`, value })),
    survey: [['Discord', 0.58], ['Instagram', 0.44], ['WhatsApp', 0.41], ['YouTube', 0.37], ['TikTok', 0.33], ['Telegram', 0.24], ['X', 0.16], ['Snapchat', 0.12], ['Aucune', 0.07]]
      .map(([name, part]) => ({ name, value: Math.round(total * part) })),
    echos: [
      ['La carte n’est pas le territoire que tu crois lire', 'inspiré de « Livre de démo A »', 12],
      ['Un symbole montre, il ne prouve pas', 'inspiré de « Livre de démo B »', 48],
      ['Doute d’abord, vérifie ensuite', 'inspiré de « Livre de démo A »', 77],
    ].map(([text, mention, page], id) => ({ id, text, mention, page })),
    sources: [['Livre de démo A', 3], ['Livre de démo B', 2], ['Cours de démo C', 1], ['Archive de démo D', 0]].map(([name, step]) => ({ name, step })),
    reports: [['demo_mira', 'image d’une autre personne', 3], ['demo_atlas', 'image protégée', 1]]
      .map(([name, reason, count]) => ({ member: members.find((member) => member.name === name), reason, count })),
  };
}
