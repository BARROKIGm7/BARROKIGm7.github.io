-- Tests de la migration 0013 : durée des sessions. Rien n'est gardé (rollback).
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
 ('a9600000-0000-0000-0000-00000000000a', 's1@test.local', '{"username":"ses_membre"}'), ('b9600000-0000-0000-0000-00000000000b', 's2@test.local', '{"username":"ses_admin"}');
update public.profiles set role = 'admin' where username = 'ses_admin';
insert into auth.sessions (id, user_id, created_at, updated_at, refreshed_at, ip)
select ('0000000' || n || '-0000-0000-0000-000000000000')::uuid, u::uuid, now() - c, now() - m, (now() - r) at time zone 'UTC', '192.0.2.1' from (values
 (1, 'a9600000-0000-0000-0000-00000000000a', interval '1 hour',  interval '1 hour',  null::interval),
 (2, 'a9600000-0000-0000-0000-00000000000a', interval '13 days', interval '13 days', interval '6 days'),
 (3, 'a9600000-0000-0000-0000-00000000000a', interval '15 days', interval '1 hour',  interval '1 hour'),
 (4, 'a9600000-0000-0000-0000-00000000000a', interval '8 days',  interval '8 days',  interval '8 days'),
 (5, 'b9600000-0000-0000-0000-00000000000b', interval '11 hours', interval '1 hour', interval '1 hour'),
 (6, 'b9600000-0000-0000-0000-00000000000b', interval '13 hours', interval '1 hour', interval '1 hour')) v(n, u, c, m, r);
select public._purge_logs();
select pg_temp.check((select string_agg(left(id::text, 8), ',' order by id) from auth.sessions) = '00000001,00000002,00000005', 'restent : récente, 13 jours active, admin de 11 heures');
select pg_temp.check((select (value ->> 'sessions')::int from public.settings where key = 'last_purge') = 3, 'trois sessions effacées, notées dans le système');
select pg_temp.check((select count(*) from public.profiles where username like 'ses\_%') = 2, 'aucun compte touché');
select public._purge_logs();
select pg_temp.check((select (value ->> 'sessions')::int from public.settings where key = 'last_purge') = 0, 'relancée : rien de plus');
alter table auth.sessions rename column refreshed_at to autre;
insert into public.alerts (rule, tool, severity, created_at) select 'essai', 'dork-builder', 'info', now() - interval '91 days' where false;
select public._purge_logs();
select pg_temp.check((select (value ->> 'sessions')::int from public.settings where key = 'last_purge') = -1, 'table changée par Supabase : signalé, les journaux sont quand même effacés');
select pg_temp.as_user('a9600000-0000-0000-0000-00000000000a');
select pg_temp.refuse($q$ select public._purge_sessions() $q$, 'permission denied', 'un membre ne lance pas la purge');
rollback;
select 'TOUS LES TESTS DES SESSIONS PASSENT' as resultat;
