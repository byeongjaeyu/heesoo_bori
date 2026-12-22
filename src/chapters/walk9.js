// ===================== 보리 산책 — 장소 3곳 · 몬스터 12종 · 동네 대장 3종 (12/22) =====================
// 규칙·간식 표는 core/walk.js, 진행(갈림길·간식 고르기·결과·도장 교환소)은 play/walk.js. 이 파일은 regWalk 로 등록만.
// 몬스터 hp·atk 는 자리만 차지하는 값(1·100) — 산책에선 play/walk.js 가 내 세기에 맞춰 다시 정함. 골드·경험치·장비는 안 떨어지고 산책이 끝날 때 한 번에.

import { ctx } from '../sys/dom.js';
import { clamp, lerp, rand } from '../core/util.js';
import { drawSpr, mkCanvas, pCirc, pEll, pRect } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { regWalk } from '../core/walk.js';
import { OK, WORLD_H, WORLD_W, dLamp } from '../draw/world.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt } from '../play/enemies.js';
import { drawHusRod, fr, husSpr } from '../draw/render.js';
import { walkCall } from '../play/walk.js';
import { dBench, dTree } from './ch1.js';
import { tt } from '../sys/i18n.js';

// ---------- 배경: 동네 공원 ----------
function groundWkPark(X) {
  const { g, R, rr, cx, pathX } = X;
  g.fillStyle = '#86c46a'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 4200; i++) { g.fillStyle = R() < 0.6 ? '#76b45c' : '#9cd482'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 1, R() < 0.3 ? 2 : 1); }
  // 구불구불한 산책로 (회색 블록 + 가장자리 돌)
  for (let y = 0; y < WORLD_H; y++) { const px = Math.round(pathX(y)); g.fillStyle = '#9a9488'; g.fillRect(px - 23, y, 46, 1); g.fillStyle = '#d8d0c0'; g.fillRect(px - 21, y, 42, 1); if (y % 8 === 0) { g.fillStyle = '#c4bba8'; g.fillRect(px - 21, y, 42, 1); } }
  for (let y = 0; y < WORLD_H; y += 8) { const px = Math.round(pathX(y)); g.fillStyle = '#c4bba8'; for (let x = (y % 16 ? -14 : -21); x < 21; x += 14) g.fillRect(px + x, y, 1, 8); }
  // 잔디 위 낙엽·꽃
  for (let i = 0; i < 90; i++) { g.fillStyle = ['#ff8a3c', '#ffd84a', '#e8414f', '#ffffff'][Math.floor(R() * 4)]; const x = Math.round(rr(20, WORLD_W - 20)), y = Math.round(rr(20, WORLD_H - 20)); g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y + 1, 1, 1); }
  // 모래 놀이터
  pEll(g, 120, 470, 54, 34, '#b99a62'); pEll(g, 120, 470, 52, 32, '#efd9a4'); for (let i = 0; i < 80; i++) { const a = R() * 6.28, r = Math.sqrt(R()); g.fillStyle = '#dcc288'; g.fillRect(Math.round(120 + Math.cos(a) * r * 48), Math.round(470 + Math.sin(a) * r * 28), 1, 1); }
  g.fillStyle = '#86c46a'; g.fillRect(cx, 0, 0, 0);
}
/** 미끄럼틀 */
function dSlide() {
  const c = mkCanvas(46, 40), g = c.getContext('2d');
  pRect(g, 6, 6, 14, 33, OK); pRect(g, 7, 7, 12, 31, '#6fb8ff'); g.fillStyle = '#3a78c0'; for (let y = 16; y < 38; y += 6) g.fillRect(7, y, 12, 2);
  pRect(g, 3, 0, 20, 8, OK); pRect(g, 4, 1, 18, 6, '#e8414f'); pRect(g, 4, 1, 18, 2, '#ff7b8a');
  for (let i = 0; i < 24; i++) { g.fillStyle = OK; g.fillRect(19 + i, 14 + i, 3, 8); g.fillStyle = '#ffd84a'; g.fillRect(19 + i, 15 + i, 2, 5); } pRect(g, 40, 36, 6, 4, OK); pRect(g, 41, 37, 4, 2, '#ffd84a');
  return c;
}
/** 분리수거함 + 배변봉투함 */
function dPoopBox() { const c = mkCanvas(14, 24), g = c.getContext('2d'); pRect(g, 6, 12, 2, 12, OK); pRect(g, 0, 0, 14, 13, OK); pRect(g, 1, 1, 12, 11, '#3f8a34'); pRect(g, 2, 2, 10, 5, '#ffffff'); pRect(g, 5, 4, 4, 2, '#8a5a3a'); pRect(g, 6, 3, 2, 1, '#8a5a3a'); pRect(g, 3, 9, 8, 2, '#2b1b24'); return c; }
function decorWkPark(X) {
  const { add, scatter, R } = X;
  add(dSlide(), 112, 470, 13, 26); add(dPoopBox(), WORLD_W / 2 + 40, 610, 4, 10);
  const T = [['#ffb43a', '#ffd86a', '#c97a1a'], ['#7cc060', '#a4dc86', '#4f8a3a'], ['#f07a3a', '#ffa86a', '#b04a1a'], ['#7cc060', '#a4dc86', '#4f8a3a']];
  scatter(15, () => { const t = T[Math.floor(R() * 4)]; return dTree(t[0], t[1], t[2]); }, 8, 22, { pathGap: 48 });
  scatter(5, () => dBench(), 8, 14, { pathGap: 34 }); scatter(5, () => dLamp('#ffe9a8'), 3, 12, { pathGap: 30 });
  for (const d of X.W.decor) if (d.img.width === 9) d.glow = '#ffe9a8';
}
// ---------- 배경: 시장 골목 ----------
function groundWkMkt(X) {
  const { g, R, cx } = X;
  g.fillStyle = '#b8b0a6'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let y = 0; y < WORLD_H; y += 12) for (let x = (y % 24 ? -8 : 0); x < WORLD_W; x += 16) { g.fillStyle = R() < 0.3 ? '#c8c0b4' : '#beb6aa'; g.fillRect(x, y, 15, 11); }
  g.fillStyle = '#e07a5a'; for (let y = 0; y < WORLD_H; y += 12) { g.fillRect(cx - 62, y, 5, 11); g.fillRect(cx + 57, y, 5, 11); } g.fillStyle = '#ffd84a'; for (let y = 6; y < WORLD_H; y += 36) { g.fillRect(cx - 62, y, 5, 5); g.fillRect(cx + 57, y, 5, 5); }
  for (let i = 0; i < 60; i++) { g.fillStyle = R() < 0.5 ? '#a49c90' : '#d6cec2'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 3, 1); }
}
/** 포장마차 (줄무늬 천막 + 매대 위 먹거리) */
function dWkStall(c1, c2, goods) {
  const c = mkCanvas(58, 48), g = c.getContext('2d');
  pRect(g, 4, 14, 3, 33, OK); pRect(g, 51, 14, 3, 33, OK); pRect(g, 5, 14, 1, 33, '#a0a6b0'); pRect(g, 52, 14, 1, 33, '#a0a6b0');
  pRect(g, 7, 16, 44, 14, '#5e3a24'); pRect(g, 2, 28, 54, 19, OK); pRect(g, 3, 29, 52, 17, '#d39a5f'); pRect(g, 3, 29, 52, 3, '#f0c890'); g.fillStyle = '#b0713f'; for (let x = 12; x < 54; x += 10) g.fillRect(x, 33, 1, 13);
  pRect(g, 0, 2, 58, 14, OK); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(1 + i * 7, 3, 7, 10); pCirc(g, 4 + i * 7, 13, 3, i % 2 ? c2 : c1); } g.fillStyle = OK; g.fillRect(4, 0, 50, 3);
  for (let i = 0; i < 6; i++) { pCirc(g, 9 + i * 8, 27, 3, OK); pCirc(g, 9 + i * 8, 27, 2, goods[i % goods.length]); g.fillStyle = '#ffffff'; g.fillRect(8 + i * 8, 26, 1, 1); }
  return c;
}
function dCrate(col) { const c = mkCanvas(20, 16), g = c.getContext('2d'); for (const [x, y] of [[4, 4], [10, 3], [15, 4]]) { pCirc(g, x, y, 3, OK); pCirc(g, x, y, 2, col); } pRect(g, 0, 5, 20, 11, OK); pRect(g, 1, 6, 18, 9, '#c98a4a'); g.fillStyle = '#8a5a3a'; g.fillRect(1, 9, 18, 1); g.fillRect(1, 12, 18, 1); return c; }
/** 알전구 기둥 */
function dBulb() { const c = mkCanvas(11, 40), g = c.getContext('2d'); pRect(g, 4, 6, 3, 34, OK); pRect(g, 5, 6, 1, 34, '#8a5a3a'); pCirc(g, 5, 4, 4, OK); pCirc(g, 5, 4, 3, '#ffd84a'); pRect(g, 4, 2, 2, 2, '#ffffff'); return c; }
function decorWkMkt(X) {
  const { add, scatter, R } = X; const L = [['#e8414f', '#ffffff', ['#ffd84a', '#d9822b']], ['#3a78c0', '#ffffff', ['#f6e3c4', '#e6d39e']], ['#3f8a34', '#fff6e0', ['#e8414f', '#ff8a3c']], ['#ff8a3c', '#fff6e0', ['#b45cff', '#7ccf5a']]];
  for (let i = 0; i < 5; i++) { const a = L[(i + Math.floor(R() * 4)) % 4], b = L[(i + 2) % 4], y = 150 + i * 118; add(dWkStall(a[0], a[1], a[2]), WORLD_W / 2 - 104, y, 20, 24); add(dWkStall(b[0], b[1], b[2]), WORLD_W / 2 + 104, y + 40, 20, 24); add(dWkStall(b[0], b[1], b[2]), 58, y + 52, 20, 24); add(dWkStall(a[0], a[1], a[2]), WORLD_W - 58, y - 14, 20, 24); }
  for (const y of [200, 318, 436, 554, 672]) { add(dBulb(), WORLD_W / 2 - 72, y, 3, 10, { glow: '#ffd84a' }); add(dBulb(), WORLD_W / 2 + 72, y - 24, 3, 10, { glow: '#ffd84a' }); }
  scatter(8, () => dCrate(['#e8414f', '#ff8a3c', '#7ccf5a', '#ffd84a'][Math.floor(R() * 4)]), 8, 14, { pathGap: 70 });
}
// ---------- 배경: 강변길 (위쪽은 강 — 못 들어감, 오빠가 낚시하는 중) ----------
const WK_BANK = 150;
function wkWater(g, R, x0, x1, h) {
  const B = ['#4f9ad8', '#5aa8e4', '#6ab6ee', '#7cc4f4']; for (let y = 0; y < h; y += 2) { g.fillStyle = B[Math.min(3, Math.floor(y / WK_BANK * 4))]; g.fillRect(x0, y, x1 - x0, 2); }
  for (let i = 0; i < (x1 - x0) * h / 520; i++) { g.fillStyle = R() < 0.5 ? '#8fd0fa' : '#3f88c4'; g.fillRect(Math.floor(x0 + R() * (x1 - x0 - 10)), Math.floor(R() * (h - 4)), 4 + Math.floor(R() * 6), 1); }
}
function groundWkRiver(X) {
  const { g, W, R, rr, cx } = X; W.top = WK_BANK + 18;
  g.fillStyle = '#9ac878'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 3600; i++) { g.fillStyle = R() < 0.6 ? '#88b868' : '#b0dc90'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 1, R() < 0.3 ? 2 : 1); }
  // 강물 + 둑
  wkWater(g, R, 0, WORLD_W, WK_BANK);
  g.fillStyle = OK; g.fillRect(0, WK_BANK, WORLD_W, 1); g.fillStyle = '#b8b4ac'; g.fillRect(0, WK_BANK + 1, WORLD_W, 9); g.fillStyle = '#d6d2ca'; g.fillRect(0, WK_BANK + 1, WORLD_W, 2); g.fillStyle = '#8a867e'; for (let x = 0; x < WORLD_W; x += 22) g.fillRect(x, WK_BANK + 1, 1, 9); g.fillRect(0, WK_BANK + 10, WORLD_W, 1);
  // 자전거길(붉은 아스팔트) + 산책길
  g.fillStyle = '#8a4a40'; g.fillRect(cx + 76, WK_BANK + 26, 48, WORLD_H); g.fillStyle = '#b8645a'; g.fillRect(cx + 78, WK_BANK + 26, 44, WORLD_H); g.fillStyle = '#ffe9e0'; for (let y = WK_BANK + 34; y < WORLD_H; y += 22) g.fillRect(cx + 99, y, 2, 12);
  g.fillStyle = '#8a8a90'; g.fillRect(0, WK_BANK + 24, WORLD_W, 2); g.fillStyle = '#c4c0b8'; g.fillRect(cx - 34, WK_BANK + 26, 68, WORLD_H); g.fillStyle = '#b0aca4'; for (let y = WK_BANK + 26; y < WORLD_H; y += 14) g.fillRect(cx - 34, y, 68, 1);
  for (let i = 0; i < 50; i++) { g.fillStyle = ['#ffffff', '#ffd84a', '#ff9fcf'][Math.floor(R() * 3)]; const x = Math.round(rr(20, WORLD_W - 20)), y = Math.round(rr(WK_BANK + 40, WORLD_H - 20)); if (Math.abs(x - cx) > 38 && !(x > cx + 72 && x < cx + 128)) g.fillRect(x, y, 2, 2); }
  // 나무 갑판 (오빠 낚시 자리)
  g.fillStyle = OK; g.fillRect(cx - 128, WK_BANK - 20, 54, 32); g.fillStyle = '#c98f58'; g.fillRect(cx - 127, WK_BANK - 19, 52, 30); g.fillStyle = '#a87440'; for (let y = WK_BANK - 14; y < WK_BANK + 11; y += 5) g.fillRect(cx - 127, y, 52, 1);
}
function dReed() { const c = mkCanvas(20, 26), g = c.getContext('2d'); for (const [x, h] of [[3, 16], [7, 24], [11, 20], [15, 25], [18, 14]]) { g.fillStyle = '#5a7a3a'; g.fillRect(x, 26 - h, 1, h); pEll(g, x, 26 - h + 2, 1, 4, '#c8a868'); g.fillStyle = '#e8d098'; g.fillRect(x, 26 - h - 1, 1, 3); } return c; }
/** 난간 */
function dRail() { const c = mkCanvas(40, 15), g = c.getContext('2d'); for (const x of [2, 20, 37]) { pRect(g, x - 1, 0, 3, 15, OK); pRect(g, x, 1, 1, 13, '#d6d2dc'); } pRect(g, 0, 2, 40, 3, OK); pRect(g, 1, 3, 38, 1, '#ffffff'); pRect(g, 0, 8, 40, 3, OK); pRect(g, 1, 9, 38, 1, '#d6d2dc'); return c; }
function decorWkRiver(X) {
  const { add, scatter, g, R } = X; const cx = WORLD_W / 2;
  wkWater(g, R, 0, WORLD_W, 24); wkWater(g, R, 0, 18, WK_BANK); wkWater(g, R, WORLD_W - 18, WORLD_W, WK_BANK); // 강 위 산울타리는 물로 덮음
  for (let x = 24; x < WORLD_W; x += 40) if (Math.abs(x - (cx - 101)) > 44) add(dRail(), x, WK_BANK + 14, 0, 4);
  scatter(9, () => dReed(), 6, 14, { ymin: WK_BANK + 50, pathGap: 48 }); scatter(5, () => dBench(), 8, 14, { ymin: WK_BANK + 60, pathGap: 42 });
  scatter(4, () => dTree('#7cc060', '#a4dc86', '#4f8a3a'), 8, 22, { ymin: WK_BANK + 70, pathGap: 60 });
}
/** 강 위 움직이는 그림: 반짝임 · 오리배 · 낚시하는 오빠(찌낚시대는 늘 들고 있음) */
export const WK_HUS = { x: 176, y: WK_BANK + 6 }; // 갑판 위 (WORLD_W 는 뒤 파일이라 숫자로)
function overWkRiver(W, T, cy) {
  if (cy > WK_BANK + 20) return;
  for (let i = 0; i < 14; i++) { const x = (i * 83 + T * 7) % WORLD_W, y = 14 + (i * 37) % (WK_BANK - 30); if (Math.sin(T * 3 + i * 1.7) > 0.2) fr(x, y, 5, 1, '#d6f0ff'); }
  const bx = (T * 9) % (WORLD_W + 80) - 40, by = 62 + Math.round(Math.sin(T * 1.6) * 1); fr(bx - 9, by - 5, 18, 6, OK); fr(bx - 8, by - 4, 16, 4, '#ffd84a'); fr(bx + 4, by - 13, 6, 9, OK); fr(bx + 5, by - 12, 4, 8, '#ffd84a'); fr(bx + 9, by - 10, 3, 2, '#ff8a3c'); fr(bx + 7, by - 11, 1, 1, OK); fr(bx - 12, by + 1, 24, 1, '#d6f0ff');
  ctx.save(); drawHusRod(WK_HUS.x, WK_HUS.y, T); drawSpr(husSpr(), WK_HUS.x, WK_HUS.y); ctx.restore();
}

