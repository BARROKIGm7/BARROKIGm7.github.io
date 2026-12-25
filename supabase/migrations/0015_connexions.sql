-- =====================================================================
--  WAPPπY (wappity) — données de connexion des membres (phase P2, première partie)
--  Où l'exécuter : après 0014_pirates.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque. N'efface aucune donnée existante.
--
--  RIEN N'EST ENREGISTRÉ après le lancement de ce fichier. L'enregistrement ne commence, membre par membre, qu'après
--  l'accord sur une version des règles PLUS RÉCENTE que le 23/12/2026. Cette version viendra dans une autre migration,
--  à lancer au moment où le site est publié avec les nouveaux textes.
--
--  - gardé 12 mois : date, type d'appareil, système, navigateur, langue, fuseau horaire, pays ; et une seule fois,
--    le site d'où vient le membre (le nom du site, jamais l'adresse complète) ;
--  - le pays vient de l'en-tête « cf-ipcountry », écrit par Cloudflare : essai du 25/12, une fausse valeur envoyée
--    par le navigateur est remplacée. Un VPN le change. « x-forwarded-for » se falsifie : il n'est jamais lu ;
--  - appareil, système, navigateur, langue et fuseau viennent du navigateur : ils peuvent être faux ;
--  - aucune adresse IP n'est lue ni écrite ;
--  - le membre lit ses connexions et télécharge ses données ; l'admin les lit avec double authentification, et
--    chaque lecture est notée dans l'historique du membre.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. LA TABLE : fermée à tous, lue et écrite seulement par les fonctions ci-dessous
-- ---------------------------------------------------------------------
create table if not exists public.connections (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  device     text not null check (device in ('ordinateur', 'telephone', 'tablette', 'inconnu')),
  system     text not null check (system in ('Windows', 'macOS', 'Linux', 'Android', 'iOS', 'ChromeOS', 'inconnu')),
  browser    text not null check (browser in ('Chrome', 'Firefox', 'Safari', 'Edge', 'Opera', 'Samsung Internet', 'inconnu')),
  language   text check (language ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  timezone   text check (char_length(timezone) <= 64 and timezone ~ '^[A-Za-z0-9_+/-]+$'),
  country    text check (country ~ '^[A-Z]{2}$'),            -- vide : inconnu
  origin     text check (char_length(origin) <= 100 and origin ~ '^[a-z0-9.-]+$')
);
create index if not exists connections_user_idx    on public.connections (user_id, created_at desc);
create index if not exists connections_created_idx on public.connections (created_at);
alter table public.connections enable row level security;
revoke all on public.connections from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. ENREGISTRER une connexion
-- ---------------------------------------------------------------------
-- Pays de la requête en cours, ou vide. Cloudflare écrit XX (inconnu) ou T1 (Tor) quand il n'y a pas de pays.
create or replace function public._request_country() returns text
language sql stable set search_path = public as $$
  select case when c ~ '^[A-Z]{2}$' and c <> 'XX' then c end
    from (select upper(coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb ->> 'cf-ipcountry') as c) t;
$$;
revoke execute on function public._request_country() from public, anon, authenticated;

-- Rend vrai si la connexion est enregistrée. Une valeur inattendue devient « inconnu » : elle ne bloque jamais l'entrée.
create or replace function public.record_connection(
  p_device text default null, p_system text default null, p_browser text default null,
  p_language text default null, p_timezone text default null, p_origin text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_first boolean; v_origin text := lower(btrim(p_origin));
begin
  if not public.is_active_user() then return false; end if;
  -- L'accord : une version des règles plus récente que celle du 23/12, qui n'annonçait pas ces données.
  if not exists (select 1 from public.profiles where id = v_uid and policy_version > '2026-12-23') then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended('wappity_connexion' || v_uid::text, 15));
  -- Une seule ligne par quart d'heure, et 20 par jour : un rechargement n'est pas une connexion.
  if exists (select 1 from public.connections where user_id = v_uid and created_at > now() - interval '15 minutes')
     or (select count(*) from public.connections where user_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    return false;
  end if;
  v_first := not exists (select 1 from public.connections where user_id = v_uid);
  insert into public.connections (user_id, device, system, browser, language, timezone, country, origin) values (
    v_uid,
    case when p_device in ('ordinateur', 'telephone', 'tablette') then p_device else 'inconnu' end,
    case when p_system in ('Windows', 'macOS', 'Linux', 'Android', 'iOS', 'ChromeOS') then p_system else 'inconnu' end,
    case when p_browser in ('Chrome', 'Firefox', 'Safari', 'Edge', 'Opera', 'Samsung Internet') then p_browser else 'inconnu' end,
    case when p_language ~ '^[a-z]{2,3}(-[A-Z]{2})?$' then p_language end,
    case when char_length(p_timezone) <= 64 and p_timezone ~ '^[A-Za-z0-9_+/-]+$' then p_timezone end,
    public._request_country(),
    case when v_first and char_length(v_origin) <= 100 and v_origin ~ '^[a-z0-9.-]+$' then v_origin end);
  return true;
end $$;

-- ---------------------------------------------------------------------
-- 3. LIRE : le membre chez lui, l'admin avec une trace
-- ---------------------------------------------------------------------
create or replace function public.my_connections(p_before timestamptz default null)
returns table (id bigint, created_at timestamptz, device text, system text, browser text, language text, timezone text, country text, origin text)
language sql stable security definer set search_path = public as $$
  select c.id, c.created_at, c.device, c.system, c.browser, c.language, c.timezone, c.country, c.origin
    from public.connections c
   where c.user_id = auth.uid() and (p_before is null or c.created_at < p_before)
   order by c.created_at desc, c.id desc limit 20;
$$;

-- Mes données, à télécharger. N'y sont pas : la photo (visible dans Ma page), les signalements reçus (ils aideraient à
-- deviner qui a signalé) et les alertes de sécurité. Le dire dans l'écran « Mes données ».
create or replace function public.my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'date', now(),
    'compte', (select jsonb_build_object('email', u.email, 'cree_le', u.created_at, 'derniere_connexion', u.last_sign_in_at)
                 from auth.users u where u.id = auth.uid()),
    'profil', (select to_jsonb(p) from public.profiles p where p.id = auth.uid()),
    'sondage', (select coalesce(jsonb_agg(to_jsonb(i) - 'user_id'), '[]') from public.platform_interests i where i.user_id = auth.uid()),
    'progression', (select coalesce(jsonb_agg(to_jsonb(g) - 'user_id'), '[]') from public.progress g where g.user_id = auth.uid()),
    'enigmes_essayees', (select coalesce(jsonb_agg(to_jsonb(e) - 'user_id'), '[]') from public.enigme_attempts e where e.user_id = auth.uid()),
    'connexions', (select coalesce(jsonb_agg(to_jsonb(c) - 'user_id' order by c.created_at desc), '[]')
                     from public.connections c where c.user_id = auth.uid()),
    'journal', (select coalesce(jsonb_agg(jsonb_build_object('date', a.created_at, 'evenement', a.event, 'detail', a.detail,
                                          'par_admin', a.user_id is distinct from auth.uid()) order by a.created_at desc), '[]')
                  from public.activity_log a where a.user_id = auth.uid() or a.target_id = auth.uid()),
    'signalements_envoyes', (select coalesce(jsonb_agg(jsonb_build_object('date', r.created_at, 'motif', r.reason)), '[]')
                               from public.image_reports r where r.reporter_id = auth.uid()))
   where auth.uid() is not null;
