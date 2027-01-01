import { describe, test, expect } from 'vitest';
import { g, fresh, withRandom } from './helpers.mjs';

describe('2장 (유료 바다낚시터)', () => {
  test('1장을 깨고 Lv30이 되면 열림', () => {
    expect(g.chOpen(fresh({ lv: 40, cleared: 0 }), 2)).toBe(false);
    expect(g.chOpen(fresh({ lv: 29, cleared: 3 }), 2)).toBe(false);
    expect(g.chOpen(fresh({ lv: 30, cleared: 1 }), 2)).toBe(true);
  });
  test('난이도: 2장 1회차 = 1장 10회차 수준(9단계)에서 시작해 2장 회차마다 오름, 1장은 그대로', () => {
    const pd = fresh({ lv: 30, cleared: 7 });
    expect(g.zoneL(pd, 0)).toBe(7); expect(g.zoneL(pd, 4)).toBe(9);
    pd.ch2 = { zone: 4, cleared: 2 }; expect(g.zoneL(pd, 6)).toBe(11);
  });
  test('2장 마지막 스테이지는 대물탕 (유료 낚시터에 갯바위 없음)', () => {
    expect(g.ZONES[7].name).toBe('대물탕'); expect(g.ZONES[6].next).toBe('대물탕');
    expect(g.ITEMS.rainboot.name).toBe('미끄럼방지 장화');
  });
  test('챕터별 진행도: 2장 스테이지로 옮겨도 1장 위치는 그대로', () => {
    const pd = fresh({ lv: 30, cleared: 1, zone: 2 });
    g.setCurZone(pd, 6); expect([pd.zone, pd.ch2.zone, pd.chap, g.curZone(pd)]).toEqual([2, 6, 2, 6]);
    g.setCurZone(pd, 1); expect([pd.zone, pd.ch2.zone, pd.chap, g.curZone(pd)]).toEqual([1, 6, 1, 1]);
  });
  test('예전 세이브(ch2·chap 없음)는 1장 스테이지로 이어짐', () => {
    const pd = fresh({ lv: 50, cleared: 49, zone: 3 }); delete pd.ch2; delete pd.chap;
    expect(g.curZone(pd)).toBe(3);
  });
  test('낚시 장비는 2장 보스 확정 드롭 + 2장부터 몬스터 전설 (12/25), 1장 몬스터는 안 줌 · 도감은 별도 세트', () => {
    fresh({ lv: 50, cleared: 20, boriJoined: true }); g.G.zone = 7;
    const sea = g.bookIds(g.BOOK_SETS.find(s => s.k === 'sea')), r3 = g.bookIds(g.BOOK_SETS.find(s => s.k === 'r3'));
    expect(sea.length).toBe(7); expect(r3.some(id => g.ITEMS[id].bossOnly)).toBe(false);
    for (const id of sea) { expect(g.fieldIds(1, 3)).not.toContain(id); expect(g.fieldIds(2, 3)).toContain(id); }
    const drops = ['truck', 'breamking', 'bassgen', 'grouper'].flatMap(b => g.MONS[b].drops); expect(drops.sort()).toEqual([...sea].sort());
  });
});

