// ===================== 장비가 나오는 곳 (12/25 템 개편) — 드롭 표 하나로 게임 드롭과 「나오는 곳」 화면이 같이 씀 =====================
// 사냥(몬스터): 등급은 DROP_RATE 로 굴리고, 무엇이 나오는지는 「지금 장」이 정함
//   일반·희귀·영웅 = 1장 장비 (3장부터는 도감에 없는 것만, 다 모았으면 강화석으로) · 전설 = 1장 전설 + (2장부터) 바다낚시 세트
//   신화 = 1·2장은 월급날 세트, 3장부터는 그 장 세트 · 초월 = 하늘 세트 (1~3장 오로라 · 4~6장 별똥별 · 7장부터 불꽃놀이, 앞 세트도 조금 섞임)
// 스테이지 보스: 정해진 장비(MONS[보스].drops)는 1·2장이면 잡을 때마다 확정, 3장부터 신화는 처음 잡을 때만 확정이고 그다음부턴 BOSS_MYTH 확률 (rollBossGear) + 정해진 초월 하나를 낮은 확률(SKY_P)로 (BOSS_SKY)
// 사냥터(core/hunt.js): 그 장 표에서 신화까지만 + 이 스테이지 부위가 잘 나옴 + 장마다 하나뿐인 사은품 (rollHunt)
// 보스 던전: 던전 세트(전설·신화) + 불멸 부부 세트 — 확률은 dgN.js drop, 굴리기는 play/dboss.js
import { choice } from './util.js';
import { EQ_SETS, ITEMS, MONS, ZONES, defOf } from './data.js';
import { DUNGEONS, chClr, chKeys, chOpen, isChLast, zoneCh } from './chapter.js';
import { DROP_RATE, loopLv, loopMul } from './loop.js';
import { G } from './state.js';
import { ownsDef } from './items.js';
import { HUNT, huntFocus, huntGift, huntStars } from './hunt.js';
import { tt } from '../sys/i18n.js';

/** 초월 하늘 세트: 장 묶음마다 하나 */
export const SKYSET = [{ k: 'aurora', from: 1, to: 3 }, { k: 'star', from: 4, to: 6 }, { k: 'fire', from: 7, to: 12 }];
export const skyOf = c => SKYSET.find(s => c >= s.from && c <= s.to) || SKYSET[SKYSET.length - 1];
/** 스테이지 보스마다 정해진 초월 조각 (스테이지 번호 순서). 무기는 묶음마다 마지막 보스 */
export const BOSS_SKY = [
  'cap_tiara', 'lens_aurora', 'b_royal', 'aurorabag', 'aurorapad', 'toy_carp', 'wingshoes', 'glove_aurora', 'cap_tiara', 'aurorapad', 'glove_aurora', 'starstick',
  'star_glove', 'star_coat', 'star_shoes', 'star_lens', 'star_cap', 'star_toy', 'star_bori', 'star_bag', 'star_bag', 'star_cap', 'star_lens', 'star_coat', 'star_net',
  'fire_bag', 'fire_glove', 'fire_dress', 'fire_boots', 'fire_bag', 'fire_glove', 'fire_pin', 'fire_toy', 'fire_bori', 'fire_pin', 'fire_lens', 'fire_toy', 'fire_lens', 'fire_dress', 'fire_boots', 'fire_stick',
  'fire_glove', 'fire_dress', 'fire_bag', 'fire_stick', 'fire_boots', 'fire_lens', 'fire_pin', 'fire_stick'];
/** 스테이지 보스가 초월을 줄 확률: 보통 0.1% · 장 마지막 보스 0.2% (회차·드롭 보너스가 곱해짐). 12/28 신화를 줄이면서 같이 — 예전 2%·4% 는 한 시간에 보스를 30~140마리 잡아서 초월이 서너 개씩 나왔고, 그대로 두면 신화보다 흔해짐 */
export const SKY_P = { boss: 0.001, last: 0.002 };
/** 사냥 초월에서 앞 묶음 세트가 섞이는 비율 */
const SKY_PREV = 0.3;

