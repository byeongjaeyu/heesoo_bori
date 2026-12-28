// ===================== 보스 던전 필살 패턴 (12/21) =====================
// 사용자 「4스테이지(4번 던전)부턴 보스 쎄게 — 50%·99% 피해 패턴, 겁나 어려운 패턴」.
// 던전마다 원래 보스 패턴(chapters/dgN.js) 위에 「필살기」를 얹음 — 4번(wed) 1단계 · 5번(snore) 2 · 6번(bill) 3 · 7번(robo) 4 · 8번(holi) 5(12/22, 간격만 더 짧음) · 9번(bath) 6(12/23).
// 피해는 최대 HP 비율 그대로(방어력·맞은 뒤 무적 무시, 새신부 보호막은 먼저 받음 — player.js hurtPlayer src.hpFrac·force).
//   심판     : 맵 전체가 빨개지고 안전지대(초록 원)만 남음 → 밖에 있으면 99%  (3단계부터 안전지대 1개)
//   반쪽 강타 : 왼쪽/오른쪽(또는 위/아래) 반을 차례로 → 50% 두 번
//   추적 표식 : 발밑에 0.6초마다 표식 3~4개 → 1초 뒤 터짐 50%
//   회전 레이저(2단계~): 보스에서 2~3줄이 돌아감 → 닿을 때마다 50%(0.8초에 한 번) · 보스 바로 옆(반지름 36)은 안전, 같이 돌며 피해도 됨
//   탄막 지옥(3단계~): 3~4갈래 나선 탄막 4초
// 하드 보스(12/26, G.dboss.hard 1~4단계 — 하드로 들어온 보스 던전): 위 다섯 가지를 더 자주 + 하드 전용 세 가지
//   바둑판   : 맵이 바둑판으로 갈려 흰 칸·검은 칸이 번갈아 세 번 → 50% (빨갛지 않은 칸으로 한 칸씩)
//   도넛     : 보스 둘레 안쪽 → 바깥쪽 → 안쪽 → 50% (떨어졌다 붙었다 떨어지기)      — 2단계부터
//   탄막 벽  : 위나 아래에서 탄 줄이 밀려옴, 빈틈 하나 → 줄 하나 25%쯤                — 3단계부터
//   심판의 안전지대가 천천히 움직이고, 레이저는 중간에 거꾸로 돌고, 4단계는 필살기가 끝나자마자 하나 더 올 때가 있음
//   첫 필살기 5초 뒤 · 체력 60%에서 심판 · 30% 아래 광폭화
// 간격(12/28 싸움이 60초로 짧아져서 3분의 2로): 1단계 16초 → 7단계 8초, 처음은 입장 7초 뒤, 체력 50% 아래로 처음 내려가면 바로 심판, 15% 아래는 광폭화(간격 ×0.6).
// 필살기 준비·발동 중엔 보스의 원래 패턴은 새로 시작하지 않음(이미 하던 건 마저 함).
import { choice, clamp, rand } from '../core/util.js';
import { G } from '../core/state.js';
import { sfx } from '../sys/audio.js';
import { banner } from '../ui/dialog.js';
import { bubble, burst, hurtPlayer, word } from './player.js';
import { shootAt } from './enemies.js';
import { tt } from '../sys/i18n.js';

