// ===================== 9장 · 보리의 비밀 외출 (12/23 사용자 「진행~시켜 · 보리는 다른 강아지들을 무서워하고 가족이랑 남편 외에 사람을 보면 경계심이 엄청 심해, 진짜 사탄 들린 것처럼 짖어」) =====================
// 이야기의 뼈대 = 「이렇게 겁 많은 애가 왜 매일 새벽 혼자 나갈까?」 → 보물 창고(다녀온 곳마다 하나씩 모아 둔 것 = 보리의 앨범).
// 스테이지 4개(ZONES 33~36): 눈 온 아파트 · 애견 미용실 · 동물병원 · 뒷산 보물 창고.
//   앞의 세 곳엔 보리가 없음(zones 의 noBori — 희수가 찾으러 다님), 마지막은 보리를 직접 움직임(zones 의 asBori → core/chapter.js boriNow, play/borimode.js).
// 보리 성격(실제): 다른 강아지를 무서워함 · 가족 말고 사람을 보면 사탄 들린 것처럼 짖음. 다른 강아지는 배경에만 나오고 때리지 않음. 보리가 다치는 장면 없음.
// 엔딩: 맨 밑에서 1장 에버랜드 입장권(희수가 폰 보다가 보리를 잃어버린 날, 「사진 백 장」 약속) → 10장(에버랜드에 다시) 준비 중. 이 파일 = 9장 전부, 맨 아래 regChapter 로 등록

