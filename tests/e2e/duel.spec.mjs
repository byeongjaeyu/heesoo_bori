import { test, expect, withSave, MOCK_SB, URL_MAIN } from './fixtures.mjs';

// PvP 다시 만들기 (12/22 사용자 「pvp 정말 조잡한거같은데 밸런스라던가 구도라던가」 → 「다진행해」)
const SK = { fist: 5, smash: 5, nag: 5, flash: 5, menhera: 4, mukbang: 3, shop: 3 };
const SAVE = { lv: 50, aw: 40, job: 'dev', skills: Object.assign({ husband: 2 }, SK), cleared: 5, ch2: { zone: 4, cleared: 2, intro: true }, ch3: { zone: 8, cleared: 1, intro: true }, stats: { kills: 10, time: 0, ults: 0 } };

/** 내 희수 + 상대 셋을 가짜 서버에 심고 PvP 로비를 엶 */
async function open(page, extra = {}) {
  await withSave(page, URL_MAIN, Object.assign({}, SAVE, extra)); await page.evaluate(MOCK_SB);
  await page.evaluate(() => {
    const L = loadGame(); G.pd = L; G.P = null; calcStats(); const me = pvpSnap(); window.__calls = [];
    const riv = (i, nick, job, k) => ({ user_id: 'u-' + i, nickname: nick, snap: Object.assign({}, me.snap, { job, atk: Math.round(me.snap.atk * k), hp: Math.round(me.snap.hp * k), sid: 's' + i }), power: Math.round(me.power * k), rating: 1000, wins: 1, losses: 1, played: true });
    window.__riv = [riv(1, '첫째희수', 'career', 0.7), riv(2, '둘째희수', 'bride', 1), riv(3, '셋째희수', null, 1.4)];
    __rows.push({ user_id: 'u-me', nickname: '나희수', snap: me.snap, power: me.power, rating: 1000, wins: 2, losses: 1, played: true });
    const done = [];
    __rpc.hb_pvp_list = () => ({ me: { rating: 1000, wins: 2, losses: 1, power: me.power }, list: __riv.filter(r => !done.find(d => d.user_id === r.user_id)).map(r => Object.assign({ win: 16, lose: -11 }, r)), done, left: 3 - done.length, def: { n: 4, held: 1 } });
    __rpc.hb_pvp_start = a => { __calls.push(['start', a.p_defender]); const r = __riv.find(x => x.user_id === a.p_defender); if (done.includes(r)) return { ok: false, reason: 'today' }; done.push(Object.assign(r, { won: null })); return { ok: true, match: 'm-1', win: 16, lose: -11 }; };
    __rpc.hb_pvp_finish = a => { __calls.push(['finish', a]); const r = done[done.length - 1]; if (r) r.won = a.p_won; return { ok: true, delta: a.p_won ? 16 : -11, rating: a.p_won ? 1016 : 989 }; };
    document.querySelector('#title').hidden = true; pvpOpen();
  });
  await expect(page.locator('.pvm')).toHaveCount(3);
}
/** 등장 장면을 넘기고 싸움 시작까지 */
async function toFight(page) {
  await page.waitForFunction(() => G.pvp && G.pvp.phase === 'vs' && G.pvp.pt > 0.5); await page.locator('#duelVs').dispatchEvent('pointerdown');
  await page.waitForFunction(() => G.state === 'play' && G.pvp.phase === 'fight', null, { timeout: 8000 });
}

test('PvP 로비: 오늘의 상대 3명(세기·걸린 점수) · 도전받은 소식 · 여백 · 이름표가 줄 끝까지 안 늘어남', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await open(page);
  await expect(page.locator('.pvm').nth(0)).toContainText('조금 약해요'); await expect(page.locator('.pvm').nth(1)).toContainText('비슷해요'); await expect(page.locator('.pvm').nth(2)).toContainText('조금 세요');
  await expect(page.locator('.pvm').nth(1)).toContainText('승 +16'); await expect(page.locator('.pvdef')).toContainText('4번 도전받았어요');
  const m = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), p = r('.pvpanel'), c = r('.pvm'), t = r('.pvm .jtag'), h = r('.pvpanel .mhead'), tb = r('#pvpTabs button'), b = r('.pvm .btn');
    return { side: Math.min(c.left - p.left, p.right - c.right), tag: t.width, top: tb.top - h.bottom, btn: c.right - b.right, over: [...document.querySelectorAll('.pvm')].some(e => e.scrollWidth > e.clientWidth + 1) }; });
  expect(m.side).toBeGreaterThanOrEqual(10); expect(m.tag).toBeLessThan(110); expect(m.top).toBeGreaterThanOrEqual(8); expect(m.btn).toBeGreaterThanOrEqual(8); expect(m.over).toBe(false);
  // 랭킹 탭의 이름표도
  await page.click('#pvpTabs [data-t=rank]'); await expect(page.locator('.pvc').first()).toBeVisible(); expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll('.pvc .jtag')].map(e => e.getBoundingClientRect().width)))).toBeLessThan(110);
});

