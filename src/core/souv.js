// ===================== 보리가 먼저 챙긴 기념품 (11장부터, 12/31): 장을 깨면 하나씩 정체가 밝혀지고 작은 효과가 붙음 =====================
// 진열장은 메뉴 「내 희수」 → 「이야기」 맨 위 (story/replay.js). 그림은 draw/ch11fx.js giftCanvas. 새 장을 만들면 그 줄에 name·txt·fx 를 채울 것 (없으면 「아직 모르는 물건」).
import { chClr } from './chapter.js';
import { tt } from '../sys/i18n.js';
/** @type {{ k: string, ch: number, name?: string, txt?: string, fx?: { spd?: number, night?: number } }[]} */
export const SOUV = [
  { k: 'hat', ch: 11, name: tt('core/souv.1'), txt: tt('core/souv.2'), fx: { spd: 0.03 } },
  { k: 'lan', ch: 12, name: tt('core/souv.3'), txt: tt('core/souv.4'), fx: { night: 2 } },
  { k: 'lift', ch: 13 }, { k: 'mom', ch: 14 }, { k: 'star', ch: 15 }
];
/** 정체가 밝혀진 기념품 */
export const souvOn = (pd, s) => !!s.name && chClr(pd, s.ch) >= 1;
/** 능력치에 더하기 (calcStats) */
export function souvApply(pd, st) { for (const s of SOUV) if (s.fx && souvOn(pd, s)) st.spd *= 1 + (s.fx.spd || 0); }
/** 보스 타워·보스 던전 제한 시간에 더하는 초 (고리 달린 랜턴 「밤이 조금 길어진다」) */
export const souvNight = pd => SOUV.reduce((a, s) => a + (s.fx && s.fx.night && souvOn(pd, s) ? s.fx.night : 0), 0);
