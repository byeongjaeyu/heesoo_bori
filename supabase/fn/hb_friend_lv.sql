CREATE OR REPLACE FUNCTION public.hb_friend_lv(x bigint)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from unnest(array[{{list friend.xp}}]) q(n) where x >= q.n $function$
