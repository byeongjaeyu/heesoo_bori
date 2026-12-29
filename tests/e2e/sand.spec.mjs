import { test, expect, URL_MAIN, withSave, tap, MOCK_SB } from './fixtures.mjs';
// 오빠 기강잡기 (12/29): 월드 보스 자리를 대신하는 길드전 — 길드 창의 「길드전」 탭
const SAVE = { gd: { i: 5, n: '보리네 집', e: 0, c: 0, l: 2 }, lv: 50, aw: 40, cleared: 3, zone: 1, gold: 5000000, stones: 900, boriJoined: true, guide: 99, inv: { starstick: 1 }, eq: { weapon: 'starstick' }, enh: { starstick: 20 }, skills: { fist: 5, smash: 5, nag: 5, bite: 5 } };
/** 가짜 서버: 몇 번이든 도전, 하루에 가장 높은 점수 하나만 순위에. RULES.sand.from 을 지난 날로 → 이미 연 것으로 */
const SERVER = () => {
  RULES.sand.from = '2026-12-07'; const wk = sandWk(), old = G.pd; G.pd = loadGame(); calcStats(); const q = pvpSnap(G.pd), sp = q.snap || q, sn = () => sp; G.pd = old;
  const S = window.__sand = { today: 0, tries: 0, best: 0, gr: -1, score: 0, n: 0, open: false, sent: [], buff: null, gid: 5 };
  const info = () => ({ ok: true, nick: true, wk, ends: new Date(Date.now() + 3 * 86400000).toISOString(), gid: S.gid, me: { today: S.today, best: S.best, gr: S.gr, cap: 0, score: S.score }, buff: S.buff,
    board: [{ npc: 1, total: 50000 }, ...(S.score ? [{ id: 5, name: '보리네 집', emb: 0, col: 0, total: S.score + 900, n: 2 }] : []), { npc: 2, total: 800 }].sort((a, b) => b.total - a.total).map((x, i) => ({ ...x, rk: i + 1 })),
    mates: [{ user_id: 'u-me', nickname: '나', snap: sn(), power: 100, score: S.score, n: S.n, gr: S.gr, td: S.today > 0 }, { user_id: 'u-9', nickname: '긴닉네임희수라구요', snap: sn(), power: 90, score: 900, n: 1, gr: 12, td: true }, { user_id: 'u-8', nickname: '쉬는희수', snap: sn(), power: 90, score: 0, n: 0, gr: -1 }] });
  if (S.gid) window.__gd = { g: { id: 5, name: '보리네 집', emb: 0, col: 0, intro: '', notice: '', open: true, xp: 700 }, role: 'mem', mem: info().mates.map(m => ({ ...m, role: 'mem', xp: 1, wk: 1, att: true })) };
  __rows.push({ user_id: 'u-me', nickname: '나', snap: sn(), power: 100, rating: 1000, wins: 0, losses: 0 });
  __rpc.hb_sand_info = async () => info(); __rpc.hb_sand_start = async () => { S.tries++; S.open = true; return { ok: true, today: S.today }; };
  __rpc.hb_sand_report = async a => { if (S.fail > 0) { S.fail--; throw new Error('끊김'); } if (!S.open) return { ok: false, reason: 'no_open' }; S.open = false; S.sent.push(a.p_damage); const was = S.gr; S.gr = Math.max(S.gr, sandGr(a.p_damage)); S.best = Math.max(S.best, a.p_damage); const sc = sandScore(a.p_damage), prev = S.today; S.score += Math.max(0, sc - prev); if (!prev) S.n++; S.today = Math.max(prev, sc); return { ok: true, got: sc, prev, today: S.today, was, gr: S.gr, pay: 0, score: S.score, rk: 1, info: info() }; };
};

test('여는 날 전: 도전 자리는 월드 보스 그대로, 미리 보기 기기에서는 연습만', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await page.evaluate(() => { RULES.sand.from = '2099-01-05'; showTitle(); sheetShow('play'); });
  await expect(page.locator('#tRaid')).toContainText('월드 보스'); await page.evaluate(() => { localStorage.setItem('hb_sand', '1'); showTitle(); sheetShow('play'); }); await expect(page.locator('#tRaid')).toContainText('오빠 기강잡기');
  await expect(page.locator('#tRaid .tgd')).toHaveText('길드전'); await page.evaluate(MOCK_SB); await page.evaluate(() => { __rows.push({ user_id: 'u-me', nickname: '나', snap: { lv: 50 }, power: 1 }); __gd = { g: { id: 5, name: '보리네 집', emb: 0, col: 0, intro: '', notice: '', open: true, xp: 700 }, role: 'mem', mem: [] }; });
  await page.click('#tRaid'); await expect(page.locator('#gdTabs .on')).toHaveText('길드전'); await expect(page.locator('#sdBody')).toContainText('연습하기'); expect(await page.locator('#sdBody [data-sd="go"]').count()).toBe(0);
});

