import { test, expect, withSave, enterZone, MOCK_SB, URL_MAIN } from './fixtures.mjs';

// 큰 화면·낮은 화면 (12/24 사용자 「PC·태블릿에서 화면 깨지거나 넘어가거나 안 보이는 것」): 창이 화면 안에 다 들어오고, 「닫기」까지 갈 수 있고, 로비가 끝까지 늘어나지 않는지
const SAVE = { lv: 50, cleared: 3, zone: 1, gold: 5000000, stones: 900, boriJoined: true, dboss: { seen: { ev: 1 } }, skills: { smash: 5, nag: 5, flash: 5, menhera: 4, fist: 5 } };
const SIZES = [[2560, 1300], [1366, 650], [1000, 560], [1024, 690], [844, 390], [390, 844]];
const WINS = [['#cloud', 'cloudOpen()'], ['#daily', 'dailyOpen()'], ['#menu', "lobbyMenu('equip')"], ['#tower', 'towerOpen()'], ['#notes', 'notesOpen(NOTES.slice(0, 2))'], ['#pvp', 'pvpOpen()']];

test('창: 어떤 화면에서도 위아래·옆이 안 잘리고 맨 아래 버튼까지 갈 수 있음', async ({ page }) => {
  test.setTimeout(120000); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB);
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    for (const [sel, open] of WINS) {
      await page.reload(); await page.waitForTimeout(150); await page.evaluate(MOCK_SB); await page.evaluate(open); await page.waitForTimeout(160);
      const r = await page.evaluate(s => { const b = document.querySelector(s + '>.panel,' + s + '>.dbox'), q = b.getBoundingClientRect(), bs = [...b.querySelectorAll('button')].filter(x => x.offsetParent), last = bs[bs.length - 1]; last.scrollIntoView({ block: 'nearest' }); const l = last.getBoundingClientRect(); return [q.left, q.top, innerWidth - q.right, innerHeight - q.bottom, l.top, innerHeight - l.bottom]; }, sel);
      expect(Math.min(...r), `${sel} ${w}×${h} ${r.map(Math.round)}`).toBeGreaterThanOrEqual(-1);
    }
  }
});

test('로비: 넓은 화면에서 프로필·시트가 끝까지 안 늘어나고, 큰 모니터에선 창이 커짐 · 눕힌 휴대폰에선 희수·보리가 버튼에 안 가림', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE);
  const box = s => page.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, s);
  await page.setViewportSize({ width: 1920, height: 950 }); await page.reload(); await page.waitForTimeout(700);
  expect((await box('.tprof')).w).toBeLessThan(620); const g = await box('#tGear'); expect(1920 - g.r).toBeLessThan(40); // ⚙ 는 오른쪽 끝
  const rew = await box('#tsideR'), bar = await box('#tbar'); expect(rew.y).toBeGreaterThanOrEqual(bar.b); expect(rew.y - bar.b).toBeLessThan(40); // 확대돼도 보상함은 프로필 줄 바로 아래
  await page.click('#tPlay'); await page.waitForTimeout(300); const sh = await box('.tsh-box'); expect(sh.w).toBeLessThan(1000); expect(Math.abs(sh.x - (1920 - sh.r))).toBeLessThan(6);
  await page.evaluate(() => lobbyMenu('equip')); expect((await box('#menu .panel')).w).toBeGreaterThan(680);
  // 출석 7칸이 다 보임 (예전엔 옆으로 숨어 있었음)
  await page.setViewportSize({ width: 390, height: 844 }); await page.reload(); await page.waitForTimeout(500); await page.evaluate(() => dailyOpen());
  expect(await page.evaluate(() => { const b = document.querySelector('#daily .dbox').getBoundingClientRect(); return [...document.querySelectorAll('#daily .attc')].filter(c => { const r = c.getBoundingClientRect(); return r.left >= b.left && r.right <= b.right; }).length; })).toBe(7);
  await page.setViewportSize({ width: 844, height: 390 }); await page.reload(); await page.waitForTimeout(700);
  const p = await page.evaluate(() => { const c = document.querySelector('#tbtns').getBoundingClientRect(), k = cv.width / innerWidth; return [LOBBY.hit.hx / k, LOBBY.hit.bx / k, c.left]; });
  expect(Math.max(p[0], p[1]) + 20).toBeLessThan(p[2]);
});

test('필드: 눕힌 휴대폰 보스 막대가 오른쪽 버튼과 안 겹침 · 장 끝 화면 버튼이 다 보임 · 장비 알림 글이 보임 · 대결 링이 양쪽 대칭', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await page.setViewportSize({ width: 740, height: 340 }); await enterZone(page, 1);
  const hit = await page.evaluate(() => { document.querySelector('#bossBar').hidden = false; const a = document.querySelector('#bossBar').getBoundingClientRect(), b = document.querySelector('#hudR').getBoundingClientRect(), c = document.querySelector('#hudL').getBoundingClientRect(); return [b.left - a.right, a.left - c.right]; });
  expect(hit[0]).toBeGreaterThanOrEqual(0); expect(hit[1]).toBeGreaterThanOrEqual(0);
  await page.evaluate(() => showEndCh(2)); await page.waitForTimeout(200);
  const e = await page.evaluate(() => { document.querySelector('#eTitle').scrollIntoView({ block: 'nearest' }); const r = document.querySelector('#eTitle').getBoundingClientRect(); return [r.top, innerHeight - r.bottom]; }); expect(Math.min(...e)).toBeGreaterThanOrEqual(-1);
  expect(await page.evaluate(() => { toast('무지개 볼캡', 'item r5'); return getComputedStyle(document.querySelector('.toast.item')).color; })).toBe('rgb(255, 255, 255)');
  const c = await page.evaluate(() => { const W = buildArena(200, 120), m = (W.box.x0 + W.box.x1) / 2, L = W.crowd.filter(q => q.x < W.box.x0).map(q => m - q.x), R = W.crowd.filter(q => q.x > W.box.x1).map(q => q.x - m); return Math.abs(Math.min(...L) - Math.min(...R)); }); expect(c).toBeLessThan(16);
});
