CREATE OR REPLACE FUNCTION public.hb_power(s jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare sk jsonb := coalesce(s->'sk', '{}'::jsonb); u jsonb := s->'det'->'u'; tr numeric := 0; m numeric; d numeric; rt numeric; bm numeric; cr numeric := (s->>'crit')::numeric;
begin
  -- 때리는 힘: 공격 × 스킬(위력·강화·쿨타임) × 치명 피해 × 공격 속도 × 보스 피해 (게임 core/rules.js powerHit 와 같은 식)
  if jsonb_typeof(u) = 'object' then select coalesce(sum(public.hb_save_num(u, e.key)), 0) into tr from jsonb_each(u) e; end if;
  m := greatest(1, coalesce(nullif(public.hb_save_num(s, 'skm'), 0), 1)) * (1 + {{power.tr}} * least({{power.lim.tr}}, greatest(0, tr))) / greatest({{power.lim.cd}}, coalesce(nullif(public.hb_save_num(s->'duel', 'cd'), 0), 1));
  rt := greatest(1, least({{power.lim.rm}}, coalesce(nullif(public.hb_save_num(s->'duel', 'rm'), 0), 1)) * (1 + least({{power.lim.as}}, public.hb_save_num(s->'duel', 'as'))));
  bm := greatest(1, least({{power.lim.bm}}, coalesce(nullif(public.hb_save_num(s->'det', 'bm'), 0), 1)));
  d := (s->>'atk')::numeric * (1 + {{power.skill}} * (m - 1)) * (1 + cr * (greatest({{power.cm0}}, public.hb_save_num(s, 'critMul')) - 1)) / (1 + cr * ({{power.cm0}} - 1)) * (1 + {{power.rate}} * (rt - 1)) * (1 + {{power.boss}} * (bm - 1));
  if d > {{power.d0}} then d := sqrt({{power.d0}} * d); end if;
  return round(
      d * {{power.atk}} + (s->>'hp')::numeric * {{power.hp}} + (s->>'def')::numeric * {{power.def}} + cr * {{power.crit}}
    + greatest(0, (s->>'spd')::numeric - 1) * {{power.spd}}
    + case when coalesce((s->>'bori')::boolean, false) then {{power.bori}} + (coalesce((s->>'boriMul')::numeric, 1) - 1) * {{power.boriMul}} else 0 end
    + (coalesce((sk->>'smash')::numeric, 0) + coalesce((sk->>'nag')::numeric, 0) + coalesce((sk->>'flash')::numeric, 0) + coalesce((sk->>'fist')::numeric, 0)) * {{power.sk}}
    + coalesce((sk->>'menhera')::numeric, 0) * {{power.menhera}})::integer;
end $function$
