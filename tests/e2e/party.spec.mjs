import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

// 실시간 파티 보스 (12/21, net/party.js): 가짜 Realtime 채널(__chan)로 다른 희수를 흉내냄
const toEvBossDoor = async page => {
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { __rows.push({ user_id: 'u-me', nickname: '나', snap: { lv: 30 }, power: 300, rating: 1000, wins: 0, losses: 0 }); PV.me = null; });
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { const D = G.plaza.doors.find(d => d.boss); G.P.x = D.x; G.P.y = D.y + 10; });
  await page.click('#doorGo');
  await expect(page.locator('#dboss')).toBeVisible();
};
const sentOf = (page, ev) => page.evaluate(e => __sent.filter(m => m.event === e).map(m => m.payload), ev);

test('파티 보스: 지역 광장에서 모집 → 방장 출발 → 같은 채널 · 다른 희수 보임 · 체력 같이 깎음 · 함께 클리어', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 30, cleared: 2, boriJoined: true });
  await toEvBossDoor(page);
  await expect(page.locator('[data-db="party"]')).toBeVisible();
  await page.click('[data-db="party"]');
  await expect(page.locator('#dbossBody')).toContainText('파티 모집 중');
  await expect(page.locator('[data-db="pstart"]')).toBeDisabled();
  // 광장 Presence 에 내 모집 정보가 실림
  expect(await page.evaluate(() => __chan.pres['u-me'][0].pq)).toBe('ev');
  // 친구가 나중에 모집 → 내가 방장, 2명
  await page.evaluate(() => { __chan.pres['u-x1'] = [{ u: 'u-x1', n: '친구', lv: 40, x: 300, y: 600, pq: 'ev', pqT: Date.now() + 5000 }]; __chan.emit('presence', 'sync'); });
  await expect(page.locator('.ptlist li').nth(1)).toContainText('친구');
  await expect(page.locator('[data-db="pstart"]')).toHaveText('2명이서 출발!');
  const gap = await page.evaluate(() => { const h = document.querySelector('#dboss .mhead').getBoundingClientRect(), b = document.querySelector('#dbossBody').firstElementChild.getBoundingClientRect(), p = document.querySelector('#dboss .panel').getBoundingClientRect(); return [b.top - h.bottom, b.left - p.left, p.right - b.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/party-lobby.png' });
  // 출발 → 'pgo' · 이야기 없이 바로 전투 · 파티 채널
  await page.click('[data-db="pstart"]');
  const go = (await sentOf(page, 'pgo'))[0];
  expect([go.id, go.m, go.host]).toEqual(['ev', ['u-me', 'u-x1'], 'u-me']);
  await page.waitForFunction(() => G.dboss && G.dboss.party && G.state === 'play' && G.boss, null, { timeout: 6000 });
  expect(await page.evaluate(() => [G.pd.dboss.t.ev, __chan.name.startsWith('plaza-pt-ev-'), G.dboss.party.host, G.boss.maxHp])).toEqual([1, true, 'u-me', 160000]);
  await page.evaluate(() => { G.P.inv = 999; G.P.maxHp = G.P.hp = 1e9; G.boss.maxHp = G.boss.hp = 800000; G.dboss.t = 300; }); // 테스트 동안 안 쓰러지게
  // 친구 모습·위치
  await page.evaluate(() => { __chan.pres['u-x1'] = [{ u: 'u-x1', n: '친구', lv: 40, aw: 0, vis: null }]; __chan.emit('presence', 'sync');
    __chan.emit('broadcast', 'p', { u: 'u-x1', x: G.P.x + 30, y: G.P.y - 20, a: 0, h: 0.8 }); });
  await page.waitForFunction(() => { const o = G.dboss.party.others['u-x1']; return o && Math.abs(o.x - (G.P.x + 30)) < 40 && o.hp === 0.8; }, null, { timeout: 3000 });
  await expect(page.locator('#hud')).toContainText('파티 2명');
  // 친구 피해 → 내 보스 체력에서 빠짐
  const hp0 = await page.evaluate(() => G.boss.hp);
  await page.evaluate(() => __chan.emit('broadcast', 'd', { u: 'u-x1', v: 100000 }));
  expect(await page.evaluate(() => G.boss.hp)).toBeLessThanOrEqual(hp0 - 100000);
  // 파티원이 아닌 사람 피해는 무시
  const hp1 = await page.evaluate(() => G.boss.hp);
  await page.evaluate(() => __chan.emit('broadcast', 'd', { u: 'u-stranger', v: 100000 }));
  expect(await page.evaluate(() => G.boss.hp)).toBe(hp1);
  // 12/21 메시지 합치기: 내 피해(v)와 방장 보스 상태(bhp)는 'p' 하나에 — 'd'·'b' 는 따로 안 보냄
  await page.evaluate(() => dealDamage(G.boss, 5000, { noCrit: true }));
  await page.waitForFunction(() => __sent.some(m => m.event === 'p' && m.payload.v > 0) && __sent.some(m => m.event === 'p' && m.payload.bhp > 0), null, { timeout: 3000 });
  expect(await page.evaluate(() => __sent.filter(m => m.event === 'd' || m.event === 'b').length)).toBe(0);
  // 보내는 간격: 'p' 가 0.3초에 한 번 정도 (예전 0.15초 + 'd' 0.25초 + 'b' 0.2초)
  const n0 = await page.evaluate(() => __sent.length); await page.waitForTimeout(1500);
  expect(await page.evaluate(n => __sent.length - n, n0)).toBeLessThanOrEqual(7);
  // 새 판 친구가 'p' 에 실어 보낸 피해도 받음
  const hp2 = await page.evaluate(() => G.boss.hp);
  await page.evaluate(() => __chan.emit('broadcast', 'p', { u: 'u-x1', x: G.P.x + 30, y: G.P.y - 20, a: 0, h: 0.8, v: 20000 }));
  expect(await page.evaluate(() => G.boss.hp)).toBeLessThanOrEqual(hp2 - 20000);
  await page.waitForTimeout(300); await page.screenshot({ path: 'test-results/shots/party-fight.png' });
  // 친구가 마지막 한 방 → 같이 클리어, 결과 창에 함께한 희수 · 'w'
  await page.evaluate(() => __chan.emit('broadcast', 'd', { u: 'u-x1', v: G.boss.hp + 10 }));
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#dbossResS')).toContainText('함께한 희수: 친구');
  await expect(page.locator('#dbossRes [data-dr="again"], #dbossRes [data-dr="next"]')).toHaveCount(0); // 파티로 싸웠으면 혼자 들어가는 단추 없음
  expect((await sentOf(page, 'w')).length).toBe(1);
  expect(await page.evaluate(() => G.pd.dboss.clr.ev)).toBe(1);
  await page.screenshot({ path: 'test-results/shots/party-clear.png' });
});

test('파티 보스: 파티원으로 들어감 → 방장 보스 위치·체력 따라감 · 방장이 나가면 내가 방장', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 30, cleared: 2, boriJoined: true });
  await toEvBossDoor(page);
  // 친구가 먼저 기다리는 중 → 친구가 방장
  await page.evaluate(() => { __chan.pres['u-x1'] = [{ u: 'u-x1', n: '친구', lv: 40, x: 300, y: 600, pq: 'ev', pqT: Date.now() - 60000 }]; __chan.emit('presence', 'sync'); });
  await page.click('[data-db="party"]');
  await expect(page.locator('.ptlist li').first()).toContainText('친구');
  await expect(page.locator('[data-db="pstart"]')).toHaveCount(0);
  await expect(page.locator('#dbossBody')).toContainText('방장이 출발하면');
  // 내가 없는 파티 출발은 무시
  await page.evaluate(() => __chan.emit('broadcast', 'pgo', { id: 'ev', room: 'ev-zz', m: ['u-x1', 'u-x2'], host: 'u-x1' }));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => [!!G.plaza, !G.dboss])).toEqual([true, true]);
  // 나를 넣은 출발
  await page.evaluate(() => __chan.emit('broadcast', 'pgo', { id: 'ev', room: 'ev-abc1', m: ['u-x1', 'u-me'], n: ['친구', '나'], host: 'u-x1' }));
  await page.waitForFunction(() => G.dboss && G.dboss.party && G.state === 'play' && G.boss, null, { timeout: 6000 });
  expect(await page.evaluate(() => [__chan.name, G.dboss.party.host, G.pd.dboss.t.ev])).toEqual(['plaza-pt-ev-abc1', 'u-x1', 1]);
  await page.evaluate(() => { G.P.inv = 999; G.P.maxHp = G.P.hp = 1e9; G.boss.maxHp = G.boss.hp = 800000; G.dboss.t = 300; });
  // 방장 보스 상태: 위치로 끌려가고 체력은 낮은 쪽으로
  await page.evaluate(() => { window.__tx = G.boss.x + 60; __chan.emit('broadcast', 'b', { u: 'u-x1', x: window.__tx, y: G.boss.y, hp: 500000 }); });
  expect(await page.evaluate(() => G.boss.hp)).toBe(500000);
  await page.evaluate(() => __chan.emit('broadcast', 'b', { u: 'u-x1', x: window.__tx, y: G.boss.y, hp: 700000 }));
  expect(await page.evaluate(() => G.boss.hp)).toBeLessThanOrEqual(500000);
  // 새 판 방장은 'p' 에 보스 상태(bhp)를 실어 보냄
  await page.evaluate(() => __chan.emit('broadcast', 'p', { u: 'u-x1', x: 300, y: 600, a: 0, h: 1, bx: window.__tx, by: G.boss.y, bhp: 450000 }));
  expect(await page.evaluate(() => G.boss.hp)).toBe(450000);
  // 방장 아닌 사람이 보낸 'b' 는 무시
  await page.evaluate(() => __chan.emit('broadcast', 'b', { u: 'u-x9', x: 0, y: 0, hp: 1 }));
  expect(await page.evaluate(() => G.boss.hp)).toBeGreaterThan(1);
  expect(await page.evaluate(() => __sent.filter(m => m.event === 'b' || (m.event === 'p' && m.payload.bhp != null)).length)).toBe(0);
  // 방장이 나감 → 내가 방장 → 보스 상태를 보냄
  await page.evaluate(() => __chan.emit('presence', 'leave', { key: 'u-x1', leftPresences: [{ n: '친구' }] }));
  expect(await page.evaluate(() => G.dboss.party.host)).toBe('u-me');
  await page.waitForFunction(() => __sent.some(m => m.event === 'p' && m.payload.bhp > 0), null, { timeout: 3000 });
});

