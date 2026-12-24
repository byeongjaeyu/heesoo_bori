// ===================== 꾸미기 한 벌 옷 (12/23) — 규칙만, 그림은 draw/costume.js · 화면은 ui/menu.js 「꾸미기」 탭 =====================
// 사용자 「꾸미기는 기존 장비를 바꾸는 식이 아니라 진짜 꾸미기 템을 입어서 · 오로라백 이런 건 없애고 꾸미기 템만 · 보리 꾸미기도 · 일단 한 벌 세트로만」
// 능력치 없음. 입으면 모자·옷·신발·가방(보리는 옷·장난감)이 통째로 그 옷 모습이 되고, 무기는 끼고 있는 그대로 보임.
// 세이브 pd.cos = { h: 희수 옷, b: 보리 옷, own: { 옷: 1 } }. 남에게는 스냅샷 vis.cos(희수) · beq.cos(보리)로 감 — 랭킹·PvP·광장·파티·동료·카드 공유 모두.
// 새 옷 = 여기 한 줄 + draw/costume.js 그림(cosLook·heePaint 또는 cosBoriPaint) + 쿠폰으로도 주려면 supabase/coupon.sql hb_coupon_make 의 옷 목록.
import { tt } from '../sys/i18n.js';

/** who h 희수 · b 보리 / free = 누구나 바로 입음, price = 골드로 삼, jelly = 젤리 상점(12/24 — 값은 RULES.jelly.shop 과 같게) */
export const COSTUMES = [
  { k: 'h_hanbok', who: 'h', free: 1, name: tt('core/costume.1'), short: tt('core/costume.2'), desc: tt('core/costume.3') },
  { k: 'h_robot', who: 'h', price: 5000000, name: tt('core/costume.4'), short: tt('core/costume.5'), desc: tt('core/costume.6') },
  { k: 'h_ribbon', who: 'h', price: 5000000, name: tt('core/costume.11'), short: tt('core/costume.12'), desc: tt('core/costume.13') },
  { k: 'h_cartoon', who: 'h', price: 5000000, name: tt('core/costume.14'), short: tt('core/costume.15'), desc: tt('core/costume.16') },
  { k: 'h_fish', who: 'h', jelly: 600, name: tt('core/costume.19'), short: tt('core/costume.20'), desc: tt('core/costume.21') },
  { k: 'h_fairy', who: 'h', jelly: 800, name: tt('core/costume.22'), short: tt('core/costume.23'), desc: tt('core/costume.24') },
  { k: 'b_hanbok', who: 'b', free: 1, name: tt('core/costume.7'), short: tt('core/costume.2'), desc: tt('core/costume.8') },
  { k: 'b_robot', who: 'b', price: 3000000, name: tt('core/costume.9'), short: tt('core/costume.5'), desc: tt('core/costume.10') },
  { k: 'b_cartoon', who: 'b', price: 3000000, name: tt('core/costume.17'), short: tt('core/costume.15'), desc: tt('core/costume.18') }
];
export const costumeOf = k => COSTUMES.find(c => c.k === k) || null;
export const cosOwned = (/** @type {SaveData} */ pd, k) => { const c = costumeOf(k); return !!c && (!!c.free || !!(pd.cos && pd.cos.own && pd.cos.own[k])); };
/** 지금 입은 옷 (없으면 null). 초상화용 임시 세이브(스냅샷)는 eq.cos · beq.cos 에 실려 옴 */
export function cosOn(/** @type {SaveData|null} */ pd, /** @type {'h'|'b'} */ who) {
  if (!pd) return null;
  const at = /** @type {any} */ (who === 'h' ? pd.eq : pd.beq), k = pd.cos ? pd.cos[who] : at && at.cos, c = k && costumeOf(k);
  return c && c.who === who && (!pd.cos || cosOwned(pd, k)) ? c.k : null;
}
/** 입기 (k 가 null 이면 벗기) */
export function cosWear(/** @type {SaveData} */ pd, /** @type {'h'|'b'} */ who, k) {
  if (k && (!cosOwned(pd, k) || (costumeOf(k) || {}).who !== who)) return false;
  pd.cos = Object.assign({}, pd.cos); if (k) pd.cos[who] = k; else delete pd.cos[who]; return true;
}
/** 옷 주기 (사기·쿠폰). wear = 바로 입기 — 아니면 아무것도 안 입고 있을 때만 */
export function cosGive(/** @type {SaveData} */ pd, k, wear = false) {
  const c = costumeOf(k); if (!c) return false;
  pd.cos = Object.assign({}, pd.cos); pd.cos.own = Object.assign({}, pd.cos.own, { [k]: 1 });
  const w = /** @type {'h'|'b'} */ (c.who); if (wear || !cosOn(pd, w)) pd.cos[w] = k;
  return true;
}
/** 골드로 사서 바로 입기 */
export function cosBuy(/** @type {SaveData} */ pd, k) {
  const c = costumeOf(k); if (!c || cosOwned(pd, k) || !c.price || pd.gold < c.price) return false;
  pd.gold -= c.price; return cosGive(pd, k, true);
}
