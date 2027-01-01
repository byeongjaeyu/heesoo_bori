// ===================== 스테이지 난이도 (12/28 사용자 「4~5장부터 스테이지별 난이도 대폭 상향」) =====================
// 장이 뒤로 갈수록 크게 어려워짐. 기준은 「원조희수 정도는 돼야 10장을 깬다」 — 실제 세이브로 돌려서 맞춘 값.
//  · 몬스터·스테이지 보스 체력과 공격이 배로 늘고, 보스 한 대는 방어력이 아무리 높아도 최대 HP 의 일정 비율은 들어감
//  · 5장부터 스테이지 보스는 정한 시간 안에 못 잡으면 화가 남(play/rage.js) → 힘이 모자라면 몇 분씩 때리는 대신 사냥터에서 키우고 다시
//  · 회차를 많이 돈 장은 배수가 천천히 풀림(이미 난이도 단계가 올라 있어서) — 전체 난이도는 회차가 늘수록 계속 오름(테스트)
// 모험 스테이지에만. 사냥터·보스 타워·보스 던전·산책·월드 보스는 그대로.
import { chCleared, taleOn, zoneCh } from './chapter.js';
import { G } from './state.js';

/** 장 → 몬스터 체력·공격 배수, 보스 체력 배수, 보스 한 대 최소 피해(최대 HP 비율), 화나기까지 초(0 = 안 남) */
export const CH_DIFF = /** @type {Record<number, { hp: number, atk: number, boss: number, pct: number, rage: number, fade?: number }>} */ ({
  4: { hp: 1.3, atk: 1.2, boss: 1.4, pct: 0.05, rage: 0 },
  5: { hp: 1.7, atk: 1.4, boss: 2, pct: 0.07, rage: 120 },
  6: { hp: 2.4, atk: 1.6, boss: 4, pct: 0.09, rage: 120 },
  7: { hp: 3.4, atk: 1.8, boss: 5.5, pct: 0.11, rage: 120 },
  8: { hp: 4.8, atk: 2.1, boss: 7, pct: 0.13, rage: 120 },
  9: { hp: 6.5, atk: 2.4, boss: 8, pct: 0.15, rage: 120 },
  10: { hp: 9, atk: 2.8, boss: 15, pct: 0.17, rage: 120 },
  11: { hp: 250, atk: 7, boss: 1500, pct: 0.23, rage: 120, fade: 60 }, // 12/31 실제 세이브: 전투력 98만(안녀엉)은 마지막 보스에서 조금 모자라고, 127만(이신모찌)은 보스 하나에 20~45초. 배수가 커서 천천히 풀림(fade)
  12: { hp: 900, atk: 8, boss: 8000, pct: 0.25, rage: 120, fade: 60 } // 1/2 이신모찌 세이브(131만)를 부풀려서 잼: 160만은 마지막 보스에서 막히고, 180만은 보스마다 70~100초, 210만은 35~60초
});
/** 11장부터 열 때 맞출 세기 — 장마다 첫 회차를 깨는 데 필요한 전투력 (12/29 사용자 「11장~15장 예상 필요 전투력」, 예고 창 features/teaser.js 가 보여 줌).
 * 실제 세이브로 잰 값: 이신모찌 지금 90만 · 최고 불멸 세트를 전부 +30 하면 약 2.4배 · 전부 운명으로 올리면 약 2.9배 · 거기에 각성 4,000이면 약 4.7배.
 * 그래서 11장 = 지금 1등이 겨우, 12장 = 불멸 세트, 13장 = 운명, 14장 = 운명 + 각성, 15장 = 3차 스킬까지. 장을 만들 때 이 숫자에 맞춰 CH_DIFF 를 정할 것 */
export const CH_POWER = /** @type {Record<number, number>} */ ({ 11: 1000000, 12: 1800000, 13: 2600000, 14: 3800000, 15: 5000000 });
/** 배수가 풀리는 빠르기 (회차) */
export const DIFF_FADE = 20;
/** 모험 스테이지에 있는지 */
export const inStory = () => !FORCE_EASY && !!G.pd && !G.pvp && !G.inf && !G.raid && !G.tower && !G.dboss && !G.walk && !G.plaza && !G.demo;
/** 장 c 를 cl 번 깼을 때의 배수 — 없으면 null */
export function diffOf(c, cl) {
  const D = CH_DIFF[c]; if (!D) return null; const k = Math.exp(-Math.max(0, cl || 0) / (D.fade || DIFF_FADE)), f = v => 1 + (v - 1) * k;
  return { hp: f(D.hp), atk: f(D.atk), boss: f(D.boss), pct: D.pct, rage: D.rage };
}
/** 지금 이 스테이지를 이야기로 보는 중인지 (play/tale.js) */
export const taleNow = () => inStory() && taleOn(G.pd, zoneCh(G.zone || 0));
/** 지금 스테이지의 배수 (모험이 아니거나 앞 장이거나 이야기로 보는 중이면 null) */
export const diffNow = () => inStory() && !taleNow() ? diffOf(zoneCh(G.zone || 0), chCleared(G.pd, G.zone || 0)) : null;
