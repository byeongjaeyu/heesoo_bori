// 공용 숫자(core/rules.js)가 게임 쪽 값·보상과 맞는지
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

describe('core/rules.js ↔ 게임', () => {
  test('레벨·강화 상한 = 서버 검사 상한', () => {
    expect(g.RULES.snapMax.lv).toBe(g.MAX_LV); expect(g.RULES.save.lv).toBe(g.MAX_LV);
    expect(g.RULES.snapMax.enh).toBe(g.BRK_MAX); expect(g.RULES.snapMax.tenh).toBe(g.BRK_MAX); expect(g.RULES.save.enh).toBe(g.BRK_MAX);
  });
  test('랭킹 스냅샷 전투력 = powerOf(스냅샷) (서버 hb_power 가 스냅샷으로 계산)', () => {
    const pd = fresh({ lv: 40, boriJoined: true }); pd.sk = { fist: 3, smash: 4, nag: 2, flash: 1, menhera: 2 };
    const { snap, power } = g.pvpSnap();
    expect(Math.abs(g.powerOf(snap) - power)).toBeLessThanOrEqual(2); // 스냅샷은 치명·이동을 소수 둘째 자리로 반올림
    for (const [k, v] of Object.entries(g.RULES.snapMax)) if (typeof snap[k] === 'number') expect(snap[k], k).toBeLessThanOrEqual(v);
  });
  test('한 번에 받는 보상은 서버 세이브 검사 기본 한도 안 (넘으면 정상 유저가 거절당함)', () => {
    const S = g.RULES.save, big = [];
    for (const m of g.LOOP_MS) for (const [k, v] of m.r) big.push([k, v, '회차 ' + m.n]);
    big.push(['stones', g.PACK.stones, '뉴비 패키지'], ['auto', g.PACK.auto, '뉴비 패키지'], ['stones', g.PACK2.stones, '성장 패키지'], ['gold', g.PACK2.gold, '성장 패키지']);
    for (const r of g.ATT_REWARDS || []) for (const [k, v] of Object.entries(r)) if (typeof v === 'number') big.push([k, v, '출석']);
    for (const [k, v, why] of big) {
      if (k === 'stones') expect(v, why).toBeLessThan(S.stones[0]);
      if (k === 'gold') expect(v, why).toBeLessThan(S.gold[0]);
      if (k === 'auto') expect(v, why).toBeLessThan(S.auto[0]);
    }
  });
});

describe('서버가 경매장에 올리는 장비 (RULES.auc.npcGear.pool)', () => {
  test('전설·신화 중 보스 전용·직업·퀘스트·시작 장비 뺀 거래 가능 장비와 같음', () => {
    const want = r => Object.keys(g.ITEMS).filter(id => { const it = g.ITEMS[id]; return it.rar === r && !it.bossOnly && !it.job && !it.quest && !it.start && g.tradableKey(id); }).sort();
    expect([...g.RULES.auc.npcGear.pool[3]].sort()).toEqual(want(3));
    expect([...g.RULES.auc.npcGear.pool[4]].sort()).toEqual(want(4));
  });
  test('불멸(12/19): 거래 가능한 불멸 장비 전부 · 하루 평균 1개 미만', () => {
    const want = Object.keys(g.ITEMS).filter(id => g.ITEMS[id].rar === 6 && g.tradableKey(id)).sort();
    expect(want.length).toBeGreaterThan(0);
    expect([...g.RULES.auc.npcGear.pool[6]].sort()).toEqual(want);
    expect(g.RULES.auc.npcGear.imm).toBeGreaterThan(0); expect(g.RULES.auc.npcGear.imm).toBeLessThan(1);
    expect(g.RULES.auc.npcGear.price[6][1]).toBeLessThanOrEqual(g.RULES.auc.maxPrice);
  });
});

describe('실제 결제 상품표 (RULES.pay, 12/21)', () => {
  test('상품 id 겹침 없음 · 가격 100원 이상 정수 · 지급은 pack1·pack2/stones/auto · 패키지는 한 번만', () => {
    const P = g.RULES.pay.products, ids = P.map(p => p[0]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(['off', 'test', 'live']).toContain(g.RULES.pay.mode);
    for (const [id, price, name, give, once] of P) {
      expect(Number.isInteger(price) && price >= 100, id).toBe(true);
      expect(typeof name === 'string' && name.length > 0 && name.length <= 100, id).toBe(true);
      expect([0, 1]).toContain(once);
      for (const [k, n] of give) { expect(['pack1', 'pack2', 'stones', 'auto'], id).toContain(k); expect(Number.isInteger(n) && n > 0, id).toBe(true); }
      if (id.startsWith('pack')) expect(once, id).toBe(1);
    }
  });
});
