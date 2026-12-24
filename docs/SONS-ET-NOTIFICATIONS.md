# Sons, notifications et vibrations

> **Plan et maquette seulement** (Ajout 9, 25 décembre 2026). Les pages du site ne changent pas. Écrans : `#sons` et
> `#notifications` dans `pirate-maquette.html`. **[À VALIDER]** = proposition.

## 1. Règle d'or
Le son, la notification et la vibration **accompagnent**. Chacun a toujours un équivalent visible.
- Rien au chargement, rien en lecture automatique, rien quand l'onglet est en arrière-plan.
- Un seul son à la fois, avec 120 ms de silence au moins entre deux **[À VALIDER]**.

## 2. Réglage
- Un interrupteur « Sons » dans la barre et dans le profil, un volume et un bouton « Essayer ». Il règle aussi les vibrations.
- **Coupé par défaut.** Personne n'est surpris en public ou la nuit, le navigateur bloque de toute façon le son avant un
  premier clic, et c'est déjà la règle du site (ARCHITECTURE §16).
- Une invitation discrète, une seule fois : « > GUIDE : ce lieu a des sons. Tu peux les activer ici. »
- Volume de départ : 25 % **[À VALIDER]**. Le site utilise 40 % aujourd'hui.
- Gardé dans le navigateur (`wappity-son`, `wappity-volume`). Pour le suivre d'un appareil à l'autre, il faudra une colonne en base.
- **Heures calmes** réglables, même à cheval sur minuit : ni son, ni vibration, ni push. La cloche se remplit en silence.

**À trancher** : le site a déjà une nappe d'ambiance continue. Elle contredit « jamais deux sons en même temps » et
« moins de 200 ms ». Recommandé : deux réglages, « Ambiance » et « Sons », et la nappe baisse pendant un son.

## 3. Les sons
| Événement | Durée | Ce qu'on voit toujours |
|---|---|---|
| Survol d'une pilule ou d'un bouton principal | 50 ms | le bouton s'éclaire |
| Clic | 70 ms | le bouton s'enfonce |
| Validation réussie | 160 ms | un message avec une coche |
| Erreur | 180 ms | un message en toutes lettres |
| Ouverture d'un panneau | 120 ms | le panneau apparaît |
| Frappe du terminal de ROOT (à part, coupée) | 15 ms | la lettre s'affiche |
| Nouveau message | 150 ms | la cloche et son compteur |
| Épreuve réussie | 200 ms | le compteur x/7 avance |
| **Étape de ROOT franchie** | 700 ms | l'étape s'allume |
| **Passage de niveau** | 900 ms | le nouveau titre s'affiche |
| Butin validé | 200 ms | une notification et le statut « Validé » |

Rien d'autre : ni défilement, ni son répété. Un survol ne sonne qu'une fois par bouton.

## 4. Fabrication et droits
**Recommandé : aucun fichier.** `assets/js/ambiance.js` fabrique déjà les sons du site avec la Web Audio API. Les onze sons
de la maquette sont faits de la même façon, à partir de notes écrites pour WAPPπY. Il n'y a donc rien à précharger, aucun
format à doubler pour Safari et aucune licence à suivre.

Si Eykem préfère des fichiers enregistrés : OGG ou WebM et MP3, 20 Ko au plus chacun, avec leur source et leur licence ici.

| Son | Source | Licence |
|---|---|---|
| les onze ci-dessus | fabriqués par le code de WAPPπY | celle du projet |

## 5. Notifications
### Dans la page, d'abord
Une cloche avec compteur, une liste, « Tout marquer comme lu », et l'arrivée en direct par Realtime.

| Événement | Mène à |
|---|---|
| Nouveau message, mention | la discussion ou le fil |
| Demande d'ami acceptée | Amis |
| Épreuve réussie, passage de niveau | ROOT, Niveaux |
| Butin validé ou refusé | Mes butins, avec le motif |
| Signalement traité | Règles, sans dire la sanction d'un autre membre |
| Alerte de sécurité | Mes données |

- Jamais pour ses propres actions. Un même fil est regroupé : « 3 messages de… ». Un membre bloqué n'en crée aucune.
- En base (P2) : une table `notifications`, écrite par des fonctions seulement, lisible par son propriétaire seul (RLS).
  Effacée après 90 jours **[À VALIDER]**.

### Hors de la page (push), ensuite
- Seulement par un bouton. Jamais de fenêtre d'autorisation à l'arrivée.
- Il faut un service worker et une paire de clés VAPID. La clé privée ne va **jamais** dans le dépôt.
- **Attention** : le `.env` local suffit pour un essai. Pour envoyer pendant que ton ordinateur est éteint, la clé devra aussi
  être dans les secrets d'une fonction Supabase, jamais dans le navigateur.
- Le message ne contient aucun texte privé : « Nouveau message sur WAPPπY ». Il passe par le service du navigateur.
- **iPhone** : le push n'arrive que si le site est ajouté à l'écran d'accueil. On ne compte donc pas dessus.

## 6. Vibrations
`navigator.vibrate`, motifs de 10 à 60 ms, seulement sur une action du membre. **Elles ne marchent pas sur iPhone** : elles ne
sont jamais le seul signal. Elles sont coupées avec le mouvement réduit **[À VALIDER]**.
