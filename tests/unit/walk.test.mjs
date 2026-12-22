// 보리 산책 (12/22): 하루 2번 · 간식 효과 · 세기 맞춤 · 도장 교환소
import { describe, test, expect, beforeEach } from 'vitest';
import { g, fresh } from './helpers.mjs';

const pd = (over = {}) => { g.G.walk = null; const s = fresh(over); g.G.P = null; g.calcStats(); return s; };

describe('보리 산책', () => {
  beforeEach(() => { g.G.walk = null; g.G.P = null; });
  test('장소 3곳: 몬스터·대장·대장 패턴·배경이 다 있고 골드·경험치·장비는 안 떨어짐', () => {
    expect(Object.keys(g.WALK_DEF.places)).toEqual(['park', 'market', 'river']);
    for (const p of Object.values(g.WALK_DEF.places)) {
      expect(g.WALK_DEF.themes[p.theme], p.theme).toBeTruthy(); expect(g.WALK_DEF.ai[g.MONS[p.boss].ai], p.boss).toBeTypeOf('function'); expect(g.MONS[p.boss].boss).toBe(1);
      for (const [k] of [...p.mons, [p.boss, 1]]) { const m = g.MONS[k]; expect(m, k).toBeTruthy(); expect(g.MONSPR[m.spr], k).toBeTruthy(); expect([m.xp, ...m.gold, (m.drops || []).length], k).toEqual([0, 0, 0, 0]); }
    }
    for (const a of ['goal', 'max', 'hp', 'pct']) expect(g.WALK[a].length, a).toBe(g.WALK.segs);
  });
  test('하루 2번, 날짜가 바뀌면 횟수만 다시 · 보리를 만나야 갈 수 있음 · 도장은 그대로', () => {
    const s = pd({ boriJoined: false }); expect([g.walkOpen(s), g.walkLeft(s)]).toEqual([false, 0]);
    s.boriJoined = true; expect(g.walkLeft(s)).toBe(2); g.walkOf(s).n = 2; g.walkStamp(s, 9); expect(g.walkLeft(s)).toBe(0);
    s.walk.day = '2020-1-1'; expect([g.walkLeft(s), s.walk.st, s.walk.tot]).toEqual([2, 9, 9]);
  });
  test('간식: 아이콘·글이 있고, 고르기는 겹치지 않고 최대로 먹은 건 안 나옴', () => {
    for (const [id, s] of Object.entries(g.SNACKS)) { expect(g.ICONS[g.snackIcon(id)], id).toBeTruthy(); expect(s.up.length, id).toBeGreaterThan(3); expect(Object.keys(s.m).length, id).toBeGreaterThan(0); }
    for (let i = 0; i < 200; i++) { const r = g.snackRoll(['bottle', 'spicy', 'spicy'], 4); expect(new Set(r).size).toBe(4); expect(r.includes('bottle') || r.includes('spicy')).toBe(false); }
    const m = g.walkMods(['spicy', 'spicy', 'sweet', 'ame', 'dal']); expect(m.atk).toBe(4); expect(m.taken).toBeCloseTo(1.7 * 1.7 * 0.7); expect([m.aspd, m.stamp]).toEqual([0.35, 3]);
  });
  test('간식 효과는 산책 중 필드에서만 — 랭킹 스냅샷에는 안 붙음', () => {
    pd({ lv: 50, boriJoined: true }); const base = g.calcStats(), a0 = base.atk, b0 = base.boriMul, p0 = g.pvpSnap().power;
    g.G.walk = { snacks: ['spicy', 'jerky', 'ame', 'bung', 'sweet'], raw: false }; g.G.P = { hp: 1, mp: 1, buffs: {} };
    const st = g.calcStats(); expect(st.atk).toBe(a0 * 2); expect(st.boriMul).toBeCloseTo(b0 * 2.5); expect(st.taken).toBeCloseTo(1.7 * 0.7); expect(st.rateMul).toBeCloseTo(1.35);
    expect(g.pvpSnap().power).toBe(p0); expect(g.G.st.atk).toBe(a0 * 2); // 스냅샷을 만든 뒤엔 다시 산책 능력치
    g.G.walk.raw = true; expect(g.calcStats().atk).toBe(a0); g.G.walk = null; expect(g.calcStats().taken).toBeUndefined();
  });
  test('몬스터 기준은 내 세기를 따라감 (센 희수일수록 큼) · 처음 하는 사람은 덜 아프고 적게', () => {
    const e = (over) => { const s = pd(over); return g.walkEst(g.G.st, s); };
    const a = e({ lv: 4, skills: { fist: 2, smash: 1 } }), b = e({ lv: 30, skills: { fist: 5, smash: 5, nag: 5 } }), c = e({ lv: 50, job: 'dev', skills: { fist: 5, smash: 5, nag: 5, flash: 5, menhera: 4 } });
    expect(b).toBeGreaterThan(a * 4); expect(c).toBeGreaterThan(b * 2);
    const x = g.walkEase({ lv: 4 }), y = g.walkEase({ lv: 50 }), z = g.walkEase({ lv: 50, job: 'dev' }); expect(x.p).toBeLessThan(y.p); expect(y.p).toBeLessThan(z.p); expect(x.n).toBeLessThan(y.n);
  });
  test('도장 교환소: 던전 8개 전설 5·신화 2, 뒤 던전일수록 비쌈 · 불멸과 다른 장비는 안 됨', () => {
    let last = 0;
    for (const dg of Object.keys(g.DUNGEONS)) { const ids = g.walkGoods(dg); expect(ids.filter(id => g.ITEMS[id].rar === 3).length, dg).toBe(5); expect(ids.filter(id => g.ITEMS[id].rar === 4).length, dg).toBe(2);
      const p = Math.min(...ids.map(g.walkPrice)); expect(p).toBeGreaterThan(last); last = p; }
    expect([g.walkPrice('pv_ring'), g.walkPrice('starstick'), g.walkPrice('없음')]).toEqual([0, 0, 0]);
    // 하루 2번이면 전설은 일주일 안, 신화는 2~3주 안
    const day = 2 * (g.WALK.segs + g.WALK.finish + 2); expect(Math.min(...g.walkGoods('ev').map(g.walkPrice))).toBeLessThanOrEqual(day * 7); expect(Math.max(...Object.keys(g.DUNGEONS).flatMap(d => g.walkGoods(d).map(g.walkPrice)))).toBeLessThanOrEqual(day * 21);
  });
  test('헤어 「도토리 브라운」은 끝까지 10번', () => { const s = pd({}), h = g.HAIRS.find(x => x.k === 'acorn'); expect(g.hairOk(s, h)).toBe(false); g.walkOf(s).clr = 10; expect(g.hairOk(s, h)).toBe(true); });
});
