# Les salons

> **Plan et maquette seulement** (Ajout 11, 30 décembre 2026), phase P2. Rien en base. Écran de la maquette : `#salons`.
> À construire **après** l'écran d'accord, « Mes données » et l'onglet Connexions. **[À VALIDER]** = proposition.
> Le SQL complet sera montré à Eykem avant tout lancement.

On reprend des usages connus : liste à gauche, fil au centre, présents à droite. Aucune marque, icône, texte ni code d'une autre
application. Un salon s'appelle un **salon**, un groupe s'appelle un **équipage**. L'onglet « Équipage » de la barre du bas, qui montre
aujourd'hui le fil d'activité, devra donc changer de nom : « Fil » **[À VALIDER]**.

## 1. Les quatre sortes
| Sorte | Qui lit | Qui entre | Qui crée **[À VALIDER]** |
|---|---|---|---|
| Ouvert à tous | tout membre qui a accepté les règles | tout le monde, dès le niveau 0 | l'admin |
| Galaxie ou domaine | ceux qui l'ont rejoint | tout le monde, en un geste | niveau 6, validé par l'admin |
| Équipage | ses membres | sur invitation, dès le niveau 4 | niveau 9 (déjà décidé), avec l'équipage |
| Message direct | les deux amis | les deux amis, dès le niveau 4 | — |

**À savoir** : NIVEAUX.md ouvre la discussion au niveau 4. Ouvrir les salons publics dès le niveau 0 est nouveau. Sinon, un nouveau
membre arrive dans un lieu vide. Il y écrit avec une limite plus basse (partie 5).

Chaque salon a un nom, une description, une icône et un sujet épinglé. Le membre peut le mettre en sourdine ou le quitter.
La base garde son dernier message lu : le compteur de non-lus et la ligne « Nouveaux messages » en viennent.

Sur téléphone, on voit une seule colonne : la liste, puis le fil avec un bouton retour.

## 2. Les rôles, salon par salon
| Droit | Fondateur | Modérateur | Membre | Lecteur seul |
|---|---|---|---|---|
| Lire | oui | oui | oui | oui |
| Écrire, réagir, envoyer un fichier | oui | oui | oui | non |
| Épingler, inviter, exclure | oui | oui | non | non |
| Changer les rôles, fermer | oui | non | non | non |

- La base vérifie le droit **à chaque message**. La page ne fait que cacher ce qui ne servirait à rien.
- Un membre sous sanction devient lecteur seul partout. Il lit le motif et la date de fin à la place du champ de saisie.
- Un fondateur qui part doit nommer un successeur. Sinon, le plus ancien modérateur prend sa place, puis l'admin.

### « L'admin voit tout » : une contradiction, et comment elle est réglée
L'Ajout 11 dit que l'admin voit tout. L'Ajout 15, plus récent, dit qu'il ne lit jamais les messages privés librement et que c'est une
promesse. **L'Ajout 15 l'emporte** :

| Salon | Ce que l'admin voit | Ce qu'il peut faire |
|---|---|---|
| Ouvert, galaxie, domaine | les messages, comme un membre | tout |
| Équipage, message direct | nom, membres, rôles, nombre de messages. **Pas les messages** | reprendre, fermer, exclure |
| Message signalé, partout | ce message, les 5 d'avant et les 5 d'après | décider ; sa lecture est notée |

## 3. Écrire
Répondre en citant, mentionner avec @, réagir, modifier (« modifié »), supprimer, épingler, chercher, ouvrir un fil de réponses.

- **Réactions** : cinq signes au départ. Une liste courte se lit mieux et se modère plus facilement.
- **Modifier** : pendant 24 heures **[À VALIDER]**. Un message signalé garde sa version d'origine pour l'admin.
- **Mention** : ne prévient que si la personne est dans le salon et n'a pas bloqué l'auteur.
- **Brouillon** : gardé dans le navigateur, salon par salon.
- **Défilement** : 30 messages à la fois. Ce qui sort de l'écran n'est plus dessiné ; au-delà de 200, les plus loin sont retirés.
- **« En train d'écrire » et « vu »** : coupés par défaut, et réciproques. Je conseille de **ne pas les construire** : voir partie 8.
- **Alertes** : tout, mentions ou rien, par salon, dans la cloche de l'Ajout 9. Un salon rejoint commence sur « mentions ».

## 4. Fichiers
Exactement [FICHIERS-PARTAGES.md](FICHIERS-PARTAGES.md) : même carte, mêmes contrôles, mêmes refus expliqués. Dans les salons, images et PDF
d'abord. Les autres types restent entre amis pendant le mois d'essai. La vignette seule se charge ; le fichier s'ouvre à la demande.

