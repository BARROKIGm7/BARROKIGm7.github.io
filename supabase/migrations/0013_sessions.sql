-- =====================================================================
--  WAPPπY (wappity) — durée maximale des sessions
--  Où l'exécuter : après 0012_observatoire.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque.
--
--  L'offre gratuite de Supabase ne permet pas de régler la durée des sessions. La tâche de nuit qui existe
--  déjà (« wappity-effacement », 0012) appelle _purge_logs() : on y ajoute l'effacement des vieilles sessions.
--  Aucune nouvelle tâche n'est créée.
--
--  - membre : 14 jours au plus, 7 jours sans activité ;
--  - admin  : 12 heures au plus (la page admin coupe aussi après 1 heure sans activité).
--
--  EFFET : les sessions trop vieilles sont effacées, avec l'adresse IP que Supabase y garde. Ces membres devront
--  se reconnecter. Aucun compte, profil ou contenu n'est touché.
-- =====================================================================
begin;

create or replace function public._purge_sessions() returns integer
language plpgsql security definer set search_path = public as $$
declare v_rows integer;
begin
  delete from auth.sessions s
   where s.created_at < now() - interval '14 days'
      -- refreshed_at est enregistré par Supabase en heure UTC, sans fuseau
      or greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'UTC') < now() - interval '7 days'
      or (s.created_at < now() - interval '12 hours'
          and exists (select 1 from public.profiles p where p.id = s.user_id and p.role = 'admin'));
  get diagnostics v_rows = row_count;
  return v_rows;
exception when insufficient_privilege or undefined_table or undefined_column then
  -- Supabase a changé ses droits ou sa table : les journaux doivent quand même être effacés.
  return -1;
end $$;
revoke execute on function public._purge_sessions() from public, anon, authenticated;

-- _purge_logs() de 0012, plus une ligne : les sessions. Le nombre effacé est noté à part (-1 : refusé par Supabase).
create or replace function public._purge_logs() returns integer
language plpgsql security definer set search_path = public as $$
declare v_total integer := 0; v_rows integer; v_sessions integer;
begin
  -- Deux effacements en même temps compteraient deux fois les mêmes lignes.
  if not pg_try_advisory_xact_lock(hashtextextended('wappity_purge', 12)) then return 0; end if;
  with vieux as (
    delete from public.activity_log where event = 'tool_open' and created_at < now() - interval '90 days'
    returning (created_at at time zone 'UTC')::date as day, coalesce(detail, 'inconnu') as tool
  ), totaux as (
    insert into public.tool_daily (day, tool, total) select v.day, v.tool, count(*) from vieux v group by 1, 2
    on conflict (day, tool) do update set total = public.tool_daily.total + excluded.total
  ) select count(*) into v_total from vieux;
  delete from public.alerts          where created_at < now() - interval '90 days';
  get diagnostics v_rows = row_count; v_total := v_total + v_rows;
  delete from public.activity_log    where created_at < now() - interval '12 months';
  get diagnostics v_rows = row_count; v_total := v_total + v_rows;
  delete from public.enigme_attempts where created_at < now() - interval '12 months';
  get diagnostics v_rows = row_count; v_total := v_total + v_rows;
  v_sessions := public._purge_sessions();
  insert into public.settings (key, value)
    values ('last_purge', jsonb_build_object('at', now(), 'rows', v_total, 'sessions', v_sessions))
    on conflict (key) do update set value = excluded.value, updated_at = now();
  return v_total;
end $$;
revoke execute on function public._purge_logs() from public, anon, authenticated;

update public.settings set value = '"0013"', updated_at = now() where key = 'schema_version' and value < '"0013"';

commit;

-- Contrôle, en lecture seule. Attendu : « oui » partout. Un « NON » : ne rien relancer, me montrer le résultat.
select 'droit d''effacer les sessions' as controle,
       case when has_table_privilege(p.proowner, 'auth.sessions', 'DELETE') then 'oui' else 'NON' end as resultat
  from pg_proc p where p.oid = 'public._purge_sessions()'::regprocedure
union all
select 'pg_cron installé', case when to_regclass('cron.job') is not null then 'oui' else 'NON' end;
