// ===================== 스킬 강화 (12/26 사용자 「50레벨 이후로 스킬 다 똑같지?」 → 「각성 한 1000까지 스킬 강화할 수 있게, 커피 투척 예시처럼」) =====================
// 각성 20단계마다 1점(★1,000 = 50점) → 직업 스킬 5개(버튼 4개 + 전용 스킬)에 단계마다 1점씩, 스킬 하나에 10단계까지.
// 스킬마다 갈래 셋 중 하나만 적용: [0] 사냥용(넓게·많이·오래) · [1] 보스용(세게) · [2] 자주 쓰기. 단계는 갈래가 아니라 스킬에 붙음 — 바꿔도 그대로, 내리기도 무료, 직업마다 따로 저장.
// 5단계·10단계에서 갈래마다 특별한 효과가 하나씩 열림. 여기는 표·계산만, 싸울 때 동작은 play/trait.js, 화면은 features/trait.js.
// PvP(능력 차이를 눌러 놓은 곳)·광장·보리를 직접 움직이는 스테이지에선 안 붙음. 서버 변경 없음 — 점수는 각성에서 셈.

import { SKILLS } from './data.js';
import { G } from './state.js';
import { boriNow } from './chapter.js';
import { JOB_SK, jobOf } from './job.js';
import { tt } from '../sys/i18n.js';

export const TRAIT = { step: 20, max: 10, top: 1000, sp: [5, 10] };
/** 강화할 수 있는 스킬 (job = 직업 전용 스킬) */
export const TR_IDS = ['smash', 'nag', 'flash', 'menhera', 'job'];

const trP = v => Math.round(v * 1000) / 10;
/** 갈래 바탕: 단계마다 붙는 것. r 범위 · n 개수 · d 피해 · m 보스 말고 몬스터에게 주는 피해 · c 쿨타임·MP · t 지속 시간 · cut 받는 피해 · heal HP · amp 쓰는 동안 공격 · multi 한 번에 낚는 수
 *  @type {Record<string, { col: string, name: string, per: Record<string, number>, txt: (l: number) => string }>} */
