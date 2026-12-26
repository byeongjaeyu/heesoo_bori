// 희수 정보 창 (12/25 사용자 「랭킹에서 캐릭터 클릭하면 현황·착용 장비·스킬·직업 · 광장에서 다른 사람 클릭해도」)
import { test, expect, withSave, MOCK_SB, URL_MAIN } from './fixtures.mjs';

const SAVE = { lv: 50, aw: 40, cleared: 6, zone: 2, boriJoined: true, gold: 1000, job: 'career', skl: { career: { smash: 12 } }, skills: { fist: 5, smash: 3, menhera: 2, bark: 4 }, ch2: { zone: 4, cleared: 2, intro: 1, seen: {} }, tower: { best: 23 }, enh: { goldpan: 25, cap_tiara: 12 }, ilv: { goldpan: 3 }, ref: { goldpan: { lines: [{ k: 'atkP', g: 3, v: 15.2, x: 1 }, { k: 'crit', g: 0, v: 1.4, x: 1 }], n: 2 } },
  eq: { weapon: 'goldpan', hat: 'cap_tiara', armor: 'fleece', shoes: 'sneakers', bag: 'silverbag' }, inv: { goldpan: 1, fist: 1, cap_tiara: 1, fleece: 1, sneakers: 1, silverbag: 1 } };
/** 내 세이브로 만든 스냅샷을 다른 사람 것으로 넣음 */
const friend = page => page.evaluate(() => { const keep = G.pd; G.pd = loadGame(); G.P = null; const { snap, power } = pvpSnap(); G.pd = keep; __rows.push({ user_id: 'u-f', nickname: '보리언니', snap: JSON.parse(JSON.stringify(snap)), power, rating: 1080, wins: 7, losses: 2 }, { user_id: 'u-me', nickname: '나', snap: { lv: 10, atk: 50 }, power: 900, rating: 1000, wins: 0, losses: 0 }); PV.me = null; return snap.det; });

test('랭킹: 희수를 누르면 현황·장비(강화·재련)·직업 스킬·기록 · 장비 상세 · 스킬 설명 · 여백 · 닫기', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB);
  const det = await friend(page); expect(det.g.weapon.slice(0, 4)).toEqual(['goldpan', 25, 3, 0]); expect(det.g.weapon[4]).toEqual([['atkP', 3, 15.2], ['crit', 0, 1.4]]); expect(det.r).toMatchObject({ lp: 8, ch: 2, tw: 23 });
  await page.evaluate(() => rankOpen()); await expect(page.locator('.rkhint')).toBeVisible(); await page.locator('#rankList [data-hero="u-f"]').click(); const W = page.locator('#hcard'); await expect(W).toBeVisible();
  await expect(W.locator('.hcnm')).toHaveText('보리언니'); await expect(W.locator('.hclv')).toHaveText('Lv.50 ★40'); await expect(W.locator('.hctags')).toContainText('커리어우먼'); await expect(W.locator('#hcRank')).toHaveText('전투력 1위'); await expect(W.locator('.hcchips .up')).toContainText('내 전투력의');
  await expect(W.locator('.hcq')).toHaveCount(9); await expect(W.locator('.hcq').first()).toContainText('+25'); await expect(W.locator('.hcq').first().locator('s')).toHaveCount(2); await expect(W.locator('.hcrec')).toContainText('23층'); await expect(W.locator('.hcrec')).toContainText('7승 2패');
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), p = r('#hcard .panel'), h = r('#hcard .mhead'), s = r('.hcst'), b = document.querySelector('#hcBody'); return [s.top - h.bottom, s.left - p.left, p.right - s.right, b.scrollWidth - b.clientWidth]; });
  expect(g[0]).toBeGreaterThanOrEqual(8); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeLessThanOrEqual(1); await page.screenshot({ path: 'test-results/shots/hero.png' });
  await W.locator('.hcq').first().click(); await expect(page.locator('#itd')).toBeVisible(); await expect(page.locator('#itd .itnm')).toContainText('+25'); await expect(page.locator('#itdBody')).toContainText('공격력 +15.2%'); await expect(page.locator('#itdBody')).toContainText('Lv.3');
  await page.keyboard.press('Escape'); await expect(page.locator('#itd')).toBeHidden(); await expect(W).toBeVisible(); // 위 창부터 닫힘
  await W.locator('[data-v="smash"]').click(); await expect(W.locator('.hcsd')).toContainText('아메리카노 투척'); await expect(W.locator('.hcsd')).toContainText('범위 +30% · 몬스터 피해 +10%'); await expect(W.locator('[data-v="smash"] .trtag')).toHaveText('Lv.12 샷 추가'); await expect(W.locator('#hcRank')).toBeVisible(); await expect(W.locator('[data-v="jsk"]')).toContainText('야근 모드'); await expect(W.locator('[data-v="bark"]')).toContainText('Lv.4');
  await page.keyboard.press('Escape'); await expect(W).toBeHidden(); expect(await page.evaluate(() => [G.state, Object.keys(loadGame().enh).some(k => k.includes('#view'))])).toEqual(['rank', false]); expect(errs).toEqual([]);
});

