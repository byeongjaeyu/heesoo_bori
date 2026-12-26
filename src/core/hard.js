// ===================== 하드 보스 — 규칙·숫자 (12/26 사용자 「모든 보스 패턴 더 세게, 체력 5배 이상인 하드모드」) =====================
// 보스 51마리 전부(스테이지 41 + 던전 10). 새 장·던전을 만들면 저절로 늘어남 (CHAPTERS·DUNGEONS 에서 만듦).
//  - 스테이지 보스: 그 장을 1번 깨면 열림, 횟수 제한 없음. 체력은 1장부터 차례로 올라가는 사다리(처음 깰 때의 5배보다 늘 많음 — 테스트가 검사)
//  - 던전 보스: 보통으로 1번 깨면 열림, 보통과 도전 횟수(하루 2번)를 같이 씀, 파티 됨
//  - 패턴은 play/hardboss.js(원래 패턴을 빠르고 두 겹으로) + play/dbult.js(필살기, 하드 전용 세 가지)
//  - 처음 깨면 「하드 훈장」 하나 = 공격력·최대 HP 영구 +0.5% (calcStats)
// 세이브 pd.hard { c: { 보스: 깬 횟수 }, t: { 보스: 가장 빠른 초 } } — 열쇠는 보스 종류 이름(MONS)
import { MONS, ZONES } from './data.js';
import { CHAPTERS, CH_BASE_L, CH_Z0, DUNGEONS, chClr, chKeys } from './chapter.js';

export const HARD = {
  /** 스테이지 보스 체력: hp0 × hpK^순서 (첫 보스 1.2억 → 마지막 약 22억). 12/26 이신모찌(1장 113회차·10장 40회차) 세이브로 재서, 그 회차 보스의 5배보다도 많게 */ hp0: 1.2e8, hpK: 1.0755,
  /** 한 대 피해 = 최대 HP × (pct0 → pct0 + pctN), 순서대로 (패턴마다 1.1~1.8배) */ pct0: 0.085, pctN: 0.09,
  /** 던전 보스 체력 */ dg: /** @type {Record<string, number>} */ ({ ev: 3e8, sea: 5e8, ball: 7.5e8, wed: 1e9, snore: 1.3e9, bill: 1.6e9, robo: 2e9, holi: 2.5e9, bath: 3e9, stor: 3.6e9 }),
  /** 표에 없는 새 던전: 보통 체력의 배수 · 한 대 피해: 보통의 배수(최소) */ dgHp: 16, dgPct: 1.45, dgPctMin: 0.1,
  /** 제한 시간(초) */ time: 300, dgTime: 480,
  /** 보스가 움직이고 준비하는 속도 · 보스가 보는 자기 체력(처음부터 화난 상태로) */ spd: 1.25, see: 0.39,
  /** 음식 먹는 간격(초) — 보통은 0.5초라 퍼센트 피해가 의미 없어짐 */ eat: 4,
  /** 훈장 하나마다 공격력·최대 HP */ aura: 0.005,
  /** 스테이지 보스 보상: 처음 깰 때 / 다시 깰 때 = 기본 + 순서마다 */ first: { gold: [3e6, 2e5], stones: [200, 10] }, again: { gold: [1e6, 1e5], stones: [30, 1] },
  /** 초월 확률 배수 · 카드 몫 */ sky: 3, card: 5,
  /** 던전 보스 보상: 골드·강화석·장비 확률 배수, 처음 깰 때 강화석 */ dgGold: 3, dgStones: 3, dgDrop: 3, dgFirst: 1000
};
/** 장 → 단계 (필살기 종류·간격) */
export const hardTier = c => c <= 2 ? 1 : c <= 4 ? 2 : c <= 7 ? 3 : 4;

