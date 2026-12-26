// ===================== 스킬 강화 화면 속 연습장 (12/26 사용자 「업그레이드하는 맛이 많이 나야지」) =====================
// 메뉴 「스킬 강화」 맨 위 작은 화면에서 희수가 고른 스킬을 진짜로 씀 — 그림만 흉내 낸 게 아니라 게임 코드(trySkill·renderGame)를 그대로 돌림.
// 방법: G 의 값을 통째로 연습장 것으로 바꿔 끼우고(yardIn) 한 프레임 돌려 그린 뒤 되돌림(yardOut). 큰 캔버스에 그려서 가운데만 작은 캔버스로 옮기고,
//       바로 뒤에 원래 화면(필드·로비)이 같은 프레임에 덮어 그리므로 안 보임. main.js frame 이 메뉴 상태에서 먼저 부름.
// 세이브는 복사본(D.pd)이라 골드·기록·저장에 아무 영향 없음(saveGame·killEnemy·jAddGold 가 G.demo 면 막음). V2 는 자기 그림을 써서 연습장 없음.
import { DPR, VH, VW, cv, viewZoom } from '../sys/dom.js';
import { SND } from '../sys/audio.js';
import { INP } from '../sys/input.js';
import { G } from '../core/state.js';
import { calcStats } from '../core/items.js';
import { TR_IDS, trOf } from '../core/trait.js';
import { jobOf } from '../core/job.js';
import { buildYard } from '../draw/arena.js';
import { renderGame } from '../draw/render.js';
import { newPlayer, updatePlayer } from './player.js';
import { evoUpdate, trySkill, updateUlt } from './skills.js';
import { jobUpdate, tryJob } from './jobskill.js';
import { jobFormUpdate } from './jobform.js';
import { trUpdate } from './trait.js';
import { spawnEnemy } from './enemies.js';
import { calmFx, updateFx, updateProjs } from './fx.js';

/** 곰인형이 서는 자리 (희수에게서) */
const YARD_AT = [[34, -12], [44, 14], [68, -4], [92, 16], [96, -20], [-34, 6]];
/** 다시 쓰기까지 기다리는 시간 (초) */
const YARD_GAP = { smash: 2, nag: 2.3, flash: 2.6, menhera: 3.9, job: 4.2 };
export const YARD = { on: false, off: false, id: '', t: 0, last: 0, want: false, hp: 1, casts: 0, g: /** @type {any} */ (null), pd: /** @type {any} */ (null), src: /** @type {any} */ (null) };

/** G·조작을 연습장 것으로 바꿔 끼우고 fn 실행 → 되돌림 */
function yardIn(fn) {
  const D = YARD, keep = {}, inp = { k: INP.k, atk: INP.atk, joy: INP.joy }, hush = SND.hush, g = /** @type {any} */ (G);
  for (const k in g) { keep[k] = g[k]; g[k] = D.g[k]; } for (const k in D.g) g[k] = D.g[k];
  INP.k = {}; INP.atk = false; INP.joy = /** @type {any} */ ({ on: false, dx: 0, dy: 0 }); SND.hush = true;
  try { return fn(); } finally { for (const k in g) { D.g[k] = g[k]; g[k] = keep[k]; } INP.k = inp.k; INP.atk = inp.atk; INP.joy = inp.joy; SND.hush = hush; }
}
function yardFoes(hp) {
  G.enemies = []; YARD_AT.forEach(([x, y], i) => { const e = /** @type {any} */ (spawnEnemy('bear', G.world.cx - 40 + x, G.world.cy + y)); Object.assign(e, { hx: e.x, hy: e.y, hp, maxHp: hp, def: 0, elite: false, sc: 1, spawnT: 0.05 + i * 0.04 }); });
}
/** 연습장 열기: 지금 세이브의 복사본으로 (장비·스킬 레벨·직업 그대로) */
function yardOpen(pd, id) {
  const D = YARD, c = D.pd = JSON.parse(JSON.stringify(pd)); c.skl = {}; c.guide = 99; c.boost = undefined; for (const k of TR_IDS) if (k !== 'job') c.skills[k] = Math.max(1, c.skills[k] || 0);
  D.src = pd; D.id = id; D.t = 0; D.last = -0.1; D.want = true;
  D.g = { state: 'play', demo: 1, zone: 0, world: buildYard(), time: G.time, pd: c, st: null, P: null, enemies: [], projs: [], fx: [], drops: [], parts: [], texts: [], bubbles: [], cam: { x: 0, y: 0 }, shake: 0, hitstop: 0, flash: 0, flashT: 0, eid: 1e6, bossSpawned: true };
  yardIn(() => { const W = G.world; calcStats(); G.P = newPlayer(W.cx - 40, W.cy); G.P.fx = 1; G.P.fy = 0; G.P.dir = 'right'; yardAim(); });
  D.on = true;
}
/** 곰인형 체력 = 강화 안 했을 때 세 번쯤 써야 쓰러질 만큼 → 강화할수록 빨리 쓰러지는 게 보임. (강화 0 으로 미리 한 번 돌려 보고 정함) */
function yardAim() {
  const D = YARD, skl = D.pd.skl; D.pd.skl = {}; yardFoes(1e15); for (const e of G.enemies) e.spawnT = 0; yardCast(); for (let i = 0; i < 100; i++) yardStep(1 / 30);
  D.hp = Math.max(1, ...G.enemies.map(e => 1e15 - e.hp)) * 2.5; D.pd.skl = skl; G.fx = []; G.projs = []; G.texts = []; G.parts = []; G.bubbles = []; G.ult = null; G.shake = 0; G.hitstop = 0; G.flash = 0; G.P.buffs = {}; G.P.kbx = G.P.kby = 0; G.P.x = G.world.cx - 40; G.P.y = G.world.cy; calcStats(); yardFoes(D.hp);
}
function yardCast() { const P = G.P; P.cds = {}; P.mp = G.st.mp; P.hp = G.st.hp; P.castT = 0; P.fx = 1; P.fy = 0; if (YARD.id === 'job') tryJob(); else trySkill(YARD.id); }
/** 강화 화면에서 스킬을 골랐을 때 */
export function yardPick(id) { const D = YARD; if (!D.on || D.id === id) return; D.id = id; D.last = D.t - 0.1; D.want = true; yardIn(yardAim); }
/** 방금 강화했으니 바로 한 번 보여 줌 */
export function yardShow() { YARD.want = true; }

