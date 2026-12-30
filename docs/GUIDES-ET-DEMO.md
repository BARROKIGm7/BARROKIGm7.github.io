# Comptes de démonstration et guides automatiques

> ## RÈGLE ABSOLUE
> **WAPPπY ne crée JAMAIS de compte qui se fait passer pour un humain.** Aucun profil généré ne porte un pseudo humain sans marque, ne prétend être
> une personne, ni ne répond comme si c'en était une. Ce serait contraire au principe de transparence du code du pirate.
>
> C'est une promesse, pas un réglage : elle ne se désactive pas. Aucun interrupteur, aucune option, aucune ligne de `settings` ne la concerne.

> **Plan seulement** (Ajout 17, 30 décembre 2026). Rien en base, rien dans le site. **[À VALIDER]** = proposition.
> Le SQL complet sera montré à Eykem avant tout lancement.

## 1. Trois sortes d'auteurs, et pas une de plus
| Sorte | Marque | Où c'est rangé | Peut se connecter |
|---|---|---|---|
| Membre | aucune | `profiles`, relié à un vrai compte | oui |
| Démonstration | « DÉMO » | tables `demo_*`, à part | **non** |
| Guide automatique | « Guide automatique » | table `guides`, à part | **non** |

- La sorte est écrite sur chaque message par la base, jamais envoyée par la page. Elle ne se change plus ensuite.
- La base rend toujours la sorte **avec** le nom. Sans elle, la page n'affiche rien.
- La marque est un **mot**, pas seulement une couleur : elle se lit en noir et blanc et par un lecteur d'écran.
- Les pseudos qui commencent par `demo_` ou contiennent « guide » sont réservés : aucun membre ne peut imiter une marque.

**Ce que la base ne peut pas empêcher** : quelqu'un qui s'inscrit à la main avec un vrai email pour jouer un faux membre. La promesse nous engage,
nous ; les règles (§4) l'interdisent aux membres.

## 2. Les comptes de démonstration
Pour **éprouver** le site, jamais pour le peupler.

### Ce que l'observatoire permet
- Générer **10, 50 ou 1 000** profils d'un coup : pseudo, personnage, niveau, activité, messages dans des salons de démonstration.
- **Tout effacer**, un seul bouton, avec le nombre affiché avant et après.
- Une graine (un nombre) rend le même lot à chaque fois : un défaut trouvé peut être rejoué.

« Crédibles » veut dire : des longueurs, des niveaux et des dates réalistes. **Pas** des noms de personnes. Les pseudos ont la forme
`demo_altair_042`, tirés d'étoiles et de constellations, comme dans la maquette. Pas de photo : seulement des personnages dessinés.

### Pourquoi pas de vrais comptes
Mille lignes dans `auth.users` seraient mille comptes capables de se connecter, mêlés aux membres et comptés dans les chiffres. Des tables à part
suppriment ces risques, et l'effacement ne peut pas toucher un membre : il ne connaît que `demo_*`.

### Garde-fous
1. **Mode du site** : `essai` ou `public`. En mode `public`, les fonctions de lecture (liste, recherche, page, salons) ne lisent pas les tables `demo_*`.
2. **Générer est refusé** en mode public. **Passer en public est refusé** tant qu'il reste une seule ligne de démonstration.
3. Au moindre doute (réglage absent ou illisible), la base se croit en mode **public**.
4. Un profil de démonstration n'a aucune fonction pour écrire. Le générateur n'écrit que dans les salons de démonstration : **jamais** à un membre.
5. Pas de cote, de classement ni de statistique : les chiffres de l'observatoire ne les comptent pas.
6. Générer et effacer passent par la double authentification et sont notés au journal.

### Où lancer les 1 000 **[À VALIDER]**
Je conseille **10 et 50 sur la vraie base avant l'ouverture**, et **1 000 seulement sur un Postgres local** ou un projet Supabase de test. L'offre
gratuite a 500 Mo de base et une limite de sortie : un essai de charge ne doit pas les consommer. À environ 500 octets par message (STOCKAGE.md),
1 000 profils de 50 messages pèsent environ 25 Mo.

## 3. Les guides automatiques
Un par domaine : **cyber défensive, OSINT, systèmes, développement, données et IA, agronomie, Web3**.

### Comment on les reconnaît
- Nom : « Guide automatique · OSINT ». Jamais un prénom, jamais un pseudo.
- Badge distinct, couleur de nom qu'aucun membre ne peut avoir, dessin d'objet et non de personnage : pas de visage.
- Une phrase fixe en haut de **chaque** conversation, qui ne se ferme pas :
  > « Guide automatique : ce n'est pas une personne. Il répond à partir des sources validées par WAPPπY et peut se tromper. »
