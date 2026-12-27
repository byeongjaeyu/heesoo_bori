CREATE OR REPLACE FUNCTION public.hb_friend_is(a uuid, b uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.hb_friends f where f.user_id = a and f.friend_id = b and not f.off) $function$
