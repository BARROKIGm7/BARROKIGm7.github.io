# Le stockage partagé avec les membres

> **Plan** (Ajout 16, 30 décembre 2026), à construire avec les fichiers (P2). Rien en base. **[À VALIDER]** = proposition.

## 1. Ce que l'offre actuelle permet
L'organisation est sur l'offre **gratuite** (vérifié le 30/12/2026).

| Ressource | Limite | Si on dépasse |
|---|---|---|
| Base de données | 500 Mo | restriction du projet après un préavis |
| Fichiers | 1 Go, 50 Mo par fichier | pareil |
| Sortie de données | 5 Go par mois, plus 5 Go servis depuis le cache | pareil |
| Temps réel | 200 connexions à la fois, 2 millions de messages par mois, 100 par seconde | connexions ou messages refusés |
| Membres actifs | 50 000 par mois | sans objet pour nous |
| Fonctions Edge | 500 000 appels par mois | — |
| Sauvegarde automatique | **aucune** | à faire à la main |
| Inactivité | projet en pause après une semaine | à relancer d'un clic |

Un message temps réel compte une fois à l'envoi, puis **une fois par personne qui le reçoit**.

## 2. Combien de membres et de fichiers ?
**Réponse courte : environ 75 membres avec 10 Mo garantis chacun, environ 2 000 images en tout, et une centaine de membres actifs chaque jour.**
Le stockage des fichiers sature en premier.

Les calculs partent d'hypothèses, notées ici pour pouvoir les corriger.

**Fichiers.** Je réserve 250 Mo pour les PDF de WAKE_UP, les photos de profil et les butins. Reste **750 Mo**.

| Hypothèse | Capacité |
|---|---|
| Images seules : 350 Ko et une vignette de 25 Ko | 2 000 images |
| PDF seuls : 2 Mo | 375 PDF |
| Quota de 50 Mo, rempli | **15 membres** |
| Quota de 10 Mo, rempli | **75 membres** |
| Quota de 10 Mo, utilisé au quart | 300 membres |

**Messages.** Mesuré sur un Postgres local : **359 octets** par message de 140 signes, index compris. Avec réactions et marge, je compte 500 octets.
Avec 300 Mo réservés : 600 000 messages, soit **1 600 par jour gardés 12 mois**, ou 6 600 par jour gardés 90 jours.

**Temps réel.** Avec 20 personnes dans le salon ouvert, un message en compte 21. On tient **3 100 messages par jour**. Avec 50 personnes, 1 300.
Et jamais plus de 200 membres connectés à la fois.

**Sortie de données.** Un membre qui voit chaque jour 20 vignettes, 2 images entières et 100 Ko de textes, et ouvre un PDF tous les cinq jours, consomme
1,7 Mo par jour, soit 51 Mo par mois. On tient **une centaine de membres actifs chaque jour**. Les pages du site viennent de GitHub et ne comptent pas.

**Ce que je n'ai pas lu** : l'occupation réelle d'aujourd'hui. Eykem peut la voir dans Supabase (Organization, puis Usage), ou avec cette requête,
qui ne modifie rien :
```sql
select pg_size_pretty(pg_database_size(current_database())) as base;
select bucket_id, count(*) as fichiers, pg_size_pretty(sum((metadata->>'size')::bigint)) as poids
from storage.objects group by bucket_id;
```
Si les PDF de WAKE_UP pèsent plus de 200 Mo, ma réserve est trop petite.

## 3. Le quota, et « Mon espace »
**Proposition : 10 Mo par membre au départ [À VALIDER]**, au lieu des 50 Mo de l'Ajout 7. Cinq fichiers par jour. L'admin peut l'élargir pour un membre.

- **« Mon espace »**, dans Ma page : occupé et restant, liste triée par taille ou par date, aperçu, suppression à l'unité ou par lot.
- Prévenu à **80 %**. À 100 %, l'envoi est refusé avec la taille du fichier, la place restante et un lien vers « Mon espace ».
- **La base décide** : elle réserve la place avant l'envoi et verrouille la ligne du membre. Deux envois en même temps ne dépassent donc pas le quota.
- Une réservation sans fichier s'annule après une heure.

