-- =====================================================================
--  WAPPπY (wappity) — Pirates : la liste, la page publique et la recherche (phase P1)
--  Où l'exécuter : après 0013_sessions.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : aucune table n'est créée, rien n'est effacé.
--
--  - seulement les membres actifs qui ont coché « Apparaître dans Pirates » ;
--  - seulement ce que les règles acceptées annoncent : photo, pseudo, badge, niveau, personnage, bio, « À propos ».
--    Jamais l'email, la pilule, l'XP, le rôle ni la dernière visite ;
--  - réservé aux membres connectés, actifs, qui ont accepté les règles ;
--  - une page cachée et une page qui n'existe pas donnent la même réponse.
-- =====================================================================
begin;

-- Recherche qui accepte les fautes de frappe : extension fournie par Postgres, présente chez Supabase.
create extension if not exists pg_trgm with schema extensions;

create or replace function public.list_pirates(p_search text default null, p_after text default null)
returns table (id uuid, username text, bio text, level integer, title text, avatar text, verified boolean, has_image boolean)
language plpgsql stable security definer set search_path = public, extensions as $$
declare v_search text := lower(btrim(coalesce(p_search, '')));
begin
  if not public.is_active_user() then raise exception 'compte actif et règles acceptées nécessaires'; end if;
  if char_length(v_search) > 40 then raise exception 'Recherche trop longue.'; end if;
  return query
    select p.id, p.username::text, p.bio, p.level, l.title::text, c.avatar, public._is_verified(p.id),
           exists (select 1 from storage.objects o where o.bucket_id = 'avatars' and o.name = p.id::text || '/avatar.webp')
      from public.profiles p
      left join public.levels l on l.level = p.level
      left join public.pirate_profiles c on c.id = p.pirate_profile
     where p.listed and p.status = 'active'
       and (v_search = '' or strpos(lower(p.username), v_search) > 0 or similarity(lower(p.username), v_search) >= 0.3)
       and (v_search <> '' or p_after is null or lower(p.username) > lower(p_after))
     order by case when v_search = '' then 0 when strpos(lower(p.username), v_search) = 1 then 0
                   when strpos(lower(p.username), v_search) > 0 then 1 else 2 end,
              case when v_search = '' then 0 else -similarity(lower(p.username), v_search) end,
              lower(p.username)
     limit case when v_search = '' then 30 else 8 end;
end $$;

create or replace function public.pirate_page(p_username text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_active_user() then raise exception 'compte actif et règles acceptées nécessaires'; end if;
  return (select jsonb_build_object(
      'id', p.id, 'username', p.username, 'bio', p.bio, 'about', p.about, 'level', p.level, 'title', l.title,
      'character', case when c.id is not null then jsonb_build_object('name', c.name, 'tagline', c.tagline, 'avatar', c.avatar) end,
      'verified', public._is_verified(p.id), 'mine', p.id = auth.uid(),
      'has_image', exists (select 1 from storage.objects o where o.bucket_id = 'avatars' and o.name = p.id::text || '/avatar.webp'))
    from public.profiles p
    left join public.levels l on l.level = p.level
    left join public.pirate_profiles c on c.id = p.pirate_profile
   where lower(p.username) = lower(btrim(p_username)) and p.listed and p.status = 'active');
end $$;

revoke execute on function public.list_pirates(text, text), public.pirate_page(text) from public, anon;
grant  execute on function public.list_pirates(text, text), public.pirate_page(text) to authenticated;

update public.settings set value = '"0014"', updated_at = now() where key = 'schema_version';

commit;
