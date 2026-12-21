// ===================== 전직 규칙 (직업 표·능력치 적용·전직하기) — 화면은 features/job.js =====================

import { emit } from './events.js';
import { RULES } from './rules.js';
import { ITEMS, SLOTS, defOf } from './data.js';
import { G } from './state.js';
import { addItem, ownsDef } from './items.js';
import { ENH_FX } from './enhance.js';
import { tt } from '../sys/i18n.js';

/** 직업 균형 (12/21 사용자 「직업 전부 메리트 사는 거 맞아?」 — 시뮬레이션: 커리어우먼·새신부가 직업 없을 때와 비슷하거나 더 약했음)
 *  careerCd 커리어우먼 스킬 쿨타임 배수 · otCd 야근 모드 동안 스킬 쿨타임 도는 속도 · brideAtk 새신부 공격 배수 · brideCut 새신부가 받는 보스 퍼센트·필살기 피해 배수 · bouquet 부케 피해 배수 · chantAtk 떼창 희수 공격 */
export const JOB_BAL = { careerCd: 0.85, otCd: 2, brideAtk: 1.15, brideMp: 0.08, brideCut: 0.75, bouquet: 4.5, chantAtk: 0.2 };
export const JOB_LV = 50, JOB_COST = { stones: 2000, gold: 10000000 };
/** 베타 기간에는 직업 바꾸기 무료(11/25 사용자 요청). 정식 때 free: false → JOB_COST */
export const JOB_BETA = { free: true };
/** @type {Record<string, {name: string, full: string, color: string, icon: string, flavor: string, always: string, sigTxt: string, sig: string[]}>} */
export const JOBS = {
  dev: { name: tt('core/job.1'), full: tt('core/job.2'), color: '#3a6ac0', icon: 'laptop', flavor: tt('core/job.3'),
    always: tt('core/job.4'), sigTxt: tt('core/job.5'), sig: RULES.enh.jobSig.dev },
  career: { name: tt('core/job.6'), full: tt('core/job.7'), color: '#c0306a', icon: 'idcard', flavor: tt('core/job.8'),
    always: tt('core/job.9'), sigTxt: tt('core/job.10'), sig: RULES.enh.jobSig.career },
  cheer: { name: tt('core/job.11'), full: tt('core/job.12'), color: '#e8414f', icon: 'bat', flavor: tt('core/job.13'),
    always: tt('core/job.14'), sigTxt: tt('core/job.15'), sig: RULES.enh.jobSig.cheer },
  bride: { name: tt('core/job.16'), full: tt('core/job.17'), color: '#d88ab0', icon: 'bouquet', flavor: tt('core/job.18'),
    always: tt('core/job.19'), sigTxt: tt('core/job.20'), sig: RULES.enh.jobSig.bride },
  fish: { name: tt('core/job.21'), full: tt('core/job.22'), color: '#2f8a8a', icon: 'net', flavor: tt('core/job.23'),
    always: tt('core/job.24'), sigTxt: tt('core/job.25'), sig: RULES.enh.jobSig.fish }
};
/** 직업 전용 스킬(버튼 #bJob)·전용 시스템 (11/29 사용자: 「직업이 템세트 정도 수준」 → 싸우는 방식이 달라지게). 동작은 play/jobskill.js */
export const JOB_SK = {
  dev: { mp: 30, cd: 18, short: tt('core/job.26'), sk: tt('core/job.27'), skTxt: tt('core/job.28'), sys: tt('core/job.29'), sysTxt: tt('core/job.30') },
  career: { mp: 25, cd: 24, short: tt('core/job.31'), sk: tt('core/job.32'), skTxt: tt('core/job.33'), sys: tt('core/job.34'), sysTxt: tt('core/job.35') },
  cheer: { mp: 30, cd: 22, short: tt('core/job.36'), sk: tt('core/job.36'), skTxt: tt('core/job.37'), sys: tt('core/job.38'), sysTxt: tt('core/job.39') },
  bride: { mp: 30, cd: 20, short: tt('core/job.40'), sk: tt('core/job.41'), skTxt: tt('core/job.42'), sys: tt('core/job.43'), sysTxt: tt('core/job.44') },
  fish: { mp: 20, cd: 12, short: tt('core/job.45'), sk: tt('core/job.45'), skTxt: tt('core/job.46'), sys: tt('core/job.47'), sysTxt: tt('core/job.48') }
};
/** 직업 장비 보정 (11/25): 내 직업의 대표 장비는 기본 능력치가 그 부위 초월 장비 수준으로 올라감
 * (대표 장비가 신화·전설이라 끼면 오히려 약해지던 문제). 능력치마다 max(원래 값, 그 부위 초월 장비 값). 무기 모양(사거리·속도)은 그대로 */