## 4. Archive et effacement
- **Archive** depuis « Mes données » : un fichier ZIP fabriqué **dans le navigateur**, sans charge pour le serveur. Elle compte dans la sortie de données : une
  par semaine **[À VALIDER]**.
- Instants : 24 heures. Pièces jointes : même durée que leur message. Le membre est prévenu **30 jours avant** l'effacement des siennes, avec
  « Télécharger mon archive ».
- **Un fichier signalé** est gardé jusqu'à la décision.
- **La chaîne publique (Ajout 6) est définitive** : une empreinte publiée ne s'efface plus. Aucun fichier ni nom n'y va ; c'est dit avant de créer un butin.
- **Technique** : effacer une ligne de `storage.objects` en SQL n'efface pas le fichier. La tâche de nuit note ce qui doit partir, et une fonction Edge l'efface
  par l'API de Storage. Une alerte part si la liste ne se vide pas.

## 5. Ce qui reste chez le membre
| Dans son navigateur | Jamais là |
|---|---|
| brouillons, ordre des cartes, réglages, personnage en cours | mot de passe, jeton que nous ajouterions |
| pages lues, pour les relire hors ligne | données d'un autre membre |
| preuves de Merkle de ses butins | messages d'un salon |

- La page le dit : « Gardé sur cet appareil. Si tu vides ton navigateur, c'est perdu. » Avec **Exporter** et **Importer**.
- **Précision honnête** : la session de connexion de Supabase est déjà gardée dans le navigateur, sinon il faudrait se reconnecter à chaque page.
  C'est le seul jeton, il existait avant, et l'export ne le contient pas.
- Se déconnecter propose d'effacer aussi ces données, utile sur un appareil partagé.
- À l'import, le fichier est vérifié champ par champ : il peut avoir été modifié.

## 6. Jamais deux fois
Un fichier est reconnu par son empreinte SHA-256, gardé une fois, et effacé quand plus personne n'y renvoie.

- Chaque membre qui l'envoie le compte **en entier** dans son quota. Sinon, le quota dirait que quelqu'un d'autre possède déjà ce fichier.
- Pour la même raison, l'envoi complet est toujours demandé : on ne répond jamais « je l'ai déjà ».
- Images : WebP, 2 048 px au plus. La vignette seule se charge tant qu'on n'ouvre pas.

## 7. Surveillance
Dans l'observatoire : espace total, croissance par semaine, date de saturation estimée, plus gros consommateurs (pseudo et taille, **pas** les noms de fichiers).
Alerte à **60 %**, puis à 80 % **[À VALIDER]**.

**L'ordre à suivre**, sans sauter d'étape :
1. alléger : réencoder, retirer les fichiers sans lien ;
2. demander aux membres de faire de la place ;
3. réduire les durées, annoncées 30 jours avant ;
4. seulement ensuite, une offre payante, décidée par Eykem. L'offre Pro de Supabase commence à 25 $ par mois, avec 100 Go de fichiers et 8 Go de base.

À 85 %, l'interrupteur « fichiers » passe en pause : lire et supprimer restent possibles.

## 8. Tests à écrire
- Dix envois en même temps ne dépassent pas le quota.
- Supprimer un envoi n'efface pas le fichier d'un autre ; supprimer le dernier l'efface vraiment, vérifié dans le bucket.
- Un membre ne lit jamais l'espace d'un autre.
- L'export ne contient aucun jeton.

## Sources
[Tarifs](https://supabase.com/pricing) · [Facturation](https://supabase.com/docs/guides/platform/billing-on-supabase) ·
[Limites du temps réel](https://supabase.com/docs/guides/realtime/limits) ·
[Taille des fichiers](https://supabase.com/docs/guides/storage/uploads/file-limits) ·
[Taille de la base](https://supabase.com/docs/guides/platform/database-size)
