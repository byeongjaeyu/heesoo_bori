import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const stat = () => { g.calcStats(); return JSON.stringify([g.G.st.atk, g.G.st.def, g.G.st.hp, g.G.st.boriMul]); };

describe('꾸미기 한 벌 옷', () => {
  test('신년 한복은 누구나 바로, 로봇은 골드로 — 능력치는 그대로', () => {
    const pd = fresh(); pd.boriJoined = true; const s0 = stat();
    expect(g.COSTUMES.map(c => c.k)).toEqual(['h_hanbok', 'h_robot', 'h_fish', 'h_neon', 'h_curtain', 'h_ribbon', 'h_fairy', 'h_cartoon', 'h_doll', 'h_swan', 'h_rose', 'h_seon', 'h_dragon', 'b_hanbok', 'b_robot', 'b_fish', 'b_neon', 'b_curtain', 'b_ribbon', 'b_fairy', 'b_cartoon', 'b_doll', 'b_swan', 'b_rose', 'b_seon', 'b_dragon']);
    for (const c of g.COSTUMES) { const m = g.costumeOf(g.cosMate(c.k)); expect(m && [m.short, !!m.free, !!m.jelly, !!m.price], c.k).toEqual([c.short, !!c.free, !!c.jelly, !!c.price]); if (c.who === 'h' && !c.free) expect(m.jelly || m.price, c.k).toBeLessThan(c.jelly || c.price); } // 희수 옷마다 보리 짝 · 보리 옷이 더 쌈
    expect(g.cosOn(pd, 'h')).toBe(null); expect(g.visEq(pd).cos).toBeUndefined();
    expect(g.cosWear(pd, 'h', 'h_hanbok')).toBe(true); expect(g.cosWear(pd, 'b', 'b_hanbok')).toBe(true);
    expect([g.cosOn(pd, 'h'), g.cosOn(pd, 'b'), g.visEq(pd).cos]).toEqual(['h_hanbok', 'b_hanbok', 'h_hanbok']); expect(stat()).toBe(s0);
    expect(g.cosWear(pd, 'h', 'h_robot')).toBe(false); expect(g.cosWear(pd, 'h', 'b_hanbok')).toBe(false); // 안 가진 옷 · 보리 옷은 못 입음
    pd.gold = 4999999; expect(g.cosBuy(pd, 'h_robot')).toBe(false); pd.gold = 5000100;
    expect(g.cosBuy(pd, 'h_robot')).toBe(true); expect([pd.gold, g.cosOn(pd, 'h')]).toEqual([100, 'h_robot']); expect(g.cosBuy(pd, 'h_robot')).toBe(false); // 두 번은 안 삼
    g.cosWear(pd, 'h', null); expect(g.cosOn(pd, 'h')).toBe(null); expect(g.cosOwned(pd, 'h_robot')).toBe(true); expect(stat()).toBe(s0);
  });
  test('안 가진 옷·모르는 옷이 세이브에 적혀 있으면 안 입은 것으로', () => {
    const pd = fresh(); pd.cos = { h: 'h_robot' }; expect(g.cosOn(pd, 'h')).toBe(null);
    pd.cos = { h: 'nope', own: { nope: 1 } }; expect(g.cosOn(pd, 'h')).toBe(null); expect(g.visEq(pd).cos).toBeUndefined();
  });
  test('장비 겉모습은 이제 안 씀 (예전 세이브 값은 지우지 않음)', () => {
    const pd = fresh(); pd.book = { cap_tiara: 1 }; pd.look = { hat: 'cap_tiara', hair: 'pink' };
    expect(g.visEq(pd).hat).toBe(pd.eq.hat); expect(pd.look.hat).toBe('cap_tiara');
  });
  test('쿠폰으로 옷 주기: 아무것도 안 입고 있으면 바로 입고, 입고 있으면 옷장에만', () => {
    const pd = fresh(); expect(g.cpnOk({ k: 'look', id: 'h_robot' })).toBe(true); expect(g.cpnOk({ k: 'look', id: 'aurorabag' })).toBe(false);
    g.cpnApply(pd, [{ k: 'look', id: 'h_robot' }]); expect(g.cosOn(pd, 'h')).toBe('h_robot');
    g.cosWear(pd, 'b', 'b_hanbok'); g.cpnApply(pd, [{ k: 'look', id: 'b_robot' }]); expect([g.cosOn(pd, 'b'), g.cosOwned(pd, 'b_robot')]).toEqual(['b_hanbok', true]);
    const sql = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../supabase/coupon.sql'), 'utf8'), m = sql.match(/kd = 'look' and not \(r ->> 'id'\) = any\(array\[([^\]]+)\]/);
    expect(m && m[1].split(',').map(x => x.trim().replace(/'/g, ''))).toEqual(g.COSTUMES.map(c => c.k)); // 서버 쿠폰 검사와 같은 목록
  });
  test('랭킹 스냅샷에 옷·헤어 포함', () => {
    const pd = fresh(); pd.boriJoined = true; pd.look = { hair: 'pink' }; g.cosWear(pd, 'h', 'h_hanbok'); g.cosWear(pd, 'b', 'b_hanbok'); g.calcStats();
    const { snap } = g.pvpSnap(); expect([snap.vis.cos, snap.beq.cos, snap.hair, snap.eq.cos]).toEqual(['h_hanbok', 'b_hanbok', 'pink', undefined]);
    expect(g.cosOn(g.rivalPd(snap), 'h')).toBe('h_hanbok'); // PvP 상대로 나올 때도 같은 옷
  });
});

describe('헤어 색', () => {
  test('헤어 색 해금 조건', () => {
    const pd = fresh(); const H = k => g.HAIRS.find(h => h.k === k);
    expect(g.hairOk(pd, H('choco'))).toBe(true); expect(g.hairOk(pd, H('silver'))).toBe(false);
    pd.aw = 50; expect(g.hairOk(pd, H('silver'))).toBe(true);
    expect(g.hairOk(pd, H('red'))).toBe(false); pd.enh[pd.eq.hat] = 25; expect(g.hairOk(pd, H('red'))).toBe(true);
    pd.cleared = 4; expect(g.hairOk(pd, H('mint'))).toBe(true);
  });
});
