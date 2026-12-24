import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

const plazaIn = async page => {
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { __rows.push({ user_id: 'u-me', nickname: '나', snap: { lv: 30 }, power: 300, rating: 1000, wins: 0, losses: 0 }); PV.me = null; });
};

test('보스 던전: 광장 문 → 에버랜드 광장 → 보스 문 → 입장 창(여백) → 이야기 → 전투 → 클리어 보상, 하루 2번', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 30, cleared: 2, boriJoined: true });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  expect(await page.evaluate(() => [G.plaza.rg, G.plaza.doors.length])).toEqual(['main', 10]);
  // 위쪽 보랏빛 문 → 에버랜드 광장 (따로 채널)
  await page.evaluate(() => { const D = G.plaza.doors[0]; G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('에버랜드 광장으로');
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'ev' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => [G.plaza.ch.topic || G.plaza.ch.name || '', G.plaza.npcs.length, G.zone])).toEqual([expect.stringContaining('ev-1'), 0, 3]);
  await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss-plaza.png' });
  // 보스 문 → 입장 창
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toContainText('보스 문');
  await page.click('#doorGo');
  await expect(page.locator('#dboss')).toBeVisible();
  await expect(page.locator('#dbossBody')).toContainText('오늘 남은 도전 2/2');
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss-info.png' });
  // 도전 → 처음이면 이야기 → 전투
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.pd.dboss.t.ev, G.plaza])).toEqual([1, null]);
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.m.name, G.auto])).toEqual([800000, '보랏빛 마스코트 대마왕', false]);
  // 자동사냥 불가
  await page.evaluate(() => autoToggle());
  expect(await page.evaluate(() => G.auto)).toBe(false);
  // 패턴이 돌아감 (2단계·3단계 전환)
  await page.evaluate(() => { G.P.inv = 99; G.boss.spawnT = 0; G.boss.hp = G.boss.maxHp * 0.5; });
  await page.waitForFunction(() => G.dboss.phase === 1, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.hp = G.boss.maxHp * 0.2; });
  await page.waitForFunction(() => G.dboss.phase === 2, null, { timeout: 5000 });
  await page.waitForTimeout(1500); await page.screenshot({ path: 'test-results/shots/dboss-fight.png' });
  // 쓰러뜨리면 → 첫 클리어: 강화석 250 (12/10부터 전설 확정 없음)
  const [st0, gd0, eel0] = await page.evaluate(() => { G.drops = []; for (const o of G.enemies) if (!o.boss) o.gone = true; return [G.pd.stones, G.pd.gold, G.pd.foods.eel || 0]; });
  await page.evaluate(() => { G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  // 골드: 약속한 50만 + 보스가 떨어뜨린 것까지 바로 들어옴(예전엔 땅에 떨어진 채 사라졌음), 금화는 그림만 날아옴 (12/24)
  const gd = await page.evaluate(() => [G.pd.gold, G.pd.foods.eel || 0, G.drops.length, G.drops.reduce((s, d) => s + d.amt, 0)]); expect(gd[0] - gd0).toBeGreaterThan(530000); expect(gd[1]).toBe(eel0 + 1); expect(gd[2]).toBeGreaterThan(20); expect(gd[3]).toBe(0);
  await page.waitForTimeout(600); await page.screenshot({ path: 'test-results/shots/dboss-coins.png' });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 }); expect(await page.evaluate(() => G.drops.length)).toBe(0); expect(await page.evaluate(() => G.pd.gold)).toBe(gd[0]);
  await expect(page.locator('#dbossResS')).toContainText('첫 클리어');
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('에버랜드 광장으로');
  expect(await page.evaluate(() => G.pd.dboss.clr.ev)).toBe(1);
  expect(await page.evaluate(() => G.pd.stones)).toBeGreaterThanOrEqual(st0 + 250);
  await page.screenshot({ path: 'test-results/shots/dboss-res.png' });
  // 결과 창 여백: 보상 카드 ↔ 버튼, 상자 테두리 ↔ 버튼 (12/8)
  const rg = await page.evaluate(() => { const box = document.querySelector('#dbossRes .dbox').getBoundingClientRect(), c = document.querySelector('#dbossResS .rwcs').getBoundingClientRect(), b = document.querySelector('#dbossRes .tbtns').getBoundingClientRect(); return [b.top - c.bottom, b.left - box.left, box.bottom - b.bottom]; });
  expect(rg[0]).toBeGreaterThanOrEqual(14); expect(rg[1]).toBeGreaterThanOrEqual(14); expect(rg[2]).toBeGreaterThanOrEqual(14);
  // 에버랜드 광장으로 돌아감
  await page.click('[data-dr="plaza"]');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'ev', null, { timeout: 8000 });
  // 두 번째 도전 후엔 오늘 끝
  await page.evaluate(() => { G.pd.dboss.t.ev = 2; dbossInfo('ev'); });
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
});

