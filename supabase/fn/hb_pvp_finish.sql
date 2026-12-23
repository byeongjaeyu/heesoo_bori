CREATE OR REPLACE FUNCTION public.hb_pvp_finish(p_match uuid, p_won boolean, p_log jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); m hb_matches; pa integer; pb integer; el float8; need float8; n integer := 0; why text := null; res jsonb;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into m from hb_matches where id = p_match and attacker = me for update;
  if not found or p_won is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if m.finished_at is not null then
    if m.won is not distinct from p_won and m.delta is not null then return jsonb_build_object('ok', true, 'delta', m.delta, 'rating', (select rating from hb_fighters where user_id = me), 'again', true); end if;
    return jsonb_build_object('ok', false, 'reason', 'done');
  end if;
  if jsonb_typeof(p_log) is distinct from 'array' or octet_length(p_log::text) > 2000 then p_log := null; end if;
  if p_won then
    select power into pa from hb_fighters where user_id = me;
    select power into pb from hb_fighters where user_id = m.defender;
    el := extract(epoch from now() - m.started_at);
    need := greatest({{pvp.minHard}}, {{pvp.minWin}} / greatest(1, sqrt(greatest(1, pa)::float8 / greatest(1, pb))));
    if p_log is not null then select count(*) into n from jsonb_array_elements(p_log) x where x->>'w' = '1'; end if;
    why := case when el < need then 'fast' when pb > pa::float8 * {{pvp.maxGap}} then 'gap' when n < {{pvp.rounds}} then 'log' end;
    if why is not null then
      insert into hb_flags(user_id, kind, detail) values (me, 'pvp_odd', jsonb_build_object('why', why, 'match', p_match, 'sec', round(el::numeric, 1), 'need', round(need::numeric, 1), 'mine', pa, 'his', pb, 'log', p_log));
      update hb_matches set finished_at = now(), won = true, log = p_log where id = p_match;
      return jsonb_build_object('ok', false, 'reason', 'odd');
    end if;
  end if;
  res := hb_pvp_settle(p_match, p_won, p_log);
  return coalesce(res, jsonb_build_object('ok', false, 'reason', 'done'));
end $function$
