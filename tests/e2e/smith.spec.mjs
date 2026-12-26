import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

const SAVE = { lv: 50, gold: 1e8, stones: 60000, zone: 1, inv: { fist: 1, cap_grey: 1, fleece: 1, sneakers: 1, silverbag: 1, starstick: 1, star_net: 1 }, enh: { starstick: 12 }, eq: { weapon: 'starstick', hat: 'cap_grey', armor: 'fleece', shoes: 'sneakers', bag: 'silverbag' } };
const open = async (page, save) => { await withSave(page, URL_MAIN, Object.assign({}, SAVE, save)); await page.evaluate(() => { G.pd = null; lobbyMenu('equip'); G.pd.ach = Object.fromEntries(ACH.map(a => [a.id, 1])); calcStats(); renderMenu(); }); };
/** 정해진 수 r 로 한 번 굴림 (그 사이 그림이 난수를 먼저 쓰지 않게 누르기까지 한 번에). sel 이 없으면 공방의 강화하기 */
const roll = (page, r, sel) => page.evaluate(([r, sel]) => { const o = Math.random; Math.random = () => { Math.random = o; return r; }; if (sel) document.querySelector(sel).click(); else { SMITH.guard = 0; smithClick('go'); } }, [r, sel]);
const run = (page, n) => page.evaluate(n => { for (let i = 0; i < n; i++) smithTick(1 / 60); return SMITH.st; }, n);
const go = page => page.evaluate(() => { SMITH.guard = 0; smithClick('go'); });

test('강화 공방: 두드림 → 바늘이 굴린 자리에 멈춤 → 성공·그대로·하락·파괴·강화석이 막음', async ({ page }) => {
  await open(page); await roll(page, 0.1, '.egbtn');
  await expect(page.locator('#smith')).toBeVisible(); await expect(page.locator('.smlv')).toHaveText('+12▸+13'); await expect(page.locator('.smgo')).toContainText('두드리는 중');
  const cost = await page.locator('.smgo small').textContent(); expect(await page.evaluate(() => [G.pd.enh.starstick, loadGame().enh.starstick])).toEqual([13, 13]); // 결과는 먼저 저장
  await run(page, 20); expect(await page.locator('.smgo small').textContent()).toBe(cost); // 두드리는 동안 다음 단계 값이 새지 않음
  await page.click('#smith .fgsay'); // 톡 = 바로 결과
  await expect(page.locator('#smith')).toHaveAttribute('data-res', 'up'); await expect(page.locator('.smlv')).toContainText('강화 성공!'); await expect(page.locator('.smst')).toContainText('공격력 ▲');
  expect(await page.evaluate(() => Math.round(parseFloat(document.querySelector('.smnd').style.left)))).toBe(10); await expect(page.locator('.smseg .s-up')).toHaveClass(/on/);
  // 여백: 테두리 ↔ 내용
  const m = await page.evaluate(() => { const r = s => document.querySelector('#smith ' + s).getBoundingClientRect(), b = r('.fgbox'); return { side: r('.fgcv').left - b.left, head: r('.fgcv').top - r('.fghd').bottom, bottom: b.bottom - r('.smhint').bottom, btn: r('.smft').top - r('.smopt').bottom, in: b.right - r('.smgo').right, over: document.querySelector('#smith .fgbox').scrollHeight - document.querySelector('#smith .fgbox').clientHeight }; });
  expect(m.side).toBeGreaterThanOrEqual(10); expect(m.in).toBeGreaterThanOrEqual(10); expect(m.head).toBeGreaterThanOrEqual(8); expect(m.bottom).toBeGreaterThanOrEqual(12); expect(m.btn).toBeGreaterThanOrEqual(8); expect(m.over).toBeLessThanOrEqual(1);
  const at = async (en, r, stone) => { await page.evaluate(([en, stone]) => { G.pd.enh.starstick = en; calcStats(); enhStoneSet(stone); }, [en, stone]); await roll(page, r); await run(page, 200); return page.evaluate(() => [document.querySelector('#smith').dataset.res, G.pd.enh.starstick, Math.round(SMITH.pos * 1000) / 1000]); };
  expect(await at(22, 0.99, false)).toEqual(['keep', 22, 0.99]);
  expect(await at(22, 0.4, false)).toEqual(['down', 21, 0.4]);
  expect(await at(22, 0.47, false)).toEqual(['boom', 17, 0.47]); await expect(page.locator('.smlv')).toContainText('파괴');
  const s0 = await page.evaluate(() => G.pd.stones); expect(await at(22, 0.46, true)).toEqual(['saved', 21, 0.46]); expect(await page.evaluate(() => G.pd.stones)).toBe(s0 - 120); await expect(page.locator('.smleg')).toContainText('파괴 막음');
  expect(await at(24, 0.01, false)).toEqual(['up', 25, 0.01]); await expect(page.locator('.enhfx.e25')).toHaveCount(1); await expect(page.locator('.smgo')).toContainText('돌파하기'); // +25 다음은 한계 돌파
  await page.evaluate(() => { SMITH.guard = 0; }); await page.click('#smith [data-sm="end"]'); await expect(page.locator('#smith')).toBeHidden(); await expect(page.locator('.card.enh.brk')).toContainText('+25');
});

