\set ON_ERROR_STOP 1
-- Tests de la migration 0012 : l'observatoire. À lancer après toutes les migrations. Rien n'est gardé (rollback).
create or replace function pg_temp.as_user(p uuid, p_aal text default 'aal2') returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', p::text, true), set_config('request.jwt.claim.aal', p_aal, true); execute 'set local role authenticated'; end $$;
create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin if cond then raise notice 'OK  %', label; else raise exception 'ECHEC: %', label; end if; end $$;
create or replace function pg_temp.refuse(sql text, message text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if strpos(sqlerrm, message) = 0 then raise exception 'ECHEC: % (message reçu : %)', label, sqlerrm; end if;
    raise notice 'OK  %', label; return; end;
  raise exception 'ECHEC attendu un refus: %', label;
end $$;
-- Combien de fonctions admin_* répondent autre chose que le message donné ? (appelées avec des valeurs vides)
create or replace function pg_temp.admin_leaks(message text) returns text language plpgsql as $$
declare f record; v_leaks text := ''; v_n integer := 0;
begin
  for f in select p.oid::regprocedure::text as nom, p.proname, (select string_agg('null::' || format_type(t, null), ',' order by n)
             from unnest(p.proargtypes::oid[]) with ordinality x(t, n)) as args
             from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'admin\_%' loop
    v_n := v_n + 1;
    begin
      execute format('select * from public.%I(%s)', f.proname, coalesce(f.args, ''));
      v_leaks := v_leaks || ' ' || f.nom;
    exception when others then if strpos(sqlerrm, message) = 0 then v_leaks := v_leaks || ' ' || f.nom || ' [' || sqlerrm || ']'; end if;
    end;
  end loop;
  if v_n < 25 then return 'seulement ' || v_n || ' fonctions trouvées'; end if;
  return v_leaks;
end $$;
create or replace function pg_temp.trace(p_detail text, p_target uuid default null) returns boolean language sql security definer as $$
  select exists (select 1 from public.activity_log where user_id = 'ab000000-0000-0000-0000-00000000000a' and event = 'admin_action'
                    and detail = p_detail and target_id is not distinct from p_target) $$;

begin;
set local timezone = 'UTC';   -- sinon l'heure d'été décale les jours d'il y a 90 jours
insert into auth.users (id, email, raw_user_meta_data) values
 ('ab000000-0000-0000-0000-00000000000a','obs-chef@test.local','{"username":"obs_chef","policy_version":"2026-12-23","adult":true}'),
 ('bb000000-0000-0000-0000-00000000000b','obs-membre@test.local','{"username":"obs_membre","policy_version":"2026-12-23","adult":true}'),
 ('cb000000-0000-0000-0000-00000000000c','obs-autre@test.local','{"username":"obs_autre","policy_version":"2026-12-23","adult":true}'),
 ('db000000-0000-0000-0000-00000000000d','obs-ancien@test.local','{"username":"obs_ancien","policy_version":"2026-12-22","adult":true}');
update public.profiles set role = 'admin' where username = 'obs_chef';
insert into public.sources (id, title, world, kind, nature, rights, notes, storage_path) values ('obs-theorie', 'Théorie test', 'eveil', 'eveil', 'theorie', 'protege', 'note privée', 'obs-theorie.pdf');
insert into storage.objects (bucket_id, name, metadata) values ('avatars', 'bb000000-0000-0000-0000-00000000000b/avatar.webp', '{"size": 10}'), ('sources', 'obs-theorie.pdf', '{"size": 1234}');

-- ===== PERSONNE NE PASSE sans le rôle ET le code =====
set local role anon;
select pg_temp.check(pg_temp.admin_leaks('permission denied') = '', 'visiteur : aucune fonction admin');
reset role;
select pg_temp.as_user('bb000000-0000-0000-0000-00000000000b', 'aal2');
select pg_temp.check(pg_temp.admin_leaks('Réservé à l''admin, avec double authentification.') = '', 'membre, même avec un code : chaque fonction admin refuse');
select pg_temp.check(not public.is_admin(), 'membre : pas admin');
select pg_temp.check((select count(*) from public.activity_log where user_id is distinct from auth.uid()) = 0, 'membre : aucune ligne du journal des autres');
select pg_temp.refuse('select notes from public.sources', 'permission denied', 'membre : les notes d''une source sont fermées');
select pg_temp.refuse('select storage_path from public.sources', 'permission denied', 'membre : le chemin d''un PDF est fermé');
select pg_temp.check((select title from public.sources where id = 'obs-theorie') = 'Théorie test', 'membre : le titre d''une source reste lisible');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'sources') = 0, 'membre : aucun PDF');
select pg_temp.refuse(format('select * from public.%I', t), 'permission denied', 'membre : table ' || t || ' fermée')
  from unnest(array['settings','tool_daily','alerts','presence','image_reports','feed_sources']) t;
