// ===================== 필드: 적 (기본 이동 패턴 AI + 장 보스 패턴 합치기) =====================
// ---------- enemies ----------


import { boostMul } from '../core/boost.js';
import { choice, clamp, rand, randi, wpick } from '../core/util.js';
import { bossSpr, monSpr } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { FOODS, FOOD_ORDER, MONS } from '../core/data.js';
import { CHAPTERS, DUNGEONS } from '../core/chapter.js';
import { FIRST_MON, novice } from '../core/novice.js';
import { G } from '../core/state.js';
import { addText, bubble, burst, collide, hurtPlayer, moveAway, moveToward, wander } from './player.js';
import { DROP_MUL, killStones, loopMul } from '../core/loop.js';
import { rollBossGear, rollLoot, rollSky } from '../core/loot.js';
import { diffNow, taleNow } from '../core/diff.js';
import { taleFit } from './tale.js';
import { rageTick } from './rage.js';
import { spawnDrop } from './drops.js';
import { CARD, cardKill } from '../core/card.js';
import { calcStats } from '../core/items.js';
import { emit } from '../core/events.js';
import { gainXp } from '../core/progress.js';
import { HARD } from '../core/hard.js';
import { hardAi, hardShot } from './hardboss.js';
import { onBossDefeated } from './zone.js';
import { infKill, infWaveMul } from './inf.js';
import { WALK_DEF } from '../core/walk.js';
import { walkKill } from './walk.js';
import { dailyAdd } from '../features/daily.js';
import { guideEv } from '../features/guide.js';
import { tt } from '../sys/i18n.js';

