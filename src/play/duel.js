// ===================== PvP 대결 (12/22 다시 만듦) =====================
// 상대도 나와 똑같은 코드로 싸움: 희수 둘(A 나 · B 상대)이 저마다 {P·st·pd·fx·projs·ult}를 갖고, 매 프레임 G 에 번갈아 끼워 넣어(duelIn/duelOut)
// updatePlayer·trySkill·tryJob·updateUlt·jobUpdate… 를 그대로 돌림 → 이동·기본 공격·스킬·직업 기술·필살기가 양쪽 똑같음.
// 서로에게 상대는 G.enemies 한 마리(대리 객체 foe — 위치·기절·HP 가 상대 P 에 연결됨)로 보이고, 피해는 duelHit 하나(식은 core/duel.js).
// 상대의 조작은 botThink: 스킬 쓰기 전에 「!」 예고(botWind 초) → 피할 틈, 내 탄·장판·필살기도 어느 정도 피함.
// 흐름: 마주 보는 등장(vs) → N라운드·시작(ready, state 'duel') → 싸움(fight, state 'play') → K.O.(ko) → 2번 먼저 이기면 net/pvp.js pvpEnd.

import { $, CH, DPR, S, VH, VW, ctx } from '../sys/dom.js';
import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { INP } from '../sys/input.js';
import { ITEMS, SKILLS } from '../core/data.js';
import { G } from '../core/state.js';
import { newPD, sk } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { DUEL, duelEdge, duelEst, duelFar, duelFrac, duelPow } from '../core/duel.js';
import { JOBS, JOB_SK, jobForm, jobOf } from '../core/job.js';
import { addDmg, addText, burst, newPlayer, dirOf, updatePlayer, word } from './player.js';
import { evoUpdate, trySkill, updateUlt } from './skills.js';
import { jobOnHit, jobUpdate, mindMul, tryJob } from './jobskill.js';
import { jobFormUpdate } from './jobform.js';
import { calmFx, updateFx, updateProjs } from './fx.js';
import { buildArena } from '../draw/arena.js';
import { W2S, drawHeeAt, enhAura, fr, pRingE, renderGame, shadow, txt } from '../draw/render.js';
import { confirmBox } from '../ui/menu.js';
import { esc, pvpEnd } from '../net/pvp.js';
import { fighterURL } from '../net/rank.js';
import { jobTag } from '../features/job.js';
import { achTag } from '../features/achv.js';
import { tt } from '../sys/i18n.js';

/** 상대가 스킬을 쓰기 전 예고 시간 */
const BOT_WIND = { smash: 0.4, nag: 0.3, flash: 0.5, menhera: 0.25, job: 0.3 };

