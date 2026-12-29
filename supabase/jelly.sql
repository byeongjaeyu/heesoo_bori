-- ===================== 젤리 (유료 재화, 12/24) — 게임 src/features/jelly.js · 충전 src/features/pay.js =====================
-- 잔액은 여기(서버)에만 있음. 사기 hb_jelly_buy 는 supabase/fn 틀(물건표 = RULES.jelly.shop). 표는 정책 없이 RLS 만.
create table if not exists public.hb_wallet (
  user_id uuid primary key references auth.users(id) on delete cascade,
  paid int not null default 0 check (paid >= 0),   -- 충전한 젤리 (환불 대상)
  free int not null default 0 check (free >= 0),   -- 덤·쿠폰·선물
  updated_at timestamptz not null default now()
);
create table if not exists public.hb_wallet_log (
  id bigint generated always as identity primary key,
  user_id uuid not null, at timestamptz not null default now(),
  kind text not null,                               -- charge 충전 · buy 사기 · coupon 쿠폰 · gift 운영자 선물 · refund 환불
  ref text, req text,                               -- 주문 번호·물건 번호·쿠폰 코드 / 사기 요청 번호(두 번 안 빠지게)
  paid int not null default 0, free int not null default 0, bal int not null default 0
);
create unique index if not exists hb_wallet_log_req on public.hb_wallet_log (user_id, req) where req is not null;
create index if not exists hb_wallet_log_user on public.hb_wallet_log (user_id, at desc);
alter table public.hb_wallet enable row level security; alter table public.hb_wallet_log enable row level security;
revoke all on public.hb_wallet, public.hb_wallet_log from anon, authenticated;

-- 넣기·빼기 (서버 함수와 운영자만). 음수면 뺌 — 0 아래로는 안 내려감(에러)
create or replace function public.hb_wallet_add(p_user uuid, p_paid int, p_free int, p_kind text, p_ref text) returns void language plpgsql security definer set search_path = public as $$
declare w hb_wallet;
begin
  if p_user is null or (coalesce(p_paid, 0) = 0 and coalesce(p_free, 0) = 0) then return; end if;
  insert into hb_wallet (user_id) values (p_user) on conflict (user_id) do nothing;
  update hb_wallet set paid = paid + coalesce(p_paid, 0), free = free + coalesce(p_free, 0), updated_at = now() where user_id = p_user returning * into w;
  insert into hb_wallet_log (user_id, kind, ref, paid, free, bal) values (p_user, p_kind, p_ref, coalesce(p_paid, 0), coalesce(p_free, 0), w.paid + w.free);
end $$;
revoke all on function public.hb_wallet_add(uuid, int, int, text, text) from public, anon, authenticated;

-- 내 지갑 (used = 한 번이라도 젤리가 들어오거나 나간 적 있음 → 상점이 보임)
create or replace function public.hb_jelly_mine() returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then jsonb_build_object('ok', false) else jsonb_build_object('ok', true, 'paid', coalesce(max(w.paid), 0), 'free', coalesce(max(w.free), 0),
    'used', exists (select 1 from hb_wallet_log l where l.user_id = auth.uid())) end from hb_wallet w where w.user_id = auth.uid();
$$;
revoke all on function public.hb_jelly_mine() from public, anon; grant execute on function public.hb_jelly_mine() to authenticated;
-- hb_jelly_buy · hb_pack_jelly(뉴비 패키지 젤리, 12/27) 는 supabase/gen/functions.sql 로 만든 뒤:
--   revoke all on function public.hb_pack_jelly() from public, anon; grant execute on function public.hb_pack_jelly() to authenticated;
--   revoke all on function public.hb_jelly_buy(text, text) from public, anon; grant execute on function public.hb_jelly_buy(text, text) to authenticated;

-- 같이 바뀐 함수: hb_pay_settle(supabase/pay.sql — 젤리는 지갑으로) · hb_coupon_use/kinds/sum/make(supabase/coupon.sql) · hb_use_transfer_code(아래 — 기기 옮길 때 지갑·주문도) · hb_save_push(틀 — 부스터 개수·젤리 옷 검사)

