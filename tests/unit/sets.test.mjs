import { describe, test, expect } from 'vitest';
import { g, fresh, withRandom } from './helpers.mjs';

const set = k => g.EQ_SETS.find(s => s.k === k), SL = [...g.SLOTS, ...g.BSLOTS];
const wear = (pd, ids) => { pd.beq = pd.beq || {}; for (const id of ids) { pd.inv[id] = 1; const it = g.ITEMS[id]; if (it.bori) pd.beq[it.slot] = id; else pd.eq[it.slot] = id; } };
const stat = pd => { g.G.pd = pd; g.G.P = null; return { ...g.calcStats() }; };

describe('장비 세트 (12/25 템 개편)', () => {
  test('세트 26개: 조각은 다 있는 장비 · 부위가 안 겹침 · 단계는 개수 순서 · 조각 하나는 한 세트에만', () => {
    const seen = {};
    for (const S of g.EQ_SETS) {
      for (const id of S.ids) { expect(g.ITEMS[id], id).toBeTruthy(); expect(seen[id], id).toBeUndefined(); seen[id] = S.k; }
      expect(new Set(S.ids.map(id => g.ITEMS[id].slot)).size, S.k).toBe(S.ids.length);
      const n = S.tiers.map(t => t[0]); expect(n).toEqual([...n].sort((a, b) => a - b)); expect(n[n.length - 1]).toBeLessThanOrEqual(S.ids.length);
      for (const t of S.tiers) expect(g.tierTxt(t)).toMatch(/^\d개: .+/);
    }
    expect(g.EQ_SETS.filter(s => s.ch && !s.dg).map(s => s.ch).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(g.EQ_SETS.filter(s => s.dg).length).toBe(10); expect(g.EQ_SETS.filter(s => s.sky).length).toBe(3); expect(g.EQ_SETS.filter(s => s.imm).length).toBe(3);
  });
  test('등급 = 세기: 10장 신화 < 별똥별 < 불꽃놀이 < 첫 데이트 < 평생 서약 < 백년해로 (부위마다 대표 능력치)', () => {
    const key = { weapon: 'atk', hat: 'def', armor: 'def', shoes: 'spd', bag: 'atk', lens: 'atk', glove: 'atk', bcloth: 'bdmg', btoy: 'bdmg' };
    for (const sl of SL) { const v = k => g.ITEMS[set(k).ids.find(id => g.ITEMS[id].slot === sl)][key[sl]], L = ['c10', 'star', 'fire', 'fd_set', 'pv_set', 'bn_set'].map(v);
      for (let i = 1; i < L.length; i++) expect(L[i], sl + ' ' + L.join(' ')).toBeGreaterThan(L[i - 1]); }
  });
  test('같은 부위면 초월은 어느 신화보다도, 불멸은 어느 초월보다도 셈 (12/28 「초월보다 신화가 센 느낌」 — 오로라 렌즈 < 10장 역광 렌즈였음)', () => {
    const K = ['atk', 'def', 'hp', 'mp', 'crit', 'cd', 'spd', 'aspd', 'bdmg'], by = (sl, r) => Object.keys(g.ITEMS).filter(id => g.ITEMS[id].slot === sl && g.ITEMS[id].rar === r).map(id => g.ITEMS[id]);
    for (const sl of SL) for (const r of [4, 5]) { const lo = by(sl, r), hi = by(sl, r + 1); expect(lo.length && hi.length, sl).toBeTruthy();
      for (const k of K) { const top = Math.max(...lo.map(i => i[k] || 0)); if (top) for (const i of hi) expect(i[k] || 0, `${sl} ${k} ${i.name}`)[k === 'def' || k === 'spd' || k === 'crit' ? 'toBeGreaterThanOrEqual' : 'toBeGreaterThan'](top); }
      if (sl === 'weapon') for (const i of hi) for (const k of ['mul', 'reach']) if (i.w.style !== 'throw') expect(i.w[k], `${i.name} ${k}`).toBeGreaterThanOrEqual(Math.max(...lo.filter(x => x.w.style !== 'throw').map(x => x.w[k]))); }
  });
  test('세트를 다 껴도 초월 세트가 장 세트(신화)보다 셈: 오로라 > 10장 · 오로라 < 별똥별 < 불꽃놀이 < 불멸', () => {
    const p = k => { const pd = fresh({ lv: 50, boriJoined: true }); wear(pd, set(k).ids); pd.enh = Object.fromEntries(set(k).ids.map(id => [id, 25])); return g.powSt(stat(pd), pd); };
    const au = p('aurora'); for (const S of g.EQ_SETS.filter(s => s.ch && !s.dg)) expect(au, S.k).toBeGreaterThan(p(S.k)); const L = ['aurora', 'star', 'fire', 'fd_set', 'pv_set', 'bn_set'].map(p); for (let i = 1; i < L.length; i++) expect(L[i], L.join(' ')).toBeGreaterThan(L[i - 1]);
  });
  test('세트 효과가 능력치에 붙음: 드롭·골드·경험치·공격 속도·스킬·쿨타임·회복·보리 공격', () => {
    const base = stat(fresh({ lv: 50, boriJoined: true })), on = k => { const pd = fresh({ lv: 50, boriJoined: true }); wear(pd, set(k).ids); return stat(pd); };
    expect(on('star').dropMul).toBeCloseTo(1.15); expect(on('star').goldMul).toBeCloseTo(base.goldMul * 1.3); expect(on('star').skillMul).toBeCloseTo(base.skillMul + 0.12);
    expect(on('c5').xpMul).toBeCloseTo(1.15); expect(on('rb_set').aspd).toBeGreaterThan(0.06 + 0.1); expect(on('st_set').cdMul).toBeCloseTo(0.92); expect(on('sn_set').regen).toBeCloseTo(0.02);
    expect(on('bn_set').regen).toBeCloseTo(0.03); expect(on('bn_set').cdMul).toBeCloseTo(0.92); const c9 = on('c9'), bare = g.ITEMS.b_muff9.bdmg + g.ITEMS.toy_yut9.bdmg; expect(c9.boriMul).toBeGreaterThan(1 + bare + 0.55);
    expect(base.dropMul).toBe(1); expect(base.regen || 0).toBe(0);
  });
  test('던전 장비 7개 + 보리 장 세트 2개를 섞어 껴도 둘 다 셈', () => {
    const pd = fresh({ lv: 50, boriJoined: true }); wear(pd, set('st_set').ids); const a = stat(pd); wear(pd, ['b_muff9', 'toy_yut9']); const b = stat(pd);
    expect(g.eqSetN(pd, set('st_set'))).toBe(7); expect(g.eqSetN(pd, set('c9'))).toBe(2); expect(b.boriMul).toBeGreaterThan(a.boriMul + 1.28 + 1.44 + 0.19);
  });
  test('예전 세트를 끼고 있던 사람이 약해지지 않음: 웨딩 준비 7개·에버랜드 7개', () => {
    expect(set('wed4').tiers[2]).toEqual([7, { atk: 0.15, def: 0.15, hp: 0.15 }]);
    const T = Object.fromEntries(set('ev_set').tiers); expect([T[2].atk, T[3].def, T[5].cd, T[5].boss, T[7].atk]).toEqual([0.06, 0.08, 0.25, 0.15, 0.1]);
  });
});

describe('장비가 나오는 곳 (core/loot.js)', () => {
  test('N장 몬스터 = N장 세트(신화) + 하늘 세트(초월)', () => {
    const sky = c => (c <= 3 ? 'aurora' : c <= 6 ? 'star' : 'fire');
    for (let c = 1; c <= 10; c++) { expect(g.fieldIds(c, 5)).toEqual(set(sky(c)).ids); expect(g.fieldIds(c, 4)).toEqual(g.EQ_SETS.find(s => s.ch === (c >= 3 ? c : 1)).ids); }
  });
  test('실제로 굴려도 그 장 것만 나옴 (장마다 신화 300번)', () => {
    for (const c of [3, 5, 8, 10]) { const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); pd['ch' + c] = { zone: g.CH_Z0[c], cleared: 0 }; g.G.zone = g.CH_Z0[c]; const S = g.EQ_SETS.find(s => s.ch === c), got = new Set();
      const r0 = Math.random; let k = 0; Math.random = () => (k++ === 0 ? 0.99 : k === 2 ? 0 : r0()); try { for (let i = 0; i < 300; i++) { k = 0; const l = g.rollLoot(1); if (l) got.add(l.id); } } finally { Math.random = r0; }
      expect(got.size).toBe(S.ids.length); for (const id of got) expect(S.ids).toContain(id); }
  });
  test('3장부터 일반·희귀·영웅은 도감에 없는 것만, 다 모았으면 강화석', () => {
    const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); g.G.zone = 8; pd.ch3 = { zone: 8, cleared: 0 };
    const roll = () => { let k = 0; const r0 = Math.random; Math.random = () => (++k <= 3 ? 0.99 : k === 4 ? 0 : 0); try { return g.rollLoot(1); } finally { Math.random = r0; } };
    pd.book = {}; const a = roll(); expect(g.ITEMS[a.id].rar).toBe(2);
    for (const id of g.fieldIds(3, 2)) pd.book[id] = 1; expect(roll()).toEqual({ stone: 4 });
  });
  test('스테이지 보스마다 정해진 초월: 41곳 · 묶음 안에서 9부위 모두 · 무기는 마지막 보스 · 보통 0.1%·마지막 0.2%', () => {
    expect(g.BOSS_SKY.length).toBe(g.ZONES.length);
    g.BOSS_SKY.forEach((id, i) => { const S = set(g.SKYSET.find(s => g.zoneCh(i) >= s.from && g.zoneCh(i) <= s.to).k); expect(S.ids, i + ' ' + id).toContain(id); });
    for (const s of g.SKYSET) { const ids = g.BOSS_SKY.filter((_, i) => g.zoneCh(i) >= s.from && g.zoneCh(i) <= s.to); expect([...new Set(ids)].sort()).toEqual([...set(s.k).ids].sort()); expect(g.ITEMS[ids[ids.length - 1]].slot).toBe('weapon'); }
    const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); pd.ch4 = { zone: 12, cleared: 0 }; g.G.zone = 12; stat(pd);
    expect(withRandom(0.001, () => g.rollSky(12))).toBe('star_glove'); expect(withRandom(0.005, () => g.rollSky(12))).toBe(null);
    g.G.zone = 0; fresh({ lv: 5, cleared: 1 }); expect(withRandom(0, () => g.rollSky(0))).toBe(null); // 1장은 3회차부터
  });
  test('모든 장비에 나오는 곳이 적힘 · 초월은 장 범위와 보스 이름', () => {
    for (const id of Object.keys(g.ITEMS)) expect(g.whereOf(id).length, id).toBeGreaterThan(0);
    expect(g.whereOf('star_net')).toEqual(['4~6장 몬스터', '6장 콜로세움 대검투사']); expect(g.whereOf('fd_rose')[0]).toContain('3번 던전'); expect(g.whereOf('k7_pan')).toEqual(['7장 몬스터', '7장 냉동실 생선 대마왕', 'STAGE 28 사냥터']);
  });
  test('초월 확정 보상(회차 이정표·보스 타워): 오로라부터 → 다 가졌으면 별똥별(4장 클리어) → 불꽃놀이(7장 클리어)', () => {
    const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); expect(set('aurora').ids).toContain(g.skyGift(pd));
    for (const id of set('aurora').ids) pd.inv[id] = 1; expect(g.skyGift(pd)).toBe(null);
    pd.ch4 = { zone: 12, cleared: 1 }; expect(set('star').ids).toContain(g.skyGift(pd)); for (const id of set('star').ids) pd.inv[id] = 1; expect(g.skyGift(pd)).toBe(null);
    pd.ch7 = { zone: 25, cleared: 1 }; expect(set('fire').ids).toContain(g.skyGift(pd));
  });
  test('나오는 곳 화면: 10장 · 10던전이 모두 그려지고 확률·확정 표시가 있음', () => {
    const pd = fresh({ lv: 50, cleared: 5, boriJoined: true }); stat(pd);
    for (let c = 1; c <= 10; c++) { g.lootAt('c' + c); const h = g.lootHtml(pd); expect(h).toContain('확정'); expect(h).toContain('마리에 하나'); expect(h).not.toMatch(/undefined|NaN/); }
    for (const d of Object.keys(g.DUNGEONS)) { g.lootAt('d' + d); const h = g.lootHtml(pd); expect(h).toContain('클리어마다'); expect(h).toContain('불멸'); expect(h).not.toMatch(/undefined|NaN/); }
  });
});

