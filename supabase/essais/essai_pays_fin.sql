-- Retire la fonction d'essai. Aucune donnée n'est touchée. Attendu : « retirée ».
drop function if exists public.essai_pays();
select case when to_regprocedure('public.essai_pays()') is null then 'retirée' else 'ENCORE LÀ' end as essai_pays;