// ---------- 동네 대장 공용 ----------
const wkIn = (x, y) => ({ x: clamp(x, 30, G.world.W - 30), y: clamp(y, (G.world.top || 34) + 18, G.world.H - 30) });
/** 희수 주변 예고 원 n개 */
function wkMarks(e, n, r, dur, sp) { e.marks = []; e.markR = r; for (let i = 0; i < n; i++) { const m = wkIn(G.P.x + (i ? rand(-sp, sp) : 0), G.P.y + (i ? rand(-sp * 0.8, sp * 0.8) : 0)); e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r, t: 0, dur }); } }
function wkBoom(e, mul, col) { const r = e.markR; G.shake = 4; sfx('slam'); for (const m of e.marks || []) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 80); } if ((e.marks || []).some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * mul, e); e.marks = null; }
/** 대장 한 마리 돌리기: 쉬는 동안 따라오다가 → pats 를 섞어 차례로. 각 기술 = { t 길이, start, tick, end(돌려주면 이어서 할 기술) } */
function wkRun(e, dt, sp, pats) {
  const enr = e.hp < e.maxHp * 0.4;
  if (e.st === 'idle') {
    if (e.stT == null || !e.wkOn) { e.wkOn = 1; e.stT = 1.1; }
    moveToward(e, G.P.x, G.P.y, sp * (enr ? 1.25 : 1), dt); e.stT -= dt; if (e.stT > 0) return;
    if (!e.bag || !e.bag.length) e.bag = Object.keys(pats).filter(k => !pats[k].sub).sort(() => Math.random() - 0.5);
    wkGo(e, pats, e.bag.pop()); return;
  }
  const P = pats[e.st]; if (!P) { e.st = 'idle'; e.stT = 0.6; return; }
  e.stT -= dt; if (P.tick) P.tick(e, dt);
  if (e.stT <= 0) { const nx = P.end && P.end(e); if (nx) wkGo(e, pats, nx); else { e.st = 'idle'; e.hopY = 0; e.stT = (P.rest || 1.1) * (enr ? 0.65 : 1); } }
}
function wkGo(e, pats, k) { e.st = k; e.stT = pats[k].t; if (pats[k].start) pats[k].start(e); }
/** 돌진 n번 (예고 줄 → 달리기) */
const wkDash = (n, spd, w, say) => ({
  dash: { t: 0.7, start: e => { e.dashN = e.dashN || n; aimDash(e, spd * 0.6, w, e.dashN === n ? say() : ''); }, end: () => 'dashGo' },
  dashGo: { sub: 1, t: 0.6, rest: 1.2, tick: (e, dt) => { if (dashStep(e, spd, dt)) e.stT = 0; if (Math.hypot(G.P.x - e.x, G.P.y - e.y) < e.r + 6) hurtPlayer(e.atk * 1.2, e); }, end: e => { const p = wkIn(e.x, e.y); e.x = p.x; e.y = p.y; return --e.dashN > 0 ? 'dash' : null; } }
});
const wkCallP = say => ({ t: 0.5, rest: 1, start: e => { bubble(e, say(), 1.2); walkCall(e, 3); sfx('ding'); } });

