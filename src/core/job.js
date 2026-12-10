// ===================== 전직 규칙 (직업 표·능력치 적용·전직하기) — 화면은 features/job.js =====================

import { emit } from './events.js';
import { RULES } from './rules.js';
import { ITEMS, SLOTS, defOf } from './data.js';
import { G } from './state.js';
import { addItem, ownsDef } from './items.js';
import { tt } from '../sys/i18n.js';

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
/** 직업별 3갈래 패시브 특성 트리 (전직 후 무료 전환 가능, pd.jobTal[job] = 'a'|'b'|'c') */
export const JOB_TALENTS = {
  dev: [
    { id: 'a', icon: 'laptop', name: tt('core/job.50'), desc: tt('core/job.65') },
    { id: 'b', icon: 'bolt',   name: tt('core/job.51'), desc: tt('core/job.66') },
    { id: 'c', icon: 'alarm',  name: tt('core/job.52'), desc: tt('core/job.67') }
  ],
  career: [
    { id: 'a', icon: 'idcard', name: tt('core/job.53'), desc: tt('core/job.68') },
    { id: 'b', icon: 'gcoin',  name: tt('core/job.54'), desc: tt('core/job.69') },
    { id: 'c', icon: 'swords', name: tt('core/job.55'), desc: tt('core/job.70') }
  ],
  cheer: [
    { id: 'a', icon: 'paw',    name: tt('core/job.56'), desc: tt('core/job.71') },
    { id: 'b', icon: 'sound',  name: tt('core/job.57'), desc: tt('core/job.72') },
    { id: 'c', icon: 'bat',    name: tt('core/job.58'), desc: tt('core/job.73') }
  ],
  bride: [
    { id: 'a', icon: 'house',   name: tt('core/job.59'), desc: tt('core/job.74') },
    { id: 'b', icon: 'bouquet', name: tt('core/job.60'), desc: tt('core/job.75') },
    { id: 'c', icon: 'heart',   name: tt('core/job.61'), desc: tt('core/job.76') }
  ],
  fish: [
    { id: 'a', icon: 'rod',   name: tt('core/job.62'), desc: tt('core/job.77') },
    { id: 'b', icon: 'lure',  name: tt('core/job.63'), desc: tt('core/job.78') },
    { id: 'c', icon: 'net',   name: tt('core/job.64'), desc: tt('core/job.79') }
  ]
};

/** 직업별 기본 4스킬 전면 리워크 (전직 시 S1·S2·S3·ULT 가 직업 고유 스킬로 변모) */
export const JOB_SKILL_KIT = {
  dev: {
    smash:   { name: tt('core/job.80'), short: tt('core/job.100'), icon: 'laptop', desc: tt('core/job.120') },
    nag:     { name: tt('core/job.81'), short: tt('core/job.101'), icon: 'bubble', desc: tt('core/job.121') },
    flash:   { name: tt('core/job.82'), short: tt('core/job.102'), icon: 'bolt',   desc: tt('core/job.122') },
    menhera: { name: tt('core/job.83'), short: tt('core/job.103'), icon: 'bheartDark', desc: tt('core/job.123') }
  },
  career: {
    smash:   { name: tt('core/job.84'), short: tt('core/job.104'), icon: 'idcard', desc: tt('core/job.124') },
    nag:     { name: tt('core/job.85'), short: tt('core/job.105'), icon: 'i_env',  desc: tt('core/job.125') },
    flash:   { name: tt('core/job.86'), short: tt('core/job.106'), icon: 'gcoin',  desc: tt('core/job.126') },
    menhera: { name: tt('core/job.87'), short: tt('core/job.107'), icon: 'alarm',  desc: tt('core/job.127') }
  },
  cheer: {
    smash:   { name: tt('core/job.88'), short: tt('core/job.108'), icon: 'bat',        desc: tt('core/job.128') },
    nag:     { name: tt('core/job.89'), short: tt('core/job.109'), icon: 'sound',      desc: tt('core/job.129') },
    flash:   { name: tt('core/job.90'), short: tt('core/job.110'), icon: 'cheerstick', desc: tt('core/job.130') },
    menhera: { name: tt('core/job.91'), short: tt('core/job.111'), icon: 'lightstick', desc: tt('core/job.131') }
  },
  bride: {
    smash:   { name: tt('core/job.92'), short: tt('core/job.112'), icon: 'bouquet', desc: tt('core/job.132') },
    nag:     { name: tt('core/job.93'), short: tt('core/job.113'), icon: 'i_env',   desc: tt('core/job.133') },
    flash:   { name: tt('core/job.94'), short: tt('core/job.114'), icon: 'heart',   desc: tt('core/job.134') },
    menhera: { name: tt('core/job.95'), short: tt('core/job.115'), icon: 'bheart',  desc: tt('core/job.135') }
  },
  fish: {
    smash:   { name: tt('core/job.96'), short: tt('core/job.116'), icon: 'rod',  desc: tt('core/job.136') },
    nag:     { name: tt('core/job.97'), short: tt('core/job.117'), icon: 'lure', desc: tt('core/job.137') },
    flash:   { name: tt('core/job.98'), short: tt('core/job.118'), icon: 'net',  desc: tt('core/job.138') },
    menhera: { name: tt('core/job.99'), short: tt('core/job.119'), icon: 'trophy', desc: tt('core/job.139') }
  }
};

