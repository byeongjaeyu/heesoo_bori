// ===================== 처음 온 사람이 어디까지 했는지 기록 (12/22) =====================
// 새로 온 사람이 어디서 그만두는지 보려고: 처음 연 순간부터 1장을 깰 때까지 단계마다 「몇 초 만에 했는지」만 남김.
// 이름·글·위치 같은 건 안 보냄 — 익명 계정 번호 + 단계 + 들어온 사이트 이름 + 휴대폰/PC (public/privacy.html 에도 적음).
// 예전부터 하던 사람·로그인해서 불러온 사람·검색 로봇은 기록 안 함. 서버: 함수 hb_step → 표 hb_steps (supabase/steps.sql 에 보는 법)


import { G } from '../core/state.js';
import { loadGame } from '../core/save.js';
import { LANG } from '../sys/i18n.js';
import { FINE } from '../ui/common.js';
import { SB, sbInit } from '../net/pvp.js';

const STEP_KEY = 'hb_steps';
/** 단계 이름 → 했는지 (위에서부터 차례로 하게 됨). 이름은 서버에 쌓이니 바꾸지 말 것 */
export const STEPS = /** @type {[string, (pd: SaveData) => boolean][]} */ ([
  ['field', () => G.state === 'play'],
  ['move', pd => !!(pd.tip && pd.tip.move) || G.zone > 0],
  ['kill1', pd => pd.stats.kills >= 1],
  ['kill5', pd => pd.stats.kills >= 5],
  ['learn', pd => (pd.skills.smash || 0) > 0],
  ['equip', pd => pd.eq.weapon !== 'fist'],
  ['enh', pd => Object.values(pd.enh || {}).some(n => n > 0)],
  ['auto', () => !!G.auto],
  ['bori', pd => !!pd.boriJoined],
  ['die1', pd => pd.stats.deaths >= 1],
  ['boss1', pd => (pd.stats.boss || 0) >= 1],
  ['stage2', pd => pd.zone >= 1 || pd.cleared > 0],
  ['stage3', pd => pd.zone >= 2 || pd.cleared > 0],
  ['stage4', pd => pd.zone >= 3 || pd.cleared > 0],
  ['clear1', pd => pd.cleared > 0]
]);
/** @type {{ t: number, s: Record<string, number>, days: string[], src: string, off?: number, done?: number }|null} */
let ST = null;
let stepDirty = false, stepWait = 0, stepBeat = 0, stepBusy = false;

/** 어디서 들어왔는지 (사이트 이름만) */
export function stepSrc(ua, ref) {
  if (/instagram/i.test(ua)) return 'insta'; if (/kakaotalk/i.test(ua)) return 'kakao'; if (/NAVER/i.test(ua)) return 'naver'; if (/FBAN|FBAV/i.test(ua)) return 'facebook';
  let h = ''; try { h = ref ? new URL(ref).hostname.replace(/^www\.|^m\./, '') : ''; } catch (e) { }
  return !h || h === location.hostname ? 'direct' : h.slice(0, 40);
}
const stepBot = () => navigator.webdriver || /bot|crawl|spider|headless|preview|lighthouse/i.test(navigator.userAgent);
const stepSave = () => { try { localStorage.setItem(STEP_KEY, JSON.stringify(ST)); } catch (e) { } };
function stepMark(k) { if (!ST || ST.s[k] != null) return; ST.s[k] = Math.round(ST.t); stepDirty = true; stepWait = 3; stepSave(); }

async function stepSend() {
  if (!ST || stepBusy) return; stepBusy = true; stepDirty = false; stepBeat = 60;
  const pd = G.pd, last = pd && ST.s.start != null ? { t: Math.round(ST.t), z: pd.zone || 0, lv: pd.lv, g: Math.min(pd.guide || 0, 9), de: pd.stats.deaths, k: pd.stats.kills, m: G.state === 'cut' ? 1 : G.state === 'menu' ? 2 : 0 } : { t: Math.round(ST.t) };
  try { await sbInit(); const { error } = await SB.rpc('hb_step', { p: { s: ST.s, last, days: ST.days.length, src: ST.src, dev: FINE ? 'pc' : 'm', lang: LANG } }); if (error) throw error; if (ST.s.clear1 != null) { ST.done = 1; stepSave(); } }
  catch (e) { stepDirty = true; stepWait = 30; } finally { stepBusy = false; }
}
function stepTick() {
  if (!ST || ST.off || ST.done || document.hidden) return;
  ST.t++;
  const pd = G.pd;
  if (pd && (G.state === 'cut' || G.state === 'play' || G.state === 'menu' || G.state === 'dead')) {
    if (ST.s.start == null) {
      if (pd.stats.kills > 0 || pd.lv > 1) { ST.off = 1; stepSave(); return; } // 하던 희수를 불러온 사람
      stepMark('start');
    }
    for (const [k, ok] of STEPS) if (ST.s[k] == null && ok(pd)) stepMark(k);
    if (--stepBeat <= 0) { stepDirty = true; stepBeat = 60; } // 1분마다 지금 어디 있는지
  }
  if (stepDirty && --stepWait <= 0) stepSend();
}
export function stepsBoot() {
  if (FORCE_EASY || stepBot()) return;
  try { ST = JSON.parse(localStorage.getItem(STEP_KEY) || 'null'); } catch (e) { return; }
  if (!ST) { ST = { t: 0, s: {}, days: [], src: stepSrc(navigator.userAgent, document.referrer) }; if (loadGame()) ST.off = 1; }
  if (!ST.off && !ST.done) {
    const d = new Date().toISOString().slice(0, 10); if (!ST.days.includes(d)) { ST.days.push(d); stepDirty = true; stepWait = 3; }
    stepMark('lobby');
    document.addEventListener('visibilitychange', () => { if (document.hidden && ST && !ST.off && !ST.done) { stepSave(); stepSend(); } });
    setInterval(() => { try { stepTick(); } catch (e) { } }, 1000);
  }
  stepSave();
}
