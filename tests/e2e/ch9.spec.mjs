import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

const C = z => ({ zone: z, cleared: 1, intro: 1 });
const SK = { fist: 5, smash: 3, nag: 3, flash: 3, menhera: 2, feed: 1 };
const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, chap: 9, skills: SK, ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25), ch8: C(29) };

test('9장 보리의 비밀 외출: 드롭다운에 9장 → 프롤로그 → 앞의 세 곳엔 보리 없음 → 스테이지 이야기 → 보스 넷의 패턴 · 분리수거 맞히기 · 넥카라 시야', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, SAVE);
  await expect(page.locator('#tChSel')).toContainText('9장');
  await page.click('#tChSel'); await expect(page.locator('#tChList .tch')).toHaveCount(9); await page.mouse.click(10, 10);
  await page.click('#tCont');
  await page.waitForFunction(() => G.state === 'cut');
  await page.waitForTimeout(1500); await page.screenshot({ path: 'test-results/shots/ch9-prologue.png' });
  await page.click('#skip');
  await page.waitForFunction(() => G.state === 'play' && G.zone === 33);
  expect(await page.evaluate(() => [!!G.bori, boriNow(), G.world.theme, G.world.snow, G.pd.ch9.intro])).toEqual([false, false, 'snow9', 1, 1]);
  await expect(page.locator('#boriHud')).toBeHidden();
  await page.waitForTimeout(800); await page.screenshot({ path: 'test-results/shots/ch9-snow9.png' });
  for (const [z, th] of [[34, 'groom9'], [35, 'vet9']]) {
    await page.evaluate(z => startZone(z), z);
    await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip');
    await page.waitForFunction(z => G.state === 'play' && G.zone === z, z);
    expect(await page.evaluate(() => [G.world.theme, G.pd.ch9.seen[G.zone], !!G.bori])).toEqual([th, 1, false]);
    await page.waitForTimeout(600); await page.screenshot({ path: `test-results/shots/ch9-${th}.png` });
  }
  expect(await page.evaluate(() => [isChLast(36), isChLast(35)])).toEqual([true, false]);
  // 보스 넷 모두 소환되고 패턴이 돎
  const ok = await page.evaluate(() => { window.__upd = update; window.update = () => { }; const r = []; for (const b of ['recyking', 'dryking', 'coneking', 'moleking']) { G.enemies = []; G.fx = []; const e = spawnEnemy(b, G.P.x, G.P.y - 80); e.spawnT = 0; e.hp = e.maxHp * 0.4; const seen = new Set(); for (let i = 0; i < 1800; i++) { G.P.inv = 99; G.P.hp = G.st.hp; updateEnemy(e, 1 / 30); if (e.stun > 0) e.stun = 0; seen.add(e.st); } r.push(seen.size >= 5 && isFinite(e.x) && isFinite(e.y)); } return r; });
  expect(ok).toEqual([true, true, true, true]);
  // 분리수거: 맞는 통이면 피해 없이 대마왕이 멈칫, 틀리면 맞음
  const sort = await page.evaluate(() => { const run = good => { G.enemies = []; G.fx = []; G.projs = []; const e = spawnEnemy('recyking', G.world.W / 2, 250); e.spawnT = 0; e.st = 'roam'; e.stT = 0; e.cyc = 5; G.P.x = G.world.W / 2; G.P.y = 400; G.P.hp = G.st.hp; updateEnemy(e, 1 / 60); const st = e.st, z = e.bins.find(b => (b.k === e.want) === good), go = !!G.fx.find(f => f.goto); for (let i = 0; i < 200 && e.st === 'sort'; i++) { G.P.x = z.x; G.P.y = z.y; G.P.inv = 0; updateEnemy(e, 1 / 60); } return [st, go, G.P.hp < G.st.hp, e.stun > 0]; }; return [run(true), run(false)]; });
  expect(sort).toEqual([['sort', true, false, true], ['sort', true, true, false]]);
  // 넥카라: 맞으면 5초 동안 앞만 보임, 저절로 풀림
  const cone = await page.evaluate(() => { G.enemies = []; G.fx = []; G.projs = []; const e = spawnEnemy('coneking', G.world.W / 2, 250); e.spawnT = 0; e.st = 'roam'; e.stT = 0; e.cyc = 5; G.P.x = G.world.W / 2; G.P.y = 400; for (let i = 0; i < 80 && !(G.P.cone9 > 0); i++) { G.P.inv = 0; G.P.hp = G.st.hp; updateEnemy(e, 1 / 60); } const on = G.P.cone9 > 0; renderGame(); G.enemies = []; for (let i = 0; i < 320; i++) updatePlayer(1 / 60); return [on, G.P.cone9 > 0]; });
  expect(cone).toEqual([true, false]);
  expect(errs).toEqual([]);
});

