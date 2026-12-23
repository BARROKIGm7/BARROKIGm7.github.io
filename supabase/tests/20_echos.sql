\set ON_ERROR_STOP 1
-- Tests des échos (migration 0004). À lancer après les migrations 0001 à 0004,
-- avec ou sans 0002 (données de départ), après ou sans 10_tests.sql.
-- Aucune vraie réponse d'énigme ici : seulement des réponses de test.

create or replace function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', p::text, true), set_config('request.jwt.claim.aal', 'aal2', true); execute 'set local role authenticated'; end $$;
create or replace function pg_temp.as_anon() returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', '', true); execute 'set local role anon'; end $$;
create or replace function pg_temp.expect_error(sql text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'OK  % -> %', label, sqlerrm; return; end;
  raise exception 'ECHEC attendu une erreur: %', label;
end $$;
create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin if cond then raise notice 'OK  %', label; else raise exception 'ECHEC: %', label; end if; end $$;
-- Le tirage est aléatoire : on regarde 20 tirages de 40 échos.
create or replace function pg_temp.seen(p_texte text) returns boolean language sql as $$
  select exists (select 1 from generate_series(1, 20) g, lateral public.echos_flottants(40) e
                  where e.texte = p_texte) $$;

-- Comptes de test
insert into auth.users (id, email, raw_user_meta_data) values
 ('a0000000-0000-0000-0000-00000000000a','echo-admin@test.local','{"username":"echo_admin","policy_version":"2026-12-23"}'),
 ('b0000000-0000-0000-0000-00000000000b','echo-bleu@test.local','{"username":"echo_bleu","policy_version":"2026-12-23"}'),
 ('c0000000-0000-0000-0000-00000000000c','echo-rouge@test.local','{"username":"echo_rouge","policy_version":"2026-12-23"}'),
 ('d0000000-0000-0000-0000-00000000000d','echo-sans@test.local','{"username":"echo_sans"}');
update public.profiles set role = 'admin', pill = 'red' where username = 'echo_admin';
update public.profiles set pill = 'blue' where username = 'echo_bleu';
update public.profiles set pill = 'red'  where username = 'echo_rouge';

-- Contenu de test
insert into public.sources (id, title, world, kind, nature, rights) values
 ('test-echo-eveil',   'Éveil de test',   'eveil',      'eveil',  'savoir',  'perso'),
 ('test-echo-theorie', 'Théorie de test', 'eveil',      'eveil',  'theorie', 'perso'),
 ('test-echo-cours',   'Cours de test',   'labyrinthe', 'enigme', 'cours',   'perso');
insert into public.concepts (id, label) values ('test-echo-concept', 'ECHO-CONCEPT');
insert into public.fragments (id, source_id, title) values
 ('test-echo-f1', 'test-echo-eveil',   'F1'),
 ('test-echo-f2', 'test-echo-theorie', 'F2'),
 ('test-echo-f3', 'test-echo-cours',   'F3'),
 ('test-echo-f4', 'test-echo-eveil',   'F4 jamais publié');
insert into public.fragment_layers (fragment_id, n, pill_min, level_min, body, verdict, refs) values
 ('test-echo-f1', 0, 'blue', 0, 'surface', null, '[]'),
 ('test-echo-f1', 1, 'red',  0, 'source', null, '[]'),
 ('test-echo-f1', 2, 'red',  3, 'décodage profond', null, '[]'),
 ('test-echo-f2', 1, 'red',  0, 'affirmation', null, '[]'),
 ('test-echo-f2', 2, 'red',  0, 'verdict', 'faux', '[{"titre":"t","url":"https://example.org"}]'),
 ('test-echo-f3', 0, 'blue', 0, 'cours', null, '[]'),
 ('test-echo-f4', 0, 'blue', 0, 'jamais publié', null, '[]');
update public.fragments set published = true where id in ('test-echo-f1', 'test-echo-f2', 'test-echo-f3');

-- ===== Départ =====
select pg_temp.check((select count(*) from public.echos where partie = 'wappity') >= 12, 'nos mots sont en place');
select pg_temp.check((select count(*) from public.echos where partie = 'eveil')
                     = case when exists (select 1 from public.fragments where id = 'pierre-alchimiste') then 6 else 0 end,
                     'phrases des extraits de démo (si 0002)');

-- ===== Admin : écrire des échos =====
begin;
select pg_temp.as_user('a0000000-0000-0000-0000-00000000000a');
reset role;   -- depuis 0012, aucun contenu ne s'écrit en direct depuis un compte : on l'écrit comme le SQL Editor
insert into public.echos (texte, partie, fragment_id, couche) values
 ('ECHO-SURFACE bleu',     'eveil', 'test-echo-f1', 0),
 ('ECHO-SOURCE rouge',     'eveil', 'test-echo-f1', 1),
 ('ECHO-PROFOND niveau 3', 'eveil', 'test-echo-f1', 2),
 ('ECHO-VERDICT theorie',  'eveil', 'test-echo-f2', 2),
 ('ECHO-NON-PUBLIE',       'eveil', 'test-echo-f4', 0);
insert into public.echos (texte, partie, fragment_id, couche, public) values
 ('ECHO-PUBLIC surface', 'eveil', 'test-echo-f1', 0, true);
insert into public.echos (texte, partie, actif) values ('ECHO-ETEINT', 'wappity', false);
insert into public.echos (texte, partie) values ('   ECHO-MEMBRES    seulement ', 'wappity');
update public.echos set statut = 'valide' where statut = 'propose';   -- depuis 0009, un nouvel écho attend la validation
select pg_temp.check(exists (select 1 from public.echos where texte = 'ECHO-MEMBRES seulement'), 'espaces en trop nettoyés');
select pg_temp.expect_error($$insert into public.echos (texte, partie, fragment_id, couche) values ('affirmation seule', 'eveil', 'test-echo-f2', 1)$$,
                            'théorie : l''affirmation seule ne flotte pas');
select pg_temp.expect_error($$update public.echos set couche = 1 where texte = 'ECHO-VERDICT theorie'$$,
                            'théorie : impossible de glisser vers la couche 1');
select pg_temp.expect_error($$insert into public.echos (texte, partie, fragment_id, couche) values ('phrase de cours', 'eveil', 'test-echo-f3', 0)$$,
                            'partie personnage : aucune phrase de cours stockée');
select pg_temp.expect_error($$insert into public.echos (texte, partie) values ('Sans couche', 'eveil')$$, 'phrase WAKE_UP sans couche refusée');
select pg_temp.expect_error($$insert into public.echos (texte, partie, fragment_id, couche) values ('mot lié', 'wappity', 'test-echo-f1', 0)$$,
                            'nos mots ne sont liés à aucun extrait');
select pg_temp.expect_error($$insert into public.echos (texte, partie) values (repeat('x', 91), 'wappity')$$, 'plus de 90 caractères refusé');
select pg_temp.expect_error($$insert into public.echos (texte, partie) values ('  x  ', 'wappity')$$, 'moins de 2 caractères refusé');
select pg_temp.expect_error($$insert into public.echos (texte, partie) values ('echo-membres SEULEMENT', 'wappity')$$, 'doublon refusé (casse ignorée)');
-- Réponses d'énigme : jamais dans un écho
insert into public.enigmes (id, title, statement, pill_min, level_min, published)
  values ('test-echo-enigme', 'ECHO-EPREUVE titre', 'Combien ?', 'blue', 0, false);
select public.admin_set_enigme_answers('test-echo-enigme', array['4242', 'Vingt et un']);
select pg_temp.expect_error($$insert into public.echos (texte, partie) values ('Le nombre «4242», caché', 'wappity')$$,
                            'écho contenant une réponse refusé');
select pg_temp.expect_error($$insert into public.echos (texte, partie) values ('Il en reste vingt et un.', 'wappity')$$,
                            'réponse en plusieurs mots refusée');
insert into public.echos (texte, partie) values ('ECHO-CODE 7777 flotte', 'wappity');
insert into public.enigmes (id, title, statement, published) values ('test-echo-enigme2', 'Deuxième', 'x', false);
select pg_temp.check(public.admin_set_enigme_answers('test-echo-enigme2', array['7777']) = 1, 'admin_set_enigme_answers fonctionne toujours');
select pg_temp.check(not (select actif from public.echos where texte = 'ECHO-CODE 7777 flotte'),
                     'nouvelle réponse : l''écho qui la contient s''éteint');
commit;

-- ===== Membre : ni lecture ni écriture directe =====
begin;
select pg_temp.as_user('c0000000-0000-0000-0000-00000000000c');
select pg_temp.expect_error($$insert into public.echos (texte, partie) values ('pirate', 'wappity')$$, 'un membre ne peut pas écrire d''écho');
select pg_temp.check((select count(*) from public.echos) = 0, 'un membre ne lit pas la table des échos');
commit;

-- ===== Anonyme (page de connexion) =====
begin;
select pg_temp.as_anon();
select pg_temp.expect_error($$select * from public.echos$$, 'anonyme : table des échos illisible');
select pg_temp.check(pg_temp.seen('ECHO-PUBLIC surface'), 'anonyme : voit une phrase marquée publique');
select pg_temp.check(pg_temp.seen('Dormeur'), 'anonyme : voit les titres des niveaux');
select pg_temp.check(pg_temp.seen('Comprendre avant de modifier'), 'anonyme : voit nos mots publics');
select pg_temp.check(not (pg_temp.seen('ECHO-SURFACE bleu') or pg_temp.seen('ECHO-SOURCE rouge')
                          or pg_temp.seen('ECHO-MEMBRES seulement') or pg_temp.seen('ECHO-CONCEPT')),
                     'anonyme : rien de réservé aux membres');
select pg_temp.check((select count(*) from public.echos_flottants(1000)) <= 40, 'jamais plus de 40 échos par appel');
select pg_temp.check((select count(*) from public.echos_flottants(0)) = 1, 'au moins 1 écho demandé');
commit;

-- ===== Compte sans règles acceptées : comme un anonyme =====
begin;
select pg_temp.as_user('d0000000-0000-0000-0000-00000000000d');
select pg_temp.check(not (pg_temp.seen('ECHO-SURFACE bleu') or pg_temp.seen('ECHO-MEMBRES seulement')),
                     'règles non acceptées : rien de réservé');
commit;

-- ===== Pilule bleue =====
begin;
select pg_temp.as_user('b0000000-0000-0000-0000-00000000000b');
select pg_temp.check(pg_temp.seen('ECHO-SURFACE bleu'), 'bleue : voit la surface');
select pg_temp.check(pg_temp.seen('ECHO-MEMBRES seulement') and pg_temp.seen('ECHO-CONCEPT'), 'membre : nos mots réservés et les concepts');
select pg_temp.check(not (pg_temp.seen('ECHO-SOURCE rouge') or pg_temp.seen('ECHO-VERDICT theorie')
                          or pg_temp.seen('ECHO-PROFOND niveau 3')), 'bleue : aucune couche rouge');
commit;

-- ===== Pilule rouge, niveau 0 =====
begin;
select pg_temp.as_user('c0000000-0000-0000-0000-00000000000c');
select pg_temp.check(pg_temp.seen('ECHO-SOURCE rouge') and pg_temp.seen('ECHO-VERDICT theorie'), 'rouge : couche 1 et Décodage');
select pg_temp.check(not pg_temp.seen('ECHO-PROFOND niveau 3'), 'niveau trop bas : couche cachée');
select pg_temp.check(not pg_temp.seen('ECHO-NON-PUBLIE'), 'extrait non publié : jamais');
select pg_temp.check(not (pg_temp.seen('ECHO-ETEINT') or pg_temp.seen('ECHO-CODE 7777 flotte')), 'écho éteint : jamais');
select pg_temp.check(not pg_temp.seen('ECHO-EPREUVE titre'), 'épreuve non publiée : titre caché');
select pg_temp.check((select count(*) = count(distinct lower(texte)) from public.echos_flottants(40)), 'aucun doublon dans un tirage');
select pg_temp.check((select bool_and(partie in ('eveil', 'personnage', 'wappity')) from public.echos_flottants(40)), 'trois parties seulement');
commit;

update public.enigmes set published = true where id = 'test-echo-enigme';
update public.profiles set level = 3 where username = 'echo_rouge';

begin;
select pg_temp.as_user('c0000000-0000-0000-0000-00000000000c');
select pg_temp.check(pg_temp.seen('ECHO-EPREUVE titre'), 'épreuve publiée : son titre flotte (partie personnage)');
select pg_temp.check(pg_temp.seen('ECHO-PROFOND niveau 3'), 'niveau 3 atteint : la couche profonde flotte');
commit;

-- ===== Une couche supprimée emporte ses échos =====
delete from public.fragment_layers where fragment_id = 'test-echo-f1' and n = 2;
select pg_temp.check(not exists (select 1 from public.echos where texte = 'ECHO-PROFOND niveau 3'), 'couche supprimée : écho supprimé');

select 'TOUS LES TESTS DES ÉCHOS PASSENT' as resultat;
