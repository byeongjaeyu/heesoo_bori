// ===================== 8장 · 명절 대작전 (12/22 사용자 「8스테이지랑 보스 만들어줘」 — 추천안 「명절 대작전」) =====================
// 7장 엔딩 「한 달에 한 번은 같이 가 줄게」 + 5장 「왜 내 주변 남자들은 다 낚시야」를 이어받음. 희수 엄마·아빠(광장 NPC)가 이야기에 처음 나옴.
// 스테이지 4개(ZONES 29~32): 귀성길 휴게소 · 시댁 전 부치기 · 친정 거실 · 마당 윷놀이판.
// 이야기: 선물 상자가 어른 키만 함(신상 찌낚시대) → 7시간 42분 정체 → 시댁 전 부치기, 부치는 것보다 빨리 먹는 오빠 「뒤집개 들어」
//   → 장인어른 + 사위 낚시 동맹 「새벽 3시에 나가세」 「뭐?????!!!!!!」 → 세뱃돈 봉투 「엄마가 잘 맡아 둘게~」 → 윷놀이
//   → 엔딩 모! 희수 팀 승리 → 온 가족 해돋이 · 「월ㅊ…」 「빼.」 → 9장 준비 중.
// 시댁·친정 어른들은 다정하게(실제 가족이라 놀림감으로 쓰지 말 것). 이 파일 = 8장 전부, 맨 아래 regChapter 로 등록

import { ctx } from '../sys/dom.js';
import { choice, clamp, lerp, rand } from '../core/util.js';
import { drawSpr, mkCanvas, pCirc, pRect } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { CH_Z0, regChapter } from '../core/chapter.js';
import { OK, WORLD_H, WORLD_W } from '../draw/world.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward, word } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { CUTK, drawHusRod, fr, momSpr, papaSpr, pc, pxLine, shadow } from '../draw/render.js';
import { A_, clearA } from '../story/story.js';
import { skyGrad } from '../draw/scenery.js';
import { tt } from '../sys/i18n.js';

