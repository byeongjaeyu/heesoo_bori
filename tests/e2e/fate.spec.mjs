import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

test('운명 등급 (12/18): 불멸 +30 무기 → 한계 돌파 카드 아래 운명 승급 카드 → 승급 → 무지개 등급 · 재료 사라짐', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 400000000, stones: 30000, inv: { fist: 1, pv_ring: 1, pv_bag: 1 }, enh: { pv_ring: 30 }, eq: { weapon: 'pv_ring' } });
  await enterZone(page, 0);
  await page.evaluate(() => openMenu('equip'));
  await expect(page.locator('[data-m="enhSel"][data-v="h:weapon"]')).toHaveClass(/on/);
  const card = page.locator('.fatec');
  await expect(card).toContainText('운명 승급');
  await expect(card).toContainText('평생 서약 클러치');
  await card.scrollIntoViewIfNeeded(); await page.screenshot({ path: 'test-results/shots/fate-card.png' });
  const atk0 = await page.evaluate(() => G.st.atk);
  await page.click('.fatebtn');
  await expect(page.locator('#confirm')).toBeVisible();
  await page.click('#cfYes');
  await expect(page.locator('.fatec.done')).toBeVisible();
  expect(await page.evaluate(() => [G.pd.fate.pv_ring, !!G.pd.inv.pv_bag, G.pd.stones < 11000, G.pd.gold < 100100000, loadGame().fate.pv_ring])).toEqual([1, false, true, true, 1]); // 업적 강화석·골드가 사이에 조금 들어올 수 있음
  expect(await page.evaluate(() => G.st.atk)).toBeGreaterThan(atk0 * 1.05);
  await expect(page.locator('.eqpick .eqp.on b.r7')).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/fate-done.png' });
  // 가방 격자에서도 운명 · 판매 버튼 없음
  await page.click('[data-m="invsel"][data-v="pv_ring"]');
  await expect(page.locator('.invc.r7')).toHaveCount(1);
});
