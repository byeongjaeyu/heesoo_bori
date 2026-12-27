CREATE OR REPLACE FUNCTION public.hb_guild_act(p_act text, p_user uuid DEFAULT NULL::uuid, p_id bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); m public.hb_guild_members;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if p_act = 'cancel' then delete from public.hb_guild_asks a where a.user_id = u and a.guild_id = p_id; return jsonb_build_object('ok', true); end if;
  if p_act = 'inno' then update public.hb_guild_invs i set no_at = now() where i.user_id = u and i.guild_id = p_id and i.no_at is null; return jsonb_build_object('ok', true); end if; -- 받은 초대 거절
  select * into m from public.hb_guild_members x where x.user_id = u;
  if not found then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if p_act = 'leave' then perform public.hb_guild_out(u, 'out'); return jsonb_build_object('ok', true); end if;
  if p_act = 'uninv' then delete from public.hb_guild_invs i where i.guild_id = m.guild_id and i.user_id = p_user and i.no_at is null and (i.by_id = u or m.role = 'lead'); return jsonb_build_object('ok', found); end if; -- 보낸 초대 거두기
  if m.role <> 'lead' or p_user is null or p_user = u then return jsonb_build_object('ok', false, 'reason', 'lead'); end if;
  if p_act in ('yes', 'no') then
    delete from public.hb_guild_asks a where a.guild_id = m.guild_id and a.user_id = p_user;
    if not found then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
    if p_act = 'no' then return jsonb_build_object('ok', true); end if;
    if exists (select 1 from public.hb_guild_members x where x.user_id = p_user) then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
    if not public.hb_guild_add(m.guild_id, p_user, 'mem') then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
    return jsonb_build_object('ok', true);
  end if;
  if not exists (select 1 from public.hb_guild_members x where x.user_id = p_user and x.guild_id = m.guild_id) then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  if p_act = 'kick' then perform public.hb_guild_out(p_user, 'kick'); return jsonb_build_object('ok', true); end if;
  if p_act = 'lead' then
    update public.hb_guild_members x set role = case when x.user_id = p_user then 'lead' else 'mem' end where x.guild_id = m.guild_id and x.user_id in (u, p_user);
    perform public.hb_guild_sys(m.guild_id, 'lead', p_user, null);
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'reason', 'none');
end $function$
