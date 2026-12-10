// ===================== 필드: 스킬 (기본 4스킬 · 챕터 진화 · 5대 직업 4스킬 전면 리워크) =====================
// ---------- skills ----------

import { VH, VW } from '../sys/dom.js';
import { angDiff, choice, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { MENHERA_LINES, NAG_WORDS, SKILLS } from '../core/data.js';
import { G } from '../core/state.js';
import { sk } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { jobOf } from '../core/job.js';
import { addText, bubble, burst, collide, dealDamage, dirOf, nearestEnemy, word } from './player.js';
import { jobAddGold, jobBugStack, jobCheerCombo, jobShieldFill, jobSpawnTurret, jobTasteAdd } from './jobskill.js';
import { boriChargeBond } from './bori.js';
import { toast } from '../ui/dialog.js';
import { guideEv } from '../features/guide.js';
import { tt } from '../sys/i18n.js';
import { skEvo } from '../core/chapter.js';

export function trySkill(id) {
  const lv = sk(id), S = SKILLS[id], P = G.P;
  if (!lv) { toast(tt('play/skills.1', { name: S.name }), 'warn'); sfx('warn'); return; }
  if ((P.cds[id] || 0) > 0) return;
  if (P.mp < S.mp) { toast(tt('play/skills.2'), 'warn'); sfx('warn'); return; }
  P.mp -= S.mp; P.cds[id] = S.cd(lv) * ((G.st && G.st.cdMul) || 1); P.idleT = 0;
  const keepAtk = G.st.atk;
  G.st.atk = Math.round(keepAtk * (G.st.skillMul || 1));
  const j = jobOf(G.pd), evo = skEvo(G.pd, id);
  try {
    if (j && JOB_CAST[j] && JOB_CAST[j][id]) JOB_CAST[j][id](lv, evo);
    else (evo && EVO_CAST[id] ? EVO_CAST[id] : CAST[id])(lv);
  } finally { G.st.atk = keepAtk; }
  guideEv('skill:' + id);
}

function aimNearest(range) { const P = G.P; const t = nearestEnemy(P.x, P.y - 6, range); if (t) { const a = Math.atan2((t.y - t.h * 0.35) - (P.y - 8), t.x - P.x); P.fx = Math.cos(a); P.fy = Math.sin(a); P.dir = dirOf(P.fx, P.fy); } return Math.atan2(P.fy, P.fx); }
const ULT_SLOTS = [[0.3, 0.19], [0.7, 0.215], [0.28, 0.45], [0.72, 0.5], [0.3, 0.58], [0.7, 0.65], [0.3, 0.73], [0.68, 0.8]];

function startUlt(lv, job, evo, linesArr) {
  const src = (linesArr && linesArr.length ? linesArr : MENHERA_LINES).slice().sort(() => Math.random() - 0.5).slice(0, 8);
  G.ult = { t: 0, lv, dur: 3.0, applied: false, evo: !!evo, job: job || null, lines: src.map((txt, i) => { const sl = ULT_SLOTS[i]; return { txt, x: sl[0] + rand(-0.06, 0.06), y: sl[1] + rand(-0.02, 0.02), d: 0.15 + i * 0.13, rot: rand(-0.14, 0.14), s: rand(0.9, 1.12) }; }) };
  G.pd.stats.ults++; G.P.inv = 3.2; G.P.castT = 0.9; sfx('ult');
}

const CAST = {
  smash(lv) {
    const P = G.P, a = aimNearest(46);
    P.x += Math.cos(a) * 7; P.y += Math.sin(a) * 7; collide(P, 5);
    P.atkAnim = 0.3; P.castT = 0.15;
    const hx = P.x + Math.cos(a) * 14, hy = P.y - 8 + Math.sin(a) * 14;
    G.fx.push({ k: 'slap', x: hx, y: hy, a, t: 0, dur: 0.45 });
    for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy); if (d < 30 + e.r && (d < e.r + 8 || angDiff(Math.atan2(dy, dx), a) < 1.3)) dealDamage(e, G.st.atk * (2.2 + 0.4 * (lv - 1)), { kb: 170, ang: a, stun: 0.6, critAdd: 0.1, sk: 1 }); }
    G.shake = 4; G.hitstop = 0.06; sfx('smash'); word(hx, hy - 10, tt('play/skills.3'), '#ffd84a', 2.2);
  },
  nag(lv) {
    const P = G.P, a0 = aimNearest(130), n = 4 + lv, spread = 0.95;
    for (let i = 0; i < n; i++) { const a = a0 - spread / 2 + spread * i / (n - 1); G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 6, dmg: G.st.atk * (0.9 + 0.15 * (lv - 1)), life: 0.95, pierce: 3, hit: new Set(), word: choice(NAG_WORDS), mine: true, sk: 1 }); }
    P.castT = 0.2; P.atkAnim = 0.2; sfx('nag'); bubble(P, choice([tt('play/skills.4'), tt('play/skills.5'), tt('play/skills.6')]), 1.2);
  },
  flash(lv) {
    const P = G.P, r = 56 + 4 * lv; P.castT = 0.45; P.dir = 'down';
    G.shake = 5; G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r, col: '#ff7ab8', t: 0, dur: 0.5 }); G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: r * 0.7, col: '#ffffff', t: 0, dur: 0.4 }); G.fx.push({ k: 'house', x: P.x, y: P.y - 26, t: 0, dur: 0.7 });
    for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; if (Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) { const st = 1.2 + 0.2 * lv; dealDamage(e, G.st.atk * (1.5 + 0.3 * (lv - 1)), { stun: st, sk: 1 }); if (!e.dead) { e.panic = e.boss ? st * 0.35 : st; burst(e.x, e.y - e.h - 2, '#7ec8ff', 3, 30); } } }
    sfx('gohome'); word(P.x, P.y - 36, tt('play/skills.7'), '#ffd1e6', 1.5); bubble(P, choice([tt('play/skills.8'), tt('play/skills.9'), tt('play/skills.10')]), 1.3);
  },
  menhera(lv) { startUlt(lv, null, skEvo(G.pd, 'menhera'), MENHERA_LINES); }
};

