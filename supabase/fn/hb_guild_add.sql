CREATE OR REPLACE FUNCTION public.hb_guild_add(p_guild bigint, p_user uuid, p_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform 1 from public.hb_guilds g where g.id = p_guild for update;
  if not found then return false; end if;
  if (select count(*) from public.hb_guild_members m where m.guild_id = p_guild) >= {{guild.max}} then return false; end if;
  insert into public.hb_guild_members (user_id, guild_id, role, wk_base, seen)
    values (p_user, p_guild, p_role, public.hb_guild_kills(p_user), coalesce((select max(x.id) from public.hb_guild_msgs x where x.guild_id = p_guild), 0)) on conflict (user_id) do nothing;
  if not found then return false; end if;
  delete from public.hb_guild_asks a where a.user_id = p_user;
  delete from public.hb_guild_invs i where i.user_id = p_user;
  perform public.hb_guild_sys(p_guild, case when p_role = 'lead' then 'made' else 'join' end, p_user, null);
  perform public.hb_guild_tag(p_user);
  return true;
end $function$
