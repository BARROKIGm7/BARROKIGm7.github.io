# Les fichiers dans les discussions et les publications

> **Plan et maquette seulement** (Ajout 7, 25 décembre 2026), phase P2. Rien en base. Écrans de la maquette :
> `#fichiers`, `#discussion`, et l'onglet Fichiers de `#observatoire`. **[À VALIDER]** = proposition.
> **[À VÉRIFIER]** = à essayer sur le projet avant de coder.

## 1. Ce qui est accepté
Une liste blanche : ce qui n'y est pas est refusé.

| Type | Extensions | Comment on reconnaît le vrai type | Taille max. **[À VALIDER]** |
|---|---|---|---|
| Image | png, jpg, jpeg, webp | premiers octets, puis décodage complet | 5 Mo choisis, 1 Mo une fois réencodée |
| PDF | pdf | `%PDF-` au tout début | 5 Mo |
| Texte | txt, md | texte UTF-8 valide, sans octet nul | 1 Mo |
| Code | js, mjs, ts, css, py, sql, json, yml, yaml, toml, c, h, cpp, java, go, rs, php, rb | comme le texte | 1 Mo |
| Tableau | csv | comme le texte | 1 Mo |
| Audio | mp3, ogg, webm | premiers octets, puis la piste | 5 Mo |
| Vidéo | mp4, webm | premiers octets, puis la piste | 15 Mo |

**Quota par membre [À VALIDER]** : 20 fichiers et 20 Mo par jour, 50 Mo gardés au total. L'offre gratuite de Supabase donne
**1 Go** pour tout le site : à 50 Mo chacun, **vingt membres suffisent à la remplir**. Recommandé : commencer sans la vidéo.
**30/12/2026** : [STOCKAGE.md](STOCKAGE.md) propose maintenant **10 Mo** par membre, avec les calculs.

### Trois précisions sur la demande
- **Le texte, le code et le CSV n'ont pas de premiers octets reconnaissables.** On vérifie donc que c'est du vrai texte, et on
  refuse s'il commence comme une page HTML, un SVG ou un script (`#!`).
- **Un `.js` ou un `.py` est aussi un script.** Il est accepté comme code à lire : affiché en texte, jamais exécuté, et
  téléchargé avec `.txt` ajouté au nom. Un double-clic ne le lance donc pas.
- **WebM sert à l'audio et à la vidéo**, et les premiers octets sont les mêmes : il faut lire la piste. Pour MP4, on lit aussi
  la marque du fichier, car certaines photos de téléphone commencent de la même façon.

### Ce qui est refusé, et le message affiché
| Refusé | Message |
|---|---|
| exe, msi, apk, jar, sh, bat, cmd, ps1, vbs… | « Ce fichier peut lancer un programme sur l'appareil de ton ami. » |
| zip, rar, 7z, tar, gz | « Nous ne savons pas encore regarder dans une archive. Envoie les fichiers un par un. » |
| docm, xlsm, pptm | « Ce document peut contenir des macros, donc du code. Exporte-le en PDF. » |
| svg | « Un SVG peut contenir du code qui s'exécute chez celui qui le regarde. Exporte-le en PNG. » |
| html, htm, xml | « Une page web peut contenir du code. Copie le texte dans un fichier .txt. » |
| contenu différent de l'extension | « Ce fichier dit être un PNG, mais son contenu est différent. » |
| autre type | « Ce type n'est pas dans la liste. » suivie de la liste |
| trop lourd, quota atteint | la taille du fichier, la limite, et quand réessayer |

## 2. À l'envoi
1. **Dans le navigateur** : contrôle du type et de la taille, nettoyage du nom, réencodage des images. Cela aide le membre, mais
   **ne protège pas** : un navigateur peut être modifié.
2. **Envoi dans un bucket privé** `fichiers`, avec l'état « en contrôle ». Personne d'autre ne voit encore le fichier.
3. **Contrôle côté serveur** : relire les octets, vérifier type et taille, calculer le SHA-256, puis passer à « prêt » ou effacer.

**Qui fait l'étape 3 ?** Une fonction SQL ne lit pas le contenu d'un fichier du Storage, et la liste de types d'un bucket porte sur
le type **déclaré** **[À VÉRIFIER]**. Recommandé : une **fonction Edge de Supabase**, le premier code serveur du projet. Elle
contrôle seulement un fichier envoyé par son auteur ; elle ne cherche rien sur personne.

- **Nom** : lettres, chiffres, point, tiret, souligné ; accents retirés ; 80 caractères au plus ; une seule extension. Il sert à
  l'affichage. Dans le bucket, le fichier porte son identifiant.
- **Images** : WebP, 2048 px au plus, vignette de 400 px. Le réencodage efface EXIF et GPS. L'original n'est jamais envoyé.
- **PDF, audio et vidéo gardent leurs métadonnées.** Une vidéo de téléphone peut contenir sa **position GPS**, et un PDF le nom de
  son auteur. Nous ne savons pas encore les effacer : le membre est prévenu avant l'envoi.

