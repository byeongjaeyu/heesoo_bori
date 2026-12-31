import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';
// 11장 「모자 열 개」 (12/31)
const C = z => ({ zone: z, cleared: 1, intro: 1 });
const SK = { fist: 5, smash: 3, nag: 3, flash: 3, menhera: 2, feed: 1 };
const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, chap: 11, skills: SK, job: 'career', ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25), ch8: C(29), ch9: C(33), ch10: C(37) };
const SEEN = { 41: 1, 42: 1, 43: 1, 44: 1, map: 1, tree: 1, foot: 1, strap: 1, meet0: 1, meet1: 1, meet2: 1, meet3: 1, half0: 1, half1: 1, half2: 1, half3: 1, win0: 1, win1: 1, win2: 1, win3: 1 };
const setup = page => page.evaluate(() => { window.__upd = update; window.update = () => { }; window.__hits = 0; window.hurtPlayer = () => { if (!(G.P.inv > 0)) { window.__hits++; G.P.inv = 0.3; } }; // 맞은 횟수만 셈 (약한 희수라 한 방에 쓰러지지 않게)
  window.__boss = (z, type) => { if (G.zone !== z) startZone(z); G.enemies = []; G.fx = G.fx.filter(f => f.k === 'mgr11' && f.fd); G.projs = []; G.ult = null; const e = spawnEnemy(type, G.world.W / 2, 240); e.spawnT = 0; G.boss = e; G.bossSpawned = true; G.spawnT = 999; G.P.x = G.world.W / 2; G.P.y = 380; G.P.hp = G.st.hp; G.P.inv = 0; G.P.shield = 0; e.st = 'roam'; e.stT = 0; e.cyc = -1; return e; }; window.__run = (s, f) => { for (let i = 0; i < s * 60; i++) { if (f && f(i) === false) return; __upd(1 / 60); } }; });
/** 대사를 끝까지 (고르기는 pick 번째) — 나온 대사 목록 */
const talk = (page, pick = 0) => page.evaluate(k => { const out = []; for (let i = 0; i < 300 && DLG.cur; i++) { const c = DLG.cur; if (out[out.length - 1] !== c.text) out.push(c.text); DLG.shown = c.text.length; const b = document.querySelectorAll('#dlgOpts button'); if (b.length) /** @type {any} */ (b[k]).click(); else dlgTap(); } return out; }, pick);

test('11장: 드롭다운 → 여는 이야기 → STAGE 42 이야기 → 오빠·모자가 따라다님 → 가는 길에 · 보스 앞 · 절반 · 이긴 뒤 이야기가 한 번씩', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE);
  await expect(page.locator('#tChSel')).toContainText('11장 · 모자 열 개'); await page.click('#tChSel'); await expect(page.locator('.tch[data-ch="11"]')).toContainText('전투력 100만'); await page.click('.tch[data-ch="11"]');
  await page.click('#tCont'); await page.waitForFunction(() => G.state === 'cut'); expect(await page.evaluate(() => [CUT.scene, CUT.hold])).toEqual(['hliving', true]);
  await page.click('#skip'); await page.waitForFunction(() => G.state === 'cut' && CUT.scene === 'jrent11'); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play' && G.zone === 41);
  expect(await page.evaluate(() => ['hus11', 'head11', 'spot11'].map(k => G.fx.filter(f => f.k === k).length).concat([!!G.world.wind]))).toEqual([1, 1, 1, true]);
  // 접힌 지도: 발자국 자리에 가면
  await page.waitForTimeout(400); await page.evaluate(() => { const f = G.fx.find(q => q.k === 'spot11'), m = G.fx.find(q => q.k === 'mgr11' && !q.fd); m.t = 6; G.P.x = f.x; G.P.y = f.y; }); await page.waitForFunction(() => G.state === 'cut' && CUT.scene === 'jrent11'); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play');
  // 보스: 만남 → 절반에서 멈춰 이야기 → 이긴 뒤 이야기
  await page.evaluate(() => { G.zoneKills = 999; }); await page.waitForFunction(() => G.boss && G.state === 'cut', null, { timeout: 12000 }); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play' && !!G.boss);
  expect(await page.evaluate(() => { const b = G.boss; G.auto = false; b.spawnT = 0; dealDamage(b, b.maxHp * 3, { trueDmg: 1, noCrit: 1 }); return [b.dead || false, Math.round(b.hp / b.maxHp * 100)]; })).toEqual([false, 50]);
  await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play');
  await page.evaluate(() => { const b = G.boss; dealDamage(b, b.maxHp * 3, { trueDmg: 1, noCrit: 1 }); }); await page.waitForFunction(() => G.state === 'cut', null, { timeout: 9000 }); await page.click('#skip'); await page.waitForFunction(() => G.state === 'play');
  expect(await page.evaluate(() => { const s = loadGame().ch11.seen; return [s.map, s.meet0, s.half0, s.win0, G.exitOpen]; })).toEqual([1, 1, 1, 1, true]);
  for (const [z, th] of [[42, 'farm11'], [43, 'wall11'], [44, 'wind11']]) { await page.evaluate(z => startZone(z), z); await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await page.waitForFunction(z => G.state === 'play' && G.zone === z, z); expect(await page.evaluate(() => G.world.theme)).toBe(th); await page.waitForTimeout(400); await page.screenshot({ path: `test-results/shots/ch11-${th}.png` }); }
  expect(errs).toEqual([]);
});

