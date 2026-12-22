# Les étapes pour Claude Code

Chaque étape contient : **avant** (ce que tu fais à la main), le **prompt** à coller dans Claude Code,
et la **vérification**. On ne passe à l'étape suivante que si la vérification est bonne.
Les étapes 0 à 6 forment la version de cette nuit ; les suivantes viennent ensuite.

Astuce : en début de séance, tape simplement dans Claude Code
`Lis CLAUDE.md et docs/ARCHITECTURE.md, puis dis-moi où on en est dans docs/PROMPTS.md.`

---

## Étape 0 — Préparer (à la main, 15 minutes)

**Dossier et kit**
```bash
cd ~/wapiti                       # le dossier que tu as créé
unzip ~/Downloads/wappity-kit.zip -d .    # ou ~/Téléchargements selon la langue de Kali
ls                                 # tu dois voir CLAUDE.md, docs/, supabase/, assets/…
git init -b main                   # sans risque si c'est déjà fait
git add -A && git commit -m "chore: kit de départ WAPPπY"
```
Vérifie : `git status` dit « nothing to commit ». Le fichier `PRIVE-reponses-enigmes.md`
ne doit **pas** apparaître dans `git ls-files` (il est ignoré).

**Supabase**
1. Projet `wapiti` créé, région Europe.
2. **SQL Editor → New query** : colle tout `supabase/migrations/0001_init.sql` → **Run**.
   Puis une nouvelle requête avec `supabase/migrations/0002_seed.sql` → **Run**.
   Résultat attendu : « Success ». Dans **Table Editor**, tu vois `profiles`, `sources` (5 lignes),
   `fragments` (3), `enigmes` (4).
3. **Authentication → Sign In / Providers → Email** : désactive « Confirm email » pour les tests.
4. **Authentication → URL Configuration** : Site URL `http://localhost:8080` pour l'instant ;
   Redirect URLs : `http://localhost:8080/**` et `https://barrokigm7.github.io/**`.
5. **Project Settings → API / API Keys** : garde sous la main la **Project URL** et la clé
   **publishable** (ou *anon*). La clé **secret** / *service_role* : tu ne la donnes à personne.

**GitHub** : dépôt `BARROKIGm7.github.io`, public, vide.

**Outils** : `git --version`, `node --version` (18 ou plus), `python3 --version`, puis lance `claude` dans `~/wapiti`.

---

## Étape 1 — Le socle du site

**Prompt**
```text
Lis CLAUDE.md et docs/ARCHITECTURE.md. On fait l'étape 1 de docs/PROMPTS.md : le socle du site.
1. Crée assets/js/config.js à partir de assets/js/config.example.js. Demande-moi l'URL du projet
   Supabase et la clé publishable. Jamais la clé secrète.
2. Vendorise @supabase/supabase-js v2 : installe-le dans un dossier temporaire hors du dépôt,
   copie un build navigateur en UN SEUL fichier (le bundle UMD du paquet, en principe
   dist/umd/supabase.js — vérifie dans le paquet) et sa LICENSE dans assets/vendor/supabase/,
   note version et source dans assets/vendor/VERSIONS.md. Pas de node_modules dans le dépôt.
3. Polices : JetBrains Mono (licence OFL) en woff2 dans assets/fonts/ avec sa licence.
4. assets/css/base.css : thème terminal / Matrix (fond quasi noir, vert néon, rouge et bleu des
   pilules) en variables CSS, focus visible, prefers-reduced-motion respecté.
5. assets/js/supabase-client.js (client unique) et assets/js/ui.js (états chargement / erreur).
6. Pages : index.html (accueil terminal, logo assets/logo/wappity-logo.svg en grand, pluie Matrix
   en canvas désactivée si reduced-motion, bouton [ entrer ] vers auth.html), regles.html (contenu
   fidèle de POLICY.md), confidentialite.html, 404.html, robots.txt, .well-known/security.txt
   (demande-moi le contact).
7. Sur chaque page : CSP en balise meta — default-src 'self'; script-src 'self'; style-src 'self';
   img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://<projet>.supabase.co
   wss://<projet>.supabase.co https://api.pwnedpasswords.com; object-src 'none'; base-uri 'self' —
   et meta referrer no-referrer. Aucun script ni style en ligne.
Vérifie en lançant `python3 tools/serve.py 8080` et dis-moi quoi ouvrir et quoi voir.
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Vérification** : http://localhost:8080 montre l'accueil et le logo ; la console du navigateur (F12)
n'affiche aucune erreur CSP ; `git status` ne montre aucun `node_modules`.
Tous les écrans : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.

---

## Étape 2 — Inscription et connexion

**Avant**, dans Supabase :
- Authentication → Sign In / Providers → Email : « Confirm email » désactivé.
- Authentication → URL Configuration : Site URL `http://localhost:8080` ; Redirect URLs
  `http://localhost:8080/**` et `https://barrokigm7.github.io/**`.