test('보스 던전: 레벨 30 아래면 도전 못 함 · 로비 도전 탭 바로가기 · 진 보스는 결과에 남은 체력', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 20, cleared: 1 });
  await page.evaluate(MOCK_SB);
  // 도전 시트: 6칸이 두 묶음(매일·언제든)으로 한 화면에 · 보스 던전은 한 칸 → 고르기 화면 (12/22 「너무 많아」)
  await page.click('#tnav [data-nav="play"]');
  const g = await page.evaluate(() => { const p = document.querySelector('#tsheet .tsp[data-nav="play"]'), T = [...p.querySelectorAll('.tmodes')].map(x => x.getBoundingClientRect()), h = [...p.querySelectorAll('.tsec')].map(x => x.getBoundingClientRect()), box = document.querySelector('.tsheet .tsh-box, #tsheet .tsp:not([hidden])').getBoundingClientRect();
    return { n: p.querySelectorAll('.tmode').length, gap: h[1].top - T[0].bottom, head: T[1].top - h[1].bottom, side: T[0].left, scroll: p.scrollHeight - p.clientHeight, w: innerWidth - box.width }; });
  expect(g.n).toBe(6); expect(g.gap).toBeGreaterThanOrEqual(12); expect(g.head).toBeGreaterThanOrEqual(5); expect(g.side).toBeGreaterThanOrEqual(10); expect(g.scroll).toBeLessThanOrEqual(1);
  await page.click('#tDg');
  await expect(page.locator('#tsheet .tsp:not([hidden])')).toHaveAttribute('data-nav', 'dg');
  await expect(page.locator('#tsheet .tdg')).toHaveCount(10);
  const dg = await page.evaluate(() => { const b = [...document.querySelectorAll('.tdg')].map(x => x.getBoundingClientRect()), h = document.querySelector('#tDgBack').getBoundingClientRect(); return { head: b[0].top - h.bottom, side: b[0].left, col: b[1].left - b[0].right, row: b[2].top - b[0].bottom }; });
  expect(dg.head).toBeGreaterThanOrEqual(8); expect(dg.side).toBeGreaterThanOrEqual(10); expect(dg.col).toBeGreaterThanOrEqual(6); expect(dg.row).toBeGreaterThanOrEqual(6);
  await expect(page.locator('#tDboss')).toContainText('Lv30부터');
  await page.click('#tDgBack');
  await expect(page.locator('#tsheet .tsp:not([hidden])')).toHaveAttribute('data-nav', 'play');
  expect(await page.evaluate(() => [fmtGold(4010493050), fmtGold(35801234), fmtGold(150000)])).toEqual(['40.1억', '3,580.1만', '15만']);
  await page.click('#tsheet .tsh-bg', { position: { x: 20, y: 20 } });
  await tap(page, '#tDboss');
  await expect(page.locator('#toasts')).toContainText('레벨 30');
  // 레벨 30 → 직접 전투 시작해 시간 초과
  await page.evaluate(() => { const pd = loadGame(); pd.lv = 30; G.pd = pd; saveGame(); dbossInfo('ev'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  await page.evaluate(() => { G.pd.dboss.seen = { ev: 1 }; });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  await page.evaluate(() => { G.dboss.t = 0.05; });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toHaveText('시간 초과!');
  await expect(page.locator('#dbossResS')).toContainText('남은 도전 1번');
});

test('보스 던전 2: 희수 광장 오른쪽 문 → 바다낚시터 광장 → 대왕 돌돔 (Lv50 + 2장 클리어) · 이야기 · 단계 전환 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 0 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  const dd = await page.evaluate(() => G.plaza.doors.map(d => [d.to, Math.round(d.x - G.world.gate.x), Math.round(d.y - G.world.gate.y)]));
  expect(dd).toEqual([['ev', -80, 36], ['sea', 0, 36], ['ball', 80, 36], ['wed', -80, 102], ['snore', 0, 102], ['bill', 80, 102], ['robo', -80, 168], ['holi', 0, 168], ['bath', 80, 168], ['stor', 0, 234]]); // 12/15 문 6개 → 3개씩 두 줄, 12/23 셋째 줄도 3개, 12/24 넷째 줄 가운데
  await page.evaluate(() => { const D = G.plaza.doors[1]; G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('바다낚시터 광장으로');
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'sea' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => [G.plaza.ch.topic || G.plaza.ch.name || '', G.zone])).toEqual([expect.stringContaining('sea-1'), 5]);
  await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss2-plaza.png' });
  // 2장을 안 깼으면 막힘
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('2장 1번 클리어');
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await expect(page.locator('[data-db="go"]')).toContainText('2장을 1번 깨야');
  await page.evaluate(() => { G.pd.ch2.cleared = 1; saveGame(); dbossInfo('sea'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  await expect(page.locator('#dbossBody')).toContainText('신화 1% · 전설 4%');
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss2-info.png' });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(3500); await page.screenshot({ path: 'test-results/shots/dboss2-story.png' });
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.m.name, G.zone])).toEqual([14000000, 1500, '전설의 대왕 돌돔', 7]);
  await page.evaluate(() => { G.P.inv = 99; G.boss.spawnT = 0; G.boss.hp = G.boss.maxHp * 0.5; });
  await page.waitForFunction(() => G.dboss.phase === 1, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.hp = G.boss.maxHp * 0.2; });
  await page.waitForFunction(() => G.dboss.phase === 2, null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss2-fight.png' });
  await page.evaluate(() => { G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toContainText('전설의 대왕 돌돔 클리어');
  expect(await page.evaluate(() => G.pd.dboss.clr.sea)).toBe(1);
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('바다낚시터 광장으로');
  await page.screenshot({ path: 'test-results/shots/dboss2-res.png' });
  await page.click('[data-dr="plaza"]');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'sea', null, { timeout: 8000 });
});

test('보스 던전 3: 희수 광장 오른쪽 문 → 야구장 광장 → 불펜 대마왕 (Lv50 + 3장 클리어) · 이야기 · 단계 전환 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 1 }, ch3: { zone: 8, cleared: 0 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'ball'); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('야구장 광장으로');
  await page.waitForTimeout(300); await page.screenshot({ path: 'test-results/shots/dboss3-doors.png' });
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'ball' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => G.zone)).toBe(8);
  await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss3-plaza.png' });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('3장 1번 클리어');
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.ch3.cleared = 1; saveGame(); dbossInfo('ball'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss3-info.png' });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(3000); await page.screenshot({ path: 'test-results/shots/dboss3-story.png' });
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.m.name, G.zone])).toEqual([46000000, 2200, '9회말의 불펜 대마왕', 11]);
  // 12/14 퍼센트 피해: 기본 한 대(배수 1) = 최대 HP 6% · 피해 배수 2면 12% (방어력 무시, ±10%)
  const pd = await page.evaluate(() => { const P = G.P, mx = G.st.hp, out = []; for (const k of [1, 2]) { P.hp = mx; P.inv = 0; hurtPlayer(G.boss.atk * k, G.boss); out.push((mx - P.hp) / mx); } P.hp = mx; return out; });
  expect(pd[0]).toBeGreaterThan(0.06 * 0.89); expect(pd[0]).toBeLessThan(0.06 * 1.11);
  expect(pd[1]).toBeGreaterThan(0.12 * 0.89); expect(pd[1]).toBeLessThan(0.12 * 1.11);
  await expect(page.locator('#dbossBody')).toHaveCount(1);
  await page.evaluate(() => { G.P.inv = 99; G.boss.spawnT = 0; G.boss.hp = G.boss.maxHp * 0.5; });
  await page.waitForFunction(() => G.dboss.phase === 1, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.hp = G.boss.maxHp * 0.2; });
  await page.waitForFunction(() => G.dboss.phase === 2, null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss3-fight.png' });
  await page.evaluate(() => { G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toContainText('9회말의 불펜 대마왕 클리어');
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('야구장 광장으로');
  expect(await page.evaluate(() => G.pd.dboss.clr.ball)).toBe(1);
});

test('보스 던전 4: 희수 광장 맨 오른쪽 문 → 웨딩홀 광장 → 7단 웨딩 케이크 대마왕 (Lv50 + 4장 클리어) · 이야기 · 단계 전환 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 1 }, ch3: { zone: 8, cleared: 1 }, ch4: { zone: 12, cleared: 0 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'wed'); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('웨딩홀 광장으로');
  await page.evaluate(() => { G.P.y -= 60; }); await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss4-doors.png' });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'wed'); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'wed' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => G.zone)).toBe(14);
  await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss4-plaza.png' });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('4장 1번 클리어');
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.ch4.cleared = 1; saveGame(); dbossInfo('wed'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss4-info.png' });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(3000); await page.screenshot({ path: 'test-results/shots/dboss4-story.png' });
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.m.name, G.zone])).toEqual([70000000, 3000, '7단 웨딩 케이크 대마왕', 12]);
  await page.evaluate(() => { G.P.inv = 99; G.boss.spawnT = 0; G.boss.hp = G.boss.maxHp * 0.5; });
  await page.waitForFunction(() => G.dboss.phase === 1, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.hp = G.boss.maxHp * 0.2; });
  await page.waitForFunction(() => G.dboss.phase === 2, null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss4-fight.png' });
  await page.evaluate(() => { G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toContainText('7단 웨딩 케이크 대마왕 클리어');
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('웨딩홀 광장으로');
  expect(await page.evaluate(() => G.pd.dboss.clr.wed)).toBe(1);
});

test('보스 던전 5: 희수 광장 맨 오른쪽 문 → 꿈나라 광장 → 오빠 코골이 대마왕 (Lv50 + 5장 클리어) · 퍼센트 피해 · 이야기 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 1 }, ch3: { zone: 8, cleared: 1 }, ch4: { zone: 12, cleared: 1 }, ch5: { zone: 16, cleared: 0, sword: 1 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'snore'); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('꿈나라 광장으로');
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'snore' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => G.zone)).toBe(18);
  await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss5-plaza.png' });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('5장 1번 클리어');
  await expect(page.locator('#dbossBody')).toContainText('최대 HP의 %');
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.ch5.cleared = 1; saveGame(); dbossInfo('snore'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss5-info.png' });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(3000); await page.screenshot({ path: 'test-results/shots/dboss5-story.png' });
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.pct, G.boss.m.name, G.zone])).toEqual([90000000, 3600, 0.08, '오빠 코골이 대마왕', 19]);
  // 보스 탄도 퍼센트 피해 (탄 배수 0.8 → 최대 HP 6.4%)
  const pr = await page.evaluate(() => { const P = G.P, mx = G.st.hp; P.hp = mx; P.inv = 0; G.projs.length = 0; shootAt(G.boss, 'zzz', 0, 1); const p = G.projs[G.projs.length - 1]; hurtPlayer(p.dmg, { pct: p.pct, atk: p.patk, noKb: 1 }); const r = (mx - P.hp) / mx; P.hp = mx; G.projs.length = 0; return r; });
  expect(pr).toBeGreaterThan(0.064 * 0.89); expect(pr).toBeLessThan(0.064 * 1.11);
  await page.evaluate(() => { G.P.inv = 99; G.boss.spawnT = 0; G.boss.hp = G.boss.maxHp * 0.5; });
  await page.waitForFunction(() => G.dboss.phase === 1, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.hp = G.boss.maxHp * 0.2; });
  await page.waitForFunction(() => G.dboss.phase === 2, null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss5-fight.png' });
  await page.evaluate(() => { G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toContainText('오빠 코골이 대마왕 클리어');
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('꿈나라 광장으로');
  expect(await page.evaluate(() => G.pd.dboss.clr.snore)).toBe(1);
});

test('보스 던전 6: 희수 광장 아래 줄 오른쪽 문 → 파리 광장 → 신혼여행 카드값 대마왕 (Lv50 + 6장 클리어) · 불멸 0.5% · 이야기 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 1 }, ch3: { zone: 8, cleared: 1 }, ch4: { zone: 12, cleared: 1 }, ch5: { zone: 16, cleared: 1, sword: 1 }, ch6: { zone: 20, cleared: 0 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { G.P.x = G.world.gate.x; G.P.y = G.world.gate.y + 150; }); await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss6-doors.png' });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'bill'); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('파리 광장으로');
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'bill' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => G.zone)).toBe(22);
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('6장 1번 클리어');
  await expect(page.locator('#dbossBody')).toContainText('불멸 「평생 서약 세트」 · 클리어마다 0.5%');
  await expect(page.locator('#dbossBody .dbsec.imm')).toContainText('4번 옷·신발');
  await expect(page.locator('#dbossBody .dbsec.imm .dbit')).toHaveCount(2);
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.ch6.cleared = 1; saveGame(); dbossInfo('bill'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss6-info.png', fullPage: true });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss6-story.png' });
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.pct, G.boss.m.name, G.zone])).toEqual([110000000, 4200, 0.09, '신혼여행 카드값 대마왕', 20]);
  await page.evaluate(() => { G.P.inv = 99; G.boss.spawnT = 0; G.boss.hp = G.boss.maxHp * 0.5; });
  await page.waitForFunction(() => G.dboss.phase === 1, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.hp = G.boss.maxHp * 0.2; });
  await page.waitForFunction(() => G.dboss.phase === 2, null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss6-fight.png' });
  // 불멸이 나오게 (굴림 0.001)
  await page.evaluate(() => { const R = dbossRoll; window.dbossRoll = (pd, id) => R(pd, id, 0.001); G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toContainText('신혼여행 카드값 대마왕 클리어');
  await expect(page.locator('#dbossRes .dbgot.r6')).toBeVisible();
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('파리 광장으로');
  await page.screenshot({ path: 'test-results/shots/dboss6-imm.png' });
  const got = await page.evaluate(() => Object.keys(G.pd.inv).filter(k => ITEMS[k].rar === 6).map(k => defOf(k)));
  expect(got.length).toBe(1); expect(['pv_ring', 'pv_bag']).toContain(got[0]);
});

test('보스 던전 7: 희수 광장 셋째 줄 문 → 신혼집 광장 → 낚싯줄 먹은 로봇청소기 대마왕 (Lv50 + 7장 클리어) · 이야기 · 흡입 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: { zone: 4, cleared: 1 }, ch3: { zone: 8, cleared: 1 }, ch4: { zone: 12, cleared: 1 }, ch5: { zone: 16, cleared: 1, sword: 1 }, ch6: { zone: 20, cleared: 1 }, ch7: { zone: 25, cleared: 0 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { G.P.x = G.world.gate.x; G.P.y = G.world.gate.y + 200; }); await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss7-doors.png' });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'robo'); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('신혼집 광장으로');
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'robo' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => [G.zone, G.world.theme])).toEqual([27, 'kitchen']);
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('7장 1번 클리어');
  await expect(page.locator('#dbossBody .dbsec.imm')).toHaveCount(0);
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.ch7.cleared = 1; saveGame(); dbossInfo('robo'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss7-info.png', fullPage: true });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss7-story.png' });
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.pct, G.boss.m.name, G.zone])).toEqual([130000000, 4800, 0.1, '낚싯줄 먹은 로봇청소기 대마왕', 26]);
  // 흡입: 끌려감
  const pulled = await page.evaluate(() => { G.P.inv = 99; const B = G.boss; B.spawnT = 0; B.st = 'roam'; B.stT = 0; B.cyc = 4; G.P.x = B.x + 120; G.P.y = B.y; const d0 = 120; for (let i = 0; i < 30; i++) update(1 / 30); return [B.st, d0 - Math.hypot(G.P.x - B.x, G.P.y - B.y)]; });
  expect(pulled[0]).toBe('suck'); expect(pulled[1]).toBeGreaterThan(10);
  await page.evaluate(() => { G.boss.hp = G.boss.maxHp * 0.5; });
  await page.waitForFunction(() => G.dboss.phase === 1, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.hp = G.boss.maxHp * 0.2; });
  await page.waitForFunction(() => G.dboss.phase === 2, null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss7-fight.png' });
  await page.evaluate(() => { G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toContainText('낚싯줄 먹은 로봇청소기 대마왕 클리어');
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('신혼집 광장으로');
  expect(await page.evaluate(() => G.pd.dboss.clr.robo)).toBe(1);
});

test('보스 던전 8: 희수 광장 셋째 줄 가운데 문 → 설날 마당 광장 → 명절 잔소리 대마왕 (Lv50 + 8장 클리어) · 이야기 · 질문 타임 · 한숨 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const C = z => ({ zone: z, cleared: 1 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25), ch8: { zone: 29, cleared: 0 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { G.P.x = G.world.gate.x; G.P.y = G.world.gate.y + 200; }); await page.waitForTimeout(400); await page.screenshot({ path: 'test-results/shots/dboss8-doors.png' });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'holi'); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('설날 마당 광장으로');
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'holi' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => [G.zone, G.world.theme])).toEqual([32, 'yut8']);
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('8장 1번 클리어');
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.ch8.cleared = 1; saveGame(); dbossInfo('holi'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss8-info.png' });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: 'test-results/shots/dboss8-story.png' });
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.pct, G.boss.m.name, G.zone])).toEqual([155000000, 5400, 0.11, '명절 잔소리 대마왕', 31]);
  await page.evaluate(() => { window.__upd = update; window.update = () => { }; G.dboss.ult = { el: 0, next: 1e9, cur: null, half50: true, enr: true }; G.P.inv = 0; G.P.hp = G.st.hp; });
  // 질문 타임: 맞는 대답 칸이면 피해 없음, 틀린 칸이면 최대 HP 비율 피해
  const ask = await page.evaluate(() => { const run = good => { const B = G.boss; G.enemies = [B]; G.projs = []; G.fx = []; B.spawnT = 0; B.st = 'roam'; B.stT = 0; B.cyc = 4; G.P.hp = G.st.hp; G.P.inv = 0; G.P.shield = 0; __upd(1 / 60); const Z = B.zones, z = Z.find(q => !!q.ok === good), st = B.st, n = Z.length; for (let i = 0; i < 200 && B.zones; i++) { G.P.x = z.x; G.P.y = z.y; G.P.inv = 0; __upd(1 / 60); } return [st, n, Math.round((1 - G.P.hp / G.st.hp) * 100)]; }; return [run(true), run(false)]; });
  expect(ask[0]).toEqual(['ask', 3, 0]); expect(ask[1][2]).toBeGreaterThanOrEqual(20); expect(ask[1][2]).toBeLessThanOrEqual(32);
  await page.evaluate(() => { const B = G.boss; G.fx = []; B.st = 'roam'; B.stT = 0; B.cyc = 4; G.P.x = B.x; G.P.y = B.y + 90; G.P.inv = 99; for (let i = 0; i < 70; i++) __upd(1 / 60); renderGame(); }); await page.waitForTimeout(1600); await page.screenshot({ path: 'test-results/shots/dboss8-ask.png' });
  // 한숨: 밀려나고, 보스 곁(초록)이면 안전 · 밖이면 큰 피해
  const sigh = await page.evaluate(() => { const run = near => { const B = G.boss; B.hp = B.maxHp * 0.5; B.ph = 1; G.enemies = [B]; G.projs = []; G.fx = []; B.x = G.world.W / 2; B.y = 380; B.st = 'roam'; B.stT = 0; B.cyc = 6; G.P.x = B.x + 60; G.P.y = B.y; G.P.hp = G.st.hp; G.P.shield = 0; __upd(1 / 60); const st = B.st, x0 = G.P.x; let push = 0; for (let i = 0; i < 160 && !B.done1; i++) { G.P.inv = 0; if (i === 20) push = G.P.x - x0; if (near) { G.P.x = B.x + 40; G.P.y = B.y; } __upd(1 / 60); } return [st, near || push > 5, Math.round((1 - G.P.hp / G.st.hp) * 100)]; }; return [run(true), run(false)]; });
  expect(sigh[0]).toEqual(['sigh', true, 0]); expect(sigh[1][0]).toBe('sigh'); expect(sigh[1][1]).toBe(true); expect(sigh[1][2]).toBeGreaterThanOrEqual(22);
  await page.evaluate(() => { const B = G.boss; G.fx = []; B.done1 = 0; B.st = 'roam'; B.stT = 0; B.cyc = 6; G.P.x = B.x + 50; G.P.y = B.y + 20; G.P.inv = 99; for (let i = 0; i < 60; i++) __upd(1 / 60); renderGame(); }); await page.waitForTimeout(80); await page.screenshot({ path: 'test-results/shots/dboss8-sigh.png' });
  await page.evaluate(() => { window.update = __upd; G.P.inv = 99; G.boss.hp = G.boss.maxHp * 0.2; });
  await page.waitForFunction(() => G.dboss.phase === 2, null, { timeout: 5000 });
  await page.evaluate(() => { G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toContainText('명절 잔소리 대마왕 클리어');
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('설날 마당 광장으로');
  expect(await page.evaluate(() => G.pd.dboss.clr.holi)).toBe(1);
});

