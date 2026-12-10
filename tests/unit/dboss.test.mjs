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

describe('실시간 2~4인 협동 보스 사냥 (Phase 3)', () => {
  test('4자리 방 코드 생성 (O/0/I/1 제외) · 보스 HP 스케일 · 파티 공격 시너지', () => {
    for (let i = 0; i < 20; i++) {
      const c = g.coopCodeGen();
      expect(c).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
    }
    expect([g.coopHpScale(1), g.coopHpScale(2), g.coopHpScale(3), g.coopHpScale(4)]).toEqual([1, 1.5, 2.0, 2.4]);
    expect(g.coopAtkBonus([{ u: 'a', job: 'dev' }])).toBe(0);
    // 2인 같은 직업: +10% / 2인 다른 직업: +15%
    expect(g.coopAtkBonus([{ u: 'a', job: 'dev' }, { u: 'b', job: 'dev' }])).toBeCloseTo(0.10);
    expect(g.coopAtkBonus([{ u: 'a', job: 'dev' }, { u: 'b', job: 'bride' }])).toBeCloseTo(0.15);
    // 4인 모두 다른 직업: +30% + 15% = +45%
    expect(g.coopAtkBonus([{ u: '1', job: 'dev' }, { u: '2', job: 'cheer' }, { u: '3', job: 'bride' }, { u: '4', job: 'fish' }])).toBeCloseTo(0.45);
  });
  test('호스트 자동 선정 & 이탈 시 이관 · AI 친구 파티원 생성', () => {
    expect(g.coopHostOf([{ u: 'u-b' }, { u: 'u-a' }, { u: 'ai_0', ai: true }])).toBe('u-a');
    // u-a 이탈 시 u-b 로 자동 이관
    expect(g.coopHostOf([{ u: 'u-b' }, { u: 'ai_0', ai: true }])).toBe('u-b');
    const pd = fresh({ lv: 50, job: 'dev' }); g.G.pd = pd; g.calcStats();
    const bots = g.coopBuildAiBots(pd, 3);
    expect(bots.length).toBe(3);
    expect(bots.every(b => b.ai && b.job !== 'dev')).toBe(true);
  });
});

