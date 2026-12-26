// 스킬 강화 (12/26 사용자 「각성 한 1000까지 스킬 강화할 수 있게 · 커피 투척 예시처럼」, core/trait.js·play/trait.js·features/trait.js)
import { test, expect, withSave, URL_MAIN } from './fixtures.mjs';

const SK5 = { fist: 5, smash: 5, nag: 5, flash: 5, menhera: 4 };
const SAVE = { lv: 50, aw: 247, cleared: 6, zone: 0, boriJoined: true, gold: 1000, job: 'career', skills: SK5, ch2: { zone: 4, cleared: 2, intro: 1, seen: {} } };
/** 필드로 들어가 몬스터 몇 마리를 둘레에 세워 둠 */
const field = (page, tr, o = {}) => page.evaluate(([tr, o]) => { const pd = loadGame(); Object.assign(pd, { tr }, o); localStorage.setItem(SAVEKEY, JSON.stringify(pd)); startHunt(0, 'easy'); G.state = 'play'; G.auto = false; window.requestAnimationFrame = () => 0; for (let i = 0; i < 300; i++) { update(1 / 60); G.P.hp = G.st.hp; } window.tring = (n, r, hp) => { G.enemies = G.enemies.slice(0, n); G.enemies.forEach((e, i) => { const a = i / n * 6.28; e.x = G.P.x + Math.cos(a) * r; e.y = G.P.y + Math.sin(a) * r; e.hp = e.maxHp = hp; e.dead = false; e.boss = false; e.elite = false; e.spawnT = 0; e.weakT = 0; e.burnD = 0; }); G.fx = []; G.projs = []; G.P.cds = {}; G.P.castT = 0; G.P.mp = G.st.mp; G.P.buffs = {}; calcStats(); return G.enemies.length; }; window.trun = s => { for (let i = 0; i < s * 60; i++) { update(1 / 60); G.P.hp = Math.max(1, G.P.hp); } }; }, [tr, o]);

test('메뉴: 스킬 강화 칸 → 갈래 고르기 → 강화 → 5·10단계 효과 → 다른 갈래로 바꿔도 단계 그대로 → 저장 · 한 번에 · 초기화 · 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE);
  await expect(page.locator('#tBag .dot')).toBeVisible(); await page.evaluate(() => lobbyMenu('skill')); const M = page.locator('#menu'); await expect(M.locator('[data-m="skseg"][data-v="up"] em')).toHaveText('12'); await M.locator('[data-m="skseg"][data-v="up"]').click();
  await expect(M.locator('.trc')).toHaveCount(5); await expect(M.locator('.trt1')).toContainText('12'); await expect(M.locator('.trtop')).toContainText('★260이 되면'); await expect(M.locator('.trc').first()).toContainText('아메리카노 투척'); await expect(M.locator('.trc').last()).toContainText('야근 모드');
  await M.locator('[data-v="smash:0"]').click(); await expect(M.locator('.trc').first()).toContainText('무료 리필'); for (let i = 0; i < 5; i++) await M.locator('[data-m="trup"][data-v="smash:1"]').click(); await expect(M.locator('.trc').first().locator('.trs .on')).toHaveCount(1); await expect(page.locator('#toasts')).toContainText('혀 조심');
  await M.locator('[data-m="trup"][data-v="smash:5"]').click(); await expect(M.locator('.trc').first()).toContainText('MAX'); await expect(M.locator('.trc').first().locator('.trs .on')).toHaveCount(2); await expect(M.locator('.trt1 b')).toHaveText('2');
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), p = r('#menu .panel'), t = r('#menu .trtop'), s = r('#menu .lootseg'), c = r('#menu .trc'), b = document.querySelector('.trp'); return [t.top - s.bottom, t.left - p.left, p.right - t.right, c.top - t.bottom, b.scrollWidth - b.clientWidth, document.documentElement.scrollWidth]; });
  expect(g[0]).toBeGreaterThanOrEqual(8); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeGreaterThanOrEqual(8); expect(g[4]).toBeLessThanOrEqual(1); expect(g[5]).toBeLessThanOrEqual(390); await page.screenshot({ path: 'test-results/shots/trait.png' });
  await M.locator('[data-v="smash:1"]').click(); await expect(M.locator('.trc').first()).toContainText('피해 +60%'); expect(await page.evaluate(() => loadGame().tr)).toEqual({ career: { smash: [1, 10] } });
  await M.locator('[data-m="skseg"][data-v="learn"]').click(); await expect(M.locator('.card .trtag').first()).toHaveText('샷 추가 +10'); await M.locator('[data-m="skseg"][data-v="up"]').click();
  await M.locator('[data-m="trset"][data-v="0"]').click(); expect(await page.evaluate(() => Object.values(loadGame().tr.career).map(o => o[1]))).toEqual([3, 3, 2, 2, 2]); await expect(M.locator('[data-m="trup"]:not([disabled])')).toHaveCount(0);
  await M.locator('[data-m="trreset"]').click(); await expect(M.locator('.trt1 b')).toHaveText('12'); expect(errs).toEqual([]);
});

