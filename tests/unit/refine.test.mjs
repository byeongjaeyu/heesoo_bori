import { describe, test, expect } from 'vitest';
import { g, fresh, withRandom } from './helpers.mjs';

describe('강화석 교환소', () => {
  test('하루 5,000개, 많이 살수록 비쌈 (300개 210만G · 5,000개 9,260만G)', () => {
    expect(g.xchCost(0, 100)).toBe(300000); expect(g.xchCost(0, 300)).toBe(2100000); expect(g.xchCost(150, 10)).toBe(60000);
    expect(g.xchCost(0, 5000)).toBe(92600000); expect(g.xchCost(295, 10)).toBe(5 * 12000 + 5 * 15000); expect(g.XCH_MAX).toBe(5000);
  });
  test('한도·골드 안에서만 삼', () => {
    const pd = fresh({ gold: 1e9, stones: 0 }); g.xchBuy(Infinity); expect(pd.stones).toBe(5000); expect(pd.gold).toBe(1e9 - 92600000);
    g.xchBuy(10); expect(pd.stones).toBe(5000); // 오늘 한도
    const p3 = fresh({ gold: 2100000 + 15000 * 3 + 100, stones: 0 }); g.xchBuy(Infinity); expect(p3.stones).toBe(303); expect(p3.gold).toBe(100); // 구간 넘어가며 골드 끝까지
    const p2 = fresh({ gold: 31000, stones: 0 }); g.xchBuy(Infinity); expect(p2.stones).toBe(10); expect(p2.gold).toBe(1000);
  });
});

