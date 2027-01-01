import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';
// 12장 「마흔한 번 옮긴 의자」 (1/2)
const C = z => ({ zone: z, cleared: 1, intro: 1 });
const SK = { fist: 5, smash: 3, nag: 3, flash: 3, menhera: 2, feed: 1 };
const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, chap: 12, skills: SK, job: 'career', ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25), ch8: C(29), ch9: C(33), ch10: C(37), ch11: C(41) };
const SEEN = { 45: 1, 46: 1, 47: 1, 48: 1, one: 1, blot: 1, here: 1, shoe: 1, tip1: 1, tip2: 1, tip3: 1, meet0: 1, meet1: 1, meet2: 1, meet3: 1, half0: 1, half1: 1, half2: 1, half3: 1, win0: 1, win1: 1, win2: 1, win3: 1 };
const AT = (o = {}) => Object.assign({}, SAVE, { ch12: Object.assign({ zone: 45, cleared: 0, intro: 1, seen: SEEN }, o) });
const setup = page => page.evaluate(() => { window.__upd = update; window.update = () => { }; window.__hits = 0; window.hurtPlayer = () => { if (!(G.P.inv > 0)) { window.__hits++; G.P.inv = 0.3; } };
  window.__boss = (z, type) => { if (G.zone !== z) startZone(z); G.enemies = []; G.fx = G.fx.filter(f => f.k === 'mgr12' || f.k === 'hus11'); G.projs = []; G.ult = null; const e = spawnEnemy(type, G.world.W / 2, 240); e.spawnT = 0; G.boss = e; G.bossSpawned = true; G.spawnT = 999; G.P.x = G.world.W / 2; G.P.y = 380; G.P.hp = G.st.hp; G.P.inv = 0; G.P.shield = 0; e.st = 'roam'; e.stT = 0; e.cyc = -1; return e; }; window.__run = (s, f) => { for (let i = 0; i < s * 60; i++) { if (f && f(i) === false) return; __upd(1 / 60); } }; });
/** 대사를 끝까지 (고르기는 pick 번째) — 나온 대사 목록 */
const talk = (page, pick = 0) => page.evaluate(k => { const out = []; for (let i = 0; i < 300 && DLG.cur; i++) { const c = DLG.cur; if (out[out.length - 1] !== c.text) out.push(c.text); DLG.shown = c.text.length; const b = document.querySelectorAll('#dlgOpts button'); if (b.length) /** @type {any} */ (b[k]).click(); else dlgTap(); } return out; }, pick);

test('12장: 드롭다운 → 여는 이야기 → STAGE 46 이야기 → 1번 조약돌 · 보스 앞 · 절반 · 이긴 뒤 이야기가 한 번씩 → 네 곳', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE);
  await expect(page.locator('#tChSel')).toContainText('12장 · 마흔한 번 옮긴 의자'); await page.click('#tChSel'); await expect(page.locator('.tch[data-ch="12"]')).toContainText('전투력 180만'); await page.click('.tch[data-ch="12"]');
  await page.click('#tCont'); await page.waitForFunction(() => G.state === 'cut'); expect(await page.evaluate(() => [CUT.scene, CUT.hold])).toEqual(['hliving', true]);
  await page.click('#skip'); await page.waitForFunction(() => G.state === 'cut' && CUT.scene === 'cpitch12'); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play' && G.zone === 45);
  expect(await page.evaluate(() => ['hus11', 'spot12', 'peb12'].map(k => G.fx.filter(f => f.k === k).length))).toEqual([1, 1, 9]); // 1번은 이야기에서 받음
  await page.waitForTimeout(400); await page.evaluate(() => { const f = G.fx.find(q => q.k === 'spot12'), m = G.fx.filter(q => q.k === 'mgr12').pop(); m.t = 6; G.P.x = f.x; G.P.y = f.y; }); await page.waitForFunction(() => G.state === 'cut' && CUT.scene === 'cpitch12'); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play');
  expect(await page.evaluate(() => loadGame().ch12.peb)).toEqual([1]); await expect(page.locator('#toasts')).toContainText('1/40');
  await page.evaluate(() => { const f = G.fx.find(q => q.k === 'peb12'); G.P.x = f.x; G.P.y = f.y; }); await page.waitForFunction(() => G.pd.ch12.peb.length === 2); // 지나가면 주움
  await page.evaluate(() => { G.zoneKills = 999; }); await page.waitForFunction(() => G.boss && G.state === 'cut', null, { timeout: 12000 }); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play' && !!G.boss);
  expect(await page.evaluate(() => { const b = G.boss; G.auto = false; b.spawnT = 0; dealDamage(b, b.maxHp * 3, { trueDmg: 1, noCrit: 1 }); return [b.dead || false, Math.round(b.hp / b.maxHp * 100)]; })).toEqual([false, 50]);
  await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play');
  await page.evaluate(() => { const b = G.boss; dealDamage(b, b.maxHp * 3, { trueDmg: 1, noCrit: 1 }); }); await page.waitForFunction(() => G.state === 'cut', null, { timeout: 9000 }); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play');
  expect(await page.evaluate(() => { const s = loadGame().ch12.seen; return [s.one, s.meet0, s.half0, s.win0, G.exitOpen]; })).toEqual([1, 1, 1, 1, true]);
  for (const [z, th] of [[46, 'brook12'], [47, 'fire12'], [48, 'wood12']]) { await page.evaluate(z => startZone(z), z); await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await page.waitForFunction(z => G.state === 'play' && G.zone === z, z); expect(await page.evaluate(() => G.world.theme)).toBe(th); await page.waitForTimeout(400); await page.screenshot({ path: `test-results/shots/ch12-${th}.png` }); }
  expect(errs).toEqual([]);
});

