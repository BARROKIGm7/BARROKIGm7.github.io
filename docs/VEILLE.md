# La veille et les sujets du moment

> ## La veille PROPOSE. Une personne DÉCIDE.
> Aucune publication automatique, jamais. Rien ne part sans le geste d'Eykem.

> **Plan seulement** (Ajout 19, 30 décembre 2026). Rien en base. **[À VALIDER]** = proposition.

**Un point éclairci** : l'Ajout 19 dit « Eykem ou un guide identifié publie », puis « rien ne part sans ce geste ». Lecture retenue : un guide automatique
(GUIDES-ET-DEMO.md) peut **signer** une publication, avec sa marque, mais c'est toujours Eykem qui la valide. Un guide ne publie jamais seul **[À VALIDER]**.

## 1. Les sources
### Ce qui est permis
Flux RSS et Atom, API officielles et documentées, données ouvertes, dépôts publics, journaux officiels, revues en libre accès.

### Ce qui est interdit
- Aspirer un site contre ses conditions d'utilisation.
- Contourner une limite technique : mur payant, blocage, limite d'appels, `robots.txt`.
- Un compte automatisé sur un réseau tiers.
- Une source qui publie des données personnelles, des fuites ou des outils d'attaque.

**X** : son API officielle est payante à l'usage, environ 0,005 $ par message lu ([tarifs](https://docs.x.com/x-api/getting-started/pricing)). Le projet
s'interdit les API payantes : **on s'en passe**.

### La fiche d'une source, dans l'observatoire
| Champ | Exemple |
|---|---|
| Nom, adresse | adresse `https` seulement |
| Type | flux, API, données ouvertes, dépôt, journal officiel, revue |
| **Licence**, et lien vers la page qui l'écrit | obligatoire : sans elle, la source ne s'active pas |
| Domaine | les sept domaines des guides |
| Nature | actualité, ou `theorie` : alors la règle du Décodage s'applique |
| Rythme | une ou deux fois par jour |
| État | dernière relève, nombre d'erreurs, date de vérification des conditions |

La table `feed_sources` existe déjà (0012) pour le terminal de ROOT, avec un nom, une adresse et un type. **On l'agrandit, on n'en crée pas une seconde** :
une source relevée une fois sert aux deux.

