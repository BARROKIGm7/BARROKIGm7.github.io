\set ON_ERROR_STOP 1
-- Tests de la migration 0010 : date de confirmation des 18 ans. À lancer après toutes les migrations.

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
 ('aa000000-0000-0000-0000-00000000000a','oui@test.local','{"username":"majeur_oui","policy_version":"2026-12-23","adult":true}'),
 ('ba000000-0000-0000-0000-00000000000b','ancien@test.local','{"username":"membre_ancien","policy_version":"2026-12-23"}'),
 ('ca000000-0000-0000-0000-00000000000c','non@test.local','{"username":"case_vide","policy_version":"2026-12-23","adult":false}'),
 ('da000000-0000-0000-0000-00000000000d','texte@test.local','{"username":"case_texte","policy_version":"2026-12-23","adult":"true"}'),
 ('ea000000-0000-0000-0000-00000000000e','discord@test.local','{"full_name":"Par Discord"}');
select pg_temp.check((select adult_confirmed_at is not null and policy_accepted_at is not null from public.profiles where username = 'majeur_oui'), 'inscription, case cochée : date enregistrée');
select pg_temp.check((select count(*) = 4 from public.profiles where id::text ~ '^[bcde]a0' and adult_confirmed_at is null), 'case absente, fausse ou mal formée, et Discord : rien n''est inventé');
select pg_temp.check((select count(*) = 1 from public.activity_log where user_id = 'aa000000-0000-0000-0000-00000000000a' and event = 'signup')
                 and (select count(*) = 1 from public.activity_log where user_id = 'aa000000-0000-0000-0000-00000000000a' and event = 'policy_accept'), 'journal de l''inscription conservé');

begin;
select pg_temp.as_user('ba000000-0000-0000-0000-00000000000b');
select pg_temp.check(public.me() -> 'adult_confirmed' = 'false'::jsonb, 'membre ancien : me() demande la confirmation');
select pg_temp.check(public.me() ?& array['id','username','pill','level','policy_version','survey_answered','character','verified','has_image','username_next_change'], 'me() garde tout le reste');
select pg_temp.expect_error($q$ update public.profiles set adult_confirmed_at = '2000-01-01' where id = auth.uid() $q$, 'date impossible à écrire à la main');
select public.confirm_adult();
select pg_temp.check(public.me() -> 'adult_confirmed' = 'true'::jsonb, 'après confirmation : plus demandée');
commit;
select pg_temp.check((select count(*) = 3 from public.profiles where id::text ~ '^[cde]a0' and adult_confirmed_at is null), 'personne d''autre n''est touché');

update public.profiles set adult_confirmed_at = '2026-12-22 10:00+00' where username = 'membre_ancien';
begin;
select pg_temp.as_user('ba000000-0000-0000-0000-00000000000b');
select public.confirm_adult();
commit;
select pg_temp.check((select adult_confirmed_at = '2026-12-22 10:00+00' from public.profiles where username = 'membre_ancien'), 'seconde confirmation : la première date reste');
begin;
select pg_temp.as_anon();
select pg_temp.expect_error($q$ select public.confirm_adult() $q$, 'un visiteur ne confirme rien');
commit;
select 'TOUS LES TESTS DES 18 ANS PASSENT' as resultat;