/** 직업별 희수 × 보리 합동기 「보리 주세요!!」 추가 시너지 설명 */
export const JOB_BORI_SYN = {
  dev:    tt('core/job.140'),
  career: tt('core/job.141'),
  cheer:  tt('core/job.142'),
  bride:  tt('core/job.143'),
  fish:   tt('core/job.144')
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
/** 새신부로 처음 전직하면 받는 웨딩 세트 */
export const JOB_GIFT = { bride: ['bouquet', 'wdress', 'veil'] };
export const jobOf = pd => (pd && pd.lv >= JOB_LV && JOBS[pd.job]) ? pd.job : null;
/** 선택한 특성 id ('a'|'b'|'c'|null) */
export function jobTalOf(pd, j) {
  const id = j || jobOf(pd); if (!id || !JOB_TALENTS[id]) return null;
  const t = pd && pd.jobTal && pd.jobTal[id];
  return JOB_TALENTS[id].some(x => x.id === t) ? t : null;
}
/** 특성 선택 (무료 전환) */
export function jobTalSet(pd, id, tal) {
  if (!pd || !JOB_TALENTS[id] || !JOB_TALENTS[id].some(x => x.id === tal)) return false;
  pd.jobTal = pd.jobTal || {};
  if (pd.jobTal[id] === tal) return false;
  pd.jobTal[id] = tal;
  return true;
}
/** 현재 직업의 기본 4스킬 리워크 정보 (없으면 null) */
export function jobSkillInfo(pd, skId) {
  const j = jobOf(pd);
  return (j && JOB_SKILL_KIT[j] && JOB_SKILL_KIT[j][skId]) || null;
}
/** 착용 중인 대표 장비 개수 (희수 5부위) */
export function jobSigN(pd, id) { const sig = JOBS[id].sig; let n = 0; for (const sl of SLOTS) if (sig.includes(defOf(pd.eq[sl]))) n++; return n; }
/** 장비 레벨 재료: 개발자는 맥북프로에 신화 무기도 먹일 수 있음 */
export function jobFeedOk(pd, cur, it) { return jobOf(pd) === 'dev' && defOf(cur) === 'starstick' && it.slot === 'weapon' && it.rar === 4; }
/** calcStats 끝에서 호출 */
export function jobApply(pd, st) {
  const j = jobOf(pd); st.job = j; if (!j) return;
  const tal = jobTalOf(pd, j); st.jobTal = tal;
  const eqd = sl => defOf(pd.eq[sl]), n = Math.min(5, jobSigN(pd, j));
  if (j === 'dev') {
    st.skillMul += 0.15; if (eqd('weapon') === 'starstick') st.atk *= 1.2;
    if (tal === 'c') { st.cdMul = Math.max(0.55, (st.cdMul || 1) * 0.85); st.skillMul += 0.15; }
  }
  else if (j === 'career') {
    st.goldMul *= 1.2; if (eqd('weapon') === 'goldpan') { st.rateMul = 1.2; st.pierce = 3; } if (['limitbag', 'clutch'].includes(eqd('bag'))) st.crit += 0.05;
    if (tal === 'a') st.rateMul = (st.rateMul || 1) * 1.25;
    else if (tal === 'b') st.goldMul *= 1.25;
    else if (tal === 'c') { st.crit += 0.1; st.critMul += 0.35; }
  }
  else if (j === 'cheer') {
    st.boriMul += 0.2; st.buddyMul = 1.3; st.atk *= 1 + 0.04 * n;
    if (tal === 'a') st.boriMul += 0.4;
    else if (tal === 'b') st.buddyMul *= 1.5;
    else if (tal === 'c') { st.atk *= 1.15; st.skillMul += 0.2; }
  }
  else if (j === 'bride') {
    const m = 1 + 0.07 * n; st.hp *= 1.15 * m; st.def *= 1.1 * m; if (n >= 3) { st.regen = 0.03; st.boriMul += 0.1; }
    if (tal === 'c') { st.hp *= 1.2; st.boriMul += 0.25; st.regen = Math.max(0.03, (st.regen || 0) * 2); }
  }
  else if (j === 'fish') {
    st.bossMul += 0.15; st.atk *= 1 + 0.04 * n; st.dropMul = 1 + 0.06 * n;
    if (tal === 'a') st.bossMul += 0.25;
    else if (tal === 'c') { st.dropMul += 0.25; st.goldMul *= 1.2; }
  }
  st.atk = Math.round(st.atk); st.def = Math.round(st.def); st.hp = Math.round(st.hp);
}
/** 새신부 회복 (5초마다 최대 HP 3%, 치유 특성 시 6%) */
export function jobTick(dt) {
  const P = G.P, st = G.st; if (!P || !st || !st.regen || P.hp <= 0 || P.hp >= st.hp) { if (P) P.regT = 0; return; }
  P.regT = (P.regT || 0) + dt; if (P.regT < 5) return; P.regT = 0;
  const h = Math.max(1, Math.round(st.hp * st.regen)); P.hp = Math.min(st.hp, P.hp + h); emit('text', P.x, P.y - 30, '+' + h, 'heal');
}
export function jobCanPay(pd) { if (JOB_BETA.free) return true; return (pd.stones || 0) >= JOB_COST.stones && (pd.gold || 0) >= JOB_COST.gold; }
/** 전직 (첫 번째는 무료) */
export function jobSet(pd, id) {
  if (!JOBS[id] || pd.lv < JOB_LV || pd.job === id) return false;
  if (pd.job) { if (!jobCanPay(pd)) return false; if (!JOB_BETA.free) { pd.stones -= JOB_COST.stones; pd.gold -= JOB_COST.gold; } pd.jobN = (pd.jobN || 0) + 1; }
  pd.job = id; pd.jobGift = pd.jobGift || {};
  const gift = JOB_GIFT[id]; let got = [];
  if (gift && !pd.jobGift[id]) { pd.jobGift[id] = 1; for (const it of gift) { if (!ownsDef(pd, it)) { const k = addItem(pd, it); got.push(k); const sl = ITEMS[it].slot; const cur = ITEMS[pd.eq[sl]]; if (!cur || (cur.rar || 0) <= ITEMS[it].rar) pd.eq[sl] = k; } } }
  return got;
}
