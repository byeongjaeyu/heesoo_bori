CREATE OR REPLACE FUNCTION public.hb_jelly_buy(p_item text, p_req text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); it jsonb; w hb_wallet; pr int; f int; kd text; k text := left(coalesce(p_req, ''), 40);
begin
  -- 젤리 상점에서 사기 (12/24, features/jelly.js): 값·주는 것은 서버 표(RULES.jelly.shop) → 지갑에서 빼고 선물함으로. 같은 요청 번호(p_req)는 한 번만
  if u is null then return jsonb_build_object('ok', false, 'why', 'auth'); end if;
  select e into it from jsonb_array_elements({{json jelly.shop}}) e where e ->> 0 = p_item;
  if it is null or length(k) < 8 then return jsonb_build_object('ok', false, 'why', 'item'); end if;
  insert into hb_wallet (user_id) values (u) on conflict (user_id) do nothing;
  select * into w from hb_wallet where user_id = u for update;
  if exists (select 1 from hb_wallet_log l where l.user_id = u and l.req = k) then return jsonb_build_object('ok', true, 'dup', true, 'paid', w.paid, 'free', w.free, 'used', true); end if;
  pr := (it ->> 1)::int; kd := it ->> 2;
  if (it ->> 4)::int = 1 and exists (select 1 from hb_grants g where g.user_id = u and g.kind = kd) then return jsonb_build_object('ok', false, 'why', 'owned', 'paid', w.paid, 'free', w.free); end if;
  if w.paid + w.free < pr then return jsonb_build_object('ok', false, 'why', 'short', 'paid', w.paid, 'free', w.free); end if;
  if (select count(*) from hb_wallet_log l where l.user_id = u and l.kind = 'buy' and l.at > now() - interval '1 minute') >= 40 then return jsonb_build_object('ok', false, 'why', 'many', 'paid', w.paid, 'free', w.free); end if;
  f := least(w.free, pr); -- 덤 젤리부터 씀 (충전한 젤리는 환불할 수 있게 남겨 둠)
  update hb_wallet set free = free - f, paid = paid - (pr - f), updated_at = now() where user_id = u returning * into w;
  insert into hb_wallet_log (user_id, kind, ref, req, paid, free, bal) values (u, 'buy', p_item, k, -(pr - f), -f, w.paid + w.free);
  insert into hb_grants (user_id, kind, amount, note) values (u, kd, (it ->> 3)::int, '젤리 상점 · ' || (it ->> 5));
  return jsonb_build_object('ok', true, 'paid', w.paid, 'free', w.free, 'used', true);
end $function$
