\set ON_ERROR_STOP 1
-- Tests des profils de pirate et des avatars (migration 0006). À lancer après toutes les migrations.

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
 ('a6000000-0000-0000-0000-00000000000a','profil-un@test.local','{"username":"profil_un","policy_version":"2026-12-23"}'),
 ('b6000000-0000-0000-0000-00000000000b','profil-deux@test.local','{"username":"profil_deux","policy_version":"2026-12-23","provider":"discord","verified":true}'),
 ('c6000000-0000-0000-0000-00000000000c','profil-sans@test.local','{"username":"profil_sans"}');
insert into auth.identities (user_id, provider) values
 ('a6000000-0000-0000-0000-00000000000a', 'email'), ('a6000000-0000-0000-0000-00000000000a', 'discord'),
 ('b6000000-0000-0000-0000-00000000000b', 'email'), ('c6000000-0000-0000-0000-00000000000c', 'discord');

-- ===== Personnages =====
begin;
select pg_temp.as_user('a6000000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) filter (where level_min = 0) = 3 and count(*) = 6 from public.pirate_profiles), 'six personnages, dont trois libres');
select pg_temp.check(public.me() -> 'character' = 'null'::jsonb and public.me() ->> 'listed' = 'false' and public.me() ->> 'bio' = '', 'au départ : ni personnage, ni bio, caché');
select public.choose_pirate_profile('vigie');
select pg_temp.check(public.me() -> 'character' ->> 'id' = 'vigie', 'personnage libre accepté');
select pg_temp.check((select count(*) from public.activity_log where event = 'pirate_profile' and detail = 'vigie') = 1, 'choix journalisé');
select public.choose_pirate_profile('vigie');
select pg_temp.check((select count(*) from public.activity_log where event = 'pirate_profile') = 1, 'même choix : pas de seconde ligne');
select pg_temp.expect_error($q$ select public.choose_pirate_profile('alchimiste') $q$, 'personnage verrouillé (niveau 1)');
select pg_temp.expect_error($q$ select public.save_my_profile('profil_un', 'capitaine', '', '', false) $q$, 'verrouillé aussi par save_my_profile');
select pg_temp.expect_error($q$ select public.choose_pirate_profile('inconnu') $q$, 'personnage inconnu');
select pg_temp.expect_error($q$ select public.choose_pirate_profile(null) $q$, 'personnage vide');
select pg_temp.expect_error($q$ update public.profiles set pirate_profile = 'capitaine' $q$, 'écrire la colonne directement');
select pg_temp.expect_error($q$ update public.profiles set level = 5 $q$, 'se donner un niveau');
select pg_temp.expect_error($q$ update public.pirate_profiles set level_min = 0 $q$, 'baisser le niveau requis');
select pg_temp.expect_error($q$ insert into public.pirate_profiles (id, name, avatar) values ('triche', 'Triche', '/assets/pirates/x.svg') $q$, 'ajouter un personnage');
select pg_temp.expect_error($q$ select public.log_event('pirate_profile', 'capitaine') $q$, 'forger la ligne du journal');
select pg_temp.check(public.me() -> 'character' ->> 'id' = 'vigie', 'les refus ne changent rien');
commit;
update public.profiles set xp = 50, level = 1 where username = 'profil_un';
begin;
select pg_temp.as_user('a6000000-0000-0000-0000-00000000000a');
select public.choose_pirate_profile('alchimiste');
select pg_temp.check(public.me() -> 'character' ->> 'id' = 'alchimiste', 'débloqué au niveau requis');
select pg_temp.expect_error($q$ select public.choose_pirate_profile('cartographe') $q$, 'niveau 3 encore verrouillé');
commit;

-- ===== Bio, À propos, pseudo, visibilité =====
begin;
select pg_temp.as_user('a6000000-0000-0000-0000-00000000000a');
select public.save_my_profile('Profil_Neuf', null, '  Salut <b>toi</b>  ', E'Ligne 1\r\nLigne 2\n', true);
select pg_temp.check(public.me() ->> 'username' = 'Profil_Neuf' and public.me() ->> 'bio' = 'Salut <b>toi</b>'
  and public.me() ->> 'about' = E'Ligne 1\nLigne 2' and public.me() ->> 'listed' = 'true', 'tout est enregistré, texte gardé tel quel');
select pg_temp.check(public.me() -> 'character' ->> 'id' = 'alchimiste', 'personnage gardé si rien n''est choisi');
select public.save_my_profile('Profil_Neuf', 'corsaire', repeat('é', 160), repeat('é', 1000), false);
select pg_temp.check(char_length(public.me() ->> 'about') = 1000 and public.me() ->> 'listed' = 'false', '160 et 1000 caractères acceptés');
select pg_temp.expect_error($q$ select public.save_my_profile('Profil_Neuf', null, repeat('a', 161), '', false) $q$, 'bio de 161 caractères');
select pg_temp.expect_error($q$ select public.save_my_profile('Profil_Neuf', null, '', repeat('a', 1001), false) $q$, 'À propos de 1001 caractères');
select pg_temp.expect_error($q$ select public.save_my_profile('Profil_Neuf', null, E'a\nb', '', false) $q$, 'retour à la ligne dans la bio');
select pg_temp.expect_error($q$ select public.save_my_profile('Profil_Neuf', null, U&'a\202Eb', '', false) $q$, 'caractère invisible qui inverse le texte');
select pg_temp.expect_error($q$ select public.save_my_profile('profil_deux', 'vigie', 'x', '', false) $q$, 'pseudo déjà pris');
select pg_temp.expect_error($q$ select public.save_my_profile('PROFIL_DEUX', null, 'x', '', false) $q$, 'pseudo déjà pris, autre casse');
select pg_temp.expect_error($q$ select public.save_my_profile('a b', null, 'x', '', false) $q$, 'pseudo interdit');
select pg_temp.expect_error($q$ select public.save_my_profile(null, null, 'x', '', false) $q$, 'pseudo vide');
select pg_temp.check(public.me() -> 'character' ->> 'id' = 'corsaire' and char_length(public.me() ->> 'bio') = 160, 'un refus annule tout');
select pg_temp.expect_error($q$ update public.profiles set bio = 'x' $q$, 'bio sans la fonction');
select pg_temp.expect_error($q$ update public.profiles set listed = true $q$, 'visibilité sans la fonction');
commit;
update public.profiles set username_changed_at = now() - interval '31 days' where username = 'Profil_Neuf';
begin;
select pg_temp.as_user('a6000000-0000-0000-0000-00000000000a');
update public.profiles set username = 'profil_un' where id = auth.uid();
select pg_temp.check(public.me() ->> 'username' = 'profil_un', 'le changement de pseudo de l''inscription marche toujours');
commit;

-- ===== Badge « Vérifié » =====
begin;
select pg_temp.as_user('a6000000-0000-0000-0000-00000000000a');
select pg_temp.check(public.me() ->> 'verified' = 'true', 'Discord et règles acceptées : vérifié');
select pg_temp.expect_error($q$ select public._is_verified(auth.uid()) $q$, 'fonction interne fermée');
commit;
begin;
select pg_temp.as_user('b6000000-0000-0000-0000-00000000000b');
select pg_temp.check(public.me() ->> 'verified' = 'false', 'email seul : pas de badge, même en le prétendant à l''inscription');
select pg_temp.expect_error($q$ update public.profiles set verified = true $q$, 'aucune colonne à forcer');
select pg_temp.expect_error($q$ insert into auth.identities (user_id, provider) values (auth.uid(), 'discord') $q$, 'se fabriquer une identité Discord');
commit;
begin;
select pg_temp.as_user('c6000000-0000-0000-0000-00000000000c');
select pg_temp.check(public.me() ->> 'verified' = 'false', 'Discord sans règles acceptées : pas de badge');
select pg_temp.check((select count(*) from public.pirate_profiles) = 0, 'règles non acceptées : pas de liste');
select pg_temp.expect_error($q$ select public.choose_pirate_profile('vigie') $q$, 'règles non acceptées : pas de choix');
select pg_temp.expect_error($q$ select public.save_my_profile('profil_sans', null, '', '', true) $q$, 'règles non acceptées : pas de page');
select pg_temp.expect_error($q$ insert into storage.objects (bucket_id, name) values ('avatars', auth.uid() || '/avatar.webp') $q$, 'règles non acceptées : pas d''image');
commit;

-- ===== Bucket « avatars » =====
select pg_temp.check((select not public and file_size_limit = 262144 and allowed_mime_types = array['image/webp', 'image/jpeg'] from storage.buckets where id = 'avatars'), 'bucket privé, WebP ou JPEG seulement, 256 Ko');
begin;
select pg_temp.as_user('a6000000-0000-0000-0000-00000000000a');
insert into storage.objects (bucket_id, name) values ('avatars', auth.uid() || '/avatar.webp');
select pg_temp.check(public.me() ->> 'has_image' = 'true', 'image envoyée dans son dossier');
select pg_temp.expect_error($q$ insert into storage.objects (bucket_id, name) values ('avatars', 'b6000000-0000-0000-0000-00000000000b/avatar.webp') $q$, 'dossier d''un autre');
select pg_temp.expect_error($q$ insert into storage.objects (bucket_id, name) values ('avatars', auth.uid() || '/autre.webp') $q$, 'second fichier');
select pg_temp.expect_error($q$ insert into storage.objects (bucket_id, name) values ('avatars', 'avatar.webp') $q$, 'à la racine');
select pg_temp.expect_error($q$ insert into storage.objects (bucket_id, name) values ('sources', auth.uid() || '/avatar.webp') $q$, 'dans le bucket des sources');
select pg_temp.expect_error($q$ update storage.objects set name = 'b6000000-0000-0000-0000-00000000000b/avatar.webp' $q$, 'déplacer chez un autre');
commit;
begin;
select pg_temp.as_user('b6000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from storage.objects) = 0, 'membre caché : image invisible aux autres');
commit;
update public.profiles set listed = true where username = 'profil_un';
begin;
select pg_temp.as_user('b6000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from storage.objects) = 1, 'membre volontaire : image visible');
with x as (update storage.objects set owner = auth.uid() returning 1) select pg_temp.check((select count(*) from x) = 0, 'mais pas modifiable par un autre');
with x as (delete from storage.objects returning 1) select pg_temp.check((select count(*) from x) = 0, 'ni supprimable par un autre');
select pg_temp.check((select count(*) from public.profiles) = 1, 'les profils des autres restent illisibles');
commit;
begin;
select pg_temp.as_anon();
select pg_temp.check((select count(*) from storage.objects) = 0, 'visiteur : aucune image');
select pg_temp.expect_error($q$ select * from public.pirate_profiles $q$, 'visiteur : pas de liste');
select pg_temp.expect_error($q$ select public.choose_pirate_profile('vigie') $q$, 'visiteur : pas de choix');
select pg_temp.expect_error($q$ select public.save_my_profile('x', null, '', '', true) $q$, 'visiteur : pas de page');
commit;
update public.profiles set status = 'suspended' where username = 'profil_un';
begin;
select pg_temp.as_user('b6000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from storage.objects) = 0, 'compte suspendu : image cachée');
commit;
begin;
select pg_temp.as_user('a6000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error($q$ select public.save_my_profile('profil_un', null, 'x', '', true) $q$, 'compte suspendu : pas de modification');
select pg_temp.check(public.me() ->> 'verified' = 'false', 'compte suspendu : plus de badge');
with x as (delete from storage.objects returning 1) select pg_temp.check((select count(*) from x) = 1, 'il peut encore retirer son image');
commit;

select 'TOUS LES TESTS DES PROFILS PASSENT' as resultat;