import { ctx } from '../sys/dom.js';
import { choice, clamp, lerp, rand } from '../core/util.js';
import { drawSpr, mkCanvas, monSpr, pCirc, pRect } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { CH_Z0, regChapter } from '../core/chapter.js';
import { OK, WORLD_H, WORLD_W, openPt } from '../draw/world.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward, word } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { CUTK, fr, pc, pxLine, shadow } from '../draw/render.js';
import { drawFolk } from '../draw/folk.js';
import { scat, skyGrad } from '../draw/scenery.js';
import { A_, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

// ---------- 컷신 장면 ----------
const LN9 = '#2b1b24';
/** 내리는 눈 (컷신) */
function b9Snow(SW, SH, T, n) { for (let i = 0; i < n; i++) { const p = (T * (0.05 + scat(i, 2) * 0.05) + scat(i)) % 1, x = (scat(i, 1) * SW + Math.sin(T * 0.8 + i) * 6 + SW) % SW; fr(x, p * SH, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#ffffff'); } }
/** 눈밭: 하늘빛 그림자와 반짝이 */
function b9Field(SW, SH, y) { fr(0, y, SW, SH - y, '#e9f1f8'); fr(0, y, SW, 2, '#ffffff'); for (let i = 0; i < 60; i++) fr(scat(i, 4) * SW, y + 3 + scat(i, 5) * (SH - y - 4), 3 + (i % 4), 1, i % 3 ? '#d3e0ec' : '#ffffff'); }
function b9Paw(x, y, c) { fr(x, y, 2, 2, c); fr(x - 1, y - 2, 1, 1, c); fr(x + 1, y - 2, 1, 1, c); }
function b9Tree(x, y, h) { fr(x - 2, y - h, 5, h, LN9); fr(x - 1, y - h, 3, h, '#7a5a44'); for (const [dx, k] of [[-13, 0.62], [12, 0.74], [-9, 0.9], [9, 1.0]]) { pxLine(x, y - h * k, x + dx, y - h * k - 9, LN9, 2); pxLine(x, y - h * k - 1, x + dx, y - h * k - 10, '#ffffff'); } }
/** 큰 나무 (뒷산 보물 창고) */
function b9Oak(x, y) {
  fr(x - 12, y - 62, 24, 62, LN9); fr(x - 11, y - 62, 22, 62, '#6a4a34'); for (let i = 0; i < 9; i++) fr(x - 9 + (i * 7) % 18, y - 58 + (i * 13) % 52, 1, 6, '#4a3222'); fr(x - 17, y - 5, 34, 5, LN9); fr(x - 16, y - 4, 32, 4, '#6a4a34');
  for (const [dx, dy, r] of [[0, -84, 25], [-24, -70, 19], [25, -72, 20], [-10, -98, 16], [14, -100, 16]]) pc(x + dx, y + dy, r, LN9);
  for (const [dx, dy, r] of [[0, -84, 24], [-24, -70, 18], [25, -72, 19], [-10, -98, 15], [14, -100, 15]]) pc(x + dx, y + dy, r, '#5a7a58');
  for (const [dx, dy, r] of [[-24, -70, 18], [25, -72, 19], [-10, -98, 15], [14, -100, 15]]) for (let k = -r; k < -r * 0.42; k++) { const w = Math.round(Math.sqrt(r * r - k * k)), e = k > -r * 0.55 ? 2 : 0; fr(x + dx - w + e, y + dy + k, w * 2 - e * 2, 1, '#ffffff'); if (k > -r * 0.5) for (let i = -w + 2; i < w - 3; i += 6) fr(x + dx + i, y + dy + k + 1, 3, 1, '#ffffff'); } for (let i = 0; i < 14; i++) fr(x - 30 + scat(i, 6) * 60, y - 74 + scat(i, 7) * 18, 3, 2, i % 2 ? '#48664a' : '#dfeaf2');
}
function drawOutCut(SW, SH, mid, gy, T, mode) {
  const K = CUTK;
  if (mode === 'bapt') {
    // 눈 온 아파트 단지: 동 사이로 보이는 하늘 · 쌓인 눈 · 분리수거장
    skyGrad(SW, 0, gy, ['#aebfd6', '#c8d6e6', '#e2ebf3']);
    for (const [k, w, h, c] of /** @type {any[]} */ ([[-104, 40, 96, '#d9cfc6'], [-54, 36, 78, '#e8dfd4'], [2, 44, 104, '#d2c8c4'], [58, 38, 84, '#e8dfd4'], [104, 40, 98, '#d9cfc6']])) {
      const x = Math.round(mid + k * K - w / 2), y = gy - 8 - h; fr(x - 1, y - 1, w + 2, h + 2, LN9); fr(x, y, w, h, c); fr(x - 2, y - 4, w + 4, 5, LN9); fr(x - 1, y - 3, w + 2, 3, '#ffffff'); fr(x, y + 3, w, 2, '#8fb0c8');
      for (let r = 0; r * 12 < h - 18; r++) for (let q = 0; q * 11 < w - 8; q++) { const on = scat(r * 7 + q, k) < 0.24; fr(x + 4 + q * 11, y + 10 + r * 12, 7, 6, LN9); fr(x + 5 + q * 11, y + 11 + r * 12, 5, 4, on ? '#ffe08a' : '#8aa2ba'); fr(x + 4 + q * 11, y + 16 + r * 12, 7, 1, '#ffffff'); } }
    b9Field(SW, SH, gy - 10); b9Tree(Math.round(mid - 80 * K), gy - 4, 34); b9Tree(Math.round(mid + 34 * K), gy - 6, 28);
    // 분리수거장 지붕과 통 세 개
    const bx = Math.round(mid + 74 * K); fr(bx - 26, gy - 40, 2, 38, LN9); fr(bx + 24, gy - 40, 2, 38, LN9); fr(bx - 30, gy - 46, 60, 7, LN9); fr(bx - 29, gy - 45, 58, 3, '#ffffff'); fr(bx - 29, gy - 42, 58, 2, '#7a9ab0');
    ['#6fb8ff', '#ffd84a', '#7ccf5a'].forEach((c, i) => { const x = bx - 23 + i * 16; fr(x, gy - 21, 14, 19, LN9); fr(x + 1, gy - 20, 12, 17, c); fr(x + 1, gy - 20, 12, 3, '#ffffff'); fr(x + 3, gy - 14, 8, 2, LN9); });
    b9Snow(SW, SH, T, 46);
  } else if (mode === 'bgroom') {
    // 애견 미용실: 분홍 발바닥 벽지 · 거울 · 샴푸 선반 · 미용 테이블 · 눈 오는 창
    fr(0, 0, SW, gy - 4, '#ffe3ec'); for (let y = 8; y < gy - 12; y += 18) for (let x = (y % 36 ? 6 : 16); x < SW; x += 22) b9Paw(x, y, '#ffcfdd'); fr(0, gy - 26, SW, 22, '#ffffff'); fr(0, gy - 27, SW, 2, '#f28cb0'); for (let x = 0; x < SW; x += 16) fr(x, gy - 25, 1, 21, '#f0dce4');
    const wx = Math.round(mid - 108 * K); fr(wx - 2, gy - 82, 46, 46, LN9); fr(wx, gy - 80, 42, 42, '#b8cce0'); for (let i = 0; i < 12; i++) fr(wx + scat(i, 1) * 40, gy - 80 + ((T * (0.1 + scat(i) * 0.1) + scat(i, 2)) % 1) * 40, 2, 2, '#ffffff'); fr(wx + 20, gy - 80, 2, 42, LN9); fr(wx, gy - 40, 42, 2, '#ffffff');
    const mx = Math.round(mid + 3 * K); pc(mx, gy - 62, 19, LN9); pc(mx, gy - 62, 17, '#ffd84a'); pc(mx, gy - 62, 15, '#dff0f8'); pxLine(mx - 8, gy - 56, mx + 4, gy - 70, '#ffffff', 2);
    const sx = Math.round(mid + 36 * K); for (let r = 0; r < 2; r++) { fr(sx, gy - 66 + r * 22, 60, 3, LN9); for (let i = 0; i < 6; i++) { const c = ['#7cc8b8', '#ff9fc4', '#ffd84a', '#8fb8e8', '#c89af0', '#ffffff'][(i + r * 2) % 6], h = 9 + (i * 3 + r) % 5; fr(sx + 3 + i * 9, gy - 66 + r * 22 - h, 7, h, LN9); fr(sx + 4 + i * 9, gy - 65 + r * 22 - h, 5, h - 1, c); fr(sx + 5 + i * 9, gy - 68 + r * 22 - h, 3, 3, LN9); } }
    const tx = Math.round(mid + 64 * K); fr(tx - 18, gy - 17, 36, 4, LN9); fr(tx - 17, gy - 16, 34, 2, '#7cc8b8'); fr(tx - 13, gy - 13, 3, 11, LN9); fr(tx + 10, gy - 13, 3, 11, LN9); fr(tx + 15, gy - 38, 2, 22, LN9); fr(tx + 2, gy - 38, 14, 2, LN9); fr(tx + 2, gy - 37, 1, 9, '#e8414f');
    for (let y = gy - 4, r = 0; y < SH; y += 12, r++) for (let x = 0, q = r; x < SW; x += 16, q++) fr(x, y, 16, 12, q % 2 ? '#f6d2de' : '#fff4f8');
  } else if (mode === 'bvet') {
    // 동물병원 대기실: 민트 벽 · 접수대 · 발바닥 간판 · 눈 오는 유리창 · 의자
    fr(0, 0, SW, gy - 4, '#dff4ee'); fr(0, gy - 34, SW, 30, '#f8fffc'); fr(0, gy - 35, SW, 2, '#7cc8b8');
    const wx = Math.round(mid - 104 * K); fr(wx - 2, gy - 74, 66, 72, LN9); fr(wx, gy - 72, 62, 70, '#c0d2e2'); fr(wx, gy - 16, 62, 14, '#eef4f9'); for (let i = 0; i < 16; i++) fr(wx + scat(i, 1) * 60, gy - 72 + ((T * (0.08 + scat(i) * 0.08) + scat(i, 2)) % 1) * 66, 2, 2, '#ffffff'); fr(wx + 30, gy - 72, 2, 70, LN9); for (let i = 0; i < 5; i++) b9Paw(wx + 8 + i * 11, gy - 9 + (i % 2) * 3, '#a8bccc');
    const px = Math.round(mid - 14 * K); pc(px, gy - 66, 15, LN9); pc(px, gy - 66, 14, '#4fae9a'); fr(px - 4, gy - 66, 9, 7, '#ffffff'); for (const [dx, dy] of [[-7, -5], [-3, -9], [3, -9], [7, -5]]) fr(px + dx - 1, gy - 66 + dy, 3, 4, '#ffffff');
    const dx = Math.round(mid + 44 * K); fr(dx, gy - 32, 62, 30, LN9); fr(dx + 1, gy - 31, 60, 5, '#ffffff'); fr(dx + 1, gy - 26, 60, 23, '#9fdccc'); for (let i = 1; i < 5; i++) fr(dx + i * 12, gy - 26, 1, 23, '#7cc8b8'); fr(dx + 8, gy - 44, 14, 12, LN9); fr(dx + 9, gy - 43, 12, 9, '#6fb8ff'); fr(dx + 44, gy - 40, 6, 8, LN9); fr(dx + 45, gy - 39, 4, 7, '#e8a53a'); pc(dx + 47, gy - 43, 4, '#4f9a3f');
    for (let i = 0; i < 3; i++) { const x = dx + 4 + i * 20; fr(x, gy - 76, 15, 19, LN9); fr(x + 1, gy - 75, 13, 17, '#ffffff'); if (i === 1) { fr(x + 4, gy - 68, 7, 3, '#e8a53a'); fr(x + 3, gy - 70, 2, 7, '#e8a53a'); fr(x + 10, gy - 70, 2, 7, '#e8a53a'); } else { b9Paw(x + 6, gy - 66, i ? '#ff9fc4' : '#4fae9a'); fr(x + 3, gy - 62, 9, 1, '#a0a6b0'); } }
    fr(0, gy - 4, SW, SH - gy + 4, '#eaf2ee'); for (let y = gy + 4; y < SH; y += 14) fr(0, y, SW, 1, '#cfe0d8'); for (let x = 6; x < SW; x += 26) fr(x, gy - 4, 1, SH - gy + 4, '#cfe0d8');
  } else if (mode === 'bhill') {
    // 뒷산 꼭대기: 아침 하늘 · 아래로 보이는 동네 · 큰 나무
    skyGrad(SW, 0, gy - 5, ['#8fb4dc', '#b8d0ea', '#f2dcd0', '#ffe6c0']); pc(mid - 84 * K, gy - 62, 11, '#fff4c8');
    for (let i = 0; i < 16; i++) { const w = 9 + (i * 5) % 7, h = 8 + (i * 11) % 18, x = Math.round(i * SW / 15 - 8); fr(x, gy - 24 - h, w, h + 12, i % 2 ? '#a8b8cc' : '#bcc8d8'); fr(x, gy - 25 - h, w, 2, '#ffffff'); for (let r = 3; r < h; r += 4) fr(x + 2, gy - 24 - h + r, 2, 1, scat(i, r) < 0.3 ? '#ffe08a' : '#8a9ab0'); }
    for (let i = 0; i < 5; i++) { const x = i * SW / 4, r = 26; pc(x, gy + 4, r, i % 2 ? '#d3dfea' : '#c4d3e2'); } b9Field(SW, SH, gy - 8);
    b9Tree(Math.round(mid - 100 * K), gy - 5, 30); b9Tree(Math.round(mid + 100 * K), gy - 5, 34); b9Oak(Math.round(mid + 40 * K), gy - 4); b9Snow(SW, SH, T, 14);
  }
}
/** 보물 창고 구덩이: n 개까지 보물이 보임 */
function b9Hole(x, y, n, T) {
  fr(x - 19, y - 5, 38, 8, LN9); fr(x - 21, y - 3, 42, 4, LN9); fr(x - 18, y - 4, 36, 6, '#4a3222'); fr(x - 22, y + 1, 9, 3, '#7a5a3a'); fr(x + 14, y + 1, 9, 3, '#7a5a3a');
  if (n > 0) { fr(x - 17, y - 9, 8, 2, '#e8414f'); fr(x - 18, y - 13, 3, 4, '#2b1b24'); fr(x - 11, y - 13, 3, 4, '#2b1b24'); } // 놀이공원 머리띠
  if (n > 1) { fr(x - 7, y - 10, 1, 2, '#ffd84a'); fr(x - 8, y - 8, 3, 2, '#e8414f'); fr(x - 8, y - 6, 3, 2, '#ffffff'); } // 오빠 찌
  if (n > 2) { pc(x - 1, y - 6, 3, '#ffffff'); fr(x - 3, y - 7, 1, 2, '#e8414f'); fr(x + 1, y - 7, 1, 2, '#e8414f'); } // 야구공
  if (n > 3) { fr(x + 4, y - 8, 7, 4, '#ffd1e6'); fr(x + 7, y - 10, 1, 2, '#ffd84a'); } // 반지 쿠션
  if (n > 4) { pc(x + 14, y - 5, 2, '#ffd84a'); fr(x + 14, y - 6, 1, 2, '#d9a520'); } // 로마 동전
  if (n > 5) { for (let i = 0; i < 8; i++) fr(x + 6 + i, y - 11 + Math.floor(i / 2), 2, 2, i % 3 ? '#f6e3c4' : '#a8784a'); } // 윷가락
  if (n && Math.floor(T * 3) % 3 === 0) { fr(x - 4, y - 16, 3, 1, '#ffe88a'); fr(x - 3, y - 17, 1, 3, '#ffe88a'); }
}
function drawOutActors(A, mid, gy, T) {
  const K = CUTK;
  if (A.mud) for (let i = 0; i < 6; i++) b9Paw(Math.round(mid + (A.mud + i * 11) * K), gy + 9 + (i % 2) * 4, '#8a5a3a');
  if (A.paws) for (let i = 0; i < A.paws.n; i++) b9Paw(Math.round(mid + (A.paws.a + i * 9) * K), gy + 11 + (i % 2) * 4, '#9ab0c6');
  if (A.loops) for (let i = 0; i < 26; i++) { const a = i * 0.5; b9Paw(Math.round(mid + A.loops * K + Math.cos(a) * (13 + i * 0.4)), Math.round(gy + 14 + Math.sin(a) * 6), '#9ab0c6'); }
  if (A.doorO) { const x = Math.round(mid + A.doorO * K); fr(x - 13, gy - 48, 26, 47, LN9); fr(x - 11, gy - 46, 22, 45, '#c8dcf0'); for (let i = 0; i < 9; i++) fr(x - 11 + scat(i) * 20, gy - 46 + ((T * 0.3 + scat(i, 1)) % 1) * 43, 2, 2, '#ffffff'); fr(x + 11, gy - 46, 5, 48, LN9); fr(x + 12, gy - 45, 3, 46, '#a8784a'); fr(x + 12, gy - 24, 2, 2, '#ffd84a'); }
  if (A.hole) b9Hole(Math.round(mid + A.hole.x * K), gy + 8, A.hole.n, T);
  if (A.claw) { const x = Math.round(mid + A.claw * K), y = gy + 4 - Math.round(Math.abs(Math.sin(T * 6)) * 4); fr(x - 6, y - 16, 12, 18, LN9); fr(x - 5, y - 15, 10, 17, '#8a5a3a'); for (const k of [-6, -2, 2]) { fr(x + k, y - 21, 4, 6, LN9); fr(x + k + 1, y - 20, 2, 5, '#f6e3c4'); } }
  for (const [k, n] of /** @type {[string, string][]} */ ([['vetP', 'vet'], ['groomP', 'groomer']])) if (A[k]) { const x = Math.round(mid + A[k].x * K); shadow(x, gy, 12); drawFolk(n, x, gy, { flip: A[k].flip }); }
  if (A.bigd) { const x = Math.round(mid + A.bigd.x * K); drawSpr(monSpr('bigdog9'), x, gy - 5 + (Math.sin(T * 2) > 0.7 ? -1 : 0), { scale: 1.7, flip: !!A.bigd.flip }); }
  if (A.dogw) { const x = Math.round(mid + A.dogw.x * K), y = gy + (A.dogw.y || 0); shadow(x, y, 12); drawFolk('uncle', x, y, { v: 's', flip: 1, walk: A.dogw.go ? T : undefined }); drawSpr(monSpr('poodle9'), x - 21, y + 2, {}); pxLine(x - 5, y - 9, x - 17, y - 7, '#e8414f'); }
  if (A.yutm && A.bori) { const x = Math.round(mid + A.bori.x * K), y = gy + (A.bori.y || 2) - 6; fr(x - 6, y, 13, 3, LN9); fr(x - 5, y + 1, 11, 1, '#f6e3c4'); fr(x - 1, y + 1, 1, 1, '#8a5a3a'); }
  if (A.tick9) { const x = Math.round(mid + A.tick9 * K), y = gy - 34 + Math.round(Math.sin(T * 2.4) * 2); fr(x - 14, y - 9, 28, 18, LN9); fr(x - 13, y - 8, 26, 16, '#fff2d0'); fr(x - 13, y - 8, 7, 16, '#ff8fb8'); fr(x - 4, y - 5, 14, 2, '#e8606e'); fr(x - 4, y, 11, 1, '#b8a080'); fr(x - 4, y + 3, 8, 1, '#b8a080'); pxLine(x - 1, y - 8, x + 3, y + 7, '#e0cfa4'); }
  if (A.satan && A.bori) { const x = Math.round(mid + A.bori.x * K), y = gy + (A.bori.y || 2) - 12; for (let k = 0; k < 3; k++) { const p = (T * 2.2 + k / 3) % 1, r = 9 + p * 26; ctx.globalAlpha = 1 - p; for (let i = -4; i <= 4; i++) fr(x + Math.cos(i * 0.2) * r, y + Math.sin(i * 0.2) * r, 2, 2, k % 2 ? '#ff3a5a' : '#ff8a3c'); } ctx.globalAlpha = 1; }
}

// ---------- 이야기 ----------
const CH9_PROLOGUE = [
  { scene: 'hliving', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -20, pose: 'idle', dir: 'down' }, hus: { x: 22 }, bori: { x: -52, pose: 'sit', face: 1, y: 4 }, mud: -96 }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch9.1') },
      { who: 'hee', text: tt('chapters/ch9.2') },
      { who: 'hus', text: tt('chapters/ch9.3') },
      { who: 'hee', text: tt('chapters/ch9.4') },
      { who: 'hee', text: tt('chapters/ch9.5') },
      { who: 'bori', text: tt('chapters/ch9.6') }] },
  { scene: 'hliving', bgm: 'dark',
    init(A) { clearA(A); Object.assign(A, { night: true, hee: { x: 900, pose: 'idle', dir: 'right' }, bori: { x: -10, pose: 'run', face: 1, y: 6 }, yutm: true, doorO: 72 }); },
    delay: 0.7, lines: [
      { who: 'sys', text: tt('chapters/ch9.7') },
      { who: 'sys', text: tt('chapters/ch9.8'), do() { const A = A_(); A.bori.x = 52; } },
      { who: 'hee', text: tt('chapters/ch9.9'), do() { const A = A_(); A.bori.x = 900; A.yutm = false; A.hee.x = -14; A.hus = { x: 26 }; A.hee.alert = true; sfx('warn'); } },
      { who: 'hus', text: tt('chapters/ch9.10'), do() { A_().hee.alert = false; } },
      { who: 'hee', text: tt('chapters/ch9.11'), do() { A_().hee.fist = true; sfx('select'); } }] },
  { dur: 0.5 },
  { scene: 'bapt', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -36, pose: 'idle', dir: 'right' }, hus: { x: -4 }, bori: { x: 900, pose: 'sit', face: 1 }, paws: { a: -96, n: 16 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch9.12') },
      { who: 'hus', text: tt('chapters/ch9.13') },
      { who: 'hee', text: tt('chapters/ch9.14') },
      { who: 'hus', text: tt('chapters/ch9.15') },
      { who: 'hee', text: tt('chapters/ch9.16') },
      { who: 'sys', text: tt('chapters/ch9.17'), do() { const t = G.time; G.shake = 6; A_().mons = [{ type: 'pbot9', x: 84, y: 8, t0: t }, { type: 'cbox9', x: 108, y: 14, t0: t + 0.3 }, { type: 'vinyl9', x: -92, y: -16, t0: t + 0.5 }]; sfx('boss'); } },
      { who: 'mon', text: tt('chapters/ch9.18') },
      { who: 'hee', text: tt('chapters/ch9.19'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH9_GROOM = [
  { scene: 'bgroom', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'right' }, hus: { x: -58 }, bori: { x: 900, pose: 'sit', face: 1 }, groomP: { x: 26, flip: 1 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch9.20') },
      { who: 'groom', text: tt('chapters/ch9.21') },
      { who: 'hee', text: tt('chapters/ch9.22') },
      { who: 'groom', text: tt('chapters/ch9.23') },
      { who: 'hus', text: tt('chapters/ch9.24') },
      { who: 'hee', text: tt('chapters/ch9.25') },
      { who: 'sys', text: tt('chapters/ch9.26'), do() { const t = G.time; G.shake = 6; A_().mons = [{ type: 'dryer9', x: 70, y: 8, t0: t }, { type: 'foam9', x: 96, y: 14, t0: t + 0.3 }, { type: 'snip9', x: -94, y: -18, t0: t + 0.5 }]; sfx('warn'); } },
      { who: 'hee', text: tt('chapters/ch9.27'), do() { A_().hee.fist = true; A_().groomP.x = -84; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH9_VET = [
  { scene: 'bvet', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -24, pose: 'idle', dir: 'right' }, hus: { x: 4 }, bori: { x: 900, pose: 'sit', face: 1 }, loops: -74, vetP: { x: 44, flip: 1 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch9.28') },
      { who: 'hus', text: tt('chapters/ch9.29') },
      { who: 'vet', text: tt('chapters/ch9.30'), do() { A_().bigd = { x: 88, flip: 0 }; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch9.31') },
      { who: 'vet', text: tt('chapters/ch9.32') },
      { who: 'hee', text: tt('chapters/ch9.33'), do() { A_().hee.dir = 'down'; } },
      { who: 'hus', text: tt('chapters/ch9.34') },
      { who: 'sys', text: tt('chapters/ch9.35'), do() { const t = G.time; const A = A_(); A.vetP = null; A.bigd = null; G.shake = 7; A.mons = [{ type: 'neckcone', x: 82, y: 6, t0: t, sc: 1.6 }, { type: 'shot9', x: -92, y: 8, t0: t + 0.3 }]; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch9.36'), do() { A_().hee.dir = 'right'; A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH9_HILL = [
  { scene: 'bhill', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -62, pose: 'idle', dir: 'right' }, hus: { x: -86 }, bori: { x: -2, pose: 'sit', face: 1, y: 6 }, hole: { x: 32, n: 5 }, yutm: true }); },
    delay: 0.7, lines: [
      { who: 'sys', text: tt('chapters/ch9.37') },
      { who: 'sys', text: tt('chapters/ch9.38'), do() { const A = A_(); A.yutm = false; A.hole.n = 6; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch9.39'), do() { A_().hee.x = -34; A_().hus.x = -60; } },
      { who: 'sys', text: tt('chapters/ch9.40'), do() { A_().sparkle = true; } },
      { who: 'hee', text: tt('chapters/ch9.41') },
      { who: 'hus', text: tt('chapters/ch9.42'), do() { A_().sparkle = false; } },
      { who: 'hee', text: tt('chapters/ch9.43') },
      { who: 'sys', text: tt('chapters/ch9.44'), do() { const A = A_(); G.shake = 9; A.claw = 32; A.hole.n = 0; sfx('boss'); } },
      { who: 'mon', text: tt('chapters/ch9.45'), do() { const A = A_(); A.claw = null; A.mons = [{ type: 'moleking9', x: 70, y: 4, t0: G.time, sc: 1.7 }]; } },
      { who: 'hee', text: tt('chapters/ch9.46'), do() { A_().hee.fist = true; } },
      { who: 'sys', text: tt('chapters/ch9.47'), do() { const A = A_(); A.hee.fist = false; A.bori.x = 24; A.bori.pant = true; sfx('bark'); } },
      { who: 'hee', text: tt('chapters/ch9.48') },
      { who: 'bori', text: tt('chapters/ch9.49'), do() { const A = A_(); A.satan = true; A.bori.jump = true; sfx('bark'); } }] },
  { dur: 0.5 }
];
const CH9_ENDING = [
  { scene: 'bhill', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'idle', dir: 'right' }, hus: { x: -62 }, bori: { x: 0, pose: 'sit', face: 1, y: 6 }, hole: { x: 32, n: 0 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch9.50'), do() { A_().hole.n = 3; sfx('lvl'); } },
      { who: 'hee', text: tt('chapters/ch9.51'), do() { const A = A_(); A.bori.jump = true; A.sparkle = true; } },
      { who: 'sys', text: tt('chapters/ch9.52'), do() { const A = A_(); A.bori.jump = false; A.sparkle = false; A.hole.n = 6; A.tick9 = -2; sfx('open'); } },
      { who: 'hee', text: tt('chapters/ch9.53') },
      { who: 'hus', text: tt('chapters/ch9.54') },
      { who: 'hee', text: tt('chapters/ch9.55'), do() { A_().hee.dir = 'down'; } },
      { who: 'bori', text: tt('chapters/ch9.56'), do() { const A = A_(); A.tick9 = null; A.bori.jump = true; sfx('bark'); } }] },
  { dur: 0.5 },
  { scene: 'bapt', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'right' }, hus: { x: -58 }, bori: { x: -6, pose: 'sit', face: 1, y: 6 }, dogw: { x: 66, y: 4, go: true } }); },
    delay: 0.7, lines: [
      { who: 'sys', text: tt('chapters/ch9.57') },
      { who: 'hus', text: tt('chapters/ch9.58') },
      { who: 'bori', text: tt('chapters/ch9.59'), do() { const A = A_(); A.satan = true; A.bori.jump = true; A.dogw.go = false; A.dogw.x = 78; A.big = G.time + 0.05; A.bigText = tt('chapters/ch9.60'); A.bigCol = '#ff5a5a'; G.shake = 8; sfx('bark'); } },
      { who: 'sys', text: tt('chapters/ch9.61'), do() { const A = A_(); A.big = 0; A.satan = false; A.bori.jump = false; A.bori.x = -44; A.bori.y = -1; } },
      { who: 'hee', text: tt('chapters/ch9.62') },
      { who: 'hee', text: tt('chapters/ch9.63'), do() { const A = A_(); A.dogw = null; A.hee.dir = 'down'; } },
      { who: 'hus', text: tt('chapters/ch9.64') },
      { who: 'hee', text: tt('chapters/ch9.65') },
      { who: 'hee', text: tt('chapters/ch9.66') },
      { who: 'sys', text: tt('chapters/ch9.67'), do() { const A = A_(); A.sparkle = true; A.big = G.time + 0.3; A.bigText = tt('chapters/ch9.68'); A.bigCol = '#ff7ab8'; sfx('lvl'); } }] },
  { dur: 1.0 }
];

// ---------- 스테이지 소품 ----------
function d9Snowman(v) { const c = mkCanvas(24, 34), g = c.getContext('2d'); pCirc(g, 12, 25, 9, OK); pCirc(g, 12, 25, 8, '#ffffff'); pCirc(g, 12, 12, 7, OK); pCirc(g, 12, 12, 6, '#ffffff'); pRect(g, 9, 10, 2, 2, OK); pRect(g, 14, 10, 2, 2, OK); pRect(g, 11, 13, 5, 2, '#ff8a3c'); pRect(g, 6, 17, 13, 3, v ? '#3a78c0' : '#e8414f'); pRect(g, 15, 19, 3, 6, v ? '#3a78c0' : '#e8414f'); pRect(g, 7, 1, 10, 5, OK); pRect(g, 8, 2, 8, 4, v ? '#e8414f' : '#3f8a34'); pRect(g, 5, 5, 14, 2, OK); pRect(g, 0, 20, 5, 1, '#5e3a24'); pRect(g, 19, 18, 5, 1, '#5e3a24'); pRect(g, 11, 23, 2, 2, OK); pRect(g, 11, 27, 2, 2, OK); return c; }
function d9Car(col) { const c = mkCanvas(38, 26), g = c.getContext('2d'); pRect(g, 8, 2, 22, 11, OK); pRect(g, 9, 3, 20, 10, '#cfe2f2'); pRect(g, 18, 3, 2, 10, OK); pRect(g, 0, 11, 38, 12, OK); pRect(g, 1, 12, 36, 9, col); pRect(g, 1, 18, 36, 2, 'rgba(0,0,0,0.18)'); pRect(g, 7, 0, 24, 4, '#ffffff'); pRect(g, 0, 10, 9, 3, '#ffffff'); pRect(g, 29, 10, 9, 3, '#ffffff'); for (const x of [9, 28]) { pCirc(g, x, 22, 4, OK); pCirc(g, x, 22, 2, '#a0a6b0'); } return c; }
function d9Bins() { const c = mkCanvas(50, 40), g = c.getContext('2d'); pRect(g, 0, 0, 50, 7, OK); pRect(g, 1, 1, 48, 3, '#ffffff'); pRect(g, 1, 4, 48, 2, '#7a9ab0'); pRect(g, 1, 7, 2, 33, OK); pRect(g, 47, 7, 2, 33, OK); ['#6fb8ff', '#ffd84a', '#7ccf5a'].forEach((k, i) => { const x = 4 + i * 14; pRect(g, x, 16, 14, 24, OK); pRect(g, x + 1, 17, 12, 22, k); pRect(g, x + 1, 17, 12, 4, '#ffffff'); pRect(g, x + 3, 23, 8, 3, OK); pRect(g, x + 4, 30, 6, 5, 'rgba(255,255,255,0.6)'); }); return c; }
function d9Tree() { const c = mkCanvas(40, 54), g = c.getContext('2d'); pRect(g, 17, 18, 6, 36, OK); pRect(g, 18, 18, 4, 35, '#7a5a44'); const br = (x0, y0, dx, n) => { for (let i = 0; i < n; i++) { pRect(g, x0 + dx * i, y0 - i, 2, 2, OK); pRect(g, x0 + dx * i, y0 - i - 1, 2, 1, '#ffffff'); } }; br(17, 30, -1, 14); br(21, 26, 1, 15); br(17, 22, -1, 12); br(20, 18, 1, 13); br(19, 18, 0, 14); pRect(g, 12, 50, 16, 4, '#ffffff'); return c; }
function d9Pine() { const c = mkCanvas(38, 54), g = c.getContext('2d'); pRect(g, 16, 42, 6, 12, OK); pRect(g, 17, 42, 4, 11, '#6a4a34'); for (let r = 0; r < 3; r++) for (let i = 0; i < 17; i++) { const w = 6 + r * 6 + i * 1.1, y = r * 12 + i; pRect(g, 19 - w / 2 - 1, y, w + 2, 1, OK); pRect(g, 19 - w / 2, y, w, 1, i < 5 ? '#ffffff' : i % 4 === 3 ? '#4a7a58' : '#3a6648'); } return c; }
function d9Lamp() { const c = mkCanvas(16, 42), g = c.getContext('2d'); pRect(g, 7, 10, 3, 32, OK); pRect(g, 3, 2, 11, 9, OK); pRect(g, 4, 4, 9, 6, '#ffe8a0'); pRect(g, 2, 0, 13, 3, '#ffffff'); pRect(g, 4, 39, 9, 3, '#ffffff'); return c; }
function d9Tub() { const c = mkCanvas(38, 28), g = c.getContext('2d'); pRect(g, 1, 10, 36, 16, OK); pRect(g, 2, 11, 34, 14, '#ffffff'); pRect(g, 2, 20, 34, 5, '#dfe8f0'); for (const [x, y, r] of [[8, 9, 5], [16, 7, 6], [25, 8, 5], [31, 10, 4]]) { pCirc(g, x, y, r, OK); pCirc(g, x, y, r - 1, '#ffffff'); pCirc(g, x - 1, y - 1, 1, '#9fe8ff'); } pRect(g, 1, 10, 36, 2, OK); pRect(g, 32, 0, 2, 11, OK); pRect(g, 27, 0, 7, 2, OK); pRect(g, 5, 26, 5, 2, '#d9a520'); pRect(g, 28, 26, 5, 2, '#d9a520'); return c; }
function d9Table() { const c = mkCanvas(38, 36), g = c.getContext('2d'); pRect(g, 0, 18, 38, 5, OK); pRect(g, 1, 19, 36, 3, '#7cc8b8'); pRect(g, 4, 23, 3, 13, OK); pRect(g, 31, 23, 3, 13, OK); pRect(g, 33, 0, 2, 19, OK); pRect(g, 18, 0, 16, 2, OK); pRect(g, 18, 2, 1, 9, '#e8414f'); pRect(g, 6, 14, 8, 4, OK); pRect(g, 7, 15, 6, 2, '#ff9fc4'); pRect(g, 17, 15, 9, 3, '#d9822b'); return c; }
function d9Shelf() { const c = mkCanvas(38, 42), g = c.getContext('2d'); pRect(g, 0, 0, 38, 42, OK); pRect(g, 1, 1, 36, 40, '#fff4f8'); for (let r = 0; r < 3; r++) { pRect(g, 1, 13 + r * 13, 36, 2, OK); for (let i = 0; i < 5; i++) { const k = ['#7cc8b8', '#ff9fc4', '#ffd84a', '#8fb8e8', '#c89af0'][(i + r * 2) % 5]; pRect(g, 3 + i * 7, 5 + r * 13, 5, 8, OK); pRect(g, 4 + i * 7, 6 + r * 13, 3, 7, k); pRect(g, 4 + i * 7, 3 + r * 13, 3, 2, OK); } } return c; }
function d9Mirror() { const c = mkCanvas(26, 38), g = c.getContext('2d'); pCirc(g, 13, 13, 12, OK); pCirc(g, 13, 13, 11, '#ffd84a'); pCirc(g, 13, 13, 9, '#dff0f8'); for (let i = 0; i < 8; i++) pRect(g, 8 + i, 17 - i, 2, 1, '#ffffff'); pRect(g, 11, 25, 4, 9, OK); pRect(g, 5, 34, 16, 4, OK); pRect(g, 6, 35, 14, 2, '#d9a520'); return c; }
function d9Fur() { const c = mkCanvas(16, 9), g = c.getContext('2d'); for (const [x, y, r] of [[4, 5, 3], [9, 4, 4], [12, 6, 2]]) { pCirc(g, x, y, r, '#c8743a'); pCirc(g, x - 1, y - 1, Math.max(1, r - 2), '#f0b070'); } return c; }
function d9Counter() { const c = mkCanvas(46, 34), g = c.getContext('2d'); pRect(g, 0, 10, 46, 24, OK); pRect(g, 1, 11, 44, 5, '#ffffff'); pRect(g, 1, 16, 44, 17, '#9fdccc'); for (let i = 1; i < 5; i++) pRect(g, i * 9, 16, 1, 17, '#7cc8b8'); pRect(g, 6, 0, 13, 11, OK); pRect(g, 7, 1, 11, 8, '#6fb8ff'); pRect(g, 32, 4, 6, 7, OK); pRect(g, 33, 5, 4, 5, '#e8a53a'); pCirc(g, 35, 2, 3, '#4f9a3f'); pRect(g, 20, 22, 6, 5, '#ffffff'); return c; }
function d9Exam() { const c = mkCanvas(40, 30), g = c.getContext('2d'); pRect(g, 0, 8, 40, 6, OK); pRect(g, 1, 9, 38, 4, '#c8d2dc'); pRect(g, 1, 9, 38, 1, '#ffffff'); pRect(g, 17, 14, 6, 12, OK); pRect(g, 18, 14, 4, 12, '#8a919e'); pRect(g, 10, 26, 20, 4, OK); pRect(g, 5, 2, 9, 6, OK); pRect(g, 6, 3, 7, 4, '#ffffff'); pRect(g, 8, 4, 3, 2, '#4fae9a'); pRect(g, 24, 5, 10, 3, '#ff9fa8'); return c; }
function d9Chairs() { const c = mkCanvas(46, 24), g = c.getContext('2d'); for (let i = 0; i < 3; i++) { const x = i * 15; pRect(g, x, 0, 14, 12, OK); pRect(g, x + 1, 1, 12, 10, i % 2 ? '#ffb8a0' : '#7cc8b8'); pRect(g, x, 11, 14, 5, OK); pRect(g, x + 1, 12, 12, 3, i % 2 ? '#ff9a80' : '#5fb0a0'); } pRect(g, 2, 16, 42, 2, OK); pRect(g, 5, 18, 2, 6, OK); pRect(g, 38, 18, 2, 6, OK); return c; }
function d9Cabinet() { const c = mkCanvas(34, 44), g = c.getContext('2d'); pRect(g, 0, 0, 34, 44, OK); pRect(g, 1, 1, 32, 42, '#ffffff'); pRect(g, 3, 4, 28, 22, OK); pRect(g, 4, 5, 26, 20, '#d6ecf4'); for (let r = 0; r < 2; r++) { pRect(g, 4, 14 + r * 10, 26, 1, OK); for (let i = 0; i < 4; i++) { pRect(g, 6 + i * 6, 8 + r * 10, 4, 6, ['#ff9fa8', '#e8a53a', '#7cc8b8', '#8fb8e8'][(i + r) % 4]); pRect(g, 6 + i * 6, 7 + r * 10, 4, 1, '#ffffff'); } } pRect(g, 3, 29, 13, 12, '#dfe8ee'); pRect(g, 18, 29, 13, 12, '#dfe8ee'); pRect(g, 14, 34, 1, 3, OK); pRect(g, 19, 34, 1, 3, OK); return c; }
function d9Hill() { const c = mkCanvas(28, 15), g = c.getContext('2d'); for (let i = 0; i < 12; i++) { const w = 6 + i * 1.8; pRect(g, 14 - w / 2 - 1, i, w + 2, 1, OK); pRect(g, 14 - w / 2, i, w, 1, i < 3 ? '#5a3f28' : i % 3 ? '#8a6240' : '#7a5434'); } pRect(g, 10, 0, 8, 3, '#3a2618'); pRect(g, 4, 11, 20, 3, '#6a4a30'); return c; }
function d9Log() { const c = mkCanvas(40, 18), g = c.getContext('2d'); pRect(g, 3, 4, 34, 13, OK); pRect(g, 4, 5, 32, 11, '#8a6240'); for (let i = 0; i < 6; i++) pRect(g, 8 + i * 5, 7 + (i % 3) * 3, 4, 1, '#6a4a30'); pCirc(g, 35, 10, 6, OK); pCirc(g, 35, 10, 5, '#d8b080'); pCirc(g, 35, 10, 2, '#a87c50'); pRect(g, 4, 2, 28, 4, '#ffffff'); return c; }
function d9Rock() { const c = mkCanvas(26, 20), g = c.getContext('2d'); pCirc(g, 13, 12, 8, OK); pRect(g, 2, 9, 22, 11, OK); pCirc(g, 13, 12, 7, '#8a92a0'); pRect(g, 3, 10, 20, 9, '#8a92a0'); pRect(g, 3, 16, 20, 3, '#6a7280'); pRect(g, 6, 4, 14, 4, '#ffffff'); return c; }
/** 보리 보물 창고 (시작 자리 옆): 구덩이 + 발자국 팻말 */
function d9Stash() { const c = mkCanvas(46, 40), g = c.getContext('2d'); pRect(g, 2, 26, 42, 12, OK); pRect(g, 3, 27, 40, 10, '#4a3222'); pRect(g, 0, 33, 10, 7, '#7a5434'); pRect(g, 36, 33, 10, 7, '#7a5434'); pRect(g, 7, 23, 9, 2, '#e8414f'); pRect(g, 6, 18, 3, 5, OK); pRect(g, 14, 18, 3, 5, OK); pRect(g, 19, 22, 3, 3, '#e8414f'); pRect(g, 19, 25, 3, 3, '#ffffff'); pCirc(g, 28, 26, 3, '#ffffff'); pRect(g, 33, 24, 6, 4, '#ffd1e6'); pRect(g, 20, 0, 3, 16, OK); pRect(g, 11, 0, 21, 12, OK); pRect(g, 12, 1, 19, 10, '#d8b080'); pRect(g, 19, 5, 5, 4, OK); pRect(g, 17, 3, 2, 2, OK); pRect(g, 21, 2, 2, 2, OK); pRect(g, 25, 3, 2, 2, OK); return c; }

// ---------- 스테이지 바닥·소품 배치 ----------
function g9Paw(g, x, y, c) { g.fillStyle = c; g.fillRect(x, y, 4, 3); g.fillRect(x - 2, y - 2, 2, 2); g.fillRect(x + 1, y - 3, 2, 2); g.fillRect(x + 4, y - 2, 2, 2); }
/** 보리 발자국 한 줄 (아래 시작 → 위 출구) */
function g9Trail(g, cx, c, off) { for (let y = WORLD_H - 70, i = 0; y > 70; y -= 15, i++) g9Paw(g, Math.round(cx + (off || 0) + Math.sin(y / 60) * 9 + (i % 2 ? 4 : -4)), y, c); }
function groundSnow9(X) {
  const { g, R, cx } = X;
  // 눈 쌓인 단지: 하늘빛 그림자 + 가운데 쓸어 놓은 길 + 바퀴 자국 + 보리 발자국
  g.fillStyle = '#e6eef6'; g.fillRect(0, 0, WORLD_W, WORLD_H); for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? '#d6e2ee' : '#ffffff'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 2 + Math.floor(R() * 4), 1); }
  g.fillStyle = '#b4bfcc'; g.fillRect(cx - 32, 0, 64, WORLD_H); g.fillStyle = '#c4ceda'; for (let y = 0; y < WORLD_H; y += 16) for (let x = cx - 32 + (y % 32 ? 0 : 8); x < cx + 30; x += 16) g.fillRect(x + 1, y + 1, 14, 14);
  g.fillStyle = '#ffffff'; for (let y = 0; y < WORLD_H; y += 5) { const o = Math.round(Math.sin(y / 23) * 3); g.fillRect(cx - 36 + o, y, 7, 5); g.fillRect(cx + 29 - o, y, 7, 5); }
  for (const y of [214, 470]) { g.fillStyle = '#ccd8e4'; g.fillRect(0, y, WORLD_W, 5); g.fillRect(0, y + 17, WORLD_W, 5); g.fillStyle = '#bccad8'; for (let x = 0; x < WORLD_W; x += 7) { g.fillRect(x, y + 1, 3, 3); g.fillRect(x, y + 18, 3, 3); } }
  g9Trail(g, cx, '#8ea2b8');
}
function decorSnow9(X) {
  const { add, scatter } = X, CC = ['#e8414f', '#ffffff', '#3a78c0', '#7ccf5a', '#8a919e'];
  let k = 0; for (let y = 150; y < WORLD_H - 90; y += 118) { add(d9Car(CC[k++ % 5]), 50, y, 17, 14); add(d9Car(CC[k++ % 5]), WORLD_W - 50, y + 58, 17, 14); }
  add(d9Bins(), 122, 196, 22, 12); add(d9Bins(), WORLD_W - 122, 520, 22, 12); add(d9Snowman(0), 118, 372, 9, 12); add(d9Snowman(1), WORLD_W - 128, 330, 9, 12);
  for (const [x, y] of [[WORLD_W - 116, 150], [112, 560]]) add(d9Lamp(), x, y, 4, 10, { glow: '#ffe8a0', gy: 36 });
  scatter(5, () => d9Tree(), 5, 14, { avoidBoss: true });
}
function groundGroom9(X) {
  const { g, R, cx } = X;
  // 미용실: 분홍 체크 타일 + 가운데 하늘색 길 + 털 뭉치·물기
  for (let y = 0; y < WORLD_H; y += 20) for (let x = 0; x < WORLD_W; x += 20) { g.fillStyle = ((x + y) / 20) % 2 ? '#fbd9e4' : '#fff1f6'; g.fillRect(x, y, 20, 20); }
  g.fillStyle = '#bfe4ee'; g.fillRect(cx - 34, 0, 68, WORLD_H); g.fillStyle = '#d8f2f8'; for (let y = 0; y < WORLD_H; y += 20) g.fillRect(cx - 34 + (y % 40 ? 0 : 34), y, 34, 20); g.fillStyle = '#ffffff'; g.fillRect(cx - 36, 0, 2, WORLD_H); g.fillRect(cx + 34, 0, 2, WORLD_H);
  for (let i = 0; i < 40; i++) { const x = R() * WORLD_W, y = R() * WORLD_H; g.fillStyle = R() < 0.5 ? '#e0a070' : '#f0c090'; g.fillRect(x, y, 5, 1); g.fillRect(x + 1, y + 1, 4, 1); g.fillRect(x + 3, y - 1, 2, 1); }
  g9Trail(g, cx, '#9cc4d4');
}
function decorGroom9(X) {
  const { add, scatter } = X;
  for (let y = 156; y < WORLD_H - 90; y += 132) { add(d9Shelf(), 46, y, 16, 13); add(d9Tub(), WORLD_W - 52, y + 60, 17, 13); }
  add(d9Table(), 124, 214, 16, 12); add(d9Table(), WORLD_W - 126, 480, 16, 12); add(d9Mirror(), 112, 500, 7, 10); add(d9Mirror(), WORLD_W - 114, 210, 7, 10);
  scatter(9, () => d9Fur(), 0, 8);
}
function groundVet9(X) {
  const { g, cx } = X;
  // 동물병원: 흰 타일 + 민트 안내선 + 발바닥 표시
  g.fillStyle = '#eef6f2'; g.fillRect(0, 0, WORLD_W, WORLD_H); g.fillStyle = '#d6e6de'; for (let y = 0; y < WORLD_H; y += 24) g.fillRect(0, y, WORLD_W, 1); for (let x = 0; x < WORLD_W; x += 24) g.fillRect(x, 0, 1, WORLD_H);
  g.fillStyle = '#c8ece0'; g.fillRect(cx - 34, 0, 68, WORLD_H); g.fillStyle = '#4fae9a'; g.fillRect(cx - 34, 0, 3, WORLD_H); g.fillRect(cx + 31, 0, 3, WORLD_H); g.fillStyle = '#ffb8a0'; g.fillRect(cx - 40, 0, 3, WORLD_H); g.fillRect(cx + 37, 0, 3, WORLD_H);
  for (const [x, y] of [[cx - 128, 300], [cx + 128, 420], [cx - 128, 560]]) { pCirc(g, x, y, 30, '#b8e2d4'); pCirc(g, x, y, 27, '#dff4ec'); g.fillStyle = '#4fae9a'; g.fillRect(x - 9, y, 19, 13); g.fillRect(x - 17, y - 8, 7, 9); g.fillRect(x - 8, y - 15, 7, 10); g.fillRect(x + 2, y - 15, 7, 10); g.fillRect(x + 11, y - 8, 7, 9); }
  g9Trail(g, cx, '#8fc8b8');
}
function decorVet9(X) {
  const { add, scatter } = X;
  for (let y = 160; y < WORLD_H - 90; y += 140) { add(d9Cabinet(), 44, y, 14, 13); add(d9Chairs(), WORLD_W - 56, y + 66, 18, 12); }
  add(d9Counter(), 126, 186, 20, 12); add(d9Exam(), WORLD_W - 124, 250, 16, 12); add(d9Exam(), 122, 470, 16, 12); add(d9Counter(), WORLD_W - 128, 560, 20, 12);
  scatter(3, () => d9Chairs(), 18, 12, { avoidBoss: true });
}
function groundHill9(X) {
  const { g, R, cx } = X;
  // 뒷산: 눈이 듬성듬성 녹은 흙 + 낙엽 + 나무뿌리 + 구불구불 발자국 길
  g.fillStyle = '#b8a68c'; g.fillRect(0, 0, WORLD_W, WORLD_H); for (let i = 0; i < 1000; i++) { g.fillStyle = ['#a8947a', '#c6b69c', '#98866c'][Math.floor(R() * 3)]; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 3, 1); }
  for (let i = 0; i < 46; i++) { const x = R() * WORLD_W, y = R() * WORLD_H, w = 14 + R() * 34, h = w * 0.42; g.fillStyle = '#d2dee8'; for (let k = -h; k <= h; k++) { const q = Math.sqrt(1 - (k / h) * (k / h)) * w; g.fillRect(Math.round(x - q), Math.round(y + k + 1), Math.round(q * 2), 1); } g.fillStyle = '#f2f7fb'; for (let k = -h; k <= h; k++) { const q = Math.sqrt(1 - (k / h) * (k / h)) * w; g.fillRect(Math.round(x - q), Math.round(y + k), Math.round(q * 2), 1); } }
  for (let y = 0; y < WORLD_H; y += 4) { const x = Math.round(X.pathX(y)); g.fillStyle = '#9a8468'; g.fillRect(x - 24, y, 48, 4); g.fillStyle = y % 12 ? '#a89274' : '#8c765c'; g.fillRect(x - 18 + (y % 28), y, 6, 2); }
  for (let i = 0; i < 70; i++) { g.fillStyle = ['#c8743a', '#a85a2a', '#d8a040'][i % 3]; g.fillRect(R() * WORLD_W, R() * WORLD_H, 3, 2); }
  for (let y = WORLD_H - 70, i = 0; y > 70; y -= 15, i++) g9Paw(g, Math.round(X.pathX(y) + (i % 2 ? 5 : -5)), y, '#6e5a42');
}
function decorHill9(X) {
  const { add, scatter, cx } = X;
  add(d9Stash(), cx + 58, WORLD_H - 62, 0, 20); for (let y = 140; y < WORLD_H - 80; y += 96) { add(d9Pine(), 42, y, 10, 14); add(d9Pine(), WORLD_W - 42, y + 48, 10, 14); }
  add(d9Log(), 116, 250, 14, 12); add(d9Log(), WORLD_W - 118, 480, 14, 12); add(d9Lamp(), 130, 420, 4, 10, { glow: '#ffe8a0', gy: 36 });
  scatter(5, () => d9Rock(), 9, 12, { avoidBoss: true }); scatter(5, () => d9Hill(), 0, 12, { avoidBoss: true });
}

// ---------- 보스 공용 ----------
export const o9Top = () => (G.world.top || 34) + 20;
export const o9In = (x, y) => openPt(G.world, { x: clamp(x, 30, G.world.W - 30), y: clamp(y, o9Top(), G.world.H - 30) }, 14);
export const o9Ell = (c, r) => { const dx = (G.P.x - c.x) / r, dy = (G.P.y - c.y) / (r * 0.6); return dx * dx + dy * dy <= 1; };
export function o9Slam(e, r, mul, col) { G.shake = 8; sfx('slam'); burst(e.x, e.y, col, 18, 100); G.fx.push({ k: 'ring', x: e.x, y: e.y - 4, r, col, t: 0, dur: 0.4 }); if (Math.hypot(G.P.x - e.x, G.P.y - e.y) < r) hurtPlayer(e.atk * mul, e); }
export function o9Leap(e, r, dur) { e.stT = dur; const p = o9In(G.P.x, G.P.y); e.tx = p.x; e.ty = p.y; e.jx = e.x; e.jy = e.y; e.jT = dur; G.fx.push({ k: 'circle', x: e.tx, y: e.ty, r, t: 0, dur }); }
export function o9LeapMove(e, h) { const p = 1 - Math.max(0, e.stT) / e.jT; e.x = lerp(e.jx, e.tx, p); e.y = lerp(e.jy, e.ty, p); e.hopY = Math.sin(p * Math.PI) * h; }
export function o9Fan(e, kind, n, gap, spd) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x); for (let i = 0; i < n; i++) shootAt(e, kind, a0 + (i - (n - 1) / 2) * gap, spd); }
export function o9Call(e, a, b, n, say) { e.stT = 0.6; for (let i = 0; i < n; i++) spawnEnemy(i % 2 ? b : a, e.x + rand(-50, 50), clamp(e.y + rand(0, 30), o9Top(), G.world.H - 30)); bubble(e, say, 1.2); }
export const roam9 = (e, sp, dt) => { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1; };

regChapter({
  c: 9, name: tt('chapters/ch9.69'), title: tt('chapters/ch9.70'), pick: [tt('chapters/ch9.69'), tt('chapters/ch9.69')], lv: 50, baseL: 44, // 8장 5회차 수준
  zones: [
    { name: tt('chapters/ch9.71'), sub: 'STAGE 34', quota: 50, max: 14, spawnInt: 1.05, mons: [['pbot9', 4], ['cbox9', 3], ['snowb9', 4], ['vinyl9', 3]], boss: 'recyking', theme: 'snow9', next: tt('chapters/ch9.72'), noBori: 1 },
    { name: tt('chapters/ch9.72'), sub: 'STAGE 35', quota: 52, max: 14, spawnInt: 1.05, mons: [['dryer9', 3], ['snip9', 4], ['foam9', 4], ['fur9', 3]], boss: 'dryking', theme: 'groom9', next: tt('chapters/ch9.73'), noBori: 1 },
    { name: tt('chapters/ch9.73'), sub: 'STAGE 36', quota: 54, max: 15, spawnInt: 1.0, mons: [['scale9', 3], ['steth9', 4], ['shot9', 3], ['treat9', 4]], boss: 'coneking', theme: 'vet9', next: tt('chapters/ch9.74'), noBori: 1 },
    { name: tt('chapters/ch9.74'), sub: 'FINAL STAGE', quota: 56, max: 15, spawnInt: 0.95, mons: [['mole9', 4], ['crow9', 4], ['pine9', 3], ['stump9', 3]], boss: 'moleking', theme: 'hill9', next: '', asBori: 1 },
  ],
  mons: {
    pbot9:  { name: tt('chapters/ch9.75'), spr: 'pbot9',  hp: 1750, atk: 151, def: 20, spd: 66, xp: 316, gold: [80, 104], r: 6, ai: 'charge', col: '#9fe8ff' },
    cbox9:  { name: tt('chapters/ch9.76'), spr: 'cbox9',  hp: 2450, atk: 147, def: 27, spd: 42, xp: 318, gold: [80, 104], r: 7, ai: 'hop', col: '#d9822b' },
    snowb9: { name: tt('chapters/ch9.77'), spr: 'snowb9', hp: 2350, atk: 150, def: 26, spd: 62, xp: 320, gold: [80, 104], r: 7, ai: 'charge', col: '#ffffff' },
    vinyl9: { name: tt('chapters/ch9.78'), spr: 'vinyl9', hp: 1700, atk: 147, def: 19, spd: 62, xp: 316, gold: [80, 104], r: 6, ai: 'float', col: '#f7f3ea', fly: 1 },
    dryer9: { name: tt('chapters/ch9.79'), spr: 'dryer9', hp: 1900, atk: 153, def: 21, spd: 34, xp: 330, gold: [83, 108], r: 6, ai: 'ranged', proj: 'furb', col: '#ffb3d9' },
    snip9:  { name: tt('chapters/ch9.80'), spr: 'snip9',  hp: 1900, atk: 158, def: 22, spd: 66, xp: 332, gold: [83, 108], r: 6, ai: 'charge', col: '#b9c0cc' },
    foam9:  { name: tt('chapters/ch9.81'), spr: 'foam9',  hp: 2300, atk: 152, def: 25, spd: 42, xp: 330, gold: [83, 108], r: 6, ai: 'hop', col: '#ffffff' },
    fur9:   { name: tt('chapters/ch9.82'), spr: 'fur9',   hp: 2600, atk: 154, def: 28, spd: 44, xp: 334, gold: [83, 108], r: 6, ai: 'chase', col: '#d9822b' },
    scale9: { name: tt('chapters/ch9.83'), spr: 'scale9', hp: 2950, atk: 158, def: 32, spd: 42, xp: 346, gold: [85, 110], r: 7, ai: 'hop', col: '#b9c0cc' },
    steth9: { name: tt('chapters/ch9.84'), spr: 'steth9', hp: 2100, atk: 161, def: 24, spd: 66, xp: 344, gold: [85, 110], r: 6, ai: 'charge', col: '#9fe8ff' },
    shot9:  { name: tt('chapters/ch9.85'), spr: 'shot9',  hp: 2050, atk: 163, def: 23, spd: 34, xp: 346, gold: [85, 110], r: 5, ai: 'ranged', proj: 'pill', col: '#ff7b8a' },
    treat9: { name: tt('chapters/ch9.86'), spr: 'treat9', hp: 2650, atk: 159, def: 28, spd: 44, xp: 350, gold: [85, 110], r: 6, ai: 'chase', col: '#8a5a3a' },
    mole9:  { name: tt('chapters/ch9.87'), spr: 'mole9',  hp: 2700, atk: 165, def: 30, spd: 44, xp: 358, gold: [88, 114], r: 7, ai: 'chase', col: '#8a5a3a' },
    crow9:  { name: tt('chapters/ch9.88'), spr: 'crow9',  hp: 2050, atk: 165, def: 23, spd: 66, xp: 358, gold: [88, 114], r: 6, ai: 'float', col: '#3b3f58', fly: 1 },
    pine9:  { name: tt('chapters/ch9.89'), spr: 'pine9',  hp: 2200, atk: 167, def: 24, spd: 68, xp: 360, gold: [88, 114], r: 6, ai: 'charge', col: '#8a5a3a' },
    stump9: { name: tt('chapters/ch9.90'), spr: 'stump9', hp: 3000, atk: 164, def: 33, spd: 40, xp: 364, gold: [88, 114], r: 7, ai: 'hop', col: '#8a5a3a' },
    recyking: { name: tt('chapters/ch9.91'), spr: 'recybin', scale: 3.0, crown: 1, hp: 70000, atk: 160, def: 38, spd: 30, xp: 19400, gold: [3950, 4350], r: 26, ai: 'recyking', boss: 1, col: '#6fb8ff', drops: ['o9_leash', 'b_muff9'] },
    dryking:  { name: tt('chapters/ch9.92'), spr: 'hooddryer', scale: 3.0, crown: 1, hp: 82000, atk: 167, def: 41, spd: 28, xp: 21800, gold: [4250, 4600], r: 26, ai: 'dryking', boss: 1, col: '#ffb3d9', drops: ['o9_brush', 'o9_coat'] },
    coneking: { name: tt('chapters/ch9.93'), spr: 'neckcone', scale: 3.0, crown: 1, hp: 94000, atk: 174, def: 44, spd: 32, xp: 24200, gold: [4500, 4900], r: 25, ai: 'coneking', boss: 1, col: '#9fe8ff', drops: ['o9_visor', 'o9_glove'] },
    moleking: { name: tt('chapters/ch9.94'), spr: 'moleking9', scale: 3.0, crown: 1, hp: 111000, atk: 184, def: 46, spd: 34, xp: 29000, gold: [0, 0], r: 26, ai: 'moleking', boss: 1, col: '#8a5a3a', drops: ['o9_boots', 'o9_lens', 'toy_yut9'] },
  },
  ai: {
    // 분리수거 대마왕: 「이건 어디?」 — 머리 위에 뜬 물건에 맞는 색 통 안으로 들어가면 안전(대마왕이 멈칫), 틀리면 크게 맞음 · 페트병 부채꼴 · 압축(내려찍기) · 데굴데굴 돌진 · 호출
    recyking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { roam9(e, sp, dt);
        if (e.stT <= 0) { e.cyc++; const pat = ['sort', 'roll', 'bottle', 'press', 'sort', 'call'][e.cyc % 6]; e.st = pat;
          if (pat === 'sort') { e.stT = enr ? 2.1 : 2.6; const k = Math.floor(rand(0, 3)), c = o9In(G.P.x, G.P.y), cx = clamp(c.x, 110, G.world.W - 110), cy = clamp(c.y, o9Top() + 40, G.world.H - 76), at = [[-68, 18], [0, -34], [68, 18]], ord = [0, 1, 2].sort(() => Math.random() - 0.5);
            e.bins = at.map(([dx, dy], i) => Object.assign(o9In(cx + dx, cy + dy), { k: ord[i] })); const ok = e.bins.find(z => z.k === k); e.want = k; G.fx.push({ k: 'bin9', zones: e.bins, want: k, boss: e, r: 32, goto: ok, x: cx, y: cy, t: 0, dur: e.stT }); bubble(e, [tt('chapters/ch9.95'), tt('chapters/ch9.96'), tt('chapters/ch9.97')][k], e.stT); sfx('warn'); }
          if (pat === 'bottle') { e.stT = 0.5; bubble(e, tt('chapters/ch9.98'), 1.1); }
          if (pat === 'press') { e.n = enr ? 2 : 1; o9Leap(e, 58, enr ? 0.85 : 1.05); bubble(e, tt('chapters/ch9.99'), 1.0); }
          if (pat === 'roll') { e.st = 'tele'; e.n = enr ? 3 : 2; e.stT = 0.65; aimDash(e, 280, e.r * 1.2, tt('chapters/ch9.100')); }
          if (pat === 'call') o9Call(e, 'pbot9', 'cbox9', enr ? 4 : 3, tt('chapters/ch9.101')); } return; }
      if (e.st === 'sort' && e.stT <= 0) { const Z = e.bins || [], hit = Z.find(z => o9Ell(z, 34)), good = !!hit && hit.k === e.want; G.shake = 6; for (const z of Z) G.fx.push({ k: 'ring', x: z.x, y: z.y, r: 32, col: z.k === e.want ? '#7cf07c' : '#ff3a5a', t: 0, dur: 0.45 });
        if (good) { word(G.P.x, G.P.y - 34, tt('chapters/ch9.102'), '#7cf07c', 1.7); sfx('ding'); e.st = 'roam'; e.stT = 1.2; e.stun = Math.max(e.stun, 1.6); bubble(e, tt('chapters/ch9.103'), 1.4); return; } sfx('slam'); word(G.P.x, G.P.y - 34, tt('chapters/ch9.104'), '#ff5a6e', 1.7); hurtPlayer(e.atk * 1.6, e); }
      if (e.st === 'bottle' && e.stT <= 0) { o9Fan(e, 'pet', enr ? 11 : 8, 0.18, 102); sfx('pop'); }
      if (e.st === 'press') { o9LeapMove(e, 66); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 58, 1.55, '#6fb8ff'); if (--e.n > 0) { o9Leap(e, 58, 0.75); return; } } }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 16)) * 3; if (dashStep(e, 300, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.n > 0) { e.st = 'tele'; e.stT = 0.45; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; } } return; }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 드라이어 대마왕: 강풍(밀려나면서 털 뭉치가 날아옴) · 뜨거운 바람(부채꼴 예고) · 거품 소용돌이 · 내려찍기 · 호출
    dryking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      const hot = d => { e.stT = d; e.ha = Math.atan2(G.P.y - e.y, G.P.x - e.x); G.fx.push({ k: 'hot9', x: e.x, y: e.y - 6, a: e.ha, w: 0.52, len: 180, t: 0, dur: d }); };
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { roam9(e, sp, dt);
        if (e.stT <= 0) { e.cyc++; const pat = ['wind', 'hot', 'leap', 'foam', 'wind', 'call'][e.cyc % 6]; e.st = pat; e.shT = 0;
          if (pat === 'wind') { e.stT = enr ? 3.4 : 2.8; e.wa = Math.atan2(G.P.y - e.y, G.P.x - e.x); G.fx.push({ k: 'wind9', a: e.wa, x: G.P.x, y: G.P.y, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/ch9.105'), tt('chapters/ch9.106')]), 1.5); sfx('gohome'); }
          if (pat === 'hot') { e.n = enr ? 3 : 2; hot(enr ? 0.8 : 1.0); bubble(e, tt('chapters/ch9.107'), 1.1); }
          if (pat === 'leap') { e.n = enr ? 2 : 1; o9Leap(e, 58, enr ? 0.85 : 1.05); bubble(e, tt('chapters/ch9.108'), 1.0); }
          if (pat === 'foam') { e.stT = 2.2; e.sa = rand(0, 6.28); bubble(e, tt('chapters/ch9.109'), 1.3); }
          if (pat === 'call') o9Call(e, 'dryer9', 'fur9', enr ? 4 : 3, tt('chapters/ch9.110')); } return; }
      if (e.st === 'wind') { const k = (enr ? 62 : 52) * dt; G.P.x = clamp(G.P.x + Math.cos(e.wa) * k, 24, G.world.W - 24); G.P.y = clamp(G.P.y + Math.sin(e.wa) * k, o9Top() - 10, G.world.H - 20); e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.2 : 0.27; const s = rand(-70, 70); shootAt(e, 'furb', e.wa + rand(-0.12, 0.12), 128); const p = G.projs[G.projs.length - 1]; p.x += -Math.sin(e.wa) * s; p.y += Math.cos(e.wa) * s; } }
      if (e.st === 'hot' && e.stT <= 0) { G.shake = 5; sfx('slam'); for (let i = 0; i < 16; i++) { const a = e.ha + rand(-0.5, 0.5), r = rand(30, 170); burst(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, i % 2 ? '#ff8a3c' : '#ffd84a', 2, 60); }
        const dx = G.P.x - e.x, dy = G.P.y - e.y, d = Math.hypot(dx, dy); let da = Math.atan2(dy, dx) - e.ha; da = Math.atan2(Math.sin(da), Math.cos(da)); if (d < 184 && (Math.abs(da) < 0.54 || d < 24)) hurtPlayer(e.atk * 1.5, e); if (--e.n > 0) { hot(enr ? 0.6 : 0.75); return; } }
      if (e.st === 'leap') { o9LeapMove(e, 66); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 58, 1.6, '#ffb3d9'); if (--e.n > 0) { o9Leap(e, 58, 0.75); return; } } }
      if (e.st === 'foam') { e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.1 : 0.14; e.sa += 0.46; shootAt(e, 'soap', e.sa, 78); if (enr) shootAt(e, 'soap', e.sa + Math.PI, 78); } }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 넥카라 대마왕: 넥카라 던지기(맞으면 잠깐 앞만 보임) 연속 · 벽 튕기기 · 알약 부채꼴 · 엑스레이(예고 선 여러 줄) · 호출
    coneking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { roam9(e, sp, dt);
        if (e.stT <= 0) { e.cyc++; const pat = ['cone', 'bound', 'pills', 'xray', 'cone', 'call'][e.cyc % 6]; e.st = pat; e.shT = 0;
          if (pat === 'cone') { e.left = enr ? 5 : 4; e.pend = []; e.stT = 3.6; bubble(e, choice([tt('chapters/ch9.111'), tt('chapters/ch9.112')]), 1.4); }
          if (pat === 'bound') { e.st = 'tele'; e.n = enr ? 4 : 3; e.stT = 0.65; aimDash(e, 300, e.r * 1.2, tt('chapters/ch9.113')); }
          if (pat === 'pills') { e.stT = 0.5; bubble(e, tt('chapters/ch9.114'), 1.1); }
          if (pat === 'xray') { e.stT = enr ? 0.95 : 1.15; const a = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 5 : 4; e.las = Array.from({ length: n }, (_, i) => a + i * Math.PI * 2 / n); for (const l of e.las) G.fx.push({ k: 'line', x: e.x, y: e.y - 6, a: l, len: 260, w: 26, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch9.115'), 1.2); }
          if (pat === 'call') o9Call(e, 'shot9', 'treat9', enr ? 4 : 3, tt('chapters/ch9.116')); } return; }
      if (e.st === 'cone') { e.shT -= dt; if (e.left > 0 && e.shT <= 0) { e.left--; e.shT = enr ? 0.5 : 0.62; const m = Object.assign(o9In(G.P.x + rand(-16, 16), G.P.y + rand(-10, 10)), { t: 0.85 }); e.pend.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.85 }); G.fx.push({ k: 'conefall', x: m.x, y: m.y, t: 0, dur: 0.85 }); }
        for (const m of e.pend) if (!m.done && (m.t -= dt) <= 0) { m.done = 1; sfx('slam'); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 30, col: '#9fe8ff', t: 0, dur: 0.35 }); if (Math.hypot(G.P.x - m.x, G.P.y - m.y) < 30) { hurtPlayer(e.atk * 0.9, e); if (!(G.P.cone9 > 0)) word(G.P.x, G.P.y - 34, tt('chapters/ch9.117'), '#9fe8ff', 1.6); G.P.cone9 = 5; } } if (e.left <= 0 && e.pend.every(m => m.done)) e.stT = 0; }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 14)) * 5; if (dashStep(e, 320, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.n > 0) { e.st = 'tele'; e.stT = 0.4; aimDash(e, 300, e.r * 1.2); } else { e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; } } return; }
      if (e.st === 'pills' && e.stT <= 0) { o9Fan(e, 'pill', enr ? 12 : 9, 0.17, 106); sfx('pop'); }
      if (e.st === 'xray' && e.stT <= 0) { G.shake = 6; G.flash = 0.12; sfx('slam'); const on = (e.las || []).some(l => { const ux = Math.cos(l), uy = Math.sin(l), rx = G.P.x - e.x, ry = G.P.y - e.y, al = rx * ux + ry * uy; return al > -6 && al < 266 && Math.abs(-rx * uy + ry * ux) < 17; }); if (on) hurtPlayer(e.atk * 1.45, e); }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.0 : 1.7; }
    },
    // 두더지 대왕: 땅속으로 들어가 쫓아오다 발밑에서 솟구침 · 두더지 잡기(구멍 다섯 개 중 한 곳에서 튀어나옴) · 훔친 보물 던지기 · 땅 무너뜨리기 · 부하 호출. 땅속(e.under)에선 피해가 거의 안 들어감
    moleking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      const pop = d => { e.pop = o9In(G.P.x, G.P.y); e.stT = d; G.fx.push({ k: 'circle', x: e.pop.x, y: e.pop.y, r: 46, t: 0, dur: d }); };
      const peek = () => { const L = e.holes, i = (e.hi + 1 + Math.floor(rand(0, L.length - 1))) % L.length; e.hi = i; e.stT = enr ? 0.62 : 0.8; e.x = L[i].x; e.y = L[i].y; G.fx.push({ k: 'circle', x: L[i].x, y: L[i].y, r: 42, t: 0, dur: e.stT }); };
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { e.under = 0; roam9(e, sp, dt);
        if (e.stT <= 0) { e.cyc++; const pat = ['dig', 'loot', 'holes', 'quake', 'dig', 'call'][e.cyc % 6]; e.st = pat; e.shT = 0;
          if (pat === 'dig') { e.n = enr ? 3 : 2; e.under = 1; e.ph2 = 0; e.stT = enr ? 1.0 : 1.3; bubble(e, tt('chapters/ch9.118'), 1.0); burst(e.x, e.y, '#8a5a3a', 20, 110); sfx('slam'); }
          if (pat === 'loot') { e.stT = 0.5; bubble(e, choice([tt('chapters/ch9.119'), tt('chapters/ch9.120')]), 1.1); }
          if (pat === 'holes') { const c = o9In(G.P.x, G.P.y), cx = clamp(c.x, 100, G.world.W - 100), cy = clamp(c.y, o9Top() + 50, G.world.H - 80); e.holes = [[0, 0], [-74, -34], [74, -34], [-62, 40], [62, 40]].map(([dx, dy]) => o9In(cx + dx, cy + dy)); e.hi = 0; e.n = enr ? 6 : 5; e.under = 1; G.fx.push({ k: 'holes9', holes: e.holes, x: cx, y: cy, t: 0, dur: e.n * (enr ? 0.92 : 1.12) + 0.4 }); peek(); bubble(e, tt('chapters/ch9.121'), 1.0); }
          if (pat === 'quake') { e.stT = 1.1; e.marks = []; const n = enr ? 7 : 5; for (let i = 0; i < n; i++) { const m = o9In(G.P.x + (i ? rand(-85, 85) : 0), G.P.y + (i ? rand(-60, 60) : 0)); e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 32, t: 0, dur: 1.1 }); } bubble(e, tt('chapters/ch9.122'), 1.2); }
          if (pat === 'call') o9Call(e, 'mole9', 'crow9', enr ? 4 : 3, tt('chapters/ch9.123')); } return; }
      if (e.st === 'dig') { if (!e.ph2) { moveToward(e, G.P.x, G.P.y, 118, dt); if (Math.random() < dt * 26) burst(e.x, e.y, '#8a5a3a', 1, 40); if (e.stT <= 0) { e.ph2 = 1; pop(enr ? 0.6 : 0.75); } }
        else if (e.stT <= 0) { e.x = e.pop.x; e.y = e.pop.y; e.under = 0; o9Slam(e, 46, 1.55, '#8a5a3a'); burst(e.x, e.y, '#6a4a30', 26, 150); if (--e.n > 0) { e.under = 1; e.ph2 = 0; e.stT = enr ? 0.7 : 0.9; return; } e.st = 'roam'; e.stT = enr ? 1.2 : 1.8; } return; }
      if (e.st === 'holes') { if (e.stT > 0) return; if (e.under) { e.under = 0; o9Slam(e, 42, 1.4, '#8a5a3a'); o9Fan(e, 'coin', enr ? 5 : 3, 0.34, 92); e.stT = enr ? 0.3 : 0.4; return; } if (--e.n > 0) { e.under = 1; peek(); return; } }
      if (e.st === 'loot' && e.stT <= 0) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 11 : 8, K = ['coin', 'ball9', 'chip', 'coin']; for (let i = 0; i < n; i++) shootAt(e, K[i % 4], a0 + (i - (n - 1) / 2) * 0.18, 104); sfx('coin'); }
      if (e.st === 'quake' && e.stT <= 0 && e.marks) { G.shake = 7; sfx('slam'); for (const m of e.marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 32, col: '#8a5a3a', t: 0, dur: 0.35 }); burst(m.x, m.y, '#8a5a3a', 10, 90); } if (e.marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < 32)) hurtPlayer(e.atk * 1.45, e); e.marks = null; }
      if (e.stT <= 0) { e.under = 0; e.st = 'roam'; e.stT = enr ? 1.0 : 1.7; }
    }
  },
  themes: {
    snow9: { bg: '#e6eef6', hedge: ['#dbe6f0', '#ffffff', '#a8b8ca'], tint: [90, 120, 170, 0.06], glow: 0.18, snow: 1, ground: groundSnow9, decor: decorSnow9 },
    groom9: { bg: '#fbd9e4', hedge: ['#ffe3ec', '#ffffff', '#f28cb0'], tint: [160, 90, 120, 0.03], glow: 0.14, wall: 1, ground: groundGroom9, decor: decorGroom9 },
    vet9: { bg: '#eef6f2', hedge: ['#dff4ee', '#ffffff', '#4fae9a'], tint: [60, 120, 110, 0.03], glow: 0.14, wall: 1, ground: groundVet9, decor: decorVet9 },
    hill9: { bg: '#b8a68c', hedge: ['#4a7058', '#f2f7fb', '#2f4a3c'], tint: [200, 130, 70, 0.05], glow: 0.2, winding: 1, snow: 0.35, ground: groundHill9, decor: decorHill9 },
  },
  // 9장 보스 확정 장비: 「보리의 보물」 신화 9종(렌즈·장갑 포함) — 8장보다 약 10% 셈
  items: {
    o9_leash: { slot: 'bag', name: tt('chapters/ch9.124'), rar: 4, atk: 23, mp: 172, crit: 0.09, color: '#e8a53a', icon: 'bag', tier: 10, bossOnly: 1, ch: 9, desc: tt('chapters/ch9.125') },
    b_muff9: { slot: 'bcloth', bori: 1, name: tt('chapters/ch9.126'), rar: 4, bdmg: 1.28, color: '#e8414f', pat: 'knit', icon: 'bpad', tier: 10, bossOnly: 1, ch: 9, desc: tt('chapters/ch9.127') },
    o9_brush: { slot: 'weapon', name: tt('chapters/ch9.128'), rar: 4, atk: 83, crit: 0.098, icon: 'brush9', tier: 10, bossOnly: 1, ch: 9, w: { reach: 32, arc: 165, mul: 1.12, rate: 2.25, kb: 150, style: 'swing' }, desc: tt('chapters/ch9.129') },
    o9_coat: { slot: 'armor', name: tt('chapters/ch9.130'), rar: 4, def: 48, hp: 480, color: '#3a3a46', icon: 'jacket', tier: 10, bossOnly: 1, ch: 9, desc: tt('chapters/ch9.131') },
    o9_visor: { slot: 'hat', name: tt('chapters/ch9.132'), rar: 4, def: 25, mp: 172, crit: 0.09, color: '#bfeaf8', icon: 'hat', tier: 10, bossOnly: 1, ch: 9, desc: tt('chapters/ch9.133') },
    o9_glove: { slot: 'glove', acc: 1, name: tt('chapters/ch9.134'), rar: 4, atk: 48, def: 22, aspd: 0.14, color: '#c8743a', icon: 'glove', tier: 10, bossOnly: 1, ch: 9, desc: tt('chapters/ch9.135') },
    o9_boots: { slot: 'shoes', name: tt('chapters/ch9.136'), rar: 4, def: 15, spd: 0.4, color: '#8a5a3a', icon: 'boots', tier: 10, bossOnly: 1, ch: 9, desc: tt('chapters/ch9.137') },
    o9_lens: { slot: 'lens', acc: 1, name: tt('chapters/ch9.138'), rar: 4, atk: 24, crit: 0.09, hp: 187, cd: 0.37, color: '#e8a53a', icon: 'lens', tier: 10, bossOnly: 1, ch: 9, desc: tt('chapters/ch9.139') },
    toy_yut9: { slot: 'btoy', bori: 1, name: tt('chapters/ch9.140'), rar: 4, bdmg: 1.44, icon: 'yut9', tier: 10, bossOnly: 1, ch: 9, desc: tt('chapters/ch9.141') },
  },
  book: { k: 'bori9', name: tt('chapters/ch9.142'), txt: tt('chapters/ch9.143'), mul: 1.11 },
  hair: { k: 'borihair', name: tt('chapters/ch9.144'), H: '#c8742a', h: '#f0b878', need: 'ch9', cond: tt('chapters/ch9.145') },
  ach: [
    { id: 'o9h', t: tt('chapters/ch9.146'), d: tt('chapters/ch9.147'), tier: 2, v: pd => pd.ch9 && (pd.ch9.cleared || (pd.ch9.seen || {})[CH_Z0[9] + 3]) ? 1 : 0, g: 1 },
    { id: 'o9', t: tt('chapters/ch9.148'), d: tt('chapters/ch9.149'), tier: 3, v: pd => (pd.ch9 && pd.ch9.cleared) || 0, g: 1 },
    { id: 'o9x5', t: tt('chapters/ch9.150'), d: tt('chapters/ch9.151'), tier: 4, v: pd => (pd.ch9 && pd.ch9.cleared) || 0, g: 5 },
  ],
  cut: { scenes: ['bapt', 'bgroom', 'bvet', 'bhill'], draw: drawOutCut, actors: drawOutActors },
  story: { prologue: [tt('chapters/ch9.152'), CH9_PROLOGUE], stages: { 1: [tt('chapters/ch9.153'), CH9_GROOM], 2: [tt('chapters/ch9.154'), CH9_VET], 3: [tt('chapters/ch9.155'), CH9_HILL] }, ending: [tt('chapters/ch9.156'), CH9_ENDING] },
  end: { stats: lv => tt('chapters/ch9.157', { lv }), again: tt('chapters/ch9.158') }
});
