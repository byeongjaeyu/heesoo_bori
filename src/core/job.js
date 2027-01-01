// ===================== 전직 규칙 (직업 표·능력치 적용·전직하기) — 화면은 features/job.js =====================

import { emit } from './events.js';
import { RULES } from './rules.js';
import { ITEMS, SKILLS, SLOTS, defOf } from './data.js';
import { G } from './state.js';
import { healK } from './duel.js';
import { boriNow, chClr } from './chapter.js';
import { BORI_FORM } from './bori.js';
import { addItem, ownsDef } from './items.js';
import { ENH_FX } from './enhance.js';
import { tt } from '../sys/i18n.js';

/** 직업 균형 (12/21 사용자 「직업 전부 메리트 사는 거 맞아?」 — 시뮬레이션: 커리어우먼·새신부가 직업 없을 때와 비슷하거나 더 약했음)
 *  careerCd 커리어우먼 스킬 쿨타임 배수 · otCd 야근 모드 동안 스킬 쿨타임 도는 속도 · brideAtk 새신부 공격 배수 · brideCut 새신부가 받는 보스 퍼센트·필살기 피해 배수 · bouquet 부케 피해 배수 · chantAtk 떼창 희수 공격
 *  mindAtk 멘헤라 공격 · mindBoss 보스에게 들어가는 기절 비율(다른 직업 0.35) · mindDmg 기절한 적 피해 · mindRes 보스가 기절할 때마다 쌓이는 내성 · mindResDown 1초마다 풀리는 내성 (계속 멈춰 두지는 못하게) */
export const JOB_BAL = { careerCd: 0.85, otCd: 2, brideAtk: 1.15, brideMp: 0.08, brideCut: 0.75, bouquet: 4.5, chantAtk: 0.2, mindAtk: 1.2, mindBoss: 0.75, mindDmg: 0.4, mindRes: 0.2, mindResDown: 0.09 };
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
    always: tt('core/job.24'), sigTxt: tt('core/job.25'), sig: RULES.enh.jobSig.fish },
  // 12/23 사용자 「멘헤라는 살짝 정신공격하는 느낌 · 기본 공격은 똑같이 · 파장을 이용한 스킬 · 몬스터, 보스 스턴에 최적화 · 스킬 컨셉이 중복되지 않게」
  mind: { name: tt('core/job.178'), full: tt('core/job.179'), color: '#8a4ad0', icon: 'heartwave', flavor: tt('core/job.180'),
    always: tt('core/job.181'), sigTxt: tt('core/job.182'), sig: RULES.enh.jobSig.mind }
};
/** 직업 전용 스킬(버튼 #bJob)·전용 시스템 (11/29 사용자: 「직업이 템세트 정도 수준」 → 싸우는 방식이 달라지게). 동작은 play/jobskill.js */
export const JOB_SK = {
  dev: { mp: 30, cd: 18, short: tt('core/job.26'), sk: tt('core/job.27'), skTxt: tt('core/job.28'), sys: tt('core/job.29'), sysTxt: tt('core/job.30') },
  career: { mp: 25, cd: 24, short: tt('core/job.31'), sk: tt('core/job.32'), skTxt: tt('core/job.33'), sys: tt('core/job.34'), sysTxt: tt('core/job.35') },
  cheer: { mp: 30, cd: 22, short: tt('core/job.36'), sk: tt('core/job.36'), skTxt: tt('core/job.37'), sys: tt('core/job.38'), sysTxt: tt('core/job.39') },
  bride: { mp: 30, cd: 20, short: tt('core/job.40'), sk: tt('core/job.41'), skTxt: tt('core/job.42'), sys: tt('core/job.43'), sysTxt: tt('core/job.44') },
  fish: { mp: 20, cd: 12, short: tt('core/job.45'), sk: tt('core/job.45'), skTxt: tt('core/job.46'), sys: tt('core/job.47'), sysTxt: tt('core/job.48') },
  mind: { mp: 25, cd: 20, short: tt('core/job.183'), sk: tt('core/job.184'), skTxt: tt('core/job.185'), sys: tt('core/job.186'), sysTxt: tt('core/job.187') }
};
// ---------- 직업별 스킬 (12/22 사용자 「직업별로 멘헤라 나눠줘 · 애초에 직업별 스킬이 좀 확실했으면」) ----------
// 전직하면 버튼 스킬 4개(스매싱·잔소리·집에 갈래·멘헤라)가 전부 그 직업 기술로 바뀜. MP·스킬 포인트는 공용 스킬(core/data.js SKILLS) 그대로, 쿨타임은 JOB_CD.
// 진화(그 장 1번 클리어)는 「더 세진 직업 스킬」(ex)로 이어짐 — 직업 스킬일 땐 pd.evoOff 와 상관없이 열리면 늘 켜짐. 광장에선 공용 기본형.
// 동작 play/jobform.js · 그림 draw/jobfx.js · 필살기 이름은 V2(src-v2/v2-ult.js)와 같은 이름을 씀.
/** 공용 스킬과 같은 배수 표 (l = 스킬 레벨, ev = 진화) */
export const SKP = {
  smash: (l, ev) => ev ? 2.6 + 0.5 * (l - 1) : 2.2 + 0.4 * (l - 1),
  nag: (l, ev) => (0.9 + 0.15 * (l - 1)) * (ev ? 1.2 : 1), nagN: l => 4 + l,
  flash: l => 1.5 + 0.3 * (l - 1), stun: l => 1.2 + 0.2 * l, zone: l => 0.8 * (1 + 0.1 * l),
  ult: (l, ev) => (10 + 5 * l) * (ev ? 1.3 : 1)
};
/** 직업 스킬 쿨타임 (초, 12/27 사용자 「모든 스킬 쿨타임이 너무 짧은 거 같다 · 전체 회신 강화하면 궁극기보다 좋다」): 공용 스킬(3.5·6·10·25)보다 길고 그만큼 한 방이 셈(JF).
 *  직업이 없을 때(Lv50 전)와 9장 보리 스테이지는 공용 값 그대로 */
