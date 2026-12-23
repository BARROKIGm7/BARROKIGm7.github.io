-- =====================================================================
--  WAPPπY (wappity) — l'observatoire : la base de l'admin
--  Où l'exécuter : après 0011_outils_connus.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque. Ensuite, ne relance JAMAIS une migration plus ancienne (0001 à 0011).
--
--   1. Être admin = rôle « admin » + compte actif + double authentification (aal2 dans le jeton), code de moins de 12 h.
--   2. Chaque action de l'admin laisse une ligne au journal. Plus aucune écriture directe dans les contenus.
--   3. Suspension avec motif, montré au membre. Chacun lit son propre historique.
--   4. Usages d'outils : 90 jours, puis effacés ; il ne reste que des totaux par jour, sans nom.
--   5. Présence : qui est là, sur quelle page. Effacée après quelques minutes.
--   6. Échos, sources, signalements d'images, alertes, réglages : tables et fonctions des écrans.
--   7. Règles : version 2026-12-23. CHAQUE MEMBRE DEVRA LES ACCEPTER à sa prochaine visite.
--
--  Ce qui est effacé : les usages d'outils de plus de 90 jours (il n'y en a pas encore). Rien d'autre.
--  APRÈS l'avoir lancée, l'admin ne marche qu'avec un code à 6 chiffres : à activer dans admin.html.
-- =====================================================================
begin;

do $$ begin
  if to_regprocedure('public._tools()') is null then raise exception 'Lance d''abord 0011_outils_connus.sql.'; end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. QUI EST ADMIN : toutes les règles RLS et toutes les fonctions admin passent par ici
-- ---------------------------------------------------------------------
-- « amr » est écrit dans le jeton par Supabase Auth : il donne l'heure du dernier code à 6 chiffres accepté.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from jsonb_path_query(auth.jwt(), '$.amr[*] ? (@.method == "totp").timestamp') t(quand)
                  where t.quand #>> '{}' ~ '^\d{1,12}$' and to_timestamp((t.quand #>> '{}')::bigint) > now() - interval '12 hours')
     and exists (select 1 from public.profiles
                  where id = auth.uid() and role = 'admin' and status = 'active');
$$;
revoke execute on function public.is_admin() from public, anon;
grant  execute on function public.is_admin() to authenticated;

create or replace function public._require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé à l''admin, avec double authentification.'; end if;
end $$;
revoke execute on function public._require_admin() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. JOURNAL : à qui s'adresse une action de l'admin
-- ---------------------------------------------------------------------
alter table public.activity_log add column if not exists target_id uuid references auth.users (id) on delete set null;
create index if not exists activity_log_target_idx on public.activity_log (target_id, created_at desc) where target_id is not null;
create index if not exists activity_log_event_idx  on public.activity_log (event, created_at desc);

create or replace view public.activity_feed with (security_invoker = on) as
  select a.id, a.user_id, p.username, a.event, a.detail, a.created_at, a.target_id, t.username as target_name
    from public.activity_log a
    left join public.profiles p on p.id = a.user_id
    left join public.profiles t on t.id = a.target_id;
revoke all on public.activity_feed from anon, authenticated;
grant select on public.activity_feed to authenticated;

create or replace function public._log_admin(p_detail text, p_target uuid default null) returns void
language sql security definer set search_path = public as $$
  insert into public.activity_log (user_id, event, detail, target_id)
  values (auth.uid(), 'admin_action', left(p_detail, 200), p_target);
$$;
revoke execute on function public._log_admin(text, uuid) from public, anon, authenticated;

-- Mon historique : mes lignes, et ce que l'admin a fait sur mon compte (sans dire qui a signalé quoi).
create or replace function public.my_history(p_before timestamptz default null)
returns table (id bigint, event text, detail text, created_at timestamptz, by_admin boolean)
language sql stable security definer set search_path = public as $$
  select a.id, a.event, a.detail, a.created_at, a.user_id is distinct from auth.uid()
    from public.activity_log a
   where auth.uid() is not null and (a.user_id = auth.uid() or a.target_id = auth.uid())
     and (p_before is null or a.created_at < p_before)
   order by a.created_at desc, a.id desc limit 20;
$$;
revoke execute on function public.my_history(timestamptz) from public, anon;
grant  execute on function public.my_history(timestamptz) to authenticated;

-- ---------------------------------------------------------------------
-- 3. EFFACEMENT AUTOMATIQUE : 90 jours pour les usages d'outils, 12 mois pour le reste
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.settings (key, value) values ('root_terminal', 'true') on conflict (key) do nothing;
insert into public.settings (key, value) values ('schema_version', '"0012"')
  on conflict (key) do update set value = excluded.value, updated_at = now();

