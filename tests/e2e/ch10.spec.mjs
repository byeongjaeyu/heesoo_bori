import { test, expect, URL_MAIN, withSave } from './fixtures.mjs';

const C = z => ({ zone: z, cleared: 1, intro: 1 });
const SK = { fist: 5, smash: 3, nag: 3, flash: 3, menhera: 2, feed: 1 };
const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, chap: 10, skills: SK, ch2: C(4), ch3: C(8), ch4: C(12), ch5: Object.assign(C(16), { sword: 1 }), ch6: C(20), ch7: C(25), ch8: C(29), ch9: C(33) };
/** 보스 하나를 세워 두고 원하는 기술부터 (update 는 손으로) */
const setup = page => page.evaluate(() => { window.__upd = update; window.update = () => { }; window.__boss = (z, type) => { G.zone = z; G.enemies = []; G.fx = []; G.projs = []; G.ult = null; const e = spawnEnemy(type, G.world.W / 2, 240); e.spawnT = 0; G.boss = e; G.bossSpawned = true; G.spawnT = 999; G.P.x = G.world.W / 2; G.P.y = 360; G.P.hp = G.st.hp; G.P.inv = 0; G.P.shield = 0; e.st = 'roam'; e.stT = 0; e.cyc = -1; return e; }; window.__run = (s, f) => { for (let i = 0; i < s * 60; i++) { if (f && f(i) === false) return; __upd(1 / 60); } }; });

test('10장: 드롭다운에 10장 → 프롤로그 → 낚싯대만 따라다님 · 사진 장수 → 스테이지 이야기 → 보스 넷의 패턴', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, SAVE);
  await expect(page.locator('#tChSel')).toContainText('10장');
  await page.click('#tCont');
  await page.waitForFunction(() => G.state === 'cut');
  await page.waitForTimeout(1200); await page.screenshot({ path: 'test-results/shots/ch10-prologue.png' });
  await page.click('#skip');
  await page.waitForFunction(() => G.state === 'play' && G.zone === 37);
  expect(await page.evaluate(() => [!!G.bori, G.world.theme, G.fx.filter(f => f.k === 'rod10').length, photoN10()])).toEqual([true, 'plaza10', 1, 0]);
  await expect(page.locator('#questT')).toContainText('사진 0장');
  await page.waitForTimeout(700); await page.screenshot({ path: 'test-results/shots/ch10-plaza10.png' });
  for (const [z, th, n] of [[38, 'pastel10', 27], [39, 'grass10', 55], [40, 'cobble10', 81]]) {
    await page.evaluate(z => startZone(z), z);
    await page.waitForFunction(() => G.state === 'cut'); await page.click('#skip');
    await page.waitForFunction(z => G.state === 'play' && G.zone === z, z);
    expect(await page.evaluate(() => [G.world.theme, G.pd.ch10.seen[G.zone], photoN10()])).toEqual([th, 1, n]);
    await page.waitForTimeout(500); await page.screenshot({ path: `test-results/shots/ch10-${th}.png` });
  }
  expect(await page.evaluate(() => [isChLast(40), isChLast(39)])).toEqual([true, false]);
  await setup(page);
  // 보스 넷: 기술이 여러 가지로 돌고 자리·숫자가 안 깨짐
  const ok = await page.evaluate(() => { const r = []; for (const [z, b] of [[37, 'stickking'], [38, 'thumbking'], [39, 'backking'], [40, 'mirrorking']]) { const e = __boss(z, b), seen = new Set(); e.hp = e.maxHp * (z === 40 ? 0.9 : 0.4); const h = e.hp; __run(50, i => { G.P.inv = 9; G.P.hp = G.st.hp; G.auto = false; G.enemies = G.enemies.filter(q => q === e); e.stun = 0; e.hp = h; seen.add(e.st); if (i % 50 === 0) renderGame(); }); r.push([G.state, seen.size >= 5, isFinite(e.x) && isFinite(e.y)]); } return r; });
  expect(ok).toEqual(Array(4).fill(['play', true, true]));
  expect(errs).toEqual([]);
});