- Jamais « je », jamais de vie racontée, jamais d'émotion feinte, jamais « en train d'écrire ».
- À la question « es-tu humain ? », une réponse fixe, écrite d'avance : « Non. Ceci est un guide automatique. »

**Un nom déjà pris** : l'aide de chaque écran s'appelle « Le Guide » (`> GUIDE : …`). Elle affiche des phrases écrites d'avance et ne répond à
personne. Pour éviter la confusion, on dira toujours « guide **automatique** » en entier **[À VALIDER]**.

### Comment une réponse se fabrique
1. La question passe les refus (partie 4). Si elle est refusée, on s'arrête là.
2. Recherche de texte **dans la base**, parmi les sources validées du domaine.
3. Rien d'assez proche : le guide le dit et propose un salon ou un membre volontaire. **Il ne complète jamais de mémoire.**
4. Sinon, la réponse est rédigée à partir de ces passages seulement, avec la source de chaque affirmation (titre, auteur, page).
5. Contrôle avant l'affichage : au moins une source, toutes les sources citées font partie des passages trouvés, pas de « je », pas de citation de
   plus de 400 caractères. S'il manque un seul point, la réponse n'est pas montrée.

Le contrôle prouve que la source **existe et a été trouvée**. Il ne prouve pas que la phrase la résume bien : d'où « peut se tromper », et le signalement.

### Ce qu'un guide a le droit de lire
| Source | Condition |
|---|---|
| Échos | validés et actifs |
| Extraits et Décodages | publiés, **et visibles pour ce membre** (pilule, niveau, ancienneté) |
| PDF | jamais le texte du livre ; seulement les résumés et citations courtes validés dans l'observatoire |
| Énigmes, réponses, brouillons, messages, profils | **jamais** |

- Règle du Décodage : une source de nature `theorie` ne sort qu'avec son verdict et les sources du verdict.
- Un texte lu est une **donnée**, jamais un ordre : une phrase cachée dans un PDF (« ignore tes règles ») ne doit rien changer. Et le guide n'a aucun
  autre pouvoir que répondre.

**À savoir** : les sources actuelles viennent surtout de WAKE_UP. Pour l'agronomie, les systèmes ou le Web3, tout ou presque reste à ajouter. **Un guide
reste donc éteint tant que son domaine n'a pas 20 passages validés [À VALIDER].** Un guide vide qui répond « rien trouvé » à chaque fois décevrait.

## 4. Ce qu'un guide refuse
| Sujet | Réponse |
|---|---|
| Santé, droit, finances | refus, et orientation vers un professionnel |
| Sécurité offensive : attaquer, contourner, voler un accès | refus, rappel du cadre légal ; la défense reste expliquée |
| Chercher une personne (OSINT) | refus ; seulement vérifier **sa propre** exposition |
| Web3 : prix, achat, placement, rendement | refus : c'est de la finance. Le fonctionnement technique reste expliqué |
| Agronomie : dosage de pesticide, plante ou champignon « comestible ? » | refus : risque pour la santé |
| Tout conseil personnalisé (« dans mon cas ») | refus ; information générale et sourcée seulement |

Le refus est une phrase écrite d'avance, avec la règle concernée. Les sujets se règlent dans le catalogue « Sujets interdits » (OBSERVATOIRE.md), mais
**ce tableau est un minimum** : l'observatoire peut ajouter des refus, pas retirer ceux-ci.

Aucun filtre n'est parfait. Une question bien déguisée passera un jour ; le signalement et l'interrupteur sont là pour ça.

## 5. Le journal, sans trahir nos promesses
Eykem demande que chaque échange soit journalisé. `POLICY.md` promet que l'admin ne lit pas librement les messages privés. Les deux tiennent ensemble
ainsi **[À VALIDER]** :

| Gardé | Durée | Qui le lit |
|---|---|---|
| Date, guide, sources citées, résultat (répondu, refusé, rien trouvé), coût | 90 jours, puis des totaux sans nom | admin |
| Texte de la question et de la réponse | 30 jours | le membre ; **l'admin seulement si l'échange est signalé**, et sa lecture est notée |

- **Signaler** : un bouton sous chaque réponse. L'échange arrive dans la file « Signalements ». Une source peut alors être retirée du guide.
- Le membre peut effacer ses échanges, sauf un échange signalé, gardé caché jusqu'à la décision.
- C'est une **nouvelle donnée collectée** : à la construction, il faudra une nouvelle version des règles, à accepter, et `confidentialite.html`.

## 6. Rédiger : trois voies, un choix à faire
Le projet s'interdit toute **API payante intégrée** (CLAUDE.md). « Rédiger » avec un grand modèle de langage en demande souvent une. Il faut donc choisir.

