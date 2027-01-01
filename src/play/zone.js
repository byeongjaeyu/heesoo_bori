// ===================== 필드: 스테이지 진행 (소환·보스·출구·보리 이벤트) =====================
// ---------- spawning / quest ----------


import { batteryUse, boostN } from '../core/boost.js';
import { VH, VW } from '../sys/dom.js';
import { choice, clamp, rand, wpick } from '../core/util.js';
import { playBgm, sfx } from '../sys/audio.js';
import { INP } from '../sys/input.js';
import { MONS, SKILL_EVO, SKILL_EVO2, SKILLS, ZONES } from '../core/data.js';
import { JOB3, jobForm, jobOf, sk3Open } from '../core/job.js';
import { CH1_N, CHAPTERS, boriNow, chBgm, chCleared, isChLast, kidNow, setCurZone, skEvo2Open, skEvoOpen, zoneCh, zoneNoBori } from '../core/chapter.js';
import { boriEnter, boriHello } from './borimode.js';
import { chFinish, chStageStory } from './chapter-flow.js';
import { ENDING } from '../chapters/ch1.js';
import { buildWorld, solidNear } from '../draw/world.js';
import { G } from '../core/state.js';
import { saveGame, sk } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { bubble, burst, moveToward, newBori, newPlayer, word } from './player.js';
import { FIRST_BOSS, loopLv, loopMul, zoneQuota } from '../core/loop.js';
import { GRIT, gritN, gritUp, novice } from '../core/novice.js';
import { spawnEnemy } from './enemies.js';
import { updateCam, updateFx } from './fx.js';
import { banner, dialog, fadeTo, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { showDeath, startEnding } from '../ui/lobby.js';
import { autoOff } from './auto.js';
import { guideEv } from '../features/guide.js';
import { raidEnd } from '../net/raid.js';
import { buddySpawn } from '../net/buddy.js';
import { towerEnd } from './tower.js';
import { playCut } from '../story/story.js';
import { tt } from '../sys/i18n.js';
import { dbossNudge, dbossEnd } from './dboss.js';
import { walkEnd, walkRevive } from './walk.js';
import { infFall } from './inf.js';
import { diffNow, taleNow } from '../core/diff.js';
import { rageCalm, rageLost, rageSet } from './rage.js';

export function updateSpawner(dt) {
  const Z = ZONES[G.zone]; if (G.bossDefeated) return;
  const alive = G.enemies.filter(e => !e.dead && !e.boss).length;
  const L = loopLv(); const max = (G.bossSpawned ? 3 + (G.zone % CH1_N) : Z.max) + Math.min(6, 2 * L);
  G.spawnT -= dt;
  if (G.spawnT <= 0 && alive < max) { G.spawnT = Z.spawnInt * (G.bossSpawned ? 2.2 : 1) / (1 + 0.15 * L); spawnAround(wpick(Z.mons)); }
}
export function spawnAround(type, minD, maxD) {
  const W = G.world, P = G.P;
  for (let k = 0; k < 12; k++) {
    const a = rand(0, 6.28), d = rand(minD || 120, maxD || 190), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (x < 30 || x > W.W - 30 || y < (W.top || 34) + 16 || y > W.H - 30) continue;
    if (W.solids.some(s => solidNear(s, x, y, 8))) continue;
    return spawnEnemy(type, x, y);
  }
  return null;
}
export function updateQuest() {
  const Z = ZONES[G.zone], W = G.world;
  if (!G.bossSpawned && G.zoneKills >= zoneQuota(Z)) spawnBoss();
  if (G.exitOpen && Math.hypot(G.P.x - W.gate.x, G.P.y - (W.gate.y + 4)) < 16) goNextZone();
}
function spawnBoss() {
  const Z = ZONES[G.zone], W = G.world, P = G.P; G.bossSpawned = true;
  let x = W.W / 2, y = 290; if (Math.hypot(P.x - x, P.y - y) < 90) y = P.y > 400 ? P.y - 130 : P.y + 130;
  y = clamp(y, Math.max(120, (W.top || 34) + 70), W.H - 80);
  const b = spawnEnemy(Z.boss, x, y); b.spawnT = 1.3; G.boss = b;
  // 처음 1장을 깨는 중(첫 회차)엔 보스를 조금 약하게 — 처음 시작한 사람이 첫 보스에서 오래 막히지 않게
  if (!G.inf && zoneCh(G.zone) === 1 && !(G.pd.cleared > 0)) { b.maxHp = Math.round(b.maxHp * FIRST_BOSS.hp); b.hp = b.maxHp; b.atk *= FIRST_BOSS.atk; }
  { const D = diffNow(); if (D) rageSet(b, D.rage); } // 5장부터 2분 안에 못 잡으면 화남
  banner('BOSS', MONS[Z.boss].name + tt('play/zone.1'), 'boss'); sfx('boss'); playBgm('boss'); G.shake = 6;
  G.fx.push({ k: 'ring', x, y: y - 10, r: 50, col: '#ff4d6d', t: 0, dur: 0.9 });
  bubble(P, choice([tt('play/zone.2'), tt('play/zone.3'), tt('play/zone.4')]), 1.8);
}
export function onBossDefeated(e) {
  if (G.tower) { G.boss = null; towerEnd(true); return; }
  if (G.dboss) { G.boss = null; dbossEnd(true); return; }
  G.bossDefeated = true; G.boss = null; G.exitOpen = true; guideEv('boss');
  for (const o of G.enemies) if (!o.dead && o !== e) { o.dead = true; o.deadT = 0.25; burst(o.x, o.y - o.h / 2, o.col, 6); }
  G.projs = G.projs.filter(p => !p.enemy);
  setTimeout(() => { if (G.state === 'play') banner('CLEAR!', !isChLast(G.zone) ? tt('play/zone.5') : tt('play/zone.6'), 'clear'); }, 600);
  sfx('open'); playBgm(chBgm(G.zone)); G.shake = 8; saveGame();
  bubble(G.P, choice([tt('play/zone.7'), tt('play/zone.8'), tt('play/zone.9')]), 1.8);
}
function goNextZone() {
  if (G.state !== 'play') return;
  G.state = 'trans'; sfx('open');
  if (zoneCh(G.zone) > 1 && isChLast(G.zone)) { chFinish(zoneCh(G.zone)); return; }
  if (zoneCh(G.zone) === 1 && G.zone >= CH1_N - 1) {
    const first = !G.pd.cleared; G.pd.cleared = (G.pd.cleared || 0) + 1;
    // 자동사냥 중이면(첫 클리어 제외) 엔딩 컷신(대사 자동 넘김)을 보여주고 결과 화면 없이 바로 다음 회차 STAGE 1로
    if (G.auto && !first) { setCurZone(G.pd, 0); saveGame(); fadeTo(() => { showHUD(false); playCut(ENDING, () => fadeTo(() => { G.auto = true; startZone(0); toast(tt('play/zone.10', { cleared: G.pd.cleared, v1: G.pd.cleared + 1 }), 'lvl'); dbossNudge(); })); }); return; }
    saveGame(); fadeTo(() => startEnding()); return; }
  if (taleNow()) { setCurZone(G.pd, G.zone + 1); saveGame(); fadeTo(() => startZone(G.zone + 1)); return; } // 이야기로 보는 중엔 김밥 선물 없음
  setCurZone(G.pd, G.zone + 1); const n = 2 + Math.floor(loopLv() / 2); G.pd.foods.gimbap = (G.pd.foods.gimbap || 0) + n; G.pd.foods.drink = (G.pd.foods.drink || 0) + n; saveGame();
  fadeTo(() => { startZone(G.zone + 1); setTimeout(() => { if (G.state === 'play' || G.state === 'dialog') { toast(tt('play/zone.11', { n }), 'item r2'); sfx('coin'); if (G.P) bubble(G.P, tt('play/zone.12'), 1.4); } }, 2900); });
}
export function startZone(i) {
  const thru1 = i > 0 && zoneCh(i) === 1 && G.zone === i - 1 && G.bossDefeated && !G.pd.cleared && G.pd.boriJoined; // 1장 첫 회차에 앞 구역 문을 지나 들어옴 → 구역 이야기
  G.pvp = null; G.inf = null; G.raid = null; G.tower = null; G.dboss = null; G.walk = null; G.husUsed = false;
  G.state = 'trans'; // 로비(title)에서 바로 들어와도 보리 조종 판정(boriNow)이 맞게
  G.zone = i; setCurZone(G.pd, i); G.world = buildWorld(i); const W = G.world; G.autoExitSaid = false; G.autoNoFood = false; evoNotice(G.pd);
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = false; G.bossDefeated = false; G.boss = null; G.exitOpen = false; G.spawnT = 1.5; G.ult = null;
  G.P = null; calcStats(); G.P = newPlayer(W.start.x, W.start.y); G.P.fy = -1; G.P.dir = 'up'; if (gritN(G.pd) || boriNow()) calcStats();
  const CHD = CHAPTERS[zoneCh(i)]; G.bori = G.pd.boriJoined && !zoneNoBori(i) ? newBori(W.start.x + 14, W.start.y + 3) : null; boriEnter(); buddySpawn(); // 5장 어린 시절·9장 앞의 세 곳엔 보리가 없음
  for (let k = 0; k < 5; k++) { const e = spawnAround(wpick(ZONES[i].mons), 140, 260); if (e) e.spawnT = 0; }
  G.cam.x = clamp(G.P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(G.P.y - 12 - VH / 2, 0, Math.max(0, W.H - VH));
  G.state = 'play'; playBgm(chBgm(G.zone)); showHUD(true); saveGame();
  { const L = loopLv(), RL = chCleared(G.pd, i); banner(RL ? tt('play/zone.13', { v1: RL + 1, sub: ZONES[i].sub }) : ZONES[i].sub, ZONES[i].name, 'stage'); if (L && i === 0) setTimeout(() => { if (G.state === 'play' && !G.pvp) loopIntro(L); }, 1700); }
  if (CHD.onZone) { CHD.onZone(G.pd, i); calcStats(); } // 장별 입장 처리 (5장: STAGE 3 에서 나무자재 → 나무칼)
  { const st = (zoneCh(i) > 1 || thru1) && chStageStory(i); if (st) { saveGame(); playCut(st, () => { G.state = 'play'; showHUD(true); playBgm(chBgm(G.zone)); boriHello(); }, { hold: CHD.slow && !chCleared(G.pd, i) }); } else setTimeout(() => { if (G.state === 'play') boriHello(); }, 2600); }
  if (!G.pd.boriJoined && !zoneNoBori(i)) { if (G.pd.lv >= 3) G.pendingEvent = 'bori'; else setTimeout(() => { if (G.state === 'play' && !G.pd.boriJoined) bubble(G.P, tt('play/zone.14'), 2.6); }, 1800); }
}
/** 자동 부활: 몇 초 뒤·몇 분 안에 몇 번 쓰러지면 자동사냥을 멈출지 */
export const AUTO_REVIVE = { sec: 3, max: 5, win: 600 };
export function playerDie() {
  if (husbandSave()) return;
  if (G.raid) { burst(G.P.x, G.P.y - 10, '#ffffff', 20); raidEnd(tt('play/zone.16')); return; }
  if (G.tower) { burst(G.P.x, G.P.y - 10, '#ffffff', 20); towerEnd(false, tt('play/zone.16')); return; }
  if (G.dboss) { burst(G.P.x, G.P.y - 10, '#ffffff', 20); dbossEnd(false, tt('play/zone.16')); return; }
  if (G.walk) { if (walkRevive()) return; burst(G.P.x, G.P.y - 10, '#ffffff', 20); walkEnd(false); return; }
  G.state = 'dead'; G.pd.stats.deaths++; INP.atk = false; if (novice()) gritUp(G.pd);
  burst(G.P.x, G.P.y - 10, '#ffffff', 20);
  // 자동 부활 (12/1): 자동사냥 중이면 3초 뒤 저절로 일어나서 이어 감. 10분 안에 5번 쓰러지면 골드가 계속 깎이지 않게 자동사냥을 멈춤
  if (G.auto && !novice() && !(G.inf && G.inf.ramp)) { const now = Date.now(); G.autoDeaths = (G.autoDeaths || []).filter(t => now - t < AUTO_REVIVE.win * 1000); G.autoDeaths.push(now);
    if (G.autoDeaths.length >= AUTO_REVIVE.max) { G.autoDeaths = []; autoOff(); setTimeout(() => toast(tt('play/zone.56', { v1: AUTO_REVIVE.win / 60, max: AUTO_REVIVE.max }), 'warn'), 800); } }
  setTimeout(() => showDeath(), 700);
}
/** 보조배터리 (12/24, core/boost.js): 쓰러진 자리에서 바로 — 골드·몬스터·보스 체력 그대로, 둘레 적은 잠깐 멍해짐 */
export function batteryRevive() {
  const pd = G.pd, P = G.P; if (G.state !== 'dead' || !P || !batteryUse(pd)) return false;
  rageCalm(); P.hp = G.st.hp; P.mp = G.st.mp; P.inv = 3; P.kbx = P.kby = 0; P.scare = 0; P.zoomB = null; P.cone9 = 0; P.flash = 0;
  G.projs = []; for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 90) e.stun = Math.max(e.stun || 0, e.boss ? 0.8 : 1.5);
  G.state = 'play'; burst(P.x, P.y - 10, '#7ccf5a', 26, 120); burst(P.x, P.y - 14, '#ffd84a', 12, 80); G.fx.push({ k: 'ring', x: P.x, y: P.y - 6, r: 60, col: '#7ccf5a', t: 0, dur: 0.5 }); sfx('lvl');
  bubble(P, choice([tt('play/zone.69'), tt('play/zone.70'), tt('play/zone.71')]), 1.8); toast(tt('play/zone.72', { v1: boostN(pd, 'b') }), 'lvl'); saveGame(); return true;
}
export function respawn() {
  const pd = G.pd, W = G.world; const nov = novice(), raged = rageCalm(), lost = G.inf || nov || raged || taleNow() ? 0 : Math.floor(pd.gold * 0.1); pd.gold -= lost; if (nov) calcStats(); // 처음 1장: 골드 안 잃음 + 오기 반영
  G.P.x = W.start.x; G.P.y = W.start.y; G.P.hp = G.st.hp; G.P.mp = G.st.mp; G.P.inv = 2; G.P.kbx = G.P.kby = 0;
  if (G.bori) { G.bori.x = G.P.x + 14; G.bori.y = G.P.y + 3; G.bori.zoom = null; } if (G.heeF) { G.heeF.x = G.P.x - 16; G.heeF.y = G.P.y + 5; } G.P.scare = 0; G.P.zoomB = null; G.P.cone9 = 0; if (G.boss) G.boss.under = 0;
  G.projs = []; for (const e of G.enemies) if (!e.boss && Math.hypot(e.x - G.P.x, e.y - G.P.y) < 140) e.gone = true;
  if (G.boss && !G.inf) { if (!nov && !taleNow()) G.boss.hp = G.boss.maxHp; G.boss.st = 'idle'; G.boss.x = W.W / 2; G.boss.y = 290; G.boss.hopY = 0; }
  G.state = 'play'; infFall(); if (raged && rageLost()) return; if (lost) toast(tt('play/zone.17', { lost }), 'sub');
  if (nov) { const n = gritN(pd); toast(tt('play/zone.57', { n, a: Math.round(GRIT.atk * n * 100), b: Math.round(GRIT.cut * n * 100) }), 'lvl'); bubble(G.P, choice([tt('play/zone.58'), tt('play/zone.59'), tt('play/zone.60')]), 1.8); saveGame(); }
  else bubble(G.P, tt('play/zone.18'), 1.5);
}

// ---------- bori event ----------
export function boriEvent() {
  const P = G.P, W = G.world; G.state = 'event';
  const sx = P.x + 64 < W.W - 30 ? P.x + 64 : P.x - 64, sy = clamp(P.y - 6, (W.top || 34) + 16, W.H - 30);
  G.bori = newBori(sx, sy); G.bori.hidden = true;
  G.evt = { t: 0, sx, sy, popped: false, arrived: false, talked: false };
  P.fx = sx > P.x ? 1 : -1; P.fy = 0; P.dir = P.fx > 0 ? 'right' : 'left'; P.idleT = 0; INP.atk = false;
  bubble(P, tt('play/zone.19'), 1.6);
}
export function updateEvent(dt) {
  const E = G.evt, B = G.bori, P = G.P; E.t += dt;
  if (!E.popped && E.t > 1.2) { E.popped = true; B.hidden = false; B.jump = 0.4; sfx('bark'); bubble(B, tt('play/zone.20'), 1.2); burst(E.sx, E.sy - 4, '#4f9a3f', 14, 60); }
  if (E.popped && !E.arrived) { if (E.t > 1.7) { moveToward(B, P.x + (E.sx > P.x ? 11 : -11), P.y + 2, 90, dt); B.run = true; B.t += dt; if (Math.hypot(B.x - P.x, B.y - P.y) < 14) { E.arrived = true; B.run = false; B.jump = 0.5; sfx('ding'); for (let i = 0; i < 10; i++) G.parts.push({ x: P.x + rand(-10, 10), y: P.y - 10, vx: rand(-25, 25), vy: rand(-60, -30), life: 1.2, max: 1.2, col: '#ff7ab8', sz: 3, grav: 30, heart: true }); E.at = E.t; } } }
  if (E.arrived && !E.talked && E.t > E.at + 0.8) {
    E.talked = true;
    dialog([
      { who: 'hee', text: tt('play/zone.63') },
      { who: 'sys', text: tt('play/zone.64') },
      { who: 'hee', text: tt('play/zone.65') },
      { who: 'hee', text: tt('play/zone.66') },
      { who: 'bori', text: tt('play/zone.67') },
      { who: 'hee', text: tt('play/zone.68') },
      { who: 'sys', text: tt('play/zone.25') },
      { who: 'sys', text: tt('play/zone.26') },
      { who: 'sys', text: tt('play/zone.27') }
    ], () => { G.pd.boriJoined = true; G.pd.sp += 1; G.evt = null; G.state = 'play'; showHUD(true); saveGame(); toast(tt('play/zone.28'), 'lvl'); });
  }
  updateFx(dt); updateCam(dt);
}

// ---------- 회차 시작 대사 · 오빠가 일으켜 주기 (core/loop.js 에서 옮김) ----------
function loopIntro(L) {
  const n = (G.pd.cleared || 0) + 1, LM = loopMul();
  const lines = L === 1 ? [
    { who: 'sys', text: tt('play/zone.29') },
    { who: 'sys', text: tt('play/zone.30') },
    { who: 'sys', text: tt('play/zone.31') },
    { who: 'sys', text: tt('play/zone.32') },
    { who: 'hee', text: tt('play/zone.33') },
    { who: 'bori', text: tt('play/zone.34') }
  ] : [
    { who: 'sys', text: tt('play/zone.35', { n, v1: LM.hp.toFixed(1), v2: LM.atk.toFixed(2).replace(/0$/, ''), v3: Math.round(LM.elite * 100) }) },
    { who: 'sys', text: L === 2 ? tt('play/zone.36') + LM.gold.toFixed(1) + tt('play/zone.37') + LM.item.toFixed(1) + tt('play/zone.38') : tt('play/zone.39', { v1: LM.gold.toFixed(1), v2: LM.item.toFixed(1) }) },
    { who: 'hee', text: choice([tt('play/zone.40'), tt('play/zone.41'), tt('play/zone.42')]) }
  ];
  dialog(lines);
}
function husbandSave() {
  const lv = sk('husband'), P = G.P; if (!lv || G.husUsed || !P) return false;
  G.husUsed = true; P.hp = Math.round(G.st.hp * (lv >= 2 ? 0.6 : 0.3)); P.inv = lv >= 2 ? 3 : 1.5; P.kbx = P.kby = 0;
  for (const e of G.enemies) if (!e.dead && !e.boss && Math.hypot(e.x - P.x, e.y - P.y) < 50) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.kbx = Math.cos(a) * 160; e.kby = Math.sin(a) * 160; e.stun = Math.max(e.stun, 0.8); }
  const kid = kidNow(); // 5장 어린 시절엔 오빠 대신 아빠가 달려옴
  G.fx.push({ k: kid ? 'dad' : 'hus', x: P.x - 16, y: P.y, t: 0, dur: 1.6 }); G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 50, col: '#7ec8ff', t: 0, dur: 0.6 });
  G.shake = 5; sfx('lvl'); word(P.x, P.y - 34, kid ? tt('play/zone.49') : boriNow() ? tt('play/zone.61') : tt('play/zone.43'), '#7ec8ff', 1.6);
  bubble(P, kid ? choice([tt('play/zone.50'), tt('play/zone.51'), tt('play/zone.52')]) : choice([tt('play/zone.44'), tt('play/zone.45'), tt('play/zone.46')]), 1.8);
  toast(kid ? tt('play/zone.53', { v1: lv >= 2 ? 60 : 30, v2: lv >= 2 ? tt('play/zone.47') : '' }) : boriNow() ? tt('play/zone.62', { v1: lv >= 2 ? 60 : 30 }) : tt('play/zone.48', { v1: lv >= 2 ? 60 : 30, v2: lv >= 2 ? tt('play/zone.47') : '' }), 'lvl');
  return true;
}

