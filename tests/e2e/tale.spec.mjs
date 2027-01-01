import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';
// 이야기로 이어 보기 (1/1): 11장부터 막힌 사람도 이야기는 끝까지 — 몬스터가 내 세기에 맞춰 약해지고, 보상·클리어는 없음
const C = z => ({ zone: z, cleared: 1, intro: 1 });
const SEEN = Object.fromEntries(['41', '42', '43', '44', 'map', 'tree', 'foot', 'strap', ...[0, 1, 2, 3].flatMap(i => ['meet' + i, 'half' + i, 'win' + i])].map(k => [k, 1]));
const SAVE = { lv: 50, gold: 500000, stones: 77, cleared: 3, boriJoined: true, chap: 11, skills: { fist: 5, smash: 3, nag: 3, flash: 3, menhera: 2, feed: 1 }, job: 'career', ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25), ch8: C(29), ch9: C(33), ch10: C(37), ch11: { zone: 41, cleared: 0, intro: 1, seen: SEEN } };
const gap = (page, a, b) => page.evaluate(([a, b]) => { const p = document.querySelector(a).getBoundingClientRect(), q = document.querySelector(b).getBoundingClientRect(); return Math.round(q.top - p.bottom); }, [a, b]);

test('쓰러진 창 → 이야기로 이어 보기: 약해진 몬스터, 보상·기록 없음, 골드 안 잃음, 보스 체력 그대로', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 360, height: 740 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { boost: { b: 2 } }));
  await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 41); const hard = await page.evaluate(() => { const e = spawnEnemy('navi11', 200, 200); e.gone = true; return e.maxHp; });
  await page.evaluate(() => { G.husUsed = true; G.P.hp = 0; playerDie(); }); await expect(page.locator('#taleBtn')).toBeVisible(); await expect(page.locator('#taleBtn')).toHaveText('이야기로 이어 보기'); expect(await gap(page, '#reviveBtn', '#taleBtn')).toBeGreaterThanOrEqual(8); await expect(page.locator('#batBtn')).toContainText('2개 있음'); await page.screenshot({ path: 'test-results/shots/tale-death.png' });
  await page.click('#taleBtn'); await expect(page.locator('#confirmT')).toContainText('깬 걸로 치지 않고'); await page.screenshot({ path: 'test-results/shots/tale-ask.png' }); await page.click('#cfYes');
  await page.waitForFunction(() => G.state === 'play' && taleNow()); await expect(page.locator('#zoneT')).toContainText('이야기 · ');
  const r = await page.evaluate(() => { const pd = G.pd, e = spawnEnemy('navi11', 200, 200), m = spawnEnemy('jcar11', 220, 220), b4 = [pd.gold, pd.stones, pd.stats.kills, pd.xp, G.drops.length, G.zoneKills]; killEnemy(m); const af = [pd.gold, pd.stones, pd.stats.kills, pd.xp, G.drops.length, G.zoneKills]; G.boss = e; G.bossSpawned = true; killEnemy(e); return { hp: e.maxHp, pct: [e.pct, m.pct], b4, af, end: [pd.gold, pd.stones, pd.stats.kills, pd.xp, G.drops.length], open: G.exitOpen, bd: pd.bdrop || null, away: awayOk() }; });
  expect(r.hp).toBeLessThan(hard / 20); expect(r.pct.every(v => v > 0 && v < 0.1)).toBe(true); expect(r.af.slice(0, 5)).toEqual(r.b4.slice(0, 5)); expect(r.af[5]).toBe(r.b4[5] + 1); expect(r.end).toEqual(r.b4.slice(0, 5)); expect([r.open, r.bd, r.away]).toEqual([true, null, false]);
  // 또 쓰러져도 골드·보스 체력 그대로, 권하는 버튼은 안 보임
  await page.evaluate(() => { const e = spawnEnemy('navi11', 200, 200); G.boss = e; e.hp = Math.round(e.maxHp / 3); G.P.hp = 0; G.husUsed = true; playerDie(); }); await expect(page.locator('#death')).toBeVisible(); await expect(page.locator('#taleBtn')).toBeHidden(); await expect(page.locator('#batBtn')).toBeHidden(); await expect(page.locator('#death p')).toContainText('잃는 건 없어요');
  const g0 = await page.evaluate(() => [G.pd.gold, G.boss.hp]); await page.click('#reviveBtn'); expect(await page.evaluate(() => [G.pd.gold, G.boss.hp])).toEqual(g0); expect(errs).toEqual([]);
});

test('로비: 이야기로 이어 보기 → 끝까지 → 이야기 끝 화면 · 클리어는 아님, 진짜 진행은 그대로 · 다시 도전은 원래 세기', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch11: { zone: 42, cleared: 0, intro: 1, seen: SEEN } }));
  await expect(page.locator('#tTale')).toHaveText('이야기로 이어 보기'); await page.screenshot({ path: 'test-results/shots/tale-lobby.png' }); await page.click('#tTale'); await page.click('#cfYes'); await page.waitForFunction(() => G.state === 'play' && G.zone === 42 && taleNow());
  for (const z of [43, 44]) { await page.evaluate(() => { G.exitOpen = true; G.P.x = G.world.gate.x; G.P.y = G.world.gate.y + 4; updateQuest(); }); await page.waitForFunction(z => G.state === 'play' && G.zone === z, z); }
  expect(await page.evaluate(() => [G.pd.ch11.zone, G.pd.tale.at, G.pd.foods.gimbap || 0])).toEqual([42, 44, await page.evaluate(() => loadGame().foods.gimbap || 0)]);
  // 로비로 나갔다 와도 이어짐
  await page.evaluate(() => showTitle()); await expect(page.locator('#tCont')).toContainText('이야기 계속 보기'); await expect(page.locator('#tTale')).toHaveText('제 힘으로 도전하기'); await page.screenshot({ path: 'test-results/shots/tale-lobby2.png' }); await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 44 && taleNow());
  await page.evaluate(() => { G.exitOpen = true; G.P.x = G.world.gate.x; G.P.y = G.world.gate.y + 4; updateQuest(); }); await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await expect(page.locator('#endScr h1')).toHaveText('11장 이야기 끝!'); await expect(page.locator('#endStats')).toContainText('3차 스킬'); await page.waitForTimeout(700); await page.screenshot({ path: 'test-results/shots/tale-end.png' });
  expect(await page.evaluate(() => { const p = loadGame(); return [p.ch11.cleared, p.ch11.zone, p.tale.c, p.tale.d[11], chOpen(p, 11), sk3Open(p), souvOn(p, SOUV[0])]; })).toEqual([0, 42, 0, 1, true, false, false]);
  await page.click('#eAgain'); await page.waitForFunction(() => G.state === 'play' && G.zone === 42); expect(await page.evaluate(() => [taleNow(), diffNow().boss > 10])).toEqual([false, true]);
  await page.evaluate(() => showTitle()); await expect(page.locator('#tTale')).toHaveCount(0); expect(errs).toEqual([]);
});

test('로비: 그만두고 제 힘으로 도전 → 전에 막힌 곳부터', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { tale: { c: 11, at: 43 } })); await expect(page.locator('#tCont')).toContainText('이야기 계속 보기'); await page.screenshot({ path: 'test-results/shots/tale-lobby360.png' });
  await page.click('#tTale'); await expect(page.locator('#confirmT')).toContainText('원래 세기로'); await page.click('#cfYes'); await expect(page.locator('#tCont')).toContainText('모험 계속하기'); await expect(page.locator('#tTale')).toHaveText('이야기로 이어 보기'); await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 41 && !taleNow());
});
