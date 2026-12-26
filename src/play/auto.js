// ===================== 자동사냥 (하루 30분 쿠폰) =====================



import { choice, clamp, todayKey } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { INP } from '../sys/input.js';
import { PREMIUM, SKILLS } from '../core/data.js';
import { G } from '../core/state.js';
import { saveGame, sk } from '../core/save.js';
import { bubble, dirOf } from './player.js';
import { trySkill } from './skills.js';
import { eatFood, pickQuickFood, POT_EMERG, potBest, potHp } from './food.js';
import { boriFeeds } from './bori.js';
import { toast } from '../ui/dialog.js';
import { skMp } from '../core/trait.js';
import { tt } from '../sys/i18n.js';
import { jobAutoWant, tryJob } from './jobskill.js';
import { skEvo } from '../core/chapter.js';
import { jobForm } from '../core/job.js';

const AUTO_DAILY = 1800;
/** 베타 기간에는 자동사냥 무제한·무료(11/27 사용자 요청). 쿠폰·보너스 시간은 줄지 않고 그대로 쌓임 → 정식 때 free: false */
export const AUTO_BETA = { free: true };
export const mmss = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
// 하루 쿠폰(자정 충전) + 선물 받은 보너스 시간(자정에 안 사라짐). 쓸 땐 하루 쿠폰부터
export function autoLeft() { const pd = G.pd; if (!pd) return 0; if (!pd.auto || pd.auto.day !== todayKey()) pd.auto = { day: todayKey(), left: AUTO_DAILY }; return pd.auto.left + (pd.autoBonus || 0); }
export function autoOff(msg) { G.auto = false; G.autoMove = null; G.autoAtk = false; if (msg) toast(msg, 'sub'); saveGame(); }
export function autoToggle() {
  if (!G.P || G.state !== 'play') return;
  if (G.pvp) { toast(tt('play/auto.1'), 'warn'); sfx('warn'); return; }
  if (G.dboss) { toast(tt('play/auto.17'), 'warn'); sfx('warn'); return; }
  if (G.auto) { autoOff(AUTO_BETA.free ? tt('play/auto.2') : tt('play/auto.3') + mmss(autoLeft())); sfx('select'); return; }
  if (!AUTO_BETA.free && autoLeft() <= 0) { toast(tt('play/auto.4'), 'warn'); sfx('warn'); return; }
  G.auto = true; G.autoManT = 0; G.autoStuck = 0; sfx('ding');
  toast(AUTO_BETA.free ? tt('play/auto.5') : tt('play/auto.6', { v1: mmss(autoLeft()) }), 'lvl'); bubble(G.P, choice([tt('play/auto.7'), tt('play/auto.8'), tt('play/auto.9')]), 1.3);
}
function autoDanger(P) {
  for (const f of G.fx) {
    if (f.k === 'circle') { const d = Math.hypot(P.x - f.x, P.y - f.y); if (d < f.r + 8) return d > 0.5 ? [(P.x - f.x) / d, (P.y - f.y) / d] : [1, 0]; }
    else if (f.k === 'line') { const ux = Math.cos(f.a), uy = Math.sin(f.a), rx = P.x - f.x, ry = P.y - f.y, along = rx * ux + ry * uy, side = -rx * uy + ry * ux; if (along > -6 && along < f.len + 6 && Math.abs(side) < f.w / 2 + 8) { const s = side >= 0 ? 1 : -1; return [-uy * s, ux * s]; } }
  }
  return null;
}
/** 맵 가운데 쪽 방향과 가장자리 정도(0 = 가운데 · 1 = 벽) — 자동사냥이 벽·구석에 몰려 막히지 않게(12/4 사용자 「점점 아래로 가다가 고장」) */
export function autoCenter(x, y) {
  const W = G.world; if (!W) return { dx: 0, dy: 0, e: 0 };
  const top = W.top || 34, cx = W.W / 2, cy = (top + W.H) / 2, hx = W.W / 2 - 30, hy = (W.H - top) / 2 - 30;
  const e = Math.max(Math.abs(x - cx) / hx, Math.abs(y - cy) / hy), dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy) || 1;
  return { dx: dx / d, dy: dy / d, e };
}
/** 피하는·물러나는 방향에 가운데 쪽을 섞음 — 벽 가까울수록 세게, 그래도 원래 피하던 쪽(away)에서 거꾸로 가지는 않게 */
function towardMid(P, v) {
  const c = autoCenter(P.x, P.y), w = clamp((c.e - 0.35) / 0.45, 0, 1) * 1.4;
  let x = v[0] + c.dx * w, y = v[1] + c.dy * w;
  if (x * v[0] + y * v[1] < 0.15) { const s = (-v[1] * c.dx + v[0] * c.dy) >= 0 ? 1 : -1; x = -v[1] * s; y = v[0] * s; } // 가운데가 위험한 쪽이면 옆으로 비켜 감
  const m = Math.hypot(x, y) || 1; return [x / m, y / m];
}
/** 근접 스킬(스매싱·집에 갈래)을 지금 쓸 수 있는지 — 던지는 무기 자동사냥이 붙을지 정할 때 */
function autoMeleeReady(P) { for (const id of ['smash', 'flash']) { const lv = sk(id), F = jobForm(G.pd, id); if (F && F.reach >= 70) continue; // 커리어우먼 도장·퇴근처럼 멀리서 쓰는 직업 스킬은 안 붙어도 됨
    if (lv && (P.cds[id] || 0) <= 0 && P.mp >= skMp(G.pd, id) + 10 && P.castT <= 0) return true; } return false; }