### Une table, plus ses usages (P2)
- `files` : identifiant, SHA-256, type réel, taille, dimensions, date, état.
- `attachments` : fichier, auteur, nom affiché, description, et l'endroit (discussion, publication, instant ou butin).

Deux tables, car un même fichier peut être envoyé par deux personnes, sous deux noms.

**Doublons** : le fichier est stocké une fois, et effacé quand plus personne ne l'utilise. Deux précautions :
- l'envoi complet est toujours demandé. Répondre « je l'ai déjà » sur une simple empreinte dirait qu'un autre membre possède ce
  fichier, et pourrait même y donner accès ;
- deux navigateurs peuvent réencoder la même image différemment : certains doublons passeront.

Les butins gardent leur bucket et leur règle : pour eux, un doublon est **refusé**.

### Lecture
- Lien signé de **60 secondes** pour les images et les documents, **10 minutes** pour l'audio et la vidéo **[À VALIDER]**. La base
  vérifie à chaque demande que le membre a le droit de voir le fichier.
- Un lien signé marche pour quiconque le reçoit avant sa fin, et Supabase ne permet pas d'en annuler un seul. D'où ces durées.
- Le type enregistré est celui constaté au contrôle. En-tête `nosniff` et téléchargement forcé : **[À VÉRIFIER]**.

## 3. Une seule carte, partout
Un seul composant `fileCard`, pour la discussion, la publication et l'instant. Toujours : icône, nom, taille, « Télécharger »,
« Signaler » et la description si elle existe. L'auteur a aussi « Supprimer ».

| Type | Aperçu |
|---|---|
| Image | affichée, agrandissable au clic et au clavier ; plusieurs images en grille |
| PDF | première page dessinée par pdf.js, visionneuse dans un cadre isolé, scripts du PDF coupés |
| Texte, markdown | premières lignes, en texte simple ; ni HTML, ni image distante |
| Code | bloc avec coloration et bouton « Copier » |
| CSV | 5 premières lignes en tableau. Avertissement : un tableur peut exécuter une formule |
| Audio, vidéo | lecteur du navigateur, sans lecture automatique ni préchargement |

- La description est facultative, mais demandée pour chaque image : « Décris l'image pour ceux qui ne la voient pas ».
- La coloration demande une petite bibliothèque à copier dans `assets/vendor/`, ou un code maison plus simple. Recommandé : le
  code maison (mots-clés, textes, commentaires).
- Instants (P3) : une image seulement, comme prévu.

## 4. Règles et modération
- **P2 : entre amis seulement.** Bloquer quelqu'un ferme l'accès aux fichiers pour les deux.
- **Décidé par Eykem le 25/12/2026** : dans les **publications**, **images et PDF seulement** au début. Les autres types restent
  **entre amis** pendant un mois d'essai, compté à partir de l'ouverture des fichiers. Si tout va bien, Eykem ouvre le reste.
- Le membre supprime les siens : ils disparaissent pour tous, sauf un fichier signalé, gardé caché jusqu'à la décision.
- **Observatoire, onglet Fichiers** : aperçu, envoyeur, motif, « Retirer » avec un motif, « Classer ». L'aperçu est **flouté** : l'admin
  choisit de l'ouvrir. Chaque ouverture est journalisée. L'admin ne voit que les fichiers signalés.
- Un fichier retiré ne peut pas être renvoyé à l'identique : son empreinte est gardée. Un octet changé suffit à passer.
- **Pas d'antivirus.** Le contrôle du type ne dit pas qu'un PDF est sans danger. La carte le rappelle au téléchargement.
- **À demander au juriste** : que faire d'un contenu gravement illégal (preuve, délai, autorité à prévenir) ?

### Texte prêt pour POLICY.md, regles.html et confidentialite.html
À publier en P2, avec la migration et la nouvelle version des règles :
> « Les fichiers que tu envoies sont gardés dans un espace privé de Supabase, avec leur nom, leur taille, leur type, leur empreinte et
> leur date. Ils sont effacés après 12 mois, ou quand tu les supprimes. Un fichier signalé est gardé jusqu'à la décision. Nous
> effaçons les données cachées des images, mais pas celles des PDF, des sons et des vidéos. »

Les 12 mois sont la durée proposée pour les messages **[À VALIDER]**.

## 5. Tests à écrire en P2
- Un SVG, un HTML et un programme renommés en `.png` ou `.txt` sont refusés **par le serveur**, même sans passer par la page.
- Une photo avec GPS ressort sans GPS.
- Un non-ami, un membre bloqué et un visiteur n'obtiennent aucun lien.
- Supprimer un envoi n'efface pas le fichier d'un autre membre.
- Le quota est appliqué par la base.

## Sources
- [Supabase : envoyer un fichier](https://supabase.com/docs/guides/storage/uploads/standard-uploads) (type, liens signés non annulables)
- [Supabase : taille du stockage](https://supabase.com/docs/guides/platform/manage-your-usage/storage-size) (1 Go sur l'offre gratuite)