describe('3장 (사직 야구장)', () => {
  test('2장을 깨고 Lv50이면 열림', () => {
    expect(g.chOpen(fresh({ lv: 50, cleared: 5 }), 3)).toBe(false);
    const pd = fresh({ lv: 49, cleared: 5 }); pd.ch2 = { zone: 4, cleared: 1 }; expect(g.chOpen(pd, 3)).toBe(false);
    pd.lv = 50; expect(g.chOpen(pd, 3)).toBe(true);
  });
  test('난이도: 3장 1회차 = 20단계(1장 약 15회차), 장별 진행도 따로', () => {
    const pd = fresh({ lv: 50, cleared: 20, zone: 1 }); pd.ch2 = { zone: 6, cleared: 3 };
    expect(g.zoneL(pd, 8)).toBe(20);
    g.setCurZone(pd, 10); expect([pd.zone, pd.ch2.zone, pd.ch3.zone, pd.chap, g.curZone(pd)]).toEqual([1, 6, 10, 3, 10]);
    pd.ch3.cleared = 2; expect(g.zoneL(pd, 11)).toBe(22);
  });
  test('응원 장비 7종은 3장 보스 확정 드롭 전용, 도감 세트는 낚시와 따로', () => {
    const park = g.bookIds(g.BOOK_SETS.find(s => s.k === 'park')), sea = g.bookIds(g.BOOK_SETS.find(s => s.k === 'sea'));
    expect(park.length).toBe(7); expect(sea.length).toBe(7); expect(park.some(id => sea.includes(id))).toBe(false);
    const drops = ['cutking', 'chickboss', 'cheerleader', 'raincloud'].flatMap(b => g.MONS[b].drops); expect(drops.sort()).toEqual([...park].sort());
  });
});

describe('4장 (결혼 대작전)', () => {
  test('3장을 깨고 Lv50이면 열림', () => {
    const pd = fresh({ lv: 50, cleared: 5 }); pd.ch2 = { zone: 4, cleared: 1 }; expect(g.chOpen(pd, 4)).toBe(false);
    pd.ch3 = { zone: 8, cleared: 1 }; expect(g.chOpen(pd, 4)).toBe(true);
  });
  test('ZONES 12~15 = 4장, 난이도 24단계부터, 장별 진행도 따로', () => {
    expect([12, 13, 14, 15].map(z => g.zoneCh(z))).toEqual([4, 4, 4, 4]); expect(g.zoneCh(11)).toBe(3);
    const pd = fresh({ lv: 50, cleared: 20 }); pd.ch3 = { zone: 9, cleared: 2 };
    expect(g.zoneL(pd, 12)).toBe(24);
    g.setCurZone(pd, 14); expect([pd.ch3.zone, pd.ch4.zone, pd.chap, g.curZone(pd)]).toEqual([9, 14, 4, 14]);
  });
  test('몬스터·보스 정의·스프라이트·보스 AI가 다 있음', () => {
    for (const z of [12, 13, 14, 15]) { const Z = g.ZONES[z]; for (const [m] of Z.mons) expect(g.MONS[m]).toBeTruthy(); expect(g.MONS[Z.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[Z.boss].ai]).toBe('function'); }
  });
  test('웨딩 준비 장비 7종 = 4장 보스 확정 드롭, 도감 세트 따로 · 웨딩 세트(전직)는 빠짐', () => {
    const wed = g.bookIds(g.BOOK_SETS.find(s => s.k === 'wed')); expect(wed.length).toBe(7);
    const drops = ['feeking', 'parrot', 'tuxboss', 'gamelord'].flatMap(b => g.MONS[b].drops); expect(drops.sort()).toEqual([...wed].sort());
    for (const id of ['bouquet', 'wdress', 'veil']) expect(wed.includes(id)).toBe(false);
  });
  test('웨딩 준비 세트: 7개 모두 착용하면 공격·방어·HP +15% 더 (도감 세트 +6%와 따로)', () => {
    const S = g.EQ_SETS.find(x => x.k === 'wed4'); expect([...S.ids].sort()).toEqual([...g.bookIds(g.BOOK_SETS.find(s => s.k === 'wed'))].sort());
    const stat = pd => { g.G.pd = pd; g.G.P = null; g.calcStats(); return { ...g.G.st }; };
    const pd = fresh({ lv: 50, boriJoined: true }); for (const id of S.ids) { pd.inv[id] = 1; pd.book = pd.book || {}; pd.book[id] = 1; }
    const wearAll = () => { pd.eq = Object.assign(pd.eq, { weapon: 'ringbox', hat: 'pearlpin', armor: 'dress2', shoes: 'heels', bag: 'envbag' }); pd.beq = { bcloth: 'b_tux', btoy: 'toy_ring' }; };
    wearAll(); pd.beq.btoy = null; const six = stat(pd); expect(g.eqSetN(pd, S)).toBe(6);
    wearAll(); const all = stat(pd); expect(g.eqSetN(pd, S)).toBe(7);
    expect(all.atk).toBeGreaterThan(six.atk * 1.12); expect(all.def).toBeGreaterThan(six.def * 1.12); expect(all.hp).toBeGreaterThan(six.hp * 1.12);
  });
});

