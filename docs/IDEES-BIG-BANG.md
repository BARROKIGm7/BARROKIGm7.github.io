# Le big bang des idées

Des idées à étudier, pas des décisions. **Rien ici ne rejoint le site sans le feu vert d'Eykem.**
Note sur 10 : ce que ça apporte aux membres, rapporté au coût et aux risques. Coût : petit (une étape courte),
moyen (une étape complète avec base), grand (plusieurs étapes).

## Classement
| Rang | Idée | Note | Coût | Prototype |
|---|---|---|---|---|
| 1 | Bouclier | 9 | petit | oui |
| 2 | Ta constellation | 9 | petit, puis moyen | oui |
| 3 | Mode terminal | 8,5 | petit | oui |
| 4 | Bibliothèque de l'Alchimiste | 8 | moyen | non |
| 5 | Carnet de vérification (nouvelle) | 8 | moyen | non |
| 6 | Signal du jour | 7,5 | moyen | non |
| 7 | Application installable | 7 | petit | non |
| 8 | Rite de transmutation | 7 | petit | non |
| 9 | Vrai ou truqué (nouvelle) | 7 | moyen | non |
| 10 | Cloche de notifications | 6,5 | moyen | non |
| 11 | Transmissions interceptées | 6 | moyen | non |
| 12 | Rapport hebdomadaire | 6 | moyen | non |
| 13 | Export de mes données (nouvelle) | 6 | petit | non |
| 14 | Équipages | 5 | grand | non |

## Les idées
« Place sur ROOT » : l'étape où l'idée prend son sens.

### 1. Bouclier — 9/10
- **Apporte** : vérifier ses mots de passe contre les fuites connues et cocher les gestes qui protègent. Utile le premier jour, sans attendre de contenu.
- **ROOT** : 03 LEARNING.
- **Coût** : petit. La CSP autorise déjà `api.pwnedpasswords.com`.
- **Risques** : inspirer une fausse sécurité ; il faut dire qu'un mot de passe absent des fuites peut rester faible. Le mot de passe ne sort jamais : cinq caractères de son empreinte seulement.
- **Dépend de** : pour l'XP, un nom ajouté à `_tools()` (migration 0011). L'XP récompense l'ouverture, jamais une case cochée : la base ne peut pas vérifier un geste.

### 2. Ta constellation — 9/10
- **Apporte** : une progression qu'on voit ; chaque membre a son ciel.
- **ROOT** : toutes les étapes, une étoile par étape franchie.
- **Coût** : petit avec les niveaux et les badges ; moyen avec les échos.
- **Risques** : promettre des étoiles qu'on ne peut pas gagner. Une étoile éteinte dit toujours comment l'allumer.
- **Dépend de** : les échos découverts ne sont pas enregistrés aujourd'hui : il faudrait une table et une fonction, et une règle pour dire quand un écho est « découvert ».

### 3. Mode terminal — 8,5/10
- **Apporte** : l'esprit du site au clavier : `aide`, `qui-suis-je`, `root`, `echo`, `galaxie`.
- **ROOT** : 01 WAKE UP, et un lieu naturel pour des indices plus tard.
- **Coût** : petit. Remplace le « terminal caché » prévu à l'étape 12.
- **Risques** : gêner les lecteurs d'écran ou la saisie. Il s'ouvre donc par un bouton visible, jamais par un raccourci seul.
- **Dépend de** : rien. Aucune commande ne donne un droit : la base décide toujours.

### 4. Bibliothèque de l'Alchimiste — 8/10
- **Apporte** : les sources, les Décodages d'Eykem, et où lire les vrais livres légalement (domaine public, bibliothèques, éditeurs).
- **ROOT** : 02 QUESTION.
- **Coût** : moyen ; la table `sources` existe, avec le lien légal.
- **Risques** : droits d'auteur : jamais de PDF ni de lien douteux ; chaque lien vérifié.
- **Dépend de** : étapes 7 et 8, et du temps d'écriture d'Eykem. À construire comme l'entrée de WAKE_UP, pas à côté.

### 5. Carnet de vérification — 8/10 (nouvelle)
- **Apporte** : une affirmation, ses sources, sa date, un verdict : la méthode du Décodage, entre les mains du membre.
- **ROOT** : 02 QUESTION et 04 BUILD.
- **Coût** : moyen. D'abord dans le navigateur, puis en base.
- **Risques** : des notes sur des personnes réelles ; le carnet reste privé et les règles le rappellent.
- **Dépend de** : rien pour une version locale.