create table if not exists public.tool_daily (
  day   date not null,
  tool  text not null,
  total integer not null check (total > 0),
  primary key (day, tool)
);

create table if not exists public.alerts (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users (id) on delete cascade,
  tool       text not null check (char_length(tool) between 1 and 40),
  severity   text not null check (severity in ('critique', 'serieux', 'attention')),
  rule       text not null check (char_length(rule) between 1 and 120),
  detail     text check (char_length(detail) <= 200),
  created_at timestamptz not null default now(),
  closed_at  timestamptz
);
create index if not exists alerts_created_idx on public.alerts (created_at desc);

create or replace function public._purge_logs() returns integer
language plpgsql security definer set search_path = public as $$
declare v_total integer := 0; v_rows integer;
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
  insert into public.settings (key, value) values ('last_purge', jsonb_build_object('at', now(), 'rows', v_total))
    on conflict (key) do update set value = excluded.value, updated_at = now();
  return v_total;
end $$;
revoke execute on function public._purge_logs() from public, anon, authenticated;

-- À chaque connexion (déclencheur de 0003) : l'effacement marche même sans pg_cron.
create or replace function public._purge_old_logs() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public._purge_logs(); return null; end $$;
revoke execute on function public._purge_old_logs() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. SUSPENSION avec motif, et règles 2026-12-23
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists suspended_reason text;
alter table public.profiles add column if not exists suspended_at timestamptz;

create or replace function public._policy_version() returns text
language sql immutable set search_path = public as $$ select '2026-12-23'::text $$;
revoke execute on function public._policy_version() from public, anon, authenticated;

-- me() : comme en 0010, avec le motif d'une suspension, la version des règles en vigueur et l'interrupteur du terminal.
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
    || jsonb_build_object(
    'policy_current', public._policy_version(),
    'suspended_reason', case when p.status = 'suspended' then p.suspended_reason end,
    'root_terminal', coalesce((select value from public.settings where key = 'root_terminal'), 'true'::jsonb))
  from public.profiles p where p.id = auth.uid();
$$;
revoke execute on function public.me() from public, anon;
grant  execute on function public.me() to authenticated;

-- ---------------------------------------------------------------------
-- 5. PRÉSENCE : une ligne par membre connecté, écrite par la base pour auth.uid() (impossible à usurper)
-- ---------------------------------------------------------------------
create table if not exists public.presence (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  page    text not null,
  since   timestamptz not null default now(),
  seen_at timestamptz not null default now()
);

