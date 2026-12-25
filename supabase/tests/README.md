# Tests SQL locaux (facultatifs)

Ils rejouent le schéma sur un Postgres local avec de faux objets Supabase (`00_stubs.sql`).
`10_tests.sql` vérifie 38 règles : RLS, pilules, XP, journal, règle du Décodage, énigmes, admin.
`20_echos.sql` vérifie 38 règles des échos : qui voit quoi, partie WAKE_UP seulement,
Décodage obligatoire pour une théorie, aucune réponse d'énigme, renouvellement aléatoire.
`30_sondage.sql` vérifie 30 règles du sondage : réponse obligatoire, « aucune » seule, chacun ses réponses, neuf totaux.
`40_profils.sql` vérifie 62 règles des profils : personnage verrouillé, textes, badge, image dans son seul dossier.
`50_pseudos.sql` vérifie 41 règles : version des règles, pseudos (format, réservés, 30 jours), personnage vide.
`60_echos_personnage.sql` vérifie 8 règles des titres « personnage » parmi les échos.
`70_mentions_pseudos.sql` vérifie 21 règles : « modo » en mot entier (Modou est libre), mention des livres, statut des échos (seuls les validés flottent), texte modifié revérifié.
`80_confirmation_18_ans.sql` vérifie 10 règles : date de confirmation des 18 ans, jamais inventée ni modifiable à la main.
`90_outils_connus.sql` vérifie 7 règles : seuls les vrais outils donnent de l'XP, une fois chacun.
`95_observatoire.sql` vérifie 89 règles de l'admin : rôle ET double authentification partout, journal, suspension, échos par lot, PDF, signalements, réglages, chiffres, effacement à 90 jours.
Les réponses utilisées ici sont des réponses de test, jamais celles des vraies énigmes.

    # PostgreSQL 15 ou plus, serveur local lancé
    createdb wappity_test
    psql -d wappity_test -f supabase/tests/00_stubs.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0001_init.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0002_seed.sql   # facultatif
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0003_retention.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0004_echos.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0005_sondage.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0006_profils.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0007_regles_pseudos.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0008_echos_personnage.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0009_mentions_pseudos.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0010_confirmation_18_ans.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0011_outils_connus.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0012_observatoire.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0013_sessions.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0014_pirates.sql
    psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0015_connexions.sql
    python3 supabase/checks/generer_sante.py dbname=wappity_test   # après une nouvelle migration : réécrit sante.sql
    psql -d wappity_test -f supabase/tests/10_tests.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/20_echos.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/30_sondage.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/40_profils.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/50_pseudos.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/60_echos_personnage.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/70_mentions_pseudos.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/80_confirmation_18_ans.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/90_outils_connus.sql | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/95_observatoire.sql 2>&1 | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/96_sessions.sql 2>&1 | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/97_pirates.sql 2>&1 | grep -E "OK|ECHEC|PASSENT"
    psql -d wappity_test -f supabase/tests/98_connexions.sql 2>&1 | grep -E "OK|ECHEC|PASSENT"
    dropdb wappity_test

Résultat attendu : 38 lignes `OK` puis `TOUS LES TESTS PASSENT`,
puis 38 lignes `OK` puis `TOUS LES TESTS DES ÉCHOS PASSENT`,
puis 30 lignes `OK` puis `TOUS LES TESTS DU SONDAGE PASSENT`,
puis 62 lignes `OK` puis `TOUS LES TESTS DES PROFILS PASSENT`,
puis 41 lignes `OK` puis `TOUS LES TESTS DES PSEUDOS PASSENT`,
puis 8 lignes `OK` puis `TOUS LES TESTS DES TITRES PASSENT`,
puis 21 lignes `OK` puis `TOUS LES TESTS DES MENTIONS PASSENT`,
puis 10 lignes `OK` puis `TOUS LES TESTS DES 18 ANS PASSENT`,
puis 7 lignes `OK` puis `TOUS LES TESTS DES OUTILS PASSENT`,
puis 89 lignes `OK` puis `TOUS LES TESTS DE L'OBSERVATOIRE PASSENT`,
puis 6 lignes `OK` puis `TOUS LES TESTS DES SESSIONS PASSENT`,
puis 18 lignes `OK` puis `TOUS LES TESTS DE PIRATES PASSENT`,
puis 22 lignes `OK` puis `TOUS LES TESTS DES CONNEXIONS PASSENT`.

## Contrôler la vraie base

`supabase/checks/sante.sql` se lance dans Supabase → SQL Editor. Un seul SELECT, en lecture seule : il compare la
structure de la vraie base à celle attendue après la dernière migration, avec `OK` ou `MANQUE` par ligne. Il ne lit
aucune donnée de membre.
