# L'observatoire : la gestion complète

> **Plan et maquette** (Ajout 15, 30 décembre 2026), puis construction au fur et à mesure. Écran : `#gestion` ; l'écran `#observatoire`, déjà montré, reste.
> **[À VALIDER]** = proposition.

**Règle** : aucune fonction n'est livrée sans sa gestion ici. Ce qui se règle se règle depuis l'admin, jamais dans le code.

## 1. Deux files
**À valider** et **Signalements**, pour tous les objets : échos, butins, sources, publications, messages, fichiers, personnages, photos, certifications,
demandes d'équipage. Un filtre par type.

- Chaque ligne montre le contexte, l'auteur, la date et le motif.
- Trois gestes : valider, refuser avec un motif **montré au membre**, mettre en attente (« en cours d'examen »).
- Les tables d'aujourd'hui (`image_reports`, `alerts`, échos) restent. Une fonction les réunit ; on ne déplace aucune donnée.
- Plusieurs signalements du même objet font une seule ligne, avec leur nombre.

## 2. La fiche d'un membre
Une seule page : profil, niveau, connexions, butins, publications, signalements reçus et envoyés, sanctions, équipages, en ligne ou non.

| Geste | Garde-fou |
|---|---|
| Avertir, geler l'XP, suspendre | motif, visible du membre |
| Baisser d'un niveau | triche prouvée, preuve décrite, phrase à recopier |
| Droit de créer, badge | motif ; un refus de badge s'explique |

- **Ouvrir une fiche est noté**, et le membre le voit dans « Mon historique ».
- Les messages privés n'y sont pas, et aucun bouton ne les ouvre.
- Les signalements qu'il a **envoyés** sont visibles de l'admin seul, pour repérer un abus. Jamais des autres membres.

## 3. Catalogues sans déploiement
Quiz, pièces de personnages, salons et rôles, sujets interdits, pays par fonction, niveaux et conditions, sources et flux.

- Chaque modification est datée, journalisée et **annulable** : on garde l'ancienne valeur, et annuler crée une nouvelle ligne.
- Une seule table de versions pour tous : catalogue, clé, avant, après, date. Gardée 12 mois **[À VALIDER]**.
- **Niveaux** : durcir une condition ne fait jamais redescendre un membre. La base refuse une échelle qui n'est plus croissante.
- **Sujets interdits** : le mot bloqué n'est pas montré au membre ; il lit la règle concernée.

## 4. Interrupteurs
Salons, publications, création de butins, fichiers, carte des amis, quiz, notifications, terminal, portefeuilles (déjà dans « Réglages », PORTEFEUILLES.md §2), et tout le site.

- Couper **met en pause et n'efface rien**. Le membre lit une phrase claire, écrite d'avance.
- La **base** refuse l'action : cacher le bouton ne suffit pas.
- Maintenance : l'admin garde l'accès, la page de règles et la confidentialité restent ouvertes. Une phrase à recopier.
- La purge de nuit continue même en maintenance : c'est un engagement envers les membres.

## 5. Tableau de bord et alertes
Chiffres du jour et courbes : membres, connexions, pays, salons, publications, butins, signalements, erreurs. On réutilise les graphiques de l'admin.

| Alerte | Seuil proposé **[À VALIDER]** |
|---|---|
| Afflux d'inscriptions | 20 en une heure |
| Pic de signalements | 10 en un jour |
| Erreurs répétées | 15 en dix minutes |
| Purge de nuit en retard | plus de 30 heures |
| Stockage | 60 % occupés |

- Résumé une fois par jour, export CSV. Les alertes arrivent dans la cloche de l'Ajout 9.
- **Un pays avec moins de cinq membres** s'affiche « autre », pour ne désigner personne.
- **Limite** : la cloche ne sonne que si l'admin ouvre le site. Un email demanderait un service d'envoi ; à voir avec le SMTP.
- **Erreurs** : compter les erreurs du navigateur demande une petite table neuve : page, message court, date. Sans nom ni contenu.

## 6. Garde-fous
- Rôle admin et double authentification, vérifiés par la base à chaque appel.
- Chaque lecture de donnée personnelle est journalisée et visible du membre concerné.
- Phrase à recopier pour ce qui ne s'annule pas.
- **Aucune action de masse** sans un second accord explicite : la première demande la prépare et montre le nombre de membres touchés, une seconde la lance,
  avec un nouveau code. Comme il n'y a qu'un admin, c'est lui deux fois, avec 10 minutes d'écart au moins **[À VALIDER]**.
- Le journal ne s'efface pas depuis l'observatoire.

### La promesse sur les messages privés
> L'admin ne lit **jamais** les messages privés librement. Il ne voit qu'un message signalé, avec son contexte, et cette lecture est journalisée.

**Écrite le 30/12/2026** dans `POLICY.md` et `regles.html`. La version des règles ne change pas : le texte limite l'admin et ne collecte rien de plus.
À confirmer par la personne compétente en droit.

- La fonction de lecture exige un numéro de signalement ouvert. Elle rend ce message, cinq avant et cinq après, et écrit au journal **dans la même opération**.
- **Ce que cela ne couvre pas** : le propriétaire du projet Supabase peut toujours lire la base par l'éditeur SQL. Seul un chiffrement de bout en bout
  l'empêcherait, mais il rendrait les signalements et la recherche bien plus difficiles. La règle le dit donc clairement aux membres.

## 7. Ordre de construction
| Avec | On livre |
|---|---|
| Connexions (P2) | fiche d'un membre, lecture notée |
| Fichiers et salons (P2) | les deux files, interrupteurs correspondants, stockage |
| Quiz, carte (P3) | catalogues du quiz et des pays |
| Butins (P4) | validation des butins |
| Missions (P5) | niveaux et conditions |

**À faire d'abord : les interrupteurs.** C'est peu de travail, et ils protègent tout ce qui vient ensuite.
**Cher pour peu** : le tableau des erreurs du navigateur, et les catalogues modifiables tant qu'un seul admin les change deux fois par an. Commencer par les sujets
interdits et les sources.
