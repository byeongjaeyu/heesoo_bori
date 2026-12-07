import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

describe('보스 던전 · 에버랜드 본체', () => {
  const D = () => g.DUNGEONS.ev;
  test('등록: 보스·패턴·장비 7종(전설 5·신화 2)·도감 세트·단계 세트', () => {
    const d = D(); expect(d.lv).toBe(30); expect(d.tries).toBe(2);
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('ev'); expect(g.TRADE_MIN_RAR <= g.ITEMS[k].rar).toBe(true); }
    const bs = g.BOOK_SETS.find(s => s.dg === 'ev'); expect(g.bookIds(bs).sort()).toEqual(ids.sort());
    // 다른 도감 세트(등급·2장 낚시 등)엔 안 들어감 — 예전에 완성한 세트가 풀리지 않게
    for (const s of g.BOOK_SETS.filter(s => s.dg !== 'ev')) for (const k of ids) expect(g.bookIds(s)).not.toContain(k);
  });
  test('단계 세트: 2·3·5·7개마다 효과', () => {
    const d = D(), S = g.EQ_SETS.find(s => s.k === 'ev_set'), base = fresh({ lv: 30 }); g.calcStats(); const b = Object.assign({}, g.G.st);
    const wear = n => { const pd = fresh({ lv: 30 }); for (const k of S.ids.slice(0, n)) { g.addItem(pd, k); pd.eq[g.ITEMS[k].slot] = k; } g.calcStats(); return g.G.st; };
    const s2 = wear(2), s7 = wear(7);
    expect(g.eqSetN(g.G.pd, S)).toBe(7);
    expect(s7.bossMul).toBeCloseTo((b.bossMul || 1) + 0.3, 5); expect(s7.critMul).toBeGreaterThan(b.critMul + 0.24);
    expect(s2.bossMul).toBeCloseTo(b.bossMul || 1, 5);
    void base; void d;
  });
  test('보상 굴리기: 신화 4% · 전설 16% · 첫 클리어는 전설 확정(안 가진 것부터)', () => {
    const pd = fresh({ lv: 30 }), d = D();
    expect(g.ITEMS[g.dbossRoll(pd, 'ev', 0.01, false)].rar).toBe(4);
    expect(g.ITEMS[g.dbossRoll(pd, 'ev', 0.1, false)].rar).toBe(3);
    expect(g.dbossRoll(pd, 'ev', 0.5, false)).toBe(null);
    expect(g.ITEMS[g.dbossRoll(pd, 'ev', 0.9, true)].rar).toBe(3);
    for (const k of Object.keys(d.items)) if (g.ITEMS[k].rar === 3 && k !== 'ev_lens') g.addItem(pd, k);
    expect(g.dbossRoll(pd, 'ev', 0.9, true)).toBe('ev_lens');
  });
  test('하루 2번 · 날짜가 바뀌면 다시 2번 · 레벨 30 (각성하면 통과)', () => {
    const pd = fresh({ lv: 29 }); expect(g.dbossLvOk(pd, 'ev')).toBe(false); pd.aw = 1; expect(g.dbossLvOk(pd, 'ev')).toBe(true);
    expect(g.dbossLeft(pd, 'ev')).toBe(2); pd.dboss.t.ev = 2; expect(g.dbossLeft(pd, 'ev')).toBe(0);
    pd.dboss.day = '2000-1-1'; expect(g.dbossLeft(pd, 'ev')).toBe(2);
  });
});
