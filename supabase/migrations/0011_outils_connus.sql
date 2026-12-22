-- =====================================================================
--  WAPPπY (wappity) — l'XP des outils ne se gagne qu'avec de vrais outils
--  Où l'exécuter : après 0010_confirmation_18_ans.sql, dans Supabase → SQL Editor.
--  Peut être relancé sans risque : rien n'est effacé, aucune XP déjà gagnée n'est retirée.
--  Ensuite, ne relance JAMAIS une migration plus ancienne (0001 à 0010).
--
--  Avant : log_event('tool_open', …) donnait 2 XP pour n'importe quel nom inventé, 30 fois par
--  minute. Un membre pouvait donc monter de niveau sans rien faire, et ouvrir les contenus
--  réservés aux niveaux élevés. Maintenant, la base ne connaît que les outils de cette liste.
--  Nouvel outil (étapes 5 et 11) : ajouter son nom ici, par une petite migration.
-- =====================================================================
begin;

create or replace function public._tools() returns text[]
language sql immutable set search_path = public as $$
  select array['dork-builder'];
$$;
revoke execute on function public._tools() from public, anon, authenticated;

create or replace function public.log_event(p_event text, p_detail text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_today text := to_char((now() at time zone 'Europe/Zurich')::date, 'YYYY-MM-DD');
  v_rows  integer;
begin
  if v_uid is null then raise exception 'non connecté'; end if;
  if p_event not in ('login', 'logout', 'tool_open') then raise exception 'événement non autorisé'; end if;
  if p_event = 'tool_open' and not coalesce(p_detail = any (public._tools()), false) then
    raise exception 'outil inconnu';
  end if;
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
  elsif p_event = 'tool_open' then  -- +2 XP la 1re fois par outil
    insert into public.progress (user_id, item_type, item_id) values (v_uid, 'tool', p_detail)
      on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then perform public._award_xp(v_uid, 2, 'tool'); end if;
  end if;
end $$;
revoke execute on function public.log_event(text, text) from public, anon;
grant  execute on function public.log_event(text, text) to authenticated;

commit;
