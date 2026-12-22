import { describe, test, expect, beforeEach } from 'vitest';
import { loadGame } from './load-game.mjs';
import { RULES } from '../../src/core/rules.js';

const g = loadGame();
/** 세이브 하나의 능력치 */
const mk = patch => { const pd = Object.assign(g.newPD(), patch); g.G.pd = pd; g.G.P = null; g.calcStats(); return { pd, st: g.G.st, snap: g.pvpSnap().snap, power: g.pvpSnap().power }; };
const SK = { fist: 5, smash: 5, nag: 5, flash: 5, menhera: 4, mukbang: 3, shop: 3 };

describe('PvP 대결 규칙 (12/22 다시 만들기)', () => {
  beforeEach(() => { g.G.pvp = null; });

  test('상대 능력치 = 랭킹 스냅샷 그대로 (양쪽 세기가 같음)', () => {
    for (const p of [{ lv: 12, skills: { smash: 2, nag: 1 } }, { lv: 50, aw: 80, job: 'career', skills: SK, cleared: 20, ch2: { cleared: 5 }, ch3: { cleared: 3 }, ch6: { cleared: 1 } }, { lv: 50, aw: 200, job: 'bride', skills: SK, cleared: 9 }]) {
      const a = mk(p), rp = g.rivalPd(a.snap); g.G.pd = rp; g.G.P = null; g.calcStats(); const b = g.G.st;
      for (const k of ['hp', 'atk', 'def', 'crit', 'critMul']) expect(b[k], k).toBe(a.st[k]);
      expect(b.weapon.style).toBe(a.st.weapon.style); expect(b.weapon.reach).toBe(a.st.weapon.reach);
      expect(Math.abs(g.duelPow(b, rp) / g.duelPow(a.st, a.pd) - 1)).toBeLessThan(0.01);
      expect(g.jobOf(rp)).toBe(g.jobOf(a.pd));
      for (const id of ['fist', 'smash', 'nag', 'flash', 'menhera']) expect(g.skEvo(rp, id), id).toBe(g.skEvo(a.pd, id)); // 깬 장까지 따라감
    }
  });

  test('예전 스냅샷(duel 값 없음)도 받음', () => {
    const s = { lv: 50, hp: 3000, atk: 900, def: 120, crit: 0.4, critMul: 1.8, spd: 1.2, sk: SK, job: 'career', cleared: 3, eq: {}, w: { id: 'fist', mul: 1, rate: 2, reach: 120, arc: 0, style: 'throw' } };
    const rp = g.rivalPd(s); g.G.pd = rp; g.G.P = null; const st = g.calcStats(); expect(st.pierce).toBe(3); expect(st.rateMul).toBe(1.2); expect(g.skEvo(rp, 'fist')).toBe(true); expect(g.skEvo(rp, 'smash')).toBe(false);
  });

  test('장비 차이 배수는 서로 반대, 한도 안 · 한 번에 깎는 피해 한도', () => {
    expect(g.duelEdge(100, 100)).toBe(1); expect(g.duelEdge(400, 100) * g.duelEdge(100, 400)).toBeCloseTo(1, 5);
    expect(g.duelEdge(1e12, 1)).toBe(g.DUEL.hi); expect(g.duelEdge(1, 1e12)).toBe(g.DUEL.lo);
    const X = { est: 1000, edge: g.DUEL.hi, job: null }; expect(g.duelFrac(X, 1e9, 5)).toBeLessThanOrEqual(g.DUEL.cap); expect(g.duelFrac({ est: 1000, edge: 1, job: null }, 100, 1)).toBeGreaterThan(0);
    expect(g.duelFar(10)).toBe(1); expect(g.duelFar(999)).toBeCloseTo(g.DUEL.ultFar, 5);
  });

  test('점수: 비슷하면 +16 / -11, 약한 상대는 조금, 센 상대는 많이 (서버 hb_pvp_pts 와 같은 값)', () => {
    expect([g.pvpPts(1000, 10000, 1000, 10000, true), g.pvpPts(1000, 10000, 1000, 10000, false)]).toEqual([16, -11]);
    expect([g.pvpPts(1103, 35056, 897, 21619, true), g.pvpPts(1103, 35056, 897, 21619, false)]).toEqual([5, -19]); // 운영 DB 에서 확인한 값 (12/22)
    expect([g.pvpPts(897, 21619, 1000, 8262, true), g.pvpPts(897, 21619, 1000, 8262, false)].every(Number.isInteger)).toBe(true);
    expect(g.pvpPts(1000, 5000, 1000, 40000, true)).toBeGreaterThan(24); expect(g.pvpPts(3000, 90000, 0, 1, true)).toBe(1);
    expect(RULES.pvp.minWin).toBeLessThan(g.DUEL.T0 * g.DUEL.win * 2);
  });

  test('세기 이름표', () => { expect([g.duelTier(100, 30), g.duelTier(100, 70), g.duelTier(100, 100), g.duelTier(100, 180), g.duelTier(100, 400)]).toEqual([-2, -1, 0, 1, 2]); });
});
