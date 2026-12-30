-- PREUVE du calcul de portefeuilles.sql par des vecteurs connus. Un seul écart : échec, et on passe au plan de repli (docs/PORTEFEUILLES.md).
-- Seulement sur une base locale jetable :  psql -f supabase/propositions/portefeuilles.vecteurs.test.sql
\set ON_ERROR_STOP 1
\set QUIET 1
begin;
\ir portefeuilles.vecteurs.sql
create temp table bilan (partie text, genre text, attendu text, total int, justes int);

insert into bilan select '1. Keccak-256, vecteurs officiels', case when octets = 0 then 'chaîne vide' when octets < 135 then '1 à 134 octets' when octets = 135 then '135 octets (bourrage d''un seul octet)'
    when octets = 136 then '136 octets (bloc plein)' when octets < 272 then '137 à 255 octets' else 'plus de 255 octets' end, 'empreinte',
  count(*), count(*) filter (where encode(public._keccak256(decode(message, 'hex')), 'hex') = empreinte) from v_hash group by 2;
insert into bilan select '1. Keccak-256, vecteurs officiels', '« abc »', 'empreinte', 1, (encode(public._keccak256('abc'), 'hex') = '4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45')::int;

-- u·G + v·(k·G) doit donner (u + v·k)·G, y compris quand les points sont égaux, opposés, ou que la somme est à l'infini.
insert into bilan select '2. Addition de points', case when u + v * r.k = 0 then 'somme à l''infini' else 'petits multiples' end, 'point', count(*),
    count(*) filter (where public._secp_sum(u, v, r.x, r.y) is not distinct from case when q.k is null then null else array[q.x, q.y] end)
  from generate_series(0, 8) u, generate_series(0, 8) v, v_point r left join lateral (select * from v_point q where q.k = u + v * r.k) q on true where abs(r.k) <= 9 group by 2;

-- Les huit adresses d'exemple de la norme EIP-55 : majuscules et minuscules comptent.
insert into bilan select '2 bis. Écriture d''une adresse', 'exemples officiels EIP-55', 'texte exact', count(*), count(*) filter (where public._wallet_display(lower(x)) = x)
  from unnest(array['0x52908400098527886E0F7030069857D2E4169EE7', '0x8617E340B3D01FA5F11F306F4090FD50E238070D', '0xde709f2102306220921060314715629080e2fb77', '0x27b1fdb04752bbc536007a920d24acb045561c26',
    '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed', '0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359', '0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB', '0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb']) x;

create temp table essai as select *, public._wallet_signer(convert_from(decode(message, 'hex'), 'UTF8'), signature) as trouve from v_sign;
alter table essai add column juste boolean;
update essai set juste = case attendu when 'oui' then trouve is not distinct from adresse when 'non' then trouve is distinct from adresse when 'nul' then trouve is null else false end;
insert into bilan select '3. Signatures', genre, case attendu when 'oui' then 'acceptée' else 'refusée' end, count(*), count(*) filter (where juste) from essai group by genre, attendu;
\pset footer off
select partie, genre, attendu, total, justes, total - justes as faux from bilan order by partie, attendu, genre;
select count(*) filter (where attendu = 'oui') as a_accepter, count(*) filter (where attendu = 'oui' and trouve = adresse) as acceptees, count(*) filter (where attendu <> 'oui') as a_refuser,
  count(*) filter (where attendu <> 'oui' and trouve is distinct from adresse) as refusees, count(*) filter (where attendu = 'oui' and right(signature, 2) in ('1b', '1B', '00')) as y_pair, count(*) filter (where attendu = 'oui' and right(signature, 2) in ('1c', '1C', '01')) as y_impair from essai;
do $$
declare v_bad int; v_total int;
begin
  select sum(total - justes), sum(total) into v_bad, v_total from bilan;
  -- Un fichier de vecteurs vide ou tronqué ne doit pas passer pour une réussite.
  if (select count(*) from v_hash) < 256 or (select count(*) from essai where attendu = 'oui') < 1000 or (select count(*) from essai where attendu <> 'oui') < 800 then raise exception 'ECHEC : vecteurs manquants'; end if;
  if v_bad is distinct from 0 then raise exception 'ECHEC : % écart(s) sur %. Abandonner le calcul en SQL : plan de repli.', v_bad, v_total; end if;
  raise notice 'LES % VERIFICATIONS PASSENT', v_total;
end $$;
rollback;
