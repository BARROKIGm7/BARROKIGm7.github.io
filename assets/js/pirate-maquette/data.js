// MAQUETTE : tout est inventé ici. Aucune connexion, aucun vrai membre, aucune vraie valeur.
// Noms des niveaux : décision d'Eykem (24 décembre 2026). Conditions : proposition de docs/NIVEAUX.md.
export const PHASES = {
  P1: 'pirates, page publique, recherche', P2: 'données des membres et accord, puis amis, en ligne, discussion', P3: 'instants, quiz, correspondances', P4: 'registre des butins',
  P5: 'missions', P6: 'Web3 sur réseau de test', P7: 'argent réel, après un juriste et Eykem', plan: 'idée écrite, rien de prévu',
};

const pirate = (id, avatar, level, pill, badge, followers, bio, about, online = false) =>
  ({ id, name: `demo_${id}`, avatar: `/assets/pirates/${avatar}.svg`, level, pill, badge, followers, bio, about, online });
export const PIRATES = [
  pirate('lyra', 'alchimiste', 7, 'red', 'certifie', 1204, 'Je relie ce que personne n’a relié.', 'Cartes anciennes, sources croisées, café froid.', true),
  pirate('altair', 'vigie', 4, 'red', 'verifie', 861, 'Je lis les en-têtes avant les titres.', 'J’apprends à vérifier une image avant de la croire.', true),
  pirate('nova', 'corsaire', 3, 'blue', 'verifie', 412, 'Prudente, mais jamais immobile.', 'Débute en cybersécurité défensive.'),
  pirate('orion', 'decodeur', 5, 'red', 'verifie', 977, 'Chaque symbole a une adresse.', 'Alchimie, histoire des signes.', true),
  pirate('cassio', 'decodeur', 2, 'blue', null, 158, 'Le doute est un outil.', 'Lecture lente.'),
  pirate('rigel', 'capitaine', 8, 'red', 'certifie', 1533, 'Revenu du néant avec des notes.', 'Aide les nouveaux à choisir un mot de passe solide.'),
  pirate('mira', 'vigie', 1, 'blue', null, 64, 'Première traversée.', 'Curieuse de tout.'),
];
export const ME = { ...pirate('toi', 'cartographe', 4, 'red', 'verifie', 37, 'Ma bio, 160 caractères au plus.', 'Mon « À propos ».'), xp: 860, trials: 2, days: 26 };
export const byId = (id) => PIRATES.find((p) => p.id === id) ?? ME;

