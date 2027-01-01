// ===================== 부스터 · 보조배터리 (12/24, 젤리 상점 소모품) — 규칙만, 파는 곳은 features/jelly.js =====================
// 사용자 「경험치부스터, 골드부스터, 바로부활권(이름 센스있게): 죽으면 돈 10% 내고 보스피도 초기화되는데 그거 말고 바로 부활되게」
// 세이브 pd.boost = { x·g 부스터 개수(1개 = 1시간), xt·gt 켜 둔 시간(초), b 보조배터리 개수, l 보스 타워 스킵권, auto 자동사냥 중 저절로 꽂기 }.
// 부스터 시간은 사냥하는 동안만 줄어듦(메뉴·로비·광장·대결·산책은 안 줆). 산 개수보다 많으면 서버 세이브 검사(hb_save_push)가 거절.
import { emit } from './events.js';
import { G } from './state.js';
import { taleNow } from './diff.js';
import { calcStats } from './items.js';
import { tt } from '../sys/i18n.js';

export const BOOST = { mul: 2, sec: 3600 };
/** 선물함 kind → 세이브 칸 */
export const BOOST_KIND = /** @type {Record<string, string>} */ ({ bxp: 'x', bgold: 'g', bat: 'b', lift: 'l' });
const bAt = (pd, k) => Math.max(0, Number(((pd && pd.boost) || {})[k]) || 0);
export const boostN = (pd, k) => bAt(pd, k);
/** 켜 둔 부스터의 남은 초 (k: x 경험치 · g 골드) */
export const boostLeft = (pd, k) => bAt(pd, k + 't');
export const boostMul = (pd, k) => boostLeft(pd, k) > 0 ? BOOST.mul : 1;
export function boostGive(/** @type {SaveData} */ pd, kind, n) { const k = BOOST_KIND[kind]; if (!k || !(n > 0)) return false; pd.boost = Object.assign({}, pd.boost, { [k]: bAt(pd, k) + Math.floor(n) }); return true; }
/** 부스터 하나 켜기 (켜져 있으면 시간이 이어 붙음) */
export function boostUse(/** @type {SaveData} */ pd, /** @type {'x'|'g'} */ k) { if (bAt(pd, k) < 1) return false; pd.boost = Object.assign({}, pd.boost, { [k]: bAt(pd, k) - 1, [k + 't']: boostLeft(pd, k) + BOOST.sec }); return true; }
/** 보스 타워 100층 스킵권 한 장 쓰기 (play/lift.js, 12/28) */
export function liftUse(/** @type {SaveData} */ pd) { if (bAt(pd, 'l') < 1) return false; pd.boost = Object.assign({}, pd.boost, { l: bAt(pd, 'l') - 1 }); return true; }
export function batteryUse(/** @type {SaveData} */ pd) { if (bAt(pd, 'b') < 1) return false; pd.boost = Object.assign({}, pd.boost, { b: bAt(pd, 'b') - 1 }); return true; }
/** 사냥하는 동안 시간 줄이기 (play/fx.js update) */
export function boostTick(dt) {
  const b = G.pd && G.pd.boost; if (!b || G.plaza || G.walk || G.raid || G.pvp || taleNow()) return;
  for (const k of ['x', 'g']) { const t = b[k + 't']; if (!(t > 0)) continue; b[k + 't'] = Math.max(0, t - dt); if (b[k + 't'] > 0) continue; delete b[k + 't']; if (k === 'g') calcStats(); emit('toast', k === 'x' ? tt('core/boost.1') : tt('core/boost.2'), 'sub'); }
}
/** 화면 꺼진 동안 자동사냥 몫: 켜 둔 시간만큼만 더 주고 그만큼 줄임 → 곱할 배수 */
export function boostAway(/** @type {SaveData} */ pd, /** @type {'x'|'g'} */ k, sec) { const use = Math.min(boostLeft(pd, k), sec); if (!(use > 0) || !(sec > 0)) return 1; const b = /** @type {any} */ (pd.boost); b[k + 't'] -= use; if (!(b[k + 't'] > 0)) delete b[k + 't']; return 1 + use / sec * (BOOST.mul - 1); }