describe('장 등록부 (src/chapters/chN.js → regChapter)', () => {
  test('1~12장이 순서대로 등록, 스테이지 번호가 이어짐, 장마다 필요한 게 다 있음', () => {
    const cs = g.CHAPTERS.filter(Boolean); expect(cs.map(c => c.c)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(cs.map(c => g.CH_Z0[c.c])).toEqual([0, 4, 8, 12, 16, 20, 25, 29, 33, 37, 41, 45]); expect(g.ZONES.length).toBe(49);
    expect(cs.map(c => g.CH_BASE_L[c.c])).toEqual([0, 9, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56]);
    for (const ch of cs) {
      ch.zones.forEach((Z, i) => {
        const z = g.CH_Z0[ch.c] + i; expect(g.ZONES[z].name).toBe(Z.name);
        for (const [m] of Z.mons) expect(g.MONS[m], m).toBeTruthy();
        const B = g.MONS[Z.boss]; expect(B.boss).toBe(1); expect(typeof g.AI[B.ai], B.ai).toBe('function'); // 보스 패턴
        for (const [m] of Z.mons) expect(typeof g.AI[g.MONS[m].ai], m).toBe('function');
      });
      expect(Array.isArray(ch.story.prologue[1])).toBe(true); expect(Array.isArray(ch.story.ending[1])).toBe(true);
      for (const i of Object.keys(ch.story.stages)) { expect(+i).toBeGreaterThanOrEqual(0); expect(+i).toBeLessThan(ch.zones.length); }
      if (ch.c > 1) { expect(g.HAIRS.some(h => h.need === 'ch' + ch.c)).toBe(true); if (Object.values(ch.items || {}).some(it => it.bossOnly && !it.quest)) expect(g.BOOK_SETS.some(s => s.ch === ch.c && s.mul > 1)).toBe(true); expect(ch.ach.length).toBeGreaterThan(0); }
    }
  });
  test('장 클리어 헤어는 그 장을 깨야 열림', () => {
    const pd = fresh(); const H = g.HAIRS.find(h => h.need === 'ch3');
    expect(g.hairOk(pd, H)).toBe(false); pd.ch3 = { zone: 8, cleared: 1 }; expect(g.hairOk(pd, H)).toBe(true);
  });
});

describe('5장 (신혼여행 전날 밤 · 어린 시절)', () => {
  const ch4done = over => { const pd = fresh(Object.assign({ lv: 50, cleared: 5, boriJoined: true }, over)); pd.ch2 = { zone: 4, cleared: 1 }; pd.ch3 = { zone: 8, cleared: 1 }; pd.ch4 = { zone: 12, cleared: 1 }; return pd; };
  test('4장을 깨고 Lv50이면 열림 · ZONES 16~19 = 5장, 난이도 28단계부터 · 보리 없음', () => {
    const pd = ch4done(); expect(g.chOpen(pd, 5)).toBe(true); pd.ch4.cleared = 0; expect(g.chOpen(pd, 5)).toBe(false);
    expect([16, 17, 18, 19].map(z => g.zoneCh(z))).toEqual([5, 5, 5, 5]); expect(g.zoneL(pd, 16)).toBe(28);
    expect(g.CHAPTERS[5].kid).toBe(true); expect(g.CHAPTERS[5].noBori).toBe(true);
  });
  test('5·6장 스테이지 보스 확정 장비 (12/17): 5장 7종 · 6장 9종(렌즈·장갑 포함) · 도감 세트', () => {
    const drops = c => g.ZONES_ALL ? [] : Object.values(g.MONS).filter(m => m.boss && (m.drops || []).some(id => g.ITEMS[id].ch === c)).flatMap(m => m.drops);
    const d5 = drops(5), d6 = drops(6);
    expect(d5.length).toBe(7); expect(d6.length).toBe(9);
    expect(new Set(d5.map(id => g.ITEMS[id].slot)).size).toBe(7); expect(new Set(d6.map(id => g.ITEMS[id].slot)).size).toBe(9);
    for (const id of [...d5, ...d6]) { const it = g.ITEMS[id]; expect(it.rar).toBe(4); expect(it.bossOnly).toBe(1); expect(g.tradableKey(id)).toBe(true); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.k === 'kid5')).sort()).toEqual([...d5].sort());
    expect(g.bookIds(g.BOOK_SETS.find(s => s.k === 'honey6')).sort()).toEqual([...d6].sort());
    expect(g.ITEMS.h6_baguette.atk).toBeGreaterThan(g.ITEMS.k5_yoyo.atk); expect(g.ITEMS.k5_yoyo.atk).toBeGreaterThan(g.ITEMS.ringbox.atk);
    expect(g.ITEMS.woodplank.name).toBe('추억의 나무자재'); expect(g.ITEMS.handbag.name).not.toBe(g.ITEMS.woodplank.name);
  });
  test('추억의 나무자재: 4장 클리어 후 배달앱에서 하나만 (10만G), 판매·거래·분해·도감 제외', () => {
    const pd = ch4done({ gold: 250000 }); pd.ch4.cleared = 0; expect(g.woodBuyable(pd)).toBe(false); pd.ch4.cleared = 1;
    expect(g.buyWood(pd)).toBe(true); expect(pd.gold).toBe(150000); expect(g.woodBuyable(pd)).toBe(false); expect(g.buyWood(pd)).toBe(false);
    for (const id of [g.WOOD, g.SWORD]) { expect(g.tradableKey(id)).toBe(false); expect(g.BOOK_ALL.includes(id)).toBe(false); }
    g.G.pd = pd; expect(g.canDismantle(g.WOOD)).toBe(false);
    const n0 = g.bookStats(pd).n; g.ch5Sword(pd); expect(g.bookStats(pd).n).toBe(n0); // 나무칼도 도감 칸 수엔 안 셈
  });
  test('첫 회차 STAGE 17~18만 나무자재 필수, 나무칼을 받거나 한 번 깨면 자유', () => {
    const pd = ch4done(); expect(g.ch5NeedWood(pd, 16)).toBe(true); expect(g.ch5NeedWood(pd, 17)).toBe(true); expect(g.ch5NeedWood(pd, 18)).toBe(false); expect(g.ch5NeedWood(pd, 12)).toBe(false);
    pd.ch5 = { zone: 17, cleared: 0, sword: 1 }; expect(g.ch5NeedWood(pd, 16)).toBe(false);
    pd.ch5 = { zone: 16, cleared: 1 }; expect(g.ch5NeedWood(pd, 16)).toBe(false);
  });
  test('추억 보정: 5장 필드에서 나무자재를 들면 가진 가장 센 무기의 공격력, 밖에서는 나무자재 그대로', () => {
    const pd = ch4done({ gold: 1e6 }); g.buyWood(pd); pd.inv.starstick = 1; pd.enh = { starstick: 20 };
    const stat = (w, zone, state) => { pd.eq.weapon = w; g.G.pd = pd; g.G.zone = zone; g.G.world = { W: 1, H: 1 }; g.G.state = state; return g.calcStats().atk; };
    const mac = stat('starstick', 16, 'play'), woodIn = stat(g.WOOD, 16, 'play'), woodOut = stat(g.WOOD, 12, 'play'), woodLobby = stat(g.WOOD, 16, 'lobbyMenu');
    expect(woodIn).toBe(mac); expect(woodOut).toBeLessThan(mac * 0.6); expect(woodLobby).toBe(woodOut);
    expect(g.G.st.weapon.reach).toBe(g.ITEMS[g.WOOD].w.reach); // 무기 모양은 나무자재
    g.G.world = null; g.G.state = 'title';
  });
  test('STAGE 19 입장: 나무자재 → 기억을 되찾은 나무칼(초월, 맥북프로급) · 강화 이어받고 바로 착용 · 한 번만', () => {
    const pd = ch4done({ gold: 1e6 }); g.buyWood(pd); const wk = Object.keys(pd.inv).find(k => k.startsWith(g.WOOD)); pd.enh = { [wk]: 7 }; pd.eq.weapon = wk;
    expect(g.ch5Sword(pd)).toBe(true); expect(g.ch5Sword(pd)).toBe(false);
    expect(Object.keys(pd.inv).some(k => k.startsWith(g.WOOD))).toBe(false); expect(pd.eq.weapon.startsWith(g.SWORD)).toBe(true); expect(pd.enh[pd.eq.weapon]).toBe(7); expect(pd.ch5.sword).toBe(1);
    const S = g.ITEMS[g.SWORD], M = g.ITEMS.starstick; expect([S.rar, S.atk, S.crit]).toEqual([M.rar, M.atk, M.crit]);
  });
});