export const TR_BASE = {
  wide: { col: '#2f9e5a', name: tt('core/trait.1'), per: { r: 0.05, m: 0.05 }, txt: l => tt('core/trait.2', { v1: trP(0.05 * l) }) },
  many: { col: '#1c93ad', name: tt('core/trait.3'), per: { n: 0.04, m: 0.04 }, txt: l => tt('core/trait.4', { v1: trP(0.04 * l) }) },
  multi: { col: '#1c93ad', name: tt('core/trait.3'), per: { multi: 1, m: 0.05 }, txt: l => tt('core/trait.5', { v1: trMulti(l), v2: trP(0.05 * l) }) },
  hard: { col: '#d8304a', name: tt('core/trait.6'), per: { d: 0.06 }, txt: l => tt('core/trait.7', { v1: trP(0.06 * l) }) },
  amp: { col: '#d8304a', name: tt('core/trait.6'), per: { amp: 0.015 }, txt: l => tt('core/trait.8', { v1: trP(0.015 * l) }) },
  fast: { col: '#3a72d8', name: tt('core/trait.9'), per: { c: 0.03 }, txt: l => tt('core/trait.10', { v1: trP(0.03 * l) }) },
  long: { col: '#8450cc', name: tt('core/trait.11'), per: { t: 0.06 }, txt: l => tt('core/trait.12', { v1: trP(0.06 * l) }) },
  guard: { col: '#c98a10', name: tt('core/trait.13'), per: { cut: 0.02, heal: 0.01 }, txt: l => tt('core/trait.14', { v1: trP(0.01 * l), v2: trP(0.02 * l) }) }
};
export const trMulti = l => 1 + Math.floor(l / 3);
/** 5·10단계 특별 효과의 숫자 (균형은 여기서만) */
export const TR_SP = { echo: 0.3, echoT: 0.7, refund: 0.2, cdall: 1.5, boost: 0.12, boostT: 5, haste: 0.2, hasteT: 4, calm: 0.2, calmT: 4, healHp: 0.12, healMp: 0.1, critd: 0.25, weak: 0.1, weakT: 5, burn: 0.3, burnT: 4, exec: 0.15, execBoss: 0.3, execUp: 0.3, boom: 0.6, boomR: 38, drain: 0.01, drainMax: 5, boss: 0.2 };
export const TR_SPTXT = {
  echo: () => tt('core/trait.15', { echoT: TR_SP.echoT, v1: trP(TR_SP.echo) }),
  refund: () => tt('core/trait.16', { v1: trP(TR_SP.refund) }),
  cdall: () => tt('core/trait.17', { cdall: TR_SP.cdall }),
  boost: () => tt('core/trait.18', { boostT: TR_SP.boostT, v1: trP(TR_SP.boost) }),
  haste: () => tt('core/trait.19', { hasteT: TR_SP.hasteT, v1: trP(TR_SP.haste) }),
  calm: () => tt('core/trait.20', { calmT: TR_SP.calmT, v1: trP(TR_SP.calm) }),
  heal: () => tt('core/trait.21', { v1: trP(TR_SP.healHp), v2: trP(TR_SP.healMp) }),
  critd: () => tt('core/trait.22', { v1: trP(TR_SP.critd) }),
  weak: () => tt('core/trait.23', { weakT: TR_SP.weakT, v1: trP(TR_SP.weak) }),
  burn: () => tt('core/trait.24', { burnT: TR_SP.burnT, v1: trP(TR_SP.burn) }),
  exec: () => tt('core/trait.25', { v1: trP(TR_SP.exec), v2: trP(TR_SP.execBoss), v3: trP(TR_SP.execUp) }),
  boom: () => tt('core/trait.26', { v1: trP(TR_SP.boom) }),
  drain: () => tt('core/trait.27', { v1: trP(TR_SP.drain), v2: trP(TR_SP.drain * TR_SP.drainMax) }),
  boss: () => tt('core/trait.28', { v1: trP(TR_SP.boss) })
};
/** 직업 → 스킬 → 갈래 셋 [바탕, 5단계 효과, 10단계 효과, '갈래 이름|5단계 이름|10단계 이름'] — 글은 그 스킬 물건에서 나온 농담으로 */
const TR = {
  dev: {
    smash: [['wide', 'boom', 'echo', tt('core/trait.29')], ['hard', 'critd', 'exec', tt('core/trait.30')], ['fast', 'haste', 'refund', tt('core/trait.31')]],
    nag: [['many', 'weak', 'echo', tt('core/trait.32')], ['hard', 'boss', 'exec', tt('core/trait.33')], ['fast', 'boost', 'refund', tt('core/trait.34')]],
    flash: [['wide', 'weak', 'boom', tt('core/trait.35')], ['hard', 'boss', 'exec', tt('core/trait.36')], ['fast', 'calm', 'cdall', tt('core/trait.37')]],
    menhera: [['many', 'weak', 'boom', tt('core/trait.38')], ['hard', 'boss', 'burn', tt('core/trait.39')], ['fast', 'haste', 'cdall', tt('core/trait.40')]],
    job: [['long', 'weak', 'echo', tt('core/trait.41')], ['hard', 'critd', 'boss', tt('core/trait.42')], ['fast', 'haste', 'refund', tt('core/trait.43')]]
  },
  career: {
    smash: [['wide', 'burn', 'echo', tt('core/trait.44')], ['hard', 'critd', 'exec', tt('core/trait.45')], ['fast', 'haste', 'refund', tt('core/trait.46')]],
    nag: [['many', 'weak', 'echo', tt('core/trait.47')], ['hard', 'boss', 'exec', tt('core/trait.48')], ['fast', 'boost', 'refund', tt('core/trait.49')]],
    flash: [['wide', 'weak', 'boom', tt('core/trait.50')], ['hard', 'critd', 'exec', tt('core/trait.51')], ['fast', 'haste', 'cdall', tt('core/trait.52')]],
    menhera: [['guard', 'drain', 'boost', tt('core/trait.53')], ['hard', 'boss', 'burn', tt('core/trait.54')], ['fast', 'haste', 'refund', tt('core/trait.55')]],
    job: [['long', 'heal', 'calm', tt('core/trait.56')], ['amp', 'haste', 'cdall', tt('core/trait.57')], ['fast', 'boost', 'refund', tt('core/trait.58')]]
  },
  cheer: {
    smash: [['wide', 'weak', 'boom', tt('core/trait.59')], ['hard', 'critd', 'exec', tt('core/trait.60')], ['fast', 'haste', 'refund', tt('core/trait.61')]],
    nag: [['wide', 'weak', 'echo', tt('core/trait.62')], ['hard', 'critd', 'boss', tt('core/trait.63')], ['fast', 'boost', 'refund', tt('core/trait.64')]],
    flash: [['wide', 'weak', 'boom', tt('core/trait.65')], ['hard', 'burn', 'echo', tt('core/trait.66')], ['fast', 'calm', 'cdall', tt('core/trait.67')]],
    menhera: [['guard', 'drain', 'boost', tt('core/trait.68')], ['hard', 'boss', 'burn', tt('core/trait.69')], ['fast', 'haste', 'cdall', tt('core/trait.70')]],
    job: [['long', 'heal', 'calm', tt('core/trait.71')], ['amp', 'haste', 'cdall', tt('core/trait.72')], ['fast', 'boost', 'refund', tt('core/trait.73')]]
  },
  bride: {
    smash: [['wide', 'weak', 'boom', tt('core/trait.74')], ['hard', 'critd', 'exec', tt('core/trait.75')], ['fast', 'haste', 'echo', tt('core/trait.76')]],
    nag: [['many', 'burn', 'boom', tt('core/trait.77')], ['hard', 'boss', 'critd', tt('core/trait.78')], ['long', 'drain', 'refund', tt('core/trait.79')]],
    flash: [['wide', 'weak', 'echo', tt('core/trait.80')], ['hard', 'burn', 'boss', tt('core/trait.81')], ['guard', 'heal', 'cdall', tt('core/trait.82')]],
    menhera: [['long', 'drain', 'boost', tt('core/trait.83')], ['hard', 'boss', 'burn', tt('core/trait.84')], ['fast', 'haste', 'cdall', tt('core/trait.85')]],
    job: [['wide', 'weak', 'boom', tt('core/trait.86')], ['hard', 'critd', 'exec', tt('core/trait.87')], ['long', 'heal', 'calm', tt('core/trait.88')]]
  },
  fish: {
    smash: [['wide', 'weak', 'boom', tt('core/trait.89')], ['hard', 'critd', 'exec', tt('core/trait.90')], ['fast', 'haste', 'echo', tt('core/trait.91')]],
    nag: [['wide', 'weak', 'boom', tt('core/trait.92')], ['hard', 'burn', 'boss', tt('core/trait.93')], ['long', 'drain', 'echo', tt('core/trait.94')]],
    flash: [['wide', 'weak', 'boom', tt('core/trait.95')], ['hard', 'critd', 'exec', tt('core/trait.96')], ['fast', 'haste', 'cdall', tt('core/trait.97')]],
    menhera: [['guard', 'drain', 'boost', tt('core/trait.98')], ['hard', 'boss', 'burn', tt('core/trait.99')], ['fast', 'haste', 'refund', tt('core/trait.100')]],
    job: [['multi', 'weak', 'echo', tt('core/trait.101')], ['hard', 'critd', 'exec', tt('core/trait.102')], ['fast', 'haste', 'refund', tt('core/trait.103')]]
  },
  mind: {
    smash: [['wide', 'weak', 'boom', tt('core/trait.104')], ['hard', 'critd', 'exec', tt('core/trait.105')], ['fast', 'haste', 'echo', tt('core/trait.106')]],
    nag: [['many', 'weak', 'echo', tt('core/trait.107')], ['hard', 'boss', 'exec', tt('core/trait.108')], ['long', 'burn', 'refund', tt('core/trait.109')]],
    flash: [['wide', 'weak', 'boom', tt('core/trait.110')], ['hard', 'burn', 'boss', tt('core/trait.111')], ['long', 'calm', 'cdall', tt('core/trait.112')]],
    menhera: [['guard', 'drain', 'boost', tt('core/trait.113')], ['hard', 'boss', 'burn', tt('core/trait.114')], ['fast', 'haste', 'cdall', tt('core/trait.115')]],
    job: [['many', 'weak', 'refund', tt('core/trait.116')], ['hard', 'boost', 'cdall', tt('core/trait.117')], ['long', 'heal', 'calm', tt('core/trait.118')]]
  }
};
/** 갈래 하나: { base, sp: [5단계, 10단계], name, names: [5단계 이름, 10단계 이름], col }
 *  @returns {{ i: number, base: string, sp: string[], name: string, names: string[], col: string, kind: string }[]} */
