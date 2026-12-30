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
- **Risques** : pression entre membres, harcèlement, modération pour une seule personne. « Équipage » nomme déjà le fil d'activité dans ESPACE-PIRATE : trouver un autre mot. **30/12** : « équipage » garde le sens de groupe, l'onglet deviendrait « Fil » (SALONS.md).
- **Dépend de** : l'espace pirate et assez de membres. À revoir dans plusieurs mois.

## Les prototypes
Sur la branche locale `big-bang`, jamais poussée : **Bouclier**, **Ta constellation**, **Mode terminal**.
Coupés par défaut, chacun avec son réglage dans la page `essais.html` de cette branche.

Pour les essayer : `git switch big-bang`, ouvrir http://localhost:8080/essais.html, puis `git switch main` pour revenir.

## Dix propositions du 24/12, à valider par Eykem
Rien n'est construit ni décidé. Les temps sont ceux de **Claude**, pour écrire et tester. Ils ne comptent pas ce qui dépend
d'Eykem : relire, lancer les migrations, créer des comptes.

### P1. Sauvegardes et restauration vérifiée
- **C'est** : une copie automatique et chiffrée de la base et des fichiers, déposée ailleurs que chez Supabase, et un script de restauration vraiment exécuté.
- **Pourquoi** : tout tient sur un projet Supabase et un dépôt GitHub. L'offre gratuite n'a **pas** de sauvegarde automatique : Supabase conseille d'exporter soi-même. Supprimer le projet supprime aussi ses sauvegardes.
- **Place** : `tools/backup/`, lancé par l'ordinateur d'Eykem, et `docs/RESTAURATION.md`.
- **À changer** : rien en base, rien dans les pages. `supabase db dump` (rôles, structure, données), copie des buckets, chiffrement, puis dépôt ailleurs. Rotation : 7 jours, 4 semaines, 6 mois **[À VALIDER]**.
- **Temps** : 30 à 45 min, essai de restauration local compris. Il faut Docker, le mot de passe de la base et un lieu de dépôt.
- **Risques** : l'export contient les empreintes de mots de passe et les secrets de double authentification : **jamais** sur GitHub, même chiffré. L'export oublie les fichiers, les tâches planifiées et les règles posées sur `auth` et `storage` : le script doit les traiter à part. Un membre effacé reste dans les copies jusqu'à leur rotation : à écrire dans la confidentialité.
- **Sans cela** : une fausse manœuvre peut effacer des mois de travail, sans retour. **Une sauvegarde jamais restaurée ne vaut rien** : essai réel tous les trois mois, avec le temps mesuré noté.

### P2. Mode sobre
- **C'est** : un réglage qui remplace fonds animés, galaxies, particules et effets par un fond uni très contrasté, avec les mêmes textes et fonctions.
- **Pourquoi** : téléphones modestes, batterie, fatigue visuelle. Le contraste de « Ma page », lui, est déjà corrigé à part.
- **Place** : à côté du réglage des sons. Il complète la pause du fond et le mouvement réduit.
- **À changer** : rien en base au début : choix gardé dans le navigateur. `fond.js`, `galaxy-text.js`, `root-terminal.js` et `base.css`. Un test de contraste sur tous les titres.
- **Temps** : 20 à 40 min.
- **Risques** : deux apparences à tenir à jour. La détection d'un appareil faible se trompe : proposer le mode, ne pas l'imposer. Il s'active seul uniquement si le système demande moins d'animation.
- **Sans cela** : une partie des membres trouvera le site lent et partira.

### P3. Économie de données et installation hors ligne
- **C'est** : images légères, aucun téléchargement lourd sans prévenir, pages déjà lues consultables sans connexion, site installable.
- **Pourquoi** : beaucoup de connexions sont lentes, coupées ou facturées. Le hub pèse 996 Ko au premier passage. L'installation est aussi la seule voie du push sur iPhone.
- **Place** : remplace l'idée 7 ci-dessus. À faire **après** les imports versionnés (demande 86).
- **À changer** : rien en base. Un manifeste, un service worker, des images réduites.
- **Temps** : 45 à 75 min, surtout pour les essais de mise à jour.
- **Risques** : servir une vieille version : le service worker doit demander d'abord le réseau pour les pages et le code. Les échos lus restent sur l'appareil : les effacer à la déconnexion. Ne jamais garder les réponses du compte.
- **Sans cela** : les membres mal connectés lisent peu, et l'iPhone n'aura jamais de push.

