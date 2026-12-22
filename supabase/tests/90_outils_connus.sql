-- Les outils connus (0011) : pas d'XP pour un nom inventé. Rejouable ; rien n'est gardé (rollback).
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000b11', 'outils@test.local',
   '{"username":"outils_test","adult":true}');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000b11';
create temp table bilan (n serial, regle text, ok boolean) on commit drop;

do $$
declare refus text; avant integer := (public.me() ->> 'xp')::integer;
begin
  begin perform public.log_event('tool_open', 'faux-outil-1'); exception when others then refus := sqlerrm; end;
  insert into bilan (regle, ok) values ('un outil inventé est refusé', refus = 'outil inconnu');
  refus := null;
  begin perform public.log_event('tool_open', null); exception when others then refus := sqlerrm; end;
  insert into bilan (regle, ok) values ('un outil sans nom est refusé', refus = 'outil inconnu');
  insert into bilan (regle, ok) values ('aucune XP gagnée avec un outil inventé', (public.me() ->> 'xp')::integer = avant);
  perform public.log_event('tool_open', 'dork-builder');
  insert into bilan (regle, ok) values ('un vrai outil donne 2 XP', (public.me() ->> 'xp')::integer = avant + 2);
  perform public.log_event('tool_open', 'dork-builder');
  insert into bilan (regle, ok) values ('une seule fois par outil', (public.me() ->> 'xp')::integer = avant + 2);
  perform public.log_event('login'); perform public.log_event('login');
  insert into bilan (regle, ok) values ('la connexion donne toujours 10 XP par jour', (public.me() ->> 'xp')::integer = avant + 12);
  insert into bilan (regle, ok) values ('la liste des outils n''est pas appelable par un membre',
    not has_function_privilege('authenticated', 'public._tools()', 'execute')
    and not has_function_privilege('anon', 'public._tools()', 'execute'));
end $$;

select case when ok then 'OK    ' else 'ECHEC ' end || regle as resultat from bilan order by n;
select case when bool_and(ok) and count(*) = 7 then 'TOUS LES TESTS DES OUTILS PASSENT' else 'DES TESTS ECHOUENT' end from bilan;
rollback;