export const TITLES = ['Dormeur', 'Éveillé', 'Observateur', 'Décrypteur', 'Chercheur', 'Maître', 'Néophile', 'Osiris', 'Lucidus', 'Égrégore', 'Alchimiste', 'Numen', 'Full Consciousness'];
export const levelName = (level) => `niveau ${level} · ${TITLES[level]}`;
// Proposition de docs/NIVEAUX.md. days : ancienneté minimale. XP des niveaux 0 à 5 : celle de la base.
const level = (xp, days, enter, act, unlock, who) => ({ xp, days, enter, act, unlock, who });
export const LEVELS = [
  level(0, 0, 'Créer son compte et accepter les règles.', 'Découvrir WAKE_UP en surface, choisir sa pilule, résoudre l’énigme d’accueil.', 'Surface de WAKE_UP, outils de base de La Machine.', 'La Vigie, Le Décodeur, La Corsaire'),
  level(50, 0, 'Pilule choisie, profil complété, énigme d’accueil.', 'Lire ses premiers extraits.', 'Couches « Ce que dit la source ».', 'L’Alchimiste'),
  level(150, 7, 'Sept jours de présence, même espacés, et des lectures.', 'Résoudre des énigmes, lire un Décodage.', 'Premiers passages du Labyrinthe.'),
  level(350, 14, 'Cinq énigmes et un Décodage lu, ou tout ce qui est publié s’il y en a moins.', 'Essayer un outil sur sa propre trace, faire des missions.', 'Amis ; couches profondes ; labo mobile.', 'Le Cartographe'),
  level(700, 21, 'Un outil utilisé et trois missions, ou toutes celles publiées s’il y en a moins.', 'Relier des sources, continuer les énigmes.', 'Discussion et instants ; superpositions entre sources ; rejoindre un équipage.'),
  level(1200, 30, 'Toutes les énigmes publiées, dans la limite de vingt, et 30 jours.', 'Explorer chaque galaxie ouverte.', 'Tout le Labyrinthe.', 'Capitaine du Néant'),
  level(1900, 45, 'Toutes les galaxies ouvertes explorées.', 'Construire un projet défensif, préparer la renaissance.', 'Brouillons de butins, sans publier.'),
  level(2800, 60, 'Épreuve de renaissance, 60 jours, compte confirmé : email confirmé, Discord relié ou vérification par l’admin.', 'Créer, et proposer des contributions.', 'Création de butins.'),
  level(4000, 90, 'Contributions validées : échos proposés, aide aux autres.', 'Prendre un rôle dans un équipage.', 'Rôle d’aide auprès des nouveaux.'),
  level(5500, 120, 'Rôle actif tenu 30 jours dans un équipage, avec trois contributions validées.', 'Écrire un Décodage, avec ses sources.', 'Création d’équipage.'),
  level(7200, 150, 'Un Décodage écrit et validé.', 'Accompagner et relire.', 'Badge Certifié possible ; recommander un membre.'),
  level(9000, 180, '180 jours, recommandations de niveau 10 et plus, validation d’Eykem.', 'Transmettre, préparer l’épreuve finale.', 'Relire les épreuves des autres.'),
  level(12000, 270, 'Épreuve finale validée par Eykem.', 'Le reste est derrière la porte.', 'Sland et l’autre dimension.'),
];
// ROOT suit le niveau : deux niveaux par étape. Sland : son texte n'est pas ici, il reste caché (demande 100).
export const ROOT = [
  { word: 'WAKE UP', text: 'Prends conscience — de l’inconscient au subconscient.', levels: [0, 1], trials: ['Choisir sa pilule', 'Compléter son profil', 'Résoudre l’énigme d’accueil', 'Lire trois extraits', 'Trouver la source d’une citation', 'Protéger son compte', 'Raconter ce qui a changé dans son regard'] },
  { word: 'QUESTION', text: 'Ne crois pas aveuglément.', levels: [2, 3], trials: ['Résoudre cinq énigmes', 'Lire un Décodage en entier', 'Séparer documenté, symbolique et faux', 'Utiliser un outil sur sa propre trace', 'Mission : l’image sans auteur', 'Mission : le message pressé', 'Mission : la rumeur'] },
  { word: 'LEARNING', text: 'Comprends les mécanismes.', levels: [4, 5], trials: ['Résoudre dix énigmes en tout', 'Expliquer un mécanisme avec ses mots', 'Résoudre vingt énigmes en tout', 'Explorer WAKE_UP', 'Explorer La Machine', 'Explorer Le Labyrinthe', 'Relier deux sources'] },
  { word: 'BUILD', text: 'Crée tes propres systèmes.', levels: [6, 7], trials: ['Écrire son plan de défense', 'Le tester chez soi', 'Épreuve de renaissance', 'Proposer un écho, validé', 'Proposer un second écho, validé', 'Aider un nouveau membre', 'Documenter son système'] },
  { word: 'MASTER', text: 'Maîtrise tes compétences.', levels: [8, 9], trials: ['Rejoindre un équipage', 'Y tenir un rôle pendant 30 jours', 'Réussir une mission à plusieurs', 'Choisir une théorie à décoder', 'Réunir trois sources fiables', 'Écrire le Décodage', 'Le corriger et le faire valider'] },
  { word: 'TRANSCEND', text: 'Dépasse tes anciennes limites.', levels: [10, 11], trials: ['Relire trois contributions', 'Accompagner un membre', 'Recevoir ses recommandations', 'Transmettre un savoir', 'Relier les trois galaxies', 'Écrire son bilan', 'Épreuve finale'] },
  { word: 'Sland', text: null, levels: [12], trials: [] },
];
export const stepOf = (n) => ROOT.findIndex(({ levels }) => levels.includes(n));
export const PRINCIPLES = [
  ['Le mérite, jamais l’argent', 'Aucun niveau ni XP ne s’achète.'], ['Comprendre avant d’avancer', 'Chaque palier prouve un savoir réel, pas seulement du temps passé.'],
  ['La base décide', 'Toute progression est vérifiée côté serveur, jamais par la page.'], ['La transparence', 'Chacun voit les règles, sa progression et le motif de toute décision.'],
  ['La justice graduée', 'Une sanction est proportionnée, toujours motivée, toujours contestable.'], ['La patience', 'On ne brûle pas les étapes : chaque niveau demande une ancienneté minimale.'],
  ['Le collectif', 'Les hauts niveaux se gagnent aussi en aidant les autres.'], ['La défense, jamais l’attaque', 'Les savoirs et les outils servent à comprendre et à protéger.'],
  ['Le respect de la vie privée', 'On ne garde que le nécessaire, avec l’accord du membre.'], ['L’éveil', 'Chaque palier est une prise de conscience, de l’inconscient au subconscient, jusqu’à la pleine conscience.'],
];

