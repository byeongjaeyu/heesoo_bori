import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

const SK = { smash: 5, nag: 5, flash: 5, menhera: 4 };
const BASE = { lv: 50, cleared: 3, boriJoined: true, skills: SK };
const ALL = Object.assign({}, BASE, { ch2: { zone: 4, cleared: 1, intro: 1 }, ch3: { zone: 8, cleared: 1, intro: 1 }, ch4: { zone: 12, cleared: 1, intro: 1 }, ch5: { zone: 16, cleared: 1, intro: 1, sword: 1 } });
const spawn = page => page.evaluate(() => { G.enemies = []; for (let i = 0; i < 5; i++) { const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 20 + i * 5, G.P.y + (i % 2 ? 6 : -6)); e.spawnT = 0; e.hp = e.maxHp = 1e9; } });

test('스킬 진화: 장을 안 깼으면 기본형 · 스킬 탭에 「N장을 깨면」 안내', async ({ page }) => {
  await withSave(page, URL_MAIN, BASE);
  await enterZone(page, 1);
  await expect(page.locator('#bS1 small')).toHaveText('스매싱');
  await spawn(page);
  await page.evaluate(() => { G.P.mp = G.st.mp; trySkill('smash'); });
  expect(await page.evaluate(() => [G.fx.some(f => f.k === 'slap'), G.fx.some(f => f.k === 'rodswing')])).toEqual([true, false]);
  await page.evaluate(() => openMenu('skill'));
  await expect(page.locator('.card .evo:not(.on)')).toHaveCount(4);
  await expect(page.locator('.card .evo').first()).toContainText('2장을 깨면');
});

test('스킬 진화: 2~5장 클리어 → 월척 스매싱·우천취소·금지령·5분만 더, 스킬 탭에서 기본형으로', async ({ page }) => {
  await withSave(page, URL_MAIN, ALL);
  await enterZone(page, 1);
  await expect(page.locator('#bS1 small')).toHaveText('월척');
  await expect(page.locator('#bS1')).toHaveClass(/evo/);
  await spawn(page);
  const r = await page.evaluate(() => {
    G.P.mp = 999; G.st.mp = 999; trySkill('smash'); const rod = G.fx.some(f => f.k === 'rodswing');
    trySkill('flash'); const cloud = G.fx.some(f => f.k === 'raincloud');
    trySkill('nag'); const ok = G.projs.some(p => p.okBird && p.confuse);
    return [rod, cloud, ok];
  });
  expect(r).toEqual([true, true, true]);
  // 5분만 더: 멘헤라 뒤 잠듦
  await page.evaluate(() => { G.P.mp = 999; trySkill('menhera'); });
  await page.waitForFunction(() => G.ult && G.ult.applied, null, { timeout: 4000 });
  expect(await page.evaluate(() => G.enemies.filter(e => !e.dead).every(e => e.sleep > 0))).toBe(true);
  // PvP 에선 기본형
  expect(await page.evaluate(() => { const pv = G.pvp; G.pvp = { opp: {} }; const v = skEvo(G.pd, 'smash'); G.pvp = pv; return v; })).toBe(false);
  // 스킬 탭: 진화형 → 기본형
  await page.evaluate(() => openMenu('skill'));
  await expect(page.locator('.card .evo.on')).toHaveCount(4);
  await page.click('[data-m="evo"][data-v="smash"]');
  expect(await page.evaluate(() => [G.pd.evoOff.smash, skEvo(G.pd, 'smash')])).toEqual([1, false]);
  await expect(page.locator('[data-m="evo"][data-v="smash"]')).toHaveText('기본형');
  await page.click('#menu [data-m="close"]');
  await expect(page.locator('#bS1 small')).toHaveText('스매싱');
});
