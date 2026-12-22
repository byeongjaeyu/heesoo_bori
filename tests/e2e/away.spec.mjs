import { test, expect, withSave, enterZone, URL_MAIN } from './fixtures.mjs';

const hide = (page, h) => page.evaluate(v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: v ? 'hidden' : 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);

test('화면 꺼진 동안 자동사냥: 꺼질 때 메뉴로 멈추지 않고, 돌아오면 그동안 몫(처치 속도 기준)을 받음', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 20, gold: 1000, stones: 10 });
  await enterZone(page, 1);
  await page.evaluate(() => { autoToggle(); G.autoSnap = [[0, 0], [20, 10], [40, 20], [60, 30]]; G.autoClock = 60; G.autoSnapT = 60; }); // 1분에 30마리 = 시간당 1,800
  await hide(page, true);
  const st = await page.evaluate(() => ({ away: !!G.away, kph: G.away && G.away.kph, state: G.state, saved: loadGame().autoAway }));
  expect(st.away).toBe(true); expect(st.kph).toBe(1800); expect(st.state).toBe('play'); expect(st.saved.kph).toBe(1800);
  const b = await page.evaluate(() => { G.away.t -= 3600e3; return [G.pd.gold, G.pd.stones, G.pd.stats.kills]; }); // 1시간 지난 셈
  await hide(page, false);
  const a = await page.evaluate(() => [G.pd.gold, G.pd.stones, G.pd.stats.kills, !!G.away, !!loadGame().autoAway, Date.now() - G.pd.idleT]);
  expect(a[2] - b[2]).toBeGreaterThanOrEqual(1790); expect(a[2] - b[2]).toBeLessThanOrEqual(1800);
  expect(a[0]).toBeGreaterThan(b[0]); expect(a[1] - b[1]).toBeGreaterThanOrEqual(89); expect(a[1] - b[1]).toBeLessThanOrEqual(90);
  expect(a[3]).toBe(false); expect(a[4]).toBe(false); expect(a[5]).toBeLessThan(5000);
  await expect(page.locator('#toasts .toast', { hasText: '화면 꺼진' })).toHaveCount(1);
  // 자동사냥이 아니면 예전처럼 메뉴로 멈춤
  await page.evaluate(() => autoOff()); await hide(page, true);
  expect(await page.evaluate(() => [G.state, !!G.away])).toEqual(['menu', false]);
  await hide(page, false);
});

test('화면 꺼진 채 앱이 닫혔으면 다음에 로비에서 그동안 몫을 받음 (방치 보상과 겹치지 않게)', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 20, gold: 1000, autoAway: { t: Date.now() - 2 * 3600e3, kph: 1200, z: 0 } });
  await expect(page.locator('#seasonModal')).toBeVisible({ timeout: 4000 });
  await expect(page.locator('#seasonModalBody')).toContainText('자리 비운 동안 자동사냥');
  const pd = await page.evaluate(() => { const p = loadGame(); return [p.stats.kills, p.gold, !!p.autoAway, Date.now() - p.idleT]; });
  expect(pd[0]).toBeGreaterThanOrEqual(2390); expect(pd[1]).toBeGreaterThan(1000); expect(pd[2]).toBe(false); expect(pd[3]).toBeLessThan(10000);
});