-- 기기 옮기기: 세이브·닉네임·선물에 더해 지갑·결제 주문도 같이 (12/24). 변수 이름 src 가 hb_items.src 열과 겹쳐서 거래 기능이 생긴 뒤로 코드를 넣으면 늘 에러였음 → v_from
create or replace function public.hb_use_transfer_code(p_code text) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare me uuid := auth.uid(); v_from uuid; c record; f record; tmp text; s record;
begin
  if me is null then raise exception 'not signed in'; end if;
  if (select count(*) from hb_transfer_tries t where t.user_id = me and not t.ok and t.at > now() - interval '10 minutes') >= 5 then
    raise exception 'too many tries';
  end if;
  select * into c from hb_transfer_codes t where t.code = upper(trim(p_code)) and t.used_at is null and t.expires_at > now() for update;
  if not found then insert into hb_transfer_tries(user_id, ok) values (me, false); return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  v_from := c.user_id;
  if v_from = me then return jsonb_build_object('ok', false, 'reason', 'same'); end if;
  update hb_transfer_codes t set used_at = now(), used_by = me where t.code = c.code;
  insert into hb_transfer_tries(user_id, ok) values (me, true);

  delete from hb_saves where user_id = me;
  update hb_saves set user_id = me where user_id = v_from;

  delete from hb_items where owner = me and state <> 'escrow';
  delete from hb_item_gone where user_id = me;
  update hb_items set owner = me where owner = v_from;
  update hb_item_gone set user_id = me where user_id = v_from;
  update hb_escrow set owner = me where owner = v_from and state = 'held';

  select * into f from hb_fighters where user_id = v_from;
  if found then
    delete from hb_fighters where user_id = me;
    tmp := '~' || substr(md5(random()::text), 1, 8);
    insert into hb_fighters(user_id, nickname, snap, power, rating, wins, losses, created_at, hidden)
      values (me, tmp, f.snap, f.power, f.rating, f.wins, f.losses, f.created_at, f.hidden);
    update hb_battles set attacker = me where attacker = v_from;
    update hb_battles set defender = me where defender = v_from;
    delete from hb_fighters where user_id = v_from;
    update hb_fighters set nickname = f.nickname, sid = f.sid where user_id = me;
  end if;

  -- 길드(12/27): 하던 희수의 자리를 그대로 (새 기기에서 잠깐 들어간 길드는 나감)
  perform hb_guild_out(me, 'out');
  delete from hb_guild_asks where user_id = me; delete from hb_guild_day where user_id = me; delete from hb_guild_claims where user_id = me;
  update hb_guild_members set user_id = me where user_id = v_from; update hb_guild_asks set user_id = me where user_id = v_from;
  delete from hb_guild_invs where user_id = me or by_id = me; update hb_guild_invs set user_id = me where user_id = v_from; update hb_guild_invs set by_id = me where by_id = v_from;
  update hb_guild_day set user_id = me where user_id = v_from; update hb_guild_claims set user_id = me where user_id = v_from; update hb_guild_msgs set user_id = me where user_id = v_from;
  perform hb_guild_tag(me);

  -- 친구(12/27): 하던 희수의 친구·하트·쪽지를 그대로 (새 기기에서 잠깐 맺은 친구는 지움)
  delete from hb_friends where user_id = me or friend_id = me; delete from hb_friend_asks where user_id = me or to_id = me; delete from hb_friend_msgs where from_id = me or to_id = me;
  update hb_friends set user_id = me where user_id = v_from; update hb_friends set friend_id = me where friend_id = v_from;
  update hb_friend_asks set user_id = me where user_id = v_from; update hb_friend_asks set to_id = me where to_id = v_from;
  update hb_friend_msgs set from_id = me where from_id = v_from; update hb_friend_msgs set to_id = me where to_id = v_from;

  -- 기강잡기(12/29): 하던 희수의 급수·점수·버프를 그대로 (새 기기에서 잠깐 때린 기록은 지움)
  delete from hb_sand_me where user_id = me; delete from hb_sand_hits where user_id = me; delete from hb_sand_won where user_id = me;
  update hb_sand_me set user_id = me where user_id = v_from; update hb_sand_hits set user_id = me where user_id = v_from; update hb_sand_won set user_id = me where user_id = v_from;

  update hb_grants set user_id = me where user_id = v_from and (claimed_at is null or kind like 'cos\_%'); -- 산 옷 기록은 받은 뒤에도 따라감(다시 사지 않게)
  -- 뉴비 패키지 젤리(12/27)는 한 사람에 한 번: 두 계정 다 받았으면 새 기기 쪽 것을 뺌 (새로 시작 → 받기 → 옮기기를 되풀이해서 젤리를 늘리지 못하게)
  if exists (select 1 from hb_wallet_log l where l.user_id = v_from and l.kind = 'gift' and l.ref = '뉴비 패키지') then
    update hb_wallet w set free = greatest(0, w.free - l.free) from hb_wallet_log l where w.user_id = me and l.user_id = me and l.kind = 'gift' and l.ref = '뉴비 패키지';
    delete from hb_wallet_log l where l.user_id = me and l.kind = 'gift' and l.ref = '뉴비 패키지';
  end if;
  -- 젤리 지갑: 두 지갑을 더함 (잔액이 사라지지 않게)
  insert into hb_wallet (user_id, paid, free) select me, w.paid, w.free from hb_wallet w where w.user_id = v_from
    on conflict (user_id) do update set paid = hb_wallet.paid + excluded.paid, free = hb_wallet.free + excluded.free, updated_at = now();
  delete from hb_wallet where user_id = v_from;
  update hb_wallet_log set user_id = me where user_id = v_from;
  update hb_orders set user_id = me where user_id = v_from;

  select data, ep2 into s from hb_saves where user_id = me;
  return jsonb_build_object('ok', true, 'nickname', f.nickname, 'data', s.data, 'ep2', s.ep2);
end $function$;

-- ---------- 운영자용 ----------
-- 젤리 선물:   select hb_wallet_add(user_id, 0, 1000, 'gift', '운영자') from hb_fighters where nickname = '닉네임';
-- 모두에게:    select hb_wallet_add(user_id, 0, 100, 'gift', '이벤트') from hb_fighters where not hidden;
-- 환불(결제 취소는 토스에서 먼저): select hb_wallet_add('유저 id', -1000, 0, 'refund', '주문 번호'); update hb_orders set status = 'canceled' where order_id = '주문 번호';
-- 많이 팔린 것: select ref, count(*), -sum(paid + free) 젤리 from hb_wallet_log where kind = 'buy' group by 1 order by 3 desc;
