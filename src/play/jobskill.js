// ===================== 필드: 직업 전용 스킬 · 전용 시스템 · 특성 트리 =====================
// 직업마다 버튼 하나(#bJob, 키 H/5) + 전용 시스템 + 3갈래 패시브 특성 트리(pd.jobTal).
// PvP에서도 직업 스킬·시스템·특성이 모두 동작(광장만 제외).

import { choice, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { JOB_SK, jobOf, jobTalOf } from '../core/job.js';
import { calcStats } from '../core/items.js';
import { loopMul } from '../core/loop.js';
import { addText, bubble, burst, dealDamage, dirOf, word } from './player.js';
import { toast } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';

/** 지금 직업 스킬을 쓸 수 있는 곳인지 (광장만 제외 — PvP 포함 활성화) */
export const jobOn = () => !!(G.pd && G.P && !G.plaza && jobOf(G.pd));
/** 직업 전용 시스템이 도는지 */
const jSysOn = j => jobOn() && jobOf(G.pd) === j;
const jTal = () => (G.pd ? jobTalOf(G.pd) : null);

export function tryJob() {
  const P = G.P, pd = G.pd, j = jobOf(pd);
  if (!j) { toast(tt('play/jobskill.1'), 'warn'); sfx('warn'); return; }
  if (G.plaza) { toast(tt('play/jobskill.2'), 'warn'); sfx('warn'); return; }
  const S = JOB_SK[j]; if ((P.cds.job || 0) > 0) return;
  if (P.mp < S.mp) { toast(tt('play/skills.2'), 'warn'); sfx('warn'); return; }
  const cdBase = (j === 'fish' && jTal() === 'c') ? Math.max(4, S.cd - 3) : S.cd;
  P.mp -= S.mp; P.cds.job = cdBase * ((G.st && G.st.cdMul) || 1); P.idleT = 0;
  JCAST[j](Math.round(G.st.atk * (G.st.skillMul || 1)));
}
/** 자동사냥: 지금 쓰면 좋은지 */
export function jobAutoWant(tgt, d, near, bossNear, hpR) {
  const P = G.P, j = jobOn() && jobOf(G.pd); if (!j) return false;
  const S = JOB_SK[j]; if ((P.cds.job || 0) > 0 || P.mp < S.mp || P.castT > 0) return false;
  if (j === 'dev') return d < 110 && (near(120) >= 3 || bossNear || tgt.elite);
  if (j === 'career') return d < 90 && (near(120) >= 4 || bossNear);
  if (j === 'cheer') return bossNear || near(120) >= 5;
  if (j === 'bride') return d < 120 && (hpR < 0.7 || bossNear || near(100) >= 5);
  if (j === 'fish') return !!jPickFish(170);
  return false;
}

function jNearest(x, y, r) { let b = null, bd = r; for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; }
function jFace(t) { const P = G.P; if (!t) return; const a = Math.atan2(t.y - P.y, t.x - P.x); P.fx = Math.cos(a); P.fy = Math.sin(a); P.dir = dirOf(P.fx, P.fy); }
function jPickFish(r) { const P = G.P; let b = null, bs = -1; for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > r) continue; const s = (e.boss ? 1000 : e.elite ? 500 : 0) + d; if (s > bs) { bs = s; b = e; } } return b; }
/** 그 적 한 마리 기준 골드 (회차·골드 배수 반영) */
function jGoldOf(e, k) { const m = e.m.gold || [0, 0]; return Math.max(1, Math.round((m[0] + m[1]) / 2 * G.st.goldMul * loopMul().gold * k)); }
export function jobAddGold(e, k) { if (G.raid || G.pvp) return; const g = jGoldOf(e, k); G.pd.gold += g; addText(e.x, e.y - e.h - 12, '+' + g + 'G', 'gold'); }

/** 개발자 버그 스택 부여 및 크래시 폭발 (특성 b: 4스택 발동·피해 +35%) */
export function jobBugStack(e, n = 1, forceCrash = false) {
  if (!e || e.dead) return false;
  const tal = jTal(), need = tal === 'b' ? 4 : 5;
  e.bug = (e.bug || 0) + n;
  if (!forceCrash && e.bug < need) return false;
  e.bug = 0;
  const mul = tal === 'b' ? 1.35 : 1;
  const a = G.st.atk * (G.st.skillMul || 1) * mul;
  word(e.x, e.y - e.h - 10, tt('play/jobskill.27'), '#6fe0a0', 1.45);
  G.fx.push({ k: 'ring', x: e.x, y: e.y - 6, r: 30, col: '#6fe0a0', t: 0, dur: 0.4 });
  burst(e.x, e.y - e.h / 2, '#6fe0a0', 10, 80);
  dealDamage(e, a * 2.5, { jobFx: 1 });
  for (const o of G.enemies) { if (o === e || o.dead || o.spawnT > 0) continue; if (Math.hypot(o.x - e.x, o.y - e.y) < 30 + o.r) dealDamage(o, a * 1.2, { jobFx: 1 }); }
  return true;
}