// ---------- 희수 하나 ----------
/** 랭킹 스냅샷 → 상대 세이브 흉내 (스킬 레벨·직업·깬 장·겉모습) + 고정 능력치 snapSt */
export function rivalPd(s) {
  const d = s.duel || {}, eq0 = newPD().eq, src = s.vis || s.eq || {}, eq = Object.assign({}, eq0); for (const sl of Object.keys(eq0)) if (src[sl] && ITEMS[src[sl]]) eq[sl] = src[sl];
  const w = s.w || {}, base = ITEMS[w.id] && ITEMS[w.id].w || ITEMS[eq.weapon].w || {}, job = s.job || null, car = job === 'career', cr = d.ev || ((s.cleared || 0) > 0 ? [1] : []);
  const pd = /** @type {any} */ ({ lv: s.lv || 1, aw: s.aw || 0, skills: Object.assign({}, s.sk), eq, beq: {}, enh: {}, foods: {}, stats: { ults: 0 }, gold: 0, job, cleared: cr.includes(1) ? 1 : 0, look: { hair: s.hair || 'base' } });
  if (typeof src.cos === 'string') pd.cos = { h: src.cos, own: { [src.cos]: 1 } }; // 꾸미기 한 벌 옷
  for (let c = 2; c <= 6; c++) if (cr.includes(c)) pd['ch' + c] = { cleared: 1 };
  if (d.off) { pd.evoOff = {}; for (const k of d.off) pd.evoOff[k] = 1; }
  pd.snapSt = { hp: s.hp || 100, mp: d.mp || 50 + ((s.lv || 1) - 1) * 8, atk: s.atk || 10, def: s.def || 0, spd: s.spd || 1, moveSpd: 66 * (s.spd || 1), crit: Math.min(1, s.crit || 0.08), critMul: s.critMul || 1.6, skillMul: s.skm || 1, cdMul: d.cd || (car ? 0.85 : 1), rateMul: d.rm || (car ? 1.2 : 1), aspd: d.as || 0, pierce: d.pc || (car ? 3 : 0), regen: d.rg || (job === 'bride' ? 0.03 : 0),
    weapon: Object.assign({ mul: 1, rate: 2, reach: 16, arc: 110, kb: 60, style: 'punch' }, base, w), job: job && JOBS[job] && (s.lv || 1) >= 50 ? job : null, goldMul: 1, bossMul: 1, boriMul: 1, foodMul: 1, enh: s.enh || 0, enhs: {} };
  return pd;
}
function mkSide(id, pd, snap, nick) {
  const kP = G.P, kd = G.pd, ks = G.st; G.P = null; G.pd = pd; const st = calcStats(); G.pd = kd; G.st = ks; G.P = kP;
  return /** @type {any} */ ({ id, pd, st, snap, nick, job: jobOf(pd), P: null, fx: [], projs: [], ult: null, foe: null, est: duelEst(st, pd), pow: duelPow(st, pd), edge: 1, hot: 0, imm: 0, bot: null, inp: { k: {}, atk: false, joy: { on: false, dx: 0, dy: 0 } },
    ai: { t: 0, gap: 0, orb: 1, back: false, atkT: 0, wind: null, seen: null, flee: false } });
}
/** 상대 눈에 보이는 이 희수 (G.enemies 의 한 마리). 위치·밀림·기절은 진짜 P 를 읽고 씀 */
function mkFoe(X) {
  const e = { type: 'rival', rival: true, duel: X, snap: X.snap, nick: X.nick, m: { name: tt('net/pvp.35', { nickname: X.nick }), ai: 'rival', boss: true, xp: 0, gold: [0, 0], drops: [] }, r: 6, h: 22, w: 14, sc: 1, boss: true, col: '#ff7ab8', atk: 0, def: 0, spd: 0, t: 0, spawnT: 0, deadT: 0, id: ++G.eid, face: 1, hopY: 0, fear: 0, panic: 0, cast: null };
  const link = (k, get, set) => Object.defineProperty(e, k, { get, set: set || (() => { }), enumerable: true });
  for (const k of ['x', 'y', 'kbx', 'kby', 'flash']) link(k, () => X.P[k], v => { X.P[k] = v; });
  link('stun', () => X.P.stun || 0); link('slow', () => X.P.slowT || 0); for (const k of ['confuse', 'mental']) link(k, () => (G.pvp && G.pvp.phase === 'fight' ? Math.max(0, X.P.dizzy || 0) : 0));
  link('hp', () => X.P.hp, v => { X.P.hp = v; }); link('maxHp', () => X.st.hp); link('dead', () => X.P.hp <= 0 && !G.pvp.ko); link('ang', () => Math.atan2(X.P.fy, X.P.fx)); link('mv', () => (X.P.moving ? 40 : 0)); link('atkAnim', () => X.P.atkAnim);
  return e;
}
/** G 에 이 희수를 끼움 / 뺌 */
function duelIn(X) { G.P = X.P; G.st = X.st; G.pd = X.pd; G.fx = X.fx; G.projs = X.projs; G.ult = X.ult; G.enemies = [X.op.foe]; G.boss = X.op.foe; G.pvp.cur = X; }
function duelOut(X) { X.st = G.st; X.fx = G.fx; X.projs = G.projs; X.ult = G.ult; }