// ---------- 컷신 장면 ----------
function n8Band(SW, y0, y1, cols) { skyGrad(SW, y0, y1, cols); } // 12/23 띠가 보이지 않게 점을 섞음 (draw/scenery.js)
/** 멈춰 선 차 한 대 (옆모습) */
function n8Car(x, y, col) { fr(x + 5, y - 13, 14, 6, '#2b1b24'); fr(x + 6, y - 12, 12, 5, '#cfeaff'); fr(x + 11, y - 12, 1, 5, '#2b1b24'); fr(x, y - 8, 25, 7, '#2b1b24'); fr(x + 1, y - 7, 23, 5, col); fr(x + 23, y - 6, 1, 2, '#ff363c'); fr(x + 1, y - 6, 1, 2, '#fff2b0'); pc(x + 6, y - 1, 2, '#2b1b24'); pc(x + 19, y - 1, 2, '#2b1b24'); }
function drawHoliCut(SW, SH, mid, gy, T, mode) {
  const K = CUTK;
  if (mode === 'nrest') {
    // 휴게소: 맑은 겨울 하늘 · 산 · 꽉 막힌 고속도로 · 휴게소 건물과 간식 매대
    n8Band(SW, 0, gy - 44, ['#9fd8ff', '#bfe6ff', '#e4f4ff']);
    for (let i = 0; i < 6; i++) { const x = Math.round(i * SW / 5 - 20), h = 22 + (i * 13) % 16; for (let y = 0; y < h; y += 2) fr(x - y, gy - 44 - h + y, y * 2, 2, i % 2 ? '#8fb0a0' : '#a8c4b4'); }
    fr(0, gy - 46, SW, 26, '#5a5e68'); fr(0, gy - 46, SW, 2, '#a0a6b0'); for (let x = 0; x < SW; x += 16) fr(x, gy - 34, 8, 1, '#ffe9a8');
    const CC = ['#e8414f', '#ffffff', '#3a78c0', '#ffd84a', '#8a919e', '#7ccf5a']; for (let i = 0; i < Math.ceil(SW / 29) + 1; i++) { n8Car(i * 29 - 8, gy - 35, CC[i % 6]); n8Car(i * 29 - 20, gy - 21, CC[(i + 3) % 6]); }
    if (Math.floor(T * 2) % 2) for (let i = 0; i < SW / 29 + 1; i++) { fr(i * 29 + 14, gy - 42, 3, 3, '#ff363c'); fr(i * 29 + 2, gy - 28, 3, 3, '#ff363c'); }
    fr(0, gy - 20, SW, SH - gy + 20, '#b8bcc6'); for (let x = 6; x < SW; x += 34) fr(x, gy - 14, 2, 26, '#ffffff'); for (let y = gy + 14; y < SH; y += 16) fr(0, y, SW, 1, '#a0a6b0');
    const bx = Math.round(mid + 48 * K); fr(bx, gy - 42, 54, 42, '#2b1b24'); fr(bx + 1, gy - 41, 52, 40, '#f7f3ea'); fr(bx - 3, gy - 46, 60, 9, '#2b1b24'); for (let i = 0; i < 10; i++) fr(bx - 2 + i * 6, gy - 45, 6, 7, i % 2 ? '#ffffff' : '#e8414f');
    fr(bx + 5, gy - 32, 44, 14, '#2b1b24'); fr(bx + 6, gy - 31, 42, 12, '#ffe9a8'); for (let i = 0; i < 6; i++) { pc(bx + 11 + i * 7, gy - 24, 3, '#9c5418'); pc(bx + 11 + i * 7, gy - 25, 2, '#d9822b'); }
  } else if (mode === 'njeon') {
    // 시댁 부엌 마루: 한지 창문 · 나무 기둥 · 신문지 · 찬장
    fr(0, 0, SW, gy - 4, '#f3e2c2'); for (let x = 0; x < SW; x += 48) { fr(x, 0, 5, gy - 4, '#8a5a3a'); fr(x + 4, 0, 1, gy - 4, '#5e3a24'); } fr(0, 8, SW, 5, '#8a5a3a'); fr(0, 12, SW, 1, '#5e3a24');
    const wx = Math.round(mid - 30 * K); fr(wx - 1, 19, 62, 36, '#5e3a24'); fr(wx, 20, 60, 34, '#fffaf0'); for (let i = 1; i < 6; i++) fr(wx + i * 10, 20, 1, 34, '#8a5a3a'); for (let i = 1; i < 4; i++) fr(wx, 20 + i * 9, 60, 1, '#8a5a3a');
    const cx = Math.round(mid + 60 * K); fr(cx, gy - 62, 44, 58, '#2b1b24'); fr(cx + 1, gy - 61, 42, 56, '#a8784a'); for (const y of [gy - 48, gy - 32, gy - 18]) fr(cx + 1, y, 42, 2, '#5e3a24'); for (let i = 0; i < 4; i++) { fr(cx + 4 + i * 10, gy - 56, 7, 8, '#ffffff'); fr(cx + 4 + i * 10, gy - 40, 7, 8, ['#e8414f', '#ffffff', '#3f8a34', '#ffd84a'][i]); }
    fr(0, gy - 4, SW, SH - gy + 4, '#d8a868'); for (let y = gy; y < SH; y += 8) { fr(0, y, SW, 1, '#b8844a'); for (let x = (y % 16 ? 10 : 30); x < SW; x += 44) fr(x, y - 7, 1, 7, '#b8844a'); }
    const nx = Math.round(mid - 6 * K); fr(nx - 34, gy + 4, 72, 16, '#e8e8e4'); for (let i = 0; i < 5; i++) fr(nx - 30, gy + 6 + i * 3, 28 + (i % 2) * 6, 1, '#a0a6b0'); fr(nx + 8, gy + 6, 24, 8, '#c8ccd4');
  } else if (mode === 'ninlaw') {
    // 친정 거실: 자개장 · 소파 · 가족사진 · 낚시 방송 TV
    fr(0, 0, SW, gy - 4, '#efe2cc'); for (let x = 0; x < SW; x += 14) fr(x, 0, 1, gy - 4, '#e4d3b6'); for (let y = 6; y < gy - 8; y += 16) for (let x = (y % 32 ? 3 : 10); x < SW; x += 14) fr(x, y, 2, 2, '#e0b98a');
    const jx = Math.round(mid - 112 * K); fr(jx, gy - 64, 58, 62, '#1e1a24'); fr(jx + 1, gy - 63, 56, 60, '#2a2430'); fr(jx + 28, gy - 63, 2, 60, '#1e1a24'); for (let i = 0; i < 26; i++) fr(jx + 4 + (i * 17) % 50, gy - 59 + (i * 11) % 50, 2, 2, ['#9fe8ff', '#ffd1e6', '#c8f0d0', '#fff6e0'][(i + Math.floor(T * 2)) % 4]); pc(jx + 25, gy - 34, 2, '#ffd84a'); pc(jx + 33, gy - 34, 2, '#ffd84a');
    const px = Math.round(mid - 34 * K); fr(px, 14, 40, 26, '#8a5a3a'); fr(px + 2, 16, 36, 22, '#fff6e0'); for (let i = 0; i < 3; i++) { pc(px + 10 + i * 10, 25, 4, '#2a1c1c'); pc(px + 10 + i * 10, 27, 3, '#ffdcc2'); fr(px + 6 + i * 10, 31, 8, 7, ['#7ccf5a', '#ffd84a', '#ff9fcf'][i]); }
    const vx = Math.round(mid + 58 * K); fr(vx, gy - 46, 50, 32, '#2b1b24'); fr(vx + 2, gy - 44, 46, 28, '#3a78c0'); fr(vx + 2, gy - 28, 46, 12, '#2f6fae'); fr(vx + 2, gy - 44, 46, 8, '#9fd8ff'); pxLine(vx + 14, gy - 18, vx + 30, gy - 40, '#2b1b24'); const fy = gy - 24 + Math.round(Math.sin(T * 5) * 3); fr(vx + 30, fy, 9, 4, '#ff9fa8'); fr(vx + 38, fy - 1, 3, 6, '#ff9fa8'); fr(vx - 4, gy - 14, 58, 12, '#2b1b24'); fr(vx - 3, gy - 13, 56, 10, '#a8784a');
    fr(0, gy - 4, SW, SH - gy + 4, '#c98f58'); for (let y = gy; y < SH; y += 7) fr(0, y, SW, 1, '#a87440'); fr(Math.round(mid - 60 * K), gy + 3, Math.round(120 * K), 14, '#a8222e'); fr(Math.round(mid - 57 * K), gy + 5, Math.round(114 * K), 10, '#e8606e');
  } else if (mode === 'nyut') {
    // 설날 아침 마당: 기와지붕 · 감나무와 까치 · 장독대 · 멍석
    n8Band(SW, 0, gy - 30, ['#8fd0ff', '#b8e2ff', '#e8f6ff']); pc(mid + 76 * K, 16, 8, '#fff3a0');
    fr(0, 20, SW, 5, '#2b1b24'); for (let x = 0; x < SW; x += 7) { fr(x, 16, 6, 6, '#4a5060'); fr(x + 1, 16, 4, 2, '#6a7284'); } fr(0, 25, SW, 3, '#8a5a3a'); fr(0, 28, SW, gy - 58, '#fff6e6'); for (let x = 14; x < SW; x += 56) { fr(x, 28, 5, gy - 56, '#8a5a3a'); fr(x + 14, 36, 30, gy - 74, '#8a5a3a'); fr(x + 15, 37, 28, gy - 76, '#fffaf0'); for (let i = 1; i < 4; i++) fr(x + 15 + i * 7, 37, 1, gy - 76, '#8a5a3a'); fr(x + 15, 48, 28, 1, '#8a5a3a'); }
    fr(0, gy - 30, SW, 6, '#a0a6b0'); fr(0, gy - 24, SW, SH - gy + 24, '#d8b880'); for (let i = 0; i < 30; i++) fr((i * 47) % SW, gy - 20 + (i * 29) % (SH - gy + 16), 2, 1, '#b8945c');
    const tx = Math.round(mid - 92 * K); fr(tx - 2, gy - 60, 4, 42, '#5e3a24'); pxLine(tx, gy - 52, tx - 18, gy - 70, '#5e3a24', 2); pxLine(tx, gy - 56, tx + 18, gy - 72, '#5e3a24', 2); for (let i = 0; i < 6; i++) pc(tx - 18 + i * 7, gy - 68 + (i % 3) * 6, 2, '#ff8a3c'); const by = gy - 76 + Math.round(Math.abs(Math.sin(T * 4)) * -2); fr(tx + 14, by, 6, 4, '#1e1a24'); fr(tx + 15, by + 2, 3, 2, '#ffffff'); fr(tx + 9, by + 2, 5, 1, '#3a5a8a'); fr(tx + 20, by + 1, 2, 1, '#2b1b24');
    const jx = Math.round(mid + 66 * K); for (let i = 0; i < 3; i++) { const x = jx + i * 15, h = 18 - (i % 2) * 4; fr(x - 6, gy - 18 - h, 13, h, '#2b1b24'); fr(x - 5, gy - 17 - h, 11, h - 2, '#8a4a34'); fr(x - 4, gy - 15 - h, 2, h - 6, '#b06a4a'); fr(x - 7, gy - 20 - h, 15, 3, '#2b1b24'); fr(x - 6, gy - 19 - h, 13, 1, '#b06a4a'); }
    const mx = Math.round(mid - 58 * K), mw = Math.round(116 * K); fr(mx, gy - 6, mw, 26, '#a87c3c'); fr(mx + 1, gy - 5, mw - 2, 24, '#e6c878'); for (let y = gy - 4; y < gy + 18; y += 3) for (let x = mx + 2 + (y % 2) * 3; x < mx + mw - 3; x += 6) fr(x, y, 3, 1, '#c8a454');
  } else if (mode === 'nsun') {
    // 해돋이 바다
    n8Band(SW, 0, gy - 30, ['#3a3a78', '#7a4a90', '#d8688a', '#ff9a6a', '#ffcf8a']); const sy = gy - 32; pc(mid + 6, sy, 17, '#ffd9a0'); pc(mid + 6, sy, 14, '#ff7a4a'); pc(mid + 6, sy, 11, '#ffb060');
    fr(0, gy - 30, SW, 26, '#5a4a88'); for (let i = 0; i < 16; i++) { const w = 26 - i * 1.4; fr(mid + 6 - w / 2 + Math.sin(T * 2 + i) * 3, gy - 29 + i * 1.6, w, 1, i % 2 ? '#ffb060' : '#ffd9a0'); } for (let i = 0; i < 14; i++) { const x = (i * 53 + Math.round(T * 8)) % SW; fr(x, gy - 27 + (i % 5) * 5, 9, 1, '#8a78b8'); }
    fr(0, gy - 4, SW, SH - gy + 4, '#e0c08a'); for (let i = 0; i < 50; i++) fr((i * 37) % SW, gy + (i * 23) % Math.max(1, SH - gy), 2, 1, '#c8a46a'); fr(0, gy - 5, SW, 2, '#ffffff');
    for (let i = 0; i < 3; i++) { const x = Math.round(((i * 0.37 + T * 0.02) % 1) * SW), y = 20 + i * 11; pxLine(x - 4, y - 2, x, y, '#ffffff'); pxLine(x, y, x + 4, y - 2, '#ffffff'); }
  }
}
function drawHoliActors(A, mid, gy, T) {
  const K = CUTK;
  if (A.gift) { const x = Math.round(mid + A.gift.x * K); if (A.gift.open) { fr(x - 6, gy - 6, 12, 6, '#2b1b24'); fr(x - 5, gy - 5, 10, 4, '#c8945a'); drawHusRod(x - 8, gy, T); if (Math.floor(T * 4) % 2) { fr(x + 6, gy - 44, 3, 1, '#ffd84a'); fr(x + 7, gy - 45, 1, 3, '#ffd84a'); } }
    else { fr(x - 7, gy - 62, 14, 62, '#2b1b24'); fr(x - 6, gy - 61, 12, 60, '#e8606e'); fr(x - 1, gy - 61, 2, 60, '#ffd84a'); fr(x - 6, gy - 40, 12, 2, '#ffd84a'); pc(x - 3, gy - 41, 3, '#ffd84a'); pc(x + 3, gy - 41, 3, '#ffd84a'); fr(x - 5, gy - 28, 10, 12, '#fff6e0'); for (let i = 0; i < 3; i++) fr(x - 3, gy - 26 + i * 3, 6, 1, '#2b1b24'); } }
  if (A.papa) { const x = Math.round(mid + A.papa.x * K); shadow(x, gy, 12); if (A.papa.rod !== false) drawHusRod(x, gy, T); drawSpr(papaSpr(), x, gy); }
  if (A.mom) { const x = Math.round(mid + A.mom.x * K); shadow(x, gy, 12); drawSpr(momSpr(), x, gy); }
  if (A.jeon) { // 버너 + 프라이팬 + 전 쟁반(n장)
    const x = Math.round(mid + A.jeon.x * K), y = gy + 14; fr(x - 13, y - 5, 26, 7, '#2b1b24'); fr(x - 12, y - 4, 24, 5, '#a0a6b0'); if (Math.floor(T * 8) % 2) for (const k of [-6, 0, 6]) fr(x + k, y - 8, 2, 3, '#6fb8ff'); fr(x - 12, y - 11, 24, 4, '#30323d'); fr(x + 12, y - 10, 9, 2, '#5e3a24'); for (let i = 0; i < 3; i++) { fr(x - 9 + i * 7, y - 13 - Math.round(Math.abs(Math.sin(T * 5 + i)) * 2), 5, 2, '#ffd84a'); }
    const tx = x - 34; fr(tx - 12, y - 2, 24, 4, '#2b1b24'); fr(tx - 11, y - 1, 22, 2, '#c8945a'); for (let i = 0; i < A.jeon.n; i++) fr(tx - 8 + (i % 3) * 6, y - 4 - Math.floor(i / 3) * 2, 6, 2, i % 2 ? '#ffd84a' : '#ffe9a8');
    for (let i = 0; i < 4; i++) { const p = (T * 0.5 + i / 4) % 1; ctx.globalAlpha = 0.5 * (1 - p); fr(x - 6 + i * 4 + Math.sin(T * 3 + i) * 2, y - 16 - p * 20, 3, 3, '#ffffff'); } ctx.globalAlpha = 1; }
  if (A.env) { const x = Math.round(mid + A.env.x * K), y = gy - 30 + Math.round(Math.sin(T * 2.4) * 4), s = A.env.s || 1; fr(x - 9 * s, y - 6 * s, 18 * s, 12 * s, '#2b1b24'); fr(x - 8 * s, y - 5 * s, 16 * s, 10 * s, '#ffffff'); pxLine(x - 8 * s, y - 5 * s, x, y + s, '#d8d1c3'); pxLine(x + 8 * s, y - 5 * s, x, y + s, '#d8d1c3'); fr(x - 2 * s, y - s, 4 * s, 4 * s, '#e8414f'); }
  if (A.yutT != null) { // 하늘로 던진 윷가락 4개
    const t = Math.min(1, (T - A.yutT) / 1.1), k = Math.sin(t * Math.PI); for (let i = 0; i < 4; i++) { const x = Math.round(mid + (-14 + i * 10) * K), y = Math.round(gy + 6 - k * 74 - (i % 2) * k * 10); ctx.save(); ctx.translate(x, y); ctx.rotate(t < 1 ? T * 14 + i : (i - 1.5) * 0.25); ctx.fillStyle = '#2b1b24'; ctx.fillRect(-3, -9, 6, 18); ctx.fillStyle = t < 1 ? (Math.floor(T * 14 + i) % 2 ? '#f6e3c4' : '#a8784a') : '#a8784a'; ctx.fillRect(-2, -8, 4, 16); ctx.restore(); } }
}

