import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, chap: 6, ch2: { zone: 4, cleared: 1, intro: 1 }, ch3: { zone: 8, cleared: 1, intro: 1 }, ch4: { zone: 12, cleared: 1, intro: 1 }, ch5: { zone: 16, cleared: 1, intro: 1, sword: 1 } };

test('6장 신혼여행: 로비 장 버튼 6개(3×2) → 프롤로그(공항) → STAGE 21 보리와 함께 → 스테이지 입장 이야기 → 로마가 마지막', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE);
  await expect(page.locator('.tchap.c6 .tch')).toHaveCount(6);
  const rows = await page.$$eval('.tchap.c6 .tch', els => new Set(els.map(e => Math.round(e.getBoundingClientRect().top))).size);
  expect(rows).toBe(2);
  await page.click('#tCont');
  await page.waitForFunction(() => G.state === 'cut');
  await page.click('#skip');
  await page.waitForFunction(() => G.state === 'play' && G.zone === 20);
  expect(await page.evaluate(() => [!!G.bori, G.world.theme, G.pd.ch6.intro])).toEqual([true, 'airport', 1]);
  // 다음 스테이지(런던)에 처음 들어가면 비행기·런던 이야기
  await page.evaluate(() => startZone(21));
  await page.waitForFunction(() => G.state === 'cut');
  await page.click('#skip');
  await page.waitForFunction(() => G.state === 'play' && G.zone === 21);
  expect(await page.evaluate(() => [G.world.rain, G.pd.ch6.seen[21], isChLast(24), isChLast(23)])).toEqual([true, 1, true, false]);
});
