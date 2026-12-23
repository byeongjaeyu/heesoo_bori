import { test, expect, withSave, tap, enterZone, URL_MAIN } from './fixtures.mjs';
const sv = page => page.evaluate(() => loadGame());

test('몬스터 카드: 로비 메뉴 → 팩 뜯기 → 앨범·상세·공격력 올리는 길 (여백)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, cleared: 2, gold: 5000000 });
  await expect(page.locator('#tBag .dot')).toBeVisible(); await tap(page, '#tBag'); await page.click('#tabs [data-m="tab"][data-v="card"]');
  await expect(page.locator('.mcpack b')).toContainText('4개'); // 오늘 1 + 1장 3
  const gap = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), b = r('#mbody'), h = r('.mchead'), p = r('.mcpack'), bt = r('.mcpack .btn'); return [h.top - r('#menu .mhead').bottom, h.left - b.left, b.right - h.right, p.top - h.bottom, p.right - bt.right]; });
  expect(gap[0]).toBeGreaterThanOrEqual(8); for (const g of gap.slice(1)) expect(g).toBeGreaterThanOrEqual(8);
  await page.screenshot({ path: 'test-results/shots/card-tab.png' });
  const a0 = await page.evaluate(() => G.st.atk); await page.click('[data-c="open"]'); await expect(page.locator('#cpk .cpk1')).toHaveCount(3); await expect(page.locator('#cpk .cpk1.open')).toHaveCount(3, { timeout: 5000 }); await expect(page.locator('#cpk .cpks')).toContainText('공격력');
  await page.waitForTimeout(700); await page.screenshot({ path: 'test-results/shots/card-pack.png' });
  const over = await page.evaluate(() => [...document.querySelectorAll('#cpk .cpk1, #cpk .btn')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 6 && r.right <= innerWidth - 6 && r.bottom <= innerHeight; })); expect(over).toBe(true);
  let s = await sv(page); expect([s.card.pk, Object.values(s.card.n).reduce((a, b) => a + b, 0)]).toEqual([3, 3]); // 결과는 뜯는 순간 저장
  await page.waitForTimeout(400); await page.click('#cpk [data-ck="more"]'); await page.click('#cpk', { position: { x: 8, y: 8 } }); await expect(page.locator('#cpk .cpk1.open')).toHaveCount(3); await page.waitForTimeout(450); await page.click('#cpk [data-ck="close"]'); await expect(page.locator('#cpk')).toBeHidden();
  await expect(page.locator('.mcpack b')).toContainText('2개'); expect(await page.evaluate(() => G.st.atk)).toBeGreaterThanOrEqual(a0);
  await page.click('[data-c="buy"]'); await expect(page.locator('.mcpack b')).toContainText('3개'); expect((await sv(page)).gold).toBe(4900000);
  await page.click('[data-c="ways"]'); await expect(page.locator('.mcw')).toHaveCount(7);
  await page.click('.mcch[data-v="1"]'); const n = await page.evaluate(() => cardOfSet(1).length); await expect(page.locator('.mcb')).toHaveCount(n); await page.click('.mcb >> nth=0'); await expect(page.locator('.mcdet')).toContainText('STAGE 1');
  await page.click('.mcch[data-v="0"]'); await expect(page.locator('.mcb')).toHaveCount(9); await expect(page.locator('.mcb .lock')).toHaveCount(9);
});

test('몬스터 카드: 잡으면 나오고 공격력이 바로 오름 · 보스는 큰 카드 · 첫 가이드 중엔 조용히', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 30, cleared: 1, zone: 0 }); await enterZone(page, 0);
  const r = await page.evaluate(() => {
    G.auto = false; G.enemies = []; G.pd.card = { n: {}, p: { slime: 149, boss1: 9 }, pk: 0, ch: {} };
    const a0 = calcStats().atk, e = spawnEnemy('slime', G.P.x + 20, G.P.y); e.spawnT = 0; e.elite = false; killEnemy(e); const f = G.fx.some(x => x.k === 'mcard'); renderGame();
    const b = spawnEnemy('boss1', G.P.x + 30, G.P.y); b.spawnT = 0; killEnemy(b); return [f, G.pd.card.n.slime, G.pd.card.n.boss1, G.st.cardAtk, G.st.atk >= a0];
  });
  expect(r[0]).toBe(true); expect(r.slice(1, 3)).toEqual([1, 1]); expect(r[3]).toBeCloseTo(0.004); expect(r[4]).toBe(true);
  await expect(page.locator('#toasts')).toContainText('공격력 +0.1%'); await expect(page.locator('#cardpop')).toBeVisible(); await expect(page.locator('#cardpop')).toContainText('공격력 +0.3%');
  await page.waitForTimeout(500); await page.screenshot({ path: 'test-results/shots/card-pop.png' });
  const q = await page.evaluate(() => { document.querySelector('#toasts').innerHTML = ''; document.querySelector('#cardpop').hidden = true; G.pd.guide = 2; G.pd.card = { n: {}, p: { slime: 149 }, pk: 0, ch: {} }; const e = spawnEnemy('slime', G.P.x + 20, G.P.y); e.spawnT = 0; killEnemy(e); return [G.pd.card.n.slime, document.querySelector('#toasts').textContent.includes('카드')]; });
  expect(q).toEqual([1, false]);
});

test('몬스터 그림: 모두 그려지고, 정한 칸 밖에서 잘린 곳 없음 · 바라보는 쪽', async ({ page }) => {
  await page.goto(URL_MAIN);
  const bad = await page.evaluate(() => {
    const out = [];
    for (const k in MONART) {
      const c = artCanvas(k), w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let n = 0, cut = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!d[i + 3]) continue; n++; if ((x === 0 || x === w - 1 || y === 0) && d[i] + d[i + 1] + d[i + 2] > 190) cut++; }
      if (n < w * h * 0.25) out.push(k + ' 비었음'); if (cut > 10) out.push(k + ' 잘림 ' + cut);
    }
    return out;
  });
  expect(bad).toEqual([]);
  // 모든 몬스터를 필드에 세워 그려 봄 (오류 없음)
  await withSave(page, URL_MAIN, { lv: 50, cleared: 1 }); await enterZone(page, 0);
  const n = await page.evaluate(() => { let n = 0; for (const k in MONS) { G.enemies = []; for (const f of [1, -1]) { const e = spawnEnemy(k, G.P.x + 20 * f, G.P.y - 10); e.spawnT = 0; e.face = f; e.elite = f > 0 && !e.boss; } renderGame(); n++; } G.enemies = []; return n; });
  expect(n).toBeGreaterThan(160);
});
