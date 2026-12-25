// ===================== 1장 · 에버랜드 대탈출 =====================
// 장 하나에 필요한 것(스테이지·몬스터·보스 패턴·스테이지 배경·컷신·다시보기 목록)을 이 파일에 모으고 맨 아래 regChapter 로 등록한다.
// 1장 업적(c1·c5·c10)은 기본 업적 목록(achv.js)에 그대로 있음 (칭호 목록 순서 유지)

// ---------- 컷신 ----------



import { $, ctx } from '../sys/dom.js';
import { choice, clamp, lerp, rand, shadeHex } from '../core/util.js';
import { mkCanvas, pCirc, pEll, pRect, pRing } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { regChapter } from '../core/chapter.js';
import { OK } from '../draw/world.js';
import { decorCobble, decorGrass, decorPastel, decorPlaza, groundCobble, groundGrass, groundPastel, groundPlaza } from '../draw/park.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, CUT, clearA } from '../story/story.js';
import { drawLand10 } from './ch10.js';
import { tt } from '../sys/i18n.js';

// 이야기 뼈대(12/24 다시 씀): 다들 폰만 보고 아무것도 안 봐 줘서 놀이공원이 삐졌다(1번 던전의 진짜 주인과 같은 까닭).
//   희수도 폰을 보다가 머리띠가 날아간 줄 몰랐고, 보리는 그 머리띠를 쫓아간 것(필드 보리 합류 play/zone.js boriEvent) → 구역마다 「나 좀 봐 줘」 → 끝까지 봐 준 희수.
//   사진 백 장 찍기로 한 날 건진 건 대왕 콧구멍 한 장(9·10장에서 다시 나옴). 머리띠·입장권은 보리가 가져감(9장 보물 창고).
/** 1장 구역 장면: 10장과 같은 네 곳(ch10.js drawLand10)이 그날의 보랏빛 하늘 아래 — 손님은 다 도망가고 없음 */
function drawPark1(SW, SH, mid, gy, T, mode) {
  drawLand10(SW, SH, mid, gy, T, 'a10' + mode.slice(2)); ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(150,80,210,0.5)'; ctx.fillRect(0, 0, SW, SH); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = mode === 'p1euro' ? '#e8d8ff' : '#c8a8ea'; ctx.fillRect(0, 0, SW, SH); ctx.restore();
}
export const INTRO = [
  { scene: 'park', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -140, pose: 'walk', dir: 'right', band: true }, bori: { x: -122, pose: 'run', face: 1, y: 2 }, leash: true, dark: 0 }); },
    update(A, dt, t) { A.hee.x = Math.min(-14, -110 + t * 64); if (A.bori.pose === 'run') A.bori.x = A.hee.x + 18; if (A.hee.x >= -14 && A.hee.pose === 'walk') { A.hee.pose = 'idle'; A.hee.dir = 'down'; A.bori.pose = 'sit'; A.bori.pant = true; } },
    delay: 0.7, lines: [
      { who: 'sys', text: tt('chapters/ch1.54') },
      { who: 'hee', text: tt('chapters/ch1.55') },
      { who: 'bori', text: tt('chapters/ch1.56') }] },
  { init(A) { A.hee.pose = 'phone'; }, delay: 0.5, lines: [{ who: 'heePh', text: tt('chapters/ch1.57') }] },
  // 폰을 보는 사이: 풍선이 머리띠를 낚아채 가고, 보리만 그걸 보고 쫓아감 (대사 없음)
  { init(A) { A.band1 = { x: -96, y: -14 }; },
    update(A, dt, t) { const B = A.band1; B.x += dt * 66; B.y = -19 + Math.sin(t * 3) * 2 - Math.max(0, t - 1.2) * 11; if (B.x > A.hee.x && !B.on) { B.on = true; A.hee.band = false; sfx('pop'); }
      if (t > 1.7) { A.leash = false; A.bori.pose = 'run'; A.bori.pant = false; A.bori.face = 1; A.bori.x += dt * (70 + t * 40); } if (t > 1.7 && !A.bk) { A.bk = 1; sfx('bark'); } }, dur: 3 },
  { init(A) { A.bori.x = 999; A.band1 = null; }, delay: 0.3, lines: [
      { who: 'sys', text: tt('chapters/ch1.58') },
      { who: 'hee', text: tt('chapters/ch1.59'), do() { A_().hee.pose = 'idle'; A_().hee.alert = true; } },
      { who: 'hee', text: tt('chapters/ch1.60'), do() { A_().hee.shake = true; } }] },
  { bgm: 'dark', init(A) { A.hee.alert = false; A.hee.shake = false; A.mons = []; },
    update(A, dt, t) {
      A.dark = Math.min(1, t / 1.8);
      if (t > 0.6 && !A.th1) { A.th1 = 1; CUT.light = 1; sfx('thunder'); }
      if (t > 1.9 && !A.th2) { A.th2 = 1; CUT.light = 1; sfx('thunder'); const T = G.time; A.mons = [['slime', -78, 8], ['balloon', 52, -26], ['slime', 74, 12], ['balloon', -56, -34], ['slime', 34, 16], ['balloon', 0, -48]].map((m, i) => ({ type: m[0], x: m[1], y: m[2], t0: T + i * 0.15 })); }
      if (t > 2.0 && t < 2.9 && Math.random() < dt * 4) sfx('pop');
    }, dur: 2.7 },
  { delay: 0, lines: [
      { who: 'sys', text: tt('chapters/ch1.61') },
      { who: 'balloon1', text: tt('chapters/ch1.62') },
      { who: 'hee', text: tt('chapters/ch1.63'), do() { A_().hee.alert = true; } }] },
  { scene: 'gate', init(A) { A.mons = []; A.hee.x = -40; A.hee.dir = 'right'; A.hee.pose = 'idle'; A.hee.alert = false; A.dark = 1; A.sign = true; }, delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch1.64') },
      { who: 'hee', text: tt('chapters/ch1.65'), do() { A_().hee.dir = 'down'; } },
      { who: 'hee', text: tt('chapters/ch1.66'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { scene: 'stars', init(A) { A.hee = null; A.sign = false; A.dark = 0; $('#mission').hidden = false; $('#skip').hidden = true; }, dur: 2.8 }
];
// 구역 입장 이야기: 첫 회차에 문을 지나 들어갈 때만 (처음 10분은 짧게 — 6줄 안팎)
const CH1_MAGIC = [
  { scene: 'p1magic', bgm: 'dark',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'idle', dir: 'down' }, bori: { x: -58, pose: 'sit', face: 1, y: 2 }, dark: 1 }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch1.67') },
      { who: 'hee', text: tt('chapters/ch1.68') },
      { who: 'horse1', text: tt('chapters/ch1.69'), do() { A_().mons = [{ type: 'horse', x: 4, y: 10, t0: G.time }]; sfx('pop'); } },
      { who: 'hee', text: tt('chapters/ch1.70'), do() { A_().hee.sweat = true; } },
      { who: 'horse1', text: tt('chapters/ch1.71'), do() { const t = G.time; A_().hee.sweat = false; A_().mons.push({ type: 'soldier', x: 78, y: 8, t0: t }, { type: 'horse', x: -86, y: 12, t0: t + 0.3 }); G.shake = 4; sfx('slam'); } },
      { who: 'hee', text: tt('chapters/ch1.72'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH1_SAFARI = [
  { scene: 'p1safari', bgm: 'dark',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'down' }, bori: { x: -54, pose: 'sit', face: 1, y: 2 }, dark: 1 }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch1.73') },
      { who: 'hee', text: tt('chapters/ch1.74'), do() { A_().mons = [{ type: 'bear', x: 36, y: 8, t0: G.time }]; sfx('pop'); } },
      { who: 'bear1', text: tt('chapters/ch1.75') },
      { who: 'hee', text: tt('chapters/ch1.76') },
      { who: 'bear1', text: tt('chapters/ch1.77') },
      { who: 'sys', text: tt('chapters/ch1.78'), do() { A_().bori.x = -40; A_().bori.jump = true; sfx('bark'); } },
      { who: 'bear1', text: tt('chapters/ch1.79'), do() { const t = G.time; A_().bori.jump = false; A_().mons.push({ type: 'bear', x: 84, y: 10, t0: t }, { type: 'raccoon', x: -88, y: 10, t0: t + 0.3 }); G.shake = 5; sfx('slam'); } },
      { who: 'hee', text: tt('chapters/ch1.80'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];
const CH1_EURO = [
  { scene: 'p1euro', bgm: 'dark',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -34, pose: 'idle', dir: 'down' }, bori: { x: -58, pose: 'sit', face: 1, y: 2 }, dark: 1 }); },
    delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/ch1.81'), do() { A_().mons = [{ type: 'clown', x: 44, y: 6, t0: G.time, sc: 1.4 }]; } },
      { who: 'clown1', text: tt('chapters/ch1.82') },
      { who: 'hee', text: tt('chapters/ch1.83') },
      { who: 'clown1', text: tt('chapters/ch1.84') },
      { who: 'hee', text: tt('chapters/ch1.85') },
      { who: 'clown1', text: tt('chapters/ch1.86'), do() { const t = G.time; A_().mons.push({ type: 'coaster', x: 92, y: 12, t0: t }, { type: 'clown', x: -88, y: 10, t0: t + 0.3 }); G.shake = 6; sfx('boss'); } },
      { who: 'hee', text: tt('chapters/ch1.87'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { dur: 0.4 }
];

export const ENDING = [
  { scene: 'escape', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -150, pose: 'walk', dir: 'right' }, bori: { x: -132, pose: 'run', face: 1, y: 2 } }); },
    update(A, dt, t) { A.hee.x = Math.min(10, -150 + t * 52); if (A.bori.pose === 'run') A.bori.x = A.hee.x + 18; if (A.hee.x >= 10 && A.hee.pose === 'walk') { A.hee.pose = 'idle'; A.hee.dir = 'down'; A.bori.pose = 'sit'; A.bori.pant = true; } },
    delay: 2.2, lines: [
      { who: 'sys', text: tt('chapters/ch1.88') },
      { who: 'hee', text: tt('chapters/ch1.89'), do() { A_().hee.pose = 'phone'; } },
      { who: 'sys', text: tt('chapters/ch1.90'), do() { A_().pho10 = { k: 'nose1', w: true, t0: G.time }; sfx('open'); } },
      { who: 'hee', text: tt('chapters/ch1.91') },
      { who: 'bori', text: tt('chapters/ch1.56'), do() { A_().pho10 = null; A_().hee.pose = 'idle'; A_().bori.jump = true; sfx('bark'); } }] },
  { scene: 'home', bgm: 'home',
    init(A) { clearA(A); Object.assign(A, { hus: { x: 30 }, hee: { x: -86, pose: 'walk', dir: 'right' }, bori: { x: -102, pose: 'run', face: 1, y: 3 }, door: true }); },
    update(A, dt, t) { if (A.gone) { A.bori.x += dt * 70; return; } A.hee.x = Math.min(-22, -86 + t * 44); A.bori.x = Math.min(-40, A.hee.x - 16); if (A.hee.x >= -22 && A.hee.pose === 'walk') { A.hee.pose = 'idle'; A.bori.pose = 'sit'; A.door = false; } },
    delay: 1.8, lines: [
      { who: 'hee', text: tt('chapters/ch1.21') },
      { who: 'hee', text: tt('chapters/ch1.92') },
      { who: 'hus', text: tt('chapters/ch1.93') },
      { who: 'hee', text: tt('chapters/ch1.94'), do() { A_().hee.sweat = true; } },
      { who: 'hus', text: tt('chapters/ch1.95'), do() { A_().hee.sweat = false; A_().hus.rodUp = true; A_().sparkle = true; sfx('ding'); } },
      { who: 'hee', text: tt('chapters/ch1.96'), do() { A_().sparkle = false; } },
      { who: 'hus', text: tt('chapters/ch1.97') },
      { who: 'sys', text: tt('chapters/ch1.98'), do() { A_().aura = true; sfx('ult'); } },
      { who: 'sys', text: tt('chapters/ch1.99'), do() { const A = A_(); A.aura = false; A.bori.pose = 'run'; A.bori.face = 1; A.bori.y = 6; A.bori.hold = 'loot'; A.gone = true; sfx('pop'); } }] },
  { dur: 1.0 }
];

