CREATE OR REPLACE FUNCTION public.hb_sand_board(p_wk date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_real jsonb; n int; base numeric; f numeric; v_out jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'emb', q.emb, 'col', q.col, 'total', q.total, 'n', q.n)), '[]'::jsonb), count(*) into v_real, n
    from (select g.id, g.name, g.emb, g.col, sum(h.score)::bigint as total, count(*)::int as n from public.hb_sand_hits h join public.hb_guilds g on g.id = h.guild_id
          where h.wk = p_wk and h.score > 0 group by g.id, g.name, g.emb, g.col) q;
  if n < {{sand.real}} then -- 진짜 길드가 모자라면 이웃 길드(NPC)가 함께: 지난주 가장 잘한 길드에 맞추고, 일주일 동안 조금씩 쌓임
    select max((x ->> 'total')::numeric) into base from public.hb_sand_weeks w, jsonb_array_elements(w.board) x where w.wk = p_wk - 7 and x ->> 'npc' is null;
    base := greatest(coalesce(base, {{sand.first}}), {{sand.low}});
    f := least(1, greatest(0, extract(epoch from now() - (p_wk::timestamp at time zone 'Asia/Seoul')) / 604800));
    select v_real || jsonb_agg(jsonb_build_object('npc', k.i, 'total', floor(base * k.m * f)::bigint)) into v_real from unnest(array[{{list sand.npc}}]::numeric[]) with ordinality k(m, i);
  end if;
  select coalesce(jsonb_agg(z.x || jsonb_build_object('rk', z.rk) order by z.rk), '[]'::jsonb) into v_out
    from (select x, row_number() over (order by (x ->> 'total')::bigint desc, (x ->> 'npc' is null) desc, (x ->> 'id')::bigint) as rk from jsonb_array_elements(v_real) x) z;
  return v_out;
end $function$