describe('6장 (신혼여행)', () => {
  const ch5done = () => { const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); for (const c of [2, 3, 4, 5]) pd['ch' + c] = { zone: g.CH_Z0[c], cleared: 1 }; return pd; };
  test('5장을 깨고 Lv50이면 열림 · ZONES 20~24 = 6장(스테이지 5개), 난이도 32단계부터 · 보리 같이 감', () => {
    const pd = ch5done(); expect(g.chOpen(pd, 6)).toBe(true); pd.ch5.cleared = 0; expect(g.chOpen(pd, 6)).toBe(false);
    expect([20, 21, 22, 23, 24].map(z => g.zoneCh(z))).toEqual([6, 6, 6, 6, 6]); expect(g.zoneL(pd, 20)).toBe(32);
    expect(g.isChLast(23)).toBe(false); expect(g.isChLast(24)).toBe(true);
    expect(g.CHAPTERS[6].noBori).toBeFalsy(); expect(g.CHAPTERS[6].kid).toBeFalsy();
    expect(Object.keys(g.CHAPTERS[6].story.stages).map(Number)).toEqual([1, 2, 3, 4]); // 스테이지 22~25 입장 이야기
  });
});

describe('7장 (신혼집 대소동, 12/18)', () => {
  const ch6done = () => { const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); for (const c of [2, 3, 4, 5, 6]) pd['ch' + c] = { zone: g.CH_Z0[c], cleared: 1 }; return pd; };
  test('6장을 깨고 Lv50이면 열림 · ZONES 25~28 = 7장(스테이지 4개), 난이도 36단계부터 · 보리 같이 감', () => {
    const pd = ch6done(); expect(g.chOpen(pd, 7)).toBe(true); pd.ch6.cleared = 0; expect(g.chOpen(pd, 7)).toBe(false);
    expect([25, 26, 27, 28].map(z => g.zoneCh(z))).toEqual([7, 7, 7, 7]); expect(g.zoneL(pd, 25)).toBe(36);
    expect(g.isChLast(27)).toBe(false); expect(g.isChLast(28)).toBe(true);
    expect(g.CHAPTERS[7].noBori).toBeFalsy(); expect(g.CHAPTERS[7].kid).toBeFalsy();
    expect(Object.keys(g.CHAPTERS[7].story.stages).map(Number)).toEqual([1, 2, 3]);
  });
  test('보스 확정 장비 9종(신화) · 도감 세트 home7 · 6장 장비보다 셈', () => {
    const ids = Object.keys(g.CHAPTERS[7].items); expect(ids.length).toBe(9);
    for (const k of ids) { const it = g.ITEMS[k]; expect([it.rar, it.bossOnly, it.ch]).toEqual([4, 1, 7]); }
    const drops = g.CHAPTERS[7].zones.flatMap(Z => g.MONS[Z.boss].drops); expect(drops.sort()).toEqual(ids.slice().sort());
    expect(g.bookIds(g.BOOK_SETS.find(s => s.k === 'home7')).sort()).toEqual(ids.slice().sort());
    expect(g.ITEMS.k7_pan.atk).toBeGreaterThan(g.ITEMS.h6_baguette.atk); expect(g.ITEMS.k7_apron.def).toBeGreaterThan(g.ITEMS.h6_knit.def);
  });
});

