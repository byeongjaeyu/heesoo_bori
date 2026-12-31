// 이야기 (12/24 사용자: 「1~8장 스토리도 9·10장처럼 · 직접 돌려 보고」)
import { test, expect, withSave, enterZone, URL_MAIN } from './fixtures.mjs';
const C = { zone: 0, cleared: 1, intro: 1, seen: {} };
const ALL = { lv: 50, cleared: 3, boriJoined: true, ch2: C, ch3: C, ch4: C, ch5: C, ch6: C, ch7: C, ch8: C, ch9: C, ch10: C, ch11: C };

/** 모든 장·던전 이야기를 처음부터 끝까지 빨리 돌림: 끝까지 가는지 · 글이 대화창을 안 넘는지 · 에러 없는지 */
async function runAll(page) {
  return page.evaluate(async () => {
    window.requestAnimationFrame = () => 0; saveGame = () => {}; sfx = () => {}; playBgm = () => {}; G.pd = loadGame(); const L = [], out = { n: 0, lines: 0, bad: [], over: [], note: 0 };
    for (const ch of CHAPTERS) if (ch) { const S = ch.story; L.push([ch.c + '장 프롤로그', S.prologue[1]]); for (const i in S.stages) { L.push([ch.c + '장 ' + i, S.stages[i][1]]); if (S.mid && S.mid[i]) for (const m of typeof S.mid[i][0] === 'string' ? [S.mid[i]] : S.mid[i]) L.push([ch.c + '장 중간 ' + m[0], m[1]]); } L.push([ch.c + '장 엔딩', S.ending[1]]); }
    for (const d in DUNGEONS) if (DUNGEONS[d].story) L.push(['던전 ' + d, DUNGEONS[d].story]);
    for (const [name, s] of L) {
      let done = false, g = 0, cur = null; playCut(typeof s === 'function' ? s() : s, () => { done = true; });
      while (!done && g++ < 5000) { G.time += 0.1; if (CUT.play) { updateCut(0.1); renderCut(); if (CUT.play) CUT.play.tick = () => true; } updateCut(0.1); updateDialog(0.1); if (done) break;
        if (!document.querySelector('#dlg').hidden && DLG.cur && DLG.cur !== cur) { cur = DLG.cur; out.lines++; DLG.shown = cur.text.length; updateDialog(0.01); renderCut(); if (CUT.A.note) out.note++; const b = document.querySelector('#dlgBox') || document.querySelector('#dlg'), r = b.getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.top < innerHeight * 0.4 || b.scrollHeight > b.clientHeight + 2) out.over.push(name + ' · ' + cur.text.slice(0, 24) + ' ' + [Math.round(r.top), Math.round(r.bottom), b.scrollHeight, b.clientHeight]); }
        if (cur && g % 3 === 0) { DLG.shown = cur.text.length; const o = /** @type {any} */ (document.querySelector('#dlgOpts button')); if (o) o.click(); else dlgTap(); } }
      if (!done) { out.bad.push(name); endCut(); } out.n++;
    }
    return out;
  });
}
for (const [lang, locale] of [['ko', 'ko-KR'], ['en', 'en-US']]) test('모든 이야기를 처음부터 끝까지 돌림: 멈추지 않고, 글이 대화창을 안 넘음 (' + lang + ')', async ({ page }) => {
  test.setTimeout(120000); const errs = []; page.on('pageerror', e => errs.push(String(e))); await page.setViewportSize({ width: 360, height: 659 });
  await withSave(page, URL_MAIN, ALL); if (lang === 'en') { await page.evaluate(() => localStorage.setItem('hb_lang', 'en')); await page.reload(); await page.waitForTimeout(400); expect(await page.evaluate(() => tt('chapters/ch2.99'))).toMatch(/^[\x20-\x7e]+$/); }
  const r = await runAll(page); expect(errs).toEqual([]); expect(r.bad).toEqual([]); expect(r.over).toEqual([]);
  expect(r.n).toBeGreaterThan(60); expect(r.lines).toBeGreaterThan(600); expect(r.note).toBeGreaterThan(30); // 메모지·계획표·각서
});

test('1장 구역 이야기: 첫 회차에 문을 지나 들어갈 때 한 번만', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 8, cleared: 0, boriJoined: true, zone: 0 }); await enterZone(page, 0);
  const go = z => page.evaluate(z => { G.bossDefeated = true; startZone(z); return [G.state, G.zone, !!(G.pd.ch1 && G.pd.ch1.seen && G.pd.ch1.seen[z])]; }, z);
  expect(await go(1)).toEqual(['cut', 1, true]); expect(await page.evaluate(() => CUT.scene)).toBe('p1magic');
  await page.evaluate(() => endCut()); await page.waitForFunction(() => G.state === 'play');
  expect(await page.evaluate(() => { startZone(0); return G.state; })).toBe('play'); // 다시 와도 또 안 나옴
  expect((await go(1))[0]).toBe('play');
  expect((await go(2))[0]).toBe('cut'); await page.evaluate(() => endCut()); await page.waitForFunction(() => G.state === 'play');
  // 로비에서 이어 하기(문을 안 지남)·2회차에는 안 나옴
  expect(await page.evaluate(() => { startZone(3); return G.state; })).toBe('play');
  expect(await page.evaluate(() => { G.pd.cleared = 1; G.pd.ch1 = {}; startZone(2); G.bossDefeated = true; startZone(3); return G.state; })).toBe('play');
});

test('보리를 다시 만날 때: 머리띠를 물고 옴', async ({ page }) => {
  await withSave(page, URL_MAIN, { lv: 3, guide: 99, boriJoined: false }); await page.evaluate(() => { G.pd = loadGame(); calcStats(); startZone(0); document.querySelector('#title').hidden = true; });
  await expect(page.locator('#dlg')).toBeVisible({ timeout: 9000 }); const seen = [];
  for (let i = 0; i < 30 && await page.evaluate(() => !document.querySelector('#dlg').hidden); i++) { seen.push(await page.evaluate(() => { const t = DLG.cur.text; DLG.shown = t.length; dlgTap(); return t; })); await page.waitForTimeout(40); }
  expect(seen[0]).toContain('보리야!!! 어디 갔었어'); expect(seen.join(' ')).toContain('새로 산 머리띠'); expect(await page.evaluate(() => [G.pd.boriJoined, G.state])).toEqual([true, 'play']);
});