test('12장 보스 넷: 패턴이 여러 가지로 돌고 안 깨짐 · 쫓아가는 자리(goto)로 자동사냥', async ({ page }) => {
  test.setTimeout(90000); const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, AT()); await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 45); await setup(page);
  const ok = await page.evaluate(() => { const r = []; for (const [z, b] of [[45, 'tent12'], [46, 'cool12'], [47, 'smoke12'], [48, 'rust12']]) { const e = __boss(z, b), seen = new Set(), pat = new Set(); e.hp = e.maxHp * 0.45; const h = e.hp; __run(55, i => { G.P.inv = i % 200 < 100 ? 0 : 9; G.P.hp = G.st.hp; G.auto = i % 1200 > 600; G.enemies = G.enemies.filter(q => q === e); e.stun = 0; e.hp = h; e.rT = 0; e.rage = 0; seen.add(e.st); pat.add(e.cyc % 8); if (i % 40 === 0) renderGame(); }); r.push([G.state, seen.size >= 3 && pat.size >= 5, isFinite(e.x) && isFinite(e.y) && isFinite(G.P.x)]); } return r; });
  expect(ok).toEqual(Array(4).fill(['play', true, true])); expect(errs).toEqual([]);
});

test('12장 규칙: 폴대는 1번부터(틀리면 폭삭 → 지퍼) · 물살은 징검돌 위 · 연기는 불꽃 반대쪽 · 불빛 밖은 절반만 · 장작 줍기 · 노래가 끊기면 뒤', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, AT()); await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 45); await setup(page);
  const r = await page.evaluate(() => {
    const out = {}, P = () => G.P, hurt = f => { P().inv = 0; __hits = 0; f(); return __hits > 0; }, only = e => { G.enemies = G.enemies.filter(q => q === e); G.projs = []; }, go = f => { if (f && f.goto) { P().x = f.goto.x; P().y = f.goto.y; } }, fx = k => G.fx.find(q => q.k === k);
    let e = __boss(45, 'tent12'); __run(3, i => { only(e); if (i % 12 === 11) go(fx('pole12')); }); out.poles = e.st; // 순서대로 → 굳음
    e = __boss(45, 'tent12'); __run(0.1); { const f = fx('pole12'), g0 = f.goto; __run(0.4, () => { only(e); const c = { x: 280, y: 380 }; P().x = 2 * c.x - g0.x; P().y = P().y; }); } const flop = safe => { e = __boss(45, 'tent12'); G.fx = G.fx.filter(f => f.k !== 'pole12'); flopPat(e, false); return hurt(() => __run(2.3, i => { only(e); if (safe && i > 20) go(fx('flop12')); })); }; out.flop = [flop(false), flop(true)];
    const flow = safe => { e = __boss(46, 'cool12'); return hurt(() => __run(2.6, i => { G.enemies = [e]; e.x = 280; e.y = 140; const f = fx('flow12'); void f; if (safe) { P().x = BLOT12.x; P().y = BLOT12.y; } else if (i === 0) { P().x = 280; P().y = 400; } })); }; startZone(46); const y0 = (P().x = 280, P().y = 420); __run(0.8, () => { P().inv = 9; G.enemies = []; }); out.push = P().y > y0 + 2; P().x = BLOT12.x; P().y = BLOT12.y; const y1 = P().y; __run(0.5, () => { P().inv = 9; G.enemies = []; }); out.stone = Math.abs(P().y - y1) < 1; out.flow = [flow(false), flow(true)];
    const lean = safe => { e = __boss(47, 'smoke12'); return hurt(() => __run(2.5, i => { only(e); e.y = 120; const f = fx('lean12'); if (!f) return; if (safe) go(f); else { P().x = FIRE12.x + (FIRE12.x - f.goto.x); P().y = f.goto.y; } })); }; out.lean = [lean(false), lean(true)];
    startZone(47); const W = G.world; out.lit = [W.lit(FIRE12.x + 40, FIRE12.y), W.lit(40, 90)]; G.enemies = []; P().x = 60; P().y = 700; const hit = (x, y) => { const q = spawnEnemy('clog12', x, y); q.spawnT = 0; q.maxHp = q.hp = 1e9; q.def = 0; let s = 0; for (let i = 0; i < 30; i++) s += dealDamage(q, 1000, { trueDmg: 1, noCrit: 1 }); return s; }; out.half = hit(500, 90) / hit(FIRE12.x + 40, FIRE12.y);
    G.enemies = []; W.fire.k = 0.5; W.fuelT = 0; __run(0.1, () => { P().inv = 9; G.enemies = []; }); const L = fx('log12'); P().x = L.x; P().y = L.y; __run(0.05); out.log = W.fire.k > 0.8;
    e = __boss(48, 'rust12'); __run(0.5, () => { only(e); P().inv = 9; }); out.gone = [e.st, e.hid12, G.world.hush]; __run(0.9, () => { only(e); P().inv = 9; }); out.behind = [e.st, Math.hypot(e.x - P().x, e.y - P().y) < 60];
    return out;
  });
  expect(r.poles).toBe('stiff'); expect(r.flop).toEqual([true, false]); expect(r.push).toBe(true); expect(r.stone).toBe(true); expect(r.flow).toEqual([true, false]); expect(r.lean).toEqual([true, false]); expect(r.lit).toEqual([true, false]); expect(r.half).toBeGreaterThan(0.44); expect(r.half).toBeLessThan(0.56); expect(r.log).toBe(true); expect(r.gone).toEqual(['gone', true, 1]); expect(r.behind).toEqual(['boo', true]);
});