// Visites uniques par jour : une courbe fixe, sans hasard. Cote = visites uniques des 30 derniers jours.
const DAYS = 90;
const visits = (base, slope, wave) => Array.from({ length: DAYS }, (_, i) =>
  Math.max(0, Math.round(base * (1 + slope * (i / DAYS)) * (1 + 0.35 * Math.sin(i / wave)))));
const sum = (list) => list.reduce((a, b) => a + b, 0);
export const cote = (butin, ago = 0) => sum(butin.visits.slice(DAYS - 30 - ago, DAYS - ago));
export const variation = (butin, days) => { const before = cote(butin, days); return before ? ((cote(butin) - before) / before) * 100 : 0; };

const butin = (id, name, symbol, collection, creator, holder, hue, rarity, minutes, series, text) =>
  ({ id, name, symbol, collection, creator, holder, hue, rarity, minutes, visits: visits(...series), text, tags: [collection.split(' ')[0].toLowerCase(), rarity.toLowerCase(), 'dessin original'], notes: 'Dessiné à la main, puis vectorisé. Sources du motif citées dans la description.' });
export const BUTINS = [
  butin('boussole', 'Boussole du Néant', 'NÉANT', 'Instruments perdus', 'lyra', 'orion', 158, 'Rare', 25, [34, 0.9, 6], 'Elle ne montre pas le nord, mais la prochaine question à poser.'),
  butin('carte', 'Carte de Cassiopée', 'CASS', 'Instruments perdus', 'lyra', 'lyra', 205, 'Peu commun', 90, [28, -0.4, 9], 'Cinq étoiles reliées à la main, avec les sources du tracé.'),
  butin('cle', 'Clé de l’Athanor', 'CLÉ', 'Feu secret', 'rigel', 'altair', 32, 'Unique', 140, [21, 1.6, 5], 'Ouvre un four que personne n’a encore allumé.'),
  butin('lanterne', 'Lanterne de brume', 'BRUME', 'Feu secret', 'rigel', 'rigel', 48, 'Commun', 300, [12, 0.3, 11], 'Pour lire par petites lumières, une couche après l’autre.'),
  butin('sextant', 'Sextant fantôme', 'SEXT', 'Instruments perdus', 'lyra', 'nova', 265, 'Rare', 420, [16, -0.6, 7], 'Mesure l’angle entre ce qui est dit et ce qui est prouvé.'),
  butin('perle', 'Perle de quasar', 'QSR', 'Abysses', 'rigel', 'orion', 320, 'Rare', 600, [9, 2.4, 8], 'Très loin, très brillante, et toujours datée.'),
  butin('voile', 'Voile solaire du premier équipage', 'VOILE', 'WAPPπY · officielle', 'rigel', 'lyra', 172, 'Officiel', 1500, [40, 0.15, 10], 'Création officielle de démonstration.'),
  butin('journal', 'Journal du capitaine', 'BORD', 'WAPPπY · officielle', 'rigel', 'cassio', 12, 'Officiel', 2900, [15, 0, 1e9], 'Chaque page cite sa source.'),
];
export const COLLECTIONS = ['Instruments perdus', 'Feu secret', 'Abysses', 'WAPPπY · officielle'].map((name) => {
  const items = BUTINS.filter((b) => b.collection === name);
  return { name, items, creator: items[0].creator, visits: items[0].visits.map((_, i) => sum(items.map((b) => b.visits[i]))) };
});
export const byButin = (id) => BUTINS.find((b) => b.id === id);

export const MISSIONS = [
  { id: 'm1', name: 'Transmission interceptée', kind: 'Question', level: 0, xp: 15, done: 212, source: 'source validée no 1', q: 'Une capture d’écran circule sans lien. Quel est ton premier geste ?', a: ['La partager vite', 'Chercher la publication d’origine', 'Compter les « j’aime »'] },
  { id: 'm2', name: 'Le sceau brisé', kind: 'Épreuve', level: 2, xp: 40, done: 87, source: 'source validée no 2', q: 'Un symbole ancien apparaît sur un blog récent. Que vérifies-tu d’abord ?', a: ['La date et l’auteur de la source', 'La beauté du dessin', 'Le nombre de commentaires'] },
  { id: 'm3', name: 'Alerte dans la cale', kind: 'Épreuve', level: 3, xp: 60, done: 41, source: 'source validée no 3', q: 'Un message urgent demande ton code de connexion. Tu fais quoi ?', a: ['Je réponds vite', 'Je n’envoie rien et je vérifie par un autre chemin', 'Je le transfère à un ami'] },
];
export const TOOLS = ['Dork Builder', 'Images (EXIF)', 'Exposition', 'Encodage et empreintes', 'Arsenal'];

