-- =====================================================================
--  WAPPπY (wappity) — la base garde la date où un membre confirme avoir 18 ans ou plus
--  Où l'exécuter : après 0009_mentions_pseudos.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : rien n'est effacé.
--  Ensuite, ne relance JAMAIS une migration plus ancienne (0001 à 0009).
--
--  Seule la date de la confirmation est gardée : ni âge, ni date de naissance.
--  C'est une déclaration du membre, pas une vérification de son âge.
--  Membres déjà inscrits : la date reste vide, et le site leur demande de confirmer une fois.
-- =====================================================================
begin;

-- Le navigateur ne peut pas écrire cette colonne : seul le pseudo est modifiable (droits de 0001).
alter table public.profiles add column if not exists adult_confirmed_at timestamptz;

-- Confirmer ses 18 ans. Une seconde fois ne change rien : la première date est gardée.
create or replace function public.confirm_adult() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  update public.profiles set adult_confirmed_at = now() where id = auth.uid() and adult_confirmed_at is null;
end $$;
revoke execute on function public.confirm_adult() from public, anon;
grant  execute on function public.confirm_adult() to authenticated;

-- Inscription : comme en 0007, avec la case « J'ai 18 ans ou plus » en plus.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_username text := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
  v_policy   text := nullif(trim(new.raw_user_meta_data ->> 'policy_version'), '');
begin
  if v_username is null or v_username !~ '^[A-Za-z0-9_.-]{3,24}$' or public._is_reserved_username(v_username) then
    v_username := 'user_' || substr(md5(new.id::text), 1, 8);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(lower(v_username), 7));
  if public._username_held(v_username, null)
     or exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := left(v_username, 19) || '_' || substr(md5(new.id::text), 1, 4);
  end if;
  -- Une ancienne version des règles ne compte pas : elles seront demandées à l'entrée.
  if v_policy is distinct from public._policy_version() then v_policy := null; end if;
  insert into public.profiles (id, username, policy_version, policy_accepted_at, adult_confirmed_at)
  values (new.id, v_username, v_policy, case when v_policy is not null then now() end,
          case when new.raw_user_meta_data -> 'adult' = 'true'::jsonb then now() end);
  perform public._log(new.id, 'signup', null);
  if v_policy is not null then perform public._log(new.id, 'policy_accept', v_policy); end if;
  return new;
end $$;

-- me() : comme en 0007, avec adult_confirmed en plus (vrai ou faux, pour que le site sache s'il doit demander).
create or replace function public.me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'username', p.username, 'pill', p.pill, 'xp', p.xp, 'level', p.level,
    'title', (select title from public.levels where level = p.level),
    'next_level_xp', (select min(xp_min) from public.levels where xp_min > p.xp),
    'role', p.role, 'privileges', p.privileges, 'status', p.status,
    'policy_version', p.policy_version, 'policy_accepted_at', p.policy_accepted_at,
    'adult_confirmed', p.adult_confirmed_at is not null,
    'created_at', p.created_at,
    'survey_answered', exists (select 1 from public.platform_interests i where i.user_id = p.id),
    'character', (select jsonb_build_object('id', c.id, 'name', c.name, 'avatar', c.avatar)
                    from public.pirate_profiles c where c.id = p.pirate_profile),
    'bio', p.bio, 'about', p.about, 'listed', p.listed,
    'verified', public._is_verified(p.id),
    'has_image', exists (select 1 from storage.objects o
                          where o.bucket_id = 'avatars' and o.name = p.id::text || '/avatar.webp'),
    'username_next_change', case when p.username_changed_at > now() - interval '30 days'
                                 then p.username_changed_at + interval '30 days' end)
  from public.profiles p where p.id = auth.uid();
$$;

commit;
