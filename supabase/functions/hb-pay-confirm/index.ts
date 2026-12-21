// 결제 승인 (12/21, 토스페이먼츠) — 클라가 결제창에서 돌아오면(successUrl ?paymentKey&orderId&amount) 여기를 부름.
// 1) 로그인한 희수의 주문인지·금액이 주문(서버 상품표로 만든 값)과 같은지 확인 → 2) 토스 승인 API(시크릿 키) → 3) hb_pay_settle 로 지급.
// 시크릿 키는 Edge Function secret TOSS_SECRET_KEY (test_sk_… = 테스트 결제, live_sk_… = 실결제). 코드·저장소에 키를 넣지 말 것.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, why: 'method' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL')!, srv = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, secret = Deno.env.get('TOSS_SECRET_KEY') || '';
    if (!secret) return json({ ok: false, why: 'config' }, 500);
    const admin = createClient(url, srv, { auth: { persistSession: false } });
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: who } = await admin.auth.getUser(jwt);
    const uid = who && who.user && who.user.id; if (!uid) return json({ ok: false, why: 'auth' }, 401);

    const body = await req.json().catch(() => ({}));
    const paymentKey = String(body.paymentKey || ''), orderId = String(body.orderId || ''), amount = Number(body.amount);
    if (!paymentKey || paymentKey.length > 200 || !/^[A-Za-z0-9_=-]{10,64}$/.test(orderId) || !Number.isFinite(amount)) return json({ ok: false, why: 'bad' }, 400);

    const { data: o } = await admin.from('hb_orders').select('order_id,user_id,amount,status,product,granted,test').eq('order_id', orderId).maybeSingle();
    if (!o || o.user_id !== uid) return json({ ok: false, why: 'order' }, 404);
    if (o.status === 'paid') return json({ ok: true, dup: true, product: o.product, granted: o.granted, test: o.test });
    if (o.status !== 'ready') return json({ ok: false, why: 'state' }, 409);
    if (o.amount !== amount) return json({ ok: false, why: 'amount' }, 400);

    const r = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa(secret + ':'), 'Content-Type': 'application/json', 'Idempotency-Key': orderId },
      body: JSON.stringify({ paymentKey, orderId, amount }),
    });
    const p = await r.json().catch(() => ({}));
    if (!r.ok) {
      // 이미 승인된 결제를 다시 승인하려 하면(새로고침 등) 토스가 ALREADY_PROCESSED_PAYMENT — 그땐 결제 조회로 확인
      if (p && p.code === 'ALREADY_PROCESSED_PAYMENT') {
        const q = await fetch('https://api.tosspayments.com/v1/payments/' + encodeURIComponent(paymentKey), { headers: { Authorization: 'Basic ' + btoa(secret + ':') } });
        const pp = await q.json().catch(() => ({}));
        if (q.ok && pp.status === 'DONE' && pp.orderId === orderId && pp.totalAmount === o.amount) {
          const { data: s } = await admin.rpc('hb_pay_settle', { p_order: orderId, p_key: paymentKey, p_method: pp.method || '', p_test: secret.startsWith('test_'), p_raw: { status: pp.status, method: pp.method, approvedAt: pp.approvedAt, totalAmount: pp.totalAmount } });
          return json(s);
        }
      }
      await admin.rpc('hb_pay_fail', { p_order: orderId, p_raw: { code: p.code, message: p.message } });
      return json({ ok: false, why: 'toss', code: p.code, message: p.message }, 400);
    }
    if (p.status !== 'DONE' || p.orderId !== orderId || p.totalAmount !== o.amount) return json({ ok: false, why: 'mismatch', status: p.status }, 400);
    const { data: s, error } = await admin.rpc('hb_pay_settle', { p_order: orderId, p_key: paymentKey, p_method: p.method || '', p_test: secret.startsWith('test_'), p_raw: { status: p.status, method: p.method, approvedAt: p.approvedAt, totalAmount: p.totalAmount, receipt: p.receipt && p.receipt.url } });
    if (error) return json({ ok: false, why: 'settle' }, 500);
    return json(s);
  } catch (_e) {
    return json({ ok: false, why: 'error' }, 500);
  }
});
