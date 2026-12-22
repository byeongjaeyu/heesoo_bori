// ===================== 처음 하는 사람 돕기 (12/22) =====================
// 초보자 봇으로 돌려 보니 메뉴를 안 여는 사람은 시작 2분 만에 2번째 스테이지에서 25~30초마다 계속 쓰러지고,
// 메뉴를 쓰는 사람도 1장 마지막 보스에서 30번 넘게 쓰러졌음 → 1장을 처음 깨는 동안만:
//  · 쓰러질 때마다 「오기」가 쌓여 점점 세짐(그 스테이지에서만) · 골드를 안 잃음 · 보스 체력이 다시 안 참
//  · 일반 몬스터 공격 ×0.75
//  · 지금 것보다 센 장비는 저절로 착용(play/drops.js) · 아직 필요 없는 버튼은 숨김(features/guide.js·ui/hud.js)
// 2회차부터는 예전 그대로(자주 막히는 게 목표).


import { zoneCh } from './chapter.js';
import { G } from './state.js';

/** 오기 한 단계마다 공격 +25%·받는 피해 -12%, 최대 6단계 */
export const GRIT = { atk: 0.25, cut: 0.12, max: 6 };
/** 1장을 처음 깨는 중인 일반 스테이지인지 */
export const novice = () => !FORCE_EASY && !!G.pd && !(G.pd.cleared > 0) && zoneCh(G.zone || 0) === 1 && !G.pvp && !G.inf && !G.raid && !G.tower && !G.dboss && !G.walk && !G.plaza;
/** 1장을 처음 깨는 동안 일반 몬스터 공격 배수 (보스는 core/loop.js FIRST_BOSS) */
export const FIRST_MON = 0.75;
/** 지금 스테이지에 쌓인 오기 단계 */
export const gritN = pd => novice() && pd && pd.grit && pd.grit.z === (G.zone || 0) ? Math.min(GRIT.max, pd.grit.n || 0) : 0;
export function gritUp(pd) { const n = Math.min(GRIT.max, gritN(pd) + 1); pd.grit = { z: G.zone || 0, n }; return n; }
/** calcStats 끝에서: 필드에 있을 때만 (랭킹 스냅샷엔 안 들어감) */
export function gritApply(pd, st) { const n = G.P ? gritN(pd) : 0; if (!n) return; st.atk = Math.round(st.atk * (1 + GRIT.atk * n)); st.taken = (st.taken || 1) * (1 - GRIT.cut * n); }
