// ===================== 필드: 스킬 강화 동작 (12/26, 표는 core/trait.js) =====================
// 시전하는 동안(trCast) 새로 생긴 효과·탄에 강화 값 T 를 달아 둠 → 나중에 터지는 피해(장판·튕기는 메일·필살기 차례표)도 같은 강화를 받음.
// 지금 어떤 스킬의 피해인지는 trNow() — dealDamage(player.js)가 읽음. 기본 공격·보리·동료·직업 시스템 피해는 T 가 없음.

import { G } from '../core/state.js';
import { sfx } from '../sys/audio.js';
import { calcStats } from '../core/items.js';
import { TR_SP } from '../core/trait.js';
import { addText, burst, dealDamage, word } from './player.js';

let TR_CUR = /** @type {import('../core/trait.js').TrMods | null} */ (null);
export const trNow = () => TR_CUR;
/** 지금 강화를 바꾸고 예전 것을 돌려줌 (다 쓰면 되돌릴 것) */
export function trSet(T) { const k = TR_CUR; TR_CUR = T && T.l ? T : null; return k; }
/** fn 을 T 강화로 실행 — 그동안 생긴 fx·탄에도 T 를 달고, 끝날 때(onEnd) 할 일도 같은 강화로 */
export function trCast(T, fn) {
  if (!T || !T.l) { const k = trSet(null); try { return fn(); } finally { TR_CUR = k; } }
  const fx = new Set(G.fx), ps = new Set(G.projs), k = trSet(T);
  try { return fn(); } finally {
    TR_CUR = k;
    for (const f of G.fx) if (!fx.has(f) && !f.T) { f.T = T; if (f.onEnd) { const g = f.onEnd; f.onEnd = () => trCast(T, g); } }
    for (const p of G.projs) if (!ps.has(p) && !p.T) p.T = T;
  }
}
/** 때리기 전 배수: 약점(모든 피해) + 이 스킬의 보스·마무리 */
export function trMul(e, T) {
  let m = e.weakT > G.time ? 1 + TR_SP.weak : 1; if (!T) return m;
  if (!e.boss) m *= T.m;
  if (e.boss && T.sp.boss) m *= 1 + TR_SP.boss;
  if (e.boss && T.sp.exec && e.hp < e.maxHp * TR_SP.execBoss) m *= 1 + TR_SP.execUp;
  return m;
}
/** 보스 피해 옵션을 두 번 곱하지 않게 (이미 계산된 피해를 다시 dealDamage 로 줄 때) */
const trRaw = (e, dmg) => dmg / (e.boss || (G.walk && e.elite) ? G.st.bossMul || 1 : 1);
/** 때린 뒤: 약점·계속 아픔·HP 회복·마무리·폭발 */
export function trHit(e, dmg, T) {
  const P = G.P, s = T.sp;
  if (T.tier >= 2 && G.time - (e.trAt || -1) > 0.1) { e.trAt = G.time; G.fx.push({ k: 'trstar', x: e.x, y: e.y - e.h * 0.55, z: T.tier, col: T.col, t: 0, dur: 0.26 }); } // 급이 높으면 맞은 자리에 별 번쩍 (그림 draw/jobfx.js)
  if (s.drain && P && P.hp > 0) { const D = P.dr || (P.dr = {}), q = D[T.name] && D[T.name][0] > G.time ? D[T.name] : (D[T.name] = [G.time + 1, 0]); if (q[1]++ < TR_SP.drainMax && P.hp < G.st.hp) { const h = Math.max(1, Math.round(G.st.hp * TR_SP.drain)); P.hp = Math.min(G.st.hp, P.hp + h); addText(P.x, P.y - 30, '+' + h, 'heal'); } }
  if (e.dead) {
    if (s.boom) { const x = e.x, y = e.y; G.fx.push({ k: 'ring', x, y: y - 6, r: TR_SP.boomR, col: T.col, t: 0, dur: 0.4 }); burst(x, y - 8, T.col, 8, 100); for (const n of G.enemies) if (n !== e && !n.dead && n.spawnT <= 0 && Math.hypot(n.x - x, n.y - y) < TR_SP.boomR + n.r) dealDamage(n, trRaw(n, dmg * TR_SP.boom), { trueDmg: true, noCrit: true, jobFx: 1, trn: 1 }); }
    return;
  }
  if (s.weak) e.weakT = G.time + TR_SP.weakT;
  if (s.burn) { const d = trRaw(e, dmg * TR_SP.burn / (TR_SP.burnT * 2)); e.burnT = G.time + TR_SP.burnT; e.burnD = Math.max(e.burnD || 0, d); e.burnK = e.burnK > 0 ? e.burnK : 0.5; e.burnC = T.col; }
  if (s.exec && !e.boss && !e.elite && !e.rival && e.hp < e.maxHp * TR_SP.exec) dealDamage(e, e.hp * 1.3 + 1, { trueDmg: true, noCrit: true, jobFx: 1, trn: 1 });
}
/** 스킬을 쓴 직후: 한 번 더·쿨타임·버프. again = 다시 시전하는 함수(세기 배수, 강화) */
export function trAfter(T, id, again) {
  if (!T.l) return; const P = G.P, s = T.sp, say = (t, dy) => word(P.x, P.y - 46 - (dy || 0), t, T.col, 1.1); let st = false;
  // 급이 오를수록 시전할 때 발밑 빛이 화려해짐 (초록 → 파랑 → 보라 → 금 → 무지개)
  if (T.tier) { G.fx.push({ k: 'ring', x: P.x, y: P.y - 2, r: 14 + T.tier * 4, col: T.col, t: 0, dur: 0.35 }); if (T.tier >= 2) burst(P.x, P.y - 6, T.col, 4 + T.tier * 2, 60 + T.tier * 14); if (T.tier >= 4) G.fx.push({ k: 'ring', x: P.x, y: P.y - 2, r: 40, col: '#ffffff', t: 0, dur: 0.45 }); if (T.tier >= 5) for (const [i, c] of ['#ffd84a', '#5cd6ff', '#7cf07c'].entries()) G.fx.push({ k: 'ring', x: P.x, y: P.y - 2, r: 24 + i * 10, col: c, t: 0, dur: 0.4 + i * 0.12 }); }
  if (T.heal && P.hp > 0) trHeal(T.heal);
  if (T.cut) P.buffs.trguard = { name: T.name, t: 6, cut: T.cut, quiet: 1, hide: 1 };
  if (s.heal) { trHeal(TR_SP.healHp); P.mp = Math.min(G.st.mp, P.mp + G.st.mp * TR_SP.healMp); }
  if (s.boost) { P.buffs.trboost = { name: s.boost, t: TR_SP.boostT, atk: TR_SP.boost, quiet: 1, hide: 1 }; st = true; }
  if (s.haste) P.buffs.trhaste = { name: s.haste, t: TR_SP.hasteT, spd: TR_SP.haste, rate: TR_SP.haste, quiet: 1, hide: 1 };
  if (s.calm) P.buffs.trcalm = { name: s.calm, t: TR_SP.calmT, cut: TR_SP.calm, quiet: 1, hide: 1 };
  if (s.cdall) for (const k in P.cds) if (k !== id && P.cds[k] > 0) P.cds[k] = Math.max(0, P.cds[k] - TR_SP.cdall);
  if (s.refund && Math.random() < TR_SP.refund) { P.cds[id] = 0; say(s.refund); if (!G.demo) sfx('ding'); }
  if (s.echo && again) { const T2 = Object.assign({}, T, { sp: Object.assign({}, s), re: 1 }); delete T2.sp.echo; G.fx.push({ k: 'jwait', x: 0, y: 0, t: 0, dur: TR_SP.echoT, onEnd() { if (G.P !== P || P.hp <= 0) return; const c = P.castT; say(s.echo); trCast(T2, () => again(TR_SP.echo, T2)); P.castT = c; } }); }
  if (st) calcStats();
}
function trHeal(k) { const P = G.P, h = Math.max(1, Math.round(G.st.hp * k)); if (P.hp <= 0 || P.hp >= G.st.hp) return; P.hp = Math.min(G.st.hp, P.hp + h); addText(P.x, P.y - 30, '+' + h, 'heal'); }
/** 받는 피해 줄이기 (hurtPlayer) */
export function trCut() { const B = (G.P && G.P.buffs) || {}; let c = 0; for (const k in B) c += B[k].cut || 0; return 1 - Math.min(0.6, c); }
/** 매 프레임 (fx.js update): 계속 아픈 적 — 0.5초마다 */
export function trUpdate(dt) {
  for (const e of G.enemies) {
    if (!e.burnD || e.dead) continue; if (e.burnT < G.time) { e.burnD = 0; continue; }
    e.burnK -= dt; if (e.burnK > 0) continue; e.burnK += 0.5; burst(e.x, e.y - e.h / 2, e.burnC || '#ff8a3a', 2, 40); dealDamage(e, e.burnD, { trueDmg: true, noCrit: true, jobFx: 1, trn: 1 });
  }
}
