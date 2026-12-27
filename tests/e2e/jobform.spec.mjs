import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

const CLR = z => ({ zone: z, cleared: 1, intro: 1 });
const SAVE = { lv: 50, gold: 500000, cleared: 3, boriJoined: true, skills: { smash: 5, nag: 5, flash: 5, menhera: 4, fist: 5, bark: 5, zoomies: 3 } };
const EVO = Object.assign({}, SAVE, { ch2: CLR(4), ch3: CLR(8), ch4: CLR(12), ch5: Object.assign(CLR(16), { sword: 1 }) });
const JOBS = ['dev', 'career', 'cheer', 'bride', 'fish', 'mind'];
/** 게임 시간을 손으로 밀 수 있게 (화면 루프는 그대로, update 만 멈춤) */
const hold = page => page.evaluate(() => {
  window.__upd = update; window.update = () => { };
  window.__step = s => { for (let i = 0; i < Math.round(s * 60); i++) __upd(1 / 60); };
  window.__prep = (n, job) => {
    if (job !== undefined) G.pd.job = job; G.enemies = []; G.projs = []; G.fx = []; G.ult = null; G.hitstop = 0; G.spawnT = 1e9; G.auto = false;
    const P = G.P; P.cds = {}; P.buffs = {}; calcStats(); P.x = G.world.W / 2; P.y = G.world.H / 2; P.kbx = P.kby = 0; P.hp = G.st.hp; P.mp = G.st.mp; P.inv = 99; P.castT = 0; P.fx = 1; P.fy = 0; if (G.bori) G.bori.barkCd = G.bori.zoomCd = 99;
    for (let i = 0; i < n; i++) { const a = -0.4 + i * 0.4, e = spawnEnemy(ZONES[G.zone].mons[0][0], P.x + Math.cos(a) * 32, P.y + Math.sin(a) * 32); e.spawnT = 0; e.hp = e.maxHp = 1e9; e.atk = 0; } };
});

test('직업 기술 (12/22): 6개 직업 × 4개 버튼 — 이름·아이콘이 바뀌고 전부 피해가 들어감 · 직업 없음·광장은 공용 스킬', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_MAIN, SAVE); await enterZone(page, 1); await hold(page);
  const names = new Set();
  for (const job of JOBS) {
    const r = await page.evaluate(job => {
      const out = {};
      for (const id of ['smash', 'nag', 'flash', 'menhera']) {
        __prep(3, job); const h0 = G.enemies.reduce((s, e) => s + e.hp, 0), mp0 = G.P.mp; trySkill(id); const mp = mp0 - G.P.mp, cd = G.P.cds[id];
        const u = G.ult && G.ult.job; __step(id === 'menhera' ? 2.8 : 1.6);
        out[id] = { dmg: h0 - G.enemies.reduce((s, e) => s + e.hp, 0) > 0, mp: mp > 0, cd: cd > 0, u, nm: JOB_FORM[job][id].name };
      } return out;
    }, job);
    for (const id of ['smash', 'nag', 'flash', 'menhera']) { expect(r[id], job + ' ' + id).toMatchObject({ dmg: true, mp: true, cd: true }); names.add(r[id].nm); }
    expect(r.menhera.u).toBe(job);
    const lab = await page.evaluate(() => { setHudImages(); updateHUD(); return ['bS1', 'bS2', 'bS3', 'bULT'].map(id => { const b = document.querySelector('#' + id); return [b.classList.contains('jf'), b.querySelector('small').textContent]; }); });
    expect(lab.every(x => x && x[0])).toBe(true); expect(lab.map(x => x[1])).toEqual(await page.evaluate(job => ['smash', 'nag', 'flash', 'menhera'].map(id => JOB_FORM[job][id].short), job));
  }
  expect(names.size).toBe(24);
  // 직업 없음·광장 = 공용, PvP = 직업 기술 (12/22 PvP 다시 만들기)
  expect(await page.evaluate(() => { __prep(3, null); trySkill('menhera'); const a = G.ult && G.ult.job; G.pd.job = 'dev'; const b = !!jobForm(G.pd, 'nag'), pv = G.pvp; G.pvp = { opp: {} }; const c = !!jobForm(G.pd, 'nag'); G.pvp = pv; const pz = G.plaza; G.plaza = {}; const d = jobForm(G.pd, 'nag'); G.plaza = pz; return [a || null, b, c, d]; })).toEqual([null, true, true, null]);
  expect(errs).toEqual([]);
});

