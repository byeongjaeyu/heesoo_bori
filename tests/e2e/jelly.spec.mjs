import { test, expect, withSave, tap, enterZone, openTab, MOCK_SB, URL_MAIN } from './fixtures.mjs';

// 젤리 상점 (12/24, features/jelly.js): 유료 재화로 코디·부스터·보조배터리·골드·강화석
const SAVE = { lv: 50, cleared: 3, gold: 1000000, stones: 10, boriJoined: true, skills: { smash: 5, nag: 5, flash: 5, menhera: 4, fist: 5 } };
const wallet = (page, paid, free) => page.evaluate(async ([a, b]) => { window.__wallet = { paid: a, free: b }; await jellyLoad(); }, [paid, free]);

test('젤리가 없고 테스트 기기도 아니면 상점은 안 보임(옷은 구경만) → 젤리가 생기면 로비·상점·옷장에 보임(충전 탭은 없음) · 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB); await page.evaluate(() => jellyLoad());
  await expect(page.locator('#tJel')).toHaveCount(0); await tap(page, '#tShop'); await expect(page.locator('#tPay')).toHaveCount(0);
  await page.evaluate(() => { sheetShow(''); lobbyMenu('look'); });
  // 옷장의 젤리 옷은 젤리가 없어도 보이고 입어 볼 수 있음 — 충전이 아직 안 열렸다는 안내, 사기는 안 됨 (12/25)
  for (const k of ['h_ribbon', 'h_fairy', 'h_cartoon', 'h_doll', 'h_swan', 'h_rose', 'h_seon', 'h_dragon']) await expect(page.locator(`[data-m="cos"][data-v="${k}"]`)).toBeVisible();
  await expect(page.locator('.cosno')).toHaveCount(0); await page.click('[data-m="cos"][data-v="h_fairy"]'); await expect(page.locator('.cosno')).toContainText('입어 보기만'); await expect(page.locator('.cosstage .cospic')).toHaveCount(2);
  const n = await page.evaluate(() => { document.querySelector('#mbody').scrollTop = 0; const r = q => document.querySelector(q).getBoundingClientRect(), a = r('.cosno'), m = r('#menu .panel'); return [a.left - m.left, m.right - a.right, r('.cosseg').top - a.bottom]; }); expect(Math.min(n[0], n[1])).toBeGreaterThanOrEqual(10); expect(n[2]).toBeGreaterThanOrEqual(8);
  await page.screenshot({ path: 'test-results/shots/jelly-closet-none.png' }); await page.click('[data-m="cosJelly"]'); await expect(page.locator('#toasts')).toContainText('500개 모자라요'); await expect(page.locator('#confirm')).toBeHidden(); expect(await page.evaluate(() => (G.pd.cos || {}).own)).toBeFalsy();
  // 지갑이 늦게 도착해도 옷장이 저절로 바뀜
  await wallet(page, 0, 900); await expect(page.locator('.cosno')).toHaveCount(0); await page.evaluate(() => closeMenu());
  await wallet(page, 0, 700); await expect(page.locator('#tJel')).toContainText('700');
  await page.click('#tJel'); await expect(page.locator('#pay')).toBeVisible(); await expect(page.locator('#payTabs')).toBeHidden(); await expect(page.locator('#payJel')).toHaveText('700');
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), p = r('#pay .panel'), h = r('#pay .mhead'), a = r('.jlg'), f = r('#payBody'); return [document.querySelector('#payBody').firstElementChild.getBoundingClientRect().top - h.bottom, a.left - p.left, p.right - a.right, f.right - f.left]; });
  expect(g[0]).toBeGreaterThanOrEqual(10); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/jelly-shop.png' });
  // 모자라면 안 삼
  await page.click('[data-pay="jbuy"][data-v="st3"]'); await expect(page.locator('#toasts')).toContainText('300개 모자라요'); await expect(page.locator('#confirm')).toBeHidden();
  // 옷은 상점에 없고 옷장에만 (12/25) — 희수·보리 옷은 따로 (12/27)
  await expect(page.locator('#payBody .cospic')).toHaveCount(0); await page.evaluate(() => { document.querySelector('#pay').hidden = true; lobbyMenu('look'); }); await page.click('[data-m="cosWho"][data-v="b"]'); await page.click('[data-m="cos"][data-v="b_fairy"]');
  await expect(page.locator('.cosinfo b').first()).toHaveText('달빛 요정 보리'); await expect(page.locator('.cosinfo .jlp')).toHaveText('300'); await expect(page.locator('.cosstage .cospic')).toHaveCount(2); await page.screenshot({ path: 'test-results/shots/jelly-closet.png' }); await wallet(page, 0, 250); await page.click('[data-m="cosJelly"]'); await expect(page.locator('#toasts')).toContainText('50개 모자라요');
});

