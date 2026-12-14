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
  test('보상 굴리기: 신화 1% · 전설 4% (12/10 낮춤, 첫 클리어 확정 없음) · 안 가진 것부터', () => {
    const pd = fresh({ lv: 30 }), d = D();
    expect(d.drop).toEqual({ myth: 0.01, leg: 0.04 });
    expect(g.ITEMS[g.dbossRoll(pd, 'ev', 0.005)].rar).toBe(4);
    expect(g.ITEMS[g.dbossRoll(pd, 'ev', 0.03)].rar).toBe(3);
    expect(g.dbossRoll(pd, 'ev', 0.06)).toBe(null);
    for (const k of Object.keys(d.items)) if (g.ITEMS[k].rar === 3 && k !== 'ev_lens') g.addItem(pd, k);
    expect(g.dbossRoll(pd, 'ev', 0.03)).toBe('ev_lens');
  });
  test('하루 2번 · 날짜가 바뀌면 다시 2번 · 레벨 30 (각성하면 통과)', () => {
    const pd = fresh({ lv: 29 }); expect(g.dbossLvOk(pd, 'ev')).toBe(false); pd.aw = 1; expect(g.dbossLvOk(pd, 'ev')).toBe(true);
    expect(g.dbossLeft(pd, 'ev')).toBe(2); pd.dboss.t.ev = 2; expect(g.dbossLeft(pd, 'ev')).toBe(0);
    pd.dboss.day = '2000-1-1'; expect(g.dbossLeft(pd, 'ev')).toBe(2);
  });
});

describe('보스 던전 2 · 전설의 대왕 돌돔 (12/10)', () => {
  const D = () => g.DUNGEONS.sea;
  test('등록: Lv50 + 2장 1번 클리어 · 4인 기준 능력치 · 돌돔 줄무늬 7종 · 도감·단계 세트', () => {
    const d = D(); expect(d.lv).toBe(50); expect(d.chNeed).toBe(2); expect(d.tries).toBe(2);
    expect(d.stat).toEqual({ hp: 14000000, atk: 1500, def: 100 }); expect(d.drop).toEqual({ myth: 0.01, leg: 0.04 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('sea'); }
    const bs = g.BOOK_SETS.find(s => s.dg === 'sea'); expect(g.bookIds(bs).sort()).toEqual(ids.sort());
    for (const s of g.BOOK_SETS.filter(s => s.dg !== 'sea')) for (const k of ids) expect(g.bookIds(s)).not.toContain(k);
    expect(g.EQ_SETS.find(s => s.k === 'sb_set').tiers.length).toBe(4);
  });
  test('들어가기: 2장을 안 깼으면 Lv50 이어도 못 들어감', () => {
    const pd = fresh({ lv: 50 }); expect(g.dbossLvOk(pd, 'sea')).toBe(true); expect(g.dbossOpen(pd, 'sea')).toBe(false);
    pd.ch2 = { zone: 4, cleared: 1 }; expect(g.dbossOpen(pd, 'sea')).toBe(true);
    const low = fresh({ lv: 49, ch2: { zone: 4, cleared: 3 } }); expect(g.dbossOpen(low, 'sea')).toBe(false);
  });
  test('보스 던전 장비는 서버가 경매장에 올리는 장비(npcGear)에 안 들어감', () => {
    const pool = [...g.RULES.auc.npcGear.pool[3], ...g.RULES.auc.npcGear.pool[4]];
    for (const id of Object.keys(g.ITEMS)) if (g.ITEMS[id].dg) expect(pool).not.toContain(id);
  });
});

describe('보스 던전 3 · 9회말의 불펜 대마왕 (12/11)', () => {
  const D = () => g.DUNGEONS.ball;
  test('등록: Lv50 + 3장 1번 클리어 · 4인 기준 능력치 · 끝내기 홈런 7종 · 도감·단계 세트', () => {
    const d = D(); expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 3, 2, 11]);
    expect(d.stat).toEqual({ hp: 46000000, atk: 2200, def: 140, pct: 0.06 }); expect(d.drop).toEqual({ myth: 0.01, leg: 0.04 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('ball'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'ball')).sort()).toEqual(ids.sort());
    expect(g.EQ_SETS.find(s => s.k === 'wo_set').tiers.length).toBe(4);
  });
  test('들어가기: 3장을 안 깼으면 못 들어감', () => {
    const pd = fresh({ lv: 50, ch2: { zone: 4, cleared: 2 } }); expect(g.dbossOpen(pd, 'ball')).toBe(false);
    pd.ch3 = { zone: 8, cleared: 1 }; expect(g.dbossOpen(pd, 'ball')).toBe(true);
  });
});

describe('보스 던전 4 · 7단 웨딩 케이크 대마왕 (12/12)', () => {
  const D = () => g.DUNGEONS.wed;
  test('등록: Lv50 + 4장 1번 클리어 · 4인 기준 능력치 · 웨딩 케이크 7종 · 도감·단계 세트', () => {
    const d = D(); expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 4, 2, 12]);
    expect(d.stat).toEqual({ hp: 70000000, atk: 3000, def: 180, pct: 0.07 }); expect(d.drop).toEqual({ myth: 0.01, leg: 0.04 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('wed'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'wed')).sort()).toEqual(ids.sort());
    expect(g.EQ_SETS.find(s => s.k === 'wc_set').tiers.length).toBe(4);
  });
  test('들어가기: 4장을 안 깼으면 못 들어감', () => {
    const pd = fresh({ lv: 50, ch3: { zone: 8, cleared: 2 } }); expect(g.dbossOpen(pd, 'wed')).toBe(false);
    pd.ch4 = { zone: 12, cleared: 1 }; expect(g.dbossOpen(pd, 'wed')).toBe(true);
  });
});

describe('보스 던전 5 · 오빠 코골이 대마왕 (12/14)', () => {
  const D = () => g.DUNGEONS.snore;
  test('등록: Lv50 + 5장 1번 클리어 · 퍼센트 피해 · 꿀잠 7종 · 도감·단계 세트', () => {
    const d = D(); expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 5, 2, 19]);
    expect(d.stat).toEqual({ hp: 90000000, atk: 3600, def: 220, pct: 0.08 }); expect(d.drop).toEqual({ myth: 0.01, leg: 0.04 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('snore'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'snore')).sort()).toEqual(ids.sort());
    expect(g.EQ_SETS.find(s => s.k === 'sn_set').tiers.length).toBe(4);
  });
  test('퍼센트 피해는 3번 던전부터 (1·2번은 예전처럼 고정 피해)', () => {
    expect([g.DUNGEONS.ev.stat.pct, g.DUNGEONS.sea.stat.pct, g.DUNGEONS.ball.stat.pct, g.DUNGEONS.wed.stat.pct, g.DUNGEONS.snore.stat.pct]).toEqual([undefined, undefined, 0.06, 0.07, 0.08]);
  });
  test('들어가기: 5장을 안 깼으면 못 들어감', () => {
    const pd = fresh({ lv: 50, ch4: { zone: 12, cleared: 2 } }); expect(g.dbossOpen(pd, 'snore')).toBe(false);
    pd.ch5 = { zone: 16, cleared: 1 }; expect(g.dbossOpen(pd, 'snore')).toBe(true);
  });
});