export function trList(j, id) { const L = TR[j] && TR[j][id]; return L ? L.map(([base, a, b, t], i) => { const n = String(t).split('|'); return { i, base, sp: [a, b], name: n[0], names: [n[1], n[2]], col: TR_BASE[base].col, kind: TR_BASE[base].name }; }) : []; }

// ---------- 점수 ----------
export const trPts = pd => pd && jobOf(pd) ? Math.min(TRAIT.top / TRAIT.step, Math.floor((pd.aw || 0) / TRAIT.step)) : 0;
/** 이 직업에 찍어 둔 것 { 스킬: [갈래, 단계] } */
export const trOf = (pd, j) => ((pd && pd.tr) || {})[j || jobOf(pd)] || {};
export const trUsed = (pd, j) => { const o = trOf(pd, j); return TR_IDS.reduce((a, id) => a + (o[id] ? o[id][1] : 0), 0); };
export const trLeft = pd => Math.max(0, trPts(pd) - trUsed(pd));
/** 다음 점수를 받는 각성 단계 (다 받았으면 0) */
export const trNext = pd => trPts(pd) >= TRAIT.top / TRAIT.step ? 0 : (Math.floor((pd.aw || 0) / TRAIT.step) + 1) * TRAIT.step;
const trPut = (pd, id, b, l) => { const j = jobOf(pd); if (!j) return; const A = pd.tr || (pd.tr = {}); (A[j] || (A[j] = {}))[id] = [b, l]; };
/** 쓰는 방식(맨 위 스위치) 0 사냥용 · 1 보스용 · 2 자주 쓰기 → 그 스킬의 갈래. 사냥용이라도 「든든하게」인 필살기는 자주 쓰기로 */
export const trStyleB = (j, id, s) => s === 0 && (trList(j, id)[0] || {}).base === 'guard' ? 2 : s;
/** 다섯 스킬이 모두 한 방식이면 그 번호, 스킬마다 다르면 -1 (아직 안 고른 스킬은 셈에서 뺌) */
export function trStyle(pd) { const j = jobOf(pd), o = trOf(pd); for (const s of [0, 1, 2]) if (TR_IDS.every(id => !o[id] || o[id][0] === trStyleB(j, id, s))) return s; return -1; }
/** 이 스킬의 [갈래, 단계] — 아직 안 골랐으면 지금 방식대로 0단계 */
export function trAt(pd, id) { return trOf(pd)[id] || [trStyleB(jobOf(pd), id, Math.max(0, trStyle(pd))), 0]; }
/** 다섯 스킬을 한 방식으로 (단계는 그대로) */
export function trStyleSet(pd, s) { const j = jobOf(pd); if (!j) return; for (const id of TR_IDS) trPut(pd, id, trStyleB(j, id, s), trAt(pd, id)[1]); }
/** 이 스킬만 갈래 바꾸기 (단계는 그대로) */
export function trPick(pd, id, b) { if (!trList(jobOf(pd), id)[b]) return false; trPut(pd, id, b, trAt(pd, id)[1]); return true; }
/** 단계 올리기·내리기 (n 번, 남은 점수·0~10단계까지) → 바뀐 단계 수. 갈래를 안 골랐어도 됨 */
export function trUp(pd, id, n) { if (!trList(jobOf(pd), id).length) return 0; const [b, l] = trAt(pd, id), k = (n < 0 ? Math.max(n, -l) : Math.min(n, trLeft(pd), TRAIT.max - l)) || 0; if (k) trPut(pd, id, b, l + k); return k; }
export function trReset(pd) { const j = jobOf(pd); if (j && pd.tr) delete pd.tr[j]; }
/** 남은 점수 알아서 찍기: 특별한 효과가 열리는 5단계부터 위에서 하나씩 채우고, 그다음 10단계 (시뮬레이션 12점: 골고루 +10% · 이렇게 +27%) */
export function trFill(pd) { for (const goal of TRAIT.sp) for (const id of TR_IDS) { const l = trAt(pd, id)[1]; if (l < goal) trUp(pd, id, goal - l); } }
/** 세이브 정리 (loadGame): 모르는 것·점수보다 많이 찍힌 것은 뒤에서부터 내림 */
export function trFix(/** @type {SaveData} */ pd) {
  const T = pd.tr; if (!T || typeof T !== 'object') { if (T) delete pd.tr; return; } const max = Math.min(TRAIT.top / TRAIT.step, Math.floor((pd.aw || 0) / TRAIT.step));
  for (const j in T) { if (!TR[j] || !T[j]) { delete T[j]; continue; } let left = max; for (const id of TR_IDS) { const o = T[j][id]; if (!Array.isArray(o)) { delete T[j][id]; continue; } const l = Math.max(0, Math.min(TRAIT.max, left, Math.floor(Number(o[1]) || 0))); T[j][id] = [[0, 1, 2].includes(o[0]) ? o[0] : 0, l]; left -= l; } }
}

