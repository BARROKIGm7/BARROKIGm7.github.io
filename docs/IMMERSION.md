# Immersion, tempo et objets

> **Plan, puis application progressive** (Ajout 14, 30 décembre 2026). Les parties 1, 2, 5 et 6 disent ce qui est **déjà fait**.
> **[À VALIDER]** = proposition. Principe d'Eykem : « la fluidité EST l'immersion ».

## 1. Le tempo
Une seule liste de durées, en haut de `assets/css/base.css`. **Fait pour tous les styles**, vérifié par `tests/tempo.test.mjs`.

| Variable | Durée | Pour |
|---|---|---|
| `--tempo-touch` | 120 ms | appui, survol, focus |
| `--tempo-state` | 200 ms | un état qui change |
| `--tempo-panel` | 350 ms | un panneau qui s'ouvre |
| `--tempo-max` | 600 ms | la plus longue animation ordinaire |
| `--tempo-ease` | courbe douce à la fin | partout |

**Trois grands moments** ont le droit d'être plus longs : le portail (1,3 s, puis 7 s de voyage), la pilule (1,5 s), et plus tard le passage de niveau.
Les boucles de décor (respiration, curseur, anneaux) ont leurs propres variables.

**Pas encore fait** : des durées restent écrites dans le JavaScript (`hub-arrival.js`, `wake.js`, `portal.js`, `boot.js`, `hub.js`). La règle n'est donc
tenue que pour le CSS. Suite proposée : un petit module `lib/tempo.js` qui lit ces variables. Les délais de saisie (200 à 300 ms) ne sont pas des animations.

## 2. Les règles d'animation
- Seulement `transform` et `opacity`. Les transitions de couleur, de bordure, d'ombre et de taille ont été retirées du CSS. **Fait**.
- Une animation ne bloque jamais une action : on peut cliquer pendant.
- Rien ne tourne hors de l'écran ni onglet caché.
- Tout s'efface en mouvement réduit, et plus tard en mode sobre (idée P2 de l'Ajout 10, pas encore construite).
- **Économie de données** : si le navigateur la demande, les photos des lettres galactiques ne se chargent plus. **Fait**.

## 3. Tout répond tout de suite
| Moment | Règle |
|---|---|
| Appui | le bouton s'enfonce un peu en 120 ms. **Fait** pour `.button` |
| Envoi | le résultat s'affiche aussitôt, marqué « envoi… » ; si la base refuse, il revient en arrière et dit pourquoi |
| Attente | la forme de ce qui arrive, pas un rond qui tourne. Montré dans `#mon-hub` |
| Panne | une phrase et « Réessayer », le reste de la page marche |

**Exception** : jamais d'affichage en avance pour une sanction, un effacement, un quota, un gain d'XP ou un butin. Là, la base répond d'abord.

## 4. Les objets
Neuf sortes : écho, butin, publication, fichier, source, personnage, membre, salon, mission. Les mêmes attributs :

| Attribut | Exemple |
|---|---|
| titre, auteur, date | « Boussole du Néant », demo_lyra, 24/12 |
| type, galaxie, étiquettes | butin, WAKE_UP, « astronomie » |
| état | brouillon, en attente, validé, refusé, retiré |
| visibilité | moi, amis, équipage, membres |

- **Une carte et une fiche** pour tous. Chaque sorte n'ajoute que son aperçu et une ou deux lignes.
- **Une recherche, un jeu de filtres et de tris** : date, type, auteur, galaxie, étiquette, cote, niveau.
- **Une file de validation** : voir [OBSERVATOIRE.md](OBSERVATOIRE.md).
- **En base** : pas de grande table unique. Chaque sorte garde sa table et ses règles RLS ; une vue commune rend les mêmes colonnes. Une seule table
  mélangerait des droits très différents, et une erreur ouvrirait tout.

## 5. D'un écran à l'autre
- Les pages sont séparées : le fond galactique redémarre à chaque changement de page. Le garder demanderait un site d'une seule page, donc une réécriture.
  Autre voie : les transitions de page du navigateur (`@view-transition`), qui fondent un écran dans l'autre en deux lignes de CSS, sans rien casser
  ailleurs. À essayer et à mesurer avant de l'adopter.
