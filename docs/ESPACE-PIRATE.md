# L'espace pirate — fiches des écrans

**Règle** : côté utilisateur pirate, l'affichage est **identique aux captures** d'Eykem : même structure,
même hiérarchie, mêmes emplacements. Seuls changent le style (WAPPπY : sombre, néon vert, verre) et
les contenus. Aucun logo, aucune marque, aucun nom, aucune icône, aucune image ni aucun texte de l'appli
d'origine. Les captures sont l'inspiration ; tout ce qu'Eykem a demandé **s'y ajoute** (recherche, carte
d'un butin, page des niveaux, Ma page…).

Avant chaque étape de l'espace pirate : relire ce fichier **et** les captures. À la fin : comparer chaque
écran côte à côte avec sa capture (demande 78).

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
- Tous les niveaux, de 0 à 7 (0 à 5 tant que la demande 74 n'est pas faite), lus dans la table `levels`.
- Pour chacun : titre, XP nécessaire, ligne correspondante de « Ton chemin », et ce qu'il débloque :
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
