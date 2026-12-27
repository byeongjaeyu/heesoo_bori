CREATE OR REPLACE FUNCTION public.hb_guild_roll_all()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record;
begin
  for r in select g.id from public.hb_guilds g order by g.id loop perform public.hb_guild_roll(r.id); end loop;
end $function$
