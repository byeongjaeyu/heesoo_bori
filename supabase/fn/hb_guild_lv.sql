CREATE OR REPLACE FUNCTION public.hb_guild_lv(x bigint)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select 1 + count(*)::int from unnest(array[{{list guild.xp}}]) q(n) where x >= q.n $function$
