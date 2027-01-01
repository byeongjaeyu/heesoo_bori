// ===================== 필드: 직업 전용 스킬 · 전용 시스템 (11/29) =====================
// 직업마다 버튼 하나(#bJob, 키 H/5) + 싸우는 동안 저절로 도는 시스템 하나. 표(이름·설명·쿨·MP)는 core/job.js JOB_SK.
// 개발자 핫픽스 배포(터렛)·버그 스택 / 커리어우먼 야근 모드·결재 도장 / 응원단장 떼창·응원 콤보 / 새신부 부케 던지기·서약 / 낚시왕 챔질·손맛 게이지 / 멘헤라 감정 전염·여운
// PvP 에서도 양쪽 다 씀 (12/22 — 상대도 같은 코드로 싸움, play/duel.js). 광장에서만 꺼짐.

import { boriNow } from '../core/chapter.js';
import { choice, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { taleNow } from '../core/diff.js';
import { healK } from '../core/duel.js';
import { JF, JOB_BAL, JOB_SK, jobOf } from '../core/job.js';
import { calcStats } from '../core/items.js';
import { loopMul } from '../core/loop.js';
import { addText, bubble, burst, dealDamage, dirOf, word } from './player.js';
import { toast } from '../ui/dialog.js';
import { skCd, skMp, trMods } from '../core/trait.js';
import { trAfter, trCast, trNow, trSet } from './trait.js';
import { tt } from '../sys/i18n.js';

/** 지금 직업 스킬을 쓸 수 있는 곳인지 (광장 제외) */
export const jobOn = () => !!(G.pd && G.P && !G.plaza && jobOf(G.pd));
/** 직업 전용 시스템이 도는지 */
const jSysOn = j => jobOn() && jobOf(G.pd) === j;

export function tryJob() {
  const P = G.P, pd = G.pd, j = jobOf(pd); if (boriNow()) return;
  if (!j) { toast(tt('play/jobskill.1'), 'warn'); sfx('warn'); return; }
  if (G.plaza) { toast(tt('play/jobskill.2'), 'warn'); sfx('warn'); return; }
  if ((P.cds.job || 0) > 0) return;
  const mp = skMp(pd, 'job'), T = trMods(pd, 'job'), cast = (k, X) => JCAST[j](Math.round(G.st.atk * (G.st.skillMul || 1) * X.d * k), X, k); // T = 스킬 강화 (core/trait.js)
  if (P.mp < mp) { toast(tt('play/skills.2'), 'warn'); sfx('warn'); return; }
  P.mp -= mp; P.cds.job = skCd(pd, 'job'); P.idleT = 0;
  if (trCast(T, () => cast(1, T)) !== false) trAfter(T, 'job', cast);
}
/** 자동사냥: 지금 쓰면 좋은지 */
export function jobAutoWant(tgt, d, near, bossNear, hpR) {
  const P = G.P, j = jobOn() && jobOf(G.pd); if (!j || boriNow()) return false;
  if ((P.cds.job || 0) > 0 || P.mp < skMp(G.pd, 'job') || P.castT > 0) return false;
  if (j === 'dev') return d < 110 && (near(120) >= 3 || bossNear || tgt.elite);
  if (j === 'career') return d < 90 && (near(120) >= 4 || bossNear);
  if (j === 'cheer') return bossNear || near(120) >= 5;
  if (j === 'bride') return d < 120 && (hpR < 0.7 || bossNear || near(100) >= 5);
  if (j === 'fish') return !!jPickFish(170);
  if (j === 'mind') return d < 120 && (bossNear || tgt.elite || near(130) >= 3);
  return false;
}

function jNearest(x, y, r) { let b = null, bd = r; for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; }
function jFace(t) { const P = G.P; if (!t) return; const a = Math.atan2(t.y - P.y, t.x - P.x); P.fx = Math.cos(a); P.fy = Math.sin(a); P.dir = dirOf(P.fx, P.fy); }
/** 챔질로 한 번에 끌어올 적 n 마리 (강화 「바늘 세 개」) — 첫 마리는 늘 가장 큰 놈 */
function jPickFishN(r, n) { const P = G.P, a = jPickFish(r); if (!a) return []; const v = e => (e.boss ? 1000 : e.elite ? 500 : 0) + Math.hypot(e.x - P.x, e.y - P.y); return [a, ...G.enemies.filter(e => e !== a && !e.dead && e.spawnT <= 0 && Math.hypot(e.x - P.x, e.y - P.y) <= r).sort((p, q) => v(q) - v(p)).slice(0, n - 1)]; }
function jPickFish(r) { const P = G.P; let b = null, bs = -1; for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > r) continue; const s = (e.boss ? 1000 : e.elite ? 500 : 0) + d; if (s > bs) { bs = s; b = e; } } return b; }
/** 그 적 한 마리 기준 골드 (회차·골드 배수 반영) */
function jGoldOf(e, k) { const m = e.m.gold || [0, 0]; return Math.max(1, Math.round((m[0] + m[1]) / 2 * G.st.goldMul * loopMul().gold * k)); }
// 보스 타워는 층이 높을수록 골드 배수가 커서(12/21 시뮬레이션 낚시왕 시간당 25억) 빼고 층 보상으로만
function jAddGold(e, k) { if (G.demo || G.raid || G.tower || G.walk || G.pvp || taleNow()) return; const g = jGoldOf(e, k); G.pd.gold += g; addText(e.x, e.y - e.h - 12, '+' + g + 'G', 'gold'); }

