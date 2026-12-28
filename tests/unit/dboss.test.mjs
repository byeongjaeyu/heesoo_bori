import { describe, test, expect } from 'vitest';
import { g, fresh, withRandom } from './helpers.mjs';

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
  test('보상 굴리기: 불멸 1% · 신화 2% · 전설 6% (12/25, 첫 클리어 확정 없음) · 안 가진 것부터', () => {
    const pd = fresh({ lv: 30 }), d = D();
    expect(d.drop).toEqual({ imm: 0.01, myth: 0.02, leg: 0.06 });
    expect(g.ITEMS[g.dbossRoll(pd, 'ev', 0.005)].rar).toBe(6);
    expect(g.ITEMS[g.dbossRoll(pd, 'ev', 0.015)].rar).toBe(4);
    expect(g.ITEMS[g.dbossRoll(pd, 'ev', 0.04)].rar).toBe(3);
    expect(g.dbossRoll(pd, 'ev', 0.095)).toBe(null);
    for (const k of Object.keys(d.items)) if (g.ITEMS[k].rar === 3 && k !== 'ev_lens') g.addItem(pd, k);
    expect(g.dbossRoll(pd, 'ev', 0.04)).toBe('ev_lens');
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
    expect(d.stat).toEqual({ hp: 2800000, atk: 1500, def: 100 }); expect(d.drop).toEqual({ imm: 0.01, myth: 0.02, leg: 0.06 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('sea'); }
    const bs = g.BOOK_SETS.find(s => s.dg === 'sea'); expect(g.bookIds(bs).sort()).toEqual(ids.sort());
    for (const s of g.BOOK_SETS.filter(s => s.dg !== 'sea')) for (const k of ids) expect(g.bookIds(s)).not.toContain(k);
    expect(g.EQ_SETS.find(s => s.k === 'sb_set').tiers.length).toBe(5);
  });
  test('들어가기: 2장을 안 깼으면 Lv50 이어도 못 들어감', () => {
    const pd = fresh({ lv: 50 }); expect(g.dbossLvOk(pd, 'sea')).toBe(true); expect(g.dbossOpen(pd, 'sea')).toBe(false);
    pd.ch2 = { zone: 4, cleared: 1 }; expect(g.dbossOpen(pd, 'sea')).toBe(true);
    const low = fresh({ lv: 49, ch2: { zone: 4, cleared: 3 } }); expect(g.dbossOpen(low, 'sea')).toBe(false);
  });
  test('보스 던전 장비는 서버가 경매장에 올리는 장비(npcGear)에 안 들어감 (불멸만 예외, 12/19)', () => {
    const pool = [...g.RULES.auc.npcGear.pool[3], ...g.RULES.auc.npcGear.pool[4], ...g.RULES.auc.npcGear.pool[6]];
    for (const id of Object.keys(g.ITEMS)) if (g.ITEMS[id].dg && g.ITEMS[id].rar !== 6) expect(pool).not.toContain(id);
  });
});

