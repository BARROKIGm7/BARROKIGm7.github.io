# Règles d'utilisation de WAPPπY

**Version 2026-12-23 — brouillon à faire relire par une personne compétente en droit avant
l'ouverture au public.** En t'inscrivant, tu acceptes ces règles. Si elles changent, une nouvelle
acceptation te sera demandée.

## 1. Ce qu'est WAPPπY
WAPPπY est un projet open source d'apprentissage. Il réunit :
- **WAKE_UP**, des contenus d'éveil (alchimie, psychologie, mystères, initiation) révélés par couches
  et accompagnés d'un **Décodage** qui distingue le documenté, le symbolique et le faux ;
- **La Machine**, des outils et des fiches de recherche en sources ouvertes (OSINT) et de
  cybersécurité **défensive** ;
- **le Labyrinthe**, des énigmes.

WAPPπY sert à **comprendre**, pas à nuire.

## 2. Qui peut s'inscrire
- Tu dois avoir **18 ans ou plus**.
- Un compte par personne. Tu es responsable de ce qui est fait avec ton compte ; garde ton mot de passe pour toi.

## 3. Ce que tu t'engages à faire
- Utiliser les outils **sur tes propres données, tes propres comptes, tes propres systèmes**, ou sur
  des cibles pour lesquelles tu as une **autorisation écrite** (programme de bug bounty, mission,
  environnement d'entraînement prévu pour ça).
- Respecter la loi du pays où tu te trouves et celle des pays concernés par tes recherches.
  Exemples : au Burkina Faso, la loi sur la protection des données personnelles (autorité : la CIL) ;
  en Suisse, la loi sur la protection des données (LPD) et le Code pénal, qui punit entre autres
  l'accès indu à un système informatique ; dans l'Union européenne, le RGPD et les lois nationales.
- Respecter les conditions d'utilisation des services externes vers lesquels WAPPπY te renvoie.

## 4. Ce qui est interdit
- Rechercher, compiler ou publier des informations sur une **personne privée** : son adresse, son lieu
  de travail, ses comptes, son numéro, ses proches, ses photos. Les outils de l'espace « Exposition »
  servent à vérifier **ta propre** trace.
- Harceler, traquer, menacer, intimider, faire du chantage ou exposer quelqu'un (« doxxing »).
- Tenter d'accéder à un compte, un appareil, une caméra ou un système qui n'est pas à toi sans autorisation.
- Utiliser WAPPπY pour acheter, vendre ou trouver des produits ou services illégaux.
- Contourner les protections de WAPPπY (tentatives d'accès aux comptes des autres, attaques contre
  la plateforme, automatisation abusive). Si tu trouves une faille, signale-la (section 10).
- Déposer ou partager des œuvres protégées complètes, ou des données personnelles d'autrui.
- Utiliser comme photo de profil l'image d'une autre personne sans son accord, une image protégée, ou un
  contenu illégal, haineux ou sexuel ; te faire passer pour quelqu'un d'autre.

## 5. Contenus et droits d'auteur
- Les extraits de WAKE_UP sont des **résumés rédigés pour WAPPπY** et de **courtes citations** avec leur
  source, au titre du droit de citation. Les œuvres originales restent la propriété de leurs auteurs.
- Certains livres présentés contiennent des **théories non prouvées ou fausses**. Ils sont étudiés
  pour être décodés, pas pour être crus : chaque passage de ce type est accompagné de son verdict et
  de ses sources.
- Aucun contenu de WAPPπY n'est un conseil médical, juridique ou financier. Les recettes anciennes
  d'alchimie sont présentées comme de l'histoire : **ne les reproduis pas**, plusieurs utilisent des
  produits toxiques.
- Le code de WAPPπY est libre (licence indiquée dans le dépôt).

## 6. Données que WAPPπY enregistre
| Donnée | Pourquoi |
|---|---|
| Pseudo, adresse email | ton compte |
| Mot de passe | **jamais lisible** : il est stocké sous forme chiffrée (hachée) par notre hébergeur de comptes, Supabase |
| Pilule, niveau, XP, privilèges | ta progression |
| Journal : inscription, connexions, choix de pilule et de personnage, extraits lus, énigmes tentées et résolues, outils ouverts — avec la date et l'heure | sécurité, lutte contre les abus, progression |
| Date et version des règles acceptées | preuve de ton accord |
| Date où tu as confirmé avoir 18 ans ou plus | preuve de ta déclaration ; ni ton âge ni ta date de naissance ne sont enregistrés |
| Si tu entres avec Discord : identifiant Discord, nom d'utilisateur, adresse de l'avatar, adresse email | reçus par Supabase pour relier ton compte Discord à ton compte WAPPπY. WAPPπY n'affiche **ni ton email ni ton avatar Discord**, ne garde aucun jeton Discord et **ne publie rien sur Discord** |
| Réponse au sondage des plateformes (demandée une fois) : Discord, Instagram, Snapchat, TikTok, X, Telegram, WhatsApp, YouTube ou aucune | choisir où ouvrir la communauté et proposer les bons boutons de connexion ; plus tard, proposer des épreuves et personnaliser ton espace. Les autres membres ne la voient pas ; l'admin ne consulte que les totaux |
| Personnage, bio et « À propos » (facultatifs) | te présenter. Cachés par défaut : les autres membres ne les voient que si tu choisis d'apparaître dans Pirates, avec ton pseudo, ton badge et ton niveau ; jamais ton email |
| Photo de profil (facultative) | te reconnaître. Elle est découpée et réencodée **dans ton navigateur** en une image de 256 pixels, sans ses données cachées (position GPS, appareil, date) ; l'original n'est jamais envoyé. Gardée dans un espace privé de Supabase, visible des autres membres seulement si tu choisis d'apparaître dans Pirates ; tu peux la remplacer ou la supprimer à tout moment |
| Badge « Vérifié » | dire que ton compte est confirmé par Discord et que tu as accepté les règles. Calculé à chaque affichage, il ne contrôle pas ton identité |

- **Adresse IP** : WAPPπY n'écrit ton adresse IP dans **aucune de ses propres tables**, et l'admin ne la voit pas dans l'observatoire. Mais le service d'authentification que nous utilisons, Supabase, la garde dans la partie de la base qu'il gère : avec ta session, jusqu'à ta déconnexion ou plus longtemps si tu ne te déconnectes pas, et dans son journal d'authentification pour certaines actions de sécurité. Cela sert à protéger ton compte. Les hébergeurs (GitHub Pages pour le site, Supabase pour les comptes et la base, en région Europe) la voient aussi à chaque visite et peuvent la garder dans leurs journaux techniques, selon leurs politiques de confidentialité.
- Les outils de La Machine qui travaillent sur tes fichiers (images, mots de passe, textes) le font
  **dans ton navigateur** : rien n'est envoyé. Seule exception documentée : la vérification de mot de
  passe envoie les 5 premiers caractères d'une empreinte à Have I Been Pwned (méthode du k-anonymat :
  ton mot de passe ne quitte jamais ton appareil).
