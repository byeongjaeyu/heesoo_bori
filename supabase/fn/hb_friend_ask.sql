CREATE OR REPLACE FUNCTION public.hb_friend_ask(p_user uuid DEFAULT NULL::uuid, p_nick text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); t uuid; nm text;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  select f.user_id, f.nickname into t, nm from public.hb_fighters f where not coalesce(f.hidden, false) and case when p_user is not null then f.user_id = p_user else lower(f.nickname) = lower(trim(coalesce(p_nick, ''))) end limit 1;
  if t is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if t = u then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  if public.hb_friend_is(u, t) then return jsonb_build_object('ok', false, 'reason', 'in'); end if;
  if public.hb_friend_n(u) >= {{friend.max}} then return jsonb_build_object('ok', false, 'reason', 'max'); end if;
  if public.hb_friend_n(t) >= {{friend.max}} then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
  -- 그쪽이 먼저 신청해 뒀으면 바로 친구
  if exists (select 1 from public.hb_friend_asks k where k.user_id = t and k.to_id = u) then
    perform public.hb_friend_add(u, t);
    return jsonb_build_object('ok', true, 'friend', true, 'user_id', t, 'nickname', nm);
  end if;
  if (select count(*) from public.hb_friend_asks k where k.user_id = u and k.no_at is null) >= {{friend.asks}} then return jsonb_build_object('ok', false, 'reason', 'asks'); end if;
  insert into public.hb_friend_asks (user_id, to_id) values (u, t)
    on conflict (user_id, to_id) do update set at = now(), no_at = null where hb_friend_asks.no_at is null or hb_friend_asks.no_at < now() - make_interval(days => {{friend.cool}});
  if not found then return jsonb_build_object('ok', false, 'reason', 'cool'); end if;
  return jsonb_build_object('ok', true, 'friend', false, 'user_id', t, 'nickname', nm);
end $function$
