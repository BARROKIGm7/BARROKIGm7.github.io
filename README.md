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

## Lancer en local
1. Créer un projet Supabase, exécuter `supabase/migrations/0001_init.sql` puis `0002_seed.sql`
   dans le SQL Editor.
2. Copier `assets/js/config.example.js` en `assets/js/config.js` avec l'URL du projet et la clé
   publishable (jamais la clé secrète).
3. `python3 -m http.server 8080` puis http://localhost:8080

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
