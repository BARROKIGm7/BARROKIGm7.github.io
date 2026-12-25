-- Tests de la migration 0014 : Pirates. Rien n'est gardé (rollback).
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
insert into auth.users (id, email, raw_user_meta_data)
select ('c97000' || lpad(n::text, 2, '0') || '-0000-0000-0000-00000000000c')::uuid, n || '@pir.local', jsonb_build_object('username', u) from (values
 (1, 'pir_altair'), (2, 'pir_nova'), (3, 'pir_cache'), (4, 'pir_suspendu'), (5, 'pir_lecteur'), (6, 'pir_sans_regles')) v(n, u);
update public.profiles set policy_version = public._policy_version(), policy_accepted_at = now() where username like 'pir\_%' and username <> 'pir_sans_regles';
update public.profiles set policy_version = null, policy_accepted_at = null where username = 'pir_sans_regles';
update public.profiles set listed = username not in ('pir_cache', 'pir_lecteur'), pirate_profile = 'vigie', bio = 'Bio de ' || username, about = 'À propos' where username like 'pir\_%';
update public.profiles set status = 'suspended' where username = 'pir_suspendu';
insert into storage.objects (bucket_id, name) values ('avatars', 'c9700001-0000-0000-0000-00000000000c/avatar.webp');
select pg_temp.as_user('c9700005-0000-0000-0000-00000000000c');
create temp table vus on commit drop as select * from public.list_pirates();
select pg_temp.check((select count(*) from vus where username in ('pir_altair', 'pir_nova')) = 2, 'liste : les volontaires');
select pg_temp.check(not exists (select 1 from vus where username in ('pir_cache', 'pir_suspendu', 'pir_lecteur')), 'liste : ni caché, ni suspendu, ni moi si je suis caché');
select pg_temp.check((select has_image and avatar = '/assets/pirates/vigie.svg' and not verified and title is not null from vus where username = 'pir_altair'), 'liste : image, personnage, badge, titre');
select pg_temp.check((select username from public.list_pirates('altaire') limit 1) = 'pir_altair', 'recherche : une faute de frappe');
select pg_temp.check((select username from public.list_pirates('  PIR_NO ') limit 1) = 'pir_nova', 'recherche : début du pseudo, majuscules et espaces');
select pg_temp.check((select count(*) from public.list_pirates('pir_cache') where username = 'pir_cache') = 0, 'recherche : un membre caché reste introuvable');
select pg_temp.check((select count(*) from public.list_pirates('%')) = 0 and (select count(*) from public.list_pirates($q$' or 1=1 --$q$)) = 0, 'recherche : aucun caractère spécial');
select pg_temp.refuse($q$ select * from public.list_pirates(repeat('a', 41)) $q$, 'trop longue', 'recherche trop longue');
select pg_temp.check((select min(username) from public.list_pirates(null, 'PIR_ALTAIR') where username like 'pir\_%') = 'pir_nova', 'page suivante');
select pg_temp.check(public.pirate_page('PIR_altair') ->> 'about' = 'À propos' and public.pirate_page('pir_altair') #>> '{character,name}' = 'La Vigie', 'page publique, sans tenir compte des majuscules');
select pg_temp.check((select string_agg(k, ',' order by k) from jsonb_object_keys(public.pirate_page('pir_altair')) k) = 'about,bio,character,has_image,id,level,mine,title,username,verified', 'page : jamais email, pilule, XP, rôle ou visite');
select pg_temp.check(public.pirate_page('pir_cache') is null and public.pirate_page('pir_suspendu') is null and public.pirate_page('personne') is null and public.pirate_page(null) is null, 'caché, suspendu ou inexistant : même réponse');
select public.report_image('c9700001-0000-0000-0000-00000000000c', 'Image d’une autre personne');
select pg_temp.refuse($q$ select public.report_image('c9700003-0000-0000-0000-00000000000c', 'essai') $q$, 'image introuvable', 'signaler un membre caché : introuvable');
reset role;
select pg_temp.check((select count(*) from public.image_reports where member_id = 'c9700001-0000-0000-0000-00000000000c') = 1, 'photo signalée');
select pg_temp.as_user('c9700006-0000-0000-0000-00000000000c');
select pg_temp.refuse($q$ select * from public.list_pirates() $q$, 'règles acceptées', 'règles non acceptées : pas de liste');
select pg_temp.refuse($q$ select public.pirate_page('pir_altair') $q$, 'règles acceptées', 'règles non acceptées : pas de page');
reset role; set local role anon;
select pg_temp.refuse($q$ select * from public.list_pirates() $q$, 'permission denied', 'visiteur : pas de liste');
select pg_temp.refuse($q$ select public.pirate_page('pir_altair') $q$, 'permission denied', 'visiteur : pas de page');
rollback;
select 'TOUS LES TESTS DE PIRATES PASSENT' as resultat;
