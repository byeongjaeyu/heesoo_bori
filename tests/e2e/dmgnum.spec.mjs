import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

// 때린 숫자가 안 겹치고 잘 보이게 · 화면 흔들림 거의 없게 (12/27, play/player.js addDmg · draw/render.js drawNum·shakeAmt)
const SAVE = { lv: 50, aw: 60, cleared: 3, boriJoined: true, job: 'career', skills: { fist: 5, smash: 5, nag: 5, flash: 5, menhera: 4 } };

test('쏟아지는 피해: 한 적에 네 줄까지, 줄끼리 안 겹치고 합은 그대로 · 보스가 화면 위쪽이면 옆으로', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE);
  const r = await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; G.pd = loadGame(); startTower(1); for (let i = 0; i < 90; i++) update(1 / 60); const B = G.boss; B.spawnT = 0; G.projs = []; G.fx = []; G.texts = []; B.dn = null;
    const put = (x, y) => { B.x = x; B.y = y; B.dn = null; G.texts = []; }; const out = { sum: 0, max: 0, gap: 99, seen: 0 }; put(G.cam.x + VW / 2, G.cam.y + VH * 0.6); let shown = 0; const seen = new Set();
    for (let i = 0; i < 90; i++) { G.time += 1 / 60; for (const t of G.texts) t.t += 1 / 60; G.texts = G.texts.filter(t => t.t < t.dur); if (i % 2 === 0) { addDmg(B, 1000 + i, i % 4 ? 'crit' : 'dmg', 0); out.sum += 1000 + i; } const L = G.texts.filter(t => t.row != null); for (const t of L) seen.add(t); out.max = Math.max(out.max, L.length); const ys = L.map(t => t.y).sort((a, b) => a - b); for (let k = 1; k < ys.length; k++) out.gap = Math.min(out.gap, ys[k] - ys[k - 1]); renderGame(); }
    for (const t of seen) shown += t.v; out.shown = shown; out.seen = seen.size; out.txt = [...seen][0].txt; out.above = G.texts.every(t => t.y < B.y - B.h);
    put(G.cam.x + VW * 0.6, G.cam.y + 60); addDmg(B, 5000, 'crit', 0); out.side = [Math.abs(G.texts[0].x - B.x) > B.w / 2, G.texts[0].y - DN.gap * (dnRows() - 1) >= G.cam.y + VH * 0.2]; return out; });
  expect(r.shown).toBe(r.sum); expect(r.max).toBeLessThanOrEqual(4); expect(r.gap).toBeGreaterThanOrEqual(8); expect(r.seen).toBeLessThan(30); expect(r.txt).toMatch(/^\d,\d{3}/); expect(r.above).toBe(true); expect(r.side).toEqual([true, true]); expect(errs).toEqual([]);
});

test('화면 흔들림: 평타·스킬·맞을 때는 0, 큰 한 방만 살짝(2칸까지)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE);
  const r = await page.evaluate(() => { window.requestAnimationFrame = () => 0; G.pd = loadGame(); startTower(5); G.auto = true; let n = 0, mx = 0; for (let i = 0; i < 1200; i++) { G.tower.t = 60; if (G.state !== 'play') G.state = 'play'; if (G.boss) G.boss.hp = G.boss.maxHp; G.P.hp = G.st.hp; update(1 / 60); renderGame(); const d = Math.max(Math.abs(G.rcx - Math.round(G.cam.x)), Math.abs(G.rcy - Math.round(G.cam.y))); if (d) n++; mx = Math.max(mx, d); } return { v: [3, 5, 6, 7, 9, 14, 40].map(shakeAmt), part: n / 1200, mx }; });
  expect(r.v.slice(0, 4)).toEqual([0, 0, 0, 0]); expect(r.v[4]).toBeGreaterThan(0); expect(r.v[5]).toBeLessThanOrEqual(2); expect(r.v[6]).toBe(2); expect(r.part).toBeLessThan(0.06); expect(r.mx).toBeLessThanOrEqual(2);
});