// ---------- 이야기 ----------
// 이야기 뼈대(실제 에피소드 아님 — 받으면 고칠 것. 12/24 다시 씀): 차에도 안 들어가는 길쭉한 상자 하나(A.gift)가 고속도로 → 시댁 → 친정을 지나며 모두가 정체를 궁금해함 → 장인만 0.1초 만에 알아봄 → 낚시 동맹.
//   마음의 줄기: 엄마는 30년 동안 설날 새벽 바다를 사진으로만 봤다 → 윷놀이 내기 → 온 가족 해돋이. 「엄마가 맡아 둘게」는 진짜로 맡아 둔 봉투 서른 장으로 돌아옴.
//   시댁·친정 어른은 다정하게만. 보리는 윷가락 하나를 챙김(9장).
const CH8_PROLOGUE = [
  { scene: 'hliving', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, hus: { x: 14 }, bori: { x: -54, pose: 'sit', face: 1, y: 4 }, gift: { x: 58, open: false } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch8.172') },
      { who: 'hee', text: tt('chapters/ch8.173') },
      { who: 'hus', text: tt('chapters/ch8.174') },
      { who: 'hee', text: tt('chapters/ch8.175') },
      { who: 'hus', text: tt('chapters/ch8.176') },
      { who: 'sys', text: tt('chapters/ch8.177') }] },
  { dur: 0.5 },
  { scene: 'nrest', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'idle', dir: 'down' }, hus: { x: -4 }, bori: { x: -60, pose: 'sit', face: 1, y: 4 }, ride8: { x: 44 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch8.178') },
      { who: 'hee', text: tt('chapters/ch8.12') },
      { who: 'hus', text: tt('chapters/ch8.179') },
      { who: 'sys', text: tt('chapters/ch8.180') },
      { who: 'hee', text: tt('chapters/ch8.181'), do() { A_().hee.shake = true; } },
      { who: 'hus', text: tt('chapters/ch8.182'), do() { A_().hee.shake = false; } },
      { who: 'hee', text: tt('chapters/ch8.183') },
      { who: 'hus', text: tt('chapters/ch8.184') },
      { who: 'sys', text: tt('chapters/ch8.185'), do() { const t = G.time; G.shake = 5; A_().mons = [{ type: 'car8', x: 84, y: 6, t0: t }, { type: 'brake8', x: -88, y: -18, t0: t + 0.3 }, { type: 'walnut8', x: 104, y: 10, t0: t + 0.5 }]; sfx('warn'); } },
      { who: 'hee', text: tt('chapters/ch8.186'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH8_JEON = [
  { scene: 'njeon', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, hus: { x: 30 }, bori: { x: -56, pose: 'sit', face: 1, y: 4 }, folk: [{ k: 'mil8', x: 2 }] }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch8.187') },
      { who: 'mil8', text: tt('chapters/ch8.188') },
      { who: 'hee', text: tt('chapters/ch8.189') },
      { who: 'mil8', text: tt('chapters/ch8.190'), do() { A_().gift = { x: 76, open: false }; } },
      { who: 'hus', text: tt('chapters/ch8.191') },
      { who: 'sys', text: tt('chapters/ch8.192'), do() { const A = A_(); A.gift = null; A.folk[0].x = -2; A.jeon = { x: 6, n: 1 }; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch8.193') },
      { who: 'mil8', text: tt('chapters/ch8.194') },
      { who: 'hus', text: tt('chapters/ch8.195') },
      { who: 'mil8', text: tt('chapters/ch8.196') },
      { who: 'hus', text: tt('chapters/ch8.197'), do() { sfx('slam'); } },
      { who: 'sys', text: tt('chapters/ch8.198'), do() { const t = G.time; A_().mons = [{ type: 'fjeon8', x: 84, y: 6, t0: t }, { type: 'leaf8', x: -88, y: -18, t0: t + 0.3 }, { type: 'skewer8', x: 104, y: 10, t0: t + 0.5 }]; G.shake = 4; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch8.199'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH8_INLAW = [
  { scene: 'ninlaw', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -48, pose: 'idle', dir: 'down' }, hus: { x: 6 }, bori: { x: -70, pose: 'sit', face: 1, y: 6 }, mom: { x: -22 }, gift: { x: 30, open: false } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch8.200') },
      { who: 'mom', text: tt('chapters/ch8.201') },
      { who: 'papa', text: tt('chapters/ch8.202'), do() { A_().papa = { x: 58, rod: false }; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch8.203'), do() { A_().hee.alert = true; } },
      { who: 'hus', text: tt('chapters/ch8.204'), do() { const A = A_(); A.hee.alert = false; A.gift = null; A.papa.rod = true; A.sparkle = true; sfx('open'); } },
      { who: 'papa', text: tt('chapters/ch8.205') },
      { who: 'hee', text: tt('chapters/ch8.206'), do() { A_().sparkle = false; A_().aura = true; sfx('ult'); } },
      { who: 'mom', text: tt('chapters/ch8.43'), do() { A_().aura = false; } },
      { who: 'hee', text: tt('chapters/ch8.207') },
      { who: 'mom', text: tt('chapters/ch8.208') },
      { who: 'hee', text: '…….' },
      { who: 'sys', text: tt('chapters/ch8.209'), do() { const t = G.time, A = A_(); A.hus = null; A.papa = null; G.shake = 7; A.mons = [{ type: 'fishduo', x: 40, y: 6, t0: t, sc: 1.5 }, { type: 'tv8', x: -92, y: 8, t0: t + 0.3 }]; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch8.210'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH8_YUT = [
  { scene: 'nyut', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'idle', dir: 'down', han: true }, hus: { x: 28 }, bori: { x: -58, pose: 'sit', face: 1, y: 6 }, papa: { x: 56, rod: true }, mom: { x: -6 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch8.46') },
      { who: 'hee', text: tt('chapters/ch8.47') },
      { who: 'mom', text: tt('chapters/ch8.211'), do() { A_().env = { x: -20, s: 1 }; sfx('coin'); } },
      { who: 'hee', text: tt('chapters/ch8.212') },
      { who: 'papa', text: tt('chapters/ch8.213') },
      { who: 'hee', text: tt('chapters/ch8.214') },
      { who: 'sys', text: tt('chapters/ch8.215'), do() { const A = A_(); A.env = { x: 0, s: 2 }; G.shake = 6; sfx('boss'); } },
      { who: 'env8', text: tt('chapters/ch8.216') },
      { who: 'hee', text: tt('chapters/ch8.217'), do() { A_().hee.shake = true; } },
      { who: 'mom', text: tt('chapters/ch8.218'), do() { A_().hee.shake = false; } },
      { who: 'hee', text: tt('chapters/ch8.219'), do() { const t = G.time; A_().hee.fist = true; A_().mons = [{ type: 'yut8', x: 96, y: 8, t0: t }, { type: 'horse8', x: -92, y: 10, t0: t + 0.2 }]; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH8_ENDING = [
  { scene: 'nyut', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'idle', dir: 'down', han: true }, hus: { x: 28 }, bori: { x: -58, pose: 'sit', face: 1, y: 6 }, papa: { x: 56, rod: true }, mom: { x: -6 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch8.58'), do() { A_().yutT = G.time; sfx('swing'); } },
      { who: 'sys', text: tt('chapters/ch8.220'), do() { const A = A_(); A.big = G.time + 0.1; A.bigText = tt('chapters/ch8.221'); A.bigCol = '#ffd84a'; G.shake = 5; sfx('lvl'); } },
      { who: 'hee', text: tt('chapters/ch8.222'), do() { const A = A_(); A.big = 0; A.sparkle = true; } },
      { who: 'papa', text: tt('chapters/ch8.223'), do() { A_().sparkle = false; } },
      { who: 'sys', text: tt('chapters/ch8.224'), do() { const A = A_(); A.yutT = null; A.yutm = true; A.bori.jump = true; sfx('bark'); } },
      { who: 'hee', text: tt('chapters/ch8.225'), do() { A_().yutm = false; A_().bori = null; } },
      { who: 'hus', text: tt('chapters/ch8.66') },
      { who: 'hee', text: tt('chapters/ch8.226') }] },
  { dur: 0.6 },
  { scene: 'nsun', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'down' }, hus: { x: 4 }, bori: { x: -54, pose: 'sit', face: 1, y: 4 }, papa: { x: 38, rod: true }, mom: { x: 66 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch8.227') },
      { who: 'mom', text: tt('chapters/ch8.228') },
      { who: 'papa', text: tt('chapters/ch8.229') },
      { who: 'mom', text: tt('chapters/ch8.230') },
      { who: 'papa', text: tt('chapters/ch8.231') },
      { who: 'mom', text: tt('chapters/ch8.232'), do() { A_().bundle8 = { x: 52 }; sfx('open'); } },
      { who: 'sys', text: tt('chapters/ch8.233') },
      { who: 'hee', text: tt('chapters/ch8.234'), do() { A_().sparkle = true; A_().hee.alert = true; } },
      { who: 'hee', text: tt('chapters/ch8.235'), do() { A_().sparkle = false; A_().hee.alert = false; } },
      { who: 'mom', text: tt('chapters/ch8.236') },
      { who: 'hus', text: tt('chapters/ch8.237'), do() { A_().bundle8 = null; } },
      { who: 'sys', text: tt('chapters/ch8.238'), do() { A_().snap10 = G.time; A_().pho10 = { k: 'sun8', w: true, t0: G.time }; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch8.76'), do() { A_().pho10 = null; A_().sparkle = true; } },
      { who: 'sys', text: tt('chapters/ch8.77'), do() { const A = A_(); A.sparkle = false; A.big = G.time + 0.3; A.bigText = tt('chapters/ch8.78'); A.bigCol = '#ff7ab8'; sfx('lvl'); } }] },
  { dur: 1.0 }
];

// ---------- 스테이지 소품 ----------
function d8Car(col) { const c = mkCanvas(38, 24), g = c.getContext('2d'); pRect(g, 8, 0, 22, 11, OK); pRect(g, 9, 1, 20, 10, '#cfeaff'); pRect(g, 18, 1, 2, 10, OK); pRect(g, 0, 9, 38, 12, OK); pRect(g, 1, 10, 36, 9, col); pRect(g, 1, 16, 36, 2, 'rgba(0,0,0,0.18)'); pRect(g, 1, 12, 3, 3, '#fff2b0'); pRect(g, 34, 12, 3, 3, '#ff363c'); for (const x of [9, 28]) { pCirc(g, x, 20, 4, OK); pCirc(g, x, 20, 2, '#a0a6b0'); } return c; }
function d8Booth(col, kind) { const c = mkCanvas(42, 40), g = c.getContext('2d'); pRect(g, 2, 8, 38, 32, OK); pRect(g, 3, 9, 36, 30, '#f7f3ea'); pRect(g, 0, 0, 42, 11, OK); for (let i = 0; i < 8; i++) pRect(g, 1 + i * 5, 1, 5, 9, i % 2 ? '#ffffff' : col); pRect(g, 5, 14, 32, 12, OK); pRect(g, 6, 15, 30, 10, '#ffe9a8'); for (let i = 0; i < 5; i++) { pCirc(g, 9 + i * 6, 21, 2, kind ? '#d9a520' : '#9c5418'); pRect(g, 8 + i * 6, 19, 2, 1, kind ? '#fff2b0' : '#d9822b'); } pRect(g, 3, 28, 36, 2, OK); return c; }
function d8Sign() { const c = mkCanvas(30, 34), g = c.getContext('2d'); pRect(g, 13, 16, 4, 18, OK); pRect(g, 14, 16, 2, 17, '#a0a6b0'); pRect(g, 0, 0, 30, 18, OK); pRect(g, 1, 1, 28, 16, '#2f8a4a'); pRect(g, 5, 4, 2, 10, '#ffffff'); pRect(g, 3, 4, 1, 4, '#ffffff'); pRect(g, 8, 4, 1, 4, '#ffffff'); pRect(g, 12, 4, 2, 10, '#ffffff'); pRect(g, 14, 4, 2, 5, '#ffffff'); pRect(g, 19, 8, 7, 2, '#ffffff'); pRect(g, 23, 6, 1, 6, '#ffffff'); return c; }
function d8Cone() { const c = mkCanvas(12, 14), g = c.getContext('2d'); for (let i = 0; i < 10; i++) { const w = 2 + Math.floor(i * 0.7); pRect(g, 6 - w / 2 - 1, i, w + 2, 1, OK); pRect(g, 6 - w / 2, i, w, 1, i > 3 && i < 7 ? '#ffffff' : '#ff8a3c'); } pRect(g, 0, 10, 12, 4, OK); pRect(g, 1, 11, 10, 2, '#ff8a3c'); return c; }
function d8Burner() { const c = mkCanvas(30, 22), g = c.getContext('2d'); pRect(g, 1, 10, 24, 12, OK); pRect(g, 2, 11, 22, 10, '#a0a6b0'); pCirc(g, 20, 17, 2, '#e8414f'); pRect(g, 0, 4, 26, 6, OK); pRect(g, 1, 5, 24, 4, '#30323d'); pRect(g, 25, 5, 5, 3, '#5e3a24'); for (let i = 0; i < 3; i++) { pRect(g, 3 + i * 7, 2, 6, 3, OK); pRect(g, 4 + i * 7, 2, 4, 2, i % 2 ? '#ffd84a' : '#ffe9a8'); } return c; }
function d8Basket() { const c = mkCanvas(30, 20), g = c.getContext('2d'); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { pRect(g, 3 + r * 3 + i * 6, 6 - r * 3, 7, 5, OK); pRect(g, 4 + r * 3 + i * 6, 7 - r * 3, 5, 3, (i + r) % 3 === 0 ? '#7ccf5a' : '#ffd84a'); } pRect(g, 0, 10, 30, 10, OK); pRect(g, 1, 11, 28, 8, '#c8945a'); for (let x = 2; x < 28; x += 4) pRect(g, x, 11, 2, 8, '#a87440'); return c; }
function d8Sack() { const c = mkCanvas(18, 24), g = c.getContext('2d'); pRect(g, 1, 3, 16, 21, OK); pRect(g, 2, 4, 14, 19, '#f7f3ea'); pRect(g, 3, 0, 12, 4, OK); pRect(g, 4, 1, 10, 2, '#d8d1c3'); pRect(g, 2, 9, 14, 7, '#ffd84a'); pRect(g, 5, 11, 8, 3, '#e8414f'); return c; }
function d8Jar(s) { const w = 16 + s * 4, h = 20 + s * 4, c = mkCanvas(w, h), g = c.getContext('2d'); pCirc(g, w / 2, h / 2 + 3, w / 2 - 1, OK); pCirc(g, w / 2, h / 2 + 3, w / 2 - 2, '#8a4a34'); pCirc(g, w / 2 - 3, h / 2, 2, '#c07a58'); pRect(g, 2, 2, w - 4, 5, OK); pRect(g, 3, 3, w - 6, 3, '#a85f44'); pRect(g, w / 2 - 2, 0, 4, 3, OK); return c; }
function d8Najeon() { const c = mkCanvas(46, 50), g = c.getContext('2d'); pRect(g, 0, 0, 46, 50, OK); pRect(g, 1, 1, 44, 46, '#2a2430'); pRect(g, 22, 1, 2, 46, OK); pRect(g, 2, 47, 5, 3, OK); pRect(g, 39, 47, 5, 3, OK); for (let i = 0; i < 24; i++) pRect(g, 3 + (i * 13) % 39, 4 + (i * 17) % 40, 2, 2, ['#9fe8ff', '#ffd1e6', '#c8f0d0', '#fff6e0'][i % 4]); pCirc(g, 19, 25, 2, '#ffd84a'); pCirc(g, 27, 25, 2, '#ffd84a'); return c; }
function d8Sofa() { const c = mkCanvas(46, 22), g = c.getContext('2d'); pRect(g, 0, 4, 46, 16, OK); pRect(g, 1, 5, 44, 7, '#b07a4a'); pRect(g, 1, 12, 44, 7, '#96643a'); pRect(g, 0, 0, 7, 20, OK); pRect(g, 1, 1, 5, 18, '#96643a'); pRect(g, 39, 0, 7, 20, OK); pRect(g, 40, 1, 5, 18, '#96643a'); pRect(g, 22, 5, 1, 14, '#7a4e2a'); return c; }
function d8Tv() { const c = mkCanvas(36, 34), g = c.getContext('2d'); pRect(g, 0, 0, 36, 22, OK); pRect(g, 2, 2, 32, 9, '#9fd8ff'); pRect(g, 2, 11, 32, 9, '#3a78c0'); pRect(g, 18, 12, 8, 4, '#ff9fa8'); pRect(g, 25, 11, 3, 6, '#ff9fa8'); for (let i = 0; i < 9; i++) pRect(g, 8 + i, 13 - i, 1, 1, OK); pRect(g, 1, 22, 34, 12, OK); pRect(g, 2, 23, 32, 10, '#a8784a'); pRect(g, 17, 23, 1, 10, OK); return c; }
function d8Orchid() { const c = mkCanvas(20, 26), g = c.getContext('2d'); for (let i = 0; i < 7; i++) for (let k = 0; k < 12; k++) pRect(g, Math.round(10 + (i - 3) * k * 0.24), 15 - k, 2, 1, i % 2 ? '#4f9a3f' : '#7ccf5a'); pCirc(g, 5, 5, 2, '#ff9fcf'); pCirc(g, 14, 3, 2, '#ff9fcf'); pRect(g, 4, 15, 12, 11, OK); pRect(g, 5, 16, 10, 9, '#ffffff'); pRect(g, 5, 19, 10, 2, '#6fb8ff'); return c; }
function d8Fruit() { const c = mkCanvas(30, 20), g = c.getContext('2d'); pCirc(g, 9, 6, 4, OK); pCirc(g, 9, 6, 3, '#e6d39e'); pCirc(g, 20, 6, 4, OK); pCirc(g, 20, 6, 3, '#e8414f'); pCirc(g, 15, 4, 4, OK); pCirc(g, 15, 4, 3, '#ff8a3c'); pRect(g, 0, 9, 30, 5, OK); pRect(g, 1, 10, 28, 3, '#8a4a34'); pRect(g, 4, 14, 3, 6, OK); pRect(g, 23, 14, 3, 6, OK); return c; }
function d8Persimmon() { const c = mkCanvas(48, 58), g = c.getContext('2d'); pRect(g, 21, 24, 7, 34, OK); pRect(g, 22, 24, 5, 33, '#6a4a34'); for (const [x, y, r] of [[24, 14, 13], [12, 22, 10], [36, 22, 10]]) pCirc(g, x, y, r, OK); for (const [x, y, r] of [[24, 14, 12], [12, 22, 9], [36, 22, 9]]) pCirc(g, x, y, r, '#8a7a3a'); for (const [x, y] of [[16, 10], [27, 7], [34, 16], [9, 20], [22, 20], [39, 24], [14, 27], [31, 26]]) { pCirc(g, x, y, 3, OK); pCirc(g, x, y, 2, '#ff8a3c'); } return c; }
function d8Lantern() { const c = mkCanvas(16, 38), g = c.getContext('2d'); pRect(g, 7, 0, 2, 38, OK); pRect(g, 3, 6, 10, 16, OK); pRect(g, 4, 7, 8, 7, '#e8414f'); pRect(g, 4, 14, 8, 7, '#3a78c0'); pRect(g, 5, 9, 2, 10, 'rgba(255,255,255,0.4)'); pRect(g, 5, 22, 6, 4, '#ffd84a'); return c; }
function d8Fence() { const c = mkCanvas(44, 26), g = c.getContext('2d'); pRect(g, 0, 8, 44, 18, OK); pRect(g, 1, 9, 42, 16, '#e6d0a8'); for (let y = 12; y < 24; y += 5) for (let x = 2 + (y % 2) * 4; x < 40; x += 9) pRect(g, x, y, 6, 3, '#b8a080'); pRect(g, 0, 0, 44, 9, OK); for (let i = 0; i < 7; i++) { pRect(g, 1 + i * 6, 1, 5, 7, '#4a5060'); pRect(g, 2 + i * 6, 1, 3, 2, '#7a8294'); } return c; }

// ---------- 스테이지 바닥·소품 배치 ----------
function groundRest(X) {
  const { g, R, cx } = X;
  // 고속도로 휴게소: 아스팔트 주차장 + 흰 주차선 + 가운데 노란 차선 길
  g.fillStyle = '#7a7e88'; g.fillRect(0, 0, WORLD_W, WORLD_H); for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? '#72767f' : '#858993'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 2, 1); }
  g.fillStyle = '#e8ecf2'; for (let y = 110; y < WORLD_H - 60; y += 46) { g.fillRect(20, y, 58, 2); g.fillRect(WORLD_W - 78, y, 58, 2); }
  g.fillStyle = '#8c909a'; g.fillRect(cx - 34, 0, 68, WORLD_H); g.fillStyle = '#ffd84a'; g.fillRect(cx - 34, 0, 2, WORLD_H); g.fillRect(cx + 32, 0, 2, WORLD_H); g.fillStyle = '#ffffff'; for (let y = 10; y < WORLD_H; y += 34) g.fillRect(cx - 1, y, 2, 18);
}
function decorRest(X) {
  const { add, scatter } = X, CC = ['#e8414f', '#ffffff', '#3a78c0', '#ffd84a', '#7ccf5a', '#8a919e'];
  let k = 0; for (let y = 146; y < WORLD_H - 90; y += 92) { add(d8Car(CC[k++ % 6]), 50, y, 17, 14); add(d8Car(CC[k++ % 6]), WORLD_W - 50, y + 46, 17, 14); }
  add(d8Booth('#e8414f', 0), 116, 190, 18, 12); add(d8Booth('#ff8a3c', 1), WORLD_W - 116, 330, 18, 12); add(d8Sign(), 112, 420, 4, 10); add(d8Sign(), WORLD_W - 112, 560, 4, 10);
  scatter(6, () => d8Cone(), 5, 10, { avoidBoss: true });
}
function groundJeon(X) {
  const { g, R, cx } = X;
  // 시댁 마루: 넓은 나무 널 + 가운데 신문지 길
  for (let y = 0; y < WORLD_H; y += 12) { g.fillStyle = y % 24 ? '#d8a868' : '#cf9e5e'; g.fillRect(0, y, WORLD_W, 12); g.fillStyle = '#b8844a'; g.fillRect(0, y + 11, WORLD_W, 1); for (let x = Math.floor(R() * 60); x < WORLD_W; x += 60) g.fillRect(x, y, 1, 11); }
  for (let y = 90; y < WORLD_H - 90; y += 44) { const o = Math.round(R() * 14 - 7); g.fillStyle = '#d0d0ca'; g.fillRect(cx - 44 + o, y, 88, 40); g.fillStyle = '#eeeeea'; g.fillRect(cx - 43 + o, y + 1, 86, 38); g.fillStyle = '#b8bcc4'; g.fillRect(cx - 38 + o, y + 5, 40, 4); for (let i = 0; i < 7; i++) { g.fillRect(cx - 38 + o, y + 13 + i * 3, 32 + (i % 3) * 3, 1); g.fillRect(cx + 4 + o, y + 21 + (i % 5) * 3, 32, 1); } g.fillRect(cx + 6 + o, y + 5, 28, 13); }
  for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,230,120,0.5)'; g.fillRect(Math.floor(cx - 40 + R() * 80), Math.floor(90 + R() * (WORLD_H - 180)), 3, 2); }
}
function decorJeon(X) {
  const { add, scatter } = X;
  for (let y = 146; y < WORLD_H - 90; y += 116) { add(d8Burner(), 54, y, 13, 12); add(d8Basket(), WORLD_W - 54, y + 58, 13, 12); }
  add(d8Jar(2), 128, 210, 10, 10); add(d8Jar(1), 146, 226, 8, 8); add(d8Jar(2), WORLD_W - 132, 500, 10, 10);
  scatter(6, () => d8Sack(), 8, 10, { avoidBoss: true });
}
function groundInlaw(X) {
  const { g, R, cx } = X;
  // 친정 거실: 따뜻한 장판 + 가운데 전통 무늬 카펫
  g.fillStyle = '#e8cf96'; g.fillRect(0, 0, WORLD_W, WORLD_H); for (let y = 0; y < WORLD_H; y += 40) { g.fillStyle = '#dcc084'; g.fillRect(0, y, WORLD_W, 1); } for (let x = 0; x < WORLD_W; x += 60) { g.fillStyle = '#dcc084'; g.fillRect(x, 0, 1, WORLD_H); } for (let i = 0; i < 200; i++) { g.fillStyle = '#f0dcae'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 3, 1); }
  g.fillStyle = '#8a1e2c'; g.fillRect(cx - 62, 120, 124, WORLD_H - 230); g.fillStyle = '#c8404e'; g.fillRect(cx - 58, 124, 116, WORLD_H - 238); g.fillStyle = '#e6c060'; g.fillRect(cx - 54, 128, 108, 1); g.fillRect(cx - 54, WORLD_H - 119, 108, 1); g.fillRect(cx - 54, 128, 1, WORLD_H - 246); g.fillRect(cx + 53, 128, 1, WORLD_H - 246);
  for (let y = 150; y < WORLD_H - 130; y += 48) for (const dx of [-32, 0, 32]) { pCirc(g, cx + dx, y + (dx ? 24 : 0), 6, '#e6c060'); pCirc(g, cx + dx, y + (dx ? 24 : 0), 4, '#8a1e2c'); pCirc(g, cx + dx, y + (dx ? 24 : 0), 2, '#e6c060'); }
}
function decorInlaw(X) {
  const { add, scatter } = X;
  for (let y = 160; y < WORLD_H - 90; y += 170) { add(d8Najeon(), 48, y, 20, 14); add(d8Sofa(), WORLD_W - 52, y + 80, 20, 12); }
  add(d8Tv(), WORLD_W - 50, 160, 16, 12); add(d8Tv(), 52, 590, 16, 12); add(d8Orchid(), 116, 250, 6, 8); add(d8Orchid(), WORLD_W - 118, 430, 6, 8);
  scatter(5, () => d8Fruit(), 12, 10, { avoidBoss: true });
}
function groundYut(X) {
  const { g, R, cx } = X;
  // 마당: 흙바닥 + 멍석 + 큰 윷판(바깥 20자리 + 가운데 대각선)
  g.fillStyle = '#d8b880'; g.fillRect(0, 0, WORLD_W, WORLD_H); for (let i = 0; i < 700; i++) { g.fillStyle = R() < 0.5 ? '#cba870' : '#e2c692'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 3, 1); }
  const S = 200, y0 = 210; g.fillStyle = '#a87c3c'; g.fillRect(cx - S / 2 - 16, y0 - 16, S + 32, S + 32); g.fillStyle = '#e6c878'; g.fillRect(cx - S / 2 - 13, y0 - 13, S + 26, S + 26); g.fillStyle = '#d4b260'; for (let y = y0 - 12; y < y0 + S + 12; y += 4) for (let x = cx - S / 2 - 12 + (y % 8 ? 4 : 0); x < cx + S / 2 + 10; x += 8) g.fillRect(x, y, 4, 1);
  const pt = (x, y, big) => { pCirc(g, x, y, big ? 11 : 7, '#5e3a24'); pCirc(g, x, y, big ? 9 : 5, big ? '#e8414f' : '#fff6e0'); if (big) pCirc(g, x, y, 5, '#ffd84a'); };
  g.fillStyle = '#5e3a24'; for (let i = 0; i <= S; i++) { g.fillRect(cx - S / 2 + i, y0 + i, 1, 1); g.fillRect(cx + S / 2 - i, y0 + i, 1, 1); } g.fillRect(cx - S / 2, y0, S, 1); g.fillRect(cx - S / 2, y0 + S, S, 1); g.fillRect(cx - S / 2, y0, 1, S); g.fillRect(cx + S / 2, y0, 1, S);
  for (let i = 0; i <= 5; i++) { const k = i * S / 5, b = i === 0 || i === 5; pt(cx - S / 2 + k, y0, b); pt(cx - S / 2 + k, y0 + S, b); if (!b) { pt(cx - S / 2, y0 + k, false); pt(cx + S / 2, y0 + k, false); } }
  for (const k of [1 / 6, 1 / 3, 2 / 3, 5 / 6]) { pt(cx - S / 2 + S * k, y0 + S * k, false); pt(cx + S / 2 - S * k, y0 + S * k, false); } pt(cx, y0 + S / 2, true);
  g.fillStyle = '#b8b4ac'; for (let y = 460; y < WORLD_H; y += 26) { pCirc(g, cx + Math.round(Math.sin(y) * 8), y, 11, '#8a867e'); pCirc(g, cx + Math.round(Math.sin(y) * 8), y - 1, 10, '#c8c4bc'); }
}
function decorYut(X) {
  const { add, scatter } = X;
  add(d8Persimmon(), 58, 190, 9, 18); add(d8Persimmon(), WORLD_W - 58, 560, 9, 18); add(d8Fence(), 50, 470, 18, 10); add(d8Fence(), WORLD_W - 50, 250, 18, 10);
  for (const [x, y, s] of [[50, 330, 2], [70, 344, 1], [46, 352, 0], [WORLD_W - 52, 400, 2], [WORLD_W - 74, 412, 1]]) add(d8Jar(s), x, y, 7 + s * 2, 6);
  for (const y of [150, 480]) { add(d8Lantern(), 130, y, 3, 10); add(d8Lantern(), WORLD_W - 130, y, 3, 10); }
  scatter(4, () => d8Jar(1), 9, 10, { avoidBoss: true, ymin: 470 });
}

// ---------- 보스 공용 ----------
function n8OnLine(x, y, a, len, w) { const ux = Math.cos(a), uy = Math.sin(a), rx = G.P.x - x, ry = G.P.y - y, along = rx * ux + ry * uy, side = -rx * uy + ry * ux; return along > -6 && along < len + 6 && Math.abs(side) < w / 2 + 4; }
function n8Slam(e, r, mul, col) { G.shake = 8; sfx('slam'); burst(e.x, e.y, col, 18, 100); G.fx.push({ k: 'ring', x: e.x, y: e.y - 4, r, col, t: 0, dur: 0.4 }); if (Math.hypot(G.P.x - e.x, G.P.y - e.y) < r) hurtPlayer(e.atk * mul, e); }
const n8Top = () => (G.world.top || 34) + 20;
const n8In = (x, y) => ({ x: clamp(x, 30, G.world.W - 30), y: clamp(y, n8Top(), G.world.H - 30) });
/** 희수 주변 예고 원 n개 */
function n8Marks(e, n, r, dur, sx, sy) { e.marks = []; for (let i = 0; i < n; i++) { const m = n8In(G.P.x + (i ? rand(-(sx || 80), sx || 80) : 0), G.P.y + (i ? rand(-(sy || 60), sy || 60) : 0)); e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r, t: 0, dur }); } }
function n8Boom(e, r, mul, col) { G.shake = 5; sfx('slam'); for (const m of e.marks || []) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 80); } if ((e.marks || []).some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * mul, e); e.marks = null; }
/** 뛰어올라 희수 자리에 내려찍기 준비·이동 */
function n8Leap(e, r, dur) { e.stT = dur; const p = n8In(G.P.x, G.P.y); e.tx = p.x; e.ty = p.y; e.jx = e.x; e.jy = e.y; e.jT = dur; G.fx.push({ k: 'circle', x: e.tx, y: e.ty, r, t: 0, dur }); }
function n8LeapMove(e, h) { const p = 1 - Math.max(0, e.stT) / e.jT; e.x = lerp(e.jx, e.tx, p); e.y = lerp(e.jy, e.ty, p); e.hopY = Math.sin(p * Math.PI) * h; }
/** 윷 결과: 도 1 · 개 2 · 걸 3 · 윷 4 · 모 5 (실제 윷 확률과 비슷하게) */
const n8Yut = () => { const u = Math.random(); return u < 0.2 ? 1 : u < 0.52 ? 2 : u < 0.82 ? 3 : u < 0.93 ? 4 : 5; };
const YUT_NAME = () => ['', tt('chapters/ch8.79'), tt('chapters/ch8.80'), tt('chapters/ch8.81'), tt('chapters/ch8.82'), tt('chapters/ch8.60')];

regChapter({
  c: 8, name: tt('chapters/ch8.83'), title: tt('chapters/ch8.84'), pick: [tt('chapters/ch8.83'), tt('chapters/ch8.83')], lv: 50, baseL: 40, // 7장 5회차 수준
  zones: [
    { name: tt('chapters/ch8.85'), sub: 'STAGE 30', quota: 48, max: 14, spawnInt: 1.05, mons: [['car8', 4], ['brake8', 4], ['walnut8', 3], ['potato8', 3]], boss: 'jamking', theme: 'rest8', next: tt('chapters/ch8.86') },
    { name: tt('chapters/ch8.86'), sub: 'STAGE 31', quota: 50, max: 14, spawnInt: 1.05, mons: [['fjeon8', 4], ['leaf8', 4], ['skewer8', 3], ['flour8', 3]], boss: 'jeonking', theme: 'jeon8', next: tt('chapters/ch8.87') },
    { name: tt('chapters/ch8.87'), sub: 'STAGE 32', quota: 52, max: 15, spawnInt: 1.0, mons: [['tv8', 3], ['remote8', 4], ['pear8', 4], ['cushion8', 3]], boss: 'fishduo', theme: 'inlaw8', next: tt('chapters/ch8.88') },
    { name: tt('chapters/ch8.88'), sub: 'FINAL STAGE', quota: 54, max: 15, spawnInt: 1.0, mons: [['yut8', 4], ['horse8', 4], ['bowl8', 3], ['pouch8', 3]], boss: 'envking', theme: 'yut8', next: '' },
  ],
  mons: {
    car8:     { name: tt('chapters/ch8.89'), spr: 'car8',     hp: 2200, atk: 140, def: 25, spd: 60, xp: 292, gold: [73, 95], r: 8, ai: 'charge', col: '#6fb8ff' },
    brake8:   { name: tt('chapters/ch8.90'), spr: 'brake8',   hp: 1550, atk: 134, def: 18, spd: 60, xp: 288, gold: [73, 95], r: 6, ai: 'float', col: '#e8414f', fly: 1 },
    walnut8:  { name: tt('chapters/ch8.91'), spr: 'walnut8',  hp: 2100, atk: 134, def: 24, spd: 38, xp: 290, gold: [73, 95], r: 7, ai: 'hop', col: '#d9822b' },
    potato8:  { name: tt('chapters/ch8.92'), spr: 'potato8',  hp: 1700, atk: 137, def: 19, spd: 32, xp: 292, gold: [73, 95], r: 6, ai: 'ranged', proj: 'chip', col: '#ffd84a' },
    fjeon8:   { name: tt('chapters/ch8.93'), spr: 'fjeon8',   hp: 2200, atk: 138, def: 25, spd: 40, xp: 300, gold: [75, 98], r: 6, ai: 'hop', col: '#ffd84a' },
    leaf8:    { name: tt('chapters/ch8.94'), spr: 'leaf8',    hp: 1650, atk: 139, def: 19, spd: 62, xp: 298, gold: [75, 98], r: 6, ai: 'float', col: '#3f8a34', fly: 1 },
    skewer8:  { name: tt('chapters/ch8.95'), spr: 'skewer8',  hp: 1950, atk: 145, def: 22, spd: 62, xp: 302, gold: [75, 98], r: 6, ai: 'charge', col: '#ff7b8a' },
    flour8:   { name: tt('chapters/ch8.96'), spr: 'flour8',   hp: 1800, atk: 142, def: 20, spd: 32, xp: 302, gold: [75, 98], r: 6, ai: 'ranged', proj: 'flash', col: '#ffffff' },
    tv8:      { name: tt('chapters/ch8.97'), spr: 'tv8',      hp: 1950, atk: 147, def: 22, spd: 32, xp: 314, gold: [77, 100], r: 7, ai: 'ranged', proj: 'water', col: '#6fb8ff' },
    remote8:  { name: tt('chapters/ch8.98'), spr: 'remote8',  hp: 1900, atk: 146, def: 21, spd: 64, xp: 312, gold: [77, 100], r: 6, ai: 'charge', col: '#30323d' },
    pear8:    { name: tt('chapters/ch8.99'), spr: 'pear8',    hp: 2350, atk: 142, def: 26, spd: 40, xp: 314, gold: [77, 100], r: 6, ai: 'hop', col: '#e6d39e' },
    cushion8: { name: tt('chapters/ch8.100'), spr: 'cushion8', hp: 2750, atk: 145, def: 30, spd: 42, xp: 318, gold: [77, 100], r: 7, ai: 'chase', col: '#e8414f' },
    yut8:     { name: tt('chapters/ch8.101'), spr: 'yut8',     hp: 2000, atk: 152, def: 22, spd: 64, xp: 326, gold: [80, 104], r: 6, ai: 'charge', col: '#f6e3c4' },
    horse8:   { name: tt('chapters/ch8.102'), spr: 'horse8',   hp: 2450, atk: 148, def: 27, spd: 42, xp: 326, gold: [80, 104], r: 7, ai: 'hop', col: '#8a5a3a' },
    bowl8:    { name: tt('chapters/ch8.103'), spr: 'bowl8',    hp: 2700, atk: 150, def: 29, spd: 42, xp: 332, gold: [80, 104], r: 7, ai: 'chase', col: '#9fe8ff' },
    pouch8:   { name: tt('chapters/ch8.104'), spr: 'pouch8',   hp: 1900, atk: 151, def: 21, spd: 32, xp: 330, gold: [80, 104], r: 6, ai: 'ranged', proj: 'coin', col: '#e8414f' },
    jamking:  { name: tt('chapters/ch8.105'), spr: 'jambus', scale: 3.0, crown: 1, hp: 64000, atk: 145, def: 35, spd: 30, xp: 17600, gold: [3600, 3950], r: 25, ai: 'jamking', boss: 1, col: '#e8414f', drops: ['k8_bojagi', 'b_saek8'] },
    jeonking: { name: tt('chapters/ch8.106'), spr: 'jeonpan', scale: 3.0, crown: 1, hp: 75000, atk: 152, def: 37, spd: 28, xp: 19800, gold: [3850, 4200], r: 26, ai: 'jeonking', boss: 1, col: '#ffd84a', drops: ['k8_turner', 'k8_mompe'] },
    fishduo:  { name: tt('chapters/ch8.107'), spr: 'fishduo', scale: 3.0, crown: 1, hp: 86000, atk: 158, def: 40, spd: 32, xp: 22000, gold: [4100, 4450], r: 26, ai: 'fishduo', boss: 1, col: '#6fb8ff', drops: ['k8_hat', 'k8_glove'] },
    envking:  { name: tt('chapters/ch8.108'), spr: 'envking', scale: 3.0, crown: 1, hp: 101000, atk: 167, def: 42, spd: 32, xp: 26400, gold: [0, 0], r: 24, ai: 'envking', boss: 1, col: '#ffffff', fly: 1, drops: ['k8_gomusin', 'k8_lens', 'toy_pouch8'] },
  },
  ai: {
    // 귀성길 정체 대마왕: 차선 3개(세로 줄) → 「차선 변경!」 한 번 더 · 경적 부채꼴 · 끼어들기 연속 돌진 · 차량 호출
    jamking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      const lanes = d => { const g0 = enr ? 46 : 58, off = e.laneN ? g0 / 2 : 0; e.cols = [-1, 0, 1].map(k => clamp(G.P.x + k * g0 + off, 30, G.world.W - 30)); for (const x of e.cols) G.fx.push({ k: 'line', x, y: 30, a: Math.PI / 2, len: G.world.H - 50, w: 24, t: 0, dur: d }); e.stT = d; };
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['lanes', 'cutin', 'honk', 'lanes', 'call'][e.cyc % 5]; e.st = pat;
          if (pat === 'lanes') { e.laneN = 0; lanes(enr ? 0.95 : 1.15); bubble(e, choice([tt('chapters/ch8.109'), tt('chapters/ch8.110')]), 1.1); }
          if (pat === 'honk') { e.stT = 0.5; bubble(e, tt('chapters/ch8.111'), 1.1); }
          if (pat === 'cutin') { e.st = 'tele'; e.dashN = enr ? 3 : 2; e.stT = 0.65; aimDash(e, 280, e.r * 1.2, choice([tt('chapters/ch8.112'), tt('chapters/ch8.113')])); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'brake8' : 'car8', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch8.114'), 1.2); } } return; }
      if (e.st === 'lanes' && e.stT <= 0) { G.shake = 6; sfx('slam'); for (const x of e.cols || []) burst(x, G.P.y, '#ff363c', 8, 100); if ((e.cols || []).some(x => Math.abs(G.P.x - x) < 16)) hurtPlayer(e.atk * 1.45, e); if (!e.laneN) { e.laneN = 1; lanes(enr ? 0.7 : 0.9); bubble(e, tt('chapters/ch8.115'), 0.9); return; } }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 16)) * 3; if (dashStep(e, 300, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; } } return; }
      if (e.st === 'honk' && e.stT <= 0) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 11 : 8; for (let i = 0; i < n; i++) shootAt(e, 'note', a0 + (i - (n - 1) / 2) * 0.18, 100); sfx('warn'); }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 산더미 전 부치기 대마왕: 기름 튀기(예고 원 여러 개) · 「뒤집기!」 뛰어올라 내려찍기(연속) · 전 부채꼴 · 달궈진 팬(자기 둘레) · 전 호출
    jeonking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['oil', 'flip', 'jeon', 'heat', 'call'][e.cyc % 5]; e.st = pat;
          if (pat === 'oil') { e.stT = 1.1; n8Marks(e, enr ? 6 : 4, 32, 1.1); bubble(e, choice([tt('chapters/ch8.116'), tt('chapters/ch8.117')]), 1.1); }
          if (pat === 'flip') { e.flipN = enr ? 2 : 1; n8Leap(e, 58, enr ? 0.85 : 1.05); bubble(e, tt('chapters/ch8.118'), 1.0); }
          if (pat === 'jeon') { e.stT = 0.5; bubble(e, choice([tt('chapters/ch8.119'), tt('chapters/ch8.120')]), 1.1); }
          if (pat === 'heat') { e.stT = enr ? 0.8 : 1.0; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 74, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch8.121'), 1.1); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'leaf8' : 'fjeon8', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch8.122'), 1.2); } } return; }
      if (e.st === 'oil' && e.stT <= 0 && e.marks) n8Boom(e, 32, 1.45, '#ffd84a');
      if (e.st === 'flip') { n8LeapMove(e, 66); if (e.stT <= 0) { e.hopY = 0; n8Slam(e, 58, 1.6, '#ffd84a'); if (--e.flipN > 0) { n8Leap(e, 58, 0.75); bubble(e, tt('chapters/ch8.123'), 0.8); return; } } }
      if (e.st === 'jeon' && e.stT <= 0) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 10 : 7; for (let i = 0; i < n; i++) shootAt(e, 'jeon', a0 + (i - (n - 1) / 2) * 0.2, 98); sfx('pop'); }
      if (e.st === 'heat' && e.stT <= 0) n8Slam(e, 74, 1.55, '#ff8a3c');
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.8; }
    },
    // 장인·사위 낚시 동맹: 낚싯줄 두 개가 엇갈림(장인 → 사위, 따로 터짐) · 발밑 캐스팅 연속 · 고무보트 돌진 · 둘이 같이 챔질(끌려감) · 호출
    fishduo(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt; if (e.st !== 'dash') e.hopY = 4 + Math.sin(e.t * 2.6) * 3;
      const cast = d => { const a = Math.atan2(G.P.y - e.y, G.P.x - e.x), s = e.who ? 1 : -1; e.las = enr ? [a, a + s * 0.55, a - s * 0.9] : [a, a + s * 0.6]; for (const l of e.las) G.fx.push({ k: 'line', x: e.x, y: e.y - 6, a: l, len: 250, w: 22, t: 0, dur: d }); e.stT = d; };
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['cast', 'boat', 'chase', 'haul', 'call'][e.cyc % 5]; e.st = pat; e.shT = 0;
          if (pat === 'cast') { e.who = 0; cast(enr ? 0.8 : 1.0); bubble(e, tt('chapters/ch8.124'), 1.1); }
          if (pat === 'chase') { e.left = enr ? 5 : 4; e.pend = []; e.stT = 3.4; bubble(e, tt('chapters/ch8.125'), 1.3); }
          if (pat === 'boat') { e.st = 'tele'; e.stT = 0.7; aimDash(e, 300, e.r * 1.2, tt('chapters/ch8.126')); }
          if (pat === 'haul') { e.stT = 1.5; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 62, t: 0, dur: e.stT }); bubble(e, tt('chapters/ch8.127'), 1.4); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'remote8' : 'tv8', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch8.128'), 1.2); } } return; }
      if (e.st === 'cast' && e.stT <= 0) { G.shake = 5; sfx('slam'); for (const l of e.las || []) burst(e.x + Math.cos(l) * 60, e.y + Math.sin(l) * 60, '#6fb8ff', 8, 110); if ((e.las || []).some(l => n8OnLine(e.x, e.y - 6, l, 250, 22))) hurtPlayer(e.atk * 1.4, e); if (!e.who) { e.who = 1; cast(enr ? 0.65 : 0.85); bubble(e, tt('chapters/ch8.129'), 0.9); return; } }
      if (e.st === 'chase') { e.shT -= dt; if (e.left > 0 && e.shT <= 0) { e.left--; e.shT = 0.5; const m = Object.assign(n8In(G.P.x, G.P.y), { t: 0.85 }); e.pend.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 36, t: 0, dur: 0.85 }); }
        for (const m of e.pend || []) if (!m.done && (m.t -= dt) <= 0) { m.done = 1; e.marks = [m]; n8Boom(e, 36, 1.35, '#6fb8ff'); } if (e.left <= 0 && e.pend.every(m => m.done)) e.stT = 0; }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 1.0; e.shT = 0; } return; }
      if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 12)) * 4; e.shT -= dt; if (e.shT <= 0) { e.shT = 0.12; const a = Math.atan2(G.P.y - e.y, G.P.x - e.x); shootAt(e, 'water', a + Math.PI / 2, 70); shootAt(e, 'water', a - Math.PI / 2, 70); } if (dashStep(e, 290, dt) || e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.0 : 1.6; G.shake = 4; } return; }
      if (e.st === 'haul') { const d = Math.hypot(e.x - G.P.x, e.y - G.P.y) || 1; if (d > e.r && d < 240) { const k = (enr ? 58 : 48) * dt; G.P.x += (e.x - G.P.x) / d * k; G.P.y += (e.y - G.P.y) / d * k; } if (e.stT <= 0) n8Slam(e, 62, 1.6, '#6fb8ff'); }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.1 : 1.7; }
    },
    // 세뱃돈 봉투 대마왕: 윷 던지기 — 도·개·걸·윷·모 결과만큼 예고 원, 윷·모면 한 번 더(윷놀이 규칙 그대로) · 세배 받기(내려찍기) · 동전 소용돌이 · 지폐 부채꼴 · 호출
    envking(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt; if (e.st !== 'bow') e.hopY = 6 + Math.sin(e.t * 2.4) * 4;
      const toss = () => { const n = n8Yut(); e.yut = n; const d = enr ? 0.95 : 1.15; n8Marks(e, n + (enr ? 1 : 0), 34, d, 70 + n * 8, 50 + n * 6); e.stT = d; word(e.x, e.y - e.h - 14, YUT_NAME()[n], n > 3 ? '#ff4d6d' : '#ffd84a', n > 3 ? 2.2 : 1.8); sfx(n > 3 ? 'warn' : 'swing'); };
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = 0; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 18, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['yut', 'bow', 'yut', 'coins', 'bills', 'call'][e.cyc % 6]; e.st = pat; e.shT = 0;
          if (pat === 'yut') { e.again = 0; bubble(e, tt('chapters/ch8.130'), 1.0); toss(); }
          if (pat === 'bow') { n8Leap(e, 56, enr ? 0.85 : 1.05); bubble(e, choice([tt('chapters/ch8.131'), tt('chapters/ch8.132')]), 1.1); }
          if (pat === 'coins') { e.stT = 2.2; e.sa = rand(0, 6.28); bubble(e, tt('chapters/ch8.133'), 1.4); }
          if (pat === 'bills') { e.stT = 0.5; bubble(e, tt('chapters/ch8.134'), 1.1); }
          if (pat === 'call') { e.stT = 0.6; for (let i = 0; i < (enr ? 4 : 3); i++) spawnEnemy(i % 2 ? 'horse8' : 'yut8', e.x + rand(-50, 50), e.y + rand(0, 30)); bubble(e, tt('chapters/ch8.135'), 1.2); } } return; }
      if (e.st === 'yut' && e.stT <= 0 && e.marks) { n8Boom(e, 34, 1.45, '#ffd84a'); if (e.yut > 3 && e.again < 2) { e.again++; bubble(e, tt('chapters/ch8.136'), 0.9); toss(); return; } }
      if (e.st === 'bow') { n8LeapMove(e, 70); if (e.stT <= 0) { e.hopY = 0; n8Slam(e, 56, 1.6, '#e8414f'); } }
      if (e.st === 'coins') { e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.1 : 0.14; e.sa += 0.48; shootAt(e, 'coin', e.sa, 76); if (enr) shootAt(e, 'coin', e.sa + Math.PI, 76); } }
      if (e.st === 'bills' && e.stT <= 0) { const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = enr ? 11 : 8; for (let i = 0; i < n; i++) shootAt(e, 'ticket', a0 + (i - (n - 1) / 2) * 0.17, 104); sfx('coin'); }
      if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.0 : 1.7; }
    }
  },
  themes: {
    rest8: { bg: '#7a7e88', hedge: ['#4f8a4a', '#6fae5a', '#3a6a3a'], tint: [60, 80, 120, 0.04], glow: 0.12, ground: groundRest, decor: decorRest },
    jeon8: { bg: '#d8a868', hedge: ['#f3e2c2', '#8a5a3a', '#5e3a24'], tint: [140, 90, 30, 0.06], glow: 0.22, wall: 1, ground: groundJeon, decor: decorJeon },
    inlaw8: { bg: '#e8cf96', hedge: ['#efe2cc', '#e4d3b6', '#a8784a'], tint: [130, 80, 40, 0.05], glow: 0.2, wall: 1, ground: groundInlaw, decor: decorInlaw },
    yut8: { bg: '#d8b880', hedge: ['#e6d0a8', '#4a5060', '#7a8294'], tint: [120, 100, 60, 0.03], glow: 0.12, wall: 1, ground: groundYut, decor: decorYut },
  },
  // 8장 보스 확정 장비: 「명절」 신화 9종(렌즈·장갑 포함) — 7장보다 약 10% 셈
  items: {
    k8_bojagi: { slot: 'bag', name: tt('chapters/ch8.137'), rar: 4, atk: 21, mp: 157, crit: 0.085, color: '#c0306a', icon: 'bag', tier: 9, bossOnly: 1, ch: 8, desc: tt('chapters/ch8.138') },
    b_saek8: { slot: 'bcloth', bori: 1, name: tt('chapters/ch8.139'), rar: 4, bdmg: 1.17, color: '#ff9fcf', pat: 'pad', icon: 'bpad', tier: 9, bossOnly: 1, ch: 8, desc: tt('chapters/ch8.140') },
    k8_turner: { slot: 'weapon', name: tt('chapters/ch8.141'), rar: 4, atk: 75, crit: 0.093, icon: 'turner', tier: 9, bossOnly: 1, ch: 8, w: { reach: 31, arc: 165, mul: 1.1, rate: 2.25, kb: 150, style: 'swing' }, desc: tt('chapters/ch8.142') },
    k8_mompe: { slot: 'armor', name: tt('chapters/ch8.143'), rar: 4, def: 44, hp: 440, color: '#b45cff', icon: 'jacket', tier: 9, bossOnly: 1, ch: 8, desc: tt('chapters/ch8.144') },
    k8_hat: { slot: 'hat', name: tt('chapters/ch8.145'), rar: 4, def: 23, mp: 157, crit: 0.085, color: '#5a7a4a', icon: 'hat', tier: 9, bossOnly: 1, ch: 8, desc: tt('chapters/ch8.146') },
    k8_glove: { slot: 'glove', acc: 1, name: tt('chapters/ch8.147'), rar: 4, atk: 44, def: 20, aspd: 0.13, color: '#3a78c0', icon: 'glove', tier: 9, bossOnly: 1, ch: 8, desc: tt('chapters/ch8.148') },
    k8_gomusin: { slot: 'shoes', name: tt('chapters/ch8.149'), rar: 4, def: 14, spd: 0.38, color: '#ff7ab8', icon: 'shoes', tier: 9, bossOnly: 1, ch: 8, desc: tt('chapters/ch8.150') },
    k8_lens: { slot: 'lens', acc: 1, name: tt('chapters/ch8.151'), rar: 4, atk: 22, crit: 0.085, hp: 170, cd: 0.34, color: '#7ccf5a', icon: 'lens', tier: 9, bossOnly: 1, ch: 8, desc: tt('chapters/ch8.152') },
    toy_pouch8: { slot: 'btoy', bori: 1, name: tt('chapters/ch8.153'), rar: 4, bdmg: 1.31, icon: 'pouch', tier: 9, bossOnly: 1, ch: 8, desc: tt('chapters/ch8.154') },
  },
  book: { k: 'holi8', name: tt('chapters/ch8.155'), txt: tt('chapters/ch8.156'), mul: 1.1 },
  hair: { k: 'magpie', name: tt('chapters/ch8.157'), H: '#171a26', h: '#4a6aa8', need: 'ch8', cond: tt('chapters/ch8.158') },
  ach: [
    { id: 's8y', t: tt('chapters/ch8.159'), d: tt('chapters/ch8.160'), tier: 2, v: pd => pd.ch8 && (pd.ch8.cleared || (pd.ch8.seen || {})[CH_Z0[8] + 3]) ? 1 : 0, g: 1 },
    { id: 's8', t: tt('chapters/ch8.161'), d: tt('chapters/ch8.162'), tier: 3, v: pd => (pd.ch8 && pd.ch8.cleared) || 0, g: 1 },
    { id: 's8x5', t: tt('chapters/ch8.163'), d: tt('chapters/ch8.164'), tier: 4, v: pd => (pd.ch8 && pd.ch8.cleared) || 0, g: 5 },
  ],
  cut: { scenes: ['nrest', 'njeon', 'ninlaw', 'nyut', 'nsun'], draw: drawHoliCut, actors: drawHoliActors },
  story: { prologue: [tt('chapters/ch8.165'), CH8_PROLOGUE], stages: { 1: [tt('chapters/ch8.166'), CH8_JEON], 2: [tt('chapters/ch8.167'), CH8_INLAW], 3: [tt('chapters/ch8.168'), CH8_YUT] }, ending: [tt('chapters/ch8.169'), CH8_ENDING] },
  end: { stats: lv => tt('chapters/ch8.170', { lv }), again: tt('chapters/ch8.171') }
});
