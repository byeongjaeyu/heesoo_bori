CREATE OR REPLACE FUNCTION public.hb_guild_sys(p_guild bigint, p_kind text, p_user uuid, p_body text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.hb_guild_msgs (guild_id, user_id, kind, nick, body)
    values (p_guild, p_user, p_kind, (select f.nickname from public.hb_fighters f where f.user_id = p_user), p_body);
  delete from public.hb_guild_msgs x where x.guild_id = p_guild and x.id <= (select q.id from public.hb_guild_msgs q where q.guild_id = p_guild order by q.id desc offset {{guild.talk}} limit 1);
end $function$
