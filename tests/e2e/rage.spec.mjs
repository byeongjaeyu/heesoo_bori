// 12/28: 5장부터 스테이지 난이도 — 2분 안에 못 잡으면 보스가 화남 · 화난 보스에게 지면 골드는 그대로 · 자동사냥은 두 번 지면 사냥터로 · 다음 주 예고 창
import { test, expect, withSave, URL_MAIN } from './fixtures.mjs';

const CH = Object.fromEntries([2, 3, 4, 5, 6].map(c => ['ch' + c, { zone: 0, cleared: 1, intro: 1, seen: {} }]));
const SAVE = { lv: 50, aw: 40, cleared: 3, boriJoined: true, gold: 100000, chap: 7, ...CH, ch7: { zone: 26, cleared: 0, intro: 1, seen: { 25: 1, 26: 1, 27: 1, 28: 1 } } };
const boss = page => page.evaluate(() => { window.requestAnimationFrame = () => 0; G.pd = loadGame(); startZone(26); G.auto = false; G.enemies = []; G.zoneKills = 1e6; updateQuest(); G.boss.spawnT = 0; G.boss.hp = G.boss.maxHp = 1e12; G.pd.skills.husband = 0; return [G.boss.rageAt, G.boss.pmin]; });
const run = (page, sec) => page.evaluate(s => { for (let t = 0; t < s && G.state === 'play'; t += 1 / 30) { if (!G.boss.rage) { G.P.hp = G.st.hp; G.P.inv = 1; } update(1 / 30); } updateHUD(); return [G.state, G.boss ? G.boss.rage || 0 : -1, document.querySelector('#bossName').textContent]; }, sec);

test('2분이 지나면 화남 → 버틸 수 없음 · 골드는 안 잃음 · 다시 일어나면 화가 풀림', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE); expect(await boss(page)).toEqual([120, 0.11]);
  let r = await run(page, 100); expect(r[0]).toBe('play'); expect(r[1]).toBe(0); expect(r[2]).toMatch(/ · 0:(19|20|21)$/); await expect(page.locator('#bossBar')).toHaveClass(/rage/); await page.screenshot({ path: 'test-results/shots/rage-soon.png' });
  r = await run(page, 24); expect(r[1]).toBeGreaterThan(0); expect(r[2]).toContain('화났다'); r = await run(page, 40); expect(r[0]).toBe('dead');
  await expect(page.locator('#death')).toBeVisible({ timeout: 3000 }); await expect(page.locator('#death p')).toContainText('사냥터에서 더 키우고'); await page.screenshot({ path: 'test-results/shots/rage-dead.png' });
  const a = await page.evaluate(() => { const g0 = G.pd.gold, sp = G.boss.spd; document.querySelector('#death').hidden = true; respawn(); return [G.pd.gold - g0, G.boss.rage, G.boss.rT, G.boss.spd < sp, G.zone, !!G.inf]; }); expect(a).toEqual([0, 0, 0, true, 26, false]);
});
test('자동사냥은 화난 보스에게 두 번 지면 바로 앞 사냥터에서 계속 (모험 진행은 그대로)', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await boss(page);
  const r = await page.evaluate(() => { const out = []; for (let i = 0; i < 2; i++) { G.auto = true; G.boss.rT = 200; G.boss.rage = 3; G.state = 'dead'; respawn(); out.push([!!G.inf, G.zone, G.auto, G.state]); } return out.concat([[loadGame().ch7.zone, loadGame().hunt.z]]); });
  expect(r).toEqual([[false, 26, true, 'play'], [true, 25, true, 'play'], [26, 25]]);
});
test('예고 창: 하루에 하나 · 안 본 것부터 돌아가며 · 여백 · X · 날짜가 지나면 안 뜸', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE); await page.waitForTimeout(1800); await expect(page.locator('#teaser')).toHaveCount(0); // 자동 검사에선 안 뜸
  await page.evaluate(() => { localStorage.setItem('hb_notes_seen', '9998'); TEASES[0].until = TEASES[1].until = Date.now() + 1e10; TEASES[0].ok = undefined; });
  const next = (seen, now) => page.evaluate(([s, n]) => { if (s) localStorage.setItem('hb_tease', s); else localStorage.removeItem('hb_tease'); const t = n ? teaseNext(Date.now() + n) : teaseNext(); return t && t.k; }, [seen, now || 0]); const today = await page.evaluate(() => todayKey());
  expect(await next('')).toBe('ch13'); expect(await next('sand|' + today)).toBe('ch13'); // 예전 기록(sand 만 봄)이면 새 예고를 바로
  expect(await next(JSON.stringify({ ch13: today }))).toBe('sand'); expect(await next(JSON.stringify({ ch13: today, sand: '2026-01-01' }))).toBe(null); // 오늘 하나 봤으면 끝
  expect(await next(JSON.stringify({ ch13: '2026-01-02', sand: '2026-01-01' }))).toBe('sand'); expect(await next(JSON.stringify({ ch13: '2026-01-01', sand: '2026-01-02' }))).toBe('ch13'); expect(await next('', 2e10)).toBe(null);
  const gaps = () => page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), b = r('.teasebox'), h = r('.teasebox .mhead'), p = r('.tspic'), l = r('.tsnow'); return [p.top - h.bottom, p.left - b.left, b.right - p.right, b.bottom - l.bottom]; });
  // 13~15장 예상 필요 전투력
  await page.evaluate(() => { localStorage.removeItem('hb_tease'); teaseBoot(); }); await expect(page.locator('#teaser')).toBeVisible({ timeout: 6000 }); await page.waitForTimeout(200);
  await expect(page.locator('.tspw li')).toHaveCount(3); await expect(page.locator('.tspw li').first()).toContainText('260만'); const pow = await page.evaluate(() => document.querySelector('#title').textContent.match(/전투력\s*(\d{1,3}(?:,\d{3})*)/)[1]); await expect(page.locator('.teasebox')).toContainText('지금 내 전투력 ' + pow);
  let g = await gaps(); expect(g[0]).toBeGreaterThanOrEqual(10); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeGreaterThanOrEqual(14); await page.screenshot({ path: 'test-results/shots/teaser11.png' });
  await page.click('#teaseX'); await expect(page.locator('#teaser')).toBeHidden();
  // 오빠 기강잡기
  await page.evaluate(() => teaseBoot()); await expect(page.locator('#teaser')).toBeVisible({ timeout: 6000 }); await expect(page.locator('#teaser')).toContainText('오빠 기강잡기'); await page.waitForTimeout(200);
  g = await gaps(); expect(g[0]).toBeGreaterThanOrEqual(10); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeGreaterThanOrEqual(14);
  await page.click('#teaseX'); await expect(page.locator('#teaser')).toBeHidden(); expect(await page.evaluate(() => teaseNext())).toBe(null);
});
