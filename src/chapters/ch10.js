// ===================== 10장 · 에버랜드, 이번엔 셋이서 (12/24 사용자 「10장 마지막 에버랜드 시나리오」 → 「진행」) =====================
// 한 줄: 사진은 수천 장인데 셋이 같이 나온 사진이 한 장도 없다. 그 한 장을 찍으러 1장의 에버랜드로 돌아간다. (시나리오 전문: 프로젝트 문서 claude/10장_시나리오.md)
// 스테이지 4개(ZONES 37~40) = 1장과 같은 네 곳, 아침 → 낮 → 해질녘 → 밤. 사진 장수 zones 의 photo [처음, 끝] (photoN10 — HUD).
// 오빠는 프롤로그에서 「눈 감은 사람 지우기」로 지워짐 = 안 보일 뿐이라 낚싯대만 둥둥 (컷신 A.rod10 · 필드 fx rod10) → 엔딩에 돌아옴.
// 새 규칙: 「하나, 둘, 셋!」 cheese10(발자국 자리에서 멈춰 있기) · 망한 사진 fail10(1~9장 보스가 한 번씩 도와줌) · 보정 희수(내 직업 기술을 따라 함).
// 실제 에피소드가 아님 — 희수네 이야기를 받으면 대사를 고칠 것(눈 감는 사람 · 에버랜드 갔던 날). 이 파일 = 10장 전부, 맨 아래 regChapter 로 등록

import { ctx } from '../sys/dom.js';
import { choice, clamp, rand } from '../core/util.js';
import { bossSpr, drawSpr, mkCanvas, monSpr, pCirc, pEll, pRect } from '../draw/sprite.js';
import { playBgm, sfx } from '../sys/audio.js';
import { CH_Z0, regChapter } from '../core/chapter.js';
import { SKILLS, ZONES } from '../core/data.js';
import { JF_COL, jobForm, jobOf } from '../core/job.js';
import { OK, WORLD_H, WORLD_W } from '../draw/world.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { banner } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { bubble, burst, dealDamage, hurtPlayer, moveToward, word } from '../play/player.js';
import { aimDash, dashStep, shootAt } from '../play/enemies.js';
import { CUTK, cloud, drawStars, fr, mixHex, parkBase, pc, pxLine, shadow, txt } from '../draw/render.js';
import { drawFolk } from '../draw/folk.js';
import { scat, skyGrad } from '../draw/scenery.js';
import { FAIL10, album10, bigPhoto10, drawFake10At, drawRodOnly, fire10, photo10, shoe10, sock10 } from '../draw/ch10fx.js';
import { o9Call, o9Ell, o9Fan, o9In, o9Leap, o9LeapMove, o9Slam, o9Top, roam9 } from './ch9.js';
import { decorCobble, decorGrass, decorPastel, decorPlaza, groundCobble, groundGrass, groundPastel, groundPlaza } from '../draw/park.js';
import { A_, clearA, playCut } from '../story/story.js';
import { tt } from '../sys/i18n.js';