test('10장: 하나 둘 셋(멈추면 찰칵·움직이면 흔들림·밖이면 사진 밖) · 엄지가 가린 쪽 반대로 피하기 · 역광은 그늘 속이 안전', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch10: { zone: 37, cleared: 0, intro: 1, seen: { 38: 1, 39: 1, 40: 1 } } }));
  await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 37); await setup(page);
  const cheese = await page.evaluate(() => { const run = how => { const e = __boss(37, 'stickking'); G.snap10 = 0; e.st = 'cheese'; cheese10(e, 2); const f = G.fx.find(q => q.k === 'cheese10'), go = !!f.goto; let hit = 0; const real = hurtPlayer; window.hurtPlayer = (...a) => { hit = a[0] / e.atk; }; __run(2.05, () => { G.enemies = [e]; if (how !== 'out') { G.P.x = f.x; G.P.y = f.y; } else { G.P.x = f.x + 90; G.P.y = f.y; } INP.k.r = how === 'move'; }); INP.k.r = false; window.hurtPlayer = real; return [go, G.snap10, e.stun > 1, Math.round(hit * 10) / 10]; }; return [run('still'), run('move'), run('out')]; });
  expect(cheese).toEqual([[true, 1, true, 0], [true, 0, false, 1.1], [true, 0, false, 1.6]]);
  // 엄지: 가린 쪽으로는 눌리고 반대쪽으로 걸으면 안 맞음
  const thumb = await page.evaluate(() => { const run = away => { const e = __boss(38, 'thumbking'); e.cyc = -1; let n = 0; const real = hurtPlayer; window.hurtPlayer = () => { n++; }; __run(4.5, () => { e.x = G.world.W / 2; e.y = 90; G.enemies = [e]; if (e.side) G.P.x += (away ? -1 : 0.2) * e.side * 1.5; G.P.x = Math.max(24, Math.min(G.world.W - 24, G.P.x)); }); window.hurtPlayer = real; return [G.fx.some(f => f.k === 'thumbv'), n]; }; return [run(true), run(false)]; });
  expect(thumb[0][0]).toBe(true); expect(thumb[1][1]).toBeGreaterThan(thumb[0][1]);
  // 역광: 그늘 속이면 0번, 밖이면 맞음
  const sun = await page.evaluate(() => { const run = safe => { const e = __boss(39, 'backking'); e.cyc = -1; let n = 0; const real = hurtPlayer; window.hurtPlayer = () => { n++; }; __run(6, () => { G.enemies = [e]; const f = G.fx.find(q => q.k === 'sun10'); if (f && safe) { G.P.x = f.shades[0].x; G.P.y = f.shades[0].y; } }); window.hurtPlayer = real; return n; }; return [run(true), run(false)]; });
  expect(sun[0]).toBe(0); expect(sun[1]).toBeGreaterThan(0);
});

test('10장 마지막 보스: 망한 사진을 주우면 1~9장 보스가 도와줌 · 절반부터 보정 희수(내 직업 기술 이름) · 보리가 짖음 · 다시 하면 1단계부터 · 깨면 「10장 끝!」', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'career', ch10: { zone: 40, cleared: 0, intro: 1, seen: { 38: 1, 39: 1, 40: 1, fake: 1 } } }));
  await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 40); await setup(page);
  const help = await page.evaluate(() => { const r = []; for (let n = 0; n < 9; n++) { const e = __boss(40, 'mirrorking'); e.hp = e.maxHp; help10(e, n); __run(0.7, () => { G.P.inv = 9; }); r.push(e.stun > 0.5 && (n === 4 || e.hp < e.maxHp)); renderGame(); } return r; });
  expect(help).toEqual(Array(9).fill(true));
  const pick = await page.evaluate(() => { const e = __boss(40, 'mirrorking'); e.st = 'idle'; e.stT = 0; let f = null, auto = false; __run(9, () => { G.P.inv = 9; G.enemies = [e]; f = f || G.fx.find(q => q.k === 'fail10'); if (f) { auto = !!f.pick; if (f.t > 0.5) { G.P.x = f.x; G.P.y = f.y; } } }); return [!!f, auto, !!(f && f.got)]; });
  expect(pick).toEqual([true, true, true]);
  const fake = await page.evaluate(() => { const e = __boss(40, 'mirrorking'); e.base10 = null; e.hp = e.maxHp * 0.45; const words = new Set(), kinds = new Set(); let bark = false; __run(24, i => { G.P.inv = 9; G.P.hp = G.st.hp; e.stun = 0; G.enemies = [e]; for (const f of G.fx) { if (f.k === 'word') words.add(f.txt); if (f.k === 'sat10') bark = true; } for (const p of G.projs) if (p.enemy) kinds.add(p.k); if (i % 40 === 0) renderGame(); }); const nm = e.m.name; updateHUD(); const names = ['smash', 'nag', 'flash', 'menhera'].map(k => jobForm(G.pd, k).name); return { nm, hud: document.querySelector('#bossName').textContent, bark, names: names.every(n => words.has(n)), card: kinds.has('card') }; });
  expect(fake).toEqual({ nm: '보정 희수', hud: '보정 희수', bark: true, names: true, card: true });
  await page.evaluate(() => { __run(0.3); renderGame(); }); await page.screenshot({ path: 'test-results/shots/ch10-fake.png' });
  // 쓰러졌다 다시 하면 거울부터
  expect(await page.evaluate(() => { const e = G.boss; e.st = 'idle'; e.hp = e.maxHp; __run(0.1); return [e.m.name, !!e.form10]; })).toEqual(['보정 대마왕', false]);
  // 깨면 다른 장처럼 「10장 끝!」 (12/24 사용자: 마무리 느낌은 빼기 — 앨범·로비 액자·대단원 없음)
  await page.evaluate(() => { window.update = __upd; chFinish(10); });
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 }); await page.waitForTimeout(700); await page.click('#skip');
  await expect(page.locator('#endScr h1')).toHaveText('10장 끝!', { timeout: 5000 }); await expect(page.locator('#endScr h2')).toContainText('이번엔 셋이서'); await expect(page.locator('#endStats')).toContainText('11장 「모자 열 개」에서 계속');
  expect(await page.evaluate(() => { toast('알림 하나'); const h = document.querySelector('#endScr h1').getBoundingClientRect(); return [...document.querySelectorAll('#toasts .toast')].every(t => t.getBoundingClientRect().top > h.bottom); })).toBe(true); // 업적 알림이 제목을 안 가림 await expect(page.locator('#eDg')).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/ch10-end.png' });
  await page.click('#eTitle'); await expect(page.locator('#title')).toBeVisible(); await page.waitForTimeout(500); await page.screenshot({ path: 'test-results/shots/ch10-lobby.png' });
  expect(await page.evaluate(() => G.pd.ch10.cleared)).toBe(1);
  expect(errs).toEqual([]);
});