test('옷 사기: 확인 → 덤 젤리부터 빠짐 → 바로 입음 · 답을 못 받아도 한 번만 빠짐 · 가진 옷은 다시 못 삼', async ({ page }) => {
  await withSave(page, URL_MAIN + '?paytest=1', SAVE); await page.evaluate(MOCK_SB); await wallet(page, 500, 450); await page.evaluate(() => { window.__jLost = 1; });
  await page.evaluate(() => lobbyMenu('look')); await page.click('[data-m="cos"][data-v="h_ribbon"]'); await page.click('[data-m="cosJelly"]');
  await expect(page.locator('#confirmT')).toContainText('핑크 리본 희수'); await expect(page.locator('#confirmT')).toContainText('젤리 400개'); await expect(page.locator('#confirmT')).toContainText('550개 남아요'); await page.click('#cfYes');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem(SAVEKEY)).cos?.h === 'h_ribbon');
  expect(await page.evaluate(() => [__wallet, __jBuys.length, G.pd.cos, cosOn(G.pd, 'h')])).toEqual([{ paid: 500, free: 50 }, 1, { sp: 1, h: 'h_ribbon', own: { h_ribbon: 1 } }, 'h_ribbon']);
  // 보리 옷은 따로 (12/27): 희수 옷을 사도 보리 옷은 아직 값이 붙어 있음 → 사면 둘 다 입은 모습
  await page.click('[data-m="cosWho"][data-v="b"]'); await expect(page.locator('[data-m="cos"][data-v="b_ribbon"]')).toContainText('200'); await page.click('[data-m="cos"][data-v="b_ribbon"]'); await page.click('[data-m="cosJelly"]'); await expect(page.locator('#confirmT')).toContainText('젤리 200개'); await page.click('#cfYes');
  await expect(page.locator('[data-m="cos"][data-v="b_ribbon"]')).toContainText('입는 중'); expect(await page.evaluate(() => [__wallet, G.pd.cos])).toEqual([{ paid: 350, free: 0 }, { sp: 1, h: 'h_ribbon', b: 'b_ribbon', own: { h_ribbon: 1, b_ribbon: 1 } }]); await page.evaluate(() => { closeMenu(); payOpen(); });
  // 골드·강화석
  await page.click('[data-pay="jbuy"][data-v="go1"]'); await page.click('#cfYes'); await page.waitForFunction(() => JSON.parse(localStorage.getItem(SAVEKEY)).gold === 11000000);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem(SAVEKEY)).stones || 0); await page.click('[data-pay="jbuy"][data-v="st1"]'); await page.click('#cfYes'); await page.waitForFunction(n => JSON.parse(localStorage.getItem(SAVEKEY)).stones >= n + 1000, st); expect(await page.evaluate(() => jellyN())).toBe(220);
});

test('부스터: 음식 탭에서 켬 → 화면에 남은 시간 → 잡은 몬스터 경험치 두 배', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { boost: { x: 1, b: 2 } })); await enterZone(page, 1);
  const xp = () => page.evaluate(() => { const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x, G.P.y - 40); e.spawnT = 0; e.elite = false; const a = G.pd.xp, w = G.pd.aw || 0; killEnemy(e); return [G.pd.xp - a, (G.pd.aw || 0) - w]; });
  await page.evaluate(() => { G.pd.aw = 500; G.pd.xp = 0; }); const a = await xp(); expect(a[1]).toBe(0);
  await openTab(page, 'food'); await expect(page.locator('.bmine')).toContainText('보조배터리'); await page.click('[data-m="boost"][data-v="x"]'); await expect(page.locator('.bmine')).toContainText('남음'); await page.evaluate(() => closeMenu());
  await expect(page.locator('#boostHud')).toContainText('59:'); const b = await xp(); expect(Math.abs(b[0] - a[0] * 2)).toBeLessThanOrEqual(1);
  const hud = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r('#boostHud'); return ['#quest', '#boriHud', '#hudR'].map(q => { const c = r(q); return a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; }); }); expect(hud).toEqual([false, false, false]);
});

