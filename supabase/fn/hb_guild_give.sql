CREATE OR REPLACE FUNCTION public.hb_guild_give(p_gold bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; bal numeric; l public.hb_guild_msgs; td date := (now() at time zone 'Asia/Seoul')::date;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if p_gold is null or p_gold < {{guild.give.unit}} or p_gold % {{guild.give.unit}} <> 0 or p_gold > {{guild.give.max}} then return jsonb_build_object('ok', false, 'reason', 'amount'); end if;
  select public.hb_save_num(s.data, 'gold') into bal from public.hb_saves s where s.user_id = u for update;
  if coalesce(bal, 0) < p_gold then return jsonb_build_object('ok', false, 'reason', 'gold'); end if;
  insert into public.hb_guild_day (user_id, give_day, give) values (u, td, p_gold)
    on conflict (user_id) do update set give = case when hb_guild_day.give_day = td then hb_guild_day.give else 0 end + p_gold, give_day = td
    where case when hb_guild_day.give_day = td then hb_guild_day.give else 0 end + p_gold <= {{guild.give.max}};
  if not found then return jsonb_build_object('ok', false, 'reason', 'max'); end if;
  update public.hb_saves s set data = jsonb_set(s.data, '{gold}', to_jsonb(bal - p_gold)) where s.user_id = u;
  insert into public.hb_ledger (user_id, kind, amount, reason) values (u, 'gold', -p_gold, 'guild_give');
  -- 이야기에 한 줄 (바로 앞 줄이 내 기부면 합침)
  select * into l from public.hb_guild_msgs x where x.guild_id = gid order by x.id desc limit 1;
  if l.kind = 'give' and l.user_id = u and l.at > now() - interval '1 hour' then update public.hb_guild_msgs x set body = (l.body::bigint + p_gold)::text, at = now() where x.id = l.id;
  else perform public.hb_guild_sys(gid, 'give', u, p_gold::text); end if;
  return public.hb_guild_gain(gid, u, p_gold / {{guild.give.unit}} * {{guild.give.xp}}) || jsonb_build_object('gold', p_gold);
end $function$