// Le fil. « n » : combien d'autres pirates ont fait la même chose.
export const FEED = [
  { who: 'altair', n: 32, minutes: 0, verb: ['a aimé', 'ont aimé'], butin: 'boussole', text: 'Sa cote monte depuis trois semaines. Instrument de la collection « Instruments perdus », détenu par demo_orion.', likes: 12, views: 384 },
  { who: 'lyra', n: 0, minutes: 25, verb: ['a publié', 'ont publié'], butin: 'carte', kind: 'image', files: ['pdf'], likes: 6, views: 191 },
  { who: 'orion', n: 7, minutes: 41, verb: ['a résolu', 'ont résolu'], mission: 'm2', likes: 3, views: 100 },
  { kind: 'suggestions' },
  { who: 'nova', n: 5, minutes: 60, verb: ['a découvert', 'ont découvert'], collection: 'Instruments perdus', kind: 'galerie', likes: 0, views: 29 },
  { who: 'rigel', n: 0, minutes: 140, verb: ['a transféré', 'ont transféré'], butin: 'cle', text: 'Nouveau détenteur : demo_altair. Le transfert est inscrit au registre, vérifiable par tous.', likes: 4, views: 77 },
];
export const FRESH = [
  { who: 'cassio', n: 2, minutes: 0, verb: ['a aimé', 'ont aimé'], butin: 'journal', likes: 0, views: 1 },
  { who: 'rigel', n: 0, minutes: 0, verb: ['a publié', 'ont publié'], butin: 'perle', kind: 'image', likes: 0, views: 1 },
];
export const FRIENDS = [
  { id: 'lyra', distance: 'même pays', last: 'Regarde la page 12, tout est là.' },
  { id: 'altair', distance: null, last: 'Trouvé la source originale !' },
  { id: 'nova', distance: 'loin', last: 'À demain pour la mission.' },
];
export const CHAT = [
  { from: 'lyra', text: 'Tu as vu la nouvelle épreuve ?', at: '21:02' },
  { from: 'toi', text: 'Oui, je cherche encore la source.', at: '21:04' },
  { from: 'lyra', text: 'Regarde la page 12, tout est là.', at: '21:05', files: ['pdf'] },
  { from: 'lyra', text: 'Et ces deux images.', at: '21:06', files: ['image', 'image2'] },
];
export const INSTANTS = [
  { who: 'lyra', butin: 'carte', text: 'Tracé du soir.', left: '18 h' }, { who: 'altair', butin: 'lanterne', text: 'Lecture à la lanterne.', left: '6 h' },
  { who: 'nova', butin: 'sextant', text: 'Mesure du jour.', left: '2 h' },
];
export const REPORTS = [
  { id: 'r1', who: 'cassio', what: 'Photo de profil', reason: 'Image d’une autre personne', total: 2, phase: 'P1' },
  { id: 'r2', who: 'mira', what: 'Message', reason: 'Harcèlement', total: 1, phase: 'P2' },
];
export const ALERTS = [
  { id: 'a1', who: 'nova', level: 'Sérieux', rule: 'Outil ouvert 60 fois en 10 minutes', phase: 'P1' },
  { id: 'a2', who: 'cassio', level: 'Attention', rule: 'Visites de butins trop régulières : écartées de la cote', phase: 'P4' },
];
export const DECISIONS = ['il y a 2 h · signalement classé · demo_orion · « Rien d’interdit »', 'hier · avertissement · demo_mira · « Lien publicitaire répété »'];
export const LOGINS = [
  ['demo_lyra', 'il y a 4 min', 'Ordinateur', 'Linux', 'Firefox', 'français', 'Europe/Zurich', 'Suisse', 'discord.com'], ['demo_altair', 'il y a 11 min', 'Téléphone', 'Android', 'Chrome', 'français', 'Africa/Ouagadougou', 'Burkina Faso', 'direct'],
  ['demo_nova', 'il y a 1 h', 'Tablette', 'iPadOS', 'Safari', 'français', 'Europe/Paris', 'France', 'github.com'], ['demo_rigel', 'il y a 3 h', 'Ordinateur', 'Windows', 'Edge', 'anglais', 'Europe/Paris', 'inconnu', 'direct'],
];
// Minutes depuis la dernière présence (0 : en ligne).
export const SEEN = { lyra: 0, altair: 0, nova: 64, orion: 0, cassio: 1500, rigel: 185, mira: 9000 };

