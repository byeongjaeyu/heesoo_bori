import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

// 실제 결제 — 젤리 상점 「충전」 탭 (12/21, 12/24 젤리로 · features/pay.js · 토스페이먼츠 테스트 모드). 토스 SDK·서버는 가짜로
const fakeToss = () => { window.__payReq = null; window.TossPayments = ck => ({ payment: o => ({ requestPayment: async r => { window.__payReq = { ck, o, r }; } }) }); };

test('젤리 충전: ?paytest=1 기기에만 보임 · 주문 → 토스 결제창 값 · 돌아와 승인 → 선물함 지급 · 패키지 지급', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN + '?paytest=1', { lv: 20, stones: 0 });
  expect(await page.evaluate(() => [localStorage.getItem('hb_paytest'), location.search])).toEqual(['1', '']);
  await page.evaluate(MOCK_SB); await page.evaluate(fakeToss);
  await page.evaluate(() => { __rpc.hb_pay_mine = () => []; __rpc.hb_pay_order = a => { window.__order = a; return { ok: true, order_id: 'hb261221160000abcdef12', amount: 5500, name: '젤리 550개', mode: 'test' }; }; });
  await tap(page, '#tPay'); await expect(page.locator('#payTabs .btn.on')).toHaveText('상점'); await page.click('[data-pay="tab"][data-v="charge"]');
  await expect(page.locator('#pay')).toBeVisible();
  await expect(page.locator('#payBody .paytest')).toBeVisible();
  await expect(page.locator('#payBody .jch')).toHaveCount(5); await expect(page.locator('#payBody .paycard')).toHaveCount(2);
  const gap = await page.evaluate(() => { const h = document.querySelector('#pay .mhead').getBoundingClientRect(), b = document.querySelector('#payBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#pay .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/pay-shop.png' });
  // 구매 → 확인 → 서버 주문 → 토스 결제창 (금액·주문번호는 서버 값)
  await page.click('[data-pay="buy"][data-v="je2"]');
  await page.click('#cfYes');
  await page.waitForFunction(() => window.__payReq, null, { timeout: 4000 });
  const req = await page.evaluate(() => [window.__order.p_product, __payReq.ck.startsWith('test_ck'), __payReq.r.method, __payReq.r.amount, __payReq.r.orderId, __payReq.r.orderName, /\?pay=ok$/.test(__payReq.r.successUrl), /\?pay=fail$/.test(__payReq.r.failUrl), __payReq.o.customerKey.length >= 22]);
  expect(req).toEqual(['je2', true, 'CARD', { currency: 'KRW', value: 5500 }, 'hb261221160000abcdef12', '젤리 550개', true, true, true]);
  // 결제창에서 돌아옴 → 승인(Edge Function) → 지갑에 젤리
  await page.evaluate(() => {
    __fn['hb-pay-confirm'] = b => { window.__confirm = b; window.__wallet = { paid: 500, free: 50 }; return { ok: true, product: 'je2', granted: true, test: true }; };
    localStorage.setItem('hb_pay_ret', JSON.stringify({ st: 'ok', paymentKey: 'tpk_test_1', orderId: 'hb261221160000abcdef12', amount: 5500 }));
  });
  await page.evaluate(() => payResume());
  expect(await page.evaluate(() => [window.__confirm, localStorage.getItem('hb_pay_ret'), jellyN()]))
    .toEqual([{ paymentKey: 'tpk_test_1', orderId: 'hb261221160000abcdef12', amount: 5500 }, null, 550]);
  await expect(page.locator('#toasts')).toContainText('충전 완료'); await expect(page.locator('#payJel')).toHaveText('550');
  // 산 패키지(선물 kind 'pack2')
  await page.evaluate(async () => { __grants.push({ kind: 'pack2', amount: 1, note: '결제 · 성장 패키지' }); await claimGifts(loadGame()); });
  expect(await page.evaluate(() => { const pd = JSON.parse(localStorage.getItem(SAVEKEY)); return [!!(pd.pack2 && pd.pack2.got), Object.keys(pd.inv).some(k => k.startsWith('lightstick')), pd.stones]; })).toEqual([true, true, 500]);
  await expect(page.locator('#toasts')).toContainText('구매한 상품 도착');
  // 이미 산 한 번만 상품은 「구매 완료」
  await page.evaluate(() => { __rpc.hb_pay_mine = () => [{ product: 'pack1', status: 'paid' }]; });
  await page.evaluate(() => payOpen('charge'));
  await expect(page.locator('.paycard.own')).toHaveCount(2); // 뉴비(산 것) + 성장(받은 것)
});

