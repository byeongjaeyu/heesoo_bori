import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

// 때린 숫자는 맞은 적 바로 위 · 화면 흔들림 거의 없게 (12/27, draw/render.js NUM_SZ·shakeAmt)
const SAVE = { lv: 50, aw: 60, cleared: 3, boriJoined: true, job: 'career', skills: { fist: 5, smash: 5, nag: 5, flash: 5, menhera: 4 } };

test('때린 숫자: 맞은 적 바로 위에서 떠오르고, 글씨는 예전보다 조금 크게', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE);
  const r = await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; G.pd = loadGame(); startTower(1); for (let i = 0; i < 90; i++) update(1 / 60); const B = G.boss; B.spawnT = 0; G.projs = []; G.fx = []; const out = [];
    for (const [x, y] of [[0.5, 0.6], [0.6, 0.2], [0.2, 0.5]]) { B.x = G.cam.x + VW * x; B.y = G.cam.y + VH * y; G.texts = []; dealDamage(B, 5000, { noCrit: true }); const t = G.texts[0]; out.push([Math.abs(t.x - B.x), Math.round(B.y - B.h - t.y)]); renderGame(); }
    return { out, sz: [NUM_SZ.dmg, NUM_SZ.crit], one: G.texts.length }; });
  for (const [dx, dy] of r.out) { expect(dx).toBeLessThanOrEqual(3); expect(dy).toBe(2); } expect(r.sz[0]).toBeGreaterThan(5.5); expect(r.sz[0]).toBeLessThan(7); expect(r.sz[1]).toBeLessThan(10); expect(errs).toEqual([]);
});

test('화면 흔들림: 평타·스킬·맞을 때는 0, 큰 한 방만 살짝(2칸까지)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE);
  const r = await page.evaluate(() => { window.requestAnimationFrame = () => 0; G.pd = loadGame(); startTower(5); G.auto = true; let n = 0, mx = 0; for (let i = 0; i < 1200; i++) { G.tower.t = 60; if (G.state !== 'play') G.state = 'play'; if (G.boss) G.boss.hp = G.boss.maxHp; G.P.hp = G.st.hp; update(1 / 60); renderGame(); const d = Math.max(Math.abs(G.rcx - Math.round(G.cam.x)), Math.abs(G.rcy - Math.round(G.cam.y))); if (d) n++; mx = Math.max(mx, d); } return { v: [3, 5, 6, 7, 9, 14, 40].map(shakeAmt), part: n / 1200, mx }; });
  expect(r.v.slice(0, 4)).toEqual([0, 0, 0, 0]); expect(r.v[4]).toBeGreaterThan(0); expect(r.v[5]).toBeLessThanOrEqual(2); expect(r.v[6]).toBe(2); expect(r.part).toBeLessThan(0.06); expect(r.mx).toBeLessThanOrEqual(2);
});