select pg_temp.refuse($q$ update public.profiles set suspended_reason = 'x' where id = auth.uid() $q$, 'permission denied', 'membre : ne touche pas au motif de suspension');
select pg_temp.refuse($q$ select public.log_event('admin_action', 'PDF déposé : x.pdf') $q$, '', 'membre : n''écrit pas une fausse action admin');
reset role;
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a', 'aal1');
select pg_temp.check(pg_temp.admin_leaks('Réservé à l''admin, avec double authentification.') = '', 'admin sans code : chaque fonction admin refuse');
select pg_temp.check(not public.is_admin(), 'admin sans code : pas admin');
select pg_temp.check((select count(*) from public.activity_log where user_id is distinct from auth.uid()) = 0, 'admin sans code : journal des autres fermé');
select pg_temp.check((select count(*) from storage.objects where bucket_id in ('sources', 'avatars')) = 0, 'admin sans code : aucun fichier');
reset role;
select set_config('request.jwt.claim.totp_at', (extract(epoch from now())::bigint - 13 * 3600)::text, true);
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a', 'aal2');
select pg_temp.check(not public.is_admin(), 'admin, dernier code il y a 13 heures : refusé');
reset role;
select set_config('request.jwt.claim.totp_at', '', true);
update public.profiles set status = 'suspended' where username = 'obs_chef';
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a', 'aal2');
select pg_temp.check(pg_temp.admin_leaks('Réservé à l''admin, avec double authentification.') = '', 'admin suspendu, même avec un code : tout est refusé');
reset role;
update public.profiles set status = 'active' where username = 'obs_chef';

-- ===== PRÉSENCE =====
select pg_temp.as_user('bb000000-0000-0000-0000-00000000000b', 'aal1');
select public.ping('/hub.html'); select public.ping('/ma-page.html');
select pg_temp.refuse($q$ select public.ping('https://ailleurs.test') $q$, 'page inconnue', 'présence : adresse extérieure refusée');
select pg_temp.refuse($q$ select public.ping('/hub.html?code=1') $q$, 'page inconnue', 'présence : pas de paramètres d''adresse');
reset role;
select pg_temp.as_user('db000000-0000-0000-0000-00000000000d', 'aal1');
select pg_temp.refuse($q$ select public.ping('/hub.html') $q$, 'accès refusé', 'règles 2026-12-23 pas acceptées : accès refusé');
select public.accept_policy('2026-12-23'); select public.ping('/hub.html');
reset role;
update public.presence set seen_at = now() - interval '4 minutes' where user_id = 'db000000-0000-0000-0000-00000000000d';

-- ===== L'ADMIN, AVEC SON CODE =====
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a');
select pg_temp.check(public.is_admin(), 'admin avec code : admin');
select public.admin_open();
select pg_temp.check(pg_temp.trace('observatoire ouvert'), 'journal : ouverture');
select pg_temp.check((select array_agg(username || page) from public.admin_online()) = array['obs_membre/ma-page.html'], 'présence : une ligne par membre, dernière page, absents effacés');
select pg_temp.check((select count(*) from public.admin_list_users('OBS_')) = 4 and (select count(*) from public.admin_list_users('obs-autre@')) = 1, 'membres : recherche par pseudo et par email');
select pg_temp.check((select count(*) from public.admin_list_users('%')) = 0, 'membres : un % n''est pas un joker');