describe('장비 재련', () => {
  test('등급별 줄 수: 일반·희귀 1, 영웅·전설 2, 신화·초월 3', () => {
    expect([0, 1, 2, 3, 4, 5].map(r => g.refLineN({ rar: r }))).toEqual([1, 1, 2, 2, 3, 3]);
  });
  test('골드를 쓰고 옵션이 붙으며 능력치에 반영, 잠근 줄은 유지되고 값이 오름', () => {
    const pd = fresh({ lv: 50, gold: 1e9 }); pd.inv.starstick = 1; pd.eq.weapon = 'starstick'; g.calcStats();
    const atk0 = g.G.st.atk, c0 = g.refCost(pd, 'starstick');
    expect(g.refine('starstick')).toBe(true); expect(pd.gold).toBe(1e9 - c0); expect(pd.ref.starstick.lines.length).toBe(3);
    // 공격 옵션을 직접 넣어 반영 확인
    pd.ref.starstick.lines[0] = { k: 'atkP', v: 10, g: 2, x: 1 }; g.calcStats(); expect(g.G.st.atk).toBeGreaterThan(atk0 * 1.08);
    g.refLock('starstick', 0); expect(g.refCost(pd, 'starstick')).toBe(c0 * 2);
    for (let i = 0; i < 5; i++) g.refine('starstick');
    expect(pd.ref.starstick.lines[0]).toMatchObject({ k: 'atkP', v: 10 });
    // 같은 옵션도 여러 줄 나옴 (12/15 「공공공 가능하게」) — 난수를 고정하면 세 줄이 같은 옵션
    g.refLock('starstick', 0); withRandom(0.01, () => g.refine('starstick'));
    const ks = pd.ref.starstick.lines.map(l => l.k); expect(new Set(ks).size).toBe(1);
    const st1 = g.G.st.atk; pd.ref.starstick.lines = [{ k: 'atkP', v: 10, g: 2, x: 1 }, { k: 'atkP', v: 10, g: 2, x: 1 }, { k: 'atkP', v: 10, g: 2, x: 1 }]; g.calcStats(); expect(g.refSum(pd).atkP).toBe(30); expect(g.G.st.atk).toBeGreaterThan(st1);
  });
  test('부위별 옵션 (12/22): 공격력은 무기·장갑·보리 장비, 골드는 신발·가방·보리 장난감 — 굴려도 그 부위 옵션만 · 공공공은 그대로 가능 · 예전 옵션은 유지', () => {
    expect(Object.keys(g.REF_POOL).sort()).toEqual([...g.SLOTS, ...g.BSLOTS].sort());
    for (const sl of g.SLOTS) { expect(g.REF_POOL[sl]).toHaveLength(4); expect(new Set(g.REF_POOL[sl]).size).toBe(4); }
    for (const k of g.REF_KEYS) expect(g.refSlotsOf(k).length, k).toBeGreaterThan(0);
    expect(g.refSlotsOf('atkP')).toEqual(['weapon', 'glove', 'bcloth', 'btoy']); expect(g.REF_KEYS).not.toContain('boriP'); expect(g.refSlotsOf('goldP')).toEqual(['shoes', 'bag', 'btoy']);
    const pick = sl => Object.keys(g.ITEMS).find(id => g.ITEMS[id].slot === sl && !g.ITEMS[id].start && g.ITEMS[id].rar >= 4);
    for (const sl of [...g.SLOTS, ...g.BSLOTS]) {
      const id = pick(sl), pd = fresh({ lv: 50, gold: 1e12, boriJoined: true }); pd.inv[id] = 1; const seen = new Set();
      for (let i = 0; i < 120; i++) { g.refine(id); for (const l of pd.ref[id].lines) seen.add(l.k); }
      expect([...seen].sort(), sl).toEqual([...g.REF_POOL[sl]].sort());
    }
    // 예전에 모자에 붙은 공격력: 효과 그대로, 잠그면 다시 굴려도 남음
    const hat = pick('hat'), pd = fresh({ lv: 50, gold: 1e12 }); pd.inv[hat] = 1; pd.eq.hat = hat;
    pd.ref = { [hat]: { n: 1, lines: [{ k: 'atkP', v: 15, g: 3, x: 1, lk: 1 }, { k: 'atkP', v: 10, g: 2, x: 1 }, { k: 'hpP', v: 5, g: 0, x: 1 }] } };
    expect(g.refSum(pd).atkP).toBe(25); expect(g.refOld(g.ITEMS[hat], pd.ref[hat].lines[0])).toBe(true); expect(g.refOld(g.ITEMS[hat], pd.ref[hat].lines[2])).toBe(false);
    g.G.pd = pd; g.refine(hat); expect(pd.ref[hat].lines[0]).toMatchObject({ k: 'atkP', v: 15 }); expect(pd.ref[hat].lines.slice(1).every(l => g.REF_POOL.hat.includes(l.k))).toBe(true);
    // 다른 부위에서 고른 자동 재련 목표(공격력)로 모자를 굴려도 「아무거나」로 쳐서 골드를 다 쓰지 않음
    pd.refAim = { k: 'atkP', g: 1, n: 1000 }; pd.ref[hat].lines = []; const r = g.refRun(hat); while (r.step()); expect(r.hit).toBeTruthy(); expect(r.n).toBeLessThan(200);
  });
  test('옵션 등급마다 값이 겹치지 않고 크게 벌어짐 (12/15): 공격 일반 2~4.4 · 희귀 5~7.4 · 전설 8.3~11 · 신화 12.8~17', () => {
    const G2 = g.REF_GRADE; for (let i = 1; i < G2.length; i++) expect(G2[i].a).toBeGreaterThan(G2[i - 1].b);
    const rng = gi => [2 + 6 * G2[gi].a, 2 + 6 * G2[gi].b].map(v => Math.round(v * 10) / 10);
    expect([0, 1, 2, 3].map(rng)).toEqual([[2, 4.4], [5, 7.4], [8.3, 11], [12.8, 17]]);
    expect(G2.map(x => x.p)).toEqual([0.7, 0.22, 0.07, 0.01]);
    const l = withRandom(0.999, () => g.refRoll(['atkP'], [])); expect(l.x).toBe(1);
  });
  test('예전 표로 뽑은 줄은 같은 자리 비율로 새 표 값으로 한 번 올라감 (내려가지 않음)', () => {
    const L = [{ k: 'atkP', v: 7.7, g: 2 }, { k: 'atkP', v: 12, g: 3 }, { k: 'atkP', v: 4.4, g: 1 }, { k: 'atkP', v: 3, g: 0 }, { k: 'atkP', v: 9, g: 2, x: 1 }];
    for (const l of L) g.refUp(l);
    expect(L.map(l => l.v)).toEqual([11, 17, 5, 3, 9]); expect(L.every(l => l.x === 1)).toBe(true);
    g.refUp(L[0]); expect(L[0].v).toBe(11); // 두 번 안 올림
    const pd = fresh({ lv: 50 }); pd.inv.starstick = 1; pd.eq.weapon = 'starstick'; pd.ref = { starstick: { n: 1, lines: [{ k: 'critD', v: 18.25, g: 2 }] } }; g.calcStats();
    expect(pd.ref.starstick.lines[0]).toMatchObject({ v: 25.7, x: 1 }); // 장착 장비는 calcStats 에서도 올림(거래로 받은 예전 줄)
  });
  test('없앤 옵션 「보리 공격」 (12/24)은 같은 등급·같은 자리의 공격력으로 — 세이브·거래로 받은 줄·경매장 글·자동 재련 목표 모두', () => {
    const G2 = g.REF_GRADE, id = 'toy_carp', pd = fresh({ lv: 50, boriJoined: true }); pd.inv[id] = 1; pd.beq.btoy = id; g.calcStats(); const a0 = g.G.st.atk, b0 = g.G.st.boriMul;
    pd.ref = { [id]: { n: 1, lines: [{ k: 'boriP', v: 25.5, g: 3, x: 1, lk: 1 }, { k: 'boriP', v: 3, g: 0, x: 1 }, { k: 'boriP', v: 16.5, g: 3 }] } }; g.calcStats();
    const L = pd.ref[id].lines; expect(L.map(l => l.k)).toEqual(['atkP', 'atkP', 'atkP']); expect(L[0]).toMatchObject({ v: 17, g: 3, lk: 1 }); expect(L[1].v).toBe(2); expect(L[2].v).toBe(17);
    for (const l of L) { expect(l.v).toBeGreaterThanOrEqual(2 + 6 * G2[l.g].a - 0.05); expect(l.v).toBeLessThanOrEqual(2 + 6 * G2[l.g].b + 0.05); }
    expect(g.G.st.atk).toBeGreaterThan(a0 * 1.3); expect(g.G.st.boriMul).toBeCloseTo(b0, 5); // 보리 장비 자체의 보리 공격은 그대로
    expect(g.refLineTxt({ k: 'boriP', v: 12, g: 2, x: 1 })).toBe('공격력 +8%'); pd.refAim = { k: 'boriP', g: 2, n: 50 }; expect(g.refAimIt(pd, g.ITEMS[id]).k).toBe('atkP');
  });
  test('골드 부족하면 안 됨, 시작 장비는 재련 불가', () => {
    const pd = fresh({ gold: 10 }); pd.inv.starstick = 1; pd.eq.weapon = 'starstick';
    expect(g.refine('starstick')).toBe(false); expect(pd.ref).toBeUndefined();
    pd.gold = 1e9; expect(g.refine('fist')).toBe(false);
  });
  test('보스 피해 옵션은 보스에게만', () => {
    const pd = fresh({ lv: 50 }); pd.inv.starstick = 1; pd.eq.weapon = 'starstick'; pd.ref = { starstick: { lines: [{ k: 'bossP', v: 50, g: 3 }], n: 1 } }; g.calcStats();
    const hit = boss => withRandom(0.5, () => g.dealDamage({ hp: 1e9, def: 0, boss, x: 0, y: 0, m: {} }, 1000, { noCrit: true }));
    expect(hit(1) / hit(0)).toBeCloseTo(1.5, 1);
  });
});

describe('탑의 기운 (보스 타워 10층마다 공격·방어·최대 HP +1%)', () => {
  test('9층 0% · 10층 1% · 55층 5%, calcStats 에 곱해짐', () => {
    const base = fresh({ lv: 50 }), st0 = { ...g.G.st };
    expect(g.towerAura(base)).toBe(0);
    const p9 = fresh({ lv: 50, tower: { best: 9 } }); expect(g.towerAura(p9)).toBe(0);
    const p = fresh({ lv: 50, tower: { best: 55 } }); expect(g.towerAura(p)).toBeCloseTo(0.05);
    expect(g.G.st.atk).toBe(Math.round(st0.atk * 1.05)); expect(g.G.st.def).toBe(Math.round(st0.def * 1.05)); expect(g.G.st.hp).toBe(Math.round(st0.hp * 1.05));
  });
});
