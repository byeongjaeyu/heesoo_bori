// 스킬 강화 (12/26 「다른 방향으로 · 업그레이드하는 맛이 많이 나야지 그래야 레벨업을 계속하지」, core/trait.js)
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const hero = (aw, job, o) => fresh(Object.assign({ lv: 50, aw, job, skills: { fist: 5, smash: 5, nag: 5, flash: 5, menhera: 4 } }, o));

describe('스킬 강화', () => {
  test('각성 1 = 강화 1번, ★1,000이면 다섯 스킬 모두 Lv.200 · 직업이 없으면 0', () => {
    expect([0, 1, 236, 999, 1000, 3000].map(a => g.trPts(hero(a, 'career')))).toEqual([0, 1, 236, 999, 1000, 1000]); expect(g.trPts(hero(500))).toBe(0);
    expect(g.TR_IDS.length * g.TRAIT.max).toBe(g.TRAIT.top); expect(g.TRAIT.step).toHaveLength(9); expect(g.TRAIT.step.at(-1)).toBe(g.TRAIT.max); g.TRAIT.step.forEach((n, i) => i && expect(n - g.TRAIT.step[i - 1]).toBeGreaterThanOrEqual(7));
  });
  test('올리기: 남은 횟수와 Lv.200까지만 · 처음부터 다시(무료) · 직업마다 따로', () => {
    const pd = hero(236, 'career'); expect(g.trUp(pd, 'smash', 1)).toBe(1); expect(g.trUp(pd, 'smash', 999)).toBe(199); expect([g.trLv(pd, 'smash'), g.trUsed(pd), g.trLeft(pd)]).toEqual([200, 200, 36]); expect(g.trUp(pd, 'smash', 1)).toBe(0);
    expect(g.trUp(pd, 'nag', 50)).toBe(36); expect(g.trUp(pd, 'flash', 1)).toBe(0); expect(g.trUp(pd, 'nag', -5)).toBe(0); expect(g.trUp(pd, 'fist', 5)).toBe(0); expect(g.trLv(pd, 'nag')).toBe(36);
    pd.job = 'dev'; expect(g.trLeft(pd)).toBe(236); expect(g.trUp(pd, 'job', 10)).toBe(10); pd.job = 'career'; expect(g.trLeft(pd)).toBe(0); g.trReset(pd); expect([g.trUsed(pd), g.trLeft(pd)]).toEqual([0, 236]); pd.job = 'dev'; expect(g.trUsed(pd)).toBe(10);
  });
  test('변신: 3·10·20·35·55·80·110·150·200 레벨에 하나씩, 겉모습 급은 0~5', () => {
    expect([0, 2, 3, 9, 10, 54, 55, 199, 200].map(g.trStage)).toEqual([0, 0, 1, 1, 2, 4, 5, 8, 9]); expect([0, 3, 54, 150, 200].map(g.trNeed)).toEqual([3, 10, 55, 200, 0]); expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(g.trTier)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5]); expect(g.TR_COL).toHaveLength(6);
    const pd = hero(100, 'career'); expect(g.trClosest(pd)).toMatchObject({ id: 'smash', left: 3 }); g.trUp(pd, 'smash', 5); g.trUp(pd, 'menhera', 2); expect(g.trClosest(pd)).toMatchObject({ id: 'menhera', left: 1 }); expect(g.trClosest(pd).step.name).toBe('앉아서 가는 퇴근길'); expect(g.trClosest(hero(9))).toBe(null);
    pd.skl.career = Object.fromEntries(g.TR_IDS.map(k => [k, 200])); expect(g.trClosest(pd)).toBe(null);
  });
  test('표: 모든 직업 × 스킬 5개 × 변신 9개 — 이름·효과 글이 있고 한 직업 안에 같은 이름 없음, 한 스킬에 같은 효과 두 번 없음, 필살기엔 치명·마무리·한 번 더 없음', () => {
    const names = new Set(); let n = 0;
    for (const j of Object.keys(g.JOBS)) for (const id of g.TR_IDS) { const L = g.trSteps(j, id); expect(L).toHaveLength(9); expect(new Set(L.map(x => x.base || x.sp)).size, j + id).toBe(9); expect(L.slice(0, 3).every(x => g.TR_BASE[x.base])).toBe(true); expect(L.slice(3).every(x => g.TR_SPTXT[x.sp])).toBe(true);
      for (const x of L) { n++; expect(x.name, j + id).toBeTruthy(); expect(x.name.length).toBeLessThanOrEqual(17); expect(x.txt).toBeTruthy(); expect(x.txt).not.toMatch(/undefined|NaN/); expect(names.has(j + x.name), x.name).toBe(false); names.add(j + x.name); } if (id === 'menhera') for (const x of L) expect(['critd', 'exec', 'echo']).not.toContain(x.sp); }
    expect(n).toBe(270);
    for (const nm of names) { if (!nm.startsWith('mind')) expect(nm).not.toMatch(/멘헤라|흑화|멘붕/); else expect(nm).not.toMatch(/칼|약|붕대|베|피가|죽/); }
  });
  test('값: 레벨 1마다 피해 +1%, 변신은 전부 쌓임 · 버프 스킬은 공격력 · 올릴수록 절대 약해지지 않음', () => {
    const v = l => g.trCalc('career', 'smash', l); expect(v(0).l).toBe(0); expect(v(2)).toMatchObject({ d: 1.02, r: 1, c: 1, s: 0, name: '' }); expect(v(3).r).toBeCloseTo(1.3 * 1.02); expect(v(3).name).toBe('벤티 사이즈'); expect(v(10).d).toBeCloseTo(1.1 * 1.1); expect(v(20).c).toBeCloseTo(0.9); expect(v(20).r).toBeCloseTo(1.3 * 1.06);
    expect([34, 35, 55, 80, 110, 150, 200].map(l => Object.keys(v(l).sp).length)).toEqual([0, 1, 2, 3, 4, 5, 6]); expect(v(200).sp).toEqual({ burn: '혀 조심', critd: '정신 번쩍', haste: '카페인 충전', echo: '무료 리필', exec: '원액 한 모금', refund: '도장 열 개면 한 잔 공짜' });
    const b = g.trCalc('career', 'job', 57); expect(b.d).toBe(1); expect(b.amp).toBeCloseTo(0.08 + 0.057); expect(g.trCalc('fish', 'job', 3).multi).toBe(3);
    for (const j of Object.keys(g.JOBS)) for (const id of g.TR_IDS) { let p = g.trCalc(j, id, 0); for (let l = 1; l <= 200; l++) { const t = g.trCalc(j, id, l); for (const k of ['d', 'r', 'n', 'm', 't', 'cut', 'heal', 'amp', 'multi']) expect(t[k]).toBeGreaterThanOrEqual(p[k]); expect(t.c).toBeLessThanOrEqual(p.c); expect(t.d + t.amp).toBeGreaterThan(p.d + p.amp); p = t; } }
  });
  test('세이브: 각성보다 많거나 이상한 값은 불러올 때 정리 · 하루 쓴 예전 칸(tr)은 지우지 않고 무시', () => {
    const pd = hero(100, 'career', { skl: { career: { smash: 80, nag: 50, job: 'x', zzz: 9 }, nope: { smash: 3 } }, tr: { career: { smash: [1, 10] } } }); g.trFix(pd); expect(pd.skl).toEqual({ career: { smash: 80, nag: 20, job: 0 } }); expect(g.trLeft(pd)).toBe(0); expect(pd.tr).toEqual({ career: { smash: [1, 10] } });
    const old = hero(100, 'career', { tr: { career: { smash: [1, 5] } } }); g.trFix(old); expect(old.skl).toBeUndefined(); expect(g.trLeft(old)).toBe(100); const bad = hero(100, 'career', { skl: 'x' }); g.trFix(bad); expect(bad.skl).toBeUndefined();
  });
  test('PvP·광장에선 안 붙음, 쿨타임·MP 는 강화대로', () => {
    const pd = hero(1000, 'career'); for (const id of g.TR_IDS) g.trUp(pd, id, 20); g.G.pd = pd; g.G.P = null; g.calcStats(); const base = g.SKILLS.smash.mp;
    expect(g.skMp(pd, 'smash')).toBe(Math.round(base * 0.9)); expect(g.skCd(pd, 'smash', 5)).toBeCloseTo(g.JOB_CD.smash * (g.G.st.cdMul || 1) * 0.9); expect(g.skCd(pd, 'job')).toBeCloseTo(g.JOB_SK.career.cd * 0.9);
    for (const k of ['pvp', 'plaza']) { g.G[k] = {}; expect(g.skMp(pd, 'smash')).toBe(base); g.G[k] = null; }
  });
  test('희수 정보에 실림: 지금 직업 것만, 이상한 값은 버림', () => {
    const pd = hero(247, 'career'); g.trUp(pd, 'smash', 37); g.G.pd = pd; g.calcStats(); const det = g.snapDet(pd, g.G.st); expect(det.u).toEqual({ smash: 37 });
    const D = g.readDet({ lv: 50, det: { ...det, u: { smash: 37, nag: 9999, flash: '<b>', zzz: 3 }, t: { smash: [0, 7] } } }); expect(D.u).toEqual({ smash: 37, nag: 200 }); expect(g.trTag('career', 'smash', D.u.smash).t).toBe('Lv.37 혀 조심'); expect(g.trTag('career', 'smash', undefined)).toBe(null); expect(g.readDet({ lv: 50 }).u).toEqual({});
  });
});
