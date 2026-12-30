-- Test de la PROPOSITION portefeuilles.sql : un membre ne peut pas rattacher l'adresse d'un autre, même depuis la console.
-- Seulement sur une base locale jetable. Rien n'est gardé (rollback). Les clés ci-dessous sont tirées au hasard à chaque essai.
\set ON_ERROR_STOP 1
create or replace function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', p::text, true); execute 'set local role authenticated'; end $$;
create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin if cond then raise notice 'OK  %', label; else raise exception 'ECHEC: %', label; end if; end $$;
create or replace function pg_temp.refuse(sql text, message text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if strpos(sqlerrm, message) = 0 then raise exception 'ECHEC: % (message reçu : %)', label, sqlerrm; end if;
    raise notice 'OK  %', label; return; end;
  raise exception 'ECHEC attendu un refus: %', label;
end $$;
-- Le portefeuille du test : une clé, son adresse, sa signature. N'existe que dans ce test (security definer : appelle les calculs fermés).
create or replace function pg_temp.g(k numeric) returns numeric[] language sql security definer as $$
  select public._secp_sum(k, 0, 55066263022277343669578718895168534326250603453777594175500187360389116729240, 32670510020758816978083085130507043184471273380659243275938904335757337482424) $$;
create or replace function pg_temp.addr(d numeric) returns text language sql security definer as $$
  select '0x' || right(encode(public._keccak256(decode(public._number_hex(q[1]) || public._number_hex(q[2]), 'hex')), 'hex'), 40) from (select pg_temp.g(d) q) t $$;
create or replace function pg_temp.sign(d numeric, msg text, high boolean default false) returns text language plpgsql security definer as $$
declare n constant numeric := 115792089237316195423570985008687907852837564279074904382605163141518161494337;
  k numeric := public._hex_number(encode(sha256(convert_to(d::text || msg, 'UTF8')), 'hex')) % n; q numeric[] := pg_temp.g(k); b bytea := convert_to(msg, 'UTF8'); z numeric; s numeric; v int := (q[2] % 2)::int;
begin
  z := public._hex_number(encode(public._keccak256('\x19'::bytea || convert_to('Ethereum Signed Message:' || chr(10) || length(b), 'UTF8') || b), 'hex'));
  s := public._mod_inverse(k, n) * ((z + q[1] * d) % n) % n;
  if (s > div(n, 2)) <> high then s := n - s; v := 1 - v; end if;
  return '0x' || public._number_hex(q[1]) || public._number_hex(s) || to_hex(27 + v);
end $$;
begin;
insert into auth.users (id, email, raw_user_meta_data) values
 ('a2400000-0000-0000-0000-00000000000a', 'w1@test.local', '{"username":"pf_victime"}'), ('b2400000-0000-0000-0000-00000000000b', 'w2@test.local', '{"username":"pf_voleur"}'),
 ('c2400000-0000-0000-0000-00000000000c', 'w3@test.local', '{"username":"pf_sansregles"}');
update public.profiles set policy_version = public._policy_version(), policy_accepted_at = now() where username in ('pf_victime', 'pf_voleur');
create temp table w (who text, d numeric, a text); create temp table r (k text primary key, j jsonb); grant all on w, r to authenticated;
insert into w select who, d, pg_temp.addr(d) from (select who, public._hex_number(encode(sha256(convert_to(gen_random_uuid()::text || who, 'UTF8')), 'hex')) % 115792089237316195423570985008687907852837564279074904382605163141518161494336 + 1 d
  from unnest(array['victime', 'voleur', 'v2', 'v3', 'v4', 'v5', 'v6']) who) t;
\set A 'a2400000-0000-0000-0000-00000000000a'
\set B 'b2400000-0000-0000-0000-00000000000b'

select pg_temp.as_user(:'A');
select pg_temp.refuse($q$ select public.wallet_challenge((select a from w where who = 'victime')) $q$, 'pas encore ouvert', 'interrupteur coupé par défaut');
select pg_temp.refuse($q$ select public.link_wallet('x', 'x') $q$, 'pas encore ouvert', 'interrupteur coupé : signature refusée aussi');
reset role; update public.settings set value = 'true' where key = 'wallet_link_open';

-- 1. Le chemin normal
select pg_temp.as_user(:'A');
insert into r select 'a1', public.wallet_challenge((select a from w where who = 'victime'));
select pg_temp.check((select j ->> 'message' like 'barrokigm7.github.io wants you to sign in with your Ethereum account:%' and strpos(j ->> 'message', 'Nonce: ' || (j ->> 'nonce')) > 0
  and strpos(j ->> 'message', 'Issued At: ') > 0 and strpos(j ->> 'message', 'compte WAPPITY pf_victime.') > 0 and j ->> 'message' !~ '[^\x20-\x7e\n]' from r where k = 'a1'), 'message : domaine, date, nombre à usage unique, pseudo, sans accent');
select pg_temp.check((select split_part(j ->> 'message', chr(10), 4) like 'CECI N''EST PAS UNE CONNEXION. Rattacher cette adresse au compte WAPPITY pf_victime.%' from r where k = 'a1'), 'la première phrase libre dit que ce n''est pas une connexion');

-- 2. LE VOLEUR, avec tous les appels possibles depuis la console
select pg_temp.as_user(:'B');
insert into r select 'b1', public.wallet_challenge((select a from w where who = 'victime'));
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'b1'), pg_temp.sign((select d from w where who = 'voleur'), (select j ->> 'message' from r where k = 'b1'))) ->> 'motif') like 'La signature ne vient pas%', 'adresse de la victime signée par le voleur : refusée');
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'a1'), pg_temp.sign((select d from w where who = 'victime'), (select j ->> 'message' from r where k = 'a1'))) ->> 'motif') like 'Cette demande n''est plus valable%', 'demande ET signature volées à la victime : refusées sur un autre compte');
insert into r select 'b2', public.wallet_challenge((select a from w where who = 'victime'));
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'b2'), pg_temp.sign((select d from w where who = 'victime'), (select j ->> 'message' from r where k = 'a1'))) ->> 'ok') = 'false', 'signature de la victime rejouée sur la demande du voleur : refusée');
insert into r select 'b3', public.wallet_challenge((select a from w where who = 'voleur'));
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'b3'), pg_temp.sign((select d from w where who = 'voleur'), (select j ->> 'message' from r where k = 'b3'))) ->> 'ok') = 'true', 'sa propre adresse : acceptée');
select pg_temp.refuse($q$ insert into public.wallets (address, user_id) select a, auth.uid() from w where who = 'victime' $q$, 'permission denied', 'écriture directe : refusée');
select pg_temp.refuse($q$ update public.wallets set address = (select a from w where who = 'victime') $q$, 'permission denied', 'modification directe : refusée');
select pg_temp.refuse($q$ select * from public.wallets $q$, 'permission denied', 'lecture des adresses des autres : refusée');
select pg_temp.refuse($q$ update public.wallet_challenges set user_id = auth.uid() $q$, 'permission denied', 'vol d''une demande : refusé');
select pg_temp.refuse($q$ select message from public.wallet_challenges $q$, 'permission denied', 'lecture des demandes : refusée');
select pg_temp.refuse($q$ select public._wallet_signer('a', 'b') $q$, 'permission denied', 'calculs internes : fermés');

