import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

// 12/21 사용자 「멘헤라 = 대사 좔좔 말고 제자리 정신공격 폭발 · 잔소리 = 대사 말고 악! 장풍」
const SK = { smash: 5, nag: 5, flash: 5, menhera: 4, fist: 5 };
test('잔소리 폭격 = 「악!」 + 장풍(말풍선 없음) · 멘헤라 = 모았다가 희수 자리에서 폭발(대사 없음)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, skills: SK });
  await enterZone(page, 1);
  await page.evaluate(() => { G.enemies = []; for (let i = 0; i < 5; i++) { const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 60 + i * 8, G.P.y + (i % 2 ? 8 : -8)); e.spawnT = 0; e.hp = e.maxHp = 1e9; } });
  const n = await page.evaluate(() => { G.P.mp = 999; G.st.mp = 999; G.bubbles = []; trySkill('nag'); return { w: G.fx.filter(f => f.k === 'word').map(f => f.txt), wave: G.fx.some(f => f.k === 'nagwave'), proj: G.projs.filter(p => p.k === 'nag').length, word: G.projs.some(p => p.k === 'nag' && p.word), bub: G.bubbles.length }; });
  expect(n.w).toContain('악!'); expect(n.wave).toBe(true); expect(n.proj).toBe(9); expect(n.word).toBe(false); expect(n.bub).toBe(0);
  await page.waitForTimeout(150); await page.screenshot({ path: 'test-results/shots/skill-nag.png' });
  const m = await page.evaluate(() => { G.P.mp = 999; trySkill('menhera'); return [!!G.ult, G.ult && G.ult.lines]; });
  expect(m).toEqual([true, undefined]);
  await page.waitForTimeout(500); await page.screenshot({ path: 'test-results/shots/skill-menhera-charge.png' });
  await page.waitForTimeout(650); await page.screenshot({ path: 'test-results/shots/skill-menhera-blast.png' });
  expect(await page.evaluate(() => G.ult && G.ult.applied)).toBe(true);
  await page.waitForFunction(() => !G.ult, null, { timeout: 4000 });
});
