CREATE OR REPLACE FUNCTION public.hb_friend_talk(p_user uuid, p_after bigint DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); r jsonb; mx bigint; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  if u is null or not public.hb_friend_is(u, p_user) then return jsonb_build_object('ok', false, 'reason', 'off'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'u', q.from_id, 'k', q.kind, 'b', q.body, 'at', q.at) order by q.id), '[]'::jsonb), max(q.id) into r, mx
    from (select * from public.hb_friend_msgs x where ((x.from_id = u and x.to_id = p_user) or (x.from_id = p_user and x.to_id = u)) and x.id > coalesce(p_after, 0) order by x.id desc limit {{friend.talk}}) q;
  if mx is not null then update public.hb_friends f set seen = greatest(f.seen, mx) where f.user_id = u and f.friend_id = p_user; end if;
  return jsonb_build_object('ok', true, 'list', r, 'pts', public.hb_friend_pts(u, p_user), 'got', exists (select 1 from public.hb_friends f where f.user_id = p_user and f.friend_id = u and f.heart_day = td),
    'on', greatest((select s.updated_at from public.hb_saves s where s.user_id = p_user), (select h.at from public.hb_friend_here h where h.user_id = p_user)),
    'place', (select h.place from public.hb_friend_here h where h.user_id = p_user and h.at > now() - interval '150 seconds'));
end $function$