// ---------- 시작 ----------
/** 대결 시작. o = { free 연습(점수 없음), match 서버 대결 번호, win·lose 걸린 점수 } */
export function startDuel(opp, o) {
  G.raid = null; G.inf = null; G.tower = null; G.dboss = null; G.walk = null; G.plaza = null; G.auto = false; G.autoAtk = false; G.autoMove = null; G.buddy = null; G.bori = null; G.zone = 0;
  G.drops = []; G.parts = []; G.texts = []; G.bubbles = []; G.pendingEvent = null; G.exitOpen = false; G.bossSpawned = true; G.shake = 0; G.hitstop = 0; G.flash = 0;
  const V = G.pvp = /** @type {any} */ (Object.assign({ opp, phase: 'vs', pt: 0, t: DUEL.time, round: 0, win: [0, 0], log: [], ko: null, over: false, cur: null, secs: 0, dealt: [0, 0] }, o || {}));
  const me = (o && o.me) || {}, land = VW > VH, [top, bot] = duelSafe(); // me = 내 랭킹 줄(닉네임·스냅샷·전투력)
  G.world = buildArena(clamp(Math.floor(VW - 36), 112, land ? 250 : 200), clamp(Math.floor(VH - top - bot - 46), 104, 215));
  V.A = mkSide(0, G.pd, me.snap || {}, me.nickname || tt('play/duel.1')); V.B = mkSide(1, rivalPd(opp.snap || {}), opp.snap || {}, opp.nickname);
  V.A.op = V.B; V.B.op = V.A; V.A.foe = mkFoe(V.A); V.B.foe = mkFoe(V.B); V.A.edge = duelEdge(V.A.pow, V.B.pow); V.B.edge = duelEdge(V.B.pow, V.A.pow); V.B.bot = 'rival';
  duelReset(V); G.state = 'duel'; duelCam(1); document.body.classList.add('inDuel'); duelDom(); vsShow(V, me); sfx('boss');
}
/** 라운드마다: 자리·HP·MP·쿨타임을 처음으로 */
function duelReset(V) {
  const W = G.world, b = W.box, dx = Math.min(54, (b.x1 - b.x0) / 2 - 16);
  for (const X of [V.A, V.B]) {
    G.pd = X.pd; G.P = null; X.st = calcStats(); const P = X.P = Object.assign(newPlayer(W.cx + (X.id ? dx : -dx), W.cy), { fx: X.id ? -1 : 1, fy: 0, dir: X.id ? 'left' : 'right', stun: 0, slowT: 0, dizzy: 0 });
    P.cds = { menhera: DUEL.ultCd, flash: 2.5, job: 4 }; X.fx = []; X.projs = []; X.ult = null; X.hot = 0; X.imm = 0; X.ai.wind = null; X.ai.gap = rand(0.9, 1.6); X.ai.t = 0; X.ai.rest = 0.4; X.ai.sharp = rand(DUEL.sharp[0], DUEL.sharp[1]); // sharp = 이번 라운드 컨디션 (판마다 조금씩 다르게)
  }
  duelIn(V.A); V.cur = null; V.ko = null; V.t = DUEL.time; G.shake = 0; G.hitstop = 0; G.texts = []; G.bubbles = [];
}
/** 위 체력바·아래 버튼이 가리는 높이 (게임 칸) */
function duelSafe() { const u = DPR / S; return VW > VH ? [70 * u, 12 * u] : [104 * u, Math.min(214, CH * 0.26) * u]; }
/** 링이 화면(위 HUD·아래 버튼 빼고)에 다 들어오면 가운데 고정, 아니면 두 희수 가운데를 따라감 */
function duelCam(k) {
  const W = G.world, V = G.pvp, [top, bot] = duelSafe(), bw = W.box.x1 - W.box.x0 + 34, bh = W.box.y1 - W.box.y0 + 46, A = V.A.P, B = V.B.P;
  const tx = (bw <= VW ? W.cx : clamp((A.x + B.x) / 2, W.box.x0 + VW / 2 - 24, W.box.x1 - VW / 2 + 24)) - VW / 2, vh = VH - top - bot;
  const cy = bh <= vh + 2 ? W.cy - 4 : clamp((A.y + B.y) / 2 - 8, W.box.y0 + vh / 2 - 26, W.box.y1 - vh / 2 + 16), ty = cy - top - vh / 2;
  G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k;
}

