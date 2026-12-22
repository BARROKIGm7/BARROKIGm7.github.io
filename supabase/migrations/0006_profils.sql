-- =====================================================================
--  WAPPπY (wappity) — profils de pirate et « Ma page » (étape 3d)
--  Où l'exécuter : après 0005_sondage.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : rien n'est effacé.
--
--  - pirate_profiles : les personnages à choisir, avec le niveau requis ;
--  - profiles : personnage, bio, « À propos », apparaître ou non dans Pirates ;
--  - le navigateur ne peut écrire aucune de ces colonnes directement : tout passe
--    par save_my_profile() et choose_pirate_profile(), qui vérifient ;
--  - badge « Vérifié » : calculé à chaque lecture, enregistré nulle part, donc
--    impossible à écrire ;
--  - bucket PRIVÉ « avatars » : une image WebP par membre, dans son dossier.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Les personnages (dessins originaux, dans assets/pirates/)
-- ---------------------------------------------------------------------
create table if not exists public.pirate_profiles (
  id        text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name      text not null check (char_length(name) between 2 and 40),
  tagline   text not null default '' check (char_length(tagline) <= 120),
  avatar    text not null check (avatar ~ '^/assets/pirates/[a-z0-9-]+\.svg$'),
  level_min integer not null default 0 check (level_min >= 0),
  position  integer not null default 0
);

insert into public.pirate_profiles (id, name, tagline, avatar, level_min, position) values
 ('vigie',        'La Vigie',            'Voit venir ce que les autres ratent.',      '/assets/pirates/vigie.svg',        0, 1),
 ('decodeur',     'Le Décodeur',         'Lit derrière les signes.',                  '/assets/pirates/decodeur.svg',     0, 2),
 ('corsaire',     'La Corsaire',         'Prend le large, mais respecte les règles.', '/assets/pirates/corsaire.svg',     0, 3),
 ('alchimiste',   'L''Alchimiste',       'Change le doute en savoir.',                '/assets/pirates/alchimiste.svg',   1, 4),
 ('cartographe',  'Le Cartographe',      'Dessine ce que personne n''a relié.',       '/assets/pirates/cartographe.svg',  3, 5),
 ('capitaine',    'Capitaine du Néant',  'A traversé la galaxie, et en est revenu.',  '/assets/pirates/capitaine.svg',    5, 6)
on conflict (id) do nothing;

alter table public.pirate_profiles enable row level security;
revoke all on public.pirate_profiles from anon, authenticated;
grant select on public.pirate_profiles to authenticated;
drop policy if exists pirate_profiles_select on public.pirate_profiles;
create policy pirate_profiles_select on public.pirate_profiles
  for select to authenticated using (public.is_active_user());

-- ---------------------------------------------------------------------
-- 2. Le profil du membre
-- ---------------------------------------------------------------------
-- Texte simple : pas de caractère de contrôle (sauf le retour à la ligne si permis), ni de
-- caractère invisible qui inverse le sens d'écriture. Le site l'affiche toujours comme du texte.
create or replace function public._is_plain_text(p text, p_lines boolean) returns boolean
language sql immutable set search_path = public as $$
  select case when p_lines then replace(p, E'\n', '') else p end
         !~ '[\u0001-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]';
$$;

alter table public.profiles add column if not exists pirate_profile text references public.pirate_profiles (id);
alter table public.profiles add column if not exists bio   text not null default '';
alter table public.profiles add column if not exists about text not null default '';
alter table public.profiles add column if not exists listed boolean not null default false;  -- apparaître dans Pirates

alter table public.profiles drop constraint if exists profiles_bio_check;
alter table public.profiles add  constraint profiles_bio_check
  check (char_length(bio) <= 160 and public._is_plain_text(bio, false));
alter table public.profiles drop constraint if exists profiles_about_check;
alter table public.profiles add  constraint profiles_about_check
  check (char_length(about) <= 1000 and public._is_plain_text(about, true));

-- Le journal accepte un événement de plus : le choix du personnage
alter table public.activity_log drop constraint if exists activity_log_event_check;
alter table public.activity_log add  constraint activity_log_event_check check (event in (
  'signup','login','logout','policy_accept','pill_blue','pill_red',
  'fragment_read','enigme_solved','enigme_failed','tool_open','admin_action','pirate_profile'));

