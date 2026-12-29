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
  v_cap := coalesce(pw, 0) * coalesce(pw, 0) * {{sand.cap}} + {{sand.base}};
  d := least(greatest(coalesce(p_damage, 0), 0), v_cap);
  if p_damage > v_cap then insert into public.hb_flags (user_id, kind, detail) values (u, 'sand_cap', jsonb_build_object('sent', p_damage, 'cap', v_cap, 'power', pw)); end if;
  sc := floor({{sand.sc}} * power(d::double precision, {{sand.pow}}));
  select count(*) - 1 into v_gr from unnest(array[{{list sand.grade}}]::bigint[]) t where t <= d;
  v_gr := greatest(v_gr, m.gr); -- 급수는 내려가지 않음
  select coalesce(sum(case when i < {{sand.kyu}} then {{sand.pay.kyu}} else {{sand.pay.dan}} end), 0) into pay from generate_series(m.gr + 1, v_gr) i where i > 0; -- 19급은 누구나 받는 시작이라 보상 없음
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
end $function$
