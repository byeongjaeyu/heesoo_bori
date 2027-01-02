// 꾸미기 한 벌 옷 (12/23): 옷장(희수·보리) · 입어 보기 · 사기 · 로비·필드·랭킹 스냅샷에 그대로
import { test, expect, URL_MAIN, enterZone, openTab, withSave } from './fixtures.mjs';

const px = page => page.evaluate(() => [drawHash(heeSet().down[0].n), drawHash(boriSpr('sit').n)]);
const HASH = () => { window.drawHash = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 7; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) | 0; return h; }; };

test('꾸미기 탭: 장비 모습은 없고 꾸미기 옷만 — 입기·입어 보기·사기·벗기', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 30, gold: 5000500, boriJoined: true, inv: { fist: 1, cap_grey: 1, fleece: 1, sneakers: 1, silverbag: 1, cap_sky: 1, aurorabag: 1 }, book: { cap_sky: 1, aurorabag: 1 } });
  await enterZone(page, 1); await page.evaluate(HASH); const base = await px(page), atk0 = await page.evaluate(() => G.st.atk);
  await openTab(page, 'look');
  await expect(page.locator('#menu [data-m=look]')).toHaveCount(0); await expect(page.locator('.coscard')).toHaveCount(14); // 장비 그대로 · 신년 한복 · 골드 옷 넷 · 젤리 옷 여덟(젤리가 없어도 구경은 됨, 12/25)
  // 여백: 무대 위 10px↑ · 좌우 10px↑ · 가로로 안 넘침
  const b = await page.evaluate(() => { const r = s => { const e = document.querySelector(s); return e.getBoundingClientRect(); }, m = r('#menu .panel'), st = r('.cosstage'), hd = r('#menu .mhead'), g = r('.cosgrid'); return { top: st.top - hd.bottom, l: st.left - m.left, r: m.right - st.right, over: document.querySelector('.cosgrid').scrollWidth - g.width, seg: r('.cosseg').bottom - g.top }; });
  { expect(b.top).toBeGreaterThanOrEqual(8); expect(b.l).toBeGreaterThanOrEqual(10); expect(b.r).toBeGreaterThanOrEqual(10); expect(b.over).toBeLessThanOrEqual(1); expect(b.seg).toBeLessThanOrEqual(-8); }
  await page.click('[data-m=cos][data-v=h_hanbok]'); await expect(page.locator('.coscard.on')).toContainText('신년 한복');
  await page.click('[data-m=cos][data-v=h_robot]'); await expect(page.locator('.cosstage em')).toHaveText('입어 보는 중'); // 아직 안 산 옷은 입어 보기만
  expect(await page.evaluate(() => [cosOn(G.pd, 'h'), G.pd.gold])).toEqual(['h_hanbok', 5000500]);
  await page.click('[data-m=cosBuy]'); await expect(page.locator('#confirmT')).toContainText('5,000,000G'); await page.click('#cfYes');
  await expect(page.locator('.coscard.on')).toContainText('로봇'); await expect(page.locator('[data-m=cosBuy]')).toHaveCount(0);
  await page.click('[data-m=cosWho][data-v=b]'); await page.click('[data-m=cos][data-v=b_robot]'); await expect(page.locator('[data-m=cosBuy]')).toBeDisabled(); // 골드가 모자람
  await page.click('[data-m=cos][data-v=b_hanbok]');
  expect(await page.evaluate(() => { const s = loadGame(); return [s.cos.h, s.cos.b, s.cos.own.h_robot, s.gold, G.st.atk]; })).toEqual(['h_robot', 'b_hanbok', 1, 500, atk0]);
  const worn = await px(page); expect(worn[0]).not.toBe(base[0]); expect(worn[1]).not.toBe(base[1]);
  // 벗으면 처음 모습 그대로
  await page.click('[data-m=cos][data-v=""]'); await page.click('[data-m=cosWho][data-v=h]'); await page.click('[data-m=cos][data-v=""]'); expect(await px(page)).toEqual(base);
  await page.click('button[data-m=hair][data-v=choco]'); expect(await page.evaluate(() => loadGame().look.hair)).toBe('choco'); // 헤어 색은 그대로 있음
});