test('직업이 없으면 안내만 · 각성 20의 배수를 넘으면 알림', async ({ page }) => {
  await withSave(page, URL_MAIN, { ...SAVE, job: undefined, aw: 100 }); await page.evaluate(() => lobbyMenu('skill')); await expect(page.locator('#menu [data-m="skseg"] em')).toHaveCount(0); await page.locator('#menu [data-m="skseg"][data-v="up"]').click(); await expect(page.locator('#menu .trtop')).toContainText('전직하면 열려요'); await expect(page.locator('#menu .trc')).toHaveCount(0);
  await field(page, {}, { job: 'career', aw: 259, xp: 0 }); const n = await page.evaluate(() => { const a = trLeft(G.pd); gainXp(awkNeed(259)); return [a, trLeft(G.pd), G.pd.aw]; }); expect(n).toEqual([12, 13, 260]); await expect(page.locator('#toasts')).toContainText('스킬 강화 점수 +1');
});

test('커피: 벤티 = 웅덩이가 커지고 0.7초 뒤 한 번 더 · 샷 추가 = 더 아픔 · 테이크아웃 = 쿨타임·MP 줄고 버튼도 맞게', async ({ page }) => {
  await withSave(page, URL_MAIN, { ...SAVE, aw: 1000 }); await field(page, {});
  const cast = (b, l) => page.evaluate(([b, l]) => { G.pd.tr = b < 0 ? {} : { career: { smash: [b, l] } }; tring(1, 60, 1e12); const e = G.enemies[0], mp = G.P.mp; const rnd = Math.random; Math.random = () => 0.5; const cr = G.st.crit; G.st.crit = 0; trySkill('smash'); G.st.crit = 0; const used = mp - G.P.mp, cd = G.P.cds.smash; trun(0.45); const f = G.fx.find(f => f.k === 'jcoffee'), first = 1e12 - e.hp, r = f && Math.round(f.r); let cups = 0; for (let i = 0; i < 60; i++) { update(1 / 60); if (G.fx.some(f => f.k === 'jcup')) cups = 1; } Math.random = rnd; G.st.crit = cr; return { used, cd, r, first, cups, burn: e.burnT > 0, pud: G.fx.filter(f => f.k === 'jcoffee').length }; }, [b, l]);
  const no = await cast(-1, 0), venti = await cast(0, 10), shot = await cast(1, 4), out = await cast(2, 10);
  expect(venti.r).toBeCloseTo(no.r * 1.5, -0.5); expect(venti.cups).toBe(1); expect(no.cups).toBe(0); expect(venti.burn).toBe(true); expect(no.burn).toBe(false); expect(venti.pud).toBe(2);
  expect(shot.first / no.first).toBeGreaterThan(1.15); expect(shot.first / no.first).toBeLessThan(1.35); expect(out.used).toBeLessThan(no.used); expect(out.cd / no.cd).toBeCloseTo(0.7, 2);
});

