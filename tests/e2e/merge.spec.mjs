import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

test('같은 장비 합치기: 낀 장비 카드 아래 「합치기」 → 확인 → 강화 높은 하나만 남고 골드 환급 (12/7 게시판 7번)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 0 });
  await page.evaluate(() => { const pd = loadGame(); const a = addItem(pd, 'starstick', 4), b = addItem(pd, 'starstick', 18); pd.eq.weapon = a; localStorage.setItem(SAVEKEY, JSON.stringify(pd)); showTitle(); });
  await page.evaluate(() => lobbyMenu('equip'));
  const bar = page.locator('.eqdet .mergebar'); await expect(bar).toBeVisible(); await expect(bar).toContainText('1개 더');
  await page.screenshot({ path: 'test-results/merge.png' });
  await bar.locator('[data-m="merge"]').click(); await expect(page.locator('#confirmT')).toContainText('+18');
  await page.click('#cfYes');
  const r = await page.evaluate(() => { const pd = G.pd; return { keys: keysOf(pd, 'starstick').length, eq: pd.enh[pd.eq.weapon], gold: pd.gold, saved: loadGame().gold }; });
  expect(r.keys).toBe(1); expect(r.eq).toBe(18); expect(r.gold).toBeGreaterThan(0); expect(r.saved).toBe(r.gold);
  await expect(page.locator('.eqdet .mergebar')).toHaveCount(0);
});