test('직업 기술 성격: 유도탄 · 처형+쿨 초기화 · 4연타+보리 · 회복+보호막 · 끌어모으기+손맛', async ({ page }) => {
  await withSave(page, URL_MAIN, EVO); await enterZone(page, 1); await hold(page);
  // 개발자: 뒤에 있는 적도 에러 로그가 쫓아감 · 블루스크린 기절이 더 김
  const dev = await page.evaluate(() => { __prep(0, 'dev'); const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 60, G.P.y + 55); e.spawnT = 0; e.hp = e.maxHp = 1e9; const f = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 40, G.P.y); f.spawnT = 0; f.hp = f.maxHp = 1e9; e.atk = f.atk = 0; trySkill('nag'); __step(1.5); return [e.hp < 1e9, f.hp < 1e9]; });
  expect(dev).toEqual([true, true]);
  // 커리어우먼 (12/23 다시 만듦): 커피는 100px 밖에서도 맞고 바닥에 남아 계속 뜨거움 · 메일은 옆 적에게 튕김 · 퇴근은 적 반대쪽으로 · 급행열차 = HP 30% 아래 처형 + 쿨타임 0 (정예·보스는 처형 안 됨)
  const car = await page.evaluate(() => {
    __prep(0, 'career'); const mk = (dx, o) => { const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + dx, G.P.y); e.spawnT = 0; e.elite = false; e.maxHp = 1e9; e.hp = 1e9; e.atk = 0; return Object.assign(e, o || {}); }; // 가끔 정예로 태어나서(처형 제외) 끔
    const far = mk(105); trySkill('smash'); __step(0.5); const cup = far.hp < 1e9, h1 = far.hp; far.x = G.fx.find(f => f.k === 'jcoffee').x; far.y = G.fx.find(f => f.k === 'jcoffee').y; __step(1); const spill = far.hp < h1 && !G.fx.some(f => f.k === 'jstamp');
    __prep(0); const near = mk(60), side = mk(190); trySkill('nag'); __step(1.6); const mail = near.hp < 1e9 && side.hp < 1e9; // 150 밖이라 처음엔 못 닿고, 튕겨서만 닿음
    __prep(0); const one = mk(60); let hits = 0, last = one.hp; trySkill('nag'); for (let i = 0; i < 150; i++) { __step(1 / 60); if (one.hp < last) hits++; last = one.hp; } const loop = hits >= 9; // 혼자여도 되돌아와서 또 맞음
    __prep(0); mk(30); const x0 = G.P.x; trySkill('flash'); __step(0.4); const back = x0 - G.P.x, spd = !!G.P.buffs.clockout;
    __prep(0); const weak = mk(40, { hp: 2e8 }), el = mk(-40, { hp: 2e8, elite: true }), full = mk(60); G.P.cds = { smash: 5, nag: 5, flash: 5 }; trySkill('menhera'); __step(1.05);
    return { cup, spill, mail, loop, back: back > 25, spd, weak: !!weak.dead, el: !!el.dead, full: !!full.dead, cds: ['smash', 'nag', 'flash'].map(k => G.P.cds[k] || 0), ult: G.P.cds.menhera > 0 };
  });
  expect(car).toEqual({ cup: true, spill: true, mail: true, loop: true, back: true, spd: true, weak: true, el: false, full: false, cds: [0, 0, 0], ult: true });
  // 응원단장: 만루홈런 = 4번 + 공격 버프 + 보리 쿨 0
  const ch = await page.evaluate(() => { __prep(1, 'cheer'); const e = G.enemies[0]; let n = 0, last = e.hp; trySkill('menhera'); for (let i = 0; i < 150; i++) { __step(1 / 60); if (last - e.hp > last * 1e-9 && e.hp < last - G.st.atk * 1.2) n++; last = e.hp; } return [n, !!G.P.buffs.slam, G.ult ? G.ult.blasts.length : 4]; });
  expect(ch[0]).toBeGreaterThanOrEqual(4); expect(ch.slice(1)).toEqual([true, 4]);
  // 새신부: 부케 폭풍 회복 60%(진화)·보호막, 웨딩 벨 보호막, 반지 펀치 회복
  const br = await page.evaluate(() => {
    __prep(2, 'bride'); G.P.hp = Math.round(G.st.hp * 0.2); G.P.shield = 0; G.P.vowT = 0; trySkill('menhera'); __step(1.05); const h = G.P.hp / G.st.hp, s = G.P.shield > 0;
    __prep(2); G.P.shield = 0; G.P.vowT = 5; trySkill('flash'); const bell = G.P.shield > 0;
    __prep(2); G.P.hp = Math.round(G.st.hp * 0.5); trySkill('smash'); return [h >= 0.79 && h < 0.9, s, bell, G.P.hp > G.st.hp * 0.53];
  });
  expect(br).toEqual([true, true, true, true]);
  // 낚시왕: 투망이 끌어모으고, 해일 폭풍은 먼 적까지 모은 뒤 손맛 100
  const fi = await page.evaluate(() => {
    __prep(0, 'fish'); const mk = dx => { const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + dx, G.P.y); e.spawnT = 0; e.hp = e.maxHp = 1e9; e.atk = 0; return e; }, d = e => Math.hypot(e.x - G.P.x, e.y - G.P.y);
    const a = mk(80); trySkill('flash'); __step(0.6); const net = d(a);
    __prep(0); G.P.taste = 0; const b = mk(140), c = mk(-120); trySkill('menhera'); __step(0.94); const g = Math.max(d(b), d(c)); __step(0.1); return [net < 60, g < 70, G.P.taste >= 100 || G.P.taste === 0, b.hp < 1e9];
  });
  expect(fi).toEqual([true, true, true, true]);
});

