CREATE OR REPLACE FUNCTION public.hb_guild_talk(p_after bigint DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); gid bigint; r jsonb; mx bigint;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = u;
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'u', q.user_id, 'n', coalesce(f.nickname, q.nick), 'k', q.kind, 'b', q.body, 'at', q.at) order by q.id), '[]'::jsonb), max(q.id) into r, mx
    from (select * from public.hb_guild_msgs x where x.guild_id = gid and x.id > coalesce(p_after, 0) order by x.id desc limit 80) q left join public.hb_fighters f on f.user_id = q.user_id;
  if mx is not null then update public.hb_guild_members x set seen = greatest(x.seen, mx) where x.user_id = u; end if;
  return jsonb_build_object('ok', true, 'list', r);
end $function$