-- 3. La victime n'a rien perdu : sa demande vaut encore, une seule fois
select pg_temp.as_user(:'A');
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'a1'), pg_temp.sign((select d from w where who = 'victime'), (select j ->> 'message' from r where k = 'a1'))) ->> 'ok') = 'true', 'la victime rattache la sienne');
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'a1'), pg_temp.sign((select d from w where who = 'victime'), (select j ->> 'message' from r where k = 'a1'))) ->> 'ok') = 'false', 'même signature une deuxième fois : refusée');
select pg_temp.check((select count(*) = 1 and bool_and(main) and bool_and(lower(address) = (select a from w where who = 'victime')) from public.my_wallets()), 'elle voit la sienne seulement, principale');
-- Même si le voleur avait la clé, une adresse déjà rattachée ne change pas de compte.
select pg_temp.as_user(:'B');
insert into r select 'b4', public.wallet_challenge((select a from w where who = 'victime'));
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'b4'), pg_temp.sign((select d from w where who = 'victime'), (select j ->> 'message' from r where k = 'b4'))) ->> 'motif') like '%déjà rattachée à un autre compte%', 'une adresse, un seul compte');
select pg_temp.check(public.unlink_wallet((select a from w where who = 'victime')) = 0 and not public.set_main_wallet((select a from w where who = 'victime')), 'le voleur ne peut ni la détacher ni la choisir');
reset role;
select pg_temp.check((select user_id = :'A' from public.wallets where address = (select a from w where who = 'victime')), 'dans la table : toujours à la victime');

