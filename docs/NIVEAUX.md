# Niveaux et ROOT

> **Proposition à valider par Eykem** (24 décembre 2026, réécrite et complétée le 25). Rien n'est en base.
> Décidés par Eykem : les principes, les noms des niveaux, le lien avec ROOT, les 7 épreuves par étape, et les points
> de la partie 7.
> Proposés, donc **[À VALIDER]** : les XP des niveaux 6 à 12, les anciennetés, le plafond, les durées, les noms des
> épreuves. Écrans : `pirate-maquette.html` (#root, #evolution, #code-pirate, #regles-pirate).

## 1. Les principes
Toutes les règles en découlent. Une règle qui en contredit un est signalée (partie 7).

- **(a) Le mérite, jamais l’argent.** Aucun niveau ni XP ne s’achète.
- **(b) Comprendre avant d’avancer.** Chaque palier prouve un savoir réel, pas seulement du temps passé.
- **(c) La base décide.** Toute progression est vérifiée côté serveur, jamais par la page.
- **(d) La transparence.** Chacun voit les règles, sa progression et le motif de toute décision.
- **(e) La justice graduée.** Une sanction est proportionnée, toujours motivée, toujours contestable.
- **(f) La patience.** On ne brûle pas les étapes : chaque niveau demande une ancienneté minimale.
- **(g) Le collectif.** Les hauts niveaux se gagnent aussi en aidant les autres.
- **(h) La défense, jamais l’attaque.** Les savoirs et les outils servent à comprendre et à protéger.
- **(i) Le respect de la vie privée.** On ne garde que le nécessaire, avec l’accord du membre.
- **(j) L’éveil.** Chaque palier est une prise de conscience, de l’inconscient au subconscient, jusqu’à la pleine conscience.

## 2. ROOT et les niveaux sont reliés
Remplace « deux échelles séparées » (23 décembre). L'étape allumée suit le niveau du membre.

| Étape | Mot | Niveaux |
|---|---|---|
| 1 | WAKE UP | 0 Dormeur, 1 Éveillé |
| 2 | QUESTION | 2 Observateur, 3 Décrypteur |
| 3 | LEARNING | 4 Chercheur, 5 Maître |
| 4 | BUILD | 6 Néophile, 7 Osiris |
| 5 | MASTER | 8 Lucidus, 9 Égrégore |
| 6 | TRANSCEND | 10 Alchimiste, 11 Numen |
| 7 | Sland | 12 Full Consciousness |

Chaque étape, sauf Sland, contient **7 épreuves**, franchies à travers ses deux niveaux **[À VALIDER]** :
- les épreuves 1 à 3 ouvrent le second niveau de l'étape ;
- les épreuves 4 à 7 ouvrent le premier niveau de l'étape suivante.

Sland reste verrouillée. Son texte n'est ni ici, ni dans le code : la base le donnera une fois l'étape ouverte.

## 3. Règles de passage
Il faut les quatre conditions **à la fois**, vérifiées par la base :
1. **L'XP** : donnée seulement par la base, une fois par action, avec un plafond de 60 par jour **[À VALIDER]**. Les 10 XP
   quotidiens vont à la **première vraie action du jour** : énigme tentée, écho lu, outil utilisé ou mission avancée. Se
   connecter sans rien faire ne donne rien.
2. **Les épreuves** du palier.
3. **L'ancienneté** minimale, comptée depuis l'inscription.
4. **La bonne conduite** : aucune sanction depuis 90 jours **[À VALIDER]**.

**Une condition ne dépend jamais de ce qui n'existe pas encore.**
- Une condition qui compte un contenu se lit « **tout ce qui est publié, dans la limite de N** » : énigmes, missions,
  galaxies, Décodages. Exemple : avec 8 énigmes publiées, « vingt énigmes » veut dire 8.
- Si rien n'est publié, la condition est **remplie**, et l'observatoire le signale à l'admin.
- Le calcul se fait au moment du passage : un contenu ajouté plus tard ne retire jamais un niveau acquis.
- **Garde-fou (décidé par Eykem le 25/12/2026)** : cette règle vaut **seulement** pour les conditions qui comptent un contenu publié
  petit à petit : énigmes, galaxies, missions, Décodages. Elle ne s'applique **jamais** au compte confirmé, à l'ancienneté, à la
  bonne conduite, aux validations d'Eykem, ni à l'épreuve finale du niveau 12.
- **« Rien n'est publié » n'est pas « le comptage est en panne ».** Un comptage absent ou illisible **refuse** le passage.
  Modèle : `mayPass()` dans `assets/js/pirate-maquette/lib.js`, avec son test. La base appliquera la même règle, et le test SQL
  viendra avec la migration des niveaux.

Ni un niveau ni de l'XP ne s'achètent, que ce soit avec de l'argent, des jetons ou des butins.

| Niveau | XP | Ancienneté | Comment on y entre | Ce qu'on y fait | Ce que ça débloque |
|---|---|---|---|---|---|
| **0 Dormeur** | 0 | — | Créer son compte et accepter les règles. | Découvrir WAKE_UP en surface, choisir sa pilule, résoudre l’énigme d’accueil. | Surface de WAKE_UP, outils de base de La Machine. Personnages : La Vigie, Le Décodeur, La Corsaire. |
| **1 Éveillé** | 50 | — | Pilule choisie, profil complété, énigme d’accueil. | Lire ses premiers extraits. | Couches « Ce que dit la source ». Personnages : L’Alchimiste. |
| **2 Observateur** | 150 | 7 j | Sept jours de présence, même espacés, et des lectures. | Résoudre des énigmes, lire un Décodage. | Premiers passages du Labyrinthe. |
| **3 Décrypteur** | 350 | 14 j | Cinq énigmes* et un Décodage* lu. | Essayer un outil sur sa propre trace, faire des missions. | Amis ; couches profondes ; labo mobile. Personnages : Le Cartographe. |
| **4 Chercheur** | 700 | 21 j | Un outil utilisé et trois missions*. | Relier des sources, continuer les énigmes. | Discussion et instants ; superpositions entre sources ; rejoindre un équipage. |
| **5 Maître** | 1 200 | 30 j | Toutes les énigmes publiées, dans la limite de vingt, et 30 jours. | Explorer chaque galaxie ouverte. | Tout le Labyrinthe. Personnages : Capitaine du Néant. |
| **6 Néophile** | 1 900 | 45 j | Toutes les galaxies ouvertes explorées. | Construire un projet défensif, préparer la renaissance. | Brouillons de butins, sans publier. |
| **7 Osiris** | 2 800 | 60 j | Épreuve de renaissance, 60 jours, compte confirmé : email confirmé, Discord relié ou vérification par l’admin. | Créer, et proposer des contributions. | Création de butins. |
| **8 Lucidus** | 4 000 | 90 j | Contributions validées : échos proposés, aide aux autres. | Prendre un rôle dans un équipage. | Rôle d’aide auprès des nouveaux. |
| **9 Égrégore** | 5 500 | 120 j | Rôle actif tenu 30 jours dans un équipage, avec trois contributions validées. | Écrire un Décodage, avec ses sources. | Création d’équipage. |
| **10 Alchimiste** | 7 200 | 150 j | Un Décodage écrit et validé. | Accompagner et relire. | Badge Certifié possible ; recommander un membre. |
| **11 Numen** | 9 000 | 180 j | 180 jours, recommandations de niveau 10 et plus, validation d’Eykem. | Transmettre, préparer l’épreuve finale. | Relire les épreuves des autres. |
| **12 Full Consciousness** | 12 000 | 270 j | Épreuve finale validée par Eykem. | Le reste est derrière la porte. | Sland et l’autre dimension. |

\* Ou tout ce qui est publié, s'il y en a moins.

- **Énigme d'accueil** : ouverte dès le niveau 0, en dehors du Labyrinthe.
- Les XP des niveaux 0 à 5 sont celles de la base (`0001_init.sql`). Avec 60 XP par jour, chaque seuil peut être
  atteint avant l'ancienneté demandée, sauf au niveau 1, qui n'a pas d'attente : l'XP ne bloque donc pas un membre régulier.
- Les personnages liés aux niveaux 1, 3 et 5 ne changent pas.
- **Compte confirmé** (niveau 7) : au choix, un email confirmé, un compte Discord relié, ou une vérification par
  l'admin. Un membre inscrit par email n'est donc jamais bloqué au niveau 6.
- **« Vérifié » n'est exigé pour aucun niveau.** C'est une distinction qu'on demande soi-même ; l'admin l'accorde ou la
  refuse, avec un motif visible.
- **« Certifié »** devient possible au niveau 10 : l'admin l'accorde ou le retire, avec un motif.
- **Équipages** : on en **rejoint** un dès le niveau 4 ; on en **crée** un au niveau 9. Le niveau 9 demande un rôle actif
  tenu **30 jours**, avec **trois contributions validées** par le capitaine et l'admin **[chiffres À VALIDER]**.
- **Amorçage** : pendant toute la phase de test, **l'admin peut créer des équipages depuis l'observatoire**. Sans cela,
  personne ne pourrait jamais rejoindre le premier.

### Les épreuves **[À VALIDER]**
- **WAKE UP** : 1. Choisir sa pilule ; 2. Compléter son profil ; 3. Résoudre l’énigme d’accueil ; 4. Lire trois extraits ; 5. Trouver la source d’une citation ; 6. Protéger son compte ; 7. Raconter ce qui a changé dans son regard.
- **QUESTION** : 1. Résoudre cinq énigmes ; 2. Lire un Décodage en entier ; 3. Séparer documenté, symbolique et faux ; 4. Utiliser un outil sur sa propre trace ; 5. Mission : l’image sans auteur ; 6. Mission : le message pressé ; 7. Mission : la rumeur.
- **LEARNING** : 1. Résoudre dix énigmes en tout ; 2. Expliquer un mécanisme avec ses mots ; 3. Résoudre vingt énigmes en tout ; 4. Explorer WAKE_UP ; 5. Explorer La Machine ; 6. Explorer Le Labyrinthe ; 7. Relier deux sources.
- **BUILD** : 1. Écrire son plan de défense ; 2. Le tester chez soi ; 3. Épreuve de renaissance ; 4. Proposer un écho, validé ; 5. Proposer un second écho, validé ; 6. Aider un nouveau membre ; 7. Documenter son système.
- **MASTER** : 1. Rejoindre un équipage ; 2. Y tenir un rôle pendant 30 jours ; 3. Réussir une mission à plusieurs ; 4. Choisir une théorie à décoder ; 5. Réunir trois sources fiables ; 6. Écrire le Décodage ; 7. Le corriger et le faire valider.
- **TRANSCEND** : 1. Relire trois contributions ; 2. Accompagner un membre ; 3. Recevoir ses recommandations ; 4. Transmettre un savoir ; 5. Relier les trois galaxies ; 6. Écrire son bilan ; 7. Épreuve finale.

## 4. Sanctions graduées
Rien n'est automatique : une personne décide, et chaque décision est journalisée.

| Sanction | Effet |
|---|---|
| 1. Avertissement | Motif écrit, visible dans « Mon historique ». Rien n'est bloqué. |
| 2. XP gelée | Le membre garde tout, mais ne gagne plus d'XP pendant 7 jours **[À VALIDER]**. |
| 3. Suspension avec motif | Motif lu à la prochaine visite. Un abus grave y mène directement. |
| 4. Retour à un niveau inférieur | Seulement en cas de triche prouvée ; la preuve est décrite dans le motif. |
| 5. Suppression du compte | Abus grave ou répété (règles §7). |

Toute décision se conteste par le contact des règles (§10) : 30 jours pour contester, réponse sous 14 jours
**[À VALIDER]**. La contestation est gardée avec la décision.

## 5. Les pages
- **Niveaux** : les conditions de chaque niveau et la progression du membre.
- **Le code du pirate** : les dix principes de la partie 1.
- **Règles du pirate** : code de conduite, sanctions et contestation.

## 6. Le jeu dans ROOT
Dans le hub, ROOT est **au-dessus de Galaxies**. On y entre par WAKE UP. Il montre l'étape, le compteur x/7, le niveau,
l'XP qui manque et un grand bouton « Continuer » vers la prochaine épreuve (énigmes et missions tirées des sources
validées). Une épreuve compte une seule fois, par la base. Le terminal au centre reste en place. Le hub réel n'est pas
modifié avant la validation de la maquette.

