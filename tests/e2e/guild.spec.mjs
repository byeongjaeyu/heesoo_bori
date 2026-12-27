// 길드 (12/27, src/net/guild.js): 만들기·출석·기부·상자·대화·길드원 · 가입·신청 · 이름표 · 여백
import { test, expect, withSave, tap, MOCK_SB, URL_MAIN } from './fixtures.mjs';

const start = async (page, over = {}, gd = {}) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, { lv: 50, gold: 80000000, stones: 100, ...over }); await page.evaluate(MOCK_SB);
  await page.evaluate(async d => { G.pd = loadGame(); const { snap } = pvpSnap(); G.pd = null; window.__me = { user_id: 'u-me', nickname: '원조희수', snap, power: 5000, rating: 1000, wins: 0, losses: 0, played: true }; __rows.push(__me); window.__gd = d; PV.notReg = false; await pvpLoadMe(); showTitle(); }, gd);
};
const friend = (i, n, o = {}) => ({ user_id: 'u' + i, nickname: n, power: 9000, rating: 1000, wins: 1, losses: 0, role: 'mem', xp: 300, wk: 5000, att: false, on: new Date().toISOString(), snap: { lv: 50, aw: 10, bori: true }, ...o });

test('길드 만들기 → 출석 → 기부로 레벨업 → 능력치·골드·이름표', async ({ page }) => {
  await start(page); await tap(page, '#tGuild'); await expect(page.locator('#guild .gfirst')).toContainText('원조희수'); await expect(page.locator('.gcv')).toBeVisible();
  const atk0 = await page.evaluate(() => { G.pd = loadGame(); const a = calcStats().atk; G.pd = null; return a; });
  await page.click('[data-gd="make"]'); await page.click('[data-gd="create"]'); await expect(page.locator('#toasts')).toContainText('2~10자');
  await page.fill('#gfName', '시 발길드'); await page.click('[data-gd="create"]'); await expect(page.locator('#toasts')).toContainText('쓸 수 없는 말'); expect(await page.evaluate(() => (window.__gdCalls || []).some(c => c[0] === 'hb_guild_make'))).toBe(false);
  await page.fill('#gfName', '보리네  집'); await page.click('[data-gd="emb"][data-v="4"]'); await page.click('[data-gd="col"][data-v="5"]'); expect(await page.inputValue('#gfName')).toBe('보리네  집'); // 문장을 골라도 쓰던 이름은 그대로
  await page.fill('#gfIntro', '강아지 모임'); await page.click('[data-gd="open"][data-v="0"]');
  const gap = await page.evaluate(() => { const p = document.querySelector('.gpanel').getBoundingClientRect(), h = document.querySelector('#guild .mhead').getBoundingClientRect(), a = document.querySelector('.gpre').getBoundingClientRect(), i = document.querySelector('.gicons').getBoundingClientRect(); return [a.top - h.bottom, i.left - p.left, p.right - i.right]; });
  for (const g of gap) expect(g).toBeGreaterThanOrEqual(10);
  await page.screenshot({ path: 'test-results/shots/guild_make.png' }); await page.click('[data-gd="create"]');
  await expect(page.locator('#gdTitle')).toHaveText('보리네 집'); await expect(page.locator('.gsn')).toContainText('Lv.1'); await expect(page.locator('.gfx')).toContainText('+1%');
  expect(await page.evaluate(() => { const p = loadGame(), c = __gdCalls.find(x => x[0] === 'hb_guild_make')[1]; return [p.gold, p.gd, c.p_name, c.p_open]; })).toEqual([70000000, { i: 9, n: '보리네 집', e: 4, c: 5, l: 1 }, '보리네 집', false]);
  // 출석: 자던 희수가 일어남 + 강화석
  expect(await page.evaluate(() => GD.pos[0].m.att)).toBe(false); await page.click('[data-gd="att"]'); await expect(page.locator('.gact.done')).toContainText('출석했어요');
  expect(await page.evaluate(() => [GD.pos[0].m.att, loadGame().stones, __gd.g.xp])).toEqual([true, 150, 100]);
  await page.click('[data-gd="att"]'); expect(await page.evaluate(() => __gdCalls.filter(c => c[0] === 'hb_guild_att').length)).toBe(1);
  // 기부 → Lv.2 (줄 전구)
  await page.click('[data-gd="giveOpen"]'); await page.click('[data-gd="amt"][data-v="50000000"]'); await expect(page.locator('[data-gd="give"]')).toContainText('+1,000'); await page.click('[data-gd="give"]');
  await expect(page.locator('.gsn')).toContainText('Lv.2'); await expect(page.locator('.enhfx').last()).toContainText('줄 전구'); await expect(page.locator('.ggive')).toHaveCount(0); await expect(page.locator('.gact.g')).toContainText('오늘은 다 했어요');
  const r = await page.evaluate(() => { const p = loadGame(); G.pd = p; const a = calcStats().atk; G.pd = null; return [p.gold, p.gd.l, a]; }); expect(r.slice(0, 2)).toEqual([20000000, 2]); expect(r[2] / atk0).toBeCloseTo(1.02, 1);
  // 경험치 막대가 보임 · 메뉴의 골드 줄(.gbar)은 그대로 (12/27 이름이 겹쳐서 둘 다 망가졌던 것)
  expect(await page.evaluate(() => { const r = document.querySelector('.gxpb i').getBoundingClientRect(); return r.width > 20 && r.height > 5; })).toBe(true);
  // 그림이 정말 그려짐
  expect(await page.evaluate(() => { sceneDraw(); const c = document.querySelector('.gcv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 97) s.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return s.size; })).toBeGreaterThan(60);
  // 닫으면 로비에 문장
  await page.click('#guild .xbtn'); await expect(page.locator('.tprof .gpf')).toBeVisible(); await expect(page.locator('#tGuild')).toContainText('보리네 집 · Lv.2');
  await page.evaluate(() => lobbyMenu('shop')); expect(await page.evaluate(() => { const e = document.querySelector('#menu .gbar'), r = e.getBoundingClientRect(); return [r.height > 26, getComputedStyle(e).backgroundColor]; })).toEqual([true, 'rgb(43, 27, 36)']);
});

test('길드원과 상자·대화·신청 받기·내보내기·나가기', async ({ page }) => {
  const g = { id: 3, name: '월척조사단', emb: 2, col: 5, intro: '', notice: '토요일 9시 하드', open: false, xp: 2000 };
  await start(page, {}, { g, role: 'lead', mine: 3000, base: 42000, new: 2, asks: [friend(7, '신청희수')], mem: [friend(0, '원조희수', { user_id: 'u-me', role: 'lead' }), friend(1, '이신모찌'), friend(2, '안녀엉', { att: true })], msgs: [{ id: 1, u: 'u1', n: '이신모찌', k: 'chat', b: '<b>안녕</b>', at: new Date().toISOString() }, { id: 2, u: 'u1', n: '이신모찌', k: 'give', b: '1000000', at: new Date().toISOString() }] });
  await page.evaluate(() => guildSync(true)); await expect(page.locator('#tnav [data-nav="soc"]')).toHaveClass(/gddot/); // 할 일이 있으면 점
  await page.evaluate(() => sheetShow('soc')); await tap(page, '#tGuild'); await expect(page.locator('.gntc')).toHaveText('토요일 9시 하드'); await expect(page.locator('.gwn')).toContainText('45,000'); await page.screenshot({ path: 'test-results/shots/guild_home.png' });
  // 상자 2개: 강화석 100 + 골드 2배
  await page.click('[data-gd="box"]'); await expect(page.locator('.gsteps .got')).toHaveCount(2); await expect(page.locator('[data-gd="box"]')).toHaveCount(0); expect(await page.evaluate(() => { const p = loadGame(); return [p.stones, p.boost.g]; })).toEqual([200, 1]);
  // 아지트의 희수를 누르면 정보 창
  const at = await page.evaluate(() => { const c = document.querySelector('.gcv').getBoundingClientRect(), p = GD.pos[2]; document.querySelector('#gdBody').scrollTop = 0; return [c.left + p.x / GSW * c.width, document.querySelector('.gcv').getBoundingClientRect().top + (p.y - 10) / GSH * c.height]; }); await page.mouse.click(at[0], at[1]); await expect(page.locator('#hcard')).toContainText('안녀엉'); await page.click('#hcard .xbtn');
  // 대화: 남의 글은 태그가 글자로, 내 글은 오른쪽
  await page.click('[data-gd="tab"][data-v="talk"]'); await expect(page.locator('.gmsg p')).toHaveText('<b>안녕</b>'); await expect(page.locator('.gsys')).toContainText('100만G를 기부했어요'); await page.fill('#gdIn', '반가워요'); await page.press('#gdIn', 'Enter'); await expect(page.locator('.gmsg.me p')).toHaveText('반가워요'); expect(await page.inputValue('#gdIn')).toBe(''); await expect(page.locator('.gmsg')).toHaveCount(2);
  // 신청 받기 · 넘기기 창은 취소 · 내보내기
  await page.click('[data-gd="tab"][data-v="mem"]'); await page.click('[data-gd="yes"]'); await expect(page.locator('.gmem')).toHaveCount(4); await expect(page.locator('[data-gd="yes"]')).toHaveCount(0); await expect(page.locator('.gmem', { hasText: '원조희수' }).locator('.gdots')).toHaveCount(0);
  await page.locator('.gmem', { hasText: '신청희수' }).locator('.gdots').click(); await page.click('[data-gd="kick"]'); await expect(page.locator('#confirmT')).toContainText('신청희수'); await page.click('#cfYes'); await expect(page.locator('.gmem')).toHaveCount(3);
  // 꾸미기: 이름은 못 바꾸고 나머지만
  await page.click('[data-gd="edit"]'); await expect(page.locator('#gfName')).toHaveCount(0); await page.fill('#gfNotice', '새 공지'); await page.click('[data-gd="save"]'); await page.click('[data-gd="tab"][data-v="home"]'); await expect(page.locator('.gntc')).toHaveText('새 공지');
  // 나가기 → 목록, 효과도 사라짐
  await page.click('[data-gd="tab"][data-v="mem"]'); await page.click('[data-gd="leave"]'); await page.click('#cfYes'); await expect(page.locator('[data-gd="make"]')).toBeVisible(); expect(await page.evaluate(() => loadGame().gd)).toBeUndefined();
});

test('가입: 바로 들어가기 · 신청과 취소 · 꽉 찬 길드 · 닉네임 없음 · 랭킹 길드 탭', async ({ page }) => {
  const L = [{ id: 1, name: '보리네 집', emb: 0, col: 0, intro: '강아지', open: true, xp: 600, n: 3, lead: '이신모찌', pw: 1 }, { id: 2, name: '월척조사단', emb: 2, col: 5, intro: '', open: false, xp: 0, n: 1, lead: '안녀엉', pw: 1 }, { id: 3, name: '만원', emb: 1, col: 2, intro: '', open: true, xp: 0, n: 20, lead: '테브', pw: 1 }];
  await start(page, {}, { list: L }); await page.evaluate(() => rankOpen('title')); await page.click('#rankTabs [data-rt="guild"]'); await expect(page.locator('#rankList .grow2')).toHaveCount(3); await page.locator('#rankList .grow2').first().click(); await expect(page.locator('#guild')).toBeVisible();
  const rows = page.locator('#guild .grow2'); await expect(rows).toHaveCount(3); await expect(rows.nth(2).locator('button')).toBeDisabled();
  await rows.nth(1).locator('button').click(); await expect(rows.nth(1).locator('button')).toHaveText('신청 취소'); await rows.nth(1).locator('button').click(); await expect(rows.nth(1).locator('button')).toHaveText('신청하기');
  await rows.nth(0).locator('button').click(); await expect(page.locator('#gdTitle')).toHaveText('보리네 집'); expect(await page.evaluate(() => loadGame().gd.l)).toBe(2); await expect(page.locator('[data-gd="edit"]')).toHaveCount(0);
  // 닉네임이 없으면 먼저 정하기
  await page.evaluate(() => { guildClose(); __rows.length = 0; guildOpen(); }); await page.click('[data-gd="nick"]'); await expect(page.locator('#pvpNick')).toBeVisible(); await expect(page.locator('#guild')).toBeHidden();
});

test('좁은 휴대폰에서도 넘치지 않음 · 광장 발밑 이름', async ({ page }) => {
  const g = { id: 3, name: '열글자길드이름입니', emb: 7, col: 3, intro: '소개', notice: '공지는 예순 글자까지 쓸 수 있어서 이렇게 길게 써도 그림 위에서 넘치지 않고 줄을 바꿔야 해요 하하', open: true, xp: 100000 };
  await start(page, { gd: { i: 3, n: '열글자길드이름입니', e: 7, c: 3, l: 10 } }, { g, role: 'lead', mine: 200000, base: 90000000, mem: Array.from({ length: 20 }, (_, i) => friend(i, i ? '열글자닉네임이에요' + i % 10 : '원조희수', { user_id: i ? 'u' + i : 'u-me', wk: 200000, xp: 1234567, role: i ? 'mem' : 'lead', att: i % 2 === 0 })) });
  for (const [w, h] of [[360, 640], [740, 360]]) { await page.setViewportSize({ width: w, height: h }); for (const t of ['home', 'mem', 'talk']) { await page.evaluate(k => { guildClose(); guildOpen(k); }, t); await page.waitForTimeout(250);
    const over = await page.evaluate(() => { const B = document.querySelector('#gdBody').getBoundingClientRect(); return [...document.querySelectorAll('#gdBody *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > B.right + 1 || r.left < B.left - 1); }).map(e => e.className || e.tagName).slice(0, 4); }); expect(over, `${w} ${t}`).toEqual([]); } await page.screenshot({ path: `test-results/shots/guild_${w}.png` }); }
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => { guildClose(); startPlaza(loadGame(), 'main'); }); await page.waitForTimeout(400);
  await page.evaluate(() => { __chan.pres['u-b'] = [{ u: 'u-b', n: '이신모찌', lv: 50, gd: { n: '월척<i>', e: 2, c: 5 }, x: G.P.x + 50, y: G.P.y }]; __chan.emit('presence', 'sync'); }); await page.waitForTimeout(500);
  expect(await page.evaluate(() => [G.plaza.others['u-b'].gd.n, plazaMeta().gd.n])).toEqual(['월척i', '열글자길드이름입니']); await page.screenshot({ path: 'test-results/shots/guild_plaza.png' });
});

test('친구 초대: 길드원 탭에서 부르기·취소·이미 길드 있는 친구 · 신청해 둔 친구는 바로', async ({ page }) => {
  const g = { id: 3, name: '월척조사단', emb: 2, col: 5, intro: '', notice: '', open: false, xp: 2000 }, pal = (i, n, o) => friend(i, n, o);
  await start(page, {}, { g, role: 'mem', mem: [friend(1, '이신모찌', { role: 'lead' }), friend(0, '원조희수', { user_id: 'u-me' })], pals: [pal(4, '테브'), pal(5, '안녀엉', { want: 1 }), pal(6, '거절한희수', { cool: 1 }), pal(7, '열글자닉네임이에요요', { gn: '열글자길드이름입니' })] });
  await page.setViewportSize({ width: 360, height: 640 }); await page.evaluate(() => guildOpen('mem')); await page.click('[data-gd="invOpen"]'); await expect(page.locator('#gdTitle')).toHaveText('친구 초대'); await expect(page.locator('#gdTabs')).toBeHidden(); await expect(page.locator('#gdBody .gmem')).toHaveCount(4);
  const gap = await page.evaluate(() => { const h = document.querySelector('#guild .mhead').getBoundingClientRect(), p = document.querySelector('.gpanel').getBoundingClientRect(), a = document.querySelector('#gdBody .gmem').getBoundingClientRect(); return [a.top - h.bottom, a.left - p.left, p.right - a.right]; }); for (const n of gap) expect(n).toBeGreaterThanOrEqual(10);
  expect(await page.evaluate(() => { const B = document.querySelector('#gdBody').getBoundingClientRect(); return [...document.querySelectorAll('#gdBody *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > B.right + 1 || r.left < B.left - 1); }).length; })).toBe(0);
  const row = n => page.locator('#gdBody .gmem', { hasText: n }); await expect(row('열글자닉네임').locator('button')).toHaveCount(0); await expect(row('열글자닉네임')).toContainText('열글자길드이름입니');
  await row('테브').locator('button').click(); await expect(page.locator('#toasts')).toContainText('테브님에게 초대를 보냈어요'); await expect(row('테브').locator('button')).toHaveText('초대 취소'); await page.screenshot({ path: 'test-results/shots/guild_invite.png' }); await row('테브').locator('button').click(); await expect(row('테브').locator('button')).toHaveText('초대');
  await row('거절한희수').locator('button').click(); await expect(page.locator('#toasts')).toContainText('며칠 뒤에 다시');
  await row('안녀엉').locator('button').click(); await expect(page.locator('#toasts')).toContainText('안녀엉님이 길드에 들어왔어요'); await expect(row('안녀엉')).toHaveCount(0);
  await page.click('#guild .xbtn'); await expect(page.locator('#gdBody .gmem')).toHaveCount(3); await expect(page.locator('#guild')).toBeVisible(); // ✕ = 길드원 탭으로
  // 친구가 한 명도 없으면 친구 찾기로
  await page.evaluate(() => { __gd.pals = []; }); await page.click('[data-gd="invOpen"]'); await page.click('[data-gd="pals"]'); await expect(page.locator('#guild')).toBeHidden(); await expect(page.locator('#friend')).toBeVisible();
});

test('초대받은 쪽: 알림·점 → 들어가기 (승인제여도 바로) · 거절', async ({ page }) => {
  const v = (id, name) => ({ id, name, emb: 2, col: 5, xp: 600, n: 3, intro: '', by: '이신모찌' }), L = [{ id: 1, name: '보리네 집', emb: 0, col: 0, intro: '', open: false, xp: 0, n: 2, lead: '이신모찌', pw: 1 }, { id: 2, name: '딴 길드', emb: 1, col: 1, intro: '', open: true, xp: 0, n: 1, lead: '테브', pw: 1 }];
  await start(page, {}, { list: L, invs: [v(1, '보리네 집'), v(8, '월척조사단')] });
  await page.evaluate(() => guildSync(true)); await expect(page.locator('#toasts')).toContainText('이신모찌님이 길드 「보리네 집」에 초대했어요'); await expect(page.locator('#tnav [data-nav="soc"]')).toHaveClass(/gddot/);
  await page.evaluate(() => sheetShow('soc')); await expect(page.locator('#tGuild')).toContainText('초대 2'); await tap(page, '#tGuild'); await expect(page.locator('.ginv')).toHaveCount(2); await expect(page.locator('.grow2:not(.ginv)')).toHaveCount(1); await page.screenshot({ path: 'test-results/shots/guild_invited.png' }); // 부른 길드는 아래 목록에 또 안 나옴
  await page.locator('.ginv', { hasText: '월척조사단' }).locator('[data-gd="inno"]').click(); await expect(page.locator('.ginv')).toHaveCount(1);
  await page.locator('.ginv [data-gd="join"]').click(); await expect(page.locator('#gdTitle')).toHaveText('보리네 집'); expect(await page.evaluate(() => [loadGame().gd.n, __gdCalls.filter(c => c[0] === 'hb_guild_join').map(c => c[1].p_id)])).toEqual(['보리네 집', [1]]);
});
