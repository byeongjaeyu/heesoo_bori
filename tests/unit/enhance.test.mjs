import { describe, test, expect } from 'vitest';
import { g, fresh, withRandom, expectedEnhCost } from './helpers.mjs';

describe('강화 확률표', () => {
  test('+0~+24 각 단계 확률이 정의돼 있고 합이 1 이하', () => {
    expect(g.ENH_MAX).toBe(25);
    for (const arr of [g.ENH_P, g.ENH_DOWN, g.ENH_DEST]) expect(arr).toHaveLength(25);
    for (let l = 0; l < 25; l++) expect(g.ENH_P[l] + g.ENH_DOWN[l] + g.ENH_DEST[l]).toBeLessThanOrEqual(1);
  });
  test('0→+25 기대 비용 약 500만G, +20 약 52만G, +17 약 15만G', () => {
    expect(expectedEnhCost(25)).toBeGreaterThan(4.6e6); expect(expectedEnhCost(25)).toBeLessThan(5.4e6);
    expect(expectedEnhCost(20)).toBeGreaterThan(4.5e5); expect(expectedEnhCost(20)).toBeLessThan(6e5);
    expect(expectedEnhCost(17)).toBeGreaterThan(1.2e5); expect(expectedEnhCost(17)).toBeLessThan(1.8e5);
  });
  test('강화석을 매번 써도: 골드 약 128만G + 강화석 약 2,700개 (+20 이상 강화석 50~200개)', () => {
    expect([20, 21, 22, 23, 24].map(g.enhStoneCost)).toEqual([50, 80, 120, 160, 200]);
    const gold = expectedEnhCost(25, { stone: true }), stones = expectedEnhCost(25, { stone: true, cost: g.enhStoneCost });
    expect(gold).toBeGreaterThan(1.1e6); expect(gold).toBeLessThan(1.5e6);
    expect(stones).toBeGreaterThan(2400); expect(stones).toBeLessThan(3000);
  });
  test('파괴 시 +20 미만은 +12, +20 이상은 +17로', () => {
    expect(g.enhReset(15)).toBe(12); expect(g.enhReset(22)).toBe(17);
  });
});

