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
end $function$