test('보리를 못 만났으면 보리 옷장은 잠김', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 2, boriJoined: false }); await enterZone(page, 0); await openTab(page, 'look');
  await page.click('[data-m=cosWho][data-v=b]'); await expect(page.locator('.cosno')).toBeVisible(); await expect(page.locator('.coscard').first()).toBeDisabled();
});

test('로비·모든 자세·랭킹 그림·5장 어린 희수', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_MAIN, { lv: 50, cleared: 1, boriJoined: true, beq: { bcloth: 'b_knit', btoy: null }, cos: { h: 'h_robot', b: 'b_robot', own: { h_robot: 1, b_robot: 1 } } });
  await page.evaluate(HASH);
  // 로비(타이틀)에서도 보리까지 옷을 입고 있음
  expect(await page.evaluate(() => [G.state, G.pd, cosOn(TITLE_PD, 'b'), boriSpr('sit') === SPRC['b_sit|b_robot']])).toEqual(['title', null, 'b_robot', true]);
  const r = await page.evaluate(() => {
    G.pd = loadGame(); const out = {}, S = heeSet();
    out.poses = new Set([...S.down, ...S.up, ...S.right, ...S.phone].map(s => drawHash(s.n))).size; out.size = [S.down[0].W, S.down[0].H, boriSpr('sit').W, boriSpr('runA').W];
    const snap = pvpSnap().snap; out.snap = [snap.vis.cos, snap.beq.cos];
    out.url = fighterURL(snap, 4) !== fighterURL(Object.assign({}, snap, { vis: snap.eq, beq: null }), 4);
    out.bad = fighterURL(Object.assign({}, snap, { vis: Object.assign({}, snap.eq, { cos: '<img>' }) }), 4) === fighterURL(Object.assign({}, snap, { vis: snap.eq }), 4); // 남이 보낸 모르는 옷은 무시
    out.wed = drawHash(heeSet({ hat: 'veil', cloth: 'gown', shoe: 'heel', bag: 'none' }).down[0].n) !== drawHash(S.down[0].n); // 컷신 전용 옷이 먼저
    return out;
  });
  expect(r).toEqual({ poses: 11, size: [14, 21, 12, 15], snap: ['h_robot', 'b_robot'], url: true, bad: true, wed: true }); expect(errs).toEqual([]);
});

test('카툰 옷 (12/24): 종이에 펜으로 그린 흑백 그림 — 자리·크기는 그대로, 선은 꿈틀, 어디서나 부드럽게', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_MAIN, { lv: 50, cleared: 1, boriJoined: true, cos: { h: 'h_cartoon', b: 'b_cartoon', own: { h_cartoon: 1, b_cartoon: 1 } } });
  await page.evaluate(HASH);
  const r = await page.evaluate(() => {
    G.pd = loadGame(); const S = heeSet(), all = [...S.down, ...S.up, ...S.right, ...S.phone, ...['sit', 'sitT', 'runA', 'runB'].map(boriSpr)], out = {};
    out.size = all.map(s => s.W + 'x' + s.H); out.poses = new Set(all.map(s => drawHash(s.n))).size;
    out.boil = all.every(s => new Set([0, 1, 2].map(v => drawHash(inkNow(s, v).n))).size === 3); // 세 번 그린 그림이 저마다 다름
    // 색이 없음 (종이색·펜 색만) · 그림 가장자리가 칸 밖으로 안 잘림(맨 윗줄·양옆이 비어 있음)
    out.gray = all.every(s => { const d = s.n.getContext('2d').getImageData(0, 0, s.n.width, s.n.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 26) return false; return true; });
    out.cut = all.every(s => { const w = s.n.width, h = s.n.height, g = s.n.getContext('2d'), n = (x, y, a, b) => { const d = g.getImageData(x, y, a, b).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) k++; return k; }; return n(0, 0, 1, h) + n(w - 1, 0, 1, h) + n(0, 0, w, 1) < 24; });
    const snap = pvpSnap().snap; out.url = [fighterURL(snap, 4), pvpFaceURL(snap.vis, snap.hair), faceURL('hee'), faceURL('bori')].every(u => u.endsWith('#ink'));
    return out;
  });
  expect(r.size.slice(0, 11).every(x => x === '14x21')).toBe(true); expect(r.size.slice(11)).toEqual(['12x12', '12x12', '15x10', '15x10']);
  expect([r.poses, r.boil, r.gray, r.cut, r.url]).toEqual([15, true, true, true, true]);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.tprof img')).imageRendering)).toBe('auto'); // 로비 얼굴도 각지지 않게
  expect(errs).toEqual([]);
});