test('미리 보기 주소로 처음 열어도 도전 칸이 바로 기강잡기', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await page.evaluate(() => { localStorage.removeItem('hb_sand'); }); await page.goto(URL_MAIN + '?sand=1'); await page.waitForFunction(() => typeof showTitle === 'function' && !document.querySelector('#title').hidden);
  if (await page.evaluate(() => sandOn())) return; // 여는 날 뒤에는 주소와 상관없이 기강잡기
  await page.click('#tPlay'); await expect(page.locator('#tRaid')).toContainText('오빠 기강잡기'); await page.goto(URL_MAIN + '?sand=0'); await page.click('#tPlay'); await expect(page.locator('#tRaid')).toContainText('월드 보스');
});

test('싸움: 말대꾸 두 배 · 보리가 막으면 0이고 콤보가 끊김 · 쓰다듬으면 비켜 줌 · 아무도 안 다침', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB); await page.evaluate(SERVER);
  const r = await page.evaluate(() => {
    G.pd = loadGame(); startSand(true); const V = G.raid.sand, e = V.e, out = {}; for (let i = 0; i < 60; i++) update(1 / 60); G.st.crit = 0; V.next = 99; const hit = o => { const a = G.raid.dmg; dealDamage(e, 10000, Object.assign({ noCrit: 1 }, o)); return G.raid.dmg - a; }, avg = o => { let s = 0; for (let i = 0; i < 40; i++) { V.comb = 0; V.combCd = 1; s += hit(o); } return s / 40; };
    const base = avg(); V.ev = { k: 'talk', t: 0, dur: 9 }; out.talk = avg() / base; V.ev = { k: 'block', t: 0, dur: 9, x: e.x + 27, y: e.y + 9, pet: 0 }; V.comb = 30; V.combCd = 0; out.block = hit({}); out.keep = V.comb; hit({ hee: 1 }); out.lost = V.comb;
    G.P.x = V.ev.x; G.P.y = V.ev.y + 12; V.ev.t = 0.5; INP.atk = false; for (let i = 0; i < 40; i++) update(1 / 60); out.pet = [V.pets, V.ev && V.ev.k]; G.P.hp = 1; update(1 / 60); out.hp = G.P.hp === G.st.hp; out.alive = [!!e.dead, e.hp === e.maxHp];
    V.g = SAND_MOOD[0]; update(1 / 60); out.mood = [V.mood, V.box.length, e.m.name]; e.stun = 5; e.x += 60; for (let i = 0; i < 60; i++) update(1 / 60); out.back = Math.abs(e.x - G.world.W / 2) < 2; out.gold = G.pd.gold; return out;
  });
  expect(r.talk).toBeGreaterThan(1.8); expect(r.talk).toBeLessThan(2.2); expect([r.block, r.keep, r.lost]).toEqual([0, 30, 0]); expect(r.pet).toEqual([1, 'talk']); expect(r.hp).toBe(true); expect(r.alive).toEqual([false, true]); expect(r.mood).toEqual([1, 3, '오빠 · 딴청']); expect(r.back).toBe(true); expect(r.gold).toBe(5000000);
  await page.evaluate(() => { G.raid.t = 0.05; }); await expect(page.locator('#sandRes')).toBeVisible(); await expect(page.locator('#sandRes')).toContainText('이 정도면'); expect(await page.evaluate(() => __sand.sent.length)).toBe(0);
  await page.click('#sandRes [data-sr="title"]'); expect(await page.evaluate(() => [G.state, G.raid])).toEqual(['title', null]); expect(errs).toEqual([]);
});

