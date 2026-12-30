# Les publications

> **Plan et maquette seulement** (Ajout 13, 30 décembre 2026), phase P2, sauf les sujets en vue (P3). Rien en base. Écran de la maquette : `#publications` ;
> côté admin : `#gestion`. À construire **après** l'accord, « Mes données », Connexions et les fichiers. **[À VALIDER]** = proposition.

On reprend des usages connus : `@` pour mentionner, `#` pour les sujets, la citation, la réponse. Aucune marque, icône ni code d'un autre réseau.

## 1. Écrire
| Règle | Valeur **[À VALIDER]** |
|---|---|
| Longueur | 500 signes, comptés comme on les voit (un emoji simple compte pour un) |
| Sujets | 3 par publication |
| Mentions | 5 par publication |
| Fichiers | images et PDF seulement, contrôles de [FICHIERS-PARTAGES.md](FICHIERS-PARTAGES.md) |
| Modification | pendant 10 minutes |

- **Compteur** visible pendant la frappe. **Brouillon** gardé sur l'appareil si on quitte la page, effacé à la déconnexion : un téléphone se prête.
- **Aperçu** : toujours montré avant l'envoi, avec qui pourra lire et qui pourra répondre.
- **Modifier** : l'Ajout peut se lire de deux façons. Lecture retenue **[À VALIDER]** : on modifie pendant 10 minutes, la marque « modifié » et sa date
  apparaissent **dès la première modification**, et ensuite on ne peut plus que supprimer. Sinon, un texte déjà repris par d'autres changerait de sens.
- Chaque modification repasse par **toutes** les règles, et ne prévient que les personnes nouvellement mentionnées.
- **Historique** : les anciennes versions servent à la modération seulement. L'admin ne les ouvre que sur signalement, et cette lecture est notée.
- **Supprimer** : la publication disparaît partout, reprises et citations comprises. Il reste « publication retirée ». Le mot ajouté par celui qui cite reste : il
  est à lui. Le texte et les fichiers sont effacés après 30 jours **[À VALIDER]**, le temps qu'un signalement puisse être traité ; s'il est signalé, à la décision.

**Qui peut lire** : tous les membres, ou mes amis. Jamais le web public. Une publication « amis » ne se reprend pas et ne se cite pas.

**Un membre non listé** montre son pseudo dès qu'il publie pour tous. Proposition **[À VALIDER]** : il publie pour ses amis seulement, ou choisit d'abord
d'apparaître dans Pirates. Le site le lui explique avant.

## 2. Mentions
- La liste se complète en écrivant. **La base** la calcule : au moins deux lettres sur le vrai site, cinq noms au plus.
- N'y figurent que les membres listés, actifs, qui acceptent cette mention et n'ont pas bloqué l'auteur.
- Réglage : tout le monde, mes amis, personne. Départ : **mes amis** pour un nouveau membre **[À VALIDER]**.
- **Ne jamais aider à deviner** : inconnu, non listé, refus ou blocage donnent la **même** réponse, « ce nom restera du texte simple ». Même délai, même
  message, aucune erreur différente. La liste est limitée à 30 recherches par minute.
- **Limite honnête** : quelqu'un vu dans Pirates mais absent de la liste refuse la mention, ou a bloqué. On ne peut pas savoir lequel des deux.
- La base garde l'identifiant du membre, pas son pseudo : un changement de pseudo ne casse rien.
- La notification suit [SONS-ET-NOTIFICATIONS.md](SONS-ET-NOTIFICATIONS.md) : regroupée, sans extrait du texte. Une mention ne donne jamais le droit de lire.

## 3. Sujets
**Une seule forme**, calculée par la base : minuscules, accents ramenés, `œ` en `oe`, `π` en `it`. `#Éveil` et `#eveil` sont le même sujet ; `#WAPPπY`
et `#wappity` aussi. De 2 à 30 lettres, chiffres ou `_`, avec une lettre au moins. L'écriture de l'auteur reste affichée.

- **Une page par sujet** : chacun n'y voit que ce qu'il a le droit de lire. Son total public ne compte que les publications ouvertes à tous ; sinon, le
  nombre trahirait celles réservées aux amis.
- **Sujets en vue (P3)**, sur 24 heures, comparés à la semaine : un membre compte **une fois**. Écartés : comptes de moins de 14 jours, comptes sanctionnés,
  guides automatiques, profils « DÉMO », comptes repérés comme robots. Cinq membres différents au moins **[À VALIDER]**.
- **Dans l'observatoire**, deux décisions, toujours avec un motif :

| État | Effet |
|---|---|
| Interdit | la base refuse la publication et donne le motif |
| Hors des sujets en vue | on peut l'écrire, il n'est jamais mis en avant |

**Limite** : `#promo` interdit n'empêche pas `#pr0mo`. On ajoute la variante quand elle apparaît. Pas de chasse automatique : elle bloquerait des mots normaux.

## 4. Interactions
| Geste | Règle |
|---|---|
| Répondre | selon le choix de l'auteur : tout le monde, ses amis, les personnes mentionnées |
| Citer | sa publication, avec celle de l'autre dedans |
| Reprendre | telle quelle, une fois ; annulable |
| Réagir | les cinq signes des salons |
| Épingler | une seule, sur sa page |
| Suite | 10 publications enchaînées au plus **[À VALIDER]** ; chacune passe par les règles |

