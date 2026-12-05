import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

test('도움말: 「처음부터 다시 하기」는 접힌 위험 구역 안 + 두 번 확인 (두 번째에 취소하면 세이브 그대로)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 33, gold: 12345 });
  await page.evaluate(() => lobbyMenu('info'));
  const row = page.locator('.info .row [data-m="restart"]'); await expect(row).toHaveCount(0); // 타이틀로·소리 줄에서 빠짐
  const btn = page.locator('.info details.danger [data-m="restart"]'); await expect(btn).toBeHidden();
  await page.click('.info details.danger summary'); await expect(btn).toBeVisible();
  await btn.click(); await expect(page.locator('#confirm')).toBeVisible(); await expect(page.locator('#confirmT')).toContainText('장 진행');
  await page.click('#cfYes'); await expect(page.locator('#confirmT')).toContainText('마지막 확인'); await expect(page.locator('#confirm')).toBeVisible();
  await page.click('#cfNo'); await expect(page.locator('#confirm')).toBeHidden();
  expect(await page.evaluate(() => loadGame().lv)).toBe(33);
});