test('도전 → 점수 보내기(끊기면 다시) → 급수 → 순위 · 창 여백', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB); await page.evaluate(SERVER); await page.evaluate(() => showTitle());
  await tap(page, '#tRaid'); await expect(page.locator('#sdBody [data-sd="go"]')).toContainText('하루에 가장 잘한 한 판만'); await expect(page.locator('#sdBody [data-sd="train"]')).toHaveCount(0); await expect(page.locator('#gdTitle')).toHaveText('보리네 집'); await expect(page.locator('.sdour')).toContainText('아직 점수 없음'); await expect(page.locator('.sdteam')).toContainText('1/3');
  const gap = await page.evaluate(() => { const p = document.querySelector('#guild .panel').getBoundingClientRect(), h = document.querySelector('#gdTabs .btn').getBoundingClientRect(), t = document.querySelector('.sdour').getBoundingClientRect(), b = document.querySelector('#gdBody'); return [t.top - h.bottom, t.left - p.left, p.right - t.right, b.scrollWidth - b.clientWidth]; });
  expect(gap[0]).toBeGreaterThanOrEqual(10); expect(gap[1]).toBeGreaterThanOrEqual(10); expect(gap[2]).toBeGreaterThanOrEqual(10); expect(gap[3]).toBeLessThanOrEqual(0); await page.screenshot({ path: 'test-results/shots/sand-win.png' });
  await page.click('#sdBody [data-sd="go"]'); await page.waitForFunction(() => G.state === 'play' && G.raid && G.raid.sand); expect(await page.evaluate(() => [G.raid.sand.train, __sand.tries, G.raid.sand.mates.map(m => m.n), sandHud().zone])).toEqual([false, 1, ['긴닉네임희수라구요', '쉬는희수'], '보리네 집 길드전']);
  await page.evaluate(() => { __sand.fail = 1; dealDamage(G.raid.sand.e, 5e6, {}); G.raid.t = 0.05; }); await expect(page.locator('#sandRes [data-sr="again"]')).toBeDisabled(); await expect(page.locator('#sandRes')).toContainText('내 몫', { timeout: 6000 }); await expect(page.locator('.sdwin')).toContainText('보리네 집 2등'); await expect(page.locator('.sdup')).toContainText('아직 없음 →');
  expect(await page.evaluate(() => [__sand.sent.length, __sand.sent[0] === SDR.dmg, loadGame().sand.g === sandGr(SDR.dmg)])).toEqual([1, true, true]); await expect(page.locator('#sandRes [data-sr="again"]')).toBeEnabled(); await page.screenshot({ path: 'test-results/shots/sand-res.png' });
  // 한 번 더: 덜 때리면 그대로, 더 때리면 바뀜 (더하지 않음)
  const again = async d => { await page.click('#sandRes [data-sr="again"]'); await page.waitForFunction(() => G.state === 'play' && G.raid && G.raid.sand && !G.raid.over); await page.evaluate(v => { G.raid.dmg = v; G.raid.t = 0.05; }, d); await expect(page.locator('#sandRes')).toBeVisible(); await expect(page.locator('#sandRes [data-sr="again"]')).toBeEnabled(); return page.evaluate(() => [__sand.today, __sand.score, __sand.n]); };
  const first = await page.evaluate(() => __sand.today); expect(await again(100)).toEqual([first, first, 1]); await expect(page.locator('#sandRes')).toContainText('그대로예요'); await page.screenshot({ path: 'test-results/shots/sand-res-same.png' });
  const hi = await again(9e9); expect(hi[0]).toBeGreaterThan(first); expect(hi).toEqual([hi[0], hi[0], 1]); await expect(page.locator('#sandRes')).toContainText('오늘 최고 점수!'); await page.screenshot({ path: 'test-results/shots/sand-res-up.png' });
  await page.click('#sandRes [data-sr="rank"]'); await expect(page.locator('#sdBody .grow2.mine')).toContainText('보리네 집'); await expect(page.locator('#sdBody .sdnpc').first()).toContainText('NPC');
  await page.click('[data-sd="tab"][data-v="my"]'); await expect(page.locator('#sdBody .gmem')).toHaveCount(3); await expect(page.locator('#sdBody .gmem').nth(2)).toContainText('이번 주엔 아직'); await page.screenshot({ path: 'test-results/shots/sand-my.png' });
  await page.click('[data-sd="rw"]'); await expect(page.locator('#seasonModal')).toContainText('1등 길드'); await page.screenshot({ path: 'test-results/shots/sand-rw.png' }); await page.click('#seasonModal .xbtn');
  await expect(page.locator('#sdBody [data-sd="go"]')).toContainText('더 높으면 바뀌어요'); await expect(page.locator('.sdour')).toContainText('2등'); await expect(page.locator('.sdteam')).toContainText('2/3'); await page.click('#guild .xbtn'); await page.evaluate(() => sheetShow('play')); await expect(page.locator('#tRaid')).toContainText('오늘 ' + hi[0].toLocaleString('en-US') + '점'); await page.screenshot({ path: 'test-results/shots/sand-tile.png' }); expect(errs).toEqual([]);
});