test('멘헤라 (12/23 「파장 · 기절에 최적화」): 보스가 더 오래 멈춤(계속은 아님) · 정적이 탄을 지움 · 감정 전염 · 여운', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_MAIN, EVO); await enterZone(page, 1); await hold(page);
  const r = await page.evaluate(() => {
    const mk = (dx, o) => { const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + dx, G.P.y); e.spawnT = 0; e.elite = false; e.maxHp = e.hp = 1e9; e.atk = 0; return Object.assign(e, o || {}); }, R = {};
    // 같은 기절을 보스에게: 다른 직업 35% → 멘헤라는 2배 넘게, 잇달아 걸면 짧아짐
    __prep(0, 'dev'); let b = mk(40, { boss: true }); dealDamage(b, 1, { stun: 2 }); const s0 = b.stun; __prep(0, 'mind'); b = mk(40, { boss: true }); dealDamage(b, 1, { stun: 2 }); const s1 = b.stun; b.stun = 0; dealDamage(b, 1, { stun: 2 }); R.boss = [s1 > s0 * 2, b.stun < s1 && b.stun > 0];
    // 심쿵: 앞줄은 다 맞고 뒤는 안 맞음 · 전부 멈춤
    __prep(0); const f1 = mk(40), f2 = mk(100), bk = mk(-70); trySkill('smash'); __step(0.35); R.beat = [f1.stun > 0, f2.stun > 0, bk.hp === 1e9];
    // 정적: 들어온 적 탄이 사라짐, 깨질 때 기절
    __prep(0); const h = mk(50); trySkill('flash'); __step(0.3); G.projs.push({ k: 'feather', x: G.P.x + 30, y: G.P.y, vx: 0, vy: 0, r: 3, dmg: 1, life: 5, enemy: true, rot: 0 }); __step(0.1); R.hush = [G.projs.filter(p => p.enemy).length === 0]; h.stun = 0; __step(JF.mind.hushT[1]); R.hush.push(h.stun > 0);
    // 전염: 하나만 때려도 나머지가 같이 아프고 같이 멈춤
    __prep(0); const a = mk(30), c = mk(110), d = mk(-110); tryJob(); G.time += 1; const c0 = c.hp; dealDamage(a, 1e6, { stun: 2, noCrit: true, trueDmg: true }); R.link = [c.hp < c0, d.hp < 1e9, c.stun > 0];
    // 여운: 기절이 풀리는 순간 한 번 더
    __prep(0); const e = mk(60); dealDamage(e, 1, { stun: 0.3, noCrit: true }); __step(0.2); const e0 = e.hp; __step(0.5); R.after = [e.hp < e0];
    return R;
  });
  expect(r).toEqual({ boss: [true, true], beat: [true, true, true], hush: [true, true], link: [true, true, true], after: [true] }); expect(errs).toEqual([]);
});

