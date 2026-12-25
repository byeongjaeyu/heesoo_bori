import { test, expect, withSave, tap, URL_MAIN } from './fixtures.mjs';

// 12/25 「이번 주 던전」 + 불멸·초월이 나온 순간 (play/dboss.js WEEK · ui/gotshow.js)
const C = { zone: 0, cleared: 1, intro: 1, seen: {} }, CH = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => ['ch' + c, C]));
const on = async page => { await page.evaluate(() => localStorage.removeItem('hb_noweek')); await page.reload(); await page.waitForTimeout(700); };
const id = page => page.evaluate(() => weekDg(loadGame()));

for (const [w, h] of [[390, 844], [360, 660]]) test(`이번 주 던전: 로비 카드가 희수·보리·로고·모험 카드와 안 겹침 (${w}×${h})`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await withSave(page, URL_MAIN, { lv: 50, cleared: 3, ...CH }); await expect(page.locator('#tWeek')).toHaveCount(0); await on(page);
  const k = await id(page); expect(await page.evaluate(() => WEEK.ids)).toContain(k); await expect(page.locator('#tWeek b')).toHaveText(await page.evaluate(i => DUNGEONS[i].name, k)); await expect(page.locator('#tWeek')).toContainText('불멸 확률 2배');
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), t = r('#tWeek'), z = r('.ttl h1'), a = r('.tadv'), s = r('#tsideR'); return { ad: a.top - t.bottom, feet: t.top - LOBBY.hit.y * (innerHeight / cv.height), head: LOBBY.hit.y * (innerHeight / cv.height) - LOBBY.hit.k * (innerHeight / cv.height) * 24 - z.bottom, side: t.top - s.bottom, over: r('#tWeek').right - innerWidth }; });
  expect(g.ad).toBeGreaterThanOrEqual(6); expect(g.feet).toBeGreaterThanOrEqual(0); expect(g.head).toBeGreaterThanOrEqual(0); expect(g.side).toBeGreaterThanOrEqual(0); expect(g.over).toBeLessThanOrEqual(0);
  // 던전 목록 맨 위 두 칸
  await tap(page, '#tDg'); const top = await page.evaluate(() => { const a = document.querySelector('.tdg.wk').getBoundingClientRect(); return [...document.querySelectorAll('.tdg:not(.wk)')].every(b => b.getBoundingClientRect().top > a.top); }); expect(top).toBe(true); await expect(page.locator('.tdg.wk .tnew')).toHaveText('이번 주 2배');
});

test('이번 주 던전: 입장 창 안내 · 골드 2배 · 그 주 첫 클리어 강화석은 한 번만 · 오늘 다 하면 로비 카드 없음 · 4장 전이면 내가 갈 수 있는 마지막 던전', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, { lv: 50, cleared: 3, ...CH }); await on(page); const k = await id(page);
  await page.evaluate(i => { document.querySelector('#title').hidden = true; G.pd = loadGame(); calcStats(); dbossInfo(i); }, k);
  await expect(page.locator('.dbwk')).toContainText('이번 주 던전'); await expect(page.locator('#dbossBody')).toContainText('클리어마다 4%');
  const pad = await page.evaluate(() => { const a = document.querySelector('.dbwk').getBoundingClientRect(), b = document.querySelector('#dbossBody').getBoundingClientRect(); return [a.left - b.left, b.right - a.right]; }); expect(pad[0]).toBeGreaterThanOrEqual(10); expect(pad[1]).toBeGreaterThanOrEqual(10);
  const win = () => page.evaluate(i => { document.querySelector('#dboss').hidden = true; document.querySelector('#dbossRes').hidden = true; G.pd.stones = 0; G.pd.gold = 0; dbossUse(G.pd, i); saveGame(); startDboss(i); G.drops = []; const r = Math.random; Math.random = () => 0.999; try { dbossEnd(true); } finally { Math.random = r; } const D = DUNGEONS[i].reward; return [G.pd.gold - D.gold * 2, G.pd.stones - D.stones]; }, k);
  const a = await win(); expect(a[0]).toBe(0); expect(a[1]).toBe((await page.evaluate(i => DUNGEONS[i].reward.first, k)) + 500); await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 }); await expect(page.locator('.dbwkr')).toContainText('골드 2배 · 강화석 +500');
  const b = await win(); expect(b).toEqual([0, 0]); await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 }); await expect(page.locator('.dbwkr')).not.toContainText('강화석');
  await page.click('#dbossRes [data-dr="title"]'); await expect(page.locator('#title')).toBeVisible(); await expect(page.locator('#tWeek')).toHaveCount(0);
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, ch2: C }); await on(page); expect(await id(page)).toBe('sea');
});

test('불멸이 나온 순간: 결과 창 앞에 큰 연출 → 누르면 결과 창 · 알림이 먼저 새지 않음', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.removeLocatorHandler(page.locator('#immshow.s2')); await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ...CH });
  const got = await page.evaluate(() => { document.querySelector('#title').hidden = true; G.pd = loadGame(); startDboss('wed'); const r = Math.random; Math.random = () => 0.001; try { dbossEnd(true); } finally { Math.random = r; } return Object.keys(G.pd.inv).find(q => ITEMS[q].rar === 6); });
  expect(got).toBeTruthy(); await expect(page.locator('#toasts')).toBeHidden();
  await expect(page.locator('#immshow.s1')).toBeVisible({ timeout: 4000 }); await expect(page.locator('#dbossRes')).toBeHidden();
  await expect(page.locator('#immshow.s2')).toBeVisible({ timeout: 4000 }); await expect(page.locator('#immshow .imtxt b')).toHaveText(await page.evaluate(q => ITEMS[q].name, got)); await expect(page.locator('#immshow .imtxt em')).toContainText('1/9'); await expect(page.locator('#immshow .imfolk img')).toHaveCount(2);
  await page.waitForTimeout(1400); await page.screenshot({ path: 'test-results/shots/immshow.png' });
  const fit = await page.evaluate(() => { const e = document.querySelector('#immshow'), c = [...e.querySelectorAll('.imtxt,.imfolk,.imtap,.imbox')].map(x => x.getBoundingClientRect()); return [Math.min(...c.map(r => r.left)), innerWidth - Math.max(...c.map(r => r.right)), Math.min(...c.map(r => r.top)), innerHeight - Math.max(...c.map(r => r.bottom))]; }); for (const v of fit) expect(v).toBeGreaterThanOrEqual(8);
  await page.mouse.click(190, 400); await expect(page.locator('#dbossRes')).toBeVisible(); await expect(page.locator('#immshow')).toHaveCount(0); expect(await page.evaluate(() => document.body.classList.contains('immOn'))).toBe(false);
});

test('초월이 나온 순간: 사냥은 그대로, 작은 띠가 떴다 사라짐 · 두 개면 차례로', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, { lv: 50, cleared: 3, ...CH });
  await page.evaluate(() => { document.querySelector('#title').hidden = true; G.pd = loadGame(); startZone(1); }); await page.waitForFunction(() => G.state === 'play');
  await page.evaluate(() => { giveItem('star_net'); giveItem('cap_tiara'); }); await expect(page.locator('#skyshow b')).toHaveText('별똥별 잠자리채'); expect(await page.evaluate(() => [G.state, getComputedStyle(document.querySelector('#skyshow')).pointerEvents])).toEqual(['play', 'none']);
  await expect(page.locator('#skyshow b')).toHaveText('티아라 볼캡', { timeout: 5000 }); await expect(page.locator('#skyshow')).toBeHidden({ timeout: 5000 });
});
