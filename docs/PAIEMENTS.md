# Les paiements : résumé public

> **PHASE P7, FERMÉE.** Elle n'ouvre qu'après **l'avis écrit d'un juriste** ET **la validation d'Eykem**. Rien n'est construit, aucune clé n'est posée, aucun
> compte n'est relié.

Ce fichier ne contient que les règles. Le dossier de travail (établissements, démarches, frais, questions et réponses) est dans `private/`, que git ignore.
**N'écris jamais ici** : le nom d'une banque ou d'un contact, un montant, un numéro de compte ou de téléphone, une adresse de portefeuille.

## 1. WAPPπY ne touche jamais l'argent
1. L'acheteur paie le **vendeur, directement**, par un prestataire agréé.
2. Le prestataire confirme le paiement à notre serveur, avec une signature.
3. Notre registre note le transfert du butin et la référence de cette preuve. Rien d'autre.

- Pas de solde, pas d'acompte, pas de versement à un vendeur, pas de commission. Jamais d'argent d'un membre sur un compte personnel.
- **À refuser** : tout montage où l'argent passe, même une seconde, par un solde à notre nom.
- Une capture d'écran n'est pas une preuve. Seule compte la confirmation signée, vérifiée par le serveur.
- Un paiement n'achète jamais un niveau, de l'XP ou un badge. La cote n'est pas un prix.

## 2. Pas de paiement anonyme
**À ne pas reproposer.** Le prestataire doit savoir qui paie et qui reçoit. Les autres membres, eux, ne voient qu'un pseudonyme, et jamais le montant.
Sur une chaîne publique, l'adresse de l'acheteur reste visible par tous (CHAINE-BUTINS.md §2).

## 3. Choisir un prestataire
Le premier filtre est la **liste officielle des établissements agréés** par la banque centrale, avant les prix. Aucun n'est choisi. L'établissement bancaire dit ce
qu'il autorise sur un compte ; le juriste dit ce que la loi impose. Un oui du premier n'ouvre pas les ventes.

## 4. Les monnaies, dans cet ordre
| Ordre | Monnaie | Pourquoi | Le risque à dire |
|---|---|---|---|
| a | USDC, sur la même chaîne que le butin | paiement et transfert dans une seule transaction : les deux, ou aucun | l'émetteur peut bloquer une adresse ; il suit le dollar |
| b | ETH, même chaîne | même sécurité | son prix change |
| c | Bitcoin, converti ailleurs par le membre | il vit sur une autre chaîne | délai, frais, un intermédiaire de plus |

- La transaction unique demande un contrat de vente minimal, testé et **audité**.
- On n'ajoute jamais une monnaie sans vérifier trois choses : elle existe sur notre chaîne, son émetteur est connu, son adresse vient de son site officiel.
- L'absence de règle sur les cryptoactifs ne vaut pas autorisation : la question est pour le juriste.

## 5. Les portefeuilles du projet
**Aucune adresse n'existe.** Un jour, peut-être : une pour le soutien, une pour les dons, après l'avis du juriste. Aucune commission aujourd'hui.

- **Le projet NE REÇOIT JAMAIS l'argent d'un acheteur destiné à un vendeur.**
- **La clé d'un portefeuille qui reçoit de l'argent réel vit sur un portefeuille matériel, jamais dans un fichier, jamais dans le dépôt, jamais dans un `.env`,
  jamais dans un message.** Plusieurs signatures sont recommandées, par exemple 2 sur 3.
- Une adresse publiée l'est dans un fichier du dépôt et sur une page du site, identiques et datés ; un test les compare.
- Un don ne donne rien : ni niveau, ni badge, ni butin. Tout le monde voit les dons sur une chaîne publique.
- Aucun membre de WAPPπY ne demandera jamais une phrase de secours.
