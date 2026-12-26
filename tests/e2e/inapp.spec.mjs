import { test, expect, URL_MAIN } from './fixtures.mjs';
// 유튜브 앱 안 브라우저 (12/26 사용자 「유튜브에서 링크 누르면 엄청 깜빡거리고 예전 화면이 나옴」): 높이가 계속 바뀌어도 안 깜빡이고, 하던 사람은 진짜 브라우저로 나갈 수 있게
const AND = 'Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36 YouTube', IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 YouTube';
const fresh = async page => { await page.goto(URL_MAIN); await page.evaluate(() => localStorage.clear()); await page.reload(); await expect(page.locator('#tNew')).toBeVisible(); };

test.describe('안드로이드 유튜브 앱', () => {
  test.use({ userAgent: AND, viewport: { width: 412, height: 700 }, hasTouch: true, isMobile: true });
  test('높이가 들썩이는 동안 도화지를 다시 깔지 않고 로비도 안 움직임 → 멈추면 맞춤', async ({ page, context }) => {
    await fresh(page); const s = await context.newCDPSession(page), set = h => s.send('Emulation.setDeviceMetricsOverride', { width: 412, height: h, deviceScaleFactor: 2, mobile: true });
    await set(700); await page.waitForTimeout(300);
    await page.evaluate(() => { const w = /** @type {any} */ (window); w.__fit = 0; w.__top = new Set(); addEventListener('hb-fit', () => w.__fit++); (function f() { w.__top.add(['#tNew', '#tnav'].map(k => Math.round(document.querySelector(k).getBoundingClientRect().top)).join()); requestAnimationFrame(f); })(); });
    for (let i = 0; i < 24; i++) { await set(i % 2 ? 700 : 644); await page.waitForTimeout(35); }
    const m = await page.evaluate(() => { const w = /** @type {any} */ (window); return { fit: w.__fit, top: w.__top.size, ch: CH }; }); expect(m.ch).toBe(700); expect(m.fit).toBeLessThanOrEqual(1); expect(m.top).toBeLessThanOrEqual(1);
    await set(644); await expect.poll(() => page.evaluate(() => CH)).toBe(644); // 멈추면 새 높이로
    const e = await page.evaluate(() => { const n = document.querySelector('#tnav').getBoundingClientRect(); return [document.querySelector('#title').getBoundingClientRect().height, n.bottom, /** @type {any} */ (document.querySelector('#cv')).style.height]; }); expect(e[0]).toBe(644); expect(Math.round(e[1])).toBeLessThanOrEqual(644); expect(e[2]).toBe('644px');
    await set(760); await expect.poll(() => page.evaluate(() => CH)).toBe(760); // 길어지면 바로
  });
  test('하던 희수 = 크롬에서 열기 (쿠폰 번호도 같이) · 안 열리면 주소 복사 · 구글 로그인은 빼고 카카오만', async ({ page }) => {
    await fresh(page); await expect(page.locator('#tLogin')).toHaveText('하던 희수가 있어요 · 크롬에서 열기');
    await page.evaluate(() => { localStorage.setItem('hb_cpn_code', '희수보리'); const w = /** @type {any} */ (window), ap = Node.prototype.appendChild; w.__src = []; Node.prototype.appendChild = function (n) { if (/** @type {any} */ (n).tagName === 'IFRAME') { w.__src.push(/** @type {any} */ (n).src); return n; } return ap.call(this, n); }; });
    await page.click('#tLogin'); const src = await page.evaluate(() => /** @type {any} */ (window).__src); expect(src).toHaveLength(1); expect(src[0]).toMatch(/^intent:\/\/.*c=%ED%9D%AC%EC%88%98%EB%B3%B4%EB%A6%AC#Intent;scheme=https;package=com\.android\.chrome;end$/);
    await expect(page.locator('#toasts')).toContainText('하던 희수가 나와요', { timeout: 4000 }); await expect(page.locator('#tNew')).toBeVisible();
    const p = await page.evaluate(async () => { const f = window.fetch; window.fetch = async () => /** @type {any} */ ({ ok: true, json: async () => ({ external: { google: true, kakao: true } }) }); try { return await accFetchProv(); } finally { window.fetch = f; } }); expect(p).toEqual(['kakao']);
  });
});
test.describe('아이폰 유튜브 앱', () => {
  test.use({ userAgent: IOS, viewport: { width: 390, height: 660 }, hasTouch: true, isMobile: true });
  test('사파리에서 열기', async ({ page }) => { await fresh(page); await expect(page.locator('#tLogin')).toHaveText('하던 희수가 있어요 · 사파리에서 열기'); });
});
test('보통 브라우저는 예전처럼 로그인', async ({ page }) => { await fresh(page); await expect(page.locator('#tLogin')).toHaveText('하던 희수가 있어요 · 로그인'); });
