CREATE OR REPLACE FUNCTION public.hb_guild_called(p_guild bigint, p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- 살아 있는 초대가 있는지: 거절 안 했고, 며칠 안이고, 부른 사람이 아직 그 길드에 있음
  select exists (select 1 from public.hb_guild_invs i join public.hb_guild_members m on m.user_id = i.by_id and m.guild_id = i.guild_id
    where i.guild_id = p_guild and i.user_id = p_user and i.no_at is null and i.at > now() - make_interval(days => {{guild.invDay}})) $function$
