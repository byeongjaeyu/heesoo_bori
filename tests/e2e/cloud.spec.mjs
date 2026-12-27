import { test, expect, URL_MAIN, MOCK_SB, withSave, enterZone, tap } from './fixtures.mjs';

test('게임 저장 시 서버에 백업 (1탄 + 2탄)', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 17, gold: 4321, zone: 1 });
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => localStorage.setItem(E2KEY, JSON.stringify({ mode: 'normal', stars: [3, 3], unlocked: 2, prologue: true, cleared: false, own: {}, cloth: null, toy: null })));
  await enterZone(page, 1);
  await page.evaluate(() => cloudSync(true));
  const row = await page.evaluate(() => __db.hb_saves[0]);
  expect(row.user_id).toBe('u-me'); expect(row.data.lv).toBe(17); expect(row.ep2.stars[1]).toBe(3);
  // 바뀐 게 없으면 다시 안 보냄, 바뀌면 update
  await page.evaluate(() => { G.pd.gold = 9999; return cloudSync(true); });
  expect(await page.evaluate(() => [__db.hb_saves.length, __db.hb_saves[0].data.gold])).toEqual([1, 9999]);
});

test('옛 기기: 옮기기 코드 만들기', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 30 });
  await page.evaluate(MOCK_SB);
  await tap(page, '#tCloud');
  await page.click('#cloudMk');
  await expect(page.locator('#cloudCodeV')).toHaveText('ABCD 2345');
  await expect(page.locator('#cloudCodeT')).toContainText('남음');
  expect(await page.evaluate(() => __db.hb_saves.length)).toBe(1); // 코드 만들기 전에 백업부터
});

test('새 기기: 코드로 불러오면 세이브가 바뀌고 새로고침', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 3 });
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { __rpc.hb_use_transfer_code = ({ p_code }) => p_code === 'ABCD2345'
    ? { ok: true, nickname: '원조희수', data: Object.assign(newPD(), { lv: 50, gold: 123456, cleared: 49, boriJoined: true }), ep2: { mode: 'normal', stars: [3, 2, 3], unlocked: 3, prologue: true, cleared: false, own: {}, cloth: null, toy: null } } : { ok: false, reason: 'invalid' }; });
  await tap(page, '#tCloud');
  await page.fill('#cloudIn', 'abcd 2344'); await page.click('#cloudUse');
  await expect(page.locator('#confirm')).toBeVisible(); await page.click('#cfYes');
  await expect(page.locator('#cloudUseMsg')).toHaveText('코드가 틀렸거나 만료됐어요');
  await page.fill('#cloudIn', 'abcd 2345'); await page.click('#cloudUse');
  await Promise.all([page.waitForEvent('load'), page.click('#cfYes')]);
  await page.waitForTimeout(500);
  const d = await page.evaluate(() => [loadGame().lv, loadGame().gold, JSON.parse(localStorage.getItem(E2KEY)).stars[2]]);
  expect(d).toEqual([50, 123456, 3]);
  await expect(page.locator('#tCont')).toContainText('50회차');
  await expect(page.locator('#toasts')).toContainText('원조희수 희수를 불러왔어요');
});

test('닉네임 창에서 "다른 기기에서 하던 희수 불러오기"', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 6 });
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { entryRegDone = false; return entryRegister(); });
  await expect(page.locator('#pvpNick')).toBeVisible();
  await page.click('#pvpNickCloud');
  await expect(page.locator('#cloud')).toBeVisible();
  await page.click('#cloudX');
  await expect(page.locator('#pvpNick')).toBeVisible(); // 닫으면 닉네임 창으로 돌아감
});

