import { describe, test, expect } from 'vitest';
import { g, fresh, withRandom } from './helpers.mjs';

describe('장비 드롭', () => {
  test('1회차에는 신화·초월이 안 나옴 (가장 높은 등급 굴림이 다 성공해도)', () => {
    fresh({ cleared: 0 }); g.G.zone = 3;
    for (let i = 0; i < 50; i++) { const { id } = withRandom(0, () => g.rollLoot(1)); expect(id).toBeTruthy(); expect(g.ITEMS[id].rar).toBeLessThanOrEqual(3); }
  });
  test('2회차부터 신화, 3회차부터 초월', () => {
    fresh({ cleared: 1 }); g.G.zone = 3;
    expect(g.ITEMS[withRandom(0, () => g.rollLoot(1)).id].rar).toBe(4);
    fresh({ cleared: 2 }); g.G.zone = 3;
    expect(g.ITEMS[withRandom(0, () => g.rollLoot(1)).id].rar).toBe(5);
  });
  test('확률보다 큰 값이 나오면 아무것도 안 떨어짐', () => {
    fresh(); expect(withRandom(0.5, () => g.rollLoot(1))).toBeNull();
  });
  test('일반 몬스터 기준 확률표 (1회차): 일반 1/80 … 전설 1/2000', () => {
    expect(g.DROP_RATE.map(r => Math.round(1 / r))).toEqual([80, 250, 800, 2000, 200000, 500000]);
    expect(g.DROP_MUL).toEqual({ normal: 1, elite: 5, boss: 25 });
  });
});

describe('신화·초월은 귀하게 (12/28 「신화도 잘 나오면 안 돼」)', () => {
  // 실제 세이브로 잰 시간당 굴림(마리 × 정예 5·보스 25 × 드롭 보너스)과 스테이지 보스 수 — 가장 센 희수 기준
  const HUNT_H = 120000, STORY_H = 47000, BOSS_H = 140, lm = 1.6;
  test('가장 센 희수가 한 시간 내내 돌려도 신화 1개 미만', () => {
    expect(HUNT_H * (g.DROP_RATE[4] + g.HUNT.gift)).toBeLessThan(1); expect(STORY_H * g.DROP_RATE[4] + BOSS_H * g.bossMythP(lm)).toBeLessThan(1);
  });
  test('초월은 신화보다 귀함 (모험)', () => {
    const myth = STORY_H * g.DROP_RATE[4] + BOSS_H * g.bossMythP(lm), sky = STORY_H * g.DROP_RATE[5] + BOSS_H * lm * (g.SKY_P.boss * 3 + g.SKY_P.last) / 4;
    expect(sky).toBeLessThan(myth * 0.6); expect(sky).toBeGreaterThan(0);
  });
});

describe('강화석 수입', () => {
  test('분해 강화석 1·2·4·10·25·60, 사냥 중 중복은 평균 0.5·1.5·4·10·25·60', () => {
    expect(g.STONE_YIELD).toEqual([1, 2, 4, 10, 25, 60, 150]); expect(g.DUP_YIELD).toEqual([0.5, 1.5, 4, 10, 25, 60, 150]);
  });
  test('엔드급(11회차+) 기대 강화석: 처치당 약 0.07~0.1개 (시간당 4,000마리 기준 약 280~400개)', () => {
    const pd = fresh({ cleared: 12, boriJoined: true }); g.G.zone = 3;
    // 확률표로 정확히 계산 (정예 비율 반영, 착용 중인 초월과 같은 등급은 장비 레벨 재료라 제외)
    const L = g.loopLv(), lm = g.loopMul(), elite = lm.elite || 0; let perKill = 0;
    for (let r = 0; r < 5; r++) { const p = g.DROP_RATE[r] * lm.item * ((1 - elite) * 1 + elite * g.DROP_MUL.elite); perKill += p * g.DUP_YIELD[r]; }
    expect(L).toBe(11.5); expect(perKill).toBeGreaterThan(0.07); expect(perKill).toBeLessThan(0.1);
  });
  test('11회차부터도 난이도는 계속 오름 (회차당 0.75단계), 드롭 배율은 상한 유지', () => {
    const at = cl => { fresh({ cleared: cl }); return [g.loopLv(), g.loopMul()]; };
    expect(at(10)[0]).toBe(10); expect(at(11)[0]).toBe(10.75); expect(at(50)[0]).toBe(40);
    expect(at(50)[1].hp).toBeGreaterThan(at(20)[1].hp); expect(at(50)[1].item).toBe(at(10)[1].item);
  });
  test('고회차 가속: 30단계까지는 그대로, 넘으면 체력 ×1.05·공격 ×1.03·골드 ×1.02씩 더 (풀강도 약 60회차에서 막힘)', () => {
    const at = cl => { g.G.zone = 0; fresh({ cleared: cl }); return g.loopMul(); };
    const a = at(36); expect(a.L).toBe(29.5); expect(a.hp).toBeCloseTo(1 + 1.3 * 29.5); expect(a.atk).toBeCloseTo(30.5);
    const b = at(50); expect(b.L).toBe(40);
    expect(b.hp).toBeCloseTo((1 + 1.3 * 40) * Math.pow(1.05, 10)); expect(b.atk).toBeCloseTo(41 * Math.pow(1.03, 10));
    expect(b.gold).toBeCloseTo((1 + 0.4 * 40) * Math.pow(1.02, 10)); expect(b.xp).toBeCloseTo(1 + 0.2 * 40);
  });
});
