import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

const W12 = () => { const pd = loadGame(); addItem(pd, 'starstick', 12); addItem(pd, 'cap_grey'); addItem(pd, 'churros'); localStorage.setItem(SAVEKEY, JSON.stringify(pd)); showTitle(); };

test('장비 탭: 부위 칸 하나로 카드·가방이 같이 바뀜 · 칸마다 이름 · 더 센 것 ▲ · 비교 → 장착·판매 (12/22)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 0 });
  await page.evaluate(W12);
  await page.evaluate(() => lobbyMenu('equip'));
  const g = page.locator('#eqgrid');
  await expect(g).toBeVisible();
  await expect(page.locator('#eqgrid .invchip')).toHaveCount(0); // 부위 고르는 곳은 위 칸 하나뿐
  // 처음 = 무기만, 낀 것이 맨 앞 하나
  const wn = await page.evaluate(() => Object.keys(G.pd.inv).filter(k => ITEMS[k] && ITEMS[k].slot === 'weapon').length);
  await expect(g.locator('.invc[data-v]')).toHaveCount(wn);
  await expect(g.locator('.invhd b')).toHaveText(`내 무기 ${wn}개`);
  await expect(g.locator('.invc.eq .ive')).toHaveText(['착용']);
  await expect(g.locator('.invc[data-v]').first()).toHaveClass(/\beq\b/);
  await expect(g.locator('.invdet')).toHaveCount(0);
  // 더 센 무기가 있으면 위 칸에도 가방 칸에도 ▲, 칸에 이름이 보임
  const k = await page.evaluate(() => keysOf(G.pd, 'starstick').find(x => G.pd.enh[x] === 12));
  await expect(page.locator('.eqpick [data-v="h:weapon"] .equp')).toHaveText('▲');
  await expect(g.locator(`.invc[data-v="${k}"] .ivu`)).toHaveText(/^▲\d+(\.\d)?%$/);
  await expect(g.locator(`.invc[data-v="${k}"] small`)).toHaveText('단단한 맥북프로');
  // ▲ 와 +강화가 좁은 칸(폭 360)에서도 안 겹침 (12/28 사용자 화면: 「▲0.9%」 위에 「+23」)
  await page.setViewportSize({ width: 360, height: 740 });
  const ov = await g.locator(`.invc[data-v="${k}"]`).evaluate(c => { const a = c.querySelector('.ivu').getBoundingClientRect(), b = c.querySelector('.ivn').getBoundingClientRect(), i = c.querySelector('img').getBoundingClientRect(), r = c.getBoundingClientRect(); return [b.top - a.bottom, i.left - r.left, r.right - b.right]; });
  expect(ov[0]).toBeGreaterThanOrEqual(0); expect(ov[1]).toBeGreaterThanOrEqual(2); expect(ov[2]).toBeGreaterThanOrEqual(2); await page.setViewportSize({ width: 390, height: 844 });
  // 누르면 그 줄 바로 아래 비교 카드 (지금 상태는 안 바뀜)
  const before = await page.evaluate(() => [G.pd.eq.weapon, G.st.atk, JSON.stringify(G.pd.enh)]);
  await page.click(`#eqgrid .invc[data-v="${k}"]`);
  await expect(page.locator('#eqgrid .invc.sel .ivn')).toHaveText('+12');
  const det = page.locator('#eqgrid .invdet');
  await expect(det).toContainText('+12');
  await expect(det.locator('.invcmp.up')).toContainText('전투력 ▲'); await expect(det.locator('.invcmp.up b')).toHaveText('이걸로 바꾸면');
  await expect(det.locator('.invcmp i.up').first()).toContainText('공격력 ▲');
  expect(await page.evaluate(() => [G.pd.eq.weapon, G.st.atk, JSON.stringify(G.pd.enh)])).toEqual(before);
  const geo = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), d = r('#eqgrid .invdet'), c = r('#eqgrid .invcells'), s = r('#eqgrid .invc.sel'), m = r('#eqgrid .invcmp'), b = r('#eqgrid .invbt');
    return { full: Math.abs(d.width - c.width) < 2, below: d.top >= s.bottom - 1, side: m.left - d.left, bottom: d.bottom - b.bottom, over: document.querySelector('#mbody').scrollWidth - document.querySelector('#mbody').clientWidth }; });
  expect(geo.full && geo.below).toBe(true); expect(geo.side).toBeGreaterThanOrEqual(10); expect(geo.bottom).toBeGreaterThanOrEqual(10); expect(geo.over).toBeLessThanOrEqual(0);
  await page.screenshot({ path: 'test-results/invgrid.png' });
  await det.locator('[data-m="equip"]').click();
  expect(await page.evaluate(() => G.pd.eq.weapon)).toBe(k);
  await expect(page.locator('.eqpick [data-v="h:weapon"] .equp')).toHaveCount(0);
  // 약한 무기를 누르면 강화를 물려받아도 전투력이 내려감 → 판매
  const other = 'churros';
  await page.click(`#eqgrid .invc[data-v="${other}"]`);
  await expect(det.locator('.invcmp.dn b')).toHaveText('강화 +10 물려받으면'); await expect(det.locator('.invcmp.dn')).toContainText('전투력 ▼'); await expect(det.locator('.invraw')).toContainText('그냥 끼면 전투력 ▼');
  await det.locator('[data-m="sell"]').click();
  await page.click('#cfYes');
  expect(await page.evaluate(o => !!G.pd.inv[o], other)).toBe(false);
  expect(await page.evaluate(() => G.pd.gold)).toBeGreaterThan(0);
  // 모자 칸 → 카드도 가방도 모자
  await page.click('.eqpick [data-v="h:hat"]');
  await expect(g.locator('.invhd b')).toContainText('내 모자');
  expect(await page.evaluate(() => [...document.querySelectorAll('#eqgrid .invc[data-v]')].every(x => ITEMS[x.dataset.v].slot === 'hat'))).toBe(true);
});

