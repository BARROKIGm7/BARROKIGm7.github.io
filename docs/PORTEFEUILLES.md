# La connexion du portefeuille

> **Plan seulement** (Ajouts 23 et 24, 30 décembre 2026). Rien n'est lancé ni intégré. **Reste à écrire** : la comparaison des fournisseurs de portefeuille
> intégré, leurs domaines et la CSP (Ajout 23).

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

## 3. Si on changeait d'avis
Avant d'ouvrir la connexion par portefeuille à de nouveaux membres, il faudrait : un email confirmé ou Discord **obligatoire** avant de gagner quoi que ce soit ; des
codes de secours montrés une fois et gardés hachés ; un deuxième portefeuille conseillé ; un délai et une alerte avant tout changement ; des limites et un CAPTCHA, donc
un service extérieur à valider ; l'accord aux règles et aux 18 ans, comme pour Discord.
