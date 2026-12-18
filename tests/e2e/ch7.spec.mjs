import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, chap: 7, ch2: { zone: 4, cleared: 1, intro: 1 }, ch3: { zone: 8, cleared: 1, intro: 1 }, ch4: { zone: 12, cleared: 1, intro: 1 }, ch5: { zone: 16, cleared: 1, intro: 1, sword: 1 }, ch6: { zone: 20, cleared: 1, intro: 1 } };

test('7장 신혼집 대소동: 드롭다운에 7장 → 프롤로그(부엌·마트) → STAGE 26 보리와 함께 → 스테이지 입장 이야기 → 낚시 대회장이 마지막', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, SAVE);
  await expect(page.locator('#tChSel')).toContainText('7장');
  await page.click('#tChSel'); await expect(page.locator('#tChList .tch')).toHaveCount(7); await page.mouse.click(10, 10);
  await page.click('#tCont');
  await page.waitForFunction(() => G.state === 'cut');
  await page.waitForTimeout(1500); await page.screenshot({ path: 'test-results/shots/ch7-prologue.png' });
  await page.click('#skip');
  await page.waitForFunction(() => G.state === 'play' && G.zone === 25);
  expect(await page.evaluate(() => [!!G.bori, G.world.theme, G.pd.ch7.intro])).toEqual([true, 'mart', 1]);
  await page.waitForTimeout(800); await page.screenshot({ path: 'test-results/shots/ch7-mart.png' });
  for (const [z, th] of [[26, 'home'], [27, 'kitchen'], [28, 'contest']]) {
    await page.evaluate(z => startZone(z), z);
    await page.waitForFunction(() => G.state === 'cut');
    await page.click('#skip');
    await page.waitForFunction(z => G.state === 'play' && G.zone === z, z);
    expect(await page.evaluate(() => [G.world.theme, G.pd.ch7.seen[G.zone]])).toEqual([th, 1]);
    await page.waitForTimeout(600); await page.screenshot({ path: `test-results/shots/ch7-${th}.png` });
  }
  expect(await page.evaluate(() => [isChLast(28), isChLast(27)])).toEqual([true, false]);
  // 보스 넷 모두 소환되고 패턴이 돎
  const ok = await page.evaluate(() => { const r = []; for (const b of ['checkout', 'rodpile', 'freezer', 'trophy7']) { const e = spawnEnemy(b, G.P.x, G.P.y - 80); e.spawnT = 0; G.P.inv = 99; for (let i = 0; i < 300; i++) updateEnemy(e, 1 / 30); r.push(e.cyc > 0); e.hp = 0; e.dead = true; e.gone = true; } return r; });
  expect(ok).toEqual([true, true, true, true]);
});
