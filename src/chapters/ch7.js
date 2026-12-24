// ===================== 7장 · 신혼집 대소동 (12/18 사용자 「7장이랑 보스 만들어」) =====================
// 6장 엔딩 떡밥 「신혼 생활은 계속된다!」 + 「다음 달 낚시 대회는 — / 빼.」를 이어받음.
// 스테이지 4개(ZONES 25~28): 대형마트 장보기 · 신혼집 대청소 · 첫 집밥 대참사 · 집들이 다음 날 낚시 대회.
// 이야기: 냉장고 속 얼린 미끼 → 카트 밑 「캠핑 의자」(= 바다낚시 의자) 「빼.」 → 베란다 낚싯대 열두 대 「손맛이 다르대」
//   → 첫 김치찌개 연기 · 냉동실 가득 생선 「뭐?????!!!!!!」 → 집들이에 온 낚시 친구들 「1등 상품 김치냉장고」 → 희수 출전
//   → 엔딩 희수 1등(참돔), 오빠는 장화 한 짝 → 김치냉장고에 생선 정리 · 「다음 주에 또…」 「빼.」 → 8장 준비 중.
// 이 파일 = 7장 전부, 맨 아래 regChapter 로 등록

import { ctx } from '../sys/dom.js';
import { choice, clamp, lerp, rand } from '../core/util.js';
import { mkCanvas, pCirc, pRect } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { CH_Z0, regChapter } from '../core/chapter.js';
import { OK, WORLD_H, WORLD_W } from '../draw/world.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { CUTK, fr, pc, pxLine, shadow } from '../draw/render.js';
import { A_, clearA } from '../story/story.js';
import { goldCup, skyGrad } from '../draw/scenery.js';
import { tt } from '../sys/i18n.js';

