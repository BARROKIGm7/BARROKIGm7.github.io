-- Stubs minimalistes de l'environnement Supabase pour tester localement
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email varchar(255),
  raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users (id) on delete cascade, provider text not null);
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz default now(), updated_at timestamptz default now(), refreshed_at timestamp, ip inet);   -- colonnes utiles seulement
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as
  $$ select jsonb_build_object('sub', nullif(current_setting('request.jwt.claim.sub', true), ''),
                               'aal', coalesce(nullif(current_setting('request.jwt.claim.aal', true), ''), 'aal1'),
       -- l'heure du dernier code : maintenant, sauf si le test en donne une autre
       'amr', jsonb_build_array(jsonb_build_object('method', 'password', 'timestamp', extract(epoch from now())::bigint))
              || case when current_setting('request.jwt.claim.aal', true) = 'aal2' then jsonb_build_array(jsonb_build_object('method', 'totp',
                   'timestamp', coalesce(nullif(current_setting('request.jwt.claim.totp_at', true), '')::bigint, extract(epoch from now())::bigint))) else '[]' end) $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, created_at timestamptz default now(), metadata jsonb, unique (bucket_id, name));
grant select, insert, update, delete on storage.objects to anon, authenticated;   -- comme Supabase : seul le RLS protège
alter table storage.objects enable row level security;
create schema extensions;
create publication supabase_realtime;
grant usage on schema public, auth, storage, extensions to anon, authenticated;
grant execute on function auth.uid(), auth.jwt() to anon, authenticated;
-- Supabase accorde par défaut les tables du schéma public à anon/authenticated : on reproduit ça
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
