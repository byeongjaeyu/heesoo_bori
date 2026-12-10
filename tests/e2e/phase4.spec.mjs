import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

const SAVE = {
  lv: 55, gold: 15000000, stones: 3000, cleared: 3, boriJoined: true, job: 'cheer',
  pack: { seen: 1, got: 1 }, pack2: { seen: 1, got: 1 },
  inv: { fist: 1, lightstick: 1, hm_selfie: 1, hm_beret: 1, hm_trench: 1, hm_loafer: 1, hm_carrier: 1 },
  eq: { weapon: 'hm_selfie', hat: 'hm_beret', armor: 'hm_trench', shoes: 'hm_loafer', bag: 'hm_carrier' },
  enh: { lightstick: 16, hm_selfie: 0 },
  pity: { hm_selfie: 100 }
};

test('Phase 4: 시즌 2 감사 선물 · T1~T6 계층 배지 · 장인의 기운 100% 확정 강화 · 강화 계승', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE);

  // 1. 로비 시즌 2 감사 선물 수령
  await expect(page.locator('#tS2Gift')).toBeVisible();
  const stonesBefore = await page.evaluate(() => loadGame().stones || 0);
  await page.locator('#tS2Gift').click();
  await expect(page.locator('#pack')).toBeVisible();
  await page.locator('#packGo').click();
  await page.locator('#packX').click();
  await expect(page.locator('#tS2Gift')).toBeHidden();
  const afterGift = await page.evaluate(() => {
    const s = loadGame();
    return { stones: s.stones, s2Gift: !!s.s2Gift, title: !!(s.ach && s.ach.s2pioneer), eel: (s.foods && s.foods.eel) || 0 };
  });
  expect(afterGift.stones).toBe(stonesBefore + 2000);
  expect(afterGift.s2Gift).toBe(true);
  expect(afterGift.title).toBe(true);
  expect(afterGift.eel).toBeGreaterThanOrEqual(5);

  // 2. 장비 탭 진입 → T6 배지 + 장인의 기운 100% 확정 바 + 강화 계승 카드 확인
  await enterZone(page, 1);
  await page.evaluate(() => openMenu('equip'));
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('.gtier.t6').first()).toContainText('T6');
  await expect(page.locator('.pitybar.full')).toBeVisible();
  await expect(page.locator('.trbox')).toBeVisible();
  await expect(page.locator('[data-m="transfer"]').first()).toBeVisible();

  // 3. 장인의 기운 100% 상태에서 Math.random=0.9999 강제해도 확정 성공(+0 → +1) & pity 0 초기화
  await page.evaluate(() => { Math.random = () => 0.9999; });
  await page.locator('[data-m="enhance"]').click();
  const afterPity = await page.evaluate(() => ({ enh: G.pd.enh.hm_selfie, pity: (G.pd.pity || {}).hm_selfie || 0 }));
  expect(afterPity.enh).toBe(1);
  expect(afterPity.pity).toBe(0);

  // 4. 강화 계승 실행 (lightstick +16 → hm_selfie +13)
  await page.locator('[data-m="transfer"]').first().click();
  await expect(page.locator('#confirm')).toBeVisible();
  await page.locator('#cfYes').click();
  const afterTransfer = await page.evaluate(() => ({ to: G.pd.enh.hm_selfie, from: G.pd.enh.lightstick }));
  expect(afterTransfer.to).toBe(13);
  expect(afterTransfer.from).toBe(0);
});
