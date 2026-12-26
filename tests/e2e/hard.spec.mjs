import { test, expect, withSave, URL_MAIN } from './fixtures.mjs';

// 하드 보스 (12/26, core/hard.js · play/hard.js · play/hardboss.js · play/dbult.js · ui/hard.js)
const CH = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => ['ch' + c, { zone: 0, cleared: 1, intro: 1 }]));
const SAVE = { lv: 50, aw: 60, cleared: 2, guide: 99, boriJoined: true, job: 'career', ...CH, ch10: { zone: 37, cleared: 0 }, dboss: { clr: { ev: 1 }, seen: { ev: 1 } }, foods: { gimbap: 50 } };
const gap = (page, a, b) => page.evaluate(([a, b]) => { const A = document.querySelector(a).getBoundingClientRect(), B = document.querySelector(b).getBoundingClientRect(); return { top: B.top - A.bottom, left: B.left - A.left, right: A.right - B.right }; }, [a, b]);

test('로비 도전 → 하드 보스 목록(잠긴 것·장 고르기) → 입장 창 → 싸움 → 훈장 → 다시 도전 · 목록으로', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await page.setViewportSize({ width: 360, height: 640 }); await withSave(page, URL_MAIN, SAVE);
  await page.evaluate(() => sheetShow('play')); await expect(page.locator('#tHard')).toContainText('NEW'); await page.locator('#tHard').click(); await expect(page.locator('#hard')).toBeVisible();
  await expect(page.locator('#hard .hbr')).toHaveCount(5); await expect(page.locator('#hard .hbtop')).toContainText('0 / 51'); const m = await gap(page, '#hard .mhead', '#hard .hbtop'); expect(m.top).toBeGreaterThanOrEqual(10); expect(m.left).toBeGreaterThanOrEqual(10); expect(m.right).toBeGreaterThanOrEqual(10);
  await page.locator('#hard [data-hb="ch"][data-v="10"]').click(); await expect(page.locator('#hard .hbr.lock')).toHaveCount(5); await page.locator('#hard [data-v="mirrorking"]').click(); await expect(page.locator('#dboss')).toBeHidden(); await expect(page.locator('#toasts')).toContainText('10장을 1번 깨면');
  await page.locator('#hard [data-hb="ch"][data-v="4"]').click(); await expect(page.locator('#hard [data-v="weddingcake"]')).toHaveClass(/lock/); await page.locator('#hard [data-v="gamelord"]').click();
  await expect(page.locator('#dboss')).toBeVisible(); await expect(page.locator('#dbossBody')).toContainText('하드 훈장'); await expect(page.locator('#dbossBody .hdu .new')).toHaveCount(2); await expect(page.locator('#dbossBody .dbseg')).toHaveCount(0);
  await page.locator('#dboss [data-db="go"]').click(); await page.waitForFunction(() => G.state === 'play' && G.boss && G.dboss && G.dboss.hard); await expect(page.locator('#hard')).toBeHidden(); await expect(page.locator('#title')).toBeHidden();
  const s = await page.evaluate(() => ({ hard: G.boss.hard, hp: G.boss.maxHp, pct: G.boss.pct, d: Math.hypot(G.P.x - G.boss.x, G.P.y - G.boss.y), z: document.querySelector('#hud').textContent })); expect(s.hard).toBe(2); expect(s.hp).toBeGreaterThan(3e8); expect(s.pct).toBeGreaterThan(0.1); expect(s.d).toBeGreaterThan(120); expect(s.d).toBeLessThan(210); expect(s.z).toContain('하드 · 모바일 게임 마왕');
  const a0 = await page.evaluate(() => { calcStats(); return G.st.atk; }); await page.evaluate(() => { G.boss.spawnT = 0; G.boss.hp = 1; dealDamage(G.boss, 1e6, { trueDmg: 1 }); });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 6000 }); await expect(page.locator('#dbossResS .hdmed')).toContainText('하드 훈장 1 / 51'); expect(await page.evaluate(() => G.st.atk)).toBeGreaterThan(a0); expect(await page.evaluate(() => [JSON.parse(localStorage.getItem(SAVEKEY)).hard.c.gamelord, JSON.parse(localStorage.getItem(SAVEKEY)).stones >= 350])).toEqual([1, true]);
  await page.screenshot({ path: 'test-results/shots/hard-win.png' });
  await page.locator('#dbossRes .btn').first().click(); await page.waitForFunction(() => G.state === 'play' && G.boss && G.boss.hp === G.boss.maxHp); await page.evaluate(() => { G.dboss.t = 0.01; });
  await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 6000 }); await expect(page.locator('#dbossResT')).toHaveText('시간 초과!'); await expect(page.locator('#dbossRes .btn').first()).toHaveText('다시 도전'); await page.locator('#dbossRes .btn').nth(1).click();
  await expect(page.locator('#hard')).toBeVisible(); await expect(page.locator('#hard [data-v="gamelord"]')).toHaveClass(/done/); await page.locator('#hard .xbtn').click(); await expect(page.locator('#title')).toBeVisible();
  await page.evaluate(() => sheetShow('play')); await expect(page.locator('#tHard')).toContainText('훈장 1 / 51'); expect(errs).toEqual([]);
});

