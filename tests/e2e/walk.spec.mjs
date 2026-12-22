import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

const pickAny = async (page, id) => { await page.waitForFunction(() => G.state === 'walkPick', null, { timeout: 8000 }); await page.waitForTimeout(560); await page.click(id ? `[data-wp="${id}"]` : '#walkPick [data-wp]:not([disabled]) >> nth=0'); };
const gaps = (page, panel, body) => page.evaluate(([p, b]) => { const P = document.querySelector(p).getBoundingClientRect(), h = document.querySelector(p + ' .mhead').getBoundingClientRect(), t = document.querySelector('#walkTabs .btn').getBoundingClientRect(), k = document.querySelector(b).children, f = k[0].getBoundingClientRect(), l = k[k.length - 1].getBoundingClientRect(); return [t.top - h.bottom, f.top - t.bottom, f.left - P.left, P.right - f.right, P.bottom - l.bottom]; }, [panel, body]);

test('보리 산책: 로비 → 첫 이야기 → 갈림길·간식 → 구간 → 도장 바로 저장 → 대장 → 결과, 하루 2번', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { dboss: { seen: { ev: 1 } }, /* 안 가 본 던전 점과 헷갈리지 않게 */ lv: 50, cleared: 2, boriJoined: true, foods: { persimmon: 5, popcorn: 5 } });
  await page.evaluate(MOCK_SB);
  await expect(page.locator('#tPlay .dot')).toHaveCount(1); // 오늘 산책이 남아 있으면 「도전」 탭에 점
  await tap(page, '#tWalk');
  await expect(page.locator('#walk')).toBeVisible(); await expect(page.locator('#walkBody')).toContainText('오늘 산책 2번 남음');
  const g = await gaps(page, '#walk .panel', '#walkBody'); expect(g[0]).toBeGreaterThanOrEqual(10); expect(g[1]).toBeGreaterThanOrEqual(8); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeGreaterThanOrEqual(10); expect(g[4]).toBeGreaterThanOrEqual(14);
  await page.screenshot({ path: 'test-results/shots/walk-lobby.png' });
  await page.click('[data-wk="go"]');
  await page.waitForFunction(() => G.state === 'dialog', null, { timeout: 5000 });
  expect(await page.evaluate(() => [walkLeft(G.pd), G.buddy, DLG.cur.text])).toEqual([1, null, '보리야, 산책 갈까?']);
  await page.evaluate(() => { while (DLG.cur) dlgTap(); });
  // 갈림길: 0.5초 안에는 안 눌림
  await page.waitForFunction(() => G.state === 'walkPick'); await page.click('[data-wp="market"]'); expect(await page.evaluate(() => G.walk.place)).toBe('park');
  await pickAny(page, 'market'); // 시장 = 간식 2개
  await page.waitForTimeout(560); await expect(page.locator('#walkPick [data-wp]')).toHaveCount(3);
  const pg = await page.evaluate(() => { const b = document.querySelector('#walkPickBox').getBoundingClientRect(), c = [...document.querySelectorAll('.wkcard')].map(x => x.getBoundingClientRect()); return [c[0].left - b.left, b.right - c[0].right, b.bottom - c[c.length - 1].bottom, c[1].top - c[0].bottom]; });
  expect(Math.min(pg[0], pg[1])).toBeGreaterThanOrEqual(10); expect(pg[2]).toBeGreaterThanOrEqual(14); expect(pg[3]).toBeGreaterThanOrEqual(8);
  await pickAny(page); await pickAny(page);
  await page.waitForFunction(() => G.state === 'play' && G.walk.phase === 'go', null, { timeout: 8000 });
  expect(await page.evaluate(() => [G.walk.snacks.length, G.world.theme, G.enemies.length > 2, G.enemies.every(e => e.pct > 0 && e.maxHp > 1), G.P.hp > 0])).toEqual([2, 'wkmkt', true, true, true]);
  await expect(page.locator('#zoneT')).toContainText('시장 골목'); await expect(page.locator('#walkHud .wksnacks span')).not.toHaveCount(0);
  // 가방 음식은 못 먹음 · 동료·음식 버튼 숨김
  expect(await page.evaluate(() => { G.P.hp = 10; quickFood('hp'); return [G.pd.foods.persimmon, G.P.hp < 60, pickQuickFood('hp', 999, true)]; })).toEqual([5, true, null]);
  await expect(page.locator('#bHP')).toBeHidden(); await expect(page.locator('#bBuddy')).toBeHidden();
  // 다 몰아내면 도장이 바로 저장되고 다음 갈림길 (방금 지나온 길은 못 고름) — 골드·드롭 없음
  const g0 = await page.evaluate(() => { G.P.inv = 99; const gold = G.pd.gold; G.walk.kills = G.walk.goal - 1; killEnemy(G.enemies.find(e => !e.dead)); return [gold, G.pd.gold, G.drops.length, G.walk.phase, loadGame().walk.st]; });
  expect(g0[0]).toBe(g0[1]); expect(g0.slice(2)).toEqual([0, 'clear', 1]);
  await page.waitForFunction(() => G.state === 'walkPick', null, { timeout: 8000 });
  await expect(page.locator('[data-wp="market"]')).toBeDisabled(); await expect(page.locator('#walkPickBox')).toContainText('2번째 갈림길');
  await pickAny(page, 'river'); await pickAny(page);
  await page.waitForFunction(() => G.state === 'play' && G.walk.phase === 'go', null, { timeout: 8000 });
  expect(await page.evaluate(() => [G.world.theme, G.P.y >= G.world.top, G.world.top])).toEqual(['wkriver', true, 168]);
  // 강변은 도장 +1 → 마지막 구간은 대장
  await page.evaluate(() => { G.P.inv = 99; G.walk.kills = G.walk.goal - 1; killEnemy(G.enemies.find(e => !e.dead)); });
  expect(await page.evaluate(() => G.walk.stamps)).toBe(3);
  await pickAny(page, 'park'); await pickAny(page);
  await page.waitForFunction(() => G.state === 'play' && G.walk.phase === 'go', null, { timeout: 8000 });
  await page.evaluate(() => { G.P.inv = 99; G.walk.seg = 4; G.walk.path = ['market', 'river', 'market', 'river']; G.walk.kills = G.walk.goal - 1; killEnemy(G.enemies.find(e => !e.dead)); });
  expect(await page.evaluate(() => [G.walk.phase, G.boss.m.name, G.boss.maxHp > 1000])).toEqual(['boss', '낙엽 산더미 대장', true]);
  await page.waitForTimeout(1500); await page.screenshot({ path: 'test-results/shots/walk-boss.png' });
  await page.evaluate(() => killEnemy(G.boss));
  await expect(page.locator('#walkRes')).toBeVisible({ timeout: 6000 }); await expect(page.locator('#walkResT')).toHaveText('산책 끝! 집에 가자~');
  const r = await page.evaluate(() => { const s = loadGame(), b = document.querySelector('#walkRes .dbox').getBoundingClientRect(), k = document.querySelector('#walkRes .tbtns').getBoundingClientRect(), t = document.querySelector('.wksay').getBoundingClientRect(); return { w: s.walk, stones: s.stones, side: k.left - b.left, bot: b.bottom - k.bottom, gap: k.top - t.bottom }; });
  expect([r.w.clr, r.w.n]).toEqual([1, 1]); expect(r.w.st).toBeGreaterThanOrEqual(7); expect(r.stones).toBeGreaterThanOrEqual(80);
  expect(r.side).toBeGreaterThanOrEqual(10); expect(r.bot).toBeGreaterThanOrEqual(14); expect(r.gap).toBeGreaterThanOrEqual(12);
  await page.screenshot({ path: 'test-results/shots/walk-result.png' });
  // 한 번 더 → 이번엔 이야기 없이 바로 갈림길, 쓰러지면 지나온 만큼만
  await page.click('[data-wr="again"]'); await page.waitForFunction(() => G.state === 'walkPick' && G.walk.path.length === 0, null, { timeout: 6000 });
  await pickAny(page, 'park'); await pickAny(page); await page.waitForFunction(() => G.state === 'play' && G.walk.phase === 'go', null, { timeout: 8000 });
  await page.evaluate(() => { G.husUsed = true; G.walk.snacks = ['bottle']; calcStats(); G.P.hp = 0; playerDie(); });
  expect(await page.evaluate(() => [G.walk.over, G.P.hp / G.st.hp > 0.55, G.walk.life])).toEqual([false, true, 1]); // 산책 물통
  await page.evaluate(() => { G.P.hp = 0; playerDie(); });
  await expect(page.locator('#walkRes')).toBeVisible({ timeout: 6000 }); await expect(page.locator('#walkResT')).toHaveText('오늘은 여기까지…'); await expect(page.locator('[data-wr="again"]')).toBeHidden();
  await page.click('[data-wr="title"]'); await page.waitForFunction(() => G.state === 'title' && !G.walk);
  await expect(page.locator('#tPlay .dot')).toHaveCount(0);
  await tap(page, '#tWalk'); await expect(page.locator('[data-wk="go"]')).toBeDisabled();
});

