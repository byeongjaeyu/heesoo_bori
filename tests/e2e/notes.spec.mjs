import { test, expect, withSave, tap, URL_MAIN } from './fixtures.mjs';

test('업데이트 소식: 안 본 업데이트가 있으면 로비에서 한 번 · 여백 · 설정에서 다시 보기 · HUD 큰 골드 줄임', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 4010173652 });
  await page.evaluate(() => { localStorage.removeItem('hb_notes_seen'); });
  await page.reload();
  await expect(page.locator('#notes')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#notesBody')).toContainText('새 장비로 바꾸면 세질지 바로 보여요'); await expect(page.locator('#notesBody')).toContainText('전투력에 스킬도 들어가요');
  await expect(page.locator('#notesBody')).toContainText('초월과 불멸 장비가 더 세졌어요'); await expect(page.locator('#notesBody')).toContainText('보스 타워에 10장까지 다 나와요');
  const gap = await page.evaluate(() => { const b = document.querySelector('.notesbox').getBoundingClientRect(), h = document.querySelector('.notesbox .mhead').getBoundingClientRect(), c = document.querySelector('.ntv').getBoundingClientRect(); return [c.top - h.bottom, c.left - b.left, b.right - c.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/notes.png' });
  await page.click('#notesX');
  await expect(page.locator('#notes')).toBeHidden();
  // 다시 켜면 안 뜸
  await page.reload(); await page.waitForTimeout(1800);
  await expect(page.locator('#notes')).toBeHidden();
  // 설정 시트에서 다시 보기
  await tap(page, '#tNotes');
  await expect(page.locator('#notes')).toBeVisible();
  await page.click('#notesX');
  // HUD 골드: 40억대는 줄여서 (HP·MP 막대 안 덮게)
  expect(await page.evaluate(() => [hudGold(4010173652), hudGold(35801234), hudGold(999999)])).toEqual(['40.1억', '3,580만', '999,999']);
});

test('업데이트 소식: 처음 시작한 사람(세이브 없음)은 안 뜸', async ({ page }) => {
  await page.goto(URL_MAIN); await page.evaluate(() => { localStorage.clear(); }); await page.reload();
  await page.waitForTimeout(1800);
  await expect(page.locator('#notes')).toBeHidden();
});
