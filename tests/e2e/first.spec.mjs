import { test, expect, withSave, enterZone, URL_MAIN, MOCK_SB } from './fixtures.mjs';
const NEW = { lv: 1, guide: 0, boriJoined: false };

test('처음 시작: 움직이는 법이 보이고, 필요 없는 버튼은 숨어 있다가 싸워 본 뒤 나옴', async ({ page }) => {
  await withSave(page, URL_MAIN, NEW); await enterZone(page, 0);
  await expect(page.locator('#moveHint')).toBeVisible(); await expect(page.locator('#ctrl .atk.gpulse')).toBeVisible();
  for (const s of ['#bS1', '#bS2', '#bS3', '#bULT', '#bAuto', '#bBuddy']) await expect(page.locator(s)).toBeHidden();
  // 안내가 화면 밖으로 안 나가고 공격 버튼과 안 겹침
  const r = await page.evaluate(() => { const a = document.querySelector('#moveHint b').getBoundingClientRect(), b = document.querySelector('#ctrl .atk').getBoundingClientRect(); return { l: a.left, gap: b.left - a.right }; });
  expect(r.l).toBeGreaterThanOrEqual(8); expect(r.gap).toBeGreaterThan(0);
  await page.evaluate(() => { G.P.y -= 60; }); await expect(page.locator('#moveHint')).toBeHidden();
  await page.evaluate(() => { G.pd.stats.kills = 15; }); await expect(page.locator('#bAuto')).toBeVisible(); await expect(page.locator('#toasts')).toContainText('AUTO를 누르면');
});

test('「배우기」 버튼을 누르면 바로 배우고 → 써 보면 츄러스 → 카드 버튼으로 장비 창 → 장착 → 강화까지 이어짐', async ({ page }) => {
  await withSave(page, URL_MAIN, Object.assign({}, NEW, { guide: 1 })); await enterZone(page, 0);
  await page.evaluate(() => { G.enemies = []; G.spawnT = 999; G.pd.gold = 1000; });
  await expect(page.locator('#bS1.can')).toBeVisible(); await page.locator('#bS1').dispatchEvent('pointerdown');
  await expect(page.locator('#guide')).toContainText('첫 걸음 3/7'); expect(await page.evaluate(() => [G.pd.skills.smash, G.pd.sp])).toEqual([1, 0]);
  await page.locator('#bS1').dispatchEvent('pointerdown'); await expect(page.locator('#guide')).toContainText('츄러스를 무기로 끼기');
  await page.click('#guide .ggo'); await expect(page.locator('#eqgrid [data-v="churros"].gpulse')).toBeInViewport();
  await page.click('#eqgrid [data-v="churros"]'); await page.click('.invdet [data-m="equip"].gpulse');
  await expect(page.locator('.egbtn.gpulse')).toBeInViewport(); await page.click('.egbtn');
  await expect.poll(() => page.evaluate(() => G.pd.guide)).toBe(5); expect(await page.evaluate(() => G.pd.eq.weapon)).toBe('churros');
});

test('1장 첫 회차에 쓰러지면: 골드 그대로·보스 체력 그대로·오기로 세짐, 깬 뒤엔 예전대로', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 5, gold: 1000, guide: 99 }); await enterZone(page, 1);
  const r = await page.evaluate(async () => {
    const a0 = G.st.atk; G.enemies = []; G.zoneKills = 99; updateQuest(); const b = G.boss; b.hp = Math.round(b.maxHp / 2); const h = b.hp;
    G.P.inv = 0; hurtPlayer(1, { hpFrac: 5, force: 1 }); await new Promise(r => setTimeout(r, 900));
    const txt = document.querySelector('#death p').textContent; document.querySelector('#reviveBtn').click();
    return { a0, a1: G.st.atk, gold: G.pd.gold, same: G.boss.hp === h, grit: G.pd.grit, txt, taken: G.st.taken }; });
  expect(r.txt).toContain('오기 1단계'); expect(r.gold).toBe(1000); expect(r.same).toBe(true); expect(r.a1).toBe(Math.round(r.a0 * 1.25)); expect(r.taken).toBeCloseTo(0.88);
  await expect(page.locator('#buffHud')).toContainText('오기 1단계');
  const q = await page.evaluate(() => { G.pd.cleared = 1; G.pd.grit = undefined; G.P.inv = 0; calcStats(); G.boss.hp = 10; hurtPlayer(1, { hpFrac: 5, force: 1 }); respawn(); return { gold: G.pd.gold, full: G.boss.hp === G.boss.maxHp, grit: !!G.pd.grit }; });
  expect(q).toEqual({ gold: 900, full: true, grit: false });
});

test('1장 첫 회차: 더 센 장비를 주우면 바로 낌, 깬 뒤엔 가방에만', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 5, guide: 99 }); await enterZone(page, 1);
  expect(await page.evaluate(() => { giveItem('churros'); return G.pd.eq.weapon; })).toBe('churros'); await expect(page.locator('#toasts')).toContainText('바로 착용');
  expect(await page.evaluate(() => { G.pd.cleared = 1; giveItem('cap_pink'); return [G.pd.eq.hat, !!G.pd.inv.cap_pink, G.pd.newItem]; })).toEqual(['cap_grey', true, true]);
});

test('처음 온 사람 기록: 시작·필드·처치 단계를 보내고, 하던 사람은 안 보냄', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.addInitScript(() => { const ua = navigator.userAgent.replace(/Headless/i, ''); Object.defineProperty(navigator, 'userAgent', { get: () => ua }); });
  await page.goto(URL_MAIN); await page.evaluate(MOCK_SB); await page.evaluate(() => { window.__st = []; __rpc.hb_step = a => { __st.push(a.p); return true; }; });
  await page.click('#tNew'); await page.waitForFunction(() => JSON.parse(localStorage.getItem('hb_steps')).s.start != null);
  await page.evaluate(() => { endCut(); }); await page.waitForFunction(() => G.state === 'play');
  await page.evaluate(() => { const e = spawnEnemy('slime', G.P.x + 20, G.P.y); dealDamage(e, 1e6, {}); });
  await expect.poll(() => page.evaluate(() => Object.keys((__st.at(-1) || { s: {} }).s)), { timeout: 12000 }).toEqual(expect.arrayContaining(['lobby', 'start', 'field', 'kill1']));
  const last = await page.evaluate(() => __st.at(-1)); expect(last.src).toBe('direct'); expect(last.last.lv).toBe(1); expect(JSON.stringify(last).length).toBeLessThan(600);
  // 예전부터 하던 사람
  await page.evaluate(() => { ST = null; localStorage.removeItem('hb_steps'); const pd = Object.assign(newPD(), { lv: 30, cleared: 2, guide: 99, boriJoined: true }); localStorage.setItem(SAVEKEY, JSON.stringify(pd)); });
  await page.reload(); await page.waitForTimeout(400); expect(await page.evaluate(() => JSON.parse(localStorage.getItem('hb_steps')).off)).toBe(1);
});
