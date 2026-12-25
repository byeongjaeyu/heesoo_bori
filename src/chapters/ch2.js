// ===================== 2장 컷신: 유료 바다낚시터 대소동 =====================
// 실제 있었던 일 4가지: 「밥하러 온 거지?」(낮) · 「장비만 좋았다면… → 당장 다 팔아」(해 질 녘) · 「잠만 잘 거면 오지 마」(밤) · 「연장할까..?」(엔딩)
// 이 파일 = 2장 전부 (컷신·스테이지·몬스터·보스 패턴·낚시 장비·업적), 맨 아래 regChapter 로 등록




import { ctx } from '../sys/dom.js';
import { choice, clamp, lerp, rand, shadeHex } from '../core/util.js';
import { mkCanvas, pCirc, pEll, pRect } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { regChapter } from '../core/chapter.js';
import { OK } from '../draw/world.js';
import { csBait, csSuv, decorLot, decorNight, decorPier, decorRock, groundLot, groundNight, groundPier, groundRock, overCoast } from '../draw/coast.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { CUTK, cloud, fr, pc, skyBands } from '../draw/render.js';
import { A_, clearA } from '../story/story.js';
import { scat } from '../draw/scenery.js';
import { tt } from '../sys/i18n.js';

function drawSeaCut(SW, SH, mid, gy, T, mode) {
  const night = mode === 'seaN' || mode === 'rocks', sunset = mode === 'seaS';
  skyBands(SW, gy - 24, night ? '#0a1030' : sunset ? '#6a3a9a' : '#6fb8ff', night ? '#2a3a6a' : sunset ? '#ffb07a' : '#d6f0ff');
  if (night) { for (let i = 0; i < 70; i++) { const x = scat(i) * SW, y = scat(i, 2) * (gy - 34); if ((Math.floor(T * 2 + i) % 6) !== 0) fr(x, y, 1, 1, i % 4 ? '#ffffff' : '#9fb4e8'); } pc(mid + 50, 26, 9, '#fff6d0'); pc(mid + 53, 24, 8, mode === 'rocks' ? '#3a4a7a' : '#0a1030'); }
  else if (sunset) { pc(mid - 50, gy - 30, 14, '#ffe070'); } else { pc(mid + 60, 24, 10, '#fff6b0'); for (let i = 0; i < 3; i++) cloud(((i * 113 + T * 4) % (SW + 60)) - 30, 16 + i * 10, '#ffffff'); }
  // 바다
  const sea = night ? ['#0c2244', '#2a4c80'] : sunset ? ['#5a4a9a', '#ffb88a'] : ['#2f7fc0', '#9fd8ff'];
  fr(0, gy - 24, SW, 24, sea[0]); for (let i = 0; i < 40; i++) { const x = ((scat(i, 4) * (SW + 10) + T * (6 + (i % 3) * 3)) % (SW + 10)) - 5, y = gy - 22 + Math.floor(scat(i, 5) * 20); fr(x, y, 4, 1, sea[1]); }
  if (mode === 'lot') {
    fr(0, gy - 4, SW, SH - gy + 4, '#4a4a54'); for (let x = 10; x < SW; x += 34) fr(x, gy + 6, 2, 22, '#e8e8ee'); fr(0, gy + 4, SW, 1, '#e8e8ee');
    ctx.drawImage(csBait(), Math.round(mid + 40 * CUTK), gy - 92); ctx.drawImage(csSuv('#4a86d0'), Math.round(mid - 92 * CUTK - 24), gy - 38); // 맵과 같은 가게·차
  } else if (mode === 'rocks') {
    // 대물탕: 갯바위 (맵 draw/coast.js 와 같은 색) — 바위에 부딪히는 물거품 + 넓적한 바위
    fr(0, gy - 4, SW, SH - gy + 4, '#6c687c'); for (let i = 0; i < 26; i++) { const x = scat(i, 7) * SW, y = gy + 6 + scat(i, 8) * Math.max(10, SH - gy - 12), a = 10 + (i % 5) * 4; pEll(ctx, x, y + 2, a, Math.round(a * 0.4), '#55516a'); pEll(ctx, x, y, a, Math.round(a * 0.4), i % 2 ? '#767288' : '#7c788c'); }
    for (let x = 0; x < SW; x += 6) { const h = 3 + Math.round(Math.sin(x / 9) * 2 + Math.sin(T * 1.6 + x / 14) * 1.5); fr(x, gy - 5 - h, 6, h + 3, '#4e4a5e'); fr(x, gy - 7 - h, 6, 2, '#eaf6ff'); }
    for (const lx of [mid - 90, mid + 95]) { ctx.globalCompositeOperation = 'lighter'; pc(lx, gy - 22, 14, 'rgba(255,200,90,0.25)'); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(dLantern(), lx - 4, gy - 26); }
  } else {
    fr(0, gy - 4, SW, SH - gy + 4, night ? '#4e3c28' : '#c49460'); for (let y = gy; y < SH; y += 6) fr(0, y, SW, 1, night ? '#2e2418' : '#8a6440');
    fr(0, gy - 10, SW, 2, '#2b1b24'); for (let x = 4; x < SW; x += 16) fr(x, gy - 10, 2, 8, '#2b1b24');
    if (night) for (const lx of [mid - 90, mid + 95]) { ctx.globalCompositeOperation = 'lighter'; pc(lx, gy - 22, 14, 'rgba(255,200,90,0.25)'); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(dLantern(), lx - 4, gy - 26); }
  }
}
/** 2장 소품: 라면 냄비, 오빠 잠(Zz), 끌려가기 */
function drawSeaActors(A, mid, gy, T) {
  if (A.pot && A.hee) { const x = Math.round(mid + A.hee.x * CUTK - 18), y = gy - 2; fr(x - 6, y - 6, 12, 7, '#2b1b24'); fr(x - 5, y - 5, 10, 5, '#c0c6d0'); fr(x - 8, y - 5, 2, 1, '#2b1b24'); fr(x + 6, y - 5, 2, 1, '#2b1b24'); fr(x - 4, y, 8, 2, '#3a78c0'); for (let i = 0; i < 3; i++) { const p = (T * 0.8 + i / 3) % 1; ctx.globalAlpha = 1 - p; fr(x - 3 + i * 3 + Math.round(Math.sin(p * 6) * 1.5), y - 8 - p * 12, 1, 2, '#ffffff'); } ctx.globalAlpha = 1; }
  if (A.hus && A.hus.zz) { const hx = mid + A.hus.x * CUTK; for (let i = 0; i < 3; i++) { const p = (T * 0.6 + i / 3) % 1; ctx.globalAlpha = 1 - p; const x = Math.round(hx + 8 + p * 10), y = Math.round(gy - 26 - p * 16); fr(x, y, 4, 1, '#ffffff'); fr(x + 2, y + 1, 1, 1, '#ffffff'); fr(x + 1, y + 2, 1, 1, '#ffffff'); fr(x, y + 3, 4, 1, '#ffffff'); } ctx.globalAlpha = 1; }
  if (A.splash) { const x = mid + A.splash * CUTK; for (let i = 0; i < 8; i++) { const a = T * 6 + i; fr(x + Math.cos(a) * 8, gy - 20 + Math.sin(a * 1.3) * 4 - Math.abs(Math.sin(T * 8 + i)) * 6, 2, 2, '#d6f0ff'); } }
}
// 이야기 뼈대(12/24 다시 씀): 오빠는 내 말을 듣고 있긴 한 걸까? → 희수가 12시간 동안 오빠가 「낚시 말고 한 말」을 셈(A.note).
//   실제 에피소드(12시간권 · 밥하러 온 거지 · 장비만 좋았다면 → 다 팔아 · 잠만 잘 거면 오지 마 · 시간 다 됐는데 연장할까)는 그대로 두고 그 사이를 이음.
const note2 = (n, h) => { const N = A_().note; A_().note = { title: tt('chapters/ch2.99'), rows: [[tt('chapters/ch2.100', { h })]], big: tt('chapters/ch2.101', { n }), t0: N ? N.t0 : G.time, pop: G.time, w: 108 }; };
const CH2_PROLOGUE = [
  { scene: 'lot', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -20, pose: 'idle', dir: 'down' }, bori: { x: -44, pose: 'sit', face: 1, y: 2 }, hus: { x: 26 } }); },
    update(A, dt) { if (A.hus && A.hus.run) { A.hus.x += dt * 90; if (A.hus.x > 150) A.hus = null; } },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch2.102') },
      { who: 'hee', text: tt('chapters/ch2.103') },
      { who: 'hus', text: tt('chapters/ch2.104') },
      { who: 'hee', text: tt('chapters/ch2.105') },
      { who: 'hus', text: tt('chapters/ch2.106'), do() { A_().hus.rodUp = true; A_().sparkle = true; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch2.107'), do() { A_().sparkle = false; A_().hus.rodUp = false; } },
      { who: 'hus', text: tt('chapters/ch2.108') },
      { who: 'hee', text: tt('chapters/ch2.109'), do() { note2(0, 12); sfx('open'); } },
      { who: 'sys', text: tt('chapters/ch2.110'), do() { const t = G.time; A_().mons = [{ type: 'worm', x: 60, y: 6, t0: t }, { type: 'shrimp', x: -70, y: 10, t0: t + 0.3 }, { type: 'mosquito', x: 84, y: -26, t0: t + 0.5 }]; G.shake = 4; sfx('pop'); } },
      { who: 'hus', text: tt('chapters/ch2.111') },
      { who: 'hee', text: tt('chapters/ch2.112') },
      { who: 'hus', text: tt('chapters/ch2.113') },
      { who: 'hee', text: tt('chapters/ch2.114'), do() { A_().note.pop = G.time; sfx('fizz'); } },
      { who: 'hus', text: tt('chapters/ch2.115'), do() { A_().hus.run = true; } },
      { who: 'hee', text: tt('chapters/ch2.7'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH2_DAY = [
  { scene: 'sea', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -24, pose: 'idle', dir: 'down' }, bori: { x: -68, pose: 'sit', face: 1, y: 2 }, hus: { x: 34 }, pot: true }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch2.116'), do() { note2(0, 8); } },
      { who: 'hee', text: tt('chapters/ch2.117') },
      { who: 'hus', text: tt('chapters/ch2.118') },
      { who: 'hee', text: tt('chapters/ch2.119'), do() { A_().hee.sweat = true; } },
      { who: 'hus', text: tt('chapters/ch2.120'), do() { A_().hee.sweat = false; A_().sparkle = true; } },
      { who: 'sys', text: tt('chapters/ch2.121') },
      { who: 'hus', text: tt('chapters/ch2.122'), do() { A_().sparkle = false; } },
      { who: 'hee', text: '…….', do() { A_().note.pop = G.time; sfx('fizz'); } },
      { who: 'hus', text: tt('chapters/ch2.123'), do() { A_().hus.rodUp = true; sfx('ding'); } },
      { who: 'sys', text: tt('chapters/ch2.124'), do() { const t = G.time; A_().hus.rodUp = false; A_().mons = [{ type: 'bream', x: 84, y: -6, t0: t }, { type: 'stripe', x: -82, y: 4, t0: t + 0.3 }, { type: 'bream', x: 104, y: 8, t0: t + 0.5 }]; G.shake = 4; sfx('slam'); } },
      { who: 'hee', text: tt('chapters/ch2.13'), do() { A_().hee.shake = true; A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH2_NIGHT = [
  { scene: 'seaS', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -24, pose: 'idle', dir: 'down' }, bori: { x: -48, pose: 'sit', face: 1, y: 2 }, hus: { x: 30 } }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch2.125'), do() { note2(0, 3); } },
      { who: 'hus', text: tt('chapters/ch2.15') },
      { who: 'hee', text: tt('chapters/ch2.16'), do() { A_().hee.shake = true; A_().hee.alert = true; } },
      { who: 'hee', text: tt('chapters/ch2.17'), do() { A_().hee.shake = false; A_().hee.alert = false; A_().aura = true; sfx('ult'); } },
      { who: 'hus', text: tt('chapters/ch2.126'), do() { A_().aura = false; } }] },
  { scene: 'seaN',
    init(A) { Object.assign(A.hus, { zz: true, rodUp: false }); A.aura = false; },
    update(A, dt) { if (A.hus && A.hus.drag) { A.hus.x += dt * 70; A.splash = A.hus.x + 10; if (A.hus.x > 140) A.hus = null; } },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch2.127') },
      { who: 'hus', text: tt('chapters/ch2.128') },
      { who: 'hee', text: tt('chapters/ch2.129'), do() { A_().hee.alert = true; } },
      { who: 'hus', text: tt('chapters/ch2.130'), do() { A_().hee.alert = false; } },
      { who: 'hee', text: tt('chapters/ch2.131'), do() { A_().note.pop = G.time; sfx('fizz'); } },
      { who: 'sys', text: tt('chapters/ch2.132'), do() { A_().hus.zz = false; A_().hus.rodUp = true; A_().note = null; G.shake = 4; sfx('slam'); } },
      { who: 'hus', text: tt('chapters/ch2.23'), do() { A_().hus.drag = true; } },
      { who: 'hee', text: tt('chapters/ch2.24'), do() { A_().hee.alert = true; A_().hee.shake = true; } },
      { who: 'hee', text: tt('chapters/ch2.25'), do() { A_().hee.alert = false; A_().hee.shake = false; A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH2_ROCK = [
  { scene: 'rocks', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -46, pose: 'idle', dir: 'right' }, bori: { x: -68, pose: 'sit', face: 1, y: 2 }, hus: { x: 40, y: -9, sea: true, rodUp: true } }); },
    update(A, dt, t) { if (A.hus && A.hus.rodUp) { A.hus.x = 30 + Math.sin(t * 2.2) * 26; } },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch2.133') },
      { who: 'hee', text: tt('chapters/ch2.134'), do() { A_().hee.shake = true; } },
      { who: 'hus', text: tt('chapters/ch2.135') },
      { who: 'hee', text: tt('chapters/ch2.136'), do() { A_().hee.shake = false; A_().hee.sweat = true; } },
      { who: 'sys', text: tt('chapters/ch2.137'), do() { A_().hee.sweat = false; A_().mons = [{ type: 'grouper', x: 72, y: -9, t0: G.time, sc: 2.6, sea: true }]; G.shake = 8; A_().hus.x = 6; sfx('boss'); } },
      { who: 'hus', text: tt('chapters/ch2.138') },
      { who: 'hee', text: '…….' },
      { who: 'hee', text: tt('chapters/ch2.139'), do() { note2(1, 1); A_().note.bigCol = '#3f9a4a'; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch2.140'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH2_ENDING = [
  { scene: 'rocks', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down' }, bori: { x: -48, pose: 'sit', face: 1, y: 2 }, hus: { x: 30 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/ch2.141') },
      { who: 'hus', text: tt('chapters/ch2.142') },
      { who: 'hee', text: tt('chapters/ch2.143') },
      { who: 'hus', text: tt('chapters/ch2.144') },
      { who: 'hee', text: '…….', do() { A_().sparkle = true; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch2.145'), do() { note2(2, 0); A_().note.bigCol = '#3f9a4a'; } },
      { who: 'hus', text: tt('chapters/ch2.146'), do() { A_().sparkle = false; } },
      { who: 'hus', text: tt('chapters/ch2.147'), do() { A_().hus.rodUp = true; } },
      { who: 'hee', text: tt('chapters/ch2.30'), do() { A_().hee.shake = true; A_().hee.alert = true; G.shake = 5; } },
      { who: 'sys', text: tt('chapters/ch2.148'), do() { A_().note = null; A_().hee.shake = false; A_().hee.alert = false; A_().aura = true; sfx('ult'); } },
      { who: 'hus', text: tt('chapters/ch2.32'), do() { A_().hus.rodUp = false; } },
      { who: 'hee', text: tt('chapters/ch2.149'), do() { A_().aura = false; A_().sparkle = true; sfx('ding'); } },
      { who: 'sys', text: tt('chapters/ch2.150'), do() { A_().sparkle = false; A_().bori.hold = 'float'; A_().bori.face = -1; } }] },
  { dur: 1.0 }
];

// ---------- 스테이지 소품 ----------
function dLantern() { const c = mkCanvas(9, 26), g = c.getContext('2d'); pRect(g, 4, 8, 1, 18, OK); pRect(g, 2, 24, 5, 2, OK); pRect(g, 2, 0, 5, 1, OK); pRect(g, 1, 1, 7, 7, OK); pRect(g, 2, 2, 5, 5, '#ffcf6a'); pRect(g, 3, 3, 2, 2, '#fff6d0'); return c; }

// 스테이지 맵 네 곳은 draw/coast.js (12/25 새로 그림)

regChapter({
  c: 2, name: tt('chapters/ch2.35'), title: tt('chapters/ch2.36'), pick: [tt('chapters/ch2.35'), tt('chapters/ch2.37')], lv: 30, baseL: 9, // 1장 10회차 수준
  zones: [
    { name: tt('chapters/ch2.38'),  sub: 'STAGE 5', quota: 30, max: 11, spawnInt: 1.25, mons: [['mosquito', 5], ['worm', 4], ['shrimp', 4]], boss: 'truck', theme: 'lot', next: tt('chapters/ch2.39') },
    { name: tt('chapters/ch2.40'), sub: 'STAGE 6', quota: 34, max: 11, spawnInt: 1.2, mons: [['bream', 5], ['stripe', 4], ['shrimp', 2]], boss: 'breamking', theme: 'pier', next: tt('chapters/ch2.41') },
    { name: tt('chapters/ch2.42'), sub: 'STAGE 7', quota: 36, max: 12, spawnInt: 1.2, mons: [['rockfish', 5], ['bass', 4], ['mosquito', 2]], boss: 'bassgen', theme: 'night', next: tt('chapters/ch2.43') },
    { name: tt('chapters/ch2.43'),             sub: 'FINAL STAGE', quota: 38, max: 12, spawnInt: 1.15, mons: [['rockfish', 4], ['bass', 4], ['bream', 3], ['stripe', 2]], boss: 'grouper', theme: 'rock', next: '' },
  ],
  mons: {
    mosquito: { name: tt('chapters/ch2.44'), spr: 'mosquito', hp: 520,  atk: 58, def: 8,  spd: 46, xp: 70,  gold: [16, 26], r: 5, ai: 'float', col: '#6a6f7c', fly: 1 },
    worm:     { name: tt('chapters/ch2.45'),       spr: 'worm',     hp: 900,  atk: 64, def: 12, spd: 22, xp: 84,  gold: [20, 30], r: 6, ai: 'chase', col: '#f28cc0' },
    shrimp:   { name: tt('chapters/ch2.46'),       spr: 'shrimp',   hp: 760,  atk: 70, def: 10, spd: 30, xp: 84,  gold: [20, 30], r: 6, ai: 'hop',   col: '#b9c0cc' },
    bream:    { name: tt('chapters/ch2.47'),         spr: 'bream',    hp: 1150, atk: 78, def: 13, spd: 40, xp: 100, gold: [24, 36], r: 7, ai: 'charge', col: '#ff7b8a' },
    stripe:   { name: tt('chapters/ch2.48'),         spr: 'stripe',   hp: 1000, atk: 74, def: 12, spd: 28, xp: 100, gold: [24, 36], r: 6, ai: 'ranged', proj: 'water', col: '#f7f3ea' },
    rockfish: { name: tt('chapters/ch2.49'),         spr: 'rockfish', hp: 1700, atk: 86, def: 16, spd: 26, xp: 118, gold: [28, 42], r: 7, ai: 'chase', col: '#8a5a3a' },
    bass:     { name: tt('chapters/ch2.50'),         spr: 'bass',     hp: 1350, atk: 92, def: 14, spd: 44, xp: 118, gold: [28, 42], r: 7, ai: 'charge', col: '#b9c0cc' },
    truck:     { name: tt('chapters/ch2.51'),     spr: 'truck',    scale: 2.5, hp: 24000, atk: 72,  def: 16, spd: 34, xp: 3200, gold: [700, 900],   r: 24, ai: 'truck',  boss: 1, col: '#e8414f', drops: ['net', 'vest'] },
    breamking: { name: tt('chapters/ch2.52'),       spr: 'bream',    scale: 3.5, crown: 1, hp: 30000, atk: 82,  def: 18, spd: 26, xp: 4200, gold: [900, 1100], r: 22, ai: 'bream',  boss: 1, col: '#ff7b8a', drops: ['bucket', 'b_life'] },
    bassgen:   { name: tt('chapters/ch2.53'),     spr: 'bass',     scale: 3.5, crown: 1, hp: 38000, atk: 92,  def: 20, spd: 30, xp: 5200, gold: [1100, 1300], r: 22, ai: 'bassgen', boss: 1, col: '#b9c0cc', drops: ['rainboot', 'tackle'] },
    grouper:   { name: tt('chapters/ch2.54'), spr: 'grouper', scale: 4.5, crown: 1, hp: 52000, atk: 108, def: 22, spd: 22, xp: 9000, gold: [0, 0],       r: 28, ai: 'grouper', boss: 1, col: '#d9822b', drops: ['toy_lure'] },
  },
  ai: {
    // 주차 빌런 트럭: 빵빵 돌진 → 벽에 박으면 경적 충격파(근처 피해), 화나면 모기떼 소환
    truck(e, dt, sp, dP) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1; if (e.stT <= 0) { e.st = 'tele'; e.stT = enr ? 0.65 : 0.85; aimDash(e, 320, e.r * 1.4, choice([tt('chapters/ch2.55'), tt('chapters/ch2.56'), tt('chapters/ch2.57')])); } }
      else if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 1.6; } }
      else if (e.st === 'dash') { if (dashStep(e, 250, dt) || e.stT <= 0) { e.st = 'honk'; e.stT = 0.7; G.shake = 7; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 4, r: 72, col: '#ffd84a', t: 0, dur: 0.45 }); if (Math.hypot(G.P.x - e.x, G.P.y - e.y) < 72) hurtPlayer(e.atk * 1.2, e); bubble(e, tt('chapters/ch2.58'), 1); if (enr) for (let i = 0; i < 3; i++) spawnEnemy('mosquito', e.x + rand(-30, 30), e.y + rand(-20, 20)); } }
      else if (e.st === 'honk') { if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.3 : 2.1; } }
    },
    // 핑크 참돔 왕: 높이 뛰어올라 내려찍기 → 물보라 탄막, 세 번마다 참돔 호출
    bream(e, dt, sp, dP) {
      const enr = e.hp < e.maxHp * 0.45;
      if (e.st === 'jump') {
        e.stT -= dt; const p = clamp(1 - e.stT / e.jdur, 0, 1); e.hopY = Math.sin(p * Math.PI) * 48; e.x = lerp(e.jx0, e.jx1, p); e.y = lerp(e.jy0, e.jy1, p);
        if (e.stT <= 0) { e.hopY = 0; e.st = 'land'; e.stT = 0.55; G.shake = 6; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 2, r: e.slamR, col: '#9fd8ff', t: 0, dur: 0.4 }); burst(e.x, e.y, '#9fd8ff', 18, 90);
          if (Math.hypot(G.P.x - e.x, G.P.y - e.y) < e.slamR + 4) hurtPlayer(e.atk * 1.4, e);
          const n = enr ? 14 : 10, off = rand(0, 6.28); for (let i = 0; i < n; i++) shootAt(e, 'water', off + i / n * 6.283, 70);
          e.jumps = (e.jumps || 0) + 1; if (e.jumps % 3 === 0) { spawnEnemy('bream', e.x - 28, e.y + 8); spawnEnemy('bream', e.x + 28, e.y + 8); bubble(e, tt('chapters/ch2.59'), 1.3); } } return;
      }
      if (e.st === 'land') { e.stT -= dt; if (e.stT <= 0) { e.st = 'walk'; e.stT = enr ? 1.4 : 2.3; } return; }
      if (e.st === 'idle') { e.st = 'walk'; e.stT = 2; }
      e.stT -= dt; e.hopY = Math.abs(Math.sin(e.t * 6)) * 3; moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
      if (e.stT <= 0) { e.st = 'jump'; e.jdur = 1.0; e.stT = e.jdur; e.jx0 = e.x; e.jy0 = e.y; e.jx1 = G.P.x; e.jy1 = G.P.y; e.slamR = enr ? 44 : 36; G.fx.push({ k: 'circle', x: G.P.x, y: G.P.y, r: e.slamR, t: 0, dur: e.jdur }); }
    },
    // 대물 농어 장군: 연속 돌진 3번(화나면 4번) → 농어 부하 호출
    bassgen(e, dt, sp, dP) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); e.face = G.P.x > e.x ? -1 : 1; if (e.stT <= 0) { e.combo = enr ? 4 : 3; e.st = 'tele'; e.stT = 0.7; aimDash(e, 240, e.r * 1.2, tt('chapters/ch2.60')); } }
      else if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.75; } }
      else if (e.st === 'dash') { if (dashStep(e, 300, dt) || e.stT <= 0) { e.combo--; G.shake = 3; if (e.combo > 0) { e.st = 'tele'; e.stT = 0.45; aimDash(e, 240, e.r * 1.2); } else { e.st = 'rest'; e.stT = 1.2; spawnEnemy('bass', e.x - 30, e.y); if (enr) spawnEnemy('bass', e.x + 30, e.y); bubble(e, tt('chapters/ch2.61'), 1.2); } } }
      else if (e.st === 'rest') { if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.2 : 2; } }
    },
    // 월척 중국 대왕자바리: 빨아들이기(끌려감) → 크게 깨물기, 물대포 소용돌이, 물고기 호출
    grouper(e, dt, sp, dP) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt; e.hopY = Math.abs(Math.sin(e.t * 2.5)) * 2;
      if (e.st === 'idle') { e.st = 'walk'; e.stT = 2; e.cyc = 0; }
      if (e.st === 'walk') {
        moveToward(e, G.P.x, G.P.y - 8, sp, dt); e.face = G.P.x > e.x ? -1 : 1;
        if (e.stT <= 0) { e.cyc++; const pat = ['suck', 'spray', 'suck', 'summon', 'spray'][e.cyc % 5]; e.st = pat; e.shT = 0; e.sa = rand(0, 6.28);
          e.stT = { suck: 2.2, spray: 3.0, summon: 0.9 }[pat];
          if (pat === 'suck') { G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 64, t: 0, dur: 2.2 }); bubble(e, choice([tt('chapters/ch2.62'), tt('chapters/ch2.63'), tt('chapters/ch2.64')]), 1.4); }
          if (pat === 'summon') { spawnEnemy('rockfish', e.x - 34, e.y + 10); spawnEnemy('bass', e.x + 34, e.y + 10); if (enr) spawnEnemy('bream', e.x, e.y + 30); bubble(e, choice([tt('chapters/ch2.65'), tt('chapters/ch2.66'), tt('chapters/ch2.67')]), 1.4); } }
        return;
      }
      if (e.st === 'suck') { const d = Math.hypot(e.x - G.P.x, e.y - G.P.y) || 1; if (d > e.r) { const k = (enr ? 52 : 40) * dt; G.P.x += (e.x - G.P.x) / d * k; G.P.y += (e.y - G.P.y) / d * k; } if (Math.random() < dt * 30) G.parts.push({ x: e.x + rand(-60, 60), y: e.y + rand(-36, 36), vx: 0, vy: 0, life: 0.4, max: 0.4, col: '#9fd8ff', sz: 2, grav: 0 });
        if (e.stT <= 0) { G.shake = 8; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 4, r: 64, col: '#ff7b8a', t: 0, dur: 0.4 }); if (d < 64) hurtPlayer(e.atk * 1.8, e); bubble(e, tt('chapters/ch2.68'), 0.9); e.st = 'walk'; e.stT = enr ? 1.3 : 2.1; } return; }
      if (e.st === 'spray') { e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.09 : 0.12; e.sa += 0.36; shootAt(e, 'water', e.sa, 70); if (enr) shootAt(e, 'water', e.sa + Math.PI, 70); } }
      if (e.stT <= 0) { e.st = 'walk'; e.stT = enr ? 1.3 : 2.1; }
    }
  },
  // 맵 그림은 draw/coast.js — 가장자리(바다)도 거기서 그림(bare)
  themes: {
    lot: { bg: '#2f6fae', hedge: ['', '', ''], tint: [255, 240, 210, 0.04], glow: 0.10, sea: 1, bare: 1, ground: groundLot, decor: decorLot, drawOver: overCoast },
    pier: { bg: '#2f6fae', hedge: ['', '', ''], tint: [255, 240, 200, 0.05], glow: 0.10, sea: 1, bare: 1, ground: groundPier, decor: decorPier, drawOver: overCoast },
    night: { bg: '#0c2244', hedge: ['', '', ''], tint: [8, 12, 50, 0.24], glow: 0.5, sea: 1, bare: 1, dark: 1, ground: groundNight, decor: decorNight, drawOver: overCoast },
    rock: { bg: '#1a3a66', hedge: ['', '', ''], tint: [30, 20, 80, 0.18], glow: 0.4, sea: 1, bare: 1, ground: groundRock, decor: decorRock, drawOver: overCoast },
  },
  items: {
    net:      { slot: 'weapon', name: tt('chapters/ch2.69'), rar: 3, atk: 40, crit: 0.06, icon: 'net', tier: 5, bossOnly: 1, w: { reach: 30, arc: 140, mul: 1, rate: 2.0, kb: 120, style: 'swing' }, desc: tt('chapters/ch2.70') },
    vest:     { slot: 'armor', name: tt('chapters/ch2.71'), rar: 3, def: 22, hp: 200, color: '#ee8a2a', icon: 'jacket', tier: 5, bossOnly: 1, desc: tt('chapters/ch2.72') },
    bucket:   { slot: 'hat', name: tt('chapters/ch2.73'), rar: 3, def: 12, mp: 80, crit: 0.05, color: '#7a8a5a', icon: 'hat', tier: 5, bossOnly: 1, desc: tt('chapters/ch2.74') },
    rainboot: { slot: 'shoes', name: tt('chapters/ch2.75'), rar: 3, def: 7, spd: 0.24, color: '#2f6a3f', icon: 'boots', tier: 5, bossOnly: 1, desc: tt('chapters/ch2.76') },
    tackle:   { slot: 'bag', name: tt('chapters/ch2.77'), rar: 3, atk: 10, mp: 80, crit: 0.05, color: '#3a6ac0', icon: 'bag', tier: 5, bossOnly: 1, desc: tt('chapters/ch2.78') },
    b_life:   { slot: 'bcloth', bori: 1, name: tt('chapters/ch2.79'), rar: 3, bdmg: 0.62, color: '#ff8a3c', pat: 'pad', icon: 'bpad', tier: 5, bossOnly: 1, desc: tt('chapters/ch2.80') },
    toy_lure: { slot: 'btoy', bori: 1, name: tt('chapters/ch2.81'), rar: 3, bdmg: 0.7, icon: 'lure', tier: 5, bossOnly: 1, desc: tt('chapters/ch2.82') },
  },
  book: { k: 'sea', name: tt('chapters/ch2.83'), txt: tt('chapters/ch2.84'), mul: 1.04 },
  hair: { k: 'ocean', name: tt('chapters/ch2.85'), H: '#1f4f9a', h: '#5a9ae8', need: 'ch2', cond: tt('chapters/ch2.86') },
  ach: [
    { id: 'c2n', t: tt('chapters/ch2.87'), d: tt('chapters/ch2.88'), tier: 2, v: pd => pd.ch2 && (pd.ch2.cleared || pd.ch2.zone >= 7) ? 1 : 0, g: 1 },
    { id: 'c2', t: tt('chapters/ch2.89'), d: tt('chapters/ch2.90'), tier: 3, v: pd => (pd.ch2 && pd.ch2.cleared) || 0, g: 1 },
    { id: 'c2x5', t: tt('chapters/ch2.91'), d: tt('chapters/ch2.92'), tier: 4, v: pd => (pd.ch2 && pd.ch2.cleared) || 0, g: 5 },
  ],
  cut: { scenes: ['lot', 'sea', 'seaS', 'seaN', 'rocks'], draw: drawSeaCut, actors: drawSeaActors },
  story: { prologue: [tt('chapters/ch2.93'), CH2_PROLOGUE], stages: { 1: [tt('chapters/ch2.94'), CH2_DAY], 2: [tt('chapters/ch2.95'), CH2_NIGHT], 3: [tt('chapters/ch2.151'), CH2_ROCK] }, ending: [tt('chapters/ch2.96'), CH2_ENDING] },
  end: { stats: lv => tt('chapters/ch2.97', { lv }), again: tt('chapters/ch2.98') }
});