test('장비 탭: 새 장비 「NEW」 표시는 보고 나면 사라짐 · 세트 효과는 접혀 있음', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 0 });
  await page.evaluate(() => { const pd = loadGame(); const c = Object.keys(ITEMS).find(k => ITEMS[k].slot === 'shoes' && !ITEMS[k].start && ITEMS[k].rar === 0) || 'slipon'; pd.enh = { ...(pd.enh || {}), [pd.eq.shoes]: 25 }; addItem(pd, c); localStorage.setItem(SAVEKEY, JSON.stringify(pd)); window.__c = c; showTitle(); lobbyMenu('equip'); });
  await expect(page.locator('.eqpick [data-v="h:shoes"] .equp.new')).toHaveText('NEW');
  await page.click('.eqpick [data-v="h:shoes"]');
  await expect(page.locator('#eqgrid .invc .ivnew')).toHaveText('NEW');
  await page.click('.eqpick [data-v="h:weapon"]');
  await expect(page.locator('.eqpick [data-v="h:shoes"] .equp')).toHaveCount(0);
  // 세트 효과: 접혀 있고, 누르면 펼침 (안에 카드는 그대로 있음)
  if (await page.locator('.eqsets').count()) {
    await expect(page.locator('.eqsets .eqsl')).toBeHidden();
    await page.click('[data-m="eqsets"]'); await expect(page.locator('.eqsets .eqsl')).toBeVisible();
  }
});

test('보리 탭도 같은 방식: 장난감 칸 → 장난감만 · 비교 → 장착', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 0 });
  await page.evaluate(() => { const pd = loadGame(); pd.boriJoined = true; const toys = Object.keys(ITEMS).filter(k => ITEMS[k].bori && ITEMS[k].slot === 'btoy').sort((a, b) => ITEMS[a].bdmg - ITEMS[b].bdmg); [toys[0], toys[toys.length - 1]].forEach(t => addItem(pd, t)); pd.beq = Object.assign({}, pd.beq, { btoy: toys[0] }); localStorage.setItem(SAVEKEY, JSON.stringify(pd)); showTitle(); });
  await page.evaluate(() => lobbyMenu('bori'));
  await expect(page.locator('.eqpick [data-v="b:btoy"]')).toHaveClass(/on/); // 장난감이 처음부터 골라져 있음 (한 번 더 누르면 장비 상세 창)
  await expect(page.locator('#eqgrid .invc.eq')).toHaveCount(1);
  await expect(page.locator('.eqpick [data-v="b:btoy"] .equp')).toHaveText('▲');
  const other = await page.evaluate(() => Object.keys(G.pd.inv).find(k => ITEMS[k].slot === 'btoy' && G.pd.beq.btoy !== k));
  await page.click(`#eqgrid .invc[data-v="${other}"]`);
  await expect(page.locator('#eqgrid .invdet .invcmp.up')).toContainText('보리 공격 ▲');
  await page.screenshot({ path: 'test-results/invgrid-bori.png' });
  await page.locator('#eqgrid .invdet [data-m="equip"]').click();
  expect(await page.evaluate(() => G.pd.beq.btoy)).toBe(other);
  // 보리 장비 강화 → 희수 공격도 오름 (12/24), 위 줄 숫자 = 실제로 오른 만큼
  const up = await page.evaluate(id => { const a0 = G.st.atk; G.pd.enh[id] = 20; calcStats(); const a1 = G.st.atk; renderMenu(); return a1 - a0; }, other);
  expect(up).toBeGreaterThanOrEqual(30);
  await expect(page.locator('.gbar', { hasText: '강화로 오른 희수 공격' })).toContainText('+' + up);
  await expect(page.locator('.eqdet')).toContainText('희수 공격 +30 · 보리 공격 +60%');
});
