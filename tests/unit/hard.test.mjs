import { describe, test, expect } from 'vitest';
import { g, fresh, withRandom } from './helpers.mjs';

// 하드 보스 던전 (12/26, core/hard.js · play/hard.js · play/hardboss.js) — 던전 보스만, 스테이지 보스에는 없음
const full = o => { const pd = fresh(Object.assign({ lv: 50, aw: 100, cleared: 1 }, o)); for (let c = 2; c <= 10; c++) pd['ch' + c] = { zone: 0, cleared: 1 }; pd.boriJoined = true; return pd; };

describe('하드 보스 던전', () => {
  test('던전 보스에만 있음 (스테이지 보스에는 없음)', () => {
    const L = g.hardRows(); expect(L.map(r => r.dg)).toEqual(Object.keys(g.DUNGEONS)); const pd = full(); pd.dboss = { clr: {} }; for (const id in g.DUNGEONS) pd.dboss.clr[id] = 1;
    for (const z of g.ZONES) { expect(g.hardRow(z.boss), z.boss).toBeUndefined(); expect(g.hardDef(z.boss)).toBe(null); expect(g.hardOpen(pd, z.boss)).toBe(false); }
    for (const r of L) { const D = g.hardDef(r.k); expect(g.hardOpen(pd, r.k)).toBe(true); expect(typeof g.AI[g.MONS[r.k].ai], r.k).toBe('function'); expect(D.hard).toBeGreaterThanOrEqual(1); expect(D.hard).toBeLessThanOrEqual(4); }
  });
  test('체력은 보통의 5배보다 많고 뒤로 갈수록 많음 · 더 아픔 · 보통도 하드도 60초(12/28)', () => {
    let prev = 0; for (const r of g.hardRows()) { const D = g.hardDef(r.k), N = g.DUNGEONS[r.dg]; expect(D.stat.hp, r.k).toBeGreaterThanOrEqual(N.stat.hp * 5); expect(D.stat.hp).toBeGreaterThan(prev); prev = D.stat.hp; expect(D.stat.pct).toBeGreaterThan(N.stat.pct || 0); expect([D.time, N.time], r.k).toEqual([60, 60]); }
  });
  test('열리는 때: 보통으로 1번 깨면', () => { const pd = full(); expect(g.hardOpen(pd, 'evmaster')).toBe(false); pd.dboss = { clr: { ev: 1 } }; expect(g.hardOpen(pd, 'evmaster')).toBe(true); expect(g.hardOpen(pd, 'weddingcake')).toBe(false); expect(g.hardOpen(pd, 'nope')).toBe(false); });
  test('훈장: 처음 깰 때만 하나 · 하나마다 공격력·최대 HP +2% · 가장 빠른 기록만 남음 · 모르는 이름은 안 셈', () => {
    const pd = full(); g.calcStats(); const a0 = g.G.st.atk, h0 = g.G.st.hp;
    expect(g.hardMark(pd, 'evmaster', 90)).toBe(true); expect(g.hardMark(pd, 'evmaster', 60)).toBe(false); g.hardMark(pd, 'evmaster', 80); expect(pd.hard).toEqual({ c: { evmaster: 3 }, t: { evmaster: 60 } }); expect(g.hardN(pd)).toBe(1);
    pd.hard.c.oldboss = 2; expect(g.hardN(pd)).toBe(1);
    for (const r of g.hardRows()) g.hardMark(pd, r.k, 100); expect(g.hardN(pd)).toBe(10); expect(g.hardAura(pd)).toBeCloseTo(0.2, 6);
    g.calcStats(); expect(g.G.st.atk / a0).toBeGreaterThan(1.19); expect(g.G.st.atk / a0).toBeLessThan(1.21); expect(g.G.st.hp / h0).toBeGreaterThan(1.19); expect(g.G.st.hp / h0).toBeLessThan(1.21);
  });
  test('예전 세이브(pd.hard 없음)도 그대로', () => { const pd = full(); delete pd.hard; expect(g.hardN(pd)).toBe(0); expect(g.hardClr(pd, 'evmaster')).toBe(0); g.calcStats(); expect(g.G.st.atk).toBeGreaterThan(0); });
  test('보상: 골드·장비 확률 3배, 강화석 2배, 보통 클리어 기록·불멸 천장도 같이 참', () => {
    const pd = full({ gold: 0, stones: 0 }); pd.dboss = { clr: { wed: 1 } }; const D = g.hardDef('weddingcake'), N = g.DUNGEONS.wed;
    expect(D.reward.gold).toBe(N.reward.gold * 3); expect(D.reward.stones).toBe(N.reward.stones * 2); withRandom(0.99, () => { const r = g.hardWin(pd, D, 200, 0); expect(r.html).toContain('하드 훈장 1 / 10'); }); expect(pd.gold).toBe(D.reward.gold); expect(pd.stones).toBe(D.reward.stones + D.reward.first); expect(pd.dboss.clr.wed).toBe(2); expect(pd.dboss.pity).toBeTruthy();
    const g1 = pd.gold; withRandom(0.99, () => { const r = g.hardWin(pd, D, 150, 0); expect(r.html).toContain('신기록'); expect(r.html).not.toContain('하드 훈장'); }); expect(pd.gold - g1).toBe(D.reward.gold);
    expect(g.ITEMS[g.dbossRoll(pd, 'wed', 0.05, 3)].rar).toBe(6); expect(g.ITEMS[g.dbossRoll(pd, 'wed', 0.05)].rar).toBe(4); expect(g.dbossRoll(pd, 'wed', 0.43, 3)).toBe(null); expect(g.dbossRoll(pd, 'wed', 0.41, 3)).toBeTruthy();
  });
  test('열 곳을 하루에 두 번씩 다 깨도(모두 처음이어도) 서버 세이브 검사 한도 안', () => {
    const L = g.hardRows().map(r => g.hardDef(r.k)), S = g.RULES.save; expect(L.reduce((a, D) => a + D.reward.gold * D.tries, 0)).toBeLessThan(S.gold[0] * 0.6); expect(L.reduce((a, D) => a + D.reward.stones * D.tries + D.reward.first, 0) + g.WEEK.stones).toBeLessThan(S.stones[0]);
  });
});
