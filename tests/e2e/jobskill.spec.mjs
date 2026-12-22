import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, sk: { smash: 5, nag: 5, flash: 5, menhera: 4, bark: 5, zoomies: 3 } };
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

test('직업 전용 시스템: 새신부 보호막 · 낚시왕 챔질 · 커리어우먼 야근 · 응원단장 떼창, 광장에선 못 씀', async ({ page }) => {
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
  // 광장에선 못 씀 (PvP 에선 12/22부터 씀)
  expect(await page.evaluate(() => { G.P.cds.job = 0; G.P.mp = G.st.mp; const pz = G.plaza; G.plaza = {}; tryJob(); const on = jobOn(); G.plaza = pz; const cd = G.P.cds.job, pv = G.pvp; G.pvp = { opp: {} }; const on2 = jobOn(); G.pvp = pv; return [cd, on, on2]; })).toEqual([0, false, true]);
});

test('직업 탭: 전용 스킬·시스템 설명', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'fish' }));
  await enterZone(page, 1);
  await page.evaluate(() => openMenu('job'));
  await expect(page.locator('.jobc .jrow.jsk')).toHaveCount(10);
  await expect(page.locator('.jobc.on')).toContainText('챔질');
  await expect(page.locator('.jobc.on')).toContainText('손맛 게이지');
});

test('직업 칸 (12/17): 장비 탭 부위 고르기에 「직업」 칸 · 누르면 상징 카드 (사원증 없이도 효과)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, job: 'career' });
  await enterZone(page, 0);
  await page.evaluate(() => openMenu('equip'));
  const tile = page.locator('.eqpick .eqp.job');
  await expect(tile).toBeVisible(); await expect(page.locator('.eqpick:not(.b) .eqp')).toHaveCount(8);
  await tile.click();
  await expect(page.locator('.jslotc')).toContainText('명함 지갑');
  await expect(page.locator('.jslotc')).toContainText('공격 속도 +20%');
  expect(await page.evaluate(() => [G.st.rateMul, G.st.pierce])).toEqual([1.2, 3]);
  await page.screenshot({ path: 'test-results/jobslot.png' });
  await page.click('.eqdet [data-m="tab"][data-v="job"]');
  await expect(page.locator('.jobc.on .jslot')).toContainText('명함 지갑');
});

// 12/21 사용자 「커리어우먼은 장거리 관통이 매력인데 검 끼면 멀리 안 나감 — 직업이 무기에 따라 모순 없게」
test('커리어우먼: 근접 무기를 껴도 명함 투척(관통 3) · 커리어우먼 동료도 명함 · 응원단장 보리 없으면 셀프 응원', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'career', inv: { fist: 1, rb_mop: 1 }, eq: { weapon: 'rb_mop' } }));
  await enterZone(page, 1);
  const r = await page.evaluate(() => {
    G.enemies = []; for (let i = 0; i < 4; i++) { const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 40 + i * 22, G.P.y); e.spawnT = 0; e.hp = e.maxHp = 1e9; }
    G.P.fx = 1; G.P.fy = 0; G.P.atkCd = 0; G.projs = []; INP.atk = true; return [G.st.weapon.style, G.st.weapon.reach, ITEMS.rb_mop.w.style];
  });
  expect(r).toEqual(['throw', 120, 'swing']);
  await page.waitForFunction(() => G.projs.some(p => p.k === 'card' && p.mine && p.pierce === 3), null, { timeout: 3000 });
  await page.evaluate(() => { INP.atk = false; });
  await page.waitForFunction(() => G.enemies.filter(e => e.hp < e.maxHp).length >= 3, null, { timeout: 3000 }); // 일직선 3마리 관통
  await page.evaluate(() => openMenu('equip'));
  await page.locator('[data-m="invsel"][data-v="rb_mop"]').click();
  await expect(page.locator('.invdet')).toContainText('명함 사거리 120');
  await page.evaluate(() => closeMenu());
  // 커리어우먼 동료(스냅샷 w.style throw)는 명함을 던짐
  const bud = await page.evaluate(() => {
    G.projs = []; const t = G.enemies.find(e => !e.dead); G.buddy = { x: t.x - 60, y: t.y, t: 0, ang: 0, mv: 0, atkCd: 0, side: 0, snap: { atk: 500, job: 'career', w: { id: 'rb_mop', mul: 1, rate: 2, reach: 120, arc: 0, style: 'throw' } }, nick: 'x', flash: 0, spawnT: 0, stun: 0, dead: false, cast: null };
    G.pd.buddy = { nick: 'x', left: 600, day: todayKey(), snap: G.buddy.snap }; buddyUpdate(0.016); return G.projs.filter(p => p.k === 'card').map(p => p.pierce);
  });
  expect(bud).toEqual([3]);
  // 응원단장: 보리가 없으면 응원 콤보가 셀프 응원(4초 공격 +20%)
  const sc = await page.evaluate(() => { G.buddy = null; G.pd.job = 'cheer'; calcStats(); const a0 = G.st.atk; if (G.bori) G.bori.hidden = true; G.P.combo = 11; const e = G.enemies.find(x => !x.dead); dealDamage(e, 1, { hee: 1 }); return [!!G.P.buffs.selfcheer, Math.round(G.st.atk / a0 * 100) / 100]; });
  expect(sc).toEqual([true, 1.2]);
});

