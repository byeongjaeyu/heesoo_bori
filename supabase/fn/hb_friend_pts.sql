CREATE OR REPLACE FUNCTION public.hb_friend_pts(a uuid, b uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(sum(f.pts), 0)::bigint from public.hb_friends f where (f.user_id = a and f.friend_id = b) or (f.user_id = b and f.friend_id = a) $function$