## 7. Décisions d'Eykem
Nuit du 24 au 25 décembre 2026. Elles remplacent les propositions précédentes.

| Sujet | Décision |
|---|---|
| Niveau 7 et badge | séparés : un compte confirmé suffit |
| Équipages | rejoindre dès 4, créer à 9 ; l'admin crée les premiers |
| 10 XP quotidiens | pour la première vraie action du jour, plus pour la connexion |
| Passage de niveau | les quatre conditions remplacent l'XP seule |
| Montée à la main par l'admin | seulement pour corriger une erreur, avec un motif, journalisée et visible du membre |
| Baisse de niveau | action admin à part, pour triche prouvée, avec un motif et une contestation possible |
| Premiers niveaux 11 | Eykem recommande seul, jusqu'à ce que trois membres atteignent le niveau 10 |
| Niveau 5 | toutes les énigmes publiées, dans la limite de vingt. **Remplace** « attendre que vingt soient publiées » |
| Contenu qui manque | condition impossible = remplie, et signalée dans l'observatoire |

### Boucles entre niveaux
**Il n'en reste aucune** dans les conditions des niveaux 1 à 12.

| Boucle | Levée par |
|---|---|
| 1 demandait une énigme, mais le Labyrinthe s'ouvre au niveau 2 | l'énigme d'accueil, dès le niveau 0 |
| 7 demandait un badge lié à Discord | le compte confirmé |
| 9 demandait un équipage que seul le niveau 9 crée | rejoindre dès 4, premiers équipages créés par l'admin |
| 11 demande des recommandations de niveau 10 | Eykem, pour les premiers |

### Reste ouvert
Un dernier point de vocabulaire : l'Ajout 8 fait demander **Vérifié** par le bouton « Demander la **certification** ».
Recommandé : « Demander le badge Vérifié » pour l'un, « Demander la certification » pour l'autre, au niveau 10. Les
membres qui ont déjà « Vérifié » grâce à Discord le garderaient.

## 8. Avant de coder (étape 10 et phase P5)
- Une migration, montrée à Eykem, qui la lance : nouveaux titres des niveaux 2 à 5, niveaux 6 à 12, épreuves,
  plafond, gel de l'XP.
- Décider du sort des membres actuels. Proposé **[À VALIDER]** : personne ne perd un niveau acquis ; les nouvelles
  conditions valent pour le passage suivant.
- Tests SQL : passage refusé si une condition manque, même depuis la console ; épreuve comptée une fois ; plafond
  respecté ; XP gelée non gagnée ; connexion seule sans XP ; condition impossible comptée comme remplie et signalée.
