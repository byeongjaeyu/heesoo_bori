CREATE OR REPLACE FUNCTION public.hb_guild_box()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; w date; tot bigint;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  perform public.hb_guild_roll(gid);
  if public.hb_guild_mine(u) < {{guild.mine}} then return jsonb_build_object('ok', false, 'reason', 'mine'); end if;
  select g.wk, g.wk_gone + coalesce((select sum(public.hb_guild_mine(x.user_id)) from public.hb_guild_members x where x.guild_id = gid), 0) into w, tot from public.hb_guilds g where g.id = gid;
  return jsonb_build_object('ok', true, 'n', public.hb_guild_pay(u, gid, w, tot));
end $function$
