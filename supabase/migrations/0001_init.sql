-- =====================================================================
--  WAPPπY (wappity) — schéma initial Supabase (Postgres)
--  Où l'exécuter : Supabase → SQL Editor → New query → coller → Run.
--  Ce fichier ne contient AUCUN secret et AUCUNE réponse d'énigme :
--  il peut vivre dans le dépôt public.
--
--  Principes :
--   * RLS (Row Level Security) activé partout : le navigateur ne voit
--     que ce que les règles autorisent, même si quelqu'un lit le code.
--   * Les mots de passe sont gérés par Supabase Auth (hachés) : ils ne
--     sont jamais lisibles, ni par l'admin, ni ici.
--   * Les actions sensibles passent par des fonctions RPC qui vérifient
--     les droits côté serveur (rôle admin, pilule, niveau).
--   * Les fonctions internes (préfixe _) ne sont pas appelables depuis
--     le navigateur.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 1. PROFILS (1 ligne par compte, créée automatiquement à l'inscription)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  username           text not null check (username ~ '^[A-Za-z0-9_.-]{3,24}$'),
  pill               text not null default 'none' check (pill in ('none','blue','red')),
  pill_chosen_at     timestamptz,
  xp                 integer not null default 0 check (xp >= 0),
  level              integer not null default 0 check (level >= 0),
  role               text not null default 'user' check (role in ('user','admin')),
  privileges         text[] not null default '{}',
  status             text not null default 'active' check (status in ('active','suspended')),
  policy_version     text,
  policy_accepted_at timestamptz,
  created_at         timestamptz not null default now(),
  last_seen_at       timestamptz
);
create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));