test('11장 보스 넷: 패턴이 여러 가지로 돌고 안 깨짐 · 쫓아가는 자리(goto)로 자동사냥', async ({ page }) => {
  test.setTimeout(90000); const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch11: { zone: 41, cleared: 0, intro: 1, seen: SEEN } })); await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 41); await setup(page);
  const ok = await page.evaluate(() => { const r = []; for (const [z, b] of [[41, 'navi11'], [42, 'crate11'], [43, 'haru11'], [44, 'wind11']]) { const e = __boss(z, b), seen = new Set(), pat = new Set(); e.hp = e.maxHp * 0.45; const h = e.hp; __run(55, i => { G.P.inv = i % 200 < 100 ? 0 : 9; G.P.hp = G.st.hp; G.auto = i % 1200 > 600; G.enemies = G.enemies.filter(q => q === e || q === e.bro); e.stun = 0; e.hp = h; e.rT = 0; e.rage = 0; if (e.bro) e.bro.last = null; seen.add(e.st); pat.add(e.cyc % 8); if (i % 40 === 0) renderGame(); }); r.push([G.state, seen.size >= 3 && pat.size >= 5, isFinite(e.x) && isFinite(e.y) && isFinite(G.P.x)]); } return r; });
  expect(ok).toEqual(Array(4).fill(['play', true, true])); expect(errs).toEqual([]);
});

