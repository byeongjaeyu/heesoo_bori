// ===================== 몬스터 카드 — 규칙 (12/23 사용자 「스펙업 욕망을 돋굴 시스템 하나 · 공격력을 올릴 수단이 좀 없어 보이니까」) =====================
// 잡은 몬스터가 카드로 나옴. 카드 한 장마다 공격력 %가 영원히 오르고, 같은 카드를 또 모으면 ★5까지. 장마다 다 모으면 세트 보너스.
// 운이 없어도 「늦어도 N마리」 안에는 꼭 나옴(pd.card.p = 마지막 카드 뒤로 잡은 수). 카드 팩은 하루 1개 무료 + 골드로 4개 + 장을 처음 깰 때 3개.
// 여기는 표·계산만(화면 없음). 화면·팩 뜯기는 features/card.js, 떨어뜨리기는 play/enemies.js killEnemy · 화면 꺼진 몫은 features/idle.js.

import { MONS, ZONES } from './data.js';
import { CHAPTERS, CH_Z0, DUNGEONS, chClr, chKeys, chOpen, zoneCh } from './chapter.js';
import { todayKey } from './util.js';

/** 숫자 한 곳. 종류 m = 몬스터 · b = 스테이지 보스 · d = 던전 보스. atk = ★마다 공격력(0.01% 단위, 그 별까지 합계)
 *  odds = [첫 장 확률, 첫 장은 늦어도 몇 마리, 다음 장 확률, 다음 장은 늦어도 몇 마리] */
export const CARD = {
  need: [1, 2, 4, 7, 12], // ★1~★5 에 필요한 카드 수(모두 합쳐)
  atk: { m: [10, 15, 20, 25, 30], b: [30, 45, 60, 80, 100], d: [50, 70, 90, 120, 150] },
  odds: { m: [1 / 80, 150, 1 / 400, 1000], b: [1 / 5, 10, 1 / 15, 40], d: [1, 1, 1 / 5, 8] },
  set: [[1, 50], [3, 50], [5, 70]], // 그 장 카드가 모두 ★N 이상이면
  elite: 5, away: 0.5,
  pack: { n: 3, ch: 3, price: [100000, 1000000, 5000000, 20000000], w: { m: 80, b: 17, d: 3 } }
};
/** @typedef {{ id: string, k: 'm'|'b'|'d', ch: number, z: number, dg?: string }} CardDef  ch 0 = 보스 던전 묶음, z = 처음 나오는 스테이지 */
let CARD_LIST = /** @type {CardDef[]|null} */ (null), CARD_MAP = /** @type {Record<string, CardDef>} */ ({});
/** 카드 목록 (장·던전 등록이 끝난 뒤 처음 부를 때 한 번 만듦). 여러 장에 나오는 몬스터는 처음 나오는 장 것 */
export function cardList() {
  if (CARD_LIST) return CARD_LIST; const L = /** @type {CardDef[]} */ ([]); CARD_MAP = {};
  const add = o => { if (!CARD_MAP[o.id] && MONS[o.id]) { CARD_MAP[o.id] = o; L.push(o); } };
  ZONES.forEach((Z, z) => { for (const [id] of Z.mons) add({ id, k: 'm', ch: zoneCh(z), z }); add({ id: Z.boss, k: 'b', ch: zoneCh(z), z }); });
  for (const dg of Object.keys(DUNGEONS)) add({ id: DUNGEONS[dg].boss, k: 'd', ch: 0, z: -1, dg });
  return CARD_LIST = L;
}
export const cardDef = id => { cardList(); return CARD_MAP[id]; };
/** 묶음 번호들: 1장, 2장 … , 0 = 보스 던전 */
export const cardSets = () => [...chKeys(), 0];
export const cardOfSet = c => cardList().filter(o => o.ch === c);