test('도장 교환소: 원하는 던전 장비를 확정으로 · 모자라면·이미 있으면 안 됨 · 잠긴 던전 안내 · 강화석', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 1, boriJoined: true, stones: 0, walk: { day: '2020-1-1', n: 2, st: 75, tot: 75, clr: 0 } });
  await tap(page, '#tWalk'); await page.click('#walkTabs [data-v="shop"]');
  await expect(page.locator('[data-wk="buy"]')).toHaveCount(7); await page.screenshot({ path: 'test-results/shots/walk-shop.png' });
  const g = await gaps(page, '#walk .panel', '#walkBody'); expect(g[1]).toBeGreaterThanOrEqual(8); expect(Math.min(g[2], g[3])).toBeGreaterThanOrEqual(10);
  const id = await page.evaluate(() => walkGoods('ev').find(k => ITEMS[k].rar === 3)), myth = await page.evaluate(() => walkGoods('ev')[0]);
  await page.click(`[data-wk="buy"][data-v="${myth}"]`); await expect(page.locator('#confirm')).toBeHidden(); // 도장 부족
  await page.click(`[data-wk="buy"][data-v="${id}"]`); await expect(page.locator('#confirm')).toBeVisible(); await page.click('#cfYes');
  expect(await page.evaluate(k => { const s = loadGame(); return [!!s.inv[k], s.walk.st, s.walk.tot, s.book[k]]; }, id)).toEqual([true, 15, 75, 1]);
  await expect(page.locator(`[data-wk="buy"][data-v="${id}"]`)).toHaveText('가진 장비');
  await page.click('[data-wk="stone"]'); expect(await page.evaluate(() => { const s = loadGame(); return [s.stones, s.walk.st]; })).toEqual([300, 5]);
  await page.click('[data-wk="dg"][data-v="holi"]'); await expect(page.locator('.wknote')).toHaveText('8장을 1번 깨면 바꿀 수 있어요'); await expect(page.locator('[data-wk="buy"]:not([disabled])')).toHaveCount(0);
  await page.click('[data-wk="close"]'); await page.waitForFunction(() => G.state === 'title');
});