-- 4. Un seul essai, cinq minutes, signature sous une seule forme
update public.wallet_challenges set created_at = created_at - interval '2 minutes';
select pg_temp.as_user(:'A');
insert into r select 'a2', public.wallet_challenge((select a from w where who = 'v2'));
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'a2'), '0x00') ->> 'ok') = 'false', 'signature illisible : refusée');
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'a2'), pg_temp.sign((select d from w where who = 'v2'), (select j ->> 'message' from r where k = 'a2'))) ->> 'motif') like 'Cette demande n''est plus valable%', 'une demande ratée est brûlée');
insert into r select 'a3', public.wallet_challenge((select a from w where who = 'v2'));
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'a3'), pg_temp.sign((select d from w where who = 'v2'), (select j ->> 'message' from r where k = 'a3'), true)) ->> 'ok') = 'false', 'double de la signature (s haut) : refusé');
insert into r select 'a4', public.wallet_challenge((select a from w where who = 'v2'));
reset role; update public.wallet_challenges set expires_at = now() where nonce = (select j ->> 'nonce' from r where k = 'a4'); select pg_temp.as_user(:'A');
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'a4'), pg_temp.sign((select d from w where who = 'v2'), (select j ->> 'message' from r where k = 'a4'))) ->> 'ok') = 'false', 'après cinq minutes : refusée');

-- 5. Plusieurs adresses, une principale, cinq au plus, détacher
do $$ declare x text; c jsonb; o jsonb; begin
  foreach x in array array['v2', 'v3', 'v4', 'v5', 'v6'] loop
    execute 'reset role'; update public.wallet_challenges set created_at = created_at - interval '2 minutes'; execute 'set local role authenticated';
    c := public.wallet_challenge((select a from w where who = x)); o := public.link_wallet(c ->> 'nonce', pg_temp.sign((select d from w where who = x), c ->> 'message'));
    perform pg_temp.check((o ->> 'ok')::boolean = (x <> 'v6'), 'adresse ' || x || case when x = 'v6' then ' : la sixième est refusée' else ' rattachée' end);
  end loop; end $$;
select public.set_main_wallet((select a from w where who = 'v3'));
select pg_temp.check((select count(*) = 1 and min(lower(address)) = (select a from w where who = 'v3') from public.my_wallets() where main), 'une seule principale, au choix');
select pg_temp.check(public.unlink_wallet((select a from w where who = 'v3')) = 1, 'une adresse détachée');
select pg_temp.check((select count(*) = 4 and count(*) filter (where main) = 1 from public.my_wallets()), 'principale détachée : une autre prend sa place');
reset role; update public.settings set value = 'false' where key = 'wallet_link_open'; select pg_temp.as_user(:'A');
select pg_temp.check(public.unlink_wallet() = 4, 'tout détacher');
select pg_temp.check((select count(*) = 0 from public.my_wallets()), 'toutes détachées, même interrupteur coupé');
reset role; update public.settings set value = 'true' where key = 'wallet_link_open';
select pg_temp.check((select count(*) = 1 from public.wallets), 'celle de l''autre membre n''a pas bougé');

