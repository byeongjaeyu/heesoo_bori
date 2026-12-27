CREATE OR REPLACE FUNCTION public.hb_friend_act(p_act text, p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid();
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if p_act = 'cancel' then delete from public.hb_friend_asks k where k.user_id = u and k.to_id = p_user and k.no_at is null; return jsonb_build_object('ok', true); end if;
  if p_act in ('yes', 'no') then
    if not exists (select 1 from public.hb_friend_asks k where k.user_id = p_user and k.to_id = u and k.no_at is null) then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
    if p_act = 'no' then update public.hb_friend_asks k set no_at = now() where k.user_id = p_user and k.to_id = u; return jsonb_build_object('ok', true); end if;
    if public.hb_friend_n(u) >= {{friend.max}} then return jsonb_build_object('ok', false, 'reason', 'max'); end if;
    if public.hb_friend_n(p_user) >= {{friend.max}} then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
    perform public.hb_friend_add(u, p_user);
    return jsonb_build_object('ok', true);
  end if;
  if p_act = 'cut' then
    update public.hb_friends f set off = true where (f.user_id = u and f.friend_id = p_user) or (f.user_id = p_user and f.friend_id = u);
    delete from public.hb_friend_msgs m where (m.from_id = u and m.to_id = p_user) or (m.from_id = p_user and m.to_id = u);
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'reason', 'none');
end $function$