export const cardN = (pd, id) => ((pd.card || {}).n || {})[id] || 0;
export const starOf = n => { let s = 0; while (s < CARD.need.length && n >= CARD.need[s]) s++; return s; };
export const cardStar = (pd, id) => starOf(cardN(pd, id));
export const cardUnit = (k, star) => star > 0 ? CARD.atk[k][star - 1] : 0;
/** 그 묶음에서 채운 세트 단계 수 (0~3) */
export const cardSetLv = (pd, c) => { const low = Math.min(...cardOfSet(c).map(o => cardStar(pd, o.id))); return CARD.set.filter(([s]) => low >= s).length; };
/** 카드로 오른 공격력 (0.123 = +12.3%) */
export function cardAtk(pd) {
  if (!pd || !pd.card) return 0; let u = 0;
  for (const o of cardList()) u += cardUnit(o.k, cardStar(pd, o.id));
  for (const c of cardSets()) { const n = cardSetLv(pd, c); for (let i = 0; i < n; i++) u += CARD.set[i][1]; }
  return u / 10000;
}
/** 다 모았을 때 공격력 */
export const cardMax = () => (cardList().reduce((a, o) => a + cardUnit(o.k, 5), 0) + cardSets().length * CARD.set.reduce((a, s) => a + s[1], 0)) / 10000;

/** 다음 카드까지: 확률·늦어도 몇 마리·지금까지 몇 마리 (★5면 null) */
export function cardOdds(pd, id) {
  const o = cardDef(id), n = cardN(pd, id); if (!o || starOf(n) >= CARD.need.length) return null;
  const q = CARD.odds[o.k], first = !n; return { p: first ? q[0] : q[2], cap: first ? q[1] : q[3], miss: ((pd.card || {}).p || {})[id] || 0 };
}
/** 세이브에 카드 칸 만들기 */
export function cardOf(pd) { const c = pd.card || (pd.card = { n: {}, p: {}, pk: 0, ch: {} }); c.n = c.n || {}; c.p = c.p || {}; c.ch = c.ch || {}; c.pk = c.pk || 0; return c; }
/** 카드 n장 더하기 → 무엇이 달라졌는지 */
export function cardAdd(pd, id, n = 1) {
  const c = cardOf(pd), a = cardN(pd, id), s0 = starOf(a), at0 = cardAtk(pd), top = CARD.need[CARD.need.length - 1];
  c.n[id] = Math.min(top, a + n); const star = cardStar(pd, id);
  return { id, k: cardDef(id).k, n: c.n[id], got: c.n[id] - a, from: s0, star, first: !a, up: star > s0, gain: Math.round((cardAtk(pd) - at0) * 10000) / 100 };
}
/** 몬스터를 w마리(정예는 5마리 몫) 잡음 → 카드가 나왔으면 cardAdd 결과, 아니면 null. rnd 는 테스트용 */
export function cardKill(pd, id, w = 1, rnd = Math.random) {
  if (!cardDef(id)) return null; let got = 0; const c = cardOf(pd), n0 = cardN(pd, id), top = CARD.need[CARD.need.length - 1];
  for (let i = 0; i < w; i++) {
    if (n0 + got >= top) break; const o = CARD.odds[cardDef(id).k], first = n0 + got === 0;
    c.p[id] = (c.p[id] || 0) + 1; if (c.p[id] >= (first ? o[1] : o[3]) || rnd() < (first ? o[0] : o[2])) { got++; delete c.p[id]; }
  }
  if (n0 + got >= top) delete c.p[id];
  return got ? cardAdd(pd, id, got) : null;
}
/** 화면 꺼진 동안 그 스테이지에서 잡은 마릿수(절반만 침) → 나온 카드들 */
export function cardAway(pd, z, kills, rnd = Math.random) {
  const Z = ZONES[z]; if (!Z) return []; const sum = Z.mons.reduce((a, m) => a + Number(m[1]), 0), out = [];
  for (const [id, w] of Z.mons) { const r = cardKill(pd, id, Math.floor(kills * CARD.away * Number(w) / sum), rnd); if (r) out.push(r); }
  return out;
}

