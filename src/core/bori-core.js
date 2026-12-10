// ===================== 보리 친밀도 · 전투 스타일 · 교감 규칙 =====================
// 세이브 pd.bori: { lv(1~20), xp, petDay, petN, style('dps'|'sup'|'cc') }

import { todayKey } from './util.js';
import { FOODS } from './data.js';
import { tt } from '../sys/i18n.js';

export const BORI_MAX_LV = 20;
export const BORI_PET_DAY = 3;
export const BORI_PET_XP = 35;
export const BORI_STYLES = {
  dps: { id: 'dps', icon: 'bolt', color: '#e8414f', name: tt('core/bori-core.1'), desc: tt('core/bori-core.2') },
  sup: { id: 'sup', icon: 'heart', color: '#3aa06a', name: tt('core/bori-core.3'), desc: tt('core/bori-core.4') },
  cc:  { id: 'cc',  icon: 'sound', color: '#6a4ac0', name: tt('core/bori-core.5'), desc: tt('core/bori-core.6') }
};

export const boriXpNeed = lv => Math.round(60 + lv * 35 + lv * lv * 4);

/** @param {SaveData} pd */
export function boriState(pd) {
  const b = pd.bori = pd.bori || { lv: 1, xp: 0, petDay: '', petN: 0, style: null };
  if (!b.lv || b.lv < 1) b.lv = 1;
  if (b.lv > BORI_MAX_LV) b.lv = BORI_MAX_LV;
  if (!b.xp || b.xp < 0) b.xp = 0;
  if (b.petDay !== todayKey()) { b.petDay = todayKey(); b.petN = 0; }
  return b;
}

/** @param {SaveData} pd */
export const boriStyleOf = pd => {
  const s = pd && pd.bori && pd.bori.style;
  return s && BORI_STYLES[s] ? s : null;
};

/** @param {SaveData} pd */
export function boriStyleSet(pd, style) {
  if (!BORI_STYLES[style]) return false;
  const b = boriState(pd);
  if (b.style === style) return false;
  b.style = style;
  return true;
}

/** 친밀도 경험치 추가 → 레벨업 횟수 반환 */
export function boriAddXp(pd, gain) {
  if (!pd || !pd.boriJoined || gain <= 0) return 0;
  const b = boriState(pd);
  if (b.lv >= BORI_MAX_LV) return 0;
  b.xp += gain;
  let ups = 0;
  while (b.lv < BORI_MAX_LV && b.xp >= boriXpNeed(b.lv)) {
    b.xp -= boriXpNeed(b.lv);
    b.lv++;
    ups++;
  }
  if (b.lv >= BORI_MAX_LV) b.xp = 0;
  return ups;
}

/** 오늘 남은 쓰다듬기 횟수 */
export const boriPetLeft = pd => Math.max(0, BORI_PET_DAY - (boriState(pd).petN || 0));

/** 쓰다듬기 (하루 3회 무료, 친밀도 XP 획득) */
export function boriPet(pd) {
  if (!pd || !pd.boriJoined) return { ok: false, reason: 'locked' };
  const b = boriState(pd);
  if ((b.petN || 0) >= BORI_PET_DAY) return { ok: false, reason: 'limit' };
  b.petN = (b.petN || 0) + 1;
  const ups = boriAddXp(pd, BORI_PET_XP);
  return { ok: true, xp: BORI_PET_XP, ups, lv: b.lv, left: BORI_PET_DAY - b.petN };
}

/** 간식 주기 (보유 음식 1개 소모 → 친밀도 XP) */
export function boriFeedSnack(pd, foodId) {
  if (!pd || !pd.boriJoined) return { ok: false, reason: 'locked' };
  const f = FOODS[foodId];
  if (!f || !(pd.foods && pd.foods[foodId] > 0)) return { ok: false, reason: 'none' };
  pd.foods[foodId]--;
  const xp = f.noShop ? 40 : (f.price || 0) >= 200 ? 75 : (f.price || 0) >= 70 ? 45 : 25;
  const ups = boriAddXp(pd, xp);
  return { ok: true, xp, ups, lv: boriState(pd).lv, name: f.name };
}

/** calcStats에서 호출: 보리 친밀도·스타일 능력치 반영 */
export function boriApply(pd, st) {
  if (!pd || !pd.boriJoined || !pd.bori) return;
  const lv = Math.max(1, Math.min(BORI_MAX_LV, pd.bori.lv || 1));
  const bonusLv = lv - 1;
  if (bonusLv > 0) {
    st.boriMul += 0.04 * bonusLv;
    st.hp = Math.round(st.hp * (1 + 0.01 * bonusLv));
    st.bondMul = (st.bondMul || 1) + 0.03 * bonusLv;
  }
  const sy = boriStyleOf(pd);
  st.boriStyle = sy;
  if (sy === 'dps') st.boriMul += 0.25;
  else if (sy === 'cc') st.dmgRed = Math.min(0.4, (st.dmgRed || 0) + 0.1);
}
