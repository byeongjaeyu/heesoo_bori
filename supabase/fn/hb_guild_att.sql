CREATE OR REPLACE FUNCTION public.hb_guild_att()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  insert into public.hb_guild_day (user_id, att) values (u, td) on conflict (user_id) do update set att = td where hb_guild_day.att is distinct from td;
  if not found then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  insert into public.hb_grants (user_id, kind, amount, note) values (u, 'stones', {{guild.att.s}}, '길드 출석');
  return public.hb_guild_gain(gid, u, {{guild.att.xp}});
end $function$