const JCAST = {
  dev(atk, T) {
    const P = G.P; jFace(jNearest(P.x, P.y, 140)); P.castT = 0.25; P.atkAnim = 0.2;
    G.fx.push({ k: 'turret', x: P.x + P.fx * 10, y: P.y + P.fy * 6 + 2, t: 0, dur: 8 * T.t, shotT: 0.2, dmg: atk * 0.9 });
    sfx('pop'); word(P.x, P.y - 34, tt('play/jobskill.3'), '#6fe0a0', 1.6); bubble(P, choice([tt('play/jobskill.4'), tt('play/jobskill.5'), tt('play/jobskill.6')]), 1.4);
  },
  career(atk, T) {
    const P = G.P; delete P.buffs.tired;
    P.buffs.overtime = { name: tt('play/jobskill.7'), t: 10 * T.t, atk: T.amp, rate: 1, spd: 0.3, crit: 0, cdr: JOB_BAL.otCd - 1, after: { id: 'tired', name: tt('play/jobskill.8'), t: 2, spd: -0.4 } }; calcStats();
    G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 30, col: '#c0306a', t: 0, dur: 0.45 });
    sfx('lvl'); word(P.x, P.y - 34, tt('play/jobskill.9'), '#ff7ab8', 1.6); bubble(P, choice([tt('play/jobskill.10'), tt('play/jobskill.11'), tt('play/jobskill.12')]), 1.4);
  },
  cheer(atk, T) {
    const P = G.P, B = G.bori && !G.bori.hidden ? G.bori : null;
    P.buffs.chant = { name: tt('play/jobskill.13'), t: 10 * T.t, bori: 1, buddy: 1, atk: (B ? JOB_BAL.chantAtk : 0.3 + JOB_BAL.chantAtk) + T.amp }; calcStats();
    G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 44, col: '#e8414f', t: 0, dur: 0.5 });
    sfx('ult'); word(P.x, P.y - 34, tt('play/jobskill.14'), '#e8414f', 1.8); bubble(P, choice([tt('play/jobskill.15'), tt('play/jobskill.16'), tt('play/jobskill.17')]), 1.4);
    if (B) { bubble(B, tt('play/jobskill.18'), 1.2); B.jump = 0.4; }
  },
  bride(atk, T) {
    const P = G.P, t = jNearest(P.x, P.y, 140); jFace(t);
    const tx = t ? t.x : P.x + P.fx * 50, ty = t ? t.y : P.y + P.fy * 50; P.castT = 0.25; P.atkAnim = 0.25;
    G.fx.push({ k: 'bouquet', x: P.x, y: P.y - 12, tx, ty, t: 0, dur: 0.4, onEnd() {
      G.fx.push({ k: 'ring', x: tx, y: ty - 4, r: 42 * T.r, col: '#ff9fcf', t: 0, dur: 0.5 }); burst(tx, ty - 6, '#ffb3d9', 14, 90); burst(tx, ty - 6, '#ffffff', 6, 60);
      for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; if (Math.hypot(e.x - tx, e.y - ty) < 42 * T.r + e.r) dealDamage(e, atk * JOB_BAL.bouquet, { kb: 90, ang: Math.atan2(e.y - ty, e.x - tx) }); }
      G.fx.push({ k: 'healzone', x: tx, y: ty, r: 44 * T.r, t: 0, dur: 6 * T.t, tick: 0 }); sfx('ding');
    } });
    sfx('swing'); bubble(P, choice([tt('play/jobskill.19'), tt('play/jobskill.20'), tt('play/jobskill.21')]), 1.3);
  },
  fish(atk, T) {
    const P = G.P, L = jPickFishN(180, T.multi), e = L[0];
    if (!e) { word(P.x, P.y - 34, tt('play/jobskill.22'), '#7ec8ff', 1.2); P.cds.job = 1; return false; }
    jFace(e); P.castT = 0.3; P.atkAnim = 0.3;
    for (const e of L) G.fx.push({ k: 'reel', ent: e, x: P.x, y: P.y, t: 0, dur: 0.35, sx: e.x, sy: e.y, onEnd() {
      if (e.dead) return; dealDamage(e, atk * 2.4, { stun: 1.5, kb: 0 });
      burst(e.x, e.y - e.h / 2, '#7ec8ff', 10, 80); G.shake = Math.max(G.shake, 4); G.hitstop = 0.05;
    } });
    sfx('smash'); word(P.x, P.y - 34, tt('play/jobskill.23'), '#7ec8ff', 1.8); bubble(P, choice([tt('play/jobskill.24'), tt('play/jobskill.25'), tt('play/jobskill.26')]), 1.3);
  },
  mind(atk, X, k) { // 감정 전염: 보스·정예부터 8마리를 물결로 이음
    const P = G.P, T = G.enemies.filter(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - P.x, e.y - P.y) < 170 + e.r).map(e => ({ e, s: (e.boss ? 0 : e.elite ? 200 : 400) + Math.hypot(e.x - P.x, e.y - P.y) })).sort((p, q) => p.s - q.s).slice(0, Math.round(8 * X.n)).map(v => v.e);
    if (!T.length) { word(P.x, P.y - 34, tt('play/jobskill.37'), '#c98bff', 1.2); P.cds.job = 1; return false; }
    jFace(T[0]); P.castT = 0.25; G.fx = G.fx.filter(f => f.k !== 'jlink'); G.fx.push({ k: 'jlink', x: P.x, y: P.y, ents: T, cap: Math.round(8 * X.n), d: X.d, t: 0, dur: 8 * X.t, tick: 1 });
    for (const e of T) G.fx.push({ k: 'ring', x: e.x, y: e.y - 6, r: 16, col: '#ff6fae', t: 0, dur: 0.4 });
    sfx('stare'); sfx('beat'); word(P.x, P.y - 34, tt('play/jobskill.38'), '#ff9fd0', 1.7);
  }
};
/** 멘헤라: 이 적에게 주는 피해 배수 (기절한 적 + 전염이 혼자인 보스에게 걸렸을 때). dealDamage·PvP duelHit 이 같이 씀 */
export function mindMul(e) {
  const s = G.st; if (!s || !s.stunDmg) return 1; let m = e.stun > 0 ? 1 + s.stunDmg : 1;
  const L = G.fx.find(f => f.k === 'jlink'); if (L && L.ents.includes(e) && L.ents.filter(n => !n.dead).length === 1) m *= 1 + JF.mind.solo * (L.d || 1); return m;
}
/** 전염: 맞은 적의 피해 일부·기절이 이어진 적에게 (한 번에 여럿이 맞아도 0.12초에 한 번씩만) */
function mindShare(e, dmg, o) {
  const L = G.fx.find(f => f.k === 'jlink'); if (!L || !L.ents.includes(e) || o.link) return;
  for (const n of L.ents) { if (n === e || n.dead || n.spawnT > 0 || G.time - (n.linkAt || -1) < 0.12) continue; n.linkAt = G.time; dealDamage(n, dmg * JF.mind.link * (L.d || 1), { trueDmg: true, noCrit: true, jobFx: 1, link: 1, stun: o.stun ? o.stun * JF.mind.linkStun : 0 }); }
}
/** 여운: 기절이 풀리는 순간 「울컥!」 — 그 적과 둘레에 파문 */
function mindAfter(e) {
  const A = G.st.atk * (G.st.skillMul || 1), C = JF.mind; G.fx.push({ k: 'jsob', x: e.x, y: e.y - 4, r: e.boss ? 46 : 32, t: 0, dur: 0.45 }); if (G.time - (G.mindWord || -1) > 0.35) { G.mindWord = G.time; word(e.x, e.y - e.h - 10, tt('play/jobskill.39'), '#ff9fd0', 1.2); sfx('beat'); }
  const x = e.x, y = e.y, r = e.boss ? 46 : 32; dealDamage(e, A * (e.boss ? C.afterBoss : C.after), { jobFx: 1 });
  for (const n of G.enemies) { if (n === e || n.dead || n.spawnT > 0 || G.time - (n.sobAt || -1) < 0.25 || Math.hypot(n.x - x, n.y - y) > r + n.r) continue; n.sobAt = G.time; dealDamage(n, A * C.afterSide, { jobFx: 1 }); }
}