-- 6. Limites, visiteur, règles non acceptées
delete from public.wallet_challenges; select pg_temp.as_user(:'A');
do $$ begin for i in 1 .. 5 loop perform public.wallet_challenge((select a from w where who = 'v2')); end loop; end $$;
select pg_temp.refuse($q$ select public.wallet_challenge((select a from w where who = 'v2')) $q$, 'Trop de demandes', 'cinq demandes par minute');
select public.unlink_wallet();
select pg_temp.refuse($q$ select public.wallet_challenge((select a from w where who = 'v2')) $q$, 'Trop de demandes', 'détacher ne remet pas la limite à zéro');
reset role;
do $$ begin for i in 1 .. 3 loop
  update public.wallet_challenges set created_at = created_at - interval '2 minutes'; perform pg_temp.as_user('a2400000-0000-0000-0000-00000000000a');
  for j in 1 .. 5 loop perform public.wallet_challenge((select a from w where who = 'v2')); end loop; execute 'reset role'; end loop; end $$;
update public.wallet_challenges set created_at = created_at - interval '2 minutes'; select pg_temp.as_user(:'A');
select pg_temp.refuse($q$ select public.wallet_challenge((select a from w where who = 'v2')) $q$, 'Trop de demandes', 'vingt demandes par jour');
select pg_temp.as_user('c2400000-0000-0000-0000-00000000000c');
select pg_temp.refuse($q$ select public.wallet_challenge((select a from w where who = 'v2')) $q$, 'règles acceptées', 'règles non acceptées : refusé');
reset role; set local role anon;
select pg_temp.refuse($q$ select public.wallet_challenge('0x') $q$, 'permission denied', 'visiteur : pas de demande');
select pg_temp.refuse($q$ select public.link_wallet('a', 'b') $q$, 'permission denied', 'visiteur : pas de rattachement');
select pg_temp.refuse($q$ select * from public.my_wallets() $q$, 'permission denied', 'visiteur : pas de lecture');
reset role;
-- 6 bis. Le réseau vient du réglage, sans toucher aux fonctions ; sans réglage valable, aucun message
delete from public.wallet_challenges; select pg_temp.as_user(:'A');
select pg_temp.check(strpos(public.wallet_challenge((select a from w where who = 'v2')) ->> 'message', chr(10) || 'Chain ID: 84532' || chr(10)) > 0, 'réseau par défaut : Base Sepolia, réseau de test');
select pg_temp.refuse($q$ update public.settings set value = '8453' where key = 'wallet_chain_id' $q$, 'permission denied', 'un membre ne change pas le réseau');
reset role; update public.settings set value = '8453' where key = 'wallet_chain_id'; select pg_temp.as_user(:'A');
select pg_temp.check(strpos(public.wallet_challenge((select a from w where who = 'v2')) ->> 'message', chr(10) || 'Chain ID: 8453' || chr(10)) > 0, 'réseau changé par le réglage seul');
reset role; update public.settings set value = '"1\nNonce: x"' where key = 'wallet_chain_id'; select pg_temp.as_user(:'A');
select pg_temp.refuse($q$ select public.wallet_challenge((select a from w where who = 'v2')) $q$, 'pas réglé', 'réglage abîmé : refusé');
reset role; delete from public.settings where key = 'wallet_chain_id'; select pg_temp.as_user(:'A');
select pg_temp.refuse($q$ select public.wallet_challenge((select a from w where who = 'v2')) $q$, 'pas réglé', 'réglage absent : refusé');
reset role;