test('서버 세이브 검사: 거절되면 마지막 정상 기록으로 되돌리고 안내', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 5, gold: 999999999 });
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { __rpc.hb_save_push = () => ({ ok: false, reason: 'gold', data: Object.assign(newPD(), { lv: 5, gold: 100, guide: 99 }), ep2: null }); });
  await Promise.all([page.waitForEvent('load'), page.evaluate(() => cloudSync(true))]);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => loadGame().gold)).toBe(100);
  await expect(page.locator('#toasts')).toContainText('마지막 정상 기록으로 되돌렸어요');
  // 되돌린 직후 또 거절되면 새로고침을 되풀이하지 않음 (12/23 경매 연속 입찰 때 1초에 네 번씩 새로고침)
  let loads = 0; page.on('load', () => loads++);
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { __rpc.hb_save_push = () => ({ ok: false, reason: 'gold', data: Object.assign(newPD(), { lv: 5, gold: 7, guide: 99 }), ep2: null }); });
  for (let i = 0; i < 3; i++) await page.evaluate(() => cloudSync(true));
  await page.waitForTimeout(600);
  expect(loads).toBe(0);
  expect(await page.evaluate(() => loadGame().gold)).toBe(100); // 지금 기록은 그대로 두고
  await expect(page.locator('#toasts')).toContainText('지금은 서버에 저장이 안 되고 있어요');
  // 1분이 지난 뒤에도 거절되면 그때 한 번 더 되돌림
  await Promise.all([page.waitForEvent('load'), page.evaluate(() => { sessionStorage.setItem('hb_cloud_rv', JSON.stringify({ t: Date.now() - 61000, n: 1 })); return cloudSync(true); })]);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => [loadGame().gold, JSON.parse(sessionStorage.getItem('hb_cloud_rv')).n])).toEqual([7, 2]);
});

test('거래 기반: 돈·장비 맡기기 → 취소하면 돌아옴, 착용·낮은 등급은 못 맡김', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 30, gold: 1000, inv: { fist: 1, cap_grey: 1, fleece: 1, sneakers: 1, silverbag: 1, umbrella: 1, starstick: 1, 'starstick#ab12': 1 }, enh: { 'starstick#ab12': 9 }, eq: { weapon: 'starstick', hat: 'cap_grey', armor: 'fleece', shoes: 'sneakers', bag: 'silverbag' } });
  await page.evaluate(MOCK_SB);
  await enterZone(page, 0);
  const r = await page.evaluate(async () => [
    (await tradePut('item', 'starstick')).reason, (await tradePut('item', 'umbrella')).reason, (await tradePut('gold', 5000)).reason,
    (await tradePut('gold', 300)).ok, (await tradePut('item', 'starstick#ab12')).ok]);
  expect(r).toEqual(['equipped', 'unregistered', 'balance', true, true]);
  expect(await page.evaluate(() => [G.pd.gold, !!G.pd.inv['starstick#ab12'], G.pd.enh['starstick#ab12'], G.pd.tkeys, __escrow.length, __db.hb_saves.length])).toEqual([700, false, undefined, ['starstick#ab12'], 2, 1]);
  // 취소: 돈은 선물함 → 바로 받음, 장비는 받을 장비로 → 새 키로 들어옴
  await page.evaluate(async () => { await tradeCancel('e1'); await tradeCancel('e2'); });
  expect(await page.evaluate(async () => [G.pd.gold, G.pd.inv['starstick#tback1'], (await tradeMine()).length])).toEqual([1000, 1, 0]);
  await expect(page.locator('#toasts')).toContainText('받은 장비: 단단한 맥북프로');
  // 여러 번 받아도 한 번만
  await page.evaluate(() => tradeClaim()); expect(await page.evaluate(() => Object.keys(G.pd.inv).filter(k => k.startsWith('starstick')).length)).toBe(2);
});

test('짧은 시간에 너무 늘어난 재화: 서버가 넘은 만큼만 빼고 받음 → 새로고침·되돌리기 없이 이 기기에서도 같은 만큼 뺌', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 50, cleared: 3, gold: 500, stones: 30000, tower: { best: 230 } });
  let loads = 0; page.on('load', () => loads++);
  await page.evaluate(MOCK_SB);
  await page.evaluate(() => { G.pd = loadGame(); window.__n = 0; __rpc.hb_save_push = () => ({ ok: true, trim: ++window.__n === 1 ? { stones: 10000 } : undefined }); });
  await page.evaluate(() => cloudSync(true));
  await expect(page.locator('#toasts')).toContainText('강화석 일부는 저장되지 않았어요');
  expect(await page.evaluate(() => [G.pd.stones, loadGame().stones, loadGame().tower.best, loadGame().gold])).toEqual([20000, 20000, 230, 500]); expect(loads).toBe(0);
});
