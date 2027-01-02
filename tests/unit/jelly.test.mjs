// 젤리 상점 (12/24): 물건표 · 부스터 · 보조배터리 · 서버 SQL 과 같은지
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

describe('젤리 상점 물건표 (RULES.jelly)', () => {
  const S = g.RULES.jelly.shop;
  test('번호 겹침 없음 · 값은 양의 정수 · 게임이 아는 선물 종류만 · 여러 개 묶음이 하나씩보다 비싸지 않음', () => {
    expect(new Set(S.map(p => p[0])).size).toBe(S.length); const kinds = read('src/net/rank.js');
    for (const [id, price, kind, n, once, name] of S) {
      expect(Number.isInteger(price) && price > 0 && Number.isInteger(n) && n > 0 && n < 2147483647, id).toBe(true); expect([0, 1], id).toContain(once); expect(String(name).length, id).toBeGreaterThan(1);
      if (kind.startsWith('cos_')) { const c = g.costumeOf(kind.slice(4)); expect(c && c.jelly, id).toBe(price); expect(c.name).toBe(name); expect(once).toBe(1); } else expect(kinds, id).toContain(`'${kind}'`);
    }
    const by = {}; for (const [id, price, kind, n] of S) (by[kind] = by[kind] || []).push([n, price / n, id]);
    for (const k in by) { const L = by[k].sort((a, b) => a[0] - b[0]); for (let i = 1; i < L.length; i++) expect(L[i][1], L[i][2]).toBeLessThanOrEqual(L[i - 1][1]); }
  });
  test('젤리 값이 있는 옷은 모두 상점에 있고 골드로는 못 삼 · 설명에 요체 없음', () => {
    const J = g.COSTUMES.filter(c => c.jelly); expect(J.map(c => c.k)).toEqual(['h_ribbon', 'h_fairy', 'h_cartoon', 'h_doll', 'h_swan', 'h_rose', 'h_seon', 'h_dragon', 'b_ribbon', 'b_fairy', 'b_cartoon', 'b_doll', 'b_swan', 'b_rose', 'b_seon', 'b_dragon']); // 예쁘거나 독특한 옷만 젤리, 웃긴 옷(로봇·참돔·네온사인·커튼)은 골드
    for (const c of J) { expect(S.some(p => p[2] === 'cos_' + c.k)).toBe(true); const pd = fresh({ gold: 1e12 }); expect(g.cosBuy(pd, c.k)).toBe(false); expect(c.desc).not.toMatch(/요[.!?]|요$/); }
  });
  test('젤리 옷은 한 벌씩 따로 (12/27): 희수 옷을 사면 희수 옷만 · 둘 다 사면 예전 세트 값', () => {
    const pd = fresh(); pd.boriJoined = true; expect(g.cosGive(pd, 'h_ribbon', true)).toBe(true); expect([g.cosOn(pd, 'h'), g.cosOn(pd, 'b'), pd.cos.own]).toEqual(['h_ribbon', null, { h_ribbon: 1 }]);
    expect([g.cosOwned(pd, 'b_ribbon'), g.cosWear(pd, 'b', 'b_ribbon')]).toEqual([false, false]); g.cosSplit(pd); expect(pd.cos.own).toEqual({ h_ribbon: 1 }); // 새로 산 옷은 나누기에 안 걸림
    g.cosGive(pd, 'b_fairy', true); expect([g.cosOn(pd, 'h'), g.cosOn(pd, 'b')]).toEqual(['h_ribbon', 'b_fairy']);
    const was = { ribbon: 600, fairy: 800, cartoon: 1000, doll: 700, swan: 800, rose: 900, dragon: 1200 }; for (const k in was) expect(g.costumeOf('h_' + k).jelly + g.costumeOf('b_' + k).jelly, k).toBe(was[k]);
    expect(S.map(p => p[0]).filter(id => /^co\d/.test(id))).toEqual([]); // 세트로 팔던 번호는 다시 안 씀
  });
  test('세트로 산 옷은 두 벌 산 것으로 — 한 번만 나눔 · 입던 옷 그대로 · 골드 옷은 상관없음', () => {
    const pd = fresh(); pd.cos = { h: 'h_dragon', b: 'b_dragon', own: { h_dragon: 1, h_cartoon: 1, h_robot: 1 } }; g.cosSplit(pd);
    expect(pd.cos).toEqual({ h: 'h_dragon', b: 'b_dragon', sp: 1, own: { h_dragon: 1, h_cartoon: 1, h_robot: 1, b_dragon: 1, b_cartoon: 1 } }); expect([g.cosOn(pd, 'h'), g.cosOn(pd, 'b'), g.cosOwned(pd, 'b_robot')]).toEqual(['h_dragon', 'b_dragon', false]);
    pd.cos = { own: { b_cartoon: 1 } }; g.cosSplit(pd); expect([g.cosOwned(pd, 'b_cartoon'), g.cosOwned(pd, 'h_cartoon')]).toEqual([true, false]); // 골드로 팔던 때 보리 옷만 산 사람
    pd.cos = { own: { h_rose: 1 } }; g.cosGive(pd, 'h_swan', true); expect(pd.cos.own).toEqual({ h_rose: 1, b_rose: 1, h_swan: 1 }); // 나누기 전 세이브에 새 옷이 들어와도 예전 것만 나눔
    pd.cos = undefined; g.cosWear(pd, 'h', 'h_hanbok'); expect(pd.cos).toEqual({ h: 'h_hanbok', sp: 1 }); const q = fresh(); g.cosSplit(q); expect(q.cos).toBeUndefined();
    localStorage.setItem(g.SAVEKEY, JSON.stringify(Object.assign(g.newPD(), { cos: { b: 'b_cartoon', own: { h_cartoon: 1 } } }))); const L = g.loadGame(); expect([g.cosOn(L, 'b'), L.cos.own]).toEqual(['b_cartoon', { h_cartoon: 1, b_cartoon: 1 }]);
  });
  test('충전: 많이 살수록 덤이 많음 · 충전분(jelly)과 덤(jellyf)을 나눠 줌', () => {
    const P = g.RULES.pay.products.filter(p => p[0].startsWith('je')); let was = -1;
    for (const [id, won, name, give] of P) { const paid = give.find(x => x[0] === 'jelly')[1], free = (give.find(x => x[0] === 'jellyf') || [0, 0])[1]; expect(won / paid, id).toBe(11); expect(free / paid, id).toBeGreaterThan(was); was = free / paid; expect(name).toContain((paid + free).toLocaleString()); }
  });
  test('서버: 결제 정산이 젤리를 지갑으로 · 쿠폰의 젤리도 지갑으로 · 기기 옮길 때 지갑도', () => {
    expect(read('supabase/pay.sql')).toMatch(/in \('jelly', 'jellyf'\)[\s\S]{0,160}hb_wallet_add/); expect(read('supabase/coupon.sql')).toMatch(/hb_wallet_add\(u, 0,[\s\S]{0,160}'jelly'/); expect(read('supabase/jelly.sql')).toMatch(/hb_use_transfer_code[\s\S]*insert into hb_wallet/);
    const push = read('supabase/fn/hb_save_push.sql'); expect(push).toContain("why := 'boost'"); expect(push).toContain("why := 'cos'");
  });
});

test('뉴비 패키지 젤리: 한 계정에 한 번 · 실결제가 열리면 안 줌 · 기기 옮길 때 두 번 안 더함', () => {
  expect(g.RULES.jelly.pack).toBe(1000); const f = read('supabase/fn/hb_pack_jelly.sql'), t = read('supabase/jelly.sql'); expect(f).toMatch(/\{\{pay\.mode\}\} = 'live'/); expect(f).toContain("l.ref = '뉴비 패키지'");
  expect(t.indexOf("l.user_id = v_from and l.kind = 'gift' and l.ref = '뉴비 패키지'")).toBeGreaterThan(0); expect(t.indexOf("l.user_id = v_from and l.kind = 'gift'")).toBeLessThan(t.indexOf('젤리 지갑: 두 지갑을 더함'));
});

describe('부스터 · 보조배터리', () => {
  test('1시간씩 이어 붙고, 사냥하는 동안만 줄어듦 (광장·대결·산책에선 그대로)', () => {
    const pd = fresh(); expect(g.boostUse(pd, 'x')).toBe(false); g.boostGive(pd, 'bxp', 2); g.boostGive(pd, 'bgold', 1); g.boostGive(pd, 'bat', 3); expect(g.boostGive(pd, 'nope', 3)).toBe(false);
    expect([g.boostN(pd, 'x'), g.boostN(pd, 'g'), g.boostN(pd, 'b')]).toEqual([2, 1, 3]);
    expect(g.boostUse(pd, 'x')).toBe(true); expect(g.boostUse(pd, 'x')).toBe(true); expect(g.boostUse(pd, 'x')).toBe(false); expect(g.boostLeft(pd, 'x')).toBe(7200);
    g.boostTick(100); expect(g.boostLeft(pd, 'x')).toBe(7100); g.G.plaza = {}; g.boostTick(100); g.G.plaza = null; g.G.walk = {}; g.boostTick(100); g.G.walk = null; expect(g.boostLeft(pd, 'x')).toBe(7100);
    g.boostTick(8000); expect(g.boostLeft(pd, 'x')).toBe(0); expect(g.boostMul(pd, 'x')).toBe(1);
  });
  test('골드 부스터: 골드 획득이 두 배, 끝나면 원래대로 · 공격력·전투력은 그대로', () => {
    const pd = fresh({ lv: 50 }); g.calcStats(); const m = g.G.st.goldMul, a = g.G.st.atk, pw = g.pvpSnap(pd, 'x').power;
    g.boostGive(pd, 'bgold', 1); g.boostUse(pd, 'g'); g.calcStats(); expect(g.G.st.goldMul).toBeCloseTo(m * 2, 6); expect([g.G.st.atk, g.pvpSnap(pd, 'x').power]).toEqual([a, pw]);
    g.boostTick(3601); expect(g.G.st.goldMul).toBeCloseTo(m, 6);
  });
  test('화면 꺼진 동안: 켜 둔 시간만큼만 더 받고 그만큼 줄어듦', () => {
    const pd = fresh(); pd.boost = { gt: 1800 }; expect(g.boostAway(pd, 'g', 3600)).toBeCloseTo(1.5, 6); expect(g.boostLeft(pd, 'g')).toBe(0);
    pd.boost = { xt: 7200 }; expect(g.boostAway(pd, 'x', 3600)).toBe(2); expect(g.boostLeft(pd, 'x')).toBe(3600); expect(g.boostAway(pd, 'g', 3600)).toBe(1);
  });
  test('쿠폰: 부스터·배터리는 세이브로, 젤리는 세이브에 안 적힘(서버 지갑)', () => {
    const pd = fresh(), o = g.cpnApply(pd, [{ k: 'bxp', n: 2 }, { k: 'bgold', n: 1 }, { k: 'bat', n: 5 }, { k: 'jelly', n: 300 }, { k: 'look', id: 'h_ribbon' }]);
    expect(pd.boost).toEqual({ x: 2, g: 1, b: 5 }); expect(o.map(x => [x.k, x.n])).toEqual([['bxp', 2], ['bgold', 1], ['bat', 5], ['jelly', 300], ['look', 1]]); expect(JSON.stringify(pd)).not.toContain('jelly'); expect(g.cosOn(pd, 'h')).toBe('h_ribbon');
  });
});

describe('보스 타워 100층 스킵권 (12/28, play/lift.js)', () => {
  const strong = o => { const pd = fresh(Object.assign({ lv: 50, cleared: 5, aw: 800, boriJoined: true, skills: { smash: 5, nag: 5, flash: 5, menhera: 4, fist: 5 }, job: 'career', skl: { career: { smash: 150, nag: 150, flash: 150, menhera: 150, job: 150 } } }, o)); for (const id of g.EQ_SETS.find(s => s.k === 'bn_set').ids) { pd.inv[id] = 1; const it = g.ITEMS[id]; if (it.bori) { pd.beq = pd.beq || {}; pd.beq[it.slot] = id; } else pd.eq[it.slot] = id; pd.enh = pd.enh || {}; pd.enh[id] = 30; } g.G.pd = pd; g.G.P = null; g.calcStats(); return pd; };
  test('100층 위 보스까지 거뜬할 때만: 약하면 못 씀 · 세도 기록이 높으면 못 씀 · 1장을 깨야', () => {
    const weak = fresh({ lv: 20, cleared: 1 }); g.G.pd = weak; g.G.P = null; g.calcStats(); expect(g.liftOk(weak)).toBe(false);
    const pd = strong({ tower: { best: 10 } }); expect(g.liftOk(pd)).toBe(true); expect(g.G.pd).toBe(pd); pd.tower.best = 400; expect(g.liftOk(pd)).toBe(false); pd.tower.best = 10; pd.cleared = 0; expect(g.liftOk(pd)).toBe(false);
  });
  test('쓰면 딱 100층 · 층마다 받을 보상을 하나도 안 빠뜨림 · 한 장만 줄어듦 · 없으면 안 됨', () => {
    const pd = strong({ tower: { best: 10 }, stones: 7, autoBonus: 0 }); expect(g.liftRide()).toBe(null); expect(pd.tower.best).toBe(10); pd.boost = { l: 2 };
    let want = 0, au = 0, big = 0; for (let f = 11; f <= 110; f++) for (const [k, v] of g.towerReward(f)) { if (k === 'stones') want += v; if (k === 'auto') au += v; if (k === 'tr') big++; }
    const r = g.liftRide(), dup = Object.entries(r.ex).filter(([x]) => x.includes('120')).reduce((a, [, n]) => a + n, 0); g.liftSkip();
    expect([pd.tower.best, g.boostN(pd, 'l'), pd.autoBonus, big]).toEqual([110, 1, au, 10]); expect(pd.stones).toBe(7 + want + dup * 120); expect(r.sum.stones).toBe(want + dup * 120);
  });
  test('서버: 산 만큼만 늘 수 있음 · 잇달아 써도 층 보상이 한도에 안 걸림', () => {
    const push = read('supabase/fn/hb_save_push.sql'); expect(push).toContain("g.kind = 'lift' then gF"); expect(push).toContain('vF > 0'); expect(push).toContain("'bat', 'lift')"); expect(g.RULES.save.tower[0]).toBeGreaterThanOrEqual(g.LIFT.n * 4);
    expect(g.RULES.jelly.shop.filter(p => p[2] === 'lift').map(p => p[0])).toEqual([g.LIFT.id]);
  });
});
