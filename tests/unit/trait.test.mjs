// 스킬 강화 (12/26 사용자 「각성 한 1000까지 스킬 강화할 수 있게, 커피 투척 예시처럼」, core/trait.js)
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const hero = (aw, job, o) => fresh(Object.assign({ lv: 50, aw, job, skills: { fist: 5, smash: 5, nag: 5, flash: 5, menhera: 4 } }, o));

describe('스킬 강화', () => {
  test('점수: 각성 20마다 1점, ★1,000이면 50점 = 스킬 다섯 개 × 10단계 · 직업이 없으면 0', () => {
    expect([19, 20, 247, 577, 999, 1000, 3000].map(a => g.trPts(hero(a, 'career')))).toEqual([0, 1, 12, 28, 49, 50, 50]);
    expect(g.trPts(hero(500))).toBe(0); expect(g.TR_IDS.length * g.TRAIT.max).toBe(g.TRAIT.top / g.TRAIT.step);
    expect([g.trNext(hero(247, 'dev')), g.trNext(hero(240, 'dev')), g.trNext(hero(1200, 'dev'))]).toEqual([260, 260, 0]);
  });
  test('갈래 고르기·단계 올리기·바꿔도 단계 그대로·점수와 10단계까지만·초기화·직업마다 따로', () => {
    const pd = hero(247, 'career'); expect(g.trUp(pd, 'smash', 1)).toBe(0); // 갈래를 먼저 골라야
    expect(g.trPick(pd, 'smash', 0)).toBe(true); expect(g.trPick(pd, 'smash', 3)).toBe(false); expect(g.trUp(pd, 'smash', 99)).toBe(10); expect([g.trUsed(pd), g.trLeft(pd)]).toEqual([10, 2]);
    g.trPick(pd, 'smash', 1); expect(g.trOf(pd).smash).toEqual([1, 10]); g.trPick(pd, 'nag', 2); expect(g.trUp(pd, 'nag', 5)).toBe(2); expect(g.trLeft(pd)).toBe(0);
    pd.job = 'dev'; expect(g.trLeft(pd)).toBe(12); g.trPreset(pd, 0); expect(g.trLeft(pd)).toBe(0); pd.job = 'career'; expect(g.trOf(pd).nag).toEqual([2, 2]);
    g.trReset(pd); expect([g.trUsed(pd), g.trLeft(pd)]).toEqual([0, 12]); pd.job = 'dev'; expect(g.trUsed(pd)).toBe(12);
  });
  test('한 번에 찍기: 사냥은 든든하게 대신 자주 쓰기로 · 50점이면 전부 MAX', () => {
    for (const j of Object.keys(g.JOBS)) { const pd = hero(1000, j); for (const b of [0, 1, 2]) { g.trPreset(pd, b); expect(g.TR_IDS.map(id => g.trOf(pd)[id][1])).toEqual([10, 10, 10, 10, 10]); if (!b) for (const id of g.TR_IDS) expect(g.trList(j, id)[g.trOf(pd)[id][0]].base).not.toBe(id === 'menhera' ? 'guard' : ''); } }
  });
  test('표: 모든 직업 × 스킬 5개 × 갈래 3개 — 이름 세 개씩, 아는 효과만, 같은 이름·같은 효과 두 번 없음, 필살기엔 치명·마무리·한 번 더 없음', () => {
    const names = new Set(); let n = 0;
    for (const j of Object.keys(g.JOBS)) for (const id of g.TR_IDS) { const L = g.trList(j, id); expect(L).toHaveLength(3); expect(new Set(L.map(x => x.kind)).size).toBe(3);
      for (const x of L) { n++; expect(g.TR_BASE[x.base], j + id).toBeTruthy(); expect(x.sp[0]).not.toBe(x.sp[1]); for (const k of x.sp) expect(typeof g.TR_SPTXT[k], k).toBe('function'); for (const nm of [x.name, ...x.names]) { expect(nm, j + id).toBeTruthy(); expect(nm.length).toBeLessThanOrEqual(17); expect(names.has(j + nm), nm).toBe(false); names.add(j + nm); }
        if (id === 'menhera') for (const k of x.sp) expect(['critd', 'exec', 'echo']).not.toContain(k); } }
    expect(n).toBe(90);
    // 다른 다섯 직업에 멘헤라 말 없음 · 멘헤라에 다치는 말 없음
    for (const nm of names) { if (!nm.startsWith('mind')) expect(nm).not.toMatch(/멘헤라|흑화|멘붕/); else expect(nm).not.toMatch(/칼|약|붕대|베|피가|죽/); }
  });
  test('값: 벤티 = 범위·몬스터 피해, 샷 추가 = 피해, 테이크아웃 = 쿨타임·MP · 5·10단계에서 효과가 열림', () => {
    const v = (b, l) => g.trCalc('career', 'smash', b, l);
    expect([v(0, 10).r, v(0, 10).m, v(0, 10).d]).toEqual([1.5, 1.5, 1]); expect(v(1, 10).d).toBeCloseTo(1.6); expect(v(2, 10).c).toBeCloseTo(0.7);
    expect([4, 5, 9, 10].map(l => Object.keys(v(0, l).sp))).toEqual([[], ['burn'], ['burn'], ['burn', 'echo']]); expect(g.trCalc('career', 'smash', 1, 0).l).toBe(0);
  });
  test('세이브: 점수보다 많이 찍히거나 이상한 값은 불러올 때 정리 (예전 세이브는 그대로)', () => {
    const pd = hero(100, 'career', { tr: { career: { smash: [1, 10], nag: [7, 3], job: 'x' }, nope: { smash: [0, 1] } } }); g.trFix(pd); expect(pd.tr).toEqual({ career: { smash: [1, 5], nag: [0, 0] } }); expect(g.trLeft(pd)).toBe(0);
    const old = hero(100, 'career'); g.trFix(old); expect(old.tr).toBeUndefined(); const bad = hero(100, 'career', { tr: 'x' }); g.trFix(bad); expect(bad.tr).toBeUndefined();
  });
  test('PvP·광장에선 안 붙음, 쿨타임·MP 는 강화대로', () => {
    const pd = hero(1000, 'career'); g.trPreset(pd, 2); g.G.pd = pd; g.G.P = null; g.calcStats(); const base = g.SKILLS.smash.mp;
    expect(g.skMp(pd, 'smash')).toBe(Math.ceil(base * 0.7)); expect(g.skCd(pd, 'smash', 5)).toBeCloseTo(3.5 * (g.G.st.cdMul || 1) * 0.7); expect(g.skCd(pd, 'job')).toBeCloseTo(g.JOB_SK.career.cd * 0.7);
    for (const k of ['pvp', 'plaza']) { g.G[k] = {}; expect(g.skMp(pd, 'smash')).toBe(base); g.G[k] = null; }
  });
  test('희수 정보에 실림: 지금 직업 것만, 이상한 값은 버림', () => {
    const pd = hero(247, 'career'); g.trPick(pd, 'smash', 0); g.trUp(pd, 'smash', 7); g.trPick(pd, 'nag', 1); g.G.pd = pd; g.calcStats(); const det = g.snapDet(pd, g.G.st); expect(det.t).toEqual({ smash: [0, 7] });
    const D = g.readDet({ lv: 50, det: { ...det, t: { smash: [0, 7], nag: [9, 99], flash: '<b>', zzz: [0, 1] } } }); expect(D.t).toEqual({ smash: [0, 7], nag: [2, 10] }); expect(g.trTag('career', 'smash', D.t.smash).t).toBe('벤티 사이즈 +7'); expect(g.readDet({ lv: 50 }).t).toEqual({});
  });
});