// ---------- 싸울 때 쓰는 값 ----------
/** @typedef {{ l: number, b: number, col: string, name: string, r: number, n: number, d: number, m: number, c: number, t: number, cut: number, heal: number, amp: number, multi: number, sp: Record<string, string>, re?: number, drT?: number, drN?: number }} TrMods */
const TR0 = /** @type {TrMods} */ ({ l: 0, b: -1, col: '', name: '', r: 1, n: 1, d: 1, m: 1, c: 1, t: 1, cut: 0, heal: 0, amp: 0, multi: 1, sp: {} });
/** 갈래 i 를 l 단계까지 찍었을 때의 값 */
export function trCalc(j, id, i, l) {
  const X = trList(j, id)[i]; if (!X || !l) return TR0; const p = TR_BASE[X.base].per, k = v => 1 + (v || 0) * l, sp = {}; TRAIT.sp.forEach((need, q) => { if (l >= need) sp[X.sp[q]] = X.names[q]; });
  return { l, b: i, col: X.col, name: X.name, r: k(p.r), n: k(p.n), d: k(p.d), m: k(p.m), c: 1 - (p.c || 0) * l, t: k(p.t), cut: (p.cut || 0) * l, heal: (p.heal || 0) * l, amp: (p.amp || 0) * l, multi: p.multi ? trMulti(l) : 1, sp };
}
/** 지금 이 스킬에 붙는 강화 (PvP·광장·보리 스테이지·직업 없음 = 없음) */
export function trMods(pd, id) { if (G.pvp || G.plaza || !pd || !pd.tr) return TR0; const j = jobOf(pd), o = j && trOf(pd, j)[id]; return !o || !o[1] || boriNow() ? TR0 : trCalc(j, id, o[0], o[1]); }
/** 스킬 MP·쿨타임 (강화 반영) — 버튼·자동사냥·시전이 모두 이걸 씀 */
export const skMp = (pd, id) => Math.ceil((id === 'job' ? JOB_SK[jobOf(pd)].mp : SKILLS[id].mp) * trMods(pd, id).c);
export const skCd = (pd, id, lv) => id === 'job' ? JOB_SK[jobOf(pd)].cd * trMods(pd, id).c : SKILLS[id].cd(lv) * ((G.st && G.st.cdMul) || 1) * trMods(pd, id).c;
