import { test, expect, URL_MAIN, withSave, MOCK_SB } from './fixtures.mjs';
// 창 닫기 = 어디서나 오른쪽 위 X (12/26 사용자 「일부 모달은 스크롤을 내려서 닫기를 눌러야 함, X가 더 좋아, 통일」)
const SAVE = { lv: 50, aw: 40, cleared: 3, zone: 1, gold: 500000000, stones: 90000, boriJoined: true, inv: { starstick: 1 }, eq: { weapon: 'starstick' }, enh: { starstick: 25 }, dboss: { seen: { ev: 1 } }, card: { pk: 3 } };
const PD = 'G.pd = loadGame(); calcStats(); ', LONG = "Array.from({ length: 30 }, (_, i) => '<div class=\"trow\"><b>희수' + i + '</b></div>').join('')";
const WINS = {
  menu: "lobbyMenu('equip')", rank: "$('#title').hidden = true; $('#rank').hidden = false", pvp: "$('#title').hidden = true; PV.me = { nickname: '나' }; $('#pvp').hidden = false", raid: 'raidOpen()', auc: "PV.me = { nickname: '나' }; aucOpen()", tower: 'towerOpen()', dboss: PD + "dbossInfo('ev')", walk: "$('#tWalk').click()",
  pay: "localStorage.setItem('hb_paytest', '1'); " + PD + "payOpen('shop')", cpn: 'cpnOpen()', board: 'boardOpen()', guild: PD + "__rows.push({ user_id: 'u-me', nickname: '나', snap: pvpSnap(G.pd).snap, played: true }); window.__gd = { g: { id: 1, name: '보리네 집', emb: 0, col: 0, intro: '', notice: '', open: true, xp: 900 }, mem: [0, 1, 2, 3, 4, 5, 6].map(i => ({ ...__rows[0], user_id: i ? 'u' + i : 'u-me', role: i ? 'mem' : 'lead', xp: 1, wk: 1, att: true })) }; guildOpen('mem')", friend: PD + "__rows.push({ user_id: 'u-me', nickname: '나', snap: pvpSnap(G.pd).snap, played: true }); PV.me = __rows[0]; window.__fr = { list: [0, 1, 2, 3, 4, 5, 6].map(i => ({ user_id: 'u' + i, nickname: '희수' + i, snap: __rows[0].snap, pts: i * 9, sent: false, got: false, new: 0, on: new Date().toISOString(), place: null })) }; friendOpen()", itd: "itdOpen('starstick')", hunt: "$('#tInf').click()", tmap: PD + "PV.me = { nickname: '나', snap: {} }; startPlaza('main'); $('#title').hidden = true; townMapOpen()",
  hcard: PD + "HCARD.rows.u9 = { user_id: 'u9', nickname: '희수9', power: 100, snap: pvpSnap(G.pd), wins: 0, losses: 0 }; heroOpen('u9')",
  buddy: 'buddyOpen()', plazaList: "$('#title').hidden = true; $('#plazaListBody').innerHTML = " + LONG + "; $('#plazaList').hidden = false", pack: "const d = loadGame(); d.pack = { seen: Date.now() }; localStorage.setItem(SAVEKEY, JSON.stringify(d)); packOpen()", daily: 'dailyOpen()', cloud: 'cloudOpen()', share: 'shareOpen()', momq: "$('#title').hidden = true; " + PD + 'momOpen()', dadq: "$('#title').hidden = true; " + PD + 'dadOpen()',
  notes: 'notesOpen(NOTES.slice(0, 2))', teaser: "teaseOpen('ch12')", seasonModal: 'seasonRewardsOpen()', accGate: 'accBoxShow(true)', pvpNick: "$('#pvpNick').hidden = false", cpk: PD + 'cardPackOpen()', forge: "lobbyMenu('equip'); forgeOpen(G.pd.eq.weapon, false)", smith: "lobbyMenu('equip'); smithOpen('weapon')",
  nb11: "$('#title').hidden = true; " + PD + "playCut([CH11_ENDING.find(s => s.play)], () => { G.state = 'title'; })",
};
const open = async (page, k) => {
  await page.reload(); await page.waitForTimeout(150); await page.evaluate(MOCK_SB); await page.evaluate(() => { document.querySelectorAll('.ovl').forEach(e => { if (e.id !== 'title') e.hidden = true; }); });
  await page.evaluate(WINS[k]); await expect(page.locator('#' + k)).toBeVisible(); await page.waitForTimeout(120);
};
/** 창을 끝까지 넘긴 뒤 X 자리를 잼 */
const look = (page, k) => page.evaluate(id => {
  const W = document.getElementById(id), X = [...W.querySelectorAll('.xbtn')].filter(x => /** @type {HTMLElement} */ (x).offsetParent !== null || getComputedStyle(x).position === 'absolute'), box = id === 'cpk' ? W : W.querySelector('.panel,.dbox,.fgbox,.xbox,.nbp') || W;
  for (const e of [W, ...W.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 1e5;
  const x = X[0] && X[0].getBoundingClientRect(), b = box.getBoundingClientRect(), hit = x && document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2);
  return { n: X.length, w: x && x.width, h: x && x.height, top: x && x.top - b.top, right: x && b.right - x.right, vy: x && Math.min(x.top, innerHeight - x.bottom), vx: x && Math.min(x.left, innerWidth - x.right), hit: !!(hit && X[0].contains(hit)), old: [...W.querySelectorAll('button')].filter(q => /** @type {HTMLElement} */ (q).offsetParent !== null && ['닫기', '끝내기'].includes((q.textContent || '').trim())).length, wide: box.scrollWidth - box.clientWidth };
}, k);

for (const [w, h] of [[360, 640], [740, 360]]) test(`모든 창: 끝까지 넘겨도 오른쪽 위 X 가 보이고 눌리고, 아래 「닫기」는 없음 (${w}×${h})`, async ({ page }) => {
  test.setTimeout(150000); await page.setViewportSize({ width: w, height: h }); const errs = []; page.on('pageerror', e => errs.push(e.message)); await withSave(page, URL_MAIN, SAVE);
  for (const k of Object.keys(WINS)) {
    await open(page, k); const m = await look(page, k), at = `${k} ${JSON.stringify(m)}`;
    expect(m.n, at).toBe(1); expect(Math.min(m.w, m.h), at).toBeGreaterThanOrEqual(34); expect(Math.min(m.vx, m.vy), at).toBeGreaterThanOrEqual(0); expect(m.top, at).toBeLessThan(40); expect(m.right, at).toBeLessThan(30); expect(m.right, at).toBeGreaterThanOrEqual(6); expect(m.hit, at).toBe(true); expect(m.old, at).toBe(0); expect(m.wide, at).toBeLessThanOrEqual(1);
    await page.locator(`#${k} .xbtn`).click(); await expect(page.locator('#' + k), k).toBeHidden();
  }
  expect(errs).toEqual([]);
});

test('로비 시트에도 X · PC 에선 Esc 로 맨 위 창부터 닫힘 · 받은 보상·소식의 「확인」은 아래에 늘 보임', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 }); await withSave(page, URL_MAIN, SAVE); await page.evaluate(MOCK_SB);
  for (const k of ['play', 'dg', 'shop', 'soc', 'set', 'rew']) {
    await page.evaluate(s => sheetShow(s), k); const X = page.locator(`#tsheet .tsp[data-nav="${k}"] .xbtn`); await expect(X).toHaveCount(1); await page.waitForTimeout(260);
    const y = await page.evaluate(s => { const p = document.querySelector(`#tsheet .tsp[data-nav="${s}"]`); for (let e = /** @type {any} */ (p); e && e.id !== 'title'; e = e.parentElement) e.scrollTop = 1e5; const x = p.querySelector('.xbtn').getBoundingClientRect(); return Math.min(x.top, innerHeight - x.bottom); }, k); expect(y, k).toBeGreaterThanOrEqual(0);
    await X.click(); await expect(page.locator('#tsheet')).toBeHidden();
  }
  await page.evaluate(() => { cloudOpen(); itdOpen('starstick'); }); await page.keyboard.press('Escape'); await expect(page.locator('#itd')).toBeHidden(); await expect(page.locator('#cloud')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('#cloud')).toBeHidden();
  await page.evaluate(() => notesOpen(NOTES.slice(0, 2))); const f = await page.evaluate(() => { const b = document.querySelector('.notesbox').getBoundingClientRect(), o = document.querySelector('#notesX').getBoundingClientRect(); return [b.bottom - o.bottom, o.left - b.left, innerHeight - o.bottom]; });
  expect(f[0]).toBeGreaterThanOrEqual(12); expect(f[1]).toBeGreaterThanOrEqual(10); expect(f[2]).toBeGreaterThan(0);
});
