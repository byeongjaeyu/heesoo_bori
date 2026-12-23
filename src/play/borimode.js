// ===================== 필드: 보리를 직접 조종 (9장 마지막 스테이지, 12/23 사용자 「보리는 다른 강아지들을 무서워하고 가족 외에 사람을 보면 진짜 사탄 들린 것처럼 짖어」) =====================
// G.P = 보리(그림·공격·기술만 바뀌고 HP·음식·자동사냥은 그대로), G.heeF = 뒤따라오며 같이 싸우는 희수. 숫자·이름 core/bori.js, 그림 draw/ch9fx.js.
// 지나가는 사람 G.pas: 낯선 사람 → 「경계 모드」(더 세게·빨리 물고 저절로 짖음) / 강아지 산책 → 보리가 얼어붙음(안 맞음) → 희수가 달려와 안아 줌(회복 + 보호막).
import { angDiff, choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { VW } from '../sys/dom.js';
import { G } from '../core/state.js';
import { sk } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { boriNow, skEvo } from '../core/chapter.js';
import { SKP } from '../core/job.js';
import { BM } from '../core/bori.js';
import { addText, bubble, burst, collide, dealDamage, dirOf, moveToward, nearestEnemy, word } from './player.js';
import { banner, toast } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';

const live = e => !e.dead && e.spawnT <= 0;
const later = (t, fn) => G.fx.push({ k: 'jwait', x: 0, y: 0, t: 0, dur: t, onEnd: fn });
/** 보리가 하는 말 (필드 말풍선은 희수 말 대신 이걸로) */
export const barkTxt = () => choice([tt('play/borimode.1'), tt('play/borimode.2'), tt('play/borimode.3'), tt('play/borimode.4'), tt('play/borimode.5'), tt('play/borimode.6')]);

/** 스테이지에 들어갈 때 (zone.js startZone) */
export function boriEnter() {
  const W = G.world; G.pas = null; G.pasT = 13; G.pasN = 0; G.heeF = null; if (!boriNow()) return;
  G.heeF = { x: W.start.x - 16, y: W.start.y + 6, dir: 'up', t: 0, cd: 1, atkT: 0, moving: false, hugT: 0, h: 21 };
}
/** 처음 들어갔을 때 이야기 다음에 */
export function boriHello() { if (!boriNow()) return; banner(tt('play/borimode.7'), tt('play/borimode.19'), 'stage'); toast(tt('play/borimode.8'), 'item r2'); }

/** 기본 공격: 물기 (player.js doAttack 대신) */
export function boriBite() {
  const P = G.P, w = G.st.weapon; if (P.scare > 0 || P.zoomB) { P.atkCd = 0.1; return; }
  const fl = sk('fist'), ev = fl > 0 && skEvo(G.pd, 'fist'), fm = 1 + (ev ? 0.14 : 0.1) * fl, big = (P.fistN = (P.fistN || 0) + 1) % 4 === 0, gd = P.buffs.guard;
  const t = nearestEnemy(P.x, P.y - 3, w.reach + 30); if (t) { const a = Math.atan2((t.y - t.h * 0.3) - (P.y - 4), t.x - P.x); P.fx = Math.cos(a); P.fy = Math.sin(a); P.dir = dirOf(P.fx, P.fy); }
  P.atkCd = 1 / (w.rate * (1 + 0.03 * fl) * (G.st.rateMul || 1) * (1 + (G.st.aspd || 0)) * (gd ? BM.guardRate : 1)); P.atkAnim = 0.18; P.idleT = 0;
  const a = Math.atan2(P.fy, P.fx); if (t && Math.hypot(t.x - P.x, t.y - P.y) > t.r + 9) { P.x += Math.cos(a) * 4; P.y += Math.sin(a) * 4; collide(P, 4); } // 덥석 달려들기
  let hit = false; for (const e of G.enemies) { if (!live(e)) continue; const dx = e.x - P.x, dy = (e.y - e.h * 0.3) - (P.y - 4), d = Math.hypot(dx, dy);
    if (d < w.reach + e.r && (d < e.r + 7 || angDiff(Math.atan2(dy, dx), a) < 1.9)) { dealDamage(e, G.st.atk * w.mul * fm * (big ? 1.5 : 1), { kb: big ? 130 : w.kb, ang: a, critAdd: big ? 0.3 : 0 }); hit = true; } }
  G.fx.push({ k: 'chomp', x: P.x + Math.cos(a) * 15, y: P.y - 5 + Math.sin(a) * 12, a, big, t: 0, dur: big ? 0.32 : 0.22 });
  sfx(hit ? 'punch' : 'swing'); if (hit) { G.hitstop = big ? 0.05 : 0.02; G.shake = Math.max(G.shake, big ? 3 : 1); }
}
const heal = r => { const P = G.P, h = Math.max(1, Math.round(G.st.hp * r)); if (P.hp <= 0 || P.hp >= G.st.hp) return; P.hp = Math.min(G.st.hp, P.hp + h); addText(P.x, P.y - 24, '+' + h, 'heal'); };
/** 짖기 한 물결: r 안 전부 + 앞쪽 두 배 */
function barkWave(A, lv, ev, i, r) {
  const P = G.P; G.fx.push({ k: 'barkw', x: P.x + (P.fx < 0 ? -6 : 6), y: P.y - 8, r, a: Math.atan2(P.fy, P.fx), i, ev, t: 0, dur: 0.5 }); G.shake = Math.max(G.shake || 0, 4 + i); sfx('bark');
  for (const e of G.enemies) { if (!live(e)) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > r + e.r) continue; dealDamage(e, A * SKP.nag(lv, ev) * SKP.nagN(lv) * (e.boss ? BM.barkBoss : BM.bark), { kb: 70, ang: Math.atan2(e.y - P.y, e.x - P.x), fear: i < 2 ? 0.5 : 0, stun: i === 2 ? (ev ? 1.4 : 0.9) : 0, confuse: i === 2 && ev ? 2 : 0 }); }
}
const CAST9 = {
  smash(lv, ev, A) { // 우다다: 가까운 적부터 차례로 꿰뚫고 달림 (혼자뿐이면 그 적을 여러 번 왕복)
    const P = G.P, ns = G.enemies.filter(e => live(e) && Math.hypot(e.x - P.x, e.y - P.y) < 135).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, BM.zoomN + (ev ? 3 : 0)); const pts = [];
    if (!ns.length) pts.push({ x: P.x + P.fx * 90, y: P.y + P.fy * 90 });
    let q = P; for (const e of ns) { const a = Math.atan2(e.y - q.y, e.x - q.x), k = e.r + 16; const p = { e, x: e.x + Math.cos(a) * k, y: e.y + Math.sin(a) * k }; pts.push(p); q = p; }
    const b = ns.find(e => e.boss); if (b || ns.length === 1) { const e = b || ns[0]; for (let i = 1; i < BM.zoomBoss; i++) { const a = rand(0, 6.28); pts.push({ x: e.x + Math.cos(a) * (e.r + 26), y: e.y + Math.sin(a) * (e.r + 18) }); pts.push({ x: e.x - Math.cos(a) * (e.r + 26), y: e.y - Math.sin(a) * (e.r + 18) }); } }
    P.zoomB = { pts, i: 0, t: 0, hits: {}, seg: 0, dmg: A * SKP.smash(lv, ev) * BM.zoom, ev, max: ev ? 1.7 : 1.4 }; sfx('gohome'); word(P.x, P.y - 24, tt('play/borimode.9'), '#ffd84a', 1.9);
  },
  nag(lv, ev, A) { const P = G.P, t = nearestEnemy(P.x, P.y, 120); if (t) { P.fx = t.x < P.x ? -1 : 1; P.fy = 0.01; } P.castT = 0.55; P.rage = 0.8; const R = [62, 82, ev ? 118 : 102];
    barkWave(A, lv, ev, 0, R[0]); later(0.22, () => { if (boriNow()) barkWave(A, lv, ev, 1, R[1]); }); later(0.46, () => { if (boriNow()) barkWave(A, lv, ev, 2, R[2]); }); },
  flash(lv, ev, A) { const P = G.P, r = 56 + 4 * lv; P.castT = 0.75; P.belly = 0.75; P.inv = Math.max(P.inv, 0.75); G.fx.push({ k: 'belly', x: P.x, y: P.y - 6, r, t: 0, dur: 0.9 }); sfx('ding'); word(P.x, P.y - 26, tt('play/borimode.10'), '#ff9fcf', 1.8); heal(BM.heal * (ev ? 1.5 : 1));
    for (const e of G.enemies) if (live(e) && Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) { dealDamage(e, A * SKP.flash(lv) * BM.beg, { stun: SKP.stun(lv) * (ev ? 1.3 : 1) }); if (!e.dead) G.fx.push({ k: 'lovee', ent: e, x: e.x, y: e.y, t: 0, dur: e.boss ? 0.6 : SKP.stun(lv) }); } }
};
export function boriCast(id, lv, ev) { CAST9[id](lv, ev, G.st.atk); }
/** 거대 보리: 0.95초 동안 부풀고 → 세 번 짖음 (skills.js updateUlt 가 boriUltTick 을 부름) */
export function boriUltStart(ev) { const U = G.ult; U.bori = 1; U.evo = ev; U.dur = ev ? 3 : 2.6; U.n = 0; U.waves = []; G.P.castT = 0.95; }
export function boriUltTick(U) {
  const T = [0.95, 1.45, 1.95], P = G.P; P.inv = Math.max(P.inv, 0.3); if (U.n >= 3 || U.t < T[U.n]) return; const i = U.n++; U.applied = true; U.waves.push(U.t); G.shake = 9 + i * 2; G.flash = 0.14; sfx('bark'); sfx(i === 2 ? 'ult' : 'slam');
  const base = G.st.atk * (G.st.skillMul || 1) * SKP.ult(U.lv, U.evo) * BM.ult[U.evo ? 1 : 0][i];
  for (const e of G.enemies) { if (e.dead) continue; e.spawnT = 0; dealDamage(e, base, { trueDmg: true, noCrit: true, col: 'mental', stun: i === 2 ? 1.6 : 0.4 }); if (!e.dead && !e.boss) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.kbx += Math.cos(a) * 160; e.kby += Math.sin(a) * 160; } }
}
/** 경계 모드 · 겁먹음 때문에 달라지는 걸음 */
export const boriSpd = () => { const P = G.P; return !P ? 1 : P.scare > 0 ? 0 : P.buffs.guard ? 1.15 : 1; };