test('캠핑장 탐문: 네 명을 다 만나야 나감 · 아무한테도 안 짖음', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, AT({ seen: {} }));
  await page.evaluate(() => { G.pd = loadGame(); document.querySelector('#title').hidden = true; window.__end = 0; playCut([CH12_PROLOGUE.find(s => s.play)], () => { window.__end = 1; G.state = 'title'; }, { hold: 1 }); });
  await page.waitForFunction(() => !!CUT.play && !!DLG.cur); await talk(page); const walkTo = x => page.evaluate(x => { CUT.play.S.x = x; }, x), B = page.locator('#scUi .scb');
  await expect(page.locator('#scUi .scn')).toContainText('0/4'); let n = 0; const said = [];
  for (const [x, who] of [[112, '관리인'], [210, '옆 텐트'], [366, '매점'], [470, '꼬마']]) { await walkTo(x); await page.waitForTimeout(90); if (await page.evaluate(() => !!DLG.cur)) await talk(page); await expect(B).toContainText(who); expect(await page.evaluate(() => CUT.play.S.bark > 0)).toBe(false); await B.click(); said.push(...await talk(page)); await expect(page.locator('#scUi .scn')).toContainText(`${++n}/4`); }
  expect(said.join(' ')).toContain('마흔한 번'); await walkTo(540); await page.waitForFunction(() => CUT.play && CUT.play.S.st === 'out'); await talk(page); await page.waitForFunction(() => window.__end === 1); expect(await page.evaluate(() => [!!document.querySelector('#scUi'), G.cutJoy])).toEqual([false, 0]);
});

