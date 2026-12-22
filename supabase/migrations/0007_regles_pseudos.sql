-- =====================================================================
--  WAPPπY (wappity) — règles à réaccepter, photos JPEG et pseudos
--  Où l'exécuter : après 0006_profils.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : rien n'est effacé.
--  Ensuite, ne relance JAMAIS une migration plus ancienne (0001 à 0006) : elle remettrait
--  les anciennes versions de me(), handle_new_user(), save_my_profile()…
--
--  1. Règles : la version en vigueur est connue de la base. Tant qu'un membre ne l'a pas
--     acceptée, il n'est plus « actif » : tout le monde passe donc par la nouvelle version.
--  2. Photos : le bucket « avatars » accepte aussi le JPEG réencodé.
--  3. Pseudos : un changement tous les 30 jours au plus, et l'ancien reste réservé 30 jours.
--  4. Pseudos : mêmes règles partout (inscription, fin d'inscription, Ma page, console) :
--     format, unicité sans tenir compte des majuscules, noms réservés.
--  5. save_my_profile : un personnage vide ('') garde le personnage actuel.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Version des règles en vigueur (la même que POLICY_VERSION dans assets/js/config.js)
-- ---------------------------------------------------------------------
create or replace function public._policy_version() returns text
language sql immutable set search_path = public as $$ select '2026-12-22'::text $$;

-- Compte actif ET règles en vigueur acceptées
create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and status = 'active'
                   and policy_accepted_at is not null and policy_version = public._policy_version());
$$;

