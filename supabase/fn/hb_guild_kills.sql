CREATE OR REPLACE FUNCTION public.hb_guild_kills(u uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select public.hb_save_num(s.data -> 'stats', 'kills')::bigint from public.hb_saves s where s.user_id = u), 0) $function$