describe('8장 (명절 대작전, 12/22)', () => {
  const ch7done = () => { const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); for (const c of [2, 3, 4, 5, 6, 7]) pd['ch' + c] = { zone: g.CH_Z0[c], cleared: 1 }; return pd; };
  test('7장을 깨고 Lv50이면 열림 · ZONES 29~32 = 8장(스테이지 4개), 난이도 40단계부터 · 보리 같이 감', () => {
    const pd = ch7done(); expect(g.chOpen(pd, 8)).toBe(true); pd.ch7.cleared = 0; expect(g.chOpen(pd, 8)).toBe(false);
    expect([29, 30, 31, 32].map(z => g.zoneCh(z))).toEqual([8, 8, 8, 8]); expect(g.zoneL(pd, 29)).toBe(40);
    expect(g.isChLast(31)).toBe(false); expect(g.isChLast(32)).toBe(true); expect(g.CHAPTERS[8].noBori).toBeFalsy();
    expect(Object.keys(g.CHAPTERS[8].story.stages).map(Number)).toEqual([1, 2, 3]);
  });
  test('보스 확정 장비 9종(신화) · 도감 세트 holi8 · 7장 장비보다 셈', () => {
    const ids = Object.keys(g.CHAPTERS[8].items); expect(ids.length).toBe(9);
    for (const k of ids) { const it = g.ITEMS[k]; expect([it.rar, it.bossOnly, it.ch]).toEqual([4, 1, 8]); }
    const drops = g.CHAPTERS[8].zones.flatMap(Z => g.MONS[Z.boss].drops); expect(drops.sort()).toEqual(ids.slice().sort());
    expect(g.bookIds(g.BOOK_SETS.find(s => s.k === 'holi8')).sort()).toEqual(ids.slice().sort());
    expect(g.ITEMS.k8_turner.atk).toBeGreaterThan(g.ITEMS.k7_pan.atk); expect(g.ITEMS.k8_mompe.def).toBeGreaterThan(g.ITEMS.k7_apron.def);
  });
});