$$;

create or replace function public.admin_member_connections(p_id uuid)
returns table (id bigint, created_at timestamptz, device text, system text, browser text, language text, timezone text, country text, origin text)
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if not exists (select 1 from public.profiles p where p.id = p_id) then raise exception 'Membre introuvable.'; end if;
  if not exists (select 1 from public.activity_log a where a.user_id = auth.uid() and a.target_id = p_id
                    and a.detail = 'connexions consultées' and a.created_at > now() - interval '1 hour') then
    perform public._log_admin('connexions consultées', p_id);
  end if;
  return query select c.id, c.created_at, c.device, c.system, c.browser, c.language, c.timezone, c.country, c.origin
    from public.connections c where c.user_id = p_id order by c.created_at desc, c.id desc limit 50;
end $$;

revoke execute on function public.record_connection(text, text, text, text, text, text), public.my_connections(timestamptz),
                           public.my_data(), public.admin_member_connections(uuid) from public, anon;
grant  execute on function public.record_connection(text, text, text, text, text, text), public.my_connections(timestamptz),
                           public.my_data(), public.admin_member_connections(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 4. EFFACEMENT après 12 mois : _purge_logs() de 0013, plus les connexions. Même tâche de nuit.
-- ---------------------------------------------------------------------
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
  delete from public.connections     where created_at < now() - interval '12 months';
  get diagnostics v_rows = row_count; v_total := v_total + v_rows;
  v_sessions := public._purge_sessions();
  insert into public.settings (key, value)
    values ('last_purge', jsonb_build_object('at', now(), 'rows', v_total, 'sessions', v_sessions))
    on conflict (key) do update set value = excluded.value, updated_at = now();
  return v_total;
end $$;
revoke execute on function public._purge_logs() from public, anon, authenticated;

update public.settings set value = '"0015"', updated_at = now() where key = 'schema_version' and value < '"0015"';

commit;

-- Contrôle, en lecture seule. Attendu : « oui » partout.
select 'table fermée aux membres et aux visiteurs' as controle,
       case when has_table_privilege('anon', 'public.connections', 'SELECT, INSERT, UPDATE, DELETE')
              or has_table_privilege('authenticated', 'public.connections', 'SELECT, INSERT, UPDATE, DELETE') then 'NON' else 'oui' end as resultat
union all
select 'rien n''est encore enregistré', case when exists (select 1 from public.connections) then 'NON' else 'oui' end;
