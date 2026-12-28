import { test, expect, withSave, URL_MAIN } from './fixtures.mjs';

const C = { zone: 0, cleared: 1, intro: 1, seen: {} }, CH = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => ['ch' + c, C]));
const pad = (page, inner, outer) => page.evaluate(([i, o]) => { const a = document.querySelector(i).getBoundingClientRect(), b = document.querySelector(o).getBoundingClientRect(); return [a.left - b.left, b.right - a.right]; }, [inner, outer]);

test('도감 「어디서 나와?」: 장·던전마다 드롭 표 · 여백 · 화면 밖으로 안 넘침', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 5, boriJoined: true, inv: { fist: 1, star_net: 1 }, ...CH });
  await page.evaluate(() => { lobbyMenu('book'); });
  await page.click('[data-m="bookseg"][data-v="loot"]');
  for (const [at, txt] of [['c1', '오로라 세트'], ['c6', '콜로세움 대검투사'], ['c10', '불꽃놀이 세트']]) {
    await page.click(`[data-m="lootat"][data-v="${at}"]`); await expect(page.locator('#menu .lbox').first()).toBeVisible(); await expect(page.locator('#mbody')).toContainText(txt); await expect(page.locator('.lcell i').first()).toHaveText(at === 'c1' ? '확정' : /^\d+(\.\d+)?%$|^처음 1개$/);
    const [l, r] = await pad(page, '.lbox', '#mbody'); expect(l).toBeGreaterThanOrEqual(10); expect(r).toBeGreaterThanOrEqual(10);
    expect(await page.evaluate(() => { const b = document.querySelector('#mbody'); return b.scrollWidth - b.clientWidth; })).toBeLessThanOrEqual(0);
  }
  await page.click('[data-m="lootat"][data-v="c6"]'); await expect(page.locator('.lcell.got').first()).toContainText('별똥별 잠자리채');
  await page.click('[data-m="lootat"][data-v="dball"]'); await expect(page.locator('#mbody')).toContainText('첫 데이트 장미 한 송이'); await expect(page.locator('#mbody')).toContainText('40번 깨는 동안');
  await page.click('[data-m="bookseg"][data-v="book"]'); await expect(page.locator('.bookhead')).toContainText('/ 253');
});

test('강화 물려주기: 가방 장비를 누르면 줄이 보이고, 확인하면 강화·재련이 옮겨지고 바로 낌', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 5, gold: 90000000, stones: 20000, inv: { fist: 1, starstick: 1, star_net: 1 }, enh: { starstick: 28 }, ref: { starstick: { n: 3, lines: [{ k: 'atkP', g: 3, v: 15, x: 1 }] } }, eq: { weapon: 'starstick', hat: 'cap_grey', armor: 'fleece', shoes: 'sneakers', bag: 'silverbag', lens: 'lens_clear', glove: 'glove_bare' }, ...CH });
  await page.evaluate(() => { lobbyMenu('equip'); });
  await page.click('[data-m="invsel"][data-v="star_net"]');
  await expect(page.locator('.invdet')).toContainText('나오는 곳: 4~6장 몬스터 · 6장 콜로세움 대검투사');
  await expect(page.locator('.xfer')).toContainText('강화 물려받기 +28');
  // 12/28 게시판 13번: 비교는 강화를 물려받은 뒤 기준 — 그냥 끼면 약해도 물려받으면 세지는 걸 바로 알 수 있게
  await expect(page.locator('.invcmp.up b')).toHaveText('강화 +28 물려받으면'); await expect(page.locator('.invcmp.up')).toContainText('전투력 ▲'); await expect(page.locator('.invraw')).toContainText('그냥 끼면 전투력 ▼'); await expect(page.locator('.invc[data-v="star_net"] .ivu')).toHaveText(/^▲/);
  const will = await page.evaluate(() => Number(document.querySelector('.invcmp p small').textContent.split('→')[1].replace(/\D/g, '')));
  const [l, r] = await pad(page, '.xfer', '.invdet'); expect(l).toBeGreaterThanOrEqual(10); expect(r).toBeGreaterThanOrEqual(10);
  await page.click('[data-m="xfer"]'); await page.click('#cfYes');
  const s = await page.evaluate(() => { const p = loadGame(); return [p.eq.weapon, p.enh.star_net, p.enh.starstick || 0, p.ref.star_net.lines[0].v, p.gold, p.stones]; });
  expect(await page.evaluate(() => pvpSnap().power)).toBe(will); // 미리 보여 준 전투력 그대로
  expect(s.slice(0, 5)).toEqual(['star_net', 28, 0, 15, 70000000]); expect(s[5]).toBeGreaterThanOrEqual(17800);
});

test('사냥: 몬스터는 그 장 세트를, 스테이지 보스는 정해진 초월을 떨어뜨림', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 50, cleared: 5, boriJoined: true, chap: 7, inv: { fist: 1 }, ...CH, ch7: { zone: 25, cleared: 1, intro: 1, seen: { 25: 1, 26: 1, 27: 1, 28: 1 } } });
  const got = await page.evaluate(() => { G.pd = loadGame(); startZone(25); G.auto = false; const r0 = Math.random;
    G.drops = []; const e = spawnEnemy(ZONES[25].boss, G.P.x + 40, G.P.y); e.spawnT = 0; killEnemy(e); const boss = G.drops.filter(d => d.kind === 'item').map(d => d.id);
    let sky; Math.random = () => 0.001; try { sky = rollSky(25); } finally { Math.random = r0; } return { boss, sky, field: fieldIds(lootCh(), 4) }; });
  expect(got.boss.filter(id => ['k7_ecobag', 'b_apron7'].includes(id)).length).toBeLessThanOrEqual(1); // 12/28: 처음 잡을 때만 확정(tests/unit/diff.test.mjs)
  expect(got.sky).toBe('fire_bag'); expect(got.field).toContain('k7_pan');
});
