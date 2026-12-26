// ===================== 하드 보스 패턴 (12/26) — 51마리 모두에게 똑같이 걸리는 「더 세게」 =====================
// 보스마다 가진 원래 패턴(장·던전 파일의 ai)은 그대로 쓰고, 그 위에:
//   1) 처음부터 화난 상태 (자기 체력을 낮게 봄 — HARD.see) + 움직임·준비 25% 빠르게 (예고 그림도 같이 짧아짐)
//   2) 쏘는 패턴 → 겹탄: 0.4초 뒤 사이사이로 한 번 더
//   3) 예고 원 → 여진: 터진 뒤 지금 서 있는 자리에 하나 더 / 예고 선 → 균열: 서 있는 자리를 엇갈려 지나가는 선 하나 더
//   4) 돌진 → 불길: 지나간 자리가 2.4초 동안 탐
// 필살기(심판·반쪽·레이저 …)와 하드 전용 세 가지는 play/dbult.js. 피해는 모두 최대 HP 의 % (e.pct).
import { rand } from '../core/util.js';
import { HARD } from '../core/hard.js';
import { G } from '../core/state.js';
import { sfx } from '../sys/audio.js';
import { burst, hurtPlayer } from './player.js';
import { AI, shootAt } from './enemies.js';

/** 예고가 끝나는 때를 보스 시계(e.stT)로 재는 그림 — 보스가 빨라진 만큼 같이 짧게 */
const HB_TELE = ['circle', 'line', 'del10', 'hot9'];
/** 타원 안 (그림과 같은 모양) */
const hbIn = (x, y, r) => { const dx = (G.P.x - x) / r, dy = (G.P.y - y) / (r * 0.6); return dx * dx + dy * dy <= 1; };
/** 체력을 낮게 보면 안 되는 보스: 보정 대마왕은 절반에서 보정 희수로 바뀜(진짜 체력으로) */
const TRUE_HP = ['mirrorking'];

/** 보스 한 프레임 (enemies.js updateEnemy 가 AI 대신 부름) */
export function hardAi(e, dt, sp, dP) {
  const old = new Set(G.fx), hp = e.hp, see = TRUE_HP.includes(e.type) ? hp : hp * HARD.see, st0 = e.st, H = e.hx || (e.hx = { echo: [], q: [], qT: 0, burn: 0, burnT: 0 });
  H.on = 1; e.hp = see; AI[e.m.ai](e, dt * HARD.spd, sp, dP); if (e.hp === see) e.hp = hp; else e.hp = hp + e.hp - see; H.on = 0;
  for (const f of G.fx) {
    if (old.has(f)) continue; if (!HB_TELE.includes(f.k)) continue; f.dur /= HARD.spd;
    if (f.k === 'circle') hbAfter(H, { k: 'circle', t: f.dur + 0.12, r: Math.min(40, Math.max(28, f.r * 0.7)) });
    else if (f.k === 'line' && e.st !== 'tele' && e.st !== 'dash') hbAfter(H, { k: 'line', t: f.dur + 0.12, a: f.a });
  }
  if (e.st === 'dash') { H.burnT -= dt; if (H.burnT <= 0) { H.burnT = 0.045; hbFlame(e, H); } } else if (st0 === 'dash') H.burnT = 0;
}
/** 여진·균열은 한꺼번에 하나씩, 1.5초에 한 번 */
function hbAfter(H, q) { if (H.q.length || H.qT > 0) return; H.q.push(q); H.qT = q.t + 1.5; }
function hbFlame(e, H) {
  G.fx.push({ k: 'hflame', x: e.x, y: e.y, r: 13, seed: rand(0, 9), t: 0, dur: 2.4, onTick(f) { if (e.dead) { f.dur = Math.min(f.dur, f.t + 0.3); return; } if (f.t > 0.35 && H.burn <= 0 && hbIn(f.x, f.y, f.r + 3)) { H.burn = 0.6; hurtPlayer(e.atk * 0.8, Object.assign({}, hbSrc(e), { noKb: 1 })); } } });
}
const hbSrc = e => ({ pct: e.pct, atk: e.atk, x: e.x, y: e.y });
/** 겹탄 예약 (enemies.js shootAt 이 부름 — 필살기 탄막은 빼고) */
export function hardShot(e, kind, ang, spd) { const H = e.hx; if (!H || !H.on || H.echo.length > 40 || G.projs.length > 170) return; H.echo.push({ t: 0.4, kind, a: ang + 0.13, s: spd * 0.85 }); }
/** 겹탄·여진 진행 (매 프레임, play/dboss.js) */
export function hardTick(dt) {
  const e = G.boss, H = e && e.hx; if (!e || e.dead || !H) return; const P = G.P;
  H.qT -= dt; H.burn -= dt;
  if (H.echo.length) { const now = []; H.echo = H.echo.filter(q => (q.t -= dt) > 0 || (now.push(q), false)); if (e.stun <= 0) for (const q of now) shootAt(e, q.kind, q.a, q.s); }
  for (const q of H.q.splice(0)) {
    if ((q.t -= dt) > 0) { H.q.push(q); continue; } if (e.stun > 0) continue;
    if (q.k === 'circle') { const x = P.x, y = P.y, r = q.r; G.fx.push({ k: 'circle', x, y, r, t: 0, dur: 0.72, onEnd() { if (e.dead) return; G.shake = Math.max(G.shake, 4); sfx('smash'); G.fx.push({ k: 'ring', x, y, r, col: '#ff5a3a', t: 0, dur: 0.35 }); burst(x, y, '#ff8a3c', 12, 100); if (hbIn(x, y, r + 2)) hurtPlayer(e.atk * 1.2, Object.assign(hbSrc(e), { x, y })); } }); }
    else { const a = q.a + Math.PI / 2 + rand(-0.3, 0.3), L = 130, x = P.x - Math.cos(a) * L, y = P.y - 4 - Math.sin(a) * L, w = 20; G.fx.push({ k: 'line', x, y, a, len: L * 2, w, t: 0, dur: 0.72, onEnd() { if (e.dead) return; G.shake = Math.max(G.shake, 4); sfx('smash'); for (let i = 1; i < 8; i++) burst(x + Math.cos(a) * L * 2 * i / 8, y + Math.sin(a) * L * 2 * i / 8, i % 2 ? '#ffd84a' : '#ff8a3c', 3, 70); if (Math.abs(-(P.x - x) * Math.sin(a) + (P.y - 4 - y) * Math.cos(a)) < w / 2 + 3) hurtPlayer(e.atk * 1.2, hbSrc(e)); } }); }
  }
}
