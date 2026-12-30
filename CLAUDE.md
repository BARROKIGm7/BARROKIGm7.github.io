# CLAUDE.md — WAPPπY (wappity)

Ce fichier est lu automatiquement par Claude Code. Il fixe les règles du projet.
Avant chaque étape : lire `docs/ARCHITECTURE.md`, puis suivre `docs/PROMPTS.md` étape par étape.

## Le projet en une phrase
WAPPπY est une plateforme open source d'**éveil** et de **cybersécurité défensive** :
un site statique sur GitHub Pages (la vitrine et les outils qui tournent dans le navigateur),
adossé à Supabase (comptes, niveaux, contenus protégés, journal d'activité).

## Notre philosophie (à respecter dans chaque choix)
- **Comprendre avant de modifier, construire avant de complexifier, tester avant d'affirmer,
  documenter avant d'oublier.**
- **Libre et gratuit** : code open source, outils libres, aucune API payante intégrée
  (les services payants peuvent être cités dans l'Arsenal, jamais requis).
- **Montrer comment ça marche** : chaque outil explique ce qu'il fait vraiment, ses limites et
  son cadre légal. On démonte les fausses promesses (ex. « localiser un téléphone par son numéro »).
- **S'éveiller, c'est décoder** : on ne révèle pas des « vérités cachées », on apprend à vérifier.
  La pilule rouge mène plus profond dans les sources ET dans leur Décodage.
- **La puissance chez l'utilisateur** : les outils tournent dans son navigateur ou renvoient vers des
  services externes ; WAPPπY ne fouille personne depuis ses propres serveurs.
- **Respect des personnes** : on s'entraîne sur soi, sur ses systèmes ou avec autorisation.
- **Partager avec la communauté** : contributions bienvenues, sources citées, décisions documentées.

## Nom et identité
- Le nom est **WAPPITY**, écrit **WAPPπY**. Le π, plus grand que les autres lettres, se lit « IT » :
  sa barre s'élargit en haut aux deux bouts (le T), sa jambe gauche droite est le I.
  Logo de départ : `assets/logo/wappity-logo.svg`. Ne jamais écrire « Wapiti ».
- Créateur : Eykem (Wapiti Studio). Univers : WAKE_UP, L'Alchimiste du Système.
- Adresse : https://barrokigm7.github.io/ — dépôt `BARROKIGm7.github.io`, branche `main`, racine.
- Inspiration : la structure et l'ambiance de cod3xdecode.github.io (site d'un collègue, **sans licence**).
  On s'inspire de l'organisation (accueil terminal, choix entre deux mondes, outils locaux,
  secrets cachés), on **ne copie aucun fichier, texte ni image**.

## Règles absolues
1. **Aucun secret dans le dépôt** (il est public). Seules l'URL du projet Supabase et la clé
   *publishable* (ou *anon*) vont dans `assets/js/config.js`. La clé *secret* / *service_role*
   ne sert qu'en local (`.env`, ignoré par git) et n'est jamais envoyée au navigateur.
2. **Les PDF ne vont jamais dans le dépôt** : dossier `private/` ignoré par git, et bucket
   Supabase privé `sources`.
3. **Jamais le texte complet d'un livre** : résumés rédigés pour WAPPπY + citations courtes
   (≤ 400 caractères, avec la page). La base refuse les citations trop longues.
4. **Règle du Décodage** : pour une source de nature `theorie`, la couche 1 (« ce que dit la
   source ») n'existe jamais sans la couche 2 (verdict + sources) au moins aussi accessible.
   La base le vérifie ; l'interface doit expliquer l'erreur proprement.
5. **Réponses d'énigmes** : jamais dans le code ni dans le dépôt. Elles sont enregistrées
   hachées via `admin_set_enigme_answers`. Les fichiers `PRIVE-*` sont ignorés par git.
6. **La sécurité est dans la base** (RLS + fonctions RPC), pas dans le JavaScript :
   cacher un bouton ou une page n'est pas une protection.
7. **La Machine** : chaque outil tourne dans le navigateur de l'utilisateur, ou ouvre un service
   externe dans un nouvel onglet. Aucun serveur WAPPπY ne lance de recherche sur une personne.
   La recherche par mail, téléphone ou pseudo sert à vérifier **sa propre exposition**.
8. **Pas de CDN** : bibliothèques copiées dans `assets/vendor/<lib>/` avec leur `LICENSE`.
   Connexions externes autorisées par la CSP : le projet Supabase (https + wss) et
   `https://api.pwnedpasswords.com` (vérification de mot de passe par k-anonymat).
9. **Liens vérifiés uniquement** : avant d'ajouter un outil, vérifier son dépôt ou site officiel
   (voir `docs/REFERENCES.md`). Interdits : marchés darknet, annuaires d'adresses .onion,
   bots de fuites de données, recherche faciale de personnes, dépôts d'« exploits » inconnus.
10. **Claude ne fait JAMAIS `git push`**, sous aucune forme, **même si Eykem répond « oui » à une question qui le propose**
    (règle d'Eykem, 30/12/2026). Claude prépare les commits en local, montre ce qui partirait (`git status`,
    `git diff --stat origin/main..HEAD`), puis s'arrête. **Eykem lance le push lui-même, dans son terminal.**
    Claude ne propose donc pas de pousser à sa place : il donne la commande.
11. **Pas de déploiement, pas d'action destructive** (suppression de données, migration qui efface, RLS qui ouvre
    un accès) **sans l'accord explicite d'Eykem**.

