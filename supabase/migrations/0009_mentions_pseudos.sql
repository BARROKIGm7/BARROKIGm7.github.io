-- =====================================================================
--  WAPPπY (wappity) — échos à valider, mention des livres, et pseudos « modo »
--  Où l'exécuter : après 0008_echos_personnage.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : rien n'est effacé.
--  Ensuite, ne relance JAMAIS une migration plus ancienne (0001 à 0008).
--
--  1. Pseudos : « modo » bloquait aussi le prénom Modou, « moderne », « moderato »…
--     Seuls les mots entiers restent réservés, suivis ou non de chiffres.
--  2. Échos : chaque phrase peut porter une mention (« inspiré de <titre>, <auteur> »),
--     affichée sous elle dans le fond. echos_flottants la renvoie en plus.
--  3. Échos : un statut, 'propose', 'valide' ou 'refuse'. Seuls les échos validés ET actifs flottent.
--     Ceux déjà en base deviennent 'valide' ; tout nouvel écho commence en 'propose'.
-- =====================================================================
begin;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'echos_personnage_titre' and conrelid = 'public.echos'::regclass) then
    raise exception 'Lance d''abord 0008_echos_personnage.sql.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Pseudos réservés
-- ---------------------------------------------------------------------
-- Première expression : comme en 0007, sans modo ni moderat. Seconde : modo, moderat, moderateur,
-- moderatrice, moderator et moderation, en mot entier, avec les chiffres qui imitent des lettres (m0d0).
create or replace function public._is_reserved_username(p text) returns boolean
language sql immutable set search_path = public as $$
  select translate(n.nom, '013457', 'oieast')
         ~ '^((le|la|the|team|equipe)?(admin|administrat|wappity|wapp(it|pi)|eykem|support|staff|officiel|official|webmaster|sysadmin|superadmin|securite|security)|(root|system|systeme|postgres|supabase|servicerole|null|undefined|anonymous|anonyme|moi|me)$)'
      or n.nom ~ '^(l[ea34]|[t7]h[e3]|[t7][e3][a4]m|[e3]qu[i1]p[e3])?m[o0]d([o0]|[e3]r[a4][t7]([e3]ur|r[i1]c[e3]|[o0]r|[i1][o0]n)?)[0-9]*$'
    from (select regexp_replace(lower(coalesce(p, '')), '[_.-]', '', 'g') as nom) n;
$$;
revoke execute on function public._is_reserved_username(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. La mention d'un écho
-- ---------------------------------------------------------------------
alter table public.echos add column if not exists mention text;
alter table public.echos drop constraint if exists echos_mention_check;
alter table public.echos add  constraint echos_mention_check
  check (mention is null or (char_length(mention) between 3 and 120 and partie = 'eveil'));

-- ---------------------------------------------------------------------
-- 3. Le statut d'un écho, et d'où il vient
-- ---------------------------------------------------------------------
-- La colonne naît avec 'valide' : c'est ce que reçoivent les échos déjà en base. Juste après, la valeur
-- par défaut devient 'propose'. Relancer ce fichier ne change donc aucun statut.
alter table public.echos add column if not exists statut text not null default 'valide';
alter table public.echos alter column statut set default 'propose';
alter table public.echos drop constraint if exists echos_statut_check;
alter table public.echos add  constraint echos_statut_check check (statut in ('propose', 'valide', 'refuse'));

-- Pour l'écran admin : le livre et la page. texte_origine : la phrase avant la première modification.
alter table public.echos add column if not exists livre text;
alter table public.echos add column if not exists page integer;
alter table public.echos add column if not exists texte_origine text;
alter table public.echos drop constraint if exists echos_livre_page_check;
alter table public.echos add  constraint echos_livre_page_check
  check ((livre is null or char_length(livre) between 1 and 200) and (page is null or page > 0));

-- Comme en 0004, avec texte_origine en plus. Le déclencheur echos_check l'appelle à chaque ajout ET à
-- chaque modification : un texte retouché repasse par toutes les règles, dont la réponse d'énigme.
create or replace function public._check_echo() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_kind   text;
  v_nature text;
begin
  new.texte := btrim(regexp_replace(coalesce(new.texte, ''), '\s+', ' ', 'g'));
  -- Texte modifié : la première version reste connue, pour que l'outil des PDF ne la repropose pas.
  if tg_op = 'UPDATE' then
    if lower(new.texte) <> lower(old.texte) then new.texte_origine := coalesce(old.texte_origine, old.texte); end if;
  end if;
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

-- Comme en 0008, avec la mention et le statut en plus. Le type de retour change : il faut la recréer.
drop function if exists public.echos_flottants(integer);
create function public.echos_flottants(p_limit integer default 24)
returns table (texte text, partie text, mention text)
language plpgsql security definer set search_path = public as $$
declare
  v_limit  integer := least(greatest(coalesce(p_limit, 24), 1), 40);
  v_member boolean := public.is_active_user();
begin
  return query
  with pool as (
    select e.texte, e.partie, e.mention
      from public.echos e
     where e.statut = 'valide' and e.actif and ((e.partie = 'wappity' and (e.public or v_member)) or (e.partie = 'personnage' and v_member))
    union all
    select e.texte, e.partie, e.mention
      from public.echos e
      join public.fragments f on f.id = e.fragment_id and f.published
      join public.fragment_layers l on l.fragment_id = e.fragment_id and l.n = e.couche
     where e.statut = 'valide' and e.actif and e.partie = 'eveil'
       and (e.public or (v_member and public.can_see_layer(l.pill_min, l.level_min, l.unlock_after_days)))
    union all
    select c.label, 'eveil'::text, null::text from public.concepts c where v_member
    union all
    select lv.title, 'personnage'::text, null::text from public.levels lv
    union all
    select en.title, 'personnage'::text, null::text
      from public.enigmes en
     where v_member and en.published and public.can_see_layer(en.pill_min, en.level_min, 0)
  ),
  uniques as (
    select distinct on (lower(p.texte)) p.texte, p.partie, p.mention
      from pool p
     order by lower(p.texte), random()
  ),
  tirage as (
    select u.texte, u.partie, u.mention,
           row_number() over (partition by u.partie order by random()) as rang
      from uniques u
  ),
  choix as (
    select t.texte, t.partie, t.mention
      from tirage t
     order by t.rang::numeric / case t.partie when 'eveil' then 0.60
                                              when 'personnage' then 0.25
                                              else 0.15 end,
              random()
     limit v_limit
  )
  select c.texte, c.partie, c.mention from choix c order by random();
end $$;
revoke execute on function public.echos_flottants(integer) from public;
grant  execute on function public.echos_flottants(integer) to anon, authenticated;

commit;