test('던전 입장 창: 보통 | 하드 (보통을 안 깼으면 잠김), 도전 횟수는 같이 씀, 보통은 예전 그대로', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE);
  await page.evaluate(() => { G.pd = loadGame(); dbossInfo('sea'); }); await expect(page.locator('#dbossBody .dbseg .hd')).toHaveClass(/lock/); await page.locator('#dboss [data-db="m1"]').click(); await expect(page.locator('#toasts')).toContainText('보통을 1번'); await expect(page.locator('#dbossBody .hdp')).toHaveCount(0);
  await page.evaluate(() => dbossInfo('ev')); await page.locator('#dboss [data-db="m1"]').click(); await expect(page.locator('#dbossBody')).toContainText('장비 확률 3배'); await expect(page.locator('#dbossT')).toContainText('하드 · 에버랜드 본체'); await expect(page.locator('#dboss [data-db="go"]')).toContainText('오늘 2번'); const m = await gap(page, '#dboss .mhead', '#dbossBody .dbtop'); expect(m.top).toBeGreaterThanOrEqual(10); expect(m.left).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/hard-info.png' });
  await page.locator('#dboss [data-db="go"]').click(); await page.waitForFunction(() => G.state === 'play' && G.boss && G.dboss.hard); expect(await page.evaluate(() => [G.pd.dboss.t.ev, G.dboss.id, G.boss.maxHp, G.dboss.t > 470])).toEqual([1, 'ev', 3e8, true]);
  await page.evaluate(() => { G.boss.spawnT = 0; G.boss.hp = 1; dealDamage(G.boss, 1e6, { trueDmg: 1 }); }); await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 9000 }); expect(await page.evaluate(() => [G.pd.dboss.clr.ev, G.pd.hard.c.evmaster])).toEqual([2, 1]);
  await page.evaluate(() => { document.querySelector('#dbossRes').hidden = true; startDboss('ev'); }); expect(await page.evaluate(() => [G.boss.maxHp, G.boss.hard, G.dboss.hard])).toEqual([800000, 0, 0]);
  await page.evaluate(() => { G.dboss.t = 0.01; }); await expect(page.locator('#dbossRes')).toBeVisible({ timeout: 6000 }); await expect(page.locator('#dbossRes .btn').first()).toHaveText('희수 광장 가기');
});