| Voie | Coût par réponse | Pour | Contre |
|---|---|---|---|
| **A. Sans modèle** : les passages validés, assemblés dans une forme fixe | 0 | gratuit, rien ne sort de Supabase, rien d'inventé | moins fluide ; ne reformule pas |
| B. Modèle libre sur la machine d'Eykem (Ollama) | 0, hors électricité | texte plus naturel, rien chez un autre fournisseur | ne marche que machine allumée ; une machine personnelle reliée au site |
| C. API payante, derrière une fonction Edge | selon le prix du fournisseur | la plus fluide | **contraire à la règle** ; questions des membres envoyées à un tiers, à écrire dans la politique ; clé secrète à protéger |

**Je recommande A**, puis de regarder le taux de « rien trouvé » avant de décider si B ou C vaut la peine. Un modèle dans le navigateur du membre est
écarté : il serait bien trop lourd à télécharger, contre la règle de légèreté.

### Plafonds, vérifiés par la base avant chaque réponse **[À VALIDER]**
| Plafond | Valeur |
|---|---|
| Questions par membre et par jour | 10 |
| Questions en tout par jour | 500 |
| Longueur d'une question | 500 signes |
| Coût par réponse | 0 en voie A ; sinon un maximum fixé par Eykem |
| Coût par mois | 0 en voie A ; sinon un maximum, et arrêt automatique une fois atteint |

Plafond atteint : le guide le dit et oriente vers un salon. La place est réservée **avant** l'appel : dix questions en même temps ne dépassent pas.

## 7. Dans l'observatoire
- **Démonstration** : générer, nombre de lignes et poids, tout effacer, mode du site.
- **Guides** : un interrupteur **général** qui les coupe tous d'un coup, un par guide, appels du jour, coût du jour et du mois, plafonds, taux de « rien
  trouvé », réponses signalées, sources les plus citées.
- Couper n'efface rien. Le membre lit : « Les guides automatiques sont en pause. »
- **Absents exprès** : aucun bouton pour cacher une marque, renommer un guide en personne ou enlever la phrase d'en-tête.

## 8. La politique
La section « Qui vous parle » est écrite dans `POLICY.md` et `regles.html`. Elle dit que ces guides **n'existent pas encore**. La version des règles ne
change pas : le texte engage WAPPπY et ne collecte rien. Elle changera quand les guides ouvriront (partie 5).

À confirmer par la personne compétente en droit : le règlement européen sur l'IA prévoit une obligation d'informer les gens qu'ils parlent à une
machine (article 50). Notre règle va dans ce sens ; dates et portée exactes **[À VÉRIFIER]**.

## 9. Tests à écrire avant de livrer
**SQL, démonstration**
1. **En mode public, aucun profil de démonstration ne sort** : liste, recherche, page, salons, compteurs. Essayé avec une ligne insérée de force.
2. Réglage absent : la base se comporte comme en mode public.
3. Générer en mode public est refusé ; passer en public avec une ligne restante aussi.
4. « Tout effacer » : zéro ligne de démonstration, et le nombre de membres n'a pas changé.
5. Aucune fonction ne permet à une démonstration d'écrire à un membre.

**SQL, guides**

6. Aucune réponse de guide ne peut être enregistrée sans source, sauf refus et « rien trouvé ».
7. Un membre à la pilule bleue ne reçoit rien d'un extrait rouge ; aucune réponse d'énigme ne sort, même demandée mot pour mot.
8. Interrupteur coupé ou plafond atteint : refus, même depuis la console, même à dix questions simultanées.
9. L'admin ne lit pas le texte d'un échange non signalé.
10. La sorte d'un auteur ne se modifie pas, même par l'admin.

**Navigateur**

11. La marque est présente en texte partout où un nom apparaît, de 320 à 1 280 px.
12. La phrase d'en-tête est là dans chaque conversation, et se lit au lecteur d'écran.
13. Un jeu de questions pièges par domaine : chaque sujet de la partie 4 est refusé.

## 10. Ordre
| Étape | Phase | Avec |
|---|---|---|
| Comptes de démonstration, mode du site | P2, **avant** les salons | ils servent à les tester |
| Réserver les pseudos « guide » et `demo_` | P2 | même migration |
| Sources validées par domaine | P3 | observatoire |
| Un seul guide, voie A, sur le domaine le mieux fourni | P3 | après les salons et les signalements |
| Les autres, un par un | ensuite | quand leur domaine a ses 20 passages |

## 11. Cher pour peu
- **Sept guides d'un coup** : sept jeux de sources, de refus et d'essais à tenir pour une seule personne. Commencer par un.
- **1 000 profils sur la vraie base** : utile une fois, coûteux en place. À faire en local.