test('11장 규칙: 가라는 쪽이면 안전(보라색은 반대) · 단속은 멈추기 · 상자는 빈칸으로 · 돌하르방은 바라보면 굳음 · 아우를 때려도 형이 다침 · 돌담 뒤엔 바람이 없음', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch11: { zone: 41, cleared: 0, intro: 1, seen: SEEN } })); await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 41); await setup(page);
  const r = await page.evaluate(() => {
    const out = {}, P = () => G.P, hurt = f => { P().inv = 0; __hits = 0; f(); return __hits > 0; }, only = e => { G.enemies = G.enemies.filter(q => q === e || q === e.bro); }, R0 = Math.random;
    let e = __boss(41, 'navi11'); const arrow = go => { e = __boss(41, 'navi11'); e.cyc = 5; e.stT = 0; return hurt(() => __run(2.1, i => { only(e); e.x = P().x + 150; const f = G.fx.find(q => q.k === 'half11'); if (f && go && i === 40) { P().x = f.goto.x; P().y = f.goto.y; } P().kbx = P().kby = 0; })); }; out.arrow = [arrow(false), arrow(true)];
    e = __boss(41, 'navi11'); e.cyc = 5; Math.random = () => 0.1; e.stT = 0; __run(0.05); { const a = G.fx.find(q => q.k === 'arrow11'), f = G.fx.find(q => q.k === 'half11'); out.lie = [!!a.lie, Math.round(Math.cos(a.a) * (f.goto.x - f.x) + Math.sin(a.a) * (f.goto.y - f.y)) < 0]; } Math.random = R0;
    const cam = mv => { e = __boss(41, 'navi11'); e.cyc = 3; e.stT = 0; return hurt(() => __run(2.3, i => { only(e); e.x = 60; e.y = 120; INP.joy.on = mv; INP.joy.dx = i % 60 < 30 ? 1 : -1; INP.joy.dy = 0; })); }; out.cam = [cam(true), cam(false)]; INP.joy.on = false;
    const cage = go => { e = __boss(42, 'crate11'); e.cyc = -1; e.stT = 0; return hurt(() => __run(2.6, i => { only(e); const f = G.fx.find(q => q.goto); if (go && f && i > 20) { const dx = f.goto.x - P().x, dy = f.goto.y - P().y, d = Math.hypot(dx, dy); if (d > 3) { P().x += dx / d * 1.6; P().y += dy / d * 1.6; } } })); }; out.cage = [cage(false), cage(true)];
    e = __boss(43, 'haru11'); e.stT = 99; __run(0.4); const b = e.bro; b.spawnT = 0; b.x = P().x; b.y = P().y + 120; e.x = P().x; e.y = P().y - 120; b.stT = 99; P().fx = 0; P().fy = -1; const y0 = e.y, d0 = Math.hypot(b.x - P().x, b.y - P().y); __run(0.5, () => { P().inv = 9; P().fx = 0; P().fy = -1; e.stT = 99; }); out.gaze = [!!e.see11, Math.abs(e.y - y0) < 1, Math.hypot(b.x - P().x, b.y - P().y) < d0 - 20];
    const h = e.hp; __run(0.05); dealDamage(b, e.maxHp * 0.1, { trueDmg: 1, noCrit: 1 }); __run(0.05); out.bro = [Math.round((h - e.hp) / e.maxHp * 100) >= 8, b.dead || false]; e.stT = 99; dealDamage(e, e.maxHp * 3, { trueDmg: 1, noCrit: 1 }); __run(0.2); out.both = [!!e.dead, !!b.dead];
    startZone(44); e = __boss(44, 'wind11'); const w = G.world.wind; w.k = 1; w.a = 0; out.wind = [windSpd({ x: 280, y: 420 }, 1, 0) > 1.3, windSpd({ x: 280, y: 420 }, -1, 0) < 0.7, windSpd({ x: LEE11[0][0], y: LEE11[0][1] + 14 }, -1, 0)];
    const lee = go => { e = __boss(44, 'wind11'); e.cyc = 1; e.stT = 0; return hurt(() => __run(3.7, i => { only(e); e.x = 280; e.y = 120; const f = G.fx.find(q => q.k === 'lee11'); if (go && f) { P().x = f.goto.x; P().y = f.goto.y; } else if (!go) { P().x = 280; P().y = 600; } })); }; out.lee = [lee(false), lee(true)];
    return out;
  });
  expect(r.arrow).toEqual([true, false]); expect(r.lie).toEqual([true, true]); expect(r.cam).toEqual([true, false]); expect(r.cage).toEqual([true, false]); expect(r.gaze).toEqual([true, true, true]); expect(r.bro).toEqual([true, false]); expect(r.both).toEqual([true, true]); expect(r.wind).toEqual([true, true, 1]); expect(r.lee).toEqual([true, false]);
});

