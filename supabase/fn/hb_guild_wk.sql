CREATE OR REPLACE FUNCTION public.hb_guild_wk()
 RETURNS date
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select date_trunc('week', now() at time zone 'Asia/Seoul')::date $function$
