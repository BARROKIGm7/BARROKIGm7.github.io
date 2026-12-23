<p align="center"><img src="assets/logo/wappity-logo.svg" alt="WAPPITY" width="520"></p>

# WAPPπY

Plateforme open source d'**éveil** et de **cybersécurité défensive**, par Eykem (Wapiti Studio) :
cybersécurité défensive, open source, on vérifie, on décode.

- **WAKE_UP** — des textes révélés par couches, avec un *Décodage* qui sépare le documenté, le
  symbolique et le faux. Pilule bleue : la surface. Pilule rouge : tout, et c'est définitif.
- **La Machine** — OSINT et cybersécurité défensive : outils qui tournent dans ton navigateur,
  arsenal de références vérifiées, labos guidés. Pour ta propre trace et tes propres systèmes.
- **Le Labyrinthe** — des énigmes reliées entre elles, nées des cours de code.

> Comprendre avant de modifier, construire avant de complexifier, tester avant d'affirmer,
> documenter avant d'oublier.

## Comment c'est fait
Site statique (HTML, CSS, JavaScript natif) servi par GitHub Pages, et Supabase pour les comptes,
les niveaux, les contenus protégés et le journal. Aucun outil ne fouille personne depuis nos serveurs.
Détails : [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

État du projet et prochaine action : [`docs/ETAT-DU-PROJET.md`](docs/ETAT-DU-PROJET.md).

## Lancer en local
1. Copier `assets/js/config.example.js` en `assets/js/config.js`, avec l'URL du projet Supabase et la clé
   publishable (jamais la clé secrète).
2. `python3 tools/serve.py 8080` puis http://localhost:8080
   (ce serveur refuse `private/`, les fichiers cachés et les réponses d'énigmes ; pas de `http.server`).

## La base
Dans Supabase → SQL Editor, lancer **une seule fois chacun, dans l'ordre**, les fichiers de
`supabase/migrations/`, de `0001_init.sql` à `0011_outils_connus.sql`. Ne jamais relancer une ancienne migration
après une plus récente. Ensuite, `supabase/checks/sante.sql` (lecture seule) dit si tout est en place.

## Lancer les tests
- Site : `node --test` (Node 22 ou plus). Les tests `*-e2e` ouvrent Chromium, certains Firefox, avec un Supabase
  simulé : aucun vrai compte n'est touché. Un seul fichier : `node --test tests/nav-e2e.test.mjs`.
- Base : sur un Postgres local, voir [`supabase/tests/README.md`](supabase/tests/README.md).

## Règles
L'utilisation est encadrée par [`POLICY.md`](POLICY.md) : on s'entraîne sur soi, sur ses systèmes
ou avec une autorisation écrite. Pas de recherche sur des personnes privées.

## Contribuer
Propositions bienvenues par issue ou pull request : outils vérifiés (`docs/REFERENCES.md`),
corrections, traductions. Aucun secret, aucun PDF, aucune réponse d'énigme dans le dépôt.

## Licences et remerciements
- Code : MIT (`LICENSE`). Textes originaux de WAPPπY : CC BY-SA 4.0 (proposé).
- Les œuvres citées restent la propriété de leurs auteurs (résumés et courtes citations uniquement).
- Structure inspirée de cod3xdecode.github.io — merci au collègue qui l'a créé.

## Admin : l'observatoire

`admin.html` demande le rôle admin et un code à 6 chiffres (TOTP). C'est la base qui vérifie les deux, à chaque appel.
Ajoute un second appareil dans Réglages : c'est la vraie solution si tu perds ton téléphone.

**Téléphone perdu, et pas de second appareil** : dans Supabase, SQL Editor, retire l'ancien appareil, puis rouvre
`admin.html` pour en relier un nouveau. Remplace `ton_pseudo` :

```sql
delete from auth.mfa_factors
 where user_id = (select id from public.profiles where lower(username) = 'ton_pseudo');
```

Si `pg_cron` n'est pas disponible, l'effacement du journal se fait à chaque connexion d'un membre. Une tâche n8n peut
aussi le lancer chaque nuit, avec un accès direct à la base : `select public._purge_logs();`.