- La position dans une liste et les brouillons sont gardés quand on revient.
- Sons de l'Ajout 9 : coupés par défaut, toujours doublés par un signe visible.

## 6. Mesures du 30 décembre 2026
**Conditions** : téléphone de 390 × 844, première visite, 1,6 Mbit/s, 150 ms de délai, processeur ralenti 4 fois, fichiers compressés comme chez GitHub Pages.
Les réponses de Supabase sont simulées et non comptées. Les vrais temps seront donc un peu plus longs.

| Page | Au départ | En défilant | Fichiers | Affichage utile |
|---|---|---|---|---|
| 404 | 88 Ko | 88 Ko | 10 | 0,5 s |
| Confidentialité | 99 | 99 | 13 | 0,6 |
| Règles | 104 | 104 | 14 | 0,7 |
| Accueil | 175 | 175 | 21 | 0,6 |
| Connexion | 194 | 194 | 29 | 0,6 |
| Premiers pas | 190 | 190 | 30 | 1,7 |
| WAKE_UP | 194 | 194 | 30 | 2,1 |
| **Hub** | 221 | **382** (703 sur ordinateur, photos de 1024 px) | 48 | 2,2 |
| Ma page | 216 | 216 | 40 | 2,6 |
| Pirates | 206 | 206 | 38 | 2,2 |
| Page d'un pirate | 201 | 206 | 37 | 2,2 |
| Observatoire | 219 | 219 | 43 | 2,1 |
| Maquette de l'admin | 135 | 135 | 24 | 0,5 |
| Maquette pirate | 164 | 164 | 33 | 2,6 |

**Écrans de la maquette chargés à l'ouverture**, en plus de la page (compressés) :

| Écran | Poids ajouté |
|---|---|
| Mon hub | 14 Ko |
| Gestion | 16 Ko |
| Personnage | 12 Ko |
| Carte des amis | 23 Ko |
| Salons | 19 Ko |

Chacun compte les personnages (12 Ko), chargés une seule fois.

### Images par seconde
Défilement continu de 6 secondes, Chrome sans carte graphique, donc un cas sévère. Mesuré avec les photos d'origine, avant l'allègement du CSS.

| Page | Processeur normal | Ralenti 4 fois | Ralenti, mouvement réduit |
|---|---|---|---|
| Hub | 58 | **40** | 57 |
| Ma page | 59 | **47** | 58 |
| Pirates | 60 | **54** | 60 |

**Le but de 60 n'est pas atteint** sur un processeur lent. La différence vient des décors animés : fond galactique et photos dans les lettres.

### Plafonds proposés **[À VALIDER]**
| Famille | Au départ | En défilant | Affichage utile |
|---|---|---|---|
| Pages de texte | 130 Ko | 130 Ko | 1,5 s |
| Accueil, connexion | 220 | 220 | 1,5 |
| Pages de compte | 250 | 400 | 3 |
| Maquettes | 200 | 200 | 3 |

`tests/poids.test.mjs` échoue au-delà. Le poids est vérifié à chaque fois ; le temps, avec `TEMPS=1`, car il dépend de la machine.

## 7. Ce qui coûte cher pour peu
1. **Les photos dans les lettres du hub** : réglé le 30/12, à la demande d'Eykem. Deux tailles : 640 px (162 Ko les quatre) sur téléphone, 1024 px
   (482 Ko) sur tablette et ordinateur. C'est la taille de l'écran qui décide, pas sa densité, sinon presque tous les téléphones prendraient la grande.
   Le plafond de 400 Ko se mesure sur téléphone. Prix à payer : un détail un peu moins fin sur les téléphones denses.
2. **La chaîne de modules** : une quarantaine de petits fichiers se découvrent l'un après l'autre. Une balise `modulepreload` par fichier devrait raccourcir
   l'attente des pages de compte sans rien retirer. C'est ma première proposition ; à mesurer.
3. **Trois graisses de police** : 64 Ko. Deux suffiraient sans doute.
4. **`supabase.js`** : 56 Ko, le plus gros fichier. Nécessaire ; gardé.
