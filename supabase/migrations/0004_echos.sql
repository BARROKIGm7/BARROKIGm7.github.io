-- =====================================================================
--  WAPPπY — 0004 : les échos (mots et phrases qui flottent dans le fond)
--  À exécuter APRÈS 0001, 0002 et 0003, dans le SQL Editor de Supabase.
--  Aucun secret, aucune réponse d'énigme : ce fichier peut être public.
--
--  Le fond ne lit jamais une liste figée : il redemande des échos à la
--  base, encore et encore. Chaque PDF ajouté (extraits, concepts,
--  énigmes) nourrit le fond sans redéployer le site.
--
--  Les deux parties des PDF :
--   * WAKE_UP ('eveil')   : phrases liées à une couche d'extrait. Une phrase
--                           ne flotte que si la personne voit cette couche
--                           (pilule, niveau, ancienneté), plus les concepts.
--   * personnage          : titres des niveaux et des épreuves visibles.
--                           Jamais un énoncé, jamais une réponse.
--   * wappity             : nos propres mots (philosophie, mondes).
--  Avant la connexion : nos mots, les titres des niveaux et les phrases
--  que l'admin a marquées « publiques ».
--  Une source « théorie » ne flotte que par son Décodage (couche 2 ou 3).
-- =====================================================================

create table if not exists public.echos (
  id          bigint generated always as identity primary key,
  texte       text not null check (char_length(texte) between 2 and 90),
  partie      text not null check (partie in ('eveil', 'wappity')),
  fragment_id text,
  couche      smallint,
  public      boolean not null default false,
  actif       boolean not null default true,
  created_at  timestamptz not null default now(),
  foreign key (fragment_id, couche) references public.fragment_layers (fragment_id, n) on delete cascade,
  check ((fragment_id is null) = (couche is null)),
  check ((partie = 'eveil') = (fragment_id is not null))
);
create unique index if not exists echos_texte_unique on public.echos (lower(texte));
create index if not exists echos_fragment_idx on public.echos (fragment_id, couche);

