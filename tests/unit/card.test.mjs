// 몬스터 카드 (12/23, core/card.js): 잡으면 카드 → 공격력 %, 늦어도 N마리, 팩, 세트
import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const pd = (over = {}) => { g.G.walk = null; const s = fresh(over); g.G.P = null; g.calcStats(); return s; };
const never = () => 0.999999, always = () => 0;

describe('몬스터 카드', () => {
  test('카드 목록: 스테이지 몬스터·보스·던전 보스가 한 번씩, 산책 몬스터는 없음', () => {
    const L = g.cardList(), ids = L.map(o => o.id); expect(new Set(ids).size).toBe(ids.length);
    for (const Z of g.ZONES) { for (const [id] of Z.mons) expect(ids, id).toContain(id); expect(ids).toContain(Z.boss); }
    for (const D of Object.values(g.DUNGEONS)) expect(g.cardDef(D.boss).k).toBe('d');
    expect(ids).not.toContain('sqrl9'); expect(L.filter(o => o.k === 'b').length).toBe(g.ZONES.length);
    expect(g.cardSets()).toEqual([...g.chKeys(), 0]); expect(g.cardSets().reduce((a, c) => a + g.cardOfSet(c).length, 0)).toBe(L.length);
  });
  test('다 모으면 공격력 약 2배 · 한 장씩만 모으면 약 +32%', () => {
    const s = pd(); expect(g.cardAtk(s)).toBe(0); expect(g.cardMax()).toBeGreaterThan(0.9); expect(g.cardMax()).toBeLessThan(1.2);
    for (const o of g.cardList()) g.cardAdd(s, o.id); expect(g.cardAtk(s)).toBeGreaterThan(0.25); expect(g.cardAtk(s)).toBeLessThan(0.4);
    for (const o of g.cardList()) g.cardAdd(s, o.id, 99); expect(g.cardAtk(s)).toBeCloseTo(g.cardMax()); expect(g.cardPool(s)).toEqual([]);
  });
  test('공격력에 곱해지고 랭킹 스냅샷에도 들어감 (서버 상한 안)', () => {
    const s = pd({ lv: 50 }), a0 = g.calcStats().atk, p0 = g.pvpSnap().power; for (const o of g.cardList()) g.cardAdd(s, o.id, 99);
    const st = g.calcStats(); expect(st.atk / a0).toBeCloseTo(1 + g.cardMax(), 1); expect(g.pvpSnap().power).toBeGreaterThan(p0); expect(g.pvpSnap().snap.atk).toBeLessThan(g.RULES.snapMax.atk);
  });
  test('운이 없어도 정해진 마리 안에는 꼭 나옴 · 정예는 5마리 몫 · ★5면 더 안 나옴', () => {
    const s = pd(), id = g.ZONES[0].mons[0][0], [, c1, , c2] = g.CARD.odds.m; let n = 0, r = null; while (!r) { n++; r = g.cardKill(s, id, 1, never); } expect([n, r.first, r.star, r.gain]).toEqual([c1, true, 1, 0.1]);
    n = 0; r = null; while (!r) { n += 5; r = g.cardKill(s, id, 5, never); } expect(n).toBe(c2); expect([r.first, r.from, r.star]).toEqual([false, 1, 2]);
    g.cardAdd(s, id, 99); expect(g.cardStar(s, id)).toBe(5); expect(g.cardKill(s, id, 50, always)).toBe(null); expect(g.cardOdds(s, id)).toBe(null); expect(s.card.p[id]).toBeUndefined();
    expect(g.cardKill(s, 'sqrl9', 1, always)).toBe(null); // 산책 몬스터는 카드 없음
  });
  test('던전 보스는 처음 깨면 바로 한 장', () => { const s = pd(), id = g.DUNGEONS.ev.boss; const r = g.cardKill(s, id, 1, never); expect([r.first, r.gain]).toEqual([true, 0.5]); });
  test('★ 단계: 1·2·4·7·12장, 위로 갈수록 공격력이 오름', () => {
    expect([0, 1, 2, 3, 4, 6, 7, 11, 12, 20].map(g.starOf)).toEqual([0, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    for (const a of Object.values(g.CARD.atk)) for (let i = 1; i < a.length; i++) expect(a[i]).toBeGreaterThan(a[i - 1]);
  });
  test('장 세트: 모두 ★1 → ★3 → ★5 일 때 한 번씩', () => {
    const s = pd(), L = g.cardOfSet(1); for (const o of L.slice(1)) g.cardAdd(s, o.id); expect(g.cardSetLv(s, 1)).toBe(0); const r = g.cardAdd(s, L[0].id); expect(g.cardSetLv(s, 1)).toBe(1); expect(r.gain).toBeCloseTo(0.1 + 0.5);
    for (const o of L) g.cardAdd(s, o.id, 3); expect(g.cardSetLv(s, 1)).toBe(2); for (const o of L) g.cardAdd(s, o.id, 99); expect(g.cardSetLv(s, 1)).toBe(3);
  });
  test('팩: 매일 1개 무료 + 처음 깬 장마다 3개(한 번만), 골드로 하루 4개까지 점점 비싸짐', () => {
    const s = pd({ lv: 50, gold: 1e9, cleared: 3 }); expect(g.cardPacks(s)).toBe(4); g.cardSync(s); g.cardSync(s); expect([g.cardPacks(s), s.card.pk]).toEqual([4, 4]);
    s.card.day = '2020-1-1'; expect(g.cardPacks(s)).toBe(5); g.cardSync(s); expect(s.card.pk).toBe(5);
    const P = g.CARD.pack.price; let sum = 0; for (const p of P) { expect(g.cardPrice(s)).toBe(p); expect(g.cardBuy(s)).toBe(true); sum += p; } expect([g.cardPrice(s), g.cardBuy(s), s.gold, s.card.pk]).toEqual([0, false, 1e9 - sum, 9]);
    const poor = pd({ gold: 10 }); expect(g.cardBuy(poor)).toBe(false); expect(poor.gold).toBe(10);
  });
  test('팩에는 만난 몬스터만 · 3장 · 뜯을 팩이 없으면 null', () => {
    const s = pd(); s.zone = 0; const met = g.cardList().filter(o => g.cardMet(s, o)); expect(met.every(o => o.z === 0)).toBe(true); expect(met.length).toBeGreaterThan(1);
    const r = g.cardOpen(s); expect(r.length).toBe(3); for (const x of r) expect(met.map(o => o.id)).toContain(x.id); expect(g.cardOpen(s)).toBe(null);
    const t = pd({ lv: 50, cleared: 1 }); t.dboss = { clr: { ev: 1 } }; const k = {}; t.card = { n: {}, p: {}, pk: 400, ch: { 1: 1 }, day: 'x' }; for (let i = 0; i < 400; i++) { t.card.n = {}; for (const x of g.cardOpen(t)) k[x.k] = (k[x.k] || 0) + 1; } expect(k.m).toBeGreaterThan(k.b); expect(k.b).toBeGreaterThan(k.d); expect(k.d).toBeGreaterThan(0);
  });
  test('화면 꺼진 동안은 절반만 쳐서, 그 스테이지 몬스터 카드만', () => {
    const s = pd(), Z = g.ZONES[2]; const r = g.cardAway(s, 2, 1000, never); expect(r.length).toBe(Z.mons.length); for (const x of r) expect(Z.mons.map(m => m[0])).toContain(x.id);
    const t = pd(); g.cardAway(t, 2, 100, never); const sum = Object.values(t.card.p).reduce((a, b) => a + b, 0); expect(sum).toBeLessThanOrEqual(50); expect(sum).toBeGreaterThan(44);
  });
  test('다음 목표: 갈 수 있는 곳의 카드, 가까운 것부터 · 공격력 올리는 길은 0~1 사이', () => {
    const s = pd({ lv: 50, cleared: 1 }); const id = g.ZONES[1].mons[0][0]; g.cardAdd(s, id); s.card.p[id] = 900; const N = g.cardNext(s, 3); expect(N.length).toBe(3); expect(N[0].o.id).toBe(id); expect(N[0].star).toBe(2);
    for (const w of g.atkWays(s)) { expect(w.n.length).toBeGreaterThan(1); expect(w.f).toBeGreaterThanOrEqual(0); expect(Number.isFinite(w.f)).toBe(true); }
  });
  test('예전 세이브(card 없음)도 그대로 열리고 탭이 그려짐', () => { const s = pd({ lv: 50 }); delete s.card; expect(g.cardAtk(s)).toBe(0); g.calcStats(); expect(g.cardTabHtml()).toContain('mcgrid'); expect(s.card.pk).toBeGreaterThanOrEqual(1); });
});