describe('9장 (보리의 비밀 외출, 12/23)', () => {
  const ch8done = () => { const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); for (const c of [2, 3, 4, 5, 6, 7, 8]) pd['ch' + c] = { zone: g.CH_Z0[c], cleared: 1 }; return pd; };
  test('8장을 깨고 Lv50이면 열림 · ZONES 33~36 = 9장(스테이지 4개), 난이도 44단계부터', () => {
    const pd = ch8done(); expect(g.chOpen(pd, 9)).toBe(true); pd.ch8.cleared = 0; expect(g.chOpen(pd, 9)).toBe(false);
    expect([33, 34, 35, 36].map(z => g.zoneCh(z))).toEqual([9, 9, 9, 9]); expect(g.zoneL(pd, 33)).toBe(44);
    expect(g.isChLast(35)).toBe(false); expect(g.isChLast(36)).toBe(true);
    expect(Object.keys(g.CHAPTERS[9].story.stages).map(Number)).toEqual([1, 2, 3]);
  });
  test('앞의 세 곳엔 보리가 없고, 마지막은 보리를 직접 움직임 (다른 장은 그대로)', () => {
    expect([33, 34, 35, 36].map(z => g.zoneNoBori(z))).toEqual([true, true, true, true]); expect([33, 34, 35, 36].map(z => !!g.ZONES[z].asBori)).toEqual([false, false, false, true]);
    expect([0, 4, 20, 25, 29, 32].some(z => g.zoneNoBori(z))).toBe(false); expect(g.zoneNoBori(16)).toBe(true); // 5장 어린 시절
    expect(g.boriNow()).toBe(false); // 필드 밖(랭킹 스냅샷·로비)에선 늘 꺼져 있음
  });
  test('보리 기술 네 가지: 이름·설명·아이콘이 다 있고 설명 숫자가 스킬 레벨에 따라 오름', () => {
    expect(Object.keys(g.BORI_FORM)).toEqual(['smash', 'nag', 'flash', 'menhera']);
    for (const [k, F] of Object.entries(g.BORI_FORM)) { expect(F.bori, k).toBe(1); expect(F.name && F.short && F.ex && F.color, k).toBeTruthy(); expect(g.ICONS[F.icon], k).toBeTruthy(); expect(F.desc(1, false), k).not.toBe(F.desc(4, false)); expect(F.desc(4, false), k).toMatch(/\d/); }
  });
  test('보스 확정 장비 9종(신화) · 도감 세트 bori9 · 8장 장비보다 셈', () => {
    const ids = Object.keys(g.CHAPTERS[9].items); expect(ids.length).toBe(9);
    for (const k of ids) { const it = g.ITEMS[k]; expect([it.rar, it.bossOnly, it.ch]).toEqual([4, 1, 9]); }
    const drops = g.CHAPTERS[9].zones.flatMap(Z => g.MONS[Z.boss].drops); expect(drops.sort()).toEqual(ids.slice().sort());
    expect(g.bookIds(g.BOOK_SETS.find(s => s.k === 'bori9')).sort()).toEqual(ids.slice().sort());
    expect(g.ITEMS.o9_brush.atk).toBeGreaterThan(g.ITEMS.k8_turner.atk); expect(g.ITEMS.o9_coat.def).toBeGreaterThan(g.ITEMS.k8_mompe.def); expect(g.ITEMS.toy_yut9.bdmg).toBeGreaterThan(g.ITEMS.toy_pouch8.bdmg);
  });
});