/** 장 신화 세트가 있는 마지막 장 */
export const MYTH_TOP = 10;
const eqSet = k => EQ_SETS.find(s => s.k === k), chSetOf = c => EQ_SETS.find(s => s.ch === c) || EQ_SETS.find(s => s.ch === MYTH_TOP); // 11장부터 새 신화 세트가 없음 → 10장 「사진 백 장」
const BASE = {};
/** 1장 장비 (보스 전용·직업·이야기 장비 빼고) */
const baseIds = r => BASE[r] || (BASE[r] = Object.keys(ITEMS).filter(id => { const it = ITEMS[id]; return it.rar === r && it.tier && !it.bossOnly && !it.job && !it.quest && !it.start; }));
/** 그 장 몬스터가 등급 r 에서 떨구는 장비들 (화면용 — 레벨·도감 조건 빼고) */
export function fieldIds(c, r) {
  if (r <= 2) return baseIds(r);
  if (r === 3) return c >= 2 ? baseIds(3).concat(chSetOf(2).ids) : baseIds(3);
  if (r === 4) return c >= 3 ? chSetOf(c).ids : chSetOf(1).ids;
  return eqSet(skyOf(c).k).ids;
}
/** 지금 드롭을 정하는 장: 사냥터는 그 사냥터의 장, 보스 타워는 가장 어려운 장, 던전은 그 던전의 장 */
export function lootCh() {
  if (G.inf) return zoneCh(G.zone || 0);
  if (G.dboss) return (G.dboss.def || DUNGEONS[G.dboss.id]).ch;
  if (G.tower) { let c = 1; for (const k of chKeys()) if (k > 1 && chOpen(G.pd, k)) c = k; return c; }
  return zoneCh(G.zone || 0);
}
const boriOk = id => !ITEMS[id].bori || !!G.pd.boriJoined;
/** 드롭 보너스 (회차 × 직업·세트) */
export const lootMul = () => loopMul().item * ((G.st && G.st.dropMul) || 1);
/** 도감에 다 있는 낮은 등급을 강화석으로 바꿀 때 개수 (예전 중복 장비 값과 같음) */
const LOW_STONE = [0.5, 1.5, 4];
/** 몬스터 하나 굴리기: { id } 장비 · { stone } 강화석 · null. mul = DROP_MUL (정예 5·보스 25) */
export function rollLoot(mul) {
  if (G.inf) return rollHunt(mul);
  const c = lootCh(), L = loopLv(), lm = lootMul() * (mul || 1);
  for (let r = DROP_RATE.length - 1; r >= 0; r--) {
    if (Math.random() >= DROP_RATE[r] * lm) continue;
    if (L < r - 3) continue; // 신화는 2회차부터 · 초월은 3회차부터
    let ids = fieldIds(c, r);
    if (r === 5) { const i = SKYSET.indexOf(skyOf(c)); if (i > 0 && Math.random() < SKY_PREV) ids = eqSet(SKYSET[i - 1].k).ids; }
    const got = pickLoot(c, r, ids, G.zone || 0, L); if (got) return got.none ? null : got;
  }
  return null;
}
/** 등급이 정해진 뒤 무엇을 줄지: 1장은 스테이지·회차에 맞는 것만, 3장부터 낮은 등급은 도감에 없는 것만(다 모았으면 강화석) */
function pickLoot(c, r, ids, z, L) {
  if (c === 1) ids = ids.filter(id => ITEMS[id].tier <= z + 1 + L);
  ids = ids.filter(boriOk);
  if (r <= 2 && c >= 3) { ids = ids.filter(id => !(G.pd.book || {})[id]); if (!ids.length) { const v = LOW_STONE[r], w = Math.floor(v), n = w + (Math.random() < v - w ? 1 : 0); return n ? { stone: n } : { none: 1 }; } } // none = 이 등급으로 정해졌지만 꽝 (더 낮은 등급으로 안 내려감)
  return ids.length ? { id: choice(ids) } : null;
}
/** 사냥터 드롭 배수: 회차·직업·세트 × 단골 도장 */
export const huntMul = z => lootMul() * (1 + HUNT.drop * huntStars(G.pd, z));
/** 사냥터에서 몬스터 하나 굴리기 (신화까지). 사은품 → 신화(이 스테이지 부위 위주) → 전설 … */
function rollHunt(mul) {
  const z = G.zone, c = zoneCh(z), L = loopLv(), lm = huntMul(z) * (mul || 1);
  if (L >= 1 && Math.random() < HUNT.gift * lm) { const id = huntGift(G.pd, z); if (boriOk(id)) return { id, gift: 1 }; }
  for (let r = 4; r >= 0; r--) {
    if (Math.random() >= DROP_RATE[r] * lm || L < r - 3) continue;
    const F = huntFocus(z, r).filter(boriOk), ids = F.length && Math.random() < HUNT.focus ? F : fieldIds(c, r), got = pickLoot(c, r, ids, z, L + (r === 4 ? 9 : 0)); if (got) return got.none ? null : got;
  }
  return null;
}
/** 스테이지 보스의 초월 굴리기 (3회차 난이도부터) — 장비 이름 또는 null */
export function rollSky(z) {
  const id = BOSS_SKY[z]; if (!id || loopLv() < 2 || !boriOk(id)) return null;
  return Math.random() < (isChLast(z) ? SKY_P.last : SKY_P.boss) * lootMul() ? id : null;
}
/** 스테이지 보스 신화 (12/28 사용자 「신화템을 너무 퍼줘 · 스테이지 보스 잡으면 2개씩 주고」 — 예전엔 잡을 때마다 전부 확정이라 한 바퀴에 7~9개):
 * 처음 잡으면 3장은 전부·4장부터는 하나 확정, 그다음부터는 이 확률(드롭 보너스 ×1.6 까지)로 하나. 안 가진 것부터.
 * 3장도 두 번째부터 줄인 건 여기만 확정으로 두면 3장만 돌면 되니까(겹친 신화는 강화석·장비 레벨 재료).
 * 같은 날 6% → 0.3%: 센 희수는 한 시간에 보스를 100마리 넘게 잡아서 6% 여도 열 개씩 나왔음 */