test('시장 탐문: 걸어 다니며 말 걸기 · 보리가 짖는 사람/얌전한 사람 · 다 만나야 나감 · 고르기는 세이브에', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch11: { zone: 41, cleared: 0, intro: 1 } }));
  await page.evaluate(() => { G.pd = loadGame(); document.querySelector('#title').hidden = true; window.__end = 0; playCut(CH11_PROLOGUE.slice(-3, -2).concat(CH11_PROLOGUE.slice(-2)), () => { window.__end = 1; G.state = 'title'; }, { hold: 1 }); });
  await page.waitForFunction(() => !!DLG.cur); const t = await talk(page, 1); expect(t.join(' ')).toContain('증거물에 지문 묻으면 안 돼'); expect(await page.evaluate(() => loadGame().ch11.pick.hat)).toBe(1);
  await page.waitForFunction(() => !!CUT.play); await page.waitForFunction(() => !!DLG.cur); await talk(page);
  const walkTo = x => page.evaluate(x => { const S = CUT.play.S; S.x = x; }, x), B = page.locator('#scUi .scb');
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500); await page.keyboard.up('ArrowRight'); expect(await page.evaluate(() => CUT.play.S.x)).toBeGreaterThan(55);
  await expect(page.locator('#scUi .scn')).toContainText('0/2'); await walkTo(120); await expect(B).toContainText('택시 기사'); expect(await page.evaluate(() => CUT.play.S.bark > 0)).toBe(true); const bb = await B.boundingBox(); expect(bb.width).toBeGreaterThan(150); await B.click(); expect((await talk(page)).join(' ')).toContain('옆에 있네'); await expect(page.locator('#scUi .scn')).toContainText('0/2');
  await walkTo(520); await page.waitForTimeout(150); expect(await page.evaluate(() => CUT.play.S.st)).toBe('walk'); // 아직 못 나감
  await walkTo(330); await page.waitForTimeout(80); await expect(B).toContainText('모자 가게'); await page.waitForFunction(() => CUT.play.S.bark <= 0); await page.waitForTimeout(200); expect(await page.evaluate(() => CUT.play.S.bark <= 0)).toBe(true); await B.click(); expect((await talk(page)).join(' ')).toContain('머리가 몇 개래요'); await expect(page.locator('#scUi .scn')).toContainText('1/2');
  await walkTo(466); await page.waitForTimeout(80); await B.click(); await talk(page); await expect(page.locator('#scUi .scn')).toContainText('2/2'); await walkTo(520); await page.waitForFunction(() => CUT.play && CUT.play.S.st === 'out'); await talk(page); await page.waitForFunction(() => window.__end === 1);
  expect(await page.evaluate(() => [!!document.querySelector('#scUi'), G.cutJoy])).toEqual([false, 0]);
});

test('보리의 기억: 모자 아홉 개가 날아가고 열 번째는 남음 · 수첩 정리: 짝이 틀리면 다시, 다 맞추면 덮기', async ({ page }) => {
  test.setTimeout(60000); await page.setViewportSize({ width: 360, height: 640 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch11: { zone: 41, cleared: 0, intro: 1 } }));
  const n = await page.evaluate(() => { G.pd = loadGame(); document.querySelector('#title').hidden = true; window.requestAnimationFrame = () => 0; let end = 0; const said = []; playCut([CH11_WALL.find(s => s.play)], () => { end = 1; }, { hold: 1 }); const hats = new Set();
    for (let i = 0; i < 9000 && !end; i++) { G.time += 1 / 30; updateCut(1 / 30); const S = CUT.play && CUT.play.S; if (!S) break; hats.add(S.hats); if (DLG.cur) { said.push(DLG.cur.text); DLG.shown = DLG.cur.text.length; dlgTap(); continue; } const H = S.hat; if (H && H.land && !H.away && ['h1', 'h2', 'h3', 'tree', 'dog'].includes(S.st)) S.x += Math.sign(H.x - S.x) * Math.min(4, Math.abs(H.x - S.x)); if (S.st === 'fear') S.fear = 2; const b = /** @type {any} */ (document.querySelector('#scUi .scb')); if ((S.st === 'tree' || S.st === 'glad') && !b.hidden) b.click(); if (i % 30 === 0) renderCut(); }
    return [end, [...hats].sort().join(''), said.some(t => t.includes('안 날아간다')), !!document.querySelector('#scUi')]; });
  expect(n).toEqual([1, '0123456789', true, false]);
  await page.evaluate(() => { window.__e2 = 0; playCut([CH11_ENDING.find(s => s.play)], () => { window.__e2 = 1; }); }); const nb = page.locator('#nb11'); await expect(nb).toBeVisible(); const c = (s, i) => page.locator(`.nbc[data-s="${s}"][data-i="${i}"]`);
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), b = r('.nbp'), h = r('.nbh'), t = r('.nbt'), g = r('.nbg'); return [t.top - h.bottom, g.left - b.left, b.right - g.right, document.querySelector('.nbp').scrollWidth - document.querySelector('.nbp').clientWidth]; }); expect(g[0]).toBeGreaterThanOrEqual(10); expect(g[1]).toBeGreaterThanOrEqual(10); expect(g[2]).toBeGreaterThanOrEqual(10); expect(g[3]).toBeLessThanOrEqual(1);
  await c('a', 0).click(); await c('b', 1).click(); await expect(page.locator('.nbc.ok')).toHaveCount(0); for (const i of [0, 1, 2, 3]) { await c('b', i).click(); await c('a', i).click(); } await expect(page.locator('.nbc.ok')).toHaveCount(8); await expect(page.locator('.nbs')).toContainText('낚시.'); await page.screenshot({ path: 'test-results/shots/ch11-note.png' }); await page.locator('.nbe').click(); await page.evaluate(() => updateCut(0.05)); expect(await page.evaluate(() => [window.__e2, !!document.querySelector('#nb11')])).toEqual([1, false]);
});