test('의자 심사: 41번까지 · 마시멜로: 구운 결과가 세이브에 · 수첩: 짝 없는 카드 하나는 보류', async ({ page }) => {
  test.setTimeout(60000); await page.setViewportSize({ width: 360, height: 640 }); await withSave(page, URL_MAIN, AT({ seen: {} }));
  const n = await page.evaluate(() => { G.pd = loadGame(); document.querySelector('#title').hidden = true; window.requestAnimationFrame = () => 0; let end = 0; const said = [], spots = new Set(); playCut([CH12_FIRE.find(s => s.play)], () => { end = 1; }, { hold: 1 });
    for (let i = 0; i < 9000 && !end; i++) { G.time += 1 / 30; updateCut(1 / 30); const S = CUT.play && CUT.play.S; if (!S) break; spots.add(S.n); if (DLG.cur) { said.push(DLG.cur.text); DLG.shown = DLG.cur.text.length; dlgTap(); continue; } const b = /** @type {any} */ ([...document.querySelectorAll('#scUi .scr:not([hidden]) .btn')].find(q => !q.hidden)); if (b) b.click(); if (i % 30 === 0) renderCut(); }
    return [end, [3, 4, 12, 25, 30, 40, 41].every(q => spots.has(q)), said.some(t => t.includes('앉으면 딱이겠다')), !!document.querySelector('#scUi')]; });
  expect(n).toEqual([1, true, true, false]);
  const m = await page.evaluate(() => { let end = 0; playCut([CH12_WOOD.find(s => s.play)], () => { end = 1; }, { hold: 1 }); const res = []; let down = false; for (let i = 0; i < 6000 && !end; i++) { G.time += 1 / 30; updateCut(1 / 30); const S = CUT.play && CUT.play.S; if (!S) break; if (DLG.cur) { DLG.shown = DLG.cur.text.length; dlgTap(); continue; } const b = /** @type {any} */ (document.querySelector('#scUi .scr:not([hidden]) .btn')); if (b && !down) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); down = true; } if (down && S.h > (S.round ? 0.95 : 0.62)) { dispatchEvent(new PointerEvent('pointerup')); down = false; } res[0] = S.res.slice(); if (i % 30 === 0) renderCut(); } return [end, res[0], loadGame().ch12.pick.marsh, !!document.querySelector('#scUi')]; });
  expect(m).toEqual([1, [0, 1], 1, false]);
  await page.evaluate(() => { window.__e2 = 0; playCut([CH12_RUST3.concat(CH12_ENDING).find(s => s.play)], () => { window.__e2 = 1; }); }); await expect(page.locator('#nb11')).toBeVisible(); const c = (s, i) => page.locator(`.nbc[data-s="${s}"][data-i="${i}"]`);
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), b = r('.nbp'), h = r('.nbh'), t = r('.nbt'), g = r('.nbg'); return [t.top - h.bottom, g.left - b.left, b.right - g.right, document.querySelector('.nbp').scrollWidth - document.querySelector('.nbp').clientWidth]; }); expect(g[0]).toBeGreaterThanOrEqual(10); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeLessThanOrEqual(1);
  await expect(page.locator('.nbc')).toHaveCount(9); await c('b', 9).click(); await expect(page.locator('.nbs')).toContainText('안 물어봤어'); await expect(page.locator('.nbc.ok')).toHaveCount(0);
  for (const i of [0, 1, 2, 3]) { await c('b', i).click(); await c('a', i).click(); } await expect(page.locator('.nbc.ok')).toHaveCount(8); await expect(page.locator('.nbc.hold')).toHaveCount(1); await expect(page.locator('.nbs')).toContainText('보류'); await page.locator('.nbe').click(); await page.evaluate(() => updateCut(0.05)); expect(await page.evaluate(() => [window.__e2, !!document.querySelector('#nb11')])).toEqual([1, false]);
});

