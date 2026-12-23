\set ON_ERROR_STOP 1
-- Utilisateurs de test
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','alice@test.local','{"username":"alice","policy_version":"2026-12-23"}'),
 ('22222222-2222-2222-2222-222222222222','bob@test.local','{"username":"bob","policy_version":"2026-12-23"}'),
 ('33333333-3333-3333-3333-333333333333','eve@test.local','{"username":"eve"}'),
 ('44444444-4444-4444-4444-444444444444','dup@test.local','{"username":"BOB","policy_version":"2026-12-23"}');
select username, policy_accepted_at is not null as accepted from public.profiles order by created_at, username;
update public.profiles set role='admin' where username='alice';

create or replace function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', p::text, true), set_config('request.jwt.claim.aal', 'aal2', true); execute 'set local role authenticated'; end $$;
create or replace function pg_temp.expect_error(sql text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'OK  % -> %', label, sqlerrm; return; end;
  raise exception 'ECHEC attendu une erreur: %', label;
end $$;
create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin if cond then raise notice 'OK  %', label; else raise exception 'ECHEC: %', label; end if; end $$;

-- ===== BOB, utilisateur normal =====
begin;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.check((select count(*) from public.profiles) = 1, 'bob ne voit que son profil');
select pg_temp.expect_error($$update public.profiles set xp = 9999 where id = auth.uid()$$, 'bob ne peut pas modifier son XP');
select pg_temp.expect_error($$update public.profiles set role = 'admin' where id = auth.uid()$$, 'bob ne peut pas devenir admin');
update public.profiles set username = 'bobby' where id = auth.uid();
select pg_temp.check((select username from public.profiles where id = auth.uid()) = 'bobby', 'bob peut changer son pseudo');
select pg_temp.check(public.choose_pill('blue') = 'blue', 'pilule bleue');
select pg_temp.check(public.choose_pill('red') = 'red', 'bleue -> rouge autorisé');
select pg_temp.expect_error($$select public.choose_pill('blue')$$, 'rouge -> bleue refusé');
select public.log_event('login'); select public.log_event('login');
select pg_temp.check((select xp from public.profiles where id = auth.uid()) = 10, '+10 XP une seule fois par jour');
select public.log_event('tool_open','dork-builder'); select public.log_event('tool_open','dork-builder');
select pg_temp.check((select xp from public.profiles where id = auth.uid()) = 12, '+2 XP par outil, une fois');
select pg_temp.expect_error($$select public.log_event('admin_action')$$, 'événement interdit côté client');
select pg_temp.expect_error($$insert into public.activity_log(user_id,event) values (auth.uid(),'login')$$, 'pas d''insertion directe dans le journal');
select pg_temp.check((select count(*) from public.activity_feed where user_id <> auth.uid()) = 0, 'bob ne voit que son activité');
select pg_temp.expect_error($$select * from public.admin_list_users()$$, 'admin_list_users refusé à bob');
select pg_temp.expect_error($$select * from public.enigme_secrets$$, 'secrets illisibles par bob');
select pg_temp.check((public.me()->>'pill') = 'red', 'me() renvoie le profil');
commit;

-- ===== ALICE, admin : contenu =====
begin;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.check((select count(*) from public.admin_list_users()) = 4, 'admin voit les 4 comptes avec email');
reset role;   -- depuis 0012, aucun contenu ne s'écrit en direct depuis un compte : on l'écrit comme le SQL Editor
insert into public.sources (id,title,author,year,world,kind,nature,rights)
  values ('test-theorie','Ne touchez pas','J. van Helsing',2010,'eveil','eveil','theorie','protege');
insert into public.fragments (id,source_id,title) values ('test-waterloo','test-theorie','Waterloo');
insert into public.fragment_layers (fragment_id,n,pill_min,reveal,body) values
  ('test-waterloo',0,'blue','toujours','Une bataille peut-elle faire une fortune en une nuit ?'),
  ('test-waterloo',1,'red','clic','Le livre raconte…');
select pg_temp.expect_error($$update public.fragments set published = true where id = 'test-waterloo'$$, 'publication refusée sans couche Décodage');
insert into public.fragment_layers (fragment_id,n,pill_min,reveal,body,verdict,refs) values
  ('test-waterloo',2,'red','avec_couche_1','Les archives…','faux','[{"titre":"Rothschild Archive"}]');
update public.fragments set published = true where id = 'test-waterloo';
select pg_temp.expect_error($$delete from public.fragment_layers where fragment_id='test-waterloo' and n=2$$, 'supprimer le Décodage d''un extrait publié est refusé');
select pg_temp.expect_error($$insert into public.fragment_layers (fragment_id,n,quote) values ('test-waterloo',3,repeat('x',401))$$, 'citation trop longue refusée');
insert into public.enigmes (id,title,statement,answer_kind,xp,published) values
  ('test-porte','Porte de test','Énoncé de test','texte',50,true),
  ('test-suite','Suite de test','…','texte',30,true);
update public.enigmes set requires = '{test-porte}' where id = 'test-suite';
select pg_temp.check(public.admin_set_enigme_answers('test-porte', array['bonne reponse','autre reponse']) = 2, 'réponses enregistrées (hachées)');
select public.admin_set_enigme_answers('test-suite', array['zzz']);
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.expect_error($$select * from public.enigme_secrets$$, 'même l''admin ne lit pas les hachés');
select pg_temp.check((select has_answer from public.admin_enigme_status() where enigme_id='test-porte'), 'statut des réponses visible pour l''admin');
select pg_temp.expect_error($$select public.admin_update_user('11111111-1111-1111-1111-111111111111', p_role => 'user')$$, 'le dernier admin ne peut pas se rétrograder');
select public.admin_update_user('33333333-3333-3333-3333-333333333333', p_level => 3, p_privileges => '{beta}');
commit;

-- ===== Visibilité des couches selon la pilule =====
-- Bob est rouge, niveau 0 : il voit 0,1,2
begin;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.check((select count(*) from public.fragment_layers where fragment_id='test-waterloo') = 3, 'pilule rouge : couches 0,1,2 visibles');
commit;
-- Un compte bleu ne voit que la surface
update public.profiles set pill='blue' where username='BOB_' || substr(md5('44444444-4444-4444-4444-444444444444'),1,4) or id='44444444-4444-4444-4444-444444444444';
begin;
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select pg_temp.check((select count(*) from public.fragment_layers where fragment_id='test-waterloo') = 1, 'pilule bleue : seulement la surface');
select pg_temp.check((select username from public.profiles where id = auth.uid()) like 'BOB\_%', 'pseudo en doublon renommé automatiquement');
commit;

-- ===== EVE n'a pas accepté la politique =====
begin;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select pg_temp.check((select count(*) from public.sources) = 0, 'sans politique acceptée : aucun contenu');
select public.accept_policy('2026-12-23');
select pg_temp.check((select count(*) from public.sources) > 0, 'après acceptation : contenu visible');
commit;

-- ===== Énigmes =====
begin;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.expect_error($$select public.submit_answer('test-suite','x')$$, 'passage fermé tant que test-porte pas résolue');
select pg_temp.check((public.submit_answer('test-porte','mauvaise')->>'correct')::boolean = false, 'mauvaise réponse refusée');
select pg_temp.check((public.submit_answer('test-porte','  BONNE   Reponse ')->>'xp_awarded')::int = 50, 'bonne réponse (casse/espaces normalisés) : +50 XP');
select pg_temp.check((public.submit_answer('test-porte','autre reponse')->>'already_solved')::boolean, 'deuxième réponse acceptée, déjà résolue');
select public.submit_answer('test-suite','a');
select public.submit_answer('test-suite','b');
select pg_temp.expect_error($$select public.submit_answer('test-suite','c')$$, 'limite de 5 tentatives par minute');
select pg_temp.check((select level from public.profiles where id = auth.uid()) = 1, 'niveau 1 atteint (62 XP)');
commit;

-- ===== Anonyme =====
begin;
set local role anon;
select pg_temp.check(public.username_available('nouveau_venu'), 'pseudo libre (anonyme)');
select pg_temp.check(not public.username_available('ALICE'), 'pseudo pris, insensible à la casse');
select pg_temp.expect_error($$select * from public.profiles$$, 'anonyme : aucun accès aux profils');
select pg_temp.expect_error($$select public.me()$$, 'anonyme : pas de me()');
commit;
select 'TOUS LES TESTS PASSENT' as resultat;
