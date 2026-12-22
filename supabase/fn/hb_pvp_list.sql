CREATE OR REPLACE FUNCTION public.hb_pvp_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); my hb_fighters; today date := (now() at time zone 'Asia/Seoul')::date; r record; v_list jsonb; v_done jsonb; v_left integer; v_def jsonb;
begin
  if me is null then raise exception 'not signed in'; end if;
  for r in select id from hb_matches where attacker = me and finished_at is null and started_at < now() - make_interval(mins => {{pvp.openMin}}) loop
    perform hb_pvp_settle(r.id, false, null);
  end loop;
  select * into my from hb_fighters where user_id = me;
  if not found then return jsonb_build_object('list', '[]'::jsonb, 'done', '[]'::jsonb, 'left', 0); end if;
  select count(*) into v_left from hb_fighters f where f.played and not f.hidden and f.user_id <> me
    and not exists (select 1 from hb_matches m where m.attacker = me and m.defender = f.user_id and m.day = today);
  select coalesce(jsonb_agg(to_jsonb(x) order by x.power), '[]'::jsonb) into v_list from (
    select f.user_id, f.nickname, f.snap, f.power, f.rating, f.wins, f.losses, hb_pvp_pts(my.rating, my.power, f.rating, f.power, true) as win, hb_pvp_pts(my.rating, my.power, f.rating, f.power, false) as lose
    from hb_fighters f where f.played and not f.hidden and f.user_id <> me
      and not exists (select 1 from hb_matches m where m.attacker = me and m.defender = f.user_id and m.day = today)
    order by abs(ln(greatest(1, f.power)::float8 / greatest(1, my.power))) limit {{pvp.pick}}) x;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]'::jsonb) into v_done from (
    select f.user_id, f.nickname, f.snap, f.power, f.rating, m.won, m.started_at as at
    from hb_matches m join hb_fighters f on f.user_id = m.defender where m.attacker = me and m.day = today and not f.hidden order by m.started_at desc limit 10) x;
  select jsonb_build_object('n', count(*), 'held', count(*) filter (where not attacker_won)) into v_def from hb_battles where defender = me and created_at > now() - interval '7 days';
  return jsonb_build_object('me', jsonb_build_object('rating', my.rating, 'wins', my.wins, 'losses', my.losses, 'power', my.power), 'list', v_list, 'done', v_done, 'left', v_left, 'def', v_def);
end $function$