// ---------- 컷신 장면 ----------
const LN10 = '#2b1b24';
/** 회전목마 (컷신) */
function a10Horse(x, y, T, ride) {
  fr(x - 46, y - 8, 92, 8, LN10); fr(x - 45, y - 7, 90, 5, '#ff9fcf'); for (let i = 0; i < 9; i++) fr(x - 42 + i * 10, y - 6, 5, 3, i % 2 ? '#ffffff' : '#ffd84a'); fr(x - 4, y - 66, 8, 58, LN10); fr(x - 3, y - 66, 6, 58, '#ffe88a');
  for (let i = 0; i < 4; i++) { const a = T * 0.6 + i * 1.57, X = x + Math.cos(a) * 34, z = Math.sin(a); if (z > 0) continue; fr(X, y - 60, 1, 50, '#d9a520'); if (ride && !i) drawRodOnly(X, y - 24 + Math.sin(T * 3) * 4, T, ''); drawSpr(monSpr('horse'), X, y - 14 + Math.sin(T * 3 + i * 2) * 4, { scale: 0.9, flip: true }); }
  for (let i = 0; i < 20; i++) { const w = 30 + i * 1.4; fr(x - w - 1, y - 84 + i, w * 2 + 2, 1, LN10); for (let k = -w; k < w; k += 10) fr(x + k, y - 84 + i, Math.min(10, w - k), 1, Math.floor((k + 100 + w % 10) / 10) % 2 ? '#ff7ab8' : '#ffffff'); } fr(x - 58, y - 64, 116, 7, LN10); fr(x - 57, y - 63, 114, 5, '#ffd84a'); for (let i = 0; i < 14; i++) fr(x - 54 + i * 8, y - 61, 3, 2, (Math.floor(T * 4) + i) % 2 ? '#ffffff' : '#ff7ab8'); fr(x - 1, y - 94, 2, 10, LN10); fr(x + 1, y - 94, 9, 5, '#e8414f');
  for (let i = 0; i < 4; i++) { const a = T * 0.6 + i * 1.57, X = x + Math.cos(a) * 36, z = Math.sin(a); if (z <= 0) continue; fr(X, y - 57, 1, 50, '#ffd84a'); if (ride && !i) drawRodOnly(X, y - 20 + Math.sin(T * 3) * 4, T, 'yes'); drawSpr(monSpr('horse'), X, y - 10 + Math.sin(T * 3 + i * 2) * 4, { flip: true }); }
}
/** 문 뒤로 보이는 관람차 (바큇살 8개 + 칸이 늘 똑바로 매달림) */
function a10Wheel(x, y, r, T) {
  const L = '#c87aa8', C = ['#ff7ab8', '#ffd84a', '#7ec8ff', '#a8e08a', '#b48af0', '#ff9a5a', '#7ce0d0', '#ff8fa8'], a0 = T * 0.12; for (let i = 0; i < 220; i++) { const a = i / 220 * 6.2832; fr(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2, L); }
  for (let i = 0; i < 8; i++) { const a = a0 + i * 0.7854; pxLine(x + 1, y + 1, x + 1 + Math.cos(a) * r, y + 1 + Math.sin(a) * r, '#e0a8c8'); }
  for (const d of [-1, 1]) pxLine(x, y, x + d * 14, y + r + 4, L, 2); pc(x + 1, y + 1, 4, LN10); pc(x + 1, y + 1, 3, '#ffd84a');
  for (let i = 0; i < 8; i++) { const a = a0 + i * 0.7854, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r); fr(X - 4, Y, 10, 9, LN10); fr(X - 3, Y + 1, 8, 7, C[i]); fr(X - 2, Y + 2, 6, 3, '#eaf8ff'); fr(X - 3, Y + 7, 8, 1, 'rgba(0,0,0,0.18)'); }
}
function a10House(x, y, w, h, wall, roof) {
  fr(x - 1, y - h - 1, w + 2, h + 1, LN10); fr(x, y - h, w, h, wall); for (let k = 0; k < 15; k++) { const z = Math.round((w / 2 + 3) * (k + 1) / 15); fr(x + w / 2 - z - 1, y - h - 16 + k, z * 2 + 2, 1, LN10); fr(x + w / 2 - z, y - h - 16 + k, z * 2, 1, roof); } for (let r = 0; r * 20 + 26 < h; r++) for (let q = 0; q * 15 + 14 < w; q++) { fr(x + 5 + q * 15, y - h + 7 + r * 20, 9, 11, LN10); fr(x + 6 + q * 15, y - h + 8 + r * 20, 7, 9, '#ffe08a'); fr(x + 9 + q * 15, y - h + 8 + r * 20, 1, 9, LN10); } fr(x + w / 2 - 6, y - 17, 12, 17, LN10); fr(x + w / 2 - 5, y - 16, 10, 16, mixHex(roof, '#2b1b24', 0.3)); fr(x + 2, y - 21, w - 4, 4, LN10); for (let k = 0; k < w - 6; k += 4) fr(x + 3 + k, y - 20, 4, 3, (k / 4) % 2 ? '#ffffff' : roof);
}
function a10Acacia(x, y, k, c) { fr(x - 2 * k, y - 34 * k, 4 * k, 34 * k, c); pxLine(x, y - 26 * k, x - 14 * k, y - 38 * k, c, 2); pxLine(x, y - 24 * k, x + 15 * k, y - 37 * k, c, 2); for (const [dx, dy, w] of [[-15, -40, 15], [14, -39, 16], [0, -46, 19]]) for (let i = -4; i <= 3; i++) { const q = Math.sqrt(Math.max(0, 1 - (i / 4.6) ** 2)) * w * k; fr(x + dx * k - q, y + dy * k + i * k, q * 2, Math.ceil(k), c); } }
export function drawLand10(SW, SH, mid, gy, T, mode) {
  const K = CUTK, A = A_();
  if (mode === 'a10gate') { // 정문, 문 여는 시간: 아침 해 · 매표소
    parkBase(SW, SH, mid, gy, 0, T, false); const gx = Math.round(mid + 44 * K), LG = LN10; a10Wheel(gx, gy - 88, 30, T);
    // 문 안쪽: 멀리 이어진 길과 나무, 먼저 들어간 가족 (문보다 먼저 그려서 기둥 뒤로)
    fr(gx - 21, gy - 9, 42, 9, '#5aa84a'); for (let i = 0; i < 9; i++) fr(gx - 7 - i, gy - 9 + i, 14 + i * 2, 1, '#f2e2c0'); for (const d of [-1, 1]) { fr(gx + d * 15 - 1, gy - 17, 3, 9, '#8a5a3a'); pc(gx + d * 15, gy - 21, 7, LG); pc(gx + d * 15, gy - 21, 6, d < 0 ? '#7ccf6a' : '#f2a8c8'); }
    ctx.save(); ctx.beginPath(); ctx.rect(gx - 20, gy - 50, 40, 56); ctx.clip(); if (!A.mons) { drawFolk('momF', gx - 5, gy - 1, { v: 'b', bob: T }); drawFolk('girl', gx + 7, gy, { v: 'b', bob: T + 1.4 }); } ctx.restore();
    for (const d of [-1, 1]) { const X = gx + d * 29; fr(X - 9, gy - 58, 18, 60, LG); fr(X - 8, gy - 57, 16, 58, '#fff2dc'); for (let i = 0; i < 7; i++) fr(X - 8, gy - 52 + i * 8, 16, 1, '#ecd8bc'); for (let i = 0; i < 16; i++) { const z = Math.round(10 * (i + 1) / 16); fr(X - z - 1, gy - 74 + i, z * 2 + 2, 1, LG); fr(X - z, gy - 74 + i, z * 2, 1, d < 0 ? '#ff7ab8' : '#6fb8ff'); } fr(X, gy - 82, 1, 9, LG); fr(X + 1, gy - 82, 7, 4, '#ffd84a'); fr(X - 4, gy - 44, 8, 11, LG); fr(X - 3, gy - 43, 6, 9, '#8fd0f4'); fr(X - 3, gy - 39, 6, 1, LG); fr(X, gy - 43, 1, 9, LG); }
    fr(gx - 40, gy - 66, 80, 17, LG); fr(gx - 39, gy - 65, 78, 15, '#b45cff'); fr(gx - 39, gy - 65, 78, 2, '#d49aff'); for (let i = 0; i < 10; i++) for (const y of [gy - 67, gy - 50]) fr(gx - 38 + i * 8, y, 3, 2, (Math.floor(T * 3) + i) % 2 ? '#ffd84a' : '#ffffff'); txt(tt('chapters/ch10.204'), gx, gy - 54, 10, '#ffffff', '#5a2a9a');
    // 매표소: 창문 → 직원(창문 안에 어깨까지) → 카운터 → 차양
    const x = Math.round(mid - 80 * K); fr(x - 21, gy - 45, 42, 46, LG); fr(x - 20, gy - 44, 40, 44, '#fff2dc'); fr(x - 15, gy - 36, 30, 20, LG); fr(x - 14, gy - 35, 28, 18, '#6a8fb4'); fr(x - 14, gy - 35, 28, 3, '#54779a'); fr(x - 13, gy - 31, 7, 5, '#fff6e0'); fr(x - 12, gy - 30, 5, 1, '#e8606e'); fr(x - 12, gy - 28, 4, 1, '#8a919e');
    drawFolk('clerk', x + 2, gy - 9, { cut: 0.36, bob: T }); fr(x - 24, gy - 17, 48, 4, LG); fr(x - 23, gy - 16, 46, 2, '#ffffff'); fr(x + 9, gy - 20, 6, 3, LG); fr(x + 10, gy - 20, 4, 2, '#ffd84a'); fr(x - 28, gy - 53, 56, 10, LG); for (let i = 0; i < 9; i++) { fr(x - 27 + i * 6, gy - 52, 6, 7, i % 2 ? '#ffffff' : '#ff7ab8'); fr(x - 26 + i * 6, gy - 45, 4, 1, i % 2 ? '#ffffff' : '#ff7ab8'); } fr(x - 13, gy - 11, 26, 7, '#ff9fcf'); fr(x - 9, gy - 9, 18, 2, '#ffffff');
  } else if (mode === 'a10magic') { // 매직랜드, 낮: 회전목마
    skyGrad(SW, 0, gy, ['#7ec8f7', '#b8e4ff', '#ffe6f2']); for (let i = 0; i < 4; i++) cloud(((i * 83 + T * 4) % (SW + 60)) - 30, 18 + (i % 2) * 18, '#ffffff'); const L = [['#e6d6f6', '#b45cff'], ['#ffe0ec', '#ff7ab8'], ['#e0f0ff', '#6fb8ff']]; for (const [k, i, h] of [[-104, 0, 70], [-70, 1, 54], [104, 2, 66], [74, 1, 48]]) { const x = Math.round(mid + k * K), c = L[i]; fr(x - 9, gy - h, 18, h, LN10); fr(x - 8, gy - h, 16, h, c[0]); for (let q = 0; q < 18; q++) { const z = Math.round(11 * (q + 1) / 18); fr(x - z - 1, gy - h - 18 + q, z * 2 + 2, 1, LN10); fr(x - z, gy - h - 18 + q, z * 2, 1, c[1]); } fr(x - 3, gy - h + 9, 6, 9, LN10); fr(x - 2, gy - h + 10, 4, 7, '#fff6c0'); fr(x - 1, gy - h - 25, 1, 8, LN10); fr(x, gy - h - 25, 6, 4, c[1]); }
    for (let x = -4; x < SW + 8; x += 8) pc(x, gy - 1, 5, '#79c78a'); for (let y = gy, r = 0; y < SH; y += 10, r++) for (let x = 0, q = r; x < SW; x += 12, q++) fr(x, y, 12, 10, q % 2 ? '#f9dceb' : '#ebe0f8'); a10Horse(Math.round(mid + 40 * K), gy + 2, T, A.ride10);
  } else if (mode === 'a10safari') { // 사파리, 해질녘
    skyGrad(SW, 0, gy, ['#5a4a8a', '#a85a8a', '#f08a5a', '#ffc46a', '#ffe08a']); const sx = Math.round(mid + 52 * K); pc(sx, gy - 24, 23, '#ffb85a'); pc(sx, gy - 24, 20, '#ffe08a'); for (let i = 0; i < 4; i++) cloud(((i * 91 + T * 2) % (SW + 60)) - 30, 30 + (i % 3) * 13, '#e88a7a');
    for (let x = -10; x < SW + 20; x += 16) pc(x, gy + 1, 11 + Math.round(scat(x) * 5), '#6a3a5a'); a10Acacia(Math.round(mid - 82 * K), gy, 1, '#3a2444'); a10Acacia(Math.round(mid + 100 * K), gy, 0.8, '#4a2c4e'); for (const [k, z] of [[-34, 0.9], [-16, 0.65]]) { const x = Math.round(mid + k * K), c = '#3a2444'; for (const d of [-7, -4, 4, 7]) fr(x + d * z, gy - 17 * z, 2, 17 * z, c); fr(x - 8 * z, gy - 25 * z, 17 * z, 10 * z, c); pxLine(x + 7 * z, gy - 22 * z, x + 13 * z, gy - 47 * z, c, 3); fr(x + 11 * z, gy - 51 * z, 9 * z, 5 * z, c); fr(x + 12 * z, gy - 54 * z, 1, 4, c); }
    fr(0, gy, SW, SH - gy, '#c88a5a'); for (let i = 0; i < 90; i++) { const x = scat(i) * SW, y = gy + 3 + scat(i, 1) * (SH - gy - 6); fr(x, y - 3, 1, 4, '#9a6a3a'); fr(x + 2, y - 2, 1, 3, '#e8b070'); }
  } else if (mode === 'a10euro') { // 유러피언 어드벤처, 밤
    skyGrad(SW, 0, gy, ['#120e30', '#241a4e', '#4a2c6a', '#7a4a80']); for (let i = 0; i < 46; i++) if ((Math.floor(T * 2 + i) % 5)) fr(scat(i) * SW, scat(i, 1) * gy * 0.7, 1, 1, i % 4 ? '#ffffff' : '#ffd1e6'); if (A.fw) fire10(0, 4, SW, gy * 0.72, T);
    const H = [['#ffe3c8', '#c0543c'], ['#d8ecff', '#4a6aa8'], ['#ffd6e6', '#8a4a6a'], ['#e8f6d8', '#6a8a3a'], ['#fff2c0', '#a8603a']]; for (let i = -1, x = -14; x < SW; i++) { const w = 34 + (i + 5) % 3 * 7; a10House(x, gy, w, 44 + ((i + 5) * 17) % 26, H[(i + 5) % 5][0], H[(i + 5) % 5][1]); x += w + 3; }
    fr(0, gy, SW, SH - gy, '#6e6878'); for (let y = gy + 1, r = 0; y < SH; y += 7, r++) for (let x = (r % 2) * -5; x < SW; x += 10) { fr(x + 1, y + 1, 8, 5, scat(x, y) < 0.5 ? '#958ea0' : '#8c8598'); fr(x + 2, y + 1, 5, 1, '#a8a2b4'); } for (let x = 0; x <= SW; x += 9) { const y = gy - 84 + Math.sin(x / 36 * 3.14) ** 2 * 9; fr(x, y, 9, 1, '#3a2c50'); pc(x + 4, y + 3, 2, (Math.floor(T * 2) + x / 9) % 3 ? '#ffe08a' : '#ffffff'); }
    if (A.mirror) { const x = Math.round(mid + A.mirror.x * K); if (!A.mirror.broken) { fr(x - 24, gy - 71, 48, 9, LN10); fr(x - 23, gy - 70, 46, 7, '#b48af0'); for (let i = 0; i < 6; i++) fr(x - 23 + i * 8, gy - 63, 7, 3, i % 2 ? '#ffffff' : '#b48af0'); for (const d of [-1, 1]) pxLine(x + d * 9, gy - 10, x + d * 14, gy + 3, LN10, 3); pEll(ctx, x, gy - 30, 19, 28, LN10); pEll(ctx, x, gy - 30, 18, 27, '#ffc94a'); pEll(ctx, x, gy - 30, 15, 24, LN10); pEll(ctx, x, gy - 30, 14, 23, '#bfe0f8'); ctx.save(); ctx.beginPath(); ctx.ellipse(x, gy - 30, 13, 22, 0, 0, 6.2832); ctx.clip(); fr(x - 14, gy - 22, 28, 20, '#a8a0c0'); pxLine(x - 10, gy - 26, x - 2, gy - 48, '#ffffff', 2); pxLine(x - 5, gy - 24, x + 2, gy - 44, '#ffffff', 1); ctx.restore(); } if (A.mirror.broken) { for (let i = 0; i < 9; i++) { const q = scat(i) * 40 - 20; fr(x + q, gy + 2 + (i % 3) * 3, 5, 3, LN10); fr(x + q + 1, gy + 2 + (i % 3) * 3, 3, 2, '#dcefff'); } } }
  } else if (mode === 'a10album') album10(SW, SH, mid, gy, T, A.alb ? Math.max(0, (T - A.alb) / 0.62) : 0);
  else drawStars(SW, SH, T);
}
function drawLand10Actors(A, mid, gy, T) {
  const K = CUTK;
  if (A.pics10) for (let i = 0; i < A.pics10; i++) { const x = Math.round(mid + (-30 + scat(i, 3) * 112) * K), y = gy + 11 + Math.round(scat(i, 4) * 18); fr(x - 6, y - 5, 12, 11, LN10); fr(x - 5, y - 4, 10, 9, '#fffdf6'); fr(x - 4, y - 3, 8, 5, ['#a8dcf4', '#ffd1e6', '#ffe08a', '#b8e8a0', '#d8c8ff'][i % 5]); }
  if (A.rod10) { const x = mid + A.rod10.x * K; if (!A.rod10.up) shadow(x, gy, 9); drawRodOnly(x, gy + (A.rod10.y || 0), T, A.rod10.g || ''); }
  if (A.elder10) { const x = Math.round(mid + A.elder10.x * K); shadow(x, gy, 12); drawFolk('granny', x, gy, { flip: A.elder10.x > 0 }); }
  if (A.kind10) { const x = Math.round(mid + A.kind10.x * K); shadow(x, gy, 12); drawFolk('tourM', x, gy, { v: A.kind10.run ? 's' : 'f', flip: A.kind10.run ? false : A.kind10.x > 0, walk: A.kind10.run ? T * 2.4 : undefined }); }
  if (A.fly10) for (let i = 0; i < 9; i++) { const q = (T * 0.5 + i / 9) % 1, x = mid + (-20 + (i - 4) * 24) * K, y = gy - 8 - q * 90; ctx.save(); ctx.globalAlpha = Math.sin(q * 3.14); ctx.translate(x, y); ctx.rotate(Math.sin(T * 3 + i) * 0.5); ctx.fillStyle = LN10; ctx.fillRect(-9, -10, 18, 20); ctx.fillStyle = '#fffdf6'; ctx.fillRect(-8, -9, 16, 18); ctx.fillStyle = ['#a8dcf4', '#ffd1e6', '#ffe08a'][i % 3]; ctx.fillRect(-6, -7, 12, 11); const s = bossSpr(FAIL10[i]), z = 11 / Math.max(s.W, s.H); ctx.drawImage(s.n, -s.W * z / 2, 4 - s.H * z, s.W * z, s.H * z); ctx.restore(); ctx.globalAlpha = 1; }
  if (A.satan10 && A.bori) { const x = Math.round(mid + A.bori.x * K), y = gy + (A.bori.y || 2) - 10; for (let k = 0; k < 3; k++) { const p = (T * 2.2 + k / 3) % 1, r = 9 + p * 26; ctx.globalAlpha = 1 - p; for (let i = -4; i <= 4; i++) fr(x + A.satan10 * Math.cos(i * 0.2) * r, y + Math.sin(i * 0.2) * r, 2, 2, k % 2 ? '#ff3a5a' : '#ff8a3c'); } ctx.globalAlpha = 1; }
  if (A.stick10 && A.rod10) { // 낚싯대 끝에 매단 폰
    const x = Math.round(mid + A.rod10.x * K), tx = Math.round(mid + 2), ty = gy - 58 - (A.stick10.up || 0); pxLine(x - 3, gy - 9, tx, ty, LN10, 3); pxLine(x - 3, gy - 9, tx, ty, '#6a5a4a', 1); fr(x - 5, gy - 13, 5, 9, '#c98a3a'); fr(x - 1, gy - 15, 4, 4, '#9aa0aa'); pxLine(tx, ty, tx, ty + 7, '#e8e8f0'); fr(tx - 5, ty + 7, 10, 15, LN10); fr(tx - 4, ty + 8, 8, 13, '#ff9fcf'); fr(tx - 3, ty + 9, 3, 3, LN10); fr(tx - 2, ty + 10, 1, 1, '#ffffff'); }
  if (A.crack10) { const C = A.crack10, x = Math.round(mid + C.x * K), y = Math.round(gy - C.y - (C.bob ? Math.abs(Math.sin(T * 3 + C.x)) * 3 : 0)); for (const [a, b, c, d] of [[9, -15, 5, -9], [5, -9, 9, -4], [9, -4, 7, 1], [5, -9, 0, -11], [9, -4, 13, -6]]) { pxLine(x + a + 1, y + b, x + c + 1, y + d, '#ffffff', 1); pxLine(x + a, y + b, x + c, y + d, '#3a4a7a', 1); } }
  if (A.fake10) { const p = Math.min(1, (T - A.fake10.t0) * 2.2), x = mid + (A.fake10.x + (1 - p) * 34) * K; shadow(x, gy, 12); drawFake10At(x, gy, T, A.fake10.dir || 'down', p); }
  if (A.sock10) sock10(Math.round(mid + A.sock10.x * K), gy + 6);
  if (A.potato10) { const t = T - A.potato10.t0, B = A.bori, q = Math.min(1, t / 0.45), bx = mid + B.x * K + 9, x = t < 1 ? mid - 30 * K : bx, y = t < 1 ? gy + 9 - (1 - q * q) * 80 - (t > 0.45 ? Math.abs(Math.sin((t - 0.45) * 9)) * 5 * (1 - t) : 0) : gy + (B.y || 0) - 5; pEll(ctx, x, y, 7, 4, LN10); pEll(ctx, x, y, 6, 3, '#9a4a5c'); pEll(ctx, x + 3, y, 3, 2, '#ffd23e'); fr(x + 2, y - 1, 2, 1, '#fff0a0'); fr(x - 4, y - 2, 3, 1, '#c07080'); if (t < 2.2) for (let i = 0; i < 2; i++) { const z = (T * 0.8 + i * 0.5) % 1; ctx.globalAlpha = (1 - z) * 0.7; fr(x - 2 + i * 4 + Math.sin(T * 5 + i) * 2, y - 8 - z * 12, 2, 3, '#ffffff'); ctx.globalAlpha = 1; } }
  if (A.stand10) { const x = Math.round(mid + A.stand10.x * K), y = gy + 8; shadow(x, y, 9); for (const d of [-1, 1]) pxLine(x, y - 7, x + d * 5, y, LN10, 2); fr(x - 5, y - 21, 10, 15, LN10); fr(x - 4, y - 20, 8, 13, '#ff9fcf'); fr(x - 3, y - 19, 3, 3, LN10); fr(x - 2, y - 18, 1, 1, '#ffffff'); if (Math.floor(T * 3) % 2) fr(x + 2, y - 19, 1, 2, '#e8414f'); }
  if (A.shoe10) { const t = T - A.shoe10.t0, q = Math.min(1, t / 0.4); const x = mid + A.shoe10.x * K, y = gy + 4 - (1 - q * q) * 80 - (t > 0.4 ? Math.abs(Math.sin((t - 0.4) * 9)) * 6 * Math.max(0, 1 - (t - 0.4)) : 0); shadow(x, gy + 8, 9); shoe10(x, y, 0.62); }
  if (A.frame100) { const x = Math.round(mid + A.frame100 * K), y = gy + 2; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.08); ctx.fillStyle = LN10; ctx.fillRect(-16, -26, 32, 29); ctx.fillStyle = '#fffdf6'; ctx.fillRect(-15, -25, 30, 27); photo10('p100', -13, -23, 26, 18, T); ctx.restore(); }
  if (A.pho10) bigPhoto10(A.pho10.k, mid, gy, T, T - A.pho10.t0, !!A.pho10.w, !!A.pho10.live);
  if (A.snap10 && T - A.snap10 < 0.45) { ctx.fillStyle = `rgba(255,255,255,${1 - (T - A.snap10) / 0.45})`; ctx.fillRect(-10, -10, 2000, 2000); }
}
/** 사진을 크게 띄움 / 치움 (live = 찍기 전 폰 화면) */
const pho = (k, w, live) => { const A = A_(); A.pho10 = k ? { k, w, live, t0: G.time } : null; if (k) sfx('open'); };
const snap = () => { A_().snap10 = G.time; sfx('ding'); };