create or replace function public.ping(p_page text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active_user() then raise exception 'accès refusé'; end if;
  if p_page is null or p_page !~ '^/[a-z0-9/_-]{0,60}(\.html)?$' then raise exception 'page inconnue'; end if;
  delete from public.presence where seen_at < now() - interval '3 minutes';
  insert into public.presence (user_id, page) values (auth.uid(), p_page)
  on conflict (user_id) do update set page = excluded.page, seen_at = now();
end $$;
revoke execute on function public.ping(text) from public, anon;
grant  execute on function public.ping(text) to authenticated;

create or replace function public.admin_online()
returns table (id uuid, username text, avatar text, page text, since timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  delete from public.presence where seen_at < now() - interval '3 minutes';
  return query select p.id, p.username, c.avatar, r.page, r.since
    from public.presence r join public.profiles p on p.id = r.user_id
    left join public.pirate_profiles c on c.id = p.pirate_profile
   where p.status = 'active' order by r.since;
end $$;

-- ---------------------------------------------------------------------
-- 6. SIGNALEMENTS d'images de profil
-- ---------------------------------------------------------------------
create table if not exists public.image_reports (
  id          bigint generated always as identity primary key,
  member_id   uuid not null references public.profiles (id) on delete cascade,
  reporter_id uuid references public.profiles (id) on delete set null,
  reason      text not null check (char_length(reason) between 3 and 200),
  status      text not null default 'ouvert' check (status in ('ouvert', 'retire', 'classe')),
  created_at  timestamptz not null default now(),
  closed_at   timestamptz
);
create unique index if not exists image_reports_once on public.image_reports (member_id, reporter_id) where status = 'ouvert';

-- Pour les membres. Le bouton viendra avec la liste « Pirates » : aujourd'hui, personne ne voit l'image d'un autre.
create or replace function public.report_image(p_member uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_member is null or p_member = auth.uid() or not public.can_see_avatar(p_member::text || '/avatar.webp') then
    raise exception 'image introuvable';
  end if;
  if (select count(*) from public.image_reports where reporter_id = auth.uid() and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Trop de signalements aujourd''hui. Réessaie demain.';
  end if;
  insert into public.image_reports (member_id, reporter_id, reason) values (p_member, auth.uid(), btrim(p_reason))
  on conflict do nothing;
end $$;
revoke execute on function public.report_image(uuid, text) from public, anon;
grant  execute on function public.report_image(uuid, text) to authenticated;

create or replace function public.admin_reports()
returns table (id uuid, username text, reasons text[], total bigint, first_at timestamptz, has_image boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return query select p.id, p.username, array_agg(distinct r.reason), count(*), min(r.created_at),
         exists (select 1 from storage.objects o where o.bucket_id = 'avatars' and o.name = p.id::text || '/avatar.webp')
    from public.image_reports r join public.profiles p on p.id = r.member_id
   where r.status = 'ouvert' group by p.id, p.username order by count(*) desc, min(r.created_at);
end $$;

-- Un fichier se retire par l'API Storage, pas en SQL. La base note d'abord l'action ; la règle du bucket
-- n'accepte ensuite que ce fichier-là, pendant une heure. Un retrait sans trace est donc impossible.
create or replace function public._admin_did(p_detail text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() and exists (
    select 1 from public.activity_log
     where user_id = auth.uid() and event = 'admin_action' and detail = p_detail
       and created_at > now() - interval '1 hour');
$$;
revoke execute on function public._admin_did(text) from public, anon;
grant  execute on function public._admin_did(text) to authenticated;   -- appelée par les règles des buckets

create or replace function public.admin_remove_image(p_member uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_path text := p_member::text || '/avatar.webp';
begin
  perform public._require_admin();
  if not exists (select 1 from public.profiles where id = p_member) then raise exception 'Membre introuvable.'; end if;
  perform public._log_admin('image retirée : ' || v_path, p_member);
  update public.image_reports set status = 'retire', closed_at = now() where member_id = p_member and status = 'ouvert';
  return v_path;
end $$;

create or replace function public.admin_dismiss_reports(p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  update public.image_reports set status = 'classe', closed_at = now() where member_id = p_member and status = 'ouvert';
  if not found then raise exception 'Aucun signalement ouvert pour ce membre.'; end if;
  perform public._log_admin('signalement classé sans suite', p_member);
end $$;

drop policy if exists "wappity avatars admin select" on storage.objects;
create policy "wappity avatars admin select" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.is_admin());
drop policy if exists "wappity avatars admin delete" on storage.objects;
create policy "wappity avatars admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and public._admin_did('image retirée : ' || name));

-- ---------------------------------------------------------------------
-- 7. MEMBRES
-- ---------------------------------------------------------------------
drop function if exists public.admin_list_users();
drop function if exists public.admin_list_users(text, text);
create function public.admin_list_users(p_search text default null, p_status text default null)
returns table (id uuid, username text, email text, pill text, xp integer, level integer,
               role text, privileges text[], status text, created_at timestamptz,
               last_sign_in_at timestamptz, last_seen_at timestamptz,
               policy_version text, policy_accepted_at timestamptz,
               suspended_reason text, suspended_at timestamptz, avatar text, has_image boolean, verified boolean)
language plpgsql stable security definer set search_path = public as $$
declare v_search text := lower(btrim(coalesce(p_search, '')));
begin
  perform public._require_admin();
  return query
    select p.id, p.username, u.email::text, p.pill, p.xp, p.level, p.role, p.privileges,
           p.status, p.created_at, u.last_sign_in_at, p.last_seen_at,
           p.policy_version, p.policy_accepted_at, p.suspended_reason, p.suspended_at, c.avatar,
           exists (select 1 from storage.objects o where o.bucket_id = 'avatars' and o.name = p.id::text || '/avatar.webp'),
           public._is_verified(p.id)
      from public.profiles p join auth.users u on u.id = p.id
      left join public.pirate_profiles c on c.id = p.pirate_profile
     where (v_search = '' or strpos(lower(p.username), v_search) > 0 or strpos(lower(u.email::text), v_search) > 0)
       and (p_status is null or p.status = p_status or p.role = p_status)
     order by p.created_at desc limit 200;
end $$;

-- L'historique d'un membre. Le lire laisse une trace (une par heure et par membre), qu'il voit chez lui.
create or replace function public.admin_member_history(p_id uuid)
returns table (id bigint, event text, detail text, created_at timestamptz, by_admin boolean)
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if not exists (select 1 from public.profiles p where p.id = p_id) then raise exception 'Membre introuvable.'; end if;
  if not exists (select 1 from public.activity_log a where a.user_id = auth.uid() and a.target_id = p_id
                    and a.detail = 'historique consulté' and a.created_at > now() - interval '1 hour') then
    perform public._log_admin('historique consulté', p_id);
  end if;
  return query select a.id, a.event, a.detail, a.created_at, a.user_id is distinct from p_id
    from public.activity_log a where a.user_id = p_id or a.target_id = p_id
   order by a.created_at desc, a.id desc limit 50;
end $$;

create or replace function public._keep_one_admin(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('wappity_admins', 12));
  if exists (select 1 from public.profiles where id = p_id and role = 'admin' and status = 'active')
     and (select count(*) from public.profiles where role = 'admin' and status = 'active') <= 1 then
    raise exception 'Impossible : ce serait le dernier admin actif.';
  end if;
end $$;
revoke execute on function public._keep_one_admin(uuid) from public, anon, authenticated;

create or replace function public.admin_suspend(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v_reason text := btrim(coalesce(p_reason, ''));
begin
  perform public._require_admin();
  if char_length(v_reason) not between 5 and 180 then raise exception 'Écris un motif de 5 à 180 caractères.'; end if;
  if p_id = auth.uid() then raise exception 'Tu ne peux pas suspendre ton propre compte.'; end if;
  perform public._keep_one_admin(p_id);
  update public.profiles set status = 'suspended', suspended_reason = v_reason, suspended_at = now()
   where id = p_id and status = 'active';
  if not found then raise exception 'Membre introuvable ou déjà suspendu.'; end if;
  delete from public.presence where user_id = p_id;
  perform public._log_admin('suspension : ' || v_reason, p_id);
end $$;

create or replace function public.admin_restore(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  update public.profiles set status = 'active', suspended_reason = null, suspended_at = null
   where id = p_id and status = 'suspended';
  if not found then raise exception 'Membre introuvable ou déjà actif.'; end if;
  perform public._log_admin('réactivation', p_id);
end $$;

-- Le mot de passe d'un membre n'est jamais visible : l'admin peut seulement lui faire envoyer le lien habituel.
-- Note l'action et rend l'adresse ; l'envoi est fait par Supabase Auth.
create or replace function public.admin_reset_link(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  perform public._require_admin();
  select u.email::text into v_email from auth.users u join public.profiles p on p.id = u.id where u.id = p_id;
  if v_email is null then raise exception 'Membre introuvable, ou sans adresse email.'; end if;
  perform public._log_admin('lien de réinitialisation envoyé', p_id);
  return v_email;
end $$;

-- Comme en 0001 (null = ne pas toucher), avec le détail au journal. Le statut passe par les deux fonctions ci-dessus.
create or replace function public.admin_update_user(
  p_id uuid, p_level integer default null, p_role text default null,
  p_privileges text[] default null, p_status text default null, p_pill text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if p_status is not null then raise exception 'Utilise Suspendre ou Réactiver : un motif est obligatoire.'; end if;
  if p_role is not null and p_role not in ('user', 'admin') then raise exception 'rôle inconnu'; end if;
  if p_pill is not null and p_pill not in ('none', 'blue', 'red') then raise exception 'pilule inconnue'; end if;
  if p_level is not null and not exists (select 1 from public.levels where level = p_level) then raise exception 'Ce niveau n''existe pas.'; end if;
  if p_role = 'user' then perform public._keep_one_admin(p_id); end if;
  update public.profiles set
    level      = coalesce(p_level, level),
    role       = coalesce(p_role, role),
    privileges = coalesce(p_privileges, privileges),
    pill       = coalesce(p_pill, pill)
  where id = p_id;
  if not found then raise exception 'Membre introuvable.'; end if;
  perform public._log_admin('compte modifié : ' || concat_ws(', ', 'rôle ' || p_role, 'niveau ' || p_level,
    'pilule ' || p_pill, 'privilèges ' || array_to_string(p_privileges, '+')), p_id);
end $$;

-- ---------------------------------------------------------------------
-- 8. ÉCHOS
-- ---------------------------------------------------------------------
alter table public.echos add column if not exists decided_at timestamptz;

-- Une ligne refusée par la base (réponse d'énigme, théorie sans Décodage) ne bloque pas les autres.
create or replace function public.admin_review_echos(p_ids bigint[], p_statut text)
returns table (id bigint, erreur text)
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_done bigint[] := '{}';
begin
  perform public._require_admin();
  if p_statut is null or p_statut not in ('valide', 'refuse') then raise exception 'statut inconnu'; end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 200 then raise exception 'Choisis entre 1 et 200 échos.'; end if;
  foreach v_id in array p_ids loop
    id := v_id; erreur := null;
    begin
      update public.echos e set statut = p_statut, actif = (p_statut = 'valide'), decided_at = now() where e.id = v_id;
      if found then v_done := v_done || v_id; else erreur := 'Écho introuvable.'; end if;
    exception when raise_exception then erreur := sqlerrm;
    end;
    return next;
  end loop;
  if cardinality(v_done) > 0 then
    perform public._log_admin(cardinality(v_done) || ' écho(s) ' || case p_statut when 'valide' then 'validé(s)' else 'refusé(s)' end
                              || ' : n° ' || array_to_string(v_done, ', '));
  end if;
end $$;

-- Un texte modifié redevient une proposition : il reste à valider.
create or replace function public.admin_edit_echo(p_id bigint, p_texte text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if char_length(btrim(coalesce(p_texte, ''))) not between 2 and 90 then raise exception 'Écris entre 2 et 90 caractères.'; end if;
  update public.echos set texte = p_texte, statut = 'propose', decided_at = null where id = p_id;
  if not found then raise exception 'Écho introuvable.'; end if;
  perform public._log_admin('écho modifié : n° ' || p_id);
exception when unique_violation then raise exception 'Cette phrase existe déjà.';
end $$;

-- Éteindre ou rallumer un écho validé ; le montrer ou non aux visiteurs sans compte.
create or replace function public.admin_set_echo(p_id bigint, p_actif boolean, p_public boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if p_actif is null or p_public is null then raise exception 'choix manquant'; end if;
  update public.echos set actif = p_actif, public = p_public where id = p_id and statut = 'valide';
  if not found then raise exception 'Écho introuvable, ou pas encore validé.'; end if;
  perform public._log_admin('écho n° ' || p_id || ' : ' || case when p_actif then 'allumé' else 'éteint' end
                            || case when p_public then ', visible sans compte' else ', membres seulement' end);
end $$;

-- Nos propres mots seulement (partie « wappity »). Validé d'office : c'est l'admin qui l'écrit.
create or replace function public.admin_add_echo(p_texte text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  perform public._require_admin();
  if char_length(btrim(coalesce(p_texte, ''))) not between 2 and 90 then raise exception 'Écris entre 2 et 90 caractères.'; end if;
  insert into public.echos (texte, partie, statut, decided_at) values (p_texte, 'wappity', 'valide', now()) returning id into v_id;
  perform public._log_admin('écho ajouté : n° ' || v_id);
  return v_id;
exception when unique_violation then raise exception 'Cette phrase existe déjà.';
end $$;

-- ---------------------------------------------------------------------
-- 9. SOURCES : la fiche, puis le PDF dans le bucket privé
-- ---------------------------------------------------------------------
alter table public.sources add column if not exists etat text not null default 'depose';
alter table public.sources drop constraint if exists sources_etat_check;
alter table public.sources add  constraint sources_etat_check check (etat in ('depose', 'en_cours', 'a_valider', 'valide', 'refuse'));
update storage.buckets set public = false, file_size_limit = 52428800, allowed_mime_types = array['application/pdf'] where id = 'sources';

-- Les membres lisaient toute la fiche, notes et chemin du PDF compris : plus maintenant.
revoke select on public.sources from authenticated;
grant  select (id, title, author, year, world, kind, nature, rights, legal_source_url, created_at) on public.sources to authenticated;

create or replace function public.admin_list_sources()
returns table (id text, title text, author text, year integer, world text, kind text, nature text, rights text,
               legal_source_url text, notes text, etat text, created_at timestamptz, storage_path text, pdf_at timestamptz, pdf_size bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return query select s.id, s.title, s.author, s.year, s.world, s.kind, s.nature, s.rights, s.legal_source_url, s.notes,
         s.etat, s.created_at, s.storage_path, f.created_at, f.taille
    from public.sources s
    left join lateral (select o.created_at, (to_jsonb(o) -> 'metadata' ->> 'size')::bigint as taille
                         from storage.objects o where o.bucket_id = 'sources' and o.name = s.storage_path limit 1) f on true
   order by s.created_at desc, s.title;
end $$;

-- Crée ou modifie une fiche. p_pdf : un fichier va suivre ; rend alors le chemin où l'envoyer.
create or replace function public.admin_save_source(
  p_id text, p_title text, p_author text, p_category text, p_rights text, p_etat text,
  p_legal_url text default null, p_notes text default null, p_pdf boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare v_cat text[]; v_path text := p_id || '.pdf';
begin
  perform public._require_admin();
  v_cat := case p_category                       -- galaxie, type, nature
    when 'savoir'     then array['eveil', 'eveil', 'savoir']
    when 'symbolique' then array['eveil', 'eveil', 'symbolique']
    when 'theorie'    then array['eveil', 'eveil', 'theorie']
    when 'cours'      then array['labyrinthe', 'enigme', 'cours']
    when 'fiche'      then array['machine', 'fiche', 'savoir'] end;
  if v_cat is null then raise exception 'Choisis une catégorie.'; end if;
  if coalesce(p_id, '') !~ '^[a-z0-9-]{3,64}$' then raise exception 'Donne un titre avec au moins 3 lettres ou chiffres.'; end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 200 then raise exception 'Donne un titre de 200 caractères au plus.'; end if;
  if p_rights is null or p_rights not in ('protege', 'domaine_public', 'licence_libre', 'perso') then raise exception 'Choisis les droits.'; end if;
  if p_etat is null or p_etat not in ('depose', 'en_cours', 'a_valider', 'valide', 'refuse') then raise exception 'Choisis un état.'; end if;
  if nullif(btrim(p_legal_url), '') is not null and p_legal_url !~ '^https://[^\s]+$' then raise exception 'Le lien doit commencer par https://'; end if;
  insert into public.sources as s (id, title, author, world, kind, nature, rights, etat, legal_source_url, notes, storage_path)
  values (p_id, btrim(p_title), nullif(btrim(p_author), ''), v_cat[1], v_cat[2], v_cat[3], p_rights, p_etat,
          nullif(btrim(p_legal_url), ''), nullif(btrim(p_notes), ''), case when p_pdf then v_path end)
  on conflict (id) do update set title = excluded.title, author = excluded.author, world = excluded.world, kind = excluded.kind,
    nature = excluded.nature, rights = excluded.rights, etat = excluded.etat, legal_source_url = excluded.legal_source_url,
    notes = excluded.notes, storage_path = coalesce(excluded.storage_path, s.storage_path);
  perform public._log_admin('source enregistrée : ' || p_id);
  if p_pdf then perform public._log_admin('PDF déposé : ' || v_path); return v_path; end if;
  return null;
end $$;

create or replace function public.admin_remove_pdf(p_id text) returns text
language plpgsql security definer set search_path = public as $$
declare v_path text;
begin
  perform public._require_admin();
  select storage_path into v_path from public.sources where id = p_id;
  if v_path is null then raise exception 'Cette source n''a pas de PDF.'; end if;
  perform public._log_admin('PDF retiré : ' || v_path);
  return v_path;
end $$;

drop policy if exists "wappity sources admin" on storage.objects;
drop policy if exists "wappity sources select" on storage.objects;
create policy "wappity sources select" on storage.objects for select to authenticated
  using (bucket_id = 'sources' and public.is_admin());
drop policy if exists "wappity sources insert" on storage.objects;
create policy "wappity sources insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'sources' and public._admin_did('PDF déposé : ' || name));
drop policy if exists "wappity sources update" on storage.objects;
create policy "wappity sources update" on storage.objects for update to authenticated
  using (bucket_id = 'sources' and public._admin_did('PDF déposé : ' || name))
  with check (bucket_id = 'sources' and public._admin_did('PDF déposé : ' || name));
drop policy if exists "wappity sources delete" on storage.objects;
create policy "wappity sources delete" on storage.objects for delete to authenticated
  using (bucket_id = 'sources' and public._admin_did('PDF retiré : ' || name));

-- ---------------------------------------------------------------------
-- 10. RÉGLAGES, ALERTES, et l'ouverture de l'observatoire
-- ---------------------------------------------------------------------
create table if not exists public.feed_sources (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 2 and 80),
  url        text not null unique check (url ~ '^https://[^\s]+$' and char_length(url) <= 300),
  kind       text not null check (kind in ('actualite', 'theorie')),
  created_at timestamptz not null default now()
);

create or replace function public.admin_open() returns void
language plpgsql security definer set search_path = public as $$
begin perform public._require_admin(); perform public._log_admin('observatoire ouvert'); end $$;

create or replace function public.admin_set_terminal(p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if p_on is null then raise exception 'choix manquant'; end if;
  insert into public.settings (key, value) values ('root_terminal', to_jsonb(p_on))
    on conflict (key) do update set value = excluded.value, updated_at = now();
  perform public._log_admin('terminal de ROOT ' || case when p_on then 'allumé' else 'éteint' end);
end $$;

create or replace function public.admin_add_feed(p_title text, p_url text, p_kind text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if char_length(btrim(coalesce(p_title, ''))) not between 2 and 80 then raise exception 'Donne un nom de 2 à 80 caractères.'; end if;
  if coalesce(btrim(p_url), '') !~ '^https://[^\s]+$' or char_length(p_url) > 300 then raise exception 'L''adresse doit commencer par https://'; end if;
  if p_kind is null or p_kind not in ('actualite', 'theorie') then raise exception 'Choisis un type.'; end if;
  insert into public.feed_sources (title, url, kind) values (btrim(p_title), btrim(p_url), p_kind);
  perform public._log_admin('flux ajouté : ' || btrim(p_title));
exception when unique_violation then raise exception 'Cette adresse est déjà dans la liste.';
end $$;

create or replace function public.admin_remove_feed(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare v_title text;
begin
  perform public._require_admin();
  delete from public.feed_sources where id = p_id returning title into v_title;
  if not found then raise exception 'Flux introuvable.'; end if;
  perform public._log_admin('flux retiré : ' || v_title);
end $$;

create or replace function public.admin_alerts()
returns table (id bigint, user_id uuid, username text, tool text, severity text, rule text, detail text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return query select a.id, a.user_id, p.username, a.tool, a.severity, a.rule, a.detail, a.created_at
    from public.alerts a left join public.profiles p on p.id = a.user_id
   where a.closed_at is null order by array_position(array['critique', 'serieux', 'attention'], a.severity), a.created_at desc limit 100;
end $$;

create or replace function public.admin_close_alert(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  perform public._require_admin();
  update public.alerts set closed_at = now() where id = p_id and closed_at is null returning user_id into v_user;
  if not found then raise exception 'Alerte introuvable ou déjà classée.'; end if;
  perform public._log_admin('alerte n° ' || p_id || ' classée sans suite', v_user);
end $$;

-- ---------------------------------------------------------------------
-- 11. CHIFFRES
-- ---------------------------------------------------------------------
-- Une période et celle d'avant, découpées en heures, jours ou semaines du calendrier de l'admin (p_tz).
create or replace function public.admin_stats(p_period text, p_tz text default 'UTC') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_unit text; v_n integer; v_from timestamptz; v_mid timestamptz; v_result jsonb;
begin
  perform public._require_admin();
  if not exists (select 1 from pg_timezone_names where name = p_tz) then p_tz := 'UTC'; end if;
  case p_period when '24h' then v_unit := 'hour'; v_n := 24;  when '7j'  then v_unit := 'day';  v_n := 7;
                when '30j' then v_unit := 'day';  v_n := 30;  when '1an' then v_unit := 'week'; v_n := 52;
                else raise exception 'période inconnue'; end case;
  v_from := (date_trunc(v_unit, now() at time zone p_tz) - (2 * v_n - 1) * ('1 ' || v_unit)::interval) at time zone p_tz;
  v_mid  := (date_trunc(v_unit, now() at time zone p_tz) - (v_n - 1)     * ('1 ' || v_unit)::interval) at time zone p_tz;
  with cases as (
    select g.i, (v_from at time zone p_tz) + g.i * ('1 ' || v_unit)::interval as debut from generate_series(0, 2 * v_n - 1) g(i)
  ), faits as (
    select 'signups' as nom, created_at as quand, id as qui, 1 as n from public.profiles where created_at >= v_from
    union all select 'logins', created_at, user_id, 1 from public.activity_log where event = 'login' and created_at >= v_from
    union all select 'active', created_at, user_id, 1 from public.activity_log where user_id is not null and created_at >= v_from
    union all select 'echos', decided_at, null, 1 from public.echos where statut = 'valide' and decided_at >= v_from
    union all select 'alerts', created_at, user_id, 1 from public.alerts where created_at >= v_from
    union all select 'tools', created_at, user_id, 1 from public.activity_log where event = 'tool_open' and created_at >= v_from
    union all select 'tools', day::timestamp at time zone 'UTC', null, total from public.tool_daily where day::timestamp at time zone 'UTC' >= v_from
  ), comptes as (
    select f.nom, date_trunc(v_unit, f.quand at time zone p_tz) as debut,
           case when f.nom = 'active' then count(distinct f.qui) else sum(f.n) end as total
      from faits f group by 1, 2
  ), noms(nom) as (values ('signups'), ('logins'), ('active'), ('echos'), ('alerts'), ('tools'))
  select jsonb_object_agg(n.nom, jsonb_build_object(
      'series', (select jsonb_agg(coalesce(c.total, 0) order by k.i) from cases k left join comptes c on c.nom = n.nom and c.debut = k.debut where k.i >= v_n),
      'now',    (select case when n.nom = 'active' then count(distinct f.qui) else coalesce(sum(f.n), 0) end from faits f where f.nom = n.nom and f.quand >= v_mid),
      'before', (select case when n.nom = 'active' then count(distinct f.qui) else coalesce(sum(f.n), 0) end from faits f where f.nom = n.nom and f.quand < v_mid)))
    into v_result from noms n;
  return v_result || jsonb_build_object('from', v_mid, 'tools_by', coalesce(
    (select jsonb_agg(jsonb_build_object('tool', t.tool, 'total', t.total) order by t.total desc)
       from (select x.tool, sum(x.n) as total from (
               select detail as tool, 1 as n from public.activity_log where event = 'tool_open' and created_at >= v_mid
               union all select tool, total from public.tool_daily where day::timestamp at time zone 'UTC' >= v_mid) x group by x.tool) t), '[]'));
end $$;

-- L'état d'aujourd'hui : répartitions, files d'attente, règles, réglages, système. Jamais la réponse d'un membre au sondage.
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_cron jsonb;
begin
  perform public._require_admin();
  if to_regclass('cron.job') is not null then
    execute $q$ select to_jsonb(j) from (select schedule, active from cron.job where jobname = 'wappity-effacement' limit 1) j $q$ into v_cron;
  end if;
  return jsonb_build_object(
    'members', (select count(*) from public.profiles),
    'suspended', (select count(*) from public.profiles where status = 'suspended'),
    'pills', (select jsonb_object_agg(x.pill, x.n) from (select v.pill, count(p.id) as n from (values ('red'), ('blue'), ('none')) v(pill)
                left join public.profiles p on p.pill = v.pill group by v.pill) x),
    'levels', (select jsonb_agg(jsonb_build_object('level', l.level, 'title', l.title,
                 'n', (select count(*) from public.profiles p where p.level = l.level)) order by l.level) from public.levels l),
    'survey', (select jsonb_agg(to_jsonb(t)) from public.admin_platform_totals() t),
    'echos', (select jsonb_build_object('propose', count(*) filter (where statut = 'propose'), 'valide', count(*) filter (where statut = 'valide'),
                 'refuse', count(*) filter (where statut = 'refuse')) from public.echos),
    'reports', (select count(distinct member_id) from public.image_reports where status = 'ouvert'),
    'alerts', (select count(*) from public.alerts where closed_at is null),
    'content', jsonb_build_object(
      'fragments', (select count(*) from public.fragments where published), 'fragments_draft', (select count(*) from public.fragments where not published),
      'enigmes', (select count(*) from public.enigmes where published), 'enigmes_draft', (select count(*) from public.enigmes where not published),
      'solved', (select count(*) from public.progress where item_type = 'enigme')),
    'policy', jsonb_build_object('current', public._policy_version(),
      'versions', (select coalesce(jsonb_agg(jsonb_build_object('version', v.version, 'n', v.n) order by v.version desc nulls last), '[]')
                     from (select policy_version as version, count(*) as n from public.profiles group by 1) v)),
    'terminal', coalesce((select value from public.settings where key = 'root_terminal'), 'true'::jsonb),
    'feeds', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'url', url, 'kind', kind) order by title), '[]') from public.feed_sources),
    'tools', to_jsonb(public._tools()),
    'system', jsonb_build_object(
      'schema_version', (select value from public.settings where key = 'schema_version'),
      'last_purge', (select value from public.settings where key = 'last_purge'),
      'cron', v_cron,
      'database_bytes', pg_database_size(current_database()),
      'log_rows', (select count(*) from public.activity_log),
      'realtime', exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activity_log')));
end $$;

-- ---------------------------------------------------------------------
-- 12. DROITS
-- ---------------------------------------------------------------------
-- Fonctions admin : appelables par un compte connecté, refusées par _require_admin() sans rôle ni double authentification.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'admin\_%' loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Nouvelles tables : fermées à tous. On n'y entre que par les fonctions ci-dessus.
alter table public.settings      enable row level security;
alter table public.tool_daily    enable row level security;
alter table public.alerts        enable row level security;
alter table public.presence      enable row level security;
alter table public.image_reports enable row level security;
alter table public.feed_sources  enable row level security;
revoke all on public.settings, public.tool_daily, public.alerts, public.presence, public.image_reports, public.feed_sources from anon, authenticated;

-- Contenus : plus d'écriture directe, même pour l'admin, sinon elle échapperait au journal.
-- Les éditeurs des étapes 8 et 10 passeront par des fonctions qui journalisent.
revoke insert, update, delete on public.levels, public.sources, public.concepts, public.fragments,
                                 public.fragment_layers, public.enigmes, public.echos from authenticated;

-- Le journal en direct (déjà fait en 0001 ; sans effet si c'est le cas).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.activity_log; exception when duplicate_object then null; end;
  end if;
end $$;

commit;

-- ---------------------------------------------------------------------
-- 13. pg_cron : l'effacement chaque nuit, à 3 h 17 (UTC). Hors de la transaction : s'il manque, tout le reste est
--     déjà en place et l'effacement se fait à chaque connexion d'un membre.
-- ---------------------------------------------------------------------
do $$
begin
  if to_regprocedure('cron.schedule(text,text,text)') is null
     and exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    begin execute 'create extension if not exists pg_cron with schema pg_catalog';
    exception when others then raise notice 'pg_cron non activé (%).', sqlerrm; end;
  end if;
  if to_regprocedure('cron.schedule(text,text,text)') is not null then
    execute $q$ select cron.schedule('wappity-effacement', '17 3 * * *', 'select public._purge_logs()') $q$;
    raise notice 'pg_cron : effacement programmé chaque nuit.';
  else
    raise notice 'pg_cron absent : l''effacement se fait à chaque connexion d''un membre.';
  end if;
end $$;