describe('10장 (에버랜드, 이번엔 셋이서, 12/24)', () => {
  test('9장을 깨고 Lv50이면 열림 · ZONES 37~40 = 10장, 난이도 48단계부터 · 사진 장수가 이어짐(0 → 98)', () => {
    const C = z => ({ zone: z, cleared: 1 }), pd = fresh({ lv: 50, cleared: 5, boriJoined: true, ch2: C(4), ch3: C(8), ch4: C(12), ch5: C(16), ch6: C(20), ch7: C(25), ch8: C(29), ch9: C(33) });
    expect(g.chOpen(pd, 10)).toBe(true); pd.ch9.cleared = 0; expect(g.chOpen(pd, 10)).toBe(false);
    expect([37, 38, 39, 40].map(z => g.zoneCh(z))).toEqual([10, 10, 10, 10]); expect(g.zoneL(pd, 37)).toBe(48);
    expect([37, 38, 39, 40].map(z => g.ZONES[z].photo)).toEqual([[0, 27], [27, 55], [55, 81], [81, 98]]);
  });
  test('보스 확정 장비 9종: 부위마다 하나 · 9장보다 셈 · 도감 세트 +12%', () => {
    const ids = [37, 38, 39, 40].flatMap(z => g.MONS[g.ZONES[z].boss].drops); expect(ids.length).toBe(9); expect(new Set(ids.map(id => g.ITEMS[id].slot)).size).toBe(9);
    for (const id of ids) { const it = g.ITEMS[id]; expect([it.rar, it.bossOnly, it.ch]).toEqual([4, 1, 10]); }
    const S = g.BOOK_SETS.find(s => s.k === 'photo10'); expect(g.bookIds(S).sort()).toEqual([...ids].sort()); expect(S.mul).toBe(1.12);
    expect(g.ITEMS.p10_stick.atk).toBeGreaterThan(g.ITEMS.o9_brush.atk); expect(g.ITEMS.p10_sweat.def).toBeGreaterThan(g.ITEMS.o9_coat.def);
  });
});