-- Un écho contient-il une réponse d'énigme ? On compare chaque suite de
-- 1 à 6 mots (avec et sans ponctuation au bord) aux réponses hachées.
create or replace function public._echo_leaks_answer(p_texte text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  w       text[] := regexp_split_to_array(btrim(coalesce(p_texte, '')), '\s+');
  n       integer := coalesce(array_length(w, 1), 0);
  i       integer;
  j       integer;
  v_raw   text;
  v_piece text;
begin
  if not exists (select 1 from public.enigme_secrets) then return false; end if;
  for i in 1 .. n loop
    for j in i .. least(n, i + 5) loop
      v_raw := public._normalize_answer(array_to_string(w[i:j], ' '));
      foreach v_piece in array array[
        v_raw,
        regexp_replace(v_raw, '[^[:alnum:]]+$', ''),
        regexp_replace(v_raw, '^[^[:alnum:]-]+', ''),
        regexp_replace(regexp_replace(v_raw, '[^[:alnum:]]+$', ''), '^[^[:alnum:]-]+', '')]
      loop
        if v_piece <> '' and exists (
             select 1 from public.enigme_secrets s
              where encode(extensions.digest(s.salt || v_piece, 'sha256'), 'hex') = any (s.answer_hashes)) then
          return true;
        end if;
      end loop;
    end loop;
  end loop;
  return false;
end $$;

-- Règles d'un écho : partie WAKE_UP seulement, Décodage pour une théorie,
-- et jamais une réponse d'énigme.
create or replace function public._check_echo() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_kind   text;
  v_nature text;
begin
  new.texte := btrim(regexp_replace(coalesce(new.texte, ''), '\s+', ' ', 'g'));
  if new.fragment_id is not null then
    select s.kind, s.nature into v_kind, v_nature
      from public.fragments f join public.sources s on s.id = f.source_id
     where f.id = new.fragment_id;
    if v_kind is distinct from 'eveil' then
      raise exception 'Écho refusé : seules les sources WAKE_UP (type « eveil ») peuvent flotter.';
    end if;
    if v_nature = 'theorie' and new.couche < 2 then
      raise exception 'Écho refusé : une source « théorie » ne flotte que par son Décodage (couche 2 ou 3).';
    end if;
  end if;
  if new.actif and public._echo_leaks_answer(new.texte) then
    raise exception 'Écho refusé : il contient la réponse d''une énigme.';
  end if;
  return new;
end $$;

drop trigger if exists echos_check on public.echos;
create trigger echos_check
  before insert or update on public.echos
  for each row execute function public._check_echo();

-- Les échos à afficher, tirés au hasard à chaque appel (40 au plus).
-- Environ 60 % WAKE_UP, 25 % personnage, 15 % wappity ; si une partie
-- manque, les autres complètent.
create or replace function public.echos_flottants(p_limit integer default 24)
returns table (texte text, partie text)
language plpgsql security definer set search_path = public as $$
declare
  v_limit  integer := least(greatest(coalesce(p_limit, 24), 1), 40);
  v_member boolean := public.is_active_user();
begin
  return query
  with pool as (
    select e.texte, e.partie
      from public.echos e
     where e.actif and e.partie = 'wappity' and (e.public or v_member)
    union all
    select e.texte, e.partie
      from public.echos e
      join public.fragments f on f.id = e.fragment_id and f.published
      join public.fragment_layers l on l.fragment_id = e.fragment_id and l.n = e.couche
     where e.actif and e.partie = 'eveil'
       and (e.public or (v_member and public.can_see_layer(l.pill_min, l.level_min, l.unlock_after_days)))
    union all
    select c.label, 'eveil'::text from public.concepts c where v_member
    union all
    select lv.title, 'personnage'::text from public.levels lv
    union all
    select en.title, 'personnage'::text
      from public.enigmes en
     where v_member and en.published and public.can_see_layer(en.pill_min, en.level_min, 0)
  ),
  uniques as (
    select distinct on (lower(p.texte)) p.texte, p.partie
      from pool p
     order by lower(p.texte), random()
  ),
  tirage as (
    select u.texte, u.partie,
           row_number() over (partition by u.partie order by random()) as rang
      from uniques u
  ),
  choix as (
    select t.texte, t.partie
      from tirage t
     order by t.rang::numeric / case t.partie when 'eveil' then 0.60
                                              when 'personnage' then 0.25
                                              else 0.15 end,
              random()
     limit v_limit
  )
  select c.texte, c.partie from choix c order by random();
end $$;

-- Quand l'admin enregistre des réponses, les échos qui les contiendraient
-- sont éteints (même fonction qu'en 0001, plus cette protection).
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
  update public.echos set actif = false where actif and public._echo_leaks_answer(texte);
  perform public._log(auth.uid(), 'admin_action', 'set_answers ' || p_enigme);
  return array_length(p_answers, 1);
end $$;

-- ---------------------------------------------------------------------
-- Droits : la table est réservée à l'admin ; tout le monde passe par
-- echos_flottants(), qui applique les règles ci-dessus.
-- ---------------------------------------------------------------------
alter table public.echos enable row level security;
drop policy if exists echos_admin on public.echos;
create policy echos_admin on public.echos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.echos from anon, authenticated;
grant select, insert, update, delete on public.echos to authenticated;   -- le RLS ne laisse passer que l'admin

revoke execute on function public._echo_leaks_answer(text) from public, anon, authenticated;
revoke execute on function public._check_echo()            from public, anon, authenticated;
revoke execute on function public.admin_set_enigme_answers(text, text[]) from public, anon;
grant  execute on function public.admin_set_enigme_answers(text, text[]) to authenticated;
revoke execute on function public.echos_flottants(integer) from public;
grant  execute on function public.echos_flottants(integer) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Premiers échos
-- ---------------------------------------------------------------------
insert into public.echos (texte, partie, public) values
  ('Comprendre avant de modifier', 'wappity', true),
  ('Construire avant de complexifier', 'wappity', true),
  ('Tester avant d''affirmer', 'wappity', true),
  ('Documenter avant d''oublier', 'wappity', true),
  ('S''éveiller, c''est décoder', 'wappity', true),
  ('On apprend à vérifier', 'wappity', true),
  ('La puissance chez l''utilisateur', 'wappity', true),
  ('Montrer comment ça marche', 'wappity', true),
  ('Rien ne se perd', 'wappity', true),
  ('WAKE_UP', 'wappity', true),
  ('La Machine', 'wappity', true),
  ('Le Labyrinthe', 'wappity', true)
on conflict do nothing;

-- Phrases des extraits de démonstration (si 0002 a été exécuté)
insert into public.echos (texte, partie, fragment_id, couche, public)
select v.texte, 'eveil', v.fragment_id, v.couche, false
  from (values
    ('Et si la pierre philosophale était un objet bien réel ?', 'pierre-alchimiste', 0),
    ('Le travail se fait « sur trois plans » : matière, esprit et morale', 'pierre-alchimiste', 1),
    ('Aucune réaction chimique ne change un élément en un autre', 'pierre-alchimiste', 2),
    ('Et si les alchimistes cherchaient d''abord en eux-mêmes ?', 'pierre-psychologue', 0),
    ('La pierre, symbole d''une transformation intérieure', 'pierre-psychologue', 1),
    ('Waterloo : aucune trace dans les archives Rothschild', 'helsing-waterloo', 2)
  ) as v (texte, fragment_id, couche)
 where exists (select 1 from public.fragment_layers l
                where l.fragment_id = v.fragment_id and l.n = v.couche)
on conflict do nothing;