test('나중에 나온 옷들(네온·뜨개 인형·선녀·백조·장미·흑룡·커튼): 자세마다 다른 그림 · 크기·발 자리는 그대로 · 짝도 같이 · 랭킹 그림', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.goto(URL_MAIN); await page.evaluate(HASH);
  const r = await page.evaluate(() => ['neon', 'doll', 'seon', 'swan', 'rose', 'dragon', 'curtain'].map(k => {
    const pd = Object.assign(newPD(), { lv: 50, cleared: 1, boriJoined: true, cos: { h: 'h_' + k, b: 'b_' + k, own: { ['h_' + k]: 1, ['b_' + k]: 1 } } }); G.pd = pd; calcStats();
    const S = heeSet(), H = [...S.down, ...S.up, ...S.right, ...S.phone], B = ['sit', 'sitT', 'runA', 'runB'].map(boriSpr), snap = pvpSnap().snap;
    const foot = s => { const w = s.n.width, h = s.n.height, d = s.n.getContext('2d').getImageData(0, 0, w, h).data; for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) return s.H * (1 - (y + 1) / h); return 99; }; // 바닥에서 뜬 높이 (화면 칸)
    return [k, new Set([...H, ...B].map(s => drawHash(s.n))).size, H.every(s => s.W === 14 && s.H === 21), B.map(s => s.W + 'x' + s.H).join(), Math.max(...[S.down[0], S.up[0], S.right[0], ...B].map(foot)) <= 1.1, !!S.down[0].sm, fighterURL(snap, 4).endsWith('#ink'), cosName('h_' + k) !== ''];
  }));
  expect(r).toEqual(['neon', 'doll', 'seon', 'swan', 'rose', 'dragon', 'curtain'].map((k, i) => [k, 15, true, '12x12,12x12,15x10,15x10', true, i < 2, i < 2, true])); // 선녀는 도트인데(부드럽게 안 늘림) 가만히 있어도 날개옷이 세 장으로 나부낌
  const w = await page.evaluate(() => { G.pd = Object.assign(newPD(), { boriJoined: true, cos: { h: 'h_seon', b: 'b_seon', own: { h_seon: 1, b_seon: 1 } } }); return [heeSet().down[0], boriSpr('sit')].map(s => [new Set([0, 1, 2].map(i => drawHash(inkNow(s, i).n))).size, !!inkNow(s, 1).sm, s.n.width]); });
  expect(w).toEqual([[3, false, 28], [3, false, 24]]); expect(errs).toEqual([]);
});

test('옷장: 아래쪽 옷을 골라도 입어 본 모습과 값이 위에 보임', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, { lv: 50, cleared: 1, gold: 9000000, boriJoined: true }); await enterZone(page, 1); await openTab(page, 'look');
  await page.click('[data-m=cos][data-v=h_dragon]'); await page.locator('[data-m=cos][data-v=h_dragon]').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'test-results/shots/closet-new.png' });
  const y = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), b = r('#mbody'), t = r('.cosstage'), i = r('.cosinfo'), c = r('[data-m=cos][data-v=h_dragon]'); return [t.top - b.top, c.bottom - i.bottom, b.bottom - i.bottom, r('.cosinfo .jlp').width]; });
  expect(y[0]).toBeGreaterThanOrEqual(-1); expect(y[1]).toBeGreaterThan(20); expect(y[2]).toBeGreaterThan(200); expect(y[3]).toBeGreaterThan(60);
});
