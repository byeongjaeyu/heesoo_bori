// 사냥터 (12/25, core/hunt.js): 난이도 기준 · 열림 · 나오는 장비(신화까지) · 단골 도장
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const pd = o => Object.assign(g.newPD(), { lv: 50, boriJoined: true }, o), le = n => g.loopEff(n);
const all = () => { const p = fresh({ lv: 50, cleared: 5, boriJoined: true }); for (let c = 2; c <= 12; c++) p['ch' + c] = { zone: g.CH_Z0[c], cleared: 1 }; return p; };
const into = (z, p) => { g.G.pd = p; g.G.zone = z; g.G.inf = { zone: z, loop: 30, wave: 1, ramp: false, kills: 0 }; g.calcStats(); };

describe('난이도: 내가 깬 가장 어려운 곳', () => {
  test('아무것도 안 깼으면 0 · 1장만 하면 진행 중 회차(첫 스테이지면 마지막으로 깬 회차)', () => {
    expect(g.huntTop(pd({ lv: 5 }))).toBe(0); expect(g.huntTop(pd({ cleared: 5, zone: 2 }))).toBe(le(5)); expect(g.huntTop(pd({ cleared: 5, zone: 0 }))).toBe(le(4));
  });
  test('다른 장이 더 어려우면 그 장 · 시작만 한 장은 빼고 · 계산해도 세이브에 빈 기록이 안 생김', () => {
    const p = pd({ cleared: 12, zone: 2, ch2: { zone: g.CH_Z0[2], cleared: 46 }, ch3: { zone: g.CH_Z0[3] + 1, cleared: 72 }, ch4: { zone: g.CH_Z0[4], cleared: 23 } }); expect(g.huntTop(p)).toBe(g.CH_BASE_L[3] + le(72)); expect(g.huntTop(p)).toBe(g.zoneL(p, g.CH_Z0[3] + 1));
    expect(g.huntTop(pd({ cleared: 30, zone: 1, ch2: { zone: g.CH_Z0[2], cleared: 0 } }))).toBe(le(30)); expect(g.huntTop(pd({ cleared: 3, zone: 1, ch2: { zone: g.CH_Z0[2] + 2, cleared: 0 } }))).toBe(g.CH_BASE_L[2]);
    const q = pd({ cleared: 3, zone: 1 }); g.huntTop(q); expect(q.ch2).toBeUndefined();
  });
  test('세기: 순한맛 < 보통맛 < 매운맛, 몰이는 보통맛에서 시작해 단계마다 세지고 값도 커짐', () => {
    const p = all(), L = ['easy', 'mid', 'hard', 'ramp'].map(k => g.huntL(p, k)); expect(L[0]).toBeLessThan(L[1]); expect(L[1]).toBeLessThan(L[2]); expect(L[3]).toBe(L[1]);
    into(5, p); const a = g.infWaveMul(); expect([a.hp, a.atk]).toEqual([1, 1]); g.G.inf.wave = 20; expect(g.infWaveMul()).toEqual(a); g.G.inf.ramp = true; const b = g.infWaveMul(); expect(b.hp).toBeGreaterThan(3); expect(b.gold / a.gold).toBeGreaterThan(2); expect(b.gold / a.gold).toBeLessThan(b.hp);
    g.infFall(); expect(g.G.inf.wave).toBe(16); g.G.inf.wave = 1; g.infFall(); expect(g.G.inf.wave).toBe(1); g.G.inf = null; expect(g.infWaveMul()).toEqual({ hp: 1, atk: 1, xp: 1, gold: 1 });
  });
});

describe('열린 사냥터', () => {
  test('STAGE 1 은 처음부터 · 깬 스테이지만 · 그 장을 한 번 깨면 전부', () => {
    const n = p => g.ZONES.filter((_, z) => g.huntOpen(p, z)).length;
    expect(n(pd({ lv: 1 }))).toBe(1); expect(n(pd({ lv: 10, zone: 2 }))).toBe(2); expect(n(pd({ cleared: 1 }))).toBe(4); expect(n(pd({ cleared: 1, ch2: { zone: 6, cleared: 0 } }))).toBe(6); expect(n(all())).toBe(g.ZONES.length);
    expect(g.huntLast(pd({ cleared: 1, ch2: { zone: 6, cleared: 0 } }))).toBe(5); expect(g.huntLast(pd({ cleared: 1, hunt: { z: 2 } }))).toBe(2); expect(g.huntLast(pd({ lv: 1, hunt: { z: 9 } }))).toBe(0);
  });
});