describe('tryEnhance', () => {
  test('희수 5부위 + 보리 2부위 모두 강화되고 서로 독립', () => {
    const pd = fresh({ gold: 1e9, boriJoined: true });
    pd.inv.toy_bone = 1; pd.beq.btoy = 'toy_bone'; pd.inv.b_pad = 1; pd.beq.bcloth = 'b_pad';
    for (const sl of [...g.SLOTS, ...g.BSLOTS]) withRandom(0, () => g.tryEnhance(false, sl));
    for (const sl of [...g.SLOTS, ...g.BSLOTS]) expect(pd.enh[g.enhTarget(sl)]).toBe(1);
  });
  test('성공(up)·유지(keep) 모두 골드 차감', () => {
    const pd = fresh({ gold: 10000 }); const id = pd.eq.weapon;
    const r1 = withRandom(0, () => g.tryEnhance(false, 'weapon'));
    expect(r1.res).toBe('up'); expect(pd.gold).toBe(10000 - g.enhCost(0));
    pd.enh[id] = 5; const before = pd.gold; const r2 = withRandom(0.9999, () => g.tryEnhance(false, 'weapon'));
    expect(r2.res).toBe('keep'); expect(pd.enh[id]).toBe(5); expect(pd.gold).toBe(before - g.enhCost(5));
  });
  test('+25에서는 더 강화되지 않음', () => {
    const pd = fresh({ gold: 1e9 }); pd.enh[pd.eq.weapon] = 25;
    expect(g.tryEnhance(false, 'weapon')).toBeFalsy(); expect(pd.enh[pd.eq.weapon]).toBe(25);
  });
  test('파괴되면 리셋 단계로 떨어지고 장비는 남음 (장비 레벨·재료는 그대로)', () => {
    const pd = fresh({ gold: 1e9 }); pd.inv.aurorapad = 1; pd.eq.armor = 'aurorapad'; const id = pd.eq.armor; pd.enh[id] = 22; pd.ilv[id] = 1; pd.iexp[id] = 1;
    // 굴림 순서: 성공 → 하락 → 파괴 → 유지. 파괴 구간 한가운데 값
    const o = g.enhOdds(22, false); const r = withRandom(o.p + o.dn + o.ds / 2, () => g.tryEnhance(false, 'armor'));
    expect(r.res).toBe('boom'); expect(pd.enh[id]).toBe(17); expect(pd.inv[id]).toBe(1);
    expect(pd.ilv[id]).toBe(1); expect(pd.iexp[id]).toBe(1);
  });
  test('강화 효과: 무기 +10 = 공격 +25, 치명 +10%', () => {
    const pd = fresh(); g.calcStats(); const a0 = g.G.st.atk, c0 = g.G.st.crit;
    pd.enh[pd.eq.weapon] = 10; g.calcStats();
    expect(g.G.st.atk - a0).toBe(25); expect(g.G.st.crit - c0).toBeCloseTo(0.1);
  });
  test('강화석 사용 시 파괴 대신 하락(saved)', () => {
    const pd = fresh({ gold: 1e9, stones: 500 }); pd.inv.aurorapad = 1; pd.eq.armor = 'aurorapad'; const id = pd.eq.armor; pd.enh[id] = 22;
    const o = g.enhOdds(22, true); const r = withRandom(o.p + o.dn + o.ds / 2, () => g.tryEnhance(true, 'armor'));
    if (o.ds) { expect(r.res).toBe('saved'); expect(pd.enh[id]).toBe(21); }
  });
  test('+22에서 강화석이 120개 미만이면 강화석 강화 불가, 쓰면 120개 차감', () => {
    const pd = fresh({ gold: 1e9, stones: 119 }); pd.inv.cap_tiara = 1; pd.eq.hat = 'cap_tiara'; pd.enh[pd.eq.hat] = 22;
    expect(g.tryEnhance(true, 'hat')).toBeNull();
    pd.stones = 120; expect(g.tryEnhance(true, 'hat')).toBeTruthy(); expect(pd.stones).toBe(0);
  });
  test('등급별 강화 한도: 일반 +10 · 희귀 +15 · 영웅 +20 · 전설 +25 · 신화↑ 돌파 +30, 예전에 넘긴 단계는 그대로', () => {
    expect(g.ENH_CAP).toEqual([10, 15, 20, 25, 25, 25]);
    const pd = fresh({ gold: 1e9, stones: 1e5 }); pd.inv.umbrella = 1; pd.eq.weapon = 'umbrella';
    expect(g.enhCap('umbrella')).toBe(15); expect(g.brkOk('umbrella')).toBe(false); expect(g.enhTop('umbrella')).toBe(15);
    pd.enh.umbrella = 14; expect(withRandom(0, () => g.tryEnhance(false, 'weapon')).to).toBe(15);
    expect(g.tryEnhance(false, 'weapon')).toBeNull(); expect(g.tryEnhance(true, 'weapon')).toBeNull();
    pd.enh.umbrella = 25; expect(g.tryEnhance(false, 'weapon')).toBeNull(); expect(g.tryBreak('weapon')).toBeNull(); expect(pd.enh.umbrella).toBe(25);
    expect(g.enhTop('fist')).toBe(10); expect(g.enhTop('starstick')).toBe(30); expect(g.brkOk('starstick')).toBe(true);
    // 지금 직업의 대표 장비는 초월 취급 (응원단장 응원봉 = 영웅)
    const lsr = g.ITEMS.lightstick.rar; expect(g.enhTop('lightstick')).toBe(g.ENH_CAP[lsr] === 25 && lsr >= 4 ? 30 : g.ENH_CAP[lsr]);
    pd.job = 'cheer'; expect(g.enhTop('lightstick')).toBe(30);
  });
  test('강화한 장비는 분해 불가', () => {
    const pd = fresh(); pd.inv.sneakers2 = 1; const id = Object.keys(g.ITEMS).find(k => g.ITEMS[k].slot === 'shoes' && !pd.inv[k]);
    pd.inv[id] = 1; expect(g.canDismantle(id)).toBe(true); pd.enh[id] = 1; expect(g.canDismantle(id)).toBe(false);
  });
});

