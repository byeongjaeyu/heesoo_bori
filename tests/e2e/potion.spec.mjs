import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

// 12/9 게시판 8·9번: 물약(음식) 먹는 기준 HP %·고르는 방식·급할 때(HP 25% 아래) 최고급·버리기
const FOODS0 = { persimmon: 5, gangjeong: 5, banhmi: 3 };
const setup = async (page, patch) => {
  await withSave(page, URL_MAIN, Object.assign({ lv: 30, cleared: 2, foods: Object.assign({}, FOODS0) }, patch));
  await enterZone(page, 1);
  await page.evaluate(() => { G.enemies = []; G.P.inv = 99; G.bori = null; autoToggle(); });
};
const eatenAt = async (page, hpR) => page.evaluate(async r => {
  const f0 = Object.assign({}, G.pd.foods); G.P.eatCd = 0; G.P.hp = Math.floor(G.st.hp * r);
  await new Promise(res => setTimeout(res, 400));
  return Object.keys(f0).filter(k => (G.pd.foods[k] || 0) < f0[k]);
}, hpR);

test('물약: 기본(HP 50%·아껴 먹기) — 45%면 일반 음식, 20%면 최고급부터', async ({ page }) => {
  await setup(page, {});
  expect(await eatenAt(page, 0.55)).toEqual([]);
  expect(await eatenAt(page, 0.45)).toEqual(['gangjeong']);
  expect(await eatenAt(page, 0.2)).toEqual(['banhmi']);
});

test('물약: 좋은 것부터 · HP 70% 기준 — 65%에서도 최고급(100%)부터', async ({ page }) => {
  await setup(page, { potMode: 'best', potHp: 70 });
  expect(await eatenAt(page, 0.65)).toEqual(['banhmi']);
});

test('물약: 음식 탭에서 기준·방식 바꾸기 · 팔기(배달앱 값의 80%, 확인 창)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 30, cleared: 2, foods: Object.assign({}, FOODS0) });
  await enterZone(page, 1);
  await page.evaluate(() => openMenu('food'));
  await page.click('[data-m="pothp"][data-v="60"]');
  await page.click('[data-m="potmode"][data-v="best"]');
  expect(await page.evaluate(() => [G.pd.potHp, G.pd.potMode])).toEqual([60, 'best']);
  await expect(page.locator('.potnote')).toContainText('가장 많이 차는');
  await page.screenshot({ path: 'test-results/shots/potion-tab.png' });
  const g0 = await page.evaluate(() => G.pd.gold);
  await page.click('[data-m="dropfood"][data-v="persimmon"]');
  await expect(page.locator('#confirm')).toBeVisible();
  await expect(page.locator('#confirmT')).toContainText('개당 24G');
  await page.click('#cfYes');
  expect(await page.evaluate(() => G.pd.foods.persimmon)).toBe(0);
  expect(await page.evaluate(() => G.pd.gold)).toBe(g0 + 120); // 홍시 30G × 80% × 5개
  expect(await page.evaluate(() => loadGame().potHp)).toBe(60);
});

test('음식: 배달앱 10개 사기 · 종류마다 999개까지 — 넘게 주우면 바로 판매 (12/15 게시판 10번)', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 30, cleared: 2, gold: 100000, foods: { persimmon: 995, drink: 999 } });
  await enterZone(page, 1);
  await page.evaluate(() => openMenu('shop'));
  const g0 = await page.evaluate(() => G.pd.gold);
  await page.click('[data-m="buy10"][data-v="persimmon"]');
  expect(await page.evaluate(() => G.pd.foods.persimmon)).toBe(999); // 4개만 (999개까지)
  expect(await page.evaluate(() => G.pd.gold)).toBe(g0 - 4 * 30);
  await page.click('[data-m="buy10"][data-v="persimmon"]');
  await expect(page.locator('#toasts')).toContainText('999개까지');
  // 999개인 음식을 주우면 판매가(80%)로 바로 팔림
  const r = await page.evaluate(() => { G.state = 'play'; const g = G.pd.gold, P = G.P; G.drops.push({ kind: 'food', id: 'drink', x: P.x, y: P.y, t: 0, life: 99, vy: 0, z: 0 }); for (let i = 0; i < 30; i++) update(1 / 30); return { n: G.pd.foods.drink, dg: G.pd.gold - g, sell: foodSellPrice('drink') }; });
  expect(r.n).toBe(999); expect(r.dg).toBe(r.sell);
});
