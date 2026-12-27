CREATE OR REPLACE FUNCTION public.hb_friend_gain(p_me uuid, p_other uuid, p_n integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare x0 bigint; l1 int; g int[] := array[{{list friend.gift}}];
begin
  perform 1 from public.hb_friends f where (f.user_id = p_me and f.friend_id = p_other) or (f.user_id = p_other and f.friend_id = p_me) order by f.user_id for update;
  x0 := public.hb_friend_pts(p_me, p_other);
  update public.hb_friends f set pts = f.pts + p_n where f.user_id = p_me and f.friend_id = p_other and not f.off;
  if not found then return 0; end if;
  l1 := public.hb_friend_lv(x0 + p_n);
  if l1 <= public.hb_friend_lv(x0) then return 0; end if;
  -- 우정 레벨이 오르면 둘 다 선물
  insert into public.hb_grants (user_id, kind, amount, note) values (p_me, 'stones', g[l1], '우정 선물'), (p_other, 'stones', g[l1], '우정 선물');
  perform public.hb_friend_msg(p_me, p_other, 'lv', l1::text);
  return l1;
end $function$
