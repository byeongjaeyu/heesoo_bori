CREATE OR REPLACE FUNCTION public.hb_guild_inv(p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; nm text;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  select m.guild_id into gid from public.hb_guild_members m where m.user_id = u;
  if not found then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  select f.nickname into nm from public.hb_fighters f where f.user_id = p_user and not coalesce(f.hidden, false);
  if nm is null or not public.hb_friend_is(u, p_user) then return jsonb_build_object('ok', false, 'reason', 'pal'); end if;
  if exists (select 1 from public.hb_guild_members m where m.user_id = p_user) then return jsonb_build_object('ok', false, 'reason', 'other'); end if;
  if (select count(*) from public.hb_guild_members m where m.guild_id = gid) >= {{guild.max}} then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
  -- 그 친구가 이미 우리 길드에 신청해 뒀으면 바로 들어옴
  if exists (select 1 from public.hb_guild_asks a where a.guild_id = gid and a.user_id = p_user) then
    if not public.hb_guild_add(gid, p_user, 'mem') then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
    return jsonb_build_object('ok', true, 'in', true, 'nickname', nm);
  end if;
  if (select count(*) from public.hb_guild_invs i where i.guild_id = gid and i.user_id <> p_user and public.hb_guild_called(gid, i.user_id)) >= {{guild.invs}} then return jsonb_build_object('ok', false, 'reason', 'invs'); end if;
  insert into public.hb_guild_invs as i (guild_id, user_id, by_id) values (gid, p_user, u)
    on conflict (guild_id, user_id) do update set by_id = excluded.by_id, at = now(), no_at = null where i.no_at is null or i.no_at < now() - make_interval(days => {{guild.invDay}});
  if not found then return jsonb_build_object('ok', false, 'reason', 'cool'); end if;
  return jsonb_build_object('ok', true, 'in', false, 'nickname', nm);
end $function$