const OK_WORDS = [tt('play/skills.11'), tt('play/skills.12'), tt('play/skills.13'), tt('play/skills.14'), tt('play/skills.15')];
/** 진화형 (전직 전 기본형 진화) */
const EVO_CAST = {
  smash(lv) {
    const P = G.P, a = aimNearest(60), R = 48;
    P.x += Math.cos(a) * 7; P.y += Math.sin(a) * 7; collide(P, 5);
    P.atkAnim = 0.35; P.castT = 0.18;
    G.fx.push({ k: 'rodswing', x: P.x, y: P.y - 8, a, r: R, t: 0, dur: 0.38 });
    for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy); if (d < R + e.r && (d < e.r + 10 || angDiff(Math.atan2(dy, dx), a) < 1.7)) { dealDamage(e, G.st.atk * (2.6 + 0.5 * (lv - 1)), { kb: 200, ang: Math.atan2(dy, dx), stun: 0.8, critAdd: 0.12, sk: 1 }); burst(e.x, e.y - e.h / 2, '#7ec8ff', 5, 70); } }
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
    for (let i = 0; i < n; i++) { const a = a0 - spread / 2 + spread * i / (n - 1); G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, r: 7, dmg: G.st.atk * (0.9 + 0.15 * (lv - 1)) * 1.2, life: 1.0, pierce: 3, hit: new Set(), word: choice(OK_WORDS), mine: true, confuse: 2.5, okBird: 1, sk: 1 }); }
    P.castT = 0.2; P.atkAnim = 0.2; sfx('nag'); bubble(P, choice([tt('play/skills.18'), tt('play/skills.19'), tt('play/skills.20')]), 1.3);
  }
};