test('대결: 마주 보는 등장 → 양옆 체력바 · 못 쓰는 버튼 숨김 · 상대도 직업 기술을 씀 · 한 판 이기면 결과와 점수', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await open(page);
  await page.click('.pvm >> nth=1 >> .btn'); await page.waitForFunction(() => G.pvp && G.pvp.phase === 'vs');
  await expect(page.locator('#duelVs')).toContainText('나희수'); await expect(page.locator('#duelVs')).toContainText('둘째희수'); await expect(page.locator('#duelVs')).toContainText('이기면 +16점');
  await toFight(page);
  expect(await page.evaluate(() => ['#hud', '#bAuto', '#bBuddy', '#bHP', '#bMP'].map(s => getComputedStyle(document.querySelector(s)).display))).toEqual(Array(5).fill('none'));
  await expect(page.locator('#bJob')).toBeVisible(); await expect(page.locator('#duelGive')).toBeVisible();
  const geo = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), W = G.world.box, a = W2S(W.x0, W.y0), b = W2S(W.x1, W.y1); return { l: r('.dhs.l .dhp').left, lr: r('.dhs.l .dhp').right, r: r('.dhs.r .dhp').left, c: r('.dhc').left, x0: a[0] / DPR, x1: b[0] / DPR, y0: a[1] / DPR, y1: b[1] / DPR, atk: r('#bULT').top, me: G.P.x, him: G.boss.x }; });
  expect(geo.lr).toBeLessThanOrEqual(geo.c + 1); expect(geo.r).toBeGreaterThan(geo.c); expect(geo.x0).toBeGreaterThan(0); expect(geo.x1).toBeLessThan(390); expect(geo.y0).toBeGreaterThan(70); // 링이 화면에 다 들어옴
  expect(geo.y1).toBeLessThan(geo.atk + 20); expect(geo.me).toBeLessThan(geo.him); // 나는 왼쪽, 상대는 오른쪽
  // 가만히 있으면 상대가 다가와 예고(!) 뒤 직업 기술을 쓰고 내 HP 가 줄어듦
  await page.evaluate(() => { window.__sk = []; const t = trySkill; trySkill = id => { if (G.pvp && G.pvp.cur && G.pvp.cur.id === 1) __sk.push(id); return t(id); }; });
  await page.waitForFunction(() => __sk.length >= 3 && G.pvp.A.P.hp < G.pvp.A.st.hp * 0.9, null, { timeout: 25000 });
  expect(await page.evaluate(() => [jobForm(G.pvp.B.pd, 'smash').name, G.pvp.B.pd.job])).toEqual([await page.evaluate(() => JOB_FORM.bride.smash.name), 'bride']);
  // 피해 식은 양쪽 같음: 같은 배수로 때리면 상대 HP 비율도 같게 (장비 배수만 다름)
  const eq = await page.evaluate(() => { const V = G.pvp, R = Math.random; Math.random = () => 0.5; const one = X => { const T = X.op; T.hot = 0; T.P.inv = 0; T.P.shield = 0; const h = T.P.hp = T.st.hp; V.cur = X; const k = G.st; G.st = X.st; duelHit(T.foe, X.est * 0.5, { noCrit: true }); G.st = k; V.cur = null; return (h - T.P.hp) / T.st.hp / X.edge / (DUEL_JOB[X.job || 'none']); }; const a = one(V.A), b = one(V.B); Math.random = R; return a / b; });
  expect(eq).toBeGreaterThan(0.9); expect(eq).toBeLessThan(1.1);
  // 이기기: 한 판 승부 (12/23 사용자 「1라운드만 하자」)
  await expect(page.locator('#duelW')).toBeHidden();
  {
    await page.waitForFunction(() => G.pvp.phase === 'fight', null, { timeout: 12000 });
    await page.evaluate(() => { const V = G.pvp; V.A.P.hp = V.A.st.hp; V.B.P.hp = 1; V.B.P.inv = 0; V.B.P.shield = 0; V.cur = V.A; duelHit(V.B.foe, V.A.est, { noCrit: true }); V.cur = null; });
    await page.waitForFunction(() => G.pvp.phase === 'ko', null, { timeout: 3000 }); await expect(page.locator('#duelMsg')).toHaveText('K.O.');
  }
  await expect(page.locator('#pvpRes')).toBeVisible({ timeout: 8000 }); await expect(page.locator('#pvpResT')).toHaveText('승리!'); await expect(page.locator('#pvpResS')).toContainText('이긴 쪽 HP 100%'); await expect(page.locator('#pvpDelta')).toContainText('+16');
  const fin = await page.evaluate(() => __calls.filter(c => c[0] === 'finish')); expect(fin.length).toBe(1); expect(fin[0][1]).toMatchObject({ p_match: 'm-1', p_won: true }); expect(fin[0][1].p_log.filter(x => x.w === 1).length).toBe(1);
  const g = await page.evaluate(() => { const b = document.querySelector('#pvpRes .dbox').getBoundingClientRect(), x = [...document.querySelectorAll('#pvpResB .btn')].map(e => e.getBoundingClientRect()); return [x[0].left - b.left, b.bottom - x[1].bottom, x[1].top - x[0].bottom, x[0].top - document.querySelector('#pvpResS').getBoundingClientRect().bottom]; });
  expect(g[0]).toBeGreaterThanOrEqual(12); expect(g[1]).toBeGreaterThanOrEqual(14); expect(g[2]).toBeGreaterThanOrEqual(8); expect(g[3]).toBeGreaterThanOrEqual(10);
  // 로비로: 오늘 겨룬 상대는 연습으로만
  await page.click('[data-pr=lobby]'); await expect(page.locator('.pvm')).toHaveCount(2); await expect(page.locator('.pvp1')).toContainText('오늘 이겼어요'); expect(await page.evaluate(() => [G.pvp, document.body.classList.contains('inDuel')])).toEqual([null, false]);
});

