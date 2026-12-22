-- =====================================================================
--  WAPPπY (wappity) — sondage : quelles plateformes t'intéressent ?
--  Réponse obligatoire, une fois par compte (demande 84).
--  Où l'exécuter : après 0001_init.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : aucune réponse n'est effacée.
--
--  - huit plateformes, plus « aucune », qui exclut les autres ;
--  - une ligne par compte et par case cochée ;
--  - chacun lit et modifie seulement ses réponses ;
--  - l'admin ne reçoit que les totaux, par admin_platform_totals() ;
--  - me() dit si le compte a répondu : sinon, le site pose la question ;
--  - un compte supprimé emporte ses réponses.
-- =====================================================================

-- La liste, à un seul endroit
create or replace function public._platforms() returns text[]
language sql immutable set search_path = public as $$
  select array['discord', 'instagram', 'snapchat', 'tiktok', 'x',
               'telegram', 'whatsapp', 'youtube', 'aucune'];
$$;

create table if not exists public.platform_interests (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  platform   text not null check (platform = any (public._platforms())),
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

-- Remplace les réponses du compte connecté. Au moins une ; « aucune » toujours seule.
create or replace function public.save_platforms(p_platforms text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active_user() then
    raise exception 'compte actif et règles acceptées nécessaires';
  end if;
  if coalesce(cardinality(p_platforms), 0) = 0 then
    raise exception 'au moins une réponse est nécessaire';
  end if;
  if not p_platforms <@ public._platforms() then
    raise exception 'plateforme inconnue';
  end if;
  if 'aucune' = any (p_platforms) and p_platforms <> array['aucune'] then
    raise exception '« aucune » exclut les autres réponses';
  end if;
  delete from public.platform_interests
   where user_id = auth.uid() and platform <> all (p_platforms);
  insert into public.platform_interests (user_id, platform)
  select distinct auth.uid(), unnest(p_platforms)
  on conflict do nothing;
end $$;

-- Les neuf totaux, zéro compris. Réservé à l'admin ; aucun compte n'est nommé.
create or replace function public.admin_platform_totals()
returns table (platform text, total bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return query
    select p.name, count(i.user_id)
      from unnest(public._platforms()) with ordinality as p (name, position)
      left join public.platform_interests i on i.platform = p.name
     group by p.name, p.position
     order by p.position;
end $$;

-- me() de 0001, plus « survey_answered »
create or replace function public.me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'username', p.username, 'pill', p.pill, 'xp', p.xp, 'level', p.level,
    'title', (select title from public.levels where level = p.level),
    'next_level_xp', (select min(xp_min) from public.levels where xp_min > p.xp),
    'role', p.role, 'privileges', p.privileges, 'status', p.status,
    'policy_version', p.policy_version, 'policy_accepted_at', p.policy_accepted_at,
    'created_at', p.created_at,
    'survey_answered', exists (select 1 from public.platform_interests i where i.user_id = p.id))
  from public.profiles p where p.id = auth.uid();
$$;

revoke execute on function public._platforms() from public, anon, authenticated;
revoke execute on function public.save_platforms(text[]), public.admin_platform_totals(), public.me() from public, anon;
grant  execute on function public.save_platforms(text[]), public.admin_platform_totals(), public.me() to authenticated;
