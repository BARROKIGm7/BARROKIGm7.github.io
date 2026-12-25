-- Tests de la migration 0015 : données de connexion. Rien n'est gardé (rollback).
\set ON_ERROR_STOP 1
create or replace function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', p::text, true); execute 'set local role authenticated'; end $$;
create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin if cond then raise notice 'OK  %', label; else raise exception 'ECHEC: %', label; end if; end $$;
create or replace function pg_temp.refuse(sql text, message text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if strpos(sqlerrm, message) = 0 then raise exception 'ECHEC: % (message reçu : %)', label, sqlerrm; end if;
    raise notice 'OK  %', label; return; end;
  raise exception 'ECHEC attendu un refus: %', label;
end $$;
begin;
insert into auth.users (id, email, raw_user_meta_data) values
 ('a9800000-0000-0000-0000-00000000000a', 'c1@test.local', '{"username":"con_membre"}'), ('b9800000-0000-0000-0000-00000000000b', 'c2@test.local', '{"username":"con_autre"}'),
 ('c9800000-0000-0000-0000-00000000000c', 'c3@test.local', '{"username":"con_admin"}');
update public.profiles set policy_version = public._policy_version(), policy_accepted_at = now() where username like 'con\_%';
update public.profiles set role = 'admin' where username = 'con_admin';
select set_config('request.headers', '{"cf-ipcountry":"bf","x-forwarded-for":"192.0.2.77"}', true);
select pg_temp.as_user('a9800000-0000-0000-0000-00000000000a');
select pg_temp.check(not public.record_connection('telephone', 'Android', 'Chrome', 'fr-FR', 'Africa/Ouagadougou', 'exemple.org'), 'règles du 23/12 : rien n''est enregistré');
reset role;
select pg_temp.check((select count(*) from public.connections) = 0, 'table vide avant le nouvel accord');
-- Une nouvelle version des règles, seulement dans ce test.
create or replace function public._policy_version() returns text language sql immutable set search_path = public as $$ select '2027-01-01'::text $$;
select pg_temp.as_user('a9800000-0000-0000-0000-00000000000a');
select pg_temp.check(not public.record_connection('telephone'), 'nouvelle version pas encore acceptée : rien');
select public.accept_policy('2027-01-01');
-- Dans une même transaction, Postgres garde l'ancienne version des règles en mémoire : on force la relecture. En vrai,
-- chaque appel du site est une transaction à part.
reset role;
alter function public.record_connection(text, text, text, text, text, text) set search_path = public;
select pg_temp.as_user('a9800000-0000-0000-0000-00000000000a');
select pg_temp.check(public.record_connection('telephone', 'Android', 'Chrome', 'fr-FR', 'Africa/Ouagadougou', 'Exemple.org'), 'après l''accord : enregistrée');
select pg_temp.check(not public.record_connection('telephone', 'Android', 'Chrome'), 'rechargement : pas de doublon');
select pg_temp.check((select country = 'BF' and device = 'telephone' and origin = 'exemple.org' and timezone = 'Africa/Ouagadougou' from public.my_connections()), 'le membre lit la sienne, avec le pays');
select pg_temp.refuse($q$ select * from public.connections $q$, 'permission denied', 'table fermée');
select pg_temp.refuse($q$ insert into public.connections (user_id, device, system, browser) values (auth.uid(), 'inconnu', 'inconnu', 'inconnu') $q$, 'permission denied', 'écriture directe refusée');
select pg_temp.refuse($q$ select * from public.admin_member_connections('b9800000-0000-0000-0000-00000000000b') $q$, 'double authentification', 'un membre ne lit pas celles d''un autre');
select pg_temp.check(public.my_data() #>> '{compte,email}' = 'c1@test.local' and jsonb_array_length(public.my_data() -> 'connexions') = 1
  and public.my_data()::text not like '%con_autre%' and public.my_data()::text not like '%192.0.2.77%', 'mes données : les miennes seulement, sans adresse IP');
reset role;
update public.connections set created_at = now() - interval '1 hour';
select set_config('request.headers', '{"cf-ipcountry":"T1"}', true);
select pg_temp.as_user('a9800000-0000-0000-0000-00000000000a');
select pg_temp.check(public.record_connection('<b>', 'x', null, 'français', repeat('a', 65), 'autre.org'), 'valeurs inattendues : l''entrée n''est pas bloquée');
select pg_temp.check((select device = 'inconnu' and system = 'inconnu' and browser = 'inconnu' and num_nonnulls(language, timezone, country, origin) = 0 from public.my_connections() limit 1), 'elles deviennent « inconnu » ; site d''origine : une seule fois');
reset role;
select pg_temp.check((select bool_and(public._request_country() is null) from (select set_config('request.headers', h, true) from (values (''), ('{}'), ('{"cf-ipcountry":"XX"}')) v(h)) t), 'pays absent ou inconnu : vide');
insert into public.connections (user_id, created_at, device, system, browser) select 'a9800000-0000-0000-0000-00000000000a', now() - n * interval '20 minutes', 'inconnu', 'inconnu', 'inconnu' from generate_series(1, 20) n;
update public.connections set created_at = created_at - interval '16 minutes';
select pg_temp.as_user('a9800000-0000-0000-0000-00000000000a');
select pg_temp.check(not public.record_connection('telephone'), 'vingt par jour au plus');
select pg_temp.as_user('b9800000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from public.my_connections()) = 0, 'un autre membre ne voit rien');
reset role; set local role anon;
select pg_temp.refuse($q$ select public.record_connection() $q$, 'permission denied', 'visiteur : pas d''écriture');
select pg_temp.refuse($q$ select public.my_data() $q$, 'permission denied', 'visiteur : pas de lecture');
reset role;
select set_config('request.jwt.claim.aal', 'aal1', true);
select pg_temp.as_user('c9800000-0000-0000-0000-00000000000c');
select pg_temp.refuse($q$ select * from public.admin_member_connections('a9800000-0000-0000-0000-00000000000a') $q$, 'double authentification', 'admin sans code : refusé');
select set_config('request.jwt.claim.aal', 'aal2', true);
select pg_temp.check((select count(*) from public.admin_member_connections('a9800000-0000-0000-0000-00000000000a')) = 22, 'admin avec code : lit');
select count(*) from public.admin_member_connections('a9800000-0000-0000-0000-00000000000a');
select pg_temp.as_user('a9800000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) from public.my_history() where by_admin and detail = 'connexions consultées') = 1, 'le membre voit cette lecture, notée une fois par heure');
reset role;
insert into public.connections (user_id, created_at, device, system, browser) values ('b9800000-0000-0000-0000-00000000000b', now() - interval '13 months', 'inconnu', 'inconnu', 'inconnu'), ('b9800000-0000-0000-0000-00000000000b', now() - interval '11 months', 'inconnu', 'inconnu', 'inconnu');
select public._purge_logs();
select pg_temp.check((select count(*) from public.connections where user_id = 'b9800000-0000-0000-0000-00000000000b') = 1, 'effacées après 12 mois');
delete from auth.users where id = 'b9800000-0000-0000-0000-00000000000b';
select pg_temp.check((select count(*) from public.connections where user_id = 'b9800000-0000-0000-0000-00000000000b') = 0, 'compte supprimé : connexions supprimées');
rollback;
select 'TOUS LES TESTS DES CONNEXIONS PASSENT' as resultat;
