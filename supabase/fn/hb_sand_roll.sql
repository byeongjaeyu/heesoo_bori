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
      s := {{sand.join.s}}; note := '지난주 기강잡기 보상';
      if r.inn and r.grk > 0 then
        note := note || ' · 우리 길드 ' || r.grk || '위';
        if r.cnt > 1 and r.inrk <= 3 then s := s + (array[{{list sand.top}}])[r.inrk]; note := note || ' · 길드 안 ' || r.inrk || '위'; end if;
        if r.grk <= 3 then insert into public.hb_sand_won (wk, user_id, guild_id, rk) values (w.wk + 7, r.user_id, r.guild_id, r.grk) on conflict do nothing; end if;
        if r.cnt > 1 and r.inrk = 1 then update public.hb_sand_me set cap = cap + 1 where user_id = r.user_id; end if;
      end if;
      insert into public.hb_grants (user_id, kind, amount, note) values (r.user_id, 'stones', s, note), (r.user_id, 'gold', {{sand.join.g}}, note);
      n := n + 1;
    end loop;
  end loop;
  return n;
end $function$