test('버프: 이긴 다음 주에만, 길드 정보로도 맞춰지고 기강잡기 안에서는 빠짐 · 지난주 보상 창', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB); await page.evaluate(SERVER);
  const r = await page.evaluate(async () => {
    G.pd = loadGame(); const a = calcStats().atk; __sand.buff = { w: sandWk(), r: 1 }; await sandLoad(); const b = calcStats().atk, s = loadGame().sb; startSand(true); const c = G.st.atk; G.raid = null; G.state = 'title';
    __rpc.hb_guild_info = async () => ({ ok: true, nick: true, g: { id: 5, name: '보리네 집', emb: 0, col: 0, xp: 0 }, sand: null }); __sand.buff = null; await guildSync(true); return [b / a, s.r, c === a, !!loadGame().sb];
  });
  expect(r[0]).toBeGreaterThan(1.04); expect(r[0]).toBeLessThan(1.06); expect(r.slice(1)).toEqual([1, true, false]);
  await page.evaluate(async () => { const n = '지난주 기강잡기 보상 · 우리 길드 1위 · 길드 안 2위'; __grants = [{ kind: 'stones', amount: 200, note: n }, { kind: 'gold', amount: 1000000, note: n }]; G.pd = null; await claimGifts(loadGame()); });
  await expect(page.locator('#seasonModal')).toContainText('우리 길드 1등'); await expect(page.locator('#seasonModal')).toContainText('길드 안에서는 2등'); await expect(page.locator('#seasonModal')).toContainText('+5%'); expect(await page.evaluate(() => loadGame().stones)).toBe(1100); await page.screenshot({ path: 'test-results/shots/sand-got.png' });
});

test('길드가 없으면: 도전 칸에 안내, 길드 목록 위에 길드전 소개와 연습 · 들어가면 바로 길드전 탭', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); const errs = []; page.on('pageerror', e => errs.push(e.message)); const { gd, ...noGuild } = SAVE; await withSave(page, URL_MAIN, noGuild); await page.evaluate(MOCK_SB); await page.evaluate(SERVER);
  await page.evaluate(() => { __gd = { g: null, list: [{ id: 5, name: '보리네 집', emb: 0, col: 0, intro: '같이 키워요', open: true, xp: 700, n: 3, lead: '긴닉네임희수라구요', pw: 9 }] }; showTitle(); }); await tap(page, '#tRaid');
  await expect(page.locator('.sdban')).toContainText('길드에 들어가면'); await expect(page.locator('#gdBody')).toContainText('보리네 집'); expect(await page.locator('[data-sd="go"]').count()).toBe(0); expect(await page.evaluate(() => { const b = document.querySelector('#gdBody'); return b.scrollWidth - b.clientWidth; })).toBeLessThanOrEqual(0); await page.screenshot({ path: 'test-results/shots/sand-noguild.png' });
  await page.click('.sdban [data-sd="train"]'); await page.waitForFunction(() => G.state === 'play' && G.raid && G.raid.sand); expect(await page.evaluate(() => [G.raid.sand.train, G.raid.sand.mates.length, G.raid.sand.gd])).toEqual([true, 0, null]); await page.waitForTimeout(300);
  await page.evaluate(() => { G.raid.t = 0.05; }); await page.click('#sandRes [data-sr="title"]'); expect(await page.evaluate(() => [__sand.sent.length, __sand.tries])).toEqual([0, 0]);
  await page.evaluate(() => sandOpen()); await page.click('#gdBody [data-gd="join"]'); await expect(page.locator('#gdTabs .on')).toHaveText('길드전'); await expect(page.locator('#sdBody [data-sd="go"]')).toBeVisible(); expect(errs).toEqual([]);
});

test('길드 대화: 길드원이 때리면 한 줄 · 지난주 순위', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB); await page.evaluate(SERVER); await page.evaluate(() => { __gd.msgs = [{ id: 1, u: 'u-9', n: '보리언니', k: 'sand', b: '3120', at: new Date().toISOString() }, { id: 2, u: null, n: null, k: 'sandwk', b: '2', at: new Date().toISOString() }]; showTitle(); guildOpen('talk'); });
  await expect(page.locator('#gdTalk')).toContainText('보리언니님이 오빠 기강을 잡았어요! 3,120점'); await expect(page.locator('#gdTalk')).toContainText('지난주 길드전 2등');
});