// ---------- 매 프레임 (fx.js update) ----------
export function boriModeUpdate(dt) {
  if (!boriNow()) return; const P = G.P; if (P.rage > 0) P.rage -= dt; if (P.belly > 0) P.belly -= dt; if (P.shield9 > 0 && (P.shieldT = (P.shieldT || 0) - dt) <= 0) P.shield9 = 0;
  if (P.zoomB) zoomTick(P, dt); heeTick(P, dt); pasTick(P, dt);
  if (P.buffs.guard) { P.barkT = (P.barkT || 0) - dt; if (P.barkT <= 0 && !G.ult) { P.barkT = 0.85; const r = 48; G.fx.push({ k: 'barkw', x: P.x, y: P.y - 8, r, a: Math.atan2(P.fy, P.fx), i: 0, t: 0, dur: 0.35 }); sfx('bark'); for (const e of G.enemies) if (live(e) && Math.hypot(e.x - P.x, e.y - P.y) < r + e.r) dealDamage(e, G.st.atk * 0.7, { kb: 60, ang: Math.atan2(e.y - P.y, e.x - P.x), fear: 0.4 }); } }
}
function zoomTick(P, dt) {
  const z = P.zoomB; z.t += dt; P.castT = 0.05; P.inv = Math.max(P.inv, 0.2); const pt = z.pts[z.i];
  if (pt) { const px = P.x, on = pt.e && !pt.e.dead, tx = clamp(on ? pt.e.x : pt.x, 24, G.world.W - 24), ty = clamp(on ? pt.e.y : pt.y, (G.world.top || 34) + 4, G.world.H - 18); // 적이 움직여도 쫓아가서 꿰뚫음
    moveToward(P, tx, ty, 370, dt); if (Math.abs(P.x - px) > 0.1) P.fx = P.x > px ? 1 : -1; if (Math.hypot(tx - P.x, ty - P.y) < (on ? 7 : 5)) { z.i++; z.next = 1; } }
  for (const e of G.enemies) { if (!live(e)) continue; const n = z.hits[e.id] || { n: 0, seg: -1 }; if (n.seg === z.seg || n.n >= (e.boss || z.pts.length > 3 && G.enemies.length < 2 ? BM.zoomBoss : 1)) continue; if (Math.hypot(e.x - P.x, e.y - P.y) < e.r + 9) { z.hits[e.id] = { n: n.n + 1, seg: z.seg }; dealDamage(e, z.dmg * (e.boss ? 0.85 : 1), { kb: 110, ang: Math.atan2(e.y - P.y, e.x - P.x) + rand(-0.4, 0.4), stun: 0.4, critAdd: 0.1 }); sfx('hit'); } }
  if (z.next) { z.next = 0; z.seg++; }
  if (Math.random() < dt * 60) G.parts.push({ x: P.x + rand(-4, 4), y: P.y - rand(0, 4), vx: rand(-18, 18), vy: rand(-14, 0), life: 0.4, max: 0.4, col: choice(['#ffffff', '#e8dcc8', '#c8b090']), sz: 2, grav: 0 });
  G.fx.push({ k: 'ghostb', x: P.x, y: P.y, face: P.fx < 0 ? -1 : 1, t: 0, dur: 0.22 });
  if (z.i >= z.pts.length || z.t > z.max) { P.zoomB = null; if (z.ev) { G.fx.push({ k: 'ring', x: P.x, y: P.y - 4, r: 44, col: '#ffd84a', t: 0, dur: 0.4 }); for (const e of G.enemies) if (live(e) && Math.hypot(e.x - P.x, e.y - P.y) < 44 + e.r) dealDamage(e, z.dmg * 0.5, { kb: 140, ang: Math.atan2(e.y - P.y, e.x - P.x), stun: 0.5 }); G.shake = 5; sfx('smash'); } }
}
/** 뒤따라오는 희수: 보리 곁을 지키면서 가까운 적을 때림 (맞지 않음) */
function heeTick(P, dt) {
  const H = G.heeF; if (!H) return; H.t += dt; H.cd -= dt; H.atkT -= dt; H.hugT -= dt; const far = Math.hypot(H.x - P.x, H.y - P.y);
  if (far > 230) { H.x = P.x - 14; H.y = P.y + 4; }
  let tgt = null, bd = 62; if (!(P.scare > 0)) for (const e of G.enemies) { if (!live(e)) continue; const d = Math.hypot(e.x - H.x, e.y - H.y) - e.r; if (d < bd && Math.hypot(e.x - P.x, e.y - P.y) < 95 + e.r) { bd = d; tgt = e; } }
  const go = (x, y, v) => { const ox = H.x, oy = H.y; moveToward(H, x, y, v, dt); collide(H, 4); const dx = H.x - ox, dy = H.y - oy; H.moving = Math.hypot(dx, dy) > 0.15; if (H.moving) H.dir = dirOf(dx, dy); };
  H.moving = false;
  if (P.scare > 0) { go(P.x + (H.x < P.x ? -9 : 9), P.y + 1, 210); if (Math.hypot(H.x - P.x, H.y - P.y) < 13) { // 안아 주기
    P.scare = 0; H.hugT = 1.1; P.castT = 0.5; P.shield9 = Math.round(G.st.hp * 0.2); P.shieldT = 9; heal(0.15); G.fx.push({ k: 'hug9', x: P.x, y: P.y - 12, t: 0, dur: 1.1 }); sfx('lvl'); bubble(H, choice([tt('play/borimode.11'), tt('play/borimode.12'), tt('play/borimode.13')]), 1.8); toast(tt('play/borimode.14'), 'item r2'); } return; }
  if (H.hugT > 0) { H.dir = P.x > H.x ? 'right' : 'left'; return; }
  if (tgt) { const d = Math.hypot(tgt.x - H.x, tgt.y - H.y); if (d > tgt.r + 15) go(tgt.x, tgt.y, G.st.moveSpd * 1.1); else H.dir = dirOf(tgt.x - H.x, tgt.y - H.y);
    if (d < tgt.r + 22 && H.cd <= 0) { H.cd = 0.8; H.atkT = 0.2; const w = G.st.heeW || G.st.weapon, a = Math.atan2(tgt.y - tgt.h * 0.35 - (H.y - 8), tgt.x - H.x); G.fx.push({ k: 'swing', ent: H, a, reach: 24, arc: 2.6, t: 0, dur: 0.18, style: 'swing', wpn: G.pd.eq.weapon, side: Math.random() < 0.5 }); dealDamage(tgt, G.st.atk * w.mul * w.rate * 0.8 * BM.hee, { kb: 50, ang: a, hee: 1 }); } }
  else { const side = H.x < P.x ? -1 : 1, tx = P.x + side * 15, ty = P.y + 5; if (Math.hypot(tx - H.x, ty - H.y) > 6) go(tx, ty, Math.max(G.st.moveSpd * 1.05, far > 60 ? 170 : 80)); else if (P.idleT > 0.6) H.dir = 'down'; }
}
/** 지나가는 사람: 낯선 사람과 강아지 산책이 번갈아 */
function pasTick(P, dt) {
  const W = G.world, S = G.pas;
  if (!S) { if (G.bossSpawned && G.boss) return; G.pasT -= dt; if (G.pasT > 0 || G.exitOpen || G.ult) return; const dog = (G.pasN = (G.pasN || 0) + 1) % 2 === 0, dir = Math.random() < 0.5 ? 1 : -1, x0 = clamp(P.x - dir * (VW / 2 + 26), 22, W.W - 22);
    G.pas = { dog, folk: dog ? choice(['momF', 'uncle', 'girl']) : choice(['bizM', 'travM', 'shopM', 'uncle']), dir, x: x0, y: clamp(P.y + rand(-34, 34), (W.top || 34) + 30, W.H - 40), t: 0, st: 'walk' }; if (Math.abs(x0 - P.x) < 70) G.pas.dir = x0 < P.x ? 1 : -1; return; }
  S.t += dt; const v = S.st === 'run' ? 125 : dog9(S) ? 32 : 36; S.x += S.dir * v * dt; const d = Math.hypot(S.x - P.x, S.y - P.y);
  if (S.st === 'walk' && d < 74 && !P.zoomB && !G.ult) {
    if (S.dog) { S.st = 'past'; P.scare = 3; P.inv = Math.max(P.inv, 3); P.kbx = P.kby = 0; word(P.x, P.y - 24, '!!', '#7ec8ff', 2); sfx('warn'); toast(tt('play/borimode.15'), 'warn'); }
    else { S.st = 'run'; S.dir = S.x < P.x ? -1 : 1; P.fx = S.x < P.x ? -1 : 1; P.fy = 0.01; P.buffs.guard = { name: tt('play/borimode.16'), t: BM.guardT, atk: BM.guardAtk, quiet: 1 }; calcStats(); P.barkT = 0; P.rage = BM.guardT; word(P.x, P.y - 26, tt('play/borimode.17'), '#ff3a4a', 2.2); word(S.x, S.y - 36, '!', '#ffd84a', 2); G.shake = 5; toast(tt('play/borimode.18'), 'lvl'); } }
  if (P.scare > 0) { P.scare -= dt; P.inv = Math.max(P.inv, 0.2); }
  if (S.x < 6 || S.x > W.W - 6 || S.t > 16) { G.pas = null; G.pasT = rand(17, 24); }
}
const dog9 = S => S.dog;
/** 희수 품 보호막 (hurtPlayer) */
export function boriAbsorb(dmg) { const P = G.P; if (!(P.shield9 > 0) || !boriNow()) return dmg; const ab = Math.min(P.shield9, dmg); P.shield9 -= ab; addText(P.x + 6, P.y - 24, '-' + ab, 'mana'); if (P.shield9 <= 0) { P.shield9 = 0; burst(P.x, P.y - 8, '#ffd1e6', 10, 70); } return dmg - ab; }
