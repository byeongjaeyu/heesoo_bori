import { test, expect, withSave, URL_MAIN } from './fixtures.mjs';

// 보스 던전 필살 패턴 (12/21, play/dbult.js): 4번 던전부터 — 심판 99% · 반쪽 강타 50% · 회전 레이저 · 입장 창 안내
const enter = async (page, id) => {
  await page.evaluate(i => { startDboss(i); }, id);
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.spawnT = 0; G.boss.stun = 9999; G.P.inv = 0; G.P.hp = G.st.hp; for (const o of G.enemies) if (o !== G.boss) o.dead = true; });
};
const full = page => page.evaluate(() => { G.P.hp = G.st.hp; G.P.inv = 0; G.projs = []; });

test('필살기: 심판(안전지대 안이면 무사 · 밖이면 99%) · 반쪽 강타 50% · 회전 레이저 · 1~3번 던전엔 없음', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 1 }, ch3: { zone: 8, cleared: 1 }, ch4: { zone: 12, cleared: 1 }, ch5: { zone: 16, cleared: 1 }, ch6: { zone: 20, cleared: 1 }, ch7: { zone: 25, cleared: 1 } });
  // 입장 창 안내
  await page.evaluate(() => { G.pd = loadGame(); dbossInfo('robo'); });
  await expect(page.locator('#dbossBody .dbult')).toContainText('4단계');
  await expect(page.locator('#dbossBody .dbult')).toContainText('99%');
  await page.screenshot({ path: 'test-results/shots/dbult-info.png' });
  await page.evaluate(() => dbossInfo('ball'));
  await expect(page.locator('#dbossBody .dbult')).toHaveCount(0);
  await page.evaluate(() => { document.querySelector('#dboss').hidden = true; });

  await enter(page, 'robo');
  // 심판 — 안전지대 안 (4단계는 1개)
  await full(page);
  await page.evaluate(() => dbultStart('judge'));
  const holes = await page.evaluate(() => G.dboss.ult.cur.holes);
  expect(holes.length).toBe(1);
  await page.evaluate(h => { G.P.x = h.x; G.P.y = h.y; }, holes[0]);
  await page.waitForTimeout(800); await page.screenshot({ path: 'test-results/shots/dbult-judge.png' });
  await page.waitForFunction(() => !G.dboss.ult.cur, null, { timeout: 5000 });
  expect(await page.evaluate(() => G.P.hp / G.st.hp)).toBe(1);
  // 심판 — 밖이면 99%
  await full(page);
  await page.evaluate(() => dbultStart('judge'));
  await page.evaluate(() => { const h = G.dboss.ult.cur.holes[0]; G.P.x = h.x > G.world.W / 2 ? 60 : G.world.W - 60; G.P.y = h.y; });
  await page.waitForFunction(() => !G.dboss.ult.cur, null, { timeout: 5000 });
  const r1 = await page.evaluate(() => [G.P.hp / G.st.hp, G.state]);
  expect(r1[0]).toBeGreaterThan(0); expect(r1[0]).toBeLessThan(0.02); expect(r1[1]).toBe('play');
  // 반쪽 강타 — 첫 번째 반에 서 있으면 50% (두 번째 반은 반대쪽)
  await full(page);
  await page.evaluate(() => dbultStart('half'));
  await page.evaluate(() => { const R = G.dboss.ult.cur.rects[0]; G.P.x = R.x + R.w / 2; G.P.y = R.y + R.h / 2; });
  await page.waitForTimeout(300); await page.screenshot({ path: 'test-results/shots/dbult-half.png' });
  await page.waitForFunction(() => !G.dboss.ult.cur, null, { timeout: 5000 });
  const r2 = await page.evaluate(() => G.P.hp / G.st.hp);
  expect(r2).toBeGreaterThan(0.45); expect(r2).toBeLessThan(0.55);
  // 회전 레이저 — 보스 옆에 서 있으면 한 바퀴 안에 맞음
  await full(page);
  await page.evaluate(() => { G.P.x = G.boss.x + 90; G.P.y = G.boss.y - 10; dbultStart('laser'); });
  await page.waitForTimeout(2200); await page.screenshot({ path: 'test-results/shots/dbult-laser.png' });
  await page.waitForFunction(() => { G.P.x = G.boss.x + 90; G.P.y = G.boss.y - 10; return G.P.hp < G.st.hp; }, null, { timeout: 8000, polling: 50 });
  const r3 = await page.evaluate(() => { const h = G.P.hp / G.st.hp; G.P.hp = G.st.hp; G.P.x = G.boss.x; G.P.y = G.boss.y - 10 + 4; return h; }); // 맞음 → 보스 품으로
  expect(r3).toBeGreaterThan(0.45); expect(r3).toBeLessThan(0.55);
  await page.waitForFunction(() => !G.dboss.ult.cur, null, { timeout: 8000 });
  expect(await page.evaluate(() => G.P.hp / G.st.hp)).toBe(1); // 보스 바로 옆은 안전
  // 3번 던전엔 필살기 없음
  await page.evaluate(() => { G.dboss.over = true; });
  await enter(page, 'ball');
  await page.evaluate(() => { G.dboss.ult = { el: 999, next: 0, cur: null, half50: true, enr: true }; });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => G.dboss.ult.cur)).toBe(null);
});
