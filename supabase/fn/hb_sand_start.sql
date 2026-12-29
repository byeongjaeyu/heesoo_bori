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
  if not exists (select 1 from public.hb_guild_members g where g.user_id = u) then return jsonb_build_object('ok', false, 'reason', 'guild'); end if; -- 길드 콘텐츠
  perform public.hb_sand_roll();
  insert into public.hb_sand_me (user_id) values (u) on conflict do nothing;
  select * into m from public.hb_sand_me x where x.user_id = u for update;
  if m.day is distinct from td then m.tries := 0; m.top := 0; end if;
  update public.hb_sand_me set day = td, tries = m.tries + 1, top = m.top, open_at = now() where user_id = u; -- 몇 번이든 도전할 수 있고, 오늘 가장 높은 점수만 남음
  return jsonb_build_object('ok', true, 'today', m.top);
end $function$