// Ajout 4 : dépôts, données des membres, pays, affinités.
export const MINE = [
  { name: 'Clé de verre', image: { id: 'cle', hue: 300 }, status: 'attente', when: 'déposé il y a 2 h' },
  { name: 'Carte du soir', image: { id: 'carte', hue: 20 }, status: 'valide', when: 'validé hier' },
  { name: 'Journal trouvé', image: { id: 'journal', hue: 230 }, status: 'refuse', when: 'refusé hier', reason: 'Image prise sur un autre site : les droits ne sont pas à toi.' },
];
export const RIGHTS = new Set(['lyra', 'rigel']);
export const FEATURES = [['creer', 'Création de butins'], ['vendre', 'Vente (P7)']];
export const COUNTRIES = [
  { name: 'Burkina Faso', blocked: { vendre: 'avis d’un juriste attendu' } }, { name: 'Suisse', blocked: { vendre: 'avis d’un juriste attendu' } },
  { name: 'Pays inconnu', blocked: { vendre: 'le pays doit être connu' } },
];
export const MY_LOGINS = [['24/12 à 21:02', 'Téléphone, Android, Chrome', 'Burkina Faso'], ['23/12 à 08:40', 'Ordinateur, Linux, Firefox', 'Burkina Faso'], ['20/12 à 19:15', 'Ordinateur, Linux, Firefox', 'inconnu']];
export const COLLECTED = [
  ['Date et heure de connexion', 'sécurité de ton compte', '12 mois', 'toi, l’admin'], ['Type d’appareil, système, navigateur', 'repérer une connexion qui n’est pas la tienne', '12 mois', 'toi, l’admin'],
  ['Langue et fuseau horaire', 'repérer une connexion inhabituelle', '12 mois', 'toi, l’admin'], ['Pays (indicatif)', 'appliquer les règles de ton pays', '12 mois', 'toi, l’admin'],
  ['Site d’où tu viens, à ta première arrivée', 'savoir comment WAPPπY est trouvé', '12 mois', 'toi, l’admin'], ['Ville approximative, si tu l’actives', 'proximité entre amis', 'jusqu’à ce que tu la coupes', 'toi ; tes amis voient « même ville », jamais son nom'],
];

// Quiz (Ajout 5). « common » : le point commun affiché, jamais la réponse. Aucune question sensible.
const ask = (id, q, a, common) => ({ id, kind: 'profil', q, a, common });
const know = (id, q, a, good, why) => ({ id, kind: 'savoir', q, a, good, why });
export const ROOTS = [
  ask('age', 'Ta tranche d’âge ?', ['18 à 24 ans', '25 à 34 ans', '35 à 49 ans', '50 ans et plus'], 'même tranche d’âge'), ask('ville', 'Ta ville ?', ['Ouagadougou', 'Bobo-Dioulasso', 'Genève', 'Une autre'], 'même ville'),
  ask('langue', 'Ta langue préférée ici ?', ['Français', 'Anglais', 'Une autre'], 'même langue'), ask('rythme', 'Plutôt jour ou nuit ?', ['Jour', 'Nuit', 'Les deux'], 'même rythme'), ask('pilule', 'Montrer ta pilule ?', ['Rouge', 'Bleue'], 'même pilule'),
];
const domain = (id, name, questions = [], subs = []) => ({ id, name, questions, subs });
export const DOMAINS = [
  domain('defense', 'Cybersécurité défensive', [ask('def1', 'Ce qui t’attire le plus ?', ['Détecter', 'Protéger', 'Expliquer'], 'même goût en défense'), know('def2', 'Un message urgent demande ton code. Le bon geste ?', ['Répondre vite', 'Vérifier par un autre chemin', 'Le transférer'], 1, 'L’urgence sert souvent à empêcher de vérifier.')],
    [domain('journaux', 'Journaux et alertes', [know('log1', 'Une alerte prouve-t-elle une attaque ?', ['Oui, toujours', 'Non, c’est un indice à vérifier'], 1, 'Une alerte demande une vérification humaine.')])]),
  domain('pentest', 'Pentest', [know('pen1', 'Avant tout test, il faut…', ['Une autorisation écrite', 'Un bon outil', 'Un compte admin'], 0, 'Sans accord écrit, c’est un accès illégal.')]), domain('audit', 'Audit'), domain('systeme', 'Administration système'),
  domain('dev', 'Développement', [ask('dev1', 'Tu préfères…', ['Ce qui se voit', 'Ce qui tourne derrière', 'Les deux'], 'même goût en développement')]), domain('donnees', 'Données et IA'), domain('science', 'Science', [], [domain('physique', 'Physique'), domain('agronomie', 'Agronomie')]),
  domain('creation', 'Création numérique'), domain('web3', 'Web3'), domain('enquete', 'Enquête et recherche d’informations'),
];
export const OTHERS = [
  { id: 'lyra', friend: true, accepts: true, answers: { age: [1, 'amis'], ville: [0, 'tous'], langue: [0, 'tous'], rythme: [1, 'tous'], def1: [1, 'tous'] } },
  { id: 'orion', friend: false, accepts: true, answers: { age: [2, 'personne'], ville: [2, 'tous'], langue: [0, 'tous'], rythme: [1, 'tous'], dev1: [1, 'tous'] } },
  { id: 'nova', friend: true, accepts: false, answers: { langue: [0, 'tous'], rythme: [1, 'tous'], ville: [0, 'tous'] } },
  { id: 'cassio', friend: false, accepts: true, blocked: true, answers: { langue: [0, 'tous'], rythme: [1, 'tous'], ville: [0, 'tous'] } },
];

