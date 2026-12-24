import { test, expect, URL_MAIN, withSave, enterZone, tap } from './fixtures.mjs';

// 노래·소리 크기 (12/24 「게임 완성도」): 장마다 다른 노래 + 음악·효과음 따로 조절
const SAVE = { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 0, cleared: 1, intro: true, seen: {} }, ch3: { zone: 0, cleared: 1, intro: true, seen: {} } };

test('노래: 로비·장·보스·탑·던전마다 바뀌고, 보스전이 끝나면 사냥 노래가 이어짐', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await page.mouse.click(5, 5); await page.waitForFunction(() => SND.ac); // 첫 터치에 소리 켜짐
  expect(await page.evaluate(() => SND.songName)).toBe('title');
  const names = []; for (const z of [0, 4, 8]) { await enterZone(page, z); names.push(await page.evaluate(() => SND.songName)); } expect(names).toEqual(['f1', 'f2', 'f3']);
  const r = await page.evaluate(async () => { const n0 = SND.ei; await new Promise(f => setTimeout(f, 700)); const n1 = SND.ei; return { moved: n1 > n0, run: SND.ac.state }; }); if (r.run === 'running') expect(r.moved).toBe(true);
  const back = await page.evaluate(() => { const B = SND.song; SND.ei = B.sec[2][1] + 3; playBgm('boss'); const mid = SND.songName; playBgm('f3'); return { mid, at: SND.ei, want: B.sec[2][1] }; }); expect(back).toEqual({ mid: 'boss', at: back.want, want: back.want });
  await page.evaluate(() => startTower(1)); await page.waitForFunction(() => G.tower && G.state === 'play'); expect(await page.evaluate(() => SND.songName)).toBe('duel');
});

test('설정: 음악·효과음 크기를 따로 — 바로 바뀌고 다음에도 그대로, 꺼져 있으면 올릴 때 켜짐', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE); await page.mouse.click(5, 5); await page.waitForFunction(() => SND.ac);
  const g0 = await page.evaluate(() => [SND.bgmG.gain.value, SND.sfxG.gain.value]);
  await page.click('#tGear'); const box = page.locator('#tsheet .volbox'); await expect(box).toBeVisible(); await expect(box).toContainText('음악'); await expect(box).toContainText('효과음');
  const gap = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), b = r('#tsheet .volbox'), i = r('#tsheet .volbox input'), up = r('#tSnd'), dn = r('#tLang'); return { l: i.left - b.left, t: i.top - b.top, up: b.top - up.bottom, dn: dn.top - b.bottom, h: i.height, w: i.width }; });
  expect(gap.l).toBeGreaterThanOrEqual(10); expect(gap.t).toBeGreaterThanOrEqual(8); expect(gap.up).toBeGreaterThanOrEqual(6); expect(gap.dn).toBeGreaterThanOrEqual(8); expect(gap.h).toBeGreaterThanOrEqual(24); expect(gap.w).toBeGreaterThan(180);
  await box.locator('input').first().fill('0'); let v = await page.evaluate(() => [SND.bgmG.gain.value, SND.sfxG.gain.value]); expect(v[0]).toBe(0); expect(v[1]).toBeCloseTo(g0[1], 5);
  await box.locator('input').nth(1).fill('10'); v = await page.evaluate(() => [SND.bgmG.gain.value, SND.sfxG.gain.value]); expect(v[0]).toBe(0); expect(v[1]).toBeGreaterThan(g0[1] * 1.8);
  expect(await page.evaluate(() => localStorage.getItem('hb_vol'))).toBe('0,10');
  await page.reload(); await page.waitForFunction(() => typeof SND !== 'undefined' && G.state === 'title'); await page.mouse.click(5, 5); await page.waitForFunction(() => SND.ac); expect(await page.evaluate(() => [SND.vol, SND.bgmG.gain.value])).toEqual([[0, 10], 0]);
  // 소리가 꺼져 있을 때 막대를 올리면 켜짐
  await tap(page, '#tSnd'); expect(await page.evaluate(() => SND.on)).toBe(false); await page.locator('#tsheet .volbox input').first().fill('5'); expect(await page.evaluate(() => SND.on)).toBe(true); await expect(page.locator('#tSnd .tget')).toHaveText('ON');
  await page.evaluate(() => lobbyMenu('info')); await expect(page.locator('#menu .volbox')).toBeVisible(); await page.locator('#menu .volbox input').first().fill('8'); expect(await page.evaluate(() => SND.vol)).toEqual([8, 10]);
});