test('보스 던전 9: 희수 광장 셋째 줄 오른쪽 문 → 눈 온 아파트 광장 → 목욕 대마왕 (Lv50 + 9장 클리어) · 거품 미끄럼 · 넘치는 물 빈 줄 · 회전 샤워 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const C = z => ({ zone: z, cleared: 1 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25), ch8: C(29), ch9: { zone: 33, cleared: 0 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'bath'); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('눈 온 아파트 광장으로');
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'bath' && G.plaza.ok, null, { timeout: 8000 });
  expect(await page.evaluate(() => [G.zone, G.world.theme, !!G.bori])).toEqual([33, 'snow9', true]); // 광장에선 보리도 같이
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('9장 1번 클리어');
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.ch9.cleared = 1; saveGame(); dbossInfo('bath'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/dboss9-info.png' });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(1500); await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.pct, G.boss.m.name, G.zone])).toEqual([185000000, 6000, 0.12, '목욕 대마왕', 34]);
  await page.evaluate(() => { window.__upd = update; window.update = () => { }; G.dboss.ult = { el: 0, next: 1e9, cur: null, half50: true, enr: true };
    window.__pat = (ph, name) => { const L = DG9_PATS[ph], B = G.boss; B.hp = B.maxHp * [1, 0.5, 0.2][ph]; B.ph = ph; G.dboss.phase = ph; G.enemies = [B]; G.projs = []; G.fx = []; B.spawnT = 0; B.x = G.world.W / 2; B.y = 260; B.st = 'roam'; B.stT = 0; B.cyc = L.indexOf(name) - 1 + L.length; G.P.x = G.world.W / 2; G.P.y = 420; G.P.hp = G.st.hp; G.P.inv = 0; G.P.shield = 0; G.P.kbx = G.P.kby = 0; __upd(1 / 60); return B; }; });
  // 거품 함정: 밟으면 쭉 미끄러지고 조금 아픔
  const slip = await page.evaluate(() => { const B = __pat(0, 'soap'), n = G.fx.filter(f => f.k === 'soap9').length, f = G.fx.find(f => f.k === 'soap9'); B.stT = 99; for (let i = 0; i < 40; i++) __upd(1 / 60); G.P.x = f.x; G.P.y = f.y; G.P.inv = 0; B.slipT = 0; const y0 = G.P.y, x0 = G.P.x, h0 = G.P.hp; for (let i = 0; i < 30; i++) __upd(1 / 60); return [n, Math.hypot(G.P.x - x0, G.P.y - y0) > 12, G.P.hp < h0]; });
  expect(slip[0]).toBeGreaterThanOrEqual(5); expect(slip.slice(1)).toEqual([true, true]);
  // 물 넘친다: 빈 줄이면 안전, 아니면 크게 맞음
  const flood = await page.evaluate(() => { const run = safe => { const B = __pat(1, 'flood'), L = B.lanes, w = L[0].w; let x = L[0].x; if (safe) for (let i = 0; i < 6; i++) { const q = 20 + w * (i + 0.5); if (!L.some(l => Math.abs(l.x - q) < 2)) x = q; } for (let i = 0; i < 200 && B.lanes; i++) { G.P.x = x; G.P.inv = 0; __upd(1 / 60); } return [L.length, Math.round((G.st.hp - G.P.hp) / G.st.hp * 100)]; }; return [run(true), run(false)]; });
  expect(flood[0]).toEqual([4, 0]); expect(flood[1][1]).toBeGreaterThanOrEqual(18);
  // 회전 샤워: 물줄기가 돌고, 닿으면 맞음
  const jet = await page.evaluate(() => { const B = __pat(2, 'shower'), f = B.jf, a0 = f.ang[0], n = f.ang.length; for (let i = 0; i < 190; i++) { const a = f.ang[0]; if (f.live) { G.P.x = f.x + Math.cos(a) * 50; G.P.y = f.y + 8 + Math.sin(a) * 50; } __upd(1 / 60); } return [n, f.ang[0] !== a0, G.P.hp < G.st.hp]; });
  expect(jet).toEqual([3, true, true]);
  await page.evaluate(() => { __pat(1, 'drain'); G.P.inv = 99; for (let i = 0; i < 60; i++) __upd(1 / 60); renderGame(); }); await page.waitForTimeout(80); await page.screenshot({ path: 'test-results/shots/dboss9-drain.png' });
  await page.evaluate(() => { window.update = __upd; G.P.inv = 99; G.boss.hp = 1; dealDamage(G.boss, 1e9, { trueDmg: true }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResT')).toContainText('목욕 대마왕 클리어');
  await expect(page.locator('#dbossRes [data-dr="plaza"]')).toHaveText('눈 온 아파트 광장으로');
  expect(await page.evaluate(() => G.pd.dboss.clr.bath)).toBe(1);
});

test('보스 던전으로 데려가기: 안 가 본 던전 NEW · 도착하면 입장 창이 바로 · 장 클리어 화면 카드 · 레벨 30 알림', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 2, boriJoined: true, ch2: { zone: 4, cleared: 1 }, walk: { day: '2000-01-01', n: 9, st: 0, tot: 0, clr: 0 } });
  await plazaIn(page);
  expect(await page.evaluate(() => dbossNew(loadGame()))).toEqual(['ev', 'sea']);
  await expect(page.locator('#tPlay .dot')).toHaveCount(1);
  await page.click('#tPlay');
  await expect(page.locator('#tDg .tnew')).toHaveText('NEW');
  await expect(page.locator('#tDg small')).toHaveText('안 가 본 곳 2');
  await page.screenshot({ path: 'test-results/shots/dgnew-play.png' });
  await page.click('#tDg');
  await expect(page.locator('.tdg .tnew')).toHaveCount(2);
  const nb = await page.evaluate(() => { const t = document.querySelector('#tDboss .tnew').getBoundingClientRect(), h = document.querySelector('#tDgBack').getBoundingClientRect(), n = document.querySelector('#tDboss b').getBoundingClientRect(); return { head: t.top - h.bottom, name: n.top - t.bottom, right: innerWidth - document.querySelector('#tDboss2 .tnew').getBoundingClientRect().right }; });
  expect(nb.head).toBeGreaterThanOrEqual(2); expect(nb.name).toBeGreaterThanOrEqual(-2); expect(nb.right).toBeGreaterThanOrEqual(4);
  await page.waitForTimeout(300); await page.screenshot({ path: 'test-results/shots/dgnew-list.png' });
  // 고르면 지역 광장에 도착하자마자 입장 창 (보스 문까지 안 걸어도 됨, 파티 버튼도 보임)
  await page.click('#tDboss2');
  await expect(page.locator('#dboss')).toBeVisible({ timeout: 8000 });
  expect(await page.evaluate(() => [G.plaza.rg, G.plaza.ok])).toEqual(['sea', true]);
  await expect(page.locator('[data-db="party"]')).toBeVisible();
  // 닫으면 다시 안 뜸
  await page.click('#dboss [data-db="close"]'); await page.waitForTimeout(400);
  await expect(page.locator('#dboss')).toBeHidden();
  // 한 번 들어가면 NEW 가 없어짐
  await page.evaluate(() => { const pd = loadGame(); pd.dboss = pd.dboss || {}; pd.dboss.seen = { sea: 1 }; G.pd = pd; saveGame(); showTitle(); });
  expect(await page.evaluate(() => dbossNew(loadGame()))).toEqual(['ev']);
  // 장을 깬 화면: 그 장의 던전 카드 → 누르면 그 지역 광장 + 입장 창
  await page.evaluate(() => { document.querySelector('#title').hidden = true; G.pd = loadGame(); G.pd.ch2.cleared = 1; delete G.pd.dboss.seen.sea; showEndCh(2); });
  await expect(page.locator('#eDg')).toContainText('전설의 대왕 돌돔');
  const eg = await page.evaluate(() => { const c = document.querySelector('#eDg').getBoundingClientRect(), a = document.querySelector('#eAgain').getBoundingClientRect(), s = document.querySelector('#endStats').getBoundingClientRect(); return [c.top - s.bottom, a.top - c.bottom, c.left, innerWidth - c.right]; });
  expect(eg[0]).toBeGreaterThanOrEqual(10); expect(eg[1]).toBeGreaterThanOrEqual(10); expect(eg[2]).toBeGreaterThanOrEqual(12); expect(eg[3]).toBeGreaterThanOrEqual(12);
  await page.screenshot({ path: 'test-results/shots/dgnew-end.png' });
  await page.click('#eDg');
  await expect(page.locator('#dboss')).toBeVisible({ timeout: 8000 });
  expect(await page.evaluate(() => [G.plaza.rg, G.pd.ch2.zone])).toEqual(['sea', 4]);
  // 가 본 던전이면 카드 없음
  await page.evaluate(() => { document.querySelector('#dboss').hidden = true; plazaLeave(true); G.pd = loadGame(); G.pd.dboss.seen = { ev: 1, sea: 1 }; showEndCh(2); });
  await expect(page.locator('#eAgain')).toBeVisible(); await expect(page.locator('#eDg')).toHaveCount(0);
  // 레벨 30이 되는 순간 알림
  await page.evaluate(() => { G.pd.lv = 29; G.pd.xp = 0; G.P = null; gainXp(xpNeed(29)); });
  await expect(page.locator('#toasts')).toContainText('새 보스 던전');
});