## Pile technique
- **Front** : HTML, CSS, JavaScript natif en modules ES (`<script type="module">`), sans étape de
  build : ce qui est dans le dépôt est ce qui est servi par GitHub Pages.
- **Back** : Supabase — Auth (email + mot de passe), Postgres avec RLS, fonctions RPC,
  Storage privé, Realtime. Schéma : `supabase/migrations/0001_init.sql` puis `0002_seed.sql`.
- **Bibliothèques à vendoriser** (vérifier version et licence, copier le build navigateur) :
  `@supabase/supabase-js` v2, `pdfjs-dist` (admin), `libphonenumber-js` (exposition),
  `exifr` (images), `suncalc` (images).
- **Polices** auto-hébergées sous licence OFL (ex. JetBrains Mono) dans `assets/fonts/`.
- **Local** : Python 3 dans un environnement virtuel (`uv` ou `venv`, jamais de pip global —
  Kali applique PEP 668) pour `tools/ingest/`.
- **Tests** : `node --test` pour la logique pure ; tests SQL facultatifs dans `supabase/tests/`
  (Postgres local) ; vérification manuelle dans le navigateur à chaque étape.

## Arborescence cible
```
index.html            accueil terminal + entrée
auth.html             connexion / inscription (+ case « j'accepte les règles », 18 ans et +)
wake.html             WAKE_UP : pilule rouge ou bleue (juste après l'inscription)
hub.html              les galaxies + profil (niveau, XP, titre)
eveil/                WAKE_UP : sources, extraits en couches, superpositions
labyrinthe/           énigmes reliées entre elles
machine/              La Machine : dorks, images, exposition, arsenal, labo mobile, menaces,
                      darknet & Tor, outils, matériel, IA & OSINT
admin/                interface d'administration (l'observatoire de l'Alchimiste du Système)
regles.html           règles d'utilisation (copie fidèle de POLICY.md)
confidentialite.html  données collectées et droits
404.html
assets/css/ assets/js/ assets/vendor/ assets/fonts/ assets/logo/
data/                 catalogues JSON (arsenal, recettes de dorks)
supabase/migrations/  schéma SQL     supabase/tests/  tests SQL locaux
tools/ingest/         découpage local des PDF (Python)
private/              PDF et brouillons — IGNORÉ PAR GIT
docs/                 ARCHITECTURE, PROMPTS, REFERENCES
```

## Conventions
- Interface en **français** ; noms de fichiers, variables et fonctions en anglais.
- Un module = une page HTML + un fichier JS + les styles partagés.
- Deux identités visuelles : **terminal / Matrix** pour le site ; pour l'admin, **l'observatoire de
  l'Alchimiste du Système** : panneaux en verre sur l'univers vivant, un objet par section (SVG originaux,
  décoratifs, toujours accompagnés de leur texte). Voir docs/ARCHITECTURE.md §8.
