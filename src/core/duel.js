// ===================== PvP 대결 규칙 (12/22 사용자 「pvp 정말 조잡한거같은데 밸런스라던가 구도라던가」 → 「다진행해」) =====================
// 예전: 상대는 간단한 봇(공격력만 있고 직업 기술 없음), 내 피해만 그대로 들어가서 같은 장비면 도전하는 쪽이 7~33배 셌음(97판 97승).
// 지금: 두 희수가 똑같은 코드(이동·기본 공격·스킬·직업 기술·필살기)로 싸우고, 피해도 아래 식 하나로 양쪽 똑같이 계산. 싸움은 play/duel.js, 화면·서버는 net/pvp.js.

import { clamp } from './util.js';
import { RULES } from './rules.js';
import { chClr, skEvo, skEvo2 } from './chapter.js';
import { G } from './state.js';

/** 대결 숫자. win 먼저 이만큼 이기면 끝 · time 한 라운드 초 · T0 비슷한 상대를 쉬지 않고 때릴 때 쓰러뜨리는 초 · gear 장비 차이가 피해에 반영되는 정도(지수), lo~hi 그 배수 한도
 *  hot·tau 몰아치기 완화(방금 많이 맞았으면 덜 아픔), cap 한 번에 깎을 수 있는 최대 HP 비율 · stun 기절 시간 배수, stunMax 최대, stunImm 풀린 뒤 다시 안 걸리는 시간 · heal 회복 배수 · sharp 상대 컨디션(라운드마다 이 사이에서 무작위: 쉬는 시간·스킬 간격·피하기) · ultFar 필살기에서 멀리 떨어지면 받는 피해 배수(near~far 거리) */
export const DUEL = { win: RULES.pvp.rounds, time: 45, T0: 9, gear: 0.36, lo: 0.52, hi: 1.95, hot: 0.3, tau: 1.6, cap: 0.34, stun: 0.45, stunMax: 0.85, stunImm: 2.4, heal: 0.15, ultFar: 0.45, near: 70, far: 135, ultCd: 9, sharp: [0.75, 1.35] };
/** 직업마다 자동 대결 시뮬레이션으로 맞춘 피해 배수 (직업 기술마다 맞는 정도가 달라서) */
export const DUEL_JOB = { none: 1.17, dev: 1.04, career: 0.84, cheer: 1.01, bride: 0.88, fish: 1.35, mind: 1.37 };

/** 쉬지 않고 때릴 때 초당 피해 어림 (core/walk.js walkEst 에서 보리 몫을 뺀 것) — 이걸로 나눠서 어떤 장비든 「한 방 = 내 몇 초 어치」로 셈 */
export function duelEst(st, pd) {
  const S = pd.skills || {}, k = (id, n) => { const lv = S[id] || 0; return lv ? n * (0.3 + 0.7 * lv / 5) : 0; }, w = st.weapon || { mul: 1, rate: 2 }, cr = 1 + Math.min(1, st.crit) * (st.critMul - 1);
  const fl = S.fist || 0, e1 = fl > 0 && skEvo(pd, 'fist'), e2 = e1 && skEvo2(pd, 'fist'), fm = e1 ? (1 + (e2 ? 0.16 : 0.14) * fl) * (e2 ? 1.675 : 1.125) : 1 + 0.1 * fl; // 등짝 강타(4번째마다 ×1.5) · 신혼 등짝 스매싱(+오빠 ×2.2)
  const basic = w.mul * w.rate * (1 + 0.03 * fl) * fm * (st.rateMul || 1) * (1 + (st.aspd || 0));
  const skill = (st.skillMul || 1) / (st.cdMul || 1) * (k('smash', 1) + k('nag', 1.2) + k('flash', 0.5) + k('menhera', 2.6)) * (st.job ? 2.6 : 1);
  return Math.max(4, st.atk * (basic + skill) * cr);
}
/** 대결 세기 = 때리는 힘 × 버티는 힘 */
export const duelPow = (st, pd) => duelEst(st, pd) * st.hp * (1 + st.def / 250);
/** 장비 차이로 내 피해가 커지는 배수 (상대는 그 반대) */
export const duelEdge = (a, b) => clamp(Math.pow(a / Math.max(1, b), DUEL.gear / 2), DUEL.lo, DUEL.hi);
/** 피해 = 상대 최대 HP 의 몇 배인지. X = 때리는 쪽 {est, edge, job}, raw = 게임이 계산한 피해(치명 전), cm = 치명 배수 */
export const duelFrac = (X, raw, cm) => { const f = raw * cm / X.est / DUEL.T0 * X.edge * (DUEL_JOB[X.job || 'none'] || 1); return DUEL.cap * (1 - Math.exp(-f / DUEL.cap)); };
/** 필살기: 멀리 떨어질수록 덜 아픔 */
export const duelFar = d => 1 - (1 - DUEL.ultFar) * clamp((d - DUEL.near) / (DUEL.far - DUEL.near), 0, 1);

/** 회복·보호막 배수: 대결 중엔 15%만 (끝이 안 나는 것 막기) */
export const healK = () => (G.pvp ? DUEL.heal : 1);
/** 랭킹 스냅샷에 넣는 대결용 값: 깬 장(진화)·쿨타임·공격 속도·MP·관통·회복 */
export function duelSnap(st, pd) {
  const r = v => Math.round(v * 1000) / 1000, ev = []; for (let c = 1; c <= 6; c++) if (chClr(pd, c) >= 1) ev.push(c);
  const off = Object.keys(pd.evoOff || {}).filter(k => pd.evoOff[k]);
  return { ev, off, cd: r(st.cdMul || 1), rm: r(st.rateMul || 1), as: r(st.aspd || 0), mp: Math.round(st.mp), pc: st.pierce || 0, rg: st.regen || 0 };
}
/** 전투력 차이로 이기기 쉬운 정도: -2 많이 약함 ~ 2 많이 셈 */
export const duelTier = (mine, his) => { const r = his / Math.max(1, mine); return r < 0.45 ? -2 : r < 0.8 ? -1 : r <= 1.25 ? 0 : r <= 2.2 ? 1 : 2; };
/** 점수: 순위 점수 차이 + 전투력 차이로 이길 가능성을 어림 → 이기면 +, 지면 -. 서버 hb_pvp_pts 와 같은 식 */
export function pvpPts(ra, pa, rb, pb, won) {
  const R = RULES.pvp, gap = clamp(Math.log10(Math.max(1, pa) / Math.max(1, pb)) * 400 * R.powK, -R.powMax, R.powMax), e = 1 / (1 + Math.pow(10, (rb - ra - gap) / 400));
  return won ? Math.max(1, Math.round(R.k * (1 - e))) : -Math.round(R.k * e * R.loss);
}
