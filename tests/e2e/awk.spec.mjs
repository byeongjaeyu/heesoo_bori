import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

// 12/10 게시판 8번: 각성 포인트 10개씩 · 넘친 치명타 → 치명 피해 · HP·MP 퍼센트(고정값보다 작으면 고정값) · MP 쿨타임 감소
test('각성: +10 버튼 · 넘친 치명타는 치명 피해로 · HP·MP %·쿨타임', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, aw: 100, ap: 25, awp: { crit: 95 }, cleared: 2 });
  await enterZone(page, 1);
  await page.evaluate(() => openMenu('skill'));
  // 치명은 한도 100pt → +10 버튼은 남은 5만큼
  await expect(page.locator('[data-m="awk10"][data-v="crit"]')).toHaveText('+5');
  await expect(page.locator('[data-m="awk10"][data-v="atk"]')).toHaveText('+10');
  await page.click('[data-m="awk10"][data-v="crit"]');
  expect(await page.evaluate(() => [G.pd.awp.crit, G.pd.ap])).toEqual([100, 20]);
  await page.click('[data-m="awk10"][data-v="hp"]');
  await page.click('[data-m="awk10"][data-v="mp"]');
  expect(await page.evaluate(() => [G.pd.awp.hp, G.pd.awp.mp, G.pd.ap])).toEqual([10, 10, 0]);
  await expect(page.locator('[data-m="awk10"][data-v="atk"]')).toBeDisabled();
  await expect(page.locator('[data-m="awk10"][data-v="crit"]')).toBeHidden();
  await page.screenshot({ path: 'test-results/shots/awk-panel.png' });
  const r = await page.evaluate(() => {
    G.P.buffs = G.P.buffs || {}; G.P.buffs.testCrit = { crit: 0.9, t: 999 }; // 치명 100% 넘기기
    const st = calcStats(); const over = G.pd.awp.crit; G.pd.awp.crit = 0; const st0 = calcStats();
    G.pd.awp.crit = over; G.pd.awp.hp = 0; G.pd.awp.mp = 0; const st1 = calcStats(); G.pd.awp.hp = 10; G.pd.awp.mp = 10; calcStats();
    return { crit: st.crit, over: st.critOver || 0, cm: st.critMul, cm0: st0.critMul, crit0: st0.crit, hp: st.hp, hp0: st1.hp, mp: st.mp, mp0: st1.mp, cd: st.cdMul };
  });
  expect(r.crit).toBe(1);
  expect(r.over).toBeGreaterThan(0.28);
  // 넘친 만큼 × 0.8 이 치명 피해로
  expect(r.cm - r.cm0).toBeCloseTo(Math.max(0, r.crit0 + 0.3 - 1) * 0.8, 5);
  expect(r.hp - r.hp0).toBeGreaterThanOrEqual(250); // 10pt × 25 이상
  expect(r.mp - r.mp0).toBeGreaterThanOrEqual(80);
  expect(r.cd).toBeCloseTo(0.99, 5);
});