// ---------- 카드 팩 ----------
/** 만난 적 있는 몬스터인지 (팩에는 만난 몬스터만) — 그 장에 들어가 봤고 그 스테이지까지 갔거나 한 번 깼음 */
export function cardMet(pd, o) {
  if (cardN(pd, o.id)) return true;
  if (o.ch === 0) return !!((pd.dboss || {}).clr || {})[/** @type {string} */ (o.dg)];
  if (chClr(pd, o.ch) >= 1) return true; if (o.ch === 1) return (pd.zone || 0) >= o.z;
  const c = pd['ch' + o.ch]; return !!c && chOpen(pd, o.ch) && !!c.intro && (c.zone || CH_Z0[o.ch]) >= o.z;
}
/** 아직 안 받은 팩까지 셈 (받기 전 표시용, 세이브는 안 바꿈): 오늘 무료 1 + 새로 깬 장마다 3 */
export function cardDue(pd, day = todayKey()) {
  const c = pd.card || {}; return (c.day === day ? 0 : 1) + chKeys().filter(k => chClr(pd, k) >= 1 && !(c.ch || {})[k]).length * CARD.pack.ch;
}
export const cardPacks = pd => ((pd.card || {}).pk || 0) + cardDue(pd);
/** 오늘 무료 팩·새로 깬 장 팩을 받아 둠 */
export function cardSync(pd, day = todayKey()) {
  const c = cardOf(pd); c.pk += cardDue(pd, day); if (c.day !== day) { c.day = day; c.buy = 0; }
  for (const k of chKeys()) if (chClr(pd, k) >= 1) c.ch[k] = 1; return c;
}
/** 오늘 다음 팩 값 (다 샀으면 0) */
export const cardPrice = pd => { const c = pd.card || {}; return CARD.pack.price[c.day === todayKey() ? c.buy || 0 : 0] || 0; };
export function cardBuy(pd) { const c = cardSync(pd), g = cardPrice(pd); if (!g || pd.gold < g) return false; pd.gold -= g; c.buy = (c.buy || 0) + 1; c.pk++; return true; }
/** 팩에서 나올 수 있는 카드 (만났고 아직 ★5가 아닌 것) */
export const cardPool = pd => cardList().filter(o => cardMet(pd, o) && cardStar(pd, o.id) < CARD.need.length);
/** 팩 하나 뜯기 → 카드 결과들 (뜯을 팩이 없거나 나올 카드가 없으면 null) */
export function cardOpen(pd, rnd = Math.random) {
  const c = cardSync(pd); if (c.pk < 1 || !cardPool(pd).length) return null; c.pk--; const out = [];
  for (let i = 0; i < CARD.pack.n; i++) {
    const P = cardPool(pd); if (!P.length) break; const W = CARD.pack.w, ks = Object.keys(W).filter(k => P.some(o => o.k === k));
    let r = rnd() * ks.reduce((a, k) => a + W[k], 0), k = ks[0]; for (const x of ks) { k = x; r -= W[x]; if (r < 0) break; }
    const L = P.filter(o => o.k === k); out.push(cardAdd(pd, L[Math.min(L.length - 1, Math.floor(rnd() * L.length))].id));
  }
  return out;
}
/** 다음 목표: 별이 오르기 가장 가까운 카드 n개 (지금 갈 수 있는 곳의 것) */
export function cardNext(pd, n = 3) {
  const L = cardPool(pd).filter(o => o.ch === 0 || chOpen(pd, o.ch)).map(o => { const q = /** @type {any} */ (cardOdds(pd, o.id)), have = cardN(pd, o.id), s = starOf(have), left = CARD.need[s] - have; return { o, star: s + 1, left, miss: q.miss, cap: q.cap, f: (left - q.miss / q.cap) * (o.k === 'm' ? 1 : 0.8), gain: cardUnit(o.k, s + 1) - cardUnit(o.k, s) }; });
  return L.sort((a, b) => a.f - b.f || b.gain - a.gain).slice(0, n);
}
export const cardChName = c => c ? CHAPTERS[c].name : '';