// ---------- 한 프레임 ----------
export function duelUpdate(dt) {
  const V = G.pvp; if (V.over || V.phase !== 'fight' || !$('#confirm').hidden) { INP.act.clear(); return; } // 기권 확인 창이 떠 있으면 잠깐 멈춤
  if (G.hitstop > 0) { G.hitstop -= dt; for (const t of G.texts) t.t += dt; return; }
  const acts = [...INP.act]; INP.act.clear(); if (acts.includes('menu') || acts.includes('esc')) { duelGive(); return; }
  V.t -= dt; V.secs += dt; const order = (V.flip = !V.flip) ? [V.A, V.B] : [V.B, V.A];
  for (const X of order) { duelIn(X); duelTurn(X, dt, X === V.A ? acts : null); duelOut(X); if (V.ko) break; }
  duelIn(V.A); V.cur = null; if (!V.ko) { G.shake = Math.min(G.shake, V.A.ult || V.B.ult ? 6 : 2.5); G.hitstop = Math.min(G.hitstop, 0.04); } duelCalm(V, dt); duelCam(1 - Math.pow(0.002, dt)); // 둘이 같이 흔들면 어지러워서 한도
  if (V.ko) roundEnd(V, V.ko.op, 'ko'); else if (V.t <= 0) { V.t = 0; roundEnd(V, V.A.P.hp / V.A.st.hp >= V.B.P.hp / V.B.st.hp ? V.A : V.B, 'time'); }
  duelHud();
}
/** 탄·효과 말고 같이 쓰는 것(조각·글자·말풍선·흔들림·함성) */
function duelCalm(V, dt) { const k = G.fx; G.fx = []; updateFx(dt); G.fx = k; calmFx(dt); G.world.hype = Math.max(0, (G.world.hype || 0) - dt * 0.7); }
function duelTurn(X, dt, acts) {
  const P = X.P, keep = { k: INP.k, atk: INP.atk, joy: INP.joy }; X.hot *= Math.pow(0.5, dt / DUEL.tau * 1.44); X.imm -= dt; P.stun -= dt; P.slowT -= dt; P.dizzy -= dt;
  if (X.bot) { botThink(X, dt); INP.k = X.inp.k; INP.atk = X.inp.atk; INP.joy = X.inp.joy; }
  if (P.stun > 0) { INP.k = {}; INP.atk = false; INP.joy = /** @type {any} */ ({ on: false, dx: 0, dy: 0 }); }
  else if (acts) for (const a of acts) { const id = { s1: 'smash', s2: 'nag', s3: 'flash', ult: 'menhera' }[a]; if (id) duelSkill(X, id); else if (a === 'job') duelSkill(X, 'job'); }
  const spd = G.st.moveSpd; if (P.slowT > 0) G.st.moveSpd = spd * 0.68;
  if (G.ult) updateUlt(dt);
  const S0 = G.st; updatePlayer(dt); if (G.st === S0) G.st.moveSpd = spd;
  INP.k = keep.k; INP.atk = keep.atk; INP.joy = keep.joy;
  jobUpdate(dt); evoUpdate(dt); jobFormUpdate(dt); updateProjs(dt);
  for (const f of G.fx) { f.t += dt; if (f.t >= f.dur && f.onEnd && !f.ended) { f.ended = true; f.onEnd(); } } G.fx = G.fx.filter(f => f.t < f.dur);
}
/** 스킬 쓰기 (나·상대 공통) */
function duelSkill(X, id) {
  const P = G.P, u0 = G.ult; if (id === 'job') { if (jobOf(G.pd)) tryJob(); } else trySkill(id);
  if (G.ult && G.ult !== u0) { P.inv = 1; if (X.id) G.ult.by = P; } // 필살기: 모으는 동안만 안 맞음
  if (X.bot) for (const k in P.buffs) { P.buffs[k].quiet = 1; if (P.buffs[k].after) P.buffs[k].after.quiet = 1; } // 상대 버프 알림은 안 띄움
}
/** 상대를 맞힘 (player.js dealDamage 가 넘겨줌) */
export function duelHit(e, raw, o) {
  const V = G.pvp, X = V.cur, T = e.duel, P = T.P; if (!X || V.phase !== 'fight' || P.hp <= 0 || T === X) return 0;
  if (P.inv > 0) { if (!o.miss && Math.random() < 0.3) addText(P.x, P.y - 28, 'MISS', 'mana'); return 0; }
  const crit = !o.noCrit && Math.random() < X.st.crit + (o.critAdd || 0), ult = o.col === 'mental';
  let f = duelFrac(X, raw, crit || ult ? 1 + (X.st.critMul - 1) * (ult ? Math.min(1, X.st.crit) : 1) : 1) * rand(0.92, 1.08);
  if (ult) f *= duelFar(Math.hypot(X.P.x - P.x, X.P.y - P.y));
  if (X.st.stunDmg) f *= mindMul(e); // 멘헤라
  f /= 1 + T.hot / DUEL.hot; T.hot += f;
  let dmg = Math.max(1, Math.round(f * T.st.hp)); const all = dmg;
  if (P.shield > 0) { const ab = Math.min(P.shield, dmg); P.shield -= ab; dmg -= ab; addText(P.x + 6, P.y - 30, '-' + ab, 'mana'); if (P.shield <= 0) { P.shield = 0; P.vowT = 0; burst(P.x, P.y - 10, '#ffd1e6', 10, 70); } } // 새신부 서약
  P.hp -= dmg; P.flash = 0.12; X.dealt = (X.dealt || 0) + all / T.st.hp;
  if (o.kb && o.ang != null) { const k = Math.min(210, o.kb) * (o.hee ? 0.4 : 0.8); P.kbx += Math.cos(o.ang) * k; P.kby += Math.sin(o.ang) * k; }
  if (o.stun && T.imm <= 0) { P.stun = Math.min(DUEL.stunMax, o.stun * DUEL.stun); T.imm = P.stun + DUEL.stunImm; }
  if (o.slow > 0.1) P.slowT = Math.max(P.slowT, Math.min(1.2, o.slow));
  if (o.confuse) { P.dizzy = Math.max(P.dizzy, Math.min(1.6, o.confuse * 0.4)); P.slowT = Math.max(P.slowT, P.dizzy); }
  if (T.id) addDmg(P, dmg, o.col || (crit ? 'crit' : 'dmg'), 0); else addText(P.x, P.y - 24, dmg, 'hurt'); burst(P.x, P.y - 11, T.id ? '#ff7ab8' : '#7ec8ff', crit ? 7 : 3);
  if (T.id) sfx(crit ? 'crit' : 'hit'); else { if (G.time - (V.hurtT || 0) > 0.28) { V.hurtT = G.time; sfx('hurt'); } if (f > 0.05) G.shake = Math.max(G.shake, 3); } // 자잘한 피해는 소리·흔들림 줄임
  G.world.hype = Math.min(1, (G.world.hype || 0) + f * 1.6);
  if (P.hp <= 0) { P.hp = 0; V.ko = T; return dmg; }
  jobOnHit(e, dmg, o); return dmg;
}

