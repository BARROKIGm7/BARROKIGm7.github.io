# Personnages, carte des amis, widgets et défis

> **Plan et maquette seulement** (Ajout 12 et sa correction, 30 décembre 2026). Rien en base. Écrans : `#personnage`, `#globe`, `#mon-hub`.
> **[À VALIDER]** = proposition.

## 1. Les personnages (P2)
### Style retenu
| | |
|---|---|
| Nom | **Jonna** |
| Auteur | DiceBear |
| Licence | **CC0 1.0**, lue dans la définition du style et dans la licence du paquet `@dicebear/styles` 11.2.1 |
| Lien | https://www.dicebear.com/styles/jonna/ |
| Crédit exigé | non. Donné quand même dans [CREDITS.md](CREDITS.md) et sous l'atelier |

**Pourquoi pas Open Peeps, que tu citais ?** Il est aussi en CC0 et très beau. Mais ses têtes sont d'un seul bloc : on ne peut pas changer la bouche
et les yeux séparément, donc pas de pose simple. Jonna a des yeux, une bouche et des sourcils séparés, des couleurs nommées, 47 coiffures dont
afro, locs, tresses, voile et turban, un appareil auditif et le vitiligo.

**Sa limite** : c'est un buste. Pas de silhouette entière ; la « silhouette » règle la largeur des épaules.

| Comparé | Licence | Définition compressée | Un personnage, brut | Verdict |
|---|---|---|---|---|
| **Jonna** | CC0 | 17 Ko | 7,2 Ko | **retenu** |
| [Open Peeps](https://www.openpeeps.com/), Pablo Stanley | CC0 | 93 Ko | 10,7 Ko | plus lourd, expressions d'un bloc |
| [Notionists](https://heyzoish.gumroad.com/l/notionists), Zoish | CC0 | 62 Ko | 7,7 Ko | noir et blanc |
| Lorelei, Lisa Wischofsky | CC0 | 36 Ko | 6,0 Ko | noir et blanc |
| Pixel Art, DiceBear | CC0 | 4 Ko | 2,3 Ko | le plus léger, mais peu expressif |
| [Humaaans](https://www.humaaans.com/), Pablo Stanley | CC0 | — | — | corps entiers, à découper à la main |
| [Kenney](https://kenney.nl), personnages modulaires | CC0 | — | — | bon second choix pour des corps entiers |
| Multiavatar | licence propre, avec restrictions | — | — | écarté |

DiceBear compte 69 styles : 50 en CC0, 14 en CC BY, 1 en MIT, et 4 aux conditions de leur artiste. Seuls les CC0 sont envisagés.

### Comment c'est fait
- **Rien ne part chez DiceBear** : leur API n'est pas appelée. Les pièces sont copiées dans `assets/vendor/dicebear-jonna/`, avec leur licence.
- La maquette contient une sélection : **7 Ko compressés** pour 51 pièces, dont 14 coiffures. Leur moteur n'est pas utilisé : 40 lignes à nous suffisent.
- **Ce qui est à nous** : la palette, les noms, et cinq accessoires (Orbite, Cache-œil de la Vigie, Longue-vue, Tricorne du Néant, Comète d'épaule).
- **Couleurs** : des variables CSS. Changer de couleur ne charge rien.
- **Poses** : au repos, content, en recherche, absent. Seuls les yeux, les sourcils et la bouche changent.
- **En base** : on garde une liste de noms de pièces, environ 200 octets. Jamais un dessin envoyé par le membre.
- **Niveaux** : pièces de base au niveau 0, puis des accessoires aux niveaux 1, 3, 5, 8 **[À VALIDER]**. Les six personnages actuels restent tels quels.
- **Catalogue** : l'admin allume, éteint, renomme une pièce ou change son niveau, sans déploiement. Ajouter un **nouveau dessin** depuis l'admin
  demande un filtre strict des balises SVG, car un SVG peut contenir du code. Ce filtre est à écrire et à tester avant d'ouvrir l'envoi.
- « Ne pas avoir de personnage » reste possible : photo ou initiale, sans le dire à personne.

Une page « Crédits » n'est pas exigée pour ce style. Elle deviendrait obligatoire si l'on ajoutait un style CC BY.

## 2. La carte des amis (P3)
**Une zone, jamais un point.** On allume un pays entier. La ville, si le membre l'a activée, s'écrit en toutes lettres sous le pays ; elle n'est pas
placée sur la carte, car un point sur une petite ville serait déjà une position.

- Coupée par défaut. Un ami n'apparaît que si **les deux** l'ont activée.
- **Invisible en un geste**, et toujours une phrase en haut : qui peut voir, et quoi exactement.
- La ville est choisie dans une liste, jamais devinée. Le pays aussi : celui des connexions sert à la sécurité, pas à la carte.
- La base rend seulement « même ville, même pays, autre pays » et le code du pays. Une seule fonction, aucune table lisible.
- **L'admin n'a pas cette carte.** Il a son onglet Connexions, avec le pays.
- Un ami seul dans son pays reste reconnaissable : l'écran d'activation le dit.

**Le dessin** : une carte à plat, 175 contours, **10 Ko compressés**, sans bibliothèque ni WebGL. Une sphère qui tourne redessinerait 175 formes à chaque
image, pour montrer moins de pays à la fois : à éviter. Source : [Natural Earth](https://www.naturalearthdata.com/), domaine public. À cette échelle,
de petits pays manquent ; ils restent dans la liste. Les frontières sont un choix de Natural Earth, la page le précise.

## 3. Mon hub : les widgets (P2)
Six cartes : progression, épreuve du jour, amis en ligne, dernier salon, dernier butin, échos récents.

- Rangées avec deux boutons, pas seulement au glisser : cela marche au clavier et au toucher.
- Chaque carte se charge seule, montre d'abord sa forme, et dit sa panne avec « Réessayer ». La maquette en montre une exprès.
- L'ordre est gardé dans le navigateur. Le garder dans le compte coûterait une ligne en base ; à faire si des membres changent souvent d'appareil.
- Une carte hors de l'écran ne charge rien tant qu'on ne s'en approche pas.

## 4. Les défis (P5)
Une tâche du jour et une de la semaine, tirées de ROOT et des missions. La base compte, jamais la page.

- **Pas de pression** : aucune série, aucun compte à rebours, aucune relance. Une tâche non faite disparaît sans rien enlever.
- **XP** : 10 XP pour la première vraie action du jour (Correctif B). La tâche du jour n'en ajoute pas d'autres.
- Le membre peut masquer les tâches.

## 5. Les instants (P3)
Rien à construire maintenant. Ils prendront la même carte que les pièces jointes : icône, description, « Signaler », « Supprimer » pour l'auteur.
24 heures, entre amis, effacés par la tâche de nuit ; la base les cache dès la 24e heure.

## 6. Ce que je construirais en premier
| Ordre | Écran | Pourquoi |
|---|---|---|
| 1 | **Mon hub** | sert chaque jour, presque rien en base, rend le hub plus léger |
| 2 | **Personnages** | 200 octets par membre, visible partout, prêt avant les salons |
| 3 | Tâche du jour | utile seulement quand il y a assez de missions |
| 4 | Instants | après les fichiers |
| 5 | Carte des amis | en dernier |

**Cher pour peu** :
- **La carte des amis** : peu d'amis au début, une donnée sensible de plus, des règles à tenir. La mention « même pays » sur la page d'un ami donne presque
  autant. Je propose de la garder en maquette.
- **L'envoi de nouveaux dessins par l'admin** : un filtre SVG à écrire pour quelques pièces par an.
- **Une sphère 3D** : refusée par la règle de légèreté.
