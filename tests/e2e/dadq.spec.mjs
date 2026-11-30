import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

// 11/30 엄마·아빠 NPC 를 맵에서 가림(net/plaza.js PLAZA_NPCS 주석) — 다시 보이면 skip 을 지울 것
test.skip('광장 희수 아빠: 낚시 심부름 → 상자(골드·장비), 하루 3번, 확률·신화/초월 회차 제한, 창 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 30, cleared: 0, stats: { kills: 500, boss: 3, ults: 0, deaths: 0, time: 0, eaten: 0 } });
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { __rows.push({ user_id: 'u-me', nickname: '나', snap: { lv: 30 }, power: 300, rating: 1000, wins: 0, losses: 0 }); PV.me = null; });
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await expect(page.locator('#dadTalk')).toBeHidden();
  await page.evaluate(() => { G.P.x = G.plaza.dad.x + 16; G.P.y = G.plaza.dad.y + 6; });
  await expect(page.locator('#dadTalk')).toBeVisible(); await expect(page.locator('#momTalk')).toBeHidden();
  await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/plaza-dad.png' });
  await page.click('#dadTalk');
  await expect(page.locator('#dadq')).toBeVisible();
  const gap = await page.evaluate(() => { const b = document.querySelector('#dadq .momqbox').getBoundingClientRect(), h = document.querySelector('#dadq h2').getBoundingClientRect(), s = document.querySelector('#dadq .mqsay').getBoundingClientRect(); return [s.top - h.bottom, s.left - b.left, b.right - s.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await expect(page.locator('#dadq [data-dq="get"]')).toBeDisabled();
  await expect(page.locator('#dadq .dqodds')).toContainText('초월 1');
  // 확률: 10만 번 굴리기 (1장 0회차 → 신화·초월 없음 / 2회차 이상 → 있음)
  const st = await page.evaluate(() => { const pd = G.pd, run = cl => { pd.cleared = cl; const c = { gold: 0, r: [0, 0, 0, 0, 0, 0], big: 0 }; for (let i = 0; i < 100000; i++) { const r = dadRoll(pd); if (r.kind === 'gold') { c.gold++; if (r.mul >= 5) c.big++; } else c.r[r.rar]++; } return c; }; const a = run(0), b = run(3); pd.cleared = 0; return { a, b }; });
  expect(st.a.gold / 1e5).toBeGreaterThan(0.58); expect(st.a.gold / 1e5).toBeLessThan(0.62);
  expect(st.a.r[4] + st.a.r[5]).toBe(0);
  expect(st.b.r[5] / 1e5).toBeGreaterThan(0.002); expect(st.b.r[5] / 1e5).toBeLessThan(0.006); // 장비 40% × 1% = 0.4%
  expect(st.b.r[4] / 1e5).toBeGreaterThan(0.012); expect(st.b.r[4] / 1e5).toBeLessThan(0.02);   // 40% × 4% = 1.6%
  // 심부름 3번 받기 (보스·몬스터·강화 어느 것이든 채워서)
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => { const s = G.pd.stats; s.kills += 300; s.boss = (s.boss || 0) + 3; s.enhTry = (s.enhTry || 0) + 6; dadRender(false); });
    await expect(page.locator('#dadq [data-dq="get"]')).toBeEnabled();
    const g0 = await page.evaluate(() => [G.pd.gold, Object.keys(G.pd.inv).length]);
    await page.click('#dadq [data-dq="get"]');
    await expect(page.locator('#dadq .dqbox')).toBeVisible();
    const g1 = await page.evaluate(() => [G.pd.gold, Object.keys(G.pd.inv).length, G.pd.dadq.last.kind]);
    if (g1[2] === 'gold') expect(g1[0]).toBeGreaterThan(g0[0]);
    if (i === 0) await page.screenshot({ path: 'test-results/shots/dadq-box.png' });
  }
  await expect(page.locator('#dadq .mqcard')).toContainText('3번 다 받았어요');
  expect(await page.evaluate(() => [G.pd.dadq.n, loadGame().dadq.n])).toEqual([3, 3]);
  // 다음 날이면 다시
  await page.evaluate(() => { G.pd.dadq.day = '2000-01-01'; dadRender(false); });
  await expect(page.locator('#dadq .mqcard')).toContainText('1 / 3');
  await page.click('#dadqX'); await page.click('#plazaExit');
  await expect(page.locator('#dadTalk')).toBeHidden();
});
