CREATE OR REPLACE FUNCTION public.hb_guild_join(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); g public.hb_guilds;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if exists (select 1 from public.hb_guild_members m where m.user_id = u) then return jsonb_build_object('ok', false, 'reason', 'in'); end if;
  select * into g from public.hb_guilds x where x.id = p_id;
  if not found then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if (select count(*) from public.hb_guild_members m where m.guild_id = p_id) >= {{guild.max}} then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
  if g.open or public.hb_guild_called(p_id, u) then -- 초대받은 사람은 신청 없이 바로
    perform public.hb_guild_roll(p_id);
    if not public.hb_guild_add(p_id, u, 'mem') then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
    return jsonb_build_object('ok', true, 'in', true);
  end if;
  if (select count(*) from public.hb_guild_asks a where a.user_id = u) >= {{guild.asks}} then return jsonb_build_object('ok', false, 'reason', 'asks'); end if;
  insert into public.hb_guild_asks (guild_id, user_id) values (p_id, u) on conflict do nothing;
  return jsonb_build_object('ok', true, 'in', false);
end $function$
