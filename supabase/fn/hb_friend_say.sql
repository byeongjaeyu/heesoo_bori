CREATE OR REPLACE FUNCTION public.hb_friend_say(p_user uuid, p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); t text := left(trim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]', ' ', 'g')), {{friend.len}});
begin
  if u is null or not public.hb_friend_is(u, p_user) then return jsonb_build_object('ok', false, 'reason', 'off'); end if;
  if not public.hb_plaza_ok() then return jsonb_build_object('ok', false, 'reason', 'ban'); end if;
  if t = '' then return jsonb_build_object('ok', false, 'reason', 'len'); end if;
  if exists (select 1 from public.hb_friend_msgs x where x.from_id = u and x.kind = 'chat' and x.at > now() - interval '1 second')
    or (select count(*) from public.hb_friend_msgs x where x.from_id = u and x.kind = 'chat' and x.at > now() - interval '1 minute') >= 20 then return jsonb_build_object('ok', false, 'reason', 'fast'); end if;
  perform public.hb_friend_msg(u, p_user, 'chat', public.hb_guild_clean(t, {{friend.len}}));
  return jsonb_build_object('ok', true);
end $function$
