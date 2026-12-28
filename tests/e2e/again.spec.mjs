// 결과 창에서 바로 이어서 (12/28 게시판 14번 이신모찌): 보스 던전 「다시 도전」「다음 던전」 · 보스 타워 「쭉 올라가기」
import { test, expect, withSave, tap, URL_MAIN } from './fixtures.mjs';

const CH = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => ['ch' + c, { zone: 0, cleared: 1, intro: 1, seen: {} }]));
const SAVE = { lv: 50, aw: 60, cleared: 2, guide: 99, boriJoined: true, job: 'career', ...CH, dboss: { clr: { ev: 1, ball: 1 }, seen: { ev: 1, ball: 1 } } };
const lose = async page => { await page.evaluate(() => { G.dboss.t = 0.01; }); await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 6000 }); };
const fight = (page, id, hard) => page.waitForFunction(([id, hard]) => G.state === 'play' && G.dboss && G.dboss.id === id && !!G.dboss.hard === hard && G.boss && G.boss.hp === G.boss.maxHp && !G.dboss.over, [id, hard], { timeout: 9000 });

test('보스 던전: 다시 도전 → 횟수 줄고 바로 싸움 · 다 쓰면 다음 던전만 · 처음 가는 던전은 이야기부터', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 360, height: 640 }); await withSave(page, URL_MAIN, SAVE);
  await page.evaluate(() => { G.pd = loadGame(); document.querySelector('#title').hidden = true; dbossUse(G.pd, 'ev'); saveGame(); startDboss('ev'); }); await fight(page, 'ev', false); await lose(page);
  await expect(page.locator('#dbossRes [data-dr="again"]')).toHaveText('다시 도전오늘 1번 남음'); await expect(page.locator('#dbossRes [data-dr="next"]')).toHaveText('다음 던전전설의 대왕 돌돔');
  const L = await page.evaluate(() => { const b = document.querySelector('#dbossRes .dbox').getBoundingClientRect(), q = [...document.querySelectorAll('#dbossRes .btn')].map(x => { const r = x.getBoundingClientRect(); return [r.left - b.left, b.right - r.right, r.top, r.bottom, x.scrollWidth - x.clientWidth]; }); return { q, h: innerHeight }; });
  expect(L.q.length).toBe(4); for (const r of L.q) { expect(r[0]).toBeGreaterThanOrEqual(14); expect(r[1]).toBeGreaterThanOrEqual(14); expect(r[3]).toBeLessThanOrEqual(L.h); expect(r[4]).toBeLessThanOrEqual(1); } expect(L.q[2][2]).toBe(L.q[3][2]); // 마을·타이틀은 한 줄에
  await page.screenshot({ path: 'test-results/shots/again-dg.png' });
  await page.click('#dbossRes [data-dr="again"]'); await fight(page, 'ev', false); expect(await page.evaluate(() => [loadGame().dboss.t.ev, document.querySelector('#dbossRes').hidden])).toEqual([2, true]); await lose(page);
  await expect(page.locator('#dbossRes [data-dr="again"]')).toHaveCount(0); await page.click('#dbossRes [data-dr="next"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 6000 }); expect(await page.evaluate(() => [loadGame().dboss.t.sea, loadGame().dboss.seen.sea])).toEqual([1, 1]); // 처음 가는 곳은 이야기부터
  for (let i = 0; i < 400 && await page.evaluate(() => G.state !== 'play'); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(40); }
  await fight(page, 'sea', false); expect(errs).toEqual([]);
});

