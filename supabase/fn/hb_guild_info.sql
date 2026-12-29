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
end $function$
