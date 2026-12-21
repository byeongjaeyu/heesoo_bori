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
  await page.evaluate(() => { G.pd.ref.starstick.lines = [{ k: 'atkP', v: 15, g: 3, x: 1 }, { k: 'crit', v: 1.5, g: 0, x: 1 }, { k: 'critD', v: 6, g: 0, x: 1 }]; renderMenu(); });
  const n1 = await page.evaluate(() => G.pd.ref.starstick.n);
  await page.click('.refauto [data-m="refAuto"]');
  expect(await page.evaluate(() => G.pd.ref.starstick.n)).toBe(n1);
  await expect(page.locator('#toasts')).toContainText('이미 목표');
  // 잠그면 나머지 줄만 굴림 · 골드가 모자라면 멈춤 (잠금 1줄 = 300만G)
  await page.click('[data-m="refLock"][data-v="starstick:0"]');
  await page.evaluate(() => { G.pd.gold = 3000000 * 3 + 5; renderMenu(); });
  await page.locator('.refauto [data-m="refAimG"][data-v="3"]').click();
  await page.locator('.refauto [data-m="refAimK"][data-v="bossP"]').click();
  await page.click('.refauto [data-m="refAuto"]');
  const s = await page.evaluate(() => ({ n: G.pd.ref.starstick.n, gold: G.pd.gold, first: G.pd.ref.starstick.lines[0] }));
  expect(s.first).toMatchObject({ k: 'atkP', v: 15, lk: 1 });
  expect(s.n - n1).toBeLessThanOrEqual(3); expect(s.gold).toBeGreaterThanOrEqual(5);
});

test('재련 부위별 옵션 (12/22): 붙는 옵션·부위 표가 보임 · 예전 옵션은 표시하고 다시 굴리기 전에 물어봄 · 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 2000000000, stones: 0, inv: { aurorabag: 1, starstick: 1 }, eq: { weapon: 'starstick', bag: 'aurorabag' }, ref: { aurorabag: { n: 3, lines: [{ k: 'atkP', v: 14.4, g: 3, x: 1, lk: 1 }, { k: 'atkP', v: 16.3, g: 3, x: 1 }, { k: 'goldP', v: 8, g: 0, x: 1 }] } } });
  await enterZone(page, 0);
  await page.evaluate(() => { G.pd.ach = Object.fromEntries(ACH.map(a => [a.id, 1])); openMenu('equip'); });
  await page.click('[data-m="enhMode"][data-v="h:ref"]');
  await expect(page.locator('.refpool')).toContainText('무기에 붙는 옵션'); await expect(page.locator('.refpool i')).toHaveText(['공격력', '치명타 확률', '치명타 피해', '보스 피해']);
  await page.locator('.eqpick .eqp', { hasText: '가방' }).first().click();
  await expect(page.locator('.refpool i')).toHaveText(['골드 획득', '이동 속도', '방어력', '최대 HP']);
  await expect(page.locator('.refl .old')).toHaveCount(2); await expect(page.locator('.refold')).toBeVisible();
  await expect(page.locator('.refauto [data-m="refAimK"]')).toHaveCount(5); await expect(page.locator('.refauto [data-m="refAimK"][data-v="atkP"]')).toHaveCount(0);
  await page.locator('.refpool').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'test-results/refpool.png' });
  // 열린 예전 전설↑ 옵션이 있으면 물어봄 → 아니요면 그대로, 예면 굴림(잠근 줄은 남음)
  await page.locator('.refc > [data-m="refine"]').click(); await expect(page.locator('#confirm')).toBeVisible(); await page.click('#cfNo');
  expect(await page.evaluate(() => G.pd.ref.aurorabag.n)).toBe(3);
  await page.locator('.refc > [data-m="refine"]').click(); await page.click('#cfYes');
  const r = await page.evaluate(() => ({ n: G.pd.ref.aurorabag.n, ks: G.pd.ref.aurorabag.lines.map(l => l.k), pool: REF_POOL.bag })); expect(r.n).toBe(4); expect(r.ks[0]).toBe('atkP'); expect(r.ks.slice(1).every(k => r.pool.includes(k))).toBe(true);
  // 한 번 굴린 뒤엔 안 물어봄
  await page.locator('.refc > [data-m="refine"]').click(); await expect(page.locator('#confirm')).toBeHidden(); expect(await page.evaluate(() => G.pd.ref.aurorabag.n)).toBe(5);
  await page.locator('.refmap summary').click(); await expect(page.locator('.refmap p')).toHaveCount(9); await expect(page.locator('.refmap i.on')).toHaveCount(4);
  const m = await page.evaluate(() => { const c = document.querySelector('.eqdet').getBoundingClientRect(), d = document.querySelector('.refmap').getBoundingClientRect(), a = document.querySelector('.refauto').getBoundingClientRect(), i = [...document.querySelectorAll('.refmap i')].every(e => e.getBoundingClientRect().right <= d.right - 6); return [d.top - a.bottom, d.left - c.left, c.right - d.right, c.bottom - d.bottom, i]; });
  expect(m[0]).toBeGreaterThanOrEqual(8); expect(m[1]).toBeGreaterThanOrEqual(10); expect(m[2]).toBeGreaterThanOrEqual(10); expect(m[3]).toBeGreaterThanOrEqual(8); expect(m[4]).toBe(true);
  await page.locator('.refmap').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'test-results/refmap.png' });
});