export const BOSS_MYTH = 0.003;
/** 이 스테이지 보스를 처음 잡는지 (장을 깬 적이 없고 이 보스가 준 적도 없음) */
export const bossFirst = (/** @type {SaveData} */ pd, z) => !chClr(pd, zoneCh(z)) && !(pd.bdrop || {})[z];
/** 처음 잡은 다음의 확률 (지금 드롭 보너스까지) */
export const bossMythP = mul => Math.min(1, BOSS_MYTH * mul);
/** 스테이지 보스가 떨어뜨릴 장비 */
export function rollBossGear(z, drops) {
  const D = drops || [], c = zoneCh(z), pd = G.pd; if (!D.length || c <= 2) return D;
  const miss = D.filter(id => !ownsDef(pd, id)), one = () => [choice(miss.length ? miss : D)];
  if (bossFirst(pd, z)) { (pd.bdrop || (pd.bdrop = {}))[z] = 1; return c === 3 ? D : one(); }
  return Math.random() < bossMythP(lootMul()) ? one() : [];
}
/** 초월 장비 하나 골라 주기 (회차 이정표·보스 타워): 오로라부터, 다 가졌으면 열린 다음 묶음. 전부 있으면 null */
export function skyGift(/** @type {SaveData} */ pd) {
  for (const s of SKYSET) {
    if (s.from > 1 && chClr(pd, s.from) < 1) break;
    const L = eqSet(s.k).ids.filter(id => !ownsDef(pd, id) && (!ITEMS[id].bori || pd.boriJoined)); if (L.length) return choice(L);
  }
  return null;
}

// ---------- 불멸 ----------
/** 그 던전이 떨구는 불멸 조각 */
export const immIds = def => Object.keys(ITEMS).filter(k => ITEMS[k].rar === 6 && ITEMS[k].dg === def.id);
/** 그 던전이 나눠 가진 불멸 세트 */
export const immSet = def => { const k = immIds(def)[0]; return k ? EQ_SETS.find(s => s.imm === ITEMS[k].ims) : null; };
/** 천장: 같은 불멸 세트의 던전을 이만큼 깨도 안 나오면 다음엔 꼭 나옴 (세이브 pd.dboss.pity {세트: 연속으로 안 나온 횟수}) */
export const IMM_PITY = 40;

// ---------- 나오는 곳 (장비 상세 한 줄) ----------
/** 이 장비가 잘 나오는 사냥터들 (스테이지 번호) */
export const huntAt = id => { const it = ITEMS[defOf(id)]; return !it || it.rar < 3 || it.rar > 4 || it.dg ? [] : ZONES.map((_, i) => i).filter(i => it.hg ? it.hg === zoneCh(i) : huntFocus(i, it.rar).includes(defOf(id))); };
const dgNo = id => Object.keys(DUNGEONS).indexOf(id) + 1;
/** 이 장비가 어디서 나오는지 — 짧은 글 목록 */
export function whereOf(key) {
  const id = defOf(key), it = ITEMS[id], out = [], tail = []; if (!it) return out;
  if (it.start) return [tt('core/loot.1')]; if (it.job) return [tt('core/loot.2')]; if (it.quest) return [tt('core/loot.3')];
  { const h = huntAt(id); if (it.hg) { out.push(tt('core/loot.14', { v1: it.hg })); out.push(tt('core/loot.15', { n: HUNT.giftAt })); return out; } if (h.length) tail.push(tt('core/loot.16', { v1: h.map(i => i + 1).join('·') })); }
  if (it.dg) { out.push(tt('core/loot.4', { v1: dgNo(it.dg), name: DUNGEONS[it.dg].name })); if (it.rar < 6) out.push(tt('core/loot.5')); return out; }
  const sky = SKYSET.find(s => eqSet(s.k).ids.includes(id)), set = EQ_SETS.find(s => s.ch && s.ids.includes(id));
  if (sky) out.push(tt('core/loot.6', { from: sky.from, to: sky.to }));
  else if (set && set.ch >= 3) out.push(tt('core/loot.7', { ch: set.ch }));
  else if (set && set.ch === 2) out.push(tt('core/loot.8'));
  else if (it.rar === 4) out.push(tt('core/loot.9'));
  else out.push(it.rar === 3 ? tt('core/loot.10') : tt('core/loot.9'));
  ZONES.forEach((z, i) => { const m = MONS[z.boss]; if ((m.drops || []).includes(id)) { if (zoneCh(i) <= 2) out.push(tt('core/loot.11', { v1: zoneCh(i), name: m.name })); else out.push(tt('core/loot.12', { v1: zoneCh(i), name: m.name })); } else if (BOSS_SKY[i] === id) out.push(tt('core/loot.12', { v1: zoneCh(i), name: m.name })); });
  if (it.price) out.push(tt('core/loot.13'));
  return out.concat(tail);
}