### 6. Signal du jour — 7,5/10
- **Apporte** : une raison de revenir : une épreuve courte, une série de jours.
- **ROOT** : 03 LEARNING.
- **Coût** : moyen : table des épreuves, réponse hachée, un essai par jour, jour calculé par la base.
- **Risques** : la série peut culpabiliser : un jour manqué par semaine pardonné. Il faut surtout écrire des épreuves : environ 60 avant de lancer.
- **Dépend de** : l'admin (étape 4) et la mécanique des énigmes.

### 7. Application installable — 7/10
- **Apporte** : une icône sur le téléphone, des pages lisibles hors ligne.
- **ROOT** : aucune.
- **Coût** : petit, déjà prévu à l'étape 12.
- **Risques** : garder une vieille version en mémoire. À faire seulement après les imports versionnés (demande 86). Jamais de donnée de compte gardée.
- **Dépend de** : la mise en ligne.

### 8. Rite de transmutation — 7/10
- **Apporte** : un passage de niveau qui compte : noir, blanc, jaune, rouge, puis le nouveau titre.
- **ROOT** : chaque passage.
- **Coût** : petit.
- **Risques** : les mêmes couleurs disent déjà l'état d'un travail dans l'admin ; flashs à éviter ; passable, version fixe en mouvement réduit.
- **Dépend de** : les noms et règles des niveaux, qu'Eykem doit écrire.

### 9. Vrai ou truqué — 7/10 (nouvelle)
- **Apporte** : reconnaître un faux message, une fausse page, une image sortie de son contexte ; l'explication compte plus que le score.
- **ROOT** : 02 QUESTION.
- **Coût** : moyen, surtout l'écriture.
- **Risques** : ne jamais imiter une vraie marque : exemples inventés et marqués.
- **Dépend de** : peut partager la base du Signal du jour.

### 10. Cloche de notifications — 6,5/10
- **Apporte** : savoir qu'une galaxie ouvre ou qu'une demande a reçu une réponse.
- **ROOT** : aucune.
- **Coût** : moyen : table, RLS, écran.
- **Risques** : le bruit. Seulement ce qui concerne le membre, et réglable.
- **Dépend de** : du contenu à annoncer ; trop tôt aujourd'hui.

### 11. Transmissions interceptées — 6/10
- **Apporte** : la surprise : un faux terminal surgit avec un indice ou un jeton.
- **ROOT** : 04 BUILD, dans la suite du terminal de ROOT.
- **Coût** : moyen : la base tire au sort et vérifie le jeton.
- **Risques** : interrompre une lecture ; ressembler à une vraie attaque. Rare, annoncé comme un jeu, jamais au milieu d'un formulaire.
- **Dépend de** : les jetons de jeu et le Labyrinthe (étape 10).

### 12. Rapport hebdomadaire de l'observatoire — 6/10
- **Apporte** : à Eykem, l'essentiel de la semaine sans ouvrir l'admin.
- **ROOT** : aucune.
- **Coût** : moyen : n8n à héberger et à tenir à jour.
- **Risques** : une clé puissante confiée à n8n. Une fonction qui ne rend que des totaux, sans nom ni email, avec un accès à elle seule.
- **Dépend de** : l'admin et des membres. Commencer par un bouton « Résumé de la semaine » dans l'admin suffirait.

### 13. Export de mes données — 6/10 (nouvelle)
- **Apporte** : un bouton qui télécharge tout ce que WAPPπY sait de moi : la transparence qu'on enseigne, appliquée à nous.
- **ROOT** : 01 WAKE UP.
- **Coût** : petit : la RLS laisse déjà chacun lire ses lignes.
- **Risques** : un appareil partagé ; prévenir avant de télécharger.
- **Dépend de** : rien. Utile aussi pour les droits décrits dans la page Confidentialité.

### 14. Équipages — 5/10
- **Apporte** : de l'entraide, à cinq.
- **ROOT** : 05 MASTER.
- **Coût** : grand : invitations, départs, signalements, modération.
- **Risques** : pression entre membres, harcèlement, modération pour une seule personne. « Équipage » nomme déjà le fil d'activité dans ESPACE-PIRATE : trouver un autre mot.
- **Dépend de** : l'espace pirate et assez de membres. À revoir dans plusieurs mois.

## Les prototypes
Sur la branche locale `big-bang`, jamais poussée : **Bouclier**, **Ta constellation**, **Mode terminal**.
Coupés par défaut, chacun avec son réglage dans la page `essais.html` de cette branche.

Pour les essayer : `git switch big-bang`, ouvrir http://localhost:8080/essais.html, puis `git switch main` pour revenir.
