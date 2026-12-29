// 오빠 기강잡기 (12/29): 규칙·점수·급수·버프
import { describe, test, expect } from 'vitest';
import { g } from './helpers.mjs';
const { SAND, SAND_BUFF, SAND_MOOD, SGA, SBAG, sandGr, sandGrName, sandScore, sandStep, sandOn, sandFrom, sandWk, sandBuff, sandMul } = g;

describe('오빠 기강잡기', () => {
  test('급수: 19급 → 1급 → 초단 → 9단, 28칸이고 갈수록 어려움', () => {
    expect(SAND.grade.length).toBe(28); for (let i = 1; i < 28; i++) expect(SAND.grade[i]).toBeGreaterThan(SAND.grade[i - 1] * 1.8);
    expect([sandGr(0), sandGr(1), sandGr(3e12), sandGr(1e18)]).toEqual([-1, 0, 27, 27]);
    expect([-1, 0, 18, 19, 20, 27].map(sandGrName)).toEqual(['아직 없음', '19급', '1급', '초단', '2단', '9단']);
  });
  test('점수: 피해가 32배면 두 배 (센 사람 하나가 길드 점수를 다 가져가지 않게)', () => {
    expect(sandScore(0)).toBe(0); expect(sandScore(32e9) / sandScore(1e9)).toBeCloseTo(2, 2); expect(sandScore(-5)).toBe(0);
  });
  test('다음 급수까지 막대는 0~1', () => { for (const d of [0, 1, 2999, 3000, 5e10, 3e12, 9e15]) { const s = sandStep(d); expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThanOrEqual(1); } expect(sandStep(3e12)).toBe(1); });
  test('여는 날은 월요일 0시(한국), 그 전까지는 월드 보스', () => {
    const t = sandFrom(); expect(new Date(t + 9 * 3600000).getUTCDay()).toBe(1); expect([sandOn(t - 1), sandOn(t)]).toEqual([false, true]); expect([sandWk(t), sandWk(t - 1)]).toEqual([SAND.from, '2026-12-28']); expect(sandWk(t + 6.9 * 86400000)).toBe(SAND.from);
  });
  test('버프: 이번 주 것만, 기강잡기 안에서는 안 붙음', () => {
    const t = sandFrom() + 1000, w = sandWk(t); expect(sandBuff({ sb: { w, r: 1 } }, t)).toEqual(SAND_BUFF[0]); expect(sandBuff({ sb: { w, r: 3 } }, t)).toEqual(SAND_BUFF[2]);
    expect(sandBuff({ sb: { w: '2026-12-28', r: 1 } }, t)).toBe(null); expect(sandBuff({}, t)).toBe(null); expect(sandBuff({ sb: { w, r: 9 } }, t)).toBe(null);
    const old = g.G.raid; g.G.raid = { sand: {} }; expect(sandBuff({ sb: { w, r: 1 } }, t)).toBe(null); g.G.raid = old;
    for (let i = 1; i < 3; i++) { expect(SAND_BUFF[i].atk).toBeLessThan(SAND_BUFF[i - 1].atk); expect(SAND_BUFF[i].gold).toBeLessThan(SAND_BUFF[i - 1].gold); }
  });
  test('태도: 쉬지 않고 때리기만 하면 설거지까지, 보리를 쓰다듬으면 끝까지 갈 수 있음', () => {
    const gap = (SBAG.gap[0] + SBAG.gap[1]) / 2, cyc = SBAG.talk + gap; // 말대꾸 한 번 + 쉬는 시간
    const auto = (60 - 3) / (cyc * 2 + SBAG.block + gap) * (cyc * 2 + gap - 2 * SBAG.talk) * SGA.hit / 1 + (60 - 3) / (cyc * 2 + SBAG.block + gap) * 2 * SBAG.talk * SGA.talk;
    expect(auto).toBeGreaterThan(SAND_MOOD[2]); expect(auto).toBeLessThan(SAND_MOOD[3]);
  });
  test('한 대: 말대꾸 두 배 · 보리가 막으면 0 · 콤보와 태도만큼 더', () => {
    const G = g.G, old = G.raid, e = { x: 0, y: 0, h: 50 }, V = { ev: null, comb: 0, combCd: 1, mood: 0 }; G.raid = { over: false, sand: V }; const at = o => sandMul(e, o || {});
    expect(at()).toBe(1); V.ev = { k: 'talk' }; expect(at()).toBe(2); V.comb = 1000; expect(at()).toBeCloseTo(3); V.comb = 0; V.mood = 4; expect(at()).toBeCloseTo(2.8); V.ev = { k: 'block' }; expect(at()).toBe(0); G.raid = old; expect(at()).toBe(1);
  });
});