// ---------- 상대 조작 ----------
/** 스킬이 닿는 거리 */
function botReach(id) { const F = jobForm(G.pd, id); return F ? F.reach || 110 : id === 'smash' ? 32 : id === 'flash' ? 56 + 4 * sk('flash') : 115; }
const botReady = id => { const P = G.P, S = SKILLS[id]; return sk(id) > 0 && !(P.cds[id] > 0) && P.mp >= S.mp; };
function botPick(X, d) {
  const P = G.P, V = G.pvp, T = X.op, hp = P.hp / G.st.hp, th = T.P.hp / T.st.hp, j = jobOf(G.pd), thr = G.st.weapon.style === 'throw';
  if (botReady('menhera') && d < 112 && (th < 0.75 || hp < 0.65 || V.t < DUEL.time - 14)) return 'menhera';
  if (botReady('flash') && d < Math.min(70, botReach('flash') * 0.82)) return 'flash';
  if (botReady('smash') && d < botReach('smash') * 0.85) return 'smash';
  if (j && !(P.cds.job > 0) && P.mp >= JOB_SK[j].mp && d < { dev: 120, career: 105, cheer: 75, bride: 110, fish: 150, mind: 120 }[j]) return 'job';
  if (botReady('nag') && d < botReach('nag') * 0.9 && (thr || d > 18)) return 'nag';
  return null;
}
/** X.bot = 'rival' 상대(예고 있음) · 'human' 시뮬레이션용 사람 흉내(예고 없이 씀) */
export function botThink(X, dt) {
  const V = G.pvp, P = X.P, T = X.op, a = X.ai, I = X.inp, W = G.world, b = W.box; I.atk = false; I.joy = { on: false, dx: 0, dy: 0 };
  const dx = T.P.x - P.x, dy = T.P.y - P.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; a.t -= dt; a.gap -= dt; a.atkT -= dt;
  if (P.stun > 0) { if (a.wind) { if (a.wind.fx) a.wind.fx.t = a.wind.fx.dur; a.wind = null; } return; } // 맞아서 기절하면 준비하던 스킬이 끊김
  if (a.wind) { a.wind.t -= dt; if (a.wind.fx) { a.wind.fx.x = P.x; a.wind.fx.y = P.y; } if (!a.wind.fx) { const s = 0.55 * a.orb; I.joy = { on: true, dx: -uy * s, dy: ux * s }; } if (a.wind.t <= 0) { const id = a.wind.id; a.wind = null; duelSkill(X, id); a.gap = (X.bot === 'human' ? rand(0.4, 1.1) : rand(0.5, 1.1)) / a.sharp; } return; }
  if (P.castT > 0 || (G.ult && G.ult.t < 0.95)) return;
  const w = G.st.weapon, thr = w.style === 'throw', reach = thr ? Math.min(w.reach, 125) : w.reach + 8, want = thr ? 76 : reach * 0.62;
  if (a.t <= 0) { a.t = rand(0.45, 1.1); a.orb = choice([-1, 1, 1, -1, 0]); a.back = Math.random() < (thr ? 0.12 : 0.24); }
  if (a.atkT <= -a.rest) { a.atkT = rand(1.1, 2.2); a.rest = rand(0.25, 0.65) / a.sharp; } // 때리다가 잠깐씩 쉼
  let mx = 0, my = 0; const rad = a.back && d < 74 ? -0.9 : d > want + 6 ? 1 : d < want - 14 ? -0.8 : 0; mx += ux * rad - uy * a.orb * 0.55; my += uy * rad + ux * a.orb * 0.55;
  // 피하기: 상대 필살기를 모으는 동안 멀리 · 장판 밖으로 · 날아오는 탄 옆으로
  if (T.ult && T.ult.t < 0.95) { if (a.seen !== T.ult) { a.seen = T.ult; a.flee = Math.random() < 0.6 * a.sharp; } if (a.flee) { mx = -ux * 2; my = -uy * 2; } }
  for (const f of T.fx) if ((f.k === 'jzone' || f.k === 'raincloud' || f.k === 'jschool') && !f.follow) { const zx = P.x - f.x, zy = P.y - f.y, zd = Math.hypot(zx, zy) || 1; if (zd < f.r + 4) { mx += zx / zd * 1.1; my += zy / zd * 1.1; } }
  for (const p of T.projs) { const v = Math.hypot(p.vx, p.vy) || 1, rx = P.x - p.x, ry = P.y - 9 - p.y, al = (rx * p.vx + ry * p.vy) / v, cr = (p.vx * ry - p.vy * rx) / v; if (al < 0 || al > 75 || Math.abs(cr) > (p.r || 5) + 8) continue; if (p.dg == null) p.dg = Math.random() < 0.35 * a.sharp; if (p.dg) { const s = cr >= 0 ? 1 : -1; mx += -p.vy / v * s * 1.3; my += p.vx / v * s * 1.3; } }
  if (P.x < b.x0 + 14) mx += 0.9; if (P.x > b.x1 - 14) mx -= 0.9; if (P.y < b.y0 + 12) my += 0.9; if (P.y > b.y1 - 12) my -= 0.9;
  const m = Math.hypot(mx, my); if (m > 0.2) I.joy = { on: true, dx: mx / Math.max(1, m), dy: my / Math.max(1, m) };
  if (d < reach + 6 && a.atkT > 0) I.atk = true;
  if (a.gap > 0) return; const id = botPick(X, d); if (!id) return;
  const wt = X.bot === 'human' ? 0.05 : BOT_WIND[id]; a.wind = { id, t: wt, fx: null }; P.fx = ux; P.fy = uy; P.dir = dirOf(ux, uy); I.atk = false; I.joy = { on: false, dx: 0, dy: 0 };
  if (X.bot === 'human') return;
  word(P.x, P.y - 32, '!', '#ff3a5a', 2.4); sfx('warn'); if (id === 'smash' || id === 'flash') { const r = Math.min(80, botReach(id) + 4); if (r < 82 && !(id === 'smash' && r > 60)) { a.wind.fx = { k: 'circle', x: P.x, y: P.y, r, t: 0, dur: wt + 0.02 }; G.fx.push(a.wind.fx); } }
}