describe('나오는 장비', () => {
  test('45곳 모두 잘 나오는 신화가 있고, 그 장 세트의 조각 · 장마다 합치면 세트가 다 됨', () => {
    for (let c = 1; c <= 11; c++) {
      const S = g.EQ_SETS.find(s => s.ch === (c <= 2 ? 1 : Math.min(c, 10))), got = new Set();
      for (const z of g.huntZones(c)) { const F = g.huntFocus(z, 4); expect(F.length, 'z' + z).toBeGreaterThan(0); for (const id of F) { expect(S.ids).toContain(id); got.add(id); } }
      expect([...got].sort(), 'c' + c).toEqual([...S.ids].sort());
    }
    expect(g.huntZones(2).flatMap(z => g.huntFocus(z, 3)).sort()).toEqual([...g.EQ_SETS.find(s => s.ch === 2).ids].sort());
  });
  test('굴려도 신화까지만: 초월·불멸은 절대 안 나오고, 신화는 이 스테이지 부위가 반 넘게', () => {
    const r4 = g.DROP_RATE[4], gf = g.HUNT.gift; g.DROP_RATE[4] = 1 / 2500; g.HUNT.gift = 1 / 30000; // 신화는 아주 드물어서 굴려 보는 동안만 올림
    for (const z of [2, 6, 13, 24, 40]) {
      into(z, all()); let myth = 0, foc = 0, top = 0; const F = g.huntFocus(z, 4);
      for (let i = 0; i < 60000; i++) { const l = g.rollLoot(25); if (!l || !l.id) continue; const it = g.ITEMS[l.id]; top = Math.max(top, it.rar); expect(it.rar).toBeLessThanOrEqual(4); if (it.rar === 4 && !l.gift) { myth++; if (F.includes(l.id)) foc++; } if (l.gift) expect(g.huntGifts(z)).toContain(l.id); }
      expect(top).toBe(4); expect(myth).toBeGreaterThan(300); expect(foc / myth).toBeGreaterThan(0.6); expect(foc / myth).toBeLessThan(1);
    }
    g.DROP_RATE[4] = r4; g.HUNT.gift = gf; g.G.inf = null;
  });
  test('단골 사은품 아홉 가지: 부위가 다 다르고 거래 가능한 신화, 일반 드롭·던전에는 없음', () => {
    const ids = Object.values(g.HUNT_GIFT); expect(new Set(ids.map(id => g.ITEMS[id].slot)).size).toBe(9);
    for (const [c, id] of Object.entries(g.HUNT_GIFT)) { const it = g.ITEMS[id]; expect([it.rar, it.bossOnly, it.hg]).toEqual([4, 1, Number(c)]); expect(g.tradableKey(id)).toBe(true); for (let k = 1; k <= 10; k++) expect(g.fieldIds(k, 4)).not.toContain(id); expect(g.whereOf(id).join()).toContain(c + '장 사냥터'); }
    expect(g.EQ_SETS.find(s => s.k === 'hunt_set').ids.slice().sort()).toEqual(ids.slice().sort()); expect(g.bookIds(g.BOOK_SETS.find(s => s.k === 'hunt')).sort()).toEqual(ids.slice().sort());
    expect(g.huntGifts(38).length).toBe(9); const p = all(); for (const id of ids.slice(1)) p.inv[id] = 1; for (let i = 0; i < 20; i++) expect(g.huntGift(p, 38)).toBe(ids[0]); // 10장은 없는 것부터
  });
  test('도장마다 드롭 +10%', () => {
    const p = all(); into(12, p); const a = g.huntMul(12); p.hunt = { k: { 12: g.HUNT.star[4] } }; expect(g.huntMul(12) / a).toBeCloseTo(1.5); g.G.inf = null;
  });
});

describe('단골 도장', () => {
  test('잡은 수가 차면 도장·강화석, 3개째에 사은품(없을 때만), 한꺼번에 많이 잡아도 다 줌', () => {
    const p = all(); p.stones = 0; expect(g.huntAdd(p, 8, g.HUNT.star[0] - 1)).toEqual([]); expect(g.huntAdd(p, 8)).toEqual([{ star: 1, stone: g.HUNT.stone[0], gift: '' }]); expect(g.huntStars(p, 8)).toBe(1);
    const r = g.huntAdd(p, 8, g.HUNT.star[4]); expect(r.map(x => x.star)).toEqual([2, 3, 4, 5]); expect(r.map(x => x.gift)).toEqual(['', 'hg_hammer', '', '']); expect(p.stones).toBe(g.HUNT.stone.reduce((a, b) => a + b)); expect(g.huntStarSum(p)).toBe(5);
    p.inv.hg_hammer = 1; expect(g.huntAdd(p, 9, g.HUNT.star[2]).map(x => x.gift)).toEqual(['', '', '']); // 이미 있으면 강화석만
    expect(p.stones).toBeLessThan(g.RULES.save.stones[0]);
  });
});