describe('Phase 4: 장비 계층(T1~T6) · 장인의 기운 천장 · 강화 계승 · 6장 허니문 세트 · 시즌 2 선물', () => {
  test('gearTierOf: 등급별 T1~T6 계층 및 최대 강화/돌파 정보 반환', () => {
    const r2 = Object.keys(g.ITEMS).find(k => g.ITEMS[k].rar === 2);
    expect(g.gearTierOf('fist')).toMatchObject({ t: 1, tag: 'T1', cap: 10, top: 10, brk: false });
    expect(g.gearTierOf('umbrella')).toMatchObject({ t: 2, tag: 'T2', cap: 15, top: 15, brk: false });
    expect(g.gearTierOf(r2)).toMatchObject({ t: 3, tag: 'T3', cap: 20, top: 20, brk: false });
    expect(g.gearTierOf('lightstick')).toMatchObject({ t: 4, tag: 'T4', cap: 25, top: 25, brk: false });
    expect(g.gearTierOf('hm_beret')).toMatchObject({ t: 5, tag: 'T5', cap: 25, top: 30, brk: true });
    expect(g.gearTierOf('hm_selfie')).toMatchObject({ t: 6, tag: 'T6', cap: 25, top: 30, brk: true });
  });

  test('장인의 기운(Pity): 강화 실패 시 누적(+20/+25), 100% 시 랜덤 0.9999에도 확정 성공 후 0 리셋', () => {
    const pd = fresh({ gold: 1e9, stones: 1e5 });
    pd.inv.hm_selfie = 1; pd.eq.weapon = 'hm_selfie'; pd.enh.hm_selfie = 10;
    // 5연패 → +20 × 5 = 100%
    for (let i = 0; i < 5; i++) {
      pd.enh.hm_selfie = 10;
      const r = withRandom(0.9999, () => g.tryEnhance(false, 'weapon'));
      expect(r.res).toBe('keep');
    }
    expect(g.enhPityOf(pd, 'hm_selfie')).toBe(g.PITY_MAX);
    // 100% 상태에서는 r = 0.9999 여도 확정 성공 & pity 0 리셋
    const ok = withRandom(0.9999, () => g.tryEnhance(false, 'weapon'));
    expect(ok.res).toBe('up');
    expect(ok.to).toBe(11);
    expect(g.enhPityOf(pd, 'hm_selfie')).toBe(0);
  });

  test('한계 돌파(+25→+26)에도 장인의 기운(+15/실패) 누적 및 100% 확정 적용', () => {
    const pd = fresh({ gold: 1e9, stones: 1e6 });
    pd.inv.hm_selfie = 1; pd.eq.weapon = 'hm_selfie'; pd.enh.hm_selfie = 25;
    pd.pity = { hm_selfie: 85 };
    const f = withRandom(0.9999, () => g.tryBreak('weapon'));
    expect(f.res).toBe('keep');
    expect(g.enhPityOf(pd, 'hm_selfie')).toBe(100);
    const ok = withRandom(0.9999, () => g.tryBreak('weapon'));
    expect(ok.res).toBe('up');
    expect(ok.to).toBe(26);
    expect(g.enhPityOf(pd, 'hm_selfie')).toBe(0);
  });

  test('강화 계승(transferPlan / transferList / transferDo): 같은 부위 계단식 이전, 원본 +0, 비용 차감', () => {
    const pd = fresh({ gold: 1e8, stones: 5000 });
    pd.inv.lightstick = 1; pd.enh.lightstick = 18; // rar 2 (T3)
    pd.inv.hm_selfie = 1; pd.eq.weapon = 'hm_selfie'; // rar 5 (T6), gap 3 → penalty -3 → +15
    const list = g.transferList(pd, 'hm_selfie');
    expect(list.length).toBeGreaterThanOrEqual(1);
    const p = list[0];
    expect(p.fromId).toBe('lightstick');
    expect(p.nextEnh).toBe(15);
    expect(p.pen).toBe(3);
    expect(p.canPay).toBe(true);
    const g0 = pd.gold, s0 = pd.stones;
    const res = g.transferDo(pd, 'lightstick', 'hm_selfie');
    expect(res).toBeTruthy();
    expect(pd.enh.hm_selfie).toBe(15);
    expect(pd.enh.lightstick).toBe(0);
    expect(pd.gold).toBe(g0 - p.gold);
    expect(pd.stones).toBe(s0 - p.stones);
    // 이미 +15인데 원본이 +0이면 재계승 불가
    expect(g.transferPlan(pd, 'lightstick', 'hm_selfie')).toBeNull();
  });

  test('6장 유럽 허니문 5종 세트: 보스 드롭·도감(hm6)·단계별 세트 보너스(hm_set) 연동', () => {
    const ids = ['hm_selfie', 'hm_beret', 'hm_trench', 'hm_loafer', 'hm_carrier'];
    for (const id of ids) {
      expect(g.ITEMS[id]).toBeTruthy();
      expect(g.ITEMS[id].bossOnly).toBe(1);
      expect(g.ITEMS[id].ch).toBe(6);
    }
    const hmBook = g.BOOK_SETS.find(s => s.k === 'hm6');
    expect(hmBook).toBeTruthy();
    expect(g.bookIds(hmBook).sort()).toEqual(ids.slice().sort());
    const hmSet = g.EQ_SETS.find(s => s.k === 'hm_set');
    expect(hmSet).toBeTruthy();
    const pd = fresh();
    g.calcStats(); const baseAtk = g.G.st.atk;
    for (const id of ids) { pd.inv[id] = 1; pd.eq[g.ITEMS[id].slot] = id; }
    expect(g.eqSetN(pd, hmSet)).toBe(5);
    g.calcStats();
    expect(g.G.st.atk).toBeGreaterThan(baseAtk * 1.5);
  });

  test('시즌 2 리뉴얼 감사 선물(S2_GIFT): 1회 수령·재화/장어/칭호 지급·중복 불가', () => {
    const pd = fresh({ lv: 15, gold: 1000, stones: 50 });
    expect(g.s2GiftReady(pd)).toBe(true);
    g.saveGame();
    g.s2GiftClaim();
    const after = g.loadGame();
    expect(after.s2Gift).toBeGreaterThan(0);
    expect(after.stones).toBe(50 + g.S2_GIFT.stones);
    expect(after.gold).toBe(1000 + g.S2_GIFT.gold);
    expect(after.foods[g.S2_GIFT.food]).toBe(g.S2_GIFT.foodN);
    expect(after.ach[g.S2_GIFT.title]).toBeGreaterThan(0);
    expect(g.s2GiftReady(after)).toBe(false);
    // 재호출 시 중복 지급 없음
    const g1 = after.gold, s1 = after.stones;
    g.s2GiftClaim();
    const after2 = g.loadGame();
    expect(after2.gold).toBe(g1);
    expect(after2.stones).toBe(s1);
  });
});

