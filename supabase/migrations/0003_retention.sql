-- =====================================================================
--  WAPPπY (wappity) — rétention des journaux
--  POLICY.md §6 : journal gardé 12 mois
--  Où l'exécuter : après 0001_init.sql, dans Supabase → SQL Editor.
--
--  À chaque connexion, les lignes de plus de 12 mois sont effacées de
--  activity_log et de enigme_attempts. Sans connexion, pas de purge.
-- =====================================================================

create index if not exists enigme_attempts_created_idx on public.enigme_attempts (created_at);

create or replace function public._purge_old_logs() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.activity_log    where created_at < now() - interval '12 months';
  delete from public.enigme_attempts where created_at < now() - interval '12 months';
  return null;
end $$;

revoke execute on function public._purge_old_logs() from public, anon, authenticated;

drop trigger if exists activity_log_retention on public.activity_log;
create trigger activity_log_retention
  after insert on public.activity_log
  for each row when (new.event = 'login')
  execute function public._purge_old_logs();
