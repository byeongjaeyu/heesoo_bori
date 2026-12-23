// 꾸미기 한 벌 옷 (12/23): 옷장(희수·보리) · 입어 보기 · 사기 · 로비·필드·랭킹 스냅샷에 그대로
import { test, expect } from '@playwright/test';
import { URL_MAIN, enterZone, openTab, withSave } from './fixtures.mjs';

const px = page => page.evaluate(() => [drawHash(heeSet().down[0].n), drawHash(boriSpr('sit').n)]);
const HASH = () => { window.drawHash = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 7; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) | 0; return h; }; };

test('꾸미기 탭: 장비 모습은 없고 꾸미기 옷만 — 입기·입어 보기·사기·벗기', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 30, gold: 5000500, boriJoined: true, inv: { fist: 1, cap_grey: 1, fleece: 1, sneakers: 1, silverbag: 1, cap_sky: 1, aurorabag: 1 }, book: { cap_sky: 1, aurorabag: 1 } });
  await enterZone(page, 1); await page.evaluate(HASH); const base = await px(page), atk0 = await page.evaluate(() => G.st.atk);
  await openTab(page, 'look');
  await expect(page.locator('#menu [data-m=look]')).toHaveCount(0); await expect(page.locator('.coscard')).toHaveCount(4); // 장비 그대로 · 신년 한복 · 로봇 · 핑크 리본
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
