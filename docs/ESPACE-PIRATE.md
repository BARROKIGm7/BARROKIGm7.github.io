# L'espace pirate — fiches des écrans

**Règle** : côté utilisateur pirate, l'affichage est **identique aux captures** d'Eykem : même structure,
même hiérarchie, mêmes emplacements. Seuls changent le style (WAPPπY : sombre, néon vert, verre) et
les contenus. Aucun logo, aucune marque, aucune image ni aucun texte de l'appli d'origine.

Avant chaque étape de l'espace pirate : relire ce fichier **et** les captures. À la fin : comparer chaque
écran côte à côte avec sa capture (demande 78).

## 1. Les captures
43 images dans `private/inspiration/` (ignoré par git, **jamais commitées ni publiées**).
Référence courte : `27(4)` = le fichier dont le nom finit par `13.58.27 (4).jpeg`.

| Écran | Captures |
|---|---|
| Accueil, onglet Tout | 35(1), 35(2), 36, 36(1), 37(1), 37(2) |
| Accueil, onglet thématique (modèle pour NFT et Épreuves) | 35 |
| Accueil, onglet collection (modèle de l'écran Collection) | 34, 34(1), 37 |
| Fil, haut de page avec en-tête complet | 33(2), 28, 28(1) |
| Fil, en défilant | 27(2), 29, 29(1), 29(2), 29(3), 29(4), 30, 30(1), 30(2), 31, 31(1), 31(2), 32, 32(1), 32(2) |
| Fil, carrousel de personnes | 33, 33(1), début visible sur 33(2) |
| Explorer, haut de page avec filtres | 27(4) |
| Explorer, en défilant | 24, 25(2), 25(3), 26, 26(1), 26(2), 27, 27(1), 27(3) |
| Sélecteur (fenêtre) | 25, 25(1), 28(2) |

**Sans capture** : Portefeuille, profil d'un membre, résultats de recherche, notifications, cadeau, onglets
Collections et Membres d'Explorer, page d'un NFT. Leurs fiches ci-dessous viennent des demandes d'Eykem
et des mêmes composants ; à compléter si Eykem envoie d'autres captures.

## 2. Règles communes

**Hiérarchie**
- Nom en gras clair, détail en gris, chiffres en chasse fixe alignés à droite, variation petite sous le prix.
- Vert ▲ = hausse, rouge ▼ = baisse par rapport à la valeur précédente de la période, gris = stable.
  Jamais la couleur seule : flèche **et** signe (`▲ +2,6 %`, `▼ −1,4 %`, `= 0 %`).
- Cartes sur fond très sombre, coins arrondis de 14 à 16 px, espacement généreux ; un filet fin sépare
  les cartes du Fil.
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
  petit : 34, 35 ; Fil et Explorer ne gardent que les onglets : 27(2), 24).
- Onglets texte, l'actif en blanc et souligné, les autres en gris ; la rangée défile si elle dépasse.
- Sections : titre en gras suivi d'un chevron « › » qui ouvre la liste complète.
- Carrousels : la carte suivante dépasse à droite pour montrer qu'on peut défiler ; toujours un
  équivalent au clavier et le lien vers la liste complète.

**Tous les écrans du projet** : chargement, succès, erreur ; écran vide avec une action proposée ; zones
tactiles de 44 px ; `safe-area` ; mouvement réduit ; dès 320 px. Les captures sont en format téléphone :
sur tablette et ordinateur, même ordre et mêmes composants, sur une largeur de lecture limitée.

## 3. Les écrans

### 3.1 Barre du bas (tous les écrans de l'espace)
- Pilule flottante en verre, quatre onglets, icône au-dessus du texte : **Accueil, Fil, Explorer,
  Portefeuille**. Séparé à droite : un bouton rond **Recherche** (loupe).
- Onglet actif : surface plus sombre en forme de pilule et icône pleine (les autres en contour),
  `aria-current="page"`.
- Le contenu passe dessous, flouté ; marge basse suffisante pour que rien ne reste caché.
- Cachée quand le Sélecteur est ouvert.

### 3.2 Accueil
De haut en bas :
1. Avatar rond ; à droite, pilule avec les icônes **cadeau** (récompenses de missions) et **cloche**
   (notifications).
2. « Ton portefeuille », le solde en gros en chasse fixe (partie entière claire, décimales grises) ; à
   droite, le bouton d'action principal, plein, en néon. Sans portefeuille relié : « Relier un portefeuille ».
3. À la place de la bannière publicitaire, même emplacement et même format (texte à gauche, visuel à
   droite, croix pour masquer) : la carte du Guide, **« Ton prochain pas »**.
4. Onglets avec icône : **Tout / NFT / Épreuves**.
5. **Tendances ›** : mini-cartes (icône ronde, nom et badge, puis valeur et variation sur une ligne), sur
   trois rangées qui défilent ensemble ; deux colonnes à l'écran, la seconde dépasse.
6. **Échanges de ton équipage ›** : cartes horizontales (avatar, nom, valeur) ; filet ; petits avatars
   superposés, « pseudo a échangé » et « à l'instant » à droite (35).
7. **Personnes à suivre ›** : rangée de cartes avec avatar, comme en 3.5 (les captures montrent des cartes
   complètes).
8. **Meilleurs NFT ›** : même modèle de mini-cartes que Tendances.

L'onglet NFT reprend l'écran Collection (3.6). L'onglet Épreuves reprend les sections de 35 avec les
énigmes et missions (nom, niveau, XP, réussites), sans jamais montrer une réponse.

