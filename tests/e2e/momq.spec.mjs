import { test, expect, withSave, tap, enterZone, MOCK_SB, URL_MAIN } from './fixtures.mjs';

test('광장 희수 엄마: 가까이 가면 말 걸기 → 인사 보상 → 몬스터 퀘스트 진행·받기, 창 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 8, cleared: 0, xp: 0, stats: { kills: 500, boss: 3 } });
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { __rows.push({ user_id: 'u-me', nickname: '나', snap: { lv: 8 }, power: 300, rating: 1000, wins: 0, losses: 0 }); PV.me = null; });
  await tap(page, '#tPlaza');
  await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await expect(page.locator('#plazaLog')).toContainText('희수 엄마');
  await expect(page.locator('#momTalk')).toBeHidden();
  // 엄마 옆으로
  await page.evaluate(() => { G.P.x = G.plaza.mom.x + 16; G.P.y = G.plaza.mom.y + 6; });
  await expect(page.locator('#momTalk')).toBeVisible();
  await page.waitForTimeout(500); await page.screenshot({ path: 'test-results/shots/plaza-mom.png' });
  await page.click('#momTalk');
  await expect(page.locator('#momq')).toBeVisible();
  // 여백: 헤더 아래·좌우
  const gap = await page.evaluate(() => { const b = document.querySelector('.momqbox').getBoundingClientRect(), h = document.querySelector('.momqbox .mhead').getBoundingClientRect(), s = document.querySelector('.mqsay').getBoundingClientRect(); return [s.top - h.bottom, s.left - b.left, b.right - s.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/momq.png' });
  // 0번: 인사 → 바로 받기 (강정 5개 + 경험치)
  const lv0 = await page.evaluate(() => [G.pd.lv, G.pd.xp, (G.pd.foods || {}).gangjeong || 0]);
  await page.click('[data-mq="get"]');
  const lv1 = await page.evaluate(() => [G.pd.lv, G.pd.xp, (G.pd.foods || {}).gangjeong || 0, G.pd.momq.i]);
  expect(lv1[2]).toBe(lv0[2] + 5); expect(lv1[3]).toBe(1); expect(lv1[0] > lv0[0] || lv1[1] > lv0[1]).toBe(true);
  // 1번: 몬스터 40마리 — 받은 뒤부터 셈
  await expect(page.locator('.mqbar span')).toHaveText('0 / 40');
  await expect(page.locator('[data-mq="get"]')).toBeDisabled();
  await page.evaluate(() => { G.pd.stats.kills += 40; momRender(); });
  await expect(page.locator('[data-mq="get"]')).toBeEnabled();
  await page.click('[data-mq="get"]');
  expect(await page.evaluate(() => G.pd.momq.i)).toBe(2);
  // 나머지를 채우면 마지막엔 오늘의 심부름
  await page.evaluate(() => { const pd = G.pd; pd.momq.i = 9; pd.lv = 30; momRender(); });
  const st0 = await page.evaluate(() => G.pd.stones);
  await page.click('[data-mq="get"]');
  expect(await page.evaluate(() => G.pd.stones)).toBe(st0 + 300);
  await expect(page.locator('.mqcard')).toContainText('오늘의 심부름');
  await page.evaluate(() => { G.pd.stats.kills += 100; momRender(); });
  await page.click('[data-mq="get"]');
  await expect(page.locator('[data-mq="get"]')).toBeDisabled();
  expect(await page.evaluate(() => loadGame().momq.dg)).toBe(1);
  await page.click('#momqX'); await expect(page.locator('#momq')).toBeHidden();
  await page.click('#plazaExit');
  await expect(page.locator('#momTalk')).toBeHidden();
});

test('광장 심부름 알리기: 로비 소셜 탭 점·광장 줄(NEW/받기), 필드에서 다 하면 토스트 한 번', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 8 });
  await expect(page.locator('#tSoc .dot')).toHaveCount(1);
  await expect(page.locator('#tPlaza')).toContainText('기다려요');
  await expect(page.locator('#tPlaza .tget')).toHaveText('NEW');
  // 엄마 몬스터 심부름 다 함 → 받기
  await withSave(page, URL_MAIN, { lv: 8, momq: { i: 1, base: 0, hi: 1 }, stats: { kills: 50 } });
  await expect(page.locator('#tSoc .dot')).toHaveCount(1);
  await expect(page.locator('#tPlaza')).toContainText('엄마 심부름 보상');
  await expect(page.locator('#tPlaza .tget')).toHaveText('받기');
  // 아무것도 없으면 점 없음·아빠 남은 횟수
  await withSave(page, URL_MAIN, { lv: 8, momq: { i: 1, base: 0, hi: 1 }, stats: { kills: 5 } });
  await expect(page.locator('#tSoc .dot')).toHaveCount(0);
  await expect(page.locator('#tPlaza')).toContainText('3번 남음');
  // 필드에서 다 하면 토스트 한 번
  await enterZone(page, 1);
  await page.evaluate(() => { G.pd.momq = { i: 1, base: 0, hi: 1 }; G.pd.stats.kills = 60; });
  await expect(page.locator('#toasts .toast', { hasText: '희수 엄마' })).toHaveCount(1, { timeout: 3000 });
  await page.waitForTimeout(1500);
  await expect(page.locator('#toasts .toast', { hasText: '희수 엄마' })).toHaveCount(1);
});

test('메뉴 「심부름」 탭: 광장 안 가도 엄마·아빠 심부름 보고 받기 (필드·로비 메뉴)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 8, xp: 0, momq: { i: 1, base: 0, hi: 1 }, stats: { kills: 50, boss: 0 } });
  // 로비 보상함 → 심부름 (로비 메뉴, G.P 없음)
  await tap(page, '#tQuest');
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#mBody, #menu').first()).toContainText('희수 엄마의 심부름');
  const mb = page.locator('#menu [data-m="quest"][data-v="mom"]');
  await expect(mb).toBeEnabled(); await mb.click();
  await expect(page.locator('#toasts')).toContainText('엄마');
  expect(await page.evaluate(() => loadGame().momq.i)).toBe(2);
  // 아빠 심부름은 날이 바뀌면 저절로 시작 — 진행도 채우고 받기
  await page.evaluate(() => { const d = G.pd.dadq; G.pd.stats.kills += 300; G.pd.stats.boss = (G.pd.stats.boss || 0) + 5; G.pd.stats.enhTry = 50; renderMenu(); });
  const db = page.locator('#menu [data-m="quest"][data-v="dad"]');
  await expect(db).toBeEnabled(); await db.click();
  await expect(page.locator('#menu .dqbox')).toBeVisible();
  expect(await page.evaluate(() => loadGame().dadq.n)).toBe(1);
  await page.screenshot({ path: 'test-results/quest-tab-390.png' });
  const gap = await page.evaluate(() => { const p = document.querySelector('#menu .panel, #menu').getBoundingClientRect(), c = document.querySelector('#menu .questbox').getBoundingClientRect(); return c.left - p.left; });
  expect(gap).toBeGreaterThanOrEqual(10);
});