// Sons (Ajout 9). ms : 200 au plus, sauf les temps forts. « sees » : l'équivalent visible, toujours présent.
const sound = (id, name, ms, wave, notes, sees, buzz) => ({ id, name, ms, wave, notes, sees, buzz });
export const SOUNDS = [
  sound('survol', 'Survol d’une pilule ou d’un bouton principal', 50, 'sine', [660], 'le bouton s’éclaire'), sound('clic', 'Clic', 70, 'triangle', [520, 780], 'le bouton s’enfonce', 10),
  sound('valide', 'Validation réussie', 160, 'triangle', [523, 784], 'un message avec une coche', 15), sound('erreur', 'Erreur', 180, 'triangle', [220, 196], 'un message d’erreur en toutes lettres', [20, 40, 20]),
  sound('panneau', 'Ouverture d’un panneau', 120, 'sine', [330, 440], 'le panneau apparaît'), sound('frappe', 'Frappe du terminal de ROOT', 15, 'square', [1200], 'la lettre s’affiche'),
  sound('message', 'Nouveau message', 150, 'sine', [880, 1174], 'la cloche et son compteur'), sound('epreuve', 'Épreuve réussie', 200, 'triangle', [523, 659, 784], 'le compteur x/7 avance', 20),
  sound('etape', 'Étape de ROOT franchie', 700, 'triangle', [392, 523, 659, 784], 'l’étape s’allume', [20, 40, 40]), sound('niveau', 'Passage de niveau', 900, 'triangle', [392, 523, 659, 784, 1046], 'le nouveau titre s’affiche', [20, 40, 60]),
  sound('butin', 'Butin validé', 200, 'sine', [587, 880], 'une notification et le statut « Validé »', 20),
];
const notice = (thread, icon, to, when, text, count = 1, read = false) => ({ thread, icon, to, when, text, count, read });
export const NOTICES = [
  notice('lyra', 'message', 'discussion', 'il y a 3 min', (n) => `${n} messages de demo_lyra`, 3), notice('securite', 'bouclier', 'mes-donnees', 'il y a 20 min', () => 'Connexion depuis un nouvel appareil'),
  notice('butins', 'butin', 'mes-butins', 'hier', () => '« Journal trouvé » est refusé : lis le motif'), notice('ami', 'pirates', 'amis', 'hier', () => 'demo_nova a accepté ta demande d’ami', 1, true),
  notice('mention', 'message', 'equipage', 'hier', () => 'demo_orion t’a mentionné', 1, true), notice('epreuve', 'epreuve', 'root', 'il y a 2 j', () => 'Épreuve réussie : Lire un Décodage en entier', 1, true),
  notice('niveau', 'tendance', 'evolution', 'il y a 3 j', () => 'Tu passes au niveau 4 : Chercheur', 1, true), notice('signalement', 'coche', 'regles-pirate', 'il y a 4 j', () => 'Ton signalement a été traité', 1, true),
];
