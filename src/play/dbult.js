// ===================== 보스 던전 필살 패턴 (12/21) =====================
// 사용자 「4스테이지(4번 던전)부턴 보스 쎄게 — 50%·99% 피해 패턴, 겁나 어려운 패턴」.
// 던전마다 원래 보스 패턴(chapters/dgN.js) 위에 「필살기」를 얹음 — 4번(wed) 1단계 · 5번(snore) 2 · 6번(bill) 3 · 7번(robo) 4 · 8번(holi) 5(12/22, 간격만 더 짧음) · 9번(bath) 6(12/23).
// 피해는 최대 HP 비율 그대로(방어력·맞은 뒤 무적 무시, 새신부 보호막은 먼저 받음 — player.js hurtPlayer src.hpFrac·force).
//   심판     : 맵 전체가 빨개지고 안전지대(초록 원)만 남음 → 밖에 있으면 99%  (3단계부터 안전지대 1개)
//   반쪽 강타 : 왼쪽/오른쪽(또는 위/아래) 반을 차례로 → 50% 두 번
//   추적 표식 : 발밑에 0.6초마다 표식 3~4개 → 1초 뒤 터짐 50%
//   회전 레이저(2단계~): 보스에서 2~3줄이 돌아감 → 닿을 때마다 50%(0.8초에 한 번) · 보스 바로 옆(반지름 36)은 안전, 같이 돌며 피해도 됨
//   탄막 지옥(3단계~): 3~4갈래 나선 탄막 4초
// 간격: 1단계 24초 → 4단계 15초, 처음은 입장 14초 뒤, 체력 50% 아래로 처음 내려가면 바로 심판, 15% 아래는 광폭화(간격 ×0.6).
// 필살기 준비·발동 중엔 보스의 원래 패턴은 새로 시작하지 않음(이미 하던 건 마저 함).
import { choice, clamp, rand } from '../core/util.js';
import { G } from '../core/state.js';
import { sfx } from '../sys/audio.js';
import { banner } from '../ui/dialog.js';
import { bubble, burst, hurtPlayer } from './player.js';
import { shootAt } from './enemies.js';
import { tt } from '../sys/i18n.js';

/** 던전 id → 필살기 단계 (없으면 필살기 없음) */
export const ULT_LV = { wed: 1, snore: 2, bill: 3, robo: 4, holi: 5, bath: 6, stor: 7 };
/** 단계별: 간격(초) · 쓸 수 있는 패턴 */
const ULT_CFG = { 1: { gap: 24, pats: ['half', 'chase', 'judge'] }, 2: { gap: 21, pats: ['half', 'chase', 'judge', 'laser'] }, 3: { gap: 18, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] }, 4: { gap: 15, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] }, 5: { gap: 13, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] }, 6: { gap: 12, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] }, 7: { gap: 11, pats: ['half', 'chase', 'judge', 'laser', 'barrage'] } };
export const ULT_DMG = { judge: 0.99, big: 0.5 };
const ULT_FIRST = 14, ULT_BULLET = { wed: 'heart', snore: 'zzz', bill: 'ticket', robo: 'chip', holi: 'saying', bath: 'soap', stor: 'pix10' };

const ultW = () => G.world;
const ultTop = () => (ultW().top || 34) + 10;
/** 필살기 피해: 최대 HP × frac */
function ultHit(frac, e) { hurtPlayer(1, { hpFrac: frac, force: 1, noKb: 1, x: e ? e.x : G.P.x, y: e ? e.y : G.P.y }); }
/** 원 안(그림과 같은 타원 — 가로 r · 세로 0.6r) */
const ultInEll = (x, y, c, r) => { const dx = (x - c.x) / r, dy = (y - c.y) / (r * 0.6); return dx * dx + dy * dy <= 1; };