// ---------- 스테이지 소품 ----------
export function dTree(c1, c2, dark) {
  const c = mkCanvas(24, 30), g = c.getContext('2d');
  pRect(g, 10, 19, 4, 10, OK); pRect(g, 11, 19, 2, 10, '#7a4a2a'); pRect(g, 8, 28, 8, 2, OK);
  pCirc(g, 12, 11, 11, OK); pCirc(g, 6, 15, 6, OK); pCirc(g, 18, 15, 6, OK);
  pCirc(g, 12, 11, 10, dark); pCirc(g, 6, 15, 5, dark); pCirc(g, 18, 15, 5, dark);
  pCirc(g, 12, 10, 9, c1); pCirc(g, 6, 14, 4, c1); pCirc(g, 18, 14, 4, c1);
  pCirc(g, 10, 7, 4, c2); pCirc(g, 16, 12, 2, c2); pCirc(g, 5, 13, 1, c2);
  return c;
}
export function dBench() {
  const c = mkCanvas(18, 11), g = c.getContext('2d');
  pRect(g, 1, 0, 16, 4, OK); pRect(g, 2, 1, 14, 2, '#b0713f');
  pRect(g, 3, 4, 1, 1, OK); pRect(g, 14, 4, 1, 1, OK);
  pRect(g, 0, 5, 18, 4, OK); pRect(g, 1, 6, 16, 2, '#d39a5f');
  pRect(g, 2, 9, 2, 2, OK); pRect(g, 14, 9, 2, 2, OK);
  return c;
}