describe('보스 던전 3 · 9회말의 불펜 대마왕 (12/11)', () => {
  const D = () => g.DUNGEONS.ball;
  test('등록: Lv50 + 3장 1번 클리어 · 4인 기준 능력치 · 끝내기 홈런 7종 · 도감·단계 세트', () => {
    const d = D(); expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 3, 2, 11]);
    expect(d.stat).toEqual({ hp: 9200000, atk: 2200, def: 140, pct: 0.06 }); expect(d.drop).toEqual({ imm: 0.01, myth: 0.02, leg: 0.06 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('ball'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'ball')).sort()).toEqual(ids.sort());
    expect(g.EQ_SETS.find(s => s.k === 'wo_set').tiers.length).toBe(5);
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
    expect(d.stat).toEqual({ hp: 14000000, atk: 3000, def: 180, pct: 0.07 }); expect(d.drop).toEqual({ imm: 0.02, myth: 0.04, leg: 0.08 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items).filter(k => g.ITEMS[k].rar < 6); expect(ids.length).toBe(7); expect(g.immIds(d).length).toBe(3);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('wed'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'wed')).sort()).toEqual(ids.sort());
    expect(g.EQ_SETS.find(s => s.k === 'wc_set').tiers.length).toBe(5);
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
    expect(d.stat).toEqual({ hp: 18000000, atk: 3600, def: 220, pct: 0.08 }); expect(d.drop).toEqual({ imm: 0.02, myth: 0.04, leg: 0.08 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items).filter(k => g.ITEMS[k].rar < 6); expect(ids.length).toBe(7); expect(g.immIds(d).length).toBe(3);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('snore'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'snore')).sort()).toEqual(ids.sort());
    expect(g.EQ_SETS.find(s => s.k === 'sn_set').tiers.length).toBe(5);
  });
  test('퍼센트 피해는 3번 던전부터 (1·2번은 예전처럼 고정 피해)', () => {
    expect([g.DUNGEONS.ev.stat.pct, g.DUNGEONS.sea.stat.pct, g.DUNGEONS.ball.stat.pct, g.DUNGEONS.wed.stat.pct, g.DUNGEONS.snore.stat.pct, g.DUNGEONS.bill.stat.pct, g.DUNGEONS.robo.stat.pct, g.DUNGEONS.holi.stat.pct, g.DUNGEONS.bath.stat.pct]).toEqual([undefined, undefined, 0.06, 0.07, 0.08, 0.09, 0.1, 0.11, 0.12]);
  });
  test('들어가기: 5장을 안 깼으면 못 들어감', () => {
    const pd = fresh({ lv: 50, ch4: { zone: 12, cleared: 2 } }); expect(g.dbossOpen(pd, 'snore')).toBe(false);
    pd.ch5 = { zone: 16, cleared: 1 }; expect(g.dbossOpen(pd, 'snore')).toBe(true);
  });
});

describe('보스 던전 6 · 신혼여행 카드값 대마왕 (12/15)', () => {
  const D = () => g.DUNGEONS.bill;
  test('등록: Lv50 + 6장 1번 클리어 · 퍼센트 피해 9% · 일시불 7종 + 불멸 2종 · 도감·단계 세트', () => {
    const d = D(); expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 6, 2, 20]);
    expect(d.stat).toEqual({ hp: 22000000, atk: 4200, def: 260, pct: 0.09 }); expect(d.drop).toEqual({ imm: 0.02, myth: 0.04, leg: 0.08 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items).filter(k => g.ITEMS[k].rar < 6); expect(ids.length).toBe(7); expect(g.immIds(d).length).toBe(3);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('bill'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'bill')).sort()).toEqual(ids.sort());
    expect(g.EQ_SETS.find(s => s.k === 'cb_set').tiers.length).toBe(5);
  });
  test('들어가기: 6장을 안 깼으면 못 들어감', () => {
    const pd = fresh({ lv: 50, ch5: { zone: 16, cleared: 2 } }); expect(g.dbossOpen(pd, 'bill')).toBe(false);
    pd.ch6 = { zone: 20, cleared: 1 }; expect(g.dbossOpen(pd, 'bill')).toBe(true);
  });
});

describe('보스 던전 7 · 낚싯줄 먹은 로봇청소기 대마왕 (12/18)', () => {
  const D = () => g.DUNGEONS.robo;
  test('등록: Lv50 + 7장 1번 클리어 · 퍼센트 피해 10% · 살림 세트 7종 · 도감·단계 세트 · 6번 던전보다 셈', () => {
    const d = D(); expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 7, 2, 26]); expect(g.zoneCh(d.map)).toBe(7);
    expect(d.stat).toEqual({ hp: 26000000, atk: 4800, def: 300, pct: 0.1 }); expect(d.drop).toEqual({ imm: 0.02, myth: 0.04, leg: 0.08 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7); expect(g.immIds(d).length).toBe(2);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('robo'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'robo')).sort()).toEqual(ids.sort());
    expect(g.EQ_SETS.find(s => s.k === 'rb_set').tiers.length).toBe(5);
    expect(g.ITEMS.rb_mop.atk).toBeGreaterThan(g.ITEMS.cb_card.atk); expect(d.stat.hp).toBeGreaterThan(g.DUNGEONS.bill.stat.hp);
  });
  test('들어가기: 7장을 안 깼으면 못 들어감', () => {
    const pd = fresh({ lv: 50, ch6: { zone: 20, cleared: 2 } }); expect(g.dbossOpen(pd, 'robo')).toBe(false);
    pd.ch7 = { zone: 25, cleared: 1 }; expect(g.dbossOpen(pd, 'robo')).toBe(true);
  });
});