test('보조배터리: 쓰러진 자리에서 바로 — 골드·보스 체력 그대로 · 없으면 젤리로 바로 · 자동사냥 자동 꽂기', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { boost: { b: 1 } })); await page.evaluate(MOCK_SB); await wallet(page, 0, 65); await enterZone(page, 1);
  const die = () => page.evaluate(() => { husbandSave = () => false; G.P.x += 30; G.P.hp = 0; playerDie(); return [Math.round(G.P.x), Math.round(G.P.y)]; });
  await page.evaluate(() => { const b = spawnEnemy(ZONES[G.zone].boss, G.P.x + 90, G.P.y - 60); b.spawnT = 0; b.atk = 0; b.hp = Math.round(b.maxHp * 0.4); G.boss = b; G.bossSpawned = true; window.__bh = b.hp; });
  const at = await die(); await expect(page.locator('#death')).toBeVisible(); await expect(page.locator('#batBtn')).toContainText('1개 있음'); await page.screenshot({ path: 'test-results/shots/jelly-battery.png' });
  const gap = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r('#batBtn'), b = r('#reviveBtn'), d = r('#death .dbox'); return [b.top - a.bottom, a.left - d.left, d.right - a.right]; }); expect(Math.min(...gap)).toBeGreaterThanOrEqual(8);
  await page.click('#batBtn'); const s = await page.evaluate(() => [G.state, G.pd.gold, G.boss.hp <= window.__bh, G.boss.hp > window.__bh * 0.5, G.P.hp > G.st.hp * 0.9, boostN(G.pd, 'b'), Math.round(G.P.x), Math.round(G.P.y)]);
  expect(s.slice(0, 6)).toEqual(['play', 1000000, true, true, true, 0]); expect(Math.hypot(s[6] - at[0], s[7] - at[1])).toBeLessThan(20);
  // 배터리가 없으면 젤리로 바로 하나 사서 일어남
  await die(); await expect(page.locator('#batBtn')).toContainText('젤리 30개'); await page.click('#batBtn'); await page.waitForFunction(() => G.state === 'play'); expect(await page.evaluate(() => [jellyN(), boostN(G.pd, 'b'), G.pd.gold])).toEqual([35, 0, 1000000]);
  // 자동사냥 + 자동 꽂기: 저절로 (골드 안 잃음)
  await page.evaluate(() => { G.boss.gone = true; G.boss = null; G.pd.boost = { b: 2, auto: 1 }; G.auto = true; }); await die(); await expect(page.locator('#batBtn')).toContainText('자동'); await page.waitForFunction(() => G.state === 'play', null, { timeout: 8000 });
  expect(await page.evaluate(() => [boostN(G.pd, 'b'), G.pd.gold >= 1000000])).toEqual([1, true]);
  // 젤리도 배터리도 없으면 버튼 없음
  await page.evaluate(() => { G.auto = false; G.pd.boost = {}; window.__wallet = { paid: 0, free: 0 }; return jellyLoad(); }); await die(); await expect(page.locator('#death')).toBeVisible(); await expect(page.locator('#batBtn')).toBeHidden();
});

test('뉴비 패키지 젤리: 받으면 지갑에 1,000개(한 번만) · 못 받았으면 남겨 뒀다가 다시 · 여백', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 }); await withSave(page, URL_MAIN, { lv: 5, stones: 0 }); await page.evaluate(MOCK_SB); await page.evaluate(() => { window.__pjLost = 1; });
  await page.click('#tPack'); await expect(page.locator('#packBody')).toContainText('1,000개'); await expect(page.locator('#packBody .rwc')).toHaveCount(5);
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), b = r('#pack .dbox'), c = [...document.querySelectorAll('#packBody .rwc')].map(e => e.getBoundingClientRect()); return [Math.min(...c.map(x => x.left)) - b.left, b.right - Math.max(...c.map(x => x.right)), r('#packGo').bottom <= innerHeight]; });
  expect(g[0]).toBeGreaterThanOrEqual(10); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBe(true); await page.waitForTimeout(900); await page.screenshot({ path: 'test-results/shots/pack-jelly.png' });
  // 서버에 못 붙음 → 나머지는 바로 받고, 젤리는 다음에
  await page.click('#packGo'); await expect(page.locator('#toasts')).toContainText('젤리는 인터넷이 연결되면'); expect(await page.evaluate(() => { const p = JSON.parse(localStorage.getItem(SAVEKEY)); return [p.stones, p.pack.jw, jellyN()]; })).toEqual([300, 1, 0]);
  await page.waitForTimeout(900); await page.screenshot({ path: 'test-results/shots/pack-jelly-got.png' }); await page.click('#packOk');
  // 다음에 켤 때 (packBoot 가 부르는 것과 같은 함수)
  expect(await page.evaluate(async () => { window.__pjLost = 0; return [await packJelly(), await packJelly(), jellyN(), JSON.parse(localStorage.getItem(SAVEKEY)).pack.jw, __wallet.free]; })).toEqual([true, false, 1000, undefined, 1000]);
  await expect(page.locator('#tJel')).toContainText('1,000'); await page.screenshot({ path: 'test-results/shots/pack-jelly-lobby.png' });
});