regChapter({
  c: 1, name: tt('chapters/ch1.28'), title: tt('chapters/ch1.29'), pick: [tt('chapters/ch1.28'), tt('chapters/ch1.28')], lv: 1, baseL: 0,
  zones: [
    { name: tt('chapters/ch1.30'),          sub: 'STAGE 1',     quota: 20, max: 9,  spawnInt: 1.4, mons: [['slime', 6], ['balloon', 4]], boss: 'boss1', theme: 'plaza',  next: tt('chapters/ch1.31') },
    { name: tt('chapters/ch1.31'),           sub: 'STAGE 2',     quota: 30, max: 10, spawnInt: 1.3, mons: [['horse', 5], ['soldier', 4], ['balloon', 2]], boss: 'boss2', theme: 'pastel', next: tt('chapters/ch1.32') },
    { name: tt('chapters/ch1.32'),        sub: 'STAGE 3',     quota: 34, max: 11, spawnInt: 1.25, mons: [['raccoon', 5], ['bear', 4]], boss: 'boss3', theme: 'grass',  next: tt('chapters/ch1.33') },
    { name: tt('chapters/ch1.33'),  sub: 'FINAL STAGE', quota: 38, max: 12, spawnInt: 1.2, mons: [['coaster', 5], ['clown', 4], ['bear', 1]], boss: 'boss4', theme: 'cobble', next: tt('chapters/ch1.34') },
  ],
  mons: {
    slime:   { name: tt('chapters/ch1.35'), spr: 'slime',   hp: 45,  atk: 9,  def: 0,  spd: 26, xp: 10, gold: [2, 4],   r: 6, ai: 'hop',    col: '#ffb3d9' },
    balloon: { name: tt('chapters/ch1.36'),     spr: 'balloon', hp: 34,  atk: 11, def: 0,  spd: 30, xp: 11, gold: [2, 5],   r: 5, ai: 'float',  col: '#b45cff', fly: 1 },
    horse:   { name: tt('chapters/ch1.37'),     spr: 'horse',   hp: 200, atk: 22, def: 4,  spd: 34, xp: 26, gold: [6, 10],  r: 7, ai: 'charge', col: '#ffffff' },
    soldier: { name: tt('chapters/ch1.38'),   spr: 'soldier', hp: 190, atk: 21, def: 5,  spd: 24, xp: 26, gold: [6, 10],  r: 5, ai: 'ranged', proj: 'churro', col: '#e8414f' },
    raccoon: { name: tt('chapters/ch1.39'),   spr: 'raccoon', hp: 420, atk: 38, def: 7,  spd: 44, xp: 50, gold: [12, 20], r: 6, ai: 'chase',  col: '#a0a6b0' },
    bear:    { name: tt('chapters/ch1.40'), spr: 'bear',    hp: 650, atk: 44, def: 10, spd: 22, xp: 62, gold: [15, 24], r: 7, ai: 'chase',  col: '#8a5a3a' },
    coaster: { name: tt('chapters/ch1.41'),     spr: 'coaster', hp: 900, atk: 70, def: 12, spd: 38, xp: 90, gold: [22, 34], r: 8, ai: 'charge', col: '#e8414f' },
    clown:   { name: tt('chapters/ch1.42'),     spr: 'clown',   hp: 800, atk: 64, def: 10, spd: 30, xp: 88, gold: [22, 34], r: 6, ai: 'ranged', proj: 'confetti', col: '#b45cff' },
    boss1: { name: tt('chapters/ch1.43'),   spr: 'balloon', scale: 3, crown: 1, hp: 900,   atk: 16, def: 2,  spd: 22, xp: 200,  gold: [90, 110],  r: 15, ai: 'boss1', boss: 1, col: '#b45cff', fly: 1, drops: ['churros', 'cap_pink', 'toy_melon'] },
    boss2: { name: tt('chapters/ch1.44'),   spr: 'teacup',  scale: 2, hp: 3200,  atk: 28, def: 6,  spd: 40, xp: 600,  gold: [250, 300], r: 17, ai: 'boss2', boss: 1, col: '#ffb3d9', drops: ['selfie', 'ugly', 'b_knit'] },
    boss3: { name: tt('chapters/ch1.45'),   spr: 'bear',    scale: 3, crown: 1, hp: 9000,  atk: 42, def: 12, spd: 20, xp: 1300, gold: [500, 600], r: 19, ai: 'boss3', boss: 1, col: '#8a5a3a', drops: ['handbag', 'coat', 'toy_bone'] },
    boss4: { name: tt('chapters/ch1.46'), spr: 'clown',   scale: 4, crown: 1, hp: 20000, atk: 70, def: 14, spd: 24, xp: 3000, gold: [0, 0],     r: 21, ai: 'boss4', boss: 1, col: '#b45cff', drops: ['cap_gold'] },
  },
  ai: {
    boss1(e, dt, sp, dP) {
      e.hopY = 6 + Math.sin(e.t * 2) * 3; moveToward(e, G.P.x, G.P.y - 18, sp * (dP > 40 ? 1 : 0.3), dt);
      e.pat = (e.pat == null ? 2 : e.pat) - dt;
      if (e.pat <= 0) {
        const enr = e.hp < e.maxHp * 0.5; e.pat = enr ? 2.6 : 3.6; e.pc = (e.pc || 0) + 1;
        if (e.pc % 2) { const n = enr ? 14 : 10, off = rand(0, 6.28); for (let i = 0; i < n; i++) shootAt(e, 'balloon', off + i / n * 6.283, 58); sfx('pop'); }
        else { for (let i = 0; i < (enr ? 3 : 2); i++) { const a = rand(0, 6.28); spawnEnemy('balloon', e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 16); } bubble(e, tt('chapters/ch1.47'), 1.4); }
      }
    },
    boss2(e, dt, sp, dP) {
      const enr = e.hp < e.maxHp * 0.5, W = G.world; e.stT -= dt;
      if (e.st === 'idle') { e.st = 'roam'; e.stT = 2.2; }
      if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y, sp, dt); if (e.stT <= 0) { e.st = 'tele'; e.stT = 0.8; const a = Math.atan2(G.P.y - e.y, G.P.x - e.x); e.dx = Math.cos(a); e.dy = Math.sin(a); G.fx.push({ k: 'line', x: e.x, y: e.y - 8, a, len: 200, w: e.r * 1.6, t: 0, dur: 0.8 }); bubble(e, tt('chapters/ch1.48'), 1); } }
      else if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 1.1; } }
      else if (e.st === 'dash') { e.x += e.dx * 220 * dt; e.y += e.dy * 220 * dt; if (e.x < 30 || e.x > W.W - 30) e.dx *= -1; if (e.y < (W.top || 34) + 16 || e.y > W.H - 30) e.dy *= -1; if (Math.random() < dt * 30) G.parts.push({ x: e.x + rand(-10, 10), y: e.y, vx: 0, vy: -10, life: 0.4, max: 0.4, col: '#ffd1e6', sz: 2, grav: 0 }); if (e.stT <= 0) { e.st = 'spin'; e.stT = 1.3; e.burst = 0; e.burstT = 0; } }
      else if (e.st === 'spin') { e.burstT -= dt; if (e.burstT <= 0 && e.burst < (enr ? 3 : 2)) { e.burst++; e.burstT = 0.42; const n = 12, off = e.burst * 0.26; for (let i = 0; i < n; i++) shootAt(e, 'tea', off + i / n * 6.283, 78); sfx('pop'); } if (e.stT <= 0) { e.st = 'roam'; e.stT = enr ? 1.5 : 2.3; } }
      e.face = (Math.floor(e.t * (e.st === 'dash' ? 12 : 4)) % 2) ? 1 : -1;
    },
    boss3(e, dt, sp, dP) {
      const enr = e.hp < e.maxHp * 0.4;
      if (e.st === 'jump') {
        e.stT -= dt; const p = clamp(1 - e.stT / e.jdur, 0, 1);
        e.hopY = Math.sin(p * Math.PI) * 42; e.x = lerp(e.jx0, e.jx1, p); e.y = lerp(e.jy0, e.jy1, p);
        if (e.stT <= 0) {
          e.hopY = 0; e.st = 'land'; e.stT = 0.6; G.shake = 7; sfx('slam');
          G.fx.push({ k: 'ring', x: e.x, y: e.y - 2, r: e.slamR, col: '#d9a560', t: 0, dur: 0.4 }); burst(e.x, e.y, '#c9b08a', 16, 90);
          if (Math.hypot(G.P.x - e.x, G.P.y - e.y) < e.slamR + 4) hurtPlayer(e.atk * 1.5, e);
          e.jumps = (e.jumps || 0) + 1; if (e.jumps % 3 === 0) { for (let i = 0; i < 2; i++) spawnEnemy('bear', e.x + (i ? 30 : -30), e.y + 10); bubble(e, tt('chapters/ch1.49'), 1.4); }
        } return;
      }
      if (e.st === 'land') { e.stT -= dt; if (e.stT <= 0) { e.st = 'walk'; e.stT = enr ? 1.6 : 2.6; } return; }
      if (e.st === 'idle') { e.st = 'walk'; e.stT = 2.5; }
      e.stT -= dt; moveToward(e, G.P.x, G.P.y, sp * (enr ? 1.3 : 1), dt);
      if (e.stT <= 0) { e.st = 'jump'; e.jdur = 1.0; e.stT = e.jdur; e.jx0 = e.x; e.jy0 = e.y; e.jx1 = G.P.x; e.jy1 = G.P.y; e.slamR = enr ? 42 : 34; G.fx.push({ k: 'circle', x: G.P.x, y: G.P.y, r: e.slamR, t: 0, dur: e.jdur }); }
    },
    boss4(e, dt, sp, dP) {
      const enr = e.hp < e.maxHp * 0.5; e.hopY = Math.abs(Math.sin(e.t * 4)) * 2;
      if (e.st === 'idle') { e.st = 'walk'; e.stT = 2; e.cyc = 0; }
      e.stT -= dt;
      if (e.st === 'walk') {
        moveToward(e, G.P.x, G.P.y - 10, sp, dt);
        if (e.stT <= 0) {
          e.cyc++; const pat = ['spiral', 'burst', 'summon', 'spiral', 'march'][e.cyc % 5];
          e.st = pat; e.stT = { spiral: 3.2, burst: 1.9, summon: 1.0, march: 1.6 }[pat]; e.shT = 0; e.sa = rand(0, 6.28);
          if (pat === 'summon') { spawnEnemy('clown', e.x - 30, e.y + 8); spawnEnemy('clown', e.x + 30, e.y + 8); if (enr) spawnEnemy('coaster', e.x, e.y + 26); bubble(e, tt('chapters/ch1.50'), 1.5); }
          if (pat === 'march') { bubble(e, tt('chapters/ch1.51'), 1.2); for (const k of [-1, 0, 1]) { const ly = clamp(G.P.y - 8 + k * 34, 50, G.world.H - 30); G.fx.push({ k: 'line', x: 22, y: ly, a: 0, len: G.world.W - 44, w: 12, t: 0, dur: 0.95, onEnd: () => { for (let x = 30; x < G.world.W - 30; x += 12) G.parts.push({ x, y: ly, vx: rand(-20, 20), vy: rand(-40, -10), life: 0.5, max: 0.5, col: choice(['#ff7ab8', '#ffd84a', '#6fb8ff', '#b45cff']), sz: 2, grav: 80 }); if (Math.abs(G.P.y - 8 - ly) < 10) hurtPlayer(e.atk * 1.3, null); sfx('slam'); } }); } }
        } return;
      }
      if (e.st === 'spiral') { e.shT -= dt; if (e.shT <= 0) { e.shT = enr ? 0.085 : 0.115; e.sa += 0.38; shootAt(e, 'note', e.sa, 68); if (enr) shootAt(e, 'note', e.sa + Math.PI, 68); } }
      if (e.st === 'burst') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.6; const n = enr ? 18 : 14, off = rand(0, 1); for (let i = 0; i < n; i++) shootAt(e, 'confetti', off + i / n * 6.283, 80); sfx('pop'); } }
      if (e.stT <= 0) { e.st = 'walk'; e.stT = enr ? 1.2 : 2.0; }
    }
  },
  themes: {
    plaza: { bg: '#3f8a34', hedge: ['#3f8a34', '#5aa845', '#2b6a26'], tint: [70, 20, 110, 0.10], glow: 0.14, ground: groundPlaza, decor: decorPlaza },
    pastel: { bg: '#3f8a34', hedge: ['#4c9a52', '#79c78a', '#2f6a3a'], tint: [90, 20, 120, 0.14], glow: 0.07, ground: groundPastel, decor: decorPastel },
    grass: { bg: '#2f6a26', hedge: ['#2f7a2a', '#4f9a3f', '#1f5a1c'], tint: [40, 20, 90, 0.16], glow: 0.2, winding: 1, ground: groundGrass, decor: decorGrass },
    cobble: { bg: '#2a2a36', hedge: ['#36603a', '#4f7f4a', '#22402a'], tint: [30, 8, 70, 0.34], glow: 0.32, ground: groundCobble, decor: decorCobble },
  },
  cut: { scenes: ['p1magic', 'p1safari', 'p1euro'], draw: drawPark1, actors() {} },
  story: { prologue: [tt('chapters/ch1.52'), INTRO], stages: { 1: [tt('chapters/ch1.100'), CH1_MAGIC], 2: [tt('chapters/ch1.101'), CH1_SAFARI], 3: [tt('chapters/ch1.102'), CH1_EURO] }, ending: [tt('chapters/ch1.53'), ENDING] }
});