describe('보스 던전 8 · 명절 잔소리 대마왕 (12/22)', () => {
  test('등록: Lv50 + 8장 1번 클리어 · 퍼센트 피해 11% · 색동 설빔 세트 7종 · 7번 던전보다 셈', () => {
    const d = g.DUNGEONS.holi; expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 8, 2, 31]); expect(g.zoneCh(d.map)).toBe(8);
    expect(d.stat).toEqual({ hp: 31000000, atk: 5400, def: 340, pct: 0.11 }); expect(d.drop).toEqual({ imm: 0.02, myth: 0.04, leg: 0.08 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7); expect(g.immIds(d).length).toBe(2);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('holi'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'holi')).sort()).toEqual(ids.sort()); expect(g.EQ_SETS.find(s => s.k === 'sl_set').tiers.length).toBe(5);
    expect(g.ITEMS.sl_hyoja.atk).toBeGreaterThan(g.ITEMS.rb_mop.atk); expect(d.stat.hp).toBeGreaterThan(g.DUNGEONS.robo.stat.hp);
  });
  test('들어가기: 8장을 안 깼으면 못 들어감', () => {
    const pd = fresh({ lv: 50, ch7: { zone: 25, cleared: 2 } }); expect(g.dbossOpen(pd, 'holi')).toBe(false);
    pd.ch8 = { zone: 29, cleared: 1 }; expect(g.dbossOpen(pd, 'holi')).toBe(true);
  });
});

describe('보스 던전 9 · 목욕 대마왕 (12/23)', () => {
  test('등록: Lv50 + 9장 1번 클리어 · 퍼센트 피해 12% · 뽀송뽀송 세트 7종 · 8번 던전보다 셈', () => {
    const d = g.DUNGEONS.bath; expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 9, 2, 34]); expect(g.zoneCh(d.map)).toBe(9);
    expect(d.stat).toEqual({ hp: 37000000, atk: 6000, def: 380, pct: 0.12 }); expect(d.drop).toEqual({ imm: 0.02, myth: 0.04, leg: 0.08 });
    expect(g.MONS[d.boss].boss).toBe(1); expect(typeof g.AI[g.MONS[d.boss].ai]).toBe('function');
    const ids = Object.keys(d.items); expect(ids.length).toBe(7); expect(g.immIds(d).length).toBe(2);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    for (const k of ids) { expect(g.ITEMS[k].bossOnly).toBe(1); expect(g.ITEMS[k].dg).toBe('bath'); }
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'bath')).sort()).toEqual(ids.sort()); expect(g.EQ_SETS.find(s => s.k === 'bt_set').tiers.length).toBe(5);
    expect(g.ITEMS.bt_shower.atk).toBeGreaterThan(g.ITEMS.sl_hyoja.atk); expect(d.stat.hp).toBeGreaterThan(g.DUNGEONS.holi.stat.hp);
  });
  test('들어가기: 9장을 안 깼으면 못 들어감', () => {
    const pd = fresh({ lv: 50, ch8: { zone: 29, cleared: 2 } }); expect(g.dbossOpen(pd, 'bath')).toBe(false);
    pd.ch9 = { zone: 33, cleared: 1 }; expect(g.dbossOpen(pd, 'bath')).toBe(true);
  });
});

describe('보스 던전 10 · 저장 공간 부족 대마왕 (12/24)', () => {
  test('등록: Lv50 + 10장 1번 클리어 · 퍼센트 피해 13% · 용량 무제한 세트 7종 · 9번 던전보다 셈', () => {
    const d = g.DUNGEONS.stor; expect([d.lv, d.chNeed, d.tries, d.map]).toEqual([50, 10, 2, 40]); expect(g.zoneCh(d.map)).toBe(10);
    expect(d.stat).toEqual({ hp: 44000000, atk: 6700, def: 420, pct: 0.13 }); expect(d.drop).toEqual({ imm: 0.02, myth: 0.04, leg: 0.08 });
    const ids = Object.keys(d.items); expect(ids.length).toBe(7); expect(g.immIds(d).length).toBe(3);
    expect(ids.filter(k => g.ITEMS[k].rar === 3).length).toBe(5); expect(ids.filter(k => g.ITEMS[k].rar === 4).length).toBe(2);
    expect(g.bookIds(g.BOOK_SETS.find(s => s.dg === 'stor')).sort()).toEqual(ids.sort()); expect(g.EQ_SETS.find(s => s.k === 'st_set').tiers.length).toBe(5);
    expect(g.ITEMS.st_cable.atk).toBeGreaterThan(g.ITEMS.bt_shower.atk); expect(d.stat.hp).toBeGreaterThan(g.DUNGEONS.bath.stat.hp);
    const pd = fresh({ lv: 50, ch9: { zone: 33, cleared: 2 } }); expect(g.dbossOpen(pd, 'stor')).toBe(false); pd.ch10 = { zone: 37, cleared: 1 }; expect(g.dbossOpen(pd, 'stor')).toBe(true);
  });
});