// ===================== 5대 직업 기본 4스킬 전면 리워크 =====================
const DEV_WORDS = ['NullPtr!', '404!', 'LGTM?', 'PR Reject!', 'SegFault!', 'git -f!']; // i18n-keep
const JOB_WORDS = {
  career: [tt('play/skills.30'), tt('play/skills.31'), tt('play/skills.32'), tt('play/skills.33')],
  cheer:  [tt('play/skills.34'), tt('play/skills.35'), tt('play/skills.36'), tt('play/skills.37')],
  bride:  [tt('play/skills.38'), tt('play/skills.39'), tt('play/skills.40'), tt('play/skills.41')],
  fish:   [tt('play/skills.42'), tt('play/skills.43'), tt('play/skills.44'), tt('play/skills.45')]
};
const JOB_ULT_LINES = {
  dev:    [tt('play/skills.46'), tt('play/skills.47'), tt('play/skills.48'), tt('play/skills.49'), 'HTTP 500!', 'rm -rf?!', 'OOM Killed!', 'Hotfix!!'], // i18n-keep
  career: [tt('play/skills.50'), tt('play/skills.51'), tt('play/skills.52'), tt('play/skills.53'), tt('play/skills.54'), tt('play/skills.55'), tt('play/skills.56'), tt('play/skills.57')],
  cheer:  [tt('play/skills.58'), tt('play/skills.59'), tt('play/skills.60'), tt('play/skills.61'), tt('play/skills.62'), tt('play/skills.63'), tt('play/skills.64'), tt('play/skills.65')],
  bride:  [tt('play/skills.66'), tt('play/skills.67'), tt('play/skills.68'), tt('play/skills.69'), tt('play/skills.70'), tt('play/skills.71'), tt('play/skills.72'), tt('play/skills.73')],
  fish:   [tt('play/skills.74'), tt('play/skills.75'), tt('play/skills.76'), tt('play/skills.77'), tt('play/skills.78'), tt('play/skills.79'), tt('play/skills.80'), tt('play/skills.81')]
};