-- 6 ter. L'adresse tapée en majuscules est la même adresse
insert into public.settings (key, value) values ('wallet_chain_id', '84532'); delete from public.wallet_challenges; select pg_temp.as_user(:'A');
insert into r select 'maj', public.wallet_challenge((select ' 0x' || upper(substr(a, 3)) || ' ' from w where who = 'v2'));
select pg_temp.check((public.link_wallet((select j ->> 'nonce' from r where k = 'maj'), pg_temp.sign((select d from w where who = 'v2'), (select j ->> 'message' from r where k = 'maj'))) ->> 'ok') = 'true', 'adresse en majuscules : rattachée');
select pg_temp.check((select count(*) = 1 and bool_and(lower(address) = (select a from w where who = 'v2')) from public.my_wallets()), 'rangée sous une seule écriture');
reset role;

-- 6 quater. L'interrupteur de l'observatoire
insert into auth.users (id, email, raw_user_meta_data) values ('d2400000-0000-0000-0000-00000000000d', 'w4@test.local', '{"username":"pf_admin"}');
update public.profiles set role = 'admin', policy_version = public._policy_version(), policy_accepted_at = now() where username = 'pf_admin';
update public.settings set value = 'false' where key = 'wallet_link_open';
select set_config('request.jwt.claim.aal', 'aal2', true), pg_temp.as_user(:'A');
select pg_temp.refuse($q$ select public.admin_set_wallet_link(true, true) $q$, 'Réservé à l''admin', 'un membre ne touche pas à l''interrupteur');
select pg_temp.refuse($q$ select public.admin_wallets() $q$, 'Réservé à l''admin', 'un membre ne lit pas son état');
select set_config('request.jwt.claim.aal', 'aal1', true), pg_temp.as_user('d2400000-0000-0000-0000-00000000000d');
select pg_temp.refuse($q$ select public.admin_set_wallet_link(true, true) $q$, 'Réservé à l''admin', 'admin sans double authentification : refusé');
select set_config('request.jwt.claim.aal', 'aal2', true);
select pg_temp.check(public.admin_wallets() = '{"open": false, "chain": "84532", "addresses": 2, "members": 2}', 'l''admin voit l''état, le réseau et des totaux, aucune adresse');
select pg_temp.refuse($q$ select public.admin_set_wallet_link(true) $q$, 'Confirme d''abord', 'ouvrir sans confirmer : refusé');
select public.admin_set_wallet_link(true, true);
select pg_temp.check((public.admin_wallets() ->> 'open')::boolean, 'ouvert depuis l''observatoire');
select pg_temp.as_user(:'A');
select pg_temp.check(public.wallet_challenge((select a from w where who = 'v3')) ? 'message', 'ouvert : le membre peut demander');
select pg_temp.as_user('d2400000-0000-0000-0000-00000000000d'); select public.admin_set_wallet_link(false);
select pg_temp.as_user(:'A');
select pg_temp.refuse($q$ select public.wallet_challenge((select a from w where who = 'v3')) $q$, 'pas encore ouvert', 'coupé : la base refuse');
select pg_temp.check((select count(*) = 1 from public.my_wallets()) and public.unlink_wallet() = 1, 'coupé : rien n''est effacé, détacher reste possible');
reset role;
select pg_temp.check((select array_agg(detail order by id) = array['rattachement des portefeuilles ouvert', 'rattachement des portefeuilles coupé'] from public.activity_log where user_id = 'd2400000-0000-0000-0000-00000000000d' and event = 'admin_action'), 'les deux gestes sont au journal');
set local role anon;
select pg_temp.refuse($q$ select public.admin_wallets() $q$, 'permission denied', 'visiteur : rien');
reset role;

-- 7. Le compte supprimé emporte ses adresses ; rien d'autre que l'adresse n'est gardé
delete from auth.users where id = :'B';
select pg_temp.check((select count(*) = 0 from public.wallets), 'compte supprimé : adresses effacées');
select pg_temp.check((select string_agg(column_name, ',' order by ordinal_position) = 'address,user_id,main,created_at' from information_schema.columns where table_schema = 'public' and table_name = 'wallets'), 'la table ne garde ni clé ni signature');
rollback;
\echo TOUS LES TESTS DES PORTEFEUILLES PASSENT