test('12장을 깨면: 끝 화면 · 기념품 랜턴(타워·던전 +2초) · 두 번째 3차 스킬 여섯 · 조약돌 40개 칭호', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, AT({ zone: 48, peb: Array.from({ length: 40 }, (_, i) => i + 1) }));
  await page.evaluate(() => { G.pd = loadGame(); document.querySelector('#title').hidden = true; startZone(48); G.bossDefeated = true; chFinish(12); }); await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await expect(page.locator('#endScr')).toBeVisible(); await expect(page.locator('#endScr')).toContainText('12장 끝!'); await expect(page.locator('#endScr')).toContainText('심증 40%'); await page.screenshot({ path: 'test-results/shots/ch12-end.png' });
  expect(await page.evaluate(() => { startTower(1); const t = Math.round(G.tower.t); G.tower = null; return [sk3Open(G.pd, 'nag'), t]; })).toEqual([true, 62]); await page.evaluate(() => { G.state = 'end'; document.querySelector('#endScr').hidden = false; });
  await page.click('#eTitle'); await page.evaluate(() => lobbyMenu('story')); await expect(page.locator('.souv .on')).toHaveCount(2); await expect(page.locator('.souv')).toContainText('고리 달린 랜턴'); await page.evaluate(() => { setMTab('skill'); renderMenu(true); }); await expect(page.locator('.evo.third')).toHaveCount(2); await expect(page.locator('.evo.third').nth(1)).toContainText('전체 회신에 전체 회신');
  await page.waitForFunction(() => !!(loadGame().ach || {}).cp12p || (achvCheck(), !!(G.pd.ach || {}).cp12p));
  const d = await page.evaluate(() => { document.querySelector('#menu').hidden = true; const out = {}, R0 = Math.random; for (const j of Object.keys(JOBS)) { const one = c => { G.pd.job = j; G.pd.ch12.cleared = c; startZone(45); G.state = 'play'; G.fx = []; G.enemies = []; calcStats(); const e = spawnEnemy('clog12', G.P.x + 30, G.P.y); e.spawnT = 0; e.hp = e.maxHp = 1e12; e.def = 0; G.spawnT = 999; G.P.fx = 1; G.P.fy = 0; G.P.mp = 9999; G.P.cds.nag = 0; Math.random = () => 0.99; trySkill('nag'); for (let i = 0; i < 130; i++) { G.P.x = Math.min(G.P.x, e.x - 20); G.P.atkCd = 9; G.P.cds.job = 9; e.kbx = e.kby = 0; e.stun = 9; update(1 / 60); if (i % 12 === 0) renderGame(); } Math.random = R0; return 1e12 - e.hp; }; out[j] = Math.round(one(1) / Math.max(1, one(0)) * 100) / 100; } return out; });
  for (const [j, k] of Object.entries(d)) expect(k, j + ' ' + k).toBeGreaterThan(1.08);
});

test('11장을 이야기로만 본 사람: 12장도 이야기로 열림 (제 힘 버튼 없음, 사냥터·클리어는 그대로)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { chap: 11, ch11: { zone: 41, cleared: 0, intro: 1 }, tale: { c: 0, at: 44, d: { 11: 1 } } }));
  await page.click('#tChSel'); await expect(page.locator('.tch[data-ch="12"]')).toContainText('NEW'); await page.click('.tch[data-ch="12"]'); await expect(page.locator('#tChSel')).toContainText('12장'); await expect(page.locator('#tTale')).toHaveCount(0);
  await page.click('#tCont'); await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await page.waitForFunction(() => G.state === 'cut' && CUT.scene === 'cpitch12'); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play' && G.zone === 45);
  expect(await page.evaluate(() => [taleNow(), chOpen(G.pd, 12), huntOpen(G.pd, 45), realZone(G.pd)])).toEqual([true, false, false, 41]);
  await page.evaluate(() => { startZone(48); G.bossDefeated = true; chFinish(12); }); await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await expect(page.locator('#endScr')).toContainText('12장 이야기 끝!'); expect(await page.evaluate(() => { const p = loadGame(); return [(p.ch12 || {}).cleared || 0, p.tale.d[12]]; })).toEqual([0, 1]);
});