test('예전 스냅샷은 아는 만큼만 · 이상한 값이 와도 글로만 보이고 안 깨짐', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB); await friend(page);
  await page.evaluate(() => { const o = JSON.parse(JSON.stringify(__rows[0])); delete o.snap.det; Object.assign(o, { user_id: 'u-old', nickname: '옛날희수' }); const x = JSON.parse(JSON.stringify(__rows[0])), bad = '<img src=x onerror="window.__xss=1">'; Object.assign(x, { user_id: 'u-bad', nickname: bad }); Object.assign(x.snap, { ttl: bad, job: bad, book: bad, atk: bad, det: { g: { weapon: [bad, bad, bad, 1, [[bad, bad, bad]]], hat: ['constructor', 1, 1, 0, 5], bag: 'x' }, sk: { smash: bad, fist: 99 }, r: { lp: bad, tw: -5 }, bm: bad } }); __rows.push(o, x); rankOpen(); });
  await page.locator('#rankList [data-hero="u-old"]').click(); await expect(page.locator('#hcard .hcq')).toHaveCount(9); await expect(page.locator('#hcard .hcq').first()).toContainText('+25'); await expect(page.locator('#hcBody')).toContainText('다음에 접속하면'); await page.click('#hcard [data-hc="x"]');
  await page.locator('#rankList [data-hero="u-bad"]').click(); await expect(page.locator('#hcard .hcnm')).toContainText('<img'); await expect(page.locator('#hcard .hcq.none')).toHaveCount(4); await expect(page.locator('#hcard .hcsk button')).toHaveCount(1); await page.waitForTimeout(300); expect(await page.evaluate(() => /** @type {any} */ (window).__xss)).toBeUndefined(); expect(errs).toEqual([]);
});

test('광장: 다른 희수를 톡 누르면 그 희수 정보 · 끌면 걷기만 · 접속자 목록에서도 · 못 불러오면 안내', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB); await friend(page); await page.evaluate(() => plazaOpen('main')); await page.waitForFunction(() => G.plaza && G.plaza.ok && G.state === 'play', null, { timeout: 8000 });
  await page.evaluate(() => { const P = G.P; for (const [u, n, x] of [['u-f', '보리언니', 40], ['u-no', '손님', -45]]) __chan.pres[u] = [{ u, n, lv: 50, aw: 40, job: 'career', vis: loadGame().eq, b: true, x: P.x + x, y: P.y - 20 }]; __chan.emit('presence', 'sync'); }); await page.waitForTimeout(400);
  const at = u => page.evaluate(u => { const o = G.plaza.others[u], [x, y] = W2S(o.x, o.y - 14), b = cv.getBoundingClientRect(), k = b.width / cv.width; return [b.left + x * k, b.top + y * k]; }, u);
  let [x, y] = await at('u-f'); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y, { steps: 4 }); await page.mouse.up(); await expect(page.locator('#hcard')).toBeHidden(); // 끌면 조이스틱
  [x, y] = await at('u-f'); await page.mouse.click(x, y); await expect(page.locator('#hcard')).toBeVisible(); await expect(page.locator('#hcard .hcnm')).toHaveText('보리언니'); await expect(page.locator('#hcard .hcq')).toHaveCount(9); await page.screenshot({ path: 'test-results/shots/hero-plaza.png' }); await page.click('#hcard [data-hc="x"]');
  [x, y] = await at('u-no'); await page.mouse.click(x, y); await expect(page.locator('#hcard .hcnm')).toHaveText('손님'); await expect(page.locator('#hcBody')).toContainText('불러오지 못했어요'); await page.click('#hcard [data-hc="x"]');
  await page.click('#plazaPeople'); await page.locator('#plazaList .pzwho', { hasText: '보리언니' }).click(); await expect(page.locator('#hcard .hcrec')).toContainText('PvP 점수');
});
