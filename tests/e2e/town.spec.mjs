import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

// 12/25 사용자 「광장에서 바로 보스가 아니라 맵 개념으로 — 광장 → 에버랜드 보스 · 광장 → 2스테이지 맵 → 2스테이지 보스 · 3스테이지 맵 …」 (net/plaza.js · draw/town.js · ui/townmap.js)
const plazaIn = async page => {
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { __rows.push({ user_id: 'u-me', nickname: '나', snap: { lv: 50 }, power: 900, rating: 1000, wins: 0, losses: 0 }); PV.me = null; });
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
};

test('마을 10곳: 시작 자리에서 보스 문·양옆 길·마을 사람까지 다 걸어갈 수 있고, 문·이름·보스가 이어짐', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 50, cleared: 2, boriJoined: true });
  const r = await page.evaluate(() => PLAZA_ORDER.map(rg => {
    const W = buildWorld(rg), D = plazaDoors(rg, W), T = TOWNS[rg], S = 4, seen = new Set(), key = (x, y) => x * 1000 + y;
    const free = (x, y) => x >= 20 && x <= W.W - 20 && y >= 34 && y <= W.H - 14 && !W.solids.some(s => solidNear(s, x, y, 5.5));
    const q = [[280, W.start.y]]; seen.add(key(280, W.start.y)); while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) if (!seen.has(key(x + a, y + b)) && free(x + a, y + b)) { seen.add(key(x + a, y + b)); q.push([x + a, y + b]); } }
    const near = (x, y, d) => { for (const k of seen) if (Math.hypot(Math.floor(k / 1000) - x, k % 1000 - y) < d) return true; return false; };
    return { rg, boss: D[0].boss, to: D.filter(d => d.road).map(d => d.to), hunt: D.filter(d => d.hunt).map(d => d.hunt).join(), sign: near(D.find(d => d.hunt).x, D.find(d => d.hunt).y, 24), door: near(D[0].x, D[0].y, 20), road: D.filter(d => d.road).every(d => near(d.road < 0 ? 24 : W.W - 24, d.y, 12)), folk: T.folk.every(f => near(f[1] - f[3], f[2], 7) && near(f[1] + f[3], f[2], 7) && FOLK[f[0]] && f[4].length > 0) };
  }));
  expect(r.map(o => o.boss)).toEqual(['ev', 'sea', 'ball', 'wed', 'snore', 'bill', 'robo', 'holi', 'bath', 'stor']);
  expect(r.map(o => o.to)).toEqual([['sea'], ['main', 'ball'], ['sea', 'wed'], ['ball', 'snore'], ['wed', 'bill'], ['snore', 'robo'], ['bill', 'holi'], ['robo', 'bath'], ['holi', 'stor'], ['bath']]);
  r.forEach((o, i) => expect([o.rg, o.door, o.road, o.folk, o.hunt, o.sign]).toEqual([o.rg, true, true, true, String(i + 1), true])); // 사냥터 표지판도 마을마다 하나, 걸어갈 수 있음
  // 보스 던전마다 마을이 하나씩 (던전을 더 만들면 마을도)
  expect(await page.evaluate(() => Object.keys(DUNGEONS).filter(id => !Object.values(PLAZA_REG()).some(R => R.boss === id)))).toEqual([]);
});

