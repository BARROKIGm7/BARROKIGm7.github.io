\set ON_ERROR_STOP 1
-- Tests du sondage (migration 0005). À lancer après les migrations 0001 à 0005.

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
 ('a5000000-0000-0000-0000-00000000000a','sondage-admin@test.local','{"username":"sondage_admin","policy_version":"2026-12-23"}'),
 ('b5000000-0000-0000-0000-00000000000b','sondage-un@test.local','{"username":"sondage_un","policy_version":"2026-12-23"}'),
 ('c5000000-0000-0000-0000-00000000000c','sondage-deux@test.local','{"username":"sondage_deux","policy_version":"2026-12-23"}'),
 ('d5000000-0000-0000-0000-00000000000d','sondage-sans@test.local','{"username":"sondage_sans"}');
update public.profiles set role = 'admin' where username = 'sondage_admin';

-- ===== Chacun répond pour soi =====
begin;
select pg_temp.as_user('b5000000-0000-0000-0000-00000000000b');
select pg_temp.check((public.me() ->> 'survey_answered') = 'false', 'compte existant : pas encore répondu');
select public.save_platforms(array['discord', 'snapchat', 'discord']);
select pg_temp.check((select array_agg(platform order by platform) from public.platform_interests) = array['discord', 'snapchat'],
                     'réponses enregistrées, doublon ignoré');
select pg_temp.check((public.me() ->> 'survey_answered') = 'true' and public.me() ->> 'username' = 'sondage_un',
                     'me() : déjà répondu, le reste du profil inchangé');
commit;

begin;
select pg_temp.as_user('c5000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from public.platform_interests) = 0, 'un autre membre ne voit pas ces réponses');
select public.save_platforms(array['discord', 'instagram']);
select pg_temp.expect_error($q$ insert into public.platform_interests (user_id, platform) values ('b5000000-0000-0000-0000-00000000000b', 'instagram') $q$, 'écrire à la place d''un autre');
select pg_temp.expect_error($q$ insert into public.platform_interests (user_id, platform) values (auth.uid(), 'snapchat') $q$, 'écrire sans la fonction');
select pg_temp.expect_error($q$ update public.platform_interests set platform = 'snapchat' $q$, 'modifier sans la fonction');
select pg_temp.expect_error($q$ delete from public.platform_interests $q$, 'effacer sans la fonction');
commit;
select pg_temp.check((select count(*) from public.platform_interests where user_id = 'b5000000-0000-0000-0000-00000000000b') = 2,
                     'les réponses du premier membre n''ont pas bougé');

-- ===== Réponse obligatoire, valeurs limitées, « aucune » seule =====
begin;
select pg_temp.as_user('c5000000-0000-0000-0000-00000000000c');
select pg_temp.expect_error($q$ select public.save_platforms(array['discord', 'facebook']) $q$, 'plateforme inconnue');
select pg_temp.expect_error($q$ select public.save_platforms(array['Discord']) $q$, 'majuscule refusée');
select pg_temp.expect_error($q$ select public.save_platforms(array[null]::text[]) $q$, 'valeur vide refusée');
select pg_temp.expect_error($q$ select public.save_platforms('{}') $q$, 'liste vide refusée');
select pg_temp.expect_error($q$ select public.save_platforms(null) $q$, 'réponse absente refusée');
select pg_temp.expect_error($q$ select public.save_platforms(array['aucune', 'discord']) $q$, '« aucune » avec une plateforme');
select pg_temp.expect_error($q$ select public.save_platforms(array['x', 'aucune']) $q$, '« aucune » en dernier aussi');
select pg_temp.check((select count(*) from public.platform_interests) = 2, 'un refus ne change rien');
commit;
select pg_temp.expect_error($q$ insert into public.platform_interests (user_id, platform) values ('c5000000-0000-0000-0000-00000000000c', 'facebook') $q$, 'la table aussi refuse une autre plateforme');

-- ===== Totaux =====
begin;
select pg_temp.as_user('a5000000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) from public.platform_interests) = 0, 'l''admin ne lit aucune réponse individuelle');
select pg_temp.check((select array_agg(platform || '=' || total) from public.admin_platform_totals())
                     = array['discord=2', 'instagram=1', 'snapchat=1', 'tiktok=0', 'x=0', 'telegram=0', 'whatsapp=0', 'youtube=0', 'aucune=0'],
                     'neuf totaux exacts, dans l''ordre');
commit;
begin;
select pg_temp.as_user('b5000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error($q$ select * from public.admin_platform_totals() $q$, 'totaux refusés à un membre');
-- ===== Changer d'avis =====
select public.save_platforms(array['tiktok', 'x', 'telegram', 'whatsapp', 'youtube']);
select pg_temp.check((select count(*) from public.platform_interests) = 5, 'réponse remplacée par les cinq nouvelles plateformes');
select public.save_platforms(array['aucune']);
select pg_temp.check((select array_agg(platform) from public.platform_interests) = array['aucune'], '« aucune » remplace les autres');
commit;
begin;
select pg_temp.as_user('a5000000-0000-0000-0000-00000000000a');
select pg_temp.check((select array_agg(platform || '=' || total) from public.admin_platform_totals())
                     = array['discord=1', 'instagram=1', 'snapchat=0', 'tiktok=0', 'x=0', 'telegram=0', 'whatsapp=0', 'youtube=0', 'aucune=1'],
                     'totaux à jour');
commit;

-- ===== Sans accès =====
begin;
select pg_temp.as_user('d5000000-0000-0000-0000-00000000000d');
select pg_temp.expect_error($q$ select public.save_platforms(array['discord']) $q$, 'règles non acceptées');
commit;
update public.profiles set status = 'suspended' where username = 'sondage_un';
begin;
select pg_temp.as_user('b5000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error($q$ select public.save_platforms(array['discord']) $q$, 'compte suspendu');
commit;
begin;
select pg_temp.as_anon();
select pg_temp.expect_error($q$ select * from public.platform_interests $q$, 'visiteur : pas de lecture');
select pg_temp.expect_error($q$ select public.save_platforms(array['discord']) $q$, 'visiteur : pas de réponse');
select pg_temp.expect_error($q$ select * from public.admin_platform_totals() $q$, 'visiteur : pas de totaux');
commit;

-- ===== Compte supprimé =====
delete from public.profiles where username = 'sondage_deux';
select pg_temp.check((select count(*) from public.platform_interests where user_id = 'c5000000-0000-0000-0000-00000000000c') = 0, 'compte supprimé : réponses supprimées');

select 'TOUS LES TESTS DU SONDAGE PASSENT' as resultat;
