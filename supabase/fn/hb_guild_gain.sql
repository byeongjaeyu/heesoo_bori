CREATE OR REPLACE FUNCTION public.hb_guild_gain(p_guild bigint, p_user uuid, p_xp bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare x0 bigint; l0 int; l1 int;
begin
  select g.xp into x0 from public.hb_guilds g where g.id = p_guild for update;
  l0 := public.hb_guild_lv(x0); l1 := public.hb_guild_lv(x0 + p_xp);
  update public.hb_guilds g set xp = g.xp + p_xp where g.id = p_guild;
  update public.hb_guild_members m set xp = m.xp + p_xp where m.user_id = p_user;
  if l1 > l0 then perform public.hb_guild_sys(p_guild, 'lv', p_user, l1::text); end if;
  return jsonb_build_object('ok', true, 'xp', x0 + p_xp, 'l0', l0, 'l1', l1);
end $function$
