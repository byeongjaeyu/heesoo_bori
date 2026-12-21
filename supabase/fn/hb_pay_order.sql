CREATE OR REPLACE FUNCTION public.hb_pay_order(p_product text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); P jsonb := {{json pay.products}}; mode text := {{pay.mode}}; pr jsonb; oid text;
begin
  -- 결제 주문 만들기 (12/21, features/pay.js): 가격·이름·지급은 서버 상품표(RULES.pay)로 — 승인은 Edge Function hb-pay-confirm → hb_pay_settle
  if uid is null then return jsonb_build_object('ok', false, 'why', 'auth'); end if;
  if mode = 'off' then return jsonb_build_object('ok', false, 'why', 'off'); end if;
  select e into pr from jsonb_array_elements(P) e where e ->> 0 = p_product;
  if pr is null then return jsonb_build_object('ok', false, 'why', 'product'); end if;
  if (pr ->> 4)::int = 1 and exists (select 1 from hb_orders o where o.user_id = uid and o.product = p_product and o.status = 'paid') then return jsonb_build_object('ok', false, 'why', 'owned'); end if;
  if (select count(*) from hb_orders o where o.user_id = uid and o.created_at > now() - interval '1 hour') >= 30 then return jsonb_build_object('ok', false, 'why', 'many'); end if;
  oid := 'hb' || to_char(now() at time zone 'Asia/Seoul', 'YYMMDDHH24MISS') || substr(md5(random()::text || clock_timestamp()::text), 1, 12);
  insert into hb_orders (order_id, user_id, product, name, amount, reward) values (oid, uid, p_product, pr ->> 2, (pr ->> 1)::int, pr -> 3);
  return jsonb_build_object('ok', true, 'order_id', oid, 'amount', (pr ->> 1)::int, 'name', pr ->> 2, 'mode', mode);
end $function$