test('보스 던전 10: 희수 광장 넷째 줄 문 → 다시 온 에버랜드 광장 → 저장 공간 부족 대마왕 (Lv50 + 10장 클리어) · 캡처 밟아 지우기 · 100%면 크게 맞음 · 하나 둘 셋이면 비워짐 · 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const C = z => ({ zone: z, cleared: 1 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, boriJoined: true, ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25), ch8: C(29), ch9: C(33), ch10: { zone: 37, cleared: 0 } });
  await plazaIn(page);
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.to === 'stor'); G.P.x = D.x; G.P.y = D.y + 10; });
  await expect(page.locator('#doorGo')).toHaveText('다시 온 에버랜드 광장으로');
  await page.click('#doorGo');
  await page.waitForFunction(() => G.plaza && G.plaza.rg === 'stor' && G.plaza.ok, null, { timeout: 8000 });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dbossBody')).toContainText('10장 1번 클리어');
  await expect(page.locator('[data-db="go"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.ch10.cleared = 1; saveGame(); dbossInfo('stor'); });
  await expect(page.locator('[data-db="go"]')).toBeEnabled();
  await page.screenshot({ path: 'test-results/shots/dboss10-info.png' });
  await page.click('[data-db="go"]');
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await page.waitForTimeout(1200); await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.dboss && G.state === 'play' && G.boss, null, { timeout: 5000 });
  expect(await page.evaluate(() => [G.boss.maxHp, G.boss.atk, G.boss.pct, G.boss.m.name, G.zone])).toEqual([220000000, 6700, 0.13, '저장 공간 부족 대마왕', 40]);
  await page.evaluate(() => { window.__upd = update; window.update = () => { }; G.dboss.ult = { el: 0, next: 1e9, cur: null, half50: true, enr: true };
    window.__pat = (ph, name) => { const L = DG10_PATS[ph], B = G.boss; B.hp = B.maxHp * [1, 0.5, 0.2][ph]; B.ph = ph; G.dboss.phase = ph; G.dboss.store = 30; B.fullT = 0; B.dropT = 99; G.enemies = [B]; G.projs = []; G.fx = []; B.spawnT = 0; B.stun = 0; B.x = G.world.W / 2; B.y = 260; B.st = 'roam'; B.stT = name ? 0 : 99; B.cyc = name ? L.indexOf(name) - 1 + L.length : 0; G.P.x = G.world.W / 2; G.P.y = 420; G.P.hp = G.st.hp; G.P.inv = 0; G.P.shield = 0; G.P.kbx = G.P.kby = 0; __upd(1 / 60); return B; }; });
  // 캡처: 밟으면 줄고, 놔두면 늘어남
  const shot = await page.evaluate(() => { const run = step => { const B = __pat(0, null); B.dropT = 0; __upd(1 / 60); B.dropT = 99; const f = G.fx.find(q => q.k === 'shot10'); G.dboss.store = 50; const t = step ? 60 : 440; for (let i = 0; i < t; i++) { B.dropT = 99; B.stT = 99; B.x = 60; B.y = 100; G.P.inv = 9; if (step) { G.P.x = f.x; G.P.y = f.y; } else { G.P.x = f.x > G.world.W / 2 ? 40 : G.world.W - 40; G.P.y = f.y; } __upd(1 / 60); } return G.dboss.store - 50 - t / 60 * 1.7; }; return [run(true) < -5, run(false) > 5]; });
  expect(shot).toEqual([true, true]);
  // 100%: 못 비우면 최대 HP 55% · 비우면 아슬아슬
  const full = await page.evaluate(() => { const run = save => { const B = __pat(0, null); G.dboss.store = 100; for (let i = 0; i < 110; i++) { B.dropT = 99; B.stT = 99; if (save && i === 40) G.dboss.store = 60; __upd(1 / 60); } return Math.round((G.st.hp - G.P.hp) / G.st.hp * 100); }; return [run(true), run(false)]; });
  expect(full[0]).toBeLessThan(15); expect(full[1]).toBeGreaterThanOrEqual(50);
  // 하나 둘 셋에 성공하면 저장 공간이 크게 비워짐
  const ch = await page.evaluate(() => { const B = __pat(0, 'cheese'), f = G.fx.find(q => q.k === 'cheese10'); G.dboss.store = 70; for (let i = 0; i < 175 && !f.ended; i++) { B.dropT = 99; G.P.x = f.x; G.P.y = f.y; __upd(1 / 60); } return [G.dboss.store < 62, B.stun > 1]; });
  expect(ch).toEqual([true, true]);
  await page.evaluate(() => { __pat(1, 'popup'); G.boss.dropT = 0; for (let i = 0; i < 40; i++) __upd(1 / 60); G.dboss.store = 72; renderGame(); updateHUD(); }); await page.screenshot({ path: 'test-results/shots/dboss10-fight.png' });
  await page.evaluate(() => { window.update = __upd; G.enemies = [G.boss]; G.boss.hp = 1; G.P.inv = 99; dealDamage(G.boss, 1e9, {}); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('#dbossResT')).toContainText('저장 공간 부족 대마왕 클리어');
  expect(await page.evaluate(() => G.pd.dboss.clr.stor)).toBe(1);
});
