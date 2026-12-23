// 쿠폰 (12/23): 보상 종류마다 세이브에 제대로 들어가는지 · 서버 목록과 같은지
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const give = (pd, ...r) => g.cpnApply(pd, r);
const SQL = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../supabase/coupon.sql'), 'utf8');

describe('쿠폰', () => {
  test('보상 종류 = 서버 hb_coupon_kinds', () => {
    const m = /function public\.hb_coupon_kinds\(\)[\s\S]*?array\[([^\]]+)\]/.exec(SQL);
    expect(m[1].split(',').map(s => s.trim().replace(/'/g, ''))).toEqual(g.CPN_KINDS);
  });
  test('코드: 띄어쓰기·줄표·소문자는 같은 코드', () => { expect(g.cpnNorm(' heesoo - 2026 ')).toBe('HEESOO2026'); expect(g.cpnNorm('희수 보리')).toBe('희수보리'); expect(g.cpnNorm(null)).toBe(''); });
  test('재화·포인트·음식·도장', () => {
    const pd = fresh({ gold: 100, stones: 5, sp: 1 }), st = g.walkOf(pd).st, f = pd.foods.eel || 0;
    const o = give(pd, { k: 'gold', n: 5e9 }, { k: 'stones', n: 300 }, { k: 'auto', n: 3 }, { k: 'sp', n: 2 }, { k: 'food', id: 'eel', n: 20 }, { k: 'stamp', n: 7 });
    expect([pd.gold, pd.stones, pd.autoBonus, pd.sp, pd.foods.eel - f, g.walkOf(pd).st - st]).toEqual([5e9 + 100, 305, 10800, 3, 20, 7]); expect(o).toHaveLength(6);
  });
  test('레벨 +n: 스킬 포인트도 같이, 50을 넘으면 각성', () => {
    const pd = fresh({ lv: 48, sp: 0, aw: 0, ap: 0 }); const o = give(pd, { k: 'lv', n: 5 });
    expect([pd.lv, pd.sp, pd.aw, pd.ap]).toEqual([50, 2, 3, 3]); expect(o.map(x => [x.k, x.n])).toEqual([['lv', 2], ['aw', 3]]);
  });
  test('장비: 강화·레벨·재련 옵션, 이미 있어도 하나 더, 시작 장비를 끼고 있으면 바로 낌', () => {
    const pd = fresh({ boriJoined: true }), w = Object.keys(g.ITEMS).find(k => g.ITEMS[k].slot === 'weapon' && g.ITEMS[k].rar === 4 && !g.ITEMS[k].quest && !g.ITEMS[k].job);
    give(pd, { k: 'item', id: w, enh: 20, ilv: 3, ref: [['atkP', 3], ['atkP', 3], ['goldP', 3]] });
    expect(pd.eq.weapon).toBe(w); expect([pd.enh[w], pd.ilv[w]]).toEqual([20, 3]); expect(pd.ref[w].lines.map(l => [l.k, l.g])).toEqual([['atkP', 3], ['atkP', 3]]); // 무기에 안 붙는 골드 옵션은 빠짐
    give(pd, { k: 'item', id: w, n: 2 }); expect(Object.keys(pd.inv).filter(k => k.split('#')[0] === w)).toHaveLength(3); expect(pd.eq.weapon).toBe(w);
  });
  test('그 등급 아무 장비: 안 가진 것부터, 보스 전용은 불멸만', () => {
    const pd = fresh({ boriJoined: true });
    for (let i = 0; i < 30; i++) { const [o] = give(pd, { k: 'gear', rar: 3 }); expect(g.ITEMS[o.id].rar).toBe(3); expect(!!g.ITEMS[o.id].bossOnly).toBe(false); }
    expect(g.ITEMS[give(pd, { k: 'gear', rar: 6 })[0].id].rar).toBe(6);
  });
  test('헤어·칭호·모습: 조건 없이 열림', () => {
    const pd = fresh(), H = g.HAIRS.find(h => h.k === 'cherry'); expect(g.hairOk(pd, H)).toBe(false);
    give(pd, { k: 'hair', id: 'cherry' }, { k: 'hair', id: 'aurora' }, { k: 'title', id: 'cpYt' }, { k: 'look', id: 'h_robot' });
    expect(g.hairOk(pd, H)).toBe(true); expect(g.hairOk(pd, g.HAIRS.find(h => h.k === 'aurora'))).toBe(true); expect(pd.look.hair).toBe('cherry'); // 처음 받은 것만 바로 씀
    expect([!!pd.ach.cpYt, pd.title, g.cosOn(pd, 'h')]).toEqual([true, 'cpYt', 'h_robot']); expect(g.ACH_BY.cpYt.sp).toBe(1);
  });
  test('오늘 하루 던전·산책 도전 +n, 패키지는 넘겨줌', () => {
    const pd = fresh({ boriJoined: true, lv: 50 }); const packs = []; g.cpnApply(pd, [{ k: 'dg', n: 2 }, { k: 'walk', n: 1 }, { k: 'pack', n: 1 }], n => packs.push(n));
    expect(g.dbossLeft(pd, 'ev')).toBe(g.DUNGEONS.ev.tries + 2); expect(g.walkLeft(pd)).toBe(g.WALK.tries + 1); expect(packs).toEqual([1]);
  });
  test('모르는 보상은 안 됨 (예전 판)', () => { expect(g.cpnOk({ k: 'moon' })).toBe(false); expect(g.cpnOk({ k: 'item', id: 'no_such' })).toBe(false); expect(g.cpnOk({ k: 'item', id: 'pv_ring' })).toBe(true); });
  test('부위별 재련 옵션 = 서버 hb_coupon_make 검사표', () => { const m = /pool jsonb := '([^']+)'/.exec(SQL); expect(JSON.parse(m[1])).toEqual(g.REF_POOL); });
  test('SQL 파일의 예시 쿠폰이 전부 알맞은 보상', () => {
    const ex = [...SQL.matchAll(/hb_coupon_make\('[^']+', '[^']+', '(\[[^']+\])'/g)]; expect(ex.length).toBeGreaterThan(0);
    for (const m of ex) for (const r of JSON.parse(m[1])) expect(g.cpnOk(r), m[1]).toBe(true);
  });
});