- Conservation : le journal est gardé 12 mois (90 jours pour les usages d'outils) ; le compte, jusqu'à sa suppression.
- Tes droits : accès, rectification, suppression de ton compte et de tes données — écris au contact de
  la section 10.

### Ce qui est journalisé, et qui le lit
- **Pourquoi** : protéger les membres et prévenir les abus des outils (recherche sur une personne privée, automatisation, usage illégal). Jamais pour la publicité ni pour te noter.
- **Ce qui est gardé** : ton inscription, tes connexions et déconnexions, l'acceptation des règles, ton choix de pilule et de personnage, les extraits lus, les énigmes tentées et résolues, et les outils ouverts : qui, quel outil, quand.
- **Ce qui n'est jamais gardé** : tes mots de passe, tes fichiers, tes images de travail, le texte que tu traites, ni ce que tu cherches avec un outil. Les outils travaillent dans ton navigateur.
- **Combien de temps** : les usages d'outils sont effacés automatiquement après 90 jours ; il ne reste ensuite que des totaux par jour, sans nom. Le reste du journal est effacé après 12 mois.
- **Présence** : l'admin peut voir qui est connecté, sur quelle page et depuis quand. Cette information est effacée quelques minutes après ton départ.
- **Qui lit** : seulement l'admin, avec double authentification. Chaque action de l'admin est elle-même notée, y compris la lecture de ton historique.
- **Toi** : tu vois ton propre historique dans « Ma page », avec ce que l'admin a fait sur ton compte.
- **Alertes** : un usage suspect pourra être repéré automatiquement, mais aucune sanction n'est automatique : une personne décide.
- **Signalements** : si un membre signale ta photo de profil, l'admin peut la regarder, la retirer ou classer le signalement. On ne te dit pas qui a signalé.
- **Messages privés** : ils n'existent pas encore. Quand ils existeront, l'admin ne les lira **jamais librement** : il ne verra un message privé que s'il a été signalé, avec quelques messages autour pour comprendre, et cette lecture sera notée. C'est une promesse, pas un réglage. Limite à connaître : ces messages ne seront pas chiffrés de bout en bout ; la personne qui gère la base chez Supabase garde un accès technique, qu'elle s'engage à ne pas utiliser pour les lire.
- **Suspension** : tu lis le motif à ta prochaine visite et tu peux contester la décision par le contact de la section 10.

## 7. Sanctions
En cas de non-respect de ces règles, ton compte peut être **suspendu ou supprimé**, sans préavis si
l'abus est grave. Les abus qui relèvent du droit pénal peuvent être signalés aux autorités.

## 8. Pas de garantie
WAPPπY est fourni tel quel, par un projet personnel et communautaire. Les outils et les liens externes
peuvent changer ou cesser de fonctionner. Vérifie toujours une information importante à sa source.

## 9. Changements
Les règles peuvent évoluer. Chaque nouvelle version porte une date ; tu devras l'accepter pour continuer.

## 10. Contact
Contact et signalement de faille : [signalement privé GitHub](https://github.com/BARROKIGm7/BARROKIGm7.github.io/security/advisories/new).
Adresse email dédiée au projet : bientôt.
Voir aussi `/.well-known/security.txt`.

## 11. Qui vous parle
- **WAPPπY n'a et n'aura jamais de faux membres humains.** Nous ne créons aucun compte qui se fait passer pour une personne. C'est une promesse, pas un réglage : elle ne se désactive pas.
- **Interlocuteurs automatiques** : ils n'existent pas encore. Quand ils existeront, certains de tes interlocuteurs seront des **guides automatiques** : des programmes, pas des personnes.
- **Les reconnaître** : le nom « Guide automatique », un badge et une couleur à part, et une phrase visible dans chaque conversation. Ils ne prennent jamais un pseudo humain et ne racontent jamais une vie.
- **Leurs sources** : ils répondent seulement à partir des sources validées par WAPPπY, et les citent à chaque réponse. S'ils ne trouvent pas, ils le disent. Ils peuvent se tromper.
- **Leurs limites** : leurs réponses **ne remplacent pas un professionnel**. Ils refusent la santé, le droit, les finances, la sécurité offensive et tout conseil personnalisé.
- **Profils d'essai** : pour tester le site, nous pouvons créer des profils marqués « DÉMO ». Ils n'écrivent jamais à un membre et n'apparaissent pas quand le site est ouvert au public.
