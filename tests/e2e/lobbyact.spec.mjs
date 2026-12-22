import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

test('로비 희수·보리 움직임: 저절로 한 가지씩 · 보리/희수를 누르면 반응 · 버튼 누를 땐 안 함 (12/22)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_MAIN, { lv: 50, cleared: 2, boriJoined: true });
  await page.waitForFunction(() => LOBBY.k, null, { timeout: 9000 }); // 몇 초 안에 저절로
  // 모든 동작이 오류 없이 끝까지 돌고 다시 쉼
  for (const k of await page.evaluate(() => Object.keys(LOBBY_ACTS))) {
    await page.evaluate(k => { lobbyAct(k); LOBBY.said = '안녕'; const d = LOBBY_ACTS[k].dur; for (let i = 0; i < d * 30 + 40 && LOBBY.k === k; i++) { G.time += 0.045; renderTitle(); } LOBBY.wait = 99; }, k);
    expect(await page.evaluate(() => LOBBY.k), k).toBe('');
  }
  // 보리가 펄쩍: 뛰는 높이가 0 보다 큼
  expect(await page.evaluate(() => { const o = { bx: 0, by: 0 }; LOBBY_ACTS.hop.at(0.25, o); return o.by; })).toBeGreaterThan(10);
  // 누르기
  const at = await page.evaluate(() => { const r = cv.getBoundingClientRect(), q = r.width / cv.width, H = LOBBY.hit; return { b: [r.left + H.bx * q, r.top + (H.y - 8 * H.k) * q], h: [r.left + H.hx * q, r.top + (H.y - 12 * H.k) * q] }; });
  await page.mouse.click(at.b[0], at.b[1]);
  expect(await page.evaluate(() => LOBBY.k)).toMatch(/^(hop|spin|lap|pet)$/);
  await page.evaluate(() => { LOBBY.k = ''; LOBBY.wait = 99; });
  await page.mouse.click(at.h[0], at.h[1]);
  expect(await page.evaluate(() => LOBBY.k)).toMatch(/^(hi|ball|both)$/);
  await page.evaluate(() => { LOBBY.k = ''; LOBBY.wait = 99; });
  await page.click('#tnav [data-nav="play"]');
  expect(await page.evaluate(() => LOBBY.k)).toBe('');
  expect(errs).toEqual([]);
});