**Prompt**
```text
Étape 2 de docs/PROMPTS.md : authentification.
- auth.html avec deux onglets, Connexion et Inscription.
- Inscription : pseudo (3 à 24 caractères A-Z a-z 0-9 _ . -) vérifié en direct par
  rpc('username_available', { p_username }) avec un délai de 400 ms ; email ; mot de passe
  (12 caractères minimum, indicateur de force) ; deux cases obligatoires : « J'ai lu et j'accepte les
  règles d'utilisation » (lien vers regles.html) et « J'ai 18 ans ou plus ».
  supabase.auth.signUp avec options.data = { username, policy_version: POLICY_VERSION }
  (POLICY_VERSION = '2026-12-22' dans config.js). Session créée → wake.html ; sinon message
  « vérifie tes emails ».
- Connexion : email + mot de passe → signInWithPassword → rpc('log_event', { p_event: 'login' })
  → si me().pill vaut 'none' → wake.html, sinon hub.html.
- Mot de passe oublié : resetPasswordForEmail avec redirectTo vers auth.html ; gère l'événement
  PASSWORD_RECOVERY pour saisir le nouveau mot de passe (updateUser).
- assets/js/guard.js pour les pages protégées : pas de session → auth.html ; règles non acceptées
  ou d'une autre version → écran d'acceptation (rpc('accept_policy')) ; statut suspended → message.
- Déconnexion : log_event('logout') puis signOut.
- Erreurs Supabase traduites en français clair.
Vérifie avec 2 comptes de test et montre-moi les lignes créées dans profiles et activity_log.
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Vérification** : pseudo déjà pris refusé, mot de passe trop court refusé, case non cochée refusée ;
dans Supabase, `profiles` contient tes comptes avec `policy_accepted_at` rempli.
Tous les écrans : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.

---

## Étape 2b — Le fond galactique et les échos (deux parties)

**Partie 1 — la base des échos**
```text
Crée supabase/migrations/0004_echos.sql (table echos, fonction echos_flottants, règles : phrases de
la partie WAKE_UP seulement, Décodage obligatoire pour une théorie, jamais une réponse d'énigme) et
ses tests supabase/tests/20_echos.sql (38 règles). Eykem lance 0004 dans le SQL Editor.
```

**Partie 2 — le fond infini, les échos et le formulaire**
```text
- assets/js/galaxy-core.js (logique pure) + galaxy.js (dessin canvas 2D) + fond.js (branchement) :
  un monde différent à chaque visite, qui se régénère sans fin — galaxie spirale et courants d'étoiles,
  grilles en fil de fer, grille temporelle qui bat comme une horloge, échos qui se décodent.
  Même fond sur auth.html, wake.html et hub.html ; qualité adaptative ; bouton pause mémorisé ;
  image fixe en mouvement réduit.
- assets/js/echos.js : rpc('echos_flottants') au chargement puis toutes les 3 minutes (au plus un
  appel par minute), réserve de 60 échos, mots de secours si la base ne répond pas.
- Formulaire en verre, champs et boutons discrets (36 px à la souris, 44 px au toucher), cases à
  cocher sur mesure, l'œil dans chaque champ mot de passe.
- Tests : tests/galaxy-core.test.mjs et tests/echos.test.mjs (node --test).
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Vérification** : fluide à 360 px et 1280 px, au moins 30 images par seconde avec le processeur
ralenti 4 fois ; contraste du formulaire d'au moins 4,5:1 par-dessus le fond ; échos de 11 à 20 px.
Tous les écrans : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.

---

## Étape 3 — Le portail, le son, la scène des pilules et le hub (avec la 3b)

**Prompt**
```text
Étape 3 de docs/PROMPTS.md (avec la 3b). Ne pousse rien. Captures et mesures dans le Chromium de
test, jamais dans le navigateur d'Eykem. Ne choisis JAMAIS de pilule avec le compte d'Eykem : pour le
parcours réel, un seul compte de test (pseudo test_pilule, mot de passe gardé hors du dépôt), noté
dans le bilan pour qu'Eykem le supprime. Réutilise le fond de l'étape 2b (galaxy-core.js, galaxy.js,
echos.js, fond.js). Ne touche pas à la pluie Matrix de l'accueil.
A. Portail (index.html, demande 63) : le bouton « Entrer » devient un portail illuminé au cadre
   original (anneaux de lumière fins et concentriques qui respirent et tournent en sens contraires,
   glyphes de la pluie qui gravitent). Vrai <button> « Entrer — ouvrir le portail », clavier et
   toucher, au moins 44 px, plus lumineux au survol et au focus. Au clic, ouverture en ~1,5 s : le
   cadre s'élargit, l'intérieur révèle la galaxie (la caméra accélère). Destination : la connexion,
   ou la suite si une session existe (même logique que guard.js). Second clic ou Échap : on passe.
   Mouvement réduit : fondu de 300 ms.
B. Moteur de son (assets/js/ambiance.js, 3b) : un seul AudioContext créé au premier geste ; son
   COUPÉ par défaut ; bouton son + volume sur toutes les pages, en haut à droite, 44 px ; choix
   mémorisés (localStorage dans un try/catch) ; pause quand l'onglet est caché ; volume général bas ;
   tout synthétisé. Ondes célestes : nappe lente (quintes et octaves, LFO lents sur désaccord et
   filtre), souffle cosmique (bruit filtré qui balaie), réverbération longue (ConvolverNode, réponse
   générée de 4 à 6 s), sifflements descendants (« whistlers ») et chœurs montants (« chorus »), le
   tout tournant autour de l'auditeur (PannerNode HRTF), audible aussi sur haut-parleurs.
   Évènements : ouverture du portail, tic du terminal, pilule rouge à gauche / bleue à droite au
   survol ou au focus, glitch à la confirmation, onde grave (rouge) ou carillon calme (bleue) au
   choix. Aucune information uniquement par le son. Tests node : coupé par défaut, choix mémorisé,
   aucun AudioContext avant un geste (faux AudioContext), volume borné.
C. Scène des pilules (wake.html, demandes 20 et 65) : fond en mode « néant » (caméra presque à
   l'arrêt, grille temporelle éteinte, étoiles qui s'éloignent, galaxie lointaine). Deux pilules en
   vraie 3D, rendu maison en canvas 2D (capsules éclairées, reflet spéculaire, ombre douce, rotation
   lente, lévitation, reflet sur un sol invisible, parallaxe à la souris sur ordinateur). Texte tapé :
   « Tu peux encore choisir. » / « Bleue : tu restes à la surface. » / « Rouge : tu vois jusqu'où va le
   terrier. C'est définitif. » Deux vrais <button> « Pilule bleue — rester à la surface » et
   « Pilule rouge — aller au fond, définitif » ; la pilule ciblée s'illumine. Rouge : <dialog> « Pas de
   retour en arrière » (focus piégé, « Je prends la rouge » / « Revenir »), puis
   rpc('choose_pill',{p_pill:'red'}). Bleue : rpc('choose_pill',{p_pill:'blue'}). Refus rouge → bleue
   affiché proprement. Après le choix : plongée puis hub.html (fondu en mouvement réduit). Routage :
   sans pilule → wake ; avec pilule → hub ; un compte bleu qui suit « prendre la pilule rouge »
   arrive sur wake.html avec seulement le chemin rouge.
D. Hub (hub.html) : fond.js avec les échos, logo, carte profil via rpc('me') (pseudo, pilule,
   niveau, titre, XP, barre vers next_level_xp), trois portes (WAKE_UP, La Machine, Labyrinthe) qui
   affichent « bientôt » tant que leur page n'existe pas ; un compte bleu voit un lien discret
   « prendre la pilule rouge ». Clavier et mobile.
E. Documentation : PROMPTS (étape 3, 3b, 3c), ARCHITECTURE §16, TRACABILITE (ligne 65).
F. Vérification : node --test ; parcours test_pilule (bleue, rouge, bleue refusée) et lignes
   pill_blue / pill_red du journal ; captures de index (fermé, en train de s'ouvrir), wake et hub à
   360×740, 768×1024 et 1280×800, portrait et paysage ; aucun son avant un clic ; mouvement réduit ;
   console sans erreur ni violation de CSP ; temps par image sur wake.html à 1280 px puis en
   simulation téléphone (processeur ralenti 4 fois).
Commits : « feat: portail d'entrée », « feat: moteur de son et ondes célestes »,
« feat: scène des pilules et hub », « docs: étape 3 ».
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Vérification** : bleu puis rouge accepté, rouge puis bleu refusé ; `activity_log` montre
`pill_blue` et `pill_red`. Aucun AudioContext avant un geste ; son et volume mémorisés.
Tous les écrans : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.

---

## Étape 3b — Le moteur d'ambiance

**Faite avec l'étape 3** (partie B du prompt ci-dessus) : `assets/js/ambiance.js` et
`tests/ambiance.test.mjs`. Les sons propres aux autres galaxies viendront avec elles (demande 46).

---

## Étape 3c — Connexion avec Discord

**Prompt**
```text
Étape 3c : la connexion avec Discord (demande 64). Ne pousse rien. N'utilise pas le navigateur
d'Eykem et ne te connecte jamais à Discord avec son compte : le vrai essai Discord, c'est Eykem.
Côté Supabase et Discord, Eykem règle tout : fournisseur Discord activé avec le Client ID et le
Client Secret (saisi seulement dans Supabase), adresse de retour de Supabase (/auth/v1/callback)
ajoutée dans le portail Discord. Aucun secret dans le dépôt.
A. Le bouton : sur auth.html, dans les deux onglets, « Continuer avec Discord », même style verre
   et néon, texte seulement (aucun logo copié). supabase.auth.signInWithOAuth({ provider:
   'discord', options: { redirectTo } }), redirectTo construit depuis SITE_URL (config.js) et qui
   revient sur auth.html ; vérifier que l'adresse fait partie des Redirect URLs de Supabase
   (localhost:8080 pour les essais, barrokigm7.github.io ensuite). Au retour, la session est
   récupérée comme pour l'email ; erreurs (refus, annulation) traduites par translateError.
B. Premier passage : tant que policy_accepted_at est vide, guard.js envoie sur « Finaliser ton
   entrée », et nulle part ailleurs : pseudo (mêmes règles, rpc('username_available'), mise à jour
   de profiles.username), « J'accepte les règles d'utilisation » avec lien, « J'ai 18 ans ou plus »,
   puis rpc('accept_policy', { p_version: POLICY_VERSION }) ; ensuite le routage habituel. Ni
   avatar Discord (la CSP bloque les images externes) ni jeton Discord gardé.
C. Vie privée : confidentialite.html et le tableau des données de POLICY.md (et regles.html, sa
   copie fidèle) : avec Discord, Supabase reçoit l'identifiant Discord, le nom d'utilisateur,
   l'adresse de l'avatar et l'email ; WAPPπY n'affiche ni l'email ni l'avatar et ne publie rien.
D. Tests node (routage, pseudo, redirectTo, erreurs OAuth) ; captures du bouton et de l'écran
   « Finaliser ton entrée » à 360×740 et 1280×800 (session simulée, sans vrai compte Discord) ;
   PROMPTS, ARCHITECTURE §3, TRACABILITE (64 à 🔄).
Commits : « feat: connexion avec Discord », puis « docs: étape 3c ».
Termine par : modifié / exécuté / testé / reste à vérifier, avec la liste de ce qu'Eykem teste.
```
**Fait** : `onboarding.html` (« Finaliser ton entrée »), `assets/js/onboarding.js`, routage dans
`assets/js/lib/route.js` (testé). Avant de partir vers Discord, le bouton lit les réglages publics de
Supabase : si Discord n'y est pas activé, il l'explique au lieu d'envoyer vers une erreur brute.

**Vérification** : un compte Discord de test reste sur « Finaliser ton entrée » tant que les règles ne
sont pas acceptées (wake et hub y renvoient) ; ensuite il suit le même routage (wake sans pilule, hub
avec). Refus sur Discord : retour sur la connexion avec un message clair.
Pour vérifier une adresse de retour sans se connecter à Discord, simuler une annulation : la seconde
commande affiche où Supabase renvoie. Si ce n'est pas l'adresse demandée, elle manque dans les
Redirect URLs et Supabase est retombé sur sa Site URL.
```bash
U=https://<projet>.supabase.co
S=$(curl -s -o /dev/null -w '%{redirect_url}' -G "$U/auth/v1/authorize" -d provider=discord \
  --data-urlencode redirect_to=http://localhost:8080/auth.html | sed -E 's/.*[?&]state=([^&]*).*/\1/')
curl -s -o /dev/null -w '%{redirect_url}\n' -G "$U/auth/v1/callback" -d error=access_denied --data-urlencode "state=$S"
```
Ouvrir le site par `http://localhost:8080`, pas par `http://0.0.0.0:8080` (auth.html corrige l'adresse).
Tous les écrans : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.

---

## Étape 3d — Profil de pirate

**Prompt**
```text
Étape 3d de docs/PROMPTS.md : chaque membre choisit son profil de pirate dans une liste. (demande 70)
- Base (nouvelle migration, sans rien effacer) : table des profils de pirate (nom, avatar dessiné
  pour WAPPπY, niveau requis, ordre), lisible par les comptes actifs ; colonne du profil choisi dans
  profiles ; rpc('choose_pirate_profile') qui refuse un profil dont le niveau requis dépasse celui
  du compte (la sécurité est dans la base, pas dans le bouton) et journalise le choix.
- Quelques profils de départ (niveau 0) ; d'autres se débloquent avec le niveau (déblocages
  enrichis à l'étape 10). Avatars : dessins originaux en SVG dans assets/, aucune image tierce.
- Hub : le profil choisi s'affiche sur la carte ; écran « Choisir mon profil » : liste des profils,
  les verrouillés visibles mais grisés avec le niveau requis ; choix modifiable à tout moment.
- rpc('me') renvoie le profil choisi.
- Tests SQL : un profil verrouillé est refusé, même appelé depuis la console ; un profil débloqué est
  accepté ; le choix est journalisé.
- Utilisable au clavier et sur mobile ; trois états visibles (chargement, succès, erreur).
- Guidage (demande 77, règle dans CLAUDE.md) : poser le Guide réutilisable (« > GUIDE : … », qu'on peut
  couper, lu par les lecteurs d'écran), la carte « Ton prochain pas » dans le hub, la courte visite de
  première entrée et le bouton « ? ».
- Badge « Vérifié » (demande 79, docs/ESPACE-PIRATE.md §4) : calculé par la base, renvoyé par rpc('me'),
  affiché après l'avatar et le pseudo ; forme propre et texte pour les lecteurs d'écran. Tant que
  « Confirm email » est désactivé, un email seul ne donne pas le badge. Test SQL : impossible à écrire
  depuis le navigateur.
- « Ma page », première version (demande 83, docs/ESPACE-PIRATE.md §3.13) : personnage, pseudo, bio, badges.
  Le reste (visibilité, butins, collections, suppression du compte) vient en phase 2.
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Vérification** : un profil verrouillé ne peut pas être choisi, même depuis la console ; le profil
choisi apparaît dans le hub et reste modifiable.
Tous les écrans : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

---

## Étape 4 — L'admin, version 1

L'esprit, les objets et la sécurité de l'admin sont décrits dans ARCHITECTURE §8. Trois temps :
**4a** la maquette, **4b** la sécurité, **4c** les écrans. On ne passe pas au suivant sans l'accord d'Eykem.

**Avant** (par Eykem) : au début de l'étape, dans le SQL Editor de Supabase, avec ton pseudo :
```sql
update public.profiles set role = 'admin' where username = 'TON_PSEUDO';
```
Le résultat doit indiquer une seule ligne modifiée. Prépare aussi une application de codes (TOTP) sur ton
téléphone : elle sera demandée en 4b.

**Prompt**
```text
Étape 4 de docs/PROMPTS.md : admin v1, l'observatoire de l'Alchimiste du Système (ARCHITECTURE §8).

4a. MAQUETTE D'ABORD, puis arrêt.
- L'accueil de l'admin seulement, avec des données marquées « démo », sans connexion à la base :
  panneaux en verre sur l'univers vivant, astrolabe, menu des neuf sections avec leurs objets.
- Captures à 360, 768, 1280 et 1920 px. Attends la validation d'Eykem avant 4b et 4c.
- Faite le 22/12 : admin-maquette.html (données inventées). Une fois validée, elle sert de modèle à 4c, puis
  elle est retirée avec assets/js/admin-maquette/ et assets/css/admin-maquette.css.
  Avant 4c, prévoir les migrations qui lui manquent : journal des outils (90 jours et totaux anonymes),
  alertes, présence, motif de suspension montré au membre, historique dans « Ma page » (ARCHITECTURE §8.6).

4b. SÉCURITÉ, avant tout écran qui montre une donnée.
- Nouvelle migration : is_admin() exige aussi une session de niveau aal2 (auth.jwt() ->> 'aal').
  Les règles RLS et _require_admin() passent déjà par elle. Montre le SQL à Eykem, qui le lance.
- Écran TOTP avec supabase.auth.mfa : enroll (QR code et code à recopier), challenge, verify ;
  getAuthenticatorAssuranceLevel() dit s'il faut inscrire l'appareil ou demander le code.
  Le QR code et le secret ne sont jamais journalisés ni enregistrés par WAPPπY.
- Proposer un second appareil de secours et écrire dans le README quoi faire si le téléphone est perdu.
- Chaque action d'administration laisse une ligne admin_action, écrite par la base. Repérer les tables que
  l'admin peut encore modifier directement (sources, extraits, énigmes, niveaux, échos…) et les faire passer
  par des fonctions ou des déclencheurs qui journalisent.
- <meta name="robots" content="noindex, nofollow"> sur les pages admin. Retirer /admin/ de robots.txt :
  une page interdite de lecture ne montre pas son noindex.
- Tests SQL : visiteur, membre et admin en aal1 refusés partout ; admin en aal2 accepté ; admin suspendu
  refusé ; chaque action journalisée.

4c. ÉCRANS, après validation de la maquette.
- admin/index.html, assets/css/admin.css et des SVG originaux (aria-hidden="true") : Tableau de bord,
  Membres, Journal, Échos, Signalements actifs ; Sources, Fragments et énigmes, Règles et versions, Réglages
  annoncés « bientôt », avec l'étape où ils arrivent. Chaque objet a toujours son nom écrit à côté.
- Si me().role n'est pas 'admin' : « accès réservé » (la vraie protection est dans la base).
- Membres (clé) : tableau rempli par rpc('admin_list_users') — pseudo, email, pilule, niveau, XP, rôle,
  privilèges, statut, inscription, dernière connexion, règles acceptées — avec recherche et tri.
  Panneau d'édition → rpc('admin_update_user', { p_id, p_level, p_role, p_privileges, p_status, p_pill }).
  Bouton « Envoyer un lien de réinitialisation » → supabase.auth.resetPasswordForEmail(email,
  { redirectTo }). Aucun champ mot de passe nulle part.
- Journal (sablier) : 100 derniers événements depuis la vue activity_feed, puis temps réel avec un channel
  postgres_changes sur les INSERT de public.activity_log, ouvert seulement une fois la session en aal2 ;
  pseudos via un cache ; filtres.
- Tableau de bord (astrolabe) : membres, inscriptions, connexions, totaux du sondage
  (admin_platform_totals), actifs aujourd'hui, pilules rouges / bleues, énigmes résolues.
- Échos (alambic ; table echos, migrations 0004 et 0009) : c'est ici qu'Eykem valide, plus dans un fichier.
  Liste des propositions : la phrase, sa mention « inspiré de », le livre et la page. Boutons Valider,
  Refuser et Modifier le texte ; filtres par livre et par statut (propose, valide, refuse), recherche ;
  cases pour valider ou refuser plusieurs lignes à la fois, avec le nombre de lignes avant de confirmer.
  Aussi : ajout (nos mots, ou une phrase liée à la couche d'un extrait WAKE_UP), éteindre ou rallumer,
  rendre public ou non. Les refus de la base (théorie sans Décodage, réponse d'énigme, doublon, plus de
  90 caractères) sont expliqués en clair, ligne par ligne : une ligne refusée ne bloque pas les autres.
  Nouvelle migration : fonctions security definer admin_list_echos, admin_review_echos(p_ids, p_statut) et
  admin_edit_echo(p_id, p_texte), qui commencent par _require_admin() et écrivent chacune dans le journal
  (admin_action : action et numéros, jamais le texte) ; retirer ensuite à authenticated l'écriture directe
  dans echos, pour que rien ne se fasse sans journal. Tests SQL : membre et visiteur refusés, chaque action
  journalisée, réponse d'énigme refusée à la modification, écho refusé jamais reproposé par l'outil.
- Signalements (œil ; images de profil, demande 89) : file des signalements, retrait de l'image du bucket « avatars ».
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Vérification** : admin ouvert dans un navigateur, compte de test connecté dans un autre :
la ligne `login` apparaît en direct. Un compte non admin sur admin/ ne voit aucune donnée, et le compte
admin non plus tant que le code TOTP n'est pas saisi, même en appelant la base depuis la console.
Tous les écrans : testé à 360, 768, 1280 et 1920 px, en portrait et en paysage ; clavier seul, cibles de
44 px, contraste d'au moins 4,5:1 au pire pixel du fond, mouvement réduit, fluidité avec l'univers en fond.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

**Limite connue** : sans SMTP, Supabase envoie très peu d'emails, parfois seulement aux membres de
l'équipe du projet. Teste la réinitialisation du mot de passe avec ton propre email.

---

## Étape 5 — La Machine et le Dork Builder

**Prompt**
```text
Étape 5 de docs/PROMPTS.md : La Machine et le Dork Builder.
- machine/index.html : grille des modules de docs/ARCHITECTURE.md §7 (Dork Builder actif, les autres
  « bientôt »), style terminal, protégée par guard.js.
- data/dorks.json : opérateurs site:, filetype:, intitle:, inurl:, intext:, "…", -, *, OR, after:,
  before:, AROUND(n) — chacun avec une explication courte et un exemple ; préciser que cache: n'existe
  plus et que AROUND n'est pas documenté officiellement. Recettes d'audit d'un domaine : fichiers
  oubliés (filetype pdf, xlsx, docx, txt, log), dossiers ouverts (intitle:"index of"), pages admin et
  login (inurl:admin, inurl:login), autres sous-domaines (site:domaine -inurl:www), pages récentes (after:).
- machine/dorks.html et assets/js/dorks.js : domaine, mots-clés, opérateurs cochables, recettes,
  aperçu de la requête en direct, « Ouvrir dans Google » (nouvel onglet, rel noopener noreferrer,
  https://www.google.com/search?q= + requête encodée), « Copier », historique local (localStorage
  dans un try/catch). Bandeau : « Audite tes propres sites. Chercher est légal ; se connecter ou
  télécharger sur un système qui n'est pas à toi peut ne pas l'être. »
- Logique pure dans assets/js/lib/dork-core.js et tests node --test dans tests/dork-core.test.mjs
  (encodage, pas d'espace après les deux-points, guillemets, combinaisons).
- rpc('log_event', { p_event: 'tool_open', p_detail: 'dork-builder' }) à l'ouverture.
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Vérification** : `node --test` passe ; trois recettes ouvertes sur un domaine à toi donnent des résultats cohérents.
Tous les écrans : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

---

## Étape 6 — Mise en ligne

**Avant** : dépôt `BARROKIGm7.github.io` vide sur GitHub. Si git demande de te connecter :
`gh auth login` (GitHub CLI) — c'est toi qui tapes tes identifiants, jamais Claude.
Si `gh` manque : `sudo apt install gh`, puis lance toi-même `gh auth login`.

**Prompt**
```text
Étape 6 de docs/PROMPTS.md : mise en ligne. Ne pousse rien sans mon OK final.
- Vérifie .gitignore (private/, PRIVE-*, .env, node_modules/, *.pdf) puis montre-moi `git status`
  et la liste exacte des fichiers qui partiront.
- Vérifie que .nojekyll est présent à la racine (sans lui, GitHub Pages ne publie pas .well-known/).
- Cherche dans tout le dépôt des secrets (service_role, sb_secret_, "PRIVATE KEY", mots de passe,
  réponses d'énigmes) et montre-moi le résultat.
- Ajoute le remote https://github.com/BARROKIGm7/BARROKIGm7.github.io.git, fais le commit,
  puis attends mon OK avant `git push -u origin main`.
- Explique-moi l'activation de GitHub Pages (Settings → Pages → Deploy from a branch → main → / root)
  et les réglages Supabase de docs/ARCHITECTURE.md §13.
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Vérification** : https://barrokigm7.github.io/ s'affiche ; inscription, connexion, pilule et admin
marchent en ligne ; aucune erreur CSP dans la console. Dans Supabase, passe la Site URL sur
`https://barrokigm7.github.io`.
Dans GitHub, active Settings → Security → **Private vulnerability reporting** : le lien de contact de
`security.txt`, `regles.html` et `confidentialite.html` en dépend.
Tous les écrans : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

**Fin de la version de cette nuit.**

---

## Étape 7 — Le lecteur WAKE_UP

```text
Étape 7 de docs/PROMPTS.md : le lecteur WAKE_UP.
- eveil/index.html : sources visibles avec leur nature et leurs droits ; pour chacune, ses extraits
  publiés en cartes.
- eveil/fragment.html?id=… : affiche les couches que la base renvoie (elle ne renvoie que celles
  autorisées). reveal 'toujours' : visible ; 'clic' : bouton « révéler » avec effet de déchiffrement ;
  'survol' : au survol, au toucher ET au focus clavier ; 'avec_couche_1' : apparaît avec la couche 1 ;
  'temps' : « s'ouvre dans X jours » sans révéler le contenu. Verdict en badge (documenté,
  non prouvé, faux, symbole, opinion) et sources cliquables ; citation avec sa page.
  Couches absentes pour un compte bleu : « verrouillée — pilule rouge », sans contenu.
- eveil/concept.html?id=… : la superposition — tous les extraits visibles d'un concept, empilés,
  translucides, légèrement décalés et flous ; cliquer une lentille la « mesure » : elle passe devant,
  les autres s'effacent.
- rpc('mark_fragment_read') à la première lecture complète ; mise à jour de l'XP affichée.
- Jetons de pirate (demande 61) : jetons de jeu, sans valeur et sans cryptomonnaie, cachés dans les
  extraits et l'interface ; vérifiés côté serveur, jamais en clair dans le dépôt ; chaque jeton donne
  de l'XP et ne compte qu'une fois ; impossible à forger depuis le navigateur.
- Épreuves mises en scène (demande 62) : certaines révélations arrivent comme des événements du
  système (transmission interceptée, faux terminal, alerte, fichier caché), toujours jouables au
  clavier et sans animation.
- Pilules des missions (demande 69) : si la piste est retenue, les jetons ont la forme de petites
  pilules de cristal (même rendu que wake.html) ; la décision se prend à l'étape 10.
Vérifie avec les 3 extraits de démo : compte bleu, compte rouge niveau 0, compte rouge niveau 4.
Termine par : modifié / exécuté / testé / reste à vérifier.
```

**Vérification** : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

## Étape 8 — Admin des contenus et import de PDF

```text
Étape 8 de docs/PROMPTS.md : admin des contenus.
- Sources : création et édition (table sources). Envoi du PDF dans le bucket privé 'sources'
  (storage.from('sources').upload(`${id}/${fichier}`)), storage_path enregistré, téléchargement
  par lien temporaire createSignedUrl(60) réservé à l'admin.
- Import PDF : vendorise pdfjs-dist (build navigateur + worker + licence). Lis le PDF dans le
  navigateur, extrais le texte page par page, repère les titres (lignes courtes en majuscules,
  « 1. », « CHAPITRE », « 14.3 ») et propose un découpage en extraits. Propose le type (éveil,
  énigme, fiche) d'après le contenu (beaucoup de code et d'exercices → énigme) ; l'admin confirme
  d'un clic. Signale les passages à exclure (santé, recettes, adresses .onion, données personnelles).
- Éditeur d'extrait : 4 couches (texte, citation ≤ 400 caractères + page, verdict, sources), pilule,
  niveau, jours, révélation, concepts, lentille ; aperçu « vu en bleu / vu en rouge » ; bouton Publier
  qui affiche clairement le refus de la règle du Décodage.
- Le texte brut du PDF n'est jamais enregistré en base : seules les couches rédigées.
Termine par : modifié / exécuté / testé / reste à vérifier.
```

**Vérification** : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

## Étape 9 — Découpage local des PDF

```text
Étape 9 de docs/PROMPTS.md : tools/ingest.
- Projet Python avec uv (ou venv) dans tools/ingest/, dépendance pypdf ou pdfplumber, README.
- python ingest.py private/pdfs/<fichier>.pdf → private/drafts/<source>.json : texte par page,
  structure détectée avec des règles par livre (chapitres numérotés ; parties et paragraphes ;
  « secrets » et recettes ; sections et exercices « valide la section X » ; chapitres), extraits
  proposés (titre, pages, concepts suggérés), alertes (santé, recettes toxiques, .onion, données
  personnelles).
- Option --ollama : si Ollama tourne en local, brouillon de résumé par extrait avec un petit modèle
  qui tient sur CPU (vérifie lequel et dis-moi la RAM nécessaire) ; sinon l'option s'ignore proprement.
- Aucun accès réseau (sauf Ollama local), rien écrit hors de private/.
- Dans l'admin, écran Import : « charger un brouillon JSON ».
- L'outil propose 3 à 5 phrases-échos courtes par extrait WAKE_UP ; l'admin les valide.
Lance-le sur mes 5 PDF (je les mets dans private/pdfs/) et montre le nombre d'extraits et les alertes.
Termine par : modifié / exécuté / testé / reste à vérifier.
```

**Vérification** : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

## Étape 10 — Le Labyrinthe

```text
Étape 10 de docs/PROMPTS.md : le Labyrinthe.
- labyrinthe/index.html : carte des énigmes visibles dessinée d'après `requires` — résolues,
  ouvertes, fermées — en grille de labyrinthe dont les chemins s'allument.
- labyrinthe/enigme.html?id=… : énoncé, indices révélés un par un, champ de réponse (monospace si
  answer_kind = 'code'), envoi par rpc('submit_answer') ; messages : juste (+XP, animation), faux,
  trop de tentatives, passage fermé ; mise à jour du profil.
- Admin → Énigmes : éditeur (énoncé, indices, prérequis, pilule, niveau, XP, date de test), réponses
  acceptées envoyées par rpc('admin_set_enigme_answers') puis effacées du formulaire, statut par
  rpc('admin_enigme_status'), publication.
- Jetons de pirate (demande 61) : missions qui demandent de trouver des jetons cachés dans le
  Labyrinthe ; plus de jetons, plus de niveau ; vérification côté serveur, réponse jamais en clair.
- Épreuves mises en scène (demande 62) : énigmes et quiz ancrés dans l'univers pirate et le système,
  avec du suspense dans l'interface (transmission interceptée, faux terminal, alerte, fichier caché) ;
  toujours jouables au clavier et sans animation.
- Pilules des missions (demande 69), deux pistes à trancher avec Eykem : jetons en forme de petites
  pilules de cristal ; aux moments clés d'une mission, un choix rouge (curiosité, plus risqué, plus
  d'XP) ou bleu (confort, plus sûr), vérifié côté serveur.
- Profils de pirate (demande 70) : de nouveaux profils se débloquent avec le niveau et les missions ;
  le refus d'un profil verrouillé reste dans la base.
- Niveaux et ROOT (demandes 74 et 101) : DEUX ÉCHELLES SÉPARÉES (décision d'Eykem, 23/12/2026) :
  1. ROOT : 7 étapes de 7 niveaux chacune ;
  2. les niveaux du membre, de 0 à 12, affichés sous le pseudo.
  Ne pas calculer l'une à partir de l'autre. Aujourd'hui, l'étape en bleu de ROOT suit encore le niveau
  du membre (table levels, 0 à 5) : ce lien provisoire est à remplacer à cette étape.
  AVANT de coder, Eykem écrit : les noms, les règles de passage de chaque échelle, et laquelle ouvre les
  personnages (niveaux 1, 3 et 5 aujourd'hui) et la création de butins (niveau 7). Ne rien inventer.
  Ensuite seulement, une migration, montrée à Eykem, qui la lance.
- Terminal de ROOT (demandes 107 et 108) : l'effet existe (assets/js/root-terminal.js), avec des lignes DÉMO.
  Pour les vraies lignes : flux RSS choisis par Eykem dans l'admin (actualité et théories), récupérés par n8n
  ou une Edge Function, stockés en base. Seulement le titre (90 caractères au plus), le nom de la source et un
  lien, jamais l'article. Conditions d'utilisation de chaque source vérifiées avant de l'ajouter. Filtre
  automatique : appels à la violence, haine contre un groupe, données personnelles, conseils médicaux
  dangereux. Dans l'admin : liste des sources et interrupteur d'arrêt. Bouton « Signaler » sur chaque ligne.
  La base ne donne ces lignes qu'aux comptes à pilule rouge (RLS). Un titre de théorie suit la règle du Décodage.
- Sland (demande 101) : quand un membre la débloque, un clic sur le cadenas l'emmène dans « une autre
  dimension ». Contenu et condition à définir par Eykem. La base vérifie la condition et ne donne le texte
  qu'à ce moment-là : jamais dans le HTML ni le JavaScript.
- Page des niveaux (demande 82) : selon docs/ESPACE-PIRATE.md §3.12.
- Équipage (demande 71) : pas à cette étape ; plus tard, après la mise en ligne, seulement sur
  volontariat et caché par défaut (décision ouverte, liée au classement).
Termine par : modifié / exécuté / testé / reste à vérifier.
```
**Ensuite** : saisis toi-même les réponses de `PRIVE-reponses-enigmes.md` dans l'admin, puis publie.

**Vérification** : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

## Étape 11 — La Machine complète (une sous-étape à la fois)

```text
Étape 11a de docs/PROMPTS.md : module Images. Vendorise exifr et suncalc. Lecteur EXIF de fichier
local (rien n'est envoyé) avec coordonnées GPS en texte ; nettoyeur qui réencode l'image par canvas
et propose le téléchargement sans métadonnées ; ELA (recompression JPEG qualité 90, différence
amplifiée, explication : un indice, pas une preuve) ; recherche inversée par URL d'image vers
Google Lens, TinEye, Yandex et Bing en nouveaux onglets — vérifie chaque format d'URL à la main
avant de le garder ; pour un fichier local, explique comment l'envoyer soi-même ; SunCalc : date,
heure, latitude, longitude → azimut, hauteur du soleil, longueur relative des ombres ; liens
InVID-WeVerify, Forensically, FotoForensics, RevEye.
```
```text
Étape 11b : module Exposition (ta propre trace). Mot de passe : SHA-1 par crypto.subtle, envoi des
5 premiers caractères à https://api.pwnedpasswords.com/range/XXXXX, comparaison locale, explication
du k-anonymat. Téléphone : libphonenumber-js vendorisé — pays, type, validité, formats — et un
message clair : aucun outil ne localise un téléphone par son numéro. IP : leçon sur ce que voit un
site, l'imprécision de la géolocalisation IP et les plages privées (10/8, 172.16/12, 192.168/16) qui
ne sont pas sur Internet — avec la fausse capture « GhostTrack » comme exemple ; pas d'appel à un
service tiers sans l'ajouter à la CSP et à confidentialite.html. Miroir : ce que le navigateur révèle
(langue, fuseau, écran, user-agent, cœurs, mémoire, rendu WebGL), calculé en local, avec conseils.
Liens : Have I Been Pwned, Mozilla Monitor, WhatsMyName pour TES pseudos, Sherlock sur Kali
(vérifie le paquet avec apt-cache policy sherlock).
```
```text
Étape 11c : Arsenal et Pièges. data/arsenal.json depuis docs/REFERENCES.md (seulement les liens
marqués vérifiés) : id, nom, catégorie, description, lien officiel, licence, où il tourne, niveau,
cadre légal, verdict, post d'origine. machine/arsenal.html : filtres, recherche, cartes, verdict en
couleur. machine/pieges.html : les pièges repérés dans les commentaires, sans aucun lien vers eux.
```
```text
Étape 11d : fiches Labo mobile (parcours pas à pas sur Kali, chaque commande avec sa vérification ;
nom de l'image Docker de MobSF à vérifier dans son README officiel ; cibles OWASP MAS Crackmes et
DIVA), Menaces (RAT, hameçonnage, vol de session, faux outils : reconnaître et se protéger), Darknet
& Tor (réécrit depuis la doc officielle du Tor Project, v2/v3, I2P, Freenet, VPN, veille légitime,
jamais d'annuaire ; énigme onion-v2-v3), Exposition réseau (sa propre IP sur Shodan ; caméras des
autres = ligne rouge), Matériel, IA & OSINT (checklist d'audit d'un pack de skills avant installation).
```
```text
Étape 11e : module Outils, tout en local : Base64, hex, URL ; SHA-1 et SHA-256 par Web Crypto ;
décodeur JWT (lecture seule, sans vérification de signature, avertissement) ; générateur de mots de
passe (crypto.getRandomValues) et testeur ; testeur de regex ; lien CyberChef.
```

**Vérification** : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

## Étape 12 — Finitions et ouverture

```text
Étape 12 de docs/PROMPTS.md : finitions.
- Terminal caché (appui long sur le logo ou taper `wake` au clavier) : help, whoami, level, pill,
  goto <galaxie>, matrix, clear, about — et quelques secrets menant à des énigmes.
- PWA : site.webmanifest, icônes depuis le logo, service worker (statique en cache, HTML réseau
  d'abord, jamais de cache des réponses Supabase).
- Audit accessibilité et performance (Lighthouse), corrections.
- Emails : brancher un SMTP dans Supabase, réactiver « Confirm email », tester inscription et mot de
  passe oublié. Sans session juste après l'inscription, la réponse au sondage n'est pas enregistrée :
  guard.js repose la question à la première entrée ; éviter ce doublon.
- Sécurité : relire toutes les politiques RLS ; si Postgres est installé en local, lancer
  supabase/tests (voir son README).
- README, CONTRIBUTING, LICENSE confirmée, SECURITY.md ; version 1.0.
Termine par : modifié / exécuté / testé / reste à vérifier.
```

**Vérification** : testé à 360 px, 768 px et 1280 px, en portrait et en paysage.
Guidage : le guidage de l'écran est en place (Guide, ?, écran jamais vide).

---

## Phase 2 — L'espace pirate

Après l'étape 12, dans cet ordre : 72, 73, 75, 74, 76, 79. Pour **chaque** étape :
- **au début**, relire `docs/ESPACE-PIRATE.md` et les captures de `private/inspiration/` (jamais commitées) ;
- **à la fin**, comparer chaque écran côte à côte avec sa capture (demande 78) et noter les écarts dans
  le bilan ; les images de comparaison restent dans `private/` ;
- le guidage de l'écran est en place (Guide, ?, écran jamais vide) ;
- testé à 360 px, 768 px et 1280 px, en portrait et en paysage ;
- terminer par : modifié / exécuté / testé / reste à vérifier.

### Phase 2.1 — Les écrans de l'espace pirate (demandes 72 et 78)
```text
Phase 2.1 de docs/PROMPTS.md. Relis docs/ESPACE-PIRATE.md et les captures.
- Barre du bas, Accueil, Équipage, Explorer, Personnes à suivre, Collection, Sélecteur, Coffre et profil
  d'un membre, selon les fiches, avec nos noms et nos icônes. Composants partagés, pas de copie par écran.
- Recherche (demande 80, §3.10) ; suite de « Ma page » (demande 83, §3.13) : visibilité, lien Discord,
  suppression du compte.
- Base : visibilité publique au choix du membre, coupée par défaut (demande 71, à trancher avant) ;
  abonnements, activités, cœurs, vues et signalements protégés par RLS ; jamais l'email.
- Logique pure testée avec node --test : nombres abrégés, notation compacte, variation, temps relatif.
- Tant que les NFT n'existent pas : écrans vides guidés, ou données marquées « démo ».
```
**Vérification** : un membre non volontaire n'apparaît nulle part, même par un appel direct à la base.

### Phase 2.2 — Le serveur Discord (demande 73)
```text
Phase 2.2 de docs/PROMPTS.md. Relis docs/ESPACE-PIRATE.md et les captures.
- Eykem crée le serveur (salons, règles, modération) ; le site y mène depuis le hub et l'espace pirate,
  dans un nouvel onglet, avec une explication avant de sortir. Aucun widget ni script Discord.
- Les rôles Discord selon le niveau viendront plus tard.
```
**Vérification** : le lien du hub ouvre le bon serveur.

### Phase 2.3 — Connexion avec un portefeuille (demande 75)
```text
Phase 2.3 de docs/PROMPTS.md. Relis docs/ESPACE-PIRATE.md et les captures.
- « Sign in with Web3 » de Supabase pour Ethereum (EIP-4361) : vérifie l'API et les réglages dans la
  documentation officielle avant de coder. Eykem active le fournisseur, les limites de débit et le CAPTCHA.
- Un CAPTCHA charge un service externe : montre à Eykem l'effet sur la CSP, la règle « pas de CDN » et
  confidentialite.html, et attends son accord.
- Premier passage : « Finaliser ton entrée » (pseudo, règles, 18 ans), comme avec Discord.
- Avant la signature, le Guide explique ce qu'on signe : pas une transaction, aucun frais, et jamais la
  phrase secrète. Mets à jour POLICY.md, regles.html et confidentialite.html (adresse publique).
```
**Vérification** : essai d'Eykem avec un portefeuille de test ; sans les règles acceptées, aucun accès.

### Phase 2.4 — Création de butins au niveau 7 (demandes 74 et 83)
```text
Phase 2.4 de docs/PROMPTS.md. Relis docs/ESPACE-PIRATE.md et les captures.
- Les niveaux au-delà de 5 sont posés à l'étape 10 (demande 101) ; vérifie qu'ils y sont.
- Brouillons de butins et « Mes collections » dans Ma page (§3.13) : la base refuse la création sous le niveau 7. Sous ce niveau, l'écran explique le
  chemin restant au lieu d'un simple refus.
```
**Vérification** : création refusée sous le niveau 7, même depuis la console (test SQL).

### Phase 2.5 — Les NFT, sur le réseau de test (demande 76)
```text
Phase 2.5 de docs/PROMPTS.md. Relis docs/ESPACE-PIRATE.md et les captures. RÉSEAU DE TEST SEULEMENT.
- Avant de coder, fais trancher par Eykem : Base ou Polygon (et donc le réseau de test), les règles de prix,
  la monnaie affichée. Propose un contrat open source reconnu et audité, pas un contrat maison.
- Avant publication : contrôle de qualité, empreinte SHA-256, empreinte visuelle anti-copie, validation
  par l'admin ; le tout gardé dans Supabase avec un registre chaîné vérifiable.
- Carte et page d'un butin (demande 81, §3.11), avec le lien « Vérifier » vers le registre.
- Ventes de portefeuille à portefeuille : le site ne détient jamais l'argent ni aucune clé.
- Le Guide explique frais, risque de perte et caractère définitif avant chaque signature ; bandeau
  « Réseau de test, aucune valeur réelle ».
- Réseau principal : interdit sans l'avis écrit d'un juriste ET l'accord explicite d'Eykem.
```
**Vérification** : publication, vente et variation de prix sur le réseau de test ; image copiée signalée ;
registre modifié à la main détecté.

### Phase 2.6 — Badge « Certifié » et avatar personnalisé (demande 79)
```text
Phase 2.6 de docs/PROMPTS.md. Relis docs/ESPACE-PIRATE.md et les captures.
- « Certifié » : accordé et retiré par l'admin, journalisé, affiché partout où un membre apparaît.
- Avatar envoyé par le membre : recompressé, métadonnées effacées, taille limitée, invisible des autres
  tant que l'admin ne l'a pas validé ; contrôles refaits côté Supabase, pas seulement dans le navigateur.
```
**Vérification** : un badge ne peut pas être forgé depuis le navigateur ; un avatar non validé reste privé.

---

## Si ça bloque
- **Erreur « permission denied » ou données vides** : c'est le RLS qui fait son travail. Vérifie que
  le compte est connecté, actif, a accepté les règles, et a la bonne pilule et le bon niveau.
- **Inscription qui échoue avec « Database error saving new user »** : relance `0001_init.sql` ;
  vérifie dans Supabase → Logs → Postgres.
- **Emails qui n'arrivent pas** : normal sans SMTP ; garde « Confirm email » désactivé pour les tests.
- **Erreurs CSP dans la console** : ajoute l'adresse manquante dans la balise meta de la page
  concernée, uniquement si elle est légitime et documentée dans confidentialite.html.
