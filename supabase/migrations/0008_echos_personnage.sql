-- =====================================================================
--  WAPPπY (wappity) — des titres « personnage » parmi les échos
--  Où l'exécuter : après 0007_regles_pseudos.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : rien n'est effacé.
--  Ensuite, ne relance JAMAIS une migration plus ancienne (0001 à 0007).
--
--  Jusqu'ici, la partie « personnage » ne venait que des titres des niveaux et des énigmes.
--  La table echos accepte maintenant aussi des titres de chapitres (tools/extraire_echos.py) :
--  des titres seulement, réservés aux membres, et toujours refusés s'ils contiennent la réponse
--  d'une énigme (déclencheur echos_check de 0004, inchangé).
-- =====================================================================
alter table public.echos drop constraint if exists echos_partie_check;
alter table public.echos add  constraint echos_partie_check check (partie in ('eveil', 'wappity', 'personnage'));

-- Un titre : 60 caractères au plus, sans point final, jamais visible avant la connexion.
alter table public.echos drop constraint if exists echos_personnage_titre;
alter table public.echos add  constraint echos_personnage_titre
  check (partie <> 'personnage' or (char_length(texte) <= 60 and texte !~ '[.!?:;]$' and not public));

-- Comme en 0004, avec ces titres en plus.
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
     where e.actif and ((e.partie = 'wappity' and (e.public or v_member)) or (e.partie = 'personnage' and v_member))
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
revoke execute on function public.echos_flottants(integer) from public;
grant  execute on function public.echos_flottants(integer) to anon, authenticated;
