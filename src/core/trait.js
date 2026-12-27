// ===================== 스킬 강화 (12/26) =====================
// 사용자 「50레벨 이후로 스킬 다 똑같지?」 → 「각성 한 1000까지 스킬 강화할 수 있게」 → (같은 날 두 번 갈아엎음) 「다른 방향으로 · 업그레이드하는 맛이 많이 나야지 그래야 레벨업을 계속하지」
// 지금 규칙 (고르는 것 없음 — 갈래 고르기·점수 20단계마다 1점은 없앴으니 다시 넣지 말 것):
//  · 각성 1단계 = 강화 1번. 직업 스킬 5개(버튼 4개 + 전용 스킬), 스킬마다 Lv.200 까지 → ★1,000 이면 전부 끝.
//  · 레벨 1마다 피해 +1% (피해가 없는 버프 스킬은 쓰는 동안 공격력 +0.1%).
//  · 정한 레벨(TRAIT.step)마다 「변신」 9번: 커지고·세지고·빨라지고·특별한 효과가 붙음. 전부 쌓임(앞의 것도 그대로).
// 여기는 표·계산만, 싸울 때 동작은 play/trait.js, 화면은 features/trait.js, 화면 속 연습장은 play/trdemo.js.
// PvP(능력 차이를 눌러 놓은 곳)·광장·보리를 직접 움직이는 스테이지에선 안 붙음. 서버 변경 없음 — 강화 횟수는 각성에서 셈. 세이브 pd.skl { 직업: { 스킬: 레벨 } } (예전 pd.tr 은 안 씀, 지우지도 않음)

import { SKILLS } from './data.js';
import { G } from './state.js';
import { boriNow } from './chapter.js';
import { JOB_SK, jobOf, skCdBase } from './job.js';
import { tt } from '../sys/i18n.js';

export const TRAIT = { top: 1000, max: 200, dmg: 0.01, amp: 0.001, grow: 0.02, step: [3, 10, 20, 35, 55, 80, 110, 150, 200] };
/** 강화할 수 있는 스킬 (job = 직업 전용 스킬) */
export const TR_IDS = ['smash', 'nag', 'flash', 'menhera', 'job'];

const trP = v => Math.round(v * 1000) / 10;
/** 앞의 세 변신이 한 번에 주는 것. r 범위 · n 개수 · d 피해 · m 보스 말고 몬스터에게 주는 피해 · c 쿨타임·MP · t 지속 시간 · cut 받는 피해 · heal HP · amp 쓰는 동안 공격 · multi 한 번에 낚는 수
 *  @type {Record<string, { v: Record<string, number>, txt: () => string }>} */
export const TR_BASE = {
  wide: { v: { r: 0.3, m: 0.1 }, txt: () => tt('core/trait.2', { v1: trP(0.3), v2: trP(0.1) }) },
  many: { v: { n: 0.25, m: 0.1 }, txt: () => tt('core/trait.4', { v1: trP(0.25), v2: trP(0.1) }) },
  multi: { v: { multi: 2, m: 0.1 }, txt: () => tt('core/trait.5', { v1: 3, v2: trP(0.1) }) },
  hard: { v: { d: 0.1 }, txt: () => tt('core/trait.7', { v1: trP(0.1) }) },
  amp: { v: { amp: 0.08 }, txt: () => tt('core/trait.8', { v1: trP(0.08) }) },
  fast: { v: { c: 0.1 }, txt: () => tt('core/trait.10', { v1: trP(0.1) }) },
  long: { v: { t: 0.35 }, txt: () => tt('core/trait.12', { v1: trP(0.35) }) },
  guard: { v: { cut: 0.15, heal: 0.06 }, txt: () => tt('core/trait.14', { v1: trP(0.06), v2: trP(0.15) }) }
};
/** 특별 효과의 숫자 (균형은 여기서만) */
export const TR_SP = { echo: 0.2, echoT: 0.7, refund: 0.1, cdall: 0.7, boost: 0.06, boostT: 5, haste: 0.12, hasteT: 4, calm: 0.15, calmT: 4, healHp: 0.1, healMp: 0.1, critd: 0.15, weak: 0.05, weakT: 5, burn: 0.15, burnT: 4, exec: 0.15, execBoss: 0.3, execUp: 0.15, boom: 0.4, boomR: 38, drain: 0.01, drainMax: 5, boss: 0.1 };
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
/** 직업 → 스킬 → 셋씩 묶은 변신 이름·효과 [바탕, 효과 1, 효과 2, '바탕 이름|효과 1 이름|효과 2 이름'] — 글은 그 스킬 물건에서 나온 농담으로.
 *  변신 차례는 가로로: 1~3번째 = 세 줄의 바탕, 4~6번째 = 세 줄의 효과 1, 7~9번째 = 세 줄의 효과 2 (trSteps) */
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
/** 변신 9개 차례대로 { i, need 레벨, name, txt 효과 글, base 또는 sp }
 *  @returns {{ i: number, need: number, name: string, txt: string, base: string, sp: string }[]} */
