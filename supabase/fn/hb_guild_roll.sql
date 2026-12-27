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
  if old is null or not exists (select 1 from public.hb_saves s where s.user_id = old and s.updated_at > now() - make_interval(days => {{guild.idle}})) then
    select x.user_id into nxt from public.hb_guild_members x join public.hb_saves s on s.user_id = x.user_id
      where x.guild_id = p_guild and x.user_id is distinct from old and s.updated_at > now() - interval '7 days' order by x.xp desc, x.joined_at limit 1;
    if nxt is null and old is null then select x.user_id into nxt from public.hb_guild_members x where x.guild_id = p_guild order by x.xp desc, x.joined_at limit 1; end if;
    if nxt is not null then
      update public.hb_guild_members x set role = case when x.user_id = nxt then 'lead' else 'mem' end where x.guild_id = p_guild and (x.user_id = nxt or x.role = 'lead');
      perform public.hb_guild_sys(p_guild, 'lead', nxt, null);
    end if;
  end if;
end $function$