// 12/21 사용자 「이제 직업 전부 메리트 사는 거 맞아?」 — 시뮬레이션으로 커리어우먼·새신부·응원단장 올림
test('직업 균형: 커리어우먼 쿨타임·야근 · 새신부 보스 퍼센트 피해 -25%·MP 회복 · 타워에선 직업 골드 없음 · 던지는 무기 자동사냥은 근접 스킬 때 붙음', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'career' }));
  await enterZone(page, 1);
  const c = await page.evaluate(() => {
    G.pd.job = null; calcStats(); const cd0 = G.st.cdMul; G.pd.job = 'career'; calcStats(); const cd1 = G.st.cdMul;
    G.P.cds.job = 0; G.P.mp = G.st.mp; tryJob(); G.P.cds.smash = 2; const r = jobCdRate(); for (let i = 0; i < 30; i++) updatePlayer(1 / 60);
    return [Math.round(cd1 / cd0 * 100) / 100, r, Math.round(G.P.cds.smash * 10) / 10];
  });
  expect(c).toEqual([0.85, 2, 1]); // 0.5초에 1초 줄어듦
  // 던지는 무기: 낚시왕(참돔 싸대기 = 붙어야 맞음)은 준비되면 붙고, 아니면 거리를 둠 · 커리어우먼(결재 도장 = 사거리 130)은 안 붙고 멀리서 바로 씀 (12/22)
  const dv = await page.evaluate(() => {
    const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 70, G.P.y); G.enemies = [e]; e.spawnT = 0; e.hp = e.maxHp = 1e9; G.drops = []; G.pd.eq.weapon = addItem(G.pd, 'pv_ring'); G.pd.skills = Object.assign({}, G.pd.skills, { smash: 5, flash: 5 });
    const set = (job, cds, d) => { G.pd.job = job; delete G.P.buffs.overtime; delete G.P.buffs.tired; calcStats(); G.P.hp = G.st.hp; G.P.mp = G.st.mp; G.P.castT = 0; G.P.cds = cds; G.P.x = e.x - d; G.auto = true; autoTick(1 / 60); };
    set('fish', {}, 70); const toward = G.autoMove && G.autoMove[0] > 0.5; set('fish', { smash: 9, flash: 9, nag: 9, menhera: 9 }, 30); const away = G.autoMove && G.autoMove[0] < 0;
    set('career', { nag: 9, menhera: 9 }, 70); for (let i = 0; i < 90 && !(G.P.cds.smash > 0); i++) autoTick(1 / 60); const far = G.P.cds.smash > 0 && Math.abs(G.P.x - e.x) > 60; G.auto = false; return [toward, away, far];
  });
  expect(dv).toEqual([true, true, true]);
  // 새신부: 보스 퍼센트 피해(던전 3번부터)·필살기 피해 -25%
  const b = await page.evaluate(() => {
    G.pd.job = 'bride'; calcStats(); G.P.hp = G.st.hp; G.P.shield = 0; G.P.vowT = 0; G.P.inv = 0;
    const hp0 = G.P.hp; hurtPlayer(100, { pct: 0.1, atk: 100, noKb: 1, x: G.P.x, y: G.P.y }); const r1 = (hp0 - G.P.hp) / G.st.hp;
    G.P.hp = G.st.hp; G.P.inv = 0; G.P.shield = 0; hurtPlayer(1, { hpFrac: 0.5, force: 1, noKb: 1, x: G.P.x, y: G.P.y }); const r2 = (G.st.hp - G.P.hp) / G.st.hp;
    G.P.mp = 0; G.P.hp = G.st.hp - 1; G.P.regT = 0; for (let i = 0; i < 6 * 60; i++) jobTick(1 / 60);
    return [r1 > 0.066 && r1 < 0.084, Math.round(r2 * 100), G.P.mp > 0];
  });
  expect(b).toEqual([true, 38, true]);
  // 보스 타워에선 낚시왕 월척·결재 도장 골드 없음 (층이 높으면 골드 배수가 너무 커서)
  const g = await page.evaluate(() => {
    G.pd.job = 'fish'; calcStats(); const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 20, G.P.y); e.spawnT = 0; e.boss = true; e.hp = e.maxHp = 1e9;
    G.tower = { f: 99, L: 50, t: 90 }; G.P.taste = 100; const g0 = G.pd.gold; dealDamage(e, 1, {}); const t = G.pd.gold - g0;
    G.tower = null; G.P.taste = 100; const g1 = G.pd.gold; dealDamage(e, 1, {}); return [t, G.pd.gold - g1 > 0];
  });
  expect(g).toEqual([0, true]);
});