test('젤리 충전: 결제 실패·취소 · 서버 거절 · paytest 없으면 안 보임 · 결제창에서 돌아온 주소 처리', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 20 });
  await page.evaluate(MOCK_SB);
  await tap(page, '#tShop');
  await expect(page.locator('#tPay')).toHaveCount(0);
  // 결제창에서 돌아온 주소: 값을 저장하고 주소에서 지움
  await page.goto(URL_MAIN + '?pay=ok&paymentKey=tpk_2&orderId=hb261221160000zzzzzz99&amount=3300');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => [location.search, JSON.parse(localStorage.getItem('hb_pay_ret') || 'null')])).toEqual(['', { st: 'ok', paymentKey: 'tpk_2', orderId: 'hb261221160000zzzzzz99', amount: 3300 }]);
  await page.evaluate(MOCK_SB);
  // 서버가 거절 (금액 안 맞음) → 지우고 알림
  await page.evaluate(() => { __fn['hb-pay-confirm'] = () => ({ ok: false, why: 'amount' }); });
  await page.evaluate(() => payResume());
  expect(await page.evaluate(() => localStorage.getItem('hb_pay_ret'))).toBe(null);
  await expect(page.locator('#toasts')).toContainText('결제 실패');
  // 서버에 못 닿음 → 남겨 두고 다음에
  await page.evaluate(() => { localStorage.setItem('hb_pay_ret', JSON.stringify({ st: 'ok', paymentKey: 'x', orderId: 'hb261221160000yyyyyy88', amount: 1 })); delete __fn['hb-pay-confirm']; });
  await page.evaluate(() => payResume());
  expect(await page.evaluate(() => !!localStorage.getItem('hb_pay_ret'))).toBe(true);
  // 사용자가 결제창에서 취소
  await page.goto(URL_MAIN + '?pay=fail&code=PAY_PROCESS_CANCELED&message=x');
  await page.waitForTimeout(1600);
  await expect(page.locator('#toasts')).toContainText('결제를 취소했어요');
  expect(await page.evaluate(() => localStorage.getItem('hb_pay_ret'))).toBe(null);
});

test('젤리 충전: 게스트에겐 「저장해 두기」 안내 → 구글·카카오 창 · 연결한 계정엔 안 보임', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN + '?paytest=1', { lv: 20 }); await page.evaluate(MOCK_SB);
  await page.evaluate(() => { window.__prov = ['google', 'kakao']; accFetchProv = async () => window.__prov; ACC.prov = null; __rpc.hb_pay_mine = () => []; return payOpen('charge'); });
  await expect(page.locator('.payguest')).toBeVisible(); await page.screenshot({ path: 'test-results/shots/pay-guest.png' }); await page.click('.payguest');
  await expect(page.locator('#accGate')).toBeVisible(); await expect(page.locator('#agBtns [data-acc^="link:"]')).toHaveCount(2); await page.click('#agSkip'); await expect(page.locator('#accGate')).toBeHidden(); await expect(page.locator('#pay')).toBeVisible();
  await page.evaluate(() => { window.__user = { id: 'u-me', identities: [{ provider: 'google', identity_data: { email: 'a@b.c' } }] }; return payOpen('charge'); }); await expect(page.locator('.payguest')).toHaveCount(0);
});
