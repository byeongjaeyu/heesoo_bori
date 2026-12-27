// ===================== 친구 — 규칙 (12/27 사용자 「친구시스템도만들어줘」) =====================
// 숫자는 core/rules.js RULES.friend (서버와 같이 씀). 친구·하트·쪽지는 서버에만 있고(net/friend.js), 세이브 pd.fr 은 업적용 사본 {n 친구 수, l 가장 높은 우정 레벨}.
import { RULES } from './rules.js';

export const FRIEND = RULES.friend, FRIEND_MAX = FRIEND.xp.length;
/** 우정 레벨 0~5 (둘이 주고받은 하트 합계로) */
export const friendLv = pts => FRIEND.xp.filter(n => pts >= n).length;
/** 다음 레벨까지 [모은 것, 필요한 것] (다 찼으면 null) */
export function friendStep(pts) { const l = friendLv(pts); if (l >= FRIEND_MAX) return null; const a = l ? FRIEND.xp[l - 1] : 0; return [pts - a, FRIEND.xp[l] - a]; }
/** 동료로 데려왔을 때 공격력 배수: 누구나 50%, 우정 레벨마다 +10%p (단짝이면 100%) */
export const buddyMulOf = l => 0.5 + 0.1 * Math.max(0, Math.min(FRIEND_MAX, Math.floor(Number(l) || 0)));