create or replace function public.accept_policy(p_version text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_version is distinct from public._policy_version() then
    raise exception 'Les règles ont changé. Recharge la page pour lire la version en vigueur.';
  end if;
  update public.profiles set policy_version = p_version, policy_accepted_at = now() where id = auth.uid();
  perform public._log(auth.uid(), 'policy_accept', p_version);
end $$;

-- ---------------------------------------------------------------------
-- 2. Photos : WebP, ou JPEG quand le navigateur ne sait pas créer du WebP (256 Ko au plus).
--    Le fichier garde un seul nom possible, <identifiant>/avatar.webp, quel que soit son format :
--    une seule image par compte, et les règles d'accès de 0006 s'appliquent telles quelles.
--    Le vrai format est celui enregistré par Supabase (image/webp ou image/jpeg).
-- ---------------------------------------------------------------------
update storage.buckets
   set public = false, file_size_limit = 262144, allowed_mime_types = array['image/webp', 'image/jpeg']
 where id = 'avatars';

-- ---------------------------------------------------------------------
-- 3 et 4. Pseudos
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists username_changed_at timestamptz;

-- Anciens pseudos encore réservés à leur ancien propriétaire. Aucun accès depuis le navigateur.
create table if not exists public.username_holds (
  username   text primary key check (username = lower(username)),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  held_until timestamptz not null
);
create index if not exists username_holds_user_idx on public.username_holds (user_id);
alter table public.username_holds enable row level security;
revoke all on public.username_holds from anon, authenticated;

-- Noms réservés : ceux qui feraient croire à un compte officiel. On compare sans majuscules, sans
-- séparateurs, et avec les chiffres qui imitent des lettres (4dm1n = admin).
create or replace function public._is_reserved_username(p text) returns boolean
language sql immutable set search_path = public as $$
  select translate(regexp_replace(lower(coalesce(p, '')), '[_.-]', '', 'g'), '013457', 'oieast')
         ~ '^((le|la|the|team|equipe)?(admin|administrat|moderat|modo|wappity|wapp(it|pi)|eykem|support|staff|officiel|official|webmaster|sysadmin|superadmin|securite|security)|(root|system|systeme|postgres|supabase|servicerole|null|undefined|anonymous|anonyme|moi|me)$)';
$$;

-- Pseudo encore réservé à un autre que p_user ?
create or replace function public._username_held(p_username text, p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.username_holds
                  where username = lower(p_username) and held_until > now() and user_id is distinct from p_user);
$$;

create or replace function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(p_username ~ '^[A-Za-z0-9_.-]{3,24}$', false)
     and (public.is_admin() or not public._is_reserved_username(p_username))
     and not public._username_held(p_username, auth.uid())
     and not exists (select 1 from public.profiles where lower(username) = lower(p_username));
$$;

-- Tout changement de pseudo passe ici, d'où qu'il vienne. (Le format est aussi vérifié par la
-- contrainte de la colonne, et l'unicité par l'index profiles_username_lower_idx, depuis 0001.)
create or replace function public._check_username_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_old  text := lower(old.username);
  v_new  text := lower(new.username);
  v_auto boolean := old.username = 'user_' || substr(md5(old.id::text), 1, 8);
begin
  if new.username is null or new.username !~ '^[A-Za-z0-9_.-]{3,24}$' then
    raise exception 'Pseudo invalide.' using errcode = 'check_violation';
  end if;
  -- Deux membres qui visent le même nom passent l'un après l'autre (toujours dans le même ordre).
  perform pg_advisory_xact_lock(hashtextextended(least(v_old, v_new), 7));
  perform pg_advisory_xact_lock(hashtextextended(greatest(v_old, v_new), 7));

  -- auth.uid() est vide dans le SQL Editor : Eykem peut y renommer un pseudo sans attendre.
  if auth.uid() is not null then
    if not v_auto and old.username_changed_at > now() - interval '30 days' then
      raise exception 'Tu pourras changer de pseudo à partir du %.',
        to_char(old.username_changed_at + interval '30 days', 'DD/MM/YYYY');
    end if;
    if public._is_reserved_username(new.username) and old.role <> 'admin' then
      raise exception 'Pseudo réservé.' using errcode = 'unique_violation';
    end if;
  end if;
  if public._username_held(new.username, new.id) then
    raise exception 'Pseudo réservé.' using errcode = 'unique_violation';
  end if;

  delete from public.username_holds where held_until <= now() or username = v_new;
  -- Le nom automatique (user_xxxxxxxx) n'est pas un choix : le remplacer ne compte pas.
  if v_auto then return new; end if;
  new.username_changed_at := now();
  if v_old <> v_new then
    insert into public.username_holds (username, user_id, held_until)
    values (v_old, old.id, now() + interval '30 days')
    on conflict (username) do update set user_id = excluded.user_id, held_until = excluded.held_until;
  end if;
  return new;
end $$;

drop trigger if exists check_username_change on public.profiles;
create trigger check_username_change before update of username on public.profiles
  for each row when (new.username is distinct from old.username)
  execute function public._check_username_change();

-- Inscription : mêmes règles. Un nom refusé ne bloque pas l'inscription, il est remplacé.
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
  insert into public.profiles (id, username, policy_version, policy_accepted_at)
  values (new.id, v_username, v_policy, case when v_policy is not null then now() end);
  perform public._log(new.id, 'signup', null);
  if v_policy is not null then perform public._log(new.id, 'policy_accept', v_policy); end if;
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 5. Enregistrer « Ma page » : comme en 0006, mais '' vaut « garder mon personnage »
-- ---------------------------------------------------------------------
create or replace function public.save_my_profile(
  p_username text, p_character text, p_bio text, p_about text, p_listed boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active_user() then
    raise exception 'compte actif et règles acceptées nécessaires';
  end if;
  if btrim(coalesce(p_character, '')) <> '' then perform public.choose_pirate_profile(p_character); end if;
  update public.profiles
     set username = p_username,
         bio      = btrim(coalesce(p_bio, '')),
         about    = btrim(replace(coalesce(p_about, ''), E'\r', ''), E' \n'),
         listed   = coalesce(p_listed, false)
   where id = auth.uid();
end $$;

-- ---------------------------------------------------------------------
-- 6. Badge « Vérifié » et me() : comme en 0006, avec la version des règles en vigueur et
--    la date du prochain changement de pseudo possible (vide : possible maintenant)
-- ---------------------------------------------------------------------
create or replace function public._is_verified(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
                   join auth.identities i on i.user_id = p.id and i.provider = 'discord'
                  where p.id = p_user and p.status = 'active'
                    and p.policy_accepted_at is not null and p.policy_version = public._policy_version());
$$;

create or replace function public.me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'username', p.username, 'pill', p.pill, 'xp', p.xp, 'level', p.level,
    'title', (select title from public.levels where level = p.level),
    'next_level_xp', (select min(xp_min) from public.levels where xp_min > p.xp),
    'role', p.role, 'privileges', p.privileges, 'status', p.status,
    'policy_version', p.policy_version, 'policy_accepted_at', p.policy_accepted_at,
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

-- ---------------------------------------------------------------------
-- 7. Droits (les fonctions déjà existantes gardent les leurs)
-- ---------------------------------------------------------------------
revoke execute on function public._policy_version(), public._is_reserved_username(text),
  public._username_held(text, uuid), public._check_username_change() from public, anon, authenticated;