-- Paliers de niveau (modifiables par l'admin)
create table if not exists public.levels (
  level   integer primary key check (level >= 0),
  xp_min  integer not null unique check (xp_min >= 0),
  title   text not null,
  unlocks text
);

-- Journal d'activité (qui se connecte, quand, et ce qu'il fait)
create table if not exists public.activity_log (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users(id) on delete set null,
  event      text not null check (event in (
               'signup','login','logout','policy_accept','pill_blue','pill_red',
               'fragment_read','enigme_solved','enigme_failed','tool_open','admin_action')),
  detail     text check (detail is null or char_length(detail) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists activity_log_created_idx on public.activity_log (created_at desc);
create index if not exists activity_log_user_idx on public.activity_log (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- 2. CONTENU : sources, concepts, extraits et couches (WAKE_UP / Machine)
-- ---------------------------------------------------------------------
create table if not exists public.sources (
  id               text primary key check (id ~ '^[a-z0-9-]{3,64}$'),
  title            text not null,
  author           text,
  year             integer,
  world            text not null check (world in ('eveil','machine','labyrinthe')),
  kind             text not null check (kind in ('eveil','enigme','fiche')),
  nature           text not null default 'savoir'
                   check (nature in ('savoir','theorie','cours','symbolique')),
  rights           text not null check (rights in ('protege','domaine_public','licence_libre','perso')),
  legal_source_url text,          -- où se procurer l'œuvre légalement
  storage_path     text,          -- chemin du PDF dans le bucket PRIVÉ 'sources'
  notes            text,
  created_at       timestamptz not null default now()
);

create table if not exists public.concepts (
  id          text primary key check (id ~ '^[a-z0-9-]{2,64}$'),
  label       text not null,
  description text
);

create table if not exists public.fragments (
  id         text primary key check (id ~ '^[a-z0-9-]{3,80}$'),
  source_id  text not null references public.sources(id) on delete cascade,
  position   integer not null default 0,
  title      text not null,
  lens       text,                         -- angle de vue pour la superposition
  concepts   text[] not null default '{}', -- ids de concepts partagés entre sources
  published  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fragments_source_idx on public.fragments (source_id, position);
create index if not exists fragments_concepts_idx on public.fragments using gin (concepts);

-- Couches d'un extrait :
--   0 Surface (accroche)  1 Ce que dit la source  2 Décodage  3 Superposition
create table if not exists public.fragment_layers (
  fragment_id       text not null references public.fragments(id) on delete cascade,
  n                 smallint not null check (n between 0 and 3),
  pill_min          text not null default 'red' check (pill_min in ('blue','red')),
  level_min         integer not null default 0 check (level_min >= 0),
  unlock_after_days integer not null default 0 check (unlock_after_days >= 0),
  reveal            text not null default 'clic'
                    check (reveal in ('toujours','clic','survol','temps','avec_couche_1','superposition')),
  body              text,
  quote             text check (quote is null or char_length(quote) <= 400), -- citation COURTE
  quote_page        integer,
  verdict           text check (verdict in ('documente','non_prouve','faux','symbole','opinion')),
  refs              jsonb not null default '[]'::jsonb,  -- [{"titre":"…","url":"…"}]
  primary key (fragment_id, n),
  check (quote is null or quote_page is not null)
);

-- ---------------------------------------------------------------------
-- 3. LABYRINTHE : énigmes, secrets (réponses hachées), tentatives, progression
-- ---------------------------------------------------------------------
create table if not exists public.enigmes (
  id                text primary key check (id ~ '^[a-z0-9-]{3,80}$'),
  source_id         text references public.sources(id) on delete set null,
  world             text not null default 'labyrinthe' check (world in ('labyrinthe','machine','eveil')),
  validates_section text,
  title             text not null,
  statement         text not null,
  answer_kind       text not null default 'texte' check (answer_kind in ('texte','nombre','choix','code')),
  choices           jsonb,
  hints             jsonb not null default '[]'::jsonb,
  pill_min          text not null default 'blue' check (pill_min in ('blue','red')),
  level_min         integer not null default 0 check (level_min >= 0),
  requires          text[] not null default '{}',   -- énigmes à résoudre avant (les murs du labyrinthe)
  xp                integer not null default 25 check (xp between 0 and 1000),
  tested_at         date,                            -- date où la réponse a été vérifiée pour de vrai
  published         boolean not null default false,
  created_at        timestamptz not null default now()
);

create table if not exists public.enigme_secrets (
  enigme_id     text primary key references public.enigmes(id) on delete cascade,
  salt          text not null default encode(extensions.gen_random_bytes(16), 'hex'),
  answer_hashes text[] not null default '{}'
);

create table if not exists public.enigme_attempts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  enigme_id  text not null references public.enigmes(id) on delete cascade,
  success    boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists enigme_attempts_user_idx on public.enigme_attempts (user_id, created_at desc);

create table if not exists public.progress (
  user_id    uuid not null references auth.users(id) on delete cascade,
  item_type  text not null check (item_type in ('fragment','enigme','tool','daily')),
  item_id    text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);

-- ---------------------------------------------------------------------
-- 4. FONCTIONS D'AIDE (lisent le profil de l'utilisateur connecté)
-- ---------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin' and status = 'active');
$$;

-- Compte actif ET politique d'utilisation acceptée
create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and status = 'active' and policy_accepted_at is not null);
$$;

create or replace function public.my_pill() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select pill from public.profiles where id = auth.uid()), 'none');
$$;

create or replace function public.my_level() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select level from public.profiles where id = auth.uid()), 0);
$$;

create or replace function public.my_account_age_days() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select (now()::date - created_at::date) from public.profiles where id = auth.uid()), 0);
$$;

-- Une couche est-elle visible pour l'utilisateur connecté ?
create or replace function public.can_see_layer(p_pill_min text, p_level_min integer, p_days integer)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_active_user()
     and (p_pill_min = 'blue' or public.my_pill() = 'red')
     and public.my_level() >= p_level_min
     and public.my_account_age_days() >= p_days;
$$;

-- Normalisation d'une réponse : minuscules, sans espaces
create or replace function public._normalize_answer(p text) returns text
language sql immutable set search_path = public as $$
  select regexp_replace(lower(coalesce(p, '')), '\s+', '', 'g');
$$;

-- Journal interne
create or replace function public._log(p_user uuid, p_event text, p_detail text default null)
returns void language sql security definer set search_path = public as $$
  insert into public.activity_log (user_id, event, detail) values (p_user, p_event, left(p_detail, 200));
$$;