test('다음 던전 고르기: 뒤부터 차례로 · 오늘 다 한 곳은 건너뜀 · 끝이면 앞에서 · 하드는 하드로, 안 열렸으면 보통', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE);
  const r = await page.evaluate(() => { const pd = G.pd = loadGame(), n = (id, h) => { const x = dbossNext(pd, id, h); return x && [x.id, x.hard]; }, out = [n('ev', false), n('sea', true), n('ev', true), n('stor', false)]; const d = pd.dboss = { day: todayKey(), t: {}, clr: { ev: 1, ball: 1 }, seen: {} }; d.t = { sea: 2, ball: 2 }; out.push(n('ev', false)); for (const k in DUNGEONS) d.t[k] = 2; out.push(n('ev', false)); d.t.ev = 1; out.push(n('ball', false)); pd.ch3.cleared = 0; pd.ch4.cleared = 0; d.t = {}; out.push(n('sea', false)); return out; });
  expect(r).toEqual([['sea', false], ['ball', true], ['sea', false], ['ev', false], ['wed', false], null, ['ev', false], ['snore', false]]); // 3·4장을 못 깼으면 그 던전은 안 나옴
});

test('보스 타워 쭉 올라가기: 자동사냥을 켜고 이기면 바로 다음 층 · 지면 올라온 층과 보상을 모아서 · 한 층씩도 그대로', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 360, height: 640 }); await withSave(page, URL_MAIN, { lv: 50, cleared: 1, stones: 0, tower: { best: 8 } }); await tap(page, '#tTower');
  await expect(page.locator('#towerBody [data-tw="run"]')).toContainText('쭉 올라가기'); await page.screenshot({ path: 'test-results/shots/again-tower.png' }); await page.click('#towerBody [data-tw="run"]');
  const at = f => page.waitForFunction(f => G.state === 'play' && G.tower && G.tower.f === f && !G.tower.over && G.boss && !G.boss.dead, f, { timeout: 9000 });
  await at(9); expect(await page.evaluate(() => G.auto)).toBe(true); await page.evaluate(() => { G.P.inv = 999; killEnemy(G.boss); });
  await at(10); expect(await page.evaluate(() => [G.auto, loadGame().tower.best, document.querySelector('#towerRes').hidden])).toEqual([true, 9, true]); await expect(page.locator('#hud')).toContainText('2층째 오르는 중'); await page.evaluate(() => { G.P.inv = 999; killEnemy(G.boss); });
  await at(11); await page.evaluate(() => { G.tower.t = 0.01; }); await expect(page.locator('#towerRes')).toBeVisible({ timeout: 6000 }); await expect(page.locator('#towerResT')).toHaveText('시간 초과!'); await expect(page.locator('#towerResS .twsum')).toHaveText('8층 → 10층한 번에 2층 올라왔어요'); await expect(page.locator('#towerResS .rwcs')).toContainText('146개'); await expect(page.locator('#towerResS')).toContainText('11층 보스 남은 체력');
  expect(await page.evaluate(() => [G.auto, loadGame().tower.best])).toEqual([false, 10]); await page.screenshot({ path: 'test-results/shots/again-tower-res.png' });
  const L = await page.evaluate(() => { const b = document.querySelector('#towerRes .dbox').getBoundingClientRect(), q = [...document.querySelectorAll('#towerRes .btn')].map(x => x.getBoundingClientRect()); return [q.length, Math.max(...q.map(r => r.bottom)) <= innerHeight, q[2].top === q[3].top, Math.min(...q.map(r => r.left)) - b.left >= 14]; }); expect(L).toEqual([4, true, true, true]);
  // 한 층씩: 이기면 예전처럼 결과 창
  await page.click('#towerRes [data-tr="next"]'); await at(11); expect(await page.evaluate(() => G.auto)).toBe(false); await page.evaluate(() => killEnemy(G.boss)); await expect(page.locator('#towerResT')).toHaveText('11층 돌파!', { timeout: 6000 }); await expect(page.locator('#towerRes .twsum')).toHaveCount(0);
  // 결과 창에서도 쭉 → 로비로 나가면 멈춤
  await page.click('#towerRes [data-tr="run"]'); await at(12); await page.click('#homeBtn'); await page.click('#cfYes'); await expect(page.locator('#towerRes')).toBeVisible({ timeout: 6000 }); await expect(page.locator('#towerRes .twsum')).toHaveCount(0); await page.waitForTimeout(1500); expect(await page.evaluate(() => G.state)).toBe('towerEnd'); expect(errs).toEqual([]);
});
