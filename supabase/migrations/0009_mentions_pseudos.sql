-- =====================================================================
--  WAPPπY (wappity) — mention des livres sous les échos, et pseudos « modo »
--  Où l'exécuter : après 0008_echos_personnage.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : rien n'est effacé.
--  Ensuite, ne relance JAMAIS une migration plus ancienne (0001 à 0008).
--
--  1. Pseudos : « modo » bloquait aussi le prénom Modou, « moderne », « moderato »…
--     Seuls les mots entiers restent réservés, suivis ou non de chiffres.
--  2. Échos : chaque phrase peut porter une mention (« inspiré de <titre>, <auteur> »),
--     affichée sous elle dans le fond. echos_flottants la renvoie en plus.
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

-- Comme en 0008, avec la mention en plus. Le type de retour change : il faut la recréer.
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
     where e.actif and ((e.partie = 'wappity' and (e.public or v_member)) or (e.partie = 'personnage' and v_member))
    union all
    select e.texte, e.partie, e.mention
      from public.echos e
      join public.fragments f on f.id = e.fragment_id and f.published
      join public.fragment_layers l on l.fragment_id = e.fragment_id and l.n = e.couche
     where e.actif and e.partie = 'eveil'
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