-- XP et passage de niveau (l'admin peut monter un niveau à la main : on ne redescend jamais)
create or replace function public._award_xp(p_user uuid, p_amount integer, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_xp    integer;
  v_level integer;
begin
  update public.profiles set xp = xp + greatest(p_amount, 0)
   where id = p_user returning xp into v_xp;
  select coalesce(max(level), 0) into v_level from public.levels where xp_min <= coalesce(v_xp, 0);
  update public.profiles set level = greatest(level, v_level) where id = p_user;
end $$;

-- Règle d'or du Décodage : pour une source "théorie", la couche 1 n'existe
-- jamais sans une couche 2 (verdict + sources) au moins aussi accessible.
create or replace function public._fragment_rule_ok(p_fragment text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  v_nature text;
  l1 public.fragment_layers%rowtype;
  l2 public.fragment_layers%rowtype;
begin
  select s.nature into v_nature
    from public.fragments f join public.sources s on s.id = f.source_id
   where f.id = p_fragment;
  if v_nature is distinct from 'theorie' then return true; end if;
  select * into l1 from public.fragment_layers where fragment_id = p_fragment and n = 1;
  if not found then return true; end if;           -- pas de couche 1 : rien à décoder
  select * into l2 from public.fragment_layers where fragment_id = p_fragment and n = 2;
  if not found then return false; end if;
  return l2.verdict is not null
     and jsonb_array_length(l2.refs) > 0
     and l2.level_min <= l1.level_min
     and l2.unlock_after_days <= l1.unlock_after_days
     and (l2.pill_min = 'blue' or l1.pill_min = 'red');
end $$;

-- ---------------------------------------------------------------------
-- 5. TRIGGERS
-- ---------------------------------------------------------------------
-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_username text := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
  v_policy   text := nullif(trim(new.raw_user_meta_data ->> 'policy_version'), '');
begin
  if v_username is null or v_username !~ '^[A-Za-z0-9_.-]{3,24}$' then
    v_username := 'user_' || substr(md5(new.id::text), 1, 8);
  end if;
  if exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := left(v_username, 19) || '_' || substr(md5(new.id::text), 1, 4);
  end if;
  insert into public.profiles (id, username, policy_version, policy_accepted_at)
  values (new.id, v_username, v_policy, case when v_policy is not null then now() end);
  perform public._log(new.id, 'signup', null);
  if v_policy is not null then perform public._log(new.id, 'policy_accept', v_policy); end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Publication d'un extrait : vérifie la règle du Décodage
create or replace function public._check_fragment_publish() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.published and not public._fragment_rule_ok(new.id) then
    raise exception 'Extrait %: une source "théorie" exige une couche 2 (verdict + sources) aussi accessible que la couche 1', new.id;
  end if;
  return new;
end $$;

drop trigger if exists fragments_publish_check on public.fragments;
create trigger fragments_publish_check
  before insert or update on public.fragments
  for each row execute function public._check_fragment_publish();

-- Modification des couches d'un extrait déjà publié : même règle
create or replace function public._check_layer_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_fragment  text := coalesce(new.fragment_id, old.fragment_id);
  v_published boolean;
begin
  select published into v_published from public.fragments where id = v_fragment;
  if coalesce(v_published, false) and not public._fragment_rule_ok(v_fragment) then
    raise exception 'Extrait %: modification refusée, la règle du Décodage ne serait plus respectée (dépublie d''abord)', v_fragment;
  end if;
  return null;
end $$;

drop trigger if exists fragment_layers_rule_check on public.fragment_layers;
create trigger fragment_layers_rule_check
  after insert or update or delete on public.fragment_layers
  for each row execute function public._check_layer_change();

-- ---------------------------------------------------------------------
-- 6. RLS : qui peut lire / écrire quoi
-- ---------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.levels          enable row level security;
alter table public.activity_log    enable row level security;
alter table public.sources         enable row level security;
alter table public.concepts        enable row level security;
alter table public.fragments       enable row level security;
alter table public.fragment_layers enable row level security;
alter table public.enigmes         enable row level security;
alter table public.enigme_secrets  enable row level security;
alter table public.enigme_attempts enable row level security;
alter table public.progress        enable row level security;

-- profils : chacun voit le sien, l'admin voit tout ; on ne peut modifier
-- que son pseudo (droit de colonne plus bas). Niveau, XP, rôle : via RPC.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists levels_select on public.levels;
create policy levels_select on public.levels for select to authenticated using (true);
drop policy if exists levels_admin on public.levels;
create policy levels_admin on public.levels for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists activity_select on public.activity_log;
create policy activity_select on public.activity_log for select to authenticated
  using (public.is_admin() or user_id = auth.uid());

-- sources / concepts : lecture par les comptes actifs, écriture admin
drop policy if exists sources_select on public.sources;
create policy sources_select on public.sources for select to authenticated
  using (public.is_active_user() or public.is_admin());
drop policy if exists sources_admin on public.sources;
create policy sources_admin on public.sources for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists concepts_select on public.concepts;
create policy concepts_select on public.concepts for select to authenticated
  using (public.is_active_user() or public.is_admin());
drop policy if exists concepts_admin on public.concepts;
create policy concepts_admin on public.concepts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- extraits : publiés seulement (sauf admin)
drop policy if exists fragments_select on public.fragments;
create policy fragments_select on public.fragments for select to authenticated
  using (public.is_admin() or (published and public.is_active_user()));
drop policy if exists fragments_admin on public.fragments;
create policy fragments_admin on public.fragments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- couches : filtrées par pilule, niveau et ancienneté — c'est ICI que la
-- pilule bleue ne voit que la surface.
drop policy if exists layers_select on public.fragment_layers;
create policy layers_select on public.fragment_layers for select to authenticated
  using (
    public.is_admin()
    or (exists (select 1 from public.fragments f where f.id = fragment_id and f.published)
        and public.can_see_layer(pill_min, level_min, unlock_after_days))
  );
drop policy if exists layers_admin on public.fragment_layers;
create policy layers_admin on public.fragment_layers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- énigmes : énoncés visibles selon pilule/niveau ; réponses JAMAIS lisibles
drop policy if exists enigmes_select on public.enigmes;
create policy enigmes_select on public.enigmes for select to authenticated
  using (public.is_admin() or (published and public.can_see_layer(pill_min, level_min, 0)));
drop policy if exists enigmes_admin on public.enigmes;
create policy enigmes_admin on public.enigmes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- enigme_secrets : aucune politique de lecture → personne ne lit les hachés
-- depuis le navigateur (pas même l'admin) ; écriture via RPC admin.

drop policy if exists attempts_select on public.enigme_attempts;
create policy attempts_select on public.enigme_attempts for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists progress_select on public.progress;
create policy progress_select on public.progress for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Vue "fil d'activité" pour l'admin (respecte le RLS de l'appelant)
create or replace view public.activity_feed with (security_invoker = on) as
  select a.id, a.user_id, p.username, a.event, a.detail, a.created_at
    from public.activity_log a
    left join public.profiles p on p.id = a.user_id;

-- ---------------------------------------------------------------------
-- 7. RPC UTILISATEUR (appelées depuis le site avec supabase.rpc(...))
-- ---------------------------------------------------------------------
-- Pseudo disponible ? (utilisable avant inscription)
create or replace function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_username ~ '^[A-Za-z0-9_.-]{3,24}$'
     and not exists (select 1 from public.profiles where lower(username) = lower(p_username));
$$;

-- Mon profil + mon titre + prochain palier
create or replace function public.me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'username', p.username, 'pill', p.pill, 'xp', p.xp, 'level', p.level,
    'title', (select title from public.levels where level = p.level),
    'next_level_xp', (select min(xp_min) from public.levels where xp_min > p.xp),
    'role', p.role, 'privileges', p.privileges, 'status', p.status,
    'policy_version', p.policy_version, 'policy_accepted_at', p.policy_accepted_at,
    'created_at', p.created_at)
  from public.profiles p where p.id = auth.uid();
$$;

-- Accepter la politique d'utilisation (si pas fait à l'inscription, ou nouvelle version)
create or replace function public.accept_policy(p_version text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if coalesce(trim(p_version), '') = '' then raise exception 'version manquante'; end if;
  update public.profiles set policy_version = p_version, policy_accepted_at = now() where id = auth.uid();
  perform public._log(auth.uid(), 'policy_accept', p_version);
end $$;

-- Pilule : bleue → rouge possible, rouge → bleue impossible (comme dans Matrix)
create or replace function public.choose_pill(p_pill text) returns text
language plpgsql security definer set search_path = public as $$
declare v_current text;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_pill not in ('blue', 'red') then raise exception 'pilule inconnue'; end if;
  select pill into v_current from public.profiles where id = auth.uid() for update;
  if v_current = 'red' and p_pill = 'blue' then
    raise exception 'Pas de retour en arrière : la pilule rouge est définitive.';
  end if;
  if v_current = p_pill then return v_current; end if;
  update public.profiles set pill = p_pill, pill_chosen_at = now() where id = auth.uid();
  perform public._log(auth.uid(), 'pill_' || p_pill, null);
  return p_pill;
end $$;

-- Journal côté client (seulement certains événements) + XP quotidien et outils
create or replace function public.log_event(p_event text, p_detail text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_today text := to_char((now() at time zone 'Europe/Zurich')::date, 'YYYY-MM-DD');
  v_rows  integer;
begin
  if v_uid is null then raise exception 'non connecté'; end if;
  if p_event not in ('login', 'logout', 'tool_open') then raise exception 'événement non autorisé'; end if;
  -- anti-spam : 30 événements par minute max
  if (select count(*) from public.activity_log
       where user_id = v_uid and created_at > now() - interval '1 minute') >= 30 then
    return;
  end if;
  perform public._log(v_uid, p_event, p_detail);
  update public.profiles set last_seen_at = now() where id = v_uid;
  if p_event = 'login' then              -- +10 XP une fois par jour
    insert into public.progress (user_id, item_type, item_id) values (v_uid, 'daily', v_today)
      on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then perform public._award_xp(v_uid, 10, 'daily'); end if;
  elsif p_event = 'tool_open' and p_detail ~ '^[a-z0-9-]{2,40}$' then  -- +2 XP la 1re fois par outil
    insert into public.progress (user_id, item_type, item_id) values (v_uid, 'tool', p_detail)
      on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then perform public._award_xp(v_uid, 2, 'tool'); end if;
  end if;
end $$;

-- Extrait lu : +5 XP la première fois
create or replace function public.mark_fragment_read(p_fragment text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_rows integer;
begin
  if v_uid is null or not public.is_active_user() then raise exception 'accès refusé'; end if;
  if not exists (select 1 from public.fragments where id = p_fragment and published) then
    raise exception 'extrait introuvable';
  end if;
  insert into public.progress (user_id, item_type, item_id) values (v_uid, 'fragment', p_fragment)
    on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    perform public._award_xp(v_uid, 5, 'fragment');
    perform public._log(v_uid, 'fragment_read', p_fragment);
  end if;
end $$;

-- Répondre à une énigme : vérification côté serveur, limite de tentatives
create or replace function public.submit_answer(p_enigme text, p_answer text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  e         public.enigmes%rowtype;
  s         public.enigme_secrets%rowtype;
  v_hash    text;
  v_ok      boolean;
  v_already boolean;
  v_missing integer;
begin
  if v_uid is null or not public.is_active_user() then raise exception 'accès refusé'; end if;
  select * into e from public.enigmes where id = p_enigme and published;
  if not found or not public.can_see_layer(e.pill_min, e.level_min, 0) then
    raise exception 'énigme introuvable';
  end if;
  select count(*) into v_missing from unnest(e.requires) r(req)
   where not exists (select 1 from public.progress
                      where user_id = v_uid and item_type = 'enigme' and item_id = r.req);
  if v_missing > 0 then raise exception 'Ce passage du labyrinthe est encore fermé.'; end if;
  if (select count(*) from public.enigme_attempts
       where user_id = v_uid and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'Trop de tentatives. Réessaie dans une minute.';
  end if;
  select * into s from public.enigme_secrets where enigme_id = p_enigme;
  if not found or coalesce(array_length(s.answer_hashes, 1), 0) = 0 then
    raise exception 'Cette énigme n''a pas encore de réponse enregistrée.';
  end if;
  v_hash := encode(extensions.digest(s.salt || public._normalize_answer(p_answer), 'sha256'), 'hex');
  v_ok := v_hash = any (s.answer_hashes);
  insert into public.enigme_attempts (user_id, enigme_id, success) values (v_uid, p_enigme, v_ok);
  v_already := exists (select 1 from public.progress
                        where user_id = v_uid and item_type = 'enigme' and item_id = p_enigme);
  if v_ok and not v_already then
    insert into public.progress (user_id, item_type, item_id) values (v_uid, 'enigme', p_enigme);
    perform public._award_xp(v_uid, e.xp, 'enigme');
    perform public._log(v_uid, 'enigme_solved', p_enigme);
  elsif not v_ok then
    perform public._log(v_uid, 'enigme_failed', p_enigme);
  end if;
  return jsonb_build_object('correct', v_ok, 'already_solved', v_already,
                            'xp_awarded', case when v_ok and not v_already then e.xp else 0 end,
                            'me', public.me());
end $$;

-- ---------------------------------------------------------------------
-- 8. RPC ADMIN (refusées à tout compte non admin)
-- ---------------------------------------------------------------------
create or replace function public._require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'réservé à l''admin'; end if;
end $$;

-- Liste des utilisateurs (avec email et dernière connexion, lus dans auth.users)
create or replace function public.admin_list_users()
returns table (id uuid, username text, email text, pill text, xp integer, level integer,
               role text, privileges text[], status text, created_at timestamptz,
               last_sign_in_at timestamptz, last_seen_at timestamptz,
               policy_version text, policy_accepted_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return query
    select p.id, p.username, u.email::text, p.pill, p.xp, p.level, p.role, p.privileges,
           p.status, p.created_at, u.last_sign_in_at, p.last_seen_at,
           p.policy_version, p.policy_accepted_at
      from public.profiles p join auth.users u on u.id = p.id
     order by p.created_at desc;
end $$;

-- Modifier un utilisateur (null = ne pas toucher)
create or replace function public.admin_update_user(
  p_id uuid, p_level integer default null, p_role text default null,
  p_privileges text[] default null, p_status text default null, p_pill text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if p_role is not null and p_role not in ('user', 'admin') then raise exception 'rôle inconnu'; end if;
  if p_status is not null and p_status not in ('active', 'suspended') then raise exception 'statut inconnu'; end if;
  if p_pill is not null and p_pill not in ('none', 'blue', 'red') then raise exception 'pilule inconnue'; end if;
  if (p_role = 'user' or p_status = 'suspended')
     and exists (select 1 from public.profiles where id = p_id and role = 'admin')
     and (select count(*) from public.profiles where role = 'admin' and status = 'active') <= 1 then
    raise exception 'Impossible : ce serait le dernier admin actif.';
  end if;
  update public.profiles set
    level      = coalesce(p_level, level),
    role       = coalesce(p_role, role),
    privileges = coalesce(p_privileges, privileges),
    status     = coalesce(p_status, status),
    pill       = coalesce(p_pill, pill)
  where id = p_id;
  if not found then raise exception 'utilisateur introuvable'; end if;
  perform public._log(auth.uid(), 'admin_action', 'update_user ' || p_id::text);
end $$;

-- Enregistrer les réponses acceptées d'une énigme (stockées hachées + salées)
create or replace function public.admin_set_enigme_answers(p_enigme text, p_answers text[]) returns integer
language plpgsql security definer set search_path = public as $$
declare v_salt text;
begin
  perform public._require_admin();
  if not exists (select 1 from public.enigmes where id = p_enigme) then raise exception 'énigme introuvable'; end if;
  if coalesce(array_length(p_answers, 1), 0) = 0 then raise exception 'au moins une réponse'; end if;
  v_salt := encode(extensions.gen_random_bytes(16), 'hex');
  insert into public.enigme_secrets (enigme_id, salt, answer_hashes)
  values (p_enigme, v_salt,
          (select array_agg(encode(extensions.digest(v_salt || public._normalize_answer(a), 'sha256'), 'hex'))
             from unnest(p_answers) as t(a)))
  on conflict (enigme_id) do update
    set salt = excluded.salt, answer_hashes = excluded.answer_hashes;
  perform public._log(auth.uid(), 'admin_action', 'set_answers ' || p_enigme);
  return array_length(p_answers, 1);
end $$;

-- Savoir si une énigme a une réponse (sans la révéler)
create or replace function public.admin_enigme_status()
returns table (enigme_id text, has_answer boolean, answers integer)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return query
    select e.id, coalesce(array_length(s.answer_hashes, 1), 0) > 0,
           coalesce(array_length(s.answer_hashes, 1), 0)
      from public.enigmes e left join public.enigme_secrets s on s.enigme_id = e.id
     order by e.id;
end $$;

-- ---------------------------------------------------------------------
-- 9. DROITS (le navigateur n'a que ce qui est listé ici)
-- ---------------------------------------------------------------------
revoke all on public.profiles, public.levels, public.activity_log, public.sources,
              public.concepts, public.fragments, public.fragment_layers, public.enigmes,
              public.enigme_secrets, public.enigme_attempts, public.progress,
              public.activity_feed
  from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (username) on public.profiles to authenticated;
grant select on public.levels, public.activity_log, public.activity_feed,
                public.sources, public.concepts, public.fragments, public.fragment_layers,
                public.enigmes, public.enigme_attempts, public.progress
  to authenticated;
grant insert, update, delete on public.levels, public.sources, public.concepts,
                                public.fragments, public.fragment_layers, public.enigmes
  to authenticated;   -- le RLS ne laisse passer que l'admin

-- Fonctions internes : personne d'autre que le serveur
revoke execute on function public._normalize_answer(text)           from public, anon, authenticated;
revoke execute on function public._log(uuid, text, text)            from public, anon, authenticated;
revoke execute on function public._award_xp(uuid, integer, text)    from public, anon, authenticated;
revoke execute on function public._fragment_rule_ok(text)           from public, anon, authenticated;
revoke execute on function public._require_admin()                  from public, anon, authenticated;
revoke execute on function public.handle_new_user()                 from public, anon, authenticated;
revoke execute on function public._check_fragment_publish()         from public, anon, authenticated;
revoke execute on function public._check_layer_change()             from public, anon, authenticated;

-- Fonctions publiques
revoke execute on function public.username_available(text) from public;
grant  execute on function public.username_available(text) to anon, authenticated;

revoke execute on function public.is_admin(), public.is_active_user(), public.my_pill(),
                           public.my_level(), public.my_account_age_days(),
                           public.can_see_layer(text, integer, integer), public.me(),
                           public.accept_policy(text), public.choose_pill(text),
                           public.log_event(text, text), public.mark_fragment_read(text),
                           public.submit_answer(text, text), public.admin_list_users(),
                           public.admin_update_user(uuid, integer, text, text[], text, text),
                           public.admin_set_enigme_answers(text, text[]),
                           public.admin_enigme_status()
  from public, anon;
grant execute on function public.is_admin(), public.is_active_user(), public.my_pill(),
                          public.my_level(), public.my_account_age_days(),
                          public.can_see_layer(text, integer, integer), public.me(),
                          public.accept_policy(text), public.choose_pill(text),
                          public.log_event(text, text), public.mark_fragment_read(text),
                          public.submit_answer(text, text), public.admin_list_users(),
                          public.admin_update_user(uuid, integer, text, text[], text, text),
                          public.admin_set_enigme_answers(text, text[]),
                          public.admin_enigme_status()
  to authenticated;

-- ---------------------------------------------------------------------
-- 10. STOCKAGE PRIVÉ DES PDF (bucket 'sources', admin seulement)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('sources', 'sources', false)
on conflict (id) do nothing;

drop policy if exists "wappity sources admin" on storage.objects;
create policy "wappity sources admin" on storage.objects for all to authenticated
  using (bucket_id = 'sources' and public.is_admin())
  with check (bucket_id = 'sources' and public.is_admin());

-- ---------------------------------------------------------------------
-- 11. TEMPS RÉEL : le journal remonte en direct dans l'admin
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.activity_log;
    exception when duplicate_object then null;
    end;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 12. PALIERS PAR DÉFAUT
-- ---------------------------------------------------------------------
insert into public.levels (level, xp_min, title, unlocks) values
  (0,    0, 'Dormeur',               'Surface de WAKE_UP, outils de base de La Machine'),
  (1,   50, 'Éveillé',               'Couches « Ce que dit la source »'),
  (2,  150, 'Chercheur',             'Premiers passages du Labyrinthe'),
  (3,  350, 'Initié',                'Couches profondes, labo mobile'),
  (4,  700, 'Décodeur',              'Superpositions entre sources'),
  (5, 1200, 'Alchimiste du Système', 'Tout le labyrinthe')
on conflict (level) do nothing;
