-- 실제 결제 (12/21, 토스페이먼츠). 주문 만들기 hb_pay_order 는 supabase/fn 틀(상품표 = RULES.pay).
-- 흐름: 클라 hb_pay_order → 토스 결제창 → successUrl(?pay=ok&paymentKey&orderId&amount) → Edge Function hb-pay-confirm(토스 승인 API, 시크릿 키) → hb_pay_settle(주문 paid + hb_grants 지급)
create table if not exists public.hb_orders (
  order_id text primary key,
  user_id uuid not null,
  product text not null,
  name text not null,
  amount int not null,
  reward jsonb not null default '[]',
  status text not null default 'ready',   -- ready · paid · failed · canceled
  payment_key text,
  method text,
  test boolean,
  granted boolean,
  raw jsonb,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists hb_orders_user on public.hb_orders (user_id, created_at desc);
alter table public.hb_orders enable row level security;  -- 정책 없음 = 함수로만

-- 테스트 결제 때 보상을 받는 사람 (운영자): insert into hb_pay_testers(user_id, note) select user_id, '운영자' from hb_fighters where nickname = '닉네임';
create table if not exists public.hb_pay_testers (user_id uuid primary key, note text, at timestamptz default now());
alter table public.hb_pay_testers enable row level security;

-- 승인 뒤 정산 (Edge Function 만 — service_role). 같은 주문 두 번 와도 한 번만 지급
create or replace function public.hb_pay_settle(p_order text, p_key text, p_method text, p_test boolean, p_raw jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o hb_orders; g jsonb; ok_grant boolean;
begin
  select * into o from hb_orders where order_id = p_order for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'order'); end if;
  if o.status = 'paid' then return jsonb_build_object('ok', true, 'dup', true, 'product', o.product, 'granted', o.granted, 'test', o.test); end if;
  ok_grant := not p_test or exists (select 1 from hb_pay_testers t where t.user_id = o.user_id);
  update hb_orders set status = 'paid', payment_key = p_key, method = p_method, test = p_test, paid_at = now(), raw = p_raw, granted = ok_grant where order_id = p_order;
  if ok_grant then
    for g in select * from jsonb_array_elements(o.reward) loop
      if g ->> 0 in ('jelly', 'jellyf') then -- 젤리는 지갑으로 (12/24, supabase/jelly.sql)
        perform hb_wallet_add(o.user_id, case when g ->> 0 = 'jelly' then (g ->> 1)::int else 0 end, case when g ->> 0 = 'jellyf' then (g ->> 1)::int else 0 end, 'charge', o.order_id); continue;
      end if;
      insert into hb_grants (user_id, kind, amount, note) values (o.user_id, g ->> 0, (g ->> 1)::int, '결제 · ' || o.name);
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'product', o.product, 'granted', ok_grant, 'test', p_test);
end $$;
revoke all on function public.hb_pay_settle(text, text, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.hb_pay_settle(text, text, text, boolean, jsonb) to service_role;

-- 실패·취소 표시 (Edge Function 만)
create or replace function public.hb_pay_fail(p_order text, p_raw jsonb)
returns void language sql security definer set search_path to 'public' as $$
  update hb_orders set status = 'failed', raw = p_raw where order_id = p_order and status = 'ready';
$$;
revoke all on function public.hb_pay_fail(text, jsonb) from public, anon, authenticated;
grant execute on function public.hb_pay_fail(text, jsonb) to service_role;

-- 내 구매 내역 (산 것만, 최근 30개) — 한 번만 사는 상품 표시에도 씀
create or replace function public.hb_pay_mine()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from (
    select order_id, product, name, amount, status, test, granted, created_at, paid_at from hb_orders
    where user_id = auth.uid() and status = 'paid' order by created_at desc limit 30) x;
$$;
revoke all on function public.hb_pay_mine() from public, anon;
grant execute on function public.hb_pay_mine() to authenticated;

-- hb_pay_order 는 supabase/gen/functions.sql 로 만든 뒤 권한:
-- revoke all on function public.hb_pay_order(text) from public, anon; grant execute on function public.hb_pay_order(text) to authenticated;