const JOB_STATS = ['atk', 'def', 'hp', 'mp', 'crit', 'spd'];
const JOB_TOP = (() => { const t = {}; for (const id of Object.keys(ITEMS)) { const it = ITEMS[id]; if (it.rar !== 5 || it.bori || it.bossOnly || it.job) continue; const o = t[it.slot] = t[it.slot] || {}; for (const k of JOB_STATS) if (it[k]) o[k] = Math.max(o[k] || 0, it[k]); } return t; })();
const JOB_SIG_CACHE = {};
/** 지금 직업의 대표 장비면 보정된 정의, 아니면 null */
export function jobSigDef(pd, key) {
  const j = jobOf(pd); if (!j || !key) return null; const id = defOf(key); if (!JOBS[j].sig.includes(id)) return null;
  const ck = j + '|' + id; if (JOB_SIG_CACHE[ck]) return JOB_SIG_CACHE[ck];
  const it = ITEMS[id], top = JOB_TOP[it.slot] || {}, d = Object.assign({}, it); for (const k of JOB_STATS) if (top[k]) d[k] = Math.max(it[k] || 0, top[k]);
  return (JOB_SIG_CACHE[ck] = d);
}
/** 직업 칸 (12/17 사용자 「커리어우먼은 사원증을 껴야 하는데 끼면 더 높은 걸 못 껴 — 이상함」 → 직업 전용 칸):
 *  직업마다 상징 하나가 장비 7부위와 따로 있는 칸에 들어가 있고, 예전 「대표 장비를 껴야」 붙던 효과를 장비와 상관없이 다 줌.
 *  (예전: 커리어우먼 사원증 무기·핸드백 / 응원단장·낚시왕 2·3장 장비 개수 / 새신부 웨딩 장비 개수) */
export const JOB_BADGE = {
  dev: { name: tt('core/job.49') }, career: { name: tt('core/job.50') }, cheer: { name: tt('core/job.51') }, bride: { name: tt('core/job.52') }, fish: { name: tt('core/job.53') }
};
/** 커리어우먼 「명함 투척」 (12/21 사용자 「장거리 껴서 관통하는 게 매력이었는데 검 끼면 멀리 나가지도 않음 — 직업이 무기에 따라 모순 없게」):
 *  어떤 무기를 끼든 기본 공격이 명함 던지기 — 무기의 공격력·배수·공격 속도는 그대로, 사거리 CARD_REACH 이상·3마리 관통(st.pierce).
 *  직업 효과는 무기 종류와 상관없이 늘 같게 (장비 = 능력치, 직업 = 싸우는 방식) */