export function trSteps(j, id) {
  const L = TR[j] && TR[j][id]; if (!L) return [];
  return TRAIT.step.map((need, i) => { const R = L[i % 3], q = Math.floor(i / 3), key = String(R[q]); return { i, need, name: String(R[3]).split('|')[q], txt: q ? TR_SPTXT[key]() : TR_BASE[key].txt(), base: q ? '' : key, sp: q ? key : '' }; });
}
/** 이 스킬은 피해 대신 「쓰는 동안 공격력」이 오름 (야근 모드·떼창) */
export const trIsBuff = (j, id) => { const L = TR[j] && TR[j][id]; return !!L && L.some(r => r[0] === 'amp'); };

// ---------- 강화 횟수 ----------
export const trPts = pd => pd && jobOf(pd) ? Math.min(TRAIT.top, Math.floor(pd.aw || 0)) : 0;
/** 이 직업의 스킬 레벨 { 스킬: 레벨 } */
export const trOf = (pd, j) => ((pd && pd.skl) || {})[j || jobOf(pd)] || {};
export const trLv = (pd, id) => trOf(pd)[id] || 0;
export const trUsed = (pd, j) => { const o = trOf(pd, j); return TR_IDS.reduce((a, id) => a + (o[id] || 0), 0); };
export const trLeft = pd => Math.max(0, trPts(pd) - trUsed(pd));
/** 지금까지 한 변신 수 (0~9) */
export const trStage = l => TRAIT.step.filter(n => l >= n).length;
/** 다음 변신 레벨 (다 했으면 0) */
export const trNeed = l => TRAIT.step.find(n => l < n) || 0;
/** 겉모습 급 0~5: 버튼 테·숫자 색·시전 빛 (변신 1·3·5·7·9번째에 오름) */
export const trTier = s => Math.ceil(s / 2);
export const TR_COL = ['#a08a96', '#2fa562', '#3a7fe0', '#9450dd', '#e39a10', '#ff4f93'];
/** 강화 n 번 (남은 횟수·Lv.200 까지) → 오른 레벨 */
export function trUp(pd, id, n) { const j = jobOf(pd); if (!j || !TR_IDS.includes(id)) return 0; const l = trLv(pd, id), k = Math.max(0, Math.min(Math.floor(n), trLeft(pd), TRAIT.max - l)); if (k) { const A = pd.skl || (pd.skl = {}); (A[j] || (A[j] = {}))[id] = l + k; } return k; }
export function trReset(pd) { const j = jobOf(pd); if (j && pd.skl) delete pd.skl[j]; }
/** 다음 변신이 가장 가까운 스킬 { id, left 남은 강화 수, step } (다 끝났거나 직업이 없으면 null) */
export function trClosest(pd) {
  const j = jobOf(pd); if (!j) return null; let b = null;
  for (const id of TR_IDS) { if (id !== 'job' && !(pd.skills || {})[id]) continue; const l = trLv(pd, id), n = trNeed(l); if (n && (!b || n - l < b.left)) b = { id, left: n - l, step: trSteps(j, id)[trStage(l)] }; }
  return b;
}
/** 세이브 정리 (loadGame): 모르는 것·각성보다 많이 오른 것은 뒤에서부터 내림 */
export function trFix(/** @type {SaveData} */ pd) {
  const T = pd.skl; if (!T || typeof T !== 'object') { if (T) delete pd.skl; return; } const max = Math.min(TRAIT.top, Math.floor(pd.aw || 0));
  for (const j in T) { if (!TR[j] || !T[j] || typeof T[j] !== 'object') { delete T[j]; continue; } let left = max; for (const id in T[j]) if (!TR_IDS.includes(id)) delete T[j][id]; for (const id of TR_IDS) { if (T[j][id] == null) continue; const l = Math.max(0, Math.min(TRAIT.max, left, Math.floor(Number(T[j][id]) || 0))); T[j][id] = l; left -= l; } }
}

