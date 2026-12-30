# État du projet — 23 décembre 2026

À lire en premier pour reprendre le travail. Le détail des demandes est dans [TRACABILITE](TRACABILITE.md),
les étapes dans [PROMPTS](PROMPTS.md), l'architecture dans [ARCHITECTURE](ARCHITECTURE.md).

## Objectif
Un site libre et gratuit d'**éveil** et de **cybersécurité défensive** : WAKE_UP (des sources en couches, avec leur
Décodage), La Machine (des outils dans le navigateur) et Le Labyrinthe (des énigmes). Site statique sur GitHub
Pages, comptes et règles d'accès dans Supabase.

## Où on en est
| Étape | État |
|---|---|
| 1 à 3d : socle, comptes, Discord, univers, portail, pilules, hub, Ma page | codées et testées avec un Supabase simulé ; essais réels à finir |
| 4a : maquette de l'admin | faite, remplacée par `admin.html` |
| 4b et 4c : admin réelle | faites en local, **0012 à lancer par Eykem** |
| 5 : Dork Builder | pas commencée |
| 6 : mise en ligne | pas commencée ; aucun dépôt distant, rien n'a été poussé |
| Espace pirate, P1 : liste, page publique, recherche | faite en local, 0013 et 0014 lancées le 25/12, **0015 (connexions) le 30/12**, contrôle « oui / oui » |
| 7 à 12, et la suite de l'espace pirate | pas commencées |

Le site n'a donc **pas encore de contenu** : les trois galaxies sont marquées « bientôt ».

**Vérifié le 23/12** : suite `node --test` complète, 255 vérifications SQL sur une base locale, parcours dans Chromium
(360, 768, 1280, 1920 px, clavier, mouvement réduit) et Firefox (360 et 1280 px).
**Jamais vérifié** : Safari, un vrai téléphone, un vrai lecteur d'écran, la vraie base après 0006.

## Architecture
```
navigateur ── pages HTML + modules ES (assets/js), sans build
     ├── Supabase : Auth, Postgres (RLS + fonctions RPC), Storage privé
     └── api.pwnedpasswords.com : autorisé par la CSP, pas encore utilisé
```
| Dossier | Contenu |
|---|---|
| `*.html` | accueil, connexion, finaliser, pilules, hub, Ma page, règles, confidentialité, 404, admin, maquette de l'admin |
| `assets/js/` | un fichier par page ou par panneau ; logique pure et testée dans `lib/` |
| `assets/css/` | `base.css` pour tout le site, `admin.css` pour l'observatoire |
| `supabase/migrations/` | 0001 à 0015, à lancer dans l'ordre, une seule fois chacune |
| `supabase/checks/` | `sante.sql` : la vraie base est-elle comme prévu ? Lecture seule |
| `supabase/tests/`, `tests/` | tests SQL ; tests Node et navigateur |
| `tools/` | serveur local, extraction des échos |
| `private/` | PDF, comptes de test, audit : jamais dans git |

## Ce qui marche
- Inscription par email ou Discord, 18 ans, règles versionnées, sondage, mot de passe oublié.
- Choix de la pilule, rouge définitive ; hub avec profil, ROOT, Sland verrouillée, Galaxies.
- Terminal de ROOT (pilule rouge, lignes « DÉMO »), navigation, arrivée en douceur.
- Ma page : personnage, photo, pseudo, bio, visibilité ; badge « Vérifié ».
- Univers vivant et échos validés seulement ; son coupé par défaut.
- Base : RLS sur les 15 tables, journal de 12 mois, règle du Décodage, énigmes hachées, XP.

## Problèmes ouverts
| Gravité | Problème | Quand |
|---|---|---|
| important | l'XP se gagne en inventant des noms d'outils | lancer `0011_outils_connus.sql` |
| important | l'admin ne demande pas encore de second code | fait : lancer `0012_observatoire.sql` |
| important | l'adresse email de l'auteur est dans l'historique git | avant le premier push |
| important | imports non versionnés : risque de mélanger deux versions | avant la mise en ligne |
| mineur | Guide et « ? » absents de l'accueil, de la connexion et des pilules | demande 77 |
| mineur | la barre de navigation s'affiche pendant le sondage, les 18 ans et un compte suspendu | à décider |
| mineur | hub : 996 Ko au premier passage, dont 482 de photos | à décider |