### P4. Suppression et export du compte
- **C'est** : tout télécharger, et tout supprimer, depuis « Mes données ».
- **Pourquoi** : la loi l'exige probablement (à faire confirmer par un juriste), et c'est une marque de respect.
- **Place** : page « Mes données » (Ajout 4). Remplace l'idée 13.
- **À changer** : une table des demandes, une fonction d'export, une tâche quotidienne après 30 jours, un lien signé qui expire.
- **Temps** : 45 à 75 min, tests SQL compris.
- **Risques** : un export volé révèle tout : redemander le mot de passe. Les messages contiennent aussi les mots d'autres personnes : exporter seulement ceux du membre. Le registre en ajout seulement garde un numéro sans lien avec lui. Ce qui est sur une chaîne publique reste.
- **Sans cela** : chaque demande est traitée à la main, et la confiance baisse.

### P5. Mentorat
- **C'est** : un membre de niveau 5 ou plus accompagne un Dormeur ou un Éveillé qui le demande.
- **Pourquoi** : le principe « le collectif », rendu concret.
- **Place** : après les amis et la discussion (P2), et les niveaux (P5).
- **À changer** : tables des mentors et des liens, accord pour voir la progression, badge, signalement, refus si sanction.
- **Temps** : 60 à 90 min, une fois P2 et P5 en place.
- **Risques** : le plus délicat des dix : une relation déséquilibrée, en privé, entre inconnus. Il faut un signalement traité vite, et une seule personne modère. Le pays et la langue ne servent qu'avec accord.
- **Sans cela** : peu de chose au départ : il faut d'abord assez de membres de niveau 5.

### P6. Anti-abus
- **C'est** : des limites par minute, heure et jour, appliquées par la base.
- **Pourquoi** : un premier abus arrive souvent dès l'ouverture.
- **Place** : étend la limite actuelle de 30 événements par minute. Alertes dans l'observatoire.
- **À changer** : une table de compteurs et une fonction commune appelée par chaque action sensible ; un message clair avec le délai d'attente.
- **Temps** : 45 à 75 min, tests SQL compris.
- **Risques** : punir un innocent : la limite fait attendre, ne sanctionne jamais, et l'admin peut la lever. Les connexions et inscriptions passent par Supabase Auth, pas par nos fonctions : régler ses limites et son CAPTCHA. Un verrou par compte permettrait à un tiers de bloquer quelqu'un exprès : préférer un délai croissant.
- **Sans cela** : courriers indésirables, faux comptes et cote faussée, au pire moment.

### P7. Carnet du pirate
- **C'est** : des notes privées, rangées par galaxie et par étape, avec recherche, étiquettes et export.
- **Pourquoi** : écrire aide à comprendre : c'est le but du site.
- **Place** : se fond avec l'idée 5, « Carnet de vérification » : une note simple, ou une note avec sources et verdict.
- **À changer** : une table lisible par son auteur seul, une page, un bouton « Proposer comme écho ».
- **Temps** : 30 à 45 min.
- **Risques** : « jamais par l'admin » est vrai dans le site, mais le propriétaire de la base peut techniquement tout lire. Le dire, ou chiffrer dans le navigateur ; mais alors, un mot de passe oublié perd les notes. Rappeler de ne rien écrire sur une personne privée.
- **Sans cela** : les membres lisent sans rien garder.