/** 매 프레임 (fx.js update): 터렛 발사·부케 장판 회복·챔질 끌어당기기·서약 보호막 */
export function jobUpdate(dt) {
  const P = G.P; if (!P) return;
  const kT = trNow();
  for (const f of G.fx) {
    trSet(f.T);
    if (f.k === 'turret') { f.shotT -= dt; if (f.shotT <= 0) { const t = jNearest(f.x, f.y, 150); if (t) { f.shotT = 0.45; const a = Math.atan2((t.y - t.h * 0.4) - (f.y - 10), t.x - f.x); f.a = a; G.projs.push({ k: 'bolt', x: f.x, y: f.y - 10, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 4, dmg: f.dmg, life: 0.8, pierce: 1, hit: new Set(), mine: true, rot: 0, slow: 0.01, T: f.T }); if (Math.random() < 0.3) sfx('swing'); } else f.shotT = 0.15; } }
    else if (f.k === 'healzone') { f.tick -= dt; if (f.tick <= 0) { f.tick = 0.5; if (Math.hypot(P.x - f.x, P.y - f.y) < f.r && P.hp < G.st.hp && P.hp > 0) { const h = Math.max(1, Math.round(G.st.hp * 0.02 * healK())); P.hp = Math.min(G.st.hp, P.hp + h); addText(P.x, P.y - 30, '+' + h, 'heal'); } } }
    else if (f.k === 'reel') { const e = f.ent; if (e && !e.dead) { const p = Math.min(1, f.t / f.dur), k = e.boss ? 0.35 : 1, d = Math.hypot(e.x - P.x, e.y - P.y), want = e.boss ? Math.max(30, d - 50) : 16; if (d > want) { const nd = d + (want - d) * Math.min(1, p * k + dt * 6 * k), a = Math.atan2(e.y - P.y, e.x - P.x); e.x = P.x + Math.cos(a) * nd; e.y = P.y + Math.sin(a) * nd; } } }
  }
  trSet(kT);
  if (jSysOn('mind')) {
    for (const e of G.enemies) { if (e.dead) continue; if (e.stun > 0) e.mindSt = 1; else if (e.mindSt) { e.mindSt = 0; mindAfter(e); } }
    const L = G.fx.find(f => f.k === 'jlink'); if (L) { L.ents = L.ents.filter(e => !e.dead && !e.gone); if (!L.ents.length) L.t = L.dur; L.tick -= dt; if (L.tick <= 0) { L.tick = 0.5; const n = L.ents.length < (L.cap || 8) && G.enemies.find(e => !e.dead && e.spawnT <= 0 && !L.ents.includes(e) && L.ents.some(q => Math.hypot(q.x - e.x, q.y - e.y) < 46)); if (n) { L.ents.push(n); G.fx.push({ k: 'ring', x: n.x, y: n.y - 6, r: 14, col: '#ff6fae', t: 0, dur: 0.35 }); } } }
  }
  // 새신부 서약: 보호막이 없으면 12초 뒤 다시 생김
  if (jSysOn('bride')) { if (!(P.shield > 0)) { P.vowT = (P.vowT || 0) + dt; if (P.vowT >= 12 || P.shieldMax == null) { P.vowT = 0; P.shield = P.shieldMax = Math.round(G.st.hp * 0.15 * healK()); G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 22, col: '#ffd1e6', t: 0, dur: 0.4 }); } } }
  else P.shield = 0;
}
/** 맞기 전 (hurtPlayer): 서약 보호막이 먼저 받음. 남은 피해를 돌려줌 */
export function jobAbsorb(dmg) {
  const P = G.P; if (!jSysOn('bride')) return dmg;
  if (!(P.shield > 0)) { P.vowT = (P.vowT || 0) + 1; return dmg; }
  const ab = Math.min(P.shield, dmg); P.shield -= ab; addText(P.x + 6, P.y - 30, '-' + ab, 'mana');
  if (P.shield <= 0) { P.shield = 0; P.vowT = 0; burst(P.x, P.y - 10, '#ffd1e6', 10, 70); sfx('hit'); }
  return dmg - ab;
}
/** 적이 맞은 뒤 (dealDamage): 버그 스택·결재 도장·응원 콤보·손맛 게이지. o.hee = 희수 기본 공격 */
export function jobOnHit(e, dmg, o, T) { // T = 이 피해의 스킬 강화
  if (o.jobFx || !jobOn()) return; const j = jobOf(G.pd), P = G.P;
  if (j === 'dev') {
    if (e.dead) return; e.bug = (e.bug || 0) + 1; if (e.bug < 5) return; e.bug = 0;
    const a = G.st.atk * (G.st.skillMul || 1) * (T ? T.d : 1); word(e.x, e.y - e.h - 10, tt('play/jobskill.27'), '#6fe0a0', 1.4); G.fx.push({ k: 'ring', x: e.x, y: e.y - 6, r: 28, col: '#6fe0a0', t: 0, dur: 0.4 }); burst(e.x, e.y - e.h / 2, '#6fe0a0', 10, 80);
    dealDamage(e, a * 2.5, { jobFx: 1 }); for (const n of G.enemies) { if (n === e || n.dead || n.spawnT > 0) continue; if (Math.hypot(n.x - e.x, n.y - e.y) < 28 + n.r) dealDamage(n, a * 1.2, { jobFx: 1 }); }
  } else if (j === 'career') {
    if (!o.hee || Math.random() >= 0.15) return;
    word(e.x, e.y - e.h - 10, tt('play/jobskill.28'), '#c0306a', 1.1); if (!e.dead) dealDamage(e, dmg * 0.6, { jobFx: 1, noCrit: true }); jAddGold(e, e.boss ? 0.02 : 0.25);
  } else if (j === 'cheer') {
    if (!o.hee && !o.sk) return; P.combo = (P.combo || 0) + 1; if (P.combo < 12) return; P.combo = 0;
    const B = G.bori; if (!B || B.hidden) { P.buffs.selfcheer = { name: tt('play/jobskill.35'), t: 4, atk: 0.2, quiet: 1 }; calcStats(); word(P.x, P.y - 30, tt('play/jobskill.36'), '#e8414f', 1.1); return; } // 보리가 없으면(5장 등) 희수 셀프 응원
    B.barkCd = 0; B.zoomCd = 0; B.jump = 0.3; bubble(B, choice([tt('play/jobskill.29'), tt('play/jobskill.30'), tt('play/jobskill.31')]), 1); word(B.x, B.y - 24, tt('play/jobskill.32'), '#e8414f', 1.1);
  } else if (j === 'mind') { mindShare(e, dmg, o);
  } else if (j === 'fish') {
    if (!(e.boss || e.elite)) return;
    if ((P.taste || 0) >= 100) { P.taste = 0; const a = G.st.atk * (G.st.skillMul || 1); word(e.x, e.y - e.h - 12, tt('play/jobskill.33'), '#ffd84a', 2.2); G.shake = 6; G.hitstop = 0.08; sfx('crit'); burst(e.x, e.y - e.h / 2, '#ffd84a', 16, 110); if (!e.dead) dealDamage(e, a * 6, { jobFx: 1 }); jAddGold(e, e.boss ? 0.6 : 2); return; }
    P.taste = Math.min(100, (P.taste || 0) + (e.boss ? 4 : 2) * rand(0.8, 1.2)); if (P.taste >= 100) word(P.x, P.y - 36, tt('play/jobskill.34'), '#ffd84a', 1.3);
  }
}
/** 기본 공격 속도·이동 배수 (야근 모드·퇴근 후 피곤) — buffs 의 rate·spd */
/** 스킬 쿨타임 도는 속도 (커리어우먼 야근 모드 2배) — buffs 의 cdr */
export function jobCdRate() { const P = G.P; let r = 0; for (const k in (P && P.buffs) || {}) r += P.buffs[k].cdr || 0; return 1 + r; }
export function jobRate() { const P = G.P; let r = 0; for (const k in (P && P.buffs) || {}) r += P.buffs[k].rate || 0; return 1 + r; }
export function jobSpd() { const P = G.P; let r = 0; for (const k in (P && P.buffs) || {}) r += P.buffs[k].spd || 0; return Math.max(0.3, 1 + r); }