test('길 끝까지 걸어가면 옆 마을: 광장 → 바다낚시터 → 야구장 → 되돌아오면 들어온 길에서 시작, 채널도 따로', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 1 } });
  await plazaIn(page);
  const walk = async (road, to) => {
    await page.evaluate(road => { const D = G.plaza.doors.find(d => d.road === road); G.P.x = D.x - road * 70; G.P.y = D.y; }, road);
    await page.keyboard.down(road > 0 ? 'KeyD' : 'KeyA'); await page.waitForFunction(to => G.plaza && G.plaza.rg === to && G.plaza.ok, to, { timeout: 9000 }); await page.keyboard.up(road > 0 ? 'KeyD' : 'KeyA');
  };
  await walk(1, 'sea');
  const a = await page.evaluate(() => [Math.round(G.P.x), G.zone, __chan.name, G.world.theme, document.querySelector('#doorGo').hidden]);
  expect(a.slice(1)).toEqual([5, 'plaza-sea-1', 'tsea', true]); expect(a[0]).toBeGreaterThan(50); expect(a[0]).toBeLessThan(150);
  await expect(page.locator('#zoneT')).toContainText('바다낚시터 마을 1');
  await page.waitForTimeout(2600); await page.screenshot({ path: 'test-results/shots/town-sea.png' });
  expect(await page.evaluate(() => G.plaza.rg)).toBe('sea'); // 들어오자마자 되돌아가지 않음
  await walk(1, 'ball'); expect(await page.evaluate(() => __chan.name)).toBe('plaza-ball-1');
  await walk(-1, 'sea'); expect(await page.evaluate(() => G.P.x > G.world.W - 150)).toBe(true); // 야구장에서 왔으니 오른쪽 길에서
  await walk(-1, 'main'); expect(await page.evaluate(() => [__chan.name, G.plaza.npcs.length])).toEqual(['plaza-1', 2]);
  // 마을 사람: 가까이 가면 한마디
  await page.evaluate(() => { const F = G.plaza.folk[0]; G.P.x = F.x + 14; G.P.y = F.y + 12; });
  await page.waitForFunction(() => !!G.plaza.folk[0].say, null, { timeout: 3000 });
});

test('지도: 메뉴 아래 단추 → 마을 10곳(그림·보스 상태) · 여백 · 누르면 바로 감', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 1 } });
  await expect(page.locator('#mapBtn')).toBeHidden(); // 광장 밖에선 안 보임
  await plazaIn(page);
  const ov = await page.evaluate(() => { const m = document.querySelector('#mapBtn').getBoundingClientRect(); return ['#zoneT', '#bMenu', '#sndBtn', '#menuBtn'].map(s => document.querySelector(s)).filter(e => e && e.offsetParent).filter(e => { const b = e.getBoundingClientRect(); return b.left < m.right && b.right > m.left && b.top < m.bottom && b.bottom > m.top; }).map(e => e.id); });
  expect(ov).toEqual([]);
  await page.click('#mapBtn');
  await expect(page.locator('#tmap .tmc')).toHaveCount(10);
  await expect(page.locator('#tmap .tmc.here b')).toHaveText('희수 광장');
  await expect(page.locator('[data-tm="sea"] i')).toContainText('2번 남음'); await expect(page.locator('[data-tm="ball"] i')).toContainText('3장을 깨면');
  await page.waitForFunction(() => [...document.querySelectorAll('.tmpic')].every(e => e.style.backgroundImage.includes('data:image')), null, { timeout: 8000 });
  const g = await page.evaluate(() => { const R = s => document.querySelector(s).getBoundingClientRect(), h = R('#tmap .mhead'), l = R('.tmlead'), a = R('[data-tm="main"]'), p = R('#tmap .panel'), b = R('[data-tm="sea"]'); return [l.top - h.bottom, a.top - l.bottom, a.left - p.left, p.right - b.right, b.left - a.right]; });
  expect(g[0]).toBeGreaterThanOrEqual(10); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeGreaterThanOrEqual(10); expect(g[4]).toBeGreaterThanOrEqual(8);
  await page.screenshot({ path: 'test-results/shots/townmap.png' });
  await page.locator('[data-tm="stor"]').scrollIntoViewIfNeeded();
  const e = await page.evaluate(() => { const b = document.querySelector('#tmapBody'); b.scrollTop = 9999; return b.getBoundingClientRect().bottom - document.querySelector('[data-tm="stor"]').getBoundingClientRect().bottom; }); expect(e).toBeGreaterThanOrEqual(14);
  await page.click('[data-tm="stor"]');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'stor' && G.plaza.ok, null, { timeout: 8000 });
  await expect(page.locator('#tmap')).toBeHidden();
});
