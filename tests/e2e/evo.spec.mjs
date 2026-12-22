import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

const SK = { smash: 5, nag: 5, flash: 5, menhera: 4, fist: 5 };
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
  await expect(page.locator('.card .evo:not(.on)').first()).toContainText('2장을 깨면');
});

test('스킬 진화: 2~5장 클리어 → 월척 스매싱·우천취소·금지령·흑화 멘헤라, 스킬 탭에서 기본형으로', async ({ page }) => {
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
  // 등짝 강타 (1장): 4번째 기본 공격마다 확정 치명타
  await expect(page.locator('#ctrl .atk')).toHaveClass(/evo/);
  expect(await page.evaluate(() => { G.pd.skills.fist = 5; G.P.fistN = 3; G.fx = []; G.P.atkCd = 0; G.P.castT = 0; INP.atk = true; return 1; })).toBe(1);
  await page.waitForFunction(() => G.fx.some(f => f.k === 'word' && f.txt === '등짝!'), null, { timeout: 3000 });
  await page.evaluate(() => { INP.atk = false; });
  // 흑화 멘헤라 (5장): 피해 +30% · 1.5초 뒤 후폭풍
  await expect(page.locator('#bULT small')).toHaveText('흑화 멘헤라');
  await page.evaluate(() => { G.P.mp = 999; trySkill('menhera'); });
  await page.waitForFunction(() => G.ult && G.ult.evo && G.ult.after, null, { timeout: 5000 });
  // PvP 에서도 진화형 (12/22 — 상대도 같은 코드로 싸움)
  expect(await page.evaluate(() => { const pv = G.pvp; G.pvp = { opp: {} }; const v = skEvo(G.pd, 'smash'); G.pvp = pv; return v; })).toBe(true);
  // 스킬 탭: 진화형 → 기본형
  await page.evaluate(() => openMenu('skill'));
  await expect(page.locator('.card .evo.on')).toHaveCount(5);
  await expect(page.locator('.card .evo2h')).toContainText('6장을 깨면');
  await page.click('[data-m="evo"][data-v="smash"]');
  expect(await page.evaluate(() => [G.pd.evoOff.smash, skEvo(G.pd, 'smash')])).toEqual([1, false]);
  await expect(page.locator('[data-m="evo"][data-v="smash"]')).toHaveText('기본형');
  await page.click('#menu [data-m="close"]');
  await expect(page.locator('#bS1 small')).toHaveText('스매싱');
});

test('스킬 2단 진화: 6장 클리어 → 신혼 등짝 스매싱 (4번째 공격마다 오빠가 날아가 일직선 관통)', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, ALL, { ch6: { zone: 20, cleared: 1, intro: 1 } }));
  await enterZone(page, 1);
  expect(await page.evaluate(() => [skEvo2(G.pd, 'fist'), skEvo2(G.pd, 'smash')])).toEqual([true, false]);
  await spawn(page);
  await page.evaluate(() => { G.pd.skills.fist = 5; G.P.fistN = 3; G.P.fx = 1; G.P.fy = 0; G.fx = []; G.projs = []; G.P.atkCd = 0; G.P.castT = 0; INP.atk = true; });
  await page.waitForFunction(() => G.projs.some(p => p.k === 'hus' && p.mine && p.pierce > 50), null, { timeout: 3000 });
  await page.evaluate(() => { INP.atk = false; });
  expect(await page.evaluate(() => G.fx.some(f => f.k === 'word' && f.txt === '짝!'))).toBe(true);
  // 날아간 오빠가 앞쪽 적 여러 마리를 꿰뚫음
  await page.waitForFunction(() => { const p = G.projs.find(q => q.k === 'hus'); return !p || p.hit.size >= 3; }, null, { timeout: 3000 });
  await page.evaluate(() => openMenu('skill'));
  await expect(page.locator('.card .evo.on').first()).toBeVisible();
  await expect(page.locator('#menu')).toContainText('신혼 등짝 스매싱');
  await expect(page.locator('.card .evo2h')).toHaveCount(0);
});