export function spawnEnemy(type, x, y) {
  const m = MONS[type], s = m.boss ? bossSpr(m.spr) : monSpr(m.spr), sc = m.scale || 1;
  const LM = loopMul(); let sc2 = sc, hpM = LM.hp, atkM = LM.atk * (!m.boss && novice() ? FIRST_MON : 1); const elite = LM.L > 0 && !m.boss && !G.pvp && Math.random() < LM.elite; if (elite) { hpM *= 2.5; atkM *= 1.3; sc2 = sc * 1.25; }
  const DF = diffNow(); if (DF) { hpM *= m.boss ? DF.boss : DF.hp; atkM *= DF.atk; } // 4장부터 크게 어려워짐 (core/diff.js)
  const WM = infWaveMul(); const hp0 = Math.round(m.hp * hpM * WM.hp);
  const e = { type, m, x, y, hp: hp0, maxHp: hp0, atk: m.atk * atkM * WM.atk, def: m.def + LM.def, spd: m.spd * LM.spd, elite, r: m.r, h: s.H * sc2, w: s.W * sc2, sc: sc2, boss: !!m.boss, col: m.col, t: rand(0, 10), atkCd: rand(0.5, 1.2), kbx: 0, kby: 0, stun: 0, slow: 0, fear: 0, confuse: 0, mental: 0, flash: 0, wx: 0, wy: 0, wT: 0, st: 'idle', stT: 0, spawnT: 0.45, id: ++G.eid, fly: !!m.fly, face: 1, hopY: 0 };
  if (G.dboss && G.dboss.hard && !m.boss) e.pct = G.dboss.def.stat.pct * 0.4; // 하드 보스가 부르는 부하도 최대 HP % 피해
  if (DF && m.boss) e.pmin = DF.pct; // 스테이지 보스 한 대는 방어력이 높아도 최대 HP 의 이만큼은 들어감
  if (taleNow()) taleFit(e); // 이야기로 보는 중: 내 세기에 맞춰 약하게
  G.enemies.push(e); return e;
}
export const AI = {
  hop(e, dt, sp, dP) { const c = e.t % 1.1; e.hopY = c < 0.45 ? Math.sin(c / 0.45 * Math.PI) * 4 : 0; if (dP < 130) { if (c < 0.45) moveToward(e, G.P.x, G.P.y, sp * 2.3, dt); } else wander(e, sp, dt, 1.5); },
  float(e, dt, sp, dP) { e.hopY = 3 + Math.sin(e.t * 3) * 2; if (dP < 140) { const a = Math.atan2(G.P.y - e.y, G.P.x - e.x) + Math.sin(e.t * 2) * 0.9; e.x += Math.cos(a) * sp * dt; e.y += Math.sin(a) * sp * dt; e.face = Math.cos(a) > 0 ? 1 : -1; } else wander(e, sp, dt, 1.2); },
  chase(e, dt, sp, dP) { if (dP < 150) moveToward(e, G.P.x, G.P.y, sp, dt); else wander(e, sp * 0.6, dt, 1.5); },
  charge(e, dt, sp, dP) {
    if (e.st === 'tele') { e.stT -= dt; if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.55; } return; }
    if (e.st === 'dash') { e.stT -= dt; e.x += e.dx * sp * 3.6 * dt; e.y += e.dy * sp * 3.6 * dt; if (Math.random() < dt * 20) G.parts.push({ x: e.x, y: e.y, vx: 0, vy: -8, life: 0.3, max: 0.3, col: '#e8dcc8', sz: 2, grav: 0 }); if (e.stT <= 0) { e.st = 'rest'; e.stT = 1.0; } return; }
    if (e.st === 'rest') { e.stT -= dt; if (e.stT <= 0) e.st = 'idle'; return; }
    if (dP < 78 && dP > 18) { e.st = 'tele'; e.stT = 0.6; const a = Math.atan2(G.P.y - e.y, G.P.x - e.x); e.dx = Math.cos(a); e.dy = Math.sin(a); e.face = e.dx > 0 ? 1 : -1; G.fx.push({ k: 'line', x: e.x, y: e.y - 4, a, len: sp * 3.6 * 0.55, w: 8, t: 0, dur: 0.6 }); return; }
    if (dP < 150) moveToward(e, G.P.x, G.P.y, sp, dt); else wander(e, sp * 0.6, dt, 1.5);
  },
  ranged(e, dt, sp, dP) {
    if (dP < 155) {
      if (dP > 85) moveToward(e, G.P.x, G.P.y, sp, dt); else if (dP < 55) moveAway(e, sp, dt);
      e.face = G.P.x > e.x ? 1 : -1;
      if (e.shootT == null) e.shootT = rand(0.8, 1.8);
      e.shootT -= dt; if (e.shootT <= 0) { e.shootT = 2.3 + rand(0, 0.6); shootAt(e, e.m.proj); }
    } else wander(e, sp * 0.6, dt, 1.5);
  },
};
// ---------- 장 보스 패턴은 src/chapters/chN.js 의 ai (아래에서 합침) · 공용 돌진 도우미 ----------
/** 일직선 돌진 준비 (빨간 줄 예고) */
export function aimDash(e, len, w, say) { const a = Math.atan2(G.P.y - e.y, G.P.x - e.x); e.dx = Math.cos(a); e.dy = Math.sin(a); e.face = e.dx > 0 ? -1 : 1; G.fx.push({ k: 'line', x: e.x, y: e.y - 6, a, len, w, t: 0, dur: e.stT }); if (say) bubble(e, say, 1); }
export const dashStep = (e, spd, dt) => { const W = G.world; e.x += e.dx * spd * dt; e.y += e.dy * spd * dt; if (Math.random() < dt * 25) G.parts.push({ x: e.x + rand(-8, 8), y: e.y, vx: 0, vy: -8, life: 0.35, max: 0.35, col: '#e8e8f0', sz: 2, grav: 0 }); return e.x < 36 || e.x > W.W - 36 || e.y < (W.top || 34) + 36 || e.y > W.H - 30; };
for (const ch of CHAPTERS) if (ch && ch.ai) Object.assign(AI, ch.ai);
for (const d of Object.values(DUNGEONS)) if (d.ai) Object.assign(AI, d.ai); // 보스 던전 (chapters/dgN.js)
Object.assign(AI, WALK_DEF.ai); // 보리 산책 동네 대장 (chapters/walk9.js)
export function shootAt(e, kind, ang, spd) {
  const sy = e.y - e.h * 0.5 - (e.hopY || 0);
  const a = ang != null ? ang : Math.atan2(G.P.y - 8 - sy, G.P.x - e.x);
  const sp = (spd || 92) * (e.hard ? 1.1 : 1); if (e.hard) hardShot(e, kind, a, spd || 92);
  G.projs.push({ k: kind, x: e.x, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3, dmg: e.atk * 0.8, life: 3.2, enemy: true, rot: rand(0, 6), col: choice(['#ff7ab8', '#ffd84a', '#6fb8ff', '#7ccf5a', '#b45cff']), pct: e.pct || 0, pmin: e.pmin || 0, patk: e.atk });
}
export function updateEnemy(e, dt) {
  e.t += dt; if (e.flash > 0) e.flash -= dt;
  if (e.dead) { e.deadT -= dt; if (e.deadT <= 0) e.gone = true; return; }
  if (e.spawnT > 0) { e.spawnT -= dt; return; }
  e.x += e.kbx * dt; e.y += e.kby * dt; const kd = Math.pow(0.003, dt); e.kbx *= kd; e.kby *= kd;
  e.atkCd -= dt; if (e.slow > 0) e.slow -= dt; if (e.mental > 0) e.mental -= dt; if (e.panic > 0) e.panic -= dt;
  if (e.rageAt) rageTick(e, dt); // 시간 안에 못 잡으면 화남 (play/rage.js)
  const P = G.P, dP = Math.hypot(P.x - e.x, P.y - e.y);
  const sp = e.spd * (e.slow > 0 ? 0.55 : 1);
  if (e.stun > 0) e.stun -= dt;
  else if (e.confuse > 0) { e.confuse -= dt; wander(e, sp * 0.8, dt, 0.4); }
  else if (e.fear > 0) { e.fear -= dt; moveAway(e, sp * 1.2, dt); }
  else if (e.hard) hardAi(e, dt, sp, dP); // 하드 보스 (play/hardboss.js)
  else AI[e.m.ai](e, dt, sp, dP);
  if (e.stun <= 0 && e.confuse <= 0 && e.fear <= 0 && (e.hopY || 0) < 9 && dP < e.r + 6 && e.atkCd <= 0) { hurtPlayer(e.atk, e); e.atkCd = 1.0; }
  if (!e.fly) collide(e, e.r * 0.7); else { e.x = clamp(e.x, 20, G.world.W - 20); e.y = clamp(e.y, G.world.top || 34, G.world.H - 14); }
}
export function separateEnemies() {
  const L = G.enemies;
  for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = (a.r + b.r) * 0.8; if (d < m && d > 0.01) { const p = (m - d) / 2, wa = a.boss ? 0.1 : 1, wb = b.boss ? 0.1 : 1; a.x -= dx / d * p * wa; a.y -= dy / d * p * wa; b.x += dx / d * p * wb; b.y += dy / d * p * wb; } } }
}
/** 쓰러진 자리의 뿅 연기 (그림 draw/monmove.js) */
export const poofAt = e => { G.fx.push({ k: 'poof', x: e.x, y: e.y - (e.hopY || 0) - e.h * 0.45, r: clamp(e.h * 0.42, 7, 34), col: e.col, big: !!e.boss, seed: (e.id || 0) % 6, t: e.boss ? -0.12 : -0.1, dur: e.boss ? 0.85 : 0.38 }); };
export function killEnemy(e) {
  if (G.demo) { e.dead = true; e.deadT = 0.25; e.hp = 0; burst(e.x, e.y - e.h / 2, e.col, 10, 80); poofAt(e); return; } // 스킬 강화 연습장: 보상·기록 없음
  if (taleNow()) { // 이야기로 보는 중: 보상·처치 기록 없이 진행만
    e.dead = true; e.deadT = 0.25; e.hp = 0; burst(e.x, e.y - e.h / 2, e.col, e.boss ? 40 : 10, e.boss ? 140 : 80); poofAt(e); sfx('pop');
    if (e.boss) onBossDefeated(e); else if (!G.bossSpawned) G.zoneKills++;
    return;
  }
  e.dead = true; e.deadT = 0.25; e.hp = 0; G.pd.stats.kills++; dailyAdd('kill'); guideEv('kill'); if (e.boss) { dailyAdd('boss'); G.pd.stats.boss = (G.pd.stats.boss || 0) + 1; }
  burst(e.x, e.y - e.h / 2, e.col, e.boss ? 40 : 10, e.boss ? 140 : 80); burst(e.x, e.y - e.h / 2, '#ffffff', 4); poofAt(e);
  if (G.walk) { sfx('pop'); walkKill(e); return; } // 보리 산책: 골드·경험치·드롭은 산책이 끝날 때 한 번에
  { const r = cardKill(G.pd, e.type, e.hard ? HARD.card : e.elite ? CARD.elite : 1); if (r) { if (r.up) calcStats(); emit('card', r, e); } } // 몬스터 카드
  const LM = loopMul(), em = e.elite ? 1 : 0, RW = infWaveMul();
  sfx('pop'); gainXp(Math.round(e.m.xp * LM.xp * (em ? 3 : 1) * RW.xp * boostMul(G.pd, 'x') * (G.st.xpMul || 1)));
  const gold = Math.round(randi(e.m.gold[0], e.m.gold[1]) * G.st.goldMul * LM.gold * (em ? 4 : 1) * RW.gold);
  if (em) { addText(e.x, e.y - e.h - 8, tt('play/enemies.2'), 'crit'); G.shake = 3; }
  if (gold > 0) { const n = Math.min(e.boss ? 12 : 4, Math.max(1, Math.ceil(gold / 6))); let left = gold; for (let i = 0; i < n; i++) { const a = i === n - 1 ? left : Math.floor(gold / n); left -= a; spawnDrop('gold', null, a, e.x, e.y); } }
  { const ns = killStones(e, LM.L); // 보스는 바로 지급(보스 타워는 처치 즉시 끝나서 땅에 떨어진 건 못 주움)
    if (ns > 0 && e.boss) { G.pd.stones = (G.pd.stones || 0) + ns; addText(e.x, e.y - e.h - 18, tt('play/enemies.3') + ns, 'mana'); } else if (ns > 0) spawnDrop('stone', null, ns, e.x, e.y); }
  if (e.boss) { spawnDrop('food', 'eel', 1, e.x, e.y); if (G.zone >= 1) spawnDrop('food', G.zone % 2 ? 'banhmi' : 'jjukkumi', 1, e.x, e.y); for (let i = 0; i < 3; i++) spawnDrop('food', rollFood(), 1, e.x, e.y); if (!G.inf) for (const id of rollBossGear(G.zone || 0, e.m.drops)) spawnDrop('item', id, 1, e.x, e.y); lootDrop(rollLoot(DROP_MUL.boss), e); if (!G.inf && !G.tower && !G.dboss && !G.raid) { const id = rollSky(G.zone); if (id) lootDrop({ id }, e); } }
  else {
    if (Math.random() < 0.14) spawnDrop('food', rollFood(), 1, e.x, e.y);
    if (em) spawnDrop('food', rollFood(), 1, e.x, e.y);
    lootDrop(rollLoot(em ? DROP_MUL.elite : DROP_MUL.normal), e);
  }
  if (G.inf) infKill(e); else if (e.boss) onBossDefeated(e); else if (!G.bossSpawned) G.zoneKills++;
}
const lootDrop = (l, e) => { if (l) spawnDrop(l.stone ? 'stone' : 'item', l.id || null, l.stone || 1, e.x, e.y); };
const rollFood = () => wpick(FOOD_ORDER.map(id => [id, FOODS[id].w]));
