import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

const SAVE = { lv: 50, gold: 500000, stones: 100, cleared: 3, boriJoined: true, job: 'cheer', skills: { smash: 5, nag: 5, flash: 5, menhera: 4, bark: 5, zoomies: 3 } };

test('협동 보스 사냥: 보스 던전 창에 협동 파티 UI · AI 친구 4인 출격 · 파티 HUD · 부활 · MVP 결과', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE);
  await enterZone(page, 1);
  // 보스 던전 입장 창 열기
  await page.evaluate(() => dbossInfo('ev'));
  await expect(page.locator('#dboss')).toBeVisible();
  await expect(page.locator('[data-db="coopHost"]')).toBeVisible();
  await expect(page.locator('[data-db="coopAi"]')).toBeVisible();
  await expect(page.locator('#coopCodeIn')).toBeVisible();

  // AI 친구 4인 협동 출격
  const stones0 = await page.evaluate(() => G.pd.stones || 0);
  await page.locator('[data-db="coopAi"]').click();
  await page.waitForFunction(() => G.dboss && G.coop && G.coop.active && G.boss);
  await expect(page.locator('#coopHud')).toBeVisible();

  const st = await page.evaluate(() => ({
    partyN: G.coop.partyN,
    bots: G.coop.bots.length,
    hpScale: G.coop.hpScale,
    atkBonus: G.coop.atkBonus,
    bossMaxHp: G.boss.maxHp,
    baseHp: DUNGEONS.ev.stat.hp
  }));
  expect(st.partyN).toBe(4);
  expect(st.bots).toBe(3);
  expect(st.hpScale).toBe(2.4);
  expect(st.atkBonus).toBeGreaterThanOrEqual(0.4);
  expect(st.bossMaxHp).toBe(Math.round(st.baseHp * 2.4));

  // 사망 시 파티원이 살아있으므로 즉시 패배하지 않고 8초 부활 대기 진입
  const revived = await page.evaluate(() => {
    G.P.hp = 1; G.P.inv = 0; G.husUsed = true;
    hurtPlayer(999999, null);
    return [!G.dboss.over, G.coop.respawnT > 0];
  });
  expect(revived).toEqual([true, true]);

  // 보스 처치 → MVP 기여도 카드 + 협동 보너스(+20%) 강화석 지급
  await page.evaluate(() => {
    G.coop.respawnT = 0; G.P.hp = G.st.hp;
    G.boss.spawnT = 0;
    dealDamage(G.boss, G.boss.hp + 999999, { trueDmg: 1 });
  });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResS .coopmvp')).toBeVisible();
  await expect(page.locator('#dbossResS .coopmvp')).toContainText('MVP');
  const [stones1, baseRew] = await page.evaluate(() => [G.pd.stones || 0, DUNGEONS.ev.reward.stones]);
  expect(stones1).toBeGreaterThan(stones0 + baseRew);
});
