\set ON_ERROR_STOP 1
-- Tests de la migration 0007 : version des règles, photos JPEG, pseudos. À lancer après toutes les migrations.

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
 ('a7000000-0000-0000-0000-00000000000a','un@test.local','{"username":"Trinite","policy_version":"2026-12-23"}'),
 ('b7000000-0000-0000-0000-00000000000b','deux@test.local','{"username":"Morphee","policy_version":"2026-12-23"}'),
 ('c7000000-0000-0000-0000-00000000000c','vieux@test.local','{"username":"vieilles_regles","policy_version":"2026-12-21"}'),
 ('d7000000-0000-0000-0000-00000000000d','faux@test.local','{"username":"4dm1n","policy_version":"2026-12-23"}'),
 ('e7000000-0000-0000-0000-00000000000e','chef@test.local','{"username":"chef_test","policy_version":"2026-12-23"}');
update public.profiles set role = 'admin' where username = 'chef_test';

-- ===== 1. Règles =====
select pg_temp.check((select policy_accepted_at is null from public.profiles where username = 'vieilles_regles'), 'inscription avec une ancienne version : règles à accepter');
update public.profiles set policy_version = '2026-12-21', policy_accepted_at = now() where username = 'vieilles_regles';
begin;
select pg_temp.as_user('c7000000-0000-0000-0000-00000000000c');
select pg_temp.check(not public.is_active_user(), 'ancienne version acceptée : plus actif');
select pg_temp.check(public.me() ->> 'policy_version' = '2026-12-21', 'mais me() répond, pour que le site redemande');
select pg_temp.expect_error($q$ select public.save_my_profile('vieilles_regles', null, 'x', '', false) $q$, 'rien n''est modifiable avant');
select pg_temp.expect_error($q$ select public.accept_policy('2026-12-21') $q$, 'réaccepter l''ancienne version');
select pg_temp.expect_error($q$ select public.accept_policy('9999-01-01') $q$, 'accepter une version inventée');
select pg_temp.expect_error($q$ select public.accept_policy(null) $q$, 'accepter une version vide');
select public.accept_policy('2026-12-23');
select pg_temp.check(public.is_active_user(), 'nouvelle version acceptée : actif');
commit;

-- ===== 4. Mêmes règles partout =====
select pg_temp.check((select username from public.profiles where id = 'd7000000-0000-0000-0000-00000000000d') = 'user_' || substr(md5('d7000000-0000-0000-0000-00000000000d'), 1, 8), 'inscription : nom réservé remplacé');
do $$ declare v text; begin
  foreach v in array array['admin','Admin','ADMIN_2','4dm1n','ad.min','administrateur','moderateur','WAPPITY','wapp-ity','wappity_support','Eykem','support','staff','root','system','le_staff'] loop
    if not public._is_reserved_username(v) then raise exception 'ECHEC: % devrait être réservé', v; end if;
  end loop;
  foreach v in array array['Trinite','neo','vladimir','badminton','rooter','systeme_d','melanie','mode_avion','jean.admin','transvaaless','user_1a2b3c4d'] loop
    if public._is_reserved_username(v) then raise exception 'ECHEC: % ne devrait pas être réservé', v; end if;
  end loop;
  raise notice 'OK  liste des noms réservés';