export const CARD_REACH = 120;
export function cardWeapon(w) { return w ? Object.assign({}, w, { style: 'throw', reach: Math.max(w.reach || 0, CARD_REACH), arc: 0 }) : w; }
/** 장비 하나의 대략 세기 (직업 선물을 낄지 정할 때 — 지금 낀 게 더 세면 안 바꿈) */
function gearScore(pd, k) {
  const it = k && (jobSigDef(pd, k) || ITEMS[k]); if (!it) return -1;
  const v = o => (o.atk || 0) + (o.def || 0) * 1.2 + (o.hp || 0) * 0.12 + (o.crit || 0) * 400;
  return v(it) + v(ENH_FX[it.slot] || {}) * ((pd.enh || {})[k] || 0);
}
/** 새신부로 처음 전직하면 받는 웨딩 세트 */
export const JOB_GIFT = { bride: ['bouquet', 'wdress', 'veil'] };
export const jobOf = pd => (pd && pd.lv >= JOB_LV && JOBS[pd.job]) ? pd.job : null;
/** 착용 중인 대표 장비 개수 (희수 5부위) */
export function jobSigN(pd, id) { const sig = JOBS[id].sig; let n = 0; for (const sl of SLOTS) if (sig.includes(defOf(pd.eq[sl]))) n++; return n; }
/** 장비 레벨 재료: 개발자는 맥북프로에 신화 무기도 먹일 수 있음 */
export function jobFeedOk(pd, cur, it) { return jobOf(pd) === 'dev' && defOf(cur) === 'starstick' && it.slot === 'weapon' && it.rar === 4; }
/** calcStats 끝에서 호출 */
export function jobApply(pd, st) {
  const j = jobOf(pd); st.job = j; if (!j) return;
  const n = j === 'bride' ? 3 : 5; // 직업 칸 = 대표 장비를 다 낀 것과 같은 효과
  if (j === 'dev') { st.skillMul += 0.15; st.atk *= 1.2; } // 12/15 사용자: 맥북뿐 아니라 무기 전부(불멸 무기 껴도) 공격 ×1.2
  else if (j === 'career') { st.goldMul *= 1.2; st.rateMul = 1.2; st.pierce = 3; st.crit += 0.05; st.cdMul = (st.cdMul || 1) * JOB_BAL.careerCd; st.weapon = cardWeapon(st.weapon); } // 어떤 무기든 명함 투척 · 스킬 쿨타임 -20%
  else if (j === 'cheer') { st.boriMul += 0.2; st.buddyMul = 1.3; st.atk *= 1 + 0.04 * n; }
  else if (j === 'bride') { const m = 1 + 0.07 * n; st.hp *= 1.15 * m; st.def *= 1.1 * m; st.atk *= JOB_BAL.brideAtk; st.bossCut = JOB_BAL.brideCut; if (n >= 3) { st.regen = 0.03; st.boriMul += 0.1; } }
  else if (j === 'fish') { st.bossMul += 0.15; st.atk *= 1 + 0.04 * n; st.dropMul = 1 + 0.06 * n; }
  st.atk = Math.round(st.atk); st.def = Math.round(st.def); st.hp = Math.round(st.hp);
}
/** 새신부 회복 (5초마다 최대 HP 3%) */
export function jobTick(dt) {
  const P = G.P, st = G.st; if (!P || !st || !st.regen || P.hp <= 0 || (P.hp >= st.hp && P.mp >= st.mp)) { if (P) P.regT = 0; return; }
  P.regT = (P.regT || 0) + dt; if (P.regT < 5) return; P.regT = 0;
  if (P.hp < st.hp) { const h = Math.max(1, Math.round(st.hp * st.regen)); P.hp = Math.min(st.hp, P.hp + h); emit('text', P.x, P.y - 30, '+' + h, 'heal'); }
  if (JOB_BAL.brideMp && P.mp < st.mp) P.mp = Math.min(st.mp, P.mp + st.mp * JOB_BAL.brideMp); // 12/21: MP 도 (HP 가 늘 높아서 음식을 덜 먹으니 스킬을 덜 쓰던 문제)
}
export function jobCanPay(pd) { if (JOB_BETA.free) return true; return (pd.stones || 0) >= JOB_COST.stones && (pd.gold || 0) >= JOB_COST.gold; }
/** 전직 (첫 번째는 무료) */
export function jobSet(pd, id) {
  if (!JOBS[id] || pd.lv < JOB_LV || pd.job === id) return false;
  if (pd.job) { if (!jobCanPay(pd)) return false; if (!JOB_BETA.free) { pd.stones -= JOB_COST.stones; pd.gold -= JOB_COST.gold; } pd.jobN = (pd.jobN || 0) + 1; }
  pd.job = id; pd.jobGift = pd.jobGift || {};
  const gift = JOB_GIFT[id]; let got = [];
  // 선물은 지금 낀 장비보다 셀 때만 착용 (12/21 — 예전엔 +25 신화 무기를 +0 부케로 바꿔 끼웠음)
  if (gift && !pd.jobGift[id]) { pd.jobGift[id] = 1; for (const it of gift) { if (!ownsDef(pd, it)) { const k = addItem(pd, it); got.push(k); const sl = ITEMS[it].slot; if (gearScore(pd, k) > gearScore(pd, pd.eq[sl])) pd.eq[sl] = k; } } }
  return got;
}