describe('강화 물려주기', () => {
  const mk = o => { const pd = fresh(Object.assign({ lv: 50, gold: 50000000, stones: 10000 }, o)); wear(pd, ['starstick']); pd.enh = { starstick: 28 }; pd.ilv = { starstick: 7 }; pd.iexp = { starstick: 3 }; pd.ref = { starstick: { n: 5, lines: [{ k: 'atkP', g: 3, v: 15, x: 1 }, { k: 'crit', g: 2, v: 4, x: 1 }, { k: 'atkP', g: 3, v: 16, x: 1 }] } }; pd.inv.star_net = 1; g.G.pd = pd; g.G.P = null; return pd; };
  test('강화·장비 레벨·재련이 그대로 옮겨 가고 바로 낌, 원래 장비는 +0', () => {
    const pd = mk(), P = g.xferPlan(pd, 'star_net'); expect(P).toMatchObject({ from: 'starstick', en: 28, gold: 20000000, stones: 2200, ok: true });
    g.xferDo(pd, 'star_net'); expect([pd.enh.star_net, pd.enh.starstick, pd.ilv.star_net, pd.ilv.starstick, pd.iexp.star_net, pd.eq.weapon, pd.gold, pd.stones]).toEqual([28, undefined, 7, 0, 3, 'star_net', 30000000, 7800]);
    expect(pd.ref.star_net.lines.length).toBe(3); expect(pd.ref.starstick).toBeUndefined(); expect(pd.inv.starstick).toBe(1); expect(g.xferPlan(pd, 'starstick')).toMatchObject({ en: 28 });
  });
  test('미리 보기(tryXfer) = 진짜로 물려받은 뒤 능력치 · 세이브는 안 건드림', () => {
    const pd = mk(); g.calcStats(); const b = JSON.stringify(pd), X = g.tryXfer(pd, 'star_net'), p = g.powSt(X.st, pd); expect(JSON.stringify(pd)).toBe(b); expect(g.G.pd).toBe(pd);
    g.xferDo(pd, 'star_net'); expect(p).toBe(g.pvpSnap().power); expect(X.P.en).toBe(28);
    const p2 = mk(); delete p2.inv.star_net; expect(g.tryXfer(p2, 'star_net')).toBe(null); expect(Math.abs(g.powSt(g.tryXfer(p2, 'star_net', true).st, p2) - p)).toBeLessThan(10); // 아직 없는 장비(경매장)도 비교만 — 도감 한 칸(HP +5) 차이
  });
  test('등급 한도까지만 · 재련 줄 수도 등급만큼 · 더 낮거나 같으면·운명·돈이 모자라면 안 됨', () => {
    const pd = mk(); pd.inv.pan = 1; expect(g.xferPlan(pd, 'pan').en).toBe(25); g.xferDo(pd, 'pan'); expect(pd.ref.pan.lines.length).toBe(2);
    const p2 = mk(); p2.enh.star_net = 28; expect(g.xferPlan(p2, 'star_net')).toBe(null);
    const p3 = mk(); p3.fate = { starstick: 1 }; expect(g.xferPlan(p3, 'star_net')).toBe(null);
    const p4 = mk({ stones: 10 }); expect(g.xferPlan(p4, 'star_net').ok).toBe(false); expect(g.xferDo(p4, 'star_net')).toBe(null); expect(p4.enh.starstick).toBe(28);
  });
});