### Par où commencer **[À VÉRIFIER une par une]**
Licence et conditions à lire sur chaque site avant l'ajout : CERT-FR (cyber défensive), catalogue des failles exploitées de la CISA, arXiv (données et IA),
Journal officiel du Faso, revues recensées par le DOAJ (dont l'agronomie). **Cinq sources bien tenues** valent mieux que cinquante.

## 2. Ce que la veille produit : une file de sujets
| Dans la fiche | D'où cela vient |
|---|---|
| Titre, source, lien, date | la source, sans changement |
| **Pourquoi il monte** | un fait compté : « 3 sources différentes en 48 h ». Jamais une impression, jamais « tout le monde en parle » |
| **Questions autour** | questions publiques de sources permises, et totaux sans nom des questions sans réponse posées aux guides. Jamais un message de membre |
| Proposition de publication | un texte court, des hashtags, des sources |
| Fiabilité | combien de sources indépendantes, et laquelle est la source première |

On garde le titre, la date, le lien et une phrase écrite par nous. **Jamais l'article copié.** Dix sites qui reprennent la même dépêche comptent pour **une**
source.

**Hashtags** : l'Ajout 19 renvoie à l'Ajout 13. **Cet Ajout 13 n'a jamais été reçu.** En attendant ses règles : trois hashtags au plus, pris dans une liste tenue
par l'admin **[À VALIDER]**.

### Qui rédige ?
Même choix que pour les guides (GUIDES-ET-DEMO.md §6), à faire une seule fois pour les deux.

| Voie | Coût | Résultat |
|---|---|---|
| **A. Modèle de texte** : titre, fait compté, sources, une ligne à compléter | 0 | Eykem écrit la phrase qui compte |
| B. Modèle libre sur sa machine (Ollama) | 0, hors électricité | un brouillon, quand la machine est allumée |
| C. API payante | selon le fournisseur | contraire à la règle actuelle |

**Je recommande A**, avec B en option sur l'ordinateur d'Eykem : la veille n'est pas urgente, un brouillon peut attendre.

### Les gestes
**Valider**, **modifier**, **refuser** avec un motif, ou **plus tard**. Un sujet sans décision s'efface après 14 jours **[À VALIDER]**. La base n'accepte une
publication issue de la veille que si une validation d'admin, avec double authentification, existe pour **ce texte exact** : changer un mot demande une
nouvelle validation.

### Citer un membre
- **Jamais proposé par la machine.** Aucun nom de membre n'entre dans la veille.
- Eykem peut citer un membre **vraiment concerné**, à la main, un seul par publication **[À VALIDER]**.
- Jamais en masse pour attirer l'attention. Un membre qui a bloqué les mentions n'est pas cité.

## 3. Les images
| Origine | Condition |
|---|---|
| Fabriquée chez nous : SVG ou canvas, dans le navigateur | par défaut : légère, sans droit à vérifier |
| Source libre : CC0, domaine public | licence lue **sur la page de l'image**, puis ligne dans `CREDITS.md` |
| Créée par une IA, en local | marquée « image générée », jamais une scène présentée comme réelle |

- **Jamais** une image trouvée sans droits vérifiés, la photo d'une personne, un logo ou une marque.
- L'image d'un article n'est pas reprise, même quand son flux la fournit.
- Toutes passent par les contrôles de FICHIERS-PARTAGES.md : réencodage, métadonnées effacées, empreinte. Vignette d'abord, règle de légèreté.
- **Sans image, une publication est très bien.** C'est le cas normal.

## 4. Honnêteté
- Marque visible sur chaque publication : « **Issu de la veille** · relu par une personne », avec ses sources et leurs dates.
- Jamais d'accusation contre quelqu'un. Une affaire en cours se dit « selon telle source », ou ne se dit pas.
- **Une rumeur n'est pas un fait.** Une seule source non officielle : le sujet reste en attente.
- Source douteuse : sujet **écarté, avec son motif**, gardé dans la file pour ne pas revenir le lendemain.
- Une source de nature `theorie` : jamais sans son Décodage.
- Une erreur publiée se corrige **en le disant** : « corrigé le … ». On ne l'efface pas en silence.
- Santé, droit, finances : lien vers la source officielle seulement, aucun conseil.
- Une faille de sécurité : le correctif et la défense, jamais le mode d'emploi de l'attaque.

## 5. Technique
1. À heures fixes, `pg_cron` appelle une fonction Edge. Deux relèves par jour au plus, à 6 h et 18 h **[À VALIDER]**.
2. Elle lit seulement les adresses **de la liste**, avec un nom d'agent honnête, et demande « du nouveau depuis la dernière fois ? » (ETag).
3. Elle garde titre, lien et date, retire tout HTML, et regroupe les doublons.
4. La file apparaît dans l'observatoire. Le navigateur des membres n'appelle **aucune** source : la CSP ne change pas.

| Plafond, vérifié par la base **[À VALIDER]** | Valeur |
|---|---|
| Sources actives | 20 |
| Appels par jour | 60 |
| Taille lue par source | 1 Mo, 10 secondes |
| Sujets proposés par jour | 10 |
| Coût par mois | 0 ; arrêt automatique si un coût apparaît |

L'offre gratuite suffit : 60 appels par jour font 1 800 par mois, pour 500 000 permis. Une fonction dispose de 150 s et de 2 s de calcul
([limites](https://supabase.com/docs/guides/functions/limits)) : d'où la petite taille et les sources lues par groupes.

**Sécurité** : un flux est un texte **étranger**. Il s'affiche en texte brut, ses liens doivent être en `https`, et une phrase du type « publie ceci » n'est
qu'un texte. La fonction refuse les adresses internes et les redirections vers un site hors liste.

Trois échecs de suite : la source se met en pause et prévient l'admin. On n'insiste pas.

## 6. Dans l'observatoire
- Un **interrupteur** : tout s'arrête d'un clic. La file reste, rien n'est effacé.
- Appels du jour, coût du jour et du mois, erreurs, prochaine relève.
- Sources : ajouter, mettre en pause, revoir la licence. Rappel tous les 6 mois pour relire leurs conditions **[À VALIDER]**.
- File des sujets, et sujets écartés avec leur motif.
- Chaque geste est noté au journal.

## 7. Ce que la veille ne fera JAMAIS
- **Pas de publication sans relecture humaine.**
- **Pas de faux engagement** : ni « j'aime », ni commentaire, ni vue, ni membre inventé.
- **Pas de compte automatisé ailleurs que sur WAPPπY.**
- Pas de mention automatique d'une personne.
- Pas de surveillance d'une personne, ni de sujet construit autour d'un particulier.
- Pas d'aspiration, pas de contournement.
- Pas de sujet choisi parce qu'il choque.

## 8. Tests à écrire avant de livrer
1. Une publication de la veille sans validation est refusée par la base, même depuis la console et même pour un guide.
2. Un texte modifié après validation est refusé.
3. Une source sans licence ne s'active pas ; une adresse hors liste ou interne n'est jamais appelée.
4. Interrupteur coupé ou plafond atteint : zéro appel.
5. Un flux piégé (script, faux ordre, lien `javascript:`) s'affiche en texte inoffensif.
6. Un `@pseudo` dans un flux ne prévient personne.
7. La marque « Issu de la veille » et au moins une source sont toujours là.

## 9. Ordre, et ce qui coûte cher pour peu
| Étape | Phase |
|---|---|
| Licence et rythme ajoutés aux sources, interrupteur | P3 |
| Relève et file des sujets, sans rédaction | P3 |
| Modèle de publication (voie A) | après le fil et les salons |
| Brouillons sur la machine d'Eykem (voie B) | si la voie A ne suffit pas |

- **Les images** : beaucoup de contrôles pour un décor. Commencer sans.
- **« Questions autour »** : la partie la plus difficile à faire honnêtement. Commencer par les questions sans réponse de nos propres guides.
- **Le vrai coût est le temps d'Eykem.** Dix sujets par jour à relire, c'est déjà beaucoup : commencer à **trois**.
