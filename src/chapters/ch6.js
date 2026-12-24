// ===================== 6장 · 신혼여행 대작전 (12/4 사용자 「에피소드 6 신혼여행: 공항>비행기 · 런던 · 파리 · 피렌체 · 로마」) =====================
// 스테이지 5개(ZONES 20~24): 공항 · 런던 · 파리 · 피렌체 · 로마. 보리는 캐리어에 숨어 따라옴(필드에서 같이 싸움).
// 이야기: 수하물 중량 초과(낚싯대 = 「셀카봉」) → 기내식 두 개·14시간 낚시 방송 → 런던 비·뒤집힌 우산·템스강 손맛 「빼.」
//   → 파리 망한 인생샷 「다리 길게!!」 → 피렌체 1kg 티본·463계단 헥헥 → 로마 트레비 분수 소원 「월척…」 → 진짜 소원 → 집, 카드값.
// 이 파일 = 6장 전부, 맨 아래 regChapter 로 등록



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
import { skyGrad } from '../draw/scenery.js';
import { tt } from '../sys/i18n.js';

// ---------- 컷신 장면 ----------
function t6Band(SW, y0, y1, cols) { skyGrad(SW, y0, y1, cols); } // 12/23 띠가 보이지 않게 점을 섞음 (draw/scenery.js)
function t6Rain(SW, SH, T) { ctx.fillStyle = 'rgba(200,220,255,0.55)'; for (let i = 0; i < 70; i++) { const x = ((i * 47 + T * 30) % (SW + 20)) - 10, y = ((i * 31 + T * 220) % (SH + 20)) - 10; ctx.fillRect(Math.round(x), Math.round(y), 1, 4); } }
function drawTripCut(SW, SH, mid, gy, T, mode) {
  const K = CUTK;
  if (mode === 'tairport') {
    // 인천공항 출국장: 큰 유리창 너머 활주로·비행기 · 출발 안내판 · 반짝이는 바닥
    fr(0, 0, SW, gy - 4, '#dfe6ee'); fr(0, 6, SW, 2, '#b8c4d0');
    const wy = 14, wh = gy - 40; t6Band(SW, wy, wy + wh, ['#8fd0ff', '#a8dcff', '#cfeaff']); for (let x = 0; x < SW; x += 34) fr(x, wy, 3, wh, '#8a96a8'); fr(0, wy + wh - 8, SW, 8, '#7a8698');
    const px = ((T * 14) % (SW + 120)) - 60, py = wy + wh - 22 - Math.max(0, ((T * 14) % (SW + 120)) - SW * 0.5) * 0.25;
    fr(px, py, 40, 7, '#2b1b24'); fr(px + 1, py + 1, 38, 5, '#ffffff'); fr(px + 30, py - 7, 7, 8, '#2b1b24'); fr(px + 31, py - 6, 5, 7, '#6fb8ff'); fr(px + 12, py + 4, 16, 3, '#2b1b24'); for (let i = 0; i < 5; i++) fr(px + 6 + i * 5, py + 2, 2, 2, '#3a78c0');
    const bx = Math.round(mid - 60 * K); fr(bx - 1, wy + 4, 62, 24, '#2b1b24'); fr(bx, wy + 5, 60, 22, '#1e2230'); for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) if ((c + r + Math.floor(T * 2)) % 7) fr(bx + 3 + c * 6, wy + 8 + r * 5, 4, 2, c < 3 ? '#ffd84a' : '#ffe9a0');
    fr(0, gy - 4, SW, SH - gy + 4, '#e8ecf2'); for (let x = 0; x < SW; x += 16) fr(x, gy - 4, 1, SH - gy + 4, '#c8d0dc'); for (let y = gy + 6; y < SH; y += 12) fr(0, y, SW, 1, '#c8d0dc');
  } else if (mode === 'tplane') {
    // 비행기 안: 동그란 창 너머 구름 · 좌석 머리받이 · 통로
    fr(0, 0, SW, SH, '#efe6d8'); fr(0, 0, SW, 10, '#d8cfc0'); fr(0, 10, SW, 2, '#b8ae9e');
    for (let x = 14; x < SW; x += 46) { pc(x + 10, gy - 52, 12, '#2b1b24'); pc(x + 10, gy - 52, 11, '#cfd8e0'); pc(x + 10, gy - 52, 9, '#8fd0ff'); const o = Math.round(((T * 12 + x) % 16) - 8); fr(x + 6 + o, gy - 50, 9, 3, '#ffffff'); fr(x + 8 + o, gy - 52, 5, 2, '#ffffff'); }
    fr(0, gy - 4, SW, SH - gy + 4, '#5a6a88'); for (let y = gy; y < SH; y += 8) fr(0, y, SW, 1, '#4a5a78');
    for (let x = 4; x < SW; x += 40) { fr(x, gy - 28, 30, 30, '#2b1b24'); fr(x + 1, gy - 27, 28, 28, '#3a5a9a'); fr(x + 6, gy - 30, 18, 6, '#2b1b24'); fr(x + 7, gy - 29, 16, 4, '#e8e8f0'); }
  } else if (mode === 'tlondon') {
    // 런던: 비 오는 회색 하늘 · 시계탑 · 다리 · 빨간 2층 버스 · 빨간 공중전화 부스
    t6Band(SW, 0, gy - 2, ['#6a7482', '#7a8492', '#8c96a4', '#a0a8b4']);
    const tx = Math.round(mid + 60 * K); fr(tx - 1, gy - 120, 22, 116, '#2b1b24'); fr(tx, gy - 119, 20, 115, '#b8a070'); for (let y = gy - 110; y < gy - 8; y += 8) fr(tx, y, 20, 1, '#8a7650');
    pc(tx + 10, gy - 96, 8, '#2b1b24'); pc(tx + 10, gy - 96, 7, '#f4ead0'); const ha = T * 0.5; pxLine(tx + 10, gy - 96, Math.round(tx + 10 + Math.cos(ha) * 5), Math.round(gy - 96 + Math.sin(ha) * 5), '#2b1b24'); pxLine(tx + 10, gy - 96, tx + 10, gy - 101, '#2b1b24');
    for (let i = 0; i < 9; i++) fr(tx + 10 - i, gy - 128 + i, i * 2 + 1, 1, '#2b1b24'); fr(tx + 9, gy - 136, 2, 8, '#2b1b24');
    fr(0, gy - 22, SW, 6, '#2b1b24'); fr(0, gy - 21, SW, 4, '#8a96a8'); for (let x = 0; x < SW; x += 14) fr(x, gy - 18, 2, 14, '#6a7482');
    fr(0, gy - 4, SW, SH - gy + 4, '#5a6270'); for (let i = 0; i < 12; i++) fr((i * 61) % SW, gy + 6 + (i * 13) % (SH - gy - 8), 14, 2, '#8a96b4');
    const bx = Math.round(mid - 170 * K + ((T * 10) % 60)); fr(bx, gy - 38, 64, 34, '#2b1b24'); fr(bx + 1, gy - 37, 62, 32, '#e8414f'); for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) fr(bx + 4 + c * 10, gy - 34 + r * 13, 7, 7, '#cfeaff'); pc(bx + 12, gy - 4, 5, '#2b1b24'); pc(bx + 50, gy - 4, 5, '#2b1b24');
    const kx = Math.round(mid + 112 * K); fr(kx, gy - 40, 16, 38, '#2b1b24'); fr(kx + 1, gy - 39, 14, 36, '#e8414f'); for (let r = 0; r < 4; r++) fr(kx + 3, gy - 34 + r * 7, 10, 5, '#cfeaff'); fr(kx + 1, gy - 39, 14, 3, '#a8222e');
  } else if (mode === 'tparis') {
    // 파리 해 질 녘: 노을 · 에펠탑(철골 격자) · 센강 · 가로등
    t6Band(SW, 0, gy - 2, ['#5a4a9a', '#a060a8', '#ff8a9a', '#ffb88a', '#ffd8a0']); pc(mid - 70 * K, gy - 30, 12, '#fff0b0');
    const ex = Math.round(mid + 40 * K), top = gy - 140;
    t6Eiffel(ex, gy - 4, 136, T);
    fr(0, gy - 4, SW, SH - gy + 4, '#c8b898'); for (let y = gy; y < SH; y += 8) for (let x = (y / 8) % 2 ? 0 : 6; x < SW; x += 12) fr(x, y, 11, 1, '#b0a080');
    for (const lx of [Math.round(mid - 110 * K), Math.round(mid + 120 * K)]) { fr(lx, gy - 54, 3, 50, '#2b1b24'); fr(lx - 4, gy - 60, 11, 7, '#2b1b24'); fr(lx - 3, gy - 59, 9, 5, '#fff0a0'); }
  } else if (mode === 'tflor') {
    // 피렌체: 주황 노을 · 붉은 기와지붕 · 두오모(커다란 붉은 돔) · 종탑
    t6Band(SW, 0, gy - 2, ['#ff9a6a', '#ffb87a', '#ffd08a', '#ffe0a8']);
    const dx = Math.round(mid + 30 * K), dy = gy - 46; fr(dx - 30, dy, 60, 42, '#2b1b24'); fr(dx - 29, dy + 1, 58, 40, '#f0e6d0'); for (let i = 0; i < 5; i++) fr(dx - 26 + i * 12, dy + 8, 6, 14, '#5a8a5a');
    for (let y = 0; y < 34; y++) { const w = Math.round(Math.sqrt(Math.max(0, 34 * 34 - (34 - y) * (34 - y))) * 0.85); fr(dx - w - 1, dy - 34 + y, w * 2 + 2, 1, '#2b1b24'); fr(dx - w, dy - 34 + y, w * 2, 1, y % 5 ? '#d0603a' : '#b04a2a'); }
    for (const k of [-0.5, 0, 0.5]) pxLine(dx + Math.round(k * 26), dy, dx + Math.round(k * 6), dy - 32, '#f4ead8');
    fr(dx - 4, dy - 44, 8, 10, '#2b1b24'); fr(dx - 3, dy - 43, 6, 9, '#f0e6d0'); fr(dx - 1, dy - 50, 2, 6, '#ffd84a');
    const bt = Math.round(mid - 70 * K); fr(bt, gy - 110, 18, 106, '#2b1b24'); fr(bt + 1, gy - 109, 16, 105, '#f0e6d0'); for (let y = gy - 100; y < gy - 10; y += 14) { fr(bt + 1, y, 16, 3, '#5a8a5a'); fr(bt + 6, y + 5, 6, 6, '#3a2a2a'); }
    for (let i = 0; i < 10; i++) { const x = (i * 43) % SW, w = 30 + (i * 7) % 16; fr(x, gy - 18, w, 14, '#2b1b24'); fr(x + 1, gy - 17, w - 2, 5, '#d0603a'); fr(x + 1, gy - 12, w - 2, 8, '#f4e0c0'); fr(x + 6, gy - 10, 4, 4, '#7a5a3a'); }
    fr(0, gy - 4, SW, SH - gy + 4, '#c8a888'); for (let y = gy + 2; y < SH; y += 6) fr(0, y, SW, 1, '#b08a6a');
  } else if (mode === 'trome') {
    // 로마 트레비 분수: 하얀 궁전 벽 · 기둥 · 가운데 조각상 · 청록 물 · 반짝이는 동전
    t6Band(SW, 0, 30, ['#8fd0ff', '#a8dcff']);
    fr(0, 30, SW, gy - 34, '#f0e8d8'); for (let x = 6; x < SW; x += 26) { fr(x, 40, 8, gy - 60, '#d8ccb4'); fr(x - 2, 38, 12, 3, '#c8bca4'); } fr(0, 30, SW, 6, '#d8ccb4');
    t6Trevi(Math.round(mid), gy, T);
    fr(0, gy - 20, SW, 16, '#2b1b24'); fr(0, gy - 19, SW, 14, '#3ac0c0'); for (let i = 0; i < 16; i++) { const x = (i * 37 + Math.round(Math.sin(T + i) * 3)) % SW; fr(x, gy - 16 + (i % 3) * 4, 6, 1, '#9ff0f0'); if ((Math.floor(T * 3) + i) % 5 === 0) fr(x + 2, gy - 12, 2, 2, '#ffd84a'); }
    fr(0, gy - 4, SW, SH - gy + 4, '#d8ccb4'); for (let y = gy; y < SH; y += 8) for (let x = (y / 8) % 2 ? 0 : 7; x < SW; x += 14) fr(x, y, 13, 1, '#c0b49c');
  } else if (mode === 'thome') {
    // 다시 우리 집 (저녁): 창밖 노을 · 소파 · 풀어 놓은 캐리어
    fr(0, 0, SW, gy - 4, '#f6ead8'); for (let x = 0; x < SW; x += 24) fr(x, 0, 1, gy - 4, '#ecdcc6');
    const wx = Math.round(mid + 50 * K), wy = gy - 72; fr(wx - 1, wy - 1, 50, 36, '#2b1b24'); for (let y = 0; y < 34; y++) fr(wx, wy + y, 48, 1, ['#6a4a9a', '#c060a0', '#ff8a8a', '#ffb87a'][Math.floor(y / 9)]); fr(wx + 23, wy, 2, 34, '#2b1b24'); for (let i = 0; i < 5; i++) fr(wx + 3 + i * 9, wy + 24 - (i % 2) * 4, 6, 10 + (i % 2) * 4, '#4a3058');
    const sx = Math.round(mid - 112 * K); fr(sx, gy - 28, 80, 26, '#2b1b24'); fr(sx + 1, gy - 27, 78, 10, '#ff9fcf'); fr(sx + 1, gy - 17, 78, 12, '#e8709f'); fr(sx + 1, gy - 34, 8, 30, '#2b1b24'); fr(sx + 2, gy - 33, 6, 28, '#e8709f'); fr(sx + 71, gy - 34, 8, 30, '#2b1b24'); fr(sx + 72, gy - 33, 6, 28, '#e8709f');
    fr(0, gy - 4, SW, SH - gy + 4, '#d8b088'); for (let y = gy; y < SH; y += 7) fr(0, y, SW, 1, '#c49a70');
  }
  if (mode === 'tlondon') t6Rain(SW, SH, T);
}
/** 에펠탑: 안으로 휜 다리 · X 자 철골 · 전망대 두 층 · 아래 아치 (12/23 — 예전엔 가로줄 낙서 같았음) */
function t6Eiffel(x, y1, h, T) {
  const D = '#3a2a3a', M = '#6a4a58', L = '#a8788a', hw = k => 1.5 + Math.pow(k, 2.3) * h * 0.3; // k 0 꼭대기 ~ 1 바닥
  for (let i = 0; i <= h; i++) { const k = i / h, w = Math.round(hw(k)), y = y1 - h + i; if (k < 0.62) { fr(x - w, y, w * 2 + 1, 1, M); fr(x - w, y, 1, 1, D); fr(x + w, y, 1, 1, D); }
    else { const t = Math.round(5 + (k - 0.62) * 24); fr(x - w, y, t, 1, M); fr(x + w - t + 1, y, t, 1, M); fr(x - w, y, 1, 1, D); fr(x - w + t - 1, y, 1, 1, D); fr(x + w, y, 1, 1, D); fr(x + w - t + 1, y, 1, 1, D); } }
  for (let i = 8; i < h * 0.6; i += 5) { const w = Math.round(hw(i / h)), y = y1 - h + i; pxLine(x - w, y, x + w, y + 5, D); pxLine(x + w, y, x - w, y + 5, D); }
  for (let i = Math.round(h * 0.66); i < h - 6; i += 7) for (const m of [-1, 1]) { const k = i / h, w = hw(k), t = 5 + (k - 0.62) * 24, w2 = hw((i + 7) / h), t2 = 5 + ((i + 7) / h - 0.62) * 24, y = y1 - h + i; pxLine(Math.round(x + m * w), y, Math.round(x + m * (w2 - t2)), y + 7, D); pxLine(Math.round(x + m * (w - t)), y, Math.round(x + m * w2), y + 7, D); }
  for (const [k, e, t] of [[0.36, 3, 4], [0.62, 4, 5]]) { const w = Math.round(hw(k)) + e, y = Math.round(y1 - h + h * k); fr(x - w - 1, y - 1, w * 2 + 3, t + 2, D); fr(x - w, y, w * 2 + 1, t, L); for (let i = -w + 1; i < w; i += 3) fr(x + i, y + 1, 1, t - 2, D); }
  const ay = Math.round(y1 - h * 0.34), aw = Math.round(hw(0.66)) - 2; for (let a = 0; a <= 40; a++) { const q = Math.PI * a / 40, px = Math.round(x - Math.cos(q) * (aw + 5)), py = Math.round(ay + 16 - Math.sin(q) * 14); fr(px, py, 1, 2, D); }
  fr(x - 1, y1 - h - 12, 3, 12, D); fr(x, y1 - h - 20, 1, 9, D); if (Math.floor(T * 2) % 2) pc(x, y1 - h - 20, 1, '#ffd84a'); for (let i = 0; i < 14; i++) if ((Math.floor(T * 3) + i * 5) % 7 === 0) { const k = 0.1 + i * 0.065; fr(Math.round(x + (i % 2 ? 1 : -1) * hw(k) * 0.7), Math.round(y1 - h + h * k), 1, 1, '#fff0a0'); }
}
/** 트레비 분수: 삼각 지붕 · 둥근 벽감 속 조각상 · 돌 위로 흐르는 물 */
function t6Trevi(x, gy, T) {
  const y = gy - 20; for (let i = 0; i < 16; i++) { const w = 6 + i * 3; fr(x - w, y - 92 + i, w * 2, 1, i < 2 || i > 14 ? '#b8a888' : '#efe6d2'); fr(x - w - 1, y - 92 + i, 2, 1, '#2b1b24'); fr(x + w - 1, y - 92 + i, 2, 1, '#2b1b24'); } pc(x, y - 82, 4, '#c8b894');
  fr(x - 52, y - 76, 104, 6, '#2b1b24'); fr(x - 51, y - 75, 102, 4, '#d8ccb4'); fr(x - 48, y - 70, 96, 62, '#f4ecdc'); for (const dx of [-44, -26, 20, 38]) { fr(x + dx, y - 70, 7, 60, '#2b1b24'); fr(x + dx + 1, y - 70, 5, 60, '#e4d8c0'); fr(x + dx + 2, y - 70, 1, 60, '#fffaf0'); fr(x + dx - 1, y - 70, 9, 3, '#c8b894'); }
  for (let i = 0; i < 44; i++) { const w = i < 14 ? Math.round(Math.sqrt(196 - (14 - i) * (14 - i))) : 14; fr(x - w - 1, y - 60 + i, w * 2 + 2, 1, '#2b1b24'); fr(x - w, y - 60 + i, w * 2, 1, i < 18 ? '#a89878' : '#b8a888'); }
  const S = '#fffdf6', d = '#d0c4ac'; pc(x, y - 47, 4, '#2b1b24'); pc(x, y - 47, 3, S); fr(x - 1, y - 46, 3, 3, d); fr(x - 6, y - 43, 12, 14, '#2b1b24'); fr(x - 5, y - 42, 10, 12, S); fr(x + 2, y - 41, 2, 10, d); pxLine(x - 5, y - 40, x - 11, y - 33, S, 2); pxLine(x + 5, y - 41, x + 11, y - 47, S, 2); fr(x + 11, y - 56, 1, 26, '#8a7a5a'); fr(x + 9, y - 56, 5, 1, '#8a7a5a'); fr(x + 9, y - 58, 1, 3, '#8a7a5a'); fr(x + 13, y - 58, 1, 3, '#8a7a5a'); fr(x - 6, y - 30, 12, 10, '#2b1b24'); fr(x - 5, y - 30, 10, 9, '#e8dec8'); for (let i = 0; i < 4; i++) fr(x - 4 + i * 3, y - 29, 1, 8, d);
  for (const [dx, dy, r] of [[-26, -8, 9], [-12, -13, 9], [4, -12, 10], [20, -8, 9], [32, -4, 6], [-36, -4, 6]]) { pc(x + dx, y + dy, r, '#2b1b24'); pc(x + dx, y + dy, r - 1, '#d8ccb4'); pc(x + dx - 2, y + dy - 3, Math.max(1, r - 5), '#f4ecdc'); }
  for (let i = 0; i < 5; i++) { const wx = x - 22 + i * 10, w = 4 + (i % 2) * 2; for (let k = 0; k < 20; k++) fr(wx, y - 18 + k + (i % 2) * 3, w, 1, (k + Math.floor(T * 14) + i) % 5 < 2 ? '#ffffff' : '#9fe8f0'); }
}
function t6Case(x, y, open, rod, T) {
  fr(x - 13, y - 22, 26, 22, '#2b1b24'); fr(x - 12, y - 21, 24, 20, '#6fb8ff'); fr(x - 12, y - 14, 24, 1, '#3a78c0'); fr(x - 12, y - 7, 24, 1, '#3a78c0'); fr(x - 9, y - 18, 5, 3, '#ffd84a');
  fr(x - 4, y - 27, 8, 5, '#2b1b24'); fr(x - 3, y - 26, 6, 3, '#a0a6b0'); pc(x - 8, y + 1, 2, '#2b1b24'); pc(x + 8, y + 1, 2, '#2b1b24');
  if (open) { fr(x - 13, y - 34, 26, 12, '#2b1b24'); fr(x - 12, y - 33, 24, 10, '#3a78c0'); fr(x - 10, y - 31, 20, 6, '#cfeaff'); }
  if (rod) for (let i = 0; i < 3; i++) { pxLine(x - 6 + i * 5, y - 22, x - 14 + i * 9, y - 60 + i * 4, '#3a3a46'); fr(x - 7 + i * 5, y - 25, 3, 4, '#c98a3a'); }
}
function drawTripActors(A, mid, gy, T) {
  const K = CUTK;
  if (A.case6) { const x = Math.round(mid + A.case6.x * K); shadow(x, gy, 14); t6Case(x, gy, A.case6.open, A.case6.rod, T); }
  if (A.umb && A.hee) { const hx = Math.round(mid + A.hee.x * K), hy = gy - 30, inv = A.umb.inv, w = Math.round(Math.sin(T * 9) * (inv ? 2 : 0));
    pxLine(hx + 6, gy - 10, hx + 6, hy, '#2b1b24'); for (let i = -13; i <= 13; i++) { const h = Math.round(Math.sqrt(Math.max(0, 169 - i * i)) * 0.52), X = hx + 6 + i + w, c = Math.abs(i) % 8 < 5 ? '#ff7ab8' : '#ffffff'; if (inv) { fr(X, hy - 8, 1, h + 2, '#2b1b24'); fr(X, hy - 7, 1, Math.max(0, h), c); } else { fr(X, hy - h - 1, 1, h + 2, '#2b1b24'); fr(X, hy - h, 1, Math.max(0, h), c); } }
    if (inv) for (let i = 0; i < 3; i++) fr(hx - 4 + i * 8, hy - 8 + Math.round(Math.sin(T * 7 + i) * 2), 1, 3, '#9fd0ff'); }
  if (A.tray) for (const dx of [A.hus ? A.hus.x : 26]) { const x = Math.round(mid + dx * K) + 20; fr(x - 1, gy - 13, 3, 14, '#2b1b24'); fr(x - 6, gy, 13, 2, '#2b1b24'); fr(x - 12, gy - 20, 24, 8, '#2b1b24'); fr(x - 11, gy - 19, 22, 6, '#e8e8f0'); pc(x - 5, gy - 17, 2, '#d0603a'); pc(x + 4, gy - 17, 2, '#ffd84a'); if (A.tray > 1) { fr(x - 12, gy - 28, 24, 8, '#2b1b24'); fr(x - 11, gy - 27, 22, 6, '#e8e8f0'); pc(x - 4, gy - 25, 2, '#7ccf5a'); pc(x + 5, gy - 25, 2, '#e8414f'); } }
  if (A.photo) { const x = Math.round(mid + A.photo.x * K), y = gy - 52 + Math.round(Math.sin(T * 2) * 2); fr(x - 14, y - 16, 28, 32, '#2b1b24'); fr(x - 13, y - 15, 26, 30, '#ffffff'); fr(x - 11, y - 13, 22, 20, '#a8dcff'); ctx.save(); ctx.translate(x, y - 3); ctx.rotate(0.18); fr(-6, -4, 12, 14, '#2b1b24'); fr(-5, -3, 10, 12, '#ff9fcf'); fr(-3, -8, 6, 5, '#2b1b24'); fr(-2, -7, 4, 3, '#ffdcc2'); ctx.restore(); fr(x - 11, y + 5, 22, 2, '#2b1b24'); if (Math.floor(T * 3) % 2) { fr(x - 9, y - 11, 3, 3, '#ff4d6d'); } }
  if (A.steak && A.hus) { const x = Math.round(mid + A.hus.x * K) - 20; for (const d of [-11, 9]) fr(x + d, gy - 14, 3, 16, '#2b1b24'); fr(x - 16, gy - 17, 32, 4, '#2b1b24'); fr(x - 15, gy - 16, 30, 2, '#c98a5a'); fr(x - 14, gy - 22, 28, 6, '#2b1b24'); fr(x - 13, gy - 21, 26, 4, '#ffffff'); const n = A.steak === 2 ? 3 : 10; fr(x - n, gy - 26, n * 2, 5, '#2b1b24'); fr(x - n + 1, gy - 25, n * 2 - 2, 3, '#a8422e'); if (n > 3) { fr(x - 2, gy - 25, 2, 3, '#f4ead8'); fr(x - 5, gy - 25, 8, 1, '#f4ead8'); } }
  if (A.coin) { const p = clamp((T - A.coin.t0) / 1.0, 0, 1), sx = mid + (A.hus ? A.hus.x : 26) * K, ex = mid, x = Math.round(lerp(sx, ex, p)), y = Math.round(gy - 14 - Math.sin(p * Math.PI) * 40 + p * 8); if (p < 1) { pc(x, y, 2, '#2b1b24'); fr(x - 1, y - 1, 2, 2, '#ffd84a'); } else for (let i = 0; i < 4; i++) fr(ex - 6 + i * 4, gy - 12 - ((T * 20 + i * 3) % 6), 1, 1, '#ffffff'); }
}

