# Tests SQL locaux (facultatifs)

Ils rejouent le schéma sur un Postgres local avec de faux objets Supabase (`00_stubs.sql`)
et vérifient 38 règles : RLS, pilules, XP, journal, règle du Décodage, énigmes, admin.
Les réponses utilisées ici sont des réponses de test, jamais celles des vraies énigmes.

```bash
# PostgreSQL 15 ou plus, serveur local lancé
createdb wappity_test
psql -d wappity_test -f supabase/tests/00_stubs.sql
psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0001_init.sql
psql -d wappity_test -v ON_ERROR_STOP=1 -f supabase/migrations/0002_seed.sql   # facultatif
psql -d wappity_test -f supabase/tests/10_tests.sql | grep -E "OK|ECHEC|PASSENT"
dropdb wappity_test
```
Résultat attendu : 38 lignes `OK` puis `TOUS LES TESTS PASSENT`.