// ---------- 컷신 장면 ----------
function h7Band(SW, y0, y1, cols) { skyGrad(SW, y0, y1, cols); } // 12/23 띠가 보이지 않게 점을 섞음 (draw/scenery.js)
function drawHomeCut(SW, SH, mid, gy, T, mode) {
  const K = CUTK;
  if (mode === 'hkitchen') {
    // 신혼집 부엌: 하늘색 타일 벽 · 창 · 위 찬장 · 싱크대 · 가스레인지
    fr(0, 0, SW, gy - 4, '#e8f4f6'); for (let y = 0; y < gy - 4; y += 10) for (let x = (y / 10) % 2 ? 0 : 5; x < SW; x += 10) fr(x, y, 1, 10, '#d0e4e8'); for (let y = 0; y < gy - 4; y += 10) fr(0, y, SW, 1, '#d0e4e8');
    const wx = Math.round(mid - 40 * K); fr(wx - 1, 14, 52, 34, '#2b1b24'); fr(wx, 15, 50, 32, '#a8dcff'); fr(wx, 36, 50, 11, '#cfeeff'); fr(wx + 6, 22, 12, 3, '#ffffff'); fr(wx + 9, 20, 6, 2, '#ffffff'); fr(wx + 32, 26, 12, 3, '#ffffff'); fr(wx + 24, 15, 2, 32, '#2b1b24'); fr(wx, 30, 50, 2, '#2b1b24'); fr(wx - 4, 46, 58, 4, '#f4ead8');
    for (let x = 4; x < SW; x += 56) { fr(x, 6, 44, 6, '#2b1b24'); fr(x + 1, 7, 42, 4, '#f6e3c4'); }
    fr(0, gy - 34, SW, 30, '#2b1b24'); fr(0, gy - 33, SW, 4, '#f4ead8'); fr(0, gy - 29, SW, 25, '#ffffff'); for (let x = 14; x < SW; x += 34) { fr(x, gy - 24, 20, 2, '#d8d1c3'); pc(x + 10, gy - 16, 2, '#d8d1c3'); }
    const sx = Math.round(mid + 6 * K); fr(sx, gy - 33, 30, 3, '#a0a6b0'); fr(sx + 12, gy - 46, 3, 13, '#a0a6b0'); fr(sx + 12, gy - 46, 9, 3, '#a0a6b0');
    const gx = Math.round(mid - 92 * K); fr(gx, gy - 34, 40, 3, '#30323d'); for (const k of [8, 28]) { pc(gx + k, gy - 36, 4, '#30323d'); if ((Math.floor(T * 6) + k) % 2) fr(gx + k - 2, gy - 41, 4, 4, '#ff8a3c'); }
    fr(0, gy - 4, SW, SH - gy + 4, '#d8b088'); for (let y = gy; y < SH; y += 7) fr(0, y, SW, 1, '#c49a70');
  } else if (mode === 'hmart') {
    // 대형마트: 형광등 · 진열대 줄(알록달록 상자) · 매대 사이 통로
    fr(0, 0, SW, gy - 4, '#f4f6f8'); for (let x = 10; x < SW; x += 60) fr(x, 4, 40, 3, '#ffffff');
    for (let r = 0; r < 3; r++) { const y = 16 + r * 22; fr(0, y + 18, SW, 3, '#a0a6b0'); for (let x = 2; x < SW; x += 9) fr(x, y + 4 + ((x * 7 + r) % 5), 7, 14 - ((x * 7 + r) % 5), ['#ff7ab8', '#ffd84a', '#6fb8ff', '#7ccf5a', '#ff8a3c', '#ffffff'][(Math.floor(x / 9) * 5 + r * 2) % 6]); }
    fr(0, gy - 20, SW, 16, '#2b1b24'); fr(0, gy - 19, SW, 14, '#e8414f'); for (let x = 6; x < SW; x += 30) fr(x, gy - 15, 18, 6, '#ffffff');
    fr(0, gy - 4, SW, SH - gy + 4, '#e8ecf2'); for (let x = 0; x < SW; x += 20) fr(x, gy - 4, 1, SH - gy + 4, '#c8d0dc'); for (let y = gy + 6; y < SH; y += 14) fr(0, y, SW, 1, '#c8d0dc');
  } else if (mode === 'hliving') {
    // 신혼집 거실: 베이지 벽 · 베란다 유리문 · 소파 · 액자
    fr(0, 0, SW, gy - 4, '#f6ead8'); for (let x = 0; x < SW; x += 24) fr(x, 0, 1, gy - 4, '#ecdcc6');
    const vx = Math.round(mid + 40 * K), vy = 12; fr(vx - 1, vy - 1, 78, gy - vy - 3, '#2b1b24'); fr(vx, vy, 76, gy - vy - 5, '#bfe6ff'); fr(vx + 37, vy, 2, gy - vy - 5, '#2b1b24'); fr(vx, gy - 30, 76, 2, '#a0a6b0');
    const sx = Math.round(mid - 112 * K); fr(sx, gy - 28, 80, 26, '#2b1b24'); fr(sx + 1, gy - 27, 78, 10, '#ffb3d9'); fr(sx + 1, gy - 17, 78, 12, '#f28cc0'); fr(sx + 1, gy - 34, 8, 30, '#2b1b24'); fr(sx + 2, gy - 33, 6, 28, '#f28cc0'); fr(sx + 71, gy - 34, 8, 30, '#2b1b24'); fr(sx + 72, gy - 33, 6, 28, '#f28cc0');
    const px = Math.round(mid - 80 * K); fr(px, 18, 30, 22, '#2b1b24'); fr(px + 1, 19, 28, 20, '#ffffff'); h7Photo(px + 3, 21);
    fr(0, gy - 4, SW, SH - gy + 4, '#d8b088'); for (let y = gy; y < SH; y += 7) fr(0, y, SW, 1, '#c49a70');
  } else if (mode === 'hpier') {
    // 낚시 대회장: 새벽빛 하늘 · 바다 · 방파제 · 깃발 줄
    h7Band(SW, 0, gy - 30, ['#ff9a8a', '#ffc0a0', '#ffe0b8', '#cfeaff']);
    pc(mid + 70 * K, gy - 34, 10, '#fff0b0');
    fr(0, gy - 30, SW, 26, '#3a78c0'); for (let i = 0; i < 18; i++) { const x = (i * 41 + Math.round(T * 12)) % SW; fr(x, gy - 26 + (i % 4) * 6, 10, 1, '#9fd0ff'); }
    for (let x = 0; x < SW; x += 12) { const y = 10 + Math.round(Math.sin(x / 30) * 4); fr(x, y, 1, 1, '#2b1b24'); fr(x + 3, y + 1, 5, 5, ['#e8414f', '#ffd84a', '#6fb8ff', '#7ccf5a'][(x / 12) % 4]); }
    fr(0, gy - 4, SW, SH - gy + 4, '#b98a5a'); for (let y = gy; y < SH; y += 6) fr(0, y, SW, 1, '#8a6a44'); for (let x = 0; x < SW; x += 26) fr(x, gy - 4, 1, SH - gy + 4, '#8a6a44');
  }
  if (mode === 'hkitchen' && A_().smoke) { for (let i = 0; i < 14; i++) { const p = (T * 0.3 + i / 14) % 1, x = Math.round(mid - 80 * K + Math.sin(i * 2 + T) * 30 + i * 8); ctx.globalAlpha = 0.5 * (1 - p); pc(x, Math.round(gy - 40 - p * 90), 6 + Math.round(p * 10), '#8a8e98'); } ctx.globalAlpha = 1; }
}
/** 벽에 걸린 결혼사진: 드레스 희수 · 턱시도 오빠 · 보리 */
function h7Photo(x, y) { fr(x, y, 24, 16, '#ffd8e8'); fr(x, y + 12, 24, 4, '#f6bcd2'); pc(x + 8, y + 5, 3, '#2a1c1c'); fr(x + 6, y + 5, 5, 3, '#ffdcc2'); fr(x + 6, y + 6, 1, 1, '#1b1418'); fr(x + 9, y + 6, 1, 1, '#1b1418'); fr(x + 5, y + 8, 7, 7, '#ffffff'); fr(x + 4, y + 11, 9, 4, '#ffffff'); pc(x + 16, y + 5, 3, '#2a1c1c'); fr(x + 14, y + 5, 5, 3, '#ffdcc2'); fr(x + 14, y + 6, 1, 1, '#1b1418'); fr(x + 17, y + 6, 1, 1, '#1b1418'); fr(x + 13, y + 8, 7, 7, '#2b2b34'); fr(x + 16, y + 8, 1, 3, '#ffffff'); fr(x + 11, y + 12, 4, 3, '#d9822b'); fr(x + 11, y + 13, 2, 1, '#fbeedd'); fr(x + 11, y + 2, 2, 2, '#ff5a8a'); }
function h7Fridge(x, gy, open, fish, T) {
  fr(x - 16, gy - 70, 32, 70, '#2b1b24'); fr(x - 15, gy - 69, 30, 68, '#f7f3ea'); fr(x - 15, gy - 44, 30, 2, '#2b1b24'); fr(x + 10, gy - 64, 2, 14, '#a0a6b0'); fr(x + 10, gy - 38, 2, 20, '#a0a6b0');
  if (!open) return;
  fr(x - 15, gy - 69, 30, 24, '#cfeaff'); fr(x - 36, gy - 70, 20, 26, '#2b1b24'); fr(x - 35, gy - 69, 18, 24, '#f7f3ea');
  if (!fish) { fr(x - 10, gy - 58, 5, 11, '#ffffff'); fr(x - 11, gy - 59, 7, 2, '#2b1b24'); fr(x + 2, gy - 52, 8, 5, '#9fe8ff'); return; }
  for (let i = 0; i < 9; i++) { const fx = x - 12 + (i % 3) * 9, fy = gy - 66 + Math.floor(i / 3) * 7 + (i > 5 ? Math.round(Math.abs(Math.sin(T * 6 + i)) * 2) : 0); fr(fx, fy, 8, 4, '#2b1b24'); fr(fx + 1, fy + 1, 6, 2, ['#b9c0cc', '#8a919e', '#ff9fa8'][i % 3]); fr(fx + 1, fy + 1, 1, 1, '#ffffff'); }
}
function h7Cart(x, gy, chair) {
  fr(x - 18, gy - 26, 36, 18, '#2b1b24'); fr(x - 17, gy - 25, 34, 16, '#cfd8e0'); for (let i = 0; i < 6; i++) fr(x - 15 + i * 6, gy - 25, 1, 16, '#8a919e'); fr(x + 17, gy - 34, 2, 10, '#2b1b24'); fr(x + 14, gy - 35, 8, 2, '#e8414f');
  fr(x - 14, gy - 8, 30, 2, '#2b1b24'); pc(x - 12, gy - 3, 2, '#2b1b24'); pc(x + 12, gy - 3, 2, '#2b1b24');
  for (let i = 0; i < 4; i++) fr(x - 14 + i * 8, gy - 31, 6, 7, ['#ffffff', '#ffd84a', '#7ccf5a', '#ff7ab8'][i]);
  if (chair) { pxLine(x - 22, gy - 4, x - 6, gy - 36, '#2b1b24'); pxLine(x - 6, gy - 4, x - 22, gy - 36, '#2b1b24'); fr(x - 24, gy - 38, 20, 6, '#2b1b24'); fr(x - 23, gy - 37, 18, 4, '#3a78c0'); }
}
function drawHomeActors(A, mid, gy, T) {
  const K = CUTK;
  if (A.fridge) { const x = Math.round(mid + A.fridge.x * K); h7Fridge(x, gy, A.fridge.open, A.fridge.fish, T); }
  if (A.kfridge) { const x = Math.round(mid + A.kfridge.x * K); fr(x - 18, gy - 50, 36, 50, '#2b1b24'); fr(x - 17, gy - 49, 34, 48, '#ffd8e8'); fr(x - 17, gy - 26, 34, 2, '#2b1b24'); fr(x - 6, gy - 42, 12, 3, '#ffffff'); fr(x - 6, gy - 18, 12, 3, '#ffffff'); if (Math.floor(T * 3) % 2) fr(x + 10, gy - 46, 2, 2, '#ffffff'); }
  if (A.cart) { const x = Math.round(mid + A.cart.x * K); shadow(x, gy, 18); h7Cart(x, gy, A.cart.chair); }
  if (A.rods) { const x = Math.round(mid + 78 * K); for (let i = 0; i < A.rods; i++) { const rx = x - 30 + i * 5; pxLine(rx, gy - 4, rx + 6 - (i % 3) * 4, gy - 80 + (i % 4) * 5, '#3a3a46'); fr(rx - 1, gy - 14, 3, 5, '#c98a3a'); } for (let i = 0; i < 3; i++) { fr(x - 36 + i * 20, gy - 14, 18, 12, '#2b1b24'); fr(x - 35 + i * 20, gy - 13, 16, 10, ['#e8414f', '#3a78c0', '#7ccf5a'][i]); } }
  if (A.trophy) { const x = Math.round(mid + A.trophy.x * K), y = gy - 28 + Math.round(Math.sin(T * 2) * 3); goldCup(x, y); if (Math.floor(T * 3) % 2) { fr(x + 8, y - 27, 1, 5, '#ffffff'); fr(x + 6, y - 25, 5, 1, '#ffffff'); } }
  if (A.boot && A.hus) { const x = Math.round(mid + A.hus.x * K) + 24, y = gy - 34 + Math.round(Math.sin(T * 5) * 2); pxLine(x, y - 30, x, y, '#ffffff'); fr(x - 4, y, 8, 12, '#2b1b24'); fr(x - 3, y + 1, 6, 10, '#ffd84a'); fr(x - 3, y + 8, 9, 4, '#2b1b24'); fr(x - 2, y + 9, 7, 2, '#ffd84a'); fr(x - 1, y + 12, 1, 3, '#6fb8ff'); }
}

