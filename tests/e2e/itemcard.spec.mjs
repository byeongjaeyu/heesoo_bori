import { test, expect, withSave, URL_MAIN } from './fixtures.mjs';

// 12/25 사용자 「템 아이콘 한번 클릭하면 템 상세가 떴으면 좋겠어, 템 아이콘 뜨는곳 전부」 (ui/itemcard.js)
const C = { zone: 0, cleared: 1, intro: 1, seen: {} }, CH = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => ['ch' + c, C]));
const SAVE = { lv: 50, cleared: 5, boriJoined: true, gold: 90000000, stones: 20000, inv: { fist: 1, starstick: 1, 'starstick#aaaa': 1, star_net: 1 }, enh: { starstick: 28, 'starstick#aaaa': 3 }, ref: { starstick: { n: 3, lines: [{ k: 'atkP', g: 3, v: 15, x: 1 }] } }, eq: { weapon: 'starstick', hat: 'visor', armor: 'hoodie', shoes: 'sneakers', bag: 'silverbag', lens: 'lens_clear', glove: 'glove_bare' }, ...CH };
const name = page => page.locator('#itd .itnm'), shut = async page => { await page.click('[data-itd="x"]'); await expect(page.locator('#itd')).toBeHidden(); };

test('장비 상세 창: 강화 카드·가방·도감·어디서 나와·세트 어디서든 그림을 누르면 뜸', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await withSave(page, URL_MAIN, SAVE); await page.evaluate(() => { lobbyMenu('equip'); });
  // 낀 장비 카드 그림
  await page.click('.eqdet .ic'); await expect(name(page)).toHaveText('단단한 맥북프로 +28'); await expect(page.locator('#itd .ittags')).toContainText('착용 중'); await expect(page.locator('#itd')).toContainText('공격력 +15%'); await expect(page.locator('#itd')).toContainText('1~3장 몬스터');
  // 여백·넘침
  const g = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), h = r('#itd .mhead'), b = r('#itdBody'), t = r('.ittop'), B = document.querySelector('#itdBody'), p = r('.itpanel'); return { top: t.top - h.bottom, l: t.left - b.left, r: b.right - t.right, over: B.scrollWidth - B.clientWidth, pt: p.top, pb: innerHeight - p.bottom }; });
  expect(g.top).toBeGreaterThanOrEqual(10); expect(g.l).toBeGreaterThanOrEqual(10); expect(g.r).toBeGreaterThanOrEqual(10); expect(g.over).toBeLessThanOrEqual(0); expect(g.pt).toBeGreaterThanOrEqual(0); expect(g.pb).toBeGreaterThanOrEqual(0);
  // 세트 조각을 누르면 그 장비로 넘어감 + Esc 로 닫힘(메뉴는 그대로)
  await page.click('#itd .itset [data-it="cap_tiara"]'); await expect(name(page)).toHaveText('티아라 볼캡'); await expect(page.locator('#itd .ittags')).toContainText('아직 없음');
  await page.keyboard.press('Escape'); await expect(page.locator('#itd')).toBeHidden(); await expect(page.locator('#menu')).toBeVisible();
  // 고른 부위 칸을 한 번 더
  await page.click('.eqpick [data-v="h:hat"]'); await expect(page.locator('#itd')).toBeHidden(); await page.click('.eqpick [data-v="h:hat"]'); await expect(page.locator('#itd')).toBeVisible(); await shut(page);
  await page.click('.eqpick [data-v="h:weapon"]');
  // 가방: 누르면 바로 아래 상세, 그 줄을 누르면 큰 창 — 같은 장비 두 개여도 누른 그 장비
  await page.click('[data-m="invsel"][data-v="starstick#aaaa"]'); await page.click('.invdet .ivtop'); await expect(name(page)).toHaveText('단단한 맥북프로 +3'); await expect(page.locator('#itd .invcmp')).toBeVisible(); await shut(page);
  // 도감 → 「가방에서 보기」
  await page.evaluate(() => { setMTab('book'); renderMenu(true); });
  await page.click('.bcell[data-it="star_net"]'); await expect(name(page)).toHaveText('별똥별 잠자리채'); await page.click('.itgo');
  await expect(page.locator('#itd')).toBeHidden(); await expect(page.locator('.invc.sel')).toHaveAttribute('data-v', 'star_net');
  // 어디서 나와? — 아직 없는 장비는 내 강화만큼 키웠을 때로 비교
  await page.evaluate(() => { setMTab('book'); renderMenu(true); }); await page.click('[data-m="bookseg"][data-v="loot"]'); await page.click('[data-m="lootat"][data-v="dstor"]');
  await page.click('.lcell >> nth=0'); await expect(page.locator('#itd .ittags')).toContainText('불멸'); await expect(page.locator('#itd')).toContainText('이 장비도 +25까지 강화했을 때예요'); await expect(page.locator('#itd')).toContainText('10번 던전');
  // 창을 열고 닫아도 세이브에 흔적이 없음
  expect(await page.evaluate(() => JSON.stringify([G.pd.enh, G.pd.ilv, G.pd.ref, G.pd.inv]).includes('#view'))).toBe(false);
});

