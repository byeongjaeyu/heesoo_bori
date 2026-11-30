import { test, expect, withSave, URL_MAIN, URL_PROD, URL_PROD_ONETOUCH } from './fixtures.mjs';

// 배포본(dist)은 함수 하나로 감싸서 콘솔에서 G·pd 같은 이름이 안 보임 (11/30). 다른 e2e 는 이름이 전역에 있는 dist-test 로 돎
test('배포본: 콘솔에 게임 이름이 없고, 인라인 핸들러만 window 에 있고, 로비·메뉴가 열림', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 30, cleared: 2 }); // 세이브는 전역이 있는 판에서 심고 (file:// 은 localStorage 공유)
  await page.goto(URL_PROD);
  await page.waitForTimeout(800);
  const g = await page.evaluate(() => ({ G: typeof window.G, pd: typeof window.newPD, save: typeof window.saveGame, glob: (() => { try { return typeof eval('G'); } catch { return 'none'; } })(),
    h: ['rankJoin', 'seasonModalClose', 'msClaim', 'shareOpen', 'seasonRewardsOpen', 'guideSkip', 'buddyClose'].map(n => typeof window[n]) }));
  expect(g).toEqual({ G: 'undefined', pd: 'undefined', save: 'undefined', glob: 'none', h: Array(7).fill('function') });
  await expect(page.locator('#title')).toBeVisible();
  await page.click('#tnav [data-nav="play"]');
  await expect(page.locator('#tsheet')).toBeVisible();
  await page.click('#tsheet .tsh-bg', { position: { x: 20, y: 20 } });
  await page.click('#tBag');
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#menu')).toContainText('Lv');
});

test('배포본 원터치판도 오류 없이 열림', async ({ page }) => {
  await page.goto(URL_PROD_ONETOUCH);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => typeof window.G)).toBe('undefined');
});