regWalk({
  places: {
    park: { name: tt('chapters/walk9.1'), theme: 'wkpark', mons: [['sqrl9', 4], ['leaf9', 3], ['cone9', 3], ['bub9', 2]], boss: 'leafking9', ic: 'sqrl9', up: tt('chapters/walk9.2'), col: '#7ccf5a' },
    market: { name: tt('chapters/walk9.3'), theme: 'wkmkt', mons: [['hott9', 4], ['odeng9', 2], ['bag9', 3], ['twist9', 3]], boss: 'bungking9', ic: 'hott9', up: tt('chapters/walk9.4'), down: tt('chapters/walk9.5'), col: '#ff8a3c', more: 1.4, pick: 2 },
    river: { name: tt('chapters/walk9.6'), theme: 'wkriver', mons: [['duck9', 4], ['bike9', 3], ['reed9', 2], ['kite9', 3]], boss: 'swanboat9', ic: 'duck9', up: tt('chapters/walk9.7'), down: tt('chapters/walk9.8'), col: '#6fb8ff', hard: 1.25, stamp: 1 }
  },
  mons: {
    sqrl9: { name: tt('chapters/walk9.9'), spr: 'sqrl9', hp: 1, atk: 100, def: 0, spd: 58, xp: 0, gold: [0, 0], r: 6, ai: 'charge', col: '#8a5a3a' },
    leaf9: { name: tt('chapters/walk9.10'), spr: 'leaf9', hp: 1, atk: 100, def: 0, spd: 54, xp: 0, gold: [0, 0], r: 6, ai: 'float', col: '#ff8a3c', fly: 1 },
    cone9: { name: tt('chapters/walk9.11'), spr: 'cone9', hp: 1, atk: 100, def: 0, spd: 40, xp: 0, gold: [0, 0], r: 6, ai: 'hop', col: '#8a5a3a' },
    bub9: { name: tt('chapters/walk9.12'), spr: 'bub9', hp: 1, atk: 100, def: 0, spd: 34, xp: 0, gold: [0, 0], r: 6, ai: 'ranged', proj: 'water', col: '#9fe8ff', fly: 1 },
    hott9: { name: tt('chapters/walk9.13'), spr: 'hott9', hp: 1, atk: 100, def: 0, spd: 40, xp: 0, gold: [0, 0], r: 6, ai: 'hop', col: '#ffd84a' },
    odeng9: { name: tt('chapters/walk9.14'), spr: 'odeng9', hp: 1, atk: 100, def: 0, spd: 34, xp: 0, gold: [0, 0], r: 6, ai: 'ranged', proj: 'water', col: '#f6e3c4' },
    bag9: { name: tt('chapters/walk9.15'), spr: 'bag9', hp: 1, atk: 100, def: 0, spd: 58, xp: 0, gold: [0, 0], r: 6, ai: 'float', col: '#6a6f7c', fly: 1 },
    twist9: { name: tt('chapters/walk9.16'), spr: 'twist9', hp: 1, atk: 100, def: 0, spd: 56, xp: 0, gold: [0, 0], r: 6, ai: 'charge', col: '#d9822b' },
    duck9: { name: tt('chapters/walk9.17'), spr: 'duck9', hp: 1, atk: 100, def: 0, spd: 42, xp: 0, gold: [0, 0], r: 5, ai: 'hop', col: '#ffd84a' },
    bike9: { name: tt('chapters/walk9.18'), spr: 'bike9', hp: 1, atk: 100, def: 0, spd: 64, xp: 0, gold: [0, 0], r: 7, ai: 'charge', col: '#e8414f' },
    reed9: { name: tt('chapters/walk9.19'), spr: 'reed9', hp: 1, atk: 100, def: 0, spd: 30, xp: 0, gold: [0, 0], r: 6, ai: 'ranged', proj: 'leaf', col: '#e6d39e' },
    kite9: { name: tt('chapters/walk9.20'), spr: 'kite9', hp: 1, atk: 100, def: 0, spd: 56, xp: 0, gold: [0, 0], r: 6, ai: 'float', col: '#6fb8ff', fly: 1 },
    leafking9: { name: tt('chapters/walk9.21'), spr: 'leafking9', scale: 2.4, crown: 1, hp: 1, atk: 100, def: 0, spd: 30, xp: 0, gold: [0, 0], r: 20, ai: 'leafking9', boss: 1, col: '#ff8a3c' },
    bungking9: { name: tt('chapters/walk9.22'), spr: 'bungking9', scale: 2.3, crown: 1, hp: 1, atk: 100, def: 0, spd: 34, xp: 0, gold: [0, 0], r: 20, ai: 'bungking9', boss: 1, col: '#d9822b' },
    swanboat9: { name: tt('chapters/walk9.23'), spr: 'swanboat9', scale: 2.3, crown: 1, hp: 1, atk: 100, def: 0, spd: 32, xp: 0, gold: [0, 0], r: 20, ai: 'swanboat9', boss: 1, col: '#ffd84a' }
  },
  ai: {
    /** 낙엽 산더미: 낙엽 소용돌이 · 떨어지는 낙엽 더미 · 굴러 돌진 2번 · 몬스터 부르기 */
    leafking9(e, dt, sp) {
      wkRun(e, dt, sp, {
        gust: { t: 1.7, rest: 1.2, start: e2 => { bubble(e2, tt('chapters/walk9.24'), 1.2); e2.ga = rand(0, 6.28); e2.gt = 0; }, tick: (e2, d) => { e2.gt -= d; if (e2.gt <= 0) { e2.gt = 0.13; e2.ga += 0.42; for (const k of [0, Math.PI]) shootAt(e2, 'leaf', e2.ga + k, 84); } } },
        heap: { t: 0.95, rest: 0.9, start: e2 => { bubble(e2, tt('chapters/walk9.25'), 1); wkMarks(e2, 4, 25, 0.95, 70); }, end: e2 => { wkBoom(e2, 1.3, '#ff8a3c'); } },
        call: wkCallP(() => tt('chapters/walk9.26')), ...wkDash(2, 210, 34, () => tt('chapters/walk9.27'))
      });
    },
    /** 붕어빵: 슈크림 부채꼴 2번 · 뛰어올라 내려찍기 + 사방 슈크림 · 뜨거운 팥 자리 · 몬스터 부르기 */
    bungking9(e, dt, sp) {
      const fan = e2 => { const a = Math.atan2(G.P.y - 8 - e2.y + e2.h * 0.4, G.P.x - e2.x); for (let i = -2; i <= 2; i++) shootAt(e2, 'cream', a + i * 0.24, 98); sfx('swing'); };
      wkRun(e, dt, sp, {
        fan: { t: 1.3, rest: 1, start: e2 => { bubble(e2, tt('chapters/walk9.28'), 1.3); e2.ft = 0.5; e2.fn = 0; }, tick: (e2, d) => { e2.ft -= d; if (e2.ft <= 0 && e2.fn < 2) { e2.fn++; e2.ft = 0.6; fan(e2); } } },
        leap: { t: 0.85, rest: 1.2, start: e2 => { const p = wkIn(G.P.x, G.P.y); Object.assign(e2, { tx: p.x, ty: p.y, jx: e2.x, jy: e2.y }); G.fx.push({ k: 'circle', x: p.x, y: p.y, r: 44, t: 0, dur: 0.85 }); bubble(e2, tt('chapters/walk9.29'), 1); },
          tick: e2 => { const p = clamp(1 - e2.stT / 0.85, 0, 1); e2.x = lerp(e2.jx, e2.tx, p); e2.y = lerp(e2.jy, e2.ty, p); e2.hopY = Math.sin(p * Math.PI) * 60; },
          end: e2 => { e2.hopY = 0; G.shake = 7; sfx('slam'); burst(e2.x, e2.y, '#ffd84a', 18, 100); if (Math.hypot(G.P.x - e2.x, G.P.y - e2.y) < 44) hurtPlayer(e2.atk * 1.5, e2); for (let i = 0; i < 8; i++) shootAt(e2, 'cream', i * Math.PI / 4, 80); } },
        heat: { t: 0.95, rest: 0.9, start: e2 => { bubble(e2, tt('chapters/walk9.30'), 1); wkMarks(e2, 5, 23, 0.95, 80); }, end: e2 => { wkBoom(e2, 1.2, '#a8222e'); } },
        call: wkCallP(() => tt('chapters/walk9.31'))
      });
    },
    /** 오리배: 물결 가로줄 3개 · 물대포 소용돌이 · 페달 돌진 3번 · 몬스터 부르기 */
    swanboat9(e, dt, sp) {
      wkRun(e, dt, sp, {
        wave: { t: 1, rest: 1, start: e2 => { bubble(e2, tt('chapters/walk9.32'), 1.1); const y0 = wkIn(0, G.P.y).y; e2.rows = [y0, y0 - 62, y0 + 62].filter(y => y > (G.world.top || 34) + 8 && y < G.world.H - 16); for (const y of e2.rows) G.fx.push({ k: 'line', x: 20, y, a: 0, len: G.world.W - 40, w: 26, t: 0, dur: 1 }); },
          end: e2 => { G.shake = 5; sfx('slam'); for (const y of e2.rows) for (let x = 30; x < G.world.W; x += 26) burst(x, y, '#9fe8ff', 2, 60); if (e2.rows.some(y => Math.abs(G.P.y - y) < 17)) hurtPlayer(e2.atk * 1.3, e2); } },
        jet: { t: 1.5, rest: 1.1, start: e2 => { bubble(e2, tt('chapters/walk9.33'), 1); e2.ga = Math.atan2(G.P.y - e2.y, G.P.x - e2.x); e2.gt = 0; }, tick: (e2, d) => { e2.gt -= d; if (e2.gt <= 0) { e2.gt = 0.15; e2.ga += 0.3; for (const k of [0, 2.1, 4.2]) shootAt(e2, 'water', e2.ga + k, 86); } } },
        call: wkCallP(() => tt('chapters/walk9.34')), ...wkDash(3, 230, 30, () => tt('chapters/walk9.35'))
      });
    }
  },
  themes: {
    wkpark: { bg: '#5a9a48', hedge: ['#4c9a4a', '#79c76a', '#2f6a30'], tint: [255, 220, 140, 0.05], glow: 0.08, winding: 1, ground: groundWkPark, decor: decorWkPark },
    wkmkt: { bg: '#a49c90', hedge: ['#d39a5f', '#e07a5a', '#8a5a3a'], tint: [255, 180, 90, 0.07], glow: 0.26, wall: 1, ground: groundWkMkt, decor: decorWkMkt },
    wkriver: { bg: '#4f9ad8', hedge: ['#5aa04a', '#86c46a', '#3a7a34'], tint: [120, 190, 255, 0.05], glow: 0.08, ground: groundWkRiver, decor: decorWkRiver, drawOver: overWkRiver }
  }
});