- L'univers galactique est le fond de toutes les pages de compte ; les panneaux sont en verre transparent.
- **Légèreté** (décision d'Eykem, 30/12/2026), valable partout, pour l'existant et pour la suite :
  - aucune bibliothèque extérieure de plus sans l'accord d'Eykem ;
  - images en vignette légère, entières seulement si on les ouvre ; un gros fichier ne se charge jamais seul, on demande ;
  - listes et messages par petits paquets ; ce qui sort de l'écran est libéré ; un écran rare se charge à l'ouverture ;
  - fluide sur un téléphone modeste, avec une connexion lente ou coupée ; mode sobre et économie de données respectés ;
  - animer seulement `transform` et `opacity`, avec les durées de `assets/css/base.css` (docs/IMMERSION.md) ;
  - **mesurer** poids et temps avant l'affichage utile de chaque écran : `tests/poids.test.mjs` échoue au-delà des
    plafonds de `tests/plafonds.json`. On ne relève un plafond qu'avec l'accord d'Eykem ;
  - si une fonction coûte cher pour peu, le dire et proposer de la retirer, même si Eykem l'a demandée.
- **Rien sans sa gestion** : une fonction n'est livrée qu'avec ses réglages dans l'observatoire (docs/OBSERVATOIRE.md).
- Accessibilité : contrastes suffisants, focus visible, navigation clavier,
  `prefers-reduced-motion` respecté (pluie Matrix et glitchs désactivés).
- Tous les écrans : téléphone, tablette, ordinateur, portrait et paysage, dès 320 px ; zones tactiles
  d'au moins 44 px ; aucune action réservée au survol (toujours un équivalent au toucher et au
  clavier) ; marges des écrans à encoche avec env(safe-area-inset-*) ; texte lisible sans zoom.
  Le site reste sombre ; pour l'admin, à trancher sur la maquette (étape 4a).
- Son et mouvement : voir docs/ARCHITECTURE.md §16 — son coupé par défaut, discret, spatialisé,
  jamais indispensable pour comprendre.
- Guidage : chaque écran guide l'utilisateur. Un Guide discret façon terminal (« > GUIDE : … »)
  indique le prochain pas ; courte visite à la première entrée dans chaque galaxie (3 à 5 étapes,
  passable, mémorisée) ; aucun écran vide sans action proposée ; bouton « ? » sur chaque page et
  chaque outil (ce que ça fait, limites, cadre légal), au clavier et au toucher ; explication claire
  avant chaque étape sensible (pilule rouge, portefeuille, publication de NFT, argent réel). Le Guide
  peut se couper, il est lu par les lecteurs d'écran et respecte le mouvement réduit.
- Chaque bouton fait quelque chose de réel. Les données de démonstration sont marquées « démo ».
- Toujours trois états visibles : chargement, succès, erreur (message compréhensible).
- Commits petits et explicites : `feat:`, `fix:`, `docs:`, `sec:`, `chore:`.

## Méthode de travail attendue
Pour chaque étape : plan court → changements ciblés → vérification réelle (commande, test,
contrôle dans le navigateur) → résumé en quatre lignes : **modifié / exécuté / testé / reste à vérifier**.
Ne jamais annoncer que quelque chose fonctionne sans preuve. En cas de doute sur une API,
une option ou un nom de paquet : vérifier dans la documentation officielle, ne pas inventer.
À la fin de chaque étape, mettre à jour docs/TRACABILITE.md (colonne État) ; toute nouvelle demande
d'Eykem y reçoit une ligne.

## Décisions prises (21 décembre 2026)
- Supabase (offre gratuite, région Europe) plutôt que FastAPI pour aller vite ; tout reste open source.
- Connexion par **email + mot de passe** (Supabase ne connecte pas par pseudo) ; le pseudo est affiché partout.
- Mots de passe : jamais visibles, même par l'admin ; bouton « envoyer un lien de réinitialisation ».
- Pilule : bleue → rouge possible, rouge → bleue impossible.
- Contenus WAKE_UP et outils de La Machine réservés aux comptes connectés ayant accepté les règles.
- Le journal enregistre : inscription, connexions, choix de pilule, extraits lus, énigmes, outils ouverts.
  Aucune adresse IP dans les tables de WAPPπY ; Supabase la garde dans `auth.sessions` (à dire aux membres).
- Extraits révélés par couches (clic, survol, temps, superposition) selon pilule et niveau.
- Livres de théories (ex. Jan van Helsing) : Décodage obligatoire ; passages dangereux exclus.
- Recherche sur des personnes : version « exposition personnelle » uniquement.
- Échos : ils viennent de la base, jamais d'une liste figée. Phrases de la partie WAKE_UP seulement ;
  côté personnage, des titres seulement. Une théorie ne flotte que par son Décodage. Jamais une
  réponse d'énigme.
- Connexion : email et mot de passe, plus Discord (Google en secours, après la mise en ligne). Au
  premier passage par Discord : pseudo, règles et 18 ans avant d'entrer.
- Les utilisateurs sont des pirates : missions et jetons de jeu, sans valeur et sans cryptomonnaie,
  toujours dans le cadre des règles.
- Messages privés (30/12/2026) : l'admin ne les lit jamais librement. Il ne voit qu'un message signalé, avec son contexte, et
  cette lecture est journalisée. C'est une promesse de POLICY.md, pas un réglage.
