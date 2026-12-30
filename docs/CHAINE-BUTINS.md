# La chaîne des butins

> **Plan seulement** (Ajout 6, 25 décembre 2026). Aucun contrat déployé, aucun portefeuille créé, aucune clé écrite,
> aucun code Web3 dans le site (une page d'essai isolée : « Essai du 30/12 »). **[À VALIDER]** = proposition. **[À VÉRIFIER]** = non confirmé dans une documentation officielle.

## 0. Ce que notre registre est, et n'est pas
Le registre de la phase P4 est une **chaîne d'empreintes dans notre base Postgres**. Chaque entrée contient l'empreinte
de la précédente : si quelqu'un réécrit une entrée, toutes les suivantes ne collent plus.

Il est **hébergé par nous, donc il n'est pas décentralisé**. Le propriétaire de la base pourrait réécrire toute la chaîne
d'un coup. Ce serait visible seulement pour qui a gardé une ancienne empreinte. On n'emploie donc jamais le mot
« blockchain » pour cette étape, ni dans l'interface, ni dans les documents.

Texte pour les membres : « Ce registre est tenu par WAPPπY. Il montre si une entrée a été modifiée. Il n'est pas
décentralisé. »

**À prévoir dans les tables dès P4**, pour ne rien refaire en P6 (colonnes vides jusque-là) :
- butin : `chain_id`, `contract`, `token_id`, `tx_hash`, `metadata_cid`, `image_cid`, `published_at` ;
- registre : actions `creation`, `validation`, `transfert`, `publication` ;
- racines : `day`, `root`, `entries`, `anchored_at`, `anchor_ref`.

## 1. P6 : publier pour de vrai, sur un réseau de test
**Contrat** : ERC-721 standard, écrit et testé avec Foundry.
- Pas de contrat remplaçable (« proxy »), pas de fonction admin pour modifier, déplacer ou effacer un butin publié. La fiche
  est fixée à la création.
- Tests : propriété, droits, réentrance, double publication, publication d'un butin non validé.
- Code source vérifié sur l'explorateur.

**Comment n'accepter que les butins validés, sans clé chez nous ?** Recommandé **[À VALIDER]** : Eykem inscrit lui-même,
depuis son portefeuille, l'empreinte des butins validés. Le contrat accepte ensuite la publication de cette empreinte,
une seule fois. Ce droit permet d'autoriser, jamais de modifier ce qui est publié.

### Base Sepolia ou Polygon Amoy
Mumbai et Base Goerli sont arrêtés : à ne pas utiliser.

| | Base Sepolia | Polygon Amoy |
|---|---|---|
| Identifiant de chaîne | 84532 | 80002 |
| Frais | ETH de test, gratuits | POL de test, gratuits |
| Obtenir des jetons | robinets listés par Base | robinet officiel de Polygon |
| Accès public | `https://sepolia.base.org`, débit limité | plusieurs fournisseurs tiers |
| Explorateur | Blockscout ou Basescan | Polygonscan |
| Place de marché de test | OpenSea a arrêté les réseaux de test en 2025 | idem |
| Foundry | compatible Ethereum ; vérification du code [À VÉRIFIER] | idem |
| Même monnaie que Sepolia | oui | non |

**Recommandation : Base Sepolia.** Son accès public est documenté par Base, et il utilise le même ETH de test que Sepolia.
Les frais réels sont à comparer de nouveau avant P7.

**« Publié partout » : la limite.** Un butin publié sera visible dans un explorateur du réseau de test. Il ne le sera pas
sur OpenSea, qui n'accepte plus ces réseaux. D'autres places de marché de test sont à chercher **[À VÉRIFIER]**. Un réseau
de test peut aussi être arrêté un jour, comme Mumbai : rien n'y est garanti pour toujours.

### L'image et sa fiche sur IPFS
- Épinglées chez **deux fournisseurs au moins, plus un nœud à nous**. Ce nœud demande une machine allumée en permanence :
  à prévoir.
- La fiche contient : titre, créateur, empreinte SHA-256 de notre base, lien vers la page WAPPπY.
- **Contradiction à trancher** : un pseudo peut être une donnée personnelle. Recommandé : l'**identifiant court du butin**
  par défaut, et le pseudo seulement si le membre coche une case.

## 2. Le membre publie depuis son portefeuille
- Aucune clé chez nous, aucune dans le dépôt. Le `.env` local sert seulement au déploiement du contrat de test.
- Le membre paie ses frais, en jetons de test pour l'instant.
- **À dire avant de publier** : l'adresse qui publie est **toujours visible** sur une chaîne publique. On peut ne pas
  l'écrire dans la fiche, mais pas la cacher. Conseiller un portefeuille réservé à cet usage.
- WalletConnect demande un identifiant de projet et passe par des relais tiers. À ajouter à la CSP et à la page
  Confidentialité. Un portefeuille installé dans le navigateur éviterait ce relais : à proposer en premier **[À VALIDER]**.
- **Le détail** est dans [PORTEFEUILLES.md](PORTEFEUILLES.md) (Ajouts 23 et 24) : d'abord le portefeuille du membre, sans aucun domaine en plus ; un portefeuille
  intégré plus tard, Coinbase Smart Wallet recommandé ; aucune clé chez nous ; aucune connexion au site par portefeuille.
- **Sans portefeuille**, le butin reste au registre interne. La carte dit clairement « registre WAPPπY » ou « publié sur
  Base Sepolia (test) ». Les deux ont la même cote et les mêmes droits sur le site.

## 3. Vérifier sans nous faire confiance
Le principe vient du livre blanc de Bitcoin (partie 8, vérification simplifiée) : prouver une entrée sans tout télécharger.

1. Chaque jour, la base range toutes les entrées dans un **arbre de Merkle** : on hache les entrées deux par deux jusqu'à
   n'avoir qu'une seule empreinte, la **racine**.
2. Seule la racine est publiée sur la chaîne.
3. Le navigateur garde un **petit fichier** : les racines déjà vues et les preuves des butins du membre. Il peut
   l'exporter et le réimporter.
4. Pour vérifier, le navigateur recalcule l'empreinte du butin, remonte l'arbre, puis compare le résultat à la racine lue
   **directement sur la chaîne**, par un nœud public.
5. Si les deux diffèrent : un avertissement clair, et une alerte dans l'observatoire.

**Qui publie la racine ?** Une publication automatique demande une clé sur un serveur, ce que tu refuses à juste titre.

| Choix | Pour | Contre |
|---|---|---|
| **A. Eykem publie à la main, une fois par semaine** (recommandé) | aucune clé chez nous | pas quotidien |
| B. OpenTimestamps, qui ancre une empreinte dans Bitcoin [À VÉRIFIER] | sans portefeuille, automatisable | autre chaîne, preuve en différé |
| C. Clé dédiée dans les secrets du serveur | quotidien | une clé à protéger, contraire à ta règle |

**Les limites, à dire aussi** :
- une entrée modifiée **avant** la publication de sa racine ne se voit pas ;
- le contrat des racines doit refuser de remplacer une racine déjà publiée ;
- le nœud public voit l'adresse IP du membre : l'appel ne part que s'il clique ;
- le code de vérification vient de notre site. Pour ne dépendre de personne, le calcul doit aussi être décrit et
  refaisable avec un autre outil.

### Page « Comment vérifier » (texte proposé)
> **Ton butin a-t-il été modifié ?** Tu peux le contrôler toi-même.
> 1. Appuie sur « Vérifier la chaîne ». Ton navigateur recalcule l'empreinte de ton butin.
> 2. Il la compare à une empreinte publiée sur une chaîne publique, que nous ne contrôlons pas.
> 3. **Si elles sont identiques**, ton butin n'a pas changé depuis cette publication.
> 4. **Si elles sont différentes**, un message rouge te prévient et l'admin est alerté.
>
> Garde ton fichier de vérification : il t'aide à contrôler, même si WAPPπY disparaît. Il ne rend pas la chaîne
> décentralisée. C'est la chaîne publique qui l'est.

## 4. Public et définitif
**Ordre obligatoire** : droits sur l'image, puis validation par l'admin, puis publication. Un butin refusé n'est jamais
publié.

Case distincte, avant chaque publication :
> « Je comprends que cette publication est **publique et définitive**. Ni moi, ni WAPPπY, ni l'admin ne pourrons
> l'effacer. »

Texte à ajouter à `POLICY.md` et `confidentialite.html` **au moment de P6** :
> « Ce que tu publies sur une chaîne publique est visible par tous et ne peut plus être effacé, même si tu supprimes ton
> compte. Nous pouvons seulement retirer le butin de notre site. Ne mets aucune donnée personnelle dans l'image ni dans
> sa fiche. »

Ta formule « le droit à l'effacement ne s'applique plus » est **à faire vérifier par un juriste**. On peut dire que
l'effacement est techniquement impossible ; dire que le droit disparaît est une affirmation juridique.

## 5. P7 : argent réel
Seulement après l'**avis écrit d'un juriste** et la **validation d'Eykem**. La cote reste une cote : jamais un prix, jamais
un placement. On ne promet aucune valeur.

**Questions au juriste** :
1. Quel est le statut d'un butin au Burkina Faso, en Suisse et dans l'Union européenne ?
2. WAPPπY devient-il une place de marché ou un prestataire réglementé ? Une commission change-t-elle la réponse ?
3. Faut-il vérifier l'identité des vendeurs ou des acheteurs, et à partir de quel montant ?
4. Quelle fiscalité pour le créateur, le revendeur et WAPPπY ?
5. Quels pays faut-il bloquer, et un pays déduit de la connexion suffit-il ?
6. Quel droit de rétractation pour un achat définitif ?
7. Que devient le droit à l'effacement pour ce qui est publié ?
8. Qui répond d'une image contrefaite déjà vendue ?
9. Afficher une cote à côté d'un prix peut-il passer pour un conseil de placement ?

## 6. Ajout 22 : signer en clair, et l'image de la page des butins
**Plan seulement** (30 décembre 2026). Aucune adresse posée, aucune clé écrite. Les monnaies et les portefeuilles du projet sont dans PAIEMENTS.md §4 et §5.

### Ce que le membre lit avant de signer
Le site prépare l'ordre. **C'est toujours le membre qui signe**, dans son portefeuille, une action à la fois.

| Ligne affichée | Exemple (démo) |
|---|---|
| Quoi | « Acheter le butin *Boussole*, numéro 12 » |
| Combien | « 5 USDC », et rien d'autre |
| Vers qui | pseudo du vendeur et adresse **en entier** |
| Frais du réseau | estimation, dans la monnaie de la chaîne, et « à la charge de : toi » |
| Réseau | « Base Sepolia, réseau de test » |
| Ce que cet ordre autorise ensuite | « Rien. Aucune dépense future. » |

- **Jamais** de signature automatique, de clé déléguée, ni d'ordre groupé qui cacherait ce qu'on signe.
- **Conséquence avec l'USDC** : payer par un contrat demande en général deux actions, d'abord autoriser une somme, puis acheter. On les montre **l'une après
  l'autre**, chacune expliquée, avec une autorisation limitée au montant exact, jamais illimitée. Un virement direct de portefeuille à portefeuille n'a pas
  besoin d'autorisation, mais il perd la sécurité du « tout ou rien » (PAIEMENTS.md §4).
- **Si le portefeuille affiche autre chose que notre page, il faut refuser** : c'est lui qui dit vrai. Une page piratée peut mentir.
- Certains portefeuilles montrent encore un texte illisible. Une norme pour décrire un ordre en clair, ERC-7730, est portée par la
  [Fondation Ethereum depuis le 12/05/2026](https://blog.ethereum.org/2026/05/12/clear-signing-announcement). À fournir avec notre contrat **[À VALIDER]**.

### Comparer une adresse
L'adresse est toujours affichée **en entier**, par groupes de quatre signes, avec un bouton pour la copier. Texte d'aide :
> Compare **tous** les groupes avec ton portefeuille, pas seulement le début et la fin : on peut fabriquer une adresse qui leur ressemble. Ne la recopie
> jamais depuis ton historique ou un message. Au premier paiement vers une adresse, envoie une petite somme pour essayer.

### Direction visuelle
Les deux images d'inspiration n'ont pas été reçues avec le message : ceci suit seulement leur description.

| Élément | Comment | Bouge ? |
|---|---|---|
| Fond | bleu nuit profond, plus sombre au bord, continu avec l'univers existant | non |
| Cristaux | polygones SVG dessinés par nous, deux ou trois faces de lumière différente | légère dérive |
| Trame de réseau | lignes et points fins, un motif SVG répété | opacité seulement |
| Socle | trois ellipses et un halo derrière le butin | halo : opacité |
| Jetons en gravitation | disques à nos signes (π, étoile, boussole), **jamais le logo d'une monnaie** | rotation, 3 au plus |
| Titre | large et dense, avec JetBrains Mono déjà présente ; pas de police en plus | non |
| Accent doré | une seule action dorée par écran ; le doré ne veut jamais dire « gain » | non |

- SVG et CSS seulement, `transform` et `opacity`, durées de `base.css`. Tout s'arrête hors de l'écran, en mode sobre et en mouvement réduit.
- Plafond proposé pour ce décor : **15 Ko**, aucune image. À mesurer sur la maquette **[À VALIDER]**.
- **Jamais** de personnage, de gant, de logo de marque ni de visage d'une personne réelle. Nos formes, notre palette galactique, nos noms.
- Rien dans ce décor ne doit pousser à acheter : ni compte à rebours, ni courbe qui monte.

## Essai du 30/12 : la chaîne est-elle atteignable ?
**À savoir d'abord : il n'y a rien à configurer dans Supabase pour parler à la chaîne.** On lui parle depuis le navigateur ou depuis une Edge Function, pas depuis la
base. Supabase gardera seulement des références, jamais de clé : l'empreinte, l'identifiant du butin, le réseau, l'adresse du contrat, le numéro du jeton et l'empreinte
de la transaction.

(« Sign in with Web3 » existe dans Supabase, mais c'est une connexion au compte. Elle reste éteinte : PORTEFEUILLES.md §1.)

**Ajout 20, essai technique seulement** : aucun contrat déployé, aucune clé écrite, aucune transaction, aucun portefeuille créé.
Page : `essais/web3-essai.html`, **gardée en local, hors du dépôt** (`essais/` est ignoré par git). C'est un outil de travail : en ligne, elle enverrait l'adresse IP des
visiteurs à un nœud tiers. Pour l'ouvrir sur l'ordinateur d'Eykem : `python3 tools/serve.py`, puis `http://localhost:8080/essais/web3-essai.html`.

| Essai | Résultat |
|---|---|
| Lire le dernier bloc de Base Sepolia, par `https://sepolia.base.org` | **réussi**, 5 lectures sur 5, de 0,2 à 1,2 s ; première lecture : bloc 78 531 700, réseau 84532 |
| La même lecture depuis trois pages du site | **bloquée** par notre CSP, comme prévu : « Failed to fetch », directive `connect-src` |
| Bouton « Connecter », sans portefeuille | pas de bouton, et la page le dit |
| Bouton « Connecter », portefeuille **simulé** | adresse et réseau montrés ; refus expliqué ; deux demandes seulement, `eth_requestAccounts` et `eth_chainId` |
| Bouton « Connecter », **vrai** portefeuille | **pas encore essayé** : à faire par Eykem, avec un portefeuille qu'il crée lui-même. Sa phrase secrète ne s'écrit nulle part |

Base dit que ce nœud est gratuit, limité en débit et **pas fait pour un site en production**. Il suffit pour un essai, pas pour ouvrir la fonction à tous.

### La CSP : DÉCISION PRISE D'AVANCE, pas encore appliquée
**Décidé par Eykem le 30/12/2026** : la chaîne ne s'ouvre **que sur `butins.html`**, et nulle part ailleurs. La règle s'activera le jour où cette page naîtra. D'ici là,
aucune CSP ne change.

Correction : sur les pages du site, `connect-src` n'interdit pas tout. Il autorise déjà Supabase et `api.pwnedpasswords.com`. Seules les deux maquettes interdisent tout.

| Pour | Adresse à autoriser | À qui |
|---|---|---|
| Lire la chaîne de test | `https://sepolia.base.org` | **tiers** : Base (Coinbase), derrière Cloudflare |
| Connecter une extension, ou le navigateur interne d'un portefeuille | **aucune** | le portefeuille parle à la chaîne par ses propres moyens |
| WalletConnect | plusieurs, PORTEFEUILLES.md §8 | tiers ; pas nécessaire maintenant |

**Les trois risques d'autoriser ce nœud** :
1. **il voit l'IP du membre** : l'adresse IP du membre et l'heure ; Cloudflare a répondu avec un cookie. Notre page demande au navigateur de ne pas l'utiliser (`credentials: 'omit'`) ;
2. **il peut mentir ou tomber**. Avant d'afficher « vérifié », comparer deux nœuds indépendants, donc une adresse de plus ;
3. **il ouvre une sortie de plus** : si un script malveillant entrait dans la page, il pourrait y envoyer des données volées. Un nœud accepte aussi les envois : elles pourraient finir sur
  une chaîne publique, pour toujours. `connect-src` autorise une adresse, pas « lecture seulement ».

**La règle décidée** : une adresse exacte, sans `*`. Comparé à la règle commune du site :
```diff
- connect-src 'self' https://<projet>.supabase.co wss://<projet>.supabase.co https://api.pwnedpasswords.com;
+ connect-src 'self' https://<projet>.supabase.co wss://<projet>.supabase.co https://sepolia.base.org;
```
`api.pwnedpasswords.com` part, car cette page ne vérifie aucun mot de passe. **Toutes les autres pages restent identiques.**
**Le test qui garde la règle** : `tests/csp-chaine.test.mjs`, déjà actif. Il échoue si l'adresse de la chaîne apparaît sur une autre page, ou si une page autorise une
adresse hors de la liste décidée. L'appel ne part que si le membre clique sur « Vérifier la chaîne ».

**Sans rien ouvrir du tout** : une Edge Function lit la chaîne pour nous, à une adresse Supabase déjà autorisée. Le nœud ne voit plus l'IP du membre, mais le membre
doit alors nous croire. Recommandé : le navigateur pour « vérifier sans nous faire confiance » (§3), l'Edge Function pour ce que notre base doit confirmer.

## Sources
- [Base : se connecter au réseau](https://docs.base.org/base-chain/quickstart/connecting-to-base.md) et [robinets](https://docs.base.org/tools/network-faucets)
- [Polygon Amoy, présentation d'Alchemy](https://www.alchemy.com/overviews/polygon-amoy-testnet)
- [OpenSea : fin des réseaux de test](https://opensea.io/blog/articles/saying-goodbye-to-os1-whats-changing-and-what-comes-next)