test('9장 마지막: 보리를 직접 움직임 — 물기 · 우다다 · 짖기 · 배 보이기 · 거대 보리 · 낯선 사람 경계 · 강아지엔 얼어붙고 희수가 안아 줌 · 두더지 땅속 · 랭킹엔 안 들어감', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch9: { zone: 36, cleared: 0, intro: 1, seen: { 34: 1, 35: 1 } } }));
  await page.click('#tCont');
  await page.waitForFunction(() => G.state === 'cut' && G.zone === 36); await page.click('#skip');
  await page.waitForFunction(() => G.state === 'play' && G.zone === 36);
  await expect(page.locator('#banner')).toContainText('이번엔 보리가 앞장서요');
  expect(await page.evaluate(() => [boriNow(), !!G.heeF, !!G.bori, G.st.weapon.style, G.world.theme])).toEqual([true, true, false, 'bite', 'hill9']);
  expect(await page.evaluate(() => ['bS1', 'bS2', 'bS3', 'bULT'].map(b => document.querySelector('#' + b + ' small').textContent))).toEqual(['우다다', '짖기', '배 보이기', '거대 보리']);
  await expect(page.locator('#bJob')).toBeHidden();
  await page.waitForTimeout(500); await page.screenshot({ path: 'test-results/shots/ch9-bori.png' });
  // 직접 물기 버튼
  await page.evaluate(() => { window.__upd = update; window.update = () => { }; window.__mob = (n, d) => { G.enemies = []; G.fx = []; G.projs = []; G.pas = null; G.pasT = 99; G.P.x = G.world.W / 2; G.P.y = 420; G.P.cds = {}; G.P.mp = G.st.mp; G.P.hp = G.st.hp; G.P.castT = 0; G.ult = null; G.heeF.cd = 99; return Array.from({ length: n }, (_, i) => { const a = i / n * 6.28, e = spawnEnemy('stump9', G.P.x + Math.cos(a) * d, G.P.y + Math.sin(a) * d * 0.7); e.spawnT = 0; e.elite = false; e.hp = e.maxHp = 1e9; return e; }); }; window.__run = s => { for (let i = 0; i < s * 60; i++) { G.P.inv = Math.max(G.P.inv, 0.1); __upd(1 / 60); } }; });
  const bite = await page.evaluate(() => { const [e] = __mob(1, 16); INP.atk = true; __run(0.6); INP.atk = false; return [e.hp < e.maxHp, G.fx.some(f => f.k === 'chomp') || G.P.atkCd > 0]; });
  expect(bite).toEqual([true, true]);
  // 기술 네 가지: 전부 여러 마리를 맞힘
  const sk = await page.evaluate(() => { const r = {}; for (const [id, d, t] of [['smash', 60, 1.6], ['nag', 45, 0.9], ['flash', 45, 0.4], ['menhera', 80, 3.2]]) { const L = __mob(5, d); G.P.hp = G.st.hp * 0.5; trySkill(id); if (id === 'menhera') r.ult = [!!G.ult.bori, G.ult.dur]; __run(t); r[id] = L.filter(e => e.hp < e.maxHp).length; if (id === 'flash') r.heal = G.P.hp > G.st.hp * 0.55; } r.end = !G.ult && !G.P.zoomB; return r; });
  expect(sk).toEqual({ smash: 5, nag: 5, flash: 5, heal: true, menhera: 5, ult: [true, 3], end: true });
  await page.evaluate(() => { __mob(6, 60); trySkill('menhera'); __run(1.2); renderGame(); drawUlt(); }); await page.screenshot({ path: 'test-results/shots/ch9-giant.png' }); await page.evaluate(() => __run(2));
  // 낯선 사람: 경계 모드(공격 버프 + 저절로 짖음), 사람은 달아남
  const man = await page.evaluate(() => { const [e] = __mob(1, 40); e.spd = 0; const a0 = G.st.atk; G.pas = { dog: false, folk: 'bizM', dir: 1, x: G.P.x - 60, y: G.P.y, t: 0, st: 'walk' }; __run(0.1); const st = G.pas.st, g = !!G.P.buffs.guard, up = G.st.atk > a0; __run(1); const barked = e.hp < e.maxHp; __run(6.5); return [st, g, up, barked, !!G.P.buffs.guard]; });
  expect(man).toEqual(['run', true, true, true, false]);
  // 강아지 산책: 얼어붙음(안 맞음) → 희수가 달려와 안아 줌(회복 + 보호막)
  const dog = await page.evaluate(() => { __mob(0, 0); G.P.hp = G.st.hp * 0.5; G.heeF.x = G.P.x + 90; G.heeF.y = G.P.y; G.pas = { dog: true, folk: 'momF', dir: 1, x: G.P.x - 60, y: G.P.y + 8, t: 0, st: 'walk' }; __upd(1 / 60); __upd(1 / 60); const s0 = G.P.scare > 0; INP.k.r = true; const x0 = G.P.x; for (let i = 0; i < 8; i++) __upd(1 / 60); const still = Math.abs(G.P.x - x0) < 1; INP.k.r = false; hurtPlayer(500, null); const safe = G.P.hp >= G.st.hp * 0.49; __run(1.2); return [s0, still, safe, G.P.scare > 0, G.P.shield9 > 0, G.P.hp > G.st.hp * 0.6]; });
  expect(dog).toEqual([true, true, true, false, true, true]);
  // 두더지 대왕: 땅속에선 피해가 거의 안 들어감
  const mole = await page.evaluate(() => { __mob(0, 0); const e = spawnEnemy('moleking', G.P.x, G.P.y - 120); e.spawnT = 0; e.hp = e.maxHp = 1e9; e.def = 0; const hit = u => { e.under = u; const h = e.hp; dealDamage(e, 100000, { noCrit: true }); return h - e.hp; }; const a = hit(0), b = hit(1); e.under = 0; return b / a; });
  expect(mole).toBeLessThan(0.45);
  // 랭킹 스냅샷·장비 비교엔 보리 능력치가 안 들어감, 자동사냥도 됨
  const snap = await page.evaluate(() => { const w = pvpSnap(); __mob(4, 50); G.auto = true; let moved = 0; const x0 = G.P.x, y0 = G.P.y; for (let i = 0; i < 240; i++) { __upd(1 / 60); moved = Math.max(moved, Math.hypot(G.P.x - x0, G.P.y - y0)); } const hurt = G.enemies.some(e => e.hp < e.maxHp); G.auto = false; return [JSON.stringify(w).includes('bite'), moved > 5, hurt, G.st.weapon.style]; });
  expect(snap).toEqual([false, true, true, 'bite']);
  // 다른 스테이지로 가면 원래 희수로
  await page.evaluate(() => { window.update = __upd; startZone(0); });
  expect(await page.evaluate(() => [boriNow(), !!G.heeF, !!G.bori, G.st.weapon.style !== 'bite'])).toEqual([false, false, true, true]);
  expect(errs).toEqual([]);
});