end $$;
begin;
select pg_temp.as_anon();
select pg_temp.check(not public.username_available('Admin') and not public.username_available('TRINITE') and not public.username_available('a b') and not coalesce(public.username_available(null), false) and public.username_available('libre_ici'), 'username_available : réservé, pris, format, vide');
commit;
begin;
select pg_temp.as_user('a7000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error($q$ select public.save_my_profile('Admin', null, '', '', false) $q$, 'Ma page : nom réservé');
select pg_temp.expect_error($q$ select public.save_my_profile('w4ppity', null, '', '', false) $q$, 'Ma page : nom réservé déguisé');
select pg_temp.expect_error($q$ select public.save_my_profile('mORPHEE', null, '', '', false) $q$, 'Ma page : pris, autre casse');
select pg_temp.expect_error($q$ select public.save_my_profile('ab', null, '', '', false) $q$, 'Ma page : trop court');
select pg_temp.expect_error($q$ select public.save_my_profile('éric', null, '', '', false) $q$, 'Ma page : accent');
select pg_temp.expect_error($q$ select public.save_my_profile(repeat('a', 25), null, '', '', false) $q$, 'Ma page : 25 caractères');
select pg_temp.expect_error($q$ select public.save_my_profile(null, null, '', '', false) $q$, 'Ma page : vide');
select pg_temp.expect_error($q$ update public.profiles set username = 'admin' where id = auth.uid() $q$, 'sans la fonction : mêmes règles');
select pg_temp.check(public.me() ->> 'username' = 'Trinite' and public.me() ->> 'username_next_change' is null, 'les refus ne changent rien et ne comptent pas');

-- ===== 5. Personnage vide =====
select public.save_my_profile('Trinite', 'vigie', 'a', '', false);
select public.save_my_profile('Trinite', '', 'b', '', false);
select pg_temp.check(public.me() -> 'character' ->> 'id' = 'vigie' and public.me() ->> 'bio' = 'b', 'personnage '''' : le personnage reste, le reste est enregistré');
select public.save_my_profile('Trinite', '  ', 'c', '', false);
select pg_temp.check(public.me() -> 'character' ->> 'id' = 'vigie' and public.me() ->> 'username_next_change' is null, 'même pseudo : aucun délai lancé');
select pg_temp.expect_error($q$ select public.save_my_profile('Trinite', 'inconnu', '', '', false) $q$, 'un vrai inconnu reste refusé');

-- ===== 3. Un changement tous les 30 jours, ancien pseudo réservé =====
select public.save_my_profile('Trinity', null, '', '', false);
select pg_temp.check(public.me() ->> 'username' = 'Trinity' and (public.me() ->> 'username_next_change')::timestamptz = now() + interval '30 days', 'premier changement accepté, date du prochain connue');
select pg_temp.expect_error($q$ select public.save_my_profile('Trinite', null, '', '', false) $q$, 'second changement trop tôt, même pour revenir');
select pg_temp.expect_error($q$ update public.profiles set username = 'autre_nom' where id = auth.uid() $q$, 'trop tôt aussi sans la fonction');
select pg_temp.expect_error($q$ update public.profiles set username_changed_at = null where id = auth.uid() $q$, 'effacer la date soi-même');
select public.save_my_profile('Trinity', null, 'bio changée', '', false);
select pg_temp.check(public.me() ->> 'bio' = 'bio changée', 'le reste de la page se modifie toujours');
select pg_temp.expect_error($q$ select * from public.username_holds $q$, 'liste des anciens pseudos illisible');
commit;
begin;
select pg_temp.as_user('b7000000-0000-0000-0000-00000000000b');
select pg_temp.check(not public.username_available('trinite'), 'ancien pseudo annoncé indisponible aux autres');
select pg_temp.expect_error($q$ select public.save_my_profile('TRINITE', null, '', '', false) $q$, 'ancien pseudo réservé à son ancien propriétaire');
commit;
insert into auth.users (id, email, raw_user_meta_data) values ('f7000000-0000-0000-0000-00000000000f','voleur@test.local','{"username":"trinite","policy_version":"2026-12-23"}');
select pg_temp.check((select username from public.profiles where id = 'f7000000-0000-0000-0000-00000000000f') like 'trinite\_%', 'réservé aussi à l''inscription');
update public.profiles set username_changed_at = now() - interval '29 days' where username = 'Trinity';
begin;
select pg_temp.as_user('a7000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error($q$ select public.save_my_profile('Trinite', null, '', '', false) $q$, '29 jours : encore trop tôt');
commit;
update public.profiles set username_changed_at = now() - interval '30 days' where username = 'Trinity';
begin;
select pg_temp.as_user('a7000000-0000-0000-0000-00000000000a');
select pg_temp.check(public.me() ->> 'username_next_change' is null, '30 jours : possible');
select public.save_my_profile('Trinite', null, '', '', false);
select pg_temp.check(public.me() ->> 'username' = 'Trinite', 'l''ancien propriétaire reprend son pseudo');
commit;
select pg_temp.check((select string_agg(username, ',') from public.username_holds where user_id = 'a7000000-0000-0000-0000-00000000000a') = 'trinity', 'seul le dernier nom quitté reste réservé');
update public.username_holds set held_until = now() - interval '1 second' where username = 'trinity';
begin;
select pg_temp.as_user('b7000000-0000-0000-0000-00000000000b');
select public.save_my_profile('trinity', null, '', '', false);
select pg_temp.check(public.me() ->> 'username' = 'trinity', 'après 30 jours, le nom est libre pour tous');
commit;
begin;
select pg_temp.as_user('d7000000-0000-0000-0000-00000000000d');
update public.profiles set username = 'premier_choix' where id = auth.uid();
select pg_temp.check(public.me() ->> 'username' = 'premier_choix' and public.me() ->> 'username_next_change' is null, 'remplacer le nom automatique ne compte pas');
select public.save_my_profile('second_choix', null, '', '', false);
select pg_temp.expect_error($q$ select public.save_my_profile('troisieme', null, '', '', false) $q$, 'le suivant compte');
commit;
begin;
select pg_temp.as_user('e7000000-0000-0000-0000-00000000000e');
select public.save_my_profile('Eykem', null, '', '', false);
select pg_temp.check(public.me() ->> 'username' = 'Eykem', 'l''admin peut prendre un nom réservé');
commit;
update public.profiles set username = 'renomme' where username = 'second_choix';
select pg_temp.check((select count(*) from public.profiles where username = 'renomme') = 1, 'SQL Editor : renommer sans attendre');

select 'TOUS LES TESTS DES PSEUDOS PASSENT' as resultat;