Les compteurs sont calculés par la base, à partir des lignes réelles. La page ne peut pas en envoyer un. Aucun compteur ne donne d'XP : cela ferait publier
pour gagner.

## 5. Références : notre marque de fabrique
Une publication peut citer **une source déjà validée** : écho, PDF, lien. Elle s'affiche en bas, cliquable, avec son titre et son auteur.

- Source protégée : « **inspiré de** titre, auteur », et l'idée reformulée.
- **Théorie** : la référence montre toujours son verdict. C'est la règle du Décodage, sans exception.
- Le clic suit les droits du lecteur. S'il n'a pas encore accès à la source, il voit le titre et ce qu'il doit faire pour l'ouvrir.
- Pas de recopie : **aucune suite de cinq mots** d'un livre protégé, comme pour les échos.

### Comment la base le voit, sans contenir les livres
1. L'outil local, sur la machine d'Eykem, découpe le PDF en suites de cinq mots et n'envoie que leurs **empreintes**, calculées avec une clé secrète.
2. La base découpe la publication pareil, et compare.
3. Une suite commune : la publication passe **en attente**, visible de son auteur seul. Il peut la reformuler ; sinon l'admin décide.
4. L'auteur est prévenu **avant** d'envoyer.

- **Poids** : un livre de 100 000 mots donne environ 100 000 empreintes, soit 5 à 10 Mo en base (estimation à mesurer). L'offre gratuite a 500 Mo : elle ne
  tiendrait que quelques dizaines de livres. C'est la partie la plus chère de l'Ajout.
- **Expressions courantes** (« il y a un an que ») : une liste les écarte, sinon des phrases banales attendraient sans raison.
- **Ce que cela ne voit pas** : une paraphrase trop proche, une traduction, un texte dans une image, un livre absent de nos sources.
- Le texte du livre n'est jamais dans la base, et le message à l'auteur ne cite jamais le livre.

### Et les énigmes
Une publication ne doit pas donner une réponse. La fonction des échos (`_echo_leaks_answer`) peut servir. **Piège** : refuser clairement confirmerait la réponse.
Le message est donc le même que pour toute mise en attente, et un membre n'a droit qu'à trois mises en attente par jour **[À VALIDER]**.

## 6. Modération et limites
- **Signaler** : sur chaque publication et chaque réponse, avec un motif. On ne dit pas qui a signalé.
- **Bloquer** : ni lecture, ni réponse, ni mention, ni reprise, dans les deux sens. La citation d'un membre bloqué devient « publication non disponible ».
- **Retirée par la modération** : la place reste, avec le motif. Jamais de disparition en silence. L'auteur peut contester.

| Limite, appliquée par la base **[À VALIDER]** | Niveaux 0 à 3 | Dès le niveau 4 |
|---|---|---|
| Publications | 2 par minute, 10 par jour | 5 par minute, 30 par jour |
| Réponses | 5 par minute, 60 par jour | 15 par minute, 200 par jour |
| Reprises | 5 par minute, 20 par jour | 10 par minute, 60 par jour |
| Personnes mentionnées | 10 par jour | 40 par jour |

**Dans l'observatoire** : « À valider » reçoit les publications en attente ; « Signalements » reçoit la publication, la précédente et les réponses autour ;
« Catalogues » tient les sujets. Tout geste demande un motif et va au journal. L'interrupteur « Publications » met tout en pause sans rien effacer.

## 7. Technique
| Table prévue | Contenu |
|---|---|
| `posts` | auteur, texte, lecteurs, qui peut répondre, réponse à, cite, suite de, source, état, dates |
| `post_versions` | anciennes versions ; lisibles par une fonction d'admin seulement |
| `post_topics`, `topics` | sujets normalisés ; état et motif |
| `post_mentions`, `post_reactions`, `post_shares` | une ligne par membre, clé unique |
| `source_prints` | empreintes de cinq mots ; aucun accès depuis le navigateur |

- Aucune écriture directe : une fonction par geste vérifie droits, limites et blocages. La lecture passe par RLS.
- 20 publications à la fois, vignettes seules. Le fil ne bouge jamais seul : « 3 nouvelles » à toucher.
- L'écran de la maquette ne se charge qu'à l'ouverture.

**Tests SQL à écrire** : un non-ami ne lit rien d'une publication « amis », même par le total d'un sujet ; mention d'un inconnu, d'un non-listé et d'un
bloqueur : trois réponses identiques ; compteur envoyé par la page ignoré ; onzième publication du jour refusée ; suppression visible dans les citations ;
`#Éveil` et `#eveil` : une seule ligne ; source de théorie sans Décodage refusée.

## 8. Ordre, et ce qui coûte cher pour peu
1. Écrire, répondre, supprimer, signaler, bloquer, limites, interrupteur.
2. Mentions et sujets. 3. Citer une source. 4. Citer, reprendre, épingler. 5. Empreintes des livres. 6. Sujets en vue.

- **« Reprendre tel quel »** : le geste le plus facile à abuser et le moins utile. Commencer par la citation, qui demande un mot à soi.
- **Sujets en vue** : sans intérêt sous une centaine de membres actifs.
- **Suites** : 500 signes suffisent souvent. À garder pour la fin.
- **Règles et confidentialité** : à compléter en P2, avec une nouvelle version à accepter. Ces textes disent aujourd'hui ce qui est gardé, sans les publications.
