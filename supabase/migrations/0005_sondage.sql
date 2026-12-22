-- =====================================================================
--  WAPPπY (wappity) — sondage : quelles plateformes t'intéressent ?
--  Question facultative : Discord, Instagram, Snapchat (demande 84).
--  Où l'exécuter : après 0001_init.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : rien n'est effacé.
--
--  - une ligne par compte et par plateforme cochée ;
--  - chacun lit et modifie seulement ses réponses ;
--  - l'admin ne reçoit que les totaux, par admin_platform_totals() ;
--  - un compte supprimé emporte ses réponses.
-- =====================================================================

create table if not exists public.platform_interests (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  platform   text not null check (platform in ('discord', 'instagram', 'snapchat')),
  created_at timestamptz not null default now(),
  primary key (user_id, platform)
);

-- Lecture : ses propres réponses. Pas d'exception pour l'admin.
-- Écriture : aucune règle ni aucun droit, donc seulement par save_platforms().
alter table public.platform_interests enable row level security;
revoke all on public.platform_interests from anon, authenticated;
grant select on public.platform_interests to authenticated;

drop policy if exists platform_interests_select_own on public.platform_interests;
create policy platform_interests_select_own on public.platform_interests
  for select to authenticated using (user_id = auth.uid());

-- Remplace les réponses du compte connecté. Liste vide : tout effacer.
create or replace function public.save_platforms(p_platforms text[]) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_platforms text[] := coalesce(p_platforms, '{}');
begin
  if not public.is_active_user() then
    raise exception 'compte actif et règles acceptées nécessaires';
  end if;
  if not v_platforms <@ array['discord', 'instagram', 'snapchat'] then
    raise exception 'plateforme inconnue';
  end if;
  delete from public.platform_interests
   where user_id = auth.uid() and platform <> all (v_platforms);
  insert into public.platform_interests (user_id, platform)
  select distinct auth.uid(), unnest(v_platforms)
  on conflict do nothing;
end $$;

-- Totaux par plateforme, zéro compris. Réservé à l'admin ; aucun compte n'est nommé.
create or replace function public.admin_platform_totals()
returns table (platform text, total bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return query
    select p.name, count(i.user_id)
      from unnest(array['discord', 'instagram', 'snapchat']) with ordinality as p (name, position)
      left join public.platform_interests i on i.platform = p.name
     group by p.name, p.position
     order by p.position;
end $$;

revoke execute on function public.save_platforms(text[]), public.admin_platform_totals() from public, anon;
grant  execute on function public.save_platforms(text[]), public.admin_platform_totals() to authenticated;
