// 길드 (12/27, core/guild.js · 숫자 RULES.guild)
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const R = () => g.RULES.guild;

describe('길드', () => {
  test('레벨: 필요한 경험치가 갈수록 커지고, 다음 레벨까지 셈이 맞음', () => {
    const X = R().xp; expect(X.every((n, i) => !i || n - X[i - 1] > (i > 1 ? X[i - 1] - X[i - 2] : X[0]))).toBe(true); expect(g.GUILD_MAX).toBe(10);
    expect([0, 499, 500, 1499, 1500, 99999, 100000, 1e9].map(g.guildLv)).toEqual([1, 1, 2, 2, 3, 9, 10, 10]);
    expect(g.guildStep(0)).toEqual([0, 500]); expect(g.guildStep(700)).toEqual([200, 1000]); expect(g.guildStep(100000)).toBe(null);
  });
  test('효과: 레벨마다 공격력·HP·골드·경험치 +1%, 이상한 값은 10까지만', () => {
    g.G.walk = null; const s = fresh({ lv: 50 }); g.G.P = null; const a = { ...g.calcStats() }; s.gd = { i: 1, n: '보리네 집', e: 0, c: 0, l: 5 }; const b = g.calcStats();
    expect(b.atk / a.atk).toBeCloseTo(1.05, 1); expect(b.hp / a.hp).toBeCloseTo(1.05, 1); expect(b.goldMul / a.goldMul).toBeCloseTo(1.05); expect(b.xpMul - a.xpMul).toBeCloseTo(0.05); expect(b.def).toBe(a.def);
    s.gd.l = 9999; expect(g.guildMul(s)).toBeCloseTo(0.1); s.gd.l = -3; expect(g.guildMul(s)).toBe(0); s.gd.l = 'x'; expect(g.guildMul(s)).toBe(0); delete s.gd; expect(g.guildMul(s)).toBe(0);
  });
  test('문장: 그림이 모두 있고 가짓수가 서버와 같음 · 남이 보낸 값은 걸러 읽음', () => {
    expect(g.GEMB.length).toBe(R().embs); expect(g.GCOL.length).toBe(R().cols); for (const k of g.GEMB) expect(g.ICONS[k], k).toBeTruthy(); expect(new Set(g.GEMB).size).toBe(g.GEMB.length);
    expect(g.guildRead({ n: '<b>보리네</b> 집!!아주아주긴이름', e: 99, c: -4, i: 'x' })).toEqual({ i: 0, n: 'b보리네b 집아주아', e: 11, c: 0, l: 1 }); for (const v of [null, 1, 'a', {}, { n: '' }, { n: 5 }]) expect(g.guildRead(v)).toBe(null);
  });
  test('이번 주 상자: 목표가 갈수록 멀고, 내가 조금은 잡아야 받음', () => {
    const B = R().box; expect(B.every((b, i) => !i || b.n > B[i - 1].n * 1.5)).toBe(true); expect(R().cap).toBeLessThan(B[4].n); // 한 사람이 다 채우지는 못함
    const I = { g: {}, tot: 45000, mine: 2000, got: [1] }; expect(g.guildBoxes(I)).toBe(1); expect(g.guildBoxes({ ...I, got: [] })).toBe(2); expect(g.guildBoxes({ ...I, mine: R().mine - 1 })).toBe(0); expect(g.guildBoxes({ g: null })).toBe(0); expect(g.guildBoxes(null)).toBe(0);
    const stones = B.filter(b => b.k === 'stones').reduce((a, b) => a + b.v, 0) + R().att.s * 7; expect(stones).toBeLessThan(g.RULES.save.stones ? g.RULES.save.stones[0] : 20000);
  });
  test('기부: 하루 한도가 기본 칸으로 나누어떨어지고 만드는 값보다 큼', () => { expect(R().give.max % R().give.unit).toBe(0); expect(R().give.max).toBeGreaterThan(R().cost); });
});