// ---------- 이야기 ----------
const CH10_PROLOGUE = [
  { scene: 'hliving', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -20, pose: 'idle', dir: 'down' }, hus: { x: 20 }, bori: { x: -50, pose: 'sit', face: 1, y: 4 }, pics10: 16, sock10: { x: -90 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch10.1') },
      { who: 'hee', text: tt('chapters/ch10.2') },
      { who: 'hus', text: tt('chapters/ch10.3') },
      { who: 'hee', text: tt('chapters/ch10.4') },
      { who: 'hus', text: tt('chapters/ch10.5'), do() { A_().hee.pose = 'phone'; } },
      { who: 'phone10', text: tt('chapters/ch10.6') },
      { who: 'hee', text: tt('chapters/ch10.7'), do() { pho('sock'); } },
      { who: 'sys', text: tt('chapters/ch10.8'), do() { pho(null); snap(); A_().sock10 = null; sfx('pop'); } },
      { who: 'hus', text: tt('chapters/ch10.9') },
      { who: 'phone10', text: tt('chapters/ch10.10') },
      { who: 'sys', text: tt('chapters/ch10.11'), do() { const A = A_(); snap(); A.potato10 = { t0: G.time }; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch10.12'), do() { const A = A_(); A.hee.pose = 'idle'; A.hee.fist = true; } }] },
  { dur: 0.4 },
  { scene: 'a10gate', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -39, pose: 'idle', dir: 'left' }, hus: { x: -11 }, bori: { x: -24, pose: 'sit', face: 1, y: 8 } }); },
    delay: 0.7, lines: [
      { who: 'clerk10', text: tt('chapters/ch10.13') },
      { who: 'hee', text: tt('chapters/ch10.14') },
      { who: 'sys', text: tt('chapters/ch10.15'), do() { const A = A_(); A.hee.dir = 'down'; A.hee.pose = 'phone'; snap(); } },
      { who: 'hee', text: tt('chapters/ch10.16'), do() { pho('closed'); } },
      { who: 'hus', text: tt('chapters/ch10.17') },
      { who: 'phone10', text: tt('chapters/ch10.18') },
      { who: 'hee', text: tt('chapters/ch10.19') },
      { who: 'sys', text: tt('chapters/ch10.20'), do() { pho(null); snap(); const A = A_(); A.hus = null; A.rod10 = { x: -11, g: 'q' }; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch10.21'), do() { const A = A_(); A.hee.pose = 'idle'; A.hee.alert = true; sfx('warn'); } },
      { who: 'phone10', text: tt('chapters/ch10.22'), do() { A_().hee.alert = false; } },
      { who: 'sys', text: tt('chapters/ch10.23'), do() { const A = A_(); A.hee.pose = 'phone'; A.rod10.g = 'yes'; pho('peek', 0, 1); } },
      { who: 'hee', text: tt('chapters/ch10.24') },
      { who: 'sys', text: tt('chapters/ch10.25'), do() { A_().rod10.g = ''; snap(); pho('crowd', 1); } },
      { who: 'phone10', text: tt('chapters/ch10.26'), do() { const t = G.time, A = A_(); pho(null); snap(); G.shake = 6; A.hee.pose = 'idle'; A.mons = [{ type: 'selfstick', x: 62, y: 8, t0: t, sc: 1.7 }, { type: 'stk10', x: 24, y: 18, t0: t + 0.25 }, { type: 'cnt10', x: 92, y: 20, t0: t + 0.5 }]; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch10.27'), do() { const A = A_(); A.hee.dir = 'right'; A.hee.fist = true; A.rod10.g = 'nod'; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH10_MAGIC = [
  { scene: 'a10magic', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'phone', dir: 'right' }, bori: { x: -14, pose: 'sit', face: 1, y: 6 }, rod10: { x: -78 } }); },
    delay: 0.7, lines: [
      { who: 'sys', text: tt('chapters/ch10.28') },
      { who: 'phone10', text: tt('chapters/ch10.29') },
      { who: 'hee', text: tt('chapters/ch10.30'), do() { A_().rod10 = null; A_().ride10 = 1; } },
      { who: 'sys', text: tt('chapters/ch10.31'), do() { pho('horse', 0, 1); } },
      { who: 'hee', text: tt('chapters/ch10.32') },
      { who: 'hee', text: tt('chapters/ch10.33'), do() { const A = A_(); pho(null); A.ride10 = 0; A.rod10 = { x: -78, g: 'no' }; A.elder10 = { x: 22 }; A.hee.pose = 'idle'; } },
      { who: 'elder10', text: tt('chapters/ch10.34'), do() { A_().rod10.g = ''; } },
      { who: 'hee', text: tt('chapters/ch10.35'), do() { A_().rod10.g = 'nod'; } },
      { who: 'elder10', text: tt('chapters/ch10.36') },
      { who: 'sys', text: tt('chapters/ch10.37'), do() { A_().rod10.g = ''; snap(); pho('thumb', 1); } },
      { who: 'elder10', text: tt('chapters/ch10.38') },
      { who: 'phone10', text: tt('chapters/ch10.39') },
      { who: 'hee', text: tt('chapters/ch10.40'), do() { pho(null); A_().hee.alert = true; } },
      { who: 'sys', text: tt('chapters/ch10.41'), do() { pho(null); snap(); const t = G.time, A = A_(); A.hee.alert = false; A.elder10 = null; G.shake = 7; A.mons = [{ type: 'thumb10', x: 78, y: 4, t0: t, sc: 1.6 }, { type: 'cut10', x: 22, y: 18, t0: t + 0.3 }, { type: 'erase10', x: 46, y: 24, t0: t + 0.5 }]; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch10.42'), do() { const A = A_(); A.hee.fist = true; A.rod10.g = 'sh'; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH10_SAFARI = [
  { scene: 'a10safari', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -40, pose: 'phone', dir: 'right' }, bori: { x: 8, pose: 'sit', face: 1, y: 4 }, rod10: { x: 28 } }); },
    delay: 0.7, lines: [
      { who: 'sys', text: tt('chapters/ch10.43') },
      { who: 'hee', text: tt('chapters/ch10.44') },
      { who: 'sys', text: tt('chapters/ch10.45'), do() { const A = A_(); A.hee.pose = 'idle'; A.bori.pant = true; A.bori.x = 16; A.stand10 = { x: -62 }; } },
      { who: 'hee', text: tt('chapters/ch10.46') },
      { who: 'hee', text: tt('chapters/ch10.47'), do() { A_().hee.dir = 'down'; } },
      { who: 'sys', text: tt('chapters/ch10.48'), do() { const A = A_(); A.rod10 = { x: -62, g: 'pat' }; A.stand10 = { x: -92 }; } },
      { who: 'hee', text: tt('chapters/ch10.49'), do() { const A = A_(); A.rod10 = { x: -58, g: 'nod' }; A.bori.x = -26; A.bori.y = 8; } },
      { who: 'sys', text: tt('chapters/ch10.50'), do() { A_().rod10.g = ''; snap(); pho('backlit', 1); } },
      { who: 'phone10', text: tt('chapters/ch10.51'), do() { pho(null); snap(); const t = G.time, A = A_(); A.stand10 = null; G.shake = 8; A.mons = [{ type: 'backlit', x: 70, y: 4, t0: t, sc: 1.7 }, { type: 'redeye10', x: 28, y: 20, t0: t + 0.4 }, { type: 'shake10', x: 102, y: 22, t0: t + 0.6 }]; sfx('boss'); } },
      { who: 'mon', text: tt('chapters/ch10.52') },
      { who: 'hee', text: tt('chapters/ch10.53'), do() { const A = A_(); A.hee.dir = 'right'; A.hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH10_EURO = [
  { scene: 'a10euro', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { mirror: { x: 56 }, hee: { x: -30, pose: 'phone', dir: 'right' }, bori: { x: -6, pose: 'sit', face: 1, y: 6 }, rod10: { x: -78 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch10.54') },
      { who: 'hee', text: tt('chapters/ch10.55') },
      { who: 'sys', text: tt('chapters/ch10.56'), do() { A_().rod10.g = 'yes'; pho('mirror', 0, 1); } },
      { who: 'hee', text: tt('chapters/ch10.57') },
      { who: 'phone10', text: tt('chapters/ch10.58'), do() { pho('mirror0', 0, 1); } },
      { who: 'hee', text: tt('chapters/ch10.59') },
      { who: 'mirr', text: tt('chapters/ch10.60'), do() { const A = A_(); pho(null); snap(); A.hee.pose = 'idle'; A.mirror = null; G.shake = 8; A.rod10.g = 'no'; A.mons = [{ type: 'mirror10', x: 56, y: 5, t0: G.time, sc: 2.3 }]; sfx('boss'); } },
      { who: 'mirr', text: tt('chapters/ch10.61') },
      { who: 'hee', text: tt('chapters/ch10.62'), do() { A_().rod10.g = ''; } },
      { who: 'hee', text: tt('chapters/ch10.63') },
      { who: 'sys', text: tt('chapters/ch10.64'), do() { snap(); A_().fly10 = true; sfx('open'); } },
      { who: 'hee', text: tt('chapters/ch10.65'), do() { const A = A_(); A.hee.fist = true; A.rod10.g = 'yes'; sfx('smash'); } }] },
  { dur: 0.5 }
];
/** 마지막 보스 체력이 절반 되면 (처음 한 번): 보정 희수가 왜 나오는지 — 12/24 사용자 「2페이즈처럼 다시 대사 넣어주고 왜 나왔는지 확실하게」 */
const CH10_FAKE = [
  { scene: 'a10euro', bgm: 'dark',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'idle', dir: 'right' }, bori: { x: -10, pose: 'sit', face: 1, y: 6 }, rod10: { x: -78 }, mons: [{ type: 'mirror10', x: 56, y: 5, t0: G.time - 1, sc: 2.3 }], crack10: { x: 56, y: 23, bob: 1 } }); snap(); },
    update(A) { if (A.sway10 && A.rod10) A.rod10.x = -30 + Math.sin((G.time - A.sway10) * 2.6 - 1.2) * 34; },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch10.222') },
      { who: 'mirr', text: tt('chapters/ch10.223') },
      { who: 'mirr', text: tt('chapters/ch10.224') },
      { who: 'sys', text: tt('chapters/ch10.225'), do() { pho('mirrorF', 0, 1); } },
      { who: 'phone10', text: tt('chapters/ch10.226'), do() { const A = A_(); pho(null); snap(); A.mons = []; A.crack10 = { x: 74, y: 32 }; A.mirror = { x: 74 }; A.fake10 = { x: 30, t0: G.time }; G.shake = 8; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch10.227'), do() { const A = A_(); A.hee.alert = true; sfx('warn'); } },
      { who: 'fakeh', text: tt('chapters/ch10.228'), do() { A_().hee.alert = false; } },
      { who: 'fakeh', text: tt('chapters/ch10.229') },
      { who: 'sys', text: tt('chapters/ch10.230'), do() { const A = A_(); A.sway10 = G.time; A.rod10.g = 'q'; } },
      { who: 'fakeh', text: tt('chapters/ch10.197'), do() { const A = A_(); A.sway10 = 0; A.rod10 = { x: -78, g: '' }; A.fake10.dir = 'left'; } },
      { who: 'bori', text: tt('chapters/ch10.198'), do() { const A = A_(); A.satan10 = 1; A.bori.x = 4; A.bori.jump = true; G.shake = 7; sfx('bark'); } },
      { who: 'hee', text: tt('chapters/ch10.199'), do() { const A = A_(); A.satan10 = 0; A.bori.jump = false; A.rod10.g = 'nod'; } },
      { who: 'hee', text: tt('chapters/ch10.231'), do() { const A = A_(); A.hee.fist = true; A.rod10.g = 'yes'; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH10_ENDING = [
  { scene: 'a10euro', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -20, pose: 'idle', dir: 'right' }, bori: { x: 2, pose: 'sit', face: 1, y: 6 }, rod10: { x: 34, g: 'q' }, mirror: { x: 78, broken: true } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch10.66') },
      { who: 'phone10', text: tt('chapters/ch10.67'), do() { A_().rod10.g = ''; } },
      { who: 'sys', text: tt('chapters/ch10.68'), do() { A_().fw = true; sfx('slam'); } },
      { who: 'kind10', text: tt('chapters/ch10.69'), do() { A_().kind10 = { x: -64 }; } },
      { who: 'bori', text: tt('chapters/ch10.70'), do() { const A = A_(); A.satan10 = -1; A.bori.x = -38; A.bori.face = -1; A.bori.jump = true; G.shake = 7; sfx('bark'); } },
      { who: 'sys', text: tt('chapters/ch10.71'), do() { const A = A_(); A.satan10 = 0; A.bori.jump = false; A.kind10 = null; snap(); pho('sky99', 1); } },
      { who: 'phone10', text: tt('chapters/ch10.72'), do() { const A = A_(); pho(null); snap(); A.shoe10 = { x: -62, t0: G.time }; A.bori.x = 2; A.bori.face = 1; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch10.73'), do() { A_().hee.dir = 'down'; } },
      { who: 'sys', text: tt('chapters/ch10.74'), do() { const A = A_(); A.rod10 = { x: 22, g: 'yes' }; A.hee.dir = 'right'; sfx('select'); } },
      { who: 'hee', text: tt('chapters/ch10.75') },
      { who: 'sys', text: tt('chapters/ch10.76'), do() { const A = A_(); A.rod10.g = 'stick'; A.stick10 = { up: 0 }; A.shoe10 = null; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch10.77'), do() { const A = A_(); A.stick10.up = 12; A.hee.x = -4; A.bori.x = 9; A.bori.y = 8; A.hee.dir = 'down'; } },
      { who: 'sys', text: tt('chapters/ch10.78'), do() { sfx('select'); } },
      { who: 'sys', text: tt('chapters/ch10.79'), do() { snap(); pho('p100', 1); } },
      { who: 'phone10', text: tt('chapters/ch10.205') },
      { who: 'phone10', text: tt('chapters/ch10.206') },
      { who: 'hee', text: tt('chapters/ch10.207'), do() { const A = A_(); pho(null); snap(); A.stick10 = null; A.rod10 = null; A.hee.x = -16; A.hus = { x: 22 }; A.bori.x = 2; A.hee.dir = 'right'; A.bori.jump = true; A.sparkle = true; sfx('lvl'); } },
      { who: 'hus', text: tt('chapters/ch10.208'), do() { const A = A_(); A.sparkle = false; A.bori.jump = false; } },
      { who: 'hee', text: tt('chapters/ch10.209') },
      { who: 'hus', text: tt('chapters/ch10.210'), do() { pho('p100', 1); } },
      { who: 'phone10', text: tt('chapters/ch10.18') },
      { who: 'hee', text: tt('chapters/ch10.211') },
      { who: 'hee', text: tt('chapters/ch10.212'), do() { const A = A_(); pho(null); A.hee.dir = 'down'; A.bori.jump = true; } }] },
  { dur: 0.6 },
  { scene: 'a10album', bgm: 'title', init(A) { clearA(A); A.alb = G.time + 0.4; }, dur: 7.4 },
  { delay: 0.1, lines: [{ who: 'sys', text: tt('chapters/ch10.213') }] },
  { dur: 0.5 },
  { scene: 'home', bgm: 'home',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -28, pose: 'idle', dir: 'right' }, hus: { x: 22 }, bori: { x: -4, pose: 'sit', face: 1, y: 8 }, sock10: { x: -54 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch10.214') },
      { who: 'hee', text: tt('chapters/ch10.215') },
      { who: 'hus', text: tt('chapters/ch10.216') },
      { who: 'sys', text: tt('chapters/ch10.217'), do() { A_().bori.pant = true; } },
      { who: 'hus', text: tt('chapters/ch10.218'), do() { const A = A_(); A.hus.rodUp = true; A.sparkle = true; sfx('lvl'); } },
      { who: 'hee', text: tt('chapters/ch10.219'), do() { const A = A_(); A.sparkle = false; A.hee.dir = 'down'; A.bori.jump = true; } }] },
  { dur: 0.5 },
  { scene: 'bhill', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hole: { x: 14, n: 6 }, frame100: 14, bori: { x: -26, pose: 'sit', face: 1, y: 6 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch10.220') },
      { who: 'sys', text: tt('chapters/ch10.221'), do() { const A = A_(); pho('p100', 1); A.sparkle = true; A.big = G.time + 0.3; A.bigText = 'THE END'; A.bigCol = '#ffd84a'; sfx('lvl'); } }] },
  { dur: 1.2 }
];

// ---------- 스테이지 소품 (1장의 네 곳 + 사진 찍는 것들) ----------
function d10Frame(c1, c2) { const c = mkCanvas(54, 50), g = c.getContext('2d'); pRect(g, 4, 0, 46, 42, OK); pRect(g, 5, 1, 44, 40, c1); pRect(g, 5, 1, 44, 2, '#ffffff'); pRect(g, 11, 8, 32, 27, OK); g.clearRect(12, 9, 30, 25); for (let i = 0; i < 6; i++) { pRect(g, 7 + i * 7, 3, 3, 3, i % 2 ? c2 : '#ffffff'); pRect(g, 7 + i * 7, 37, 3, 3, i % 2 ? '#ffffff' : c2); } pRect(g, 21, 35, 12, 5, '#ffffff'); pRect(g, 25, 36, 4, 3, c2); pRect(g, 7, 42, 4, 8, OK); pRect(g, 43, 42, 4, 8, OK); return c; }
function d10Booth(col) { const c = mkCanvas(40, 48), g = c.getContext('2d'); pRect(g, 0, 0, 40, 47, OK); pRect(g, 1, 1, 38, 45, col); pRect(g, 1, 1, 38, 9, '#ffffff'); for (let i = 0; i < 4; i++) { pRect(g, 5 + i * 8, 3, 6, 5, OK); pRect(g, 6 + i * 8, 4, 4, 3, ['#a8dcf4', '#ffd1e6', '#ffe08a', '#b8e8a0'][i]); } pRect(g, 4, 12, 19, 34, OK); for (let i = 0; i < 17; i++) pRect(g, 5 + i, 13, 1, 26 + (i % 4 < 2 ? 1 : 0), i % 4 < 2 ? '#8a4a9a' : '#a86ab8'); pRect(g, 26, 14, 11, 14, OK); pRect(g, 27, 15, 9, 12, '#8fd8f8'); pRect(g, 28, 16, 3, 4, '#ffffff'); pRect(g, 27, 31, 9, 4, OK); pRect(g, 28, 32, 7, 1, '#ffffff'); return c; }
function d10Tripod() { const c = mkCanvas(22, 32), g = c.getContext('2d'); pRect(g, 3, 2, 16, 11, OK); pRect(g, 4, 3, 14, 9, '#4a4e60'); pCirc(g, 11, 8, 4, OK); pCirc(g, 11, 8, 3, '#8fd8f8'); pRect(g, 9, 6, 2, 2, '#ffffff'); pRect(g, 5, 1, 5, 2, OK); pRect(g, 15, 4, 2, 2, '#e8414f'); for (let i = 0; i < 18; i++) { pRect(g, 11 - i * 0.45, 13 + i, 2, 1, OK); pRect(g, 11 + i * 0.45, 13 + i, 2, 1, OK); pRect(g, 11, 13 + i, 1, 1, OK); } return c; }
function d10Sticks() { const c = mkCanvas(30, 40), g = c.getContext('2d'); [[5, '#ff7ab8'], [12, '#6fb8ff'], [19, '#ffd84a'], [25, '#7ccf5a']].forEach(([x, k], i) => { const y = 2 + (i % 2) * 4; pRect(g, +x - 1, y + 8, 2, 26, OK); pRect(g, +x - 3, y, 6, 10, OK); pRect(g, +x - 2, y + 1, 4, 8, String(k)); }); pRect(g, 2, 27, 26, 12, OK); pRect(g, 3, 28, 24, 10, '#c08a5a'); pRect(g, 3, 31, 24, 1, '#8a5a3a'); pRect(g, 9, 33, 12, 3, '#ffffff'); return c; }
/** 보정 희수가 걸어 나온 거울 (얼굴 없이 금만 감) */
function d10BigMirror() { const c = mkCanvas(52, 66), g = c.getContext('2d'); for (const d of [-1, 1]) { pRect(g, 25 + d * 12, 52, 4, 13, OK); pRect(g, 26 + d * 12, 53, 2, 11, '#d9962a'); } pEll(g, 26, 29, 25, 28, OK); pEll(g, 26, 29, 24, 27, '#ffc94a'); pEll(g, 26, 29, 21, 24, '#d9962a'); pEll(g, 26, 29, 20, 23, OK); pEll(g, 26, 29, 19, 22, '#b8d4f0'); g.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { g.fillRect(17 + Math.round(i * 0.5), 34 - i, 2, 1); g.fillRect(22 + Math.round(i * 0.5), 32 - i, 1, 1); } g.fillStyle = '#5a6a9a'; for (const [x, y, w, h] of [[27, 12, 1, 5], [28, 17, 1, 4], [27, 21, 1, 3], [25, 24, 2, 1], [24, 25, 1, 5], [25, 30, 1, 6], [29, 19, 4, 1], [33, 18, 5, 1], [20, 28, 4, 1], [15, 29, 5, 1]]) g.fillRect(x, y, w, h); return c; }
function d10Mirror() { const c = mkCanvas(30, 46), g = c.getContext('2d'); pEll(g, 15, 19, 14, 18, OK); pEll(g, 15, 19, 13, 17, '#ffc94a'); pEll(g, 15, 19, 11, 15, OK); pEll(g, 15, 19, 10, 14, '#dcefff'); for (let i = 0; i < 12; i++) pRect(g, 9 + i, 25 - i, 2, 1, '#ffffff'); pRect(g, 13, 36, 4, 7, OK); pRect(g, 6, 42, 18, 4, OK); pRect(g, 7, 43, 16, 2, '#d89a2a'); return c; }

// ---------- 스테이지 바닥·소품 배치 ----------
/** 바닥에 그린 「여기서 찍어요」 발자국 자리 */
function g10Spot(g, x, y, c) { pEll(g, x, y, 24, 14, '#ffffff'); pEll(g, x, y, 22, 12, c); for (const d of [-1, 1]) { pEll(g, x + d * 6, y + 2, 3, 4, '#ffffff'); pEll(g, x + d * 6, y - 5, 2, 2, '#ffffff'); } g.fillStyle = '#ffffff'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(x + a * 17 - 2, y + b * 7, 5, 1); g.fillRect(x + a * 17 + (a > 0 ? 2 : -2), y + b * 7 - (b > 0 ? 3 : 0), 1, 4); } }
// 자리는 1장과 똑같고(draw/park.js), 사진 찍는 것만 가게·길 옆에 한두 개씩
function groundPlaza10(X) { groundPlaza(X); g10Spot(X.g, X.cx + 93, 262, '#ff9fcf'); }
function decorPlaza10(X) { decorPlaza(X); X.W.mainGate.open = 1; const { add, cx } = X; add(d10Frame('#ff9fcf', '#ffd84a'), cx + 93, 248, 0, 26); add(d10Sticks(), 142, 224, 7, 14); add(d10Tripod(), cx + 93, 312, 0, 10); }
function groundPastel10(X) { groundPastel(X); g10Spot(X.g, X.cx - 74, 470, '#b48af0'); }
function decorPastel10(X) { decorPastel(X); const { add, cx } = X; add(d10Booth('#ff9fcf'), WORLD_W - 142, 322, 0, 18); X.block(WORLD_W - 162, 284, WORLD_W - 122, 322); add(d10Tripod(), cx - 74, 520, 0, 10); }
function groundGrass10(X) { groundGrass(X); g10Spot(X.g, 94, 350, '#e8a04a'); }
function decorGrass10(X) { decorGrass(X); const { add } = X; add(d10Tripod(), 176, 372, 0, 10); add(d10Frame('#e8a04a', '#7ccf5a'), 94, 338, 0, 26); }
function groundCobble10(X) { groundCobble(X); g10Spot(X.g, WORLD_W - 150, 492, '#b48af0'); }
function decorCobble10(X) { decorCobble(X); const { add } = X; add(d10Mirror(), WORLD_W - 150, 478, 7, 16, { glow: '#dcefff', gy: 30 }); add(d10Mirror(), 128, 640, 7, 16, { glow: '#dcefff', gy: 30 }); }

// ---------- 사진 장수 (HUD) ----------
/** 지금까지 찍은 사진 장수. 10장 필드가 아니면 null */
export function photoN10() {
  const Z = ZONES[G.zone || 0]; if (!G.world || !Z || !Z.photo || G.inf || G.tower || G.dboss || G.raid || G.walk || G.pvp || G.plaza) return null; const [a, b] = Z.photo, B = G.boss;
  const p = G.bossDefeated ? 1 : B && !B.dead ? 0.5 + 0.42 * (1 - Math.max(0, B.hp) / B.maxHp) : G.bossSpawned ? 0.5 : 0.5 * Math.min(1, (G.zoneKills || 0) / Math.max(1, Z.quota)); return Math.min(G.bossDefeated ? b : b - 1, Math.floor(a + (b - a) * p) + (G.snap10 || 0));
}
/** 낚싯대만 남은 오빠와 나누는 대화 (스테이지마다): [몇 초 뒤, 희수 말, 낚싯대 몸짓] */
const ROD10 = [
  [[5, tt('chapters/ch10.80'), 'nod'], [12, tt('chapters/ch10.81'), 'no'], [19, tt('chapters/ch10.82'), 'yes'], [30, tt('chapters/ch10.83'), 'yes']],
  [[6, tt('chapters/ch10.84'), 'sh'], [15, tt('chapters/ch10.85'), 'nod'], [26, tt('chapters/ch10.86'), 'yes']],
  [[6, tt('chapters/ch10.87'), 'nod'], [15, tt('chapters/ch10.88'), 'nod'], [27, tt('chapters/ch10.89'), 'no']],
  [[6, tt('chapters/ch10.90'), 'nod'], [16, tt('chapters/ch10.91'), 'q'], [21, tt('chapters/ch10.92'), 'yes']]
];
function ch10OnZone(pd, z) {
  const L = ROD10[z - CH_Z0[10]] || []; let i = 0, back = 0; G.snap10 = 0;
  G.fx.push({ k: 'rod10', x: G.P.x - 34, y: G.P.y + 4, g: '', t: 0, dur: 1e9, onTick(f, dt) { const P = G.P, s = P.dir === 'left' ? 1 : -1, k = 1 - Math.exp(-3.4 * dt); f.x += (P.x + (s < 0 ? -34 : 20) - f.x) * k; f.y += (P.y + 5 - f.y) * k; if (back > 0 && (back -= dt) <= 0) f.g = '';
    if (i < L.length && f.t > L[i][0] && !(G.boss && !G.boss.dead)) { const q = L[i++]; bubble(P, q[1], 2.4); f.g = q[2]; back = 3.2; } } });
}
const rodSay = (g, sec) => { const f = G.fx.find(q => q.k === 'rod10'); if (f) { f.g = g; G.fx.push({ k: 'mgr10', t: 0, dur: sec || 2.5, onEnd() { f.g = ''; } }); } };

// ---------- 보스 공용 ----------
/** 예고 그림 치우기 (도와주는 보스가 끼어들 때) */
const WARN10 = ['circle', 'line', 'del10', 'cheese10', 'hot9', 'sun10', 'thumbv'];
export function clearWarn10() { for (const f of G.fx) if (WARN10.includes(f.k)) { f.ended = true; f.dur = Math.min(f.dur, f.t); } }
/** 「하나, 둘, 셋!」: 발자국 자리에 들어가 셋에 멈춰 있으면 찰칵(보스 기절), 움직이면 흔들림, 밖이면 사진 밖 */
export function cheese10(e, dur, o) {
  o = o || {}; const P = G.P, c = o9In(P.x + rand(-66, 66), P.y + rand(-46, 46)); e.stT = dur + 0.25;
  G.fx.push({ k: 'cheese10', x: c.x, y: c.y, r: 26, goto: c, t: 0, dur, said: 0,
    onTick(f) { const n = Math.min(3, 1 + Math.floor(f.t / f.dur * 3)); if (n !== f.said && !e.dead) { f.said = n; bubble(e, [tt('chapters/ch10.93'), tt('chapters/ch10.94'), tt('chapters/ch10.95')][n - 1], f.dur / 3); sfx(n < 3 ? 'select' : 'warn'); } },
    onEnd() { if (e.dead || G.state !== 'play') return; const inn = o9Ell(c, 33), still = !P.moving; G.fx.push({ k: 'snap10', t: 0, dur: 0.35 }); sfx('ding');
      if (inn && still) { G.snap10 = (G.snap10 || 0) + 1; word(P.x, P.y - 36, tt('chapters/ch10.96'), '#7cf07c', 1.8); e.stun = Math.max(e.stun, o.stun || 2.2); e.st = 'roam'; e.stT = 1.2; rodSay('yes', 2); if (o.ok) o.ok(); }
      else if (inn) { word(P.x, P.y - 36, tt('chapters/ch10.97'), '#ffb43c', 1.7); hurtPlayer(e.atk * (o.k || 1) * 1.1, e); } else { word(P.x, P.y - 36, tt('chapters/ch10.98'), '#ff5a6e', 1.7); hurtPlayer(e.atk * (o.k || 1) * 1.6, e); } } });
}
/** 예고 원 여러 개 → 한 번에 쾅 (marks 는 {x, y}) */
function boom10(e, marks, r, dur, k, col) { for (const m of marks) G.fx.push({ k: 'circle', x: m.x, y: m.y, r, t: 0, dur, onEnd() { if (e.dead) return; G.shake = Math.max(G.shake || 0, 5); G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); if (Math.hypot(G.P.x - m.x, G.P.y - m.y) < r) hurtPlayer(e.atk * k, e); } }); }
/** 지우기 칸: 점선 네모 안이 통째로 지워짐 */
export function del10(e, m, w, h, dur, k) { G.fx.push({ k: 'del10', x: m.x, y: m.y, w, h, t: 0, dur, onEnd() { if (e.dead) return; G.fx.push({ k: 'gone10', x: m.x, y: m.y, w, h, t: 0, dur: 0.5 }); sfx('pop'); if (Math.abs(G.P.x - m.x) < w / 2 && Math.abs(G.P.y - m.y) < h / 2) { hurtPlayer(e.atk * k, e); word(G.P.x, G.P.y - 34, tt('chapters/ch10.99'), '#ff5a6e', 1.5); } } }); }
/** 점과 선분 거리 */
const seg10 = (x, y, a, len) => { const px = G.P.x - x, py = G.P.y - 6 - y, c = Math.cos(a), s = Math.sin(a), t = clamp(px * c + py * s, 0, len); return Math.hypot(px - c * t, py - s * t); };
/** 직선 예고 → 쾅 */
function beam10(e, a, len, w, dur, k, kind) { const x = e.x, y = e.y - 8; G.fx.push({ k: 'line', x, y, a, len, w, t: 0, dur, onEnd() { if (e.dead) return; G.shake = 4; if (kind) G.fx.push({ k: 'stick10', x, y, a, len, t: 0, dur: 0.45 }); else for (let i = 1; i < 9; i++) burst(x + Math.cos(a) * len * i / 9, y + Math.sin(a) * len * i / 9, i % 2 ? '#ffffff' : '#ffe08a', 3, 60); sfx('smash'); if (seg10(x, y, a, len) < w / 2 + 5) hurtPlayer(e.atk * k, e); } }); }
const aim10 = e => Math.atan2(G.P.y - 6 - e.y + 8, G.P.x - e.x);

// ---------- 망한 사진: 1~9장 보스가 한 번씩 도와줌 ----------
const HELP10 = [
  [tt('chapters/ch10.100'), '#ff7ab8'], [tt('chapters/ch10.101'), '#6fb8ff'], [tt('chapters/ch10.102'), '#ffb43c'], [tt('chapters/ch10.103'), '#7cf07c'], [tt('chapters/ch10.104'), '#b8c8ff'], [tt('chapters/ch10.105'), '#ff5a8a'], [tt('chapters/ch10.106'), '#ffd84a'], [tt('chapters/ch10.107'), '#ffd84a'], [tt('chapters/ch10.108'), '#c89a5a']
];
/** n = 0~8 (장 - 1). 보스가 튀어나와서 한 번 도와주고 사라짐 */
export function help10(e, n) {
  const H = HELP10[n], hp = k => { if (!e.dead) dealDamage(e, e.maxHp * k, { trueDmg: 1, noCrit: 1 }); }, stop = s => { clearWarn10(); if (e.st !== 'idle') { e.st = 'roam'; e.stT = Math.max(e.stT, 0.9); } e.hopY = 0; e.stun = Math.max(e.stun, s); };
  const f = /** @type {any} */ ({ k: 'help10', n, x: n === 0 ? Math.max(30, e.x - 150) : clamp(e.x + (G.P.x > e.x ? -46 : 46), 40, G.world.W - 40), y: e.y + 6, bx: e.x, by: e.y, hop: 0, flip: n !== 0 && G.P.x > e.x, t: 0, dur: n === 4 ? 3.2 : 2.3, hit: 0 });
  f.onTick = (q, dt) => { if (n === 0) { q.x += 170 * dt; for (const m of G.enemies) if (!m.dead && !m.boss && Math.abs(m.x - q.x) < 34 && Math.abs(m.y - q.y) < 90) dealDamage(m, m.maxHp * 0.7, { trueDmg: 1, noCrit: 1, kb: 120, ang: 0 }); } q.hop = Math.abs(Math.sin(q.t * 7)) * (n === 4 ? 2 : 8); q.bx = e.x; q.by = e.y;
    if (!q.hit && q.t > 0.5) { q.hit = 1; if (e.dead) return; word(q.x, q.y - 56, H[0], H[1], 1.7); G.shake = 6;
      if (n === 0) { stop(1.6); hp(0.06); sfx('slam'); } if (n === 1) { stop(1.8); hp(0.06); burst(e.x, e.y - 14, '#6fb8ff', 26, 140); sfx('slam'); } if (n === 2) { stop(2.6); hp(0.03); sfx('warn'); } if (n === 3) { stop(1.2); e.confuse = Math.max(e.confuse || 0, 4); hp(0.03); sfx('pop'); }
      if (n === 4) { stop(5); sfx('gohome'); } if (n === 5) { stop(2); e.root10 = 6; hp(0.05); sfx('smash'); } if (n === 6) { stop(1.8); hp(0.03); for (const m of G.enemies) if (!m.dead && !m.boss) dealDamage(m, m.maxHp * 1.2, { trueDmg: 1, noCrit: 1 }); sfx('coin'); }
      if (n === 7) { stop(3); hp(0.04); e.kbx += (G.P.x > e.x ? -1 : 1) * 260; sfx('gohome'); } if (n === 8) { stop(3.2); hp(0.05); burst(e.x, e.y, '#8a5a3a', 24, 120); sfx('slam'); } } };
  G.fx.push(f);
}
/** 싸우는 동안 망한 사진을 떨어뜨리는 진행자. first 첫 장까지, gap 다음 장까지 */
function failPhotos10(e, first, gap) {
  const L = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5); let next = first, i = 0;
  G.fx.push({ k: 'mgr10', t: 0, dur: 1e9, onTick(q) { if (e.dead || G.boss !== e) { q.dur = q.t; return; } if (q.t < next || G.fx.some(f => f.k === 'fail10')) return; next = q.t + gap; const n = L[i++ % 9], a = rand(0, 6.28), c = o9In(G.P.x + Math.cos(a) * 82, G.P.y + Math.sin(a) * 60); sfx('ding'); if (i === 1) word(G.P.x, G.P.y - 40, tt('chapters/ch10.109'), '#ffd84a', 1.7);
    G.fx.push({ k: 'fail10', n, x: c.x, y: c.y, pick: c, t: 0, dur: 12, onTick(f) { if (!f.got && f.t > 0.4 && Math.hypot(G.P.x - f.x, G.P.y - f.y) < 19) { f.got = 1; f.dur = f.t + 0.01; next = Math.max(next, q.t + 5); sfx('open'); burst(f.x, f.y - 8, '#ffd84a', 16, 90); help10(e, n); } } }); } });
}

regChapter({
  c: 10, name: tt('chapters/ch10.110'), title: tt('chapters/ch10.111'), pick: [tt('chapters/ch10.110'), tt('chapters/ch10.110')], lv: 50, baseL: 48, // 9장 5회차 수준
  onZone: ch10OnZone,
  zones: [
    { name: tt('chapters/ch10.112'), sub: 'STAGE 38', quota: 52, max: 14, spawnInt: 1.05, mons: [['stk10', 4], ['haze10', 3], ['heart10', 3], ['cnt10', 4]], boss: 'stickking', theme: 'plaza10', next: tt('chapters/ch10.113'), photo: [0, 27] },
    { name: tt('chapters/ch10.113'), sub: 'STAGE 39', quota: 54, max: 14, spawnInt: 1.05, mons: [['cut10', 4], ['blur10', 4], ['glit10', 3], ['erase10', 3]], boss: 'thumbking', theme: 'pastel10', next: tt('chapters/ch10.114'), photo: [27, 55] },
    { name: tt('chapters/ch10.114'), sub: 'STAGE 40', quota: 56, max: 15, spawnInt: 1.0, mons: [['redeye10', 4], ['shake10', 3], ['giraf10', 3], ['tail10', 4]], boss: 'backking', theme: 'grass10', next: tt('chapters/ch10.115'), photo: [55, 81] },
    { name: tt('chapters/ch10.115'), sub: 'FINAL STAGE', quota: 58, max: 15, spawnInt: 0.95, mons: [['frame10', 3], ['mask10', 4], ['filt10', 4], ['lamp10', 3]], boss: 'mirrorking', theme: 'cobble10', next: '', photo: [81, 98] },
  ],
  mons: {
    stk10:   { name: tt('chapters/ch10.116'), spr: 'stk10',   hp: 1930, atk: 166, def: 22, spd: 67, xp: 348, gold: [88, 114], r: 6, ai: 'charge', col: '#ffb6d0' },
    haze10:  { name: tt('chapters/ch10.117'),      spr: 'haze10',  hp: 1870, atk: 162, def: 21, spd: 62, xp: 348, gold: [88, 114], r: 6, ai: 'float', col: '#fff0f6', fly: 1 },
    heart10: { name: tt('chapters/ch10.118'),        spr: 'heart10', hp: 1950, atk: 165, def: 22, spd: 36, xp: 350, gold: [88, 114], r: 6, ai: 'ranged', proj: 'heart', col: '#ff4d78', fly: 1 },
    cnt10:   { name: tt('chapters/ch10.119'),  spr: 'cnt10',   hp: 2690, atk: 163, def: 30, spd: 44, xp: 352, gold: [88, 114], r: 6, ai: 'hop', col: '#4a78d8' },
    cut10:   { name: tt('chapters/ch10.120'),    spr: 'cut10',   hp: 2090, atk: 174, def: 24, spd: 67, xp: 364, gold: [91, 118], r: 6, ai: 'charge', col: '#ff7ab0' },
    blur10:  { name: tt('chapters/ch10.121'),      spr: 'blur10',  hp: 2530, atk: 168, def: 28, spd: 42, xp: 362, gold: [91, 118], r: 6, ai: 'hop', col: '#8fc8f0' },
    glit10:  { name: tt('chapters/ch10.122'),      spr: 'glit10',  hp: 2090, atk: 169, def: 23, spd: 35, xp: 364, gold: [91, 118], r: 6, ai: 'ranged', proj: 'star10', col: '#b48af0' },
    erase10: { name: tt('chapters/ch10.123'),      spr: 'erase10', hp: 2860, atk: 169, def: 31, spd: 45, xp: 368, gold: [91, 118], r: 7, ai: 'chase', col: '#ff9ab0' },
    redeye10: { name: tt('chapters/ch10.124'),      spr: 'redeye10', hp: 2310, atk: 177, def: 27, spd: 68, xp: 380, gold: [94, 121], r: 6, ai: 'charge', col: '#fbf6f0' },
    shake10: { name: tt('chapters/ch10.125'), spr: 'shake10', hp: 2400, atk: 176, def: 27, spd: 38, xp: 382, gold: [94, 121], r: 7, ai: 'ranged', proj: 'ban10', col: '#a8703c' },
    giraf10: { name: tt('chapters/ch10.126'),   spr: 'giraf10', hp: 3240, atk: 174, def: 35, spd: 42, xp: 384, gold: [94, 121], r: 7, ai: 'hop', col: '#ffcf5a' },
    tail10:  { name: tt('chapters/ch10.127'), spr: 'tail10', hp: 2900, atk: 175, def: 31, spd: 46, xp: 384, gold: [94, 121], r: 7, ai: 'chase', col: '#ff9a3a' },
    frame10: { name: tt('chapters/ch10.128'),    spr: 'frame10', hp: 3300, atk: 181, def: 36, spd: 41, xp: 398, gold: [97, 125], r: 7, ai: 'hop', col: '#ffc94a' },
    mask10:  { name: tt('chapters/ch10.129'),   spr: 'mask10',  hp: 2920, atk: 182, def: 33, spd: 46, xp: 396, gold: [97, 125], r: 6, ai: 'chase', col: '#fffaf4' },
    filt10:  { name: tt('chapters/ch10.130'),    spr: 'filt10',  hp: 2420, atk: 184, def: 27, spd: 69, xp: 396, gold: [97, 125], r: 6, ai: 'charge', col: '#b88aff' },
    lamp10:  { name: tt('chapters/ch10.131'),   spr: 'lamp10',  hp: 2380, atk: 183, def: 26, spd: 35, xp: 400, gold: [97, 125], r: 6, ai: 'ranged', proj: 'flash', col: '#fff2b0' },
    stickking:  { name: tt('chapters/ch10.132'), spr: 'selfstick', scale: 3.0, crown: 1, hp: 77000, atk: 176, def: 42, spd: 31, xp: 21400, gold: [4350, 4800], r: 26, ai: 'stickking', boss: 1, col: '#ff7ab0', drops: ['p10_stick', 'p10_band'] },
    thumbking:  { name: tt('chapters/ch10.133'), spr: 'thumb10', scale: 3.0, crown: 1, hp: 90000, atk: 184, def: 45, spd: 30, xp: 24000, gold: [4700, 5100], r: 25, ai: 'thumbking', boss: 1, col: '#f6c4a4', drops: ['p10_sweat', 'b_team10'] },
    backking:   { name: tt('chapters/ch10.134'), spr: 'backlit', scale: 3.0, crown: 1, hp: 103000, atk: 191, def: 48, spd: 31, xp: 26600, gold: [4950, 5400], r: 26, ai: 'backking', boss: 1, col: '#ffb43c', drops: ['p10_lens', 'p10_shoes'] },
    mirrorking: { name: tt('chapters/ch10.135'), spr: 'mirror10', scale: 3.0, crown: 1, hp: 135000, atk: 201, def: 51, spd: 33, xp: 32000, gold: [0, 0], r: 25, ai: 'mirrorking', boss: 1, col: '#ffc94a', drops: ['p10_album', 'p10_glove', 'toy_cam10'] },
  },
  ai: {
    // 셀카봉 숲 대마왕: 하나 둘 셋 · 셀카봉 뻗기(사방으로 쭉) · 휘두르기(둘레) · 플래시 부채꼴 · 비집고 돌진 · 호출
    stickking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = -1; }
      if (e.st === 'roam') { roam9(e, sp, dt);
        if (e.stT <= 0) { e.cyc++; const pat = ['cheese', 'poke', 'flash', 'swing', 'dash', 'cheese', 'poke', 'call'][e.cyc % 8]; e.st = pat;
          if (pat === 'cheese') cheese10(e, enr ? 2.3 : 2.8);
          if (pat === 'poke') { e.n = enr ? 3 : 2; e.stT = 0; bubble(e, choice([tt('chapters/ch10.136'), tt('chapters/ch10.137')]), 1.1); }
          if (pat === 'flash') { e.stT = 0.5; bubble(e, tt('chapters/ch10.138'), 1.0); }
          if (pat === 'swing') { e.stT = 1.0; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 78, t: 0, dur: 1.0 }); bubble(e, tt('chapters/ch10.139'), 1.1); }
          if (pat === 'dash') { e.st = 'tele'; e.n = enr ? 3 : 2; e.stT = 0.65; aimDash(e, 280, e.r * 1.2, tt('chapters/ch10.140')); }
          if (pat === 'call') o9Call(e, 'stk10', 'cnt10', enr ? 4 : 3, tt('chapters/ch10.141')); } return; }
      if (e.st === 'poke' && e.stT <= 0) { if (e.n-- > 0) { const a = aim10(e), n = enr ? 5 : 3; for (let i = 0; i < n; i++) beam10(e, a + i * 6.2832 / n + (e.n % 2 ? 0.3 : 0), 190, 24, 0.85, 1.35, 1); e.stT = 1.05; return; } }
      if (e.st === 'flash' && e.stT <= 0) { o9Fan(e, 'flash', enr ? 13 : 9, 0.17, 100); sfx('ding'); }
      if (e.st === 'swing' && e.stT <= 0) o9Slam(e, 78, 1.5, '#ff7ab0');
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
      if (e.st === 'dash') { if (dashStep(e, 300, dt) || e.stT <= 0) { G.shake = 4; if (--e.n > 0) { e.st = 'tele'; e.stT = 0.45; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; } } return; }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.0 : 1.7; }
    },
    // 렌즈 가린 엄지 대마왕: 화면 한쪽을 가리고 그쪽에서 꾹꾹 누름(반대쪽으로 피하기) · 지문 소용돌이 · 꾹(내려찍기) · 화면 넘기기(가로 줄) · 하나 둘 셋 · 호출
    thumbking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = -1; }
      if (e.st === 'roam') { roam9(e, sp, dt);
        if (e.stT <= 0) { e.cyc++; const pat = ['cover', 'press', 'swirl', 'cheese', 'swipe', 'cover', 'press', 'call'][e.cyc % 8]; e.st = pat; e.shT = 0;
          if (pat === 'cover') { e.side = Math.random() < 0.5 ? -1 : 1; e.stT = enr ? 5.4 : 4.8; e.n = enr ? 6 : 5; e.shT = 0.9; G.fx.push({ k: 'thumbv', side: e.side, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/ch10.142'), tt('chapters/ch10.143')]), 1.6); sfx('gohome'); }
          if (pat === 'press') { e.n = enr ? 3 : 2; o9Leap(e, 56, enr ? 0.8 : 1.0); bubble(e, tt('chapters/ch10.144'), 0.9); }
          if (pat === 'swirl') { e.stT = 2.0; e.sa = rand(0, 6.28); bubble(e, tt('chapters/ch10.145'), 1.2); }
          if (pat === 'cheese') cheese10(e, enr ? 2.2 : 2.7);
          if (pat === 'swipe') { e.stT = 1.25; e.rows = []; const n = enr ? 4 : 3; for (let i = 0; i < n; i++) { const y = clamp(G.P.y + (i - (n - 1) / 2) * 58 + rand(-10, 10), o9Top(), G.world.H - 30); e.rows.push(y); G.fx.push({ k: 'line', x: 16, y, a: 0, len: G.world.W - 32, w: 30, t: 0, dur: 1.2 }); } bubble(e, tt('chapters/ch10.146'), 1.2); }
          if (pat === 'call') o9Call(e, 'cut10', 'erase10', enr ? 4 : 3, tt('chapters/ch10.147')); } return; }
      if (e.st === 'cover') { roam9(e, sp * 0.6, dt); e.shT -= dt; if (e.n > 0 && e.shT <= 0) { e.n--; e.shT = enr ? 0.66 : 0.8; const L = [], m = enr ? 3 : 2; for (let i = 0; i < m; i++) L.push(o9In(G.P.x + e.side * (6 + i * 44), G.P.y + rand(-26, 26))); boom10(e, L, 34, 0.85, 1.25, '#f6c4a4'); } }
      if (e.st === 'press') { o9LeapMove(e, 74); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 56, 1.55, '#f6c4a4'); if (--e.n > 0) { o9Leap(e, 56, 0.75); return; } } }
      if (e.st === 'swirl') { e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.1 : 0.13; e.sa += 0.42; for (let i = 0; i < 2; i++) shootAt(e, 'pebble', e.sa + i * 3.14, 84); } }
      if (e.st === 'swipe' && e.stT <= 0 && e.rows) { G.shake = 7; sfx('slam'); for (const y of e.rows) for (let i = 0; i < 6; i++) burst(40 + i * (G.world.W - 80) / 5, y, i % 2 ? '#ffffff' : '#f6c4a4', 4, 90); if (e.rows.some(y => Math.abs(G.P.y - 4 - y) < 18)) hurtPlayer(e.atk * 1.45, e); e.rows = null; }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.0 : 1.7; }
    },
    // 역광 대마왕: 햇빛 부채가 빙 돌아감(그림자 속에 있으면 안전) · 길어진 그림자(직선) · 눈부심(사방) · 내려찍기 · 하나 둘 셋 · 호출
    backking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = -1; }
      if (e.st === 'roam') { roam9(e, sp, dt);
        if (e.stT <= 0) { e.cyc++; const pat = ['sun', 'shadow', 'cheese', 'leap', 'glare', 'sun', 'shadow', 'call'][e.cyc % 8]; e.st = pat; e.shT = 0;
          if (pat === 'sun') { const P = G.P, dir = Math.random() < 0.5 ? 1 : -1, a0 = Math.atan2(P.y - e.y, P.x - e.x) - dir * 1.7, q0 = rand(0, 6.28), sh = [0, 1, 2].map(i => Object.assign(o9In(P.x + Math.cos(q0 + i * 2.09) * (44 + i * 20), P.y + Math.sin(q0 + i * 2.09) * (34 + i * 12)), { k: i })), near = sh.slice().sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; e.stT = 6.2;
            G.fx.push({ k: 'sun10', x: e.x, y: e.y - 20, a: a0, w: 0.46, len: 460, shades: sh, goto: near, hit: 0, t: 0, dur: 6.0, onTick(f, d) { if (e.dead) { f.dur = f.t; return; } f.x = e.x; f.y = e.y - 20; if (f.t < 1) return; f.a += dir * (enr ? 1.35 : 1.1) * d; f.hit -= d; const an = Math.atan2(G.P.y - 6 - f.y, G.P.x - f.x), df = Math.abs(Math.atan2(Math.sin(an - f.a), Math.cos(an - f.a))); if (df < f.w && f.hit <= 0) { if (sh.some(s => o9Ell(s, 31))) { f.hit = 0.5; if (!f.ok) { f.ok = 1; word(G.P.x, G.P.y - 34, tt('chapters/ch10.148'), '#8ab8ff', 1.5); } } else { f.hit = 0.7; hurtPlayer(e.atk * 1.2, e); word(G.P.x, G.P.y - 34, tt('chapters/ch10.149'), '#ffd84a', 1.5); } } } }); bubble(e, choice([tt('chapters/ch10.150'), tt('chapters/ch10.151')]), 1.6); sfx('warn'); }
          if (pat === 'shadow') { e.n = enr ? 3 : 2; e.stT = 0; bubble(e, tt('chapters/ch10.152'), 1.2); }
          if (pat === 'cheese') cheese10(e, enr ? 2.2 : 2.7);
          if (pat === 'leap') { e.n = enr ? 2 : 1; o9Leap(e, 60, enr ? 0.85 : 1.05); bubble(e, tt('chapters/ch10.153'), 0.9); }
          if (pat === 'glare') { e.stT = 1.3; e.n = enr ? 3 : 2; bubble(e, tt('chapters/ch10.154'), 1.1); }
          if (pat === 'call') o9Call(e, 'redeye10', 'tail10', enr ? 4 : 3, tt('chapters/ch10.155')); } return; }
      if (e.st === 'shadow' && e.stT <= 0) { if (e.n-- > 0) { const a = aim10(e); beam10(e, a, 250, 40, 0.85, 1.5); if (enr) for (const d of [-0.62, 0.62]) beam10(e, a + d, 200, 26, 0.85, 1.3); e.stT = 1.0; return; } }
      if (e.st === 'leap') { o9LeapMove(e, 60); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 60, 1.6, '#ffb43c'); if (--e.n > 0) { o9Leap(e, 60, 0.75); return; } } }
      if (e.st === 'glare') { e.shT -= dt; if (e.n > 0 && e.shT <= 0) { e.n--; e.shT = 0.4; const n = enr ? 16 : 12, o = rand(0, 1); for (let i = 0; i < n; i++) shootAt(e, 'flash', (i + o) / n * 6.2832, 92); sfx('ding'); } }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.0 : 1.7; }
    },
    // 보정 대마왕 → 절반부터 보정 희수. 싸우는 동안 망한 사진이 떨어짐(주우면 1~9장 보스가 도와줌)
    // 1단계: 삭제 칸 · 거울 빛(반사) · 색 필터 소용돌이 · 하나 둘 셋 · 호출 / 2단계: 내 직업 기술 네 가지를 그대로 따라 함
    mirrorking(e, dt, sp) {
      if (e.root10 > 0) { e.root10 -= dt; sp = 0; } e.stT -= dt;
      if (e.st === 'idle') { if (e.base10) { Object.assign(e, e.base10); e.form10 = 0; e.talk10 = 0; e.base10 = null; } clearWarn10(); e.st = 'roam'; e.stT = 1.8; e.cyc = -1; if (e.mir10) { G.world.decor = G.world.decor.filter(d => d !== e.mir10); e.mir10 = null; } if (!e.mgr10) { e.mgr10 = 1; failPhotos10(e, 3.5, 10); G.fx.push({ k: 'mgr10', t: 0, dur: 1e9, onTick(f) { if (!e.dead) { half10(e); return; } f.dur = f.t; if (e.mir10) { const m = e.mir10; e.mir10 = null; G.world.decor = G.world.decor.filter(d => d !== m); for (let i = 0; i < 5; i++) burst(m.x + rand(-14, 14), m.y - rand(6, 50), i % 2 ? '#dcefff' : '#ffc94a', 8, 120); G.shake = 8; sfx('slam'); } } }); } } // 쓰러졌다 다시 하면 1단계부터
      if (half10(e)) return;
      if (e.form10) { fake10(e, dt, sp); return; }
      if (e.st === 'roam') { roam9(e, sp, dt);
        if (e.stT <= 0) { e.cyc++; const pat = ['del', 'beam', 'cheese', 'swirl', 'del', 'beam', 'call'][e.cyc % 7]; e.st = pat; e.shT = 0;
          if (pat === 'del') { e.n = 3; e.stT = 0; bubble(e, choice([tt('chapters/ch10.156'), tt('chapters/ch10.157'), tt('chapters/ch10.158')]), 1.3); }
          if (pat === 'beam') { e.n = 3; e.stT = 0; bubble(e, tt('chapters/ch10.159'), 1.2); }
          if (pat === 'cheese') cheese10(e, 2.4);
          if (pat === 'swirl') { e.stT = 2.4; e.sa = rand(0, 6.28); bubble(e, tt('chapters/ch10.160'), 1.2); }
          if (pat === 'call') o9Call(e, 'mask10', 'frame10', 4, tt('chapters/ch10.161')); } return; }
      if (e.st === 'del' && e.stT <= 0) { if (e.n-- > 0) { const P = G.P; del10(e, o9In(P.x, P.y), 64, 48, 1.0, 1.4); del10(e, o9In(P.x + rand(-100, 100), P.y + rand(-70, 70)), 78, 54, 1.0, 1.4); del10(e, o9In(P.x + rand(-110, 110), P.y + rand(-80, 80)), 60, 70, 1.0, 1.4); e.stT = 0.78; return; } }
      if (e.st === 'beam' && e.stT <= 0) { if (e.n-- > 0) { const a = aim10(e); beam10(e, a, 280, 22, 0.85, 1.4); beam10(e, Math.PI - a, 280, 22, 0.85, 1.4); beam10(e, -a, 280, 22, 0.85, 1.4); e.stT = 0.95; return; } }
      if (e.st === 'swirl') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.12; e.sa += 0.35; for (let i = 0; i < 3; i++) { shootAt(e, 'star10', e.sa + i * 2.094, 88); G.projs[G.projs.length - 1].col = ['#ff6a7a', '#ffd84a', '#6ab8ff'][i]; } } }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = 1.3; }
    }
  },
  themes: {
    plaza10:  { bg: '#3f8a34', hedge: ['#5aa84a', '#8ad070', '#3a7a30'], tint: [255, 214, 140, 0.07], glow: 0.12, ground: groundPlaza10, decor: decorPlaza10 },
    pastel10: { bg: '#3f8a34', hedge: ['#6cc06a', '#a8e08a', '#3f8a4a'], tint: [255, 240, 250, 0.03], glow: 0.05, ground: groundPastel10, decor: decorPastel10 },
    grass10:  { bg: '#7a6a2a', hedge: ['#7a7a30', '#b89a4a', '#4a4a20'], tint: [255, 96, 60, 0.17], glow: 0.18, winding: 1, ground: groundGrass10, decor: decorGrass10 },
    cobble10: { bg: '#1e1a36', hedge: ['#2e4a48', '#4a6a5a', '#1c3030'], tint: [20, 12, 80, 0.36], glow: 0.36, ground: groundCobble10, decor: decorCobble10 },
  },
  // 10장 보스 확정 장비: 「사진 백 장」 신화 9종(렌즈·장갑 포함) — 9장보다 약 10% 셈
  items: {
    p10_stick: { slot: 'weapon', name: tt('chapters/ch10.162'), rar: 4, atk: 91, crit: 0.104, icon: 'reel10', tier: 11, bossOnly: 1, ch: 10, w: { reach: 34, arc: 165, mul: 1.15, rate: 2.25, kb: 150, style: 'swing' }, desc: tt('chapters/ch10.163') },
    p10_band: { slot: 'hat', name: tt('chapters/ch10.164'), rar: 4, def: 28, mp: 189, crit: 0.095, color: '#d9822b', icon: 'hat', tier: 11, bossOnly: 1, ch: 10, desc: tt('chapters/ch10.165') },
    p10_sweat: { slot: 'armor', name: tt('chapters/ch10.166'), rar: 4, def: 53, hp: 528, color: '#ff9fcf', icon: 'jacket', tier: 11, bossOnly: 1, ch: 10, desc: tt('chapters/ch10.167') },
    b_team10: { slot: 'bcloth', bori: 1, name: tt('chapters/ch10.168'), rar: 4, bdmg: 1.41, color: '#ff9fcf', pat: 'stripe', icon: 'bpad', tier: 11, bossOnly: 1, ch: 10, desc: tt('chapters/ch10.169') },
    p10_lens: { slot: 'lens', acc: 1, name: tt('chapters/ch10.170'), rar: 4, atk: 26, crit: 0.095, hp: 206, cd: 0.4, color: '#ffb43c', icon: 'lens', tier: 11, bossOnly: 1, ch: 10, desc: tt('chapters/ch10.171') },
    p10_shoes: { slot: 'shoes', name: tt('chapters/ch10.172'), rar: 4, def: 17, spd: 0.42, color: '#ffffff', icon: 'shoes', tier: 11, bossOnly: 1, ch: 10, desc: tt('chapters/ch10.173') },
    p10_album: { slot: 'bag', name: tt('chapters/ch10.174'), rar: 4, atk: 25, mp: 189, crit: 0.095, color: '#b48af0', icon: 'bag', tier: 11, bossOnly: 1, ch: 10, desc: tt('chapters/ch10.175') },
    p10_glove: { slot: 'glove', acc: 1, name: tt('chapters/ch10.176'), rar: 4, atk: 53, def: 24, aspd: 0.15, color: '#ffd84a', icon: 'glove', tier: 11, bossOnly: 1, ch: 10, desc: tt('chapters/ch10.177') },
    toy_cam10: { slot: 'btoy', bori: 1, name: tt('chapters/ch10.178'), rar: 4, bdmg: 1.58, icon: 'cam10', tier: 11, bossOnly: 1, ch: 10, desc: tt('chapters/ch10.179') },
  },
  book: { k: 'photo10', name: tt('chapters/ch10.180'), txt: tt('chapters/ch10.181'), mul: 1.12 },
  hair: { k: 'firework', name: tt('chapters/ch10.182'), H: '#5a3a9a', h: '#ff9fe0', need: 'ch10', cond: tt('chapters/ch10.183') },
  ach: [
    { id: 'ev10m', t: tt('chapters/ch10.184'), d: tt('chapters/ch10.185'), tier: 2, v: pd => pd.ch10 && (pd.ch10.cleared || (pd.ch10.seen || {})[CH_Z0[10] + 3]) ? 1 : 0, g: 1 },
    { id: 'ev10', t: tt('chapters/ch10.186'), d: tt('chapters/ch10.187'), tier: 4, v: pd => (pd.ch10 && pd.ch10.cleared) || 0, g: 1 },
    { id: 'ev10x5', t: tt('chapters/ch10.188'), d: tt('chapters/ch10.189'), tier: 4, v: pd => (pd.ch10 && pd.ch10.cleared) || 0, g: 5 },
  ],
  cut: { scenes: ['a10gate', 'a10magic', 'a10safari', 'a10euro', 'a10album'], draw: drawLand10, actors: drawLand10Actors },
  story: { prologue: [tt('chapters/ch10.190'), CH10_PROLOGUE], stages: { 1: [tt('chapters/ch10.191'), CH10_MAGIC], 2: [tt('chapters/ch10.192'), CH10_SAFARI], 3: [tt('chapters/ch10.193'), CH10_EURO] }, mid: { 3: [tt('chapters/ch10.232'), CH10_FAKE, 'fake'] }, ending: [tt('chapters/ch10.186'), CH10_ENDING] },
  end: { stats: lv => tt('chapters/ch10.194', { lv }), again: tt('chapters/ch10.195') }
});

