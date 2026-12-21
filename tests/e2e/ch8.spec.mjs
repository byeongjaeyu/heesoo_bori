import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

const C = z => ({ zone: z, cleared: 1, intro: 1 });
const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, chap: 8, ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25) };

test('8장 명절 대작전: 드롭다운에 8장 → 프롤로그(신혼집·휴게소) → STAGE 30 보리와 함께 → 스테이지 입장 이야기 → 마당 윷놀이판이 마지막', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, SAVE);
  await expect(page.locator('#tChSel')).toContainText('8장');
  await page.click('#tChSel'); await expect(page.locator('#tChList .tch')).toHaveCount(8); await page.mouse.click(10, 10);
  await page.click('#tCont');
  await page.waitForFunction(() => G.state === 'cut');
  await page.waitForTimeout(1500); await page.screenshot({ path: 'test-results/shots/ch8-prologue.png' });
  await page.click('#skip');
  await page.waitForFunction(() => G.state === 'play' && G.zone === 29);
  expect(await page.evaluate(() => [!!G.bori, G.world.theme, G.pd.ch8.intro])).toEqual([true, 'rest8', 1]);
  await page.waitForTimeout(800); await page.screenshot({ path: 'test-results/shots/ch8-rest8.png' });
  for (const [z, th] of [[30, 'jeon8'], [31, 'inlaw8'], [32, 'yut8']]) {
    await page.evaluate(z => startZone(z), z);
    await page.waitForFunction(() => G.state === 'cut');
    await page.click('#skip');
    await page.waitForFunction(z => G.state === 'play' && G.zone === z, z);
    expect(await page.evaluate(() => [G.world.theme, G.pd.ch8.seen[G.zone]])).toEqual([th, 1]);
    await page.waitForTimeout(600); await page.screenshot({ path: `test-results/shots/ch8-${th}.png` });
  }
  expect(await page.evaluate(() => [isChLast(32), isChLast(31)])).toEqual([true, false]);
  // 보스 넷 모두 소환되고 패턴이 돎
  const ok = await page.evaluate(() => { const r = []; for (const b of ['jamking', 'jeonking', 'fishduo', 'envking']) { const e = spawnEnemy(b, G.P.x, G.P.y - 80); e.spawnT = 0; e.hp = e.maxHp * 0.4; const seen = new Set(); for (let i = 0; i < 1500; i++) { G.P.inv = 99; G.P.hp = G.st.hp; updateEnemy(e, 1 / 30); seen.add(e.st); } r.push(seen.size >= 5 && isFinite(e.x) && isFinite(e.y)); e.hp = 0; e.dead = true; e.gone = true; } return r; });
  expect(ok).toEqual([true, true, true, true]);
  // 세뱃돈 봉투: 윷 결과만큼 예고 원, 윷·모면 한 번 더
  const y = await page.evaluate(() => { G.enemies = []; G.fx = []; const e = spawnEnemy('envking', G.P.x, G.P.y - 90); e.spawnT = 0; const R = Math.random; e.st = 'roam'; e.stT = 0; e.cyc = 5; Math.random = () => 0.99; updateEnemy(e, 1 / 60); Math.random = R; const n = e.yut, m = e.marks.length; G.P.inv = 99; Math.random = () => 0.1; for (let i = 0; i < 90 && !e.again; i++) updateEnemy(e, 1 / 60); Math.random = R; return [n, m, e.again, e.yut]; });
  expect(y).toEqual([5, 5, 1, 1]);
  expect(errs).toEqual([]);
});
