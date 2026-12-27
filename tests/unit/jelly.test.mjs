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
    const J = g.COSTUMES.filter(c => c.jelly); expect(J.map(c => c.k)).toEqual(['h_ribbon', 'h_fairy', 'h_cartoon', 'h_doll', 'h_swan', 'h_rose', 'h_dragon', 'b_ribbon', 'b_fairy', 'b_cartoon', 'b_doll', 'b_swan', 'b_rose', 'b_dragon']); // 예쁘거나 독특한 옷만 젤리, 웃긴 옷(로봇·참돔·네온사인)은 골드
    for (const c of J) { expect(S.some(p => p[2] === 'cos_' + g.cosKey(c.k))).toBe(true); const pd = fresh({ gold: 1e12 }); expect(g.cosBuy(pd, c.k)).toBe(false); expect(c.desc).not.toMatch(/요[.!?]|요$/); }
  });
  test('젤리 옷은 세트: 하나를 받으면 희수·보리 둘 다 · 가진 기록은 h_ 하나만 (서버 검사와 같게)', () => {
    const pd = fresh(); pd.boriJoined = true; expect(g.cosGive(pd, 'h_ribbon', true)).toBe(true); expect([g.cosOn(pd, 'h'), g.cosOn(pd, 'b'), pd.cos.own]).toEqual(['h_ribbon', 'b_ribbon', { h_ribbon: 1 }]);
    expect([g.cosOwned(pd, 'b_ribbon'), g.cosOwned(pd, 'b_fairy')]).toEqual([true, false]); pd.cos = { b: 'b_fairy', own: { b_fairy: 1 } }; expect(g.cosOn(pd, 'b')).toBe(null); // b_ 이름을 써 넣어도 가진 게 아님
    pd.cos = { own: { b_cartoon: 1 } }; expect([g.cosOwned(pd, 'b_cartoon'), g.cosOwned(pd, 'h_cartoon')]).toEqual([true, false]); pd.cos = { own: { h_cartoon: 1 } }; expect([g.cosOwned(pd, 'b_cartoon'), g.cosOwned(pd, 'h_cartoon')]).toEqual([true, true]); // 골드로 팔던 때 산 옷은 그대로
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
