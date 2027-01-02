-- 자동 생성 파일 — 고치지 말 것. 원본: supabase/fn/*.sql + src/core/rules.js → `npm run sql`
-- 운영 DB 에 이 파일 전체를 실행하면 아래 함수들이 rules.js 값으로 바뀜.

CREATE OR REPLACE FUNCTION public.hb_auc_bid(p_id uuid, p_amount bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); a public.hb_auctions; amt bigint := p_amount; mn bigint; buy boolean := false; r jsonb; eid uuid;
begin
  if u is null then raise exception 'hb:auth'; end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  perform public.hb_auc_close_due();
  select * into a from public.hb_auctions where id = p_id for update;
  if not found or a.state <> 'open' or a.ends_at <= now() then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  if a.seller = u then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  if a.bidder = u then return jsonb_build_object('ok', false, 'reason', 'top'); end if;
  -- 서버가 올린 장비(12/3): 한 사람 하루(한국 날짜) perBuyer 개까지 — 낙찰 + 지금 최고 입찰 중인 것
  if a.seller is null and a.def <> 'stones' and (select count(*) from public.hb_auctions x where x.seller is null and x.def <> 'stones' and x.bidder = u
      and (x.state = 'open' or (x.state = 'sold' and x.closed_at >= (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')))) >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'npc_limit'); end if;
  if a.buyout is not null and amt >= a.buyout then amt := a.buyout; buy := true; end if;
  mn := public.hb_auc_min(a);
  if not buy and (amt is null or amt < mn) then return jsonb_build_object('ok', false, 'reason', 'low', 'min', mn); end if;
  r := public.hb_escrow_put('gold', amt, null, 'auc:' || a.id);
  if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
  eid := (r ->> 'id')::uuid;
  if a.bid_escrow is not null then perform public.hb_escrow_settle(a.bid_escrow, null, '경매 입찰 밀림 반환'); end if;
  update public.hb_auctions set bid = amt, bidder = u, bid_escrow = eid, bids = bids + 1,
    ends_at = greatest(ends_at, now() + interval '1 minute') where id = a.id;
  if buy then perform public.hb_auc_close(a.id); end if;
  return jsonb_build_object('ok', true, 'bought', buy, 'bid', amt);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_auc_browse(p_slot text, p_rar integer, p_sort text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); res jsonb;
begin
  perform public.hb_auc_close_due();
  select coalesce(jsonb_agg(x.j order by x.o1, x.o2), '[]'::jsonb) into res from (
    select jsonb_build_object('id', a.id, 'def', a.def, 'rar', a.rar, 'slot', a.slot, 'enh', a.enh, 'ilv', a.ilv, 'ref', a.ref, 'qty', a.qty,
      'start', a.start_price, 'buyout', a.buyout, 'bid', a.bid, 'bids', a.bids, 'min', public.hb_auc_min(a), 'ends', a.ends_at,
      'seller', coalesce(a.npc, f.nickname, '희수'), 'mine', coalesce(a.seller = u, false), 'top', coalesce(a.bidder = u, false)) j,
      case p_sort when 'low' then coalesce(a.bid, a.start_price) when 'high' then -coalesce(a.bid, a.start_price) when 'new' then -extract(epoch from a.created_at) else extract(epoch from a.ends_at) end o1,
      a.created_at o2
    from public.hb_auctions a left join public.hb_fighters f on f.user_id = a.seller
    where a.state = 'open' and a.ends_at > now()
      and (coalesce(p_slot, '') = '' or (p_slot = 'gear' and a.slot <> 'stones') or (p_slot = 'bori' and a.slot in ('bcloth', 'btoy')) or a.slot = p_slot)
      and (a.slot = 'stones' or a.rar >= coalesce(p_rar, 0))
    order by 2, 3 limit 60) x;
  return res;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_auc_close(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.hb_auctions; v_fee bigint;
begin
  select * into a from public.hb_auctions where id = p_id for update;
  if not found or a.state <> 'open' then return false; end if;
  if a.bidder is not null and a.bid_escrow is not null and a.seller is null then
    -- 서버가 올린 강화석 묶음·장비(12/3): 낙찰자에게 강화석(선물함) 또는 장비(받을 장비), 입찰 골드는 어디에도 안 감(골드 소모처)
    if a.def = 'stones' then insert into public.hb_grants (user_id, kind, amount, note) values (a.bidder, 'stones', a.qty, '경매 낙찰 (강화석)');
    else insert into public.hb_items (owner, okey, def, state, src) values (a.bidder, public.hb_new_key(a.def), a.def, 'deliver', 'trade'); end if;
    update public.hb_escrow set state = 'released', closed_at = now() where id = a.bid_escrow and state = 'held';
    insert into public.hb_ledger (user_id, kind, amount, escrow, reason) values (null, 'gold', a.bid, a.bid_escrow, 'npc_auction_burn');
    update public.hb_auctions set state = 'sold', price = a.bid, fee = a.bid, closed_at = now() where id = a.id;
  elsif a.bidder is not null and a.bid_escrow is not null then
    v_fee := floor(a.bid * 0.05);
    perform public.hb_escrow_settle(a.item_escrow, a.bidder, '경매 낙찰');
    update public.hb_escrow set state = 'released', to_user = a.seller, closed_at = now() where id = a.bid_escrow and state = 'held';
    insert into public.hb_grants (user_id, kind, amount, note) values (a.seller, 'gold', a.bid - v_fee, '경매 판매 대금 (수수료 5% 제외)');
    insert into public.hb_ledger (user_id, kind, amount, escrow, reason) values (a.seller, 'gold', a.bid - v_fee, a.bid_escrow, '경매 판매'), (null, 'gold', v_fee, a.bid_escrow, 'auction_fee');
    update public.hb_auctions set state = 'sold', price = a.bid, fee = v_fee, closed_at = now() where id = a.id;
  else
    if a.item_escrow is not null then perform public.hb_escrow_settle(a.item_escrow, null, '경매 유찰 반환'); end if;
    update public.hb_auctions set state = 'expired', closed_at = now() where id = a.id;
  end if;
  return true;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_auc_list(p_key text, p_start bigint, p_buyout bigint, p_hours integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); r jsonb; eid uuid; it public.hb_items; d public.hb_item_defs; aid uuid;
begin
  if u is null then raise exception 'hb:auth'; end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if p_hours not in (12, 24, 48) then return jsonb_build_object('ok', false, 'reason', 'hours'); end if;
  if p_start is null or p_start < 1000 or p_start > 2000000000 or (p_buyout is not null and (p_buyout < p_start or p_buyout > 2000000000)) then
    return jsonb_build_object('ok', false, 'reason', 'price'); end if;
  if (select count(*) from public.hb_auctions where seller = u and state = 'open') >= 10 then return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
  r := public.hb_escrow_put('item', 0, p_key, 'auction');
  if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
  eid := (r ->> 'id')::uuid;
  select i.* into it from public.hb_items i join public.hb_escrow e on e.item = i.id where e.id = eid;
  select * into d from public.hb_item_defs where id = it.def;
  insert into public.hb_auctions (seller, item, item_escrow, def, rar, slot, enh, ilv, ref, start_price, buyout, ends_at)
    values (u, it.id, eid, it.def, d.rar, d.slot, it.enh, it.ilv, it.ref, p_start, p_buyout, now() + make_interval(hours => p_hours)) returning id into aid;
  update public.hb_escrow set ref = 'auc:' || aid where id = eid;
  return jsonb_build_object('ok', true, 'id', aid);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_auc_list_stones(p_qty integer, p_start bigint, p_buyout bigint, p_hours integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); r jsonb; eid uuid; aid uuid;
begin
  if u is null then raise exception 'hb:auth'; end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if p_hours not in (12, 24, 48) then return jsonb_build_object('ok', false, 'reason', 'hours'); end if;
  if p_qty is null or p_qty < 10 or p_qty > 100000 then return jsonb_build_object('ok', false, 'reason', 'qty'); end if;
  if p_start is null or p_start < 1000 or p_start > 2000000000 or (p_buyout is not null and (p_buyout < p_start or p_buyout > 2000000000)) then
    return jsonb_build_object('ok', false, 'reason', 'price'); end if;
  if (select count(*) from public.hb_auctions where seller = u and state = 'open') >= 10 then return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
  r := public.hb_escrow_put('stones', p_qty, null, 'auction');
  if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
  eid := (r ->> 'id')::uuid;
  insert into public.hb_auctions (seller, item_escrow, def, rar, slot, qty, start_price, buyout, ends_at)
    values (u, eid, 'stones', 0, 'stones', p_qty, p_start, p_buyout, now() + make_interval(hours => p_hours)) returning id into aid;
  update public.hb_escrow set ref = 'auc:' || aid where id = eid;
  return jsonb_build_object('ok', true, 'id', aid);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_auc_min(a hb_auctions)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case when a.bid is null then a.start_price else a.bid + greatest(1, ceil(a.bid * 0.05))::bigint end $function$;

CREATE OR REPLACE FUNCTION public.hb_auc_mine()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid();
begin
  if u is null then return '{}'::jsonb; end if;
  perform public.hb_auc_close_due();
  return jsonb_build_object(
    'selling', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'def', a.def, 'rar', a.rar, 'enh', a.enh, 'qty', a.qty, 'start', a.start_price, 'buyout', a.buyout, 'bid', a.bid, 'bids', a.bids, 'ends', a.ends_at) order by a.ends_at), '[]'::jsonb)
      from public.hb_auctions a where a.seller = u and a.state = 'open'),
    'bidding', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'def', a.def, 'rar', a.rar, 'enh', a.enh, 'qty', a.qty, 'bid', a.bid, 'buyout', a.buyout, 'min', public.hb_auc_min(a), 'ends', a.ends_at) order by a.ends_at), '[]'::jsonb)
      from public.hb_auctions a where a.bidder = u and a.state = 'open'),
    'done', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'def', a.def, 'rar', a.rar, 'enh', a.enh, 'qty', a.qty, 'state', a.state, 'price', a.price, 'fee', a.fee, 'sold', coalesce(a.seller = u, false), 'at', a.closed_at) order by a.closed_at desc), '[]'::jsonb)
      from (select * from public.hb_auctions a where (a.seller = u or (a.bidder = u and a.state = 'sold')) and a.state <> 'open' and a.closed_at > now() - interval '7 days' order by a.closed_at desc limit 30) a));
end $function$;

CREATE OR REPLACE FUNCTION public.hb_auc_npc_tick()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c jsonb := '{"perDay":5000,"lot":[100,600],"price":[9000,18000],"start":[0.5,0.8],"hours":[12,24]}'::jsonb; cg jsonb := '{"leg":6,"myth":1,"imm":0.5,"perBuyer":2,"price":{"3":[2000000,5000000],"4":[20000000,50000000],"6":[200000000,500000000]},"pool":{"3":["handbag","pan","lightstick","cap_gold","longpad","skates","toy_bone","clutch","b_jump","toy_duck","lens_violet","glove_bat"],"4":["goldpan","cap_rainbow","goosepad","airshoes","limitbag","b_xmas","toy_goldbone","lens_heart","glove_lace"],"6":["fd_rose","fd_ribbon","fd_dress","fd_shoes","fd_bag","fd_lens","fd_glove","fd_bori","fd_toy","pv_ring","pv_dress","pv_tiara","pv_heel","pv_bag","pv_lens","pv_glove","pv_bori","pv_toy","bn_cane","bn_pin","bn_cardi","bn_shoes","bn_bag","bn_lens","bn_glove","bn_bori","bn_toy"]},"start":[0.5,0.8],"hours":[12,24]}'::jsonb; kst timestamp := now() at time zone 'Asia/Seoul'; posted int; q int; per int; buy bigint; n int := 0;
  rr int; have int; want int; pool jsonb; did text; sl text;
  pre text[] := array['낚시왕', '보리', '월척', '에버랜드', '사직', '강화', '새신부', '멘헤라', '야근', '퇴근', '응원', '감성', '딸기', '말랑', '초코', '고양이'];
  suf text[] := array['희수', '언니', '보리맘', '장인', '러버', '덕후', '요정', '공주', '대장', '마스터'];
begin
  -- 서버가 하루 perDay 개의 강화석을 묶음으로 나눠 경매장에 올림(12/3 사용자 「랜덤 유저가 올리는 것처럼, 돈은 증발」). 한국 시각 기준 하루를 고르게 나눔
  select coalesce(sum(qty), 0) into posted from public.hb_auctions where seller is null and created_at >= (date_trunc('day', kst) at time zone 'Asia/Seoul');
  while posted < (c ->> 'perDay')::int * (extract(hour from kst) + 1) / 24 loop
    q := least((c ->> 'perDay')::int - posted, (c -> 'lot' ->> 0)::int + floor(random() * ((c -> 'lot' ->> 1)::int - (c -> 'lot' ->> 0)::int + 1))::int);
    exit when q <= 0;
    q := greatest(10, round(q / 10.0)::int * 10);
    per := (c -> 'price' ->> 0)::int + floor(random() * ((c -> 'price' ->> 1)::int - (c -> 'price' ->> 0)::int + 1))::int;
    buy := round(q::bigint * per / 1000.0) * 1000;
    insert into public.hb_auctions (seller, npc, def, rar, slot, qty, start_price, buyout, ends_at)
      values (null, pre[1 + floor(random() * array_length(pre, 1))::int] || suf[1 + floor(random() * array_length(suf, 1))::int] || case when random() < 0.6 then (1 + floor(random() * 999))::int::text else '' end,
        'stones', 0, 'stones', q,
        greatest(1000, round(buy * ((c -> 'start' ->> 0)::numeric + random() * ((c -> 'start' ->> 1)::numeric - (c -> 'start' ->> 0)::numeric)) / 1000.0) * 1000)::bigint, buy,
        now() + make_interval(hours => (c -> 'hours' ->> floor(random() * jsonb_array_length(c -> 'hours'))::int)::int));
    posted := posted + q; n := n + 1;
  end loop;
  -- 장비(12/3): 전설 leg·신화 myth 개를 하루에 고르게, +0 / 불멸(12/19): 매시 imm/24 확률로 하루 많아야 1개
  foreach rr in array array[3, 4, 6] loop
    select count(*) into have from public.hb_auctions where seller is null and def <> 'stones' and rar = rr and created_at >= (date_trunc('day', kst) at time zone 'Asia/Seoul');
    want := case when rr = 6 then (case when have = 0 and random() < (cg ->> 'imm')::numeric / 24 then 1 else 0 end)
      else round((case when rr = 3 then (cg ->> 'leg')::int else (cg ->> 'myth')::int end) * (extract(hour from kst) + 1) / 24.0) end;
    pool := cg -> 'pool' -> rr::text;
    while have < want loop
      did := pool ->> floor(random() * jsonb_array_length(pool))::int;
      select x.slot into sl from public.hb_item_defs x where x.id = did;
      buy := round(((cg -> 'price' -> rr::text ->> 0)::numeric + random() * ((cg -> 'price' -> rr::text ->> 1)::numeric - (cg -> 'price' -> rr::text ->> 0)::numeric)) / 10000.0) * 10000;
      insert into public.hb_auctions (seller, npc, def, rar, slot, start_price, buyout, ends_at)
        values (null, pre[1 + floor(random() * array_length(pre, 1))::int] || suf[1 + floor(random() * array_length(suf, 1))::int] || case when random() < 0.6 then (1 + floor(random() * 999))::int::text else '' end,
          did, rr, coalesce(sl, 'weapon'),
          greatest(1000, round(buy * ((cg -> 'start' ->> 0)::numeric + random() * ((cg -> 'start' ->> 1)::numeric - (cg -> 'start' ->> 0)::numeric)) / 10000.0) * 10000)::bigint, buy,
          now() + make_interval(hours => (cg -> 'hours' ->> floor(random() * jsonb_array_length(cg -> 'hours'))::int)::int));
      have := have + 1; n := n + 1;
    end loop;
  end loop;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_borrow_friend(p_friend uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); today text := to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD'); f record; mynick text; lent int; fl int := 0;
begin
  if me is null then raise exception 'not signed in'; end if;
  select nickname into mynick from hb_fighters where user_id = me;
  if mynick is null then return jsonb_build_object('ok', false, 'reason', 'register'); end if;
  if p_friend = me then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  select * into f from hb_fighters where user_id = p_friend and played and not hidden;
  if not found then return jsonb_build_object('ok', false, 'reason', 'friend'); end if;
  if exists (select 1 from hb_borrows where day = today and user_id = me) then return jsonb_build_object('ok', false, 'reason', 'used'); end if;
  insert into hb_borrows(day, user_id, friend_id) values (today, me, p_friend);
  select count(*) into lent from hb_borrows where day = today and friend_id = p_friend;
  if lent <= 10 then
    insert into hb_grants(user_id, kind, amount, note) values (p_friend, 'stones', 3, mynick || '님이 내 희수를 데려갔어요');
  end if;
  -- 진짜 친구면 우정이 오르고(하트 3개) 우정 레벨만큼 더 세게 싸움 (게임 core/friend.js buddyMulOf)
  if public.hb_friend_is(me, p_friend) then
    perform public.hb_friend_gain(me, p_friend, 3);
    fl := public.hb_friend_lv(public.hb_friend_pts(me, p_friend));
  end if;
  return jsonb_build_object('ok', true, 'nickname', f.nickname, 'snap', f.snap, 'power', f.power, 'fl', fl);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_act(p_act text, p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid();
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if p_act = 'cancel' then delete from public.hb_friend_asks k where k.user_id = u and k.to_id = p_user and k.no_at is null; return jsonb_build_object('ok', true); end if;
  if p_act in ('yes', 'no') then
    if not exists (select 1 from public.hb_friend_asks k where k.user_id = p_user and k.to_id = u and k.no_at is null) then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
    if p_act = 'no' then update public.hb_friend_asks k set no_at = now() where k.user_id = p_user and k.to_id = u; return jsonb_build_object('ok', true); end if;
    if public.hb_friend_n(u) >= 30 then return jsonb_build_object('ok', false, 'reason', 'max'); end if;
    if public.hb_friend_n(p_user) >= 30 then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
    perform public.hb_friend_add(u, p_user);
    return jsonb_build_object('ok', true);
  end if;
  if p_act = 'cut' then
    update public.hb_friends f set off = true where (f.user_id = u and f.friend_id = p_user) or (f.user_id = p_user and f.friend_id = u);
    delete from public.hb_friend_msgs m where (m.from_id = u and m.to_id = p_user) or (m.from_id = p_user and m.to_id = u);
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'reason', 'none');
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_add(p_me uuid, p_other uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- 끊었다 다시 맺으면 우정은 그대로 (줄을 지우지 않음 — 지우면 하루 한 번 하트를 되풀이할 수 있음)
  insert into public.hb_friends (user_id, friend_id) values (p_me, p_other), (p_other, p_me) on conflict (user_id, friend_id) do update set off = false, at = now();
  delete from public.hb_friend_asks k where (k.user_id = p_me and k.to_id = p_other) or (k.user_id = p_other and k.to_id = p_me);
  perform public.hb_friend_msg(p_me, p_other, 'add', null);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_ask(p_user uuid DEFAULT NULL::uuid, p_nick text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); t uuid; nm text;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  select f.user_id, f.nickname into t, nm from public.hb_fighters f where not coalesce(f.hidden, false) and case when p_user is not null then f.user_id = p_user else lower(f.nickname) = lower(trim(coalesce(p_nick, ''))) end limit 1;
  if t is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if t = u then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  if public.hb_friend_is(u, t) then return jsonb_build_object('ok', false, 'reason', 'in'); end if;
  if public.hb_friend_n(u) >= 30 then return jsonb_build_object('ok', false, 'reason', 'max'); end if;
  if public.hb_friend_n(t) >= 30 then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
  -- 그쪽이 먼저 신청해 뒀으면 바로 친구
  if exists (select 1 from public.hb_friend_asks k where k.user_id = t and k.to_id = u) then
    perform public.hb_friend_add(u, t);
    return jsonb_build_object('ok', true, 'friend', true, 'user_id', t, 'nickname', nm);
  end if;
  if (select count(*) from public.hb_friend_asks k where k.user_id = u and k.no_at is null) >= 20 then return jsonb_build_object('ok', false, 'reason', 'asks'); end if;
  insert into public.hb_friend_asks (user_id, to_id) values (u, t)
    on conflict (user_id, to_id) do update set at = now(), no_at = null where hb_friend_asks.no_at is null or hb_friend_asks.no_at < now() - make_interval(days => 7);
  if not found then return jsonb_build_object('ok', false, 'reason', 'cool'); end if;
  return jsonb_build_object('ok', true, 'friend', false, 'user_id', t, 'nickname', nm);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_gain(p_me uuid, p_other uuid, p_n integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare x0 bigint; l1 int; g int[] := array[50, 100, 200, 400, 800];
begin
  perform 1 from public.hb_friends f where (f.user_id = p_me and f.friend_id = p_other) or (f.user_id = p_other and f.friend_id = p_me) order by f.user_id for update;
  x0 := public.hb_friend_pts(p_me, p_other);
  update public.hb_friends f set pts = f.pts + p_n where f.user_id = p_me and f.friend_id = p_other and not f.off;
  if not found then return 0; end if;
  l1 := public.hb_friend_lv(x0 + p_n);
  if l1 <= public.hb_friend_lv(x0) then return 0; end if;
  -- 우정 레벨이 오르면 둘 다 선물
  insert into public.hb_grants (user_id, kind, amount, note) values (p_me, 'stones', g[l1], '우정 선물'), (p_other, 'stones', g[l1], '우정 선물');
  perform public.hb_friend_msg(p_me, p_other, 'lv', l1::text);
  return l1;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_heart(p_user uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); nk text; ids uuid[]; t uuid; l int; ups jsonb := '[]'::jsonb; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  select f.nickname into nk from public.hb_fighters f where f.user_id = u and not coalesce(f.hidden, false);
  if nk is null then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  -- 친구마다 하루 한 번 (p_user 가 없으면 모두에게)
  with q as (update public.hb_friends f set heart_day = td where f.user_id = u and not f.off and (p_user is null or f.friend_id = p_user) and f.heart_day is distinct from td returning f.friend_id)
    select array_agg(q.friend_id) into ids from q;
  if ids is null then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  foreach t in array ids loop
    insert into public.hb_grants (user_id, kind, amount, note) values (t, 'stones', 10, '하트 · ' || nk);
    l := public.hb_friend_gain(u, t, 1);
    if l > 0 then ups := ups || jsonb_build_object('user_id', t, 'l', l); end if;
  end loop;
  return jsonb_build_object('ok', true, 'n', cardinality(ids), 'ups', ups);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_here(p_place text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  -- 광장(마을)에 있는 동안 1분마다, 나갈 때는 null
  insert into public.hb_friend_here (user_id, place, at) values (auth.uid(), case when p_place ~ '^[a-z]{2,8}$' then p_place end, now()) on conflict (user_id) do update set place = excluded.place, at = excluded.at;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_info(p_full boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); td date := (now() at time zone 'Asia/Seoul')::date;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', true, 'nick', false); end if;
  return jsonb_build_object('ok', true, 'nick', true,
    'list', (select coalesce(jsonb_agg(jsonb_build_object('user_id', f.friend_id, 'nickname', p.nickname, 'pts', f.pts + coalesce(b.pts, 0), 'sent', coalesce(f.heart_day = td, false), 'got', coalesce(b.heart_day = td, false),
        'new', (select count(*) from public.hb_friend_msgs m where m.from_id = f.friend_id and m.to_id = u and m.id > f.seen and m.kind in ('chat', 'add')),
        'on', greatest(s.updated_at, h.at), 'place', case when h.at > now() - interval '150 seconds' then h.place end)
        || case when p_full then jsonb_build_object('snap', p.snap, 'power', p.power, 'rating', p.rating, 'wins', p.wins, 'losses', p.losses, 'guild', p.guild) else '{}'::jsonb end order by greatest(s.updated_at, h.at) desc nulls last), '[]'::jsonb)
      from public.hb_friends f join public.hb_fighters p on p.user_id = f.friend_id and not coalesce(p.hidden, false) left join public.hb_friends b on b.user_id = f.friend_id and b.friend_id = f.user_id
        left join public.hb_saves s on s.user_id = f.friend_id left join public.hb_friend_here h on h.user_id = f.friend_id where f.user_id = u and not f.off),
    'asks', (select coalesce(jsonb_agg(jsonb_build_object('user_id', p.user_id, 'nickname', p.nickname, 'at', k.at)
        || case when p_full then jsonb_build_object('snap', p.snap, 'power', p.power, 'rating', p.rating, 'wins', p.wins, 'losses', p.losses, 'guild', p.guild) else '{}'::jsonb end order by k.at), '[]'::jsonb)
      from public.hb_friend_asks k join public.hb_fighters p on p.user_id = k.user_id and not coalesce(p.hidden, false) where k.to_id = u and k.no_at is null),
    -- 내가 보낸 신청
    'out', case when p_full then (select coalesce(jsonb_agg(jsonb_build_object('user_id', p.user_id, 'nickname', p.nickname, 'snap', p.snap, 'power', p.power, 'rating', p.rating, 'wins', p.wins, 'losses', p.losses, 'guild', p.guild) order by k.at desc), '[]'::jsonb)
      from public.hb_friend_asks k join public.hb_fighters p on p.user_id = k.to_id where k.user_id = u and k.no_at is null) end,
    -- 추천: 요즘 하는 희수 (같은 길드원 먼저)
    'rec', case when p_full then (select coalesce(jsonb_agg(jsonb_build_object('user_id', q.user_id, 'nickname', q.nickname, 'snap', q.snap, 'power', q.power, 'rating', q.rating, 'wins', q.wins, 'losses', q.losses, 'guild', q.guild, 'on', q.son) order by q.gm desc, q.son desc), '[]'::jsonb)
      from (select p.*, s.updated_at as son, exists (select 1 from public.hb_guild_members a join public.hb_guild_members c on c.guild_id = a.guild_id where a.user_id = u and c.user_id = p.user_id) as gm
        from public.hb_fighters p join public.hb_saves s on s.user_id = p.user_id
        where p.user_id <> u and p.played and not coalesce(p.hidden, false) and s.updated_at > now() - interval '30 days' and not public.hb_friend_is(u, p.user_id)
          and not exists (select 1 from public.hb_friend_asks k where (k.user_id = u and k.to_id = p.user_id) or (k.user_id = p.user_id and k.to_id = u))
        order by gm desc, s.updated_at desc limit 10) q) end);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_is(a uuid, b uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.hb_friends f where f.user_id = a and f.friend_id = b and not f.off) $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_lv(x bigint)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from unnest(array[5, 20, 50, 100, 200]) q(n) where x >= q.n $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_msg(p_from uuid, p_to uuid, p_kind text, p_body text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.hb_friend_msgs (from_id, to_id, kind, body) values (p_from, p_to, p_kind, p_body);
  delete from public.hb_friend_msgs x where least(x.from_id, x.to_id) = least(p_from, p_to) and greatest(x.from_id, x.to_id) = greatest(p_from, p_to)
    and x.id <= (select q.id from public.hb_friend_msgs q where least(q.from_id, q.to_id) = least(p_from, p_to) and greatest(q.from_id, q.to_id) = greatest(p_from, p_to) order by q.id desc offset 100 limit 1);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_n(u uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from public.hb_friends f where f.user_id = u and not f.off $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_pts(a uuid, b uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(sum(f.pts), 0)::bigint from public.hb_friends f where (f.user_id = a and f.friend_id = b) or (f.user_id = b and f.friend_id = a) $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_say(p_user uuid, p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); t text := left(trim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]', ' ', 'g')), 100);
begin
  if u is null or not public.hb_friend_is(u, p_user) then return jsonb_build_object('ok', false, 'reason', 'off'); end if;
  if not public.hb_plaza_ok() then return jsonb_build_object('ok', false, 'reason', 'ban'); end if;
  if t = '' then return jsonb_build_object('ok', false, 'reason', 'len'); end if;
  if exists (select 1 from public.hb_friend_msgs x where x.from_id = u and x.kind = 'chat' and x.at > now() - interval '1 second')
    or (select count(*) from public.hb_friend_msgs x where x.from_id = u and x.kind = 'chat' and x.at > now() - interval '1 minute') >= 20 then return jsonb_build_object('ok', false, 'reason', 'fast'); end if;
  perform public.hb_friend_msg(u, p_user, 'chat', public.hb_guild_clean(t, 100));
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_friend_talk(p_user uuid, p_after bigint DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); r jsonb; mx bigint; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  if u is null or not public.hb_friend_is(u, p_user) then return jsonb_build_object('ok', false, 'reason', 'off'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'u', q.from_id, 'k', q.kind, 'b', q.body, 'at', q.at) order by q.id), '[]'::jsonb), max(q.id) into r, mx
    from (select * from public.hb_friend_msgs x where ((x.from_id = u and x.to_id = p_user) or (x.from_id = p_user and x.to_id = u)) and x.id > coalesce(p_after, 0) order by x.id desc limit 100) q;
  if mx is not null then update public.hb_friends f set seen = greatest(f.seen, mx) where f.user_id = u and f.friend_id = p_user; end if;
  return jsonb_build_object('ok', true, 'list', r, 'pts', public.hb_friend_pts(u, p_user), 'got', exists (select 1 from public.hb_friends f where f.user_id = p_user and f.friend_id = u and f.heart_day = td),
    'on', greatest((select s.updated_at from public.hb_saves s where s.user_id = p_user), (select h.at from public.hb_friend_here h where h.user_id = p_user)),
    'place', (select h.place from public.hb_friend_here h where h.user_id = p_user and h.at > now() - interval '150 seconds'));
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_act(p_act text, p_user uuid DEFAULT NULL::uuid, p_id bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); m public.hb_guild_members;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if p_act = 'cancel' then delete from public.hb_guild_asks a where a.user_id = u and a.guild_id = p_id; return jsonb_build_object('ok', true); end if;
  if p_act = 'inno' then update public.hb_guild_invs i set no_at = now() where i.user_id = u and i.guild_id = p_id and i.no_at is null; return jsonb_build_object('ok', true); end if; -- 받은 초대 거절
  select * into m from public.hb_guild_members x where x.user_id = u;
  if not found then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if p_act = 'leave' then perform public.hb_guild_out(u, 'out'); return jsonb_build_object('ok', true); end if;
  if p_act = 'uninv' then delete from public.hb_guild_invs i where i.guild_id = m.guild_id and i.user_id = p_user and i.no_at is null and (i.by_id = u or m.role = 'lead'); return jsonb_build_object('ok', found); end if; -- 보낸 초대 거두기
  if m.role <> 'lead' or p_user is null or p_user = u then return jsonb_build_object('ok', false, 'reason', 'lead'); end if;
  if p_act in ('yes', 'no') then
    delete from public.hb_guild_asks a where a.guild_id = m.guild_id and a.user_id = p_user;
    if not found then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
    if p_act = 'no' then return jsonb_build_object('ok', true); end if;
    if exists (select 1 from public.hb_guild_members x where x.user_id = p_user) then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
    if not public.hb_guild_add(m.guild_id, p_user, 'mem') then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
    return jsonb_build_object('ok', true);
  end if;
  if not exists (select 1 from public.hb_guild_members x where x.user_id = p_user and x.guild_id = m.guild_id) then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  if p_act = 'kick' then perform public.hb_guild_out(p_user, 'kick'); return jsonb_build_object('ok', true); end if;
  if p_act = 'lead' then
    update public.hb_guild_members x set role = case when x.user_id = p_user then 'lead' else 'mem' end where x.guild_id = m.guild_id and x.user_id in (u, p_user);
    perform public.hb_guild_sys(m.guild_id, 'lead', p_user, null);
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'reason', 'none');
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_add(p_guild bigint, p_user uuid, p_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform 1 from public.hb_guilds g where g.id = p_guild for update;
  if not found then return false; end if;
  if (select count(*) from public.hb_guild_members m where m.guild_id = p_guild) >= 20 then return false; end if;
  insert into public.hb_guild_members (user_id, guild_id, role, wk_base, seen)
    values (p_user, p_guild, p_role, public.hb_guild_kills(p_user), coalesce((select max(x.id) from public.hb_guild_msgs x where x.guild_id = p_guild), 0)) on conflict (user_id) do nothing;
  if not found then return false; end if;
  delete from public.hb_guild_asks a where a.user_id = p_user;
  delete from public.hb_guild_invs i where i.user_id = p_user;
  perform public.hb_guild_sys(p_guild, case when p_role = 'lead' then 'made' else 'join' end, p_user, null);
  perform public.hb_guild_tag(p_user);
  return true;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_att()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  insert into public.hb_guild_day (user_id, att) values (u, td) on conflict (user_id) do update set att = td where hb_guild_day.att is distinct from td;
  if not found then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  insert into public.hb_grants (user_id, kind, amount, note) values (u, 'stones', 50, '길드 출석');
  return public.hb_guild_gain(gid, u, 100);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_box()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; w date; tot bigint;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  perform public.hb_guild_roll(gid);
  if public.hb_guild_mine(u) < 500 then return jsonb_build_object('ok', false, 'reason', 'mine'); end if;
  select g.wk, g.wk_gone + coalesce((select sum(public.hb_guild_mine(x.user_id)) from public.hb_guild_members x where x.guild_id = gid), 0) into w, tot from public.hb_guilds g where g.id = gid;
  return jsonb_build_object('ok', true, 'n', public.hb_guild_pay(u, gid, w, tot));
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_called(p_guild bigint, p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- 살아 있는 초대가 있는지: 거절 안 했고, 며칠 안이고, 부른 사람이 아직 그 길드에 있음
  select exists (select 1 from public.hb_guild_invs i join public.hb_guild_members m on m.user_id = i.by_id and m.guild_id = i.guild_id
    where i.guild_id = p_guild and i.user_id = p_user and i.no_at is null and i.at > now() - make_interval(days => 7)) $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_clean(t text, n integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select regexp_replace(left(trim(coalesce(t, '')), n), '씨[[:space:][:digit:]._*~!@#^-]*발|시[[:space:][:digit:]._*~!@#^-]*발|씨[[:space:][:digit:]._*~!@#^-]*팔|시[[:space:][:digit:]._*~!@#^-]*팔|ㅅ[[:space:][:digit:]._*~!@#^-]*ㅂ|ㅆ[[:space:][:digit:]._*~!@#^-]*ㅂ|병[[:space:][:digit:]._*~!@#^-]*신|ㅂ[[:space:][:digit:]._*~!@#^-]*ㅅ|븅[[:space:][:digit:]._*~!@#^-]*신|좆|존[[:space:][:digit:]._*~!@#^-]*나|졸[[:space:][:digit:]._*~!@#^-]*라|ㅈ[[:space:][:digit:]._*~!@#^-]*ㄴ|개[[:space:][:digit:]._*~!@#^-]*새[[:space:][:digit:]._*~!@#^-]*끼|개[[:space:][:digit:]._*~!@#^-]*새|새[[:space:][:digit:]._*~!@#^-]*끼|지[[:space:][:digit:]._*~!@#^-]*랄|ㅈ[[:space:][:digit:]._*~!@#^-]*ㄹ|미[[:space:][:digit:]._*~!@#^-]*친[[:space:][:digit:]._*~!@#^-]*놈|미[[:space:][:digit:]._*~!@#^-]*친[[:space:][:digit:]._*~!@#^-]*년|엠[[:space:][:digit:]._*~!@#^-]*창|느[[:space:][:digit:]._*~!@#^-]*금|니[[:space:][:digit:]._*~!@#^-]*애[[:space:][:digit:]._*~!@#^-]*미|니[[:space:][:digit:]._*~!@#^-]*미|애[[:space:][:digit:]._*~!@#^-]*미|애[[:space:][:digit:]._*~!@#^-]*비|닥[[:space:][:digit:]._*~!@#^-]*쳐|꺼[[:space:][:digit:]._*~!@#^-]*져|등[[:space:][:digit:]._*~!@#^-]*신|찐[[:space:][:digit:]._*~!@#^-]*따|f[[:space:][:digit:]._*~!@#^-]*u[[:space:][:digit:]._*~!@#^-]*c[[:space:][:digit:]._*~!@#^-]*k|s[[:space:][:digit:]._*~!@#^-]*h[[:space:][:digit:]._*~!@#^-]*i[[:space:][:digit:]._*~!@#^-]*t|b[[:space:][:digit:]._*~!@#^-]*i[[:space:][:digit:]._*~!@#^-]*t[[:space:][:digit:]._*~!@#^-]*c[[:space:][:digit:]._*~!@#^-]*h', '♡', 'gi') $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_edit(p_emb integer, p_col integer, p_intro text, p_notice text, p_open boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare gid bigint;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = auth.uid() and x.role = 'lead';
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'lead'); end if;
  if p_emb is null or p_col is null or p_emb < 0 or p_emb >= 12 or p_col < 0 or p_col >= 8 then return jsonb_build_object('ok', false, 'reason', 'name'); end if;
  update public.hb_guilds g set emb = p_emb, col = p_col, open = coalesce(p_open, g.open),
    intro = public.hb_guild_clean(p_intro, 40), notice = public.hb_guild_clean(p_notice, 60) where g.id = gid;
  perform public.hb_guild_tag(x.user_id) from public.hb_guild_members x where x.guild_id = gid;
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_gain(p_guild bigint, p_user uuid, p_xp bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare x0 bigint; l0 int; l1 int;
begin
  select g.xp into x0 from public.hb_guilds g where g.id = p_guild for update;
  l0 := public.hb_guild_lv(x0); l1 := public.hb_guild_lv(x0 + p_xp);
  update public.hb_guilds g set xp = g.xp + p_xp where g.id = p_guild;
  update public.hb_guild_members m set xp = m.xp + p_xp where m.user_id = p_user;
  if l1 > l0 then perform public.hb_guild_sys(p_guild, 'lv', p_user, l1::text); end if;
  return jsonb_build_object('ok', true, 'xp', x0 + p_xp, 'l0', l0, 'l1', l1);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_give(p_gold bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; bal numeric; l public.hb_guild_msgs; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if p_gold is null or p_gold < 100000 or p_gold % 100000 <> 0 or p_gold > 50000000 then return jsonb_build_object('ok', false, 'reason', 'amount'); end if;
  select public.hb_save_num(s.data, 'gold') into bal from public.hb_saves s where s.user_id = u for update;
  if coalesce(bal, 0) < p_gold then return jsonb_build_object('ok', false, 'reason', 'gold'); end if;
  insert into public.hb_guild_day (user_id, give_day, give) values (u, td, p_gold)
    on conflict (user_id) do update set give = case when hb_guild_day.give_day = td then hb_guild_day.give else 0 end + p_gold, give_day = td
    where case when hb_guild_day.give_day = td then hb_guild_day.give else 0 end + p_gold <= 50000000;
  if not found then return jsonb_build_object('ok', false, 'reason', 'max'); end if;
  update public.hb_saves s set data = jsonb_set(s.data, '{gold}', to_jsonb(bal - p_gold)) where s.user_id = u;
  insert into public.hb_ledger (user_id, kind, amount, reason) values (u, 'gold', -p_gold, 'guild_give');
  -- 이야기에 한 줄 (바로 앞 줄이 내 기부면 합침)
  select * into l from public.hb_guild_msgs x where x.guild_id = gid order by x.id desc limit 1;
  if l.kind = 'give' and l.user_id = u and l.at > now() - interval '1 hour' then update public.hb_guild_msgs x set body = (l.body::bigint + p_gold)::text, at = now() where x.id = l.id;
  else perform public.hb_guild_sys(gid, 'give', u, p_gold::text); end if;
  return public.hb_guild_gain(gid, u, p_gold / 100000 * 2) || jsonb_build_object('gold', p_gold);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_info(p_full boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); m public.hb_guild_members; g public.hb_guilds; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', true, 'nick', false); end if;
  select * into m from public.hb_guild_members x where x.user_id = u;
  if not found then return jsonb_build_object('ok', true, 'nick', true, 'asks', (select coalesce(jsonb_agg(a.guild_id), '[]'::jsonb) from public.hb_guild_asks a where a.user_id = u),
    'invs', (select coalesce(jsonb_agg(jsonb_build_object('id', g2.id, 'name', g2.name, 'emb', g2.emb, 'col', g2.col, 'xp', g2.xp, 'intro', g2.intro, 'n', (select count(*) from public.hb_guild_members x where x.guild_id = g2.id), 'by', f.nickname) order by i.at desc), '[]'::jsonb)
      from public.hb_guild_invs i join public.hb_guilds g2 on g2.id = i.guild_id join public.hb_fighters f on f.user_id = i.by_id where i.user_id = u and public.hb_guild_called(i.guild_id, u))); end if;
  perform public.hb_guild_roll(m.guild_id);
  update public.hb_guild_members x set wk_base = least(x.wk_base, public.hb_guild_kills(u)) where x.user_id = u; -- 처음부터 다시 시작한 세이브
  select * into m from public.hb_guild_members x where x.user_id = u;
  select * into g from public.hb_guilds x where x.id = m.guild_id;
  return jsonb_build_object('ok', true, 'nick', true, 'me', u,
    'g', jsonb_build_object('id', g.id, 'name', g.name, 'emb', g.emb, 'col', g.col, 'intro', g.intro, 'notice', g.notice, 'open', g.open, 'xp', g.xp, 'at', g.created_at),
    'role', m.role,
    'att', exists (select 1 from public.hb_guild_day d where d.user_id = u and d.att = td),
    'give', coalesce((select d.give from public.hb_guild_day d where d.user_id = u and d.give_day = td), 0),
    'got', (select coalesce(jsonb_agg(c.step order by c.step), '[]'::jsonb) from public.hb_guild_claims c where c.user_id = u and c.wk = g.wk),
    'new', (select count(*) from public.hb_guild_msgs x where x.guild_id = g.id and x.id > m.seen and x.kind = 'chat' and x.user_id is distinct from u),
    'n', (select count(*) from public.hb_guild_members x where x.guild_id = g.id),
    'mine', public.hb_guild_mine(u), 'tot', g.wk_gone + coalesce((select sum(public.hb_guild_mine(x.user_id)) from public.hb_guild_members x where x.guild_id = g.id), 0),
    'mem', case when p_full then (select coalesce(jsonb_agg(jsonb_build_object('user_id', x.user_id, 'nickname', f.nickname, 'snap', f.snap, 'power', f.power, 'rating', f.rating, 'wins', f.wins, 'losses', f.losses, 'guild', f.guild,
        'role', x.role, 'xp', x.xp, 'wk', public.hb_guild_mine(x.user_id), 'att', coalesce(d.att = td, false), 'on', s.updated_at, 'since', x.joined_at) order by (x.role = 'lead') desc, x.xp desc, x.joined_at), '[]'::jsonb)
      from public.hb_guild_members x left join public.hb_fighters f on f.user_id = x.user_id left join public.hb_guild_day d on d.user_id = x.user_id left join public.hb_saves s on s.user_id = x.user_id where x.guild_id = g.id) end,
    'sand', (select jsonb_build_object('w', w.wk, 'r', w.rk) from public.hb_sand_won w where w.user_id = u and w.wk = public.hb_guild_wk() and w.guild_id = g.id),
    'nasks', case when m.role = 'lead' then (select count(*) from public.hb_guild_asks a where a.guild_id = g.id) else 0 end,
    'asks', case when p_full and m.role = 'lead' then (select coalesce(jsonb_agg(jsonb_build_object('user_id', a.user_id, 'nickname', f.nickname, 'snap', f.snap, 'power', f.power, 'rating', f.rating, 'wins', f.wins, 'losses', f.losses, 'at', a.at) order by a.at), '[]'::jsonb)
      from public.hb_guild_asks a join public.hb_fighters f on f.user_id = a.user_id where a.guild_id = g.id and not coalesce(f.hidden, false)) else '[]'::jsonb end);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_inv(p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; nm text;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  select m.guild_id into gid from public.hb_guild_members m where m.user_id = u;
  if not found then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  select f.nickname into nm from public.hb_fighters f where f.user_id = p_user and not coalesce(f.hidden, false);
  if nm is null or not public.hb_friend_is(u, p_user) then return jsonb_build_object('ok', false, 'reason', 'pal'); end if;
  if exists (select 1 from public.hb_guild_members m where m.user_id = p_user) then return jsonb_build_object('ok', false, 'reason', 'other'); end if;
  if (select count(*) from public.hb_guild_members m where m.guild_id = gid) >= 20 then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
  -- 그 친구가 이미 우리 길드에 신청해 뒀으면 바로 들어옴
  if exists (select 1 from public.hb_guild_asks a where a.guild_id = gid and a.user_id = p_user) then
    if not public.hb_guild_add(gid, p_user, 'mem') then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
    return jsonb_build_object('ok', true, 'in', true, 'nickname', nm);
  end if;
  if (select count(*) from public.hb_guild_invs i where i.guild_id = gid and i.user_id <> p_user and public.hb_guild_called(gid, i.user_id)) >= 20 then return jsonb_build_object('ok', false, 'reason', 'invs'); end if;
  insert into public.hb_guild_invs as i (guild_id, user_id, by_id) values (gid, p_user, u)
    on conflict (guild_id, user_id) do update set by_id = excluded.by_id, at = now(), no_at = null where i.no_at is null or i.no_at < now() - make_interval(days => 7);
  if not found then return jsonb_build_object('ok', false, 'reason', 'cool'); end if;
  return jsonb_build_object('ok', true, 'in', false, 'nickname', nm);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_join(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); g public.hb_guilds;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if exists (select 1 from public.hb_guild_members m where m.user_id = u) then return jsonb_build_object('ok', false, 'reason', 'in'); end if;
  select * into g from public.hb_guilds x where x.id = p_id;
  if not found then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if (select count(*) from public.hb_guild_members m where m.guild_id = p_id) >= 20 then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
  if g.open or public.hb_guild_called(p_id, u) then -- 초대받은 사람은 신청 없이 바로
    perform public.hb_guild_roll(p_id);
    if not public.hb_guild_add(p_id, u, 'mem') then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
    return jsonb_build_object('ok', true, 'in', true);
  end if;
  if (select count(*) from public.hb_guild_asks a where a.user_id = u) >= 5 then return jsonb_build_object('ok', false, 'reason', 'asks'); end if;
  insert into public.hb_guild_asks (guild_id, user_id) values (p_id, u) on conflict do nothing;
  return jsonb_build_object('ok', true, 'in', false);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_kills(u uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select public.hb_save_num(s.data -> 'stats', 'kills')::bigint from public.hb_saves s where s.user_id = u), 0) $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_list()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
    select g.id, g.name, g.emb, g.col, g.intro, g.open, g.xp,
      (select count(*) from public.hb_guild_members m where m.guild_id = g.id) as n,
      (select f.nickname from public.hb_guild_members m join public.hb_fighters f on f.user_id = m.user_id where m.guild_id = g.id and m.role = 'lead' limit 1) as lead,
      (select coalesce(sum(f.power), 0) from public.hb_guild_members m join public.hb_fighters f on f.user_id = m.user_id where m.guild_id = g.id) as pw,
      exists (select 1 from public.hb_guild_asks a where a.guild_id = g.id and a.user_id = auth.uid()) as ask,
      exists (select 1 from public.hb_guild_members m where m.guild_id = g.id and m.user_id = auth.uid()) as mine
    from public.hb_guilds g where auth.uid() is not null order by g.xp desc, g.id limit 50) t $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_lv(x bigint)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select 1 + count(*)::int from unnest(array[500, 1500, 3500, 7000, 13000, 22000, 36000, 60000, 100000]) q(n) where x >= q.n $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_make(p_name text, p_emb integer, p_col integer, p_intro text, p_open boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); bal numeric; gid bigint;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if exists (select 1 from public.hb_guild_members m where m.user_id = u) then return jsonb_build_object('ok', false, 'reason', 'in'); end if;
  if nm !~ '^[가-힣a-zA-Z0-9][가-힣a-zA-Z0-9 ]{0,8}[가-힣a-zA-Z0-9]$' then return jsonb_build_object('ok', false, 'reason', 'name'); end if;
  if nm ~* '씨[[:space:][:digit:]._*~!@#^-]*발|시[[:space:][:digit:]._*~!@#^-]*발|씨[[:space:][:digit:]._*~!@#^-]*팔|시[[:space:][:digit:]._*~!@#^-]*팔|ㅅ[[:space:][:digit:]._*~!@#^-]*ㅂ|ㅆ[[:space:][:digit:]._*~!@#^-]*ㅂ|병[[:space:][:digit:]._*~!@#^-]*신|ㅂ[[:space:][:digit:]._*~!@#^-]*ㅅ|븅[[:space:][:digit:]._*~!@#^-]*신|좆|존[[:space:][:digit:]._*~!@#^-]*나|졸[[:space:][:digit:]._*~!@#^-]*라|ㅈ[[:space:][:digit:]._*~!@#^-]*ㄴ|개[[:space:][:digit:]._*~!@#^-]*새[[:space:][:digit:]._*~!@#^-]*끼|개[[:space:][:digit:]._*~!@#^-]*새|새[[:space:][:digit:]._*~!@#^-]*끼|지[[:space:][:digit:]._*~!@#^-]*랄|ㅈ[[:space:][:digit:]._*~!@#^-]*ㄹ|미[[:space:][:digit:]._*~!@#^-]*친[[:space:][:digit:]._*~!@#^-]*놈|미[[:space:][:digit:]._*~!@#^-]*친[[:space:][:digit:]._*~!@#^-]*년|엠[[:space:][:digit:]._*~!@#^-]*창|느[[:space:][:digit:]._*~!@#^-]*금|니[[:space:][:digit:]._*~!@#^-]*애[[:space:][:digit:]._*~!@#^-]*미|니[[:space:][:digit:]._*~!@#^-]*미|애[[:space:][:digit:]._*~!@#^-]*미|애[[:space:][:digit:]._*~!@#^-]*비|닥[[:space:][:digit:]._*~!@#^-]*쳐|꺼[[:space:][:digit:]._*~!@#^-]*져|등[[:space:][:digit:]._*~!@#^-]*신|찐[[:space:][:digit:]._*~!@#^-]*따|f[[:space:][:digit:]._*~!@#^-]*u[[:space:][:digit:]._*~!@#^-]*c[[:space:][:digit:]._*~!@#^-]*k|s[[:space:][:digit:]._*~!@#^-]*h[[:space:][:digit:]._*~!@#^-]*i[[:space:][:digit:]._*~!@#^-]*t|b[[:space:][:digit:]._*~!@#^-]*i[[:space:][:digit:]._*~!@#^-]*t[[:space:][:digit:]._*~!@#^-]*c[[:space:][:digit:]._*~!@#^-]*h|운[[:space:][:digit:]._*~!@#^-]*영[[:space:][:digit:]._*~!@#^-]*자|관[[:space:][:digit:]._*~!@#^-]*리[[:space:][:digit:]._*~!@#^-]*자|운[[:space:][:digit:]._*~!@#^-]*영[[:space:][:digit:]._*~!@#^-]*진' then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  if p_emb is null or p_col is null or p_emb < 0 or p_emb >= 12 or p_col < 0 or p_col >= 8 then return jsonb_build_object('ok', false, 'reason', 'name'); end if;
  if exists (select 1 from public.hb_guilds g where lower(g.name) = lower(nm)) then return jsonb_build_object('ok', false, 'reason', 'dup'); end if;
  select public.hb_save_num(s.data, 'gold') into bal from public.hb_saves s where s.user_id = u for update;
  if coalesce(bal, 0) < 10000000 then return jsonb_build_object('ok', false, 'reason', 'gold'); end if;
  begin
    insert into public.hb_guilds (name, emb, col, intro, open, wk, created_by)
      values (nm, p_emb, p_col, public.hb_guild_clean(p_intro, 40), coalesce(p_open, true), public.hb_guild_wk(), u) returning id into gid;
  exception when unique_violation then return jsonb_build_object('ok', false, 'reason', 'dup'); end;
  update public.hb_saves s set data = jsonb_set(s.data, '{gold}', to_jsonb(bal - 10000000)) where s.user_id = u;
  insert into public.hb_ledger (user_id, kind, amount, reason) values (u, 'gold', -10000000, 'guild_make');
  perform public.hb_guild_add(gid, u, 'lead');
  return jsonb_build_object('ok', true, 'id', gid, 'gold', 10000000);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_mine(u uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select least(200000, greatest(0, public.hb_guild_kills(m.user_id) - m.wk_base)) from public.hb_guild_members m where m.user_id = u), 0) $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_out(p_user uuid, p_kind text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m public.hb_guild_members;
begin
  select * into m from public.hb_guild_members x where x.user_id = p_user;
  if not found then return; end if;
  perform public.hb_guild_roll(m.guild_id);
  update public.hb_guilds g set wk_gone = g.wk_gone + public.hb_guild_mine(p_user) where g.id = m.guild_id; -- 나간 사람이 이번 주에 잡은 건 남음
  delete from public.hb_guild_members x where x.user_id = p_user;
  if not exists (select 1 from public.hb_guild_members x where x.guild_id = m.guild_id) then
    delete from public.hb_guilds g where g.id = m.guild_id; -- 마지막 사람이 나가면 길드도 없어짐
  else
    perform public.hb_guild_sys(m.guild_id, p_kind, p_user, null);
    perform public.hb_guild_roll(m.guild_id); -- 길드장이 나갔으면 다음 사람에게
  end if;
  perform public.hb_guild_tag(p_user);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_pals()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- 길드에 부를 친구들: 우리 길드원은 빼고. gn = 이미 있는 길드 이름, inv = 불러 둔 친구
  select jsonb_build_object('ok', true, 'list', coalesce(jsonb_agg(jsonb_build_object('user_id', p.user_id, 'nickname', p.nickname, 'snap', p.snap, 'power', p.power, 'rating', p.rating, 'wins', p.wins, 'losses', p.losses, 'guild', p.guild, 'on', s.updated_at,
      'gn', g.name, 'inv', public.hb_guild_called(me.guild_id, p.user_id)) order by (g.id is not null), s.updated_at desc nulls last), '[]'::jsonb))
    from public.hb_guild_members me join public.hb_friends f on f.user_id = me.user_id and not f.off join public.hb_fighters p on p.user_id = f.friend_id and not coalesce(p.hidden, false)
      left join public.hb_guild_members m on m.user_id = p.user_id left join public.hb_guilds g on g.id = m.guild_id left join public.hb_saves s on s.user_id = p.user_id
    where me.user_id = auth.uid() and m.guild_id is distinct from me.guild_id $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_pay(p_user uuid, p_guild bigint, p_wk date, p_tot bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare b record; n int := 0;
begin
  if public.hb_guild_mine(p_user) < 500 then return 0; end if;
  for b in select t.v, t.i from jsonb_array_elements('[{"n":10000,"k":"stones","v":100},{"n":40000,"k":"bgold","v":1},{"n":100000,"k":"stones","v":400},{"n":200000,"k":"bxp","v":1},{"n":350000,"k":"stones","v":1200}]'::jsonb) with ordinality t(v, i) order by t.i loop
    exit when p_tot < (b.v ->> 'n')::bigint;
    insert into public.hb_guild_claims (user_id, wk, step, guild_id) values (p_user, p_wk, b.i, p_guild) on conflict do nothing;
    if found then
      insert into public.hb_grants (user_id, kind, amount, note) values (p_user, b.v ->> 'k', (b.v ->> 'v')::bigint, '길드 사냥 상자');
      n := n + 1;
    end if;
  end loop;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_roll(p_guild bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare cur date := public.hb_guild_wk(); g public.hb_guilds; m record; tot bigint; old uuid; nxt uuid;
begin
  select * into g from public.hb_guilds x where x.id = p_guild for update;
  if not found then return; end if;
  if g.wk < cur then
    -- 새 주: 못 받은 상자는 선물함으로 보내고 처음부터
    select g.wk_gone + coalesce(sum(public.hb_guild_mine(x.user_id)), 0) into tot from public.hb_guild_members x where x.guild_id = p_guild;
    for m in select x.user_id from public.hb_guild_members x where x.guild_id = p_guild loop
      perform public.hb_guild_pay(m.user_id, p_guild, g.wk, tot);
    end loop;
    update public.hb_guild_members x set wk_base = public.hb_guild_kills(x.user_id) where x.guild_id = p_guild;
    update public.hb_guilds x set wk = cur, wk_gone = 0 where x.id = p_guild;
    delete from public.hb_guild_claims c where c.wk < cur - 28;
  end if;
  -- 길드장이 없거나 오래 안 왔으면 가장 많이 도운 사람에게
  select x.user_id into old from public.hb_guild_members x where x.guild_id = p_guild and x.role = 'lead';
  if old is null or not exists (select 1 from public.hb_saves s where s.user_id = old and s.updated_at > now() - make_interval(days => 21)) then
    select x.user_id into nxt from public.hb_guild_members x join public.hb_saves s on s.user_id = x.user_id
      where x.guild_id = p_guild and x.user_id is distinct from old and s.updated_at > now() - interval '7 days' order by x.xp desc, x.joined_at limit 1;
    if nxt is null and old is null then select x.user_id into nxt from public.hb_guild_members x where x.guild_id = p_guild order by x.xp desc, x.joined_at limit 1; end if;
    if nxt is not null then
      update public.hb_guild_members x set role = case when x.user_id = nxt then 'lead' else 'mem' end where x.guild_id = p_guild and (x.user_id = nxt or x.role = 'lead');
      perform public.hb_guild_sys(p_guild, 'lead', nxt, null);
    end if;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_roll_all()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record;
begin
  for r in select g.id from public.hb_guilds g order by g.id loop perform public.hb_guild_roll(r.id); end loop;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_say(p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; t text := left(trim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]', ' ', 'g')), 60);
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if not public.hb_plaza_ok() then return jsonb_build_object('ok', false, 'reason', 'ban'); end if;
  if t = '' then return jsonb_build_object('ok', false, 'reason', 'len'); end if;
  if exists (select 1 from public.hb_guild_msgs x where x.guild_id = gid and x.user_id = u and x.kind = 'chat' and x.at > now() - interval '1 second')
    or (select count(*) from public.hb_guild_msgs x where x.guild_id = gid and x.user_id = u and x.kind = 'chat' and x.at > now() - interval '1 minute') >= 15 then return jsonb_build_object('ok', false, 'reason', 'fast'); end if;
  perform public.hb_guild_sys(gid, 'chat', u, public.hb_guild_clean(t, 60));
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_sys(p_guild bigint, p_kind text, p_user uuid, p_body text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.hb_guild_msgs (guild_id, user_id, kind, nick, body)
    values (p_guild, p_user, p_kind, (select f.nickname from public.hb_fighters f where f.user_id = p_user), p_body);
  delete from public.hb_guild_msgs x where x.guild_id = p_guild and x.id <= (select q.id from public.hb_guild_msgs q where q.guild_id = p_guild order by q.id desc offset 200 limit 1);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_tag(u uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update public.hb_fighters f set guild = t.g
    from (select (select jsonb_build_object('i', g.id, 'n', g.name, 'e', g.emb, 'c', g.col) from public.hb_guild_members m join public.hb_guilds g on g.id = m.guild_id where m.user_id = u) as g) t
    where f.user_id = u and f.guild is distinct from t.g;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_talk(p_after bigint DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; r jsonb; mx bigint;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'u', q.user_id, 'n', coalesce(f.nickname, q.nick), 'k', q.kind, 'b', q.body, 'at', q.at) order by q.id), '[]'::jsonb), max(q.id) into r, mx
    from (select * from public.hb_guild_msgs x where x.guild_id = gid and x.id > coalesce(p_after, 0) order by x.id desc limit 80) q left join public.hb_fighters f on f.user_id = q.user_id;
  if mx is not null then update public.hb_guild_members x set seen = greatest(x.seen, mx) where x.user_id = u; end if;
  return jsonb_build_object('ok', true, 'list', r);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_guild_wk()
 RETURNS date
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select date_trunc('week', now() at time zone 'Asia/Seoul')::date $function$;

CREATE OR REPLACE FUNCTION public.hb_jelly_buy(p_item text, p_req text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); it jsonb; w hb_wallet; pr int; f int; kd text; k text := left(coalesce(p_req, ''), 40);
begin
  -- 젤리 상점에서 사기 (12/24, features/jelly.js): 값·주는 것은 서버 표(RULES.jelly.shop) → 지갑에서 빼고 선물함으로. 같은 요청 번호(p_req)는 한 번만
  if u is null then return jsonb_build_object('ok', false, 'why', 'auth'); end if;
  select e into it from jsonb_array_elements('[["bx1",50,"bxp",1,0,"경험치 부스터"],["bx5",200,"bxp",5,0,"경험치 부스터 5개"],["bg1",50,"bgold",1,0,"골드 부스터"],["bg5",200,"bgold",5,0,"골드 부스터 5개"],["ba1",30,"bat",1,0,"보조배터리"],["ba10",250,"bat",10,0,"보조배터리 10개"],["tw1",300,"lift",1,0,"보스 타워 100층 스킵권"],["go1",30,"gold",10000000,0,"골드 1,000만"],["go2",120,"gold",50000000,0,"골드 5,000만"],["go3",600,"gold",300000000,0,"골드 3억"],["st1",100,"stones",1000,0,"강화석 1,000개"],["st2",500,"stones",5500,0,"강화석 5,500개"],["st3",1000,"stones",12000,0,"강화석 12,000개"],["au1",100,"auto",10800,0,"자동사냥 3시간"],["au2",300,"auto",36000,0,"자동사냥 10시간"],["au3",800,"auto",108000,0,"자동사냥 30시간"],["ch2",500,"cos_h_fairy",1,1,"달빛 요정 희수"],["ch3",400,"cos_h_ribbon",1,1,"핑크 리본 희수"],["ch4",600,"cos_h_cartoon",1,1,"카툰 희수"],["ch5",450,"cos_h_doll",1,1,"뜨개 인형 희수"],["ch6",500,"cos_h_swan",1,1,"백조 발레리나 희수"],["ch7",550,"cos_h_rose",1,1,"장미 아가씨 희수"],["ch8",750,"cos_h_dragon",1,1,"흑룡 기사 희수"],["ch9",650,"cos_h_seon",1,1,"날개옷 선녀 희수"],["cb2",300,"cos_b_fairy",1,1,"달빛 요정 보리"],["cb3",200,"cos_b_ribbon",1,1,"핑크 리본 보리"],["cb4",400,"cos_b_cartoon",1,1,"카툰 보리"],["cb5",250,"cos_b_doll",1,1,"뜨개 인형 보리"],["cb6",300,"cos_b_swan",1,1,"아기 백조 보리"],["cb7",350,"cos_b_rose",1,1,"장미 보리"],["cb8",450,"cos_b_dragon",1,1,"아기 흑룡 보리"],["cb9",400,"cos_b_seon",1,1,"꽃구름 탄 보리"]]'::jsonb) e where e ->> 0 = p_item;
  if it is null or length(k) < 8 then return jsonb_build_object('ok', false, 'why', 'item'); end if;
  insert into hb_wallet (user_id) values (u) on conflict (user_id) do nothing;
  select * into w from hb_wallet where user_id = u for update;
  if exists (select 1 from hb_wallet_log l where l.user_id = u and l.req = k) then return jsonb_build_object('ok', true, 'dup', true, 'paid', w.paid, 'free', w.free, 'used', true); end if;
  pr := (it ->> 1)::int; kd := it ->> 2;
  if (it ->> 4)::int = 1 and exists (select 1 from hb_grants g where g.user_id = u and g.kind = kd) then return jsonb_build_object('ok', false, 'why', 'owned', 'paid', w.paid, 'free', w.free); end if;
  if w.paid + w.free < pr then return jsonb_build_object('ok', false, 'why', 'short', 'paid', w.paid, 'free', w.free); end if;
  if (select count(*) from hb_wallet_log l where l.user_id = u and l.kind = 'buy' and l.at > now() - interval '1 minute') >= 40 then return jsonb_build_object('ok', false, 'why', 'many', 'paid', w.paid, 'free', w.free); end if;
  f := least(w.free, pr); -- 덤 젤리부터 씀 (충전한 젤리는 환불할 수 있게 남겨 둠)
  update hb_wallet set free = free - f, paid = paid - (pr - f), updated_at = now() where user_id = u returning * into w;
  insert into hb_wallet_log (user_id, kind, ref, req, paid, free, bal) values (u, 'buy', p_item, k, -(pr - f), -f, w.paid + w.free);
  insert into hb_grants (user_id, kind, amount, note) values (u, kd, (it ->> 3)::int, '젤리 상점 · ' || (it ->> 5));
  return jsonb_build_object('ok', true, 'paid', w.paid, 'free', w.free, 'used', true);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_pack_jelly()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); w hb_wallet; n int := 1000;
begin
  -- 뉴비 패키지 젤리 (베타 기간 무료, 12/27, features/pack.js packJelly): 한 계정에 한 번, 덤 젤리로. 실결제(live)가 열리면 안 줌
  if u is null then return jsonb_build_object('ok', false, 'why', 'auth'); end if;
  if 'test' = 'live' then return jsonb_build_object('ok', false, 'why', 'closed'); end if;
  if not exists (select 1 from hb_saves s where s.user_id = u and s.data -> 'pack' ->> 'got' is not null) then return jsonb_build_object('ok', false, 'why', 'save'); end if; -- 패키지를 받은 세이브가 서버에 있어야
  insert into hb_wallet (user_id) values (u) on conflict (user_id) do nothing;
  select * into w from hb_wallet where user_id = u for update;
  if exists (select 1 from hb_wallet_log l where l.user_id = u and l.kind = 'gift' and l.ref = '뉴비 패키지') then return jsonb_build_object('ok', true, 'dup', true, 'paid', w.paid, 'free', w.free, 'used', true); end if;
  update hb_wallet set free = free + n, updated_at = now() where user_id = u returning * into w;
  insert into hb_wallet_log (user_id, kind, ref, free, bal) values (u, 'gift', '뉴비 패키지', n, w.paid + w.free);
  return jsonb_build_object('ok', true, 'n', n, 'paid', w.paid, 'free', w.free, 'used', true);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_pay_order(p_product text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); P jsonb := '[["pack1",1000,"뉴비 패키지",[["pack1",1]],1],["pack2",3300,"성장 패키지",[["pack2",1]],1],["je1",1100,"젤리 100개",[["jelly",100]],0],["je2",5500,"젤리 550개",[["jelly",500],["jellyf",50]],0],["je3",11000,"젤리 1,150개",[["jelly",1000],["jellyf",150]],0],["je4",33000,"젤리 3,600개",[["jelly",3000],["jellyf",600]],0],["je5",55000,"젤리 6,250개",[["jelly",5000],["jellyf",1250]],0]]'::jsonb; mode text := 'test'; pr jsonb; oid text;
begin
  -- 결제 주문 만들기 (12/21, features/pay.js): 가격·이름·지급은 서버 상품표(RULES.pay)로 — 승인은 Edge Function hb-pay-confirm → hb_pay_settle
  if uid is null then return jsonb_build_object('ok', false, 'why', 'auth'); end if;
  if mode = 'off' then return jsonb_build_object('ok', false, 'why', 'off'); end if;
  select e into pr from jsonb_array_elements(P) e where e ->> 0 = p_product;
  if pr is null then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  if (pr ->> 4)::int = 1 and exists (select 1 from hb_orders o where o.user_id = uid and o.product = p_product and o.status = 'paid') then return jsonb_build_object('ok', false, 'why', 'owned'); end if;
  if (select count(*) from hb_orders o where o.user_id = uid and o.created_at > now() - interval '1 hour') >= 30 then return jsonb_build_object('ok', false, 'why', 'many'); end if;
  oid := 'hb' || to_char(now() at time zone 'Asia/Seoul', 'YYMMDDHH24MISS') || substr(md5(random()::text || clock_timestamp()::text), 1, 12);
  insert into hb_orders (order_id, user_id, product, name, amount, reward) values (oid, uid, p_product, pr ->> 2, (pr ->> 1)::int, pr -> 3);
  return jsonb_build_object('ok', true, 'order_id', oid, 'amount', (pr ->> 1)::int, 'name', pr ->> 2, 'mode', mode);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_power(s jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare sk jsonb := coalesce(s->'sk', '{}'::jsonb); u jsonb := s->'det'->'u'; tr numeric := 0; m numeric; d numeric; rt numeric; bm numeric; cr numeric := (s->>'crit')::numeric;
begin
  -- 때리는 힘: 공격 × 스킬(위력·강화·쿨타임) × 치명 피해 × 공격 속도 × 보스 피해 (게임 core/rules.js powerHit 와 같은 식)
  if jsonb_typeof(u) = 'object' then select coalesce(sum(public.hb_save_num(u, e.key)), 0) into tr from jsonb_each(u) e; end if;
  m := greatest(1, coalesce(nullif(public.hb_save_num(s, 'skm'), 0), 1)) * (1 + 0.0042 * least(1000, greatest(0, tr))) / greatest(0.4, coalesce(nullif(public.hb_save_num(s->'duel', 'cd'), 0), 1));
  rt := greatest(1, least(5, coalesce(nullif(public.hb_save_num(s->'duel', 'rm'), 0), 1)) * (1 + least(5, public.hb_save_num(s->'duel', 'as'))));
  bm := greatest(1, least(20, coalesce(nullif(public.hb_save_num(s->'det', 'bm'), 0), 1)));
  d := (s->>'atk')::numeric * (1 + 0.5 * (m - 1)) * (1 + cr * (greatest(1.6, public.hb_save_num(s, 'critMul')) - 1)) / (1 + cr * (1.6 - 1)) * (1 + 0.4 * (rt - 1)) * (1 + 0.5 * (bm - 1));
  if d > 5000 then d := sqrt(5000 * d); end if;
  return round(
      d * 4 + (s->>'hp')::numeric * 0.5 + (s->>'def')::numeric * 6 + cr * 300
    + greatest(0, (s->>'spd')::numeric - 1) * 150
    + case when coalesce((s->>'bori')::boolean, false) then 50 + (coalesce((s->>'boriMul')::numeric, 1) - 1) * 300 else 0 end
    + (coalesce((sk->>'smash')::numeric, 0) + coalesce((sk->>'nag')::numeric, 0) + coalesce((sk->>'flash')::numeric, 0) + coalesce((sk->>'fist')::numeric, 0)) * 12
    + coalesce((sk->>'menhera')::numeric, 0) * 40)::integer;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_pvp_finish(p_match uuid, p_won boolean, p_log jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); m hb_matches; pa integer; pb integer; el float8; need float8; n integer := 0; why text := null; res jsonb;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into m from hb_matches where id = p_match and attacker = me for update;
  if not found or p_won is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if m.finished_at is not null then
    if m.won is not distinct from p_won and m.delta is not null then return jsonb_build_object('ok', true, 'delta', m.delta, 'rating', (select rating from hb_fighters where user_id = me), 'again', true); end if;
    return jsonb_build_object('ok', false, 'reason', 'done');
  end if;
  if jsonb_typeof(p_log) is distinct from 'array' or octet_length(p_log::text) > 2000 then p_log := null; end if;
  if p_won then
    select power into pa from hb_fighters where user_id = me;
    select power into pb from hb_fighters where user_id = m.defender;
    el := extract(epoch from now() - m.started_at);
    need := greatest(5, 9 / greatest(1, sqrt(greatest(1, pa)::float8 / greatest(1, pb))));
    if p_log is not null then select count(*) into n from jsonb_array_elements(p_log) x where x->>'w' = '1'; end if;
    why := case when el < need then 'fast' when pb > pa::float8 * 10 then 'gap' when n < 1 then 'log' end;
    if why is not null then
      insert into hb_flags(user_id, kind, detail) values (me, 'pvp_odd', jsonb_build_object('why', why, 'match', p_match, 'sec', round(el::numeric, 1), 'need', round(need::numeric, 1), 'mine', pa, 'his', pb, 'log', p_log));
      update hb_matches set finished_at = now(), won = true, log = p_log where id = p_match;
      return jsonb_build_object('ok', false, 'reason', 'odd');
    end if;
  end if;
  res := hb_pvp_settle(p_match, p_won, p_log);
  return coalesce(res, jsonb_build_object('ok', false, 'reason', 'done'));
end $function$;

CREATE OR REPLACE FUNCTION public.hb_pvp_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); my hb_fighters; today date := (now() at time zone 'Asia/Seoul')::date; r record; v_list jsonb; v_done jsonb; v_left integer; v_def jsonb;
begin
  if me is null then raise exception 'not signed in'; end if;
  for r in select id from hb_matches where attacker = me and finished_at is null and started_at < now() - make_interval(mins => 20) loop
    perform hb_pvp_settle(r.id, false, null);
  end loop;
  select * into my from hb_fighters where user_id = me;
  if not found then return jsonb_build_object('list', '[]'::jsonb, 'done', '[]'::jsonb, 'left', 0); end if;
  select count(*) into v_left from hb_fighters f where f.played and not f.hidden and f.user_id <> me
    and not exists (select 1 from hb_matches m where m.attacker = me and m.defender = f.user_id and m.day = today);
  select coalesce(jsonb_agg(to_jsonb(x) order by x.power), '[]'::jsonb) into v_list from (
    select f.user_id, f.nickname, f.snap, f.power, f.rating, f.wins, f.losses, hb_pvp_pts(my.rating, my.power, f.rating, f.power, true) as win, hb_pvp_pts(my.rating, my.power, f.rating, f.power, false) as lose
    from hb_fighters f where f.played and not f.hidden and f.user_id <> me
      and not exists (select 1 from hb_matches m where m.attacker = me and m.defender = f.user_id and m.day = today)
    order by abs(ln(greatest(1, f.power)::float8 / greatest(1, my.power))) limit 3) x;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]'::jsonb) into v_done from (
    select f.user_id, f.nickname, f.snap, f.power, f.rating, m.won, m.started_at as at
    from hb_matches m join hb_fighters f on f.user_id = m.defender where m.attacker = me and m.day = today and not f.hidden order by m.started_at desc limit 10) x;
  select jsonb_build_object('n', count(*), 'held', count(*) filter (where not attacker_won)) into v_def from hb_battles where defender = me and created_at > now() - interval '7 days';
  return jsonb_build_object('me', jsonb_build_object('rating', my.rating, 'wins', my.wins, 'losses', my.losses, 'power', my.power), 'list', v_list, 'done', v_done, 'left', v_left, 'def', v_def);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_pvp_pts(ra integer, pa integer, rb integer, pb integer, won boolean)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare gap float8; e float8;
begin
  gap := greatest(-400::float8, least(400::float8, log(greatest(1, pa)::numeric / greatest(1, pb)::numeric)::float8 * 400 * 0.8));
  e := 1 / (1 + power(10::float8, (rb - ra - gap) / 400));
  if won then return greatest(1, floor(32 * (1 - e) + 0.5)::integer); end if;
  return -floor(32 * e * 0.7 + 0.5)::integer;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_pvp_settle(p_match uuid, p_won boolean, p_log jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m hb_matches; a hb_fighters; b hb_fighters; d integer; dd integer;
begin
  select * into m from hb_matches where id = p_match for update;
  if not found or m.finished_at is not null then return null; end if;
  perform 1 from hb_fighters where user_id in (m.attacker, m.defender) order by user_id for update;
  select * into a from hb_fighters where user_id = m.attacker;
  select * into b from hb_fighters where user_id = m.defender;
  d := greatest(-a.rating, hb_pvp_pts(a.rating, a.power, b.rating, b.power, p_won));
  dd := greatest(-b.rating, -round(d * 0.5)::integer);
  update hb_fighters set rating = rating + d, wins = wins + (case when p_won then 1 else 0 end), losses = losses + (case when p_won then 0 else 1 end) where user_id = m.attacker;
  update hb_fighters set rating = rating + dd where user_id = m.defender;
  insert into hb_battles(attacker, defender, attacker_won, delta, ddelta, attacker_rating, defender_rating) values (m.attacker, m.defender, p_won, d, dd, a.rating + d, b.rating + dd);
  update hb_matches set finished_at = now(), won = p_won, delta = d, log = p_log where id = p_match;
  return jsonb_build_object('ok', true, 'delta', d, 'rating', a.rating + d);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_pvp_start(p_defender uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); my hb_fighters; f hb_fighters; today date := (now() at time zone 'Asia/Seoul')::date; r record; v_id uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into my from hb_fighters where user_id = me for update;
  if not found or my.hidden then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  for r in select id from hb_matches where attacker = me and finished_at is null loop
    perform hb_pvp_settle(r.id, false, null);
  end loop;
  select * into f from hb_fighters where user_id = p_defender and played and not hidden and user_id <> me;
  if not found then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  insert into hb_matches(attacker, defender, day) values (me, p_defender, today) on conflict (attacker, defender, day) do nothing returning id into v_id;
  if v_id is null then return jsonb_build_object('ok', false, 'reason', 'today'); end if;
  delete from hb_matches where attacker = me and day < today - 30;
  select * into my from hb_fighters where user_id = me;
  return jsonb_build_object('ok', true, 'match', v_id, 'win', hb_pvp_pts(my.rating, my.power, f.rating, f.power, true), 'lose', hb_pvp_pts(my.rating, my.power, f.rating, f.power, false));
end $function$;

CREATE OR REPLACE FUNCTION public.hb_raid_info()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); r hb_raid; my record; today text := to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD'); top jsonb; cnt int;
begin
  perform hb_raid_settle();
  r := hb_raid_ensure();
  select * into my from hb_raid_hits where week = r.week and user_id = me;
  select coalesce(jsonb_agg(jsonb_build_object('nickname', t.nickname, 'damage', t.damage, 'mine', t.user_id = me) order by t.damage desc), '[]'::jsonb) into top
    from (select x.user_id, x.damage, f.nickname from hb_raid_hits x join hb_fighters f on f.user_id = x.user_id and not f.hidden
          where x.week = r.week and x.damage > 0 order by x.damage desc limit 10) t;
  select count(*) into cnt from hb_raid_hits x where x.week = r.week and x.damage > 0;
  return jsonb_build_object('week', r.week, 'boss', r.boss, 'max_hp', r.max_hp, 'hp', r.hp, 'killed_at', r.killed_at,
    'ends_at', ((r.week::date + 7)::timestamp at time zone 'Asia/Seoul'), 'max_tries', 3, 'participants', cnt, 'top', top,
    'my', jsonb_build_object('damage', coalesce(my.damage, 0), 'tries_today', case when my.day = today then my.day_tries else 0 end));
end $function$;

CREATE OR REPLACE FUNCTION public.hb_raid_report(p_damage bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); h record; pw int; cap bigint; d bigint; tot bigint;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into h from hb_raid_hits where user_id = me and open_at is not null and open_at > now() - interval '3 minutes' order by open_at desc limit 1 for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_open'); end if;
  select power into pw from hb_fighters where user_id = me;
  cap := coalesce(pw, 0)::bigint * 60000 + 1000000;
  d := least(greatest(coalesce(p_damage, 0), 0), cap);
  if p_damage > cap then insert into hb_flags(user_id, kind, detail) values (me, 'raid_cap', jsonb_build_object('sent', p_damage, 'cap', cap, 'power', pw)); end if;
  update hb_raid_hits set damage = damage + d, open_at = null, last_at = now() where week = h.week and user_id = me returning damage into tot;
  update hb_raid set hp = greatest(0, hp - d), killed_at = coalesce(killed_at, case when hp - d <= 0 then now() end) where week = h.week;
  return jsonb_build_object('ok', true, 'damage', d, 'total', tot, 'capped', p_damage > cap, 'info', hb_raid_info());
end $function$;

CREATE OR REPLACE FUNCTION public.hb_raid_settle()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; h record; n int := 0; killed boolean;
begin
  perform pg_advisory_xact_lock(hashtext('hb_raid_settle'));
  for r in select * from hb_raid where week < hb_week_key(now()) and settled_at is null loop
    killed := r.killed_at is not null;
    for h in select x.*, row_number() over (order by x.damage desc) rk from hb_raid_hits x
             join hb_fighters f on f.user_id = x.user_id and not f.hidden where x.week = r.week and x.damage > 0 loop
      if killed then
        insert into hb_grants(user_id, kind, amount, note) values (h.user_id, 'stones', 40, '지난 주 월드 보스 처치 보상'), (h.user_id, 'gold', 500000, '지난 주 월드 보스 처치 보상');
        if h.rk = 1 then insert into hb_grants(user_id, kind, amount, note) values (h.user_id, 'stones', 100, '지난 주 월드 보스 피해량 1위 보상'), (h.user_id, 'gold', 1500000, '지난 주 월드 보스 피해량 1위 보상');
        elsif h.rk <= 3 then insert into hb_grants(user_id, kind, amount, note) values (h.user_id, 'stones', 60, '지난 주 월드 보스 피해량 ' || h.rk || '위 보상'), (h.user_id, 'gold', 800000, '지난 주 월드 보스 피해량 ' || h.rk || '위 보상');
        end if;
      else
        insert into hb_grants(user_id, kind, amount, note) values (h.user_id, 'stones', 15, '지난 주 월드 보스 참가 보상');
      end if;
      n := n + 1;
    end loop;
    update hb_raid set settled_at = now() where week = r.week;
  end loop;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_raid_start()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); r hb_raid; today text := to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD'); h record;
begin
  if me is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from hb_fighters where user_id = me) then return jsonb_build_object('ok', false, 'reason', 'register'); end if;
  if (now() at time zone 'Asia/Seoul')::date >= '2027-01-04'::date then return jsonb_build_object('ok', false, 'reason', 'moved'); end if; -- 1/4 부터는 오빠 기강잡기
  r := hb_raid_ensure();
  insert into hb_raid_hits(week, user_id) values (r.week, me) on conflict do nothing;
  select * into h from hb_raid_hits where week = r.week and user_id = me for update;
  if h.day is distinct from today then h.day_tries := 0; end if;
  if h.day_tries >= 3 then return jsonb_build_object('ok', false, 'reason', 'tries'); end if;
  update hb_raid_hits set day = today, day_tries = h.day_tries + 1, tries = tries + 1, open_at = now() where week = r.week and user_id = me;
  return jsonb_build_object('ok', true, 'info', hb_raid_info());
end $function$;

CREATE OR REPLACE FUNCTION public.hb_sand_board(p_wk date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_real jsonb; n int; base numeric; f numeric; v_out jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'emb', q.emb, 'col', q.col, 'total', q.total, 'n', q.n)), '[]'::jsonb), count(*) into v_real, n
    from (select g.id, g.name, g.emb, g.col, sum(h.score)::bigint as total, count(*)::int as n from public.hb_sand_hits h join public.hb_guilds g on g.id = h.guild_id
          where h.wk = p_wk and h.score > 0 group by g.id, g.name, g.emb, g.col) q;
  if n < 3 then -- 진짜 길드가 모자라면 이웃 길드(NPC)가 함께: 지난주 가장 잘한 길드에 맞추고, 일주일 동안 조금씩 쌓임
    select max((x ->> 'total')::numeric) into base from public.hb_sand_weeks w, jsonb_array_elements(w.board) x where w.wk = p_wk - 7 and x ->> 'npc' is null;
    base := greatest(coalesce(base, 27000), 3500);
    f := least(1, greatest(0, extract(epoch from now() - (p_wk::timestamp at time zone 'Asia/Seoul')) / 604800));
    select v_real || jsonb_agg(jsonb_build_object('npc', k.i, 'total', floor(base * k.m * f)::bigint)) into v_real from unnest(array[1.02, 0.8, 0.5]::numeric[]) with ordinality k(m, i);
  end if;
  select coalesce(jsonb_agg(z.x || jsonb_build_object('rk', z.rk) order by z.rk), '[]'::jsonb) into v_out
    from (select x, row_number() over (order by (x ->> 'total')::bigint desc, (x ->> 'npc' is null) desc, (x ->> 'id')::bigint) as rk from jsonb_array_elements(v_real) x) z;
  return v_out;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_sand_info()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); v_wk date := public.hb_guild_wk(); td date := (now() at time zone 'Asia/Seoul')::date; m public.hb_sand_me; gid bigint;
begin
  if u is null then raise exception 'not signed in'; end if;
  perform public.hb_sand_roll();
  select * into m from public.hb_sand_me x where x.user_id = u;
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  return jsonb_build_object('ok', true, 'nick', public.hb_auc_ok(u), 'wk', v_wk, 'ends', ((v_wk + 7)::timestamp at time zone 'Asia/Seoul'), 'gid', gid,
    'me', jsonb_build_object('today', case when m.day = td then m.top else 0 end, 'best', coalesce(m.best, 0), 'gr', coalesce(m.gr, -1), 'cap', coalesce(m.cap, 0),
      'score', coalesce((select sum(h.score) from public.hb_sand_hits h where h.user_id = u and h.wk = v_wk), 0)),
    'board', public.hb_sand_board(v_wk),
    'mates', case when gid is null then '[]'::jsonb else (select coalesce(jsonb_agg(jsonb_build_object('user_id', x.user_id, 'nickname', f.nickname, 'snap', f.snap, 'power', f.power, 'rating', f.rating, 'wins', f.wins, 'losses', f.losses, 'guild', f.guild,
        'score', coalesce(h.score, 0), 'n', coalesce(h.n, 0), 'td', coalesce(s.day = td and s.top > 0, false), 'gr', coalesce(s.gr, -1)) order by coalesce(h.score, 0) desc, h.last_at, x.joined_at), '[]'::jsonb)
      from public.hb_guild_members x join public.hb_fighters f on f.user_id = x.user_id left join public.hb_sand_hits h on h.wk = v_wk and h.guild_id = gid and h.user_id = x.user_id left join public.hb_sand_me s on s.user_id = x.user_id where x.guild_id = gid) end,
    'buff', (select jsonb_build_object('w', w.wk, 'r', w.rk) from public.hb_sand_won w where w.user_id = u and w.wk = v_wk and w.guild_id = gid));
end $function$;

CREATE OR REPLACE FUNCTION public.hb_sand_report(p_damage bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); v_wk date := public.hb_guild_wk(); td date := (now() at time zone 'Asia/Seoul')::date; m public.hb_sand_me; pw numeric; v_cap numeric; d bigint; sc bigint; v_gr int; pay int; gid bigint; info jsonb;
begin
  if u is null then raise exception 'not signed in'; end if;
  select * into m from public.hb_sand_me x where x.user_id = u and x.open_at > now() - interval '5 minutes' for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_open'); end if;
  if m.day is distinct from td then m.top := 0; m.tries := 1; end if; -- 싸우는 사이 날이 바뀌면 새 날의 점수
  select power into pw from public.hb_fighters where user_id = u;
  v_cap := coalesce(pw, 0) * coalesce(pw, 0) * 1 + 1000000;
  d := least(greatest(coalesce(p_damage, 0), 0), v_cap);
  if p_damage > v_cap then insert into public.hb_flags (user_id, kind, detail) values (u, 'sand_cap', jsonb_build_object('sent', p_damage, 'cap', v_cap, 'power', pw)); end if;
  sc := floor(30 * power(d::double precision, 0.2));
  select count(*) - 1 into v_gr from unnest(array[1, 3000, 6700, 15000, 33000, 73000, 160000, 360000, 790000, 1800000, 3900000, 8700000, 19000000, 43000000, 95000000, 210000000, 470000000, 1000000000, 2300000000, 5100000000, 11000000000, 25000000000, 56000000000, 120000000000, 270000000000, 610000000000, 1400000000000, 3000000000000]::bigint[]) t where t <= d;
  v_gr := greatest(v_gr, m.gr); -- 급수는 내려가지 않음
  select coalesce(sum(case when i < 19 then 100 else 500 end), 0) into pay from generate_series(m.gr + 1, v_gr) i where i > 0; -- 19급은 누구나 받는 시작이라 보상 없음
  update public.hb_sand_me x set open_at = null, day = td, tries = m.tries, top = greatest(m.top, sc), best = greatest(x.best, d), gr = v_gr where x.user_id = u;
  if pay > 0 then insert into public.hb_grants (user_id, kind, amount, note) values (u, 'stones', pay, '기강 급수 보상'); end if;
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if sc > m.top then -- 하루에 가장 높은 점수 하나만: 넘은 만큼만 더함
    insert into public.hb_sand_hits as h (wk, guild_id, user_id, score, n, last_at) values (v_wk, coalesce(gid, 0), u, sc - m.top, 1, now())
      on conflict (wk, guild_id, user_id) do update set score = h.score + excluded.score, n = h.n + case when m.top = 0 then 1 else 0 end, last_at = now();
    if gid is not null and m.top = 0 then perform public.hb_guild_sys(gid, 'sand', u, sc::text); end if; -- 그날 첫 판은 길드 대화에 알림
  end if;
  info := public.hb_sand_info();
  return jsonb_build_object('ok', true, 'got', sc, 'prev', m.top, 'today', greatest(m.top, sc), 'was', m.gr, 'gr', v_gr, 'pay', pay, 'score', info -> 'me' -> 'score', 'capped', p_damage > v_cap,
    'rk', case when gid is null then 0 else (select count(*) + 1 from public.hb_sand_hits h, public.hb_sand_hits me where me.wk = v_wk and me.guild_id = gid and me.user_id = u and h.wk = v_wk and h.guild_id = gid and h.score > me.score) end, 'info', info);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_sand_roll()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare w record; r record; b jsonb; n int := 0; s int; note text;
begin
  if not exists (select 1 from public.hb_sand_hits h where h.wk < public.hb_guild_wk() and not exists (select 1 from public.hb_sand_weeks x where x.wk = h.wk)) then return 0; end if;
  perform pg_advisory_xact_lock(hashtext('hb_sand_roll'));
  for w in select distinct h.wk from public.hb_sand_hits h where h.wk < public.hb_guild_wk() and not exists (select 1 from public.hb_sand_weeks x where x.wk = h.wk) order by h.wk loop
    b := public.hb_sand_board(w.wk);
    insert into public.hb_sand_weeks (wk, board) values (w.wk, b);
    perform public.hb_guild_sys((e ->> 'id')::bigint, 'sandwk', null, e ->> 'rk') from jsonb_array_elements(b) e where e ->> 'id' is not null;
    -- 한 사람에 한 번: 지금 있는 길드의 기록이 먼저, 없으면 점수가 높은 기록
    for r in select distinct on (q.user_id) q.*, (m.guild_id is not null) as inn from (
        select h.user_id, h.guild_id, h.score, coalesce((x.x ->> 'rk')::int, 0) as grk, row_number() over (partition by h.guild_id order by h.score desc, h.last_at) as inrk, count(*) over (partition by h.guild_id) as cnt
          from public.hb_sand_hits h left join lateral (select e as x from jsonb_array_elements(b) e where (e ->> 'id')::bigint = h.guild_id) x on true where h.wk = w.wk and h.score > 0) q
        left join public.hb_guild_members m on m.user_id = q.user_id and m.guild_id = q.guild_id
        order by q.user_id, (m.guild_id is not null) desc, q.score desc loop
      s := 100; note := '지난주 기강잡기 보상';
      if r.inn and r.grk > 0 then
        note := note || ' · 우리 길드 ' || r.grk || '위';
        if r.cnt > 1 and r.inrk <= 3 then s := s + (array[200, 100, 50])[r.inrk]; note := note || ' · 길드 안 ' || r.inrk || '위'; end if;
        if r.grk <= 3 then insert into public.hb_sand_won (wk, user_id, guild_id, rk) values (w.wk + 7, r.user_id, r.guild_id, r.grk) on conflict do nothing; end if;
        if r.cnt > 1 and r.inrk = 1 then update public.hb_sand_me set cap = cap + 1 where user_id = r.user_id; end if;
      end if;
      insert into public.hb_grants (user_id, kind, amount, note) values (r.user_id, 'stones', s, note), (r.user_id, 'gold', 1000000, note);
      n := n + 1;
    end loop;
  end loop;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_sand_start()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); td date := (now() at time zone 'Asia/Seoul')::date; m public.hb_sand_me;
begin
  if u is null then raise exception 'not signed in'; end if;
  if td < '2027-01-04'::date then return jsonb_build_object('ok', false, 'reason', 'soon'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if not exists (select 1 from public.hb_guild_members g where g.user_id = u) then return jsonb_build_object('ok', false, 'reason', 'guild'); end if; -- 길드 콘텐츠
  perform public.hb_sand_roll();
  insert into public.hb_sand_me (user_id) values (u) on conflict do nothing;
  select * into m from public.hb_sand_me x where x.user_id = u for update;
  if m.day is distinct from td then m.tries := 0; m.top := 0; end if;
  update public.hb_sand_me set day = td, tries = m.tries + 1, top = m.top, open_at = now() where user_id = u; -- 몇 번이든 도전할 수 있고, 오늘 가장 높은 점수만 남음
  return jsonb_build_object('ok', true, 'today', m.top);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_save_push(p_data jsonb, p_ep2 jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); prev public.hb_saves; h numeric := 0; g record; why text := null; maxenh numeric := 0;
  gG numeric := 0; gS numeric := 0; gA numeric := 0; gW numeric := 0; gL numeric := 0; gI numeric := 0; gC numeric := 0; dG numeric := 0; dS numeric := 0;
  k text; d record; nNew int := 0; newKeys text[] := '{}';
  bd jsonb; nb jsonb; bG numeric; bS numeric; bW numeric; bL numeric; bA numeric; bI numeric; cG numeric := 0; cS numeric := 0;
  uG numeric := 0; uS numeric := 0; uW numeric := 0; uL numeric := 0; uA numeric := 0; e record; nv int; pv int; cap int; lv int; jb jsonb;
  xp numeric := 0; xS numeric := 0; xG numeric := 0; xLo numeric := 0; xd text; bX numeric := 0; t jsonb;
  gX numeric := 0; gB numeric := 0; gT numeric := 0; gF numeric := 0; vF numeric := 0; vX numeric := 0; vG numeric := 0; vB numeric := 0;
  bT numeric := 0; tP int := 0; tN int := 0; tS numeric := 0; tr jsonb := '{}'::jsonb; cut numeric;
begin
  if u is null then raise exception 'hb:auth'; end if;
  if p_data is null and p_ep2 is null then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  select * into prev from public.hb_saves where user_id = u for update;
  nb := prev.bud;
  if p_data is not null then
    select coalesce(max(case when jsonb_typeof(value) = 'number' then value::text::numeric else 0 end), 0) into maxenh from jsonb_each(coalesce(p_data -> 'enh', '{}'::jsonb));
    if public.hb_save_num(p_data, 'lv') > 50 then why := 'lv';
    elsif maxenh > 30 then why := 'enh';
    elsif public.hb_save_num(p_data, 'gold') < 0 or public.hb_save_num(p_data, 'stones') < 0 then why := 'neg';
    end if;
    -- 강화: 오른 장비마다 등급 한도(예전에 넘긴 단계는 그대로 둠) + 최소 비용(골드·돌파 강화석)을 재화 한도에서 뺌
    if why is null then
      jb := '{"dev":["starstick"],"career":["goldpan","limitbag","clutch"],"cheer":["bat","lightstick","uniform","cheercap","spike","cheerbag"],"bride":["bouquet","wdress","veil"],"fish":["net","vest","bucket","rainboot","wingshoes","tackle"],"mind":["lens_heart","glove_lace"]}'::jsonb -> coalesce(p_data ->> 'job', '');
      for e in select x.key, x.value from jsonb_each(coalesce(p_data -> 'enh', '{}'::jsonb)) x where jsonb_typeof(x.value) = 'number' loop
        nv := floor(e.value::text::numeric);
        if prev.data is not null and jsonb_typeof(prev.data -> 'enh' -> e.key) = 'number' then pv := floor((prev.data -> 'enh' ->> e.key)::numeric);
        else select coalesce(max(i.enh), 0) into pv from public.hb_items i where i.owner = u and i.okey = e.key and i.state in ('own', 'deliver'); end if;
        continue when nv <= pv;
        select x.rar into d from public.hb_item_defs x where x.id = split_part(e.key, '#', 1);
        if found then
          cap := case when d.rar >= 4 or coalesce(jb ? split_part(e.key, '#', 1), false) then 30 else (array[10, 15, 20, 25, 25, 25, 25])[d.rar + 1] end;
          if nv > cap then why := 'enh_cap'; exit; end if;
        end if;
        cG := cG + floor(140 * (power(1.3::numeric, nv) - power(1.3::numeric, pv)) / (1.3 - 1));
        for lv in greatest(pv, 25) .. nv - 1 loop cS := cS + coalesce((array[1000, 1500, 2000, 2500, 3000])[lv - 24], 0); end loop;
      end loop;
      -- 강화 물려주기(12/25): 다른 장비에서 내려간 단계만큼은 이미 치른 값이라 뺌 (받은 장비가 오른 만큼 준 장비가 내려감)
      if why is null and prev.data is not null and (cG > 0 or cS > 0) then
        for e in select x.key, x.value from jsonb_each(coalesce(prev.data -> 'enh', '{}'::jsonb)) x where jsonb_typeof(x.value) = 'number' loop
          pv := least(30, floor(e.value::text::numeric));
          nv := case when jsonb_typeof(p_data -> 'enh' -> e.key) = 'number' then floor((p_data -> 'enh' ->> e.key)::numeric) else 0 end;
          continue when nv >= pv;
          cG := cG - floor(140 * (power(1.3::numeric, pv) - power(1.3::numeric, nv)) / (1.3 - 1));
          for lv in greatest(nv, 25) .. pv - 1 loop cS := cS - coalesce((array[1000, 1500, 2000, 2500, 3000])[lv - 24], 0); end loop;
        end loop;
        cG := greatest(0, cG); cS := greatest(0, cS);
      end if;
    end if;
    if why is null and prev.data is not null then
      h := least(24, greatest(0, extract(epoch from (now() - prev.updated_at)) / 3600));
      for g in select q.kind, sum(q.amount) s, max(q.amount) m, count(*) n from (select x.kind, x.amount::numeric amount from public.hb_grants x where x.user_id = u and x.claimed_at > prev.updated_at - interval '5 minutes'
          union all select c.kind, c.amount from public.hb_coupon_sum(u, prev.updated_at - interval '5 minutes') c) q group by q.kind loop
        if g.kind = 'gold' then gG := g.s; elsif g.kind = 'stones' then gS := g.s; elsif g.kind = 'auto' then gA := g.s;
        elsif g.kind = 'awaken' then gW := g.m; elsif g.kind = 'stage' then gL := ceil(g.m / 4.0); elsif g.kind = 'items' then gI := gI + g.n * 9;
        elsif g.kind = 'cpn_item' then gI := gI + g.s; elsif g.kind = 'cpn_aw' then gC := g.s;
        elsif g.kind = 'bxp' then gX := g.s; elsif g.kind = 'bgold' then gB := g.s; elsif g.kind = 'bat' then gT := g.s; elsif g.kind = 'lift' then gF := g.s; end if; -- 쿠폰: 장비 개수 · 각성 +n
      end loop;
      select coalesce(sum(amount) filter (where kind = 'gold'), 0), coalesce(sum(amount) filter (where kind = 'stones'), 0) into dG, dS
        from public.hb_escrow where owner = u and created_at >= prev.updated_at;
      -- 남은 한도(bud): 기본값까지 쌓이고 시간당 채워짐 → 늘어난 만큼 깎임 (11/30: 예전엔 저장마다 기본값이 새로 생겨서 1분마다 조금씩 올리면 통과)
      bd := coalesce(prev.bud, '{}'::jsonb);
      bG := least(500000000, coalesce((bd ->> 'g')::numeric, 500000000) + 2000000000 * h);
      bS := least(50000, coalesce((bd ->> 's')::numeric, 50000) + 5000 * h);
      bW := least(60, coalesce((bd ->> 'w')::numeric, 60) + 45 * h);
      bL := least(5, coalesce((bd ->> 'l')::numeric, 5) + 15 * h);
      bA := least(43200, coalesce((bd ->> 'a')::numeric, 43200) + 7200 * h);
      bI := least(30, coalesce((bd ->> 'i')::numeric, 30) + 30 * h);
      -- 강화석 교환소(12/3): 그 사이 산 개수만큼 강화석 한도에서 빼고, 그 값(구간별)만큼 골드가 줄었어야 함. 서버 날짜(한국)로 하루 2배까지(기기 시간대 차이 여유)
      if coalesce(p_data -> 'xch' ->> 'day', '') <> '' then
        xp := case when prev.data -> 'xch' ->> 'day' = p_data -> 'xch' ->> 'day' then coalesce(public.hb_save_num(prev.data -> 'xch', 'n'), 0) else 0 end;
        xS := least(greatest(coalesce(public.hb_save_num(p_data -> 'xch', 'n'), 0) - xp, 0), 5000);
        for t in select value from jsonb_array_elements('[[100,3000],[100,6000],[100,12000],[700,15000],[4000,20000]]'::jsonb) loop
          xG := xG + greatest(0, least(xp + xS, xLo + (t ->> 0)::numeric) - greatest(xp, xLo)) * (t ->> 1)::numeric; xLo := xLo + (t ->> 0)::numeric;
        end loop;
      end if;
      -- 보스 타워(12/28): 그 사이 처음 깬 층의 보상(강화석·자동사냥·초월 장비)은 한도에서 뺌. 층수에도 따로 한도 [한꺼번에, 시간당]
      bT := least(500, coalesce((bd ->> 't')::numeric, 500) + 900 * h);
      tP := greatest(0, least(100000, floor(coalesce(public.hb_save_num(prev.data -> 'tower', 'best'), 0))))::int;
      tN := least(greatest(0, least(100000, floor(coalesce(public.hb_save_num(p_data -> 'tower', 'best'), 0)))::int - tP), floor(bT)::int);
      if tN > 0 then
        select sum((10 + 4 * f) * case when f % 10 = 0 then 2 else 1 end) into tS from generate_series(tP + 1, tP + tN) f;
        tS := tS + ((tP + tN) / 10 - tP / 10) * 120; -- 초월을 다 가졌으면 강화석으로
        gI := gI + (tP + tN) / 10 - tP / 10;
        gA := gA + ((tP + tN) / 5 - tP / 5) * 1800;
        gS := gS + tS;
      end if;
      xd := to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD');
      bX := case when bd ->> 'xd' = xd then coalesce((bd ->> 'x')::numeric, 0) else 0 end;
      uG := public.hb_save_num(p_data, 'gold') - public.hb_save_num(prev.data, 'gold') + cG - gG + xG;
      uS := public.hb_save_num(p_data, 'stones') - public.hb_save_num(prev.data, 'stones') + cS - gS - xS;
      -- 그 사이 맡긴 돈(입찰·교환): 서버 세이브(prev)에선 맡길 때 이미 빠졌음 → 설명 안 되게 늘어난 만큼까지만 한 번 더 셈(맡긴 돈 되살리기 막기).
      -- 12/24: 예전엔 맡긴 돈을 통째로 늘어난 걸로 쳐서, 연달아 입찰하거나 한 번에 5천만 넘게 입찰하면 멀쩡한 세이브가 계속 거절됐음
      uG := uG + least(dG, greatest(0, uG));
      uS := uS + least(dS, greatest(0, uS));
      uW := public.hb_save_num(p_data, 'aw') - greatest(public.hb_save_num(prev.data, 'aw'), gW) - gC;
      uL := public.hb_save_loops(p_data) - public.hb_save_loops(prev.data) - gL;
      uA := public.hb_save_num(p_data, 'autoBonus') - public.hb_save_num(prev.data, 'autoBonus') - gA;
      -- 부스터·보조배터리(12/24, 젤리 상점): 받은 만큼만 늘 수 있음(개수 × 1시간 + 켜 둔 초). 쓴 시간만큼은 골드·각성 한도를 한 배 더
      vX := coalesce(public.hb_save_num(p_data -> 'boost', 'x'), 0) * 3600 + coalesce(public.hb_save_num(p_data -> 'boost', 'xt'), 0) - coalesce(public.hb_save_num(prev.data -> 'boost', 'x'), 0) * 3600 - coalesce(public.hb_save_num(prev.data -> 'boost', 'xt'), 0) - gX * 3600;
      vG := coalesce(public.hb_save_num(p_data -> 'boost', 'g'), 0) * 3600 + coalesce(public.hb_save_num(p_data -> 'boost', 'gt'), 0) - coalesce(public.hb_save_num(prev.data -> 'boost', 'g'), 0) * 3600 - coalesce(public.hb_save_num(prev.data -> 'boost', 'gt'), 0) - gB * 3600;
      vB := coalesce(public.hb_save_num(p_data -> 'boost', 'b'), 0) - coalesce(public.hb_save_num(prev.data -> 'boost', 'b'), 0) - gT;
      vF := coalesce(public.hb_save_num(p_data -> 'boost', 'l'), 0) - coalesce(public.hb_save_num(prev.data -> 'boost', 'l'), 0) - gF; -- 보스 타워 100층 스킵권 (12/28)
      uG := uG - greatest(0, -vG) / 3600 * 2000000000; uW := uW - greatest(0, -vX) / 3600 * 45;
      if vX > 1 or vG > 1 or vB > 0 or vF > 0 then why := 'boost';
      elsif uW > bW then why := 'aw';
      elsif uL > bL then why := 'loops';
      elsif bX + xS > 2 * 5000 then why := 'xch';
      else
        -- 12/28: 골드·강화석·자동사냥 시간은 한도를 넘어도 세이브를 통째로 되돌리지 않고 넘은 만큼만 빼고 받음(예전엔 보스 타워 층까지 되돌아갔음).
        -- 가진 것에서 못 빼면(안 치른 강화 값이 더 큼) 예전처럼 거절
        if uG > bG then cut := ceil(uG - bG); if public.hb_save_num(p_data, 'gold') < cut then why := 'gold'; else p_data := jsonb_set(p_data, '{gold}', to_jsonb(public.hb_save_num(p_data, 'gold') - cut)); tr := tr || jsonb_build_object('gold', cut); uG := bG; end if; end if;
        if uS > bS then cut := ceil(uS - bS); if public.hb_save_num(p_data, 'stones') < cut then why := 'stones'; else p_data := jsonb_set(p_data, '{stones}', to_jsonb(public.hb_save_num(p_data, 'stones') - cut)); tr := tr || jsonb_build_object('stones', cut); uS := bS; end if; end if;
        if uA > bA then cut := ceil(uA - bA); if public.hb_save_num(p_data, 'autoBonus') < cut then why := 'auto'; else p_data := jsonb_set(p_data, '{autoBonus}', to_jsonb(public.hb_save_num(p_data, 'autoBonus') - cut)); tr := tr || jsonb_build_object('auto', cut); uA := bA; end if; end if;
      end if;
    elsif why is null then
      if public.hb_save_num(p_data, 'gold') > 1000000000 or public.hb_save_num(p_data, 'stones') > 100000 or public.hb_save_num(p_data, 'aw') > 3000 then why := 'first';
      elsif coalesce(public.hb_save_num(p_data -> 'boost', 'x'), 0) + coalesce(public.hb_save_num(p_data -> 'boost', 'g'), 0) + coalesce(public.hb_save_num(p_data -> 'boost', 'b'), 0) + coalesce(public.hb_save_num(p_data -> 'boost', 'l'), 0) > coalesce((select sum(q.amount) from public.hb_grants q where q.user_id = u and q.kind in ('bxp', 'bgold', 'bat', 'lift')), 0) then why := 'boost'; end if;
    end if;
    -- 젤리 상점 옷: 산 적(선물함)·쿠폰으로 받은 적이 있어야 새로 가질 수 있음
    if why is null then
      for k in select jsonb_object_keys(coalesce(p_data -> 'cos' -> 'own', '{}'::jsonb)) loop
        continue when coalesce(prev.data -> 'cos' -> 'own' ? k, false) or not exists (select 1 from jsonb_array_elements('[["bx1",50,"bxp",1,0,"경험치 부스터"],["bx5",200,"bxp",5,0,"경험치 부스터 5개"],["bg1",50,"bgold",1,0,"골드 부스터"],["bg5",200,"bgold",5,0,"골드 부스터 5개"],["ba1",30,"bat",1,0,"보조배터리"],["ba10",250,"bat",10,0,"보조배터리 10개"],["tw1",300,"lift",1,0,"보스 타워 100층 스킵권"],["go1",30,"gold",10000000,0,"골드 1,000만"],["go2",120,"gold",50000000,0,"골드 5,000만"],["go3",600,"gold",300000000,0,"골드 3억"],["st1",100,"stones",1000,0,"강화석 1,000개"],["st2",500,"stones",5500,0,"강화석 5,500개"],["st3",1000,"stones",12000,0,"강화석 12,000개"],["au1",100,"auto",10800,0,"자동사냥 3시간"],["au2",300,"auto",36000,0,"자동사냥 10시간"],["au3",800,"auto",108000,0,"자동사냥 30시간"],["ch2",500,"cos_h_fairy",1,1,"달빛 요정 희수"],["ch3",400,"cos_h_ribbon",1,1,"핑크 리본 희수"],["ch4",600,"cos_h_cartoon",1,1,"카툰 희수"],["ch5",450,"cos_h_doll",1,1,"뜨개 인형 희수"],["ch6",500,"cos_h_swan",1,1,"백조 발레리나 희수"],["ch7",550,"cos_h_rose",1,1,"장미 아가씨 희수"],["ch8",750,"cos_h_dragon",1,1,"흑룡 기사 희수"],["ch9",650,"cos_h_seon",1,1,"날개옷 선녀 희수"],["cb2",300,"cos_b_fairy",1,1,"달빛 요정 보리"],["cb3",200,"cos_b_ribbon",1,1,"핑크 리본 보리"],["cb4",400,"cos_b_cartoon",1,1,"카툰 보리"],["cb5",250,"cos_b_doll",1,1,"뜨개 인형 보리"],["cb6",300,"cos_b_swan",1,1,"아기 백조 보리"],["cb7",350,"cos_b_rose",1,1,"장미 보리"],["cb8",450,"cos_b_dragon",1,1,"아기 흑룡 보리"],["cb9",400,"cos_b_seon",1,1,"꽃구름 탄 보리"]]'::jsonb) j where j ->> 2 = 'cos_' || k);
        continue when exists (select 1 from public.hb_grants q where q.user_id = u and q.kind = 'cos_' || k);
        continue when exists (select 1 from public.hb_coupon_uses q join public.hb_coupons c on c.code = q.code where q.user_id = u and c.rewards @> jsonb_build_array(jsonb_build_object('k', 'look', 'id', k)));
        why := 'cos'; exit;
      end loop;
    end if;
    if why is null then
      for k in select jsonb_object_keys(coalesce(p_data -> 'inv', '{}'::jsonb)) loop
        select x.rar, x.tradable into d from public.hb_item_defs x where x.id = split_part(k, '#', 1);
        continue when not found or not d.tradable;
        if exists (select 1 from public.hb_item_gone x where x.user_id = u and x.okey = k) then why := 'item_gone'; exit; end if;
        if exists (select 1 from public.hb_items i where i.owner = u and i.okey = k and i.state = 'escrow') then why := 'escrow'; exit; end if;
        if not exists (select 1 from public.hb_items i where i.owner = u and i.okey = k and i.state in ('own', 'deliver')) then
          newKeys := newKeys || k; if d.rar >= 4 then nNew := nNew + 1; end if;
        end if;
      end loop;
      if why is null and prev.data is not null and nNew > bI + gI then why := 'items';
      elsif why is null and prev.data is null and nNew > 30 + gI then why := 'items'; end if;
      if why is null and prev.data is not null then
        nb := jsonb_build_object('g', bG - greatest(0, uG), 's', bS - greatest(0, uS), 'w', bW - greatest(0, uW), 'l', bL - greatest(0, uL), 'a', bA - greatest(0, uA), 'i', bI - greatest(0, nNew - gI), 'x', bX + xS, 'xd', xd, 't', bT - tN);
      end if;
    end if;
    if why is not null then
      insert into public.hb_flags (user_id, kind, detail) values (u, 'save_reject', jsonb_build_object('why', why, 'h', round(coalesce(h, -1), 2), 'new_items', nNew,
        'gold', jsonb_build_array(public.hb_save_num(prev.data, 'gold'), public.hb_save_num(p_data, 'gold')), 'stones', jsonb_build_array(public.hb_save_num(prev.data, 'stones'), public.hb_save_num(p_data, 'stones')),
        'aw', jsonb_build_array(public.hb_save_num(prev.data, 'aw'), public.hb_save_num(p_data, 'aw')), 'lv', public.hb_save_num(p_data, 'lv'), 'enh', maxenh,
        'cost', jsonb_build_array(cG, cS), 'bud', jsonb_build_array(bG, bS)));
      return jsonb_build_object('ok', false, 'reason', why, 'data', prev.data, 'ep2', prev.ep2);
    end if;
    if tr <> '{}'::jsonb and not exists (select 1 from public.hb_flags q where q.user_id = u and q.kind = 'save_trim' and q.at > now() - interval '10 minutes') then
      insert into public.hb_flags (user_id, kind, detail) values (u, 'save_trim', jsonb_build_object('cut', tr, 'h', round(h, 2), 'tower', jsonb_build_array(tP, tP + tN), 'bud', jsonb_build_array(bG, bS, bA)));
    end if;
  end if;
  insert into public.hb_saves (user_id, data, ep2, updated_at, bud) values (u, p_data, p_ep2, now(), nb)
  on conflict (user_id) do update set data = coalesce(excluded.data, public.hb_saves.data), ep2 = coalesce(excluded.ep2, public.hb_saves.ep2), updated_at = now(), bud = excluded.bud;
  if p_data is not null then
    insert into public.hb_items (owner, okey, def, src) select u, x, split_part(x, '#', 1), 'save' from unnest(newKeys) x on conflict do nothing;
    update public.hb_items i set state = 'own', updated_at = now() where i.owner = u and i.state = 'deliver' and (p_data -> 'inv') ? i.okey;
    update public.hb_items i set enh = public.hb_save_num(p_data -> 'enh', i.okey)::int, ilv = public.hb_save_num(p_data -> 'ilv', i.okey)::int,
      iexp = public.hb_save_num(p_data -> 'iexp', i.okey)::int, ref = p_data -> 'ref' -> i.okey, updated_at = now()
      where i.owner = u and i.state = 'own' and (p_data -> 'inv') ? i.okey;
    update public.hb_items i set state = 'gone', okey = null, updated_at = now()
      where i.owner = u and i.state = 'own' and not ((p_data -> 'inv') ? i.okey) and i.updated_at < now() - interval '10 minutes';
  end if;
  return jsonb_build_object('ok', true) || case when tr = '{}'::jsonb then '{}'::jsonb else jsonb_build_object('trim', tr) end;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_season_rollover()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare cur text; nowk text := hb_week_key(now()); r record; n int := 0; rw text;
begin
  perform pg_advisory_xact_lock(hashtext('hb_season_rollover'));
  select value into cur from hb_meta where key = 'season';
  if cur is null then insert into hb_meta values ('season', nowk); return 'init'; end if;
  if cur = nowk then return 'same'; end if;

  for r in select f.*, row_number() over (order by f.rating desc, f.wins desc, f.power desc) as rk
           from hb_fighters f where (f.wins + f.losses) > 0 and not f.hidden loop
    n := n + 1;
    rw := case when r.rk = 1 then '강화석 150 · 300만G · 자동사냥 3시간' when r.rk = 2 then '강화석 100 · 200만G · 자동사냥 2시간' when r.rk = 3 then '강화석 70 · 100만G · 자동사냥 1시간' when r.rk <= 10 then '강화석 30 · 30만G' else '강화석 10' end;
    insert into hb_season_results(season, rank, user_id, nickname, rating, wins, losses, power, reward)
      values (cur, r.rk, r.user_id, r.nickname, r.rating, r.wins, r.losses, r.power, rw) on conflict do nothing;
    insert into hb_grants(user_id, kind, amount, note) values
      (r.user_id, 'stones', case when r.rk = 1 then 150 when r.rk = 2 then 100 when r.rk = 3 then 70 when r.rk <= 10 then 30 else 10 end, '지난 주 PvP 시즌 ' || r.rk || '위 보상');
    if r.rk <= 10 then
      insert into hb_grants(user_id, kind, amount, note) values
        (r.user_id, 'gold', case when r.rk = 1 then 3000000 when r.rk = 2 then 2000000 when r.rk = 3 then 1000000 else 300000 end, '지난 주 PvP 시즌 ' || r.rk || '위 보상');
    end if;
    if r.rk <= 3 then
      insert into hb_grants(user_id, kind, amount, note) values
        (r.user_id, 'auto', case when r.rk = 1 then 10800 when r.rk = 2 then 7200 else 3600 end, '지난 주 PvP 시즌 ' || r.rk || '위 보상');
    end if;
  end loop;

  update hb_fighters set rating = 1000, wins = 0, losses = 0 where rating <> 1000 or wins <> 0 or losses <> 0;
  update hb_meta set value = nowk where key = 'season';
  return 'rolled:' || cur || ':' || n;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_submit_fighter(p_snap jsonb, p_nick text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); old record; pw integer; v_sid text := nullif(p_snap->>'sid', ''); bad text := null; k text; v numeric;
begin
  if me is null then raise exception 'not signed in'; end if;
  if jsonb_typeof(p_snap) <> 'object' or octet_length(p_snap::text) > 20000 then return jsonb_build_object('ok', false, 'reason', 'invalid', 'field', 'snap'); end if;
  for k, v in select t.key, t.lim from (values ('lv', 50), ('aw', 5000), ('enh', 30), ('tenh', 30), ('cleared', 100000), ('hp', 2000000), ('atk', 200000), ('def', 200000),
      ('crit', 1), ('critMul', 10), ('spd', 5), ('boriMul', 200), ('skm', 200), ('infBest', 1000000)) t(key, lim) loop
    if p_snap ? k and (jsonb_typeof(p_snap->k) <> 'number' or (p_snap->>k)::numeric < 0 or (p_snap->>k)::numeric > v) then bad := k; exit; end if;
  end loop;
  if bad is null and (jsonb_typeof(p_snap->'lv') is distinct from 'number' or (p_snap->>'lv')::numeric < 1 or jsonb_typeof(p_snap->'atk') is distinct from 'number'
      or jsonb_typeof(p_snap->'hp') is distinct from 'number' or jsonb_typeof(p_snap->'def') is distinct from 'number') then bad := 'required'; end if;
  if bad is null and (p_snap->>'lv')::numeric < 50 and coalesce((p_snap->>'aw')::numeric, 0) > 0 then bad := 'aw-before-50'; end if;
  if bad is null and jsonb_typeof(coalesce(p_snap->'sk', '{}'::jsonb)) <> 'object' then bad := 'sk'; end if;
  if bad is null then
    for k in select e.key from jsonb_each(coalesce(p_snap->'sk', '{}'::jsonb)) e where jsonb_typeof(e.value) <> 'number' or (e.value)::text::numeric < 0 or (e.value)::text::numeric > 10 loop
      bad := 'sk.' || k; exit;
    end loop;
  end if;
  if bad is not null then
    insert into hb_flags(user_id, kind, detail) values (me, 'rejected', jsonb_build_object('field', bad, 'snap', p_snap));
    return jsonb_build_object('ok', false, 'reason', 'invalid', 'field', bad);
  end if;

  if v_sid is not null and exists (select 1 from hb_fighters f where f.sid = v_sid and f.user_id <> me) then
    return jsonb_build_object('ok', false, 'reason', 'moved');
  end if;

  pw := hb_power(p_snap);
  select * into old from hb_fighters f where f.user_id = me;
  if not found then
    if p_nick is null then return jsonb_build_object('ok', false, 'reason', 'nickname'); end if;
    if trim(p_nick) ~* '씨[[:space:][:digit:]._*~!@#^-]*발|시[[:space:][:digit:]._*~!@#^-]*발|씨[[:space:][:digit:]._*~!@#^-]*팔|시[[:space:][:digit:]._*~!@#^-]*팔|ㅅ[[:space:][:digit:]._*~!@#^-]*ㅂ|ㅆ[[:space:][:digit:]._*~!@#^-]*ㅂ|병[[:space:][:digit:]._*~!@#^-]*신|ㅂ[[:space:][:digit:]._*~!@#^-]*ㅅ|븅[[:space:][:digit:]._*~!@#^-]*신|좆|존[[:space:][:digit:]._*~!@#^-]*나|졸[[:space:][:digit:]._*~!@#^-]*라|ㅈ[[:space:][:digit:]._*~!@#^-]*ㄴ|개[[:space:][:digit:]._*~!@#^-]*새[[:space:][:digit:]._*~!@#^-]*끼|개[[:space:][:digit:]._*~!@#^-]*새|새[[:space:][:digit:]._*~!@#^-]*끼|지[[:space:][:digit:]._*~!@#^-]*랄|ㅈ[[:space:][:digit:]._*~!@#^-]*ㄹ|미[[:space:][:digit:]._*~!@#^-]*친[[:space:][:digit:]._*~!@#^-]*놈|미[[:space:][:digit:]._*~!@#^-]*친[[:space:][:digit:]._*~!@#^-]*년|엠[[:space:][:digit:]._*~!@#^-]*창|느[[:space:][:digit:]._*~!@#^-]*금|니[[:space:][:digit:]._*~!@#^-]*애[[:space:][:digit:]._*~!@#^-]*미|니[[:space:][:digit:]._*~!@#^-]*미|애[[:space:][:digit:]._*~!@#^-]*미|애[[:space:][:digit:]._*~!@#^-]*비|닥[[:space:][:digit:]._*~!@#^-]*쳐|꺼[[:space:][:digit:]._*~!@#^-]*져|등[[:space:][:digit:]._*~!@#^-]*신|찐[[:space:][:digit:]._*~!@#^-]*따|f[[:space:][:digit:]._*~!@#^-]*u[[:space:][:digit:]._*~!@#^-]*c[[:space:][:digit:]._*~!@#^-]*k|s[[:space:][:digit:]._*~!@#^-]*h[[:space:][:digit:]._*~!@#^-]*i[[:space:][:digit:]._*~!@#^-]*t|b[[:space:][:digit:]._*~!@#^-]*i[[:space:][:digit:]._*~!@#^-]*t[[:space:][:digit:]._*~!@#^-]*c[[:space:][:digit:]._*~!@#^-]*h|운[[:space:][:digit:]._*~!@#^-]*영[[:space:][:digit:]._*~!@#^-]*자|관[[:space:][:digit:]._*~!@#^-]*리[[:space:][:digit:]._*~!@#^-]*자|운[[:space:][:digit:]._*~!@#^-]*영[[:space:][:digit:]._*~!@#^-]*진' then return jsonb_build_object('ok', false, 'reason', 'badnick'); end if;
    insert into hb_fighters(user_id, nickname, snap, power, sid) values (me, trim(p_nick), p_snap, pw, v_sid);
  else
    if nullif(trim(p_nick), '') is not null and lower(trim(p_nick)) <> lower(old.nickname) and trim(p_nick) ~* '씨[[:space:][:digit:]._*~!@#^-]*발|시[[:space:][:digit:]._*~!@#^-]*발|씨[[:space:][:digit:]._*~!@#^-]*팔|시[[:space:][:digit:]._*~!@#^-]*팔|ㅅ[[:space:][:digit:]._*~!@#^-]*ㅂ|ㅆ[[:space:][:digit:]._*~!@#^-]*ㅂ|병[[:space:][:digit:]._*~!@#^-]*신|ㅂ[[:space:][:digit:]._*~!@#^-]*ㅅ|븅[[:space:][:digit:]._*~!@#^-]*신|좆|존[[:space:][:digit:]._*~!@#^-]*나|졸[[:space:][:digit:]._*~!@#^-]*라|ㅈ[[:space:][:digit:]._*~!@#^-]*ㄴ|개[[:space:][:digit:]._*~!@#^-]*새[[:space:][:digit:]._*~!@#^-]*끼|개[[:space:][:digit:]._*~!@#^-]*새|새[[:space:][:digit:]._*~!@#^-]*끼|지[[:space:][:digit:]._*~!@#^-]*랄|ㅈ[[:space:][:digit:]._*~!@#^-]*ㄹ|미[[:space:][:digit:]._*~!@#^-]*친[[:space:][:digit:]._*~!@#^-]*놈|미[[:space:][:digit:]._*~!@#^-]*친[[:space:][:digit:]._*~!@#^-]*년|엠[[:space:][:digit:]._*~!@#^-]*창|느[[:space:][:digit:]._*~!@#^-]*금|니[[:space:][:digit:]._*~!@#^-]*애[[:space:][:digit:]._*~!@#^-]*미|니[[:space:][:digit:]._*~!@#^-]*미|애[[:space:][:digit:]._*~!@#^-]*미|애[[:space:][:digit:]._*~!@#^-]*비|닥[[:space:][:digit:]._*~!@#^-]*쳐|꺼[[:space:][:digit:]._*~!@#^-]*져|등[[:space:][:digit:]._*~!@#^-]*신|찐[[:space:][:digit:]._*~!@#^-]*따|f[[:space:][:digit:]._*~!@#^-]*u[[:space:][:digit:]._*~!@#^-]*c[[:space:][:digit:]._*~!@#^-]*k|s[[:space:][:digit:]._*~!@#^-]*h[[:space:][:digit:]._*~!@#^-]*i[[:space:][:digit:]._*~!@#^-]*t|b[[:space:][:digit:]._*~!@#^-]*i[[:space:][:digit:]._*~!@#^-]*t[[:space:][:digit:]._*~!@#^-]*c[[:space:][:digit:]._*~!@#^-]*h|운[[:space:][:digit:]._*~!@#^-]*영[[:space:][:digit:]._*~!@#^-]*자|관[[:space:][:digit:]._*~!@#^-]*리[[:space:][:digit:]._*~!@#^-]*자|운[[:space:][:digit:]._*~!@#^-]*영[[:space:][:digit:]._*~!@#^-]*진' then
      return jsonb_build_object('ok', false, 'reason', 'badnick');
    end if;
    if old.updated_at > now() - interval '1 hour' and pw > old.power * 2 + 1000 then
      insert into hb_flags(user_id, kind, detail) values (me, 'jump', jsonb_build_object('from', old.power, 'to', pw, 'nick', old.nickname));
    end if;
    update hb_fighters f set snap = p_snap, power = pw, sid = coalesce(f.sid, v_sid),
      nickname = coalesce(nullif(trim(p_nick), ''), old.nickname) where f.user_id = me;
  end if;
  return jsonb_build_object('ok', true, 'power', pw);
end $function$;

CREATE OR REPLACE FUNCTION public.hb_xchg_ok(u uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
  select case
    when not exists (select 1 from public.hb_fighters f where f.user_id = u and not coalesce(f.hidden, false)) then 'nick'
    when coalesce((select public.hb_save_num(s.data, 'lv') from public.hb_saves s where s.user_id = u), 0) < 30 then 'lv'
    when not exists (select 1 from auth.identities i where i.user_id = u and i.provider in ('google', 'kakao')) then 'link'
    else null end $function$;

CREATE OR REPLACE FUNCTION public.hb_xchg_pay(p_esc uuid, p_to uuid, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare e public.hb_escrow; v_fee bigint;
begin
  select * into e from public.hb_escrow where id = p_esc and state = 'held' for update;
  if not found then return; end if;
  if e.kind = 'item' then perform public.hb_escrow_settle(e.id, p_to, p_reason); return; end if;
  v_fee := case when e.kind = 'gold' then floor(e.amount * 0.05) else 0 end;
  update public.hb_escrow set state = 'released', to_user = p_to, closed_at = now() where id = e.id;
  insert into public.hb_grants (user_id, kind, amount, note) values (p_to, e.kind, e.amount - v_fee, p_reason || case when v_fee > 0 then ' (수수료 5% 제외)' else '' end);
  insert into public.hb_ledger (user_id, kind, amount, escrow, reason) values (p_to, e.kind, e.amount - v_fee, e.id, p_reason);
  if v_fee > 0 then insert into public.hb_ledger (user_id, kind, amount, escrow, reason) values (null, e.kind, v_fee, e.id, 'trade_fee'); end if;
end $function$;

CREATE OR REPLACE FUNCTION public.hb_xchg_propose(p_nick text, p_give text[], p_gold bigint, p_want uuid[], p_want_gold bigint, p_msg text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); b uuid; why text; r jsonb; escs uuid[] := '{}'; k text; tid uuid;
  give text[] := coalesce(p_give, '{}'); want uuid[] := coalesce(p_want, '{}'); g bigint := coalesce(p_gold, 0); wg bigint := coalesce(p_want_gold, 0);
begin
  if u is null then raise exception 'hb:auth'; end if;
  why := public.hb_xchg_ok(u); if why is not null then return jsonb_build_object('ok', false, 'reason', why); end if;
  select f.user_id into b from public.hb_fighters f where f.nickname = trim(p_nick) and not coalesce(f.hidden, false);
  if b is null then return jsonb_build_object('ok', false, 'reason', 'no_user'); end if;
  if b = u then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  if public.hb_xchg_ok(b) is not null then return jsonb_build_object('ok', false, 'reason', 'partner', 'why', public.hb_xchg_ok(b)); end if;
  if cardinality(give) > 5 or cardinality(want) > 5 then return jsonb_build_object('ok', false, 'reason', 'too_many_items'); end if;
  if g < 0 or wg < 0 or g > 2000000000 or wg > 2000000000 or g between 1 and 99 or wg between 1 and 99 then return jsonb_build_object('ok', false, 'reason', 'gold'); end if;
  if (cardinality(give) = 0 and g = 0) or (cardinality(want) = 0 and wg = 0) then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  if cardinality(give) + cardinality(want) = 0 then return jsonb_build_object('ok', false, 'reason', 'no_item'); end if;
  if exists (select 1 from unnest(want) w where not exists (select 1 from public.hb_items i join public.hb_item_defs d on d.id = i.def
      where i.id = w and i.owner = b and i.state = 'own' and d.tradable)) then return jsonb_build_object('ok', false, 'reason', 'want_item'); end if;
  if (select count(*) from public.hb_trades where a = u and state = 'open') >= 10 then return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
  begin
    foreach k in array give loop
      r := public.hb_escrow_put('item', 0, k, 'xchg');
      if not coalesce((r ->> 'ok')::boolean, false) then raise exception 'xc:%', r ->> 'reason'; end if;
      escs := escs || (r ->> 'id')::uuid;
    end loop;
    if g > 0 then
      r := public.hb_escrow_put('gold', g, null, 'xchg');
      if not coalesce((r ->> 'ok')::boolean, false) then raise exception 'xc:%', r ->> 'reason'; end if;
      escs := escs || (r ->> 'id')::uuid;
    end if;
  exception when others then
    if sqlerrm like 'xc:%' then return jsonb_build_object('ok', false, 'reason', substr(sqlerrm, 4)); end if; raise;
  end;
  insert into public.hb_trades (a, b, a_esc, a_gold, want_items, want_gold, msg) values (u, b, escs, g, want, wg, left(nullif(trim(p_msg), ''), 40)) returning id into tid;
  update public.hb_escrow set ref = 'xchg:' || tid where id = any(escs);
  return jsonb_build_object('ok', true, 'id', tid);
end $function$;
