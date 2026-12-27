CREATE OR REPLACE FUNCTION public.hb_guild_mine(u uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select least({{guild.cap}}, greatest(0, public.hb_guild_kills(m.user_id) - m.wk_base)) from public.hb_guild_members m where m.user_id = u), 0) $function$