/** 매 프레임 (dboss.js dbossUpdate) */
export function dbultUpdate(dt) {
  const V = G.dboss, e = G.boss; if (!V || V.over || !e || e.dead) return;
  const lv = ULT_LV[V.id]; if (!lv) return;
  const U = V.ult || (V.ult = { el: 0, next: ULT_FIRST, cur: null, half50: false, enr: false });
  U.el += dt;
  if (!U.half50 && e.hp < e.maxHp * 0.5 && U.el > ULT_FIRST) { U.half50 = true; if (!U.cur) { dbultStart('judge'); return; } }
  if (!U.enr && e.hp < e.maxHp * 0.15 && U.el > ULT_FIRST) { U.enr = true; G.shake = 12; sfx('boss'); bubble(e, tt('play/dbult.1'), 2); banner(tt('play/dbult.2'), tt('play/dbult.3'), 'danger'); }
  if (U.cur) { ultRun(U, e, dt); if (e.st === 'roam') e.stT = Math.max(e.stT || 0, 0.5); return; }
  if (U.el >= U.next) dbultStart(choice(ULT_CFG[lv].pats));
}
/** 필살기 시작 (테스트도 부름) */
export function dbultStart(kind) {
  const V = G.dboss, e = G.boss; if (!V || !e || e.dead) return;
  const lv = ULT_LV[V.id] || 1, U = V.ult || (V.ult = { el: ULT_FIRST, next: ULT_FIRST, cur: null, half50: false, enr: false });
  const W = ultW(), P = G.P, quick = lv >= 4 ? 0.85 : 1; G.shake = 8; sfx('boss');
  const C = U.cur = /** @type {any} */ ({ k: kind, t: 0, done: false });
  if (kind === 'judge') {
    // 안전지대: 내 위치에서 70~200 떨어진 곳 (3단계부터 1개)
    const n = lv >= 3 ? 1 : 2; C.holes = [];
    for (let i = 0; i < n; i++) { const a = rand(0, 6.28), d = rand(70, 200); C.holes.push({ x: clamp(P.x + Math.cos(a) * d, 50, W.W - 50), y: clamp(P.y + Math.sin(a) * d * 0.7, ultTop() + 30, W.H - 40) }); }
    C.r = 46; C.wind = 3.0 * quick;
    C.fx = { k: 'ultzone', holes: C.holes, r: C.r, W: W.W, H: W.H, t: 0, dur: C.wind };
    G.fx.push(C.fx); bubble(e, tt('play/dbult.4'), 2); banner(tt('play/dbult.5'), tt('play/dbult.6'), 'danger');
  } else if (kind === 'half') {
    const vert = Math.random() < 0.5, first = Math.random() < 0.5 ? 0 : 1;
    C.rects = [0, 1].map(i => vert ? { x: i ? W.W / 2 : 0, y: ultTop(), w: W.W / 2, h: W.H - ultTop() } : { x: 0, y: i ? (ultTop() + W.H) / 2 : ultTop(), w: W.W, h: (W.H - ultTop()) / 2 });
    if (first) C.rects.reverse(); C.step = 0; C.wind = [1.7 * quick, 1.0 * quick];
    G.fx.push({ k: 'ultrect', ...C.rects[0], t: 0, dur: C.wind[0] }); bubble(e, tt('play/dbult.7'), 1.6);
  } else if (kind === 'chase') {
    C.left = lv >= 4 ? 4 : 3; C.dropT = 0; C.marks = []; bubble(e, tt('play/dbult.8'), 1.6);
  } else if (kind === 'laser') {
    const n = lv >= 4 ? 3 : 2, a0 = Math.atan2(P.y - e.y, P.x - e.x) + Math.PI / n;
    C.ang = Array.from({ length: n }, (_, i) => a0 + i * 2 * Math.PI / n); C.dir = Math.random() < 0.5 ? 1 : -1; C.spd = 0.6 + lv * 0.08; // 보스 품(반지름 36)은 안전 · 빙 돌며 피할 수 있는 속도
    C.wind = 1.3 * quick; C.live = 4.5; C.ox = e.x; C.oy = e.y; C.cd = 0;
    C.fx = { k: 'ultbeam', x: e.x, y: e.y - 10, ang: C.ang, len: 460, w: 22, in: 36, live: false, t: 0, dur: C.wind + C.live };
    G.fx.push(C.fx); bubble(e, tt('play/dbult.9'), 1.6);
  } else if (kind === 'barrage') {
    C.live = 4; C.shT = 0; C.sa = rand(0, 6.28); C.arms = lv >= 4 ? 4 : 3; bubble(e, tt('play/dbult.10'), 1.6);
  }
}
function ultEnd(U) {
  const lv = ULT_LV[G.dboss.id] || 1, gap = ULT_CFG[lv].gap * (U.enr ? 0.6 : 1);
  U.cur = null; U.next = U.el + gap * rand(0.85, 1.1);
}
function ultRun(U, e, dt) {
  const C = U.cur, P = G.P; C.t += dt;
  if (C.k === 'judge') {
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
    if (C.left > 0 && C.dropT <= 0) { C.left--; C.dropT = 0.6; const m = { x: P.x, y: P.y, t: 1.0 }; C.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 52, t: 0, dur: 1.0 }); }
    for (const m of C.marks) if (!m.done && (m.t -= dt) <= 0) { m.done = true; G.shake = 7; sfx('slam'); burst(m.x, m.y, '#ff3a5a', 14, 140); if (ultInEll(P.x, P.y, m, 52)) ultHit(ULT_DMG.big, e); }
    if (C.left <= 0 && C.marks.every(m => m.done)) ultEnd(U);
  } else if (C.k === 'laser') {
    e.x = C.ox; e.y = C.oy; // 레이저 동안 보스는 제자리
    const F = C.fx; F.x = e.x; F.y = e.y - 10;
    if (C.t >= C.wind) {
      F.live = true; C.cd -= dt;
      for (let i = 0; i < C.ang.length; i++) C.ang[i] += C.dir * C.spd * dt;
      if (C.cd <= 0) for (const a of C.ang) {
        const dx = P.x - F.x, dy = P.y - F.y, along = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
        if (along > F.in && along < F.len && off < F.w / 2 + 6) { ultHit(ULT_DMG.big, e); C.cd = 0.8; break; }
      }
      if (C.t >= C.wind + C.live) ultEnd(U);
    }
  } else if (C.k === 'barrage') {
    C.shT -= dt; const kind = ULT_BULLET[G.dboss.id] || 'coin';
    if (C.shT <= 0) { C.shT = 0.075; C.sa += 0.21; for (let i = 0; i < C.arms; i++) shootAt(e, kind, C.sa + i * 2 * Math.PI / C.arms, 105); }
    if (C.t >= C.live) ultEnd(U);
  } else ultEnd(U);
}