test('대결: 연습은 서버에 안 보냄 · 기권은 패배로 · 결과를 못 보내면 다음에 다시 보냄 · 화면을 껐다 켜도 메뉴가 안 열림', async ({ page }) => {
  await open(page);
  await page.click('.pvm >> nth=0 >> .btn'); await toFight(page);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  expect(await page.evaluate(() => [G.state, document.querySelector('#menu').hidden])).toEqual(['play', true]);
  // 기권 + 서버가 끊김 → 기록을 들고 있다가
  await page.evaluate(() => { window.__ok = __rpc.hb_pvp_finish; __rpc.hb_pvp_finish = () => { throw new Error('Failed to fetch'); }; });
  await page.locator('#duelGive').dispatchEvent('pointerdown'); await expect(page.locator('#confirm')).toBeVisible(); const t0 = await page.evaluate(() => G.pvp.t); await page.waitForTimeout(300); expect(await page.evaluate(() => G.pvp.t)).toBe(t0); // 묻는 동안 멈춤
  await page.click('#cfYes'); await expect(page.locator('#pvpResT')).toHaveText('패배...'); await expect(page.locator('#pvpDelta')).toContainText('다시 열면');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('hb_pvp_pend')))).toMatchObject({ m: 'm-1', w: false });
  // 연습: 서버 호출 없음
  await page.evaluate(() => { __rpc.hb_pvp_finish = __ok; __calls.length = 0; }); await page.click('[data-pr=again]'); await toFight(page); expect(await page.evaluate(() => G.pvp.free)).toBe(true);
  const st = await page.evaluate(() => { achvCheck(); return G.pd.stones || 0; }); /* 1초마다 도는 업적 보상이 그 사이 들어오면 연습 보상으로 착각하니 먼저 받음 */ await page.locator('#duelGive').dispatchEvent('pointerdown'); await page.click('#cfYes'); await expect(page.locator('#pvpResS')).toContainText('점수는 그대로'); expect(await page.evaluate(() => [__calls.length, G.pd.stones || 0])).toEqual([0, st]);
  // PvP 를 다시 열면 못 보낸 결과를 보냄
  await page.click('[data-pr=lobby]'); await page.click('[data-pv=title]'); await page.evaluate(() => { document.querySelector('#title').hidden = true; pvpOpen(); });
  await page.waitForFunction(() => !localStorage.getItem('hb_pvp_pend')); expect(await page.evaluate(() => __calls.filter(c => c[0] === 'finish').length)).toBe(1);
});

test('도전받은 소식: 마지막으로 본 뒤 도전이 있으면 로비 도전 탭에 점', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB);
  await page.evaluate(async () => { localStorage.setItem('hb_pvp_seen', '2026-12-01T00:00:00.000Z'); __db.hb_battles = [{ attacker: 'u-1', defender: 'u-me', attacker_won: true, delta: 5, ddelta: -3, created_at: '2026-12-20T00:00:00.000Z' }]; showTitle(); await pvpNews(); });
  expect(await page.evaluate(() => { const t = document.querySelector('#tnav [data-nav="play"]'); return t.classList.contains('bddot') || !!t.querySelector('.dot'); })).toBe(true);
  expect(await page.evaluate(() => document.querySelector('#tPvp small').textContent)).toContain('새 도전 1');
});
