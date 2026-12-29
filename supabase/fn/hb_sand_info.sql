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
end $function$