## Décisions prises
Voir la fin de [CLAUDE.md](../CLAUDE.md). Les plus structurantes : Supabase plutôt qu'un serveur ; la sécurité dans la
base ; pilule rouge sans retour ; pas de recherche sur une personne ; ROOT et les niveaux 0 à 12 sont reliés
(24/12, voir docs/NIVEAUX.md) ; rien ne flotte sans la validation d'Eykem.

## Décisions qui reviennent à Eykem
| Sujet | Recommandation |
|---|---|
| **Niveaux 0 à 12** : noms et passages | garder l'XP pour cette échelle, avec des paliers qui montent doucement ; les six titres actuels restent les premiers |
| **7 niveaux par étape de ROOT** | les faire passer par des actions (lire, vérifier, construire), pas par l'XP : sinon les deux échelles diraient la même chose |
| **Ce qui ouvre les personnages** (1, 3, 5) | l'échelle 0 à 12 : rien ne change pour les membres |
| **Niveau 7 des butins** | décidé le 25/12 : niveau 7 et compte confirmé. L'ancienne exigence du badge « Vérifié » est **remplacée le 25/12** ; « droit de créer » donné par l'admin pendant le test |
| **Sland et l'autre dimension** | l'ouvrir quand les six étapes de ROOT sont finies ; condition et texte donnés par la base |
| **Base ou Polygon** | Base Sepolia pour l'essai ; frais et outils à comparer de nouveau avant de choisir. Aucun argent réel sans avis d'un juriste |
| **Maquette de l'admin**, sombre ou clair | valider, et rester en sombre : l'univers en fond est sombre |
| **Texte des règles** | relecture par une personne compétente en droit avant d'ouvrir les inscriptions |
| **Licence** | MIT pour le code, CC BY-SA 4.0 pour les textes |
| **Classement public** | non au départ ; plus tard, sur volontariat |
| **Email dans l'historique git** | réécrire l'auteur avec l'adresse « noreply » de GitHub avant le premier push, quand c'est encore sans conséquence |
| **Barre de navigation sur les panneaux d'entrée** | la cacher |

## Mise en ligne (étape 6) : la liste
Rien de tout cela n'est fait.

**Avant de pousser**
- [ ] Migrations lancées jusqu'à 0015, puis `sante.sql` sans MANQUE.
- [ ] Version finale des règles relue ; si elle change, nouvelle version dans la base **et** dans `config.js`.
- [ ] Imports versionnés (demande 86) : GitHub Pages garde les fichiers en cache quelques minutes.
- [ ] Adresse email de l'auteur git décidée.
- [ ] `node --test` : tout passe, dont `tests/pages.test.mjs` (secrets, CSP, liens).
- [ ] Maquette de l'admin : la garder (données inventées, non indexée) ou la retirer.
- [ ] Liste exacte des fichiers montrée à Eykem, puis son accord pour pousser.

**Dans Supabase**
- [ ] « Confirm email » réactivé, avec un vrai envoi d'emails (SMTP) : sans lui, très peu d'emails partent.
- [ ] Site URL `https://barrokigm7.github.io` et Redirect URL `https://barrokigm7.github.io/**`.
- [ ] Limites d'inscription et de connexion relues ; CAPTCHA si besoin.
- [ ] Double authentification activée dans `admin.html`, avec un second appareil.
- [ ] Comptes de test supprimés, par Eykem.

**Dans GitHub**
- [ ] Pages : branche `main`, dossier racine ; HTTPS forcé.
- [ ] « Private vulnerability reporting » activé : `security.txt` et les règles y renvoient.
- [x] Admin non indexée : `noindex`, et `/admin/` retiré de `robots.txt`.

**Après**
- [ ] Une adresse fausse montre bien la page 404.
- [ ] Inscription, email, Discord, pilule et déconnexion essayés en vrai, sur ordinateur et téléphone.
- [ ] Aucune erreur dans la console.

## Prochaine action
`0015_connexions.sql` est lancée (30/12). Eykem lance `supabase/checks/sante.sql` (352 lignes OK), se donne
le rôle admin et active son code dans `admin.html`. Ensuite : étape 5, La Machine.