test('특별 효과: 약점·마무리·폭발·HP 회복·든든하게·다른 스킬 쿨타임·쿨타임 바로 참', async ({ page }) => {
  await withSave(page, URL_MAIN, { ...SAVE, aw: 1000 }); await field(page, {});
  const r = await page.evaluate(() => { const T = (id, i, l) => trCalc('career', id, i, l), as = (T, fn) => { const k = trSet(T); try { return fn(); } finally { trSet(k); } }, hit = (e, d, T) => { const h = e.hp; as(T, () => dealDamage(e, d, { trueDmg: true, noCrit: true, jobFx: 1 })); return h - e.hp; }; const out = {}, r0 = Math.random; Math.random = () => 0.5;
    tring(3, 20, 1e6); const [a, b, c] = G.enemies; out.plain = hit(a, 1000, null); hit(a, 1000, T('nag', 0, 5)); out.weak = hit(a, 1000, null); // 약점: 그 뒤 모든 피해 +10%
    b.hp = 1.4e5; as(T('nag', 1, 10), () => dealDamage(b, 1000, { trueDmg: true, noCrit: true, jobFx: 1 })); out.exec = b.dead; c.boss = true; c.hp = 1e5; out.boss = hit(c, 1000, T('nag', 1, 10)); c.boss = false;
    tring(3, 14, 1e6); const [d, e, f] = G.enemies; d.hp = 10; as(T('flash', 0, 10), () => dealDamage(d, 1000, { trueDmg: true, noCrit: true, jobFx: 1 })); out.boom = [d.dead, e.hp < 1e6, f.hp < 1e6];
    tring(3, 20, 1e6); G.P.hp = 100; const dr = T('menhera', 0, 5); for (let i = 0; i < 9; i++) hit(G.enemies[0], 1, dr); out.drain = Math.round((G.P.hp - 100) / (G.st.hp * 0.01));
    G.P.buffs = { x: { t: 9, cut: 0.2 } }; out.cut = trCut(); G.P.buffs = { x: { t: 9, cut: 0.2 }, y: { t: 9, cut: 0.9 } }; out.cutMax = trCut(); G.P.buffs = {};
    G.pd.tr = { career: { flash: [2, 10] } }; tring(1, 30, 1e9); G.P.cds = { nag: 5, menhera: 1 }; trySkill('flash'); out.cdall = [G.P.cds.nag, G.P.cds.menhera, G.P.cds.flash > 3, !!G.P.buffs.trhaste];
    G.pd.tr = { career: { nag: [2, 10] } }; tring(1, 30, 1e9); Math.random = () => 0.05; const atk0 = G.st.atk; trySkill('nag'); Math.random = r0; out.refund = [G.P.cds.nag, G.st.atk > atk0];
    G.pd.tr = { career: { menhera: [0, 4] } }; tring(1, 30, 1e9); G.P.hp = 100; trySkill('menhera'); out.guard = [G.P.hp > 100, G.P.buffs.trguard.cut]; return out; });
  expect(r.plain).toBe(1000); expect(r.weak).toBe(1100); expect(r.exec).toBe(true); expect(r.boss).toBe(Math.round(1000 * 1.2 * 1.3 * (await page.evaluate(() => G.st.bossMul || 1)))); expect(r.boom).toEqual([true, true, true]); expect(r.drain).toBe(5); expect(r.cut).toBeCloseTo(0.8); expect(r.cutMax).toBeCloseTo(0.4);
  expect(r.cdall).toEqual([3.5, 0, true, true]); expect(r.refund).toEqual([0, true]); expect(r.guard[0]).toBe(true); expect(r.guard[1]).toBeCloseTo(0.08);
});

test('여섯 직업 × 다섯 스킬 × 세 갈래를 다 써도 안 깨지고 끝나면 강화가 남아 있지 않음 · PvP 에선 안 붙음', async ({ page }) => {
  test.setTimeout(120000); const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, { ...SAVE, aw: 1000, ch3: { zone: 8, cleared: 1, intro: 1, seen: {} }, ch4: { zone: 12, cleared: 1, intro: 1, seen: {} }, ch5: { zone: 16, cleared: 1, intro: 1, seen: {} } }); await field(page, {});
  const r = await page.evaluate(() => { const bad = []; let hits = 0; saveGame = () => { }; for (const j in JOBS) for (const b of [0, 1, 2]) { G.pd.job = j; trPreset(G.pd, b); if (!b) for (const id of TR_IDS) trPick(G.pd, id, 0); calcStats(); for (const id of TR_IDS) { tring(6, 34, 1e10); G.enemies[0].boss = true; const E = [...G.enemies], hp = () => E.reduce((a, e) => a + Math.max(0, e.hp), 0), h0 = hp(); if (id === 'job') tryJob(); else trySkill(id); if (!(G.P.cds[id] >= 0)) bad.push(j + id + b + ' 안 써짐'); for (let i = 0; i < 260; i++) { update(1 / 60); G.P.hp = G.st.hp; G.P.inv = 1; if (i % 26 === 0) renderGame(); } if (!(hp() < h0) && !(id === 'job')) bad.push(j + id + b + ' 피해 없음'); else hits++; if (G.state !== "play") bad.push(j + id + b + G.state); if (trNow()) bad.push(j + id + b + ' 강화가 남음'); if (!isFinite(G.P.x) || !isFinite(G.st.atk) || G.enemies.some(e => !isFinite(e.hp))) bad.push(j + id + b + ' NaN'); G.enemies.forEach(e => { e.boss = false; }); } } G.pvp = { on: 1 }; const pv = trMods(G.pd, 'smash').l; G.pvp = null; return { bad, hits, pv }; });
  expect(r.bad).toEqual([]); expect(r.hits).toBe(90); expect(r.pv).toBe(0); expect(errs).toEqual([]);
});