test('장비 상세 창: 던전 입장 창·도장 교환소·경매장·1:1 교환 — 그 아래 버튼은 안 눌림', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, SAVE); await page.evaluate(() => { lobbyMenu('equip'); document.querySelector('#menu').hidden = true; dbossInfo('robo'); });
  await page.click('.dbit >> nth=0'); await expect(name(page)).toContainText('물걸레'); await expect(page.locator('.itgo')).toHaveCount(0); await shut(page); await expect(page.locator('#dboss')).toBeVisible();
  await page.evaluate(() => { document.querySelector('#dboss').hidden = true; walkLobby(); }); await page.click('[data-wk="tab"][data-v="shop"]');
  await page.click('.wkrow img[data-it] >> nth=0'); await expect(page.locator('#itd')).toBeVisible(); await shut(page); await expect(page.locator('#confirm')).toBeHidden();
  // 경매장: 남의 장비는 그 사람 강화·레벨·재련으로
  await page.evaluate(() => { document.querySelector('#walk').hidden = true; AUC.tab = 'browse'; AUC.cat = 'gear'; AUC.err = ''; AUC.list = [{ id: 'a1', def: 'star_net', rar: 5, slot: 'weapon', enh: 21, ilv: 3, ref: { lines: [{ k: 'atkP', g: 3, v: 14.2, x: 1 }] }, start: 1000, min: 1000, seller: '테브', ends: new Date(Date.now() + 9e6).toISOString(), bids: 0 }]; document.querySelector('#auc').hidden = false; aucRender(); });
  await page.click('#auc .aucc .ic'); await expect(name(page)).toHaveText('별똥별 잠자리채 +21'); await expect(page.locator('#itd')).toContainText('Lv.3'); await expect(page.locator('#itd')).toContainText('공격력 +14.2%'); await expect(page.locator('#itd .ittags')).not.toContainText('가방'); await shut(page);
  // 1:1 교환: 그림 = 상세, 그 안의 버튼 = 고르기
  await page.evaluate(() => { XC.partner = { nick: '테브', lv: 50, items: [{ id: 'q1', def: 'star_net', rar: 5, enh: 9, ilv: 0, ref: null }] }; AUC.tab = 'xchg'; aucRender(); });
  await page.click('.xcitem[data-v="q1"] img'); await expect(name(page)).toHaveText('별똥별 잠자리채 +9'); expect(await page.evaluate(() => XC.want.length)).toBe(0);
  await page.click('.itgo'); await expect(page.locator('#itd')).toBeHidden(); expect(await page.evaluate(() => XC.want)).toEqual(['q1']);
  await page.click('.xcitem[data-v="q1"] span'); expect(await page.evaluate(() => XC.want.length)).toBe(0); await expect(page.locator('#itd')).toBeHidden();
});