/** 장을 깨서 새로 열린 스킬 진화를 한 번 알려 줌 (pd.evoSeen) */
function evoNotice(pd) {
  const fresh = Object.keys(SKILL_EVO).filter(id => skEvoOpen(pd, id) && !(pd.evoSeen || {})[id]);
  const fresh2 = Object.keys(SKILL_EVO2).filter(id => skEvo2Open(pd, id) && !(pd.evoSeen || {})[id + '2']); if (!fresh.length && !fresh2.length && !Object.keys(JOB3).some(id => sk3Open(pd, id) && !(pd.evoSeen || {})[id + '3'])) return;
  pd.evoSeen = pd.evoSeen || {}; for (const id of fresh) pd.evoSeen[id] = 1; for (const id of fresh2) pd.evoSeen[id + '2'] = 1;
  const fresh3 = Object.keys(JOB3).filter(id => sk3Open(pd, id) && !pd.evoSeen[id + '3']); for (const id of fresh3) pd.evoSeen[id + '3'] = 1;
  const names = [...fresh3.map(id => tt('play/zone.73') + JOB3[id][jobOf(pd)].name), ...fresh.filter(id => !fresh2.includes(id)).map(id => { const F = jobForm(pd, id); return F ? F.name + ' ▲' : SKILLS[id].name + ' → ' + SKILL_EVO[id].name; }), ...fresh2.map(id => SKILL_EVO[id].name + ' → ' + SKILL_EVO2[id].name)]; // 전직했으면 직업 기술 이름으로 (12/23)
  setTimeout(() => toast(tt('play/zone.54') + names.join(' · ') + tt('play/zone.55'), 'item r5'), 1200);
}