test('11장을 깨면: 끝 화면 · 헤어 · 기념품 진열장(이동 속도) · 직업마다 3차 스킬', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch11: { zone: 44, cleared: 0, intro: 1, seen: SEEN } }));
  const spd0 = await page.evaluate(() => { G.pd = loadGame(); G.pd.ch11.cleared = 0; calcStats(); return G.st.spd; });
  await page.evaluate(() => { document.querySelector('#title').hidden = true; startZone(44); G.bossDefeated = true; chFinish(11); }); await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip'); await expect(page.locator('#endScr')).toBeVisible(); await expect(page.locator('#endScr')).toContainText('11장 끝!'); await expect(page.locator('#endScr')).toContainText('심증 20%'); await page.screenshot({ path: 'test-results/shots/ch11-end.png' });
  const r = await page.evaluate(() => { calcStats(); return [G.st.spd, sk3Open(G.pd, 'smash')]; }); expect(r[0] / spd0).toBeCloseTo(1.03, 2); expect(r[1]).toBe(true);
  await page.click('#eTitle'); await page.evaluate(() => lobbyMenu('story')); await expect(page.locator('.souv .on')).toHaveCount(1); await expect(page.locator('.souv')).toContainText('감귤 모자'); const w = await page.evaluate(() => { const p = document.querySelector('.souv'), m = document.querySelector('#mbody'); return m.scrollWidth - m.clientWidth + (p.getBoundingClientRect().width > 0 ? 0 : 99); }); expect(w).toBeLessThanOrEqual(1); await page.screenshot({ path: 'test-results/shots/ch11-shelf.png' });
  await page.evaluate(() => { setMTab('skill'); renderMenu(true); }); await expect(page.locator('.evo.third')).toContainText('탕비실 통째로');
  // 여섯 직업: 3차가 있으면 같은 기술이 더 아픔
  const d = await page.evaluate(() => { document.querySelector('#menu').hidden = true; const out = {}, R0 = Math.random; for (const j of Object.keys(JOBS)) { const one = c => { G.pd.job = j; G.pd.ch11.cleared = c; startZone(44); G.state = 'play'; G.fx = []; G.enemies = []; calcStats(); const e = spawnEnemy('jbox11', G.P.x + 26, G.P.y); e.spawnT = 0; e.hp = e.maxHp = 1e12; e.def = 0; G.spawnT = 999; G.P.fx = 1; G.P.fy = 0; G.P.mp = 9999; G.P.cds.smash = 0; Math.random = () => 0.99; trySkill('smash'); const d0 = e.hp; for (let i = 0; i < 100; i++) { G.P.x = Math.min(G.P.x, e.x - 20); G.P.atkCd = 9; G.P.cds.job = 9; e.kbx = e.kby = 0; e.stun = 9; update(1 / 60); if (i % 12 === 0) renderGame(); } Math.random = R0; void d0; return 1e12 - e.hp; }; out[j] = Math.round(one(1) / Math.max(1, one(0)) * 100) / 100; } return out; });
  for (const [j, k] of Object.entries(d)) expect(k, j + ' ' + k).toBeGreaterThan(1.3);
});
