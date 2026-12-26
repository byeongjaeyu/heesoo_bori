import { describe, test, expect } from 'vitest';
import { g, fresh, withRandom } from './helpers.mjs';

// 하드 보스 (12/26, core/hard.js · play/hard.js · play/hardboss.js)
const clearAll = o => { const pd = fresh(Object.assign({ lv: 50, aw: 100, cleared: 1 }, o)); for (let c = 2; c <= 10; c++) pd['ch' + c] = { zone: 0, cleared: 1 }; pd.boriJoined = true; return pd; };

describe('하드 보스', () => {
  test('보스 51마리 모두 (스테이지 41 + 던전 10), 보스 종류가 겹치지 않음', () => {
    const L = g.hardRows(); expect(L.length).toBe(g.ZONES.length + Object.keys(g.DUNGEONS).length); expect(L.length).toBe(51);
    expect(new Set(L.map(r => r.k)).size).toBe(L.length);
    for (const r of L) { const D = g.hardDef(r.k); expect(g.MONS[r.k].boss, r.k).toBe(1); expect(typeof g.AI[g.MONS[r.k].ai], r.k).toBe('function'); expect(D.hard).toBeGreaterThanOrEqual(1); expect(D.hard).toBeLessThanOrEqual(4); expect(g.ZONES[D.map]).toBeTruthy(); }
  });
  test('체력은 어떤 보스든 보통의 5배보다 많음 (스테이지는 40회차 난이도와 비교해도) · 순서대로 세짐', () => {
    let prev = 0; const pd = clearAll({ cleared: 40 }); for (let c = 2; c <= 10; c++) pd['ch' + c].cleared = 40; g.G.pd = pd;
    for (const r of g.hardRows()) {
      const D = g.hardDef(r.k); if (r.dg) { expect(D.stat.hp, r.k).toBeGreaterThanOrEqual(g.DUNGEONS[r.dg].stat.hp * 5); expect(D.stat.pct).toBeGreaterThan(g.DUNGEONS[r.dg].stat.pct || 0); expect(D.time).toBeGreaterThan(g.DUNGEONS[r.dg].time); continue; }
      g.G.zone = r.z; const hp = g.MONS[r.k].hp * g.loopMul().hp; expect(D.stat.hp, `${r.k} ${hp}`).toBeGreaterThanOrEqual(hp * 5); expect(D.stat.hp).toBeGreaterThanOrEqual(prev); prev = D.stat.hp;
    }
  });
  test('열리는 때: 스테이지 보스는 그 장 1번 · 던전 보스는 보통 1번', () => {
    const pd = fresh({ lv: 50, cleared: 1 }); expect(g.hardOpen(pd, 'boss1')).toBe(true); expect(g.hardOpen(pd, 'truck')).toBe(false); expect(g.hardOpen(pd, 'evmaster')).toBe(false);
    pd.dboss = { clr: { ev: 1 } }; expect(g.hardOpen(pd, 'evmaster')).toBe(true); expect(g.hardOpen(pd, 'nope')).toBe(false);
    expect(g.hardOpen(fresh({}), 'boss1')).toBe(false);
  });
  test('훈장: 처음 깰 때만 하나 · 하나마다 공격력·최대 HP +0.5% · 가장 빠른 기록만 남음 · 모르는 이름은 안 셈', () => {
    const pd = clearAll(); g.calcStats(); const a0 = g.G.st.atk, h0 = g.G.st.hp;
    expect(g.hardMark(pd, 'boss1', 90)).toBe(true); expect(g.hardMark(pd, 'boss1', 60)).toBe(false); g.hardMark(pd, 'boss1', 80); expect(pd.hard).toEqual({ c: { boss1: 3 }, t: { boss1: 60 } }); expect(g.hardN(pd)).toBe(1);
    pd.hard.c.oldboss = 2; expect(g.hardN(pd)).toBe(1);
    for (const r of g.hardRows()) g.hardMark(pd, r.k, 100); expect(g.hardN(pd)).toBe(51); expect(g.hardAura(pd)).toBeCloseTo(0.255, 6);
    g.calcStats(); expect(g.G.st.atk / a0).toBeGreaterThan(1.24); expect(g.G.st.atk / a0).toBeLessThan(1.27); expect(g.G.st.hp / h0).toBeGreaterThan(1.24); expect(g.G.st.hp / h0).toBeLessThan(1.27);
  });
  test('예전 세이브(pd.hard 없음)도 그대로', () => { const pd = clearAll(); delete pd.hard; expect(g.hardN(pd)).toBe(0); expect(g.hardClr(pd, 'boss1')).toBe(0); g.calcStats(); expect(g.G.st.atk).toBeGreaterThan(0); });
  test('스테이지 보스 보상: 그 보스 장비 확정 · 처음과 다시가 다름 · 강화석·골드가 서버 검사 한도 안', () => {
    const pd = clearAll({ gold: 0, stones: 0 }), D = g.hardDef('gamelord'); g.G.zone = D.map; g.G.dboss = { def: D, L: D.L, hard: D.hard };
    withRandom(0.99, () => { const r = g.hardWin(pd, D, 100, 0); expect(pd.gold).toBe(D.reward.firstGold); expect(pd.stones).toBeGreaterThanOrEqual(D.reward.first); expect(r.html).toContain('하드 훈장 1 / 51'); for (const id of g.MONS.gamelord.drops) expect(g.ownsDef(pd, id), id).toBe(true); });
    const g1 = pd.gold; withRandom(0.99, () => { const r = g.hardWin(pd, D, 80, 0); expect(pd.gold - g1).toBe(D.reward.gold); expect(r.html).toContain('신기록'); expect(r.html).not.toContain('하드 훈장'); }); g.G.dboss = null;
    // 41마리를 하루에 다 처음 깨도, 가장 센 보스를 한 시간에 서른 번 다시 깨도 세이브 검사(RULES.save)에 안 걸림
    const L = g.hardRows().filter(r => !r.dg).map(r => g.hardDef(r.k).reward), S = g.RULES.save, last = L[L.length - 1];
    expect(L.reduce((a, r) => a + r.firstGold, 0)).toBeLessThan(S.gold[0] * 0.7); expect(L.reduce((a, r) => a + r.first, 0)).toBeLessThan(S.stones[0] * 0.9);
    expect(last.gold * 30).toBeLessThan(S.gold[1] * 0.6); expect(last.stones * 30).toBeLessThan(S.stones[1] * 0.6);
  });
  test('던전 보스 보상: 골드·강화석·장비 확률 3배, 보통 클리어 기록·불멸 천장도 같이 참', () => {
    const pd = clearAll({ gold: 0, stones: 0 }); pd.dboss = { clr: { wed: 1 } }; const D = g.hardDef('weddingcake'), N = g.DUNGEONS.wed;
    expect(D.reward.gold).toBe(N.reward.gold * 3); withRandom(0.99, () => g.hardWin(pd, D, 200, 0)); expect(pd.gold).toBe(D.reward.gold); expect(pd.stones).toBe(D.reward.stones + D.reward.first); expect(pd.dboss.clr.wed).toBe(2); expect(pd.dboss.pity).toBeTruthy();
    expect(g.ITEMS[g.dbossRoll(pd, 'wed', 0.05, 3)].rar).toBe(6); expect(g.ITEMS[g.dbossRoll(pd, 'wed', 0.05)].rar).toBe(4); expect(g.dbossRoll(pd, 'wed', 0.43, 3)).toBe(null); expect(g.dbossRoll(pd, 'wed', 0.41, 3)).toBeTruthy();
  });
});
