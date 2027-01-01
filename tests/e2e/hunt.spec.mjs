// 사냥터 (12/25 사용자 「사냥터 개념이 무한던전 에버랜드 하나뿐인데 고쳐줘 · 스테이지별 · 신화까지」): 고르는 창 → 사냥 → 도장·터줏대감·몰이 → 나가기 · 마을 표지판 · 장비 상세에서 가기
import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

const SAVE = { lv: 50, aw: 40, cleared: 3, zone: 2, boriJoined: true, gold: 1000, ch2: { zone: 6, cleared: 0, intro: 1, seen: { 4: 1, 5: 1, 6: 1 } }, enh: { goldpan: 20 }, eq: { weapon: 'goldpan', hat: 'cap_grey', armor: 'fleece', shoes: 'sneakers', bag: 'silverbag' }, inv: { goldpan: 1, fist: 1, cap_grey: 1, fleece: 1, sneakers: 1, silverbag: 1 } };

test('고르는 창: 장·스테이지·세기 · 잠긴 곳 · 여백 · 가로로 안 넘침', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE); await tap(page, '#tInf'); await expect(page.locator('#hunt')).toBeVisible();
  await expect(page.locator('.hch.on')).toHaveText('2장'); await expect(page.locator('.hz')).toHaveCount(4); await expect(page.locator('.hz.lock')).toHaveCount(2); await expect(page.locator('.hz.lock').first()).toContainText('STAGE 7을 깨면'); // 2장은 STAGE 5·6 만 깸
  await expect(page.locator('.hgift')).toContainText('낚시터 개근 아이스박스'); await expect(page.locator('.hch:disabled')).toHaveCount(10); await expect(page.locator('.hmd')).toHaveCount(4);
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.hz:not(.lock) .hzp')].every(e => /** @type {HTMLElement} */ (e).style.backgroundImage.includes('data:image')))).toBe(true); // 맵 그림
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), p = r('#hunt .panel'), h = r('#hunt .mhead'), c = r('.hchs'), z = r('.hz'), b = document.querySelector('#huntBody'); return [c.top - h.bottom, z.left - p.left, p.right - z.right, b.scrollWidth - b.clientWidth, [...document.querySelectorAll('.hz')].every(e => e.scrollWidth <= e.clientWidth + 1)]; });
  expect(g[0]).toBeGreaterThanOrEqual(8); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeLessThanOrEqual(1); expect(g[4]).toBe(true);
  await page.click('[data-hunt="m"][data-v="easy"]'); await expect(page.locator('.hmd.on')).toHaveText('순한맛'); await page.screenshot({ path: 'test-results/shots/hunt.png' });
  // 장비 그림을 누르면 상세 (사냥 시작 안 함) → 나오는 곳에서 사냥터 보기
  await page.locator('.hzd span').first().click(); await expect(page.locator('#itd')).toBeVisible(); await expect(page.locator('#itd .itwh')).toContainText('사냥터'); await page.click('#itd [data-itd="hunt"]'); await expect(page.locator('#itd')).toBeHidden(); await expect(page.locator('#hunt')).toBeVisible();
});

test('사냥: 고른 스테이지·세기로 시작 · 모험 진행은 그대로 · 도장 → 사은품 · 5판마다 터줏대감 · 몰이는 쓰러지면 물러남 · 나가면 로비', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE); await tap(page, '#tInf'); await page.click('[data-hunt="ch"][data-v="1"]'); await page.click('[data-hunt="m"][data-v="ramp"]'); await page.click('[data-hunt="go"][data-v="1"]');
  await page.waitForFunction(() => G.state === 'play' && G.inf, null, { timeout: 5000 }); expect(await page.evaluate(() => [G.zone, G.inf.mode, G.pd.zone, G.pd.hunt.z, G.exitOpen])).toEqual([1, 'ramp', 2, 1, false]); await expect(page.locator('#zoneT')).toContainText('사냥터 · 매직랜드'); await expect(page.locator('#questT')).toContainText('도장');
  const r = await page.evaluate(() => {
    const out = {}, kill = () => { const e = G.enemies.find(x => !x.dead && !x.boss) || spawnEnemy('slime', G.P.x + 40, G.P.y); killEnemy(e); }; giveItem.n = 0;
    G.pd.hunt.k = { 1: HUNT.star[2] - 1 }; const st = G.pd.stones || 0; kill(); out.stamp = [huntStars(G.pd, 1), (G.pd.stones || 0) - st >= HUNT.stone[2], ownsDef(G.pd, 'hg_cap')];
    G.inf.n = 4; G.inf.waveKills = HUNT.wave - 1; kill(); out.boss = !!G.boss && G.boss.type === ZONES[1].boss; out.wave = G.inf.wave; const z = G.pd.zone; killEnemy(G.boss); out.after = [G.boss, G.exitOpen, G.pd.zone === z];
    G.inf.wave = 30; const gold = G.pd.gold; G.state = 'dead'; respawn(); out.fall = G.inf.wave; out.gold = G.pd.gold === gold; out.best = [G.pd.infBest, G.pd.hunt.b[1]]; return out;
  });
  expect(r).toEqual({ stamp: [3, true, true], boss: true, wave: 2, after: [null, false, true], fall: 25, gold: true, best: [2, 2] });
  await page.evaluate(() => homeGo()); await page.click('#cfYes'); await page.waitForFunction(() => G.state === 'title' && !G.inf); await expect(page.locator('#toasts')).toContainText('사냥 끝');
  await tap(page, '#tInf'); await expect(page.locator('.hch.on')).toHaveText('1장'); await expect(page.locator('.hmd.on')).toHaveText('몰이'); expect(errs).toEqual([]); // 마지막으로 간 곳부터
});

test('화면을 꺼도 사냥터 몫이 쌓임(세기·도장까지)', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await page.evaluate(() => { startHunt(4, 'easy'); G.auto = true; G.state = 'play'; });
  const r = await page.evaluate(() => { const ok = awayOk(); awayStart(); const L = G.pd.autoAway.h; G.away.t -= 7200e3; const k0 = huntKills(G.pd, 4); awayEnd(); return [ok, L === G.inf.loop, huntKills(G.pd, 4) - k0 > 500, !!G.inf]; }); expect(r).toEqual([true, true, true, true]);
});

test('마을 사냥터 표지판: 가까이 가면 버튼 → 그 장 사냥터 창 → 사냥 시작하면 광장에서 나옴', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB); await page.evaluate(() => { __rows.push({ user_id: 'u-me', nickname: '나', snap: { lv: 50 }, power: 900, rating: 1000, wins: 0, losses: 0 }); PV.me = null; plazaOpen('sea'); });
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 }); await page.evaluate(() => { const D = G.plaza.doors.find(d => d.hunt); G.P.x = D.x + 4; G.P.y = D.y + 12; }); await expect(page.locator('#doorGo')).toHaveText('사냥터'); await page.waitForTimeout(2600); await page.screenshot({ path: 'test-results/shots/hunt-sign.png' });
  await page.click('#doorGo'); await expect(page.locator('#hunt')).toBeVisible(); await expect(page.locator('.hch.on')).toHaveText('2장'); await page.click('[data-hunt="go"][data-v="4"]'); await page.waitForFunction(() => G.inf && !G.plaza && G.state === 'play', null, { timeout: 5000 }); expect(await page.evaluate(() => [document.body.classList.contains('inPlaza'), G.zone])).toEqual([false, 4]);
});