test('보정 희수: 한 방에 크게 깎아도 절반에서 멈추고 → 왜 나왔는지 이야기(한 번만) → 돌아와서 2단계 · 다음부턴 짧은 말풍선 · 다시보기에도', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { ch10: { zone: 40, cleared: 0, intro: 1, seen: { 38: 1, 39: 1, 40: 1 } } }));
  await page.click('#tCont'); await page.waitForFunction(() => G.state === 'play' && G.zone === 40);
  await page.evaluate(() => { G.enemies = []; const e = spawnEnemy('mirrorking', G.world.W / 2, 240); e.spawnT = 0; e.st = 'idle'; G.boss = e; G.bossSpawned = true; G.P.x = G.world.W / 2; G.P.y = 360; });
  await page.waitForFunction(() => G.boss.hpMin > 0);
  expect(await page.evaluate(() => { dealDamage(G.boss, G.boss.maxHp * 9, { trueDmg: 1, noCrit: 1 }); return [!!G.boss.dead, G.boss.hp / G.boss.maxHp]; })).toEqual([false, 0.5]);
  await page.waitForFunction(() => G.state === 'cut'); expect(await page.evaluate(() => [CUT.scene, G.pd.ch10.seen.fake, document.querySelector('#hud').hidden])).toEqual(['a10euro', 1, true]);
  const said = []; for (let i = 0; i < 60 && await page.evaluate(() => G.state === 'cut'); i++) { const t = await page.evaluate(() => { const c = DLG.cur; if (c) { DLG.shown = c.text.length; dlgTap(); } return c && [c.who, c.text]; }); if (t) said.push(t); await page.waitForTimeout(60); if (said.length === 7) await page.screenshot({ path: 'test-results/shots/ch10-fake-story.png' }); }
  expect(said.map(t => t[0])).toEqual(['sys', 'mirr', 'mirr', 'sys', 'phone10', 'hee', 'fakeh', 'fakeh', 'sys', 'fakeh', 'bori', 'hee', 'hee']); expect(said.map(t => t[1]).join(' ')).toContain('제일 크게 나온 것을 꺼냈어요');
  await page.waitForFunction(() => G.state === 'play'); await expect(page.locator('#hud')).toBeVisible(); await expect(page.locator('#banner')).toContainText('보정 희수');
  await page.waitForTimeout(700); await page.screenshot({ path: 'test-results/shots/ch10-fake-field.png' });
  expect(await page.evaluate(() => { const e = G.boss; return [e.m.name, !!e.dead, e.hp >= e.maxHp * 0.4, G.world.decor.includes(e.mir10), SND.songName]; })).toEqual(['보정 희수', false, true, true, 'boss']);
  // 쓰러졌다 다시: 거울부터, 이번엔 이야기 없이 바로
  await page.evaluate(() => { G.boss.st = 'idle'; G.boss.hp = G.boss.maxHp; }); await page.waitForFunction(() => !G.boss.form10 && G.boss.hpMin > 0 && !G.boss.mir10);
  await page.evaluate(() => { G.P.inv = 99; G.boss.hp = G.boss.maxHp * 0.4; }); await page.waitForFunction(() => G.boss.form10); expect(await page.evaluate(() => [G.state, G.boss.talk10])).toEqual(['play', 1]);
  // 잡으면 거울이 깨짐
  await page.evaluate(() => { G.boss.talk10 = 0; dealDamage(G.boss, 1e12, { trueDmg: 1, noCrit: 1 }); }); await page.waitForFunction(() => !G.boss || (G.boss.dead && !G.boss.mir10));
  expect(await page.evaluate(() => replayHtml(G.pd))).toContain('거울 속의 희수');
  expect(errs).toEqual([]);
});