// ---------- 이야기 ----------
// 이야기 뼈대(사용자 노선 공항 → 비행기·런던 → 파리 → 피렌체 → 로마, 12/24 다시 씀): 분 단위 계획표(A.note)를 들고 떠난 희수. 도시마다 계획은 하나씩 망하고, 좋았던 건 전부 계획표에 없던 일.
//   낚싯대 한 대는 「셀카봉」으로 인정받아 유럽을 같이 돎(10장 마지막 사진에 다시 나옴). 분수에서 건진 로마 동전은 보리 것(9장).
/** 계획표 붙이기: [글, 표시(v 했음 · x 망함 · '' 아직)] */
const plan6 = rows => { A_().note = { title: tt('chapters/ch6.185'), rows, w: 132, t0: G.time }; sfx('open'); };
const CH6_PROLOGUE = [
  { scene: 'tairport', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'down' }, hus: { x: 20 }, case6: { x: 52 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch6.186'), do() { plan6([[tt('chapters/ch6.187'), ''], [tt('chapters/ch6.188'), ''], [tt('chapters/ch6.189'), '']]); } },
      { who: 'hee', text: tt('chapters/ch6.190') },
      { who: 'hus', text: tt('chapters/ch6.191'), do() { A_().note = null; } },
      { who: 'sys', text: tt('chapters/ch6.192'), do() { const A = A_(); A.big = G.time + 0.2; A.bigText = tt('chapters/ch6.193'); A.bigCol = '#ff4d6d'; G.shake = 4; sfx('warn'); } },
      { who: 'hee', text: tt('chapters/ch6.194'), do() { A_().big = 0; A_().hee.alert = true; } },
      { who: 'sys', text: tt('chapters/ch6.195'), do() { const A = A_(); A.hee.alert = false; A.case6.open = true; A.case6.rod = true; sfx('pop'); } },
      { who: 'hus', text: tt('chapters/ch6.196') },
      { who: 'hee', text: tt('chapters/ch6.10') },
      { who: 'hus', text: tt('chapters/ch6.197') },
      { who: 'sys', text: tt('chapters/ch6.198'), do() { A_().bori = { x: 78, pose: 'sit', face: -1, y: 2, jump: true }; sfx('bark'); } },
      { who: 'hee', text: tt('chapters/ch6.199'), do() { A_().hee.shake = true; } },
      { who: 'hus', text: tt('chapters/ch6.14'), do() { A_().hee.shake = false; } },
      { who: 'hee', text: tt('chapters/ch6.200'), do() { A_().bori.jump = false; } },
      { who: 'hee', text: tt('chapters/ch6.16'), do() { A_().aura = true; A_().case6.rod = false; A_().case6.open = false; sfx('ult'); } },
      { who: 'sys', text: tt('chapters/ch6.201'), do() { const t = G.time; A_().aura = false; plan6([[tt('chapters/ch6.187'), 'x'], [tt('chapters/ch6.188'), 'x'], [tt('chapters/ch6.189'), '']]); A_().mons = [{ type: 'carrier', x: 84, y: 6, t0: t }, { type: 'passport', x: -86, y: -22, t0: t + 0.3 }, { type: 'dfbag', x: 104, y: 10, t0: t + 0.5 }]; } },
      { who: 'hee', text: tt('chapters/ch6.202'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH6_LONDON = [
  { scene: 'tplane', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -22, pose: 'idle', dir: 'down' }, hus: { x: 22 }, tray: 1 }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch6.203') },
      { who: 'hus', text: tt('chapters/ch6.20') },
      { who: 'hee', text: tt('chapters/ch6.204') },
      { who: 'sys', text: tt('chapters/ch6.205'), do() { A_().tray = 2; } },
      { who: 'hee', text: tt('chapters/ch6.206') },
      { who: 'hus', text: tt('chapters/ch6.207') },
      { who: 'sys', text: tt('chapters/ch6.208') }] },
  { dur: 0.6 },
  { scene: 'tlondon', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -24, pose: 'idle', dir: 'down' }, hus: { x: 20 }, bori: { x: -54, pose: 'sit', face: 1, y: 2 }, umb: { inv: false } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch6.209'), do() { plan6([[tt('chapters/ch6.210'), 'x'], [tt('chapters/ch6.211'), '']]); } },
      { who: 'hee', text: tt('chapters/ch6.212') },
      { who: 'sys', text: tt('chapters/ch6.213'), do() { A_().umb.inv = true; plan6([[tt('chapters/ch6.210'), 'x'], [tt('chapters/ch6.211'), 'x']]); G.shake = 3; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch6.214'), do() { A_().hee.sweat = true; } },
      { who: 'hus', text: tt('chapters/ch6.215'), do() { A_().hee.sweat = false; A_().note = null; } },
      { who: 'sys', text: tt('chapters/ch6.216'), do() { A_().umb = null; A_().awn6 = true; sfx('open'); } },
      { who: 'hee', text: tt('chapters/ch6.217'), do() { A_().sparkle = true; sfx('ding'); } },
      { who: 'sys', text: tt('chapters/ch6.218'), do() { const t = G.time; A_().sparkle = false; A_().awn6 = false; G.shake = 6; A_().mons = [{ type: 'cod', x: 88, y: 4, t0: t, sc: 1.4 }, { type: 'brolly', x: -88, y: -22, t0: t + 0.3 }]; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch6.219'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH6_PARIS = [
  { scene: 'tparis', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, hus: { x: 22 }, bori: { x: -56, pose: 'sit', face: 1, y: 2 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch6.220'), do() { plan6([[tt('chapters/ch6.221'), '']]); } },
      { who: 'hee', text: tt('chapters/ch6.222'), do() { A_().note = null; } },
      { who: 'hus', text: tt('chapters/ch6.223'), do() { A_().snap10 = G.time; } },
      { who: 'sys', text: tt('chapters/ch6.224'), do() { A_().pho10 = { k: 'paris6', w: true, t0: G.time }; sfx('open'); } },
      { who: 'hee', text: tt('chapters/ch6.225'), do() { A_().hee.alert = true; } },
      { who: 'hus', text: tt('chapters/ch6.226'), do() { A_().hee.alert = false; } },
      { who: 'hee', text: '…….', do() { A_().sparkle = true; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch6.227'), do() { A_().sparkle = false; A_().aura = true; sfx('ult'); } },
      { who: 'sys', text: tt('chapters/ch6.228'), do() { const t = G.time; A_().pho10 = null; A_().aura = false; A_().mons = [{ type: 'photo', x: 84, y: 6, t0: t }, { type: 'selfie', x: -88, y: -10, t0: t + 0.3 }, { type: 'macaron', x: 104, y: 10, t0: t + 0.5 }]; G.shake = 4; sfx('pop'); } },
      { who: 'photo6', text: tt('chapters/ch6.229') },
      { who: 'hee', text: tt('chapters/ch6.230'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH6_FLOR = [
  { scene: 'tflor', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, hus: { x: 30 }, bori: { x: -56, pose: 'sit', face: 1, y: 2 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch6.231'), do() { A_().steak = 1; plan6([[tt('chapters/ch6.232'), ''], [tt('chapters/ch6.233'), '']]); } },
      { who: 'hus', text: tt('chapters/ch6.234'), do() { A_().note = null; } },
      { who: 'sys', text: tt('chapters/ch6.235'), do() { A_().steak = 2; } },
      { who: 'hee', text: tt('chapters/ch6.236') },
      { who: 'sys', text: tt('chapters/ch6.237'), do() { A_().steak = 0; } },
      { who: 'hus', text: tt('chapters/ch6.238'), do() { A_().hee.sweat = true; } },
      { who: 'hee', text: tt('chapters/ch6.239') },
      { who: 'hus', text: tt('chapters/ch6.240') },
      { who: 'hee', text: tt('chapters/ch6.241'), do() { A_().hee.sweat = false; } },
      { who: 'hus', text: tt('chapters/ch6.242') },
      { who: 'sys', text: tt('chapters/ch6.243'), do() { const t = G.time; G.shake = 5; A_().mons = [{ type: 'stairs', x: 86, y: 6, t0: t, sc: 1.3 }, { type: 'gelato', x: -88, y: 0, t0: t + 0.3 }]; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch6.244'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH6_ROME = [
  { scene: 'trome', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, hus: { x: 24 }, bori: { x: -56, pose: 'sit', face: 1, y: 2 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch6.245'), do() { plan6([[tt('chapters/ch6.246'), '']]); } },
      { who: 'hee', text: tt('chapters/ch6.247'), do() { A_().note = null; } },
      { who: 'hus', text: tt('chapters/ch6.248'), do() { A_().coin = { t0: G.time }; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch6.249'), do() { A_().aura = true; G.shake = 4; sfx('ult'); } },
      { who: 'hus', text: tt('chapters/ch6.250'), do() { A_().aura = false; A_().coin = { t0: G.time }; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch6.251'), do() { A_().sparkle = true; } },
      { who: 'sys', text: tt('chapters/ch6.252'), do() { A_().sparkle = false; A_().coin = null; A_().bori = { x: -4, pose: 'sit', face: 1, y: 8, hold: 'coin' }; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch6.253'), do() { A_().hee.alert = true; } },
      { who: 'sys', text: tt('chapters/ch6.254'), do() { const t = G.time; A_().hee.alert = false; G.shake = 6; A_().mons = [{ type: 'gladiator', x: 88, y: 6, t0: t, sc: 1.4 }, { type: 'scooter', x: -90, y: -2, t0: t + 0.3 }]; sfx('boss'); } },
      { who: 'glad6', text: tt('chapters/ch6.255') },
      { who: 'hee', text: tt('chapters/ch6.256'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH6_ENDING = [
  { scene: 'thome', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -14, pose: 'idle', dir: 'down' }, hus: { x: 26 }, bori: { x: -40, pose: 'sit', face: 1, y: 6 }, case6: { x: 62 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch6.257'), do() { plan6([[tt('chapters/ch6.258'), 'v'], [tt('chapters/ch6.259'), 'x'], [tt('chapters/ch6.260'), 'v']]); } },
      { who: 'hee', text: tt('chapters/ch6.261') },
      { who: 'hus', text: tt('chapters/ch6.262'), do() { A_().note = null; } },
      { who: 'hee', text: tt('chapters/ch6.263'), do() { A_().sparkle = true; } },
      { who: 'hus', text: tt('chapters/ch6.264'), do() { A_().sparkle = false; } },
      { who: 'sys', text: tt('chapters/ch6.265'), do() { const A = A_(); A.big = G.time + 0.2; A.bigText = tt('chapters/ch6.266'); A.bigCol = '#ff4d6d'; G.shake = 4; sfx('warn'); } },
      { who: 'hee', text: '…….', do() { A_().big = 0; A_().hee.sweat = true; } },
      { who: 'hus', text: '…….' },
      { who: 'sys', text: tt('chapters/ch6.267'), do() { A_().hee.sweat = false; } },
      { who: 'hee', text: tt('chapters/ch6.268'), do() { A_().sparkle = true; sfx('ding'); } },
      { who: 'hus', text: tt('chapters/ch6.269') },
      { who: 'sys', text: tt('chapters/ch6.270'), do() { const A = A_(); A.sparkle = false; A.bori.hold = 'coin'; A.bori.pose = 'run'; A.bori.face = -1; A.boriGo = true; } },
      { who: 'sys', text: tt('chapters/ch6.82'), do() { const A = A_(); A.big = G.time + 0.3; A.bigText = tt('chapters/ch6.83'); A.bigCol = '#ff7ab8'; sfx('lvl'); } }],
    update(A, dt) { if (A.boriGo && A.bori) A.bori.x -= dt * 60; } },
  { dur: 1.0 }
];

// ---------- 스테이지 소품 ----------
function d6Seats() { const c = mkCanvas(42, 16), g = c.getContext('2d'); pRect(g, 0, 10, 42, 3, OK); for (let i = 0; i < 4; i++) { pRect(g, i * 10 + 1, 0, 10, 11, OK); pRect(g, i * 10 + 2, 1, 8, 9, '#3a78c0'); pRect(g, i * 10 + 2, 7, 8, 3, '#2a5a98'); } pRect(g, 3, 13, 2, 3, OK); pRect(g, 37, 13, 2, 3, OK); return c; }
function d6LugCart() { const c = mkCanvas(22, 20), g = c.getContext('2d'); pRect(g, 0, 12, 22, 4, OK); pRect(g, 1, 13, 20, 2, '#a0a6b0'); pRect(g, 18, 0, 3, 14, OK); pRect(g, 2, 3, 14, 10, OK); pRect(g, 3, 4, 12, 8, '#ff9fcf'); pRect(g, 5, 0, 10, 4, OK); pRect(g, 6, 1, 8, 3, '#ffd84a'); pCirc(g, 4, 17, 2, OK); pCirc(g, 17, 17, 2, OK); return c; }
function d6Plant() { const c = mkCanvas(16, 22), g = c.getContext('2d'); pCirc(g, 8, 7, 7, OK); pCirc(g, 8, 7, 6, '#4f9a3f'); pCirc(g, 6, 5, 3, '#7ccf5a'); pRect(g, 3, 12, 10, 10, OK); pRect(g, 4, 13, 8, 8, '#e8ecf2'); return c; }
function d6Window() { const c = mkCanvas(46, 26), g = c.getContext('2d'); pRect(g, 0, 0, 46, 26, OK); pRect(g, 1, 1, 44, 24, '#a8dcff'); pRect(g, 1, 18, 44, 7, '#8a96a8'); pRect(g, 10, 12, 22, 4, OK); pRect(g, 11, 13, 20, 2, '#ffffff'); pRect(g, 26, 8, 4, 5, OK); pRect(g, 27, 9, 2, 3, '#6fb8ff'); pRect(g, 22, 1, 2, 24, OK); return c; }
function d6Belt() { const c = mkCanvas(50, 18), g = c.getContext('2d'); pRect(g, 0, 4, 50, 12, OK); pRect(g, 1, 5, 48, 10, '#4a4e5c'); for (let x = 3; x < 48; x += 6) pRect(g, x, 6, 4, 8, '#5a5f6c'); pRect(g, 6, 0, 10, 8, OK); pRect(g, 7, 1, 8, 6, '#e8414f'); pRect(g, 28, 1, 12, 7, OK); pRect(g, 29, 2, 10, 5, '#6fb8ff'); return c; }
function d6PhoneBox() { const c = mkCanvas(14, 32), g = c.getContext('2d'); pRect(g, 0, 2, 14, 30, OK); pRect(g, 1, 3, 12, 28, '#e8414f'); pRect(g, 1, 3, 12, 3, '#a8222e'); for (let r = 0; r < 4; r++) pRect(g, 3, 8 + r * 5, 8, 4, '#cfeaff'); pRect(g, 3, 0, 8, 3, OK); return c; }
function d6Brick(col) { const c = mkCanvas(44, 40), g = c.getContext('2d'); pRect(g, 0, 4, 44, 36, OK); pRect(g, 1, 5, 42, 34, col); for (let y = 6; y < 38; y += 4) for (let x = (y / 4) % 2 ? 1 : 5; x < 42; x += 8) pRect(g, x, y, 7, 1, '#00000022'); for (let i = 0; i < 3; i++) { pRect(g, 4 + i * 13, 12, 9, 10, OK); pRect(g, 5 + i * 13, 13, 7, 8, '#ffe8a8'); } pRect(g, 17, 27, 10, 13, OK); pRect(g, 18, 28, 8, 12, '#2a3a5a'); pRect(g, 0, 0, 44, 5, OK); pRect(g, 1, 1, 42, 3, '#3a3a46'); return c; }
function d6LampPost() { const c = mkCanvas(12, 44), g = c.getContext('2d'); pRect(g, 5, 8, 3, 36, OK); pRect(g, 0, 0, 12, 9, OK); pRect(g, 1, 1, 10, 7, '#fff0a0'); pRect(g, 3, 42, 7, 2, OK); return c; }
function d6Bus() { const c = mkCanvas(52, 34), g = c.getContext('2d'); pRect(g, 0, 0, 52, 30, OK); pRect(g, 1, 1, 50, 28, '#e8414f'); for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) pRect(g, 3 + i * 10, 3 + r * 13, 7, 7, '#cfeaff'); pRect(g, 1, 14, 50, 1, '#a8222e'); pCirc(g, 10, 30, 4, OK); pCirc(g, 42, 30, 4, OK); return c; }
function d6Eiffel() { // 12/23 다시 그림: 네 다리가 휘어 모이는 철탑 · 전망대 두 층 · X 자 뼈대 · 아래 아치
  const c = mkCanvas(64, 118), g = c.getContext('2d'), I = '#a87c4e', D = '#6e4a30', L = '#d8ac74', hw = y => Math.max(1.5, 1.5 + 28 * Math.pow((y - 10) / 106, 2.3)), leg = y => Math.max(2, Math.round(3 + (y - 10) * 0.065));
  for (let y = 10; y < 116; y++) { const w = hw(y), k = leg(y), x0 = Math.round(32 - w), x1 = Math.round(32 + w); if (w < k + 1) { pRect(g, x0 - 1, y, x1 - x0 + 3, 1, OK); pRect(g, x0, y, x1 - x0 + 1, 1, y % 4 < 2 ? I : D); pRect(g, x0, y, 1, 1, L); continue; }
    for (const [a, b] of [[x0, x0 + k], [x1 - k, x1]]) { pRect(g, a - 1, y, b - a + 3, 1, OK); pRect(g, a, y, b - a + 1, 1, I); pRect(g, a, y, 1, 1, L); const q = y % (k + 2); pRect(g, a + Math.min(q, k), y, 1, 1, D); pRect(g, b - Math.min(q, k), y, 1, 1, D); }
    if (y < 86 && x1 - x0 > k * 2 + 3) { const n = x1 - x0 - k * 2 - 1, q = Math.round((y * 1.5) % n); pRect(g, x0 + k + 1 + q, y, 1, 1, D); pRect(g, x1 - k - 1 - q, y, 1, 1, D); } }
  for (const [y, e] of [[50, 3], [86, 3]]) { const w = Math.round(hw(y) + e); pRect(g, 32 - w - 1, y - 1, w * 2 + 3, 6, OK); pRect(g, 32 - w, y, w * 2 + 1, 4, L); pRect(g, 32 - w, y + 2, w * 2 + 1, 2, I); for (let x = 32 - w + 1; x < 32 + w; x += 3) pRect(g, x, y + 1, 1, 2, D); }
  for (let x = -15; x <= 15; x++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - (x * x) / 240)) * 17); pRect(g, 32 + x, 110 - h, 1, 4, OK); pRect(g, 32 + x, 111 - h, 1, 2, L); }
  pRect(g, 31, 0, 3, 11, OK); pRect(g, 32, 1, 1, 10, L); pRect(g, 28, 9, 9, 3, OK); pRect(g, 29, 10, 7, 1, L); pRect(g, 0, 114, 15, 4, OK); pRect(g, 1, 115, 13, 2, '#c8b898'); pRect(g, 49, 114, 15, 4, OK); pRect(g, 50, 115, 13, 2, '#c8b898'); return c; }
function d6Cafe() { const c = mkCanvas(26, 30), g = c.getContext('2d'); for (let y = 0; y < 8; y++) { const w = 4 + y * 3; for (let x = 0; x < w; x++) pRect(g, 13 - w / 2 + x, y, 1, 1, Math.floor(x / 3) % 2 ? '#ffffff' : '#e8414f'); } pRect(g, 1, 8, 24, 1, OK); pRect(g, 12, 8, 2, 18, OK); pRect(g, 5, 18, 16, 3, OK); pRect(g, 6, 19, 14, 1, '#f4ead8'); pRect(g, 0, 21, 5, 9, OK); pRect(g, 1, 22, 3, 3, '#3a78c0'); pRect(g, 21, 21, 5, 9, OK); pRect(g, 22, 22, 3, 3, '#3a78c0'); return c; }
function d6Flowers() { const c = mkCanvas(24, 12), g = c.getContext('2d'); pRect(g, 0, 5, 24, 7, OK); pRect(g, 1, 6, 22, 5, '#8a5a3a'); for (let i = 0; i < 6; i++) { pCirc(g, 3 + i * 4, 3, 2, ['#ff7ab8', '#ffd84a', '#e8414f'][i % 3]); pRect(g, 3 + i * 4, 4, 1, 2, '#3f8a34'); } return c; }
function d6Dome() { const c = mkCanvas(60, 54), g = c.getContext('2d'); pRect(g, 4, 30, 52, 24, OK); pRect(g, 5, 31, 50, 23, '#f0e6d0'); for (let i = 0; i < 5; i++) pRect(g, 7 + i * 10, 36, 5, 12, '#5a8a5a'); for (let y = 0; y < 26; y++) { const w = Math.round(Math.sqrt(Math.max(0, 676 - (26 - y) * (26 - y)))); pRect(g, 30 - w - 1, 6 + y, w * 2 + 2, 1, OK); pRect(g, 30 - w, 6 + y, w * 2, 1, y % 4 ? '#d0603a' : '#b04a2a'); } pRect(g, 27, 0, 6, 7, OK); pRect(g, 28, 1, 4, 6, '#f0e6d0'); return c; }
function d6Cypress() { const c = mkCanvas(12, 40), g = c.getContext('2d'); for (let y = 0; y < 34; y++) { const w = Math.round(Math.sin((y + 2) / 36 * Math.PI) * 5) + 1; pRect(g, 6 - w - 1, y, w * 2 + 2, 1, OK); pRect(g, 6 - w, y, w * 2, 1, y % 5 ? '#2f6a3a' : '#3f8a4a'); } pRect(g, 5, 34, 2, 6, OK); return c; }
function d6GelatoCart() { const c = mkCanvas(28, 26), g = c.getContext('2d'); for (let y = 0; y < 6; y++) pRect(g, 2, y, 24, 1, y % 2 ? '#ffffff' : '#7ccf5a'); pRect(g, 3, 6, 2, 8, OK); pRect(g, 23, 6, 2, 8, OK); pRect(g, 1, 13, 26, 10, OK); pRect(g, 2, 14, 24, 8, '#fff6e0'); for (let i = 0; i < 4; i++) pCirc(g, 6 + i * 5, 14, 2, ['#ff9fcf', '#ffd84a', '#9fe8ff', '#c8945a'][i]); pCirc(g, 6, 24, 2, OK); pCirc(g, 22, 24, 2, OK); return c; }
function d6Steps() { const c = mkCanvas(30, 20), g = c.getContext('2d'); for (let i = 0; i < 4; i++) { pRect(g, i * 4, 16 - i * 5, 30 - i * 4, 5, OK); pRect(g, i * 4 + 1, 17 - i * 5, 28 - i * 4, 3, i % 2 ? '#d8ccb4' : '#e8dcc4'); } return c; }
function d6Arches() { const c = mkCanvas(64, 46), g = c.getContext('2d'); pRect(g, 0, 0, 64, 46, OK); pRect(g, 1, 1, 62, 44, '#d8b888'); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const x = 4 + i * 12, y = 4 + r * 14; pRect(g, x, y + 3, 8, 9, OK); pRect(g, x + 1, y + 4, 6, 8, r === 2 ? '#7a5a3a' : '#a88858'); pCirc(g, x + 4, y + 4, 4, OK); pCirc(g, x + 4, y + 4, 3, r === 2 ? '#7a5a3a' : '#a88858'); } pRect(g, 1, 1, 62, 2, '#b89868'); return c; }
function d6Column(broken) { const h = broken ? 24 : 40, c = mkCanvas(14, h + 4), g = c.getContext('2d'); pRect(g, 0, h, 14, 4, OK); pRect(g, 1, h + 1, 12, 2, '#e8dcc4'); pRect(g, 2, broken ? 4 : 4, 10, h - 4, OK); pRect(g, 3, broken ? 5 : 5, 8, h - 5, '#f0e8d8'); pRect(g, 5, 6, 1, h - 7, '#d8ccb4'); pRect(g, 8, 6, 1, h - 7, '#d8ccb4'); if (!broken) { pRect(g, 0, 0, 14, 5, OK); pRect(g, 1, 1, 12, 3, '#e8dcc4'); } else { pRect(g, 2, 3, 4, 2, OK); pRect(g, 8, 2, 4, 3, OK); } return c; }
function d6Pine() { const c = mkCanvas(34, 40), g = c.getContext('2d'); pRect(g, 15, 14, 4, 26, OK); pRect(g, 16, 14, 2, 26, '#8a5a3a'); for (const [x, y, r] of [[10, 10, 9], [24, 9, 9], [17, 6, 10]]) { pCirc(g, x, y, r, OK); pCirc(g, x, y, r - 1, '#3f7a30'); pCirc(g, x - 2, y - 2, r - 5, '#5aa845'); } return c; }
function d6Fountain() { const c = mkCanvas(46, 26), g = c.getContext('2d'); pRect(g, 0, 8, 46, 18, OK); pRect(g, 1, 9, 44, 16, '#e8dcc4'); pRect(g, 4, 11, 38, 10, OK); pRect(g, 5, 12, 36, 8, '#3ac0c0'); for (let i = 0; i < 6; i++) pRect(g, 8 + i * 6, 14 + (i % 2) * 3, 4, 1, '#9ff0f0'); pRect(g, 20, 0, 6, 12, OK); pRect(g, 21, 1, 4, 10, '#f8f4ea'); pRect(g, 22, 13, 2, 2, '#ffd84a'); pRect(g, 30, 16, 2, 2, '#ffd84a'); return c; }

// ---------- 스테이지 바닥·소품 배치 ----------
function groundAirport(X) {
  const { g, R, cx } = X;
  // 공항 터미널: 반짝이는 큰 타일 + 가운데 무빙워크
  for (let y = 0; y < WORLD_H; y += 20) for (let x = 0; x < WORLD_W; x += 20) { g.fillStyle = ((x + y) / 20) % 2 ? '#e8ecf2' : '#dfe4ec'; g.fillRect(x, y, 20, 20); g.fillStyle = '#c8d0dc'; g.fillRect(x, y, 20, 1); g.fillRect(x, y, 1, 20); }
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 3, 1); }
  g.fillStyle = '#5a5f6c'; g.fillRect(cx - 18, 0, 36, WORLD_H); g.fillStyle = '#4a4e5c'; for (let y = 0; y < WORLD_H; y += 8) g.fillRect(cx - 17, y, 34, 1);
  g.fillStyle = '#ffd84a'; g.fillRect(cx - 19, 0, 2, WORLD_H); g.fillRect(cx + 17, 0, 2, WORLD_H); for (let y = 10; y < WORLD_H; y += 40) { g.fillRect(cx - 3, y, 6, 2); g.fillRect(cx - 2, y - 2, 4, 2); g.fillRect(cx - 1, y - 4, 2, 2); }
}
function decorAirport(X) {
  const { add, scatter } = X;
  for (const x of [80, 180, WORLD_W - 180, WORLD_W - 80]) add(d6Window(), x, 94, 0, 0, { glow: '#bfe4ff' });
  for (let y = 180; y < WORLD_H - 110; y += 130) { add(d6Seats(), 70, y, 14, 10); add(d6Seats(), WORLD_W - 70, y + 65, 14, 10); }
  add(d6Belt(), 150, 300, 18, 14); add(d6Belt(), WORLD_W - 150, 500, 18, 14);
  scatter(6, () => d6LugCart(), 8, 14, { avoidBoss: true }); scatter(5, () => d6Plant(), 6, 12, { avoidBoss: true });
}
function groundLondon(X) {
  const { g, R, cx } = X;
  // 런던: 젖은 돌바닥 + 물웅덩이 + 가운데 아스팔트 도로
  g.fillStyle = '#7a7e88'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let y = 0; y < WORLD_H; y += 8) for (let x = (y / 8) % 2 ? 0 : 6; x < WORLD_W; x += 12) { g.fillStyle = R() < 0.5 ? '#6e727c' : '#848892'; g.fillRect(x, y, 11, 7); }
  g.fillStyle = '#4a4e58'; g.fillRect(cx - 50, 0, 100, WORLD_H); g.fillStyle = '#e8e8f0'; for (let y = 0; y < WORLD_H; y += 30) g.fillRect(cx - 1, y, 3, 16);
  for (let i = 0; i < 14; i++) { const x = Math.floor(R() * WORLD_W), y = Math.floor(R() * WORLD_H); g.fillStyle = '#6a7a98'; g.fillRect(x - 9, y - 2, 18, 5); g.fillStyle = '#9aaac8'; g.fillRect(x - 5, y - 1, 7, 1); }
}
function decorLondon(X) {
  const { add, scatter } = X;
  const cols = ['#9a4a3a', '#8a5a4a', '#a8584a']; for (let y = 140; y < WORLD_H - 90; y += 110) { add(d6Brick(cols[(y / 110) % 3 | 0]), 40, y, 0, 0, { glow: '#ffe8a8' }); add(d6Brick(cols[((y / 110) + 1) % 3 | 0]), WORLD_W - 40, y + 55, 0, 0, { glow: '#ffe8a8' }); }
  for (let y = 190; y < WORLD_H - 80; y += 160) { add(d6PhoneBox(), 100, y, 6, 10); add(d6LampPost(), WORLD_W - 100, y + 80, 3, 8, { glow: '#fff0a0' }); }
  add(d6Bus(), 150, 420, 20, 16);
  scatter(3, () => d6LampPost(), 3, 14, { avoidBoss: true, glow: '#fff0a0' });
}
function groundParis(X) {
  const { g, R, cx } = X;
  // 파리: 베이지 돌 광장 + 가운데 산책로
  g.fillStyle = '#d8c8a8'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let y = 0; y < WORLD_H; y += 10) for (let x = (y / 10) % 2 ? 0 : 7; x < WORLD_W; x += 14) { g.fillStyle = R() < 0.5 ? '#cdbc9a' : '#e0d0b0'; g.fillRect(x, y, 13, 9); }
  g.fillStyle = '#c0aa86'; g.fillRect(cx - 30, 0, 60, WORLD_H); g.fillStyle = '#b09a76'; g.fillRect(cx - 30, 0, 1, WORLD_H); g.fillRect(cx + 29, 0, 1, WORLD_H);
  for (let i = 0; i < 40; i++) { g.fillStyle = ['#ff9fcf', '#ffd84a', '#ffffff'][i % 3]; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 1, 1); }
}
function decorParis(X) {
  const { add, scatter } = X;
  add(d6Eiffel(), 90, 150, 10, 20, { glow: '#ffd8a0' }); add(d6Eiffel(), WORLD_W - 90, 150, 10, 20, { glow: '#ffd8a0' });
  for (let y = 260; y < WORLD_H - 100; y += 140) { add(d6Cafe(), 70, y, 10, 12); add(d6Cafe(), WORLD_W - 70, y + 70, 10, 12); }
  for (let y = 220; y < WORLD_H - 80; y += 120) add(d6LampPost(), y % 240 ? 130 : WORLD_W - 130, y, 3, 8, { glow: '#fff0a0' });
  scatter(6, () => d6Flowers(), 6, 12, { avoidBoss: true });
}
function groundFlor(X) {
  const { g, R, cx } = X;
  // 피렌체: 테라코타 타일 + 가운데 대리석 길
  for (let y = 0; y < WORLD_H; y += 12) for (let x = 0; x < WORLD_W; x += 12) { g.fillStyle = R() < 0.5 ? '#c87850' : '#d08860'; g.fillRect(x, y, 12, 12); g.fillStyle = '#a8603a'; g.fillRect(x, y, 12, 1); g.fillRect(x, y, 1, 12); }
  g.fillStyle = '#f0e6d0'; g.fillRect(cx - 26, 0, 52, WORLD_H); g.fillStyle = '#5a8a5a'; g.fillRect(cx - 26, 0, 3, WORLD_H); g.fillRect(cx + 23, 0, 3, WORLD_H); for (let y = 0; y < WORLD_H; y += 24) { g.fillStyle = '#d8ccb4'; g.fillRect(cx - 23, y, 46, 1); }
}
function decorFlor(X) {
  const { add, scatter } = X;
  add(d6Dome(), 100, 140, 18, 18, { glow: '#ffd08a' }); add(d6Dome(), WORLD_W - 100, 140, 18, 18, { glow: '#ffd08a' });
  for (let y = 250; y < WORLD_H - 80; y += 100) { add(d6Cypress(), 34, y, 4, 8); add(d6Cypress(), WORLD_W - 34, y + 50, 4, 8); }
  add(d6GelatoCart(), 150, 360, 10, 14); add(d6GelatoCart(), WORLD_W - 150, 540, 10, 14);
  scatter(6, () => d6Steps(), 9, 14, { avoidBoss: true });
}
function groundRome(X) {
  const { g, R, cx } = X;
  // 로마: 트래버틴 돌바닥 + 가운데 옛 돌길(사피에트리니)
  g.fillStyle = '#e0d4bc'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let y = 0; y < WORLD_H; y += 16) for (let x = (y / 16) % 2 ? 0 : 12; x < WORLD_W; x += 24) { g.fillStyle = R() < 0.5 ? '#d8ccb4' : '#e8dcc4'; g.fillRect(x, y, 23, 15); }
  g.fillStyle = '#6a6470'; g.fillRect(cx - 34, 0, 68, WORLD_H); for (let y = 0; y < WORLD_H; y += 6) for (let x = cx - 34 + ((y / 6) % 2) * 3; x < cx + 34; x += 6) { g.fillStyle = R() < 0.5 ? '#5a5460' : '#7a7480'; g.fillRect(x, y, 5, 5); }
}
function decorRome(X) {
  const { add, scatter } = X;
  add(d6Arches(), 80, 150, 22, 18, { glow: '#ffd8a0' }); add(d6Arches(), WORLD_W - 80, 150, 22, 18, { glow: '#ffd8a0' });
  add(d6Fountain(), 140, 420, 16, 16); add(d6Fountain(), WORLD_W - 140, 600, 16, 16);
  for (let y = 260; y < WORLD_H - 80; y += 120) { add(d6Column(false), 36, y, 5, 8); add(d6Column(true), WORLD_W - 36, y + 60, 5, 8); }
  scatter(4, () => d6Pine(), 9, 16, { avoidBoss: true }); scatter(3, () => d6Column(true), 5, 12, { avoidBoss: true });
}

// ---------- 보스 공용 ----------
/** 선(예고 line fx) 위에 희수가 있는지 */
function t6OnLine(x, y, a, len, w) { const ux = Math.cos(a), uy = Math.sin(a), rx = G.P.x - x, ry = G.P.y - y, along = rx * ux + ry * uy, side = -rx * uy + ry * ux; return along > -6 && along < len + 6 && Math.abs(side) < w / 2 + 4; }
function t6Slam(e, r, mul, col) { G.shake = 8; sfx('slam'); burst(e.x, e.y, col, 18, 100); G.fx.push({ k: 'ring', x: e.x, y: e.y - 4, r, col, t: 0, dur: 0.4 }); if (Math.hypot(G.P.x - e.x, G.P.y - e.y) < r) hurtPlayer(e.atk * mul, e); }

regChapter({
  c: 6, name: tt('chapters/ch6.84'), title: tt('chapters/ch6.85'), pick: [tt('chapters/ch6.84'), tt('chapters/ch6.84')], lv: 50, baseL: 32, // 5장 5회차 수준
  zones: [
    { name: tt('chapters/ch6.86'), sub: 'STAGE 21', quota: 40, max: 13, spawnInt: 1.1, mons: [['carrier', 5], ['passport', 4], ['dfbag', 3], ['mealcart', 3]], boss: 'overweight', theme: 'airport', next: tt('chapters/ch6.87') },
    { name: tt('chapters/ch6.87'), sub: 'STAGE 22', quota: 42, max: 13, spawnInt: 1.1, mons: [['bus2', 3], ['brolly', 4], ['guardhat', 4], ['teacup', 3]], boss: 'thamescod', theme: 'london', next: tt('chapters/ch6.88') },
    { name: tt('chapters/ch6.88'), sub: 'STAGE 23', quota: 44, max: 14, spawnInt: 1.05, mons: [['baguette', 4], ['macaron', 4], ['lovelock', 3], ['selfie', 3]], boss: 'badshot', theme: 'paris', next: tt('chapters/ch6.89') },
    { name: tt('chapters/ch6.89'), sub: 'STAGE 24', quota: 46, max: 14, spawnInt: 1.05, mons: [['gelato', 4], ['tbone', 4], ['pizza', 3], ['leather', 3]], boss: 'stairboss', theme: 'florence', next: tt('chapters/ch6.90') },
    { name: tt('chapters/ch6.90'), sub: 'FINAL STAGE', quota: 48, max: 15, spawnInt: 1.0, mons: [['wishcoin', 4], ['scooter', 3], ['helmet', 4], ['pasta', 3]], boss: 'gladiator', theme: 'rome', next: '' },
  ],
  mons: {
    carrier:   { name: tt('chapters/ch6.91'), spr: 'carrier',  hp: 1700, atk: 108, def: 20, spd: 36, xp: 220, gold: [52, 70], r: 7, ai: 'hop', col: '#6fb8ff' },
    passport:  { name: tt('chapters/ch6.92'), spr: 'passport', hp: 1250, atk: 104, def: 15, spd: 56, xp: 215, gold: [52, 70], r: 6, ai: 'float', col: '#2e3a5c', fly: 1 },
    dfbag:     { name: tt('chapters/ch6.93'), spr: 'dfbag',    hp: 1500, atk: 110, def: 17, spd: 44, xp: 220, gold: [54, 72], r: 6, ai: 'chase', col: '#ff9fcf' },
    mealcart:  { name: tt('chapters/ch6.94'), spr: 'mealcart', hp: 1600, atk: 118, def: 18, spd: 52, xp: 225, gold: [54, 72], r: 7, ai: 'charge', col: '#b9c0cc' },
    bus2:      { name: tt('chapters/ch6.95'), spr: 'bus2',     hp: 2000, atk: 122, def: 22, spd: 54, xp: 230, gold: [56, 74], r: 8, ai: 'charge', col: '#e8414f' },
    brolly:    { name: tt('chapters/ch6.96'), spr: 'brolly',   hp: 1300, atk: 110, def: 15, spd: 58, xp: 225, gold: [56, 74], r: 6, ai: 'float', col: '#6fb8ff', fly: 1 },
    guardhat:  { name: tt('chapters/ch6.97'), spr: 'guardhat', hp: 2100, atk: 114, def: 24, spd: 38, xp: 230, gold: [56, 74], r: 7, ai: 'chase', col: '#1e1a24' },
    teacup:    { name: tt('chapters/ch6.98'), spr: 'teacup',   hp: 1400, atk: 116, def: 16, spd: 30, xp: 230, gold: [56, 74], r: 6, ai: 'ranged', proj: 'tea', col: '#ffffff' },
    baguette:  { name: tt('chapters/ch6.99'), spr: 'baguette', hp: 1700, atk: 124, def: 18, spd: 56, xp: 235, gold: [58, 78], r: 7, ai: 'charge', col: '#d9822b' },
    macaron:   { name: tt('chapters/ch6.100'), spr: 'macaron',  hp: 1900, atk: 116, def: 22, spd: 34, xp: 235, gold: [58, 78], r: 6, ai: 'hop', col: '#ffb3d9' },
    lovelock:  { name: tt('chapters/ch6.101'), spr: 'lovelock', hp: 1400, atk: 114, def: 16, spd: 56, xp: 235, gold: [58, 78], r: 6, ai: 'float', col: '#ffd84a', fly: 1 },
    selfie:    { name: tt('chapters/ch6.102'), spr: 'selfie',   hp: 1500, atk: 120, def: 17, spd: 32, xp: 240, gold: [58, 78], r: 6, ai: 'ranged', proj: 'flash', col: '#30323d' },
    gelato:    { name: tt('chapters/ch6.103'), spr: 'gelato',   hp: 1800, atk: 118, def: 20, spd: 36, xp: 245, gold: [60, 80], r: 6, ai: 'hop', col: '#9fe8ff' },
    tbone:     { name: tt('chapters/ch6.104'), spr: 'tbone',    hp: 2400, atk: 122, def: 26, spd: 40, xp: 250, gold: [60, 80], r: 7, ai: 'chase', col: '#a8222e' },
    pizza:     { name: tt('chapters/ch6.105'), spr: 'pizza',    hp: 1500, atk: 124, def: 17, spd: 32, xp: 245, gold: [60, 80], r: 6, ai: 'ranged', proj: 'chip', col: '#ffd84a' },
    leather:   { name: tt('chapters/ch6.106'), spr: 'leather',  hp: 1800, atk: 128, def: 20, spd: 58, xp: 250, gold: [60, 80], r: 7, ai: 'charge', col: '#8a5a3a' },
    wishcoin:  { name: tt('chapters/ch6.107'), spr: 'wishcoin', hp: 1500, atk: 124, def: 17, spd: 60, xp: 255, gold: [64, 84], r: 6, ai: 'float', col: '#ffd84a', fly: 1 },
    scooter:   { name: tt('chapters/ch6.108'), spr: 'scooter',  hp: 1900, atk: 134, def: 20, spd: 60, xp: 260, gold: [64, 84], r: 7, ai: 'charge', col: '#9fe8ff' },
    helmet:    { name: tt('chapters/ch6.109'), spr: 'helmet',   hp: 2300, atk: 126, def: 28, spd: 36, xp: 260, gold: [64, 84], r: 7, ai: 'hop', col: '#a0a6b0' },
    pasta:     { name: tt('chapters/ch6.110'), spr: 'pasta',    hp: 1600, atk: 128, def: 18, spd: 32, xp: 255, gold: [64, 84], r: 6, ai: 'ranged', proj: 'water', col: '#e8414f' },
    overweight: { name: tt('chapters/ch6.111'), spr: 'carrier',  scale: 3.4, crown: 1, hp: 46000, atk: 114, def: 26, spd: 30, xp: 13000, gold: [2600, 2900], r: 24, ai: 'overweight', boss: 1, col: '#6fb8ff', drops: ['h6_carrier', 'h6_strawhat'] },
    thamescod:  { name: tt('chapters/ch6.112'), spr: 'cod',      scale: 3.0, crown: 1, hp: 54000, atk: 120, def: 28, spd: 30, xp: 14500, gold: [2800, 3100], r: 24, ai: 'thamescod', boss: 1, col: '#8a919e', fly: 1, drops: ['h6_knit', 'b_guard6'] },
    badshot:    { name: tt('chapters/ch6.113'), spr: 'photo',    scale: 3.4, crown: 1, hp: 62000, atk: 126, def: 30, spd: 30, xp: 16000, gold: [3000, 3300], r: 24, ai: 'badshot', boss: 1, col: '#6fb8ff', drops: ['h6_baguette', 'h6_lens'] },
    stairboss:  { name: tt('chapters/ch6.114'), spr: 'stairs',   scale: 3.4, crown: 1, hp: 70000, atk: 132, def: 32, spd: 26, xp: 17500, gold: [3200, 3500], r: 26, ai: 'stairboss', boss: 1, col: '#e6d39e', drops: ['h6_hiking', 'h6_gelato'] },
    gladiator:  { name: tt('chapters/ch6.115'), spr: 'gladiator', scale: 3.4, crown: 1, hp: 80000, atk: 138, def: 34, spd: 32, xp: 21000, gold: [0, 0], r: 24, ai: 'gladiator', boss: 1, col: '#d9a520', drops: ['toy_coin6'] },
  },
  ai: {
    // 중량 초과 캐리어 대왕: 「32kg!!」 뛰어올라 내려찍기(예고 원) · 굴러서 돌진 · 수하물 태그 부채꼴 · 캐리어·쇼핑백 호출
    overweight(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['weigh', 'roll', 'tags', 'weigh', 'call'][e.cyc % 5];
          if (pat === 'weigh') { e.st = 'weigh'; e.stT = enr ? 0.9 : 1.1; e.tx = G.P.x; e.ty = clamp(G.P.y, (G.world.top || 34) + 20, G.world.H - 30); e.jx = e.x; e.jy = e.y; e.jT = e.stT; G.fx.push({ k: 'circle', x: e.tx, y: e.ty, r: 56, t: 0, dur: e.stT }); bubble(e, choice(['32kg!!', tt('chapters/ch6.116'), tt('chapters/ch6.117')]), 1.1); }
          if (pat === 'roll') { e.st = 'tele'; e.stT = 0.7; aimDash(e, 300, e.r * 1.3, choice([tt('chapters/ch6.118'), tt('chapters/ch6.119')])); }
          if (pat === 'tags') { e.st = 'tags'; e.stT = 0.5; bubble(e, tt('chapters/ch6.120'), 1.1); }
          if (pat === 'call') { e.st = 'call'; e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'dfbag' : 'carrier', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch6.121'), 1.2); } } return; }
      if (e.st === 'weigh') { const p = 1 - Math.max(0, e.stT) / e.jT; e.x = lerp(e.jx, e.tx, p); e.y = lerp(e.jy, e.ty, p); e.hopY = Math.sin(p * Math.PI) * 60; if (e.stT <= 0) { e.hopY = 0; t6Slam(e, 56, 1.6, '#6fb8ff'); } }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 1.0; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 16)) * 3; if (dashStep(e, 270, dt) || e.stT <= 0) { e.hopY = 0; e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; G.shake = 4; } return; }
      if (e.st === 'tags' && e.stT <= 0) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 9 : 7; for (let i = 0; i < n; i++) shootAt(e, 'ticket', a0 + (i - (n - 1) / 2) * 0.2, 96); sfx('pop'); }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 템스강 대왕 대구: 물대포 3갈래(예고 선) · 강에서 뛰어올라 내려찍기 · 감자튀김 소용돌이 · 홍차 잔·우산 호출 (둥둥)
    thamescod(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt; if (e.st !== 'leap') e.hopY = 8 + Math.sin(e.t * 2.4) * 4;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 24, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['cannon', 'leap', 'chips', 'cannon', 'call'][e.cyc % 5]; e.st = pat; e.shT = 0;
          if (pat === 'cannon') { e.stT = enr ? 0.8 : 1.0; const a = Math.atan2(G.P.y - e.y, G.P.x - e.x); e.las = enr ? [a, a - 0.45, a + 0.45, a + Math.PI] : [a, a - 0.55, a + 0.55]; for (const l of e.las) G.fx.push({ k: 'line', x: e.x, y: e.y - 6, a: l, len: 220, w: 24, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/ch6.122'), tt('chapters/ch6.123')]), 1.1); }
          if (pat === 'leap') { e.stT = enr ? 0.9 : 1.1; e.tx = G.P.x; e.ty = G.P.y; e.jx = e.x; e.jy = e.y; e.jT = e.stT; G.fx.push({ k: 'circle', x: e.tx, y: e.ty, r: 54, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch6.124'), 1.0); }
          if (pat === 'chips') { e.stT = 2.2; e.sa = rand(0, 6.28); bubble(e, tt('chapters/ch6.125'), 1.1); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'brolly' : 'teacup', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch6.126'), 1.2); } } return; }
      if (e.st === 'cannon' && e.stT <= 0) { G.shake = 5; sfx('slam'); for (const l of e.las || []) { burst(e.x + Math.cos(l) * 60, e.y + Math.sin(l) * 60, '#6fb8ff', 8, 110); } if ((e.las || []).some(l => t6OnLine(e.x, e.y - 6, l, 220, 24))) hurtPlayer(e.atk * 1.45, e); }
      if (e.st === 'leap') { const p = 1 - Math.max(0, e.stT) / e.jT; e.x = lerp(e.jx, e.tx, p); e.y = lerp(e.jy, e.ty, p); e.hopY = Math.sin(p * Math.PI) * 70; if (e.stT <= 0) { e.hopY = 0; t6Slam(e, 54, 1.6, '#6fb8ff'); } }
      if (e.st === 'chips') { e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.1 : 0.14; e.sa += 0.48; shootAt(e, 'chip', e.sa, 74); if (enr) shootAt(e, 'chip', e.sa + Math.PI, 74); } }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 발 잘린 인생샷: 「찰칵!」 플래시(희수 주변 예고 원 여러 개) · 「크롭!」 가로 자르기 선 · 흔들린 돌진 · 셀카봉·자물쇠 호출
    badshot(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt; e.hopY = 2 + Math.abs(Math.sin(e.t * 2)) * 2;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 16, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['flash', 'crop', 'blur', 'flash', 'call'][e.cyc % 5];
          if (pat === 'flash') { e.st = 'flash'; e.stT = 1.1; e.marks = []; const n = enr ? 5 : 3; for (let i = 0; i < n; i++) { const m = { x: G.P.x + (i ? rand(-80, 80) : 0), y: clamp(G.P.y + (i ? rand(-60, 60) : 0), (G.world.top || 34) + 20, G.world.H - 30) }; e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 34, t: 0, dur: 1.1 }); } bubble(e, choice([tt('chapters/ch6.127'), tt('chapters/ch6.128'), tt('chapters/ch6.129')]), 1.1); }
          if (pat === 'crop') { e.st = 'crop'; e.stT = enr ? 0.9 : 1.1; const gap = enr ? 44 : 56; e.crops = [-1, 0, 1].map(k => G.P.y + k * gap); for (const y of e.crops) G.fx.push({ k: 'line', x: 30, y, a: 0, len: G.world.W - 60, w: 18, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch6.130'), 1.1); }
          if (pat === 'blur') { e.st = 'tele'; e.stT = 0.7; aimDash(e, 300, e.r * 1.3, choice([tt('chapters/ch6.131'), tt('chapters/ch6.132')])); }
          if (pat === 'call') { e.st = 'call'; e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'lovelock' : 'selfie', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch6.133'), 1.2); } } return; }
      if (e.st === 'flash' && e.stT <= 0) { G.shake = 5; sfx('slam'); for (const m of e.marks || []) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 34, col: '#fffbe0', t: 0, dur: 0.35 }); burst(m.x, m.y, '#ffffff', 10, 80); if (Math.hypot(G.P.x - m.x, G.P.y - m.y) < 34) hurtPlayer(e.atk * 1.4, e); } }
      if (e.st === 'crop' && e.stT <= 0) { G.shake = 6; sfx('slam'); for (const y of e.crops || []) burst(G.P.x, y, '#ffffff', 8, 90); if ((e.crops || []).some(y => Math.abs(G.P.y - y) < 13)) hurtPlayer(e.atk * 1.5, e); }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 1.0; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 18)) * 4; if (dashStep(e, 280, dt) || e.stT <= 0) { e.hopY = 0; e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; G.shake = 4; } return; }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 463계단 수문장: 「463!」 자기 둘레 쿵(예고 원) · 돌 부스러기 부채꼴 · 계단 굴러 내려오기(돌진) · 젤라또·티본 호출
    stairboss(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['stomp', 'rocks', 'roll', 'stomp', 'call'][e.cyc % 5];
          if (pat === 'stomp') { e.st = 'stomp'; e.stT = enr ? 0.8 : 1.0; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 72, t: 0, dur: e.stT }); bubble(e, choice(['463!', tt('chapters/ch6.134'), tt('chapters/ch6.135')]), 1.1); }
          if (pat === 'rocks') { e.st = 'rocks'; e.stT = 0.5; bubble(e, tt('chapters/ch6.136'), 1.1); }
          if (pat === 'roll') { e.st = 'tele'; e.stT = 0.75; aimDash(e, 320, e.r * 1.4, choice([tt('chapters/ch6.137'), tt('chapters/ch6.138')])); }
          if (pat === 'call') { e.st = 'call'; e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'tbone' : 'gelato', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch6.139'), 1.2); } } return; }
      if (e.st === 'stomp' && e.stT <= 0) t6Slam(e, 72, 1.55, '#e6d39e');
      if (e.st === 'rocks' && e.stT <= 0) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 11 : 8; for (let i = 0; i < n; i++) shootAt(e, 'pebble', a0 + (i - (n - 1) / 2) * 0.17, 100); sfx('pop'); }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 1.0; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 14)) * 5; if (dashStep(e, 260, dt) || e.stT <= 0) { e.hopY = 0; e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; G.shake = 6; } return; }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 콜로세움 대검투사: 회전 베기(자기 둘레 예고 원) · 방패 돌진 · 창 세 갈래(예고 선) · 투구·스쿠터 호출
    gladiator(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['spin', 'shield', 'spears', 'spin', 'call'][e.cyc % 5];
          if (pat === 'spin') { e.st = 'spin'; e.stT = enr ? 0.7 : 0.9; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 66, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/ch6.140'), tt('chapters/ch6.141'), tt('chapters/ch6.142')]), 1.1); }
          if (pat === 'shield') { e.st = 'tele'; e.stT = 0.65; aimDash(e, 320, e.r * 1.4, choice([tt('chapters/ch6.143'), tt('chapters/ch6.144')])); }
          if (pat === 'spears') { e.st = 'spears'; e.stT = enr ? 0.8 : 1.0; const a = Math.atan2(G.P.y - e.y, G.P.x - e.x); e.las = enr ? [a, a - 0.35, a + 0.35, a - 0.7, a + 0.7] : [a, a - 0.45, a + 0.45]; for (const l of e.las) G.fx.push({ k: 'line', x: e.x, y: e.y - 6, a: l, len: 240, w: 22, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch6.145'), 1.1); }
          if (pat === 'call') { e.st = 'call'; e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'scooter' : 'helmet', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch6.146'), 1.2); } } return; }
      if (e.st === 'spin' && e.stT <= 0) t6Slam(e, 66, 1.55, '#ffd84a');
      if (e.st === 'spears' && e.stT <= 0) { G.shake = 6; sfx('slam'); for (const l of e.las || []) burst(e.x + Math.cos(l) * 70, e.y + Math.sin(l) * 70, '#e0e4ec', 8, 110); if ((e.las || []).some(l => t6OnLine(e.x, e.y - 6, l, 240, 22))) hurtPlayer(e.atk * 1.5, e); }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 1.0; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 16)) * 3; if (dashStep(e, 290, dt) || e.stT <= 0) { e.hopY = 0; e.st = 'roam'; e.stT = enr ? 0.9 : 1.5; G.shake = 5; } return; }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.0 : 1.7; }
    }
  },
  themes: {
    airport: { bg: '#e8ecf2', hedge: ['#c8d0dc', '#e8ecf2', '#8a96a8'], tint: [40, 60, 90, 0.04], glow: 0.15, wall: 1, ground: groundAirport, decor: decorAirport },
    london: { bg: '#7a7e88', hedge: ['#5a5f6c', '#8a8e98', '#3a3e48'], tint: [30, 40, 70, 0.14], glow: 0.4, wall: 1, rain: 1, ground: groundLondon, decor: decorLondon },
    paris: { bg: '#d8c8a8', hedge: ['#4f9a3f', '#7ccf5a', '#3f7a30'], tint: [120, 50, 80, 0.08], glow: 0.35, ground: groundParis, decor: decorParis },
    florence: { bg: '#c87850', hedge: ['#2f6a3a', '#4f8a5a', '#1f4a2a'], tint: [120, 60, 20, 0.08], glow: 0.3, ground: groundFlor, decor: decorFlor },
    rome: { bg: '#e0d4bc', hedge: ['#c8bca4', '#e0d4bc', '#8a7a5a'], tint: [80, 60, 20, 0.05], glow: 0.2, wall: 1, ground: groundRome, decor: decorRome },
  },
  // 6장 보스 확정 장비 (12/17 사용자 「5·6장에서도 장비 드롭은 있어야지」): 「허니문」 신화 9종(렌즈·장갑 포함, 스테이지 5개) — 5장보다 조금 셈
  items: {
    h6_carrier: { slot: 'bag', name: tt('chapters/ch6.163'), rar: 4, atk: 17, mp: 130, crit: 0.07, color: '#ff9ab8', icon: 'bag', tier: 8, bossOnly: 1, ch: 6, desc: tt('chapters/ch6.164') },
    h6_strawhat: { slot: 'hat', name: tt('chapters/ch6.165'), rar: 4, def: 19, mp: 130, crit: 0.07, color: '#e8c878', icon: 'hat', tier: 8, bossOnly: 1, ch: 6, desc: tt('chapters/ch6.166') },
    h6_knit: { slot: 'armor', name: tt('chapters/ch6.167'), rar: 4, def: 36, hp: 360, color: '#b8484a', icon: 'jacket', tier: 8, bossOnly: 1, ch: 6, desc: tt('chapters/ch6.168') },
    b_guard6: { slot: 'bcloth', bori: 1, name: tt('chapters/ch6.169'), rar: 4, bdmg: 0.96, color: '#c8282e', pat: 'pad', icon: 'bpad', tier: 8, bossOnly: 1, ch: 6, desc: tt('chapters/ch6.170') },
    h6_baguette: { slot: 'weapon', name: tt('chapters/ch6.171'), rar: 4, atk: 62, crit: 0.08, icon: 'churros', tier: 8, bossOnly: 1, ch: 6, w: { reach: 30, arc: 160, mul: 1.08, rate: 2.2, kb: 140, style: 'swing' }, desc: tt('chapters/ch6.172') },
    h6_lens: { slot: 'lens', acc: 1, name: tt('chapters/ch6.173'), rar: 4, atk: 18, crit: 0.07, hp: 140, cd: 0.28, color: '#ffc84a', icon: 'lens', tier: 8, bossOnly: 1, ch: 6, desc: tt('chapters/ch6.174') },
    h6_hiking: { slot: 'shoes', name: tt('chapters/ch6.175'), rar: 4, def: 12, spd: 0.32, color: '#8a5a3a', icon: 'shoes', tier: 8, bossOnly: 1, ch: 6, desc: tt('chapters/ch6.176') },
    h6_gelato: { slot: 'glove', acc: 1, name: tt('chapters/ch6.177'), rar: 4, atk: 36, def: 16, aspd: 0.11, color: '#ffd0e0', icon: 'glove', tier: 8, bossOnly: 1, ch: 6, desc: tt('chapters/ch6.178') },
    toy_coin6: { slot: 'btoy', bori: 1, name: tt('chapters/ch6.179'), rar: 4, bdmg: 1.08, icon: 'gcoin', tier: 8, bossOnly: 1, ch: 6, desc: tt('chapters/ch6.180') },
  },
  book: { k: 'honey6', name: tt('chapters/ch6.181'), txt: tt('chapters/ch6.182'), mul: 1.08 },
  hair: { k: 'honey', name: tt('chapters/ch6.147'), H: '#a86a5a', h: '#e0a490', need: 'ch6', cond: tt('chapters/ch6.148') },
  ach: [
    { id: 'h6r', t: tt('chapters/ch6.149'), d: tt('chapters/ch6.150'), tier: 2, v: pd => pd.ch6 && (pd.ch6.cleared || (pd.ch6.seen || {})[CH_Z0[6] + 4]) ? 1 : 0, g: 1 },
    { id: 'h6', t: tt('chapters/ch6.151'), d: tt('chapters/ch6.152'), tier: 3, v: pd => (pd.ch6 && pd.ch6.cleared) || 0, g: 1 },
    { id: 'h6x5', t: tt('chapters/ch6.153'), d: tt('chapters/ch6.154'), tier: 4, v: pd => (pd.ch6 && pd.ch6.cleared) || 0, g: 5 },
  ],
  cut: { scenes: ['tairport', 'tplane', 'tlondon', 'tparis', 'tflor', 'trome', 'thome'], draw: drawTripCut, actors: drawTripActors },
  story: { prologue: [tt('chapters/ch6.155'), CH6_PROLOGUE], stages: { 1: [tt('chapters/ch6.156'), CH6_LONDON], 2: [tt('chapters/ch6.157'), CH6_PARIS], 3: [tt('chapters/ch6.158'), CH6_FLOR], 4: [tt('chapters/ch6.159'), CH6_ROME] }, ending: [tt('chapters/ch6.160'), CH6_ENDING] },
  end: { stats: lv => tt('chapters/ch6.161', { lv }), again: tt('chapters/ch6.162') }
});