/** 새신부 서약 보호막 충전 (pct: 0~1 비율 추가) */
export function jobShieldFill(pct = 1) {
  const P = G.P; if (!P || !G.st) return;
  const maxS = Math.round(G.st.hp * (jTal() === 'a' ? 0.25 : 0.15));
  P.shieldMax = maxS;
  P.shield = Math.min(maxS, Math.round((P.shield || 0) + maxS * pct));
  P.vowT = 0;
  G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 24, col: '#ffd1e6', t: 0, dur: 0.4 });
}

/** 응원단장 응원 콤보 충전 (특성 a: 8타 폭주) */
export function jobCheerCombo(n = 1) {
  const P = G.P; if (!P) return;
  const need = jTal() === 'a' ? 8 : 12;
  P.combo = (P.combo || 0) + n;
  if (P.combo < need) return;
  P.combo = 0;
  const B = G.bori; if (!B || B.hidden) return;
  B.barkCd = 0; B.zoomCd = 0; B.jump = 0.35;
  bubble(B, choice([tt('play/jobskill.29'), tt('play/jobskill.30'), tt('play/jobskill.31')]), 1);
  word(B.x, B.y - 24, tt('play/jobskill.32'), '#e8414f', 1.15);
}

/** 낚시왕 손맛 게이지 충전 */
export function jobTasteAdd(amt) {
  const P = G.P; if (!P) return;
  const prev = P.taste || 0;
  P.taste = Math.min(100, prev + amt * (jTal() === 'b' ? 2 : 1));
  if (prev < 100 && P.taste >= 100) word(P.x, P.y - 36, tt('play/jobskill.34'), '#ffd84a', 1.35);
}

/** 개발자 터렛 소환 공용 함수 (특성 a: 지속 12초 · 발사 0.32초 · 최대 2대) */
export function jobSpawnTurret(x, y, dur, dmg) {
  const tal = jTal(), maxT = tal === 'a' ? 2 : 1;
  const existing = G.fx.filter(f => f.k === 'turret');
  if (existing.length >= maxT) existing[0].t = existing[0].dur;
  G.fx.push({ k: 'turret', x, y, t: 0, dur: tal === 'a' ? dur + 4 : dur, shotT: 0.2, rate: tal === 'a' ? 0.32 : 0.45, dmg });
}