describe('불멸 등급 (12/15 → 12/25 세 세트)', () => {
  const IMM = ['wed', 'snore', 'bill'];
  test('등급 6 = 불멸 · 부부 세트 3개(9부위씩) · 보스 던전에서만', () => {
    expect(g.RARITY.length).toBe(8); // 12/18 운명(7)은 승급으로만
    const all = Object.keys(g.ITEMS).filter(k => g.ITEMS[k].rar === 6), D = { fd: ['ev', 'sea', 'ball'], pv: IMM, bn: ['robo', 'holi', 'bath', 'stor'] };
    expect(all.length).toBe(27);
    for (const [k, dgs] of Object.entries(D)) { const S = g.EQ_SETS.find(s => s.imm === k); expect(new Set(S.ids.map(id => g.ITEMS[id].slot)).size).toBe(9);
      expect(dgs.flatMap(d => g.immIds(g.DUNGEONS[d])).sort()).toEqual([...S.ids].sort()); for (const d of dgs) expect(g.immSet(g.DUNGEONS[d])).toBe(S); }
    for (const d of Object.values(g.DUNGEONS)) { expect(g.immIds(d).length).toBeGreaterThanOrEqual(2); expect(d.drop.imm).toBeGreaterThan(0); }
  });
  test('강화 +25 → 한계 돌파 · 거래 가능 · 도감은 불멸 세트마다 따로 (던전 도감이 안 풀림)', () => {
    const k = 'pv_ring'; expect(g.enhCap(k)).toBe(25); expect(g.brkOk(k)).toBe(true); expect(g.tradableKey(k)).toBe(true);
    for (const ims of ['fd', 'pv', 'bn']) { const B = g.BOOK_SETS.find(s => s.ims === ims); expect(g.bookIds(B).length).toBe(9);
      for (const s of g.BOOK_SETS.filter(s => s !== B)) for (const id of g.bookIds(B)) expect(g.bookIds(s)).not.toContain(id); }
  });
  test('착용 세트: 끼는 개수만큼 · 던전 세트와 따로 셈', () => {
    const S = g.EQ_SETS.find(s => s.k === 'pv_set'), W = g.EQ_SETS.find(s => s.k === 'wc_set'), pd = fresh({ lv: 50 });
    for (const k of ['pv_ring', 'pv_dress', 'pv_heel', 'wc_tiara']) { g.addItem(pd, k); pd.eq[g.ITEMS[k].slot] = k; }
    expect(g.eqSetN(pd, S)).toBe(3); expect(g.eqSetN(pd, W)).toBe(1);
    g.calcStats.length; // 세트 효과는 calcStats 에서 (다른 테스트가 검사)
  });
  test('예전 불멸 → 같은 부위 「평생 서약」 조각 (강화·재련 그대로, 착용 유지)', () => {
    const pd = fresh({ lv: 50 }); pd.inv = { fist: 1, wc_knife_im: 1, cb_card_im: 1, wc_dress_im: 1 }; pd.enh = { cb_card_im: 12 }; pd.ref = { wc_dress_im: { n: 1, lines: [] } }; pd.eq.weapon = 'cb_card_im'; pd.book = { wc_knife_im: 1 };
    g.imMigrate(pd);
    const keys = Object.keys(pd.inv); expect(keys.filter(k => k.startsWith('pv_ring')).length).toBe(2); expect(keys).toContain('pv_dress');
    expect(keys.some(k => k.includes('_im'))).toBe(false);
    expect(g.ITEMS[pd.eq.weapon].name).toBe(g.ITEMS.pv_ring.name); expect(pd.enh[pd.eq.weapon]).toBe(12); expect(pd.ref.pv_dress).toBeTruthy(); expect(pd.book.pv_ring).toBe(1);
  });
  test('드롭: 4번 던전부터 2% 안이면 불멸, 그다음 신화 4% · 전설 8%', () => {
    for (const id of IMM) { const pd = fresh({ lv: 50, boriJoined: true }), d = g.DUNGEONS[id];
      expect(g.ITEMS[g.dbossRoll(pd, id, 0.019)].rar).toBe(6); expect(g.ITEMS[g.dbossRoll(pd, id, 0.021)].rar).toBe(4);
      expect(g.ITEMS[g.dbossRoll(pd, id, 0.061)].rar).toBe(3); expect(g.dbossRoll(pd, id, 0.141)).toBe(null); expect(d.drop.myth).toBe(0.04); }
  });
  test('천장: 같은 세트 던전을 40번 깨는 동안 안 나오면 다음엔 꼭 · 나오면 다시 0 · 세트마다 따로 셈', () => {
    const pd = fresh({ lv: 50, boriJoined: true }), wed = g.DUNGEONS.wed, bill = g.DUNGEONS.bill;
    for (let i = 0; i < g.IMM_PITY; i++) { expect(withRandom(0.9, () => g.dbossRand(pd, i % 2 ? wed : bill))).toBe(0.9); g.dbossPity(pd, i % 2 ? wed : bill, null); }
    expect(withRandom(0.9, () => g.dbossRand(pd, wed))).toBe(0); expect(withRandom(0.9, () => g.dbossRand(pd, g.DUNGEONS.ev))).toBe(0.9);
    const got = g.dbossRoll(pd, 'wed', 0); expect(g.ITEMS[got].rar).toBe(6); g.dbossPity(pd, wed, got); expect(pd.dboss.pity.pv).toBe(0);
  });
});