test('직업 기술 화면: 스킬 탭 카드·직업 줄, 전직 탭 「바뀌는 스킬」 4개 × 6 · 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, { job: 'bride' })); await enterZone(page, 1);
  await page.evaluate(() => openMenu('skill'));
  await expect(page.locator('.jfbar')).toBeVisible(); await expect(page.locator('.card.jfc')).toHaveCount(4);
  await expect(page.locator('.card.jfc').first()).toContainText('반지 펀치'); await expect(page.locator('#menu')).toContainText('부케 폭풍'); await expect(page.locator('#mbody')).not.toContainText('멘헤라');
  const m = await page.evaluate(() => { const b = document.querySelector('.jfbar').getBoundingClientRect(), c = document.querySelector('.card.jfc').getBoundingClientRect(), w = document.documentElement; return { l: b.left, r: innerWidth - b.right, gap: c.top - b.bottom, over: w.scrollWidth <= innerWidth }; });
  expect(m.l).toBeGreaterThanOrEqual(10); expect(m.r).toBeGreaterThanOrEqual(10); expect(m.gap).toBeGreaterThanOrEqual(6); expect(m.over).toBe(true);
  await page.evaluate(() => document.querySelector('.jfbar').scrollIntoView()); await page.screenshot({ path: 'test-results/jobform-skill.png' });
  await page.evaluate(() => { setMTab('job'); renderMenu(); });
  await expect(page.locator('.jfs')).toHaveCount(6); await expect(page.locator('.jfi')).toHaveCount(24);
  await expect(page.locator('.jobc.on .jfs')).toContainText('청첩장 돌리기');
  expect(await page.evaluate(() => [...document.querySelectorAll('.jfi')].every(e => e.scrollWidth <= e.clientWidth + 1))).toBe(true);
  await page.locator('.jobc.on').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'test-results/jobform-job.png' });
});

test('쿨타임·필살기 (12/27): 직업 스킬은 공용보다 천천히 돌고, 필살기는 보스에게만 치명타 — 전체 회신 한 번보다 셈', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE); await enterZone(page, 1); await hold(page);
  const r = await page.evaluate(() => {
    const out = {}; const mk = o => { const e = spawnEnemy(ZONES[G.zone].mons[0][0], G.P.x + 40, G.P.y); e.spawnT = 0; e.hp = e.maxHp = 1e11; e.atk = 0; e.def = 0; e.spd = 0; return Object.assign(e, o || {}); };
    for (const job of Object.keys(JOBS)) {
      const hit = (id, o, c, t) => { __prep(0, job); G.st.crit = c; G.st.critMul = 3; if (G.bori) G.bori.hidden = true; G.P.atkCd = 99; const e = mk(o); trySkill(id); G.st.crit = c; __step(t); return 1e11 - e.hp; };
      out[job] = { boss: hit('menhera', { boss: true }, 1, 1.05) / hit('menhera', { boss: true }, 0, 1.05), mob: hit('menhera', {}, 1, 1.05) / hit('menhera', {}, 0, 1.05), top: hit('menhera', { boss: true }, 1, 3.2) / hit('nag', { boss: true }, 1, 3.2) };
    }
    __prep(0, 'career'); trySkill('nag'); out.cd = [G.P.cds.nag, SKILLS.nag.cd() * G.st.cdMul]; return out; });
  for (const j of JOBS) { expect(r[j].boss, j).toBeGreaterThan(2.2); expect(r[j].mob, j).toBeLessThan(1.3); expect(r[j].top, j).toBeGreaterThan(1.2); }
  expect(r.cd[0]).toBeGreaterThan(r.cd[1] * 1.5); expect(errs).toEqual([]);
});