## 5. Modération
- **Signaler** : sur chaque message, avec un motif. On ne dit pas qui a signalé.
- **Bloquer** : je ne vois plus ses messages, il ne peut plus m'écrire ni me mentionner. Il n'est pas prévenu. Dans un salon ouvert,
  il peut encore lire ce que j'écris : le contraire se remarquerait tout de suite.
- **Retiré par la modération** : une ligne reste à la place du message, pour ne pas laisser de trou.
- Un message supprimé par son auteur disparaît pour tous. S'il est signalé, il est gardé caché jusqu'à la décision.

| Limite, appliquée par la base **[À VALIDER]** | Niveaux 0 à 3 | Dès le niveau 4 |
|---|---|---|
| Messages par minute | 5 | 15 |
| Messages par jour | 60 | 300 |
| Longueur | 1 000 signes | 1 000 signes |
| Mode lent du salon | réglé par le modérateur : 10, 30, 60 ou 300 s | pareil |

## 6. Relier les membres (P3)
Une petite section « Proches de toi » propose un pirate à la fois, avec la raison : domaine commun, ou quiz de l'Ajout 5.

- Il faut avoir dit oui **des deux côtés** pour y apparaître. Coupé par défaut en base.
- « Proposer un contact », « Pas maintenant », ou « Ne plus rien me proposer » : un seul bouton pour se retirer.
- **Un refus ne se voit jamais** : la proposition reste « envoyée » pour celui qui l'a faite, puis s'efface après 14 jours, refusée ou non.
- Jamais de distance ni de position. Trois réponses comparables au moins, comme pour le quiz.

## 7. Technique
Tables prévues :

| Table | Contenu |
|---|---|
| `salons` | sorte, nom, description, icône, sujet, mode lent, état |
| `salon_members` | salon, membre, rôle, alertes, dernier lu |
| `salon_messages` | salon, auteur, texte, réponse à, dates, retiré par |
| `salon_reactions`, `salon_invites`, `member_blocks` | un signe, une invitation, un blocage |

- **RLS** sur toutes les tables. Lecture : seulement si je suis dans le salon, ou s'il est ouvert. **Aucune écriture directe** : tout passe
  par des fonctions (`salon_post`, `salon_join`, `salon_moderate`…) qui vérifient compte actif, règles, rôle, sanction, limites, blocage.
- **Temps réel** : un déclencheur envoie le message dans un canal **privé** du salon, avec `realtime.broadcast_changes()`. Une règle RLS sur
  `realtime.messages` décide qui écoute. Supabase conseille cette voie plutôt que l'écoute directe des tables, qui revérifie les droits pour
  chaque personne à chaque message.
- On n'écoute **qu'un canal** : le salon ouvert. Les compteurs des autres salons se lisent à l'arrivée, puis chaque minute.
- Sans connexion : le fil déjà lu reste affiché, le brouillon est gardé, l'envoi attend et le dit.
- Un salon retiré ferme son canal. Mais un membre exclu peut encore écouter jusqu'au renouvellement de son jeton (1 heure au plus) : la page
  se ferme tout de suite, et la durée exacte est **[À VÉRIFIER]** sur le projet.

### Tests à écrire avant de livrer
1. Un compte non membre, depuis la console, lit la table, appelle les fonctions et écoute le canal : **zéro message**, trois fois.
2. L'admin, avec son code, tente de lire un salon d'équipage : zéro message. Après un signalement : onze messages au plus, et une ligne au journal.
3. Un lecteur seul, un membre sanctionné, un bloqué et un exclu ne peuvent pas écrire.
4. Les limites tiennent si dix messages partent en même temps.

### Durée de conservation **[À VALIDER]**
**12 mois**, puis effacement par la tâche de nuit qui existe déjà (`wappity-effacement`). [STOCKAGE.md](STOCKAGE.md) montre que cela tient jusqu'à environ
1 600 messages par jour. Au-delà, on descend à 90 jours pour les salons ouverts.

Texte prêt pour `POLICY.md` et `confidentialite.html`, à publier **avec** la fonction et la nouvelle version des règles :
> « Tes messages sont gardés 12 mois, puis effacés. Ils ne sont pas chiffrés de bout en bout. Les salons ouverts sont lus par tous les membres.
> Un message privé n'est lu par l'admin que s'il est signalé, avec quelques messages autour, et cette lecture est notée. »

## 8. Ce qui coûte cher pour peu
- **« En train d'écrire »** : une phrase de dix secondes envoie trois ou quatre signaux à tout le salon. C'est trois à quatre fois plus de
  messages temps réel que le message lui-même. **À retirer.**
- **« Vu »** : une écriture en base par personne et par lecture, et une pression pour répondre. **À retirer** ; le compteur de non-lus suffit.
- **Recherche dans tous les salons** : un index de texte alourdit la base. Commencer par la recherche dans un seul salon.

## Sources
[Diffusion depuis la base](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes) ·
[Limites du temps réel](https://supabase.com/docs/guides/realtime/limits)