describe('운명 등급 (12/18)', () => {
  const mk = () => { const pd = fresh({ lv: 50, gold: 400000000, stones: 30000 }); g.addItem(pd, 'pv_ring', 30); g.addItem(pd, 'pv_bag'); pd.eq.weapon = 'pv_ring'; g.G.pd = pd; return pd; };
  test('불멸 +30 + 다른 불멸 1개 + 강화석 2만 + 골드 3억 → 운명(등급 7) · 재료 사라짐 · 기본 능력치 ×1.3', () => {
    const pd = mk(); expect(g.fatePlan(pd, 'pv_ring')).toMatchObject({ ok: true, mat: 'pv_bag' });
    const atk0 = g.calcStats(pd).atk;
    expect(g.fateDo(pd, 'pv_ring')).toBe('pv_bag');
    expect([g.isFate(pd, 'pv_ring'), g.rarOf(pd, 'pv_ring'), !!pd.inv.pv_bag, pd.stones, pd.gold]).toEqual([true, 7, false, 10000, 100000000]);
    expect(g.calcStats(pd).atk).toBeGreaterThan(atk0 * 1.05);
    expect(g.ITEMS.pv_ring.rar).toBe(6); // 장비 정의는 그대로 (서버 장비표·등록부 안 바뀜)
  });
  test('조건: +30 아니면 · 재료 없으면 · 강화석·골드 모자라면 안 됨 / 운명은 거래·분해 불가', () => {
    let pd = mk(); pd.enh.pv_ring = 29; expect(g.fatePlan(pd, 'pv_ring').why).toBe('enh');
    pd = mk(); g.dropItem(pd, 'pv_bag'); expect(g.fatePlan(pd, 'pv_ring').why).toBe('mat');
    pd = mk(); pd.stones = 100; expect(g.fatePlan(pd, 'pv_ring').why).toBe('stones');
    pd = mk(); pd.gold = 1; expect(g.fatePlan(pd, 'pv_ring').why).toBe('gold');
    pd = mk(); expect(g.fatePlan(pd, 'pv_bag').why).toBe('enh'); expect(g.fatePlan(pd, 'h6_baguette').why).toBe('rar');
    g.fateDo(pd, 'pv_ring'); expect(g.tradableKey('pv_ring')).toBe(false); pd.eq.weapon = 'fist'; expect(g.canDismantle('pv_ring')).toBe(false);
    expect(g.fatePlan(pd, 'pv_ring').why).toBe('done');
  });
});

