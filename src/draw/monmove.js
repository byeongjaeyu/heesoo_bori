// ===================== 몬스터 움직임 (12/24 「게임 완성도」) =====================
// 몬스터 그림은 한 장뿐이라 예전엔 바닥을 미끄러져 다녔음 → 그림은 그대로 두고 눌림·늘어남·기울임·통통거림을 매 프레임 계산.
// 종류(m.ai)마다 다름: 걷는 몹 = 뒤뚱뒤뚱 · 뛰는 몹 = 떠오를 때 길쭉, 닿을 때 납작 · 떠다니는 몹 = 가는 쪽으로 기욺 · 돌진하는 몹 = 웅크렸다가 앞으로 · 던지는 몹 = 던지기 직전 움츠림.
// 새 몬스터·보스는 따로 할 것 없음. 움직임 줄이기 설정이면 예전처럼 가만히.
import { G } from '../core/state.js';
import { ctx } from '../sys/dom.js';
import { clamp } from '../core/util.js';
import { pCirc } from './sprite.js';
import { fr } from './render.js';

let CALM = null;
export const calmMon = () => { if (CALM == null) { try { CALM = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { CALM = false; } } return CALM; };
const FLAT = { sx: 1, sy: 1, lean: 0, ox: 0, oy: 0 };
/** 지금 모양: sx·sy 가로세로 배율(발 기준) · lean 머리가 옆으로 간 거리(px) · ox·oy 자리 */
export function monPose(e) {
  if (calmMon()) return FLAT; if (e.ra != null) return { sx: 1, sy: 1 - Math.abs(e.ra) * 0.05, lean: e.ra * (e.h || 40) * 0.42, ox: 0, oy: 0 }; // 오뚝이 (기강잡기)
  const T = G.time, m = e.mv || (e.mv = { t: T, x: e.x, y: e.y, vx: 0, v: 0, ph: (e.id || 0) * 1.7, hit: 0, land: 0, go: 0, hy: 0, fl: 0, cd: 0, sh: 0, st: e.st });
  const dt = clamp(T - m.t, 0, 0.05), big = e.boss, H = e.h || 18, hy = e.hopY || 0, ai = e.m.ai, k = big ? 0.55 : 1;
  if (dt > 0) {
    const ix = (e.x - m.x) / dt, iy = (e.y - m.y) / dt, sp = Math.hypot(ix, iy), kb = Math.hypot(e.kbx || 0, e.kby || 0) > 25, q = 1 - Math.pow(0.0004, dt);
    m.vx += ((kb || sp > 600 ? 0 : ix) - m.vx) * q; m.v += ((kb || sp > 600 ? 0 : sp) - m.v) * q;
    m.ph += dt * clamp(4 + m.v * (big ? 0.1 : 0.22), 4, big ? 11 : 17);
    m.hit = Math.max(0, m.hit - dt * 6); m.land = Math.max(0, m.land - dt * 6); m.go = Math.max(0, m.go - dt * 5);
    if (e.flash > m.fl + 0.02) { m.hit = 1; m.hd = (e.kbx || 0) > 0 ? 1 : (e.kbx || 0) < 0 ? -1 : (G.P && G.P.x > e.x ? -1 : 1); }
    if (m.hy > 1.5 && hy <= 0.6) m.land = 1;
    if ((e.atkCd || 0) > m.cd + 0.5) { m.go = 1; m.gd = G.P && G.P.x > e.x ? 1 : -1; } // 덤벼들기
    if (e.shootT != null) { if (e.shootT > m.sh + 1) { m.go = 1; m.gd = (e.face > 0 ? 1 : -1) * -0.7; } m.sh = e.shootT; } // 던지고 난 반동
    if (big && e.st !== m.st) { if (e.st !== 'idle') m.land = Math.max(m.land, 0.8); m.st = e.st; } // 보스가 다음 동작으로 바뀔 때 한 번 움찔
    m.fl = Math.max(0, e.flash || 0); m.cd = e.atkCd || 0; m.hy = hy; m.x = e.x; m.y = e.y; m.t = T;
  } else if (dt === 0 && T < m.t) m.t = T;
  let sx = 1, sy = 1, lean = 0, ox = 0, oy = 0; const mv = clamp((m.v - 3) / 14, 0, 1), sw = Math.sin(m.ph), dir = clamp(m.vx / 30, -1, 1);
  if (e.stun > 0) { lean = Math.sin(T * 9 + m.ph) * H * 0.05 * k; sy = 0.96; sx = 1.03; }
  else if (ai === 'hop') {
    const c = e.t % 1.1;
    if (hy > 0) { const u = Math.cos(c / 0.45 * Math.PI); sy = 1 + 0.12 * Math.abs(u); sx = 1 - 0.08 * Math.abs(u); lean = dir * H * 0.07; }
    else if (c > 0.9) { const u = (c - 0.9) / 0.2; sy = 1 - 0.16 * u; sx = 1 + 0.12 * u; }
    else { const u = Math.sin(e.t * 3) * 0.02; sy = 1 + u; sx = 1 - u; }
  } else if (ai === 'float' || hy > 2.5) { lean = (dir * 0.13 + Math.sin(e.t * 3 - 0.9) * 0.035) * H * k; const u = Math.sin(e.t * 3) * 0.035 * k; sy = 1 + u; sx = 1 - u; }
  else if (e.st === 'dash' || m.v > 95) { const d = m.vx < -8 ? -1 : m.vx > 8 ? 1 : 0; lean = d * H * 0.16 * k; sy = 1 - 0.07 * k; sx = 1 + 0.09 * k; oy = -Math.abs(Math.sin(T * 22)) * 1.2; }
  else if (e.st === 'tele' && !big) { sy = 0.86; sx = 1.1; lean = -Math.sign(e.dx || 0) * H * 0.09; ox = Math.sin(T * 60) * 0.6; }
  else {
    const br = Math.sin(e.t * (e.st === 'rest' ? 9 : big ? 2.2 : 2.8) + m.ph * 0) * (big ? 0.016 : e.st === 'rest' ? 0.05 : 0.028) * (1 - mv); sy = 1 + br; sx = 1 - br * 0.8;
    lean = (sw * (big ? 0.03 : 0.085) + dir * 0.03) * H * mv; oy = -Math.abs(sw) * (big ? 1.4 : 1.9) * mv; const pl = (0.5 - Math.abs(sw)) * 0.09 * k * mv; sy -= pl; sx += pl;
    if (ai === 'ranged' && e.shootT < 0.35 && e.shootT > 0) { const u = 1 - e.shootT / 0.35; sy *= 1 - 0.13 * u; sx *= 1 + 0.09 * u; lean -= (e.face > 0 ? 1 : -1) * H * 0.09 * u; }
  }
  if (m.land > 0) { sy *= 1 - 0.17 * m.land * k; sx *= 1 + 0.14 * m.land * k; }
  if (m.go > 0) { const u = Math.sin(m.go * Math.PI) * (m.gd || 0); ox += u * 3; lean += u * H * 0.1 * k; }
  if (m.hit > 0) { const u = m.hit * (big ? 0.3 : 1); sy *= 1 - 0.15 * u; sx *= 1 + 0.15 * u; lean += (m.hd || 0) * H * 0.13 * u; }
  return { sx, sy, lean, ox, oy };
}
/** 나타날 때: 바닥에서 뿅 하고 솟음 (p 0~1) */
export function monSpawnPose(p) { if (calmMon()) return FLAT; const c = 2.2, b = 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2), sy = Math.max(0.05, b); return { sx: clamp(2 - sy, 0.75, 1.35), sy, lean: 0, ox: 0, oy: 0 }; }
/** 쓰러질 때: 하얗게 납작 → 길쭉해지며 사라짐 (p 0~1). 그 자리에 연기 fx 'poof' 가 남음 */
export function monDiePose(p) { if (calmMon()) return FLAT; return p < 0.35 ? { sx: 1 + p * 0.9, sy: 1 - p * 0.9, lean: 0, ox: 0, oy: 0 } : { sx: Math.max(0.08, 1.3 - (p - 0.35) * 1.9), sy: 0.7 + (p - 0.35) * 1.15, lean: 0, ox: 0, oy: -(p - 0.35) * 7 }; }
/** 발을 기준으로 모양을 바꿔서 그리기 (그림·왕관·막대기를 한꺼번에) */
export function withPose(x, y, h, o, draw) {
  if (o === FLAT) { draw(); return; }
  ctx.save(); ctx.translate(Math.round(x) + o.ox, Math.round(y) + o.oy); ctx.transform(o.sx, 0, -o.lean / Math.max(1, h), o.sy, 0, 0); ctx.translate(-Math.round(x), -Math.round(y)); draw(); ctx.restore();
}
const puffAt = (x, y, r, c) => { r = Math.round(r); if (r < 1) { fr(x, y, 1, 1, '#ffffff'); return; } pCirc(ctx, Math.round(x), Math.round(y), r + 1, '#2b1b24'); pCirc(ctx, Math.round(x), Math.round(y), r, c); if (r > 2) fr(Math.round(x) - Math.ceil(r / 2), Math.round(y) - Math.ceil(r / 2), 2, 1, '#ffffff'); };
/** 쓰러진 자리의 뿅 연기 (fx 'poof' {x, y 가운데, r 크기, col, big}) */
export function drawPoof(f) {
  const n = f.big ? 11 : 6, out = 1 - Math.pow(1 - Math.min(1, f.t / f.dur), 3), p = f.t / f.dur; if (f.t < 0) return;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + (f.seed || 0), d = f.r * (0.35 + 0.95 * out) * (i % 2 ? 1 : 0.72), late = f.big ? (i % 3) * 0.1 : 0, q = clamp((p - late) / (1 - late), 0, 1);
    if (q <= 0) continue; puffAt(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.72 - out * 4, f.r * 0.42 * (1 - q * q) * (i % 2 ? 0.8 : 1), i % 3 ? '#fff6ea' : '#ffe0ee');
  }
  for (let i = 0; i < (f.big ? 8 : 4); i++) { const a = i / (f.big ? 8 : 4) * 6.283 + 0.6 + (f.seed || 0), d = f.r * (0.6 + 1.5 * out), x = Math.round(f.x + Math.cos(a) * d), y = Math.round(f.y + Math.sin(a) * d * 0.8 - 3 + p * p * 8), s = p < 0.55 ? 2 : 1; if (p > 0.9) break; fr(x - s, y, s * 2 + 1, 1, f.col); fr(x, y - s, 1, s * 2 + 1, f.col); fr(x, y, 1, 1, '#ffffff'); }
}