test('보리 산책: 동네 대장 3종이 기술을 모두 쓰고 · 자동사냥으로도 싸움 · 보리가 없으면 못 감', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 50, cleared: 2, boriJoined: true, walk: { day: '2020-1-1', n: 0, st: 0, tot: 0, clr: 0, seen: 1 } });
  await page.evaluate(MOCK_SB);
  const out = await page.evaluate(() => {
    const u = update; window.update = () => { }; window.fadeTo = cb => cb(); const res = {};
    for (const pl of ['park', 'market', 'river']) {
      startWalk(); G.walk.place = pl; G.walk.seg = 4; walkEnter(); walkBoss(); G.boss.hp = G.boss.maxHp = 1e12; const seen = new Set(); let shots = 0;
      for (let i = 0; i < 60 * 60; i++) { G.state = 'play'; G.P.hp = G.st.hp; u(1 / 60); if (G.boss) seen.add(G.boss.st); shots = Math.max(shots, G.projs.filter(p => p.enemy).length); }
      res[pl] = [[...seen].filter(k => k !== 'idle').sort().join(','), shots > 3, G.boss.x > 20 && G.boss.x < G.world.W - 20 && G.boss.y > G.world.top]; G.walk = null;
    }
    startWalk(); G.walk.place = 'park'; walkEnter(); G.auto = true; for (let i = 0; i < 60 * 25; i++) { G.state = 'play'; G.P.hp = G.st.hp; u(1 / 60); if (G.walk.phase !== 'go') break; }
    res.auto = G.walk.kills > 5 || G.walk.phase !== 'go'; G.walk = null; return res;
  });
  expect(out).toEqual({ park: ['call,dash,dashGo,gust,heap', true, true], market: ['call,fan,heat,leap', true, true], river: ['call,dash,dashGo,jet,wave', true, true], auto: true });
  await withSave(page, URL_MAIN, { lv: 1, boriJoined: false }); await tap(page, '#tWalk'); await page.waitForTimeout(300); await expect(page.locator('#walk')).toBeHidden();
});

test('화면 흔들림: 로비에서 켜진 흔들림이 갈림길·결과·메뉴에서 계속 남지 않음', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 50, cleared: 2, boriJoined: true, walk: { day: '2020-1-1', n: 0, st: 0, tot: 0, clr: 0, seen: 1 } });
  await page.evaluate(MOCK_SB);
  // 로비 메뉴에서 강화가 깨져 흔들림이 켜진 채 → 로비에서도 가라앉음
  await page.evaluate(() => { G.shake = 8; G.flash = 0.2; }); await page.waitForFunction(() => G.shake === 0 && G.flash <= 0, null, { timeout: 4000 });
  // 바로 이어서 산책을 가도 갈림길은 가만히
  await tap(page, '#tWalk'); await page.click('[data-wk="go"]'); await page.evaluate(() => { G.shake = 8; });
  await page.waitForFunction(() => G.state === 'walkPick', null, { timeout: 5000 }); expect(await page.evaluate(() => G.shake)).toBe(0);
  const cam = () => page.evaluate(() => new Promise(r => { const v = []; const f = () => { v.push(G.rcx + ',' + G.rcy); v.length < 12 ? requestAnimationFrame(f) : r(new Set(v.slice(2)).size); }; requestAnimationFrame(f); }));
  expect(await cam()).toBe(1); // 배경이 한 자리에 그려짐
  // 싸우다 흔들린 채 고르기 창·메뉴·결과로 멈춰도 곧 가라앉음
  for (const st of ['walkPick', 'menu', 'towerEnd']) { await page.evaluate(s => { G.state = s; G.auto = false; G.shake = 9; }, st); await page.waitForFunction(() => G.shake === 0, null, { timeout: 4000 }); expect(await cam(), st).toBe(1); }
});