test('한계 돌파: 성공 칸은 가운데, 천장이 깨지면 화면 전체 연출 · 강화석이 모자라면 알림', async ({ page }) => {
  await open(page, { enh: { starstick: 25 }, stones: 2600 }); await roll(page, 0.5, '[data-m="brk"]');
  await expect(page.locator('#smith')).toHaveClass(/brk/); await expect(page.locator('.smopt')).toBeEmpty(); await run(page, 160);
  expect(await page.evaluate(() => [document.querySelector('#smith').dataset.res, G.pd.enh.starstick, G.pd.stones, SMITH.pos > 0.545 || SMITH.pos < 0.455])).toEqual(['keep', 25, 1600, true]);
  await roll(page, 0.03); await run(page, 125); expect(await page.evaluate(() => [document.querySelector('#smith').dataset.res, G.pd.enh.starstick, SMITH.pos > 0.455 && SMITH.pos < 0.545])).toEqual(['up', 26, true]);
  await run(page, 60); await expect(page.locator('.enhfx.brk')).toContainText('한계 돌파 +26');
  await go(page); await expect(page.locator('#toasts')).toContainText('강화석이 900개 모자라요'); expect(await page.evaluate(() => [SMITH.st, G.pd.stones])).toEqual(['done', 600]);
});

test('강화하기를 꾹 누르면 연달아, 손을 떼면 멈추고 강화석이 떨어져도 멈춤', async ({ page }) => {
  await open(page, { enh: { starstick: 5 } }); await roll(page, 0.99, '.egbtn'); await run(page, 120); await page.waitForTimeout(260);
  await page.evaluate(() => { Math.random = () => 0.97; }); // 계속 「그대로」
  const n0 = await page.evaluate(() => G.pd.stats.enhTry), b = await page.locator('.smgo').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
  await page.waitForFunction(n => G.pd.stats.enhTry >= n + 4, n0, { timeout: 12000 }); await page.mouse.up(); await run(page, 90); await page.waitForTimeout(100);
  const n1 = await page.evaluate(() => G.pd.stats.enhTry); await run(page, 120); expect(await page.evaluate(() => [G.pd.stats.enhTry, SMITH.hold])).toEqual([n1, false]);
  // 강화석을 쓰던 중 떨어지면: 막아 줄 게 없으니 멈춤
  await page.evaluate(() => { G.pd.enh.starstick = 12; G.pd.stones = 6; enhStoneSet(true); smithPaint(); SMITH.guard = 0; }); await page.mouse.down(); await run(page, 600); await page.mouse.up();
  expect(await page.evaluate(() => [G.pd.stats.enhTry, G.pd.stones, SMITH.hold])).toEqual([n1 + 2, 0, false]);
});

test('강화 물려받기: 골드·강화석이 모자라면 얼마나 모자란지 알려 줌', async ({ page }) => {
  await open(page, { enh: { starstick: 25 }, gold: 1000000, stones: 10 });
  await page.click('.eqpick [data-v="h:weapon"]').catch(() => {}); await page.evaluate(() => { itdClose(); }); await page.click('[data-m="invsel"][data-v="star_net"]');
  const x = page.locator('.xfer [data-m="xfer"]'); await expect(x).toBeDisabled(); expect(await x.evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(226, 218, 222)'); // 못 누르는 버튼은 회색
  await x.click({ force: true }); await expect(page.locator('#toasts')).toContainText('골드 4,000,000G와 강화석 990개가 모자라요'); await expect(page.locator('#confirm')).toBeHidden();
  await page.evaluate(() => { G.pd.gold = 1e8; G.pd.stones = 5000; renderMenu(); }); await x.click(); await expect(page.locator('#confirm')).toBeVisible();
});

test('강화 공방이 작은 화면·눕힌 화면·PC 에서도 안 넘침', async ({ page }) => {
  await open(page, { enh: { starstick: 22 } }); await page.click('.egbtn'); await run(page, 150);
  for (const [w, h] of [[320, 568], [360, 640], [390, 844], [844, 390], [1280, 800]]) {
    await page.setViewportSize({ width: w, height: h }); const m = await page.evaluate(() => { const b = document.querySelector('#smith .fgbox').getBoundingClientRect(), g = [...document.querySelectorAll('#smith .fgbox > :not(.fghd), #smith .fghd .xbtn')].map(e => e.getBoundingClientRect()); return [b.top, innerHeight - b.bottom, Math.min(...g.filter(r => r.width).map(r => b.right - r.right)), document.querySelector('#smith .fgbox').scrollWidth - document.querySelector('#smith .fgbox').clientWidth, document.querySelector('#smith .fgbox').scrollHeight - document.querySelector('#smith .fgbox').clientHeight]; });
    expect(m[0], `${w}x${h}`).toBeGreaterThanOrEqual(0); expect(m[1], `${w}x${h}`).toBeGreaterThanOrEqual(0); expect(m[2], `${w}x${h}`).toBeGreaterThanOrEqual(8); expect(m[3], `${w}x${h}`).toBeLessThanOrEqual(0); expect(m[4], `${w}x${h} 스크롤 없이`).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `test-results/smith-${w}.png` });
  }
});