// ---------- 라운드 끝 · 사이 장면 ----------
function roundEnd(V, winner, how) {
  const L = winner.op; V.win[winner.id]++; V.log.push({ w: winner.id ? 0 : 1, t: Math.round((DUEL.time - V.t) * 10) / 10, h: Math.round(winner.P.hp / winner.st.hp * 100) }); V.phase = 'ko'; V.pt = 0; V.how = how; V.last = winner; V.ko = how === 'ko' ? L : null; G.state = 'duel';
  for (const X of [V.A, V.B]) { X.projs = []; X.ult = null; X.fx = X.fx.filter(f => f.k === 'word' || f.k === 'ring'); X.P.moving = false; X.P.atkAnim = 0; X.P.stun = 0; X.P.kbx = X.P.kby = 0; } G.projs = V.A.projs; G.fx = V.A.fx; G.ult = null;
  if (how === 'ko') { burst(L.P.x, L.P.y - 10, '#ffffff', 26, 130); burst(L.P.x, L.P.y - 10, '#ffd84a', 18, 100); G.shake = 9; G.flash = 0.25; sfx('slam'); } else sfx('ding');
  G.world.hype = 1; duelMsg(how === 'ko' ? 'K.O.' : tt('play/duel.2'), winner.id ? 'l' : 'w'); duelHud();
}
/** state 'duel' 에서 매 프레임 (main.js) */
export function duelIdle(dt) {
  const V = G.pvp; if (!V) return; V.pt += dt; const slow = V.phase === 'ko' && V.pt < 0.6 ? 0.3 : 1; if (INP.act.size) { if (V.phase === 'vs' && V.pt > 0.4) V.pt = 9; INP.act.clear(); } INP.atk = false;
  for (const X of [V.A, V.B]) { for (const f of X.fx) f.t += dt * slow; X.fx = X.fx.filter(f => f.t < f.dur); if (X.P.flash > 0) X.P.flash -= dt; } G.fx = V.A.fx;
  duelCalm(V, dt * slow); duelCam(1 - Math.pow(0.01, dt)); if (V.phase === 'ko') G.world.hype = Math.max(G.world.hype, 0.8);
  if (V.phase === 'vs' && V.pt > 2.9) { $('#duelVs').hidden = true; $('#duelHud').hidden = false; readyGo(V); }
  else if (V.phase === 'ready') { if (!V.go && V.pt > 1) { V.go = true; duelMsg(tt('play/duel.3'), 'go'); sfx('lvl'); } if (V.pt > 1.45) { V.phase = 'fight'; G.state = 'play'; INP.act.clear(); } }
  else if (V.phase === 'ko') {
    if (V.last && V.pt > 0.7) { const P = V.last.P; P.hop = Math.abs(Math.sin((V.pt - 0.7) * 9)) * 6; if (!V.cheer) { V.cheer = true; sfx(V.last.id ? 'hurt' : 'lvl'); for (let i = 0; i < 26; i++) G.parts.push({ x: P.x + rand(-34, 34), y: P.y - rand(40, 90), vx: rand(-10, 10), vy: rand(10, 40), life: rand(0.8, 1.5), max: 1.5, col: choice(['#ff7ab8', '#ffd84a', '#7ec8ff', '#a8e08a']), sz: 2, grav: 24 }); } }
    if (V.pt > 2.3) { V.cheer = false; if (Math.max(...V.win) >= DUEL.win) { V.phase = 'end'; pvpEnd(V.win[0] > V.win[1]); } else { duelReset(V); readyGo(V); } }
  }
  duelHud();
}
function readyGo(V) { V.phase = 'ready'; V.pt = 0; V.go = false; V.round++; duelMsg(tt('play/duel.4'), 'rd'); sfx('ding'); }
/** 기권 */
export function duelGive() { const V = G.pvp; if (!V || V.over || V.phase === 'end') return; confirmBox(V.free ? tt('play/duel.5') : tt('play/duel.6'), () => { V.gave = true; V.phase = 'end'; pvpEnd(false); }); }
/** 대결 화면 정리 (결과 창에서 나갈 때) */
export function duelLeave() { const V = G.pvp; if (V && V.A) { G.pd = V.A.pd; G.world = null; } G.pvp = null; G.P = null; G.enemies = []; G.projs = []; G.fx = []; G.boss = null; G.ult = null; document.body.classList.remove('inDuel'); for (const id of ['duelHud', 'duelVs', 'duelMsg']) { const el = document.getElementById(id); if (el) el.hidden = true; } }

