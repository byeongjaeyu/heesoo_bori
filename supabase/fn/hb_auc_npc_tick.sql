CREATE OR REPLACE FUNCTION public.hb_auc_npc_tick()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c jsonb := {{json auc.npc}}; cg jsonb := {{json auc.npcGear}}; kst timestamp := now() at time zone 'Asia/Seoul'; posted int; q int; per int; buy bigint; n int := 0;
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
        greatest({{auc.minStart}}, round(buy * ((c -> 'start' ->> 0)::numeric + random() * ((c -> 'start' ->> 1)::numeric - (c -> 'start' ->> 0)::numeric)) / 1000.0) * 1000)::bigint, buy,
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
          greatest({{auc.minStart}}, round(buy * ((cg -> 'start' ->> 0)::numeric + random() * ((cg -> 'start' ->> 1)::numeric - (cg -> 'start' ->> 0)::numeric)) / 10000.0) * 10000)::bigint, buy,
          now() + make_interval(hours => (cg -> 'hours' ->> floor(random() * jsonb_array_length(cg -> 'hours'))::int)::int));
      have := have + 1; n := n + 1;
    end loop;
  end loop;
  return n;
end $function$
