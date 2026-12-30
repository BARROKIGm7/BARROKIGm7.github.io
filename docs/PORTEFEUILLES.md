# La connexion du portefeuille

> **Rien de tout cela n'est construit aujourd'hui** : plan seulement (Ajouts 23 et 24, Correctif E, 30 décembre 2026). Pages lues le 30/12/2026.
> **[À VÉRIFIER]** = pas trouvé dans une source officielle.

## 1. Décision : pas de connexion par portefeuille (Ajout 24)
On **n'active pas** « Sign in with Web3 ». On construit le **rattachement** d'un portefeuille à un compte existant.

- **Récupération** : Supabase écrit que ces comptes « will not have an email address or phone number associated with them ». Notre conclusion : portefeuille perdu,
  compte perdu, avec le pseudo, le niveau, les épreuves, les échos et les butins. Supabase permet d'ajouter ensuite un email ou un compte social, mais rien n'y oblige.
- **Abus** : créer un portefeuille est « free and easy to automate ». Supabase conseille des limites et un CAPTCHA, ce qui va contre notre règle anti-abus.
- **Transparence** : aucune de plus. Elle vient du registre et de la racine publiée.

Source : [documentation de Supabase](https://supabase.com/docs/guides/auth/auth-web3), lue le 30/12/2026.

## 2. « Rattacher mon portefeuille »
1. Le membre, déjà connecté, donne son adresse. La base écrit un message EIP-4361 : domaine, date, nombre à usage unique, pseudo.
2. Il le signe dans son portefeuille. C'est gratuit et n'autorise aucune dépense.
3. La base retrouve l'adresse à partir de la signature et garde **l'adresse publique seulement**.

Une adresse, un seul compte ; cinq au plus par membre, une principale, toutes détachables. Cinq demandes par minute, vingt par jour ; une demande vaut cinq minutes
et un seul essai. Toute action qui engage le membre demandera une **nouvelle** signature.

- **SQL à relire, à ne pas lancer** : [portefeuilles.sql](../supabase/propositions/portefeuilles.sql). L'interrupteur naît coupé.
- **Test d'attaque** : [portefeuilles.test.sql](../supabase/propositions/portefeuilles.test.sql), passé le 30/12 sur une base locale jetable.

**Limites** : si un membre signe lui-même le message préparé pour le compte d'un autre, son adresse ira à cet autre. Le message nomme donc le compte : il faut le
lire. Les portefeuilles « contrat » (clé d'accès, plusieurs signatures) sont refusés pour l'instant. Avant d'ouvrir : annoncer l'adresse publique dans les règles.

## 2 bis. Pourquoi le SQL refuse Coinbase Smart Wallet
**Conséquence d'abord : tant que ce qui suit n'est pas fait, le portefeuille intégré que nous recommandons (partie 6) ne peut pas être rattaché à un compte.**

- **Portefeuille classique** : une clé, une adresse calculée à partir d'elle. La signature suffit pour retrouver l'adresse, par un calcul. Notre SQL le fait seul.
- **Portefeuille-contrat** : l'adresse est celle d'un **programme** sur la chaîne, pas d'une clé. Il peut avoir plusieurs propriétaires, dont des clés d'accès, qui
  signent avec une autre courbe. Aucun calcul ne ramène à l'adresse : il faut **demander au contrat** si la signature est bonne.

Cette question a un standard, [EIP-1271](https://eips.ethereum.org/EIPS/eip-1271) : on appelle `isValidSignature(empreinte, signature)`, et le contrat répond
`0x1626ba7e` si c'est oui. La base ne lit pas la chaîne : elle refuse donc, plutôt que d'accepter sans savoir.

**Ce qu'il faudrait ajouter (rien n'est fait) :**
1. **Un petit service à nous**, par exemple une fonction Supabase, qui interroge la chaîne. Jamais le navigateur du membre : il pourrait mentir sur la réponse.
2. **Un accès à un nœud de Base**, donc un fournisseur de plus. S'il ment ou tombe, la vérification aussi : en interroger deux, et refuser s'ils ne sont pas d'accord.
3. **[ERC-6492](https://eips.ethereum.org/EIPS/eip-6492)**, pour un portefeuille pas encore posé sur la chaîne : sans contrat, il n'y a personne à qui poser la question.
4. **Dans le SQL** : le type d'adresse (classique ou contrat) et la chaîne, car un contrat vaut pour une chaîne précise ; une fonction réservée à ce service, qui reprend
   la même demande à usage unique, les mêmes limites et « une adresse, un seul compte ».
5. **Une nouvelle vérification à chaque action qui engage** : les propriétaires d'un contrat peuvent changer, et une réponse d'hier ne vaut plus aujourd'hui.
6. **Des tests d'attaque** : contrat qui dit toujours oui, réponse d'une autre chaîne, contrat absent, nœud muet, propriétaire retiré, signature réutilisée.

Le cas « toujours oui » n'ouvre qu'à son auteur : ce contrat est le sien. Il interdit en revanche de compter une adresse comme une personne.

## 3. Si on changeait d'avis
Avant d'ouvrir la connexion par portefeuille à de nouveaux membres, il faudrait : un email confirmé ou Discord **obligatoire** avant de gagner quoi que ce soit ; des
codes de secours montrés une fois et gardés hachés ; un deuxième portefeuille conseillé ; un délai et une alerte avant tout changement ; des limites et un CAPTCHA, donc
un service extérieur à valider ; l'accord aux règles et aux 18 ans, comme pour Discord.

## 4. La règle des clés
> **WAPPπY ne garde JAMAIS de clé privée, ni entière ni en morceaux, ni en base, ni dans un fichier, ni dans un service à nous.**

Le site prépare, **le membre signe**. Jamais de signature automatique, de délégation ni d'ordre groupé. Les fonctions de ce genre existent chez les fournisseurs
(« signataires de session », agents, abonnements) : elles restent **éteintes**, et un test le vérifiera.

## 5. Chemin A : le portefeuille que le membre a déjà (à construire en premier)
Bouton « Connecter mon portefeuille », puis le rattachement de la partie 2.

| Où est le portefeuille | Comment | Domaine à ouvrir |
|---|---|---|
| Extension de l'ordinateur | standard du navigateur : EIP-1193, et EIP-6963 pour proposer la liste | **aucun** |
| Téléphone, navigateur interne du portefeuille | la même chose : le membre ouvre WAPPπY dans son application | **aucun** |
| Téléphone, autre navigateur | WalletConnect (Reown) : code QR ou lien | ceux de la partie 8 |

**Ordre proposé** : les deux premières lignes, sans rien ajouter au site. WalletConnect ensuite, seulement si des membres en ont besoin : il ajoute une bibliothèque, un
identifiant de projet et un relais qui voit passer les connexions. [Son offre gratuite](https://reown.com/pricing) a des seuils.

Se connecter ne rattache rien : l'adresse n'est gardée qu'après la signature.

## 6. Chemin B : un portefeuille créé pour le membre
| | **Coinbase Smart Wallet** | **Privy** | **Turnkey** | **Dynamic** |
|---|---|---|---|---|
| **(a) Peut-il SEUL déplacer les fonds ?** | **non** : la clé d'accès est sur l'appareil du membre | **non**, selon lui : clé en deux parts, réunies dans une enclave | **non**, selon lui, si le compte n'appartient qu'au membre ; il faut croire l'enclave et son équipe | **non**, selon lui : deux parts, les deux nécessaires |
| **(b) Exporter la clé** | pas la clé d'accès ; on **ajoute un second propriétaire**, avec une clé à soi | **oui**, clé complète | **oui**, clé ou phrase | **oui** |
| **(c) S'il ferme ou coupe** | le contrat reste sur la chaîne, mais il faut avoir ajouté le second propriétaire **avant** | clé exportée **avant**, sinon perdu | idem ; il décrit un plan de reprise | idem ; reprise hors ligne à préparer, avec un service à nous |
| **(d) Coût** | aucun prix trouvé pour le site ; frais de réseau au membre | gratuit jusqu'à 499 membres actifs par mois, puis 299 $ par mois | 25 signatures gratuites par mois, puis 0,10 $ chacune ; ou 99 $ par mois | non trouvé (page fermée) |
| **(e) Afrique de l'Ouest** | question ouverte, partie 9 | question ouverte | question ouverte | question ouverte |
| **(f) Code ouvert** | **contrat : oui, MIT** ; application : non | non trouvé pour l'enclave | en partie | non trouvé |
| **Va sur notre site statique ?** | sans doute [À VÉRIFIER] | oui, en autorisant les styles en ligne | oui, avec des cadres extérieurs | **non** : il veut un nombre neuf créé par un serveur à chaque page |

**(a) est ce que chaque fournisseur affirme.** Nous ne pouvons pas ouvrir leur enclave pour vérifier. Aucun n'est écarté sur ce critère ; le seul dont la réponse se
lit dans un contrat public est le premier.

Sources : [contrat Coinbase](https://github.com/coinbase/smart-wallet), [SDK actuel](https://docs.cdp.coinbase.com/coinbase-wallet/overview) ·
Privy : [sécurité](https://docs.privy.io/security/security-faqs), [prix](https://www.privy.io/pricing) ·
Turnkey : [clés](https://docs.turnkey.com/security/non-custodial-key-mgmt), [reprise](https://docs.turnkey.com/security/disaster-recovery), [prix](https://www.turnkey.com/pricing) ·
Dynamic : [architecture](https://www.dynamic.xyz/docs/embedded-wallets/mpc/architecture), [reprise](https://www.dynamic.xyz/docs/embedded-wallets/mpc/offline-recovery), [CSP](https://www.dynamic.xyz/docs/overview/security/content-security-policy).

### Classement
1. **Coinbase Smart Wallet, recommandé, mais pas rattachable aujourd'hui** (partie 2 bis). Aucune part de clé chez un tiers, contrat public, aucun abonnement trouvé.
2. **Privy.** Vrai export de clé, domaines bien documentés. Mais une part de clé chez lui, et un prix qui saute à 299 $ au 500e membre actif.
3. **Turnkey.** Solide, mais payer chaque signature ne va pas à un site gratuit.
4. **Dynamic.** Écarté : incompatible avec GitHub Pages.

**Ce qu'on perd avec le premier choix** :
- la clé d'accès est liée au domaine du fournisseur. S'il disparaît, elle ne sert plus. **Le second propriétaire doit donc être posé avant le premier butin** ;
- on dépend de Coinbase, une société américaine : ouverture aux membres du Burkina **à demander par écrit avant tout** ;
- le produit vient de changer de nom et de documentation, et un autre SDK est annoncé : attendre qu'il soit stable ;
- c'est un portefeuille-contrat. Le SQL le **refuse** : il ne pourra pas être rattaché avant le travail décrit en partie 2 bis.

**Conclusion** : construire A, puis mesurer combien de membres restent bloqués sans portefeuille. B seulement si ce nombre le justifie. Sans portefeuille, le butin
reste au registre, avec la même cote et les mêmes droits.

## 7. Quitter WAPPπY en gardant ses butins
1. **Butin publié sur la chaîne** : il est à l'adresse du membre, pas à nous. Il le voit et le déplace avec n'importe quel portefeuille compatible.
2. **Butin seulement au registre** : il n'existe que chez nous. Avant de partir, le membre le publie, ou télécharge son image, sa fiche et son fichier de preuve.
3. **Portefeuille intégré** : d'abord exporter la clé ou ajouter un second propriétaire, puis **essayer** d'envoyer un butin avec l'autre portefeuille.
4. Ensuite, détacher l'adresse et supprimer le compte. Les butins publiés ne bougent pas.

Cette page doit exister **avant** la première publication, et rester lisible sans compte.

## 8. Avant toute intégration
### Ce que chacun verrait
| | Adresse IP et navigateur | Adresse publique | Email ou identité | Opérations |
|---|---|---|---|---|
| Extension, navigateur interne | selon le portefeuille | oui | non | celles que le membre signe |
| WalletConnect | oui | oui | non | chiffrées entre les deux appareils, selon lui [À VÉRIFIER] ; il voit qui se connecte, et quand |
| Portefeuille intégré | oui | oui | **oui**, si le membre s'y connecte par email | oui |

### La CSP : proposition, NON APPLIQUÉE
Correction : le site n'interdit pas toute sortie. Ses pages autorisent déjà Supabase et `api.pwnedpasswords.com`. Seule la maquette interdit tout.

La règle est écrite dans chaque page. Seule la future page des butins, `butins.html`, changerait ; **toutes les autres restent identiques**.

**Chemin A, sans WalletConnect** : aucun changement.

**Avec WalletConnect** ([liste officielle](https://docs.reown.com/advanced/security/content-security-policy)), seulement ce qui sert à la connexion, à réduire pendant l'essai :
```diff
- connect-src 'self' <Supabase> https://api.pwnedpasswords.com;
+ connect-src 'self' <Supabase> https://rpc.walletconnect.com https://rpc.walletconnect.org
+   https://relay.walletconnect.com https://relay.walletconnect.org wss://relay.walletconnect.com wss://relay.walletconnect.org
+   https://api.web3modal.com https://api.web3modal.org;
+ frame-src https://verify.walletconnect.com https://verify.walletconnect.org;
```
La mesure d'audience de Reown (`pulse`) et les notifications restent fermées.

**Avec Privy** ([liste officielle](https://docs.privy.io/security/implementation-guide/content-security-policy)) :
```diff
- script-src 'self'; style-src 'self';
+ script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline';
+ child-src et frame-src https://auth.privy.io https://verify.walletconnect.com https://verify.walletconnect.org https://challenges.cloudflare.com;
+ connect-src … https://auth.privy.io https://*.rpc.privy.systems https://explorer-api.walletconnect.com
+   wss://relay.walletconnect.com wss://relay.walletconnect.org wss://www.walletlink.org;
```
Deux reculs : un script d'une autre société dans la page, contraire à notre règle « pas de CDN », et des styles en ligne autorisés.

**Avec Turnkey** : `connect-src https://api.turnkey.com https://authproxy.turnkey.com` et `frame-src https://export.turnkey.com`, d'après les adresses citées dans sa
documentation. Aucune liste officielle complète trouvée **[À VÉRIFIER]**.

**Avec Coinbase Smart Wallet** : aucune liste officielle trouvée **[À VÉRIFIER]**. À relever pendant un essai, avant de décider.

**Avec Dynamic** : son exemple ouvre `connect-src` à tout `https:`. Refusé.

### L'ordre
1. Relire et lancer le SQL du rattachement, interrupteur coupé. 2. Annoncer l'adresse publique dans les règles. 3. Chemin A sur **Base Sepolia**. 4. WalletConnect, si besoin.
5. Essai du chemin B sur Base Sepolia, si besoin.

**Rien sur le vrai réseau** avant l'audit du contrat et l'avis écrit du juriste.

## 9. QUESTION OUVERTE : les membres d'Afrique de l'Ouest
**Nous ne savons pas** si ces fournisseurs acceptent des membres au Burkina Faso et dans les pays voisins. Aucune page officielle lue le 30/12/2026 ne le dit clairement.
Ce silence n'est ni un oui ni un non : aucun fournisseur n'est retenu avant une **réponse écrite**.

À poser telles quelles à Coinbase, Privy et Turnkey (Dynamic est écarté) :

1. Une personne qui vit au Burkina Faso peut-elle créer et utiliser un portefeuille chez vous aujourd'hui ? Et au Mali, au Niger, en Côte d'Ivoire, au Sénégal, au
   Ghana, au Togo et au Bénin ?
2. Avez-vous une liste officielle des pays exclus ou limités ? Où est-elle publiée, et comment sommes-nous prévenus, nous et nos membres, si elle change ?
3. Le blocage suit-il l'adresse IP, le pays déclaré, la pièce d'identité ou la boutique d'applications ? Qu'arrive-t-il à un membre qui voyage ou utilise un VPN ?
4. Si un pays est exclu plus tard, le membre peut-il encore **sortir** : exporter sa clé, ajouter un propriétaire, envoyer ses butins ? Pendant combien de temps ?
5. Demandez-vous une pièce d'identité ? À partir de quand, et les pièces de ces pays sont-elles acceptées ?
6. La création marche-t-elle sans numéro de téléphone ? S'il en faut un, les codes par SMS arrivent-ils sur les réseaux de ces pays ?
7. Un éditeur de site installé au Burkina Faso, sans société, peut-il ouvrir un compte développeur chez vous et accepter vos conditions ?
8. Le réseau d'essai Base Sepolia est-il ouvert dans ces mêmes pays, sans condition de plus ?
9. Quelles fonctions manquent dans ces pays (achat, vente, frais payés pour le membre), même si le portefeuille s'ouvre ?
10. Le service fonctionne-t-il sur un téléphone Android modeste, avec une connexion lente, et dès quelle version ?

| Fournisseur | Question envoyée le | Réponse écrite du | Résultat |
|---|---|---|---|
| Coinbase | — | — | ouvert |
| Privy | — | — | ouvert |
| Turnkey | — | — | ouvert |
