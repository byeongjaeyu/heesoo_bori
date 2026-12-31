// ===================== 필드: 스킬 =====================
// ---------- skills ----------


import { angDiff, choice, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { SKILLS } from '../core/data.js';
import { G } from '../core/state.js';
import { saveGame, sk } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { bubble, burst, collide, dealDamage, dirOf, nearestEnemy, word } from './player.js';
import { toast } from '../ui/dialog.js';
import { guideEv } from '../features/guide.js';
import { skCd, skMp, trMods } from '../core/trait.js';
import { trAfter, trCast } from './trait.js';
import { tt } from '../sys/i18n.js';
import { skEvo, skEvoOpen } from '../core/chapter.js';
import { JF_COL, jobForm } from '../core/job.js';
import { jobFormCast, jobUltStart, jobUltTick } from './jobform.js';
import { thirdCast } from './third.js';
import { boriCast, boriUltStart, boriUltTick } from './borimode.js';
import { BORI_COL } from '../core/bori.js';

/** 「배우기」라고 쓰인 스킬 버튼을 누르면 그 자리에서 배움 (12/22, 예전엔 경고만 나와서 메뉴를 찾아야 했음) */
export function learnNow(id) {
  const pd = G.pd, S = SKILLS[id]; if (G.pvp || pd.sp <= 0 || pd.lv < S.req || sk(id)) return false;
  pd.sp--; pd.skills[id] = 1; calcStats(); sfx('lvl'); G.fx.push({ k: 'lvl', x: G.P.x, y: G.P.y, t: 0, dur: 0.9 });
  toast(tt('play/skills.24', { name: (jobForm(pd, id) || S).name }), 'item r2'); saveGame(); return true;
}
export function trySkill(id) {
  const lv = sk(id), S = SKILLS[id], P = G.P;
  if (!lv && learnNow(id)) return;
  if (!lv) { toast(tt('play/skills.1', { name: (jobForm(G.pd, id) || S).name }), 'warn'); sfx('warn'); return; }
  if ((P.cds[id] || 0) > 0) return;
  const mp = skMp(G.pd, id), T = trMods(G.pd, id); // 스킬 강화 (12/26, core/trait.js)
  if (P.mp < mp) { toast(tt('play/skills.2'), 'warn'); sfx('warn'); return; }
  P.mp -= mp; P.cds[id] = skCd(G.pd, id, lv); P.idleT = 0;
  const keepAtk = G.st.atk, form = jobForm(G.pd, id), ev = skEvoOpen(G.pd, id); G.st.atk = Math.round(keepAtk * (G.st.skillMul || 1));
  try {
    if (form && form.bori) { if (id === 'menhera') { CAST.menhera(lv); boriUltStart(ev); } else boriCast(id, lv, ev); } // 9장 마지막: 보리 기술 (play/borimode.js)
    else if (form && id === 'menhera') { CAST.menhera(lv); jobUltStart(ev, T); } // 직업 필살기 (12/22, play/jobform.js)
    else if (form) trCast(T, () => { jobFormCast(id, lv, ev, T); thirdCast(id, lv, ev, T); });
    else (skEvo(G.pd, id) && EVO_CAST[id] ? EVO_CAST[id] : CAST[id])(lv);
  } finally { G.st.atk = keepAtk; }
  if (form && !form.bori) trAfter(T, id, id === 'menhera' ? null : (k, T2) => { const a = G.st.atk; G.st.atk = Math.round(a * (G.st.skillMul || 1) * k); try { jobFormCast(id, lv, ev, T2); } finally { G.st.atk = a; } });
  guideEv('skill:' + id);
}
/** 가까운 적 쪽으로 몸을 돌리고 그 각도 */
export function aimNearest(range) { const P = G.P; const t = nearestEnemy(P.x, P.y - 6, range); if (t) { const a = Math.atan2((t.y - t.h * 0.35) - (P.y - 8), t.x - P.x); P.fx = Math.cos(a); P.fy = Math.sin(a); P.dir = dirOf(P.fx, P.fy); } return Math.atan2(P.fy, P.fx); }
const CAST = {
  smash(lv) {
    const P = G.P, a = aimNearest(46);
    P.x += Math.cos(a) * 7; P.y += Math.sin(a) * 7; collide(P, 5);
    P.atkAnim = 0.3; P.castT = 0.15;
    const hx = P.x + Math.cos(a) * 14, hy = P.y - 8 + Math.sin(a) * 14;
    G.fx.push({ k: 'slap', x: hx, y: hy, a, t: 0, dur: 0.45 });
    for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy); if (d < 30 + e.r && (d < e.r + 8 || angDiff(Math.atan2(dy, dx), a) < 1.3)) dealDamage(e, G.st.atk * (2.2 + 0.4 * (lv - 1)), { kb: 170, ang: a, stun: 0.6, critAdd: 0.1 }); }
    G.shake = 4; G.hitstop = 0.06; sfx('smash'); word(hx, hy - 10, tt('play/skills.3'), '#ffd84a', 2.2);
  },
  nag(lv) { // 12/21 사용자 「대사 말고 악! 소리 지르며 장풍」
    const P = G.P, a0 = aimNearest(130), n = 4 + lv, spread = 0.95;
    for (let i = 0; i < n; i++) { const a = a0 - spread / 2 + spread * i / (n - 1); G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 6, dmg: G.st.atk * (0.9 + 0.15 * (lv - 1)), life: 0.95, pierce: 3, hit: new Set(), mine: true }); }
    nagShout(P, a0, false);
  },
  flash(lv) {
    const P = G.P, r = 56 + 4 * lv; P.castT = 0.45; P.dir = 'down';
    G.shake = 5; G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r, col: '#ff7ab8', t: 0, dur: 0.5 }); G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: r * 0.7, col: '#ffffff', t: 0, dur: 0.4 }); G.fx.push({ k: 'house', x: P.x, y: P.y - 26, t: 0, dur: 0.7 });
    for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; if (Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) { const st = 1.2 + 0.2 * lv; dealDamage(e, G.st.atk * (1.5 + 0.3 * (lv - 1)), { stun: st }); if (!e.dead) { e.panic = e.boss ? st * 0.35 : st; burst(e.x, e.y - e.h - 2, '#7ec8ff', 3, 30); } } }
    sfx('gohome'); word(P.x, P.y - 36, tt('play/skills.7'), '#ffd1e6', 1.5); bubble(P, choice([tt('play/skills.8'), tt('play/skills.9'), tt('play/skills.10')]), 1.3);
  },
  menhera(lv) { // 12/21 사용자 「대사 좔좔 말고 제자리에서 정신공격 폭발」 — 모았다가(0.95초) 희수 자리에서 터짐
    G.ult = { t: 0, lv, dur: 2.6, applied: false, evo: skEvo(G.pd, 'menhera') };
    if (G.ult.evo) G.ult.dur = 3.0; // 흑화: 2.45초 후폭풍
    G.pd.stats.ults++; G.P.inv = 3.2; G.P.castT = 0.95; G.P.dir = 'down'; sfx('ult');
  }
};
/** 잔소리 폭격: 「악!」 외치며 장풍 — 손앞 충격파·바람 줄 (그림 render.js fx 'nagwave') */
function nagShout(P, a, evo) {
  P.castT = 0.25; P.atkAnim = 0.25; P.x -= Math.cos(a) * 3; P.y -= Math.sin(a) * 3; collide(P, 5); // 반동
  G.fx.push({ k: 'nagwave', x: P.x + Math.cos(a) * 8, y: P.y - 12 + Math.sin(a) * 8, a, t: 0, dur: 0.4, evo });
  for (let i = 0; i < 10; i++) { const aa = a + rand(-0.6, 0.6), sp = rand(80, 160); G.parts.push({ x: P.x + Math.cos(a) * 8, y: P.y - 12 + Math.sin(a) * 8, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, life: 0.3, max: 0.3, col: evo ? '#ffd84a' : (i % 2 ? '#ff5aa8' : '#ffffff'), sz: 2, grav: 0 }); }
  G.shake = Math.max(G.shake || 0, 3); sfx('nag'); word(P.x, P.y - 30, evo ? tt('play/skills.23') : tt('play/skills.22'), evo ? '#ffd84a' : '#ff4a7a', evo ? 2.4 : 2.1);
}
/** 진화형 (11/29, core/data.js SKILL_EVO — 2장 월척 스매싱 · 3장 우천취소 · 4장 좋아무새 금지령) */
const EVO_CAST = {
  smash(lv) {
    const P = G.P, a = aimNearest(60), R = 48;
    P.x += Math.cos(a) * 7; P.y += Math.sin(a) * 7; collide(P, 5);
    P.atkAnim = 0.35; P.castT = 0.18;
    G.fx.push({ k: 'rodswing', x: P.x, y: P.y - 8, a, r: R, t: 0, dur: 0.38 });
    for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy); if (d < R + e.r && (d < e.r + 10 || angDiff(Math.atan2(dy, dx), a) < 1.7)) { dealDamage(e, G.st.atk * (2.6 + 0.5 * (lv - 1)), { kb: 200, ang: Math.atan2(dy, dx), stun: 0.8, critAdd: 0.12 }); burst(e.x, e.y - e.h / 2, '#7ec8ff', 5, 70); } }
    for (let i = 0; i < 14; i++) { const aa = a + rand(-1.6, 1.6), rr = rand(20, R); G.parts.push({ x: P.x + Math.cos(aa) * rr, y: P.y - 6 + Math.sin(aa) * rr * 0.7, vx: Math.cos(aa) * 30, vy: rand(-60, -20), life: 0.5, max: 0.5, col: i % 2 ? '#7ec8ff' : '#d6f0ff', sz: 2, grav: 160 }); }
    G.shake = 5; G.hitstop = 0.07; sfx('smash'); word(P.x + Math.cos(a) * 20, P.y - 22, tt('play/skills.16'), '#7ec8ff', 2);
  },
  flash(lv) {
    CAST.flash(lv); const P = G.P;
    G.fx.push({ k: 'raincloud', x: P.x, y: P.y, r: 64, t: 0, dur: 4, tick: 0.2, dmg: G.st.atk * 0.8 * (1 + 0.1 * lv) });
    sfx('thunder'); word(P.x, P.y - 48, tt('play/skills.17'), '#ffd84a', 1.8);
  },
  nag(lv) {
    const P = G.P, a0 = aimNearest(130), n = 4 + lv, spread = 1.05;
    for (let i = 0; i < n; i++) { const a = a0 - spread / 2 + spread * i / (n - 1); G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, r: 7, dmg: G.st.atk * (0.9 + 0.15 * (lv - 1)) * 1.2, life: 1.0, pierce: 3, hit: new Set(), mine: true, confuse: 2.5, okBird: 1 }); }
    nagShout(P, a0, true);
  }
};
/** 진화형 지속 효과 (fx.js 매 프레임): 우천취소 번개 */
export function evoUpdate(dt) {
  for (const f of G.fx) {
    if (f.k !== 'raincloud') continue; f.tick -= dt; if (f.tick > 0) continue; f.tick = 0.3;
    const ns = G.enemies.filter(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r); if (!ns.length) continue;
    const e = choice(ns); dealDamage(e, f.dmg, { stun: 0.3 }); G.fx.push({ k: 'zap', x: f.x + rand(-20, 20), y: f.y - 46, tx: e.x, ty: e.y - e.h / 2, t: 0, dur: 0.18 }); burst(e.x, e.y - e.h / 2, '#ffd84a', 5, 60); if (Math.random() < 0.3) sfx('thunder');
  }
}
export function updateUlt(dt) {
  const U = G.ult; U.t += dt;
  if (U.t < 0.95) { G.shake = Math.max(G.shake || 0, 1 + U.t * 3); if (Math.random() < dt * 40) { const a = rand(0, 6.28), r = rand(40, 90), P = G.P; G.parts.push({ x: P.x + Math.cos(a) * r, y: P.y - 10 + Math.sin(a) * r * 0.7, vx: -Math.cos(a) * r * 1.4, vy: -Math.sin(a) * r, life: 0.6, max: 0.6, col: choice(U.bori ? BORI_COL : U.job ? JF_COL[U.job] : U.evo ? ['#ff3a6a', '#7a2fc0'] : ['#b45cff', '#ff7ab8']), sz: 2, grav: 0 }); } } // 모으기: 화면 떨림·기운이 희수에게 빨려 듦
  if (U.bori) { boriUltTick(U); if (U.t >= U.dur) G.ult = null; return; }
  if (U.job) { jobUltTick(U, dt); if (U.t >= U.dur) G.ult = null; return; } // 직업 필살기는 차례표대로 (play/jobform.js)
  if (!U.applied && U.t >= 0.95) {
    U.applied = true; G.shake = 9; G.flash = 0.2;
    const dmg = U.dmg = G.st.atk * (G.st.skillMul || 1) * (10 + 5 * U.lv) * (U.evo ? 1.3 : 1), mt = U.evo ? 6 : 4; // 흑화 멘헤라(5장 진화): 피해 +30%·정신 공격 6초
    for (const e of G.enemies) { if (e.dead) continue; e.spawnT = 0; dealDamage(e, dmg, { trueDmg: true, confuse: mt, col: 'mental', noCrit: true }); if (!e.dead) e.mental = mt; }
    const P = G.P; for (let i = 0; i < 40; i++) { const a = rand(0, 6.28), sp = rand(120, 320); G.parts.push({ x: P.x, y: P.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, life: rand(0.6, 1.1), max: 1.1, col: U.evo ? choice(['#ff3a6a', '#7a2fc0', '#2a0838']) : choice(['#b45cff', '#ff7ab8', '#ffb3d9']), sz: 3, grav: 0, heart: i % 3 === 0 }); } // 희수 자리에서 사방으로
  }
  if (U.evo && U.applied && !U.after && U.t >= 2.45) { // 흑화 멘헤라 후폭풍
    U.after = true; G.shake = 8; G.flash = 0.15; sfx('ult');
    for (const e of G.enemies) { if (e.dead) continue; dealDamage(e, U.dmg * 0.6, { trueDmg: true, confuse: 3, col: 'mental', noCrit: true }); }
    for (let i = 0; i < 30; i++) { const a = rand(0, 6.28), sp = rand(140, 340); G.parts.push({ x: G.P.x, y: G.P.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, life: rand(0.5, 1), max: 1, col: choice(['#7a2fc0', '#ff3a6a', '#2a0838']), sz: 3, grav: 0, heart: i % 3 === 0 }); }
  }
  if (U.t >= U.dur) G.ult = null;
}