// ---------- 그리기 ----------
/** 한 프레임 그리기: 두 희수의 효과·탄을 합쳐서 renderGame */
export function duelRender() {
  const V = G.pvp, A = V.A, B = V.B, K = { fx: G.fx, projs: G.projs, ult: G.ult, state: G.state };
  for (const f of B.fx) { f.by = B.P; if (f.k === 'swing' && !f.ent) f.ent = B.P; } for (const p of B.projs) p.foe = 1;
  G.enemies = [B.foe]; G.fx = A.fx.concat(B.fx); G.projs = A.projs.concat(B.projs); if (!G.ult && B.ult) { B.ult.by = B.P; G.ult = B.ult; } if (V.ko === A) G.state = 'dead';
  const hop = V.last === A && V.phase !== 'fight' ? A.P.hop || 0 : 0; A.P.y -= hop;
  try { renderGame(); } finally { G.fx = K.fx; G.projs = K.projs; G.ult = K.ult; G.state = K.state; A.P.y += hop; }
  if (V.phase !== 'fight' && V.phase !== 'ready') return;
  const mark = (P, s, c) => { const [x, y] = W2S(P.x, P.y - 28 - (P.hop || 0)); txt(s, x, y, S * 4, c, '#2b1b24'); }; if (V.ko !== A) mark(A.P, A.P.stun > 0 ? '@_@' : '▼', A.P.stun > 0 ? '#ffd84a' : '#ff7ab8');
  if (A.P.dizzy > 0 && !(A.P.stun > 0)) mark({ x: A.P.x, y: A.P.y - 6 }, '?!', '#ff7ab8');
}
/** 상대 희수 (net/pvp.js drawRival 이 부름) — 나와 같은 자세·표정 */
export function drawDuelist(e) {
  const X = e.duel, P = X.P, V = G.pvp, keep = G.pd, out = V && V.ko === X; shadow(P.x, P.y, 12); if (!out) enhAura(P.x, P.y, Math.max(X.snap.enh || 0, X.snap.tenh || 0), G.time);
  G.pd = X.pd; try {
    if (out) { ctx.save(); ctx.translate(Math.round(P.x), Math.round(P.y - 4)); ctx.rotate(Math.PI / 2); drawHeeAt(0, 10, 'idle', 'down', 0, {}); ctx.restore(); for (let i = 0; i < 3; i++) { const a = G.time * 3 + i * 2.1; fr(P.x + Math.cos(a) * 9, P.y - 14 + Math.sin(a) * 3, 2, 2, '#ffd84a'); } return; } // 쓰러짐
    const y = P.y - (V && V.last === X && V.phase !== 'fight' ? P.hop || 0 : 0), blink = P.inv > 0 && P.flash <= 0 && Math.floor(G.time * 20) % 2 === 0;
    drawHeeAt(P.x, y, P.moving ? 'walk' : P.atkAnim > 0 ? 'atk' : 'idle', P.dir, P.walkT, { white: P.flash > 0, alpha: blink ? 0.45 : 1 });
  } finally { G.pd = keep; }
  if (P.shield > 0) { pRingE(P.x, P.y - 10, 11, 13, '#ffd1e6'); pRingE(P.x, P.y - 10, 10, 12, '#ffffff'); }
}