-- suspension
select pg_temp.refuse($q$ select public.admin_suspend('bb000000-0000-0000-0000-00000000000b', '  ') $q$, 'motif', 'suspension : motif obligatoire');
select pg_temp.refuse($q$ select public.admin_suspend('ab000000-0000-0000-0000-00000000000a', 'motif valable') $q$, 'ton propre compte', 'suspension : pas soi-même');
select pg_temp.refuse($q$ select public.admin_update_user('bb000000-0000-0000-0000-00000000000b', p_status => 'suspended') $q$, 'motif', 'suspension : pas sans motif par l''autre fonction');
select public.admin_suspend('bb000000-0000-0000-0000-00000000000b', 'Usage abusif des outils');
select pg_temp.check(pg_temp.trace('suspension : Usage abusif des outils', 'bb000000-0000-0000-0000-00000000000b'), 'journal : suspension, motif et membre');
select pg_temp.refuse($q$ select public.admin_suspend('bb000000-0000-0000-0000-00000000000b', 'encore une fois') $q$, 'déjà suspendu', 'suspension : pas deux fois');
select pg_temp.check((select count(*) from public.admin_online()) = 0, 'suspension : disparaît des connectés');
reset role;
select pg_temp.as_user('bb000000-0000-0000-0000-00000000000b', 'aal1');
select pg_temp.check(public.me() ->> 'suspended_reason' = 'Usage abusif des outils', 'membre suspendu : lit son motif');
select pg_temp.check((select by_admin from public.my_history() where detail like 'suspension%'), 'membre suspendu : le voit dans son historique');
select pg_temp.refuse($q$ select public.ping('/hub.html') $q$, 'accès refusé', 'membre suspendu : bloqué');
reset role;
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a');
select public.admin_restore('bb000000-0000-0000-0000-00000000000b');
select pg_temp.check(pg_temp.trace('réactivation', 'bb000000-0000-0000-0000-00000000000b')
  and (select status = 'active' and suspended_reason is null from public.admin_list_users('obs_membre')), 'réactivation : motif effacé, action notée');