export const JOB_CD = { smash: 5, nag: 10, flash: 14, menhera: [45, 40, 35, 30] };
/** 직업 스킬 숫자 (위 배수에 곱함). 12/27 쿨타임을 늘리면서 한 방을 25~55% 올림 — 보스에게 쉬지 않고 때리는 힘·사냥 속도는 전과 ±10% 안(실제 세이브 4개 × 직업 6개). 균형은 여기서만 고칠 것 — 설명 글도 이 숫자로 만들어짐 */
export const JF = {
  dev: { kb: 0.74, cap: 0.047, capN: [7, 10], log: 0.85, blue: 1.4, zone: 1.4, stun: 1.5, ult: 0.6, tick: 0.1, tickN: [5, 10] },
  career: { cup: 1.25, spill: 0.088, mail: 0.85, mailBoss: 0.38, hops: [3, 4], out: 1.3, zone: 1.3, back: 0.4, ult: 1.2, ult2: 0.48, exec: 0.3 }, // 12/23: 도장·명함 난사 → 커피·전체 회신
  cheer: { bat: 1.1, ball: 0.46, ballEv: 0.33, mega: 0.78, megaBoss: 0.98, wave: 0.53, zone: 1.25, ult: [[0.25, 0.25, 0.25, 0.45], [0.35, 0.35, 0.35, 0.55]] },
  bride: { ring: 1.7, ringSide: 0.63, heal: 0.055, inv: 0.7, invN: l => 4 + Math.ceil(l / 2), invT: [4, 5], bell: 1.3, zone: 1.3, zoneHeal: 0.013, ult: 1, ult2: 0.5, ultHeal: [0.4, 0.6], storm: 0.05 },
  fish: { slap: 0.84, bait: 1.08, baitBoss: 0.99, net: 1.35, zone: 1.35, ult: 1.15, ult2: 0.5, boss: 1.15 },
  // 멘헤라: beat 심쿵 두 번 · stun 심쿵 기절 · gaze 쳐다보기(모두 합쳐, 보스) · gazeN 몇 마리 · hold 붙잡는 시간 · hush 정적 처음·hushEnd 깨질 때 · hushT 머무는 시간 · link 전염 · solo 혼자일 때 · after 여운
  mind: { beat: [0.81, 0.61], stun: [1.1, 1.4], gaze: 0.78, gazeBoss: 0.98, gazeN: l => 2 + Math.ceil(l / 2), hold: [1.8, 2.3], hush: 0.68, hushEnd: 1.2, hushT: [2.6, 3.4], ult: 1, ult2: 0.44, ultStun: 3.2, link: 0.3, linkStun: 0.6, solo: 0.2, after: 1.3, afterBoss: 3.2, afterSide: 0.8 }
};
/** 직업 필살기 색 [밝은 색, 둘째 색] */
export const JF_COL = { dev: ['#36f5a7', '#5ad4ff'], career: ['#ffc23a', '#a99bff'], cheer: ['#ff4e42', '#ffd84a'], bride: ['#ff82b8', '#ffd966'], fish: ['#3dc4ff', '#ffe169'], mind: ['#c98bff', '#ff6fae'] };
const jfPct = v => Math.round(v * 100);
/** 직업 → 스킬 → { name 이름, tip 직업 탭 한 줄, short 버튼 글, icon, reach 자동사냥이 쓰는 거리, desc(레벨, 진화), ex 진화하면 더해지는 것, (필살기) ult·ultEv 화면 글·sub — 직업 필살기 이름·설명엔 「멘헤라」·「흑화」를 쓰지 말 것 (12/23 사용자: 멘헤라는 따로 직업으로 만들 예정) }
 * @type {Record<string, Record<string, {name: string, tip: string, short: string, icon: string, reach: number, desc: (l: number, ev?: boolean) => string, ex: string, ult?: string, ultEv?: string, sub?: string}>>} */
