import { describe, test, expect } from 'vitest';
import { g, withRandom } from './helpers.mjs';

const at = (z, pd = {}) => { const G = g.G; G.pvp = G.inf = G.raid = G.tower = G.dboss = G.walk = G.plaza = null; G.demo = 0; G.zone = z; G.P = null; G.pd = Object.assign(g.newPD(), { lv: 50, cleared: 1, boriJoined: true }, pd); return G; };
const hpAt = (c, cl) => { at(g.CH_Z0[c], c === 1 ? { cleared: cl } : { ['ch' + c]: { zone: g.CH_Z0[c], cleared: cl } }); const M = g.loopMul(), D = g.diffNow() || { hp: 1, atk: 1, boss: 1 }; return [M.hp * D.hp, M.atk * D.atk, M.hp * D.boss]; };

describe('스테이지 난이도 (12/28 「4~5장부터 대폭 상향」)', () => {
  test('1~3장은 그대로, 4장부터 장마다 더 어려움 · 5장부터 보스가 화남', () => {
    for (const c of [1, 2, 3]) expect(g.diffOf(c, 0)).toBeNull();
    let P = null; for (let c = 4; c <= 10; c++) { const D = g.CH_DIFF[c]; expect(D, String(c)).toBeTruthy(); expect(D.rage).toBe(c >= 5 ? 120 : 0); if (P) for (const k of ['hp', 'atk', 'boss', 'pct']) expect(D[k], c + k).toBeGreaterThan(P[k]); P = D; }
    expect(Object.keys(g.CH_DIFF).map(Number).pop()).toBe(g.CHAPTERS.length - 1); // 새 장을 만들면 여기에도 한 줄
  });
  test('11장부터 예상 필요 전투력: 다섯 장, 갈수록 높음', () => { const L = Object.entries(g.CH_POWER); expect(L.map(x => +x[0])).toEqual([11, 12, 13, 14, 15]); L.reduce((p, [, v]) => { expect(v).toBeGreaterThan(p); return v; }, 0); });
  test('회차가 늘면 언제나 더 어려워짐 (배수가 풀리는 것보다 난이도 단계가 더 빨리 오름)', () => {
    for (let c = 4; c <= 10; c++) { let p = hpAt(c, 0); for (let cl = 1; cl <= 90; cl++) { const n = hpAt(c, cl); n.forEach((v, i) => expect(v, `${c}장 ${cl}회차 ${i}`).toBeGreaterThanOrEqual(p[i])); p = n; } }
  });
  test('모험 스테이지에만: 사냥터·보스 타워·보스 던전·산책은 그대로', () => {
    const z = g.CH_Z0[10], ch = { ch10: { zone: z, cleared: 0 } }; at(z, ch); expect(g.diffNow().boss).toBeGreaterThan(10);
    for (const k of ['inf', 'tower', 'dboss', 'walk', 'raid', 'pvp', 'plaza']) { const G = at(z, ch); G[k] = {}; expect(g.diffNow(), k).toBeNull(); G[k] = null; }
  });
});
describe('스테이지 보스 신화 (12/28 「신화템을 너무 퍼줘」)', () => {
  const D = z => g.MONS[g.ZONES[z].boss].drops;
  test('1·2장은 예전처럼 전부 · 3장은 처음에 전부 · 4장부터 처음에 하나, 안 가진 것부터', () => {
    at(4, { ch2: { zone: 4, cleared: 5 } }); expect(g.rollBossGear(4, D(4))).toEqual(D(4));
    at(8, { ch3: { zone: 8, cleared: 0 } }); expect(g.rollBossGear(8, D(8))).toEqual(D(8)); expect(g.G.pd.bdrop[8]).toBe(1);
    const z = g.CH_Z0[10], [a, b] = D(z); at(z, { ch10: { zone: z, cleared: 0 } }); g.G.pd.inv[a] = 1; expect(g.rollBossGear(z, D(z))).toEqual([b]);
    expect(g.bossFirst(g.G.pd, z)).toBe(false); // 로비로 나갔다 다시 잡아도 확정은 한 번
  });
  test('그다음부터는 아주 드물게(0.5% 안팎) 하나 (3장도) · 예전부터 하던 사람은 처음이 아님', () => {
    for (const z of [8, g.CH_Z0[7], g.CH_Z0[10] + 3]) { const c = g.zoneCh(z); at(z, { ['ch' + c]: { zone: z, cleared: 3 } }); let n = 0, most = 0; for (let i = 0; i < 60000; i++) { const r = g.rollBossGear(z, D(z)); n += r.length; most = Math.max(most, r.length); } expect(most).toBe(1); expect(n / 60000).toBeGreaterThan(0.002); expect(n / 60000).toBeLessThan(0.008); }
  });
  test('나오는 곳 글: 1·2장만 「확정」', () => { expect(g.whereOf(D(4)[0]).join()).toContain('확정'); expect(g.whereOf(D(g.CH_Z0[7])[0]).join()).not.toContain('확정'); });
});
