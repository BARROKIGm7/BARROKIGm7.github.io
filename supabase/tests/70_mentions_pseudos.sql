\set ON_ERROR_STOP 1
-- Tests de la migration 0009 : pseudos « modo », mention et statut des échos. À lancer après toutes les migrations.

create or replace function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', p::text, true); execute 'set local role authenticated'; end $$;
create or replace function pg_temp.as_anon() returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', '', true); execute 'set local role anon'; end $$;
create or replace function pg_temp.expect_error(sql text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'OK  % -> %', label, sqlerrm; return; end;
  raise exception 'ECHEC attendu une erreur: %', label;
end $$;
create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin if cond then raise notice 'OK  %', label; else raise exception 'ECHEC: %', label; end if; end $$;

-- ===== 1. Pseudos =====
do $$ declare v text; begin
  foreach v in array array['modo','Modo','MODO','modo1','modo_42','m0d0','m0do12','le_modo','team-modo','moderat','moderat7','moderateur','Moderateur_1','m0d3r4t3ur','moderatrice','moderator','moderation','equipe_moderation','la.moderatrice',
                           'admin','4dm1n','administrateur','wappity','w4ppity_1','eykem2','le_staff','root','moi'] loop
    if not public._is_reserved_username(v) then raise exception 'ECHEC: % devrait être réservé', v; end if;
  end loop;
  raise notice 'OK  modo et moderat en mot entier, et le reste de la liste, sont réservés';
  foreach v in array array['Modou','modou','modou_221','Modou1','MODOU-DIOP','modoula','moderne','Moderne_2','moderato','moderatus','moderate','modeste','modena','modojo','lemodou','mode_avion','systeme_d','jean.modo','neo'] loop
    if public._is_reserved_username(v) then raise exception 'ECHEC: % ne devrait pas être réservé', v; end if;
  end loop;
  raise notice 'OK  Modou, moderne, moderato sont libres';
end $$;
select pg_temp.check(not coalesce(public._is_reserved_username(null), false) and not public._is_reserved_username(''), 'pseudo vide : pas « réservé », le format le refuse');

insert into auth.users (id, email, raw_user_meta_data) values
 ('a9000000-0000-0000-0000-00000000000a','modou@test.local','{"username":"Modou","policy_version":"2026-12-22"}'),
 ('b9000000-0000-0000-0000-00000000000b','modo@test.local','{"username":"modo1","policy_version":"2026-12-22"}');
select pg_temp.check((select username from public.profiles where id = 'a9000000-0000-0000-0000-00000000000a') = 'Modou', 'inscription de Modou acceptée telle quelle');
select pg_temp.check((select username from public.profiles where id = 'b9000000-0000-0000-0000-00000000000b') like 'user\_%', 'inscription de modo1 : nom remplacé');
begin;
select pg_temp.as_anon();
select pg_temp.check(public.username_available('Modou_2') and not public.username_available('modo') and not public.username_available('moderateur3'), 'username_available suit la même règle');
select pg_temp.expect_error($q$ select public._is_reserved_username('x') $q$, 'fonction interne non appelable');
commit;

-- ===== 2. Mention =====
insert into public.sources (id, title, world, kind, nature, rights) values ('livre-mention', 'Livre', 'eveil', 'eveil', 'savoir', 'protege');
insert into public.fragments (id, source_id, title, published) values ('echos-livre-mention', 'livre-mention', 'Livre', true);
insert into public.fragment_layers (fragment_id, n, pill_min, level_min, reveal, body) values ('echos-livre-mention', 1, 'red', 0, 'clic', 'Livre, de Test.');
insert into public.echos (texte, partie, fragment_id, couche, mention) values ('Une idée de test avec sa mention.', 'eveil', 'echos-livre-mention', 1, 'inspiré de Livre, Test');
select pg_temp.expect_error($q$ insert into public.echos (texte, partie, mention) values ('Titre avec mention', 'personnage', 'inspiré de X') $q$, 'mention réservée aux phrases WAKE_UP');
select pg_temp.expect_error($q$ insert into public.echos (texte, partie, fragment_id, couche, mention) values ('Mention trop longue', 'eveil', 'echos-livre-mention', 1, repeat('a', 121)) $q$, 'mention de 120 caractères au plus');
create temp table vus9 (texte text, partie text, mention text); grant all on vus9 to anon, authenticated;
begin;
select pg_temp.as_anon();
do $$ begin for i in 1..20 loop insert into vus9 select * from public.echos_flottants(40); end loop; end $$;
select pg_temp.check((select count(*) from vus9) > 0 and not exists (select 1 from vus9 where mention is not null), 'un visiteur ne voit pas la phrase du livre');
commit;
update public.profiles set pill = 'red' where username = 'Modou';

-- ===== 3. Statut =====
select pg_temp.check((select count(*) >= 12 from public.echos where partie = 'wappity' and statut = 'valide'), 'échos déjà en base : validés');
select pg_temp.check((select statut = 'propose' from public.echos where mention = 'inspiré de Livre, Test'), 'nouvel écho : proposé par défaut');
select pg_temp.expect_error($q$ update public.echos set statut = 'peut-etre' where mention = 'inspiré de Livre, Test' $q$, 'statut inconnu');
create or replace function pg_temp.flotte(p_texte text) returns boolean language plpgsql as $$
begin
  for i in 1..40 loop if exists (select 1 from public.echos_flottants(40) where texte = p_texte) then return true; end if; end loop;
  return false;
end $$;
begin;
select pg_temp.as_user('a9000000-0000-0000-0000-00000000000a');
select pg_temp.check(not pg_temp.flotte('Une idée de test avec sa mention.'), 'proposé : ne flotte pas');
update public.echos set statut = 'valide';
commit;
select pg_temp.check((select statut = 'propose' from public.echos where mention = 'inspiré de Livre, Test'), 'un membre ne peut rien valider');
update public.echos set statut = 'refuse' where mention = 'inspiré de Livre, Test';
begin;
select pg_temp.as_user('a9000000-0000-0000-0000-00000000000a');
select pg_temp.check(not pg_temp.flotte('Une idée de test avec sa mention.'), 'refusé : ne flotte pas');
commit;
update public.echos set statut = 'valide', actif = false where mention = 'inspiré de Livre, Test';
begin;
select pg_temp.as_user('a9000000-0000-0000-0000-00000000000a');
select pg_temp.check(not pg_temp.flotte('Une idée de test avec sa mention.'), 'validé mais éteint : ne flotte pas');
commit;
update public.echos set actif = true where mention = 'inspiré de Livre, Test';

-- Modification du texte : anti-fuite, et version d'origine gardée.
insert into public.enigmes (id, title, statement) values ('test-statut', 'Épreuve statut', 'Énoncé');
insert into public.enigme_secrets (enigme_id, salt, answer_hashes)
  values ('test-statut', 'sel', array[encode(extensions.digest('sel' || public._normalize_answer('zibeline'), 'sha256'), 'hex')]);
select pg_temp.expect_error($q$ insert into public.echos (texte, partie) values ('La zibeline dort', 'wappity') $q$, 'proposition avec une réponse d''énigme');
select pg_temp.expect_error($q$ update public.echos set texte = 'Une idée et une zibeline.' where mention = 'inspiré de Livre, Test' $q$, 'texte modifié avec une réponse d''énigme');
delete from public.enigmes where id = 'test-statut';
update public.echos set texte = 'Première retouche.' where mention = 'inspiré de Livre, Test';
update public.echos set texte = 'Seconde retouche.' where mention = 'inspiré de Livre, Test';
select pg_temp.check((select texte_origine = 'Une idée de test avec sa mention.' and statut = 'valide' from public.echos where texte = 'Seconde retouche.'), 'deux retouches : la toute première version reste connue');
update public.echos set texte = 'Une idée de test avec sa mention.' where texte = 'Seconde retouche.';

begin;
select pg_temp.as_user('a9000000-0000-0000-0000-00000000000a');
do $$ begin for i in 1..40 loop insert into vus9 select * from public.echos_flottants(40); end loop; end $$;
select pg_temp.check(exists (select 1 from vus9 where texte = 'Une idée de test avec sa mention.' and mention = 'inspiré de Livre, Test'), 'la pilule rouge voit la phrase avec sa mention');
commit;
delete from public.sources where id = 'livre-mention';
select 'TOUS LES TESTS DES MENTIONS PASSENT' as resultat;
