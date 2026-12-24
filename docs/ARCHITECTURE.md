# Architecture de WAPPπY

Version du 21 décembre 2026. Ce document rassemble tout ce qui a été décidé, de la première
idée (s'inspirer de cod3xdecode.github.io) jusqu'aux PDF de WAKE_UP.

---

## 1. Vision

WAPPπY est un outil open source parmi d'autres, fait pour **montrer comment fonctionnent les
outils** de recherche et de cybersécurité, et le partager avec la communauté. Il a deux faces :

- **WAKE_UP** — l'éveil : des textes (alchimie, psychologie, mystères, initiation) révélés par
  couches, et un **Décodage** qui apprend à distinguer le documenté, le symbolique et le faux.
- **La Machine** — l'OSINT et la cybersécurité défensive : des outils qui tournent dans le
  navigateur, un arsenal de références vérifiées, des labos guidés.

Entre les deux, **le Labyrinthe** : des énigmes reliées entre elles, nées des cours de code.

Principe directeur : *comprendre avant de modifier, construire avant de complexifier, tester
avant d'affirmer, documenter avant d'oublier.*

---

## 2. Les blocs

```
┌──────────────── Navigateur de l'utilisateur ────────────────┐
│  Site statique WAPPπY (GitHub Pages)                         │
│  HTML / CSS / JS natif · outils locaux (dorks, EXIF, hash…)  │
└───────────────┬───────────────────────────┬─────────────────┘
                │ supabase-js (clé publique)  │ nouvel onglet
                ▼                             ▼
┌──────────── Supabase ────────────┐   ┌──── Services externes ────┐
│ Auth : comptes, mots de passe    │   │ Google (dorks), TinEye,   │
│   hachés                         │   │ InVID, HIBP, Shodan,      │
│ Postgres + RLS : profils,        │   │ WhatsMyName…              │
│   niveaux, extraits, énigmes,    │   └───────────────────────────┘
│   journal                        │
│ RPC : choix de pilule, réponses, │   ┌── Ordinateur d'Eykem (Kali) ──┐
│   fonctions admin                │   │ Claude Code · git             │
│ Storage privé : PDF              │◄──│ tools/ingest (découpage PDF)  │
│ Realtime : journal en direct     │   │ private/ (PDF, brouillons)    │
└──────────────────────────────────┘   └───────────────────────────────┘
```

- **GitHub** garde le code et sert la vitrine. Il ne fait tourner aucun serveur.
- **Supabase** est le coffre-fort : comptes, niveaux, contenus protégés, journal.
  Un extrait validé dans l'admin apparaît tout de suite sur le site, **sans redéployer**.
- **L'ordinateur d'Eykem** prépare les contenus (découpage des PDF) et pilote Claude Code.

---

## 3. Parcours utilisateur

1. **Accueil** (`index.html`) : logo WAPPπY, pluie Matrix discrète, texte d'entrée écrit par Eykem
   (« SYSTEM BOOT … [WAKE_UP] … CHOICE = YOURS ») qui s'écrit comme un terminal qui démarre en ~10 s
   (`assets/js/boot.js`, passable d'un clic ou d'une touche, complet dès le départ pour les lecteurs
   d'écran, immédiat en mouvement réduit), « Prêt à entrer ? », et le **portail**
   `[ entrer ]` : anneaux de lumière concentriques qui respirent et tournent en sens contraires,
   glyphes de la pluie en orbite. Au clic, il s'ouvre sur un voyage de 7 s
   (`assets/js/portal.js`) : accélération, vitesse de la lumière avec nébuleuse, galaxie, trou noir et
   vaisseaux, ralentissement, puis la connexion, ou directement wake/hub si une session existe. Le
   voyage ne peut pas être passé ; mouvement réduit : fondu de 7 s vers une image fixe.
2. **Inscription** (`auth.html`) : pseudo (vérifié en direct avec `username_available`), email,
   mot de passe, case obligatoire « J'ai lu et j'accepte les règles d'utilisation » + « J'ai 18 ans
   ou plus ». La version des règles et la case des 18 ans sont envoyées dans les métadonnées
   (`policy_version`, `adult`) ; la base garde la date de chacune (`adult_confirmed_at`, 0010), jamais un âge.
3. **WAKE_UP** (`wake.html`) : juste après l'inscription, la scène des deux pilules, dans le néant
   (fond en mode `neant`, pilules en 3D dessinées en canvas 2D par `assets/js/pills.js`, texte tapé
   lettre par lettre, parallaxe à la souris sur ordinateur). Deux vrais boutons ; la rouge passe par
   un `<dialog>` « Pas de retour en arrière ». Après le choix : plongée (mode `plongee`) puis hub.
   Routage (`requireAccount({ route })` dans `guard.js`) : sans pilule → wake ; avec pilule → hub ;
   un compte bleu qui suit `wake.html#rouge` ne voit que le chemin rouge.
   - **Bleue** : tu restes à la surface — accroches, outils de base.
   - **Rouge** : tu vois tout — couches profondes, Décodage, superpositions. **Définitive.**
   - Bleue → rouge reste possible plus tard ; rouge → bleue est refusé par la base.
4. **Hub** (`hub.html`) : les galaxies (WAKE_UP, La Machine, Labyrinthe), la carte de profil
   (pseudo, pilule, niveau, titre, barre d'XP vers le palier suivant), et **ROOT** (la racine, comme sous Linux), écrit par
   Eykem : six étapes, une par niveau ([01] WAKE UP = niveau 0 … [06] TRANSCEND = niveau 5), l'étape
   actuelle allumée en bleu (`aria-current="step"`), puis une septième, **Sland**, verrouillée pour tous :
   un cadenas à la place du numéro, son texte caché (et absent du code). Étapes écrites façon terminal à la première arrivée
   (clé `wappity-chemin`), puis affichées directement.
   La carte montre, dans l'ordre : avatar, pseudo, badge, pilule de cristal (`assets/js/identity.js`) ;
   un clic sur l'avatar ou le pseudo ouvre le menu du profil. Au défilement, elle se resserre en une barre
   de 62 px calée en haut, dans le hub et dans Ma page (`assets/js/profile-card.js`). « Ton prochain pas » propose une seule
   action à la fois (`nextStep`, `assets/js/lib/profile.js`).
   **Ma page** (`ma-page.html`, édition par `#modifier`) : personnage ou photo, pseudo, bio, « À propos »,
   visibilité, badges, sondage. Tout passe par `save_my_profile` (0006, puis 0007 : pseudo changé une fois tous les 30 jours, ancien pseudo réservé, noms réservés) ; la photo va dans le bucket
   privé `avatars`, `<id>/avatar.webp` (WebP, ou JPEG sous ce même nom si le navigateur ne crée pas de WebP), lisible des autres seulement si le membre apparaît dans Pirates.
   **Le Guide** (`assets/js/guide.js`) : `mountGuide(section, { world, message, tour, help })`, réutilisable.
5. **Avec Discord** (`auth.html`, bouton « Continuer avec Discord ») : Supabase gère l'échange avec
   Discord et revient sur `auth.html` (adresse construite depuis `SITE_URL`, ou l'adresse locale
   pendant les essais). Un compte créé ainsi n'a pas encore accepté les règles
   (`policy_accepted_at` vide) : il est envoyé sur **« Finaliser ton entrée »** (`onboarding.html`),
   et nulle part ailleurs, pour choisir son pseudo, accepter les règles et confirmer ses 18 ans
   (`confirm_adult`, puis `accept_policy`). Ensuite, le routage habituel. Aucun avatar ni jeton Discord n'est gardé ou
   affiché ; le routage est dans `assets/js/lib/route.js`.
   Retour en **PKCE** : l'adresse ne porte qu'un code à usage unique, inutilisable sans le secret gardé
   dans ce navigateur. Toutes les pages chargent `return.js`, qui envoie à `auth.html` un retour arrivé
   ailleurs ; `auth.js` échange le code, efface l'adresse, puis applique le routage
   (`assets/js/lib/oauth-return.js`). Un lien reçu par email s'ouvre donc dans le navigateur où il a été
   demandé ; à l'étape 4, le lien envoyé par l'admin devra passer par un autre chemin (`token_hash`).
6. **Connexion suivante** : `auth.html` → `log_event('login')` → hub. Si les règles ont changé
   (nouvelle version), écran d'acceptation avant tout le reste (`accept_policy`).
   Un compte sans confirmation des 18 ans enregistrée (`me().adult_confirmed` faux) la donne une fois, au même endroit.

Pages publiques : accueil, connexion/inscription, règles, confidentialité, 404.
Tout le reste demande un compte actif ayant accepté les règles (vérifié par la base).

---

## 4. Niveaux, XP et privilèges — « le labyrinthe qui s'ouvre »

| Niveau | XP min | Titre | Ce qui s'ouvre |
|---|---|---|---|
| 0 | 0 | Dormeur | Surface de WAKE_UP, outils de base |
| 1 | 50 | Éveillé | Couches « ce que dit la source » |
| 2 | 150 | Chercheur | Premiers passages du Labyrinthe |
| 3 | 350 | Initié | Couches profondes, labo mobile |
| 4 | 700 | Décodeur | Superpositions entre sources |
| 5 | 1200 | Alchimiste du Système | Tout |

Gains d'XP (calculés **par la base**, jamais par le navigateur) :
- connexion : +10, une fois par jour ;
- premier extrait lu : +5 par extrait ;
- premier usage d'un outil : +2 par outil ;
- énigme résolue : l'XP de l'énigme (15 à 50 au départ).

L'admin peut monter un niveau à la main et donner des **privilèges** (étiquettes libres :
`beta`, `labo-mobile`, `contributeur`…) que l'interface utilise pour ouvrir des modules.
Les paliers sont dans la table `levels`, modifiables depuis l'admin.

---

## 5. WAKE_UP — les extraits en couches

### 5.1 Types de sources
| Type | Exemple | Ce que devient le PDF |
|---|---|---|
| **éveil** | Jung, Phaneg, van Helsing | des extraits révélés par couches |
| **énigme** | cours d'assembleur | des défis à résoudre pour avancer |
| **fiche** | Darknet Master | une fiche réécrite dans La Machine |

Chaque source a une **nature** (`savoir`, `symbolique`, `cours`, `theorie`) et un **statut de
droits** (`protege`, `domaine_public`, `licence_libre`, `perso`).

### 5.2 Les quatre couches d'un extrait
| n | Nom | Qui la voit | Révélation |
|---|---|---|---|
| 0 | **Surface** | bleue et rouge | toujours visible — une accroche, posée comme une question |
| 1 | **Ce que dit la source** | rouge (+ niveau) | au clic — résumé + citation courte avec page |
| 2 | **Décodage** | rouge (+ niveau) | avec la couche 1 — verdict (documenté, non prouvé, faux, symbole, opinion) + sources |
| 3 | **Superposition** | rouge, niveau 4 | au survol — le même concept vu par d'autres sources |

Chaque couche peut aussi s'ouvrir **avec le temps** (`unlock_after_days` : X jours après
l'inscription). Le filtrage est fait par la base : une couche non autorisée n'arrive jamais
dans le navigateur.

**Règle du Décodage** (vérifiée par un trigger) : pour une source `theorie`, la couche 1 n'existe
pas sans une couche 2 avec verdict et sources, au moins aussi accessible.

### 5.3 La superposition « quantique »
Les extraits partagent des **concepts** (`pierre-philosophale`, `transmutation`…). Chaque extrait a
une **lentille** (`alchimiste`, `psychologue`, `scientifique`, `historien`, `conspirationniste`).
La vue Superposition empile les lentilles d'un même concept, floues et superposées ; un clic
« mesure » et fait s'effondrer la superposition sur une seule lecture.
Exemple livré en démo : la pierre philosophale vue par Phaneg (objet de laboratoire), par Jung
(symbole d'une transformation intérieure) et par la science (seules des réactions nucléaires
changent un élément en un autre).

### 5.4 Les sources actuelles
| Source | Type | Nature | Ce qu'on en fait | Ce qu'on exclut |
|---|---|---|---|---|
| Initiation à la programmation en assembleur (jourlin.com) | énigme | cours | énigmes inédites qui suivent ses sections | le texte du cours |
| Psychologie et alchimie (C. G. Jung) | éveil | savoir | inconscient collectif, individuation, symboles, rêves | le texte (protégé jusqu'à fin 2031) |
| 50 secrets d'alchimie (Phaneg, 1912) | éveil | symbolique | pierre philosophale, appareils, quintessences — comme histoire | toute recette « à refaire » (antimoine, mercure) |
| Ne touchez pas à ce livre (J. van Helsing) | éveil | **théorie** | mythes décodés : Waterloo, lettre Pike, Illuminati, Saint-Germain… | « la maladie est un message à ne pas combattre », handicap = punition |
| Darknet Master (P. Scotto) | fiche | savoir | Tor, I2P, Freenet, VPN, veille — réécrits depuis la doc officielle | l'annuaire du chapitre 4 (marchés, armes, faux papiers) |

---

## 6. Le Labyrinthe — les énigmes

- Une énigme a un énoncé, des **indices progressifs** (révélés un par un), une pilule et un niveau
  minimum, et une liste `requires` : les énigmes à résoudre avant. C'est ce graphe qui dessine
  les murs du labyrinthe ; l'interface l'affiche comme une carte qui se découvre.
- La réponse est vérifiée par `submit_answer` : la base compare une empreinte salée
  (SHA-256, minuscules, espaces retirés). **Limite : 5 tentatives par minute.**
- Chaque réponse est **testée pour de vrai** avant publication (`tested_at`). Exemple : le cours
  d'assembleur contient un corrigé qui ne s'assemble pas — d'où l'énigme « Le corrigé fautif ».
- Énigmes livrées (non publiées, sans réponse) : `asm-capacite` → `asm-signe-8bits` →
  `asm-movb`, et `onion-v2-v3` dans La Machine. Les réponses sont dans le fichier privé
  `PRIVE-reponses-enigmes.md`, à saisir dans l'admin.

---

## 7. La Machine — les modules

Tous les outils : **dans le navigateur** ou **lien vers un service externe**. Chaque ouverture
appelle `log_event('tool_open', '<id-du-module>')`.

| Module | Ce qu'il fait | Vient de |
|---|---|---|
| **Dork Builder** | compose des requêtes Google (`site:`, `filetype:`, `intitle:`, `inurl:`, `after:`, `-`, `"…"`, `*`, `AROUND(n)`), recettes d'audit de **son propre site** (fichiers oubliés, dossiers ouverts, pages admin, sous-domaines), explication de chaque filtre au survol, ouverture dans un nouvel onglet | post cyber_mind_space « Google like a hacker » |
| **Images** | lecteur et nettoyeur d'EXIF (dont GPS), analyse ELA dans le navigateur, lanceur de recherche inversée (Google Lens, TinEye, Yandex, Bing), calcul de la position du soleil (SunCalc) pour vérifier une heure par les ombres, liens InVID-WeVerify, Forensically, FotoForensics, RevEye | anastasis_king, image 6 |
| **Exposition** (ta trace) | ton mot de passe a-t-il fuité ? (k-anonymat : seuls 5 caractères d'empreinte partent), ton numéro (pays, type, validité, formats — sans localisation possible), ton IP vue par le web et pourquoi la géolocalisation IP est approximative, ce que ton navigateur révèle (miroir), liens Have I Been Pwned, Mozilla Monitor, WhatsMyName pour **tes** pseudos | termuxcommands, anastasis_king image 5, GhostTrack |
| **Arsenal** | catalogue filtrable des outils cités dans tous les posts, avec lien officiel vérifié, licence, où il tourne (navigateur, Kali, Android, service), niveau, cadre légal et **verdict honnête** (ex. GhostTrack = petit script, code lu) | tous les posts |
| **Labo mobile** | parcours guidé sur Kali : émulateur, ADB, JADX, APKTool, Androguard, MobSF (Docker), Frida, Objection, Drozer, Burp/mitmproxy, OWASP MAS ; cibles d'entraînement OWASP MAS Crackmes et DIVA | pro_linux20 |
| **Menaces** | fiches défensives : RAT, hameçonnage, vol de session, faux outils ; comment les reconnaître et s'en protéger | cyber_mafia01, cod3xdecode |
| **Darknet & Tor** | fiche réécrite : Tor, I2P, Freenet, VPN, adresses v2 / v3, veille légitime ; énigme `onion-v2-v3` | PDF Darknet Master |
| **Exposition réseau** | vérifier sa propre IP sur Shodan ; fiche éthique : les caméras des autres sont une ligne rouge | cyberv1k1ng |
| **Outils** | encodage (Base64, hex, URL), empreintes (SHA-1/256 via Web Crypto), décodeur JWT, générateur et testeur de mots de passe, testeur de regex, lien CyberChef | cod3xdecode, alphinux7 |
| **Matériel** | fiche : Raspberry Pi, ESP32, Flipper Zero, Rubber Ducky, HackRF, Wi-Fi Pineapple — ce que c'est, cadre légal (émettre en radio est réglementé), pas nécessaire pour débuter | alphinux7 |
| **IA & OSINT** | méthode, limites, et checklist d'audit avant d'installer un « pack de skills » trouvé sur les réseaux | the_cyber_bite « Claude OSINT » |
| **Pièges repérés** | les arnaques vues dans les commentaires : bots Telegram de fuites, dépôts d'« exploits » inconnus, recherche faciale, cours en DM | commentaires des posts |

Le catalogue est un fichier `data/arsenal.json` (contributions par pull request), généré à partir
de `docs/REFERENCES.md`.

---

## 8. L'interface admin : l'observatoire de l'Alchimiste du Système

Décision d'Eykem du 22 décembre 2026 ; elle remplace le « style Apple » prévu au départ. **Plan seulement :
rien n'est construit**, et une maquette de l'accueil doit être validée avant le reste (PROMPTS, étape 4).

### 8.1 L'esprit
Une interface sur mesure, transparente et galactique : des panneaux en verre sur l'univers vivant (§16.5),
et des objets discrets qui évoquent l'idée, l'alchimie, le WAKE_UP et les références des sources : athanor,
alambic, astrolabe, sablier, cristal, clé, parchemin, œil, constellations, symboles des éléments, touches de
terminal WAKE_UP. Tous les dessins sont des **SVG originaux** faits pour WAPPπY, sans œuvre ni personnage
connus, décoratifs et cachés aux lecteurs d'écran.

### 8.2 Les sections et leurs objets
| Section | Objet | Contenu | Étape |
|---|---|---|---|
| **Tableau de bord** | astrolabe | membres, inscriptions, connexions, totaux du sondage | 4 |
| **Membres** | clé | rôles, statut, suspension | 4 |
| **Journal** | sablier | événements en temps réel | 4 |
| **Échos** | alambic | Valider, Refuser, Modifier | 4 |
| **Signalements** | œil | images de profil signalées, retrait | 4 |
| **Sources** | athanor | dépôt et traitement des PDF | 8 |
| **Fragments, couches et énigmes** | cristal | éditeurs et publication | 8, 10 |
| **Règles et versions** | parchemin | version en vigueur, acceptations | à fixer |
| **Réglages** | engrenage céleste | niveaux, appareils TOTP | à fixer |

### 8.3 Les quatre œuvres : l'état d'un travail
| Œuvre | État | Pour un écho |
|---|---|---|
| au noir | déposé | — |
| au blanc | en cours | — |
| au jaune | à valider | `propose` |
| au rouge | validé | `valide` |

Un travail refusé sort des quatre œuvres et s'affiche « Refusé ». L'état est toujours **écrit** : la couleur
seule ne suffit jamais.

### 8.4 Lisibilité d'abord
Chaque objet a son texte à côté ; contraste d'au moins 4,5:1 même sur le pire pixel du fond ; tout au
clavier ; cibles d'au moins 44 px ; mouvement réduit respecté ; rapide même avec l'univers en fond (qualité
adaptative du §16.5) ; utilisable de 360 à 1920 px, et sans débordement dès 320 px (§17).

### 8.5 Sécurité
- La page est publique, **ses données non** : chaque lecture et chaque action est vérifiée par la base.
- **Double authentification TOTP** exigée pour l'admin : `is_admin()` demandera le rôle `admin`, un compte
  actif **et** une session `aal2` (`auth.jwt() ->> 'aal'`). Sans code, le compte admin n'est qu'un membre
  ordinaire. Le TOTP est gratuit et activé par défaut dans Supabase
  ([documentation](https://supabase.com/docs/guides/auth/auth-mfa/totp)).
- **Chaque action est journalisée** par la base (`admin_action`), sans secret ni texte privé.
- Page non indexée (`noindex`), ce qui évite les moteurs de recherche mais ne protège rien.
- Le rôle admin d'Eykem se donne depuis le SQL Editor au début de l'étape 4.

### 8.6 La maquette de l'accueil et la surveillance des outils
`admin-maquette.html` montre l'accueil proposé, avec des données inventées et marquées « DÉMO ». Sa CSP
interdit toute connexion (`connect-src 'none'`). **Rien n'est construit en vrai avant la validation d'Eykem.**
- **Graphiques** : SVG dessinés par le site, une seule série et un seul axe par graphique, valeur exacte au
  survol, au toucher et au clavier, tableau équivalent sous chaque courbe.
- **Journal des outils** : qui, quel outil, quand, type d'action, paramètres utiles. Jamais de mot de passe, de
  fichier ni de texte traité. 90 jours, puis effacement ; seuls des totaux par jour sans nom restent, et ce
  sont eux qui permettent la courbe sur 1 an. Une table à part du journal général (12 mois).
- **Repérage** : les outils tournent dans le navigateur, donc c'est lui qui classe la cible et n'envoie que le
  résultat. Un membre décidé peut fausser ce signal : les seuils de quantité sont vérifiés par la base, et une
  alerte aide à regarder, elle ne prouve rien. Aucune sanction automatique.
- **Présence** : Realtime Presence, visible de l'admin seulement, jamais enregistrée.
- **Règles** : POLICY §6 est écrit comme **proposé**. À la mise en service : retirer cette mention, changer
  la version des règles (`_policy_version()` et `POLICY_VERSION`) et les faire réaccepter **avant** la première
  ligne enregistrée.

### 8.7 Le détail des écrans
| Écran | Contenu |
|---|---|
| **Tableau de bord** | membres, inscriptions, connexions, totaux du sondage, actifs du jour, pilules rouges/bleues, énigmes résolues |
| **Membres** | pseudo, email, pilule, niveau, XP, rôle, privilèges, statut, inscription, dernière connexion, règles acceptées ; modifier niveau / rôle / privilèges / statut ; bouton « envoyer un lien de réinitialisation du mot de passe » (le mot de passe lui-même n'est jamais visible) |
| **Journal** | fil en direct (Realtime) : qui, quoi, quand ; filtres par pseudo et par événement |
| **Sources & PDF** | fiche de chaque source (nature, droits, lien légal) ; envoi du PDF dans le stockage privé |
| **Import PDF** | lecture du PDF dans le navigateur (pdf.js), proposition de découpage par chapitres/sections, type proposé (éveil / énigme / fiche) à confirmer d'un clic, édition des couches, choix de pilule et de niveau, publication |
| **Extraits** | éditeur des quatre couches, aperçu « vu par une pilule bleue / rouge », publication (l'erreur de la règle du Décodage est affichée en clair) |
| **Énigmes** | éditeur, indices, prérequis, réponses acceptées (envoyées hachées), statut « réponse enregistrée », date de test, publication |
| **Niveaux** | paliers d'XP et titres |

Premier admin : après ton inscription, dans le SQL Editor de Supabase :
`update public.profiles set role = 'admin' where username = 'TON_PSEUDO';`

---

## 9. Données (résumé du schéma)

| Table | Rôle |
|---|---|
| `profiles` | pseudo, pilule, XP, niveau, rôle, privilèges, statut, règles acceptées |
| `levels` | paliers |
| `activity_log` + vue `activity_feed` | journal (diffusé en temps réel) |
| `sources`, `concepts` | les œuvres et les notions partagées |
| `fragments`, `fragment_layers` | extraits et leurs quatre couches |
| `enigmes`, `enigme_secrets`, `enigme_attempts` | énigmes, réponses hachées (illisibles), tentatives |
| `progress` | ce que chacun a lu, résolu, ouvert (base des gains d'XP) |
| `echos` | mots et phrases qui flottent dans le fond (migration 0004) |
| `platform_interests` | sondage obligatoire, une fois par compte : huit plateformes ou « aucune » (migration 0005) |

Fonctions appelables depuis le site : `username_available`, `me`, `accept_policy`, `confirm_adult`,
`choose_pill`, `log_event`, `mark_fragment_read`, `submit_answer`, `save_platforms`, et pour l'admin
`admin_list_users`, `admin_update_user`, `admin_set_enigme_answers`, `admin_enigme_status`,
`admin_platform_totals` (neuf totaux du sondage, jamais une réponse individuelle). Un compte qui n'a pas répondu
(`me().survey_answered`) voit la question une fois, posée par `guard.js` avant d'entrer.

**Les échos** (`supabase/migrations/0004_echos.sql`, 38 vérifications dans `20_echos.sql`) :
- `echos` : `texte` (2 à 90 caractères, unique sans tenir compte de la casse), `partie`
  (`eveil`, `personnage` ou `wappity`), `mention` (0009 : le livre, affiché sous la phrase), `fragment_id` + `couche` (la couche d'extrait dont vient la phrase,
  obligatoire pour `eveil`, interdite pour `wappity`), `public`, `actif`, et depuis 0009 `statut` (`propose` par défaut, `valide`, `refuse`), `livre`, `page`, `texte_origine`.
- **Seul un écho `valide` et `actif` flotte.** Eykem valide dans l'admin (étape 4).
- Règles vérifiées à l'ajout et à chaque modification du texte par la base : une phrase ne vient que d'une source WAKE_UP (type `eveil`) ;
  une source `theorie` ne flotte que par son Décodage (couche 2 ou 3) ; un écho qui contient une
  réponse d'énigme est refusé, et ceux qui en contiendraient une nouvelle sont éteints quand l'admin
  enregistre des réponses. Une couche supprimée emporte ses échos.
- Table réservée à l'admin (RLS). Tout le monde passe par `echos_flottants(p_limit)` : au plus 40
  échos tirés au hasard à chaque appel (environ 60 % WAKE_UP, 25 % personnage, 15 % wappity), sans
  doublon. Avant la connexion : nos mots, les titres des niveaux et les phrases marquées publiques.
  Après : les phrases des couches que la personne peut voir (pilule, niveau, ancienneté), les
  concepts et les titres des épreuves visibles — jamais un énoncé ni une réponse.
Détail complet et commenté : `supabase/migrations/0001_init.sql` (testé sur Postgres 16 :
38 vérifications dans `supabase/tests/`).

---

## 10. Sécurité

- **RLS partout** ; droits de colonne (un utilisateur ne peut changer que son pseudo) ;
  fonctions internes non appelables ; dernier admin impossible à rétrograder.
- **Admin** : double authentification TOTP exigée par la base, prévue à l'étape 4 (§8.5).
- **Mots de passe** gérés et hachés par Supabase Auth.
- **CSP** en balise `<meta>` sur chaque page : `default-src 'self'`, connexions limitées au projet
  Supabase et à l'API Pwned Passwords, `object-src 'none'`, `base-uri 'self'`.
  GitHub Pages ne permet pas d'en-têtes HTTP personnalisés : tout passe par les balises meta.
- `referrer` : `no-referrer` ; liens externes en `rel="noopener noreferrer"`.
- **Limites** : 5 tentatives d'énigme par minute, 30 événements de journal par minute ;
  Supabase Auth limite déjà les tentatives de connexion.
- **Minimisation** : aucune IP dans les tables de WAPPπY (Supabase la garde dans `auth.sessions`) ; le journal garde l'utilisateur, l'événement,
  un détail court, l'heure.
- **Emails** : le service d'email intégré de Supabase est très limité. Pour les tests, la
  confirmation d'email est désactivée ; avant l'ouverture au public, brancher un SMTP et la réactiver.

---

## 11. Droits d'auteur

- Résumés écrits pour WAPPπY, citations courtes (≤ 400 caractères) avec la page : c'est le droit de
  citation. Jamais d'œuvre complète, même derrière une connexion.
- Les PDF restent privés (bucket `sources`, admin seulement).
- Domaine public : vérifier la date de décès de l'auteur (souvent 70 ans après, notamment en Suisse
  et dans l'UE ; à vérifier selon le pays) et préférer l'édition originale numérisée par une
  bibliothèque à un fichier commercial.
- WAPPπY est édité depuis le Burkina Faso, ses données sont hébergées en Europe (Supabase) et ses
  visiteurs viennent de partout : les règles doivent rester valables quel que soit le pays.
- Code de WAPPπY : licence libre (MIT proposée). Textes originaux de WAPPπY : CC BY-SA 4.0 proposée.

---

## 12. Découpage des PDF

**Script local** (`tools/ingest/`, Python dans un environnement virtuel, sans connexion) :
1. extraire le texte page par page ;
2. repérer la structure propre à chaque livre : chapitres numérotés (van Helsing), parties et
   paragraphes numérotés (Jung), « secrets » et recettes (Phaneg), sections et exercices
   « valide la section X » (cours d'assembleur), chapitres (Darknet Master) ;
3. proposer des extraits, une nature, des concepts, et **signaler** les passages à exclure
   (santé, recettes toxiques, annuaires illégaux) ;
4. écrire des brouillons JSON dans `private/drafts/` — jamais commités.

Eykem rédige ou corrige les résumés et valide dans l'admin : **rien n'est publié sans lui**.
Option : un petit modèle local (Ollama) peut proposer des brouillons de résumé ; sur le processeur
d'un portable sans carte graphique dédiée c'est lent, donc à lancer la nuit.

**Import dans l'admin** : même logique en plus simple, directement dans le navigateur avec pdf.js.

---

## 13. Déploiement

1. Dépôt `BARROKIGm7.github.io`, public, branche `main`.
2. GitHub → Settings → Pages : source « Deploy from a branch », `main`, dossier `/ (root)`.
3. Supabase → Authentication → URL Configuration : Site URL `https://barrokigm7.github.io`,
   Redirect URLs `https://barrokigm7.github.io/**` et `http://localhost:8080/**` pour les tests.
4. Le site est servi à l'adresse https://barrokigm7.github.io/ quelques minutes après le push.

---

## 14. Feuille de route

Plan de départ, gardé pour mémoire. L'ordre à suivre est celui de `PROMPTS.md`, l'état réel celui de
`ETAT-DU-PROJET.md`.

| Phase | Contenu | Quand |
|---|---|---|
| **MVP** | socle du site, logo, règles, inscription/connexion, écran des pilules, hub, admin utilisateurs + journal en direct, Dork Builder, mise en ligne | cette nuit |
| 2 | lecteur WAKE_UP (couches, révélations, superposition) | ensuite |
| 3 | admin contenus : sources, PDF privés, import pdf.js, éditeur de couches | |
| 4 | script local de découpage des PDF | |
| 5 | Labyrinthe : carte, indices, réponses, admin des énigmes | |
| 6 | La Machine complète : images, exposition, arsenal, labo mobile, menaces, darknet, outils, matériel, IA, pièges | |
| 7 | finitions : terminal caché et secrets, PWA hors ligne, accessibilité, emails (SMTP), audit sécurité, publication open source | |

---

## 15. Points encore ouverts

- Licence du code : MIT proposée. À confirmer.
- Durée de conservation du journal : 12 mois proposés. À confirmer.
- Fournisseur SMTP pour les emails (inscription, mot de passe oublié).
- Classement public des joueurs (oui / non).
- Admin : toujours sombre (proposé, car l'univers en fond est sombre), ou aussi un mode clair ? À trancher
  sur la maquette (étape 4a).
- Relecture des règles d'utilisation par une personne compétente en droit avant l'ouverture.

---

## 16. Ambiance : son, mouvement, énigme

### 16.1 Le moteur sonore
Le son est généré par la **Web Audio API**, sans bibliothèque ni fichier tiers
(`assets/js/ambiance.js`). La spatialisation utilise `PannerNode` en mode `HRTF` : au casque, un son
se place à gauche, à droite ou derrière. Un seul `AudioContext` par page, créé au premier geste de
l'utilisateur et seulement si le son est activé. Le gain général ne dépasse jamais 0,5 (curseur à
100 %) ; le volume par défaut est 40 %. Clés de stockage : `wappity-son` (`on` / `off`) et
`wappity-volume` (0 à 1). Si la Web Audio API manque ou échoue, le site reste muet, sans erreur.

**Les ondes célestes** (la nappe de fond), inspirées des vraies ondes radio de la magnétosphère
qu'on écoute avec un récepteur VLF :
- **nappe lente** : oscillateurs sur 55 Hz et ses quintes et octaves (jusqu'à 660 Hz, pour rester
  audible sur un haut-parleur de téléphone), désaccord et filtre modulés par des LFO très lents ;
- **souffle cosmique** : bruit filtré en bande dont la fréquence balaie lentement ;
- **réverbération longue** : `ConvolverNode` avec une réponse impulsionnelle générée de 5 s ;
- **sifflements** (« whistlers ») : de temps en temps (10 à 26 s), une onde qui glisse de l'aigu vers
  le grave, parfois suivie d'un écho plus étalé ;
- **chœurs** (« chorus ») : de temps en temps (16 à 34 s), une grappe de courts gazouillis montants ;
- la nappe et le souffle **tournent autour de l'auditeur** (un tour par minute environ).

**Carte des sons d'évènements**

| Évènement | Nom dans `ambiance.play()` | Son | Place |
|---|---|---|---|
| Voyage d'entrée | `voyage` | l'ouverture du portail (onde grave, souffle), puis une onde céleste qui monte pendant 5 s et retombe | autour |
| Tic du terminal (accueil, texte tapé de wake) | `tick` | bruit très bref filtré dans l'aigu | devant |
| Pilule rouge ciblée (survol, focus) | `pill-red` | note triangle douce | à gauche |
| Pilule bleue ciblée (survol, focus) | `pill-blue` | note triangle douce, plus aiguë | à droite |
| Confirmation de la rouge | `glitch` | rafale de carrés brefs + bruit | devant |
| Choix rouge | `red` | onde grave qui monte, longue | autour |
| Choix bleu | `blue` | carillon calme (partiels de cloche) | à droite |

### 16.2 La palette
Cybernétique, fluide, discrète.

| Moment | Son |
|---|---|
| WAKE_UP | nappe grave filtrée |
| Une couche se déchiffre | clics et glitchs |
| Frappe dans le terminal | tic de terminal |
| Pilules | la rouge à gauche, la bleue à droite |
| Superposition | un accord qui s'effondre sur une seule note au clic |
| Labyrinthe | un écho qui suit la position |
| Bonne réponse | arpège montant |
| Erreur | petit buzz désaccordé |
| Montée de niveau | scintillement |

### 16.3 Les règles du son
- **Coupé par défaut** ; bouton son et volume toujours visibles.
- Démarrage seulement **après un geste de l'utilisateur**.
- Volume bas ; pause quand l'onglet est caché.
- **Aucune information uniquement par le son** : chaque signal a son équivalent à l'écran.

### 16.4 Le mouvement
- Animer `transform` et `opacity` seulement, avec `requestAnimationFrame`.
- Pause quand l'onglet est caché.
- `prefers-reduced-motion` coupe la pluie, les glitchs et la parallaxe.

### 16.5 Le fond infini et les échos

**Modes du fond** (`setMode` dans `galaxy-core.js`, transition douce ; instantanée en mouvement
réduit). La page choisit le mode de départ par `<canvas id="galaxy" data-mode="…">`.

| Mode | Où | Caméra | Grille temporelle | Étoiles | Galaxie |
|---|---|---|---|---|---|
| `voyage` | auth, hub | vitesse normale | allumée | normales | proche |
| `neant` | wake (scène des pilules) | presque à l'arrêt (×0,04) | éteinte | rares, qui s'éloignent | lointaine |
| `plongee` | après le choix d'une pilule | fonce (×30), étoiles en traits | faible | nombreuses | proche |
| `portail` | départ du voyage d'entrée | accélère (×16) | faible | nombreuses | proche |
| `lumiere` | cœur du voyage d'entrée | vitesse de la lumière (×42) | allumée | traits lumineux | proche |

Le fond de toutes les pages de compte (`auth`, `onboarding`, `wake`, `hub`, `ma-page`) n'est jamais figé ni fini.
- **Un monde par visite** : graine tirée avec `crypto.getRandomValues`, générateur `mulberry32`.
  La caméra avance sans fin, avec une dérive lente (roulis, lacet, tangage). Tout objet dépassé
  renaît au loin avec de nouveaux paramètres : aucune boucle, aucune répétition.
- **L'univers vivant** : vaisseaux toutes les 3 à 8 s (traversée de 0,5 à 1,5 s, parfois en escadrille,
  6 au plus), et toutes les 15 à 40 s une galaxie, un trou noir, une nébuleuse ou une étoile filante,
  jamais deux au premier plan ; toutes les 1 à 3 min, un saut à la vitesse de la lumière de 1 à 2 s. Chaque
  sorte a sa propre suite de hasard : même graine, mêmes apparitions. Sur téléphone : apparitions 1,8 fois
  plus rares, sans nébuleuse. Images peintes une fois hors écran (`galaxy-sprites.js`).
- **Plans traversés** : des grilles dressées face à la caméra, tous les 20 à 28 unités, qu'on dépasse l'une
  après l'autre ; la grille temporelle a deux reflets plus lointains (parallaxe).
- **Couches de fond**, du plus loin au plus proche : une galaxie à bras en spirale logarithmique
  (2 à 4 bras) qui tourne et renaît ailleurs après quelques minutes, et des courants d'étoiles qui
  s'enroulent autour de l'axe du voyage ; des grilles en fil de fer (sphères, cubes en treillis,
  anneaux, plans) qui tournent et dérivent ; une grille temporelle infinie qui ondule et bat comme
  une horloge ; les échos.
- **Les échos** : mots et phrases venus de la base (`echos_flottants`, relue toutes les 3 minutes,
  au plus un appel par minute, réserve de 120). Petits (11 à 20 px), opacité 0,5 au plus, 10 à 16 à la fois
  sur ordinateur et 5 à 7 sur téléphone. Chacun apparaît en se décodant : les caractères de la pluie se
  stabilisent lettre par lettre en une seconde. S'éveiller, c'est décoder. Teinte selon la partie :
  WAKE_UP vert, personnage cyan, wappity blanc cassé. Dessinés sur des toiles, jamais en HTML. Si la
  base ne répond pas, nos mots de secours prennent le relais.
- **D'où viennent les phrases** : `python3 tools/extraire_echos.py`, sur l'ordinateur d'Eykem, lit les PDF
  du dossier (ignorés par git) et écrit `private/echos-generes.sql`, qui range toutes les phrases dans la
  base avec le statut `propose`. **Rien ne flotte sans la validation d'Eykem dans l'admin.** Relancer ne
  touche jamais un écho déjà en base : un refusé ou un modifié n'est pas reproposé (`texte_origine`).
  `private/echos-a-valider.md` est une simple copie de lecture.
- **Droits d'auteur** (le site est public), déclarés livre par livre dans `private/echos-sources.json` :
  texte libre (domaine public, licence qui le permet, écrit par Eykem) → citations exactes ; livre protégé →
  aucune phrase copiée, des idées réécrites pour WAPPπY, sans aucune suite de 5 mots du livre (vérifié par
  l'outil), avec la mention « inspiré de <titre>, <auteur> » ; côté personnage → titres de chapitres
  seulement ; théorie → rien, son Décodage s'écrit dans l'admin. La fiche liée d'un livre protégé contient
  le titre, l'auteur et une présentation écrite par Eykem, jamais le texte du livre. Une phrase
  de `private/echos-exclus.txt` n'est plus jamais proposée. La base refuse toute réponse d'énigme.
- **Subtil et lisible** : brume exponentielle, traits plus fins au loin, parallaxe à la souris
  (ordinateur seulement) ; formulaire en verre, contraste du pire pixel d'au moins 4,5:1, vérifié par
  `tests/contrast-e2e.test.mjs`. Le verre assombrit ce qui passe derrière lui (`--glass-filter`).
- **Léger** : canvas 2D sans bibliothèque ; densité de pixels plafonnée (1,5 ordinateur, 1 téléphone) ;
  environ 1 200 étoiles et 8 grilles sur ordinateur, 400 et 4 sur téléphone ; si une image prend plus
  de 20 ms en moyenne sur 2 s, on allège ; pause quand l'onglet est caché.
- **Accessible** : canvas `aria-hidden` ; bouton « Mettre le fond en pause » mémorisé ; avec
  `prefers-reduced-motion`, une seule image fixe avec une nébuleuse et une galaxie, échos immobiles, aucun brouillage.
- Code : `assets/js/galaxy-core.js` (logique pure, testée), `galaxy.js` (dessin), `echos.js`
  (réserve), `fond.js` (branchement). Le moteur de son de l'étape 3b s'appellera `ambiance.js`.

### 16.6 Les énigmes sonores
- Un secret caché, qu'on trouve à l'oreille ; des énigmes en Morse ou en tonalités.
- L'audio d'une énigme est un **fichier pré-enregistré**, jamais généré depuis la réponse en clair
  dans le code. Le nom du fichier et ses métadonnées ne révèlent pas la réponse.
- Chaque énigme sonore a une version visuelle (ex. signal lumineux ou tracé du son), pour rester
  jouable sans le son.

---

## 17. Tous les écrans

### 17.1 Les règles communes
- Téléphone, tablette, ordinateur, en portrait et en paysage, **dès 320 px** de large.
- Zones tactiles d'au moins **44 px**. Seule exception : un lien placé au milieu d'une phrase.
- **Aucune action réservée au survol** : toujours un équivalent au toucher et au clavier. Une couche
  qui se révèle au survol (§5.2) s'ouvre aussi d'un toucher.
- Écrans à encoche : marges avec `env(safe-area-inset-*)` et `viewport-fit=cover`.
- Texte lisible sans zoom ; le zoom de l'utilisateur n'est jamais bloqué.
- Le site reste **sombre** ; pour l'admin, à trancher sur la maquette (§15).

### 17.2 Son et mouvement sur mobile
- Pluie Matrix **allégée** : moins de colonnes et moins d'images par seconde.
- Sons lancés seulement **après un toucher** (voir §16.3).

### 17.3 L'admin sur téléphone
- Une **barre d'onglets en bas** remplace la barre latérale.
- Des **cartes** remplacent les tableaux.

### 17.4 Vérification
À chaque étape : 360 px, 768 px et 1280 px, en portrait et en paysage ; 320 px pour toute nouvelle
mise en page. Contrôler les débordements, la taille des zones tactiles et la lisibilité.
