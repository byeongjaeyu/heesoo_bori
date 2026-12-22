CREATE OR REPLACE FUNCTION public.hb_pvp_start(p_defender uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); my hb_fighters; f hb_fighters; today date := (now() at time zone 'Asia/Seoul')::date; r record; v_id uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into my from hb_fighters where user_id = me for update;
  if not found or my.hidden then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  for r in select id from hb_matches where attacker = me and finished_at is null loop
    perform hb_pvp_settle(r.id, false, null);
  end loop;
  select * into f from hb_fighters where user_id = p_defender and played and not hidden and user_id <> me;
  if not found then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  insert into hb_matches(attacker, defender, day) values (me, p_defender, today) on conflict (attacker, defender, day) do nothing returning id into v_id;
  if v_id is null then return jsonb_build_object('ok', false, 'reason', 'today'); end if;
  delete from hb_matches where attacker = me and day < today - 30;
  select * into my from hb_fighters where user_id = me;
  return jsonb_build_object('ok', true, 'match', v_id, 'win', hb_pvp_pts(my.rating, my.power, f.rating, f.power, true), 'lose', hb_pvp_pts(my.rating, my.power, f.rating, f.power, false));
end $function$