// ---------- 보정 희수 (마지막 보스 2단계) ----------
/** 직업마다 따라 던지는 물건 */
const COPY10 = { dev: 'keycap', career: 'card', cheer: 'baseball', bride: 'heart', fish: 'water', mind: 'star10' };
/** 내 기술 이름 그대로 */
const skName10 = id => { const F = jobForm(G.pd, id); return (F && F.name) || SKILLS[id].name; };
/** 체력이 절반 되면 보정 희수로. 절반 아래로는 변하기 전까지 안 깎임(한 방에 2단계를 건너뛰지 않게), 내 필살기가 끝난 뒤에 */
function half10(e) {
  if (e.form10) return false; e.hpMin = e.maxHp * 0.5; if (e.hp > e.hpMin || G.ult || G.state !== 'play') return false;
  const C = G.pd.ch10, first = C && !(C.seen && C.seen.fake); e.hpMin = 0; fake10Start(e, first); if (!first) return true;
  C.seen = C.seen || {}; C.seen.fake = 1; saveGame();
  playCut(CH10_FAKE, () => { G.state = 'play'; showHUD(true); playBgm('boss'); G.P.inv = Math.max(G.P.inv, 1.8); e.talk10 = 0; e.st = 'roam'; e.stT = 1.6; G.fx.push({ k: 'snap10', t: 0, dur: 0.6 }); G.shake = 6; banner(tt('chapters/ch10.233'), tt('chapters/ch10.196'), 'boss'); sfx('boss'); });
  return true;
}
function fake10Start(e, quiet) {
  const j = jobOf(G.pd), W = G.world; clearWarn10(); e.base10 = { m: e.m, r: e.r, h: e.h, w: e.w, col: e.col }; e.form10 = 1; e.st = 'talk'; e.talk10 = 1; e.stT = 5.2; e.cyc = -1; e.hopY = 0; e.stun = 0; e.root10 = 0; e.m = Object.assign({}, e.m, { name: tt('chapters/ch10.196') }); e.r = 15; e.h = 34; e.w = 22; e.col = '#ff9fd0'; e.col10 = JF_COL[j] || ['#ff7ab8', '#ffffff']; e.x = clamp(e.x, 60, W.W - 60); e.y = clamp(e.y, o9Top() + 20, W.H - 60); e.mir10 = { img: d10BigMirror(), x: Math.round(e.x), y: Math.round(e.y) }; W.decor.push(e.mir10); e.y = Math.min(W.H - 50, e.y + 14);
  for (const m of G.enemies) if (!m.boss && !m.dead) dealDamage(m, m.maxHp * 2, { trueDmg: 1, noCrit: 1 }); G.projs = G.projs.filter(p => !p.enemy); G.shake = 12; sfx('boss'); burst(e.x, e.y - 20, '#dcefff', 40, 170); G.fx.push({ k: 'snap10', t: 0, dur: 0.6 }); if (quiet) return;
  const say = /** @type {[number, Function][]} */ ([[0.5, () => bubble(e, tt('chapters/ch10.197'), 2)], [2.5, () => { const B = G.bori; if (B) { B.x = G.P.x + (e.x > G.P.x ? 16 : -16); B.y = G.P.y + 3; word(B.x, B.y - 26, tt('chapters/ch10.198'), '#ff5a5a', 2.1); B.jump = 1.5; G.fx.push({ k: 'sat10', ent: B, face: e.x > B.x ? 1 : -1, t: 0, dur: 1.7 }); G.shake = 6; sfx('bark'); } }], [4.1, () => bubble(G.P, tt('chapters/ch10.199'), 2.2)]]); let i = 0;
  G.fx.push({ k: 'mgr10', t: 0, dur: 6, onTick(f) { if (e.dead) return; while (i < say.length && f.t > say[i][0]) say[i++][1](); } });
}
function fake10(e, dt, sp) {
  const P = G.P, C = e.col10[0], pj = COPY10[jobOf(G.pd)] || 'nag'; const go = (s) => { const x0 = e.x, y0 = e.y; moveToward(e, P.x, P.y, s, dt); const dx = e.x - x0, dy = e.y - y0; e.mv10 = Math.hypot(dx, dy) > 0.01; if (e.mv10) e.dir10 = Math.abs(dx) > Math.abs(dy) * 1.1 ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };
  const face = () => { e.mv10 = false; e.dir10 = Math.abs(P.x - e.x) > Math.abs(P.y - e.y) ? (P.x > e.x ? 'right' : 'left') : P.y > e.y ? 'down' : 'up'; }; if (e.atk10 > 0) e.atk10 -= dt;
  const name = id => { word(e.x, e.y - 48, skName10(id), C, 1.8); sfx('select'); };
  if (e.st === 'talk') { face(); if (e.stT <= 0) { e.talk10 = 0; e.st = 'roam'; e.stT = 0.4; bubble(e, choice([tt('chapters/ch10.200'), tt('chapters/ch10.201')]), 1.8); } return; }
  if (e.st === 'roam') { if (Math.hypot(P.x - e.x, P.y - e.y) > 34) go(sp * 2.1); else face();
    if (e.stT <= 0) { e.cyc++; const pat = ['smash', 'nag', 'flash', 'cheese', 'smash', 'nag', 'ult'][e.cyc % 7]; e.st = pat; e.shT = 0; face();
      if (pat === 'smash') { e.n = 2; e.stT = 0; }
      if (pat === 'nag') { e.n = 4; e.stT = 1.9; e.shT = 0.35; name('nag'); }
      if (pat === 'flash') { e.stT = 0.95; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 88, t: 0, dur: 0.95 }); name('flash'); }
      if (pat === 'cheese') cheese10(e, 2.2, { ok() { bubble(e, tt('chapters/ch10.202'), 1.8); } });
      if (pat === 'ult') { e.stT = 4.2; e.shT = 1.1; e.n = 9; name('menhera'); G.shake = 8; bubble(e, tt('chapters/ch10.203'), 1.6); sfx('ult'); } } return; }
  face();
  if (e.st === 'smash' && e.stT <= 0) { if (e.n-- > 0) { const a = Math.atan2(P.y - e.y, P.x - e.x), x = e.x, y = e.y - 6; if (e.n === 1) name('smash'); e.atk10 = 0.8; e.stT = 0.82; G.fx.push({ k: 'hot9', x, y, a, w: 0.75, len: 92, t: 0, dur: 0.7, onEnd() { if (e.dead) return; e.atk10 = 0.25; G.shake = 6; sfx('smash'); for (let i = 0; i < 12; i++) burst(x + Math.cos(a + rand(-0.6, 0.6)) * rand(20, 86), y + Math.sin(a + rand(-0.6, 0.6)) * rand(20, 86), i % 2 ? C : '#ffffff', 2, 70); const an = Math.atan2(P.y - 6 - y, P.x - x), d = Math.hypot(P.x - x, P.y - 6 - y); if (d < 96 && Math.abs(Math.atan2(Math.sin(an - a), Math.cos(an - a))) < 0.8) hurtPlayer(e.atk * 1.5, e); } }); return; } }
  if (e.st === 'nag') { e.shT -= dt; if (e.n > 0 && e.shT <= 0) { e.n--; e.shT = 0.36; e.atk10 = 0.2; const a = Math.atan2(P.y - e.y, P.x - e.x); for (let i = -2; i <= 2; i++) { shootAt(e, pj, a + i * 0.2 + (e.n % 2 ? 0.1 : 0), 112); G.projs[G.projs.length - 1].col = e.col10[i & 1 ? 0 : 1]; } sfx('pop'); } }
  if (e.st === 'flash' && e.stT <= 0) o9Slam(e, 88, 1.5, C);
  if (e.st === 'ult') { e.shT -= dt; if (e.n > 0 && e.shT <= 0) { e.n--; e.shT = 0.3; const L = [o9In(P.x + rand(-20, 20), P.y + rand(-16, 16)), o9In(P.x + rand(-110, 110), P.y + rand(-80, 80))]; boom10(e, L, 38, 0.8, 1.35, C); if (e.n % 3 === 0) for (let i = 0; i < 10; i++) { shootAt(e, pj, i * 0.628 + e.n, 90); G.projs[G.projs.length - 1].col = C; } } }
  if (e.stT <= 0) { e.st = 'roam'; e.stT = 0.95; }
}