describe('던전 골드 (12/24)', () => {
  test('첫 던전 50만 ~ 열 번째 800만, 뒤로 갈수록 많음 · 하루에 다 돌아도 서버 세이브 검사 기본 한도 안', () => {
    const D = Object.values(g.DUNGEONS).sort((a, b) => a.ch - b.ch), base = D.map(d => d.reward.gold); expect(base[0]).toBe(500000); expect(base[base.length - 1]).toBe(8000000);
    for (let i = 1; i < base.length; i++) expect(base[i]).toBeGreaterThan(base[i - 1]);
    let day = 0; for (const d of D) { g.G.dboss = { L: d.L }; const m = g.loopMul().gold; g.G.dboss = null; day += d.tries * (d.reward.gold + g.MONS[d.boss].gold[1] * m * 2.5); } // 골드 획득 +150% 까지 붙은 희수
    expect(day).toBeLessThan(g.RULES.save.gold[0]);
  });
});

describe('이번 주 던전 (12/25)', () => {
  const KST = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi), all = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => ['ch' + c, { cleared: 1 }]));
  const live = f => { localStorage.removeItem('hb_noweek'); try { return f(); } finally { localStorage.setItem('hb_noweek', '1'); } };
  test('월요일 0시(한국)에 바뀌고 7주에 한 바퀴 · 12/21 주는 4번, 12/28 주는 8번 던전', () => live(() => {
    const pd = Object.assign(g.newPD(), { lv: 50, cleared: 1 }, all), at = t => g.weekDg(pd, t);
    expect(at(KST(2026, 12, 21))).toBe('wed'); expect(at(KST(2026, 12, 27, 23, 59))).toBe('wed'); expect(at(KST(2026, 12, 28))).toBe('holi'); expect(at(KST(2026, 12, 20, 23, 59))).toBe('stor'); expect(at(KST(2027, 2, 8))).toBe('wed');
    expect([g.weekDays(KST(2026, 12, 21)), g.weekDays(KST(2026, 12, 25, 12)), g.weekDays(KST(2026, 12, 27, 23))]).toEqual([7, 3, 1]);
    expect([...g.WEEK.ids].sort()).toEqual(Object.keys(g.DUNGEONS).filter(k => g.DUNGEONS[k].ch >= 4).sort());
  }));
  test('아직 못 들어가면 갈 수 있는 마지막 던전, 하나도 없으면 없음 · 확률은 그 던전만 2배', () => live(() => {
    const T = KST(2026, 12, 22), low = Object.assign(g.newPD(), { lv: 50, cleared: 1, ch2: { cleared: 1 }, ch3: { cleared: 1 } }); expect(g.weekDg(low, T)).toBe('ball'); expect(g.weekDg(Object.assign(g.newPD(), { lv: 10 }), T)).toBe('');
    const pd = Object.assign(g.newPD(), { lv: 50, cleared: 1 }, all), w = g.weekDg(pd); for (const k in g.DUNGEONS) expect(g.immP(pd, k)).toBeCloseTo(g.DUNGEONS[k].drop.imm * (k === w ? 2 : 1), 6);
  }));
  test('2배로 받아도 하루 던전 골드가 서버 세이브 검사 기본 한도 안', () => {
    let day = 0, top = 0; for (const d of Object.values(g.DUNGEONS)) { g.G.dboss = { L: d.L }; const m = g.loopMul().gold; g.G.dboss = null; day += d.tries * (d.reward.gold + g.MONS[d.boss].gold[1] * m * 2.5); top = Math.max(top, d.tries * d.reward.gold * (g.WEEK.gold - 1)); }
    expect(day + top).toBeLessThan(g.RULES.save.gold[0]); expect(g.WEEK.stones).toBeLessThan(g.RULES.save.stones[0]);
  });
  test('보통·하드 열 곳을 한꺼번에 처음 다 깨도 강화석이 서버 세이브 검사에 안 깎임 (12/28 안녀엉 — 몇 분 만에 다 깸)', () => {
    let n = g.WEEK.stones; for (const d of Object.values(g.DUNGEONS)) n += d.reward.stones + d.reward.first + d.reward.stones * g.HARD.stones + g.HARD.first;
    expect(n).toBeGreaterThan(20000); expect(n * 1.5).toBeLessThan(g.RULES.save.stones[0]);
  });
});
