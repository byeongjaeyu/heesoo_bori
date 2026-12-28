// ===================== 하드 보스 던전 — 규칙·숫자 (12/26 사용자 「모든 보스 패턴 더 세게, 체력 5배 이상인 하드모드」) =====================
// 보스 던전 보스만 (12/26 저녁 사용자 「진짜 보스만 만들면 되는데 스테이지 보스까지 하드를 왜 만들어」 — 스테이지 보스에는 넣지 말 것). 새 던전은 저절로 생김.
//  - 보통으로 1번 깨면 열림 · 도전 횟수(하루 2번)를 보통과 같이 씀 · 파티 됨 · 고르는 곳은 던전 입장 창의 「보통 | 하드」 하나뿐
//  - 패턴은 play/hardboss.js(원래 패턴을 빠르고 두 겹으로) + play/dbult.js(필살기, 하드 전용 세 가지)
//  - 처음 깨면 「하드 훈장」 하나 = 공격력·최대 HP 영구 +2% (calcStats)
// 세이브 pd.hard { c: { 보스: 깬 횟수 }, t: { 보스: 가장 빠른 초 } } — 열쇠는 보스 종류 이름(MONS)
import { DUNGEONS } from './chapter.js';

export const HARD = {
  /** 체력 (보통의 8배 이상 — 12/28 제한 시간을 8분 → 60초로 줄이면서 똑같이 8분의 1로) */ hp: /** @type {Record<string, number>} */ ({ ev: 3.75e7, sea: 6.25e7, ball: 9.4e7, wed: 1.25e8, snore: 1.6e8, bill: 2e8, robo: 2.5e8, holi: 3.1e8, bath: 3.75e8, stor: 4.5e8 }),
  /** 표에 없는 새 던전: 보통 체력의 배수 · 한 대 피해(최대 HP 비율): 보통의 배수, 최소 */ hpX: 10, pctX: 1.45, pctMin: 0.1,
  /** 제한 시간(초) */ time: 60,
  /** 보스가 움직이고 준비하는 속도 · 보스가 보는 자기 체력(처음부터 화난 상태로) */ spd: 1.25, see: 0.39,
  /** 음식 먹는 간격(초) — 보통은 0.5초라 퍼센트 피해가 의미 없어짐 */ eat: 4,
  /** 훈장 하나마다 공격력·최대 HP */ aura: 0.02,
  /** 보상: 골드·강화석·장비 확률 배수, 처음 깰 때 강화석, 카드 몫 (열 곳을 하루 두 번씩 다 깨도 서버 세이브 검사 한도 안 — 테스트) */ gold: 3, stones: 2, drop: 3, first: 500, card: 5
};
/** 장 → 단계 (필살기 종류·간격) */
export const hardTier = c => c <= 2 ? 1 : c <= 4 ? 2 : c <= 7 ? 3 : 4;
/** 하드가 있는 보스: k 보스 종류 · c 장 · dg 던전 id */
export const hardRows = () => Object.keys(DUNGEONS).map(dg => ({ k: String(DUNGEONS[dg].boss), c: Number(DUNGEONS[dg].ch), dg }));
export const hardRow = k => hardRows().find(r => r.k === k);
/** 하드 전투 정의 (play/dboss.js startBoss 가 씀 — 보스 던전 정의와 같은 모양) */
export function hardDef(k) {
  const R = hardRow(k); if (!R) return null; const D = DUNGEONS[R.dg];
  return Object.assign({}, D, { hard: hardTier(R.c), k, time: HARD.time, stat: { hp: HARD.hp[R.dg] || D.stat.hp * HARD.hpX, atk: D.stat.atk, def: D.stat.def, pct: Math.max(HARD.pctMin, (D.stat.pct || 0) * HARD.pctX) }, reward: { gold: D.reward.gold * HARD.gold, stones: D.reward.stones * HARD.stones, first: HARD.first } });
}
/** 도전할 수 있는지: 보통으로 1번. V2 는 자기 화면이 필살기 예고(ultzone·ultrect…)를 안 그려서 아직 안 엶 */
export function hardOpen(/** @type {SaveData} */ pd, k) { const R = hardRow(k); return !IS_V2 && !!R && !!pd && (((pd.dboss || {}).clr || {})[R.dg] || 0) >= 1; }
export const hardClr = (/** @type {SaveData} */ pd, k) => (((pd && pd.hard) || {}).c || {})[k] || 0;
export const hardBest = (/** @type {SaveData} */ pd, k) => (((pd && pd.hard) || {}).t || {})[k] || 0;
/** 하드 훈장 수 (깬 보스 종류) */
export const hardN = (/** @type {SaveData} */ pd) => pd && pd.hard && pd.hard.c ? hardRows().filter(r => hardClr(pd, r.k)).length : 0;
export const hardAura = (/** @type {SaveData} */ pd) => hardN(pd) * HARD.aura;
/** 깬 기록 남기기 → 처음인지 */
export function hardMark(/** @type {SaveData} */ pd, k, sec) {
  const H = /** @type {NonNullable<SaveData['hard']>} */ (pd.hard || (pd.hard = {})), c = H.c = H.c || {}, t = H.t = H.t || {}, first = !c[k]; c[k] = (c[k] || 0) + 1; if (!t[k] || sec < t[k]) t[k] = sec; return first;
}
