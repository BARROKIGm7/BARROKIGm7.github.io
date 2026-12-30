# L'espace pirate — fiches des écrans

**Règle** : côté utilisateur pirate, l'affichage est **identique aux captures** d'Eykem : même structure,
même hiérarchie, mêmes emplacements. Seuls changent le style (WAPPπY : sombre, néon vert, verre) et
les contenus. Aucun logo, aucune marque, aucun nom, aucune icône, aucune image ni aucun texte de l'appli
d'origine. Les captures sont l'inspiration ; tout ce qu'Eykem a demandé **s'y ajoute** (recherche, carte
d'un butin, page des niveaux, Ma page…).

Avant chaque étape de l'espace pirate : relire ce fichier **et** les captures. À la fin : comparer chaque
écran côte à côte avec sa capture (demande 78).

**Décisions du 24 décembre 2026 (Eykem)**, qui passent avant le reste de ce fichier :
- un butin affiche une **cote de popularité** en points, jamais un prix ; là où les fiches ci-dessous disent
  « prix », « valeur » ou « acheté 0,02 ETH », lire « cote » jusqu'à la phase P6 (détail en partie 9) ;
- « Personnes à suivre » s'appelle **« Pirates à suivre »** ;
- le plan est en sept phases, P1 à P7 (partie 9). Maquette : `pirate-maquette.html`, en attente de validation.

> **Ajout du 24 décembre 2026** : ROOT et les niveaux sont reliés, et Certifié devient possible au niveau 10.
> En cas de différence avec le §9.5, docs/NIVEAUX.md l'emporte.

## 1. Les captures
43 images dans `private/inspiration/` (ignoré par git, **jamais commitées ni publiées**).
Référence courte : `27(4)` = le fichier dont le nom finit par `13.58.27 (4).jpeg`.

| Écran | Captures |
|---|---|
| Accueil, onglet Tout | 35(1), 35(2), 36, 36(1), 37(1), 37(2) |
| Accueil, onglet thématique (modèle pour WAPPπY et Épreuves) | 35 |
| Accueil, onglet collection (modèle de l'onglet Butins) | 34, 34(1), 37 |
| Équipage, haut de page avec en-tête complet | 33(2), 28, 28(1) |
| Équipage, en défilant | 27(2), 29, 29(1), 29(2), 29(3), 29(4), 30, 30(1), 30(2), 31, 31(1), 31(2), 32, 32(1), 32(2) |
| Équipage, carrousel de personnes | 33, 33(1), début visible sur 33(2) |
| Explorer, haut de page avec filtres | 27(4) |
| Explorer, en défilant | 24, 25(2), 25(3), 26, 26(1), 26(2), 27, 27(1), 27(3) |
| Sélecteur (fenêtre) | 25, 25(1), 28(2) |

**Sans capture** : Coffre, profil d'un membre, Ma page, page des niveaux, résultats de recherche,
notifications, cadeau, onglets Collections et Pirates d'Explorer, page d'un butin. Leurs fiches ci-dessous viennent des demandes d'Eykem
et des mêmes composants ; à compléter si Eykem envoie d'autres captures.

## 2. Règles communes

**Nos noms et nos icônes** : même emplacement que dans les captures, nos propres mots, nos propres icônes.

| Emplacement | Nom WAPPπY | Icône |
|---|---|---|
| Barre du bas, 1 | **Accueil** | le π |
| Barre du bas, 2 | **Équipage** (le fil d'activité) | drapeau pirate |
| Barre du bas, 3 | **Explorer** | boussole à tête de mort ou longue-vue |
| Barre du bas, 4 | **Coffre** (le portefeuille) | coffre au trésor |
| Bouton rond | **Recherche** | loupe, ou longue-vue si Explorer prend la boussole |
| Onglet des créations officielles | **WAPPπY** | — |
| Onglet du fil général | **Pour toi** | — |
| Onglet des membres suivis | **Mon équipage** | — |
| Onglet de la liste des membres | **Pirates** | — |
| Onglet des NFT | **Butins** | — |

- Icônes dessinées pour WAPPπY, en SVG dans `assets/`, même trait et même grille ; chacune a un nom pour
  les lecteurs d'écran, et le texte reste visible sous celles de la barre du bas.
- Une seule icône par sens : la longue-vue ne sert pas à la fois à Explorer et à la Recherche.
- « Butin » est le mot de l'interface ; le « ? » explique une fois qu'il s'agit d'un NFT.
- Chaque collection porte le **label de son créateur** (son pseudo, par exemple `transvaaless`) avec son
  badge. Le label suit le compte : il ne se tape pas à la main, donc ne s'usurpe pas.

**Hiérarchie**
- Nom en gras clair, détail en gris, chiffres en chasse fixe alignés à droite, variation petite sous le prix.
- Vert ▲ = hausse, rouge ▼ = baisse par rapport à la valeur précédente de la période, gris = stable.
  Jamais la couleur seule : flèche **et** signe (`▲ +2,6 %`, `▼ −1,4 %`, `= 0 %`).
- Cartes sur fond très sombre, coins arrondis de 14 à 16 px, espacement généreux ; un filet fin sépare
  les cartes du fil.
- Nom trop long : coupé par « … », le symbole, le badge et le prix restent visibles ; nom complet lu par
  les lecteurs d'écran.

**Nombres**
- Abrégés en français : `1,12 Md`, `81,5 M`, `991,1 k`. Virgule décimale, espace avant l'unité et le `%`.
- Petits nombres en notation compacte : `0,0₄5047` = quatre zéros après la virgule, puis 5047
  (0,00005047). Valeur complète pour les lecteurs d'écran et dans le détail.
- Temps relatif : « à l'instant », « il y a 10 min », « il y a 2 h ».

**En-tête et onglets**
- En-tête complet en haut de page : avatar rond à gauche, icônes dans une pilule de verre à droite.
  En défilant, il se replie ; les onglets restent collés en haut (Accueil garde l'avatar et le solde en
  petit : 34, 35 ; Équipage et Explorer ne gardent que les onglets : 27(2), 24).
- Onglets texte, l'actif en blanc et souligné, les autres en gris ; la rangée défile si elle dépasse.
- Sections : titre en gras suivi d'un chevron « › » qui ouvre la liste complète.
- Carrousels : la carte suivante dépasse à droite pour montrer qu'on peut défiler ; toujours un
  équivalent au clavier et le lien vers la liste complète.

**Tous les écrans du projet** : chargement, succès, erreur ; écran vide avec une action proposée ; zones
tactiles de 44 px ; `safe-area` ; mouvement réduit ; dès 320 px. Les captures sont en format téléphone :
sur tablette et ordinateur, même ordre et mêmes composants, sur une largeur de lecture limitée.

## 3. Les écrans

### 3.1 Barre du bas (tous les écrans de l'espace)
- Pilule flottante en verre, quatre onglets, icône au-dessus du texte : **Accueil, Équipage,
  Explorer, Coffre**. Séparé à droite : un bouton rond **Recherche** (noms et icônes : partie 2).
- Onglet actif : surface plus sombre en forme de pilule et icône pleine (les autres en contour),
  `aria-current="page"`.
- Le contenu passe dessous, flouté ; marge basse suffisante pour que rien ne reste caché.
- Cachée quand le Sélecteur est ouvert.

### 3.2 Accueil
De haut en bas :
1. Avatar rond ; à droite, pilule avec les icônes **cadeau** (récompenses de missions) et **cloche**
   (notifications).
2. « Ton coffre », le solde en gros en chasse fixe (partie entière claire, décimales grises) ; à
   droite, le bouton d'action principal, plein, en néon. Sans portefeuille relié : « Relier un portefeuille ».
3. À la place de la bannière publicitaire, même emplacement et même format (texte à gauche, visuel à
   droite, croix pour masquer) : la carte du Guide, **« Ton prochain pas »**.
4. Onglets avec icône : **Tout / WAPPπY / Butins / Épreuves**.
5. **Tendances ›** : mini-cartes (icône ronde, nom et badge, puis valeur et variation sur une ligne), sur
   trois rangées qui défilent ensemble ; deux colonnes à l'écran, la seconde dépasse.
6. **Échanges de ton équipage ›** : cartes horizontales (avatar, nom, valeur) ; filet ; petits avatars
   superposés, « pseudo a échangé » et « à l'instant » à droite (35).
7. **Personnes à suivre ›** : rangée d'avatars ronds avec leur pseudo (3.5, forme A).
8. **Meilleurs butins ›** : même modèle de mini-cartes que Tendances.

L'onglet WAPPπY reprend les sections de 35 avec les créations officielles. L'onglet Butins reprend
l'écran Collection (3.6). L'onglet Épreuves reprend les sections de 35 avec les
énigmes et missions (nom, niveau, XP, réussites), sans jamais montrer une réponse.

### 3.3 Explorer
- En-tête : avatar ; à droite, une pilule avec la **période** (1 j, 7 j, 30 j) et l'icône **filtre**.
- Onglets **Butins / Collections / Pirates**.
- Filtres en pastilles qui défilent, icône et texte : **Tendances**, tranche de prix (« Moins de … »),
  **Certifiés**. Pastille active pleine, `aria-pressed`.
- Chaque ligne : avatar rond à gauche (petite pastille du réseau en bas à droite si utile) ; nom en gras,
  symbole en gris, badge ; dessous, la valeur totale en gris ; à droite, le prix en chasse fixe et,
  dessous, la variation en % avec ▲ ou ▼.
- Toute la ligne est cliquable ; liste chargée par pages.
- Collections : le nom, puis le label du créateur et son badge.
- Pirates : même ligne (avatar, pseudo, badge, niveau ; à droite, le nombre d'abonnés), volontaires
  seulement.

### 3.4 Équipage (le fil d'activité)
- En-tête : avatar ; à droite, une pilule avec trois icônes : **activité** (la mienne), **filtre** et **« ? »**
  (à la place de l'icône « i » des captures).
- Onglets **Pour toi / Mon équipage / WAPPπY / Butins / Épreuves / Pirates**.
- Bandeau collé sous les onglets quand il y a du neuf : flèche ↑, trois petits avatars, « 10 nouveaux ». Le
  fil ne bouge jamais tout seul : on appuie pour les afficher.
- **Carte d'activité** :
  1. avatar avec pastille en bas à droite (origine de l'activité) ; « **Pseudo** et N autres · il y a
     10 min » ; menu « ··· » à droite (masquer, ne plus suivre, signaler) ;
  2. ligne d'action : « a acheté 0,02 ETH de [pastille du butin] », « a vendu … », « a échangé … »,
     « a résolu [épreuve] » (verbe au pluriel si « et N autres ») ;
  3. encart arrondi : icône, nom, sous-nom ; à droite « Détention » et la valeur, avec le gain ou la
     perte entre parenthèses si connu (29(2)) ; sans détention, le côté droit reste vide ;
  4. texte de 2 ou 3 lignes (variation sur 24 h, détenteurs, description) et « Lire la suite » ;
  5. pied : cœur et compteur, vues et compteur ; un compteur à zéro n'est pas affiché.
- **Variante galerie** (butins) : la ligne d'action donne le nom de la collection, le badge et la variation ;
  l'encart est remplacé par une rangée horizontale d'images carrées arrondies.
- **Variante image seule** : une image en hauteur sous la ligne d'action ; pour un butin publié (carte 3.11) ou une
  épreuve résolue. Jamais pour un pack ni un multiplicateur de gain.
- Entre deux cartes, de temps en temps : les cartes Personnes à suivre (3.5, forme B).
- N'apparaissent que les activités des membres volontaires. Un achat ou une vente n'y entre que si le
  membre l'a accepté.

### 3.5 Personnes à suivre (deux formes)
**Forme A — Accueil : rangée d'avatars** (35(1), 35(2), 36, 36(1), 37(1), 37(2))
- Titre avec chevron « › », qui ouvre la liste Pirates.
- Rangée qui défile : avatar rond (pastille en bas à droite si utile), pseudo et badge centrés dessous.
  Toucher un avatar ouvre le profil, où se trouve « Suivre ».
- Choix d'Eykem : dans ces captures, avatar et pseudo sont posés sur une carte, avec le nombre d'abonnés
  et un bouton en partie cachés par la barre du bas ; on ne garde que l'avatar et le pseudo.

**Forme B — Équipage (le fil) : cartes avec « Suivre »** (33, 33(1), début sur 33(2))
- Titre et lien **« Tout voir »** à droite.
- Carrousel de cartes : avatar rond centré, croix pour masquer en haut à droite, pseudo et badge,
  « 1 201 abonnés », bouton **« Suivre »** (devient « Suivi »).

Dans les deux formes, seuls les membres volontaires apparaissent (voir demande 71).

### 3.6 Collection
- **Catégories ›** : grandes vignettes en largeur, éventail d'images, nom dessous.
- **Derniers ajouts ›** : carte horizontale (vignette, nom, collection, pastilles rareté et prix) ; filet ; petit
  avatar et pseudo du créateur à gauche, « il y a 25 min » à droite.
- **Meilleures ventes ›** : cartes verticales (image, pastille en haut à droite, nom, détail coupé, prix en gras,
  « Est. … » en gris dessous).
- **Objets populaires ›** : cartes verticales, image puis nom.
- La section « Packs » des captures n'est pas reprise.
- Estimation : seulement si sa méthode est expliquée par le « ? » ; sinon, pas d'estimation.

### 3.7 Sélecteur (fenêtre)
- Plein écran sur téléphone, `<dialog>` : titre centré et ✕ rond à droite ; champ de recherche ; filtres en
  pastilles (« Tout », puis pastilles rondes avec icône seule, chacune avec un nom accessible) qui défilent.
- Liste **« Populaires »** : avatar avec pastille ; nom et badge, symbole dessous ; à droite, la valeur
  totale et la variation dessous.
- Échap ferme, le focus est piégé puis rendu au bouton d'origine.

### 3.8 Coffre (sans capture)
- Même en-tête et même solde que l'Accueil ; état du portefeuille relié (adresse abrégée, réseau) ; butins
  détenus, butins créés, activité, avec les lignes d'Explorer. Accès à Ma page (3.13).
- Mention permanente : le site ne détient jamais l'argent et ne demande **jamais** la phrase secrète.
- Réseau de test : bandeau « Réseau de test, aucune valeur réelle ».

### 3.9 Profil d'un membre (sans capture)
- Avatar du personnage, pseudo, badge, bio, niveau et titre ; abonnés ; bouton « Suivre » ; butins créés et
  détenus, collections ; lien Discord seulement s'il le souhaite.
- Jamais l'email. L'adresse du portefeuille n'est montrée que si le membre l'accepte : elle révèle tout son
  historique public.

### 3.10 Recherche (sans capture, demande 80)
- **Ouvrir** : bouton rond sur tous les écrans de l'espace ; aussi avec `/` (sauf si on écrit déjà dans un
  champ) ou Ctrl+K (⌘K sur Mac). Même présentation que le Sélecteur (3.7).
- **Résultats instantanés dès 2 caractères**, tolérants aux fautes de frappe et aux accents, groupés dans
  cet ordre : **Pirates** (volontaires seulement), **Butins**, **Collections**, **Épreuves** visibles, **fragments
  WAKE_UP** visibles, **outils de La Machine**. Même affichage que les listes : avatar, pseudo, badge,
  valeur, variation. « Tout voir » par groupe.
- **Sans saisie** : recherches récentes (gardées sur l'appareil seulement, effaçables), tendances, conseil du
  Guide. **Aucun résultat** : le Guide propose une autre piste. Jamais un écran vide.
- **Clavier et lecteurs d'écran** : flèches pour parcourir, Entrée pour ouvrir, Échap pour fermer ; le nombre
  de résultats est annoncé.
- **Côté navigateur** : court délai entre deux frappes, et une réponse en retard n'écrase jamais une plus
  récente. Les outils de La Machine sont cherchés dans les fichiers de `data/`, sans appel à la base.
- **Côté base** : une seule fonction, qui applique **les mêmes règles de visibilité** que le reste (statut,
  pilule, niveau, volontariat). Recherche plein texte en français sans accents (`unaccent`), plus
  `pg_trgm` pour les fautes de frappe ; au plus **20 résultats par groupe** ; jamais d'email ; nombre
  d'appels limité par compte.
- Un contenu caché ne se devine pas : ni titre, ni extrait, ni compteur (« 3 résultats verrouillés »). Un
  fragment n'est trouvé que par les couches que le membre peut lire ; une réponse d'énigme, jamais.
- Ce qui est tapé n'est ni journalisé ni gardé par WAPPπY.

### 3.11 La carte d'un butin (demande 81)
Partout où un butin apparaît en carte, dans cet ordre :
1. l'**image en grand**, puis le **nom** ;
2. le **créateur** : avatar, pseudo, badge ;
3. l'**identifiant court** : `#` et les 6 premiers caractères de l'empreinte SHA-256, par exemple `#A3F9C2` ;
4. le **détenteur** actuel, s'il est différent du créateur ;
5. le **prix** et la variation, ▲ vert ou ▼ rouge ;
6. le lien **« Vérifier »** : l'historique dans le registre chaîné (publication, validation, ventes), avec
   l'empreinte complète.
- Dans les lignes et mini-cartes, trop petites : image, nom, créateur, prix et variation ; le reste est sur
  la page du butin, qui reprend la carte en entier, avec la description.
- L'identifiant court sert à reconnaître, pas à prouver : deux butins peuvent avoir le même. Les liens et
  les vérifications utilisent toujours l'empreinte complète.
- L'identité affichée vient du registre et du compte, jamais d'un texte saisi avec le butin.

### 3.12 La page des niveaux (demande 82)
- Tous les niveaux, de 0 à 12 (demande 101 ; 0 à 5 tant qu'elle n'est pas faite), lus dans la table `levels`.
- Pour chacun : titre, XP nécessaire, étape correspondante de ROOT, et ce qu'il débloque :
  couches WAKE_UP, épreuves, profils de pirate, création de butins au niveau 7.
- Ta position mise en valeur (`aria-current="step"`) et ta barre de progression vers le niveau suivant,
  avec les chiffres écrits.
- Le Guide explique comment gagner de l'XP : connexion du jour, extraits lus, outils découverts, énigmes,
  jetons. L'XP ne s'achète pas.
- Accès depuis le hub, Ma page et tout message « niveau requis ».

### 3.13 Ma page (réglages du membre, demande 83)
Accès depuis l'avatar ou le Coffre.
- **Personnage** : en changer ; plus tard, image personnalisée (règles en partie 4).
- **Pseudo** : unique, mêmes règles qu'à l'inscription (3 à 24 caractères, `username_available`).
- **Bio** : 160 caractères au plus, texte simple, avec un compteur ; limite vérifiée aussi par la base.
- **Lien Discord** : facultatif, vide par défaut.
- **Visibilité** : apparaître ou non dans Pirates et dans le fil, deux choix séparés, **coupés par défaut**.
  Les couper retire aussitôt le membre des listes, du fil et de la recherche.
- **Mes badges** : ceux obtenus, et comment obtenir les autres.
- **Mes butins** : créés et détenus.
- **Mes collections** : les espaces de créateur (couverture, description, butins).
- **« Créer un butin »** : visible dès le début. Sous le niveau 7, il est grisé mais reste atteignable au
  clavier (`aria-disabled`) ; le Guide explique le chemin restant. **La vérification est faite par la base.**
- **« Supprimer mon compte »** : explique avant de confirmer ce qui est effacé (compte, profil, bio, avatar,
  progression, journal, abonnements) et ce qui ne peut pas l'être : un NFT publié sur la chaîne et ses
  ventes restent publics. Confirmation en tapant son pseudo ; suppression faite côté serveur.

## 4. Identité d'un membre
Partout où un membre apparaît, dans cet ordre : **avatar du personnage, pseudo, badge**.

| Badge | Sens | Qui le donne |
|---|---|---|
| **Vérifié** | compte confirmé (email, Discord ou portefeuille) et règles acceptées | calculé par la base |
| **Certifié** | membre de confiance, par exemple un créateur de niveau 7 | accordé et retirable par l'admin |

- Les badges se distinguent par leur **forme**, pas seulement par la couleur, et ont un texte pour les
  lecteurs d'écran. Un seul est affiché : Certifié passe devant Vérifié.
- Ils viennent de la base ; aucun ne peut être écrit depuis le navigateur. Vérifié ne veut pas dire
  « identité contrôlée » : le « ? » le dit.
- Plus tard : avatar personnalisé envoyé par le membre, recompressé, métadonnées effacées, taille
  limitée, validé par l'admin avant d'être visible.

## 5. Ce qu'on ne reprend pas
Packs à ouvrir, effet de levier (Perps), tokens mèmes, achats copiés sur les autres. Donc pas d'onglets
correspondants, ni de multiplicateurs (« 7,5x », « 10x »).

## 6. Guidage
Chaque écran suit la règle « Guidage » de CLAUDE.md : Guide, visite de première entrée, bouton « ? », aucun
écran vide sans action, explication avant chaque étape sensible (portefeuille, publication, argent réel).

## 7. Les autres côtés
L'espace pirate n'est qu'un côté. La Machine garde ses galaxies, dont l'OSINT et les menaces (malware),
toujours en **défense** : comprendre, détecter, se protéger, jamais attaquer. WAKE_UP et le Labyrinthe
gardent leur propre présentation.

## 8. À trancher ou à savoir avant de coder
- **Badge Vérifié par email** : tant que « Confirm email » est désactivé dans Supabase, tous les emails
  passent pour confirmés sans l'être. D'ici sa réactivation (étape 12), l'email seul ne doit pas donner le
  badge.
- **Réseau de test** : Sepolia est celui d'Ethereum, Base a « Base Sepolia », Polygon a « Amoy ». Choisir
  Base ou Polygon fixe donc le réseau de test (à revérifier dans leur documentation officielle).
- **Jetons et butins** : la décision « jetons de jeu, sans valeur et sans cryptomonnaie » reste vraie. Les
  jetons ne s'achètent pas, ne se vendent pas et ne s'échangent jamais contre un NFT.
- **Effet sur les règles** : portefeuille et argent réel demandent de compléter POLICY.md, regles.html,
  confidentialite.html et la CSP (accès au réseau Ethereum) avant tout essai ouvert aux membres.
- **Monnaie affichée** (ETH, euro ou les deux) et source du taux, sans API payante : à décider.
- **Règles de prix** des NFT : à définir (demande 76).
- **Créateur non volontaire** : la carte d'un butin montre toujours son créateur. Publier rend donc pseudo,
  avatar et badge publics, même pour un membre absent de Pirates : le dire et le faire accepter avant la
  publication. Même question pour le détenteur ; proposé : « un pirate discret » s'il n'est pas volontaire.
- **Suppression du compte et registre** : le registre est chaîné, effacer une ligne le casserait. Il ne doit
  donc contenir qu'un identifiant de compte, jamais le pseudo ni l'email ; après suppression, la carte
  affiche « compte supprimé ». À faire relire par le juriste.
- **Changement de pseudo** : proposé, un délai entre deux changements et l'ancien pseudo réservé un
  temps, pour qu'un autre ne se fasse pas passer pour un créateur.
- **Lien Discord** : préciser s'il s'agit d'un pseudo ou d'une adresse ; une adresse doit être limitée au
  domaine de Discord.
- **Icônes** : Explorer en boussole et Recherche en longue-vue, ou Explorer en longue-vue et Recherche en
  loupe.
- **Avis d'un juriste** : obligatoire avant le réseau principal (demande 76).

## 9. Le plan en sept phases (24 décembre 2026)
Rien n'est construit avant « Je valide la maquette pirate ». Ordre fixé par l'Ajout 4 : **P1**, puis **données des membres
et accord** (§10.2 et §10.3), puis **butins** (P4, avancé). **[À VALIDER]** = règle proposée, pas encore décidée.

| Phase | Contenu | Dépend de |
|---|---|---|
| **P1** | liste Pirates, page publique, « Signaler la photo », recherche Ctrl+K et « / » | **codé et testé en local** ; attend `0013_sessions.sql` et `0014_pirates.sql` |
| **P2** | amis, abonnements, en ligne, discussion, avertissements, connexions dans l'observatoire | P1, nouvelle version des règles |
| **P3** | instants de 24 h ; quiz facultatifs et correspondances (§11) | P2 |
| **P4** | registre des butins, validation par l'admin, cote de popularité | P1 et données des membres ; « droit de créer » pendant le test, niveau 7 ensuite |
| **P5** | missions tirées des sources validées | étapes 7 à 10 |
| **P6** | portefeuille et NFT, sur réseau de test seulement | P4 |
| **P7** | argent réel | avis écrit d'un juriste **et** validation d'Eykem |

### 9.1 Butins et registre (P4)
- Un membre de **niveau 7** dépose une image. La **base** vérifie le niveau, calcule le SHA-256, refuse un doublon
  exact et donne l'identifiant. L'admin valide ou refuse (droits sur l'image, contenu), avec un motif.
- Le registre est lisible par tous : créations et transferts. Chaque entrée contient l'empreinte de la précédente ;
  chacun peut recalculer la chaîne dans son navigateur. On voit le créateur et le détenteur.
- **Remplacé par §10.1** pour les empreintes, le doublon visuel et le droit de créer pendant le test.
- **Limite 1, l'empreinte** : une fonction SQL ne lit pas un fichier de Storage. L'image passera donc par une fonction
  qui reçoit ses octets et les hache elle-même. Une empreinte calculée par le navigateur ne prouve rien.
- **Limite 2, le doublon** : une image recadrée ou réenregistrée a une autre empreinte. Il faut aussi une comparaison
  visuelle, qui prévient l'admin sans décider.
- **Limite 3, « pas même l'admin »** : aucun compte du site, admin compris, ne pourra modifier une entrée. Mais le
  propriétaire du projet Supabase garde un accès SQL total. Pour que toute réécriture **se voie**, la dernière
  empreinte sera publiée hors de la base (dépôt public, puis réseau de test en P6).
- L'identifiant court reste celui de 3.11 (`#` et 6 caractères de l'empreinte), affiché à côté du pseudo du créateur.

### 9.2 Cote de popularité (P4)
- Visites uniques réelles : un membre compte une fois par jour et par butin. Aucun hasard, aucun réglage à la main.
- Formule **[À VALIDER]** : total des visites uniques des 30 derniers jours ; ▲ ou ▼ compare à la même mesure il y a
  1, 7 ou 30 jours.
- Écartés **[À VALIDER]** : comptes de moins de 7 jours, visites du créateur et du détenteur, rythmes trop réguliers.
- Affichée en points, avec « ni prix, ni placement ». Qui a visité n'est jamais montré.
- Un futur prix de vente ne sera fixé que par le vendeur et l'acheteur.

### 9.3 Missions (P5)
- Questions rédigées pour WAPPπY à partir de sources et de PDF **validés**, relues par l'admin. Une théorie est posée
  avec son Décodage. Pas de page de livre copiée.
- Réponses hachées et XP donnée par la base, une seule fois, comme les énigmes.

### 9.4 Social (P2, P3)
- **Amis** : demande acceptée des deux côtés. **Suivre** reste à sens unique et n'ouvre pas la discussion.
- **En ligne** : entre amis seulement, désactivable. Le couper cache aussi les autres **[À VALIDER]**.
- **Discussion** : bloquer et signaler sur chaque message. Les messages ne sont pas chiffrés de bout en bout, et le
  site le dit. L'admin ne lit que les messages signalés. Conservation de 12 mois **[À VALIDER]**.
- **Instants** : effacés après 24 h ; un instant signalé est gardé jusqu'à la décision **[À VALIDER]**.
- **Distance** : même ville, même pays, loin. Coupée par défaut, visible seulement si les deux l'activent, jamais de GPS.
  Ville et pays choisis par le membre dans une liste, rien n'est déduit de l'appareil **[À VALIDER]**.

### 9.5 Règles du pirate et discipline (P2)
- Code de conduite : POLICY.md §2, §3, §4 et §10.
- Sanctions : avertissement, suspension avec motif, suppression ; contestation par le contact des règles. La suspension
  avec motif existe (0012) ; l'avertissement est à créer.
- **[À VALIDER]** : un avertissement compte 90 jours ; 30 jours pour contester ; réponse sous 14 jours.
- « Certifié » devient possible au niveau 10 ; « Vérifié » se demande et n'est exigé pour aucun niveau (NIVEAUX.md).
- **[À VALIDER]** : au niveau 6, brouillons de butins sans publication.
- L'observatoire montre signalements, alertes, butins à valider, connexions et décisions. Rien n'est automatique.

### 9.6 Connexions dans l'observatoire (P2)
- Type d'appareil, système et navigateur : lus dans le navigateur, donc falsifiables. Jamais la version exacte ni une
  empreinte d'appareil.
- Pays : déduit par la base à la connexion ; l'adresse IP n'est écrite dans aucune table de WAPPπY (Supabase, lui, la garde : §10.2). La base sait lire les en-têtes d'une
  requête (documentation Supabase, « Securing your API »). **Non vérifié** : que l'en-tête du pays arrive jusqu'à elle.
  À essayer sur le projet avant de coder ; sinon, « inconnu ».
- Un VPN fausse le pays : il aide la sécurité, mais ne suffit pas à dire où une vente est permise (P7, juriste).
- Gardé 12 mois, comme les connexions du journal. Avant de commencer : POLICY.md, regles.html et confidentialite.html
  mis à jour, avec une nouvelle version acceptée par tous.

### 9.7 À trancher par Eykem pour P1
- **La pilule dans Pirates** : les règles acceptées citent pseudo, badge, niveau, personnage, bio, « À propos » et photo,
  mais **pas la pilule**. La montrer demande de compléter les règles, avec une nouvelle version à accepter.
- **Deux barres en bas du téléphone** : proposé, la barre pirate remplace celle du site dans cet espace, et le menu de
  l'avatar mène au Hub, à Ma page, aux Galaxies et aux Règles.
- **Icônes** : proposé, Explorer en boussole et Recherche en longue-vue.

## 10. Ajout 4 : butins, données des membres, accord (plan et maquette)
Écrans de la maquette : `#publier`, `#mes-butins`, `#butin`, `#accord`, `#mes-donnees`, et les onglets Connexions, Droits, Pays et
En ligne de `#observatoire`. **POLICY.md, regles.html et confidentialite.html** n'ont reçu que la correction sur l'adresse IP : ils décrivent
ce que le site fait aujourd'hui, et leur version doit changer en même temps que la base. Le texte prêt est en §10.3.

### 10.1 Butins (P4, avancé)
- **Droit de créer** : donné par l'admin pendant le test, avec motif et journal. Le niveau 7 prendra le relais.
- **Image** : PNG, JPEG ou WebP, 512 px au moins, réencodée en WebP dans le navigateur. Bucket privé `butins`, WebP
  seulement, 5 Mo au plus, liens signés. Un navigateur qui ne sait pas créer de WebP reçoit un message clair.
- **Empreintes du fichier stocké** : SHA-256 et empreinte visuelle de 64 bits (9 × 8 zones, chaque bit compare deux
  voisines). La base refuse un SHA-256 connu, et une empreinte visuelle trop proche.
- **Seuil : 10 bits différents ou moins, sur 64** **[À VALIDER]**. L'empreinte fait bien 64 bits, soit environ 1,8 × 10¹⁹
  valeurs ; 10 est le nombre de bits qui peuvent changer. Une copie recompressée ou un peu retouchée change quelques bits ;
  deux empreintes tirées au hasard diffèrent de 32 bits en moyenne et n'ont qu'environ une chance sur cent millions d'être à
  10 ou moins. Les vraies images ne sont pas du hasard : le seuil sera mesuré sur de vrais butins avant P4.
- **Ce que l'empreinte visuelle rate** : une image retournée, tournée ou très recadrée. Elle peut aussi confondre deux dessins
  très simples. La validation humaine reste donc nécessaire.
- **À la validation**, le navigateur de l'admin recalcule tout. SHA-256 : égalité stricte. Empreinte visuelle : **2 bits
  d'écart tolérés** **[À VALIDER]**, car deux navigateurs peuvent décoder une image avec une infime différence.
- **Registre** : ajout seulement, avec un déclencheur contre toute modification ou suppression. Aujourd'hui création et validation ;
  transfert et publication prévus. Hébergé par nous, **pas décentralisé** : voir [CHAINE-BUTINS.md](CHAINE-BUTINS.md).
- **Suppression d'un compte** : le registre ne pouvant pas changer, il ne doit contenir qu'un **numéro tiré au hasard**.
  Le lien entre ce numéro et le compte est dans une autre table, effacée avec le compte.
- **Cote** : calculée une fois par jour ; un membre compte une fois par jour ; ni le créateur, ni l'admin, ni les comptes de
  moins de 7 jours. La base garde qui a visité seulement le temps du calcul, puis le total.

### 10.2 Connexions et pays (P2)
- Enregistré : compte, date, type d'appareil, système, navigateur, langue, fuseau, pays, et le site d'origine à la première
  arrivée (gardé dans l'onglet jusqu'à l'accord, puis envoyé). Effacé après 12 mois.
- **Le pays : essayé sur la vraie base le 25/12/2026**, avec le compte de test et une fonction temporaire. `cf-ipcountry` arrive
  jusqu'à la base, et une fausse valeur envoyée par le navigateur est **remplacée** par la vraie : on s'en sert. Une fausse adresse
  dans `x-forwarded-for` **passe**, en première place : on ne la lit jamais. Un VPN change le pays.
- **Base** : `0015_connexions.sql`. Rien n'est enregistré avant l'accord sur une version des règles plus récente que le 23/12.
  La nouvelle version et les textes viendront ensuite, dans une migration à lancer au moment où le site est publié.
- **Adresse IP : ce qui est vraiment gardé** (documentation Supabase, lue le 25/12)

| Où | Contient l'IP ? | Combien de temps |
|---|---|---|
| Tables de WAPPπY | non | — |
| `auth.sessions`, **dans notre base**, gérée par Supabase | oui, colonne `ip` | jusqu'à la déconnexion. **Sans limite** sinon : limiter la durée d'une session demande l'offre Pro |
| `auth.audit_log_entries`, si l'option est active | pour certaines actions seulement (double authentification, liaison d'un compte, codes de secours) ; vide pour la plupart des connexions | durée non documentée : à lire dans notre base |
| Journaux Supabase, hors de la base | oui, possible | dépend de l'offre : **à lire dans le tableau de bord** |

  On ne peut donc pas écrire « notre base n'enregistre jamais votre adresse IP » : `auth` en fait partie. POLICY.md,
  regles.html et confidentialite.html sont corrigés. La phrase sur le pays s'ajoutera en P2 : rien ne le déduit aujourd'hui.
- **À lire par Eykem** (SQL Editor, lecture seule, aucun nom ni IP affichés) :

```sql
select 'sessions' as quoi, count(*) as lignes, count(ip) as avec_ip, min(created_at) as plus_ancienne from auth.sessions
union all
select 'journal', count(*), count(nullif(ip_address, '')), min(created_at) from auth.audit_log_entries;
```

  Puis Authentication → Audit Logs : l'option « Write audit logs to the database » est-elle active ?
- **Purge possible, proposée et non lancée** : (1) couper cette option, Supabase garde alors son journal hors de la base ;
  (2) effacer du journal en base ce qui a plus de 90 jours ; (3) effacer les vieilles sessions :
  **décidé**, voir §13 et `0013_sessions.sql`. Les points 1 et 2 restent à décider par Eykem.
- **Restrictions par pays** : l'admin autorise ou bloque une fonction, avec un motif lu par le membre. Le pays « inconnu » a
  ses propres réglages. Chaque décision et chaque consultation sont journalisées, avec double authentification.

### 10.3 Le nouvel accord (P2)
Rien de nouveau n'est collecté avant l'accord. Nouvelle version des règles, proposée à la connexion suivante. Texte prêt pour
POLICY.md et confidentialite.html :

| Donnée | Pourquoi | Combien de temps | Qui la voit |
|---|---|---|---|
| Date et heure de connexion | sécurité de ton compte | 12 mois | toi, l'admin |
| Type d'appareil, système, navigateur | repérer une connexion qui n'est pas la tienne | 12 mois | toi, l'admin |
| Langue et fuseau horaire | repérer une connexion inhabituelle | 12 mois | toi, l'admin |
| Pays (indicatif, un VPN le change) | appliquer les règles de ton pays | 12 mois | toi, l'admin |
| Site d'où tu viens, à ta première arrivée | savoir comment WAPPπY est trouvé | 12 mois | toi, l'admin |
| Ville approximative, si tu l'actives | proximité entre amis | jusqu'à ce que tu la coupes | toi ; tes amis voient « même ville » |

> **Adresse IP, texte de P2** : « WAPPπY n'écrit ton adresse IP dans aucune de ses tables. Elle sert seulement, au moment de la
> connexion, à déduire ton pays. Supabase, notre service d'authentification, la garde de son côté avec ta session et dans son
> journal, pour la sécurité de ton compte. »

**Droit applicable, à vérifier par un juriste** : au Burkina Faso, loi n° 037-2026/ALP, promulguée le 22 septembre 2026, qui
abroge la loi n° 001-2021/AN ; autorité : ARCOD. Pour les membres en Europe : RGPD. POLICY.md §3 cite encore la CIL. Trois
réserves : ces numéros viennent de la presse et de sites spécialisés, pas du Journal officiel ; selon l'un d'eux, la CIL reste
compétente jusqu'à l'installation de l'ARCOD ; un délai de mise en conformité de six mois est mentionné.

« Mes données » : ses connexions, téléchargement, demande de suppression.

### 10.4 En ligne et proximité
L'admin voit « en ligne », « vu il y a… » et le pays, jamais la distance entre deux membres. Côté membres : avec les amis (P2),
et un mode invisible. Proximité : les deux l'activent, « même ville », « même pays » ou « loin ».

### 10.5 Certification et paiement (plan)
Bouton « Demander la certification » : l'admin répond avec un motif visible. Des paiements seulement en P7. Un paiement pourra
aider à vérifier une identité, **jamais** acheter un niveau, de l'XP ou un badge.

## 11. Ajout 5 : quiz et correspondances (P3, plan et maquette)
Écrans : `#quiz`, la section du hub dans `#root`, l'onglet Quiz de `#observatoire`. Il remplace l'idée de quiz de l'Ajout 4.
- **Facultatif** : une planche à part, sans rappel, ni XP, ni butin. Chaque question peut être passée.
- **Trois réglages par réponse** : tout le monde, mes amis, personne (par défaut). « Effacer mes réponses » supprime tout.
- **Jamais** : santé, religion, politique, vie sexuelle, origine ethnique, syndicat. L'admin est seul à écrire les questions.
- **L'arbre vit dans des tables** : `quiz_domains` (avec un parent, donc sans limite de profondeur), `quiz_questions`,
  `quiz_choices`, `quiz_answers`. L'admin ajoute, range et désactive sans nouveau déploiement.
- **Deux sortes de questions** : profil (affinités) et connaissance (score privé, sans classement ni temps limité, avec une source
  validée). La bonne réponse reste dans la base.
- **Correspondances** : calculées par la base, seulement entre membres qui ont répondu et accepté. Un membre bloqué n'apparaît
  jamais. La base rend le pourcentage et les points communs, jamais une réponse.
- **Éviter les déductions** : avec une seule réponse comparable, 100 % révélerait la réponse. Il en faut **trois au moins**
  **[À VALIDER]**. Une réponse « personne » ne compte ni dans le pourcentage, ni dans le total.
- **Conséquence à connaître** : tout étant caché par défaut, un membre qui ne change aucun réglage n'aura aucune
  correspondance. L'écran le dit.
- **À trancher** : « pays » vient de l'Ajout 4, pas du quiz ; « pilule » n'est montrée que si le membre la rend visible.

## 12. Ajouts 6 à 10
- **Ajout 6** : [CHAINE-BUTINS.md](CHAINE-BUTINS.md). Base Sepolia recommandé, racine publiée à la main par Eykem.
- **Ajout 7** (P2) : [FICHIERS-PARTAGES.md](FICHIERS-PARTAGES.md). Liste blanche, type vérifié par le serveur, bucket privé, une
  seule carte partout, entre amis d'abord. Vidéo à remettre à plus tard : l'offre gratuite n'a que 1 Go.
- **Ajout 8** : [NIVEAUX.md](NIVEAUX.md), parties 3 et 7.
- **Ajout 9** : [SONS-ET-NOTIFICATIONS.md](SONS-ET-NOTIFICATIONS.md). Sons coupés par défaut, fabriqués sans fichier.
- **Ajout 10** : [IDEES-BIG-BANG.md](IDEES-BIG-BANG.md), « Dix propositions du 24/12 ».

## 13. Durée des sessions (décidé par Eykem le 25/12/2026)

| Qui | Durée maximale | Sans activité |
|---|---|---|
| Membre | **14 jours** | **7 jours** |
| Admin | **12 heures**, comme le code TOTP | **1 heure** |

**Pourquoi pas le réglage de Supabase ?** Le projet est sur l'**offre gratuite**. Les réglages « Time-box user sessions » et
« Inactivity timeout » demandent l'offre Pro, et ils valent pour tout le projet : pas de durée à part pour l'admin.

**Ce qu'on fait** (migration `0013_sessions.sql`, à lancer par Eykem) :
1. La tâche de nuit qui existe déjà (`wappity-effacement`, 3 h 17 UTC) efface aussi les vieilles sessions. **Aucune seconde tâche.**
   L'adresse IP gardée avec une session part avec elle.
2. La page admin se ferme après 1 heure sans activité, ou 12 heures en tout (`assets/js/lib/idle.js`). C'est un confort : la vraie
   protection est la base, qui exige déjà un code de moins de 12 heures à chaque action.
3. L'observatoire montre le nombre de sessions effacées, ou dit que Supabase refuse.

**Limites, sans détour** :
- l'effacement passe une fois par nuit, et à chaque connexion d'un membre : une session peut dépasser la limite de quelques heures ;
- un jeton déjà donné reste valable jusqu'à sa fin (1 heure par défaut) ;
- l'heure sans activité de l'admin n'est comptée que si la page est ouverte ;
- le droit d'effacer dans `auth.sessions` n'est vérifié que sur une base locale : le contrôle à la fin de 0013 le dira chez Supabase.

Après le lancement de 0013, et seulement si le contrôle répond « oui », les textes publics pourront dire « 14 jours environ »
pour l'adresse IP gardée avec une session.

Source : [Supabase, sessions](https://supabase.com/docs/guides/auth/sessions).

## 14. La règle de légèreté (décidée par Eykem le 30/12/2026)
Elle vaut **partout** : hub, ROOT, Galaxies, Pirates, butins, observatoire, quiz, salons, et tout ce qui viendra. Texte complet dans `CLAUDE.md`.
- Aucune bibliothèque de plus sans l'accord d'Eykem ; vignettes d'abord ; petits paquets ; gros fichiers à la demande.
- Poids et temps mesurés pour chaque écran ; `tests/poids.test.mjs` échoue au-delà des plafonds, **à valider par Eykem**.
- Une fonction qui coûte cher pour peu est signalée, avec une proposition de retrait.

Déjà appliqué : durées communes, et les nouveaux écrans de la maquette ne se chargent qu'à l'ouverture.
**Pas encore tenu** : le hub pèse 703 Ko pour un plafond de 400, à cause des quatre photos des Galaxies. Leur allègement est à décider à part.

## 15. Ajouts 11 à 24 (30 décembre 2026)
Tout est en plan ou en maquette. Rien n'est en base. L'Ajout 13 est arrivé après les autres.

| Ajout | Document | Phase | L'essentiel |
|---|---|---|---|
| 11, salons | [SALONS.md](SALONS.md) | P2 | quatre sortes, rôles par salon, droits vérifiés par la base ; après l'accord, « Mes données » et Connexions |
| 12, personnages, carte, widgets, défis | [PERSONNAGES-ET-GLOBE.md](PERSONNAGES-ET-GLOBE.md) | P2, P3, P5 | pièces libres « Jonna » (CC0) ; des pays entiers, jamais un point ; aucune série |
| 13, publications | [PUBLICATIONS.md](PUBLICATIONS.md) | P2 | 500 signes, 3 sujets, 5 mentions ; « inspiré de » dès cinq mots repris, avec relecture ; écran `#publications` en démo |
| 14, immersion | [IMMERSION.md](IMMERSION.md) | en cours | durées communes faites dans le CSS ; neuf objets, une seule carte ; mesures |
| 15, observatoire | [OBSERVATOIRE.md](OBSERVATOIRE.md) | avec chaque fonction | deux files, fiche d'un membre, catalogues, interrupteurs, alertes |
| 16, stockage | [STOCKAGE.md](STOCKAGE.md) | P2 | 10 Mo par membre proposés ; l'offre gratuite tient environ 75 membres à ce quota |
| 17, démonstration et guides | [GUIDES-ET-DEMO.md](GUIDES-ET-DEMO.md) | P2, P3 | **jamais de faux membre humain** ; profils « DÉMO » à part, invisibles en mode public ; guides automatiques marqués, sourcés, sans API payante |
| 18, paiements | [PAIEMENTS.md](PAIEMENTS.md) | **P7, fermée** | WAPPπY ne touche jamais l'argent ; pas d'anonymat, mais un pseudonyme entre membres ; résumé public seulement, dossier de travail en privé |
| 19, veille | [VEILLE.md](VEILLE.md) | P3 | la veille propose, Eykem valide ; sources ouvertes avec licence ; X écarté, car payant ; interrupteur et plafonds |
| 20, essai Web3 | [CHAINE-BUTINS.md](CHAINE-BUTINS.md), « Essai du 30/12 » | essai | chaîne lue depuis une page locale, hors du dépôt ; CSP décidée d'avance, pour `butins.html` seulement |
| 21, documents officiels | [docs/officiel](officiel/LISEZ-MOI.md) | avant P7 | six projets **non signés**, dont le registre des décisions ; nom civil jamais deviné ; PDF faits en local |
| 22, monnaies et portefeuilles du projet | [PAIEMENTS.md](PAIEMENTS.md) §4 et §5, [CHAINE-BUTINS.md](CHAINE-BUTINS.md) §6 | **P7, fermée** | USDC puis ETH sur la même chaîne ; Bitcoin converti ailleurs ; clé sur portefeuille matériel ; ordre lu en clair |
| 23, connexion du portefeuille | [PORTEFEUILLES.md](PORTEFEUILLES.md) §4 à 8 | P6 | le portefeuille du membre d'abord ; quatre fournisseurs comparés ; CSP montrée, pas appliquée |
| 24, pas de connexion Web3 | [PORTEFEUILLES.md](PORTEFEUILLES.md) §1 à 3 | P6 | rattacher une adresse publique à un compte existant ; SQL proposé, **pas lancé** |

**Règle neuve** : aucune fonction n'est livrée sans sa gestion dans l'observatoire.

**Contradiction réglée** : l'Ajout 11 dit que l'admin voit tout, l'Ajout 15 qu'il ne lit jamais les messages privés librement. Le plus récent
l'emporte, et la promesse est écrite dans `POLICY.md`.

**Changements sur d'anciennes décisions, à valider** : quota de 10 Mo au lieu de 50 (Ajout 7) ; l'onglet « Équipage » de la barre du bas s'appellerait
« Fil », car un équipage est maintenant un groupe ; salons ouverts dès le niveau 0, alors que la discussion s'ouvrait au niveau 4.
