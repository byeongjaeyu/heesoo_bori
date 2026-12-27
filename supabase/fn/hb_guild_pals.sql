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
    where me.user_id = auth.uid() and m.guild_id is distinct from me.guild_id $function$