/** 던전 id → 필살기 단계 (없으면 필살기 없음) */
export const ULT_LV = { wed: 1, snore: 2, bill: 3, robo: 4, holi: 5, bath: 6, stor: 7 };
/** 단계별: 간격(초) · 쓸 수 있는 패턴 */
const ULT_CFG = { 1: { gap: 16, pats: ['half', 'chase', 'judge'] }, 2: { gap: 14, pats: ['half', 'chase', 'judge', 'laser'] }, 3: { gap: 12, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] }, 4: { gap: 10, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] }, 5: { gap: 9, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] }, 6: { gap: 8.5, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] }, 7: { gap: 8, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] } };
export const ULT_DMG = { judge: 0.99, big: 0.5 };
const ULT_FIRST = 7;
/** 하드 단계별: 원래 필살기의 몇 단계처럼(lv) · 간격 · 준비 시간 배수 · 쓸 수 있는 패턴 */
export const HARD_ULT = { 1: { lv: 3, gap: 10.5, quick: 0.95, pats: ['half', 'chase', 'judge', 'laser', 'cells'] }, 2: { lv: 4, gap: 9.5, quick: 0.88, pats: ['half', 'chase', 'judge', 'laser', 'cells', 'donut', 'barrage'] }, 3: { lv: 6, gap: 8.5, quick: 0.82, pats: ['half', 'chase', 'judge', 'laser', 'cells', 'donut', 'barrage', 'wall'] }, 4: { lv: 7, gap: 8, quick: 0.78, pats: ['half', 'chase', 'judge', 'laser', 'cells', 'donut', 'barrage', 'wall'] } };
const HARD_FIRST = 5;
/** 하드 스테이지 보스의 탄막 모양 (장마다) */
const HARD_BULLET = { 1: 'confetti', 2: 'water', 3: 'note', 4: 'heart', 5: 'zzz', 6: 'ticket', 7: 'water', 8: 'jeon', 9: 'water', 10: 'star10' };
/** 지금 보스의 필살기 단계 (없으면 0) */
const ultLv = V => V.hard ? HARD_ULT[V.hard].lv : ULT_LV[V.id] || 0;
const ultGap = V => V.hard ? HARD_ULT[V.hard].gap : ULT_CFG[ultLv(V)].gap;
const ultPats = V => V.hard ? HARD_ULT[V.hard].pats : ULT_CFG[ultLv(V)].pats;
const ultBullet = V => ULT_BULLET[V.id] || (V.hard && V.def && HARD_BULLET[V.def.ch]) || 'coin';
/** 필살기를 시작해도 되는 때: 뛰거나 돌진하는 중이 아닐 때 (하드 — 원래 패턴이 빨라서 겹치면 못 피함) */
const ultCalm = e => ['roam', 'walk', 'float', 'idle', 'rest', 'land'].includes(e.st);
const ULT_BULLET = { wed: 'heart', snore: 'zzz', bill: 'ticket', robo: 'chip', holi: 'saying', bath: 'soap', stor: 'pix10' };

const ultW = () => G.world;
const ultTop = () => (ultW().top || 34) + 10;
/** 필살기 피해: 최대 HP × frac */
function ultHit(frac, e) { hurtPlayer(1, { hpFrac: frac, force: 1, noKb: 1, x: e ? e.x : G.P.x, y: e ? e.y : G.P.y }); }
/** 원 안(그림과 같은 타원 — 가로 r · 세로 0.6r) */
const ultInEll = (x, y, c, r) => { const dx = (x - c.x) / r, dy = (y - c.y) / (r * 0.6); return dx * dx + dy * dy <= 1; };