test('하드 패턴: 바둑판·도넛은 자리에 따라 맞거나 무사 · 탄막 벽엔 빈틈 · 겹탄·여진·불길 · 음식은 4초에 한 번', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE);
  const r = await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; G.pd = loadGame(); startBoss(hardDef('stickking')); G.pd.skills.feed = 0; const B = G.boss, out = {}; B.spawnT = 0; const V = G.dboss;
    const run = (s, f) => { for (let i = 0; i < s * 60; i++) { if (f) f(); G.P.inv = 0; if (G.state === 'play') update(1 / 60); } }, clean = () => { V.ult = { el: 99, next: 1e9, cur: null, half50: true, enr: true }; G.fx = []; G.projs = []; B.hx = null; B.st = 'roam'; B.stun = 0; for (const e of G.enemies) if (e !== B) e.dead = true; G.P.hp = G.st.hp; G.P.buffs = {}; };
    let ended = false; const hold = () => { if (!V.ult.cur) { ended = true; V.ult.next = 1e9; } B.stun = 0; B.st = 'roam'; B.stT = 9; G.projs = []; for (const e of G.enemies) if (e !== B) e.dead = true; };
    // 바둑판: 처음 빨간 칸(지금 서 있는 칸)에 서 있으면 50%, 옆 칸이면 무사
    clean(); G.P.x = 280; G.P.y = 560; B.x = 280; B.y = 300; dbultStart('cells'); let C = V.ult.cur; const x1 = C.g.x0 + (Math.floor((280 - C.g.x0) / C.g.cw) + 0.5) * C.g.cw, y1 = C.g.y0 + (Math.floor((560 - C.g.y0) / C.g.ch) + 0.5) * C.g.ch; C.par = cellPar(C.g, x1, y1); run(1.2, () => { hold(); G.P.x = x1; G.P.y = y1; }); out.cellHit = G.P.hp / G.st.hp;
    clean(); B.x = 280; B.y = 250; G.P.x = x1; G.P.y = y1; dbultStart('cells'); C = V.ult.cur; ended = false; run(4, () => { hold(); B.x = 280; B.y = 250; G.P.x = x1 + (V.ult.cur && V.ult.cur.step % 2 === 0 ? C.g.cw : 0); G.P.y = y1; }); out.cellOk = G.P.hp / G.st.hp; out.cellEnd = ended;
    // 도넛: 멀리 → 가까이 → 멀리
    clean(); B.x = 280; B.y = 400; G.P.x = 280; G.P.y = 540; dbultStart('donut'); ended = false; run(5, () => { hold(); const c = V.ult.cur; const on = c && c.step === 1; G.P.x = on ? 336 : 280; G.P.y = on ? 400 : 540; }); out.donutOk = G.P.hp / G.st.hp; out.donutEnd = ended;
    clean(); B.x = 280; B.y = 400; dbultStart('donut'); run(1.3, () => { hold(); G.P.x = 280; G.P.y = 425; }); out.donutHit = G.P.hp / G.st.hp;
    // 탄막 벽: 한 줄에 빈틈이 하나 (폭 40 이상)
    clean(); G.P.x = 280; G.P.y = 500; dbultStart('wall'); run(0.05); const w = G.projs.filter(p => p.wall).map(p => p.x).sort((a, b) => a - b); out.wallN = w.length; out.wallGap = Math.max(...w.slice(1).map((x, i) => x - w[i]));
    // 겹탄: AI 안에서 쏘면 0.4초 뒤 같은 수만큼 한 번 더
    clean(); G.P.x = 280; G.P.y = 700; B.x = 280; B.y = 300; hardAi(B, 1 / 60, 0, 400); B.st = 'flash'; B.stT = 0; hardAi(B, 1 / 60, 0, 400); out.shots = G.projs.length; B.st = 'roam'; B.stT = 9; for (let i = 0; i < 30; i++) { B.stT = 9; hardTick(1 / 60); } out.shots2 = G.projs.length;
    // 여진: 예고 원 패턴 뒤 서 있는 자리에 원이 하나 더
    clean(); B.cyc = 2; B.st = 'roam'; B.stT = 0; hardAi(B, 1 / 60, 0, 400); out.first = G.fx.filter(f => f.k === 'circle').map(f => Math.round(f.dur * 100) / 100); G.fx = []; B.st = 'roam'; for (let i = 0; i < 60; i++) hardTick(1 / 60); const af = G.fx.find(f => f.k === 'circle'); out.after = af ? [Math.round(af.x), Math.round(af.y)] : null; out.me = [Math.round(G.P.x), Math.round(G.P.y)];
    // 음식 4초에 한 번
    clean(); G.P.hp = 10; G.P.eatCd = 0; const n0 = G.pd.foods.gimbap; quickFood('hp'); quickFood('hp'); out.ate = n0 - G.pd.foods.gimbap; out.cd = G.P.eatCd; return out;
  });
  expect(r.cellHit).toBeGreaterThan(0.45); expect(r.cellHit).toBeLessThan(0.55); expect(r.cellOk).toBe(1); expect(r.cellEnd).toBe(true); expect(r.donutOk).toBe(1); expect(r.donutEnd).toBe(true); expect(r.donutHit).toBeLessThan(0.55);
  expect(r.wallN).toBeGreaterThan(20); expect(r.wallGap).toBeGreaterThanOrEqual(40); expect(r.shots).toBeGreaterThanOrEqual(9); expect(r.shots2).toBe(r.shots * 2); expect(r.first.length).toBeGreaterThan(0); expect(r.after).toEqual(r.me); expect(r.ate).toBe(1); expect(r.cd).toBeGreaterThan(3);
});

