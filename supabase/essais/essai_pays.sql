-- =====================================================================
--  WAPPπY (wappity) — ESSAI TEMPORAIRE : le pays reçu par la base est-il fiable ?
--  Où l'exécuter : dans Supabase → SQL Editor, puis me prévenir. Ce n'est pas une migration.
--  À retirer ensuite avec essai_pays_fin.sql.
--
--  - crée une seule fonction ; aucune table, aucune donnée enregistrée, rien n'est effacé ;
--  - seul le compte de test « test_a_b664 » peut s'en servir, et seulement jusqu'au 1er janvier 2027 ;
--  - elle rend les NOMS des en-têtes reçus et le code du pays. Jamais une adresse IP ni la valeur des autres en-têtes.
-- =====================================================================
begin;

create or replace function public.essai_pays() returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare v_headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
begin
  if now() >= timestamptz '2027-01-01 00:00:00+00' then raise exception 'essai terminé'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and lower(username) = 'test_a_b664') then
    raise exception 'réservé au compte de test';
  end if;
  return jsonb_build_object(
    'noms',         (select jsonb_agg(k order by k) from jsonb_object_keys(v_headers) k),
    'cf_ipcountry', v_headers ->> 'cf-ipcountry',
    -- Combien d'adresses, et à quelle place arrive la fausse (203.0.113.7, réservée aux exemples). 0 : absente.
    'xff_nombre',   cardinality(string_to_array(v_headers ->> 'x-forwarded-for', ',')),
    'xff_fausse',   coalesce(array_position(string_to_array(replace(v_headers ->> 'x-forwarded-for', ' ', ''), ','), '203.0.113.7'), 0));
end $$;

revoke execute on function public.essai_pays() from public, anon;
grant  execute on function public.essai_pays() to authenticated;

commit;
