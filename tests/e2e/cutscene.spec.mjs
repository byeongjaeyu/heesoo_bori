// 컷신 (12/23 사용자: 「이야기를 누르면 원래 있던 광장이 비치고 버튼이 남음 · 큰 글씨가 김치냉장고 뒤로 감」)
import { test, expect, withSave, MOCK_SB, URL_MAIN } from './fixtures.mjs';
const C = { zone: 0, cleared: 1, intro: 1, seen: {} };
const ALL = { lv: 50, cleared: 3, boriJoined: true, ch2: C, ch3: C, ch4: C, ch5: C, ch6: C, ch7: C, ch8: C, ch9: C, ch10: C, ch11: C };

test('모든 이야기 장면이 화면을 빈틈없이 칠함 (빈 자리로 원래 있던 화면이 비치지 않게)', async ({ page }) => {
  await withSave(page, URL_MAIN, ALL);
  for (const [width, height] of [[390, 844], [1280, 720], [844, 390]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(150);
    const bad = await page.evaluate(() => { G.pd = loadGame(); const st = G.state, L = [...new Set(['park', 'gate', 'home', 'escape', ...CHAPTERS.filter(c => c && c.cut).flatMap(c => c.cut.scenes)])], out = []; CUT.base = '#ff00fe'; CUT.A = {}; G.state = 'cut';
      for (const k of L) { CUT.scene = k; renderCut(); const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 0 && d[i + 2] === 254) n++; if (n) out.push(k + ' ' + n); }
      CUT.base = '#2b1b24'; G.state = st; G.pd = null; return [L.length > 30, out]; });
    expect(bad, width + '×' + height).toEqual([true, []]);
  }
});

test('큰 글씨는 물건보다 앞: 7장 엔딩 김치냉장고', async ({ page }) => {
  await withSave(page, URL_MAIN, ALL); await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(150);
  const n = await page.evaluate(() => { G.pd = loadGame(); G.state = 'cut'; const cnt = A => { clearA(CUT.A); Object.assign(CUT.A, A, { big: 0.1, bigText: '8장 · 명절 대작전', bigCol: '#12ff34' }); CUT.scene = 'hkitchen'; G.time = 50; renderCut(); const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let c = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 18 && d[i + 1] === 255 && d[i + 2] === 52) c++; return c; };
    const free = cnt({}), hid = cnt({ kfridge: { x: 0 }, fridge: { x: 0 } }); return [free > 50, free === hid]; });
  expect(n).toEqual([true, true]);
});

test('광장에서 이야기 다시보기: 보는 동안 채팅창·버튼이 안 보이고, 끝나면 광장 그대로', async ({ page }) => {
  await withSave(page, URL_MAIN, ALL); await page.evaluate(MOCK_SB);
  await page.evaluate(() => { localStorage.setItem('hb_acc_ask', String(Date.now())); __rows.push({ user_id: 'u-me', nickname: '광장희수', snap: {}, power: 900, rating: 1000, wins: 0, losses: 0 }); });
  await page.evaluate(() => plazaOpen()); await expect(page.locator('#plazaUI')).toBeVisible();
  await page.evaluate(() => { document.querySelectorAll('#accGate').forEach(e => { e.hidden = true; }); openMenu('story'); });
  await page.click('[data-m=replay][data-v="7:0"]'); await page.waitForFunction(() => G.state === 'cut');
  await expect(page.locator('#plazaUI')).toBeHidden(); await expect(page.locator('#menu')).toBeHidden(); await expect(page.locator('#hud')).toBeHidden();
  await page.click('#skip'); await page.waitForTimeout(150); await expect(page.locator('#plazaUI')).toBeHidden(); // 어두워지는 동안에도 안 보임
  await page.waitForFunction(() => G.state === 'menu'); await expect(page.locator('#menu')).toBeVisible(); await expect(page.locator('#plazaUI')).toBeVisible(); expect(await page.evaluate(() => !!G.plaza)).toBe(true);
});

test('맵 소품: 시작 자리·출구·보스 자리를 막지 않고, 갇힌 빈터(몬스터가 생겨도 못 가는 곳)가 없음', async ({ page }) => {
  await withSave(page, URL_MAIN, ALL);
  const r = await page.evaluate(() => ZONES.map((z, i) => {
    const W = buildWorld(i), near = (x, y, d) => W.solids.some(s => solidNear(s, x, y, d)), S = 6, nx = Math.floor(W.W / S), ny = Math.floor(W.H / S), top = W.top || 34;
    // 시작 자리에서 걸어갈 수 있는 칸을 모두 칠해 봄
    const free = (x, y, m) => x >= 14 && x <= W.W - 14 && y >= top && y <= W.H - 14 && !near(x, y, m), seen = new Uint8Array(nx * ny), q = [[Math.floor(W.start.x / S), Math.floor(W.start.y / S)]]; seen[q[0][1] * nx + q[0][0]] = 1;
    while (q.length) { const [a, b] = q.pop(); for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + c, Y = b + d; if (X < 0 || Y < 0 || X >= nx || Y >= ny || seen[Y * nx + X] || !free(X * S, Y * S, 5)) continue; seen[Y * nx + X] = 1; q.push([X, Y]); } }
    let pocket = 0; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (free(x * S, y * S, 14) && !seen[y * nx + x]) pocket++;
    return [z.theme, near(W.start.x, W.start.y, 14), near(W.gate.x, W.gate.y + 26, 14) || pocket > 0, W.decor.length >= 8];
  }));
  for (const [k, a, b, c] of r) expect([k, a, b, c || k === 'stand']).toEqual([k, false, false, true]); // 응원석은 의자가 바닥 그림이라 소품이 적음
  // 희수 광장: 엄마·아빠 자리가 건물에 안 묻힘 (보스 문·길은 town.spec 이 마을마다 걸어 봄)
  expect(await page.evaluate(() => { const W = buildWorld('main'); return [[W.start.x + 52, W.start.y - 74], [W.start.x - 58, W.start.y - 74]].filter(([x, y]) => W.solids.some(s => solidNear(s, x, y, 8))).length; })).toBe(0);
  // 2장 낚시터(draw/coast.js): 스테이지 보스·던전 보스가 나오는 자리가 비어 있고, 움직이는 물·물고기 그림자가 있음
  expect(await page.evaluate(() => [4, 5, 6, 7].map(z => { const W = buildWorld(z), th = THEME[ZONES[z].theme]; for (let t = 0; t < 9; t++) th.drawOver(W, t * 0.7, t * 60); return [W.sea.length > 0, W.solids.some(s => solidNear(s, 280, 300, 40) || solidNear(s, 280, W.start.y - 160, 34) || solidNear(s, 280, W.start.y - 150, 34))]; }))).toEqual([[true, false], [true, false], [true, false], [true, false]]);
  // 2장 주차장은 주차장 그대로 (5장 공터와 이름이 겹쳐 바뀌었던 것)
  expect(await page.evaluate(() => [ZONES[4].theme, ZONES[18].theme, buildWorld(4).theme, buildWorld(18).theme, THEME.lot.sea])).toEqual(['lot', 'yard', 'lot', 'lot', 1]);
});