const JCAST = {
  dev(atk) {
    const P = G.P; jFace(jNearest(P.x, P.y, 140)); P.castT = 0.25; P.atkAnim = 0.2;
    jobSpawnTurret(P.x + P.fx * 10, P.y + P.fy * 6 + 2, 8, atk * 0.9);
    sfx('pop'); word(P.x, P.y - 34, tt('play/jobskill.3'), '#6fe0a0', 1.6); bubble(P, choice([tt('play/jobskill.4'), tt('play/jobskill.5'), tt('play/jobskill.6')]), 1.4);
  },
  career() {
    const P = G.P; delete P.buffs.tired;
    const noTired = jTal() === 'a';
    P.buffs.overtime = { name: tt('play/jobskill.7'), t: 10, rate: 1, spd: 0.3, crit: 0, after: noTired ? null : { id: 'tired', name: tt('play/jobskill.8'), t: 2, spd: -0.4 } }; calcStats();
    G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 30, col: '#c0306a', t: 0, dur: 0.45 });
    sfx('lvl'); word(P.x, P.y - 34, tt('play/jobskill.9'), '#ff7ab8', 1.6); bubble(P, choice([tt('play/jobskill.10'), tt('play/jobskill.11'), tt('play/jobskill.12')]), 1.4);
  },
  cheer() {
    const P = G.P, B = G.bori && !G.bori.hidden ? G.bori : null;
    const dur = jTal() === 'b' ? 14 : 10;
    P.buffs.chant = { name: tt('play/jobskill.13'), t: dur, bori: 1, buddy: 1, atk: B ? 0 : 0.3 }; calcStats();
    G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 44, col: '#e8414f', t: 0, dur: 0.5 });
    sfx('ult'); word(P.x, P.y - 34, tt('play/jobskill.14'), '#e8414f', 1.8); bubble(P, choice([tt('play/jobskill.15'), tt('play/jobskill.16'), tt('play/jobskill.17')]), 1.4);
    if (B) { bubble(B, tt('play/jobskill.18'), 1.2); B.jump = 0.4; }
  },
  bride(atk) {
    const P = G.P, t = jNearest(P.x, P.y, 140); jFace(t);
    const tx = t ? t.x : P.x + P.fx * 50, ty = t ? t.y : P.y + P.fy * 50; P.castT = 0.25; P.atkAnim = 0.25;
    G.fx.push({ k: 'bouquet', x: P.x, y: P.y - 12, tx, ty, t: 0, dur: 0.4, onEnd() {
      G.fx.push({ k: 'ring', x: tx, y: ty - 4, r: 42, col: '#ff9fcf', t: 0, dur: 0.5 }); burst(tx, ty - 6, '#ffb3d9', 14, 90); burst(tx, ty - 6, '#ffffff', 6, 60);
      for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; if (Math.hypot(e.x - tx, e.y - ty) < 42 + e.r) dealDamage(e, atk * 2.2, { kb: 90, ang: Math.atan2(e.y - ty, e.x - tx) }); }
      G.fx.push({ k: 'healzone', x: tx, y: ty, r: 44, t: 0, dur: 6, tick: 0 }); sfx('ding');
    } });
    sfx('swing'); bubble(P, choice([tt('play/jobskill.19'), tt('play/jobskill.20'), tt('play/jobskill.21')]), 1.3);
  },
  fish(atk) {
    const P = G.P, e = jPickFish(180);
    if (!e) { word(P.x, P.y - 34, tt('play/jobskill.22'), '#7ec8ff', 1.2); P.cds.job = 1; return; }
    jFace(e); P.castT = 0.3; P.atkAnim = 0.3;
    G.fx.push({ k: 'reel', ent: e, x: P.x, y: P.y, t: 0, dur: 0.35, sx: e.x, sy: e.y, onEnd() {
      if (e.dead) return; dealDamage(e, atk * 2.4, { stun: 1.5, kb: 0 });
      burst(e.x, e.y - e.h / 2, '#7ec8ff', 10, 80); G.shake = Math.max(G.shake, 4); G.hitstop = 0.05;
    } });
    sfx('smash'); word(P.x, P.y - 34, tt('play/jobskill.23'), '#7ec8ff', 1.8); bubble(P, choice([tt('play/jobskill.24'), tt('play/jobskill.25'), tt('play/jobskill.26')]), 1.3);
  }
};

