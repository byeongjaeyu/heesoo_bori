import { test, expect, withSave, tap, enterZone, openTab, MOCK_SB, URL_MAIN } from './fixtures.mjs';
const BIG = [{ k: 'hair', id: 'cherry' }, { k: 'title', id: 'cpYt' }, { k: 'gold', n: 5000000 }, { k: 'stones', n: 300 }, { k: 'item', id: 'pv_ring', enh: 10 }, { k: 'food', id: 'eel', n: 20 }, { k: 'auto', n: 3 }];
const sv = page => page.evaluate(() => loadGame());

test('쿠폰: 로비 설정 → 넣기 → 여러 종류 보상, 같은 쿠폰은 한 번만', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 20, gold: 100, stones: 0 }); await page.evaluate(MOCK_SB); await page.evaluate(b => { window.__cpn = { 희수보리: { name: '영상 보고 와 줘서 고마워요!', rewards: b } }; }, BIG);
  await tap(page, '#tCpn'); await expect(page.locator('#cpn')).toBeVisible();
  const gap = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), p = r('.cpnpanel'), h = r('.cpnpanel .mhead'), i = r('.cpnic'), w = r('.cpnrow'); return { top: i.top - h.bottom, l: w.left - p.left, r: p.right - w.right, bot: p.bottom - r('#cpnMsg').bottom }; });
  expect(gap.top).toBeGreaterThanOrEqual(10); expect(gap.l).toBeGreaterThanOrEqual(10); expect(gap.r).toBeGreaterThanOrEqual(10); expect(gap.bot).toBeGreaterThanOrEqual(14);
  await page.click('#cpnGo'); await expect(page.locator('#cpnMsg')).toHaveText('쿠폰 번호를 넣어 주세요');
  await page.fill('#cpnIn', '없는번호'); await page.click('#cpnGo'); await expect(page.locator('#cpnMsg')).toHaveText(/없는 쿠폰/);
  await page.fill('#cpnIn', ' 희수 보리 '); await page.press('#cpnIn', 'Enter'); await expect(page.locator('.cpnc')).toHaveCount(BIG.length);
  await expect(page.locator('#cpnBody')).toContainText('벚꽃 솜사탕'); await expect(page.locator('#cpnBody')).toContainText('500만G');
  const g2 = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), p = r('.cpnpanel'); return { card: r('.cpnok').top - r('.cpngrid').bottom, bot: p.bottom - r('.cpnok').bottom, over: p.bottom <= innerHeight }; });
  expect(g2.card).toBeGreaterThanOrEqual(10); expect(g2.bot).toBeGreaterThanOrEqual(14); expect(g2.over).toBe(true);
  const s = await sv(page); expect([s.gold, s.stones, s.autoBonus >= 10800, s.foods.eel, s.enh.pv_ring, s.look.hair, s.title, !!s.cpn['희수보리']]).toEqual([5000100, 300, true, 20, 10, 'cherry', 'cpYt', true]);
  expect(await page.evaluate(() => [!!__db.hb_saves[0].data.cpn['희수보리'], localStorage.getItem('hb_cpn_wait')])).toEqual([true, null]);
  await page.click('.cpnok'); await expect(page.locator('#cpn')).toBeHidden(); await expect(page.locator('.tcur')).toContainText('500');
  await tap(page, '#tCpn'); await expect(page.locator('.cpngot')).toContainText('희수보리'); await page.fill('#cpnIn', '희수보리'); await page.click('#cpnGo'); await expect(page.locator('#cpnMsg')).toHaveText('이미 받은 쿠폰이에요');
  expect((await sv(page)).gold).toBe(5000100);
});

test('쿠폰: 안 되는 까닭을 알려 줌', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 20 }); await page.evaluate(MOCK_SB);
  await page.evaluate(() => { window.__cpn = { AA1: { reason: 'full' }, AA2: { reason: 'end' }, AA3: { reason: 'lv', lv: 30 }, AA4: { reason: 'slow' }, AA5: { name: 'x', rewards: [{ k: 'moon', n: 1 }] } }; });
  await tap(page, '#tCpn');
  for (const [c, t] of [['aa1', /다 나갔어요/], ['aa2', /기간이 끝난/], ['aa3', /Lv\.30부터/], ['aa4', /10분 뒤/], ['aa5', /새로고침/]]) { await page.fill('#cpnIn', c); await page.click('#cpnGo'); await expect(page.locator('#cpnMsg')).toHaveText(t); }
});

test('쿠폰: 처음 온 사람은 기억해 뒀다가 게임을 시작하면 넣어 줌', async ({ page }) => {
  await page.goto(URL_MAIN + '?c=heesoo'); await page.waitForTimeout(400); expect(page.url()).not.toContain('c=');
  await page.evaluate(MOCK_SB); await page.evaluate(() => { window.__cpn = { HEESOO: { name: '환영 선물', rewards: [{ k: 'stones', n: 300 }] } }; });
  await tap(page, '#tCpn'); await page.fill('#cpnIn', 'heesoo'); await page.click('#cpnGo'); await expect(page.locator('#cpnMsg')).toHaveText(/모험을 시작하면/); await page.click('[data-cpn="close"]');
  await page.evaluate(() => { localStorage.setItem(SAVEKEY, JSON.stringify(Object.assign(newPD(), { guide: 0 }))); }); await enterZone(page, 0);
  await page.waitForTimeout(1800); expect(await page.locator('#cpn').isVisible()).toBe(false); // 첫 가이드를 하나 끝내기 전엔 안 끼어듦
  await page.evaluate(() => { G.pd.guide = 1; }); await expect(page.locator('.cpnc')).toHaveCount(1, { timeout: 5000 });
  expect(await page.evaluate(() => [G.pd.stones, G.state, localStorage.getItem('hb_cpn_code')])).toEqual([300, 'menu', null]);
  await page.click('.cpnok'); expect(await page.evaluate(() => G.state)).toBe('play');
});

test('쿠폰: 답이 안 오고 끊겨도 다음에 다시 받음 · 메뉴 도움말에서도 넣기', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 20, stones: 0 }); await page.evaluate(MOCK_SB); await page.evaluate(() => { window.__cpn = { LOST: { name: '선물', rewards: [{ k: 'stones', n: 50 }] } }; window.__cpnLost = true; });
  await enterZone(page, 0); await openTab(page, 'info'); await page.click('[data-m="coupon"]'); await page.fill('#cpnIn', 'lost'); await page.click('#cpnGo');
  await expect(page.locator('#cpnMsg')).toHaveClass('bad'); expect(await page.evaluate(() => [G.pd.stones, localStorage.getItem('hb_cpn_wait')])).toEqual([0, '1']);
  await page.evaluate(async () => { window.__cpnLost = false; await cpnResume(); }); await expect(page.locator('.cpnc')).toHaveCount(1); expect(await page.evaluate(() => [G.pd.stones, localStorage.getItem('hb_cpn_wait')])).toEqual([50, null]);
  await page.evaluate(() => cpnResume()); expect(await page.evaluate(() => G.pd.stones)).toBe(50);
  await page.click('.cpnok'); await expect(page.locator('#menu')).toBeVisible();
});
