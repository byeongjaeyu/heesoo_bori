CREATE OR REPLACE FUNCTION public.hb_friend_add(p_me uuid, p_other uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- 끊었다 다시 맺으면 우정은 그대로 (줄을 지우지 않음 — 지우면 하루 한 번 하트를 되풀이할 수 있음)
  insert into public.hb_friends (user_id, friend_id) values (p_me, p_other), (p_other, p_me) on conflict (user_id, friend_id) do update set off = false, at = now();
  delete from public.hb_friend_asks k where (k.user_id = p_me and k.to_id = p_other) or (k.user_id = p_other and k.to_id = p_me);
  perform public.hb_friend_msg(p_me, p_other, 'add', null);
end $function$