-- ---------------------------------------------------------------------
-- 3. Choisir son personnage : le niveau est vérifié ici, pas dans le bouton
-- ---------------------------------------------------------------------
create or replace function public.choose_pirate_profile(p_profile text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_level   integer;
  v_current text;
  v_min     integer;
begin
  if not public.is_active_user() then
    raise exception 'compte actif et règles acceptées nécessaires';
  end if;
  select level, pirate_profile into v_level, v_current
    from public.profiles where id = auth.uid() for update;
  select level_min into v_min from public.pirate_profiles where id = p_profile;
  if v_min is null then raise exception 'Personnage inconnu.'; end if;
  if v_current = p_profile then return; end if;
  if v_level < v_min then
    raise exception 'Ce personnage se débloque au niveau %.', v_min;
  end if;
  update public.profiles set pirate_profile = p_profile where id = auth.uid();
  perform public._log(auth.uid(), 'pirate_profile', p_profile);
end $$;

-- Enregistrer « Ma page » en une fois : tout passe, ou rien ne change.
-- p_character vide : on garde le personnage actuel.
create or replace function public.save_my_profile(
  p_username text, p_character text, p_bio text, p_about text, p_listed boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active_user() then
    raise exception 'compte actif et règles acceptées nécessaires';
  end if;
  if p_character is not null then perform public.choose_pirate_profile(p_character); end if;
  update public.profiles
     set username = p_username,
         bio      = btrim(coalesce(p_bio, '')),
         about    = btrim(replace(coalesce(p_about, ''), E'\r', ''), E' \n'),
         listed   = coalesce(p_listed, false)
   where id = auth.uid();
end $$;

-- ---------------------------------------------------------------------
-- 4. Badge « Vérifié » : compte actif, règles acceptées, et entrée confirmée par Discord.
--    Un email seul ne suffit pas tant que « Confirm email » est désactivé dans Supabase.
-- ---------------------------------------------------------------------
create or replace function public._is_verified(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
                   join auth.identities i on i.user_id = p.id and i.provider = 'discord'
                  where p.id = p_user and p.status = 'active' and p.policy_accepted_at is not null);
$$;

-- ---------------------------------------------------------------------
-- 5. Bucket privé « avatars » : <identifiant du compte>/avatar.webp, 256 Ko au plus
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 262144, array['image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Mon fichier : un seul nom possible, donc une seule image par compte.
create or replace function public.is_my_avatar(p_name text) returns boolean
language sql stable set search_path = public as $$
  select coalesce(p_name = auth.uid()::text || '/avatar.webp', false);
$$;

-- L'image d'un autre : seulement pour un compte actif, et si son propriétaire, actif lui aussi,
-- a choisi d'apparaître dans Pirates.
create or replace function public.can_see_avatar(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active_user() and exists (
    select 1 from public.profiles
     where p_name = id::text || '/avatar.webp' and listed and status = 'active');
$$;

drop policy if exists "wappity avatars select" on storage.objects;
create policy "wappity avatars select" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (public.is_my_avatar(name) or public.can_see_avatar(name)));
drop policy if exists "wappity avatars insert" on storage.objects;
create policy "wappity avatars insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and public.is_my_avatar(name) and public.is_active_user());
drop policy if exists "wappity avatars update" on storage.objects;
create policy "wappity avatars update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and public.is_my_avatar(name) and public.is_active_user())
  with check (bucket_id = 'avatars' and public.is_my_avatar(name) and public.is_active_user());
drop policy if exists "wappity avatars delete" on storage.objects;
create policy "wappity avatars delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and public.is_my_avatar(name));

-- ---------------------------------------------------------------------
-- 6. me() de 0005, plus le profil de pirate
-- ---------------------------------------------------------------------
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
                          where o.bucket_id = 'avatars' and o.name = p.id::text || '/avatar.webp'))
  from public.profiles p where p.id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- 7. Droits
-- ---------------------------------------------------------------------
revoke execute on function public._is_verified(uuid) from public, anon, authenticated;
-- Lue par la contrainte de profiles quand un membre change son pseudo : elle doit rester appelable.
revoke execute on function public._is_plain_text(text, boolean) from public, anon;
grant  execute on function public._is_plain_text(text, boolean) to authenticated;
revoke execute on function public.choose_pirate_profile(text),
  public.save_my_profile(text, text, text, text, boolean),
  public.is_my_avatar(text), public.can_see_avatar(text), public.me() from public, anon;
grant execute on function public.choose_pirate_profile(text),
  public.save_my_profile(text, text, text, text, boolean),
  public.is_my_avatar(text), public.can_see_avatar(text), public.me() to authenticated;