// ---------- 싸울 때 쓰는 값 ----------
/** l 레벨 · s 변신 수 · tier 겉모습 급 · col 빛 색 · name 지금 모습 이름 · 나머지는 TR_BASE 설명
 *  @typedef {{ l: number, s: number, tier: number, col: string, name: string, r: number, n: number, d: number, m: number, c: number, t: number, cut: number, heal: number, amp: number, multi: number, sp: Record<string, string>, re?: number, drT?: number, drN?: number }} TrMods */
const TR0 = /** @type {TrMods} */ ({ l: 0, s: 0, tier: 0, col: '', name: '', r: 1, n: 1, d: 1, m: 1, c: 1, t: 1, cut: 0, heal: 0, amp: 0, multi: 1, sp: {} });
const TR_MEMO = /** @type {Record<string, TrMods>} */ ({});
/** 이 스킬이 l 레벨일 때의 값 (매 프레임 부르니 기억해 둠) */
export function trCalc(j, id, l) {
  const S = l > 0 ? trSteps(j, id) : []; if (!S.length) return TR0; const key = j + id + l; if (TR_MEMO[key]) return TR_MEMO[key];
  const s = trStage(l), buff = trIsBuff(j, id), T = /** @type {TrMods} */ ({ ...TR0, l, s, tier: trTier(s), col: TR_COL[trTier(s)], name: s ? S[s - 1].name : '', d: buff ? 1 : 1 + TRAIT.dmg * l, amp: buff ? TRAIT.amp * l : 0, r: 1 + TRAIT.grow * s, sp: {} });
  for (const X of S.slice(0, s)) { if (X.sp) { T.sp[X.sp] = X.name; continue; } const v = TR_BASE[X.base].v; T.r *= 1 + (v.r || 0); T.n *= 1 + (v.n || 0); T.d *= 1 + (v.d || 0); T.m *= 1 + (v.m || 0); T.c *= 1 - (v.c || 0); T.t *= 1 + (v.t || 0); T.cut += v.cut || 0; T.heal += v.heal || 0; T.amp += v.amp || 0; T.multi += v.multi || 0; }
  return TR_MEMO[key] = T;
}
/** 지금 이 스킬에 붙는 강화 (PvP·광장·보리 스테이지·직업 없음 = 없음) */
export function trMods(pd, id) { if (G.pvp || G.plaza || !pd || !pd.skl) return TR0; const j = jobOf(pd), l = j && trOf(pd, j)[id]; return !l || boriNow() ? TR0 : trCalc(j, id, l); }
/** 스킬 MP·쿨타임 (강화 반영) — 버튼·자동사냥·시전이 모두 이걸 씀 */
export const skMp = (pd, id) => Math.round((id === 'job' ? JOB_SK[jobOf(pd)].mp : SKILLS[id].mp) * trMods(pd, id).c);
export const skCd = (pd, id, lv) => id === 'job' ? JOB_SK[jobOf(pd)].cd * trMods(pd, id).c : skCdBase(pd, id, lv) * ((G.st && G.st.cdMul) || 1) * trMods(pd, id).c;