export const JOB_FORM = {
  dev: {
    smash: { name: tt('core/job.54'), tip: tt('core/job.55'), short: tt('core/job.56'), icon: 'jf_keyb', reach: 44, ex: tt('core/job.57'),
      desc: (l, ev) => tt('core/job.58', { v1: jfPct(SKP.smash(l, ev) * JF.dev.kb), v2: JF.dev.capN[ev ? 1 : 0], v3: jfPct(SKP.smash(l, ev) * JF.dev.cap) }) },
    nag: { name: tt('core/job.59'), tip: tt('core/job.60'), short: tt('core/job.61'), icon: 'jf_err', reach: 140, ex: tt('core/job.62'),
      desc: (l, ev) => tt('core/job.63', { v1: SKP.nagN(l), v2: jfPct(SKP.nag(l, ev) * JF.dev.log) }) },
    flash: { name: tt('core/job.64'), tip: tt('core/job.65'), short: tt('core/job.64'), icon: 'jf_blue', reach: 56, ex: tt('core/job.66'),
      desc: l => tt('core/job.67', { v1: jfPct(SKP.flash(l) * JF.dev.blue), v2: (SKP.stun(l) * JF.dev.stun).toFixed(1) }) },
    menhera: { name: tt('core/job.68'), tip: tt('core/job.69'), short: tt('core/job.70'), icon: 'jf_deploy', reach: 0, ex: tt('core/job.71'), ult: tt('core/job.72'), ultEv: tt('core/job.73'), sub: '>> DEPLOY ALL <<',
      desc: (l, ev) => tt('core/job.74', { v1: jfPct(SKP.ult(l, ev) * JF.dev.ult), v2: JF.dev.tickN[ev ? 1 : 0], v3: jfPct(SKP.ult(l, ev) * JF.dev.tick) }) }
  },
  career: {
    smash: { name: tt('core/job.161'), tip: tt('core/job.162'), short: tt('core/job.163'), icon: 'jf_cup', reach: 125, ex: tt('core/job.164'),
      desc: (l, ev) => tt('core/job.165', { v1: jfPct(SKP.smash(l, ev) * JF.career.cup), v2: jfPct(SKP.smash(l, ev) * JF.career.spill * 7) }) },
    nag: { name: tt('core/job.166'), tip: tt('core/job.167'), short: tt('core/job.168'), icon: 'jf_mail', reach: 140, ex: tt('core/job.169'),
      desc: (l, ev) => tt('core/job.170', { v1: SKP.nagN(l), v2: JF.career.hops[ev ? 1 : 0], v3: jfPct(SKP.nag(l, ev) * JF.career.mail), v4: jfPct(SKP.nag(l, ev) * JF.career.mailBoss) }) },
    flash: { name: tt('core/job.85'), tip: tt('core/job.86'), short: tt('core/job.87'), icon: 'jf_exit', reach: 74, ex: tt('core/job.88'),
      desc: l => tt('core/job.89', { v1: jfPct(SKP.flash(l) * JF.career.out), v2: SKP.stun(l).toFixed(1) }) },
    menhera: { name: tt('core/job.171'), tip: tt('core/job.172'), short: tt('core/job.173'), icon: 'jf_train', reach: 0, ex: tt('core/job.174'), ult: tt('core/job.175'), ultEv: tt('core/job.176'), sub: '★ 18:00 EXPRESS ★',
      desc: (l, ev) => tt('core/job.177', { v1: jfPct(SKP.ult(l, ev) * JF.career.ult), v2: jfPct(JF.career.exec) }) }
  },
  cheer: {
    smash: { name: tt('core/job.97'), tip: tt('core/job.98'), short: tt('core/job.97'), icon: 'jf_swing', reach: 44, ex: tt('core/job.99'),
      desc: (l, ev) => tt('core/job.100', { v1: jfPct(SKP.smash(l, ev) * JF.cheer.bat), v2: jfPct(SKP.smash(l, ev) * (ev ? JF.cheer.ballEv : JF.cheer.ball)) }) },
    nag: { name: tt('core/job.101'), tip: tt('core/job.102'), short: tt('core/job.103'), icon: 'jf_mega', reach: 100, ex: tt('core/job.104'),
      desc: (l, ev) => tt('core/job.105', { v1: jfPct(SKP.nag(l, ev) * SKP.nagN(l) * JF.cheer.mega), v2: jfPct(SKP.nag(l, ev) * SKP.nagN(l) * JF.cheer.megaBoss) }) },
    flash: { name: tt('core/job.106'), tip: tt('core/job.107'), short: tt('core/job.108'), icon: 'jf_wave', reach: 60, ex: tt('core/job.109'),
      desc: l => tt('core/job.110', { v1: jfPct(SKP.flash(l) * JF.cheer.wave), v2: SKP.stun(l).toFixed(1) }) },
    menhera: { name: tt('core/job.111'), tip: tt('core/job.112'), short: tt('core/job.113'), icon: 'jf_slam', reach: 0, ex: tt('core/job.114'), ult: tt('core/job.115'), ultEv: tt('core/job.116'), sub: '★ GRAND SLAM ★',
      desc: (l, ev) => tt('core/job.117', { v1: jfPct(SKP.ult(l, ev) * JF.cheer.ult[ev ? 1 : 0].reduce((a, b) => a + b, 0)) }) }
  },
  bride: {
    smash: { name: tt('core/job.118'), tip: tt('core/job.119'), short: tt('core/job.120'), icon: 'jf_ring', reach: 44, ex: tt('core/job.121'),
      desc: (l, ev) => tt('core/job.122', { v1: jfPct(SKP.smash(l, ev) * JF.bride.ring), v2: jfPct(SKP.smash(l, ev) * JF.bride.ringSide), v3: jfPct(JF.bride.heal) }) },
    nag: { name: tt('core/job.123'), tip: tt('core/job.124'), short: tt('core/job.125'), icon: 'jf_invite', reach: 46, ex: tt('core/job.126'),
      desc: (l, ev) => tt('core/job.127', { v1: JF.bride.invN(l), v2: JF.bride.invT[ev ? 1 : 0], v3: jfPct(SKP.nag(l, ev) * JF.bride.inv) }) },
    flash: { name: tt('core/job.128'), tip: tt('core/job.129'), short: tt('core/job.130'), icon: 'jf_bell', reach: 56, ex: tt('core/job.131'),
      desc: l => tt('core/job.132', { v1: jfPct(SKP.flash(l) * JF.bride.bell), v2: SKP.stun(l).toFixed(1) }) },
    menhera: { name: tt('core/job.133'), tip: tt('core/job.134'), short: tt('core/job.135'), icon: 'jf_petal', reach: 0, ex: tt('core/job.136'), ult: tt('core/job.137'), ultEv: tt('core/job.138'), sub: '♥ BOUQUET STORM ♥',
      desc: (l, ev) => tt('core/job.139', { v1: jfPct(SKP.ult(l, ev) * JF.bride.ult), v2: jfPct(JF.bride.ultHeal[ev ? 1 : 0]) }) }
  },
  fish: {
    smash: { name: tt('core/job.140'), tip: tt('core/job.141'), short: tt('core/job.142'), icon: 'jf_bream', reach: 42, ex: tt('core/job.143'),
      desc: (l, ev) => tt('core/job.144', { v1: jfPct(SKP.smash(l, ev) * JF.fish.slap) }) },
    nag: { name: tt('core/job.145'), tip: tt('core/job.146'), short: tt('core/job.147'), icon: 'jf_bait', reach: 120, ex: tt('core/job.148'),
      desc: (l, ev) => tt('core/job.149', { v1: jfPct(SKP.nag(l, ev) * SKP.nagN(l) * JF.fish.bait), v2: jfPct(SKP.nag(l, ev) * SKP.nagN(l) * JF.fish.baitBoss) }) },
    flash: { name: tt('core/job.150'), tip: tt('core/job.151'), short: tt('core/job.150'), icon: 'jf_net', reach: 74, ex: tt('core/job.152'),
      desc: l => tt('core/job.153', { v1: jfPct(SKP.flash(l) * JF.fish.net), v2: SKP.stun(l).toFixed(1) }) },
    menhera: { name: tt('core/job.154'), tip: tt('core/job.155'), short: tt('core/job.156'), icon: 'jf_tide', reach: 0, ex: tt('core/job.157'), ult: tt('core/job.158'), ultEv: tt('core/job.159'), sub: '~ TIDAL HOOK ~',
      desc: (l, ev) => tt('core/job.160', { v1: jfPct(SKP.ult(l, ev) * JF.fish.ult), boss: JF.fish.boss }) }
  },
  mind: {
    smash: { name: tt('core/job.188'), tip: tt('core/job.189'), short: tt('core/job.188'), icon: 'jf_beat', reach: 100, ex: tt('core/job.190'),
      desc: (l, ev) => tt('core/job.191', { v1: jfPct(SKP.smash(l, ev) * JF.mind.beat[0]), v2: jfPct(SKP.smash(l, ev) * JF.mind.beat[1]), v3: JF.mind.stun[ev ? 1 : 0] }) },
    nag: { name: tt('core/job.192'), tip: tt('core/job.193'), short: tt('core/job.194'), icon: 'jf_gaze', reach: 140, ex: tt('core/job.195'),
      desc: (l, ev) => tt('core/job.196', { v1: JF.mind.gazeN(l), v2: JF.mind.hold[ev ? 1 : 0], v3: jfPct(SKP.nag(l, ev) * SKP.nagN(l) * JF.mind.gaze), v4: jfPct(SKP.nag(l, ev) * SKP.nagN(l) * JF.mind.gazeBoss) }) },
    flash: { name: tt('core/job.197'), tip: tt('core/job.198'), short: tt('core/job.199'), icon: 'jf_hush', reach: 62, ex: tt('core/job.200'),
      desc: (l, ev) => tt('core/job.201', { v1: JF.mind.hushT[ev ? 1 : 0], v2: jfPct(SKP.flash(l) * JF.mind.hushEnd), v3: SKP.stun(l).toFixed(1) }) },
    menhera: { name: tt('core/job.202'), tip: tt('core/job.203'), short: tt('core/job.204'), icon: 'jf_break', reach: 0, ex: tt('core/job.205'), ult: tt('core/job.206'), ultEv: tt('core/job.207'), sub: '~ HEARTBREAK ~',
      desc: (l, ev) => tt('core/job.208', { v1: jfPct(SKP.ult(l, ev) * JF.mind.ult), ultStun: JF.mind.ultStun }) }
  }
};
/** 지금 이 스킬이 직업 스킬이면 그 정의, 아니면 null (직업 없음·광장 = 공용. PvP 는 12/22부터 직업 스킬) */
/** 3차 스킬: 그 장을 1번 깨면 그 자리 기술 뒤에 큰 한 방이 더 나감 (동작 play/third.js). 11장 스매싱 자리 → 12장부터 하나씩 */
export const JOB3 = { smash: { ch: 11,
  dev: { name: tt('core/job.210'), ex: tt('core/job.211') }, career: { name: tt('core/job.212'), ex: tt('core/job.213') }, cheer: { name: tt('core/job.214'), ex: tt('core/job.215') }, bride: { name: tt('core/job.216'), ex: tt('core/job.217') }, fish: { name: tt('core/job.218'), ex: tt('core/job.219') }, mind: { name: tt('core/job.220'), ex: tt('core/job.221') } },
  nag: { ch: 12,
  dev: { name: tt('core/job.222'), ex: tt('core/job.223') }, career: { name: tt('core/job.224'), ex: tt('core/job.225') }, cheer: { name: tt('core/job.226'), ex: tt('core/job.227') }, bride: { name: tt('core/job.228'), ex: tt('core/job.229') }, fish: { name: tt('core/job.230'), ex: tt('core/job.231') }, mind: { name: tt('core/job.232'), ex: tt('core/job.233') } } };