// ---------- 화면 (HTML) ----------
function duelDom() {
  if (document.getElementById('duelHud')) { $('#duelHud').hidden = true; $('#duelMsg').hidden = true; return; }
  const side = k => `<div class="dhs ${k}"><span class="dhf"><img alt=""></span><div class="dhb"><b></b><div class="dhp"><u></u><i></i><em></em></div><div class="dmp"><i></i></div></div></div>`;
  const d = document.createElement('div'); d.innerHTML = tt('play/duel.7', { v1: side('l'), v2: side('r') });
  while (d.firstChild) document.body.appendChild(d.firstChild);
  $('#duelGive').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); duelGive(); }); $('#duelVs').addEventListener('pointerdown', () => { const V = G.pvp; if (V && V.phase === 'vs' && V.pt > 0.4) V.pt = 9; });
}
function vsShow(V, me) {
  const card = (k, s, nick, pow) => tt('play/duel.8', { k, v1: fighterURL(Object.assign({}, s, { bori: false }), 6), v2: achTag(s.ttl), v3: jobTag(s.job), v4: esc(nick), v5: s.lv || 1, v6: s.aw ? '★' + s.aw : '', pow });
  const el = $('#duelVs'), ms = me.snap || {}; el.innerHTML = card('l', ms, V.A.nick, me.power || 0) + card('r', V.opp.snap || {}, V.B.nick, V.opp.power || 0) + `<div class="vsx">VS</div><div class="vsf">${V.free ? tt('play/duel.9') : tt('play/duel.10', { v1: V.win0 || 0, v2: V.lose0 || 0 })}</div>`; el.hidden = false; $('#duelHud').hidden = true;
  const im = [...document.querySelectorAll('#duelHud .dhf img')]; /** @type {any} */ (im[0]).src = fighterURL(Object.assign({}, ms, { bori: false }), 4); /** @type {any} */ (im[1]).src = fighterURL(Object.assign({}, V.opp.snap || {}, { bori: false }), 4);
  const nm = [...document.querySelectorAll('#duelHud .dhb>b')]; nm[0].textContent = V.A.nick; nm[1].textContent = V.B.nick; DHC = {};
}
let DHC = {};
/** 위쪽 양옆 체력바·시간·이긴 라운드 (값이 바뀔 때만 고침) */
export function duelHud() {
  const V = G.pvp; if (!V || !V.A) return; const set = (k, v, f) => { if (DHC[k] !== v) { DHC[k] = v; f(v); } };
  [['l', V.A], ['r', V.B]].forEach(([k, X]) => { const q = s => /** @type {HTMLElement} */ (document.querySelector('#duelHud .dhs.' + k + ' ' + s)), hp = Math.max(0, X.P.hp / X.st.hp);
    set(k + 'h', Math.round(hp * 1000) / 10, v => { q('.dhp i').style.width = v + '%'; q('.dhp u').style.width = v + '%'; q('.dhp').classList.toggle('low', v < 25); }); set(k + 'n', Math.ceil(hp * 100), v => { q('.dhp em').textContent = v + '%'; });
    set(k + 'm', Math.round(X.P.mp / X.st.mp * 100), v => { q('.dmp i').style.width = v + '%'; }); });
  set('t', Math.ceil(V.t), v => { $('#duelT').textContent = v; $('#duelT').className = v <= 10 ? 'low' : ''; });
  set('w', V.win.join(), () => { $('#duelW').hidden = DUEL.win < 2; const dot = (n, k) => Array.from({ length: DUEL.win }, (_, i) => `<i class="${k}${i < n ? ' on' : ''}"></i>`); $('#duelW').innerHTML = dot(V.win[0], 'l').reverse().join('') + dot(V.win[1], 'r').join(''); });
}
/** 화면 가운데 큰 글씨 */
function duelMsg(t, cls) { const el = $('#duelMsg'); el.hidden = true; void el.offsetWidth; el.textContent = t; el.className = cls; el.hidden = false; }