/** @typedef {{ k: string, c: number, z: number, dg: string, i: number }} HardRow  k 보스 종류 · c 장 · z 스테이지 번호(던전은 -1) · dg 던전 id · i 스테이지 보스 순서 */
let HARD_ROWS = /** @type {HardRow[] | null} */ (null);
/** 모든 하드 보스 (장 순서, 장마다 스테이지 보스 → 던전 보스) */
export function hardRows() {
  if (HARD_ROWS) return HARD_ROWS; const L = /** @type {HardRow[]} */ ([]);
  for (const c of chKeys()) {
    CHAPTERS[c].zones.forEach((_, n) => { const z = CH_Z0[c] + n; L.push({ k: ZONES[z].boss, c, z, dg: '', i: z }); });
    for (const id in DUNGEONS) if (DUNGEONS[id].ch === c) L.push({ k: DUNGEONS[id].boss, c, z: -1, dg: id, i: -1 });
  }
  return HARD_ROWS = L;
}
export const hardRow = k => hardRows().find(r => r.k === k);
const hardStep = (/** @type {number[]} */ q, i) => q[0] + q[1] * i;
/** 하드 보스 하나의 전투 정의 (play/dboss.js startBoss 가 씀 — 보스 던전 정의와 같은 모양) */
export function hardDef(k) {
  const R = hardRow(k); if (!R) return null; const m = MONS[k], tier = hardTier(R.c);
  if (R.dg) { const D = DUNGEONS[R.dg];
    return Object.assign({}, D, { hard: tier, k, time: HARD.dgTime, stat: { hp: HARD.dg[R.dg] || D.stat.hp * HARD.dgHp, atk: D.stat.atk, def: D.stat.def, pct: Math.max(HARD.dgPctMin, (D.stat.pct || 0) * HARD.dgPct) }, reward: { gold: D.reward.gold * HARD.dgGold, stones: D.reward.stones * HARD.dgStones, first: HARD.dgFirst } }); }
  const n = ZONES.length - 1, i = R.i;
  return { id: 'h:' + k, hard: tier, k, name: m.name, ch: R.c, boss: k, map: R.z, time: HARD.time, L: CH_BASE_L[R.c], mid: 1,
    stat: { hp: Math.round(HARD.hp0 * Math.pow(HARD.hpK, i) / 1e6) * 1e6, atk: 0, def: 0, pct: HARD.pct0 + HARD.pctN * i / n },
    reward: { gold: hardStep(HARD.again.gold, i), stones: hardStep(HARD.again.stones, i), first: hardStep(HARD.first.stones, i), firstGold: hardStep(HARD.first.gold, i) } };
}
/** 도전할 수 있는지: 스테이지 보스 = 그 장 1번 · 던전 보스 = 보통으로 1번. V2 는 자기 화면이 필살기 예고(ultzone·ultrect…)를 안 그려서 아직 안 엶 */
export function hardOpen(/** @type {SaveData} */ pd, k) { const R = hardRow(k); return !IS_V2 && !!R && !!pd && (R.dg ? (((pd.dboss || {}).clr || {})[R.dg] || 0) >= 1 : chClr(pd, R.c) >= 1); }
export const hardClr = (/** @type {SaveData} */ pd, k) => (((pd && pd.hard) || {}).c || {})[k] || 0;
export const hardBest = (/** @type {SaveData} */ pd, k) => (((pd && pd.hard) || {}).t || {})[k] || 0;
/** 하드 훈장 수 (깬 보스 종류) */
export const hardN = (/** @type {SaveData} */ pd) => { const c = ((pd && pd.hard) || {}).c; if (!c) return 0; let n = 0; for (const k in c) if (c[k] > 0 && MONS[k]) n++; return n; };
export const hardAura = (/** @type {SaveData} */ pd) => hardN(pd) * HARD.aura;
/** 깬 기록 남기기 → 처음인지 */
export function hardMark(/** @type {SaveData} */ pd, k, sec) {
  const H = /** @type {NonNullable<SaveData['hard']>} */ (pd.hard || (pd.hard = {})), c = H.c = H.c || {}, t = H.t = H.t || {}, first = !c[k]; c[k] = (c[k] || 0) + 1; if (!t[k] || sec < t[k]) t[k] = sec; return first;
}
