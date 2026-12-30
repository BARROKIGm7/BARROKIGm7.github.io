-- =====================================================================
--  WAPPπY (wappity) — PROPOSITION, À NE PAS LANCER : rattacher un portefeuille à un compte (Ajout 24)
--  À relire par Eykem. Ce fichier n'est pas une migration : il recevra son numéro le jour où Eykem l'accepte.
--  Explications : docs/PORTEFEUILLES.md.
--
--  RIEN N'EST ENREGISTRÉ après le lancement : l'interrupteur « wallet_link_open » naît coupé. On l'ouvre seulement
--  quand les règles et la page Confidentialité annoncent l'adresse publique, et que les membres les ont acceptées.
--
--  - l'interrupteur se pilote depuis l'observatoire (« Réglages »), jamais dans le code ;
--  - ce n'est PAS un moyen de connexion : le membre est déjà connecté par Discord ou par email ;
--  - la base écrit elle-même le message EIP-4361 (domaine, date, nombre à usage unique, pseudo) et le garde ;
--  - elle retrouve l'adresse à partir de la signature, sans aucun service extérieur ;
--  - elle garde l'ADRESSE PUBLIQUE seulement. Ni clé, ni signature ;
--  - une adresse appartient à un seul compte ; cinq au plus par membre ;
--  - portefeuilles à clé classique seulement. Un portefeuille « contrat » (à clé d'accès, à plusieurs signatures) signe
--    autrement : il faudrait lire la chaîne. Il est refusé, jamais accepté par erreur.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. LES TABLES : fermées à tous, lues et écrites seulement par les fonctions ci-dessous
-- ---------------------------------------------------------------------
create table if not exists public.wallets (
  address    text primary key check (address ~ '^0x[0-9a-f]{40}$'),      -- clé primaire : un seul compte par adresse
  user_id    uuid not null references auth.users (id) on delete cascade,
  main       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists wallets_user_idx on public.wallets (user_id);
create unique index if not exists wallets_one_main on public.wallets (user_id) where main;

-- Les demandes : le message exact à signer. Effacées après un jour.
create table if not exists public.wallet_challenges (
  nonce      text primary key check (nonce ~ '^[0-9a-f]{32}$'),
  user_id    uuid not null references auth.users (id) on delete cascade,
  address    text not null check (address ~ '^0x[0-9a-f]{40}$'),
  message    text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz
);
create index if not exists wallet_challenges_user_idx on public.wallet_challenges (user_id, created_at desc);

alter table public.wallets enable row level security;
alter table public.wallet_challenges enable row level security;
revoke all on public.wallets, public.wallet_challenges from public, anon, authenticated;

-- Deux réglages : l'interrupteur, coupé, et le réseau écrit dans le message. 84532 : Base Sepolia, réseau de test. 8453 : Base, le vrai.
-- Changer de réseau :  update public.settings set value = '8453', updated_at = now() where key = 'wallet_chain_id';
insert into public.settings (key, value) values ('wallet_link_open', 'false'), ('wallet_chain_id', '84532') on conflict (key) do nothing;

-- ---------------------------------------------------------------------
-- 2. LE CALCUL : Keccak-256 et secp256k1. Aucun secret ici : on vérifie, on ne signe jamais.
-- ---------------------------------------------------------------------
create or replace function public._keccak256(p bytea) returns bytea
language plpgsql immutable strict set search_path = pg_catalog as $$
declare
  rc constant text[] := array['0000000000000001','0000000000008082','800000000000808a','8000000080008000','000000000000808b','0000000080000001',
    '8000000080008081','8000000000008009','000000000000008a','0000000000000088','0000000080008009','000000008000000a','000000008000808b',
    '800000000000008b','8000000000008089','8000000000008003','8000000000008002','8000000000000080','000000000000800a','800000008000000a',
    '8000000080008081','8000000000008080','0000000080000001','8000000080008008'];
  rot constant int[] := array[0,1,62,28,27,36,44,6,55,20,3,10,43,25,39,41,45,15,21,8,18,2,61,56,14];
  a bit(64)[] := array_fill(0::bit(64), array[25]);      -- a[1 + x + 5y]
  b bit(64)[]; c bit(64)[]; d bit(64);
  m bytea; pad int; lane bytea; hx text; o bytea := ''; k int; n int;
begin
  pad := 136 - length(p) % 136;                          -- bourrage de Keccak (01 … 80), pas celui de SHA-3
  m := p || decode(repeat('00', pad), 'hex');
  m := set_byte(m, length(p), 1);
  m := set_byte(m, length(m) - 1, get_byte(m, length(m) - 1) | 128);
  for blk in 0 .. length(m) / 136 - 1 loop
    for i in 0 .. 16 loop
      lane := substr(m, blk * 136 + i * 8 + 1, 8); hx := '';
      for j in reverse 7 .. 0 loop hx := hx || lpad(to_hex(get_byte(lane, j)), 2, '0'); end loop;
      a[i + 1] := a[i + 1] # ('x' || hx)::bit(64);
    end loop;
    for r in 1 .. 24 loop
      c := array[]::bit(64)[];
      for x in 1 .. 5 loop c[x] := a[x] # a[x + 5] # a[x + 10] # a[x + 15] # a[x + 20]; end loop;
      for x in 1 .. 5 loop
        k := x % 5 + 1;
        d := c[(x + 3) % 5 + 1] # ((c[k] << 1) | (c[k] >> 63));
        for y in 0 .. 4 loop a[x + 5 * y] := a[x + 5 * y] # d; end loop;
      end loop;
      b := a;
      for x in 0 .. 4 loop for y in 0 .. 4 loop
        k := 1 + x + 5 * y; n := rot[k];
        b[1 + y + 5 * ((2 * x + 3 * y) % 5)] := case when n = 0 then a[k] else (a[k] << n) | (a[k] >> (64 - n)) end;
      end loop; end loop;
      for y in 0 .. 4 loop for x in 0 .. 4 loop
        a[1 + x + 5 * y] := b[1 + x + 5 * y] # ((~ b[1 + (x + 1) % 5 + 5 * y]) & b[1 + (x + 2) % 5 + 5 * y]);
      end loop; end loop;
      a[1] := a[1] # ('x' || rc[r])::bit(64);
    end loop;
  end loop;
  for i in 1 .. 4 loop
    hx := lpad(to_hex(a[i]::bigint), 16, '0');
    for j in reverse 7 .. 0 loop o := o || decode(substr(hx, j * 2 + 1, 2), 'hex'); end loop;
  end loop;
  return o;
end $$;

create or replace function public._hex_number(p text) returns numeric
language plpgsql immutable strict set search_path = pg_catalog as $$
declare v numeric := 0;
begin
  for i in 0 .. length(p) / 8 - 1 loop v := v * 4294967296 + ('x' || substr(p, i * 8 + 1, 8))::bit(32)::bigint; end loop;
  return v;
end $$;
create or replace function public._number_hex(p numeric) returns text
language plpgsql immutable strict set search_path = pg_catalog as $$
declare v numeric := p; o text := '';
begin
  for i in 1 .. 8 loop o := lpad(to_hex((v % 4294967296)::bigint), 8, '0') || o; v := div(v, 4294967296); end loop;
  return o;
end $$;
-- Inverse modulo un nombre premier, par l'algorithme d'Euclide.
create or replace function public._mod_inverse(p numeric, m numeric) returns numeric
language plpgsql immutable strict set search_path = pg_catalog as $$
declare a numeric := p % m; b numeric := m; x numeric := 1; y numeric := 0; q numeric; t numeric;
begin
  while a > 1 loop q := div(b, a); t := b - q * a; b := a; a := t; t := y - q * x; y := x; x := t; end loop;
  if a = 0 then return null; end if;
  return ((x % m) + m) % m;
end $$;
-- u·G + v·R sur secp256k1. Rend {x, y}, ou vide pour le point à l'infini.
create or replace function public._secp_sum(u numeric, v numeric, rx numeric, ry numeric) returns numeric[]
language plpgsql immutable strict set search_path = pg_catalog, public as $$
declare
  p constant numeric := 115792089237316195423570985008687907853269984665640564039457584007908834671663;
  gx constant numeric := 55066263022277343669578718895168534326250603453777594175500187360389116729240;
  gy constant numeric := 32670510020758816978083085130507043184471273380659243275938904335757337482424;
  sx numeric; sy numeric; l numeric; uh text := _number_hex(u); vh text := _number_hex(v); ub text := ''; vb text := '';
  x numeric := 0; y numeric := 1; z numeric := 0;              -- coordonnées jacobiennes ; z = 0 : infini
  qx numeric; qy numeric; a numeric; b numeric; c numeric; h numeric; r numeric; hh numeric; hhh numeric; t numeric;
begin
  -- G + R, calculé une fois.
  if gx <> rx then l := ((ry - gy + p) % p) * _mod_inverse((rx - gx + p) % p, p) % p;
  elsif gy = ry then l := 3 * gx * gx * _mod_inverse(2 * gy, p) % p; end if;
  if l is not null then sx := (l * l - gx - rx + 2 * p) % p; sy := (l * ((gx - sx + p) % p) - gy + p) % p; end if;
  for i in 0 .. 7 loop
    ub := ub || ('x' || substr(uh, i * 8 + 1, 8))::bit(32)::text;
    vb := vb || ('x' || substr(vh, i * 8 + 1, 8))::bit(32)::text;
  end loop;
  for i in 1 .. 256 loop
    if z <> 0 then                                             -- doublement
      a := x * x % p; b := y * y % p; c := b * b % p; t := 4 * x * b % p; h := 3 * a % p;
      z := 2 * y * z % p; x := (h * h - 2 * t + 2 * p) % p; y := (h * ((t - x + p) % p) - 8 * c + 8 * p) % p;
    end if;
    case substr(ub, i, 1) || substr(vb, i, 1)
      when '00' then continue;
      when '10' then qx := gx; qy := gy;
      when '01' then qx := rx; qy := ry;
      else qx := sx; qy := sy; if qx is null then continue; end if;
    end case;
    if z = 0 then x := qx; y := qy; z := 1; continue; end if;
    a := z * z % p;                                            -- addition d'un point affine
    h := (qx * a - x + p) % p; r := (qy * (a * z % p) - y + p) % p;
    if h = 0 then
      if r <> 0 then z := 0; continue; end if;
      a := x * x % p; b := y * y % p; c := b * b % p; t := 4 * x * b % p; h := 3 * a % p;
      z := 2 * y * z % p; x := (h * h - 2 * t + 2 * p) % p; y := (h * ((t - x + p) % p) - 8 * c + 8 * p) % p; continue;
    end if;
    hh := h * h % p; hhh := hh * h % p; t := x * hh % p;
    z := z * h % p;
    x := (r * r - hhh - 2 * t + 3 * p) % p;
    y := (r * ((t - x + p) % p) - y * hhh % p + p) % p;
  end loop;
  if z = 0 then return null; end if;
  a := _mod_inverse(z, p); b := a * a % p;
  return array[x * b % p, y * (b * a % p) % p];
end $$;

-- L'adresse qui a signé ce texte (« personal_sign »), ou vide si la signature n'est pas valable.
create or replace function public._wallet_signer(p_message text, p_signature text) returns text
language plpgsql immutable strict set search_path = pg_catalog, public as $$
declare
  p constant numeric := 115792089237316195423570985008687907853269984665640564039457584007908834671663;
  n constant numeric := 115792089237316195423570985008687907852837564279074904382605163141518161494337;
  sig text := lower(p_signature); body bytea := convert_to(p_message, 'UTF8');
  r numeric; s numeric; v int; e numeric; k numeric; y numeric := 1; base numeric; ri numeric; q numeric[];
begin
  if sig !~ '^0x[0-9a-f]{130}$' then return null; end if;
  r := _hex_number(substr(sig, 3, 64)); s := _hex_number(substr(sig, 67, 64)); v := get_byte(decode(substr(sig, 131, 2), 'hex'), 0);
  if v >= 27 then v := v - 27; end if;
  if v not in (0, 1) or r = 0 or r >= n or s = 0 or s > div(n, 2) then return null; end if;
  -- y² = x³ + 7 : racine carrée par puissance (p + 1) / 4, puis contrôle.
  base := (r * r % p * r + 7) % p; k := div(p + 1, 4); e := base;
  while k > 0 loop if k % 2 = 1 then y := y * e % p; end if; e := e * e % p; k := div(k, 2); end loop;
  if y * y % p <> base then return null; end if;
  if y % 2 <> v then y := p - y; end if;
  e := _hex_number(encode(_keccak256(decode('19', 'hex') || convert_to('Ethereum Signed Message:' || chr(10) || length(body), 'UTF8') || body), 'hex'));
  ri := _mod_inverse(r, n);
  q := _secp_sum((n - e % n) % n * ri % n, s * ri % n, r, y);
  if q is null then return null; end if;
  return '0x' || right(encode(_keccak256(decode(_number_hex(q[1]) || _number_hex(q[2]), 'hex')), 'hex'), 40);
end $$;

-- Écriture officielle d'une adresse (EIP-55) : les majuscules servent de contrôle.
create or replace function public._wallet_display(p_address text) returns text
language sql immutable strict set search_path = pg_catalog, public as $$
  -- « materialized » : sans ce mot, PostgreSQL recalcule l'empreinte pour chaque lettre (23 ms au lieu de 2 par adresse, mesuré).
  with t as materialized (select substr(lower(p_address), 3) as a, encode(public._keccak256(convert_to(substr(lower(p_address), 3), 'UTF8')), 'hex') as h)
  select '0x' || string_agg(case when substr(h, i, 1) >= '8' then upper(substr(a, i, 1)) else substr(a, i, 1) end, '' order by i) from t, generate_series(1, 40) i;
$$;
revoke execute on function public._keccak256(bytea), public._hex_number(text), public._number_hex(numeric), public._mod_inverse(numeric, numeric),
  public._secp_sum(numeric, numeric, numeric, numeric), public._wallet_signer(text, text), public._wallet_display(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. DEMANDER : la base écrit le message que le portefeuille affichera
-- ---------------------------------------------------------------------
-- 5 demandes par minute, 20 par jour. La réponse ne dit jamais si l'adresse est déjà connue.
create or replace function public.wallet_challenge(p_address text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid uuid := auth.uid(); v_address text := lower(btrim(coalesce(p_address, ''))); v_name text; v_now timestamptz := date_trunc('second', now());
  v_nonce text := encode(extensions.gen_random_bytes(16), 'hex'); v_message text;
  v_chain text := (select value #>> '{}' from public.settings where key = 'wallet_chain_id');
begin
  if not public.is_active_user() then raise exception 'compte actif et règles acceptées nécessaires'; end if;
  if coalesce((select value from public.settings where key = 'wallet_link_open'), 'false'::jsonb) <> 'true'::jsonb then raise exception 'Le rattachement d''un portefeuille n''est pas encore ouvert.'; end if;
  if v_chain is null or v_chain !~ '^[1-9][0-9]{0,15}$' then raise exception 'Le réseau n''est pas réglé.'; end if;   -- jamais de réseau deviné
  if v_address !~ '^0x[0-9a-f]{40}$' then raise exception 'Cette adresse n''a pas la bonne forme.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('wappity_portefeuille' || v_uid::text, 24));
  delete from public.wallet_challenges where created_at < now() - interval '1 day';
  if (select count(*) from public.wallet_challenges where user_id = v_uid and created_at > now() - interval '1 minute') >= 5
     or (select count(*) from public.wallet_challenges where user_id = v_uid) >= 20 then
    raise exception 'Trop de demandes. Attends un peu avant de recommencer.';
  end if;
  select username into v_name from public.profiles where id = v_uid;
  -- Format EIP-4361. La première ligne est imposée mot pour mot par la norme, même si ce n'est pas une connexion. La phrase libre le dit
  -- donc tout de suite, et le portefeuille est tenu de l'afficher. Ni accent ni π : la norme les interdit.
  v_message := 'barrokigm7.github.io wants you to sign in with your Ethereum account:' || chr(10) || public._wallet_display(v_address) || chr(10) || chr(10)
    || 'CECI N''EST PAS UNE CONNEXION. Rattacher cette adresse au compte WAPPITY ' || v_name || '. Gratuit. Aucun paiement, aucune autorisation de depense.' || chr(10) || chr(10)
    || 'URI: https://barrokigm7.github.io/' || chr(10) || 'Version: 1' || chr(10) || 'Chain ID: ' || v_chain || chr(10) || 'Nonce: ' || v_nonce || chr(10)
    || 'Issued At: ' || to_char(v_now at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') || chr(10)
    || 'Expiration Time: ' || to_char((v_now + interval '5 minutes') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  insert into public.wallet_challenges (nonce, user_id, address, message, expires_at) values (v_nonce, v_uid, v_address, v_message, v_now + interval '5 minutes');
  return jsonb_build_object('nonce', v_nonce, 'message', v_message);
end $$;

-- ---------------------------------------------------------------------
-- 4. RATTACHER : une demande, un seul essai
-- ---------------------------------------------------------------------
-- Rend un état au lieu d'une erreur : une erreur annulerait tout, et la demande ratée pourrait resservir.
create or replace function public.link_wallet(p_nonce text, p_signature text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_ask public.wallet_challenges; v_owner uuid;
begin
  if not public.is_active_user() then raise exception 'compte actif et règles acceptées nécessaires'; end if;
  if coalesce((select value from public.settings where key = 'wallet_link_open'), 'false'::jsonb) <> 'true'::jsonb then raise exception 'Le rattachement d''un portefeuille n''est pas encore ouvert.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('wappity_portefeuille' || v_uid::text, 24));
  -- Seulement une demande de CE membre, jamais utilisée, encore valable. Elle est brûlée ici, avant tout calcul.
  update public.wallet_challenges set used_at = now()
   where nonce = p_nonce and user_id = v_uid and used_at is null and expires_at > now() returning * into v_ask;
  if not found then return jsonb_build_object('ok', false, 'motif', 'Cette demande n''est plus valable. Recommence.'); end if;
  if public._wallet_signer(v_ask.message, coalesce(p_signature, '')) is distinct from v_ask.address then
    return jsonb_build_object('ok', false, 'motif', 'La signature ne vient pas de cette adresse.');
  end if;
  if (select count(*) from public.wallets where user_id = v_uid and address <> v_ask.address) >= 5 then
    return jsonb_build_object('ok', false, 'motif', 'Cinq adresses au plus. Détaches-en une d''abord.');
  end if;
  insert into public.wallets (address, user_id, main) values (v_ask.address, v_uid, not exists (select 1 from public.wallets where user_id = v_uid))
    on conflict (address) do nothing;
  select user_id into v_owner from public.wallets where address = v_ask.address;
  -- À ce stade, la personne a prouvé qu'elle tient l'adresse : on peut lui dire la vérité.
  if v_owner is distinct from v_uid then return jsonb_build_object('ok', false, 'motif', 'Cette adresse est déjà rattachée à un autre compte. Détache-la d''abord là-bas.'); end if;
  return jsonb_build_object('ok', true, 'adresse', public._wallet_display(v_ask.address));
end $$;

-- ---------------------------------------------------------------------
-- 5. SES ADRESSES : lire, choisir la principale, détacher une ou toutes
-- ---------------------------------------------------------------------
create or replace function public.my_wallets() returns table (address text, main boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select public._wallet_display(w.address), w.main, w.created_at from public.wallets w where w.user_id = auth.uid() order by w.main desc, w.created_at, w.address;
$$;

create or replace function public.set_main_wallet(p_address text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if not public.is_active_user() then raise exception 'compte actif et règles acceptées nécessaires'; end if;
  perform pg_advisory_xact_lock(hashtextextended('wappity_portefeuille' || v_uid::text, 24));
  if not exists (select 1 from public.wallets w where w.address = lower(p_address) and w.user_id = v_uid) then return false; end if;
  update public.wallets set main = false where user_id = v_uid and main;
  update public.wallets set main = true where user_id = v_uid and address = lower(p_address);
  return true;
end $$;

-- Sans adresse : toutes. Détacher reste possible même quand l'interrupteur est coupé ou le compte suspendu.
create or replace function public.unlink_wallet(p_address text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_count integer;
begin
  if v_uid is null then raise exception 'connexion nécessaire'; end if;
  perform pg_advisory_xact_lock(hashtextextended('wappity_portefeuille' || v_uid::text, 24));
  delete from public.wallets where user_id = v_uid and (p_address is null or address = lower(p_address));
  get diagnostics v_count = row_count;
  -- Les demandes en attente sont brûlées, pas effacées : elles comptent encore dans la limite du jour.
  update public.wallet_challenges set used_at = now() where user_id = v_uid and used_at is null and (p_address is null or address = lower(p_address));
  update public.wallets set main = true
   where address = (select w.address from public.wallets w where w.user_id = v_uid order by w.created_at, w.address limit 1)
     and not exists (select 1 from public.wallets w where w.user_id = v_uid and w.main);
  return v_count;
end $$;

revoke execute on function public.wallet_challenge(text), public.link_wallet(text, text), public.my_wallets(), public.set_main_wallet(text), public.unlink_wallet(text) from public, anon;
grant  execute on function public.wallet_challenge(text), public.link_wallet(text, text), public.my_wallets(), public.set_main_wallet(text), public.unlink_wallet(text) to authenticated;

-- ---------------------------------------------------------------------
-- 6. L'OBSERVATOIRE : l'interrupteur, réservé à l'admin avec double authentification, et noté au journal
-- ---------------------------------------------------------------------
-- Des totaux seulement : l'admin ne voit ici ni une adresse, ni à qui elle est.
create or replace function public.admin_wallets() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return jsonb_build_object('open', coalesce((select value from public.settings where key = 'wallet_link_open'), 'false'::jsonb) = 'true'::jsonb,
    'chain', (select value #>> '{}' from public.settings where key = 'wallet_chain_id'),
    'addresses', (select count(*) from public.wallets), 'members', (select count(distinct user_id) from public.wallets));
end $$;

-- Ouvrir demande de confirmer que les membres sont prévenus. Couper est immédiat, n'efface rien, et laisse chacun détacher ses adresses.
create or replace function public.admin_set_wallet_link(p_on boolean, p_announced boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  if p_on is null then raise exception 'choix manquant'; end if;
  if p_on and p_announced is not true then raise exception 'Confirme d''abord que les règles et la page Confidentialité annoncent l''adresse publique.'; end if;
  insert into public.settings (key, value) values ('wallet_link_open', to_jsonb(p_on))
    on conflict (key) do update set value = excluded.value, updated_at = now();
  perform public._log_admin('rattachement des portefeuilles ' || case when p_on then 'ouvert' else 'coupé' end);
end $$;
revoke execute on function public.admin_wallets(), public.admin_set_wallet_link(boolean, boolean) from public, anon;
grant  execute on function public.admin_wallets(), public.admin_set_wallet_link(boolean, boolean) to authenticated;

commit;
