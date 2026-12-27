CREATE OR REPLACE FUNCTION public.hb_guild_say(p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; t text := left(trim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]', ' ', 'g')), 60);
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if not public.hb_plaza_ok() then return jsonb_build_object('ok', false, 'reason', 'ban'); end if;
  if t = '' then return jsonb_build_object('ok', false, 'reason', 'len'); end if;
  if exists (select 1 from public.hb_guild_msgs x where x.guild_id = gid and x.user_id = u and x.kind = 'chat' and x.at > now() - interval '1 second')
    or (select count(*) from public.hb_guild_msgs x where x.guild_id = gid and x.user_id = u and x.kind = 'chat' and x.at > now() - interval '1 minute') >= 15 then return jsonb_build_object('ok', false, 'reason', 'fast'); end if;
  perform public.hb_guild_sys(gid, 'chat', u, public.hb_guild_clean(t, 60));
  return jsonb_build_object('ok', true);
end $function$