### 3.3 Explorer
- En-tête : avatar ; à droite, une pilule avec la **période** (1 j, 7 j, 30 j) et l'icône **filtre**.
- Onglets **NFT / Collections / Membres**.
- Filtres en pastilles qui défilent, icône et texte : **Tendances**, tranche de prix (« Moins de … »),
  **Certifiés**. Pastille active pleine, `aria-pressed`.
- Chaque ligne : avatar rond à gauche (petite pastille du réseau en bas à droite si utile) ; nom en gras,
  symbole en gris, badge ; dessous, la valeur totale en gris ; à droite, le prix en chasse fixe et,
  dessous, la variation en % avec ▲ ou ▼.
- Toute la ligne est cliquable ; liste chargée par pages.
- Membres : même ligne (avatar, pseudo, badge, niveau ; à droite, le nombre d'abonnés), volontaires
  seulement.

### 3.4 Fil
- En-tête : avatar ; à droite, une pilule avec trois icônes : **activité** (la mienne), **filtre** et **« ? »**
  (à la place de l'icône « i » des captures).
- Onglets **Pour toi / Abonnements / NFT / Épreuves / Membres**.
- Bandeau collé sous les onglets quand il y a du neuf : flèche ↑, trois petits avatars, « 10 nouveaux ». Le
  Fil ne bouge jamais tout seul : on appuie pour les afficher.
- **Carte d'activité** :
  1. avatar avec pastille en bas à droite (origine de l'activité) ; « **Pseudo** et N autres · il y a
     10 min » ; menu « ··· » à droite (masquer, ne plus suivre, signaler) ;
  2. ligne d'action : « a acheté 0,02 ETH de [pastille NFT] », « a vendu … », « a échangé … »,
     « a résolu [épreuve] » (verbe au pluriel si « et N autres ») ;
  3. encart arrondi : icône, nom, sous-nom ; à droite « Détention » et la valeur, avec le gain ou la
     perte entre parenthèses si connu (29(2)) ; sans détention, le côté droit reste vide ;
  4. texte de 2 ou 3 lignes (variation sur 24 h, détenteurs, description) et « Lire la suite » ;
  5. pied : cœur et compteur, vues et compteur ; un compteur à zéro n'est pas affiché.
- **Variante galerie** (NFT) : la ligne d'action donne le nom de la collection, le badge et la variation ;
  l'encart est remplacé par une rangée horizontale d'images carrées arrondies.
- **Variante image seule** : une image en hauteur sous la ligne d'action ; pour un NFT publié ou une
  épreuve résolue. Jamais pour un pack ni un multiplicateur de gain.
- Entre deux cartes, de temps en temps : le carrousel Personnes à suivre.
- N'apparaissent que les activités des membres volontaires. Un achat ou une vente n'y entre que si le
  membre l'a accepté.

### 3.5 Personnes à suivre
- Titre et lien **« Tout voir »** à droite.
- Carrousel de cartes : avatar rond centré, croix pour masquer en haut à droite, pseudo et badge,
  « 1 201 abonnés », bouton **« Suivre »** (devient « Suivi »).
- Seuls les membres volontaires apparaissent (voir demande 71).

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

### 3.8 Portefeuille (sans capture)
- Même en-tête et même solde que l'Accueil ; état du portefeuille relié (adresse abrégée, réseau) ; NFT
  détenus, NFT créés, activité, avec les lignes d'Explorer.
- Mention permanente : le site ne détient jamais l'argent et ne demande **jamais** la phrase secrète.
- Réseau de test : bandeau « Réseau de test, aucune valeur réelle ».

### 3.9 Profil d'un membre (sans capture)
- Avatar du personnage, pseudo, badge, bio, niveau et titre ; abonnés ; bouton « Suivre » ; NFT créés et
  détenus ; lien Discord seulement s'il le souhaite.
- Jamais l'email. L'adresse du portefeuille n'est montrée que si le membre l'accepte : elle révèle tout son
  historique public.

### 3.10 Recherche (sans capture)
- Ouverte par le bouton rond ; même présentation que le Sélecteur, résultats groupés NFT, Collections,
  Membres (volontaires).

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
L'espace pirate n'est qu'un côté. La Machine garde ses mondes, dont l'OSINT et les menaces (malware),
toujours en **défense** : comprendre, détecter, se protéger, jamais attaquer. WAKE_UP et le Labyrinthe
gardent leur propre présentation.

## 8. À trancher ou à savoir avant de coder
- **Badge Vérifié par email** : tant que « Confirm email » est désactivé dans Supabase, tous les emails
  passent pour confirmés sans l'être. D'ici sa réactivation (étape 12), l'email seul ne doit pas donner le
  badge.
- **Réseau de test** : Sepolia est celui d'Ethereum, Base a « Base Sepolia », Polygon a « Amoy ». Choisir
  Base ou Polygon fixe donc le réseau de test (à revérifier dans leur documentation officielle).
- **Jetons et NFT** : la décision « jetons de jeu, sans valeur et sans cryptomonnaie » reste vraie. Les
  jetons ne s'achètent pas, ne se vendent pas et ne s'échangent jamais contre un NFT.
- **Effet sur les règles** : portefeuille et argent réel demandent de compléter POLICY.md, regles.html,
  confidentialite.html et la CSP (accès au réseau Ethereum) avant tout essai ouvert aux membres.
- **Monnaie affichée** (ETH, euro ou les deux) et source du taux, sans API payante : à décider.
- **Règles de prix** des NFT : à définir (demande 76).
- **Avis d'un juriste** : obligatoire avant le réseau principal (demande 76).
