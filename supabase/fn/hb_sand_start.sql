CREATE OR REPLACE FUNCTION public.hb_sand_start()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); td date := (now() at time zone 'Asia/Seoul')::date; m public.hb_sand_me;
begin
  if u is null then raise exception 'not signed in'; end if;
  if td < {{sand.from}}::date then return jsonb_build_object('ok', false, 'reason', 'soon'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  perform public.hb_sand_roll();
  insert into public.hb_sand_me (user_id) values (u) on conflict do nothing;
  select * into m from public.hb_sand_me x where x.user_id = u for update;
  if m.day is distinct from td then m.tries := 0; end if;
  if m.tries >= {{sand.tries}} then return jsonb_build_object('ok', false, 'reason', 'tries'); end if;
  update public.hb_sand_me set day = td, tries = m.tries + 1, open_at = now() where user_id = u;
  return jsonb_build_object('ok', true, 'left', {{sand.tries}} - m.tries - 1);
end $function$