export const sk3Open = (pd, id) => !!JOB3[id] && !!jobOf(pd) && chClr(pd, JOB3[id].ch) >= 1;
export const jobForm = (pd, id) => { if (boriNow()) return BORI_FORM[id] || null; const j = G.plaza ? null : jobOf(pd); return (j && JOB_FORM[j][id]) || null; };
/** 스킬 쿨타임 바탕 값 (배수 없이): 직업 스킬이면 JOB_CD, 아니면 공용 */
export function skCdBase(pd, id, lv) { const F = jobForm(pd, id), v = F && !F.bori ? JOB_CD[id] : 0; return !v ? SKILLS[id].cd(lv) : Array.isArray(v) ? v[Math.max(0, lv - 1)] : v; }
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
  dev: { name: tt('core/job.49') }, career: { name: tt('core/job.50') }, cheer: { name: tt('core/job.51') }, bride: { name: tt('core/job.52') }, fish: { name: tt('core/job.53') }, mind: { name: tt('core/job.209') }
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
  else if (j === 'bride') { const m = 1 + 0.07 * n; st.hp *= 1.15 * m; st.def *= 1.1 * m; st.atk *= JOB_BAL.brideAtk; st.bossCut = JOB_BAL.brideCut; if (n >= 3) { st.regen = (st.regen || 0) + 0.03; st.boriMul += 0.1; } }
  else if (j === 'mind') { st.stunMul = 1.3; st.stunBoss = JOB_BAL.mindBoss; st.stunDmg = JOB_BAL.mindDmg; st.atk *= JOB_BAL.mindAtk; } // 기절 시간·보스 기절·기절한 적 피해 (play/player.js dealDamage)
  else if (j === 'fish') { st.bossMul += 0.15; st.atk *= 1 + 0.04 * n; st.dropMul = (st.dropMul || 1) * (1 + 0.06 * n); }
  st.atk = Math.round(st.atk); st.def = Math.round(st.def); st.hp = Math.round(st.hp);
}
/** 새신부 회복 (5초마다 최대 HP 3%) */
export function jobTick(dt) {
  const P = G.P, st = G.st; if (!P || !st || !st.regen || P.hp <= 0 || (P.hp >= st.hp && P.mp >= st.mp)) { if (P) P.regT = 0; return; }
  P.regT = (P.regT || 0) + dt; if (P.regT < 5) return; P.regT = 0;
  if (P.hp < st.hp) { const h = Math.max(1, Math.round(st.hp * st.regen * healK())); P.hp = Math.min(st.hp, P.hp + h); emit('text', P.x, P.y - 30, '+' + h, 'heal'); }
  if (JOB_BAL.brideMp && P.mp < st.mp && jobOf(G.pd) === 'bride') P.mp = Math.min(st.mp, P.mp + st.mp * JOB_BAL.brideMp); // 12/21: MP 도 (HP 가 늘 높아서 음식을 덜 먹으니 스킬을 덜 쓰던 문제)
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
