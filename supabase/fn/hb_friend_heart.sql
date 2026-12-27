CREATE OR REPLACE FUNCTION public.hb_friend_heart(p_user uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); nk text; ids uuid[]; t uuid; l int; ups jsonb := '[]'::jsonb; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  select f.nickname into nk from public.hb_fighters f where f.user_id = u and not coalesce(f.hidden, false);
  if nk is null then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  -- 친구마다 하루 한 번 (p_user 가 없으면 모두에게)
  with q as (update public.hb_friends f set heart_day = td where f.user_id = u and not f.off and (p_user is null or f.friend_id = p_user) and f.heart_day is distinct from td returning f.friend_id)
    select array_agg(q.friend_id) into ids from q;
  if ids is null then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  foreach t in array ids loop
    insert into public.hb_grants (user_id, kind, amount, note) values (t, 'stones', {{friend.heart}}, '하트 · ' || nk);
    l := public.hb_friend_gain(u, t, 1);
    if l > 0 then ups := ups || jsonb_build_object('user_id', t, 'l', l); end if;
  end loop;
  return jsonb_build_object('ok', true, 'n', cardinality(ids), 'ups', ups);
end $function$
