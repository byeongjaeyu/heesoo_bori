// ===================== 장비가 나오는 곳 (12/25 템 개편) — 드롭 표 하나로 게임 드롭과 「나오는 곳」 화면이 같이 씀 =====================
// 사냥(몬스터): 등급은 DROP_RATE 로 굴리고, 무엇이 나오는지는 「지금 장」이 정함
//   일반·희귀·영웅 = 1장 장비 (3장부터는 도감에 없는 것만, 다 모았으면 강화석으로) · 전설 = 1장 전설 + (2장부터) 바다낚시 세트
//   신화 = 1·2장은 월급날 세트, 3장부터는 그 장 세트 · 초월 = 하늘 세트 (1~3장 오로라 · 4~6장 별똥별 · 7~10장 불꽃놀이, 앞 세트도 조금 섞임)
// 스테이지 보스: 정해진 장비는 잡을 때마다 확정(MONS[보스].drops) + 정해진 초월 하나를 낮은 확률(SKY_P)로 (BOSS_SKY)
// 보스 던전: 던전 세트(전설·신화) + 불멸 부부 세트 — 확률은 dgN.js drop, 굴리기는 play/dboss.js
import { choice } from './util.js';
import { EQ_SETS, ITEMS, MONS, ZONES, defOf } from './data.js';
import { DUNGEONS, chClr, chKeys, chOpen, isChLast, zoneCh } from './chapter.js';
import { DROP_RATE, loopLv, loopMul } from './loop.js';
import { G } from './state.js';
import { ownsDef } from './items.js';
import { tt } from '../sys/i18n.js';

/** 초월 하늘 세트: 장 묶음마다 하나 */
export const SKYSET = [{ k: 'aurora', from: 1, to: 3 }, { k: 'star', from: 4, to: 6 }, { k: 'fire', from: 7, to: 10 }];
export const skyOf = c => SKYSET.find(s => c >= s.from && c <= s.to) || SKYSET[SKYSET.length - 1];
/** 스테이지 보스마다 정해진 초월 조각 (스테이지 번호 순서). 무기는 묶음마다 마지막 보스 */
export const BOSS_SKY = [
  'cap_tiara', 'lens_aurora', 'b_royal', 'aurorabag', 'aurorapad', 'toy_carp', 'wingshoes', 'glove_aurora', 'cap_tiara', 'aurorapad', 'glove_aurora', 'starstick',
  'star_glove', 'star_coat', 'star_shoes', 'star_lens', 'star_cap', 'star_toy', 'star_bori', 'star_bag', 'star_bag', 'star_cap', 'star_lens', 'star_coat', 'star_net',
  'fire_bag', 'fire_glove', 'fire_dress', 'fire_boots', 'fire_bag', 'fire_glove', 'fire_pin', 'fire_toy', 'fire_bori', 'fire_pin', 'fire_lens', 'fire_toy', 'fire_lens', 'fire_dress', 'fire_boots', 'fire_stick'];
/** 스테이지 보스가 초월을 줄 확률: 보통 2% · 장 마지막 보스 4% (회차·드롭 보너스가 곱해짐) */
export const SKY_P = { boss: 0.02, last: 0.04 };
/** 사냥 초월에서 앞 묶음 세트가 섞이는 비율 */
const SKY_PREV = 0.3;

const eqSet = k => EQ_SETS.find(s => s.k === k), chSetOf = c => EQ_SETS.find(s => s.ch === c);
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
/** 지금 드롭을 정하는 장: 할로윈·보스 타워는 가장 어려운 장, 던전은 그 던전의 장 */
export function lootCh() {
  if (G.inf) return G.inf.c || 1;
  if (G.dboss) return DUNGEONS[G.dboss.id].ch;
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
  const c = lootCh(), L = loopLv(), lm = lootMul() * (mul || 1);
  for (let r = DROP_RATE.length - 1; r >= 0; r--) {
    if (Math.random() >= DROP_RATE[r] * lm) continue;
    if (L < r - 3) continue; // 신화는 2회차부터 · 초월은 3회차부터
    let ids = fieldIds(c, r);
    if (r === 5) { const i = SKYSET.indexOf(skyOf(c)); if (i > 0 && Math.random() < SKY_PREV) ids = eqSet(SKYSET[i - 1].k).ids; }
    if (c === 1) ids = ids.filter(id => ITEMS[id].tier <= (G.zone || 0) + 1 + L);
    ids = ids.filter(boriOk);
    if (r <= 2 && c >= 3) { ids = ids.filter(id => !(G.pd.book || {})[id]); if (!ids.length) { const v = LOW_STONE[r], w = Math.floor(v), n = w + (Math.random() < v - w ? 1 : 0); return n ? { stone: n } : null; } }
    if (ids.length) return { id: choice(ids) };
  }
  return null;
}
/** 스테이지 보스의 초월 굴리기 (3회차 난이도부터) — 장비 이름 또는 null */
export function rollSky(z) {
  const id = BOSS_SKY[z]; if (!id || loopLv() < 2 || !boriOk(id)) return null;
  return Math.random() < (isChLast(z) ? SKY_P.last : SKY_P.boss) * lootMul() ? id : null;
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
const dgNo = id => Object.keys(DUNGEONS).indexOf(id) + 1;
/** 이 장비가 어디서 나오는지 — 짧은 글 목록 */
export function whereOf(key) {
  const id = defOf(key), it = ITEMS[id], out = []; if (!it) return out;
  if (it.start) return [tt('core/loot.1')]; if (it.job) return [tt('core/loot.2')]; if (it.quest) return [tt('core/loot.3')];
  if (it.dg) { out.push(tt('core/loot.4', { v1: dgNo(it.dg), name: DUNGEONS[it.dg].name })); if (it.rar < 6) out.push(tt('core/loot.5')); return out; }
  const sky = SKYSET.find(s => eqSet(s.k).ids.includes(id)), set = EQ_SETS.find(s => s.ch && s.ids.includes(id));
  if (sky) out.push(tt('core/loot.6', { from: sky.from, to: sky.to }));
  else if (set && set.ch >= 3) out.push(tt('core/loot.7', { ch: set.ch }));
  else if (set && set.ch === 2) out.push(tt('core/loot.8'));
  else if (it.rar === 4) out.push(tt('core/loot.9'));
  else out.push(it.rar === 3 ? tt('core/loot.10') : tt('core/loot.9'));
  ZONES.forEach((z, i) => { const m = MONS[z.boss]; if ((m.drops || []).includes(id)) out.push(tt('core/loot.11', { v1: zoneCh(i), name: m.name })); else if (BOSS_SKY[i] === id) out.push(tt('core/loot.12', { v1: zoneCh(i), name: m.name })); });
  if (it.price) out.push(tt('core/loot.13'));
  return out;
}