/** 매 프레임 (fx.js update): 터렛 발사·부케 장판 회복·챔질 끌어당기기·서약 보호막 */
export function jobUpdate(dt) {
  const P = G.P; if (!P) return;
  for (const f of G.fx) {
    if (f.k === 'turret') { f.shotT -= dt; if (f.shotT <= 0) { const t = jNearest(f.x, f.y, 150); if (t) { f.shotT = f.rate || 0.45; const a = Math.atan2((t.y - t.h * 0.4) - (f.y - 10), t.x - f.x); f.a = a; G.projs.push({ k: 'bolt', x: f.x, y: f.y - 10, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 4, dmg: f.dmg, life: 0.8, pierce: 1, hit: new Set(), mine: true, rot: 0, slow: 0.01 }); if (Math.random() < 0.3) sfx('swing'); } else f.shotT = 0.15; } }
    else if (f.k === 'healzone') { f.tick -= dt; if (f.tick <= 0) { f.tick = 0.5; if (Math.hypot(P.x - f.x, P.y - f.y) < f.r && P.hp < G.st.hp && P.hp > 0) { const rate = jTal() === 'c' ? 0.04 : 0.02; const h = Math.max(1, Math.round(G.st.hp * rate)); P.hp = Math.min(G.st.hp, P.hp + h); addText(P.x, P.y - 30, '+' + h, 'heal'); } } }
    else if (f.k === 'reel') { const e = f.ent; if (e && !e.dead) { const p = Math.min(1, f.t / f.dur), k = e.boss ? 0.35 : 1, d = Math.hypot(e.x - P.x, e.y - P.y), want = e.boss ? Math.max(30, d - 50) : 16; if (d > want) { const nd = d + (want - d) * Math.min(1, p * k + dt * 6 * k), a = Math.atan2(e.y - P.y, e.x - P.x); e.x = P.x + Math.cos(a) * nd; e.y = P.y + Math.sin(a) * nd; } } }
  }
  // 새신부 서약: 보호막이 없으면 12초(불사 특성 8초) 뒤 다시 생김
  if (jSysOn('bride')) {
    const cd = jTal() === 'a' ? 8 : 12, ratio = jTal() === 'a' ? 0.25 : 0.15;
    if (!(P.shield > 0)) { P.vowT = (P.vowT || 0) + dt; if (P.vowT >= cd || P.shieldMax == null) { P.vowT = 0; P.shield = P.shieldMax = Math.round(G.st.hp * ratio); G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 22, col: '#ffd1e6', t: 0, dur: 0.4 }); } }
  }
  else P.shield = 0;
}
/** 맞기 전 (hurtPlayer): 서약 보호막이 먼저 받음 (가시 부케 특성 시 꽃잎 반사 폭발). 남은 피해를 돌려줌 */
export function jobAbsorb(dmg) {
  const P = G.P; if (!jSysOn('bride')) return dmg;
  if (!(P.shield > 0)) { P.vowT = (P.vowT || 0) + 1; return dmg; }
  const ab = Math.min(P.shield, dmg); P.shield -= ab; addText(P.x + 6, P.y - 30, '-' + ab, 'mana');
  if (jTal() === 'b' && ab > 0) {
    G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 46, col: '#ff9fcf', t: 0, dur: 0.35 });
    burst(P.x, P.y - 10, '#ffb3d9', 10, 80);
    for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; if (Math.hypot(e.x - P.x, e.y - P.y) < 46 + e.r) dealDamage(e, G.st.atk * 1.8, { jobFx: 1, kb: 60, ang: Math.atan2(e.y - P.y, e.x - P.x) }); }
  }
  if (P.shield <= 0) { P.shield = 0; P.vowT = 0; burst(P.x, P.y - 10, '#ffd1e6', 10, 70); sfx('hit'); }
  return dmg - ab;
}
/** 적이 맞은 뒤 (dealDamage): 버그 스택·결재 도장·응원 콤보·손맛 게이지. o.hee = 희수 기본 공격 */
export function jobOnHit(e, dmg, o) {
  if (o.jobFx || !jobOn()) return; const j = jobOf(G.pd), P = G.P, tal = jTal();
  if (j === 'dev') {
    if (e.dead) return;
    jobBugStack(e, 1, false);
  } else if (j === 'career') {
    const rate = tal === 'b' ? 0.25 : 0.15;
    if (!o.hee || Math.random() >= rate) return;
    word(e.x, e.y - e.h - 10, tt('play/jobskill.28'), '#c0306a', 1.1); if (!e.dead) dealDamage(e, dmg * 0.6, { jobFx: 1, noCrit: true }); jobAddGold(e, e.boss ? 0.02 : 0.25);
  } else if (j === 'cheer') {
    if (!o.hee && !o.sk) return;
    jobCheerCombo(1);
  } else if (j === 'fish') {
    const okMob = e.boss || e.elite || tal === 'b';
    if (!okMob) return;
    if ((P.taste || 0) >= 100) {
      P.taste = 0; const mul = tal === 'a' ? 8.4 : 6;
      const a = G.st.atk * (G.st.skillMul || 1); word(e.x, e.y - e.h - 12, tt('play/jobskill.33'), '#ffd84a', 2.2); G.shake = 6; G.hitstop = 0.08; sfx('crit'); burst(e.x, e.y - e.h / 2, '#ffd84a', 16, 110);
      if (!e.dead) dealDamage(e, a * mul, { jobFx: 1 }); jobAddGold(e, e.boss ? 0.6 : 2); return;
    }
    const base = e.boss ? 4 : e.elite ? 2 : 1.5;
    jobTasteAdd(base * rand(0.8, 1.2));
  }
}
/** 기본 공격 속도·이동 배수 (야근 모드·퇴근 후 피곤·보리 합동기 버프) — buffs 의 rate·spd */
export function jobRate() { const P = G.P; let r = 0; for (const k in (P && P.buffs) || {}) r += P.buffs[k].rate || 0; return 1 + r; }
export function jobSpd() { const P = G.P; let r = 0; for (const k in (P && P.buffs) || {}) r += P.buffs[k].spd || 0; return Math.max(0.3, 1 + r); }