/** 매 프레임 (dboss.js dbossUpdate) */
export function dbultUpdate(dt) {
  const V = G.dboss, e = G.boss; if (!V || V.over || !e || e.dead) return;
  const lv = ultLv(V); if (!lv) return; const F0 = V.hard ? HARD_FIRST : ULT_FIRST;
  const U = V.ult || (V.ult = { el: 0, next: F0, cur: null, half50: false, enr: false }); if (e.talk10) return; // 보정 희수가 걸어 나오는 동안은 기다림
  U.el += dt;
  if (!U.half50 && e.hp < e.maxHp * (V.hard ? 0.6 : 0.5) && U.el > F0) { U.half50 = true; if (!U.cur) { dbultStart('judge'); return; } }
  if (!U.enr && e.hp < e.maxHp * (V.hard ? 0.3 : 0.15) && U.el > F0) { U.enr = true; G.shake = 12; sfx('boss'); bubble(e, tt('play/dbult.1'), 2); banner(V.hard ? tt('play/dbult.11') : tt('play/dbult.2'), tt('play/dbult.3'), 'danger'); }
  if (U.cur) {
    const over = V.hard >= 3 && ['chase', 'barrage', 'wall'].includes(U.cur.k); ultRun(U, e, dt); // 하드 3단계부터는 이 셋이 도는 동안 보스가 원래 패턴도 같이 씀
    if (!over && ['roam', 'walk', 'float'].includes(e.st)) e.stT = Math.max(e.stT || 0, 0.5); if (!over && e.pat != null) e.pat = Math.max(e.pat, 0.5); return; }
  if (U.el >= U.next && (!V.hard || ultCalm(e) || U.el > U.next + 3)) dbultStart(ultPick(V, U));
}
/** 다음 필살기 (하드는 같은 것을 두 번 잇따라 안 씀) */
function ultPick(V, U) { const L = ultPats(V), k = choice(V.hard ? L.filter(p => p !== U.last) : L); U.last = k; return k; }
/** 필살기 시작 (테스트도 부름) */
export function dbultStart(kind) {
  const V = G.dboss, e = G.boss; if (!V || !e || e.dead) return;
  const lv = ultLv(V) || 1, hard = V.hard || 0, U = V.ult || (V.ult = { el: ULT_FIRST, next: ULT_FIRST, cur: null, half50: false, enr: false });
  const W = ultW(), P = G.P, quick = hard ? HARD_ULT[hard].quick : lv >= 4 ? 0.85 : 1; G.shake = 8; sfx('boss');
  const C = U.cur = /** @type {any} */ ({ k: kind, t: 0, done: false });
  if (kind === 'judge') {
    // 안전지대: 내 위치에서 70~200 떨어진 곳 (3단계부터 1개)
    const n = lv >= 3 ? 1 : 2; C.holes = [];
    for (let i = 0; i < n; i++) { const a = rand(0, 6.28), d = rand(70, 200); C.holes.push({ x: clamp(P.x + Math.cos(a) * d, 50, W.W - 50), y: clamp(P.y + Math.sin(a) * d * 0.7, ultTop() + 30, W.H - 40) }); }
    C.r = hard ? 42 : 46; C.wind = 3.0 * quick; if (hard) for (const h of C.holes) { const a = rand(0, 6.28); h.vx = Math.cos(a) * 20; h.vy = Math.sin(a) * 12; } // 하드: 안전지대가 천천히 움직임
    C.fx = { k: 'ultzone', holes: C.holes, r: C.r, W: W.W, H: W.H, t: 0, dur: C.wind };
    G.fx.push(C.fx); bubble(e, tt('play/dbult.4'), 2); banner(tt('play/dbult.5'), tt('play/dbult.6'), 'danger');
  } else if (kind === 'half') {
    const vert = Math.random() < 0.5, first = Math.random() < 0.5 ? 0 : 1;
    C.rects = [0, 1].map(i => vert ? { x: i ? W.W / 2 : 0, y: ultTop(), w: W.W / 2, h: W.H - ultTop() } : { x: 0, y: i ? (ultTop() + W.H) / 2 : ultTop(), w: W.W, h: (W.H - ultTop()) / 2 });
    if (first) C.rects.reverse(); C.step = 0; C.wind = [1.7 * quick, 1.0 * quick];
    G.fx.push({ k: 'ultrect', ...C.rects[0], t: 0, dur: C.wind[0] }); bubble(e, tt('play/dbult.7'), 1.6);
  } else if (kind === 'chase') {
    C.left = hard ? 4 + hard : lv >= 4 ? 4 : 3; C.gap = hard ? 0.48 : 0.6; C.dropT = 0; C.marks = []; bubble(e, tt('play/dbult.8'), 1.6);
  } else if (kind === 'laser') {
    const n = lv >= 4 ? 3 : 2, a0 = Math.atan2(P.y - e.y, P.x - e.x) + Math.PI / n;
    C.ang = Array.from({ length: n }, (_, i) => a0 + i * 2 * Math.PI / n); C.dir = Math.random() < 0.5 ? 1 : -1; C.spd = 0.6 + lv * 0.08; // 보스 품(반지름 36)은 안전 · 빙 돌며 피할 수 있는 속도
    C.wind = 1.3 * quick; C.live = hard ? 5.4 : 4.5; C.ox = e.x; C.oy = e.y; C.cd = 0;
    C.fx = { k: 'ultbeam', x: e.x, y: e.y - 10, ang: C.ang, len: 460, w: 22, in: 36, live: false, t: 0, dur: C.wind + C.live };
    G.fx.push(C.fx); bubble(e, tt('play/dbult.9'), 1.6);
  } else if (kind === 'barrage') {
    C.live = 4; C.shT = 0; C.sa = rand(0, 6.28); C.arms = lv >= 4 ? 4 : 3; bubble(e, tt('play/dbult.10'), 1.6);
  } else if (kind === 'cells') {
    const x0 = 0, y0 = ultTop() - 10, nx = Math.round(W.W / 74), ny = Math.round((W.H - y0) / 64); C.g = { x0, y0, cw: W.W / nx, ch: (W.H - y0) / ny, nx, ny };
    C.par = cellPar(C.g, P.x, P.y); C.step = 0; C.wind = [1.35 * quick, 1.15 * quick, 1.05 * quick]; ultCells(C); bubble(e, tt('play/dbult.12'), 1.6);
  } else if (kind === 'donut') {
    C.r = 84; C.step = 0; C.wind = [1.45 * quick, 1.7 * quick, 1.35 * quick]; C.ox = e.x; C.oy = clamp(e.y, ultTop() + 40, W.H - 40); ultDonut(C);
  } else if (kind === 'wall') {
    C.left = 3 + (hard >= 4 ? 1 : 0); C.shT = 0; C.dir = Math.random() < 0.5 ? 1 : -1; C.gx = P.x; C.sgn = Math.random() < 0.5 ? 1 : -1; C.t1 = 0; bubble(e, tt('play/dbult.13'), 1.6);
  }
}
/** 바둑판에서 그 자리 칸의 색 (0·1) */
const cellPar = (g, x, y) => (clamp(Math.floor((x - g.x0) / g.cw), 0, g.nx - 1) + clamp(Math.floor((y - g.y0) / g.ch), 0, g.ny - 1)) % 2;
const ultCells = C => { G.fx.push({ k: 'ultcells', g: C.g, par: C.par, t: 0, dur: C.wind[C.step] }); };
/** 도넛 한 단계: 짝수 = 안쪽이 위험, 홀수 = 바깥쪽이 위험 */
function ultDonut(C) { const out = C.step % 2 === 1; G.fx.push({ k: 'ultdonut', x: C.ox, y: C.oy, r: C.r, out, W: ultW().W, H: ultW().H, t: 0, dur: C.wind[C.step] }); word(G.P.x, G.P.y - 38, out ? tt('play/dbult.14') : tt('play/dbult.15'), out ? '#7cf07c' : '#ffd84a', 2); }
/** 탄막 벽 한 줄: 희수 화면 바로 밖에서 밀려옴, 폭 46 빈틈 하나 */
function ultWall(C, e) {
  const W = ultW(), P = G.P, y = P.y - C.dir * 185, half = 23, kind = ultBullet(G.dboss); C.sgn = -C.sgn;
  C.gx = clamp(P.x + C.sgn * rand(26, 62), 50, W.W - 50);
  for (let x = Math.max(8, P.x - 230); x < Math.min(W.W - 6, P.x + 230); x += 13) { if (Math.abs(x - C.gx) < half) continue; G.projs.push({ k: kind, x, y, vx: 0, vy: C.dir * 118, r: 3, dmg: e.atk * 1.7, life: 3, enemy: true, rot: rand(0, 6), col: '#ff7ab8', pct: e.pct, patk: e.atk, wall: 1 }); }
  sfx('pop');
}
function ultEnd(U) {
  const V = G.dboss, gap = ultGap(V) * (U.enr ? 0.6 : 1);
  U.cur = null; U.next = U.el + gap * rand(0.85, 1.1);
  if (V.hard >= 4 && !U.chain && Math.random() < 0.4) { U.chain = 1; U.next = U.el + 1.2; } else U.chain = 0; // 하드 4단계: 가끔 바로 하나 더
}
function ultRun(U, e, dt) {
  const C = U.cur, P = G.P; C.t += dt;
  if (C.k === 'judge') {
    for (const h of C.holes) if (h.vx) { h.x += h.vx * dt; h.y += h.vy * dt; if (h.x < 46 || h.x > ultW().W - 46) h.vx *= -1; if (h.y < ultTop() + 24 || h.y > ultW().H - 34) h.vy *= -1; }
    if (C.t >= C.wind) {
      G.shake = 14; sfx('slam'); burst(P.x, P.y, '#ff3a5a', 30, 200);
      for (const h of C.holes) G.fx.push({ k: 'ring', x: h.x, y: h.y, r: C.r, col: '#7cf07c', t: 0, dur: 0.5 });
      if (!C.holes.some(h => ultInEll(P.x, P.y, h, C.r))) ultHit(ULT_DMG.judge, e);
      ultEnd(U);
    }
  } else if (C.k === 'half') {
    if (C.t >= C.wind[C.step]) {
      const R = C.rects[C.step]; G.shake = 10; sfx('slam'); burst(R.x + R.w / 2, R.y + R.h / 2, '#ff3a5a', 20, 180);
      if (P.x >= R.x && P.x <= R.x + R.w && P.y >= R.y && P.y <= R.y + R.h) ultHit(ULT_DMG.big, e);
      C.t = 0; C.step++;
      if (C.step >= C.rects.length) ultEnd(U); else G.fx.push({ k: 'ultrect', ...C.rects[C.step], t: 0, dur: C.wind[C.step] });
    }
  } else if (C.k === 'chase') {
    C.dropT -= dt;
    if (C.left > 0 && C.dropT <= 0) { C.left--; C.dropT = C.gap; const m = { x: P.x, y: P.y, t: 1.0 }; C.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 52, t: 0, dur: 1.0 }); }
    for (const m of C.marks) if (!m.done && (m.t -= dt) <= 0) { m.done = true; G.shake = 7; sfx('slam'); burst(m.x, m.y, '#ff3a5a', 14, 140); if (ultInEll(P.x, P.y, m, 52)) ultHit(ULT_DMG.big, e); }
    if (C.left <= 0 && C.marks.every(m => m.done)) ultEnd(U);
  } else if (C.k === 'laser') {
    e.x = C.ox; e.y = C.oy; // 레이저 동안 보스는 제자리
    const F = C.fx; F.x = e.x; F.y = e.y - 10;
    if (C.t >= C.wind) {
      F.live = true; C.cd -= dt; if (G.dboss.hard && !C.flip && C.t > C.wind + C.live * 0.5) { C.flip = 1; C.dir *= -1; word(G.P.x, G.P.y - 38, tt('play/dbult.16'), '#ffd84a', 1.8); sfx('warn'); }
      for (let i = 0; i < C.ang.length; i++) C.ang[i] += C.dir * C.spd * dt;
      if (C.cd <= 0) for (const a of C.ang) {
        const dx = P.x - F.x, dy = P.y - F.y, along = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
        if (along > F.in && along < F.len && off < F.w / 2 + 6) { ultHit(ULT_DMG.big, e); C.cd = 0.8; break; }
      }
      if (C.t >= C.wind + C.live) ultEnd(U);
    }
  } else if (C.k === 'barrage') {
    C.shT -= dt; const kind = ultBullet(G.dboss);
    if (C.shT <= 0) { C.shT = 0.075; C.sa += 0.21; for (let i = 0; i < C.arms; i++) shootAt(e, kind, C.sa + i * 2 * Math.PI / C.arms, 105); }
    if (C.t >= C.live) ultEnd(U);
  } else if (C.k === 'cells') {
    if (C.t >= C.wind[C.step]) {
      G.shake = 9; sfx('slam'); if (cellPar(C.g, P.x, P.y) === C.par) ultHit(ULT_DMG.big, e); burst(P.x, P.y - 4, '#ff3a5a', 10, 120);
      C.t = 0; C.step++; C.par = 1 - C.par; if (C.step >= C.wind.length) ultEnd(U); else ultCells(C);
    }
  } else if (C.k === 'donut') {
    e.x = C.ox; e.y = C.oy; e.hopY = 0;
    if (C.t >= C.wind[C.step]) {
      const inn = ultInEll(P.x, P.y, { x: C.ox, y: C.oy }, C.r), out = C.step % 2 === 1; G.shake = 10; sfx('slam'); G.fx.push({ k: 'ring', x: C.ox, y: C.oy, r: C.r, col: '#ff3a5a', t: 0, dur: 0.4 });
      if (inn !== out) ultHit(ULT_DMG.big, e); C.t = 0; C.step++; if (C.step >= C.wind.length) ultEnd(U); else ultDonut(C);
    }
  } else if (C.k === 'wall') {
    C.shT -= dt; if (C.left > 0 && C.shT <= 0) { C.left--; C.shT = 1.25; ultWall(C, e); }
    if (C.left <= 0 && C.shT < -1.2) ultEnd(U);
  } else ultEnd(U);
}