-- rôle, niveau, historique
select public.admin_update_user('cb000000-0000-0000-0000-00000000000c', p_role => 'admin', p_level => 2);
select pg_temp.check(pg_temp.trace('compte modifié : rôle admin, niveau 2', 'cb000000-0000-0000-0000-00000000000c'), 'journal : rôle et niveau');
select pg_temp.refuse($q$ select public.admin_update_user('cb000000-0000-0000-0000-00000000000c', p_level => 999) $q$, 'niveau', 'niveau inconnu refusé');
select public.admin_update_user('cb000000-0000-0000-0000-00000000000c', p_role => 'user');
select count(*) from public.admin_member_history('bb000000-0000-0000-0000-00000000000b');
select count(*) from public.admin_member_history('bb000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from public.activity_log where detail = 'historique consulté' and target_id = 'bb000000-0000-0000-0000-00000000000b') = 1, 'historique consulté : noté une fois par heure');

select pg_temp.check(public.admin_reset_link('cb000000-0000-0000-0000-00000000000c') = 'obs-autre@test.local'
  and pg_temp.trace('lien de réinitialisation envoyé', 'cb000000-0000-0000-0000-00000000000c'), 'lien de réinitialisation : noté, sans mot de passe');

-- échos
reset role;
insert into public.echos (texte, partie, statut) values ('obs écho un', 'wappity', 'propose'), ('obs écho deux', 'wappity', 'propose'), ('obs écho trois', 'wappity', 'propose');
create temp table ids on commit drop as select array_agg(id order by id) as l from public.echos where texte like 'obs écho%';
grant select on ids to authenticated;
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a');
select pg_temp.refuse($q$ update public.echos set statut = 'valide' $q$, 'permission denied', 'échos : plus d''écriture directe, même admin');
select pg_temp.refuse(format('delete from public.%I', t), 'permission denied', 'contenus : ' || t || ' sans écriture directe') from unnest(array['levels','sources','concepts','fragments','fragment_layers','enigmes']) t;
create temp table retour on commit drop as select r.* from ids, public.admin_review_echos(array[l[1], l[2], -1], 'valide') r;
select pg_temp.check((select count(*) filter (where erreur is null) = 2 and count(*) filter (where erreur = 'Écho introuvable.') = 1 from retour), 'échos : par lot, une erreur ne bloque pas les autres');
select pg_temp.check((select count(*) = 2 from public.echos, ids where id = any (l) and statut = 'valide' and actif and decided_at is not null), 'échos : validés et allumés');
select pg_temp.check((select pg_temp.trace(format('2 écho(s) validé(s) : n° %s, %s', l[1], l[2])) from ids), 'journal : numéros des échos, pas les textes');
select public.admin_edit_echo(l[1], 'obs écho corrigé') from ids;
select pg_temp.check((select statut = 'propose' from public.echos, ids where id = l[1]), 'écho modifié : redevient à valider');
select pg_temp.refuse((select format('select public.admin_edit_echo(%s, %L)', l[1], 'obs écho deux') from ids), 'existe déjà', 'écho modifié : pas de doublon');
select public.admin_set_echo(l[2], false, true) from ids;
select pg_temp.check((select not actif and public from public.echos, ids where id = l[2]), 'écho éteint, visible sans compte');
select pg_temp.refuse((select format('select public.admin_set_echo(%s, true, true)', l[3]) from ids), 'pas encore validé', 'écho proposé : ne s''allume pas');
select public.admin_add_echo('obs phrase maison');
select pg_temp.check((select statut = 'valide' and partie = 'wappity' from public.echos where texte = 'obs phrase maison'), 'écho ajouté à la main');

-- sources
select pg_temp.refuse($q$ insert into storage.objects (bucket_id, name) values ('sources', 'sans-fiche.pdf') $q$, 'row-level security', 'PDF : aucun dépôt sans fiche notée au journal');
select pg_temp.check(public.admin_save_source('obs-livre', 'Livre test', 'Auteur', 'savoir', 'domaine_public', 'depose', p_pdf => true) = 'obs-livre.pdf', 'source : fiche créée, chemin rendu');
insert into storage.objects (bucket_id, name, metadata) values ('sources', 'obs-livre.pdf', '{"size": 2048}');
select pg_temp.check((select pdf_size = 2048 and etat = 'depose' from public.admin_list_sources() where id = 'obs-livre'), 'source : PDF déposé et retrouvé');
select public.admin_save_source('obs-livre', 'Livre test', 'Auteur', 'theorie', 'domaine_public', 'a_valider');
select pg_temp.check((select etat = 'a_valider' and nature = 'theorie' and storage_path = 'obs-livre.pdf' from public.admin_list_sources() where id = 'obs-livre'), 'source : modifiée sans perdre son PDF');
select pg_temp.refuse($q$ select public.admin_save_source('../x', 'T', null, 'savoir', 'perso', 'depose') $q$, 'titre', 'source : identifiant dangereux refusé');
select pg_temp.refuse($q$ select public.admin_save_source('obs-lien', 'T', null, 'savoir', 'perso', 'depose', 'javascript:alert(1)') $q$, 'https', 'source : lien non https refusé');
do $$ declare n integer; begin
  delete from storage.objects where bucket_id = 'sources' and name = 'obs-livre.pdf'; get diagnostics n = row_count;
  perform pg_temp.check(n = 0, 'PDF : pas de retrait sans trace');
  perform public.admin_remove_pdf('obs-livre');
  delete from storage.objects where bucket_id = 'sources'; get diagnostics n = row_count;
  perform pg_temp.check(n = 1, 'PDF : retrait noté, ce fichier-là seulement');
end $$;

-- signalements d'images
reset role;
update public.profiles set listed = true where username = 'obs_membre';
select pg_temp.as_user('cb000000-0000-0000-0000-00000000000c', 'aal1');
select public.report_image('bb000000-0000-0000-0000-00000000000b', 'image choquante'); select public.report_image('bb000000-0000-0000-0000-00000000000b', 'image choquante');
select pg_temp.refuse($q$ select public.report_image(auth.uid(), 'moi-même') $q$, 'introuvable', 'signalement : pas sa propre image');
select pg_temp.refuse($q$ select public.report_image('ab000000-0000-0000-0000-00000000000a', 'pas visible') $q$, 'introuvable', 'signalement : seulement une image visible');
reset role;
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a');
select pg_temp.check((select total = 1 and has_image and reasons = array['image choquante'] from public.admin_reports() where username = 'obs_membre'), 'signalement : compté une fois par personne');
do $$ declare n integer; begin
  delete from storage.objects where bucket_id = 'avatars'; get diagnostics n = row_count;
  perform pg_temp.check(n = 0, 'image : pas de retrait sans trace');
  perform public.admin_remove_image('bb000000-0000-0000-0000-00000000000b');
  delete from storage.objects where bucket_id = 'avatars'; get diagnostics n = row_count;
  perform pg_temp.check(n = 1, 'image : retrait noté, celle-là seulement');
end $$;
select pg_temp.check((select count(*) from public.admin_reports()) = 0, 'signalement : fermé après le retrait');
select pg_temp.refuse($q$ select public.admin_dismiss_reports('bb000000-0000-0000-0000-00000000000b') $q$, 'Aucun signalement', 'signalement : rien à classer');

-- réglages, alertes
select public.admin_set_terminal(false);
select pg_temp.check(public.me() -> 'root_terminal' = 'false'::jsonb and pg_temp.trace('terminal de ROOT éteint'), 'terminal de ROOT éteint pour tous, noté');
select public.admin_add_feed('CERT-FR', 'https://www.cert.ssi.gouv.fr/feed/', 'actualite');
select pg_temp.refuse($q$ select public.admin_add_feed('Copie', 'https://www.cert.ssi.gouv.fr/feed/', 'actualite') $q$, 'déjà', 'flux : pas de doublon');
select pg_temp.refuse($q$ select public.admin_add_feed('Faux', 'http://exemple.test', 'actualite') $q$, 'https', 'flux : https seulement');
select public.admin_remove_feed((public.admin_overview() #>> '{feeds,0,id}')::bigint);
select pg_temp.check(public.admin_overview() -> 'feeds' = '[]' and pg_temp.trace('flux retiré : CERT-FR'), 'flux : ajouté puis retiré, noté');
reset role;
insert into public.alerts (user_id, tool, severity, rule) values ('bb000000-0000-0000-0000-00000000000b', 'dork-builder', 'attention', 'test');
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a');
select public.admin_close_alert(id) from public.admin_alerts();
select pg_temp.check((select count(*) from public.admin_alerts()) = 0, 'alerte : classée par une personne');

-- ===== CHIFFRES ET EFFACEMENT =====
reset role;
delete from public.activity_log where event = 'tool_open'; delete from public.tool_daily;
insert into public.tool_daily values ((now() at time zone 'UTC' - interval '91 days')::date, 'dork-builder', 5);
insert into public.activity_log (user_id, event, detail, created_at) values   -- les connexions déclenchent déjà l'effacement
 ('bb000000-0000-0000-0000-00000000000b', 'tool_open', 'dork-builder', now()),
 ('bb000000-0000-0000-0000-00000000000b', 'tool_open', 'dork-builder', now() - interval '89 days'),
 ('bb000000-0000-0000-0000-00000000000b', 'tool_open', 'dork-builder', now() - interval '91 days'),
 ('cb000000-0000-0000-0000-00000000000c', 'tool_open', 'dork-builder', now() - interval '91 days'),
 ('bb000000-0000-0000-0000-00000000000b', 'login', null, now() - interval '91 days'),
 ('bb000000-0000-0000-0000-00000000000b', 'login', null, now() - interval '13 months');
select public._purge_logs();
select pg_temp.check((select count(*) from public.activity_log where event = 'tool_open') = 2, 'effacement : usages d''outils de plus de 90 jours');
select pg_temp.check((select total from public.tool_daily) = 7, 'effacement : seul un total du jour reste, sans nom');
select pg_temp.check((select count(*) from public.activity_log where event = 'login' and created_at < now() - interval '90 days' and user_id = 'bb000000-0000-0000-0000-00000000000b') = 1, 'effacement : le reste du journal vit 12 mois');
select public._purge_logs();
select pg_temp.check((select total from public.tool_daily) = 7, 'effacement : relancé, rien n''est compté deux fois');
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a');
select pg_temp.check((select bool_and(jsonb_array_length(public.admin_stats(p, 'Europe/Paris') #> array[k, 'series']) = n)
  from (values ('24h', 24), ('7j', 7), ('30j', 30), ('1an', 52)) v(p, n), unnest(array['signups','logins','active','echos','alerts','tools']) k), 'chiffres : chaque courbe a le bon nombre de points');
select pg_temp.check((select bool_and((s #>> array[k, 'now'])::int = (select sum(x::int) from jsonb_array_elements_text(s #> array[k, 'series']) x))
  from (select public.admin_stats('1an', 'Europe/Paris') s) t, unnest(array['signups','logins','echos','alerts','tools']) k), 'chiffres : le total est la somme de la courbe');
select pg_temp.check((public.admin_stats('1an') #>> '{tools,now}')::int = 9 and (public.admin_stats('7j') #>> '{tools,now}')::int = 1, 'chiffres : les totaux anonymes comptent encore');
select pg_temp.check((public.admin_stats('24h', 'n''importe quoi') #>> '{signups,now}')::int >= 4, 'chiffres : fuseau inconnu, UTC');
select pg_temp.check(public.admin_overview() ?& array['members','pills','levels','survey','echos','reports','content','policy','terminal','feeds','system']
  and public.admin_overview() #>> '{policy,current}' = '2026-12-23' and public.admin_overview() #>> '{system,schema_version}' = '0014', 'état du jour complet');
reset role;
update public.profiles set role = 'user' where role = 'admin' and username <> 'obs_chef';
select pg_temp.as_user('ab000000-0000-0000-0000-00000000000a');
select pg_temp.refuse($q$ select public.admin_update_user(auth.uid(), p_role => 'user') $q$, 'dernier admin', 'le dernier admin reste admin');
rollback;
select 'TOUS LES TESTS DE L''OBSERVATOIRE PASSENT' as resultat;
