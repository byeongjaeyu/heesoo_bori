CREATE OR REPLACE FUNCTION public.hb_friend_msg(p_from uuid, p_to uuid, p_kind text, p_body text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.hb_friend_msgs (from_id, to_id, kind, body) values (p_from, p_to, p_kind, p_body);
  delete from public.hb_friend_msgs x where least(x.from_id, x.to_id) = least(p_from, p_to) and greatest(x.from_id, x.to_id) = greatest(p_from, p_to)
    and x.id <= (select q.id from public.hb_friend_msgs q where least(q.from_id, q.to_id) = least(p_from, p_to) and greatest(q.from_id, q.to_id) = greatest(p_from, p_to) order by q.id desc offset {{friend.talk}} limit 1);
end $function$
