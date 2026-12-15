import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

test('자동 재련: 목표(옵션·등급)가 나올 때까지 한 번에 · 이미 목표면 안 굴림 · 골드 모자라면 멈춤 (12/15)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 2000000000, stones: 0, inv: { starstick: 1 }, eq: { weapon: 'starstick' } });
  await enterZone(page, 0);
  await page.evaluate(() => { G.pd.ach = Object.fromEntries(ACH.map(a => [a.id, 1])); openMenu('equip'); });
  await page.click('[data-m="enhMode"][data-v="h:ref"]');
  const box = page.locator('.refauto');
  await expect(box).toBeVisible();
  // 공격 · 전설↑ · 200번
  await box.locator('[data-m="refAimK"][data-v="atkP"]').click();
  await box.locator('[data-m="refAimG"][data-v="2"]').click();
  await expect(page.locator('.refauto [data-m="refAimK"].on')).toHaveAttribute('data-v', 'atkP');
  expect(await page.evaluate(() => loadGame().refAim)).toEqual({ k: 'atkP', g: 2, n: 200 });
  await page.screenshot({ path: 'test-results/refauto.png' });
  const g0 = await page.evaluate(() => G.pd.gold);
  await page.click('.refauto [data-m="refAuto"]');
  const r = await page.evaluate(() => { const lines = G.pd.ref.starstick.lines; return { n: G.pd.ref.starstick.n, hit: lines.some(l => l.k === 'atkP' && l.g >= 2), gold: G.pd.gold, saved: loadGame().gold }; });
  expect(r.n).toBeGreaterThan(0); expect(r.n).toBeLessThanOrEqual(200);
  expect(r.gold).toBe(g0 - r.n * 1500000); expect(r.saved).toBe(r.gold);
  if (r.n < 200) expect(r.hit).toBe(true);
  // 이미 목표가 잠기지 않은 줄에 있으면 안 굴림
  await page.evaluate(() => { G.pd.ref.starstick.lines = [{ k: 'atkP', v: 15, g: 3, x: 1 }, { k: 'defP', v: 3, g: 0, x: 1 }, { k: 'hpP', v: 4, g: 0, x: 1 }]; renderMenu(); });
  const n1 = await page.evaluate(() => G.pd.ref.starstick.n);
  await page.click('.refauto [data-m="refAuto"]');
  expect(await page.evaluate(() => G.pd.ref.starstick.n)).toBe(n1);
  await expect(page.locator('#toasts')).toContainText('이미 목표');
  // 잠그면 나머지 줄만 굴림 · 골드가 모자라면 멈춤 (잠금 1줄 = 300만G)
  await page.click('[data-m="refLock"][data-v="starstick:0"]');
  await page.evaluate(() => { G.pd.gold = 3000000 * 3 + 5; renderMenu(); });
  await page.locator('.refauto [data-m="refAimG"][data-v="3"]').click();
  await page.locator('.refauto [data-m="refAimK"][data-v="goldP"]').click();
  await page.click('.refauto [data-m="refAuto"]');
  const s = await page.evaluate(() => ({ n: G.pd.ref.starstick.n, gold: G.pd.gold, first: G.pd.ref.starstick.lines[0] }));
  expect(s.first).toMatchObject({ k: 'atkP', v: 15, lk: 1 });
  expect(s.n - n1).toBeLessThanOrEqual(3); expect(s.gold).toBeGreaterThanOrEqual(5);
});