const JOB_CAST = {
  dev: {
    smash(lv, evo) { // 강제 푸시: 전방 맥북 충격파 + 버그 2스택
      const P = G.P, a = aimNearest(58), em = evo ? 1.2 : 1;
      P.x += Math.cos(a) * 8; P.y += Math.sin(a) * 8; collide(P, 5);
      P.atkAnim = 0.3; P.castT = 0.16;
      const hx = P.x + Math.cos(a) * 18, hy = P.y - 8 + Math.sin(a) * 18;
      G.fx.push({ k: 'ring', x: hx, y: hy, r: 34, col: '#6fe0a0', t: 0, dur: 0.38 });
      burst(hx, hy, '#6fe0a0', 10, 85);
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy);
        if (d < 40 + e.r && (d < e.r + 10 || angDiff(Math.atan2(dy, dx), a) < 1.45)) {
          dealDamage(e, G.st.atk * (2.5 + 0.45 * (lv - 1)) * em, { kb: 160, ang: a, stun: 0.7, critAdd: 0.12, sk: 1 });
          if (!e.dead) jobBugStack(e, 1, false); // dealDamage가 +1 하므로 총 2스택
        }
      }
      G.shake = 4.5; G.hitstop = 0.05; sfx('smash'); word(hx, hy - 14, tt('play/skills.82'), '#6fe0a0', 1.85);
    },
    nag(lv, evo) { // 코드 리뷰 폭격: 빨간 에러 말풍선 관통 + 버그 스택
      const P = G.P, a0 = aimNearest(140), n = 5 + lv, spread = 0.95, em = evo ? 1.2 : 1;
      for (let i = 0; i < n; i++) {
        const a = a0 - spread / 2 + spread * i / (n - 1);
        G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, r: 7, dmg: G.st.atk * (1.0 + 0.16 * (lv - 1)) * em, life: 0.95, pierce: 4, hit: new Set(), word: choice(DEV_WORDS), mine: true, sk: 1, bg: '#1a2434', border: '#6fe0a0', tcol: '#6fe0a0' });
      }
      P.castT = 0.2; P.atkAnim = 0.2; sfx('nag'); word(P.x, P.y - 32, tt('play/skills.83'), '#6fe0a0', 1.4);
    },
    flash(lv, evo) { // 서버 다운: 광역 감전 기절 + 미니 드론 터렛
      const P = G.P, r = 64 + 4 * lv, em = evo ? 1.2 : 1; P.castT = 0.35;
      G.shake = 5; sfx('thunder');
      G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r, col: '#6fb8ff', t: 0, dur: 0.5 });
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        if (Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) {
          dealDamage(e, G.st.atk * (1.8 + 0.32 * (lv - 1)) * em, { stun: 1.4 + 0.2 * lv, sk: 1 });
          G.fx.push({ k: 'zap', x: P.x, y: P.y - 24, tx: e.x, ty: e.y - e.h / 2, t: 0, dur: 0.22 });
        }
      }
      jobSpawnTurret(P.x + P.fx * 14, P.y + P.fy * 8, 4.5, G.st.atk * 0.75 * em);
      word(P.x, P.y - 38, tt('play/skills.84'), '#6fb8ff', 1.7);
    },
    menhera(lv, evo) { startUlt(lv, 'dev', evo, JOB_ULT_LINES.dev); }
  },
  career: {
    smash(lv, evo) { // 법인카드 슬래시: 고속 2연타 + 골드 드롭
      const P = G.P, a = aimNearest(54), em = evo ? 1.2 : 1;
      P.x += Math.cos(a) * 10; P.y += Math.sin(a) * 10; collide(P, 5);
      P.atkAnim = 0.22; P.castT = 0.12;
      const hx = P.x + Math.cos(a) * 16, hy = P.y - 8 + Math.sin(a) * 16;
      G.fx.push({ k: 'ring', x: hx, y: hy, r: 30, col: '#ffd84a', t: 0, dur: 0.32 });
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy);
        if (d < 36 + e.r && (d < e.r + 10 || angDiff(Math.atan2(dy, dx), a) < 1.35)) {
          const hitDmg = G.st.atk * (1.35 + 0.25 * (lv - 1)) * em;
          dealDamage(e, hitDmg, { kb: 70, ang: a, critAdd: 0.2, hee: 1, sk: 1 });
          if (!e.dead) dealDamage(e, hitDmg, { kb: 90, ang: a, critAdd: 0.25, hee: 1, sk: 1 });
          jobAddGold(e, e.boss ? 0.04 : 0.3);
        }
      }
      G.shake = 4; sfx('crit'); word(hx, hy - 14, tt('play/skills.85'), '#ffd84a', 1.85);
    },
    nag(lv, evo) { // 결재 서류 폭격: 고속 관통 서류 + 고치명
      const P = G.P, a0 = aimNearest(145), n = 5 + lv, spread = 0.85, em = evo ? 1.2 : 1;
      for (let i = 0; i < n; i++) {
        const a = a0 - spread / 2 + spread * i / (n - 1);
        G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, r: 6, dmg: G.st.atk * (1.05 + 0.16 * (lv - 1)) * em, life: 0.9, pierce: 4, hit: new Set(), word: choice(JOB_WORDS.career), mine: true, critAdd: 0.2, hee: 1, sk: 1, bg: '#fff8dc', border: '#c0306a', tcol: '#c0306a' });
      }
      P.castT = 0.18; P.atkAnim = 0.18; sfx('nag'); word(P.x, P.y - 32, tt('play/skills.86'), '#ff7ab8', 1.4);
    },
    flash(lv, evo) { // 성과 정산: 광역 충격파 + 공속·치명 버프 5초
      const P = G.P, r = 60 + 4 * lv, em = evo ? 1.2 : 1; P.castT = 0.3;
      G.shake = 4.5; sfx('ding');
      G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r, col: '#ffd84a', t: 0, dur: 0.45 });
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        if (Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) {
          dealDamage(e, G.st.atk * (1.7 + 0.32 * (lv - 1)) * em, { stun: 1.0 + 0.15 * lv, critAdd: 0.2, sk: 1 });
          jobAddGold(e, e.boss ? 0.05 : 0.35);
        }
      }
      P.buffs.bonus = { name: tt('play/skills.87'), t: 5, rate: 0.3, crit: 0.15 }; calcStats();
      word(P.x, P.y - 38, tt('play/skills.87'), '#ffd84a', 1.7);
    },
    menhera(lv, evo) { startUlt(lv, 'career', evo, JOB_ULT_LINES.career); }
  },
  cheer: {
    smash(lv, evo) { // 홈런 스윙: 강타 + 보리 즉시 협공 + 응원 콤보 +3
      const P = G.P, a = aimNearest(56), em = evo ? 1.2 : 1;
      P.x += Math.cos(a) * 8; P.y += Math.sin(a) * 8; collide(P, 5);
      P.atkAnim = 0.32; P.castT = 0.16;
      const hx = P.x + Math.cos(a) * 18, hy = P.y - 8 + Math.sin(a) * 18;
      G.fx.push({ k: 'ring', x: hx, y: hy, r: 36, col: '#e8414f', t: 0, dur: 0.4 });
      let hitTarget = null;
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy);
        if (d < 42 + e.r && (d < e.r + 10 || angDiff(Math.atan2(dy, dx), a) < 1.5)) {
          dealDamage(e, G.st.atk * (2.6 + 0.45 * (lv - 1)) * em, { kb: 220, ang: a, stun: 0.8, critAdd: 0.18, sk: 1 });
          if (!hitTarget) hitTarget = e;
        }
      }
      jobCheerCombo(3);
      if (hitTarget && G.bori && !G.bori.hidden) {
        G.bori.x = hitTarget.x - 10; G.bori.y = hitTarget.y + 2; G.bori.jump = 0.35;
        dealDamage(hitTarget, G.st.atk * 1.4 * G.st.boriMul, { bori: 1, kb: 60, ang: a });
      }
      G.shake = 5; G.hitstop = 0.06; sfx('smash'); word(hx, hy - 14, tt('play/skills.88'), '#e8414f', 1.9);
    },
    nag(lv, evo) { // 메가폰 함성: 관통 음파 + 보리·동료 공증 6초
      const P = G.P, a0 = aimNearest(140), n = 5 + lv, spread = 1.0, em = evo ? 1.2 : 1;
      for (let i = 0; i < n; i++) {
        const a = a0 - spread / 2 + spread * i / (n - 1);
        G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 7, dmg: G.st.atk * (0.95 + 0.16 * (lv - 1)) * em, life: 0.95, pierce: 4, hit: new Set(), word: choice(JOB_WORDS.cheer), mine: true, sk: 1, bg: '#fff0f2', border: '#e8414f', tcol: '#c0203a' });
      }
      P.buffs.mega = { name: tt('play/skills.89'), t: 6, bori: 0.25, buddy: 0.25 }; calcStats();
      P.castT = 0.2; P.atkAnim = 0.2; sfx('nag'); word(P.x, P.y - 32, tt('play/skills.89'), '#e8414f', 1.4);
    },
    flash(lv, evo) { // 파도타기 응원: 광역 기절 + 보리 쿨 단축 + 교감 +25
      const P = G.P, r = 64 + 4 * lv, em = evo ? 1.2 : 1; P.castT = 0.35;
      G.shake = 5; sfx('ult');
      G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r, col: '#ff7a4a', t: 0, dur: 0.5 });
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        if (Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) dealDamage(e, G.st.atk * (1.7 + 0.32 * (lv - 1)) * em, { stun: 1.4 + 0.2 * lv, sk: 1 });
      }
      if (G.bori && !G.bori.hidden) { G.bori.barkCd *= 0.5; G.bori.zoomCd *= 0.5; G.bori.jump = 0.4; boriChargeBond(25); }
      word(P.x, P.y - 38, tt('play/skills.90'), '#ff7a4a', 1.7);
    },
    menhera(lv, evo) { startUlt(lv, 'cheer', evo, JOB_ULT_LINES.cheer); }
  },
  bride: {
    smash(lv, evo) { // 부케 강타: 꽃잎 폭발 + HP 회복 + 보호막 충전
      const P = G.P, a = aimNearest(56), em = evo ? 1.2 : 1;
      P.x += Math.cos(a) * 7; P.y += Math.sin(a) * 7; collide(P, 5);
      P.atkAnim = 0.3; P.castT = 0.16;
      const hx = P.x + Math.cos(a) * 16, hy = P.y - 8 + Math.sin(a) * 16;
      G.fx.push({ k: 'ring', x: hx, y: hy, r: 36, col: '#ffb3d9', t: 0, dur: 0.42 });
      burst(hx, hy, '#ffb3d9', 12, 85);
      let hits = 0;
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy);
        if (d < 40 + e.r && (d < e.r + 10 || angDiff(Math.atan2(dy, dx), a) < 1.45)) {
          dealDamage(e, G.st.atk * (2.4 + 0.42 * (lv - 1)) * em, { kb: 150, ang: a, stun: 0.7, sk: 1 }); hits++;
        }
      }
      if (hits > 0) {
        const h = Math.max(1, Math.round(G.st.hp * 0.04)); P.hp = Math.min(G.st.hp, P.hp + h); addText(P.x, P.y - 28, '+' + h, 'heal');
        jobShieldFill(0.35);
      }
      G.shake = 4; sfx('ding'); word(hx, hy - 14, tt('play/skills.91'), '#ff9fcf', 1.85);
    },
    nag(lv, evo) { // 청첩장 세례: 부채꼴 발사 + 혼란·둔화
      const P = G.P, a0 = aimNearest(140), n = 5 + lv, spread = 0.95, em = evo ? 1.2 : 1;
      for (let i = 0; i < n; i++) {
        const a = a0 - spread / 2 + spread * i / (n - 1);
        G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 7, dmg: G.st.atk * (0.95 + 0.16 * (lv - 1)) * em, life: 1.0, pierce: 3, hit: new Set(), word: choice(JOB_WORDS.bride), mine: true, confuse: 2.0, slow: 2.5, sk: 1, bg: '#fff5fa', border: '#d88ab0', tcol: '#b04878' });
      }
      P.castT = 0.2; P.atkAnim = 0.2; sfx('nag'); word(P.x, P.y - 32, tt('play/skills.92'), '#ffb3d9', 1.4);
    },
    flash(lv, evo) { // 웨딩 서약: 보호막 즉시 풀충전 + 넉백 + 4초 회복 장판
      const P = G.P, r = 62 + 4 * lv, em = evo ? 1.2 : 1; P.castT = 0.35;
      G.shake = 4.5; sfx('open');
      G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r, col: '#ffd1e6', t: 0, dur: 0.5 });
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        if (Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) dealDamage(e, G.st.atk * (1.7 + 0.3 * (lv - 1)) * em, { stun: 1.3 + 0.2 * lv, kb: 120, ang: Math.atan2(e.y - P.y, e.x - P.x), sk: 1 });
      }
      jobShieldFill(1);
      G.fx.push({ k: 'healzone', x: P.x, y: P.y, r: 46, t: 0, dur: 4.5, tick: 0 });
      word(P.x, P.y - 38, tt('play/skills.93'), '#ffd1e6', 1.7);
    },
    menhera(lv, evo) { startUlt(lv, 'bride', evo, JOB_ULT_LINES.bride); }
  },
  fish: {
    smash(lv, evo) { // 대물 챔질: 넓은 낚싯대 후려치기(보스 +30%) + 손맛 +15
      const P = G.P, a = aimNearest(64), R = 52, em = evo ? 1.2 : 1;
      P.x += Math.cos(a) * 7; P.y += Math.sin(a) * 7; collide(P, 5);
      P.atkAnim = 0.35; P.castT = 0.18;
      G.fx.push({ k: 'rodswing', x: P.x, y: P.y - 8, a, r: R, t: 0, dur: 0.38 });
      let hit = false;
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy);
        if (d < R + e.r && (d < e.r + 10 || angDiff(Math.atan2(dy, dx), a) < 1.7)) {
          const bm = (e.boss || e.elite) ? 1.3 : 1;
          dealDamage(e, G.st.atk * (2.6 + 0.5 * (lv - 1)) * em * bm, { kb: 170, ang: Math.atan2(dy, dx), stun: 0.9, critAdd: 0.15, sk: 1 });
          burst(e.x, e.y - e.h / 2, '#7ec8ff', 6, 75); hit = true;
        }
      }
      if (hit) jobTasteAdd(15);
      G.shake = 5; G.hitstop = 0.06; sfx('smash'); word(P.x + Math.cos(a) * 20, P.y - 22, tt('play/skills.94'), '#7ec8ff', 1.9);
    },
    nag(lv, evo) { // 밑밥 투척: 광역 둔화 + 손맛 충전
      const P = G.P, a0 = aimNearest(140), n = 5 + lv, spread = 1.0, em = evo ? 1.2 : 1;
      for (let i = 0; i < n; i++) {
        const a = a0 - spread / 2 + spread * i / (n - 1);
        G.projs.push({ k: 'nag', x: P.x, y: P.y - 12, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 7, dmg: G.st.atk * (0.95 + 0.16 * (lv - 1)) * em, life: 0.95, pierce: 3, hit: new Set(), word: choice(JOB_WORDS.fish), mine: true, slow: 3.0, sk: 1, bg: '#e8f6ff', border: '#2f8a8a', tcol: '#1e6464' });
      }
      jobTasteAdd(8);
      P.castT = 0.2; P.atkAnim = 0.2; sfx('pop'); word(P.x, P.y - 32, tt('play/skills.95'), '#7ec8ff', 1.4);
    },
    flash(lv, evo) { // 물기둥 폭발: 거대 물기둥 광역 폭파 + 보스 추가타
      const P = G.P, r = 64 + 4 * lv, em = evo ? 1.2 : 1; P.castT = 0.35;
      G.shake = 5.5; sfx('slam');
      G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r, col: '#4ab8e8', t: 0, dur: 0.5 });
      G.fx.push({ k: 'geyser', x: P.x, y: P.y, r, t: 0, dur: 0.65 });
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        if (Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) {
          const bm = (e.boss || e.elite) ? 1.35 : 1;
          dealDamage(e, G.st.atk * (1.9 + 0.35 * (lv - 1)) * em * bm, { stun: 1.5 + 0.2 * lv, sk: 1 });
          burst(e.x, e.y - e.h / 2, '#9fe8ff', 8, 90);
        }
      }
      jobTasteAdd(12);
      word(P.x, P.y - 38, tt('play/skills.96'), '#7ec8ff', 1.75);
    },
    menhera(lv, evo) { startUlt(lv, 'fish', evo, JOB_ULT_LINES.fish); }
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
  if (!U.applied && U.t >= 0.95) {
    U.applied = true; G.shake = 9; G.flash = 0.2;
    const j = U.job;
    const dmg = U.dmg = G.st.atk * (G.st.skillMul || 1) * (10 + 5 * U.lv) * (U.evo ? 1.3 : 1), mt = U.evo ? 6 : 4;
    for (const e of G.enemies) {
      if (e.dead) continue; e.spawnT = 0;
      const bm = (j === 'fish' && (e.boss || e.elite)) ? 1.35 : 1;
      dealDamage(e, dmg * bm, { trueDmg: true, confuse: mt, col: 'mental', noCrit: true });
      if (!e.dead) e.mental = mt;
      if (j === 'dev' && !e.dead) jobBugStack(e, 5, true);
      else if (j === 'career') jobAddGold(e, e.boss ? 0.2 : 0.8);
    }
    // 직업별 궁극기 특수 효과
    if (j === 'career') {
      delete G.P.buffs.tired;
      G.P.buffs.leave = { name: tt('play/skills.97'), t: 5, spd: 0.35, rate: 0.35 }; calcStats();
    } else if (j === 'cheer' && G.bori && !G.bori.hidden) {
      G.bori.giantT = 8; G.bori.barkCd = 0; G.bori.zoomCd = 0; G.bori.jump = 0.6;
    } else if (j === 'bride') {
      const h = Math.max(1, Math.round(G.st.hp * 0.25)); G.P.hp = Math.min(G.st.hp, G.P.hp + h);
      addText(G.P.x, G.P.y - 34, '+' + h, 'heal'); jobShieldFill(1);
      G.fx.push({ k: 'hus', x: G.P.x - 16, y: G.P.y, t: 0, dur: 1.5 });
    } else if (j === 'fish') {
      jobTasteAdd(100);
    }
    const cols = j === 'dev' ? ['#6fe0a0', '#6fb8ff', '#ffffff'] : j === 'career' ? ['#ffd84a', '#ff7ab8', '#fff0a0'] : j === 'cheer' ? ['#e8414f', '#ffd84a', '#ff7a4a'] : j === 'bride' ? ['#ffb3d9', '#ffffff', '#ffd84a'] : j === 'fish' ? ['#7ec8ff', '#4ab8e8', '#ffffff'] : ['#b45cff', '#ff7ab8', '#ffb3d9'];
    for (let i = 0; i < 26; i++) G.parts.push({ x: G.cam.x + rand(0, VW), y: G.cam.y + rand(-20, VH * 0.6), vx: rand(-10, 10), vy: rand(30, 70), life: rand(1, 1.8), max: 1.8, col: choice(cols), sz: 3, grav: 20, heart: !j || j === 'bride' });
  }
  if (U.evo && U.applied && !U.after && U.t >= 2.45) { // 5장 진화 후폭풍
    U.after = true; G.shake = 7; G.flash = 0.15; sfx('ult'); word(G.P.x, G.P.y - 40, tt('play/skills.21'), '#ff3a6a', 2.2);
    for (const e of G.enemies) { if (e.dead) continue; dealDamage(e, U.dmg * 0.6, { trueDmg: true, confuse: 3, col: 'mental', noCrit: true }); }
    for (let i = 0; i < 18; i++) G.parts.push({ x: G.cam.x + rand(0, VW), y: G.cam.y + rand(-20, VH * 0.6), vx: rand(-10, 10), vy: rand(30, 70), life: rand(0.8, 1.4), max: 1.4, col: choice(['#7a2fc0', '#ff3a6a', '#2a0838']), sz: 3, grav: 20, heart: true });
  }
  if (U.t >= U.dur) G.ult = null;
}