test('자동 부활: 자동사냥 중 쓰러지면 3초 뒤 저절로 일어나고, 10분 안에 5번이면 자동사냥을 멈춤', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 20, gold: 10000, cleared: 1 });
  await enterZone(page, 1);
  await page.evaluate(() => { autoToggle(); G.husUsed = true; G.P.hp = 0; playerDie(); });
  await expect(page.locator('#death')).toBeVisible();
  await expect(page.locator('#reviveBtn')).toContainText('자동');
  await page.waitForFunction(() => G.state === 'play' && document.querySelector('#death').hidden, null, { timeout: 6000 });
  expect(await page.evaluate(() => [G.auto, G.P.hp > 0])).toEqual([true, true]);
  // 수동이면 자동 부활 없음
  await page.evaluate(() => { autoOff(); G.P.hp = 0; playerDie(); });
  await expect(page.locator('#death')).toBeVisible(); await expect(page.locator('#reviveBtn')).not.toContainText('자동');
  await page.waitForTimeout(3600); expect(await page.evaluate(() => G.state)).toBe('dead');
  await page.click('#reviveBtn');
  // 10분 안에 5번 → 자동사냥 멈춤
  await page.evaluate(() => { autoToggle(); G.autoDeaths = [Date.now(), Date.now(), Date.now(), Date.now()]; G.P.hp = 0; playerDie(); });
  expect(await page.evaluate(() => G.auto)).toBe(false);
  await expect(page.locator('#reviveBtn')).not.toContainText('자동');
  // 처음 1장을 깨는 중이면 안 멈춤 (12/22 — 오기가 쌓여서 결국 넘어감)
  await page.evaluate(() => { G.pd.cleared = 0; document.querySelector('#death').hidden = true; respawn(); autoToggle(); G.autoDeaths = [Date.now(), Date.now(), Date.now(), Date.now()]; G.P.hp = 0; playerDie(); });
  expect(await page.evaluate(() => [G.auto, gritN(G.pd)])).toEqual([true, 1]);
});

test('메뉴를 열어도 자동사냥이면 뒤에서 계속 사냥 (출구로는 안 감), 수동이면 예전처럼 멈춤', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 20 });
  await enterZone(page, 1);
  await page.evaluate(() => { autoToggle(); openMenu('equip'); });
  const t0 = await page.evaluate(() => [G.pd.stats.time, G.state]);
  await page.waitForTimeout(800);
  const t1 = await page.evaluate(() => [G.pd.stats.time, G.state, document.querySelector('#menu').hidden]);
  expect(t1[0]).toBeGreaterThan(t0[0] + 0.4); expect(t1[1]).toBe('menu'); expect(t1[2]).toBe(false);
  // 출구가 열려도 메뉴 보는 동안엔 다음 스테이지로 안 넘어감
  const z = await page.evaluate(() => { G.exitOpen = true; return G.zone; }); await page.waitForTimeout(600);
  expect(await page.evaluate(() => [G.zone, G.state])).toEqual([z, 'menu']);
  // 수동이면 멈춤
  await page.evaluate(() => { closeMenu(); autoOff(); openMenu('equip'); });
  const m0 = await page.evaluate(() => G.pd.stats.time); await page.waitForTimeout(500);
  expect(await page.evaluate(() => G.pd.stats.time)).toBe(m0);
});

test('자동사냥은 벽·구석에 몰리지 않고 가운데 쪽으로 돌아옴', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 30, gold: 1000 });
  await enterZone(page, 1);
  const r = await page.evaluate(() => {
    const W = G.world, P = G.P; G.enemies.length = 0; G.drops.length = 0; G.auto = true; G.autoManT = 0;
    // ① 할 게 없을 때 아래 구석에 있으면 가운데 쪽으로
    P.x = 40; P.y = W.H - 40; autoTick(0.016); const idle = G.autoMove.slice();
    // ② 위험 원이 벽 쪽으로 밀어도 벽으로 안 감
    P.x = W.W / 2; P.y = W.H - 36; G.fx.push({ k: 'circle', x: P.x, y: P.y - 10, r: 40, t: 0, dur: 9 }); autoTick(0.016); const dz = G.autoMove.slice(); G.fx.length = 0;
    // ③ 자동사냥 3분(시뮬레이션) 동안 맵 아래 15%에 머문 시간
    P.x = W.W / 2; P.y = W.H - 80; G.st.hp = P.hp = 1e9; let low = 0, n = 0;
    for (let i = 0; i < 180 * 30; i++) { update(1 / 30); if (G.state !== 'play') break; n++; if (P.y > W.H - (W.H - 34) * 0.15) low++; }
    return { idle, dz, low: low / Math.max(1, n), n };
  });
  expect(r.idle[0]).toBeGreaterThan(0); expect(r.idle[1]).toBeLessThan(0);
  expect(r.dz[1]).toBeLessThanOrEqual(0.1);
  expect(r.n).toBeGreaterThan(1000);
  console.log('아래쪽 비율', r.low.toFixed(2), r.n);
  expect(r.low).toBeLessThan(0.35);
});
