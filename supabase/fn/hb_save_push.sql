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
    if public.hb_save_num(p_data, 'lv') > {{save.lv}} then why := 'lv';
    elsif maxenh > {{save.enh}} then why := 'enh';
    elsif public.hb_save_num(p_data, 'gold') < 0 or public.hb_save_num(p_data, 'stones') < 0 then why := 'neg';
    end if;
    -- 강화: 오른 장비마다 등급 한도(예전에 넘긴 단계는 그대로 둠) + 최소 비용(골드·돌파 강화석)을 재화 한도에서 뺌
    if why is null then
      jb := {{json enh.jobSig}} -> coalesce(p_data ->> 'job', '');
      for e in select x.key, x.value from jsonb_each(coalesce(p_data -> 'enh', '{}'::jsonb)) x where jsonb_typeof(x.value) = 'number' loop
        nv := floor(e.value::text::numeric);
        if prev.data is not null and jsonb_typeof(prev.data -> 'enh' -> e.key) = 'number' then pv := floor((prev.data -> 'enh' ->> e.key)::numeric);
        else select coalesce(max(i.enh), 0) into pv from public.hb_items i where i.owner = u and i.okey = e.key and i.state in ('own', 'deliver'); end if;
        continue when nv <= pv;
        select x.rar into d from public.hb_item_defs x where x.id = split_part(e.key, '#', 1);
        if found then
          cap := case when d.rar >= {{enh.brkRar}} or coalesce(jb ? split_part(e.key, '#', 1), false) then {{save.enh}} else (array[{{list enh.cap}}])[d.rar + 1] end;
          if nv > cap then why := 'enh_cap'; exit; end if;
        end if;
        cG := cG + floor({{enh.cost.base}} * (power({{enh.cost.mul}}::numeric, nv) - power({{enh.cost.mul}}::numeric, pv)) / ({{enh.cost.mul}} - 1));
        for lv in greatest(pv, 25) .. nv - 1 loop cS := cS + coalesce((array[{{list enh.brkStone}}])[lv - 24], 0); end loop;
      end loop;
      -- 강화 물려주기(12/25): 다른 장비에서 내려간 단계만큼은 이미 치른 값이라 뺌 (받은 장비가 오른 만큼 준 장비가 내려감)
      if why is null and prev.data is not null and (cG > 0 or cS > 0) then
        for e in select x.key, x.value from jsonb_each(coalesce(prev.data -> 'enh', '{}'::jsonb)) x where jsonb_typeof(x.value) = 'number' loop
          pv := least({{save.enh}}, floor(e.value::text::numeric));
          nv := case when jsonb_typeof(p_data -> 'enh' -> e.key) = 'number' then floor((p_data -> 'enh' ->> e.key)::numeric) else 0 end;
          continue when nv >= pv;
          cG := cG - floor({{enh.cost.base}} * (power({{enh.cost.mul}}::numeric, pv) - power({{enh.cost.mul}}::numeric, nv)) / ({{enh.cost.mul}} - 1));
          for lv in greatest(nv, 25) .. pv - 1 loop cS := cS - coalesce((array[{{list enh.brkStone}}])[lv - 24], 0); end loop;
        end loop;
        cG := greatest(0, cG); cS := greatest(0, cS);
      end if;
    end if;
    if why is null and prev.data is not null then
      h := least({{save.h}}, greatest(0, extract(epoch from (now() - prev.updated_at)) / 3600));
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
      bG := least({{save.gold.0}}, coalesce((bd ->> 'g')::numeric, {{save.gold.0}}) + {{save.gold.1}} * h);
      bS := least({{save.stones.0}}, coalesce((bd ->> 's')::numeric, {{save.stones.0}}) + {{save.stones.1}} * h);
      bW := least({{save.aw.0}}, coalesce((bd ->> 'w')::numeric, {{save.aw.0}}) + {{save.aw.1}} * h);
      bL := least({{save.loops.0}}, coalesce((bd ->> 'l')::numeric, {{save.loops.0}}) + {{save.loops.1}} * h);
      bA := least({{save.auto.0}}, coalesce((bd ->> 'a')::numeric, {{save.auto.0}}) + {{save.auto.1}} * h);
      bI := least({{save.items.0}}, coalesce((bd ->> 'i')::numeric, {{save.items.0}}) + {{save.items.1}} * h);
      -- 강화석 교환소(12/3): 그 사이 산 개수만큼 강화석 한도에서 빼고, 그 값(구간별)만큼 골드가 줄었어야 함. 서버 날짜(한국)로 하루 2배까지(기기 시간대 차이 여유)
      if coalesce(p_data -> 'xch' ->> 'day', '') <> '' then
        xp := case when prev.data -> 'xch' ->> 'day' = p_data -> 'xch' ->> 'day' then coalesce(public.hb_save_num(prev.data -> 'xch', 'n'), 0) else 0 end;
        xS := least(greatest(coalesce(public.hb_save_num(p_data -> 'xch', 'n'), 0) - xp, 0), {{stoneShop.max}});
        for t in select value from jsonb_array_elements({{json stoneShop.tiers}}) loop
          xG := xG + greatest(0, least(xp + xS, xLo + (t ->> 0)::numeric) - greatest(xp, xLo)) * (t ->> 1)::numeric; xLo := xLo + (t ->> 0)::numeric;
        end loop;
      end if;
      -- 보스 타워(12/28): 그 사이 처음 깬 층의 보상(강화석·자동사냥·초월 장비)은 한도에서 뺌. 층수에도 따로 한도 [한꺼번에, 시간당]
      bT := least({{save.tower.0}}, coalesce((bd ->> 't')::numeric, {{save.tower.0}}) + {{save.tower.1}} * h);
      tP := greatest(0, least(100000, floor(coalesce(public.hb_save_num(prev.data -> 'tower', 'best'), 0))))::int;
      tN := least(greatest(0, least(100000, floor(coalesce(public.hb_save_num(p_data -> 'tower', 'best'), 0)))::int - tP), floor(bT)::int);
      if tN > 0 then
        select sum(({{tower.st.0}} + {{tower.st.1}} * f) * case when f % {{tower.big.0}} = 0 then {{tower.big.1}} else 1 end) into tS from generate_series(tP + 1, tP + tN) f;
        tS := tS + ((tP + tN) / {{tower.big.0}} - tP / {{tower.big.0}}) * {{tower.dup}}; -- 초월을 다 가졌으면 강화석으로
        gI := gI + (tP + tN) / {{tower.big.0}} - tP / {{tower.big.0}};
        gA := gA + ((tP + tN) / {{tower.auto.0}} - tP / {{tower.auto.0}}) * {{tower.auto.1}};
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
      uG := uG - greatest(0, -vG) / 3600 * {{save.gold.1}}; uW := uW - greatest(0, -vX) / 3600 * {{save.aw.1}};
      if vX > 1 or vG > 1 or vB > 0 or vF > 0 then why := 'boost';
      elsif uW > bW then why := 'aw';
      elsif uL > bL then why := 'loops';
      elsif bX + xS > 2 * {{stoneShop.max}} then why := 'xch';
      else
        -- 12/28: 골드·강화석·자동사냥 시간은 한도를 넘어도 세이브를 통째로 되돌리지 않고 넘은 만큼만 빼고 받음(예전엔 보스 타워 층까지 되돌아갔음).
        -- 가진 것에서 못 빼면(안 치른 강화 값이 더 큼) 예전처럼 거절
        if uG > bG then cut := ceil(uG - bG); if public.hb_save_num(p_data, 'gold') < cut then why := 'gold'; else p_data := jsonb_set(p_data, '{gold}', to_jsonb(public.hb_save_num(p_data, 'gold') - cut)); tr := tr || jsonb_build_object('gold', cut); uG := bG; end if; end if;
        if uS > bS then cut := ceil(uS - bS); if public.hb_save_num(p_data, 'stones') < cut then why := 'stones'; else p_data := jsonb_set(p_data, '{stones}', to_jsonb(public.hb_save_num(p_data, 'stones') - cut)); tr := tr || jsonb_build_object('stones', cut); uS := bS; end if; end if;
        if uA > bA then cut := ceil(uA - bA); if public.hb_save_num(p_data, 'autoBonus') < cut then why := 'auto'; else p_data := jsonb_set(p_data, '{autoBonus}', to_jsonb(public.hb_save_num(p_data, 'autoBonus') - cut)); tr := tr || jsonb_build_object('auto', cut); uA := bA; end if; end if;
      end if;
    elsif why is null then
      if public.hb_save_num(p_data, 'gold') > {{save.first.gold}} or public.hb_save_num(p_data, 'stones') > {{save.first.stones}} or public.hb_save_num(p_data, 'aw') > {{save.first.aw}} then why := 'first';
      elsif coalesce(public.hb_save_num(p_data -> 'boost', 'x'), 0) + coalesce(public.hb_save_num(p_data -> 'boost', 'g'), 0) + coalesce(public.hb_save_num(p_data -> 'boost', 'b'), 0) + coalesce(public.hb_save_num(p_data -> 'boost', 'l'), 0) > coalesce((select sum(q.amount) from public.hb_grants q where q.user_id = u and q.kind in ('bxp', 'bgold', 'bat', 'lift')), 0) then why := 'boost'; end if;
    end if;
    -- 젤리 상점 옷: 산 적(선물함)·쿠폰으로 받은 적이 있어야 새로 가질 수 있음
    if why is null then
      for k in select jsonb_object_keys(coalesce(p_data -> 'cos' -> 'own', '{}'::jsonb)) loop
        continue when coalesce(prev.data -> 'cos' -> 'own' ? k, false) or not exists (select 1 from jsonb_array_elements({{json jelly.shop}}) j where j ->> 2 = 'cos_' || k);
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
      elsif why is null and prev.data is null and nNew > {{save.items.0}} + gI then why := 'items'; end if;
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
end $function$