test('파티 보스 하드 (12/26): 보통 모집과 안 섞임 · 출발하면 모두 하드 보스 · 함께 깨면 훈장', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, { lv: 50, aw: 10, cleared: 2, boriJoined: true, dboss: { clr: { ev: 1 }, seen: { ev: 1 } } }); await toEvBossDoor(page);
  await page.click('[data-db="m1"]'); await expect(page.locator('#dbossT')).toContainText('하드'); await page.click('[data-db="party"]'); await expect(page.locator('#dbossBody')).toContainText('하드 · '); expect(await page.evaluate(() => __chan.pres['u-me'][0].pq)).toBe('ev+h');
  await page.evaluate(() => { __chan.pres['u-n'] = [{ u: 'u-n', n: '보통이', lv: 40, x: 300, y: 600, pq: 'ev', pqT: Date.now() + 1000 }]; __chan.emit('presence', 'sync'); }); await expect(page.locator('[data-db="pstart"]')).toBeDisabled(); await expect(page.locator('.ptlist')).not.toContainText('보통이');
  await page.evaluate(() => { __chan.pres['u-h'] = [{ u: 'u-h', n: '하드이', lv: 50, x: 300, y: 600, pq: 'ev+h', pqT: Date.now() + 5000 }]; __chan.emit('presence', 'sync'); }); await expect(page.locator('.ptlist')).toContainText('하드이'); await page.click('[data-db="pstart"]');
  expect((await sentOf(page, 'pgo'))[0].id).toBe('ev+h'); await page.waitForFunction(() => G.dboss && G.dboss.party && G.state === 'play' && G.boss, null, { timeout: 6000 }); expect(await page.evaluate(() => [G.boss.maxHp, G.boss.hard, G.pd.dboss.t.ev, G.dboss.party.m.length])).toEqual([3.75e7, 1, 1, 2]);
  await page.evaluate(() => { G.boss.spawnT = 0; G.P.inv = 999; G.boss.hp = 5000; __chan.emit('broadcast', 'p', { u: 'u-h', x: 280, y: 400, h: 1, v: 6000 }); }); await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 8000 }); await expect(page.locator('#dbossResS')).toContainText('하드 훈장 1 / 10'); await expect(page.locator('#dbossResS')).toContainText('하드이'); await expect(page.locator('#dbossRes .btn').first()).toHaveText('희수 광장 가기');
});
