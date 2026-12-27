CREATE OR REPLACE FUNCTION public.hb_friend_n(u uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from public.hb_friends f where f.user_id = u and not f.off $function$
