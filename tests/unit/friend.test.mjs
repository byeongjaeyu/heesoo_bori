// 친구 (12/27, core/friend.js · 숫자 RULES.friend)
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const R = () => g.RULES.friend;

describe('친구', () => {
  test('우정 레벨: 필요한 하트가 갈수록 많아지고, 다음 레벨까지 셈이 맞음', () => {
    const X = R().xp; expect(X.every((n, i) => !i || n > X[i - 1] * 1.5)).toBe(true); expect(g.FRIEND_MAX).toBe(5); expect(R().gift.length).toBe(X.length); expect(R().gift.every((n, i) => !i || n > R().gift[i - 1])).toBe(true);
    expect([0, 4, 5, 19, 20, 199, 200, 9999].map(g.friendLv)).toEqual([0, 0, 1, 1, 2, 4, 5, 5]); expect(g.friendStep(0)).toEqual([0, 5]); expect(g.friendStep(23)).toEqual([3, 30]); expect(g.friendStep(200)).toBe(null);
    expect(R().lend).toBeLessThan(X[0]); expect(X.every((n, i) => !i || n - X[i - 1] > R().lend)).toBe(true); // 한 번에 두 레벨이 오르지 않음 (서버가 한 레벨 선물만 줌)
  });
  test('동료 힘: 친구가 아니면 50%, 단짝이면 100%까지만', () => { expect([undefined, 0, 1, 3, 5, 99, -2, 'x'].map(l => Math.round(g.buddyMulOf(l) * 100))).toEqual([50, 50, 60, 80, 100, 100, 50, 50]); });
  test('하루에 하트로 받는 강화석이 출석보다 크게 많지 않음', () => { expect(R().max * R().heart).toBeLessThanOrEqual(300); });
  test('업적: 첫 친구 · 단짝', () => { const s = fresh({ lv: 50 }), a = id => g.ACH_BY[id].v(s); expect([a('fr1'), a('fr5')]).toEqual([0, 0]); s.fr = { n: 2, l: 5 }; expect([a('fr1'), a('fr5')]).toEqual([2, 5]); });
});