function yardStep(dt) {
  const P = G.P, W = G.world; G.time += dt; if (G.hitstop > 0) { G.hitstop -= dt; for (const t of G.texts) t.t += dt; return; }
  for (const b of Object.values(P.buffs)) { b.quiet = 1; if (b.after) b.after.quiet = 1; } P.idleT = 0; P.mp = G.st.mp;
  // 버프 스킬(야근 모드·떼창)은 기본 공격이 달라지는 걸 보여 줌
  INP.atk = YARD.id === 'job' && !!(P.buffs.overtime || P.buffs.chant);
  if (G.ult) updateUlt(dt); const wait = G.ult && G.ult.t < 0.95; updatePlayer(dt);
  if (P.castT <= 0 && !G.ult) { const k = Math.min(1, dt * 5); P.x += (W.cx - 40 - P.x) * k; P.y += (W.cy - P.y) * k; } // 제자리로
  if (!wait) {
    for (const e of G.enemies) yardFoe(e, dt); jobUpdate(dt); evoUpdate(dt); jobFormUpdate(dt); trUpdate(dt); updateProjs(dt);
    G.enemies = G.enemies.filter(e => !e.gone);
  }
  updateFx(dt); calmFx(dt); G.shake = Math.min(G.shake, 2);
}
function yardFoe(e, dt) {
  e.t += dt; if (e.flash > 0) e.flash -= dt; if (e.spawnT > 0) { e.spawnT -= dt; return; }
  if (e.dead) { e.deadT -= dt; if (e.deadT <= -0.45) Object.assign(e, { dead: false, x: e.hx, y: e.hy, hp: e.maxHp, spawnT: 0.4, stun: 0, slow: 0, confuse: 0, mental: 0, kbx: 0, kby: 0, burnD: 0, weakT: 0 }); return; } // 쓰러지면 제자리에 다시
  e.x += e.kbx * dt; e.y += e.kby * dt; const kd = Math.pow(0.003, dt); e.kbx *= kd; e.kby *= kd; for (const k of ['stun', 'slow', 'confuse', 'mental']) if (e[k] > 0) e[k] -= dt;
  if (!(e.stun > 0)) { const k = Math.min(1, dt * 2.2); e.x += (e.hx - e.x) * k; e.y += (e.hy - e.y) * k; } e.face = G.P.x > e.x ? 1 : -1;
}

/** 매 프레임 (main.js). 화면에 연습장이 있을 때만 돎 */
export function yardFrame(dt) {
  const D = YARD, c = /** @type {HTMLCanvasElement | null} */ (D.off || IS_V2 ? null : document.querySelector('#menu:not([hidden]) .trcv')); if (!c || !G.pd || !jobOf(G.pd) || !c.clientWidth) { D.on = false; return; }
  try {
    const id = c.dataset.id || 'smash'; if (!D.on || D.src !== G.pd || D.pd.job !== G.pd.job) yardOpen(G.pd, id); else if (D.id !== id) yardPick(id);
    const skl = trOf(G.pd), w = Math.min(cv.width, Math.round(c.clientWidth * DPR)), h = Math.min(cv.height, Math.round(c.clientHeight * DPR)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    yardIn(() => {
      D.pd.skl = { [D.pd.job]: skl }; D.t += dt; const since = D.t - D.last;
      if (!G.ult && G.hitstop <= 0 && (since > YARD_GAP[D.id] || (D.want && since > 0.6))) { D.last = D.t; D.want = false; D.casts++; yardCast(); }
      yardStep(dt); viewZoom(0.7);
      try { G.cam.x = G.world.cx - VW / 2; G.cam.y = G.world.cy - 17 - VH / 2; renderGame(); } finally { viewZoom(0); }
    });
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')); g.imageSmoothingEnabled = false; g.drawImage(cv, Math.round((cv.width - w) / 2), Math.round((cv.height - h) / 2), w, h, 0, 0, w, h);
  } catch (e) { D.off = true; D.on = false; c.hidden = true; console.error(e); }
}