function autoSkills(P, tgt, d) {
  const ok = id => { const lv = sk(id); return lv && (P.cds[id] || 0) <= 0 && P.mp >= skMp(G.pd, id) && P.castT <= 0; };
  const near = r => G.enemies.filter(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - P.x, e.y - P.y) < r).length;
  const bossNear = G.boss && !G.boss.dead && Math.hypot(G.boss.x - P.x, G.boss.y - P.y) < 150;
  if (ok('menhera') && (bossNear || near(160) >= 8)) return trySkill('menhera');
  if (jobAutoWant(tgt, d, near, bossNear, P.hp / G.st.hp)) return tryJob();
  const reach = (id, n) => { const F = jobForm(G.pd, id); return F ? F.reach : n; }; // 직업 스킬은 쓰는 거리가 다름 (core/job.js JOB_FORM)
  const rf = reach('flash', 46), rn = reach('nag', 110);
  if (ok('flash') && (near(rf) >= 3 || (bossNear && d < rf))) return trySkill('flash');
  if (ok('nag') && d < rn && (near(rn + 10) >= 2 || tgt.boss || tgt.elite)) return trySkill('nag');
  if (ok('smash') && d < reach('smash', skEvo(G.pd, 'smash') ? 44 : 28)) return trySkill('smash');
}
/** 자동사냥 처치 속도(시간당 마리): 자동사냥 켜고 돈 시간 기준 20초마다 처치 수를 찍어 최근 약 10분으로 계산 — 화면 꺼진 동안 몫(features/idle.js awayStart) */
export function autoKph() { const s = G.autoSnap || []; if (s.length < 4) return 0; const a = s[0], b = s[s.length - 1]; return b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) * 3600 : 0; }
export function autoTick(dt) {
  if (!G.auto) { G.autoMove = null; G.autoAtk = false; return; }
  if (G.pvp || !G.P) { autoOff(); return; }
  G.autoClock = (G.autoClock || 0) + dt; G.autoSnap = G.autoSnap || [];
  if (!G.autoSnapT || G.autoClock - G.autoSnapT >= 20) { G.autoSnapT = G.autoClock; G.autoSnap.push([G.autoClock, G.pd.stats.kills || 0]); if (G.autoSnap.length > 31) G.autoSnap.shift(); }
  if (!AUTO_BETA.free) {
  autoLeft(); if (G.pd.auto.left > 0) G.pd.auto.left = Math.max(0, G.pd.auto.left - dt); else G.pd.autoBonus = Math.max(0, (G.pd.autoBonus || 0) - dt);
  if (autoLeft() <= 0) { autoOff(); toast(tt('play/auto.10'), 'warn'); sfx('warn'); return; }
  }
  const man = INP.joy.on || INP.k.l || INP.k.r || INP.k.u || INP.k.d;
  if (man) G.autoManT = 1.5; G.autoManT -= dt;
  if (G.autoManT > 0) { G.autoMove = null; G.autoAtk = false; return; }
  const P = G.P, w = G.st.weapon, throwW = w.style === 'throw';
  const gz = G.fx.find(f => f.goto && f.t > 0.3) || G.fx.find(f => f.pick && f.t > 0.8); if (gz) { const to = gz.goto || gz.pick, dx = to.x - P.x, dy = to.y - P.y, d = Math.hypot(dx, dy); G.autoMove = d > 9 ? [dx / d, dy / d] : [0, 0]; G.autoAtk = G.enemies.some(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - P.x, e.y - P.y) < w.reach + e.r); return; } // 들어가야 안전한 칸 (9장 분리수거 · 10장 하나 둘 셋) · 주우면 좋은 것(망한 사진)
  const dz = autoDanger(P); if (dz) { G.autoMove = towardMid(P, dz); G.autoAtk = false; return; }
  let tgt = null, td = 1e9, tk = 1e9;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue; const d = Math.hypot(e.x - P.x, e.y - P.y) - e.r;
    // 고를 땐 가장자리 적을 조금 뒤로(가운데 쪽 적 먼저) — 붙어 있는 적(50 안)은 그대로 가까운 순
    let k = d - (e.elite ? 25 : 0); if (d > 50 && !e.boss) k += clamp((autoCenter(e.x, e.y).e - 0.55) / 0.45, 0, 1) * 70;
    if (k < tk) { tk = k; td = d; tgt = e; }
  }
  let drop = null, dd = 1e9; for (const o of G.drops) { const d = Math.hypot(o.x - P.x, o.y - P.y); if (d < dd) { dd = d; drop = o; } }
  let mv = [0, 0]; G.autoAtk = false;
  const hpR = P.hp / G.st.hp;
  // 물약(음식, 12/9): 메뉴 「음식」 탭의 기준 HP %(potHp, 기본 50) 아래면 직접 먹음 — 보리 「언니줘!」가 있어도(쿨타임 사이에 죽던 문제).
  // HP 25% 아래는 급할 때: 방식과 상관없이 가장 많이 차는 음식(최고급 포함). 그 외엔 고르는 방식(potMode)대로
  if (P.eatCd <= 0) {
    const mpR = P.mp / G.st.mp, emerg = hpR < POT_EMERG; let k = hpR < potHp() / 100 ? 'hp' : mpR < 0.25 ? 'mp' : null;
    if (k) { const id = pickQuickFood(k, k === 'hp' ? G.st.hp - P.hp : G.st.mp - P.mp, k === 'hp' && emerg); if (id && (!PREMIUM.includes(id) || potBest() || (k === 'hp' && emerg))) eatFood(id); else if (!id && k === 'hp' && !G.autoNoFood) { G.autoNoFood = true; toast(tt('play/auto.16'), 'warn'); } }
  }
  // 보스를 잡아 출구가 열리면: 근처 드롭만 줍고 출구로 → 다음 스테이지에서도 자동사냥 계속
  const W = G.world, exitGo = G.exitOpen && !G.inf && !G.raid && !G.tower && !G.dboss && !G.walk && W && W.gate && !G.inMenu; // 메뉴를 보는 동안엔 다음 스테이지로 안 넘어감
  if (exitGo) { const go = drop && dd < 140 ? drop : { x: W.gate.x, y: W.gate.y + 4 }, dx = go.x - P.x, dy = go.y - P.y, d = Math.hypot(dx, dy) || 1; if (d > 2) mv = [dx / d, dy / d]; G.autoAtk = !!tgt && td < w.reach + 4;
    if (go !== drop && !G.autoExitSaid) { G.autoExitSaid = true; bubble(P, choice([tt('play/auto.11'), tt('play/auto.12'), tt('play/auto.13')]), 1.2); } }
  else if (tgt && hpR < 0.25 && td < 60) { const dx = P.x - tgt.x, dy = P.y - tgt.y, d = Math.hypot(dx, dy) || 1; mv = towardMid(P, [dx / d, dy / d]); G.autoAtk = td < w.reach + 4; if (Math.random() < dt * 0.6) bubble(P, choice([tt('play/auto.14'), tt('play/auto.15')]), 1); }
  else if (drop && dd < 60 && td > 28) { const dx = drop.x - P.x, dy = drop.y - P.y, d = Math.hypot(dx, dy) || 1; if (d > 3) mv = [dx / d, dy / d]; G.autoAtk = td < w.reach + 6; }
  else if (tgt && (td < 70 || !drop || dd > 160)) {
    const dx = tgt.x - P.x, dy = (tgt.y - 2) - P.y, d = Math.hypot(dx, dy) || 1;
    // 던지는 무기(커리어우먼은 늘)는 멀리서 던지되, 근접 스킬(스매싱·집에 갈래)이 준비되면 붙어서 쓰고 다시 빠짐 (12/21 — 멀리서만 서 있어서 근접 스킬을 거의 못 쓰던 문제)
    const dive = throwW && autoMeleeReady(P) && hpR >= 0.4;
    const want = throwW && !dive ? Math.min(90, w.reach * 0.7) : dive ? 18 : Math.max(6, w.reach * 0.55);
    if (d > want + 6) mv = [dx / d, dy / d]; else if (throwW && !dive && d < 40) mv = towardMid(P, [-dx / d, -dy / d]);
    G.autoAtk = d < (throwW ? w.reach : w.reach + tgt.r + 6);
    if (G.autoAtk && P.atkAnim <= 0) { P.fx = dx / d; P.fy = dy / d; P.dir = dirOf(P.fx, P.fy); }
    autoSkills(P, tgt, d);
  } else if (drop) { const dx = drop.x - P.x, dy = drop.y - P.y, d = Math.hypot(dx, dy) || 1; if (d > 3) mv = [dx / d, dy / d]; }
  // 할 게 없으면(적·드롭 없음) 가운데 쪽으로 — 벽에 붙어 서 있지 않게
  if (!exitGo && !mv[0] && !mv[1] && !G.autoAtk) { const cc = autoCenter(P.x, P.y); if (cc.e > 0.3) mv = [cc.dx, cc.dy]; }
  // 막혔을 때 옆으로 비켜 가기
  if (mv[0] || mv[1]) {
    const moved = Math.hypot(P.x - (G.autoLx || P.x), P.y - (G.autoLy || P.y));
    G.autoStuck = moved < 0.3 && !G.autoAtk ? (G.autoStuck || 0) + dt : 0;
    if (G.autoStuck > 0.5) { G.autoSide = G.autoSide || (Math.random() < 0.5 ? 1 : -1); G.autoSideT = 0.6; G.autoStuck = 0; }
    if (G.autoSideT > 0) { G.autoSideT -= dt; mv = [mv[0] * 0.3 - mv[1] * G.autoSide, mv[1] * 0.3 + mv[0] * G.autoSide]; const m = Math.hypot(mv[0], mv[1]) || 1; mv = [mv[0] / m, mv[1] / m]; } else G.autoSide = 0;
  }
  G.autoLx = P.x; G.autoLy = P.y; G.autoMove = mv;
}
