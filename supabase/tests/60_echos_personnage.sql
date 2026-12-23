\set ON_ERROR_STOP 1
-- Tests de la migration 0008 : titres « personnage » parmi les échos. À lancer après toutes les migrations.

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

insert into auth.users (id, email, raw_user_meta_data) values
 ('a8000000-0000-0000-0000-00000000000a','titres@test.local','{"username":"titres_un","policy_version":"2026-12-23"}');
delete from public.echos where partie = 'eveil';
insert into public.enigmes (id, title, statement) values ('enigme-titres', 'Une énigme', 'Énoncé') on conflict do nothing;
insert into public.enigme_secrets (enigme_id, salt, answer_hashes)
values ('enigme-titres', 'sel', array[encode(extensions.digest('sel' || public._normalize_answer('mot interdit'), 'sha256'), 'hex')])
on conflict (enigme_id) do update set salt = excluded.salt, answer_hashes = excluded.answer_hashes;

insert into public.echos (texte, partie, statut) values ('Titre de test très reconnaissable', 'personnage', 'valide');
select pg_temp.check((select count(*) from public.echos where partie = 'personnage') = 1, 'un titre est accepté');
select pg_temp.expect_error($q$ insert into public.echos (texte, partie) values ('Le mot interdit du jour', 'personnage') $q$, 'réponse d''énigme refusée');
select pg_temp.expect_error($q$ insert into public.echos (texte, partie) values ('Une phrase entière.', 'personnage') $q$, 'une phrase n''est pas un titre');
select pg_temp.expect_error($q$ insert into public.echos (texte, partie) values (repeat('a', 61), 'personnage') $q$, 'titre trop long');
select pg_temp.expect_error($q$ insert into public.echos (texte, partie, public) values ('Titre public', 'personnage', true) $q$, 'jamais visible avant la connexion');
select pg_temp.expect_error($q$ insert into public.echos (texte, partie) values ('Autre partie', 'autre') $q$, 'partie inconnue');

create temp table vus (texte text, partie text); grant all on vus to anon, authenticated;
begin;
select pg_temp.as_user('a8000000-0000-0000-0000-00000000000a');
do $$ begin for i in 1..30 loop insert into vus select texte, partie from public.echos_flottants(40); end loop; end $$;
select pg_temp.check(exists (select 1 from vus where texte = 'Titre de test très reconnaissable' and partie = 'personnage'), 'un membre voit flotter le titre');
commit;
truncate vus;
begin;
select pg_temp.as_anon();
do $$ begin for i in 1..30 loop insert into vus select texte, partie from public.echos_flottants(40); end loop; end $$;
select pg_temp.check((select count(*) from vus) > 0 and not exists (select 1 from vus where texte = 'Titre de test très reconnaissable'), 'un visiteur ne le voit pas');
commit;
select 'TOUS LES TESTS DES TITRES PASSENT' as resultat;