test('51마리 모두: 하드로 14초씩 싸워도 멈춤·에러 없음, 필살기 여덟 가지도', async ({ page }) => {
  test.setTimeout(150000); const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE);
  const ks = await page.evaluate(() => { window.requestAnimationFrame = () => 0; for (const n of ['toast', 'sfx', 'playBgm', 'saveGame']) window[n] = () => { }; playerDie = () => { G.P.hp = G.st.hp; }; G.pd = loadGame(); G.pd.ch10.seen = {}; return hardRows().map(r => r.k); });
  for (const k of ks) { const o = await page.evaluate(k => { const D = hardDef(k); loadGame = () => G.pd; startBoss(D); let hit = 0, at = 0; const pats = HARD_ULT[D.hard].pats; for (let i = 0; i < 14 * 60; i++) { const h = G.P.hp; if (G.state !== 'play') return [k, 'state ' + G.state, i]; update(1 / 60); if (G.P.hp < h) hit++; if (G.P.hp < G.st.hp * 0.5) G.P.hp = G.st.hp; if (i % 180 === 90 && !G.dboss.ult.cur) dbultStart(pats[at++ % pats.length]); if (i % 60 === 0) renderGame(); } return [k, G.boss && !G.boss.dead && isFinite(G.boss.x) && isFinite(G.boss.hp) && G.boss.hp > 0 ? 'ok' : 'bad', hit > 0 ? 1 : 0]; }, k); expect(o, k).toEqual([k, 'ok', 1]); }
  expect(errs).toEqual([]);
});

test('절반에서 바뀌는 보정 대마왕: 하드에선 진짜 체력 절반에 이야기 없이 보정 희수로', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE);
  const r = await page.evaluate(() => { window.requestAnimationFrame = () => 0; G.pd = loadGame(); G.pd.ch10.seen = {}; startBoss(hardDef('mirrorking')); G.boss.spawnT = 0; const out = []; const run = s => { for (let i = 0; i < s * 60; i++) { G.P.hp = G.st.hp; if (G.state === 'play') update(1 / 60); } }; run(2); out.push(!!G.boss.form10); G.boss.hp = G.boss.maxHp * 0.6; run(1); out.push(!!G.boss.form10); G.boss.hp = G.boss.maxHp * 0.49; run(0.5); out.push(!!G.boss.form10, G.state); return out; });
  expect(r).toEqual([false, false, true, 'play']);
});