### P8. Mode découverte sans compte
- **C'est** : l'entrée, une galaxie, quelques échos et « Le code du pirate », sans rien écrire ni gagner.
- **Pourquoi** : montrer avant de demander.
- **Place** : depuis l'accueil. **Contredit une décision prise** : WAKE_UP est réservé aux comptes qui ont accepté les règles. À trancher.
- **À changer** : le plus sûr : des pages fixes avec des échos choisis à la main, sans aucun accès à la base. Un test prouve qu'un visiteur ne lit aucune table de membres.
- **Temps** : 30 à 45 min.
- **Risques** : montrer une théorie sans son Décodage : seuls des échos documentés. Les outils de La Machine restent fermés.
- **Sans cela** : des curieux repartent avant de comprendre.

### P9. Journal des changements et page d'état
- **C'est** : ce qui a changé, écrit pour des humains, et l'état du site avec ses incidents.
- **Pourquoi** : montrer que le projet vit.
- **Place** : une page publique. TRACABILITE reste interne.
- **À changer** : rien en base : un fichier relu à chaque mise en ligne.
- **Temps** : 15 à 25 min pour le journal ; 30 à 45 min pour la page d'état.
- **Risques** : une page d'état hébergée au même endroit tombe avec le site. Elle doit vivre ailleurs, ou renvoyer aux pages d'état de GitHub et de Supabase.
- **Sans cela** : pour le journal, un peu de confiance ; pour la page d'état, presque rien au départ.

### P10. Trousse de départ
- **C'est** : une page de cinq minutes sur WAPPπY, ROOT, les niveaux, les galaxies, les échos, les butins, les outils et les règles.
- **Pourquoi** : chaque nouveau arrive perdu.
- **Place** : liée à l'accueil et au bouton « ? ». La visite de première entrée existe déjà : la compléter et permettre de la relancer.
- **À changer** : rien en base. Une page et un lien.
- **Temps** : 15 à 25 min, plus la relecture d'Eykem.
- **Risques** : décrire ce qui n'existe pas encore : marquer « bientôt » les niveaux, butins et missions.
- **Sans cela** : les nouveaux abandonnent avant d'avoir compris.

### Ordre de priorité
| Groupe | Ordre | Proposition | Temps de Claude | Raison |
|---|---|---|---|---|
| **Avant l'ouverture** | 1 | P1 Sauvegardes | 30 à 45 min | la seule perte sans retour possible |
| | 2 | P6 Anti-abus | 45 à 75 min | doit exister avant le premier inconnu |
| | 3 | P4 Suppression et export | 45 à 75 min | les droits doivent marcher dès la première donnée |
| | 4 | P10 Trousse de départ | 15 à 25 min | peu de code, grand effet |
| **Peut attendre** | 5 | P2 Mode sobre | 20 à 40 min | confort réel, rien de bloquant |
| | 6 | P8 Mode découverte | 30 à 45 min | demande de revoir une décision |
| | 7 | P3 Hors ligne | 45 à 75 min | après les imports versionnés |
| | 8 | P7 Carnet | 30 à 45 min | utile quand il y a du contenu à lire |
| | 9 | P9 Journal des changements | 15 à 25 min | commence avec la première mise en ligne |
| | 10 | P5 Mentorat | 60 à 90 min | attend P2, P5 et assez de membres |
| **À abandonner** | — | P9 Page d'état maison | 30 à 45 min | elle tombe avec le site ; deux liens suffisent |

**J'écarterais aussi trois morceaux** :
- la **détection automatique d'un appareil faible** (P2) : trop d'erreurs, une proposition suffit ;
- le **garde-fou par pays et par jour** (P6) : il punirait tout un pays un jour d'affluence, et le pays n'est qu'indicatif ;
- le **verrou de compte après des échecs** (P6) : il permet de bloquer quelqu'un exprès.

### Toujours ouvert avant le lancement
1. **Cache de GitHub Pages** : imports versionnés (demande 86).
2. **Confirmation par email**.
3. **Version finale des règles**, relue par une personne compétente en droit.
4. **Suppression des comptes de test**.

Source : [Supabase, sauvegardes de la base](https://supabase.com/docs/guides/platform/backups).
