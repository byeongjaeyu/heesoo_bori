CREATE OR REPLACE FUNCTION public.hb_pvp_settle(p_match uuid, p_won boolean, p_log jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m hb_matches; a hb_fighters; b hb_fighters; d integer; dd integer;
begin
  select * into m from hb_matches where id = p_match for update;
  if not found or m.finished_at is not null then return null; end if;
  perform 1 from hb_fighters where user_id in (m.attacker, m.defender) order by user_id for update;
  select * into a from hb_fighters where user_id = m.attacker;
  select * into b from hb_fighters where user_id = m.defender;
  d := greatest(-a.rating, hb_pvp_pts(a.rating, a.power, b.rating, b.power, p_won));
  dd := greatest(-b.rating, -round(d * {{pvp.def}})::integer);
  update hb_fighters set rating = rating + d, wins = wins + (case when p_won then 1 else 0 end), losses = losses + (case when p_won then 0 else 1 end) where user_id = m.attacker;
  update hb_fighters set rating = rating + dd where user_id = m.defender;
  insert into hb_battles(attacker, defender, attacker_won, delta, ddelta, attacker_rating, defender_rating) values (m.attacker, m.defender, p_won, d, dd, a.rating + d, b.rating + dd);
  update hb_matches set finished_at = now(), won = p_won, delta = d, log = p_log where id = p_match;
  return jsonb_build_object('ok', true, 'delta', d, 'rating', a.rating + d);
end $function$
