import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

test('장비 가방 격자: 부위 필터 개수 · 등급 테두리·E·+강화 · 칸 누르면 같은 줄 아래 상세 → 장착·판매 (12/15)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 0 });
  await page.evaluate(() => { const pd = loadGame(); addItem(pd, 'starstick', 12); addItem(pd, 'cap_grey'); localStorage.setItem(SAVEKEY, JSON.stringify(pd)); showTitle(); });
  await page.evaluate(() => lobbyMenu('equip'));
  const g = page.locator('#eqgrid');
  await expect(g).toBeVisible();
  const cnt = await page.evaluate(() => ({ all: Object.keys(G.pd.inv).filter(k => ITEMS[k] && !ITEMS[k].bori).length, w: Object.keys(G.pd.inv).filter(k => ITEMS[k] && ITEMS[k].slot === 'weapon').length }));
  await expect(g.locator('.invchip[data-v="all"] b')).toHaveText(String(cnt.all));
  await expect(g.locator('.invchip[data-v="weapon"] b')).toHaveText(String(cnt.w));
  await expect(g.locator('.invc.eq .ive')).toHaveCount(7); // 낀 장비 7부위
  // 무기 필터 → 맨 앞은 낀 무기, 상세 칸은 누른 칸이 있는 줄 바로 아래(격자 한 줄 전체)
  await g.locator('.invchip[data-v="weapon"]').click();
  await expect(page.locator('#eqgrid .invchip.on')).toHaveAttribute('data-v', 'weapon');
  const k = await page.evaluate(() => keysOf(G.pd, 'starstick').find(x => G.pd.enh[x] === 12));
  await page.click(`#eqgrid .invc[data-v="${k}"]`);
  await expect(page.locator('#eqgrid .invc.sel')).toHaveAttribute('data-v', k);
  await expect(page.locator('#eqgrid .invc.sel .ivn')).toHaveText('+12');
  const det = page.locator('#eqgrid .invdet');
  await expect(det).toContainText('+12');
  const geo = await page.evaluate(() => { const d = document.querySelector('#eqgrid .invdet').getBoundingClientRect(), c = document.querySelector('#eqgrid .invcells').getBoundingClientRect(), s = document.querySelector('#eqgrid .invc.sel').getBoundingClientRect(); return { full: Math.abs(d.width - c.width) < 2, below: d.top >= s.bottom - 1 }; });
  expect(geo).toEqual({ full: true, below: true });
  await page.screenshot({ path: 'test-results/invgrid.png' });
  await det.locator('[data-m="equip"]').click();
  expect(await page.evaluate(() => G.pd.eq.weapon)).toBe(k);
  // 판매: 다른 사본 선택 → 판매 → 확인
  const other = await page.evaluate(() => Object.keys(G.pd.inv).find(x => ITEMS[x].slot === 'weapon' && G.pd.eq.weapon !== x && !ITEMS[x].start));
  if (other) {
    await page.click(`#eqgrid .invc[data-v="${other}"]`);
    await page.locator('#eqgrid .invdet [data-m="sell"]').click();
    await page.click('#cfYes');
    expect(await page.evaluate(o => !!G.pd.inv[o], other)).toBe(false);
    expect(await page.evaluate(() => G.pd.gold)).toBeGreaterThan(0);
  }
  // 「장비 바꾸기 ↓」 = 그 부위 필터
  await page.click('#eqgrid .invchip[data-v="all"]');
  const jv = await page.locator('.eqjump').getAttribute('data-v');
  await page.click('.eqjump');
  await expect(page.locator('#eqgrid .invchip.on')).toHaveAttribute('data-v', jv);
});

test('보리 탭도 격자: 보리 옷·장난감 칩 · 낀 것 E · 칸 누르면 상세 → 장착', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 0 });
  await page.evaluate(() => { const pd = loadGame(); pd.boriJoined = true; const toys = Object.keys(ITEMS).filter(k => ITEMS[k].bori && ITEMS[k].slot === 'btoy').slice(0, 2); toys.forEach(t => addItem(pd, t)); pd.beq = Object.assign({}, pd.beq, { btoy: keysOf(pd, toys[0])[0] }); localStorage.setItem(SAVEKEY, JSON.stringify(pd)); showTitle(); });
  await page.evaluate(() => lobbyMenu('bori'));
  const g = page.locator('#eqgrid');
  await expect(g.locator('.invchip')).toHaveCount(3);
  await g.locator('.invchip[data-v="btoy"]').click();
  await expect(page.locator('#eqgrid .invc.eq')).toHaveCount(1);
  const other = await page.evaluate(() => Object.keys(G.pd.inv).find(k => ITEMS[k].slot === 'btoy' && G.pd.beq.btoy !== k));
  await page.click(`#eqgrid .invc[data-v="${other}"]`);
  await expect(page.locator('#eqgrid .invdet')).toContainText('보리 공격');
  await page.screenshot({ path: 'test-results/invgrid-bori.png' });
  await page.locator('#eqgrid .invdet [data-m="equip"]').click();
  expect(await page.evaluate(() => G.pd.beq.btoy)).toBe(other);
});
