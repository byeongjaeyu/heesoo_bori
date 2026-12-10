import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, skills: { smash: 5, nag: 5, flash: 5, menhera: 4, bark: 5, zoomies: 3 } };
const spawn = page => page.evaluate(() => { for (let i = 0; i < 6; i++) spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 30 + i * 6, G.P.y + (i % 2 ? 10 : -10)); for (const e of G.enemies) e.spawnT = 0; });

test('직업 전용 스킬: 직업 없으면 버튼 없음 → 개발자 터렛·버그 스택', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE);
  await enterZone(page, 1);
  await expect(page.locator('#bJob')).toBeHidden();
  await page.evaluate(() => { G.pd.job = 'dev'; calcStats(); });
  await expect(page.locator('#bJob')).toBeVisible();
  await expect(page.locator('#bJob small')).toHaveText('핫픽스');
  await spawn(page);
  await page.evaluate(() => { G.P.mp = G.st.mp; });
  await page.locator('#bJob').dispatchEvent('pointerdown');
  await page.waitForFunction(() => G.fx.some(f => f.k === 'turret'));
  await page.waitForFunction(() => G.projs.some(p => p.k === 'bolt'), null, { timeout: 4000 });
  expect(await page.evaluate(() => G.P.cds.job > 0)).toBe(true);
  // 버그 스택: 같은 적을 5번 맞히면 크래시
  const r = await page.evaluate(() => { const e = G.enemies.find(x => !x.dead); e.hp = e.maxHp = 1e9; for (let i = 0; i < 4; i++) dealDamage(e, 1, {}); const b4 = e.bug; dealDamage(e, 1, {}); return [b4, e.bug, G.fx.some(f => f.k === 'word' && f.txt === '크래시!')]; });
  expect(r).toEqual([4, 0, true]);
});

test('직업 전용 시스템: 새신부 보호막 · 낚시왕 챔질 · 커리어우먼 야근 · 응원단장 떼창, PvP에서도 활성', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'bride' }));
  await enterZone(page, 1);
  await page.waitForFunction(() => G.P.shield > 0);
  const sh = await page.evaluate(() => { const s0 = G.P.shield, hp0 = G.P.hp; G.P.inv = 0; hurtPlayer(10, null); return [s0 > G.P.shield, G.P.hp === hp0]; });
  expect(sh).toEqual([true, true]);
  // 낚시왕: 멀리 있는 정예를 끌어당김
  const pull = await page.evaluate(() => { G.pd.job = 'fish'; calcStats(); G.enemies = []; const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 120, G.P.y); e.spawnT = 0; e.elite = true; e.hp = e.maxHp = 1e9; G.P.mp = G.st.mp; tryJob(); return Math.hypot(e.x - G.P.x, e.y - G.P.y); });
  expect(pull).toBeGreaterThan(100);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => { const e = G.enemies[0]; return Math.hypot(e.x - G.P.x, e.y - G.P.y); })).toBeLessThan(40);
  // 커리어우먼: 야근 모드 → 공격 속도 2배
  expect(await page.evaluate(() => { G.pd.job = 'career'; calcStats(); G.P.cds.job = 0; G.P.mp = G.st.mp; tryJob(); return [jobRate(), !!G.P.buffs.overtime]; })).toEqual([2, true]);
  // 응원단장: 떼창 → 보리 공격 배수 2배
  const ch = await page.evaluate(() => { delete G.P.buffs.overtime; G.pd.job = 'cheer'; calcStats(); const b0 = G.st.boriMul; G.P.cds.job = 0; G.P.mp = G.st.mp; tryJob(); return Math.round(G.st.boriMul / b0 * 100) / 100; });
  expect(ch).toBe(2);
  // PvP 에선 직업 스킬 활성화 (광장에서만 숨김)
  expect(await page.evaluate(() => { G.P.cds.job = 0; G.P.mp = G.st.mp; const pv = G.pvp; G.pvp = { opp: {} }; const onPvp = jobOn(); tryJob(); const cdPvp = G.P.cds.job; G.pvp = pv; G.plaza = true; const onPlaza = jobOn(); G.plaza = false; return [onPvp, cdPvp > 0, onPlaza]; })).toEqual([true, true, false]);
});

test('직업 탭: 전용 스킬·시스템 설명 · 3갈래 특성 선택', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'dev' }));
  await enterZone(page, 1);
  await page.evaluate(() => openMenu('job'));
  await expect(page.locator('.jobc .jrow.jsk')).toHaveCount(10);
  await expect(page.locator('.jobc.on')).toContainText('핫픽스');
  await expect(page.locator('.jobc.on .jtalb')).toHaveCount(3);
  await page.locator('.jobc.on .jtalb').first().click();
  expect(await page.evaluate(() => G.pd.jobTal?.dev)).toBe('a');
  await expect(page.locator('.jobc.on .jtalb').first()).toHaveClass(/on/);
});

test('직업별 4스킬 HUD 리워크 & 시전', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'dev' }));
  await enterZone(page, 1);
  await expect(page.locator('#bS1 small')).toHaveText('강제푸시');
  await expect(page.locator('#bS2 small')).toHaveText('코드리뷰');
  await expect(page.locator('#bS3 small')).toHaveText('서버다운');
  await expect(page.locator('#bULT small')).toHaveText('프로덕션');
  await spawn(page);
  await page.evaluate(() => { G.P.mp = G.st.mp; G.P.ult = 100; });
  await page.evaluate(() => { trySkill('smash'); trySkill('nag'); trySkill('flash'); });
  const cds = await page.evaluate(() => [G.P.cds.smash > 0, G.P.cds.nag > 0, G.P.cds.flash > 0]);
  expect(cds).toEqual([true, true, true]);
  // 직업 바꾸면 HUD 스킬 이름도 즉시 변경
  await page.evaluate(() => { G.pd.job = 'bride'; calcStats(); });
  await expect(page.locator('#bS1 small')).toHaveText('부케강타');
  await expect(page.locator('#bULT small')).toHaveText('평생잘해');
});

test('보리 유대 게이지「보리 주세요!!」& 직업 연계 · 보리 탭 쓰다듬기/간식/스타일', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'cheer', foods: { popcorn: 2 } }));
  await enterZone(page, 1);
  await spawn(page);
  await expect(page.locator('#bBori')).toBeVisible();
  // 유대 게이지 100% 충전 → 보리 주세요!! 발동 → 응원단장 거대 보리 연계 확인
  const fired = await page.evaluate(() => {
    boriChargeBond(100);
    const ready = boriBondReady();
    const ok = tryBoriUlt();
    return [ready, ok, G.bori.bond === 0, G.bori.giantT > 0, !!G.bori.zoom];
  });
  expect(fired).toEqual([true, true, true, true, true]);
  // 메뉴 → 보리 탭: 쓰다듬기 · 간식 · 전투 스타일 전환
  await page.evaluate(() => openMenu('bori'));
  await expect(page.locator('[data-m="bPet"]')).toBeVisible();
  await page.locator('[data-m="bPet"]').click();
  expect(await page.evaluate(() => G.pd.bori?.petN)).toBe(1);
  await page.locator('[data-m="bSnack"]').click();
  expect(await page.evaluate(() => G.pd.foods.popcorn)).toBe(1);
  await page.locator('[data-m="bStyle"][data-v="sup"]').click();
  expect(await page.evaluate(() => G.pd.bori?.style)).toBe('sup');
});

