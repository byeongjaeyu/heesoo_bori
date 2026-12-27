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
end $function$