test('세트로 산 옷 (12/27 전): 켜면 희수·보리 옷 두 벌 다 가진 것으로 — 보리는 다른 옷으로 갈아입었다가 다시 입을 수 있음', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { cos: { h: 'h_dragon', b: 'b_dragon', own: { h_dragon: 1 } } })); await page.evaluate(() => lobbyMenu('look'));
  await page.click('[data-m="cosWho"][data-v="b"]'); await expect(page.locator('[data-m="cos"][data-v="b_dragon"]')).toContainText('입는 중'); await page.click('[data-m="cos"][data-v="b_hanbok"]'); await expect(page.locator('[data-m="cos"][data-v="b_dragon"] small')).toHaveText('입기');
  await expect(page.locator('[data-m="cos"][data-v="b_rose"] small')).toHaveText('350'); await page.click('[data-m="cos"][data-v="b_dragon"]'); await expect(page.locator('[data-m="cosJelly"]')).toHaveCount(0); expect(await page.evaluate(() => loadGame().cos)).toEqual({ sp: 1, h: 'h_dragon', b: 'b_dragon', own: { h_dragon: 1, b_dragon: 1 } });
  await page.screenshot({ path: 'test-results/shots/closet-split.png' });
});

test('보스 타워 100층 스킵권 (12/28): 거뜬할 때만 카드가 보임 → 젤리로 바로 → 올라가는 장면 → 보상·기록 · 못 쓰면 상점에서도 안 팜', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const S = Object.assign({}, SAVE, { aw: 200, tower: { best: 10 } }); await withSave(page, URL_MAIN, S); await page.evaluate(MOCK_SB); await wallet(page, 0, 700);
  // 아직 약함: 카드 없음 · 상점에서 사려고 하면 알려 주고 젤리는 그대로
  await page.evaluate(() => towerOpen()); await expect(page.locator('#towerBody')).toContainText('11층'); await expect(page.locator('.twlift')).toHaveCount(0); await page.evaluate(() => { document.querySelector('#tower').hidden = true; showTitle(); payOpen(); });
  await page.click('[data-pay="jbuy"][data-v="tw1"]'); await expect(page.locator('#toasts')).toContainText('안 팔아요'); await expect(page.locator('#confirm')).toBeHidden(); expect(await page.evaluate(() => jellyN())).toBe(700); await page.screenshot({ path: 'test-results/shots/lift-shop.png' });
  // 세짐: 카드 → 확인 → 사고 바로 탐
  await page.evaluate(() => { document.querySelector('#pay').hidden = true; const pd = loadGame(); pd.job = 'career'; pd.aw = 800; pd.skl = { career: { smash: 150, nag: 150, flash: 150, menhera: 150, job: 150 } }; for (const id of EQ_SETS.find(s => s.k === 'bn_set').ids) { addItem(pd, id, 30); (ITEMS[id].bori ? pd.beq = pd.beq || {} : pd.eq)[ITEMS[id].slot] = id; } localStorage.setItem(SAVEKEY, JSON.stringify(pd)); showTitle(); towerOpen(); });
  await expect(page.locator('.twlift')).toContainText('10층 → 110층'); await expect(page.locator('.twlift .btn')).toHaveText('300');
  const m = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), c = r('.twlift'), p = r('#tower .panel'), b = r('.twlift .btn'); return [c.left - p.left, p.right - c.right, c.right - b.right, c.top - r('.twtop').bottom]; }); expect(Math.min(...m)).toBeGreaterThanOrEqual(8); await page.screenshot({ path: 'test-results/shots/lift-card.png' });
  await page.click('.twlift .btn'); await expect(page.locator('#confirmT')).toContainText('10층에서 110층까지'); await expect(page.locator('#confirmT')).toContainText('400개 남아요'); await page.click('#cfYes');
  await expect(page.locator('#lift')).toBeVisible(); await page.waitForTimeout(900); await page.screenshot({ path: 'test-results/shots/lift-ride.png' });
  expect(await page.evaluate(() => { const p = loadGame(); return [p.tower.best, boostN(p, 'l'), jellyN()]; })).toEqual([110, 0, 400]); // 장면이 끝나기 전에 이미 저장
  await page.click('#lift'); await expect(page.locator('#towerResT')).toHaveText('110층 도착!'); await expect(page.locator('#towerRes [data-tr="next"]')).toHaveText('111층 도전'); await page.screenshot({ path: 'test-results/shots/lift-res.png' });
  await page.click('#towerRes [data-tr="lobby"]'); await expect(page.locator('#towerBody')).toContainText('최고 기록 110층'); await page.evaluate(() => { document.querySelector('#tower').hidden = true; showTitle(); });
  // 가진 스킵권이 있으면 젤리 대신 스킵권
  await page.evaluate(() => { const pd = loadGame(); pd.boost = { l: 1 }; pd.tower.best = 20; localStorage.setItem(SAVEKEY, JSON.stringify(pd)); towerOpen(); }); await expect(page.locator('.twlift .btn')).toHaveText('스킵권 1장');
});
