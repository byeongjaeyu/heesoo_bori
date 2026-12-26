// ===================== 경험치·레벨·각성 =====================
// ---------- progression ----------


import { choice } from './util.js';
import { emit } from './events.js';
import { sfx } from '../sys/audio.js';
import { SKILLS, awkNeed, xpNeed } from './data.js';
import { DUNGEONS, chClr } from './chapter.js';
import { G } from './state.js';
import { saveGame } from './save.js';
import { calcStats } from './items.js';
import { trClosest, trLeft, trPts } from './trait.js';
import { tt } from '../sys/i18n.js';

export const MAX_LV = 50;
export function gainXp(x) {
  const pd = G.pd; if (pd.lv >= MAX_LV) { awkGain(x); return; } pd.xp += x;
  let up = false;
  while (pd.lv < MAX_LV && pd.xp >= xpNeed(pd.lv)) { pd.xp -= xpNeed(pd.lv); pd.lv++; pd.sp++; up = true; }
  if (up) levelUp();
}
function awkGain(x) {
  const pd = G.pd; pd.aw = pd.aw || 0; pd.ap = pd.ap || 0; pd.xp += x; let n = 0;
  while (pd.xp >= awkNeed(pd.aw)) { pd.xp -= awkNeed(pd.aw); pd.aw++; pd.ap++; n++; }
  if (!n) return;
  calcStats(); if (G.P) G.fx.push({ k: 'lvl', x: G.P.x, y: G.P.y, t: 0, dur: 1.3 }); sfx('lvl'); // 로비 메뉴(심부름 탭)에선 G.P 없음
  emit('toast', tt('core/progress.1', { aw: pd.aw }), 'lvl'); emit('toast', tt('core/progress.2') + n + tt('core/progress.3'), 'sub');
  const up = trPts(pd) - trPts({ ...pd, aw: pd.aw - n }), C = up && trClosest(pd), L = trLeft(pd); // 스킬 강화: 각성 1 = 강화 1번 (core/trait.js)
  if (C && L < C.left) emit('toast', tt('core/progress.14', { up, name: C.step.name, v1: C.left - L }), 'sub'); else if (C && L - up < C.left) emit('toast', tt('core/progress.15', { name: C.step.name }), 'item r5');
  if (G.P) emit('bubble', G.P, choice([tt('core/progress.4'), tt('core/progress.5'), tt('core/progress.6')]), 1.2); saveGame();
}
export const awkLv = k => ((G.pd && G.pd.awp) || {})[k] || 0;
function levelUp() {
  const pd = G.pd; calcStats(); if (G.P) { G.P.hp = G.st.hp; G.P.mp = G.st.mp; G.fx.push({ k: 'lvl', x: G.P.x, y: G.P.y, t: 0, dur: 1.3 }); } sfx('lvl');
  emit('toast', `LEVEL UP!  Lv.${pd.lv}`, 'lvl'); emit('toast', tt('core/progress.7'), 'sub');
  for (const id in SKILLS) { const s = SKILLS[id]; if (s.req === pd.lv && (s.who === 'h' || pd.boriJoined)) emit('toast', tt('core/progress.8', { name: s.name }), 'item r2'); }
  for (const id in DUNGEONS) { const D = DUNGEONS[id]; if (D.lv === pd.lv && (!D.chNeed || chClr(pd, D.chNeed) >= 1)) emit('toast', tt('core/progress.12', { name: D.name }), 'item r4'); } // 12/22 안 가 보는 사람이 많아서
  if (pd.lv >= 3 && !pd.boriJoined) G.pendingEvent = 'bori';
  if (G.P) emit('bubble', G.P, choice([tt('core/progress.9'), tt('core/progress.10'), tt('core/progress.11')]), 1.2);
  saveGame();
}

// ---------- 조회 (회차 보상·보스 타워 기록) ----------
export const msGot = (pd, n) => !!(pd.ms && pd.ms[n]);
export const towerBest = pd => (pd.tower && pd.tower.best) || 0;
/** 탑의 기운 (12/3): 보스 타워 최고 10층마다 공격·방어·최대 HP 영구 +1% (calcStats → snap 에도 그대로) */
export const TOWER_AURA = 0.01;
export const towerAura = pd => Math.floor(towerBest(pd) / 10) * TOWER_AURA;