// ---------- 이야기 ----------
// 이야기 뼈대(실제 에피소드 아님 — 받으면 고칠 것. 12/24 다시 씀): 냉장고에 붙은 오빠의 각서(A.note) 「우리 집 낚시용품은 낚싯대 한 대뿐」 → 집 안 곳곳에서 하나씩 더 나올 때마다 한 줄씩 늘어남
//   → 희수도 대회에서 손맛을 알아 버림 → 옷장에서 나온 분홍 낚싯대 = 희수 것. 6장 「셀카봉에 릴이 왜 달려 있어」를 이번엔 오빠가 묻는다.
/** 각서: n 줄까지. 마지막 줄이 새로 적은 것(+) */
const memo7 = (n, fresh) => { const L = [tt('chapters/ch7.154'), tt('chapters/ch7.155'), tt('chapters/ch7.156'), tt('chapters/ch7.157'), tt('chapters/ch7.158'), tt('chapters/ch7.159')], N = A_().note; A_().note = { title: tt('chapters/ch7.160'), w: 132, t0: N ? N.t0 : G.time, rows: L.slice(Math.max(0, n - 3), n).map((s, i, a) => [s, fresh && i === a.length - 1 ? '+' : n > 1 && s === L[0] ? 'x' : n > 1 ? 'o' : '']) }; sfx('open'); };
const CH7_PROLOGUE = [
  { scene: 'hkitchen', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, hus: { x: 20 }, bori: { x: -54, pose: 'sit', face: 1, y: 4 }, fridge: { x: 66, open: false } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch7.161'), do() { memo7(1); } },
      { who: 'hee', text: tt('chapters/ch7.162') },
      { who: 'hus', text: tt('chapters/ch7.163') },
      { who: 'hee', text: tt('chapters/ch7.164'), do() { A_().note = null; } },
      { who: 'sys', text: tt('chapters/ch7.165'), do() { A_().fridge.open = true; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch7.166'), do() { A_().hee.alert = true; } },
      { who: 'hus', text: tt('chapters/ch7.167'), do() { A_().hee.alert = false; } },
      { who: 'hee', text: tt('chapters/ch7.168') },
      { who: 'hus', text: '…….', do() { memo7(2, 1); } }] },
  { dur: 0.7 },
  { scene: 'hmart', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -28, pose: 'idle', dir: 'down' }, hus: { x: 10 }, bori: { x: -56, pose: 'sit', face: 1, y: 4 }, cart: { x: 46, chair: false } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch7.169') },
      { who: 'hee', text: tt('chapters/ch7.170') },
      { who: 'sys', text: tt('chapters/ch7.171'), do() { A_().cart.chair = true; sfx('pop'); } },
      { who: 'hus', text: tt('chapters/ch7.172') },
      { who: 'hee', text: tt('chapters/ch7.173') },
      { who: 'hus', text: tt('chapters/ch7.174') },
      { who: 'hee', text: tt('chapters/ch7.175'), do() { memo7(3, 1); } },
      { who: 'sys', text: tt('chapters/ch7.176'), do() { const t = G.time; A_().note = null; G.shake = 4; A_().mons = [{ type: 'cart7', x: 84, y: 6, t0: t }, { type: 'sticker7', x: -88, y: -22, t0: t + 0.3 }, { type: 'egg7', x: 104, y: 10, t0: t + 0.5 }]; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch7.177'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH7_CLEAN = [
  { scene: 'hliving', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'down' }, hus: { x: 8 }, bori: { x: -60, pose: 'sit', face: 1, y: 4 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch7.178') },
      { who: 'hee', text: tt('chapters/ch7.179') },
      { who: 'sys', text: tt('chapters/ch7.180'), do() { A_().rods = 12; G.shake = 6; sfx('slam'); } },
      { who: 'hee', text: tt('chapters/ch7.181'), do() { A_().hee.shake = true; } },
      { who: 'hus', text: tt('chapters/ch7.182'), do() { A_().hee.shake = false; } },
      { who: 'hee', text: tt('chapters/ch7.183') },
      { who: 'hus', text: tt('chapters/ch7.184') },
      { who: 'hee', text: tt('chapters/ch7.185') },
      { who: 'hus', text: tt('chapters/ch7.186') },
      { who: 'sys', text: tt('chapters/ch7.187'), do() { const t = G.time; memo7(4, 1); G.shake = 4; A_().mons = [{ type: 'line7', x: -88, y: 0, t0: t }, { type: 'parcel7', x: 84, y: 6, t0: t + 0.3 }, { type: 'sock7', x: 104, y: 10, t0: t + 0.5 }]; } },
      { who: 'hee', text: tt('chapters/ch7.188'), do() { A_().note = null; A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH7_KITCHEN = [
  { scene: 'hkitchen', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, hus: { x: 20 }, bori: { x: -54, pose: 'sit', face: 1, y: 4 }, fridge: { x: 66, open: false } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch7.189') },
      { who: 'hee', text: tt('chapters/ch7.28') },
      { who: 'sys', text: tt('chapters/ch7.190'), do() { A_().smoke = true; sfx('warn'); } },
      { who: 'hus', text: tt('chapters/ch7.191') },
      { who: 'hee', text: tt('chapters/ch7.192') },
      { who: 'hus', text: tt('chapters/ch7.193') },
      { who: 'sys', text: tt('chapters/ch7.194'), do() { const A = A_(); A.fridge.open = true; A.fridge.fish = true; A.fall7 = { t0: G.time }; G.shake = 6; sfx('slam'); } },
      { who: 'hus', text: tt('chapters/ch7.195') },
      { who: 'hee', text: tt('chapters/ch7.196'), do() { memo7(5, 1); } },
      { who: 'hee', text: tt('chapters/ch7.197') },
      { who: 'sys', text: tt('chapters/ch7.198'), do() { const t = G.time; A_().note = null; A_().mons = [{ type: 'freezer', x: 88, y: 10, t0: t, sc: 1.2 }, { type: 'pan7', x: -88, y: 4, t0: t + 0.3 }]; G.shake = 4; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch7.199'), do() { A_().hee.fist = true; A_().aura = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH7_CONTEST = [
  { scene: 'hliving', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'idle', dir: 'down' }, hus: { x: 0 }, bori: { x: -62, pose: 'sit', face: 1, y: 4 }, guests: 2 }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch7.200') },
      { who: 'friend7', text: tt('chapters/ch7.201') },
      { who: 'hee', text: tt('chapters/ch7.202') },
      { who: 'friend7', text: tt('chapters/ch7.203') },
      { who: 'hee', text: tt('chapters/ch7.204'), do() { A_().hee.alert = true; } },
      { who: 'sys', text: tt('chapters/ch7.205'), do() { A_().hee.alert = false; A_().think7 = true; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch7.206'), do() { A_().think7 = false; } },
      { who: 'hus', text: tt('chapters/ch7.207') }] },
  { dur: 0.5 },
  { scene: 'hpier', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, hus: { x: 22 }, bori: { x: -56, pose: 'sit', face: 1, y: 4 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch7.46') },
      { who: 'hus', text: tt('chapters/ch7.208') },
      { who: 'hee', text: tt('chapters/ch7.209') },
      { who: 'hus', text: tt('chapters/ch7.210') },
      { who: 'sys', text: tt('chapters/ch7.211'), do() { const t = G.time; G.shake = 5; A_().trophy = { x: 70 }; A_().mons = [{ type: 'bait7', x: -88, y: -4, t0: t + 0.3 }, { type: 'angler7', x: 104, y: 10, t0: t + 0.5 }]; sfx('boss'); } },
      { who: 'trophy7', text: tt('chapters/ch7.212') },
      { who: 'hee', text: tt('chapters/ch7.213'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH7_ENDING = [
  { scene: 'hpier', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -20, pose: 'idle', dir: 'down' }, hus: { x: 22 }, bori: { x: -48, pose: 'sit', face: 1, y: 4 }, trophy: { x: -4 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch7.214'), do() { const A = A_(); A.big = G.time + 0.3; A.bigText = tt('chapters/ch7.215'); A.bigCol = '#ffd84a'; sfx('lvl'); } },
      { who: 'hee', text: tt('chapters/ch7.216'), do() { A_().big = 0; A_().sparkle = true; } },
      { who: 'hus', text: tt('chapters/ch7.217'), do() { A_().sparkle = false; } },
      { who: 'hee', text: tt('chapters/ch7.218') },
      { who: 'hus', text: tt('chapters/ch7.219'), do() { A_().boot = true; } },
      { who: 'hee', text: tt('chapters/ch7.220') },
      { who: 'bori', text: tt('chapters/ch7.221'), do() { A_().bori.jump = true; sfx('bark'); } }] },
  { dur: 0.6 },
  { scene: 'hkitchen', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -22, pose: 'idle', dir: 'down' }, hus: { x: 20 }, bori: { x: -50, pose: 'sit', face: 1, y: 4 }, kfridge: { x: 66 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch7.222') },
      { who: 'hus', text: tt('chapters/ch7.223'), do() { A_().hus.pink = true; sfx('open'); } },
      { who: 'sys', text: tt('chapters/ch7.224') },
      { who: 'hee', text: tt('chapters/ch7.225'), do() { A_().hee.sweat = true; } },
      { who: 'hus', text: tt('chapters/ch7.226') },
      { who: 'hee', text: '…….' },
      { who: 'sys', text: tt('chapters/ch7.227'), do() { A_().hee.sweat = false; memo7(6, 1); } },
      { who: 'hee', text: tt('chapters/ch7.228'), do() { A_().note = null; A_().sparkle = true; sfx('ding'); } },
      { who: 'hus', text: tt('chapters/ch7.229') },
      { who: 'hee', text: tt('chapters/ch7.64') },
      { who: 'sys', text: tt('chapters/ch7.65'), do() { const A = A_(); A.sparkle = false; A.big = G.time + 0.3; A.bigText = tt('chapters/ch7.66'); A.bigCol = '#ff7ab8'; sfx('lvl'); } }] },
  { dur: 1.0 }
];

// ---------- 스테이지 소품 ----------
function d7Shelf(cols) { const c = mkCanvas(44, 34), g = c.getContext('2d'); pRect(g, 0, 0, 44, 34, OK); pRect(g, 1, 1, 42, 32, '#cfd8e0'); for (let r = 0; r < 3; r++) { pRect(g, 1, 10 + r * 11, 42, 2, OK); for (let i = 0; i < 6; i++) pRect(g, 3 + i * 7, 3 + r * 11, 5, 7, cols[(i + r) % cols.length]); } return c; }
function d7Basket() { const c = mkCanvas(16, 12), g = c.getContext('2d'); pRect(g, 0, 2, 16, 10, OK); pRect(g, 1, 3, 14, 8, '#e8414f'); for (let x = 3; x < 14; x += 3) pRect(g, x, 4, 1, 6, '#a8222e'); pRect(g, 3, 0, 10, 3, OK); pRect(g, 4, 1, 8, 1, '#e8414f'); return c; }
function d7Sign() { const c = mkCanvas(24, 20), g = c.getContext('2d'); pRect(g, 11, 10, 2, 10, OK); pRect(g, 0, 0, 24, 11, OK); pRect(g, 1, 1, 22, 9, '#ffd84a'); pRect(g, 4, 3, 6, 5, '#e8414f'); pRect(g, 13, 4, 2, 3, '#e8414f'); pRect(g, 12, 5, 4, 1, '#e8414f'); pRect(g, 17, 3, 3, 5, '#e8414f'); return c; }
function d7Sofa() { const c = mkCanvas(46, 22), g = c.getContext('2d'); pRect(g, 0, 4, 46, 16, OK); pRect(g, 1, 5, 44, 7, '#ffb3d9'); pRect(g, 1, 12, 44, 7, '#f28cc0'); pRect(g, 0, 0, 7, 20, OK); pRect(g, 1, 1, 5, 18, '#f28cc0'); pRect(g, 39, 0, 7, 20, OK); pRect(g, 40, 1, 5, 18, '#f28cc0'); pRect(g, 3, 19, 2, 3, OK); pRect(g, 41, 19, 2, 3, OK); return c; }
function d7Boxes() { const c = mkCanvas(26, 24), g = c.getContext('2d'); for (const [x, y, w, h] of [[0, 10, 14, 14], [12, 12, 14, 12], [5, 0, 14, 11]]) { pRect(g, x, y, w, h, OK); pRect(g, x + 1, y + 1, w - 2, h - 2, '#c8945a'); pRect(g, x + Math.floor(w / 2) - 1, y + 1, 2, h - 2, '#e6d39e'); } return c; }
function d7RodRack() { const c = mkCanvas(24, 44), g = c.getContext('2d'); pRect(g, 0, 36, 24, 8, OK); pRect(g, 1, 37, 22, 6, '#8a5a3a'); for (let i = 0; i < 5; i++) { pRect(g, 2 + i * 4, 2 + (i % 2) * 4, 2, 36, '#3a3a46'); pRect(g, 2 + i * 4, 30, 2, 4, '#c98a3a'); } return c; }
function d7Plant() { const c = mkCanvas(16, 24), g = c.getContext('2d'); pCirc(g, 8, 8, 7, OK); pCirc(g, 8, 8, 6, '#4f9a3f'); pCirc(g, 5, 6, 3, '#7ccf5a'); pRect(g, 3, 14, 10, 10, OK); pRect(g, 4, 15, 8, 8, '#ffffff'); return c; }
function d7Counter() { const c = mkCanvas(48, 22), g = c.getContext('2d'); pRect(g, 0, 0, 48, 22, OK); pRect(g, 1, 1, 46, 4, '#f4ead8'); pRect(g, 1, 5, 46, 16, '#ffffff'); for (const x of [2, 18, 34]) { pRect(g, x, 7, 12, 12, OK); pRect(g, x + 1, 8, 10, 10, '#f6e3c4'); pRect(g, x + 5, 12, 2, 2, OK); } return c; }
function d7Stove() { const c = mkCanvas(30, 22), g = c.getContext('2d'); pRect(g, 0, 0, 30, 22, OK); pRect(g, 1, 1, 28, 20, '#e0e4ec'); for (const x of [8, 22]) { pCirc(g, x, 7, 4, OK); pCirc(g, x, 7, 3, '#30323d'); } pRect(g, 4, 14, 22, 6, OK); pRect(g, 5, 15, 20, 4, '#30323d'); return c; }
function d7BigFridge() { const c = mkCanvas(22, 42), g = c.getContext('2d'); pRect(g, 0, 0, 22, 42, OK); pRect(g, 1, 1, 20, 40, '#f7f3ea'); pRect(g, 1, 16, 20, 1, OK); pRect(g, 17, 5, 2, 8, '#a0a6b0'); pRect(g, 17, 20, 2, 14, '#a0a6b0'); pRect(g, 3, 4, 6, 4, '#ff9fcf'); pRect(g, 4, 22, 5, 5, '#ffd84a'); return c; }
function d7Table() { const c = mkCanvas(34, 20), g = c.getContext('2d'); pRect(g, 0, 0, 34, 8, OK); pRect(g, 1, 1, 32, 6, '#c8945a'); pRect(g, 3, 8, 3, 12, OK); pRect(g, 28, 8, 3, 12, OK); pCirc(g, 10, 3, 2, '#ffffff'); pCirc(g, 23, 3, 2, '#ffffff'); pRect(g, 15, 1, 5, 4, '#e8414f'); return c; }
function d7Cooler() { const c = mkCanvas(20, 16), g = c.getContext('2d'); pRect(g, 0, 2, 20, 14, OK); pRect(g, 1, 3, 18, 12, '#6fb8ff'); pRect(g, 1, 3, 18, 4, '#ffffff'); pRect(g, 6, 0, 8, 3, OK); return c; }
function d7Chair() { const c = mkCanvas(16, 18), g = c.getContext('2d'); for (let i = 0; i < 14; i++) { pRect(g, 1 + i, 4 + i, 1, 1, OK); pRect(g, 14 - i, 4 + i, 1, 1, OK); } pRect(g, 0, 0, 16, 6, OK); pRect(g, 1, 1, 14, 4, '#3a78c0'); return c; }
function d7Banner() { const c = mkCanvas(56, 26), g = c.getContext('2d'); pRect(g, 2, 8, 2, 18, OK); pRect(g, 52, 8, 2, 18, OK); pRect(g, 0, 0, 56, 12, OK); pRect(g, 1, 1, 54, 10, '#ffffff'); for (let i = 0; i < 9; i++) pRect(g, 4 + i * 5 + (i > 4 ? 4 : 0), 3, 3, 6, i === 4 ? '#ffffff' : '#3a78c0'); pRect(g, 26, 3, 4, 6, '#e8414f'); return c; }

// ---------- 스테이지 바닥·소품 배치 ----------
function groundMart(X) {
  const { g, R, cx } = X;
  // 대형마트: 반짝이는 흰 타일 + 가운데 빨간 안내선 통로
  for (let y = 0; y < WORLD_H; y += 16) for (let x = 0; x < WORLD_W; x += 16) { g.fillStyle = ((x + y) / 16) % 2 ? '#f4f6f8' : '#e8ecf2'; g.fillRect(x, y, 16, 16); }
  for (let i = 0; i < 50; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 3, 1); }
  g.fillStyle = '#e8414f'; g.fillRect(cx - 32, 0, 3, WORLD_H); g.fillRect(cx + 29, 0, 3, WORLD_H); g.fillStyle = '#ffd84a'; for (let y = 20; y < WORLD_H; y += 50) { g.fillRect(cx - 4, y, 8, 3); g.fillRect(cx - 2, y - 3, 4, 3); }
}
function decorMart(X) {
  const { add, scatter } = X;
  const C1 = ['#ff7ab8', '#ffd84a', '#6fb8ff', '#7ccf5a', '#ff8a3c'], C2 = ['#ffffff', '#e8414f', '#ffd84a', '#9fe8ff'];
  for (let y = 140; y < WORLD_H - 90; y += 90) { add(d7Shelf(C1), 50, y, 20, 14); add(d7Shelf(C2), WORLD_W - 50, y + 45, 20, 14); }
  for (let y = 200; y < WORLD_H - 100; y += 180) { add(d7Sign(), 120, y, 3, 8); add(d7Sign(), WORLD_W - 120, y + 90, 3, 8); }
  scatter(7, () => d7Basket(), 7, 10, { avoidBoss: true });
}
function groundHome(X) {
  const { g, R, cx } = X;
  // 신혼집 거실: 밝은 나무 마루 + 가운데 러그
  for (let y = 0; y < WORLD_H; y += 8) { const off = Math.floor(R() * 40); for (let x = -off; x < WORLD_W; x += 40) { g.fillStyle = R() < 0.5 ? '#e0b888' : '#d8ae7e'; g.fillRect(x, y, 39, 7); } g.fillStyle = '#c49a70'; g.fillRect(0, y + 7, WORLD_W, 1); }
  g.fillStyle = '#ffd8e8'; g.fillRect(cx - 60, 140, 120, WORLD_H - 260); g.fillStyle = '#ffb3d9'; g.fillRect(cx - 60, 140, 120, 3); g.fillRect(cx - 60, WORLD_H - 123, 120, 3); for (let y = 160; y < WORLD_H - 130; y += 24) { g.fillStyle = '#ffc6dc'; g.fillRect(cx - 52, y, 104, 2); }
}
function decorHome(X) {
  const { add, scatter } = X;
  for (let y = 150; y < WORLD_H - 90; y += 150) { add(d7Sofa(), 50, y, 20, 10); add(d7RodRack(), WORLD_W - 40, y + 70, 9, 8); }
  for (let y = 230; y < WORLD_H - 80; y += 150) add(d7Plant(), y % 300 ? 110 : WORLD_W - 110, y, 6, 8);
  scatter(7, () => d7Boxes(), 10, 10, { avoidBoss: true });
}
function groundKitchen(X) {
  const { g, cx } = X;
  // 부엌: 체크무늬 타일 + 가운데 매트
  for (let y = 0; y < WORLD_H; y += 14) for (let x = 0; x < WORLD_W; x += 14) { g.fillStyle = ((x + y) / 14) % 2 ? '#ffffff' : '#bfe6f0'; g.fillRect(x, y, 14, 14); }
  g.fillStyle = '#ffd84a'; g.fillRect(cx - 24, 120, 48, WORLD_H - 240); g.fillStyle = '#ff8a3c'; for (let y = 124; y < WORLD_H - 120; y += 10) g.fillRect(cx - 20, y, 40, 2);
}
function decorKitchen(X) {
  const { add, scatter } = X;
  for (let y = 140; y < WORLD_H - 90; y += 120) { add(d7Counter(), 50, y, 22, 10); add(d7Stove(), WORLD_W - 46, y + 60, 14, 10); }
  add(d7BigFridge(), 140, 170, 10, 14); add(d7BigFridge(), WORLD_W - 140, 520, 10, 14);
  scatter(4, () => d7Table(), 14, 10, { avoidBoss: true });
}
function groundContest(X) {
  const { g, R, cx } = X;
  // 낚시 대회장 방파제: 나무 데크 + 가운데 콘크리트 길
  for (let y = 0; y < WORLD_H; y += 10) { g.fillStyle = y % 20 ? '#b98a5a' : '#a87a4c'; g.fillRect(0, y, WORLD_W, 10); g.fillStyle = '#8a6a44'; g.fillRect(0, y + 9, WORLD_W, 1); }
  for (let i = 0; i < 40; i++) { g.fillStyle = '#5e4430'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 2, 2); }
  g.fillStyle = '#c8c4bc'; g.fillRect(cx - 30, 0, 60, WORLD_H); g.fillStyle = '#b0aca4'; for (let y = 0; y < WORLD_H; y += 30) g.fillRect(cx - 30, y, 60, 1);
}
function decorContest(X) {
  const { add, scatter } = X;
  add(d7Banner(), 110, 130, 0, 0); add(d7Banner(), WORLD_W - 110, 130, 0, 0);
  for (let y = 220; y < WORLD_H - 90; y += 130) { add(d7Cooler(), 60, y, 9, 7); add(d7Chair(), WORLD_W - 60, y + 65, 7, 8); }
  scatter(6, () => d7Cooler(), 9, 7, { avoidBoss: true });
}

// ---------- 보스 공용 ----------
/** 선(예고 line fx) 위에 희수가 있는지 */
function h7OnLine(x, y, a, len, w) { const ux = Math.cos(a), uy = Math.sin(a), rx = G.P.x - x, ry = G.P.y - y, along = rx * ux + ry * uy, side = -rx * uy + ry * ux; return along > -6 && along < len + 6 && Math.abs(side) < w / 2 + 4; }
function h7Slam(e, r, mul, col) { G.shake = 8; sfx('slam'); burst(e.x, e.y, col, 18, 100); G.fx.push({ k: 'ring', x: e.x, y: e.y - 4, r, col, t: 0, dur: 0.4 }); if (Math.hypot(G.P.x - e.x, G.P.y - e.y) < r) hurtPlayer(e.atk * mul, e); }
const h7Top = () => (G.world.top || 34) + 20;
/** 예고 선 여러 개 → 동시에 쾅 */
function h7Lines(e, len, w, mul, col) { G.shake = 5; sfx('slam'); for (const l of e.las || []) burst(e.x + Math.cos(l) * 60, e.y + Math.sin(l) * 60, col, 8, 110); if ((e.las || []).some(l => h7OnLine(e.x, e.y - 6, l, len, w))) hurtPlayer(e.atk * mul, e); }
/** 희수 주변 예고 원 여러 개 → 동시에 쾅 */
function h7Marks(e, n, r, dur) { e.marks = []; for (let i = 0; i < n; i++) { const m = { x: clamp(G.P.x + (i ? rand(-80, 80) : 0), 30, G.world.W - 30), y: clamp(G.P.y + (i ? rand(-60, 60) : 0), h7Top(), G.world.H - 30) }; e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r, t: 0, dur }); } }
function h7Boom(e, r, mul, col) { G.shake = 5; sfx('slam'); for (const m of e.marks || []) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 80); } if ((e.marks || []).some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * mul, e); e.marks = null; }

regChapter({
  c: 7, name: tt('chapters/ch7.67'), title: tt('chapters/ch7.68'), pick: [tt('chapters/ch7.67'), tt('chapters/ch7.67')], lv: 50, baseL: 36, // 6장 5회차 수준
  zones: [
    { name: tt('chapters/ch7.69'), sub: 'STAGE 26', quota: 46, max: 14, spawnInt: 1.05, mons: [['cart7', 4], ['sample7', 3], ['sticker7', 4], ['egg7', 3]], boss: 'checkout', theme: 'mart', next: tt('chapters/ch7.70') },
    { name: tt('chapters/ch7.70'), sub: 'STAGE 27', quota: 48, max: 14, spawnInt: 1.05, mons: [['parcel7', 4], ['line7', 4], ['sock7', 3], ['mop7', 3]], boss: 'rodpile', theme: 'home', next: tt('chapters/ch7.71') },
    { name: tt('chapters/ch7.71'), sub: 'STAGE 28', quota: 50, max: 15, spawnInt: 1.0, mons: [['pan7', 3], ['fegg7', 4], ['oil7', 4], ['pot7', 3]], boss: 'freezer', theme: 'kitchen', next: tt('chapters/ch7.72') },
    { name: tt('chapters/ch7.72'), sub: 'FINAL STAGE', quota: 52, max: 15, spawnInt: 1.0, mons: [['tissue7', 3], ['angler7', 4], ['bait7', 3], ['float7', 4]], boss: 'trophy7', theme: 'contest', next: '' },
  ],
  mons: {
    cart7:    { name: tt('chapters/ch7.73'), spr: 'cart7',    hp: 1900, atk: 126, def: 22, spd: 58, xp: 265, gold: [66, 86], r: 7, ai: 'charge', col: '#b9c0cc' },
    sample7:  { name: tt('chapters/ch7.74'), spr: 'sample7',  hp: 1500, atk: 124, def: 17, spd: 32, xp: 265, gold: [66, 86], r: 6, ai: 'ranged', proj: 'chip', col: '#f7f3ea' },
    sticker7: { name: tt('chapters/ch7.75'), spr: 'sticker7', hp: 1400, atk: 120, def: 16, spd: 60, xp: 260, gold: [66, 86], r: 6, ai: 'float', col: '#ffd84a', fly: 1 },
    egg7:     { name: tt('chapters/ch7.76'), spr: 'egg7',     hp: 2000, atk: 122, def: 22, spd: 36, xp: 265, gold: [66, 86], r: 7, ai: 'hop', col: '#f6e3c4' },
    parcel7:  { name: tt('chapters/ch7.77'), spr: 'parcel7',  hp: 2300, atk: 128, def: 26, spd: 40, xp: 275, gold: [68, 88], r: 7, ai: 'chase', col: '#c8945a' },
    line7:    { name: tt('chapters/ch7.78'), spr: 'line7',    hp: 1500, atk: 126, def: 17, spd: 60, xp: 270, gold: [68, 88], r: 6, ai: 'float', col: '#ffffff', fly: 1 },
    sock7:    { name: tt('chapters/ch7.79'), spr: 'sock7',    hp: 1800, atk: 132, def: 20, spd: 60, xp: 275, gold: [68, 88], r: 6, ai: 'charge', col: '#e8414f' },
    mop7:     { name: tt('chapters/ch7.80'), spr: 'mop7',     hp: 1600, atk: 130, def: 18, spd: 32, xp: 275, gold: [68, 88], r: 6, ai: 'ranged', proj: 'water', col: '#9fe8ff' },
    pan7:     { name: tt('chapters/ch7.81'), spr: 'pan7',     hp: 1700, atk: 134, def: 19, spd: 32, xp: 285, gold: [70, 90], r: 6, ai: 'ranged', proj: 'chip', col: '#ff8a3c' },
    fegg7:    { name: tt('chapters/ch7.82'), spr: 'fegg7',    hp: 2100, atk: 128, def: 23, spd: 38, xp: 285, gold: [70, 90], r: 6, ai: 'hop', col: '#ffd84a' },
    oil7:     { name: tt('chapters/ch7.83'), spr: 'oil7',     hp: 1500, atk: 130, def: 17, spd: 62, xp: 280, gold: [70, 90], r: 6, ai: 'float', col: '#ffd84a', fly: 1 },
    pot7:     { name: tt('chapters/ch7.84'), spr: 'pot7',     hp: 2500, atk: 132, def: 27, spd: 40, xp: 290, gold: [70, 90], r: 7, ai: 'chase', col: '#a0a6b0' },
    tissue7:  { name: tt('chapters/ch7.85'), spr: 'tissue7',  hp: 2200, atk: 132, def: 25, spd: 36, xp: 295, gold: [72, 94], r: 7, ai: 'hop', col: '#ffffff' },
    angler7:  { name: tt('chapters/ch7.86'), spr: 'angler7',  hp: 2400, atk: 140, def: 26, spd: 42, xp: 305, gold: [72, 94], r: 7, ai: 'chase', col: '#3f8a34' },
    bait7:    { name: tt('chapters/ch7.87'), spr: 'bait7',    hp: 1700, atk: 136, def: 19, spd: 32, xp: 300, gold: [72, 94], r: 6, ai: 'ranged', proj: 'water', col: '#6fb8ff' },
    float7:   { name: tt('chapters/ch7.88'), spr: 'float7',   hp: 1600, atk: 134, def: 18, spd: 64, xp: 300, gold: [72, 94], r: 6, ai: 'float', col: '#e8414f', fly: 1 },
    checkout: { name: tt('chapters/ch7.89'), spr: 'register', scale: 3.2, crown: 1, hp: 58000, atk: 132, def: 32, spd: 30, xp: 16000, gold: [3300, 3600], r: 24, ai: 'checkout', boss: 1, col: '#a0a6b0', drops: ['k7_ecobag', 'b_apron7'] },
    rodpile:  { name: tt('chapters/ch7.90'), spr: 'rodpile', scale: 3.2, crown: 1, hp: 68000, atk: 138, def: 34, spd: 28, xp: 18000, gold: [3500, 3800], r: 26, ai: 'rodpile', boss: 1, col: '#8a5a3a', drops: ['k7_scarf', 'k7_rubber'] },
    freezer:  { name: tt('chapters/ch7.91'), spr: 'freezer', scale: 3.2, crown: 1, hp: 78000, atk: 144, def: 36, spd: 28, xp: 20000, gold: [3700, 4000], r: 26, ai: 'freezer', boss: 1, col: '#cfeaff', drops: ['k7_pan', 'k7_apron'] },
    trophy7:  { name: tt('chapters/ch7.92'), spr: 'trophyb', scale: 3.2, crown: 1, hp: 92000, atk: 152, def: 38, spd: 32, xp: 24000, gold: [0, 0], r: 24, ai: 'trophy7', boss: 1, col: '#ffd84a', fly: 1, drops: ['k7_boots', 'k7_lens', 'toy_trophy7'] },
  },
  ai: {
    // 계산대 대기줄 대마왕: 바코드 레이저 3갈래(예고 선) · 「줄 서세요!」 돌진 · 영수증 소용돌이 · 카트·계란 호출
    checkout(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['beep', 'rush', 'receipt', 'beep', 'call'][e.cyc % 5]; e.st = pat; e.shT = 0;
          if (pat === 'beep') { e.stT = enr ? 0.8 : 1.0; const a = Math.atan2(G.P.y - e.y, G.P.x - e.x); e.las = enr ? [a, a - 0.4, a + 0.4, a - 0.8, a + 0.8] : [a, a - 0.5, a + 0.5]; for (const l of e.las) G.fx.push({ k: 'line', x: e.x, y: e.y - 6, a: l, len: 230, w: 22, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/ch7.93'), tt('chapters/ch7.94'), tt('chapters/ch7.95')]), 1.1); }
          if (pat === 'rush') { e.st = 'tele'; e.stT = 0.7; aimDash(e, 300, e.r * 1.3, choice([tt('chapters/ch7.96'), tt('chapters/ch7.97')])); }
          if (pat === 'receipt') { e.stT = 2.2; e.sa = rand(0, 6.28); bubble(e, tt('chapters/ch7.98'), 1.1); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'egg7' : 'cart7', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch7.99'), 1.2); } } return; }
      if (e.st === 'beep' && e.stT <= 0) h7Lines(e, 230, 22, 1.45, '#e8414f');
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 1.0; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 16)) * 3; if (dashStep(e, 280, dt) || e.stT <= 0) { e.hopY = 0; e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; G.shake = 4; } return; }
      if (e.st === 'receipt') { e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.1 : 0.14; e.sa += 0.46; shootAt(e, 'ticket', e.sa, 76); if (enr) shootAt(e, 'ticket', e.sa + Math.PI, 76); } }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 버리지 못하는 낚싯대 더미: 낚싯줄 사방 던지기(예고 선 4~6개) · 낚싯대 휘두르기(자기 둘레 예고 원) · 바늘 부채꼴 · 택배·낚싯줄 호출
    rodpile(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['cast', 'whip', 'hooks', 'cast', 'call'][e.cyc % 5]; e.st = pat;
          if (pat === 'cast') { e.stT = enr ? 0.85 : 1.05; const n = enr ? 6 : 4, a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x) + Math.PI / n; e.las = []; for (let i = 0; i < n; i++) e.las.push(a0 + i * Math.PI * 2 / n); for (const l of e.las) G.fx.push({ k: 'line', x: e.x, y: e.y - 6, a: l, len: 240, w: 20, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/ch7.100'), tt('chapters/ch7.101'), tt('chapters/ch7.102')]), 1.1); }
          if (pat === 'whip') { e.stT = enr ? 0.75 : 0.95; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 70, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch7.103'), 1.1); }
          if (pat === 'hooks') { e.stT = 0.5; bubble(e, tt('chapters/ch7.104'), 1.0); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'line7' : 'parcel7', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch7.105'), 1.2); } } return; }
      if (e.st === 'cast' && e.stT <= 0) h7Lines(e, 240, 20, 1.45, '#ffffff');
      if (e.st === 'whip' && e.stT <= 0) h7Slam(e, 70, 1.55, '#c98a3a');
      if (e.st === 'hooks' && e.stT <= 0) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 11 : 8; for (let i = 0; i < n; i++) shootAt(e, 'pebble', a0 + (i - (n - 1) / 2) * 0.17, 100); sfx('pop'); }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 냉동실 생선 대마왕: 냉기(희수 주변 예고 원 여러 개) · 언 생선 부채꼴 · 냉동실 문 쾅(뛰어올라 내려찍기) · 프라이팬·기름 호출
    freezer(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['frost', 'fish', 'door', 'frost', 'call'][e.cyc % 5]; e.st = pat;
          if (pat === 'frost') { e.stT = 1.1; h7Marks(e, enr ? 5 : 3, 34, 1.1); bubble(e, choice([tt('chapters/ch7.106'), tt('chapters/ch7.107'), tt('chapters/ch7.108')]), 1.1); }
          if (pat === 'fish') { e.stT = 0.5; bubble(e, tt('chapters/ch7.109'), 1.1); }
          if (pat === 'door') { e.stT = enr ? 0.9 : 1.1; e.tx = G.P.x; e.ty = clamp(G.P.y, h7Top(), G.world.H - 30); e.jx = e.x; e.jy = e.y; e.jT = e.stT; G.fx.push({ k: 'circle', x: e.tx, y: e.ty, r: 58, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch7.110'), 1.1); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'oil7' : 'pan7', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch7.111'), 1.2); } } return; }
      if (e.st === 'frost' && e.stT <= 0 && e.marks) h7Boom(e, 34, 1.45, '#cfeaff');
      if (e.st === 'fish' && e.stT <= 0) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 9 : 7; for (let i = 0; i < n; i++) shootAt(e, 'water', a0 + (i - (n - 1) / 2) * 0.2, 96); sfx('pop'); }
      if (e.st === 'door') { const p = 1 - Math.max(0, e.stT) / e.jT; e.x = lerp(e.jx, e.tx, p); e.y = lerp(e.jy, e.ty, p); e.hopY = Math.sin(p * Math.PI) * 60; if (e.stT <= 0) { e.hopY = 0; h7Slam(e, 58, 1.6, '#cfeaff'); } }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 1등 트로피 대마왕: 뛰어올라 내려찍기 · 「순위 발표!」 가로 줄 3개 · 자기 둘레 회전 · 미끼 소용돌이 · 찌·낚시꾼 호출 (둥둥)
    trophy7(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt; if (e.st !== 'leap') e.hopY = 6 + Math.sin(e.t * 2.4) * 4;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 18, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['leap', 'rows', 'spin', 'bait', 'call'][e.cyc % 5]; e.st = pat; e.shT = 0;
          if (pat === 'leap') { e.stT = enr ? 0.85 : 1.05; e.tx = G.P.x; e.ty = clamp(G.P.y, h7Top(), G.world.H - 30); e.jx = e.x; e.jy = e.y; e.jT = e.stT; G.fx.push({ k: 'circle', x: e.tx, y: e.ty, r: 56, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/ch7.112'), tt('chapters/ch7.113')]), 1.1); }
          if (pat === 'rows') { e.stT = enr ? 0.9 : 1.1; const gap = enr ? 44 : 56; e.rows = [-1, 0, 1].map(k => clamp(G.P.y + k * gap, h7Top(), G.world.H - 30)); for (const y of e.rows) G.fx.push({ k: 'line', x: 30, y, a: 0, len: G.world.W - 60, w: 18, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch7.114'), 1.1); }
          if (pat === 'spin') { e.stT = enr ? 0.7 : 0.9; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 68, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch7.115'), 1.1); }
          if (pat === 'bait') { e.stT = 2.2; e.sa = rand(0, 6.28); bubble(e, tt('chapters/ch7.116'), 1.1); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'float7' : 'angler7', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch7.117'), 1.2); } } return; }
      if (e.st === 'leap') { const p = 1 - Math.max(0, e.stT) / e.jT; e.x = lerp(e.jx, e.tx, p); e.y = lerp(e.jy, e.ty, p); e.hopY = Math.sin(p * Math.PI) * 70; if (e.stT <= 0) { e.hopY = 0; h7Slam(e, 56, 1.6, '#ffd84a'); } }
      if (e.st === 'rows' && e.stT <= 0) { G.shake = 6; sfx('slam'); for (const y of e.rows || []) burst(G.P.x, y, '#ffd84a', 8, 90); if ((e.rows || []).some(y => Math.abs(G.P.y - y) < 13)) hurtPlayer(e.atk * 1.5, e); }
      if (e.st === 'spin' && e.stT <= 0) h7Slam(e, 68, 1.55, '#ffd84a');
      if (e.st === 'bait') { e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.1 : 0.14; e.sa += 0.48; shootAt(e, 'water', e.sa, 74); if (enr) shootAt(e, 'water', e.sa + Math.PI, 74); } }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.0 : 1.7; }
    }
  },
  themes: {
    mart: { bg: '#f4f6f8', hedge: ['#cfd8e0', '#f4f6f8', '#a0a6b0'], tint: [40, 60, 90, 0.03], glow: 0.12, wall: 1, ground: groundMart, decor: decorMart },
    home: { bg: '#e0b888', hedge: ['#f6ead8', '#ecdcc6', '#c49a70'], tint: [120, 80, 40, 0.05], glow: 0.2, wall: 1, ground: groundHome, decor: decorHome },
    kitchen: { bg: '#ffffff', hedge: ['#e8f4f6', '#ffffff', '#a0b8c0'], tint: [60, 90, 120, 0.04], glow: 0.15, wall: 1, ground: groundKitchen, decor: decorKitchen },
    contest: { bg: '#2f6fae', hedge: ['#8a6a44', '#b98a5a', '#5e4430'], tint: [120, 60, 60, 0.06], glow: 0.18, sea: 1, ground: groundContest, decor: decorContest },
  },
  // 7장 보스 확정 장비: 「신혼집」 신화 9종(렌즈·장갑 포함) — 6장보다 약 10% 셈
  items: {
    k7_ecobag: { slot: 'bag', name: tt('chapters/ch7.118'), rar: 4, atk: 19, mp: 143, crit: 0.077, color: '#7ccf5a', icon: 'bag', tier: 9, bossOnly: 1, ch: 7, desc: tt('chapters/ch7.119') },
    b_apron7: { slot: 'bcloth', bori: 1, name: tt('chapters/ch7.120'), rar: 4, bdmg: 1.06, color: '#ff8a3c', pat: 'pad', icon: 'bpad', tier: 9, bossOnly: 1, ch: 7, desc: tt('chapters/ch7.121') },
    k7_scarf: { slot: 'hat', name: tt('chapters/ch7.122'), rar: 4, def: 21, mp: 143, crit: 0.077, color: '#ff9fcf', icon: 'hat', tier: 9, bossOnly: 1, ch: 7, desc: tt('chapters/ch7.123') },
    k7_rubber: { slot: 'glove', acc: 1, name: tt('chapters/ch7.124'), rar: 4, atk: 40, def: 18, aspd: 0.12, color: '#ff7ab8', icon: 'glove', tier: 9, bossOnly: 1, ch: 7, desc: tt('chapters/ch7.125') },
    k7_pan: { slot: 'weapon', name: tt('chapters/ch7.126'), rar: 4, atk: 68, crit: 0.085, icon: 'pan', tier: 9, bossOnly: 1, ch: 7, w: { reach: 30, arc: 160, mul: 1.1, rate: 2.2, kb: 150, style: 'swing' }, desc: tt('chapters/ch7.127') },
    k7_apron: { slot: 'armor', name: tt('chapters/ch7.128'), rar: 4, def: 40, hp: 400, color: '#ffb3d9', icon: 'jacket', tier: 9, bossOnly: 1, ch: 7, desc: tt('chapters/ch7.129') },
    k7_boots: { slot: 'shoes', name: tt('chapters/ch7.130'), rar: 4, def: 13, spd: 0.35, color: '#ffd84a', icon: 'boots', tier: 9, bossOnly: 1, ch: 7, desc: tt('chapters/ch7.131') },
    k7_lens: { slot: 'lens', acc: 1, name: tt('chapters/ch7.132'), rar: 4, atk: 20, crit: 0.077, hp: 155, cd: 0.31, color: '#6fe0d0', icon: 'lens', tier: 9, bossOnly: 1, ch: 7, desc: tt('chapters/ch7.133') },
    toy_trophy7: { slot: 'btoy', bori: 1, name: tt('chapters/ch7.134'), rar: 4, bdmg: 1.19, icon: 'trophy', tier: 9, bossOnly: 1, ch: 7, desc: tt('chapters/ch7.135') },
  },
  book: { k: 'home7', name: tt('chapters/ch7.136'), txt: tt('chapters/ch7.137'), mul: 1.09 },
  hair: { k: 'peach', name: tt('chapters/ch7.138'), H: '#c86a50', h: '#ffa888', need: 'ch7', cond: tt('chapters/ch7.139') },
  ach: [
    { id: 'h7f', t: tt('chapters/ch7.140'), d: tt('chapters/ch7.141'), tier: 2, v: pd => pd.ch7 && (pd.ch7.cleared || (pd.ch7.seen || {})[CH_Z0[7] + 3]) ? 1 : 0, g: 1 },
    { id: 'h7', t: tt('chapters/ch7.142'), d: tt('chapters/ch7.143'), tier: 3, v: pd => (pd.ch7 && pd.ch7.cleared) || 0, g: 1 },
    { id: 'h7x5', t: tt('chapters/ch7.144'), d: tt('chapters/ch7.145'), tier: 4, v: pd => (pd.ch7 && pd.ch7.cleared) || 0, g: 5 },
  ],
  cut: { scenes: ['hkitchen', 'hmart', 'hliving', 'hpier'], draw: drawHomeCut, actors: drawHomeActors },
  story: { prologue: [tt('chapters/ch7.146'), CH7_PROLOGUE], stages: { 1: [tt('chapters/ch7.147'), CH7_CLEAN], 2: [tt('chapters/ch7.148'), CH7_KITCHEN], 3: [tt('chapters/ch7.149'), CH7_CONTEST] }, ending: [tt('chapters/ch7.150'), CH7_ENDING] },
  end: { stats: lv => tt('chapters/ch7.151', { lv }), again: tt('chapters/ch7.152') }
});
