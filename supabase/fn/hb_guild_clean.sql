CREATE OR REPLACE FUNCTION public.hb_guild_clean(t text, n integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select regexp_replace(left(trim(coalesce(t, '')), n), {{badRe}}, '♡', 'gi') $function$
