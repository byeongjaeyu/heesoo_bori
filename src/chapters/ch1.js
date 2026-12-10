// ===================== 1장 · 에버랜드 대탈출 =====================
// 장 하나에 필요한 것(스테이지·몬스터·보스 패턴·스테이지 배경·컷신·다시보기 목록)을 이 파일에 모으고 맨 아래 regChapter 로 등록한다.
// 1장 업적(c1·c5·c10)은 기본 업적 목록(achv.js)에 그대로 있음 (칭호 목록 순서 유지)

// ---------- 컷신 ----------



import { $ } from '../sys/dom.js';
import { choice, clamp, lerp, rand, shadeHex } from '../core/util.js';
import { mkCanvas, pCirc, pEll, pRect, pRing } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { regChapter } from '../core/chapter.js';
import { OK, WORLD_H, WORLD_W, dLamp } from '../draw/world.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, CUT, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

export const INTRO = [
  { scene: 'park', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -140, pose: 'walk', dir: 'right' }, bori: { x: -122, pose: 'run', face: 1, y: 2 }, leash: true, dark: 0 }); },
    update(A, dt, t) { A.hee.x = Math.min(-14, -140 + t * 50); if (A.bori.pose === 'run') A.bori.x = A.hee.x + 18; if (A.hee.x >= -14 && A.hee.pose === 'walk') { A.hee.pose = 'idle'; A.hee.dir = 'down'; A.bori.pose = 'sit'; A.bori.pant = true; } },
    delay: 2.4, lines: [
      { who: 'sys', text: tt('chapters/ch1.1') },
      { who: 'sys', text: tt('chapters/ch1.2') },
      { who: 'hee', text: tt('chapters/ch1.3') },
      { who: 'bori', text: tt('chapters/ch1.4') }] },
  { init(A) { A.hee.pose = 'phone'; }, delay: 0.5, lines: [{ who: 'heePh', text: tt('chapters/ch1.5') }] },
  { init(A) { A.balloon = { x: -90, y: -34 }; },
    update(A, dt, t) { A.balloon.x += dt * 38; A.balloon.y = -34 + Math.sin(t * 3) * 4 - t * 4; if (t > 0.9) { A.leash = false; A.bori.pose = 'run'; A.bori.pant = false; A.bori.face = 1; A.bori.x += dt * (80 + t * 30); } if (t > 1.1 && !A.bk) { A.bk = 1; sfx('bark'); } }, dur: 3.0 },
  { init(A) { A.bori.x = 999; A.balloon = null; }, delay: 0.3, lines: [
      { who: 'sys', text: tt('chapters/ch1.6') },
      { who: 'hee', text: tt('chapters/ch1.7'), do() { A_().hee.pose = 'idle'; A_().hee.alert = true; } },
      { who: 'hee', text: tt('chapters/ch1.8'), do() { A_().hee.shake = true; } }] },
  { bgm: 'dark', init(A) { A.hee.alert = false; A.hee.shake = false; A.mons = []; },
    update(A, dt, t) {
      A.dark = Math.min(1, t / 1.8);
      if (t > 0.6 && !A.th1) { A.th1 = 1; CUT.light = 1; sfx('thunder'); }
      if (t > 1.9 && !A.th2) { A.th2 = 1; CUT.light = 1; sfx('thunder'); const T = G.time; A.mons = [['slime', -78, 8], ['balloon', 52, -26], ['slime', 74, 12], ['balloon', -56, -34], ['slime', 34, 16], ['balloon', 0, -48]].map((m, i) => ({ type: m[0], x: m[1], y: m[2], t0: T + i * 0.15 })); }
      if (t > 2.0 && t < 2.9 && Math.random() < dt * 4) sfx('pop');
    }, dur: 3.2 },
  { delay: 0, lines: [
      { who: 'sys', text: tt('chapters/ch1.9') },
      { who: 'sys', text: tt('chapters/ch1.10') },
      { who: 'mon', text: tt('chapters/ch1.11') },
      { who: 'hee', text: tt('chapters/ch1.12'), do() { A_().hee.alert = true; } }] },
  { scene: 'gate', init(A) { A.mons = []; A.hee.x = -40; A.hee.dir = 'right'; A.hee.pose = 'idle'; A.hee.alert = false; A.dark = 1; A.sign = true; }, delay: 0.6, lines: [
      { who: 'hee', text: tt('chapters/ch1.13') },
      { who: 'sys', text: tt('chapters/ch1.14') },
      { who: 'hee', text: tt('chapters/ch1.15'), do() { A_().hee.dir = 'down'; } },
      { who: 'hee', text: tt('chapters/ch1.16'), do() { A_().hee.fist = true; sfx('smash'); } }] },
  { scene: 'stars', init(A) { A.hee = null; A.sign = false; A.dark = 0; $('#mission').hidden = false; $('#skip').hidden = true; }, dur: 3.6 }
];

export const ENDING = [
  { scene: 'escape', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -150, pose: 'walk', dir: 'right' }, bori: { x: -132, pose: 'run', face: 1, y: 2 } }); },
    update(A, dt, t) { A.hee.x = Math.min(10, -150 + t * 52); if (A.bori.pose === 'run') A.bori.x = A.hee.x + 18; if (A.hee.x >= 10 && A.hee.pose === 'walk') { A.hee.pose = 'idle'; A.hee.dir = 'down'; A.bori.pose = 'sit'; A.bori.pant = true; } },
    delay: 2.2, lines: [
      { who: 'sys', text: tt('chapters/ch1.17') },
      { who: 'sys', text: tt('chapters/ch1.18') },
      { who: 'hee', text: tt('chapters/ch1.19') },
      { who: 'bori', text: tt('chapters/ch1.20') }] },
  { scene: 'home', bgm: 'home',
    init(A) { clearA(A); Object.assign(A, { hus: { x: 30 }, hee: { x: -86, pose: 'walk', dir: 'right' }, bori: { x: -102, pose: 'run', face: 1, y: 3 }, door: true }); },
    update(A, dt, t) { A.hee.x = Math.min(-22, -86 + t * 44); A.bori.x = Math.min(-40, A.hee.x - 16); if (A.hee.x >= -22 && A.hee.pose === 'walk') { A.hee.pose = 'idle'; A.bori.pose = 'sit'; A.door = false; } },
    delay: 1.8, lines: [
      { who: 'hee', text: tt('chapters/ch1.21') },
      { who: 'hee', text: tt('chapters/ch1.22') },
      { who: 'hus', text: tt('chapters/ch1.23'), do() { A_().hus.rodUp = true; A_().sparkle = true; sfx('ding'); } },
      { who: 'hus', text: tt('chapters/ch1.24') },
      { who: 'hee', text: '..........', do() { A_().hee.sweat = true; } },
      { who: 'hee', text: tt('chapters/ch1.25') },
      { who: 'sys', text: tt('chapters/ch1.26'), do() { A_().aura = true; sfx('ult'); } },
      { who: 'bori', text: tt('chapters/ch1.27'), do() { A_().bori.jump = true; sfx('bark'); } }] },
  { dur: 1.0 }
];

// ---------- 스테이지 소품 ----------
function dTree(c1, c2, dark) {
  const c = mkCanvas(24, 30), g = c.getContext('2d');
  pRect(g, 10, 19, 4, 10, OK); pRect(g, 11, 19, 2, 10, '#7a4a2a'); pRect(g, 8, 28, 8, 2, OK);
  pCirc(g, 12, 11, 11, OK); pCirc(g, 6, 15, 6, OK); pCirc(g, 18, 15, 6, OK);
  pCirc(g, 12, 11, 10, dark); pCirc(g, 6, 15, 5, dark); pCirc(g, 18, 15, 5, dark);
  pCirc(g, 12, 10, 9, c1); pCirc(g, 6, 14, 4, c1); pCirc(g, 18, 14, 4, c1);
  pCirc(g, 10, 7, 4, c2); pCirc(g, 16, 12, 2, c2); pCirc(g, 5, 13, 1, c2);
  return c;
}
function dPine(c1, c2) {
  const c = mkCanvas(20, 34), g = c.getContext('2d'); const cx = 10;
  pRect(g, 8, 25, 4, 8, OK); pRect(g, 9, 25, 2, 8, '#6a4022');
  for (let y = 1; y <= 27; y++) {
    const layer = Math.min(2, Math.floor((y - 1) / 9)); const hw = Math.round(1 + ((y - 1) % 9) * 0.75 + layer * 1.6);
    g.fillStyle = OK; g.fillRect(cx - hw - 1, y, hw * 2 + 3, 1);
    g.fillStyle = c1; g.fillRect(cx - hw, y, hw * 2 + 1, 1);
    g.fillStyle = c2; g.fillRect(cx - hw, y, Math.max(1, Math.floor(hw * 0.6)), 1);
  }
  pRect(g, cx - 1, 0, 3, 1, OK);
  return c;
}
function dBench() {
  const c = mkCanvas(18, 11), g = c.getContext('2d');
  pRect(g, 1, 0, 16, 4, OK); pRect(g, 2, 1, 14, 2, '#b0713f');
  pRect(g, 3, 4, 1, 1, OK); pRect(g, 14, 4, 1, 1, OK);
  pRect(g, 0, 5, 18, 4, OK); pRect(g, 1, 6, 16, 2, '#d39a5f');
  pRect(g, 2, 9, 2, 2, OK); pRect(g, 14, 9, 2, 2, OK);
  return c;
}
function dBalloonCart() {
  const c = mkCanvas(18, 32), g = c.getContext('2d');
  /** @type {[number, number, string][]} */
  const bl = [[5, 5, '#ff6b8a'], [12, 4, '#6fb8ff'], [9, 9, '#ffd84a'], [14, 10, '#7ccf5a'], [4, 11, '#b45cff']];
  for (const [x, y] of bl) { g.fillStyle = '#9aa0aa'; for (let yy = y + 3; yy < 22; yy++) g.fillRect(Math.round(lerp(x, 9, (yy - y) / (22 - y))), yy, 1, 1); }
  for (const [x, y, col] of bl) { pCirc(g, x, y, 3, OK); pCirc(g, x, y, 2, col); pRect(g, x - 1, y - 1, 1, 1, '#fff'); }
  pRect(g, 2, 21, 14, 8, OK);
  for (let x = 3; x < 15; x++) pRect(g, x, 22, 1, 6, (Math.floor((x - 3) / 2) % 2) ? '#ffffff' : '#e8414f');
  pCirc(g, 5, 30, 1, OK); pCirc(g, 13, 30, 1, OK);
  return c;
}
function dCarousel() {
  const c = mkCanvas(74, 64), g = c.getContext('2d'); const cx = 37;
  pEll(g, cx, 56, 35, 7, OK); pEll(g, cx, 55, 34, 6, '#c75b98'); pEll(g, cx, 54, 34, 5, '#f7a8d0'); pEll(g, cx, 53, 30, 3, '#ffd1e6');
  for (const px of [7, 19, 37, 55, 67]) { pRect(g, px - 1, 25, 3, 28, OK); pRect(g, px, 25, 1, 28, '#ffd84a'); }
  for (const [hx, hy] of [[13, 41], [28, 37], [46, 39], [61, 42]]) {
    pRect(g, hx - 4, hy - 2, 8, 5, OK); pRect(g, hx - 3, hy - 1, 6, 3, '#ffffff');
    pRect(g, hx + 2, hy - 5, 4, 4, OK); pRect(g, hx + 3, hy - 4, 2, 2, '#ffffff'); pRect(g, hx - 3, hy - 1, 1, 1, '#ff8fd0');
  }
  for (let y = 5; y <= 25; y++) {
    const hw = Math.round((y - 5) / 20 * 36);
    g.fillStyle = OK; g.fillRect(cx - hw - 1, y, hw * 2 + 3, 1);
    for (let x = -hw; x <= hw; x++) { const st = Math.floor((x / Math.max(1, hw) + 1) * 4.5) % 2; g.fillStyle = st ? '#ffffff' : '#ff7ab8'; g.fillRect(cx + x, y, 1, 1); }
  }
  for (let i = 0; i < 12; i++) { const sx = 4 + i * 6; pCirc(g, sx, 26, 3, OK); pCirc(g, sx, 26, 2, i % 2 ? '#ffffff' : '#ff7ab8'); }
  pRect(g, cx, 0, 1, 6, OK); pRect(g, cx + 1, 0, 4, 3, '#e8414f');
  return c;
}
function dTower(col, roof) {
  const c = mkCanvas(22, 52), g = c.getContext('2d');
  pRect(g, 3, 18, 16, 34, OK); pRect(g, 4, 19, 14, 33, col);
  g.fillStyle = shadeHex(col, -0.1);
  for (let y = 22; y < 50; y += 4) for (let x = 4 + ((y / 4) % 2) * 3; x < 18; x += 6) g.fillRect(x, y, 4, 1);
  pRect(g, 9, 26, 4, 6, OK); pRect(g, 10, 27, 2, 5, '#ffd84a');
  pRect(g, 8, 42, 6, 10, OK); pRect(g, 9, 43, 4, 9, '#8a5a3a');
  for (let y = 4; y <= 19; y++) { const hw = Math.round((y - 4) / 15 * 10); g.fillStyle = OK; g.fillRect(11 - hw - 1, y, hw * 2 + 2, 1); g.fillStyle = roof; g.fillRect(11 - hw, y, hw * 2, 1); g.fillStyle = shadeHex(roof, 0.3); g.fillRect(11 - hw, y, Math.max(1, Math.floor(hw * 0.5)), 1); }
  pRect(g, 10, 0, 1, 5, OK); pRect(g, 11, 0, 4, 2, '#6fb8ff');
  return c;
}
function dCandy(col) {
  const c = mkCanvas(14, 28), g = c.getContext('2d');
  pRect(g, 6, 11, 3, 17, OK); pRect(g, 7, 11, 1, 17, '#ffffff');
  pCirc(g, 7, 7, 7, OK); pCirc(g, 7, 7, 6, '#ffffff'); pCirc(g, 7, 7, 4, col); pCirc(g, 7, 7, 2, '#ffffff'); pRect(g, 7, 7, 1, 1, col);
  pRect(g, 3, 3, 2, 1, '#ffffff');
  return c;
}
function dRock() { const c = mkCanvas(16, 10), g = c.getContext('2d'); pEll(g, 8, 5, 7, 4, OK); pEll(g, 8, 5, 6, 3, '#9a95a3'); pEll(g, 7, 4, 4, 2, '#b8b3c0'); pRect(g, 5, 3, 2, 1, '#d6d2dc'); return c; }
function dBush(c1, c2) { const c = mkCanvas(18, 12), g = c.getContext('2d'); for (const [x, y, r] of [[5, 7, 4], [12, 7, 4], [9, 5, 5]]) pCirc(g, x, y, r + 1, OK); for (const [x, y, r] of [[5, 7, 4], [12, 7, 4], [9, 5, 5]]) pCirc(g, x, y, r, c1); pCirc(g, 8, 3, 2, c2); pCirc(g, 4, 6, 1, c2); return c; }
function dJeep() {
  const c = mkCanvas(34, 22), g = c.getContext('2d');
  pRect(g, 2, 8, 30, 10, OK); pRect(g, 3, 9, 28, 8, '#d8c27e');
  for (let x = 5; x < 30; x += 5) pRect(g, x, 9, 2, 8, '#3a3440');
  pRect(g, 7, 2, 16, 7, OK); pRect(g, 8, 3, 6, 5, '#9fe8ff'); pRect(g, 16, 3, 6, 5, '#9fe8ff');
  pCirc(g, 9, 18, 3, OK); pCirc(g, 9, 18, 1, '#6a6f7c'); pCirc(g, 25, 18, 3, OK); pCirc(g, 25, 18, 1, '#6a6f7c');
  pRect(g, 30, 11, 3, 3, '#ffd84a');
  return c;
}
function dHouse(wall, roof) {
  const c = mkCanvas(38, 44), g = c.getContext('2d');
  pRect(g, 4, 18, 30, 26, OK); pRect(g, 5, 19, 28, 25, wall);
  g.fillStyle = '#6a4630'; g.fillRect(5, 30, 28, 1); g.fillRect(12, 19, 1, 25); g.fillRect(25, 19, 1, 25);
  for (const wx of [7, 27]) { pRect(g, wx - 1, 21, 6, 7, OK); pRect(g, wx, 22, 4, 5, '#9fe8ff'); pRect(g, wx + 2, 22, 1, 5, '#ffffff'); pRect(g, wx - 1, 27, 6, 1, '#ff7ab8'); }
  pRect(g, 16, 33, 7, 11, OK); pRect(g, 17, 34, 5, 10, '#8a5a3a'); pRect(g, 20, 39, 1, 1, '#ffd84a');
  for (let y = 2; y <= 19; y++) { const hw = Math.round((y - 2) / 17 * 18); g.fillStyle = OK; g.fillRect(19 - hw - 1, y, hw * 2 + 2, 1); g.fillStyle = roof; g.fillRect(19 - hw, y, hw * 2, 1); if (y % 3 === 0) { g.fillStyle = shadeHex(roof, -0.2); g.fillRect(19 - hw, y, hw * 2, 1); } }
  pRect(g, 27, 4, 4, 9, OK); pRect(g, 28, 5, 2, 8, '#9a5a4a');
  return c;
}
function dPillar() {
  const c = mkCanvas(8, 48), g = c.getContext('2d');
  pRect(g, 0, 0, 8, 48, OK); pRect(g, 1, 0, 2, 48, '#d84a5a'); pRect(g, 5, 0, 2, 48, '#d84a5a');
  g.fillStyle = '#ffb0b8'; for (let y = 0; y < 48; y += 4) { g.fillRect(3, y, 1, 1); g.fillRect(4, y + 2, 1, 1); }
  pRect(g, 0, 46, 8, 2, '#5a5a6a');
  return c;
}

// ---------- 스테이지 바닥·소품 배치 (16비트 타일 + 튤립 화단 + 16비트 소품 연동) ----------
function drawStonePlaza(g, R, cx, fy) {
  // 외곽 초록 잔디밭 + 안쪽 따뜻한 16비트 보도블록 광장
  g.fillStyle = '#7ec85a'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = R() < 0.55 ? '#6db84b' : '#96d970';
    g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 2, 1);
  }
  // 중앙 십자·광장 보도블록 (부드러운 베이지 스톤 타일)
  const tones = ['#e9dbc0', '#e2d2b4', '#efe2c8', '#dcd0b8'];
  const tile = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y += 8) {
      const off = ((y - y0) / 8) % 2 ? 6 : 0;
      for (let x = x0 - off; x < x1; x += 12) {
        const rx = Math.max(x0, x), rw = Math.min(x + 11, x1) - rx;
        if (rw <= 1) continue;
        g.fillStyle = tones[Math.floor(R() * tones.length)];
        g.fillRect(rx, y, rw, 7);
        g.fillStyle = '#f8f0dc'; g.fillRect(rx, y, rw, 1);
        g.fillStyle = '#bfb094'; g.fillRect(rx, y + 7, rw, 1);
        g.fillRect(rx + rw, y, 1, 8);
      }
    }
  };
  tile(cx - 108, 20, cx + 108, WORLD_H - 20);
  tile(26, fy - 72, WORLD_W - 26, fy + 72);
  // 보도블록 연석 테두리
  g.fillStyle = '#a8997e';
  g.fillRect(cx - 110, 20, 2, fy - 92); g.fillRect(cx + 108, 20, 2, fy - 92);
  g.fillRect(cx - 110, fy + 72, 2, WORLD_H - fy - 92); g.fillRect(cx + 108, fy + 72, 2, WORLD_H - fy - 92);
  // 튤립 화단 줄 (목업 스타일)
  const tcols = ['#ff5e7e', '#ffd84a', '#ff94b8', '#ff8c42', '#fff4e0'];
  const tulipRow = (x0, x1, y) => {
    for (let x = x0; x < x1; x += 7) {
      g.fillStyle = '#3b7c32'; g.fillRect(x, y + 1, 3, 4); g.fillRect(x - 1, y + 3, 5, 2);
      const tc = tcols[Math.floor(R() * tcols.length)];
      g.fillStyle = '#3d2618'; g.fillRect(x - 1, y - 2, 5, 4);
      g.fillStyle = tc; g.fillRect(x, y - 1, 3, 3);
      g.fillStyle = '#ffffff'; g.fillRect(x, y - 1, 1, 1);
    }
  };
  tulipRow(32, cx - 114, fy - 78); tulipRow(cx + 114, WORLD_W - 32, fy - 78);
  tulipRow(32, cx - 114, fy + 76); tulipRow(cx + 114, WORLD_W - 32, fy + 76);
  // 분수대 주변 원형 장식 보도
  pCirc(g, cx, fy, 46, '#cbbda2'); pCirc(g, cx, fy, 44, '#f0e5ce'); pCirc(g, cx, fy, 36, '#dfd0b4');
}
function groundPlaza(X) {
  const { g, W, R, rr, cx } = X;
  const fy = 430; W.fountain = { x: cx, y: fy };
  drawStonePlaza(g, R, cx, fy);
  // 기본 분수대 바닥(PNG 로드 전 폴백용)
  pCirc(g, cx, fy, 30, '#8a8378'); pCirc(g, cx, fy, 28, '#d8d0c4'); pCirc(g, cx, fy, 24, '#5fb0ea'); pCirc(g, cx, fy, 18, '#7ec8ff');
  W.solids.push({ x: cx, y: fy, r: 27 });
  for (let i = 0; i < 8; i++) {
    let x, y; for (let k = 0; k < 20; k++) { x = rr(44, WORLD_W - 44); y = rr(100, WORLD_H - 90); if (Math.abs(x - cx) > 118 && Math.abs(y - fy) > 84) break; }
    pEll(g, x, y, 13, 6, '#3b7c32'); pEll(g, x, y, 11, 5, '#58a846');
    for (let k = 0; k < 10; k++) { g.fillStyle = choice(['#ff6b8a', '#ffd84a', '#ffffff', '#ff94b8']); g.fillRect(Math.round(x + rr(-9, 9)), Math.round(y + rr(-3, 3)), 2, 2); }
  }
}
function groundPastel(X) {
  const { g, R, rr, cx } = X;
  const fy = 380;
  // 따뜻한 파스텔 잔디 + 크림 보도블록 산책로 + 핑크 꽃밭
  g.fillStyle = '#92d27a'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 2000; i++) { g.fillStyle = R() < 0.55 ? '#80c268' : '#a8e290'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 2, 1); }
  const tones = ['#f7ece0', '#f1e2d6', '#faeef2', '#eedee6'];
  for (let y = 20; y < WORLD_H - 20; y += 8) {
    const off = (y / 8) % 2 ? 6 : 0;
    for (let x = cx - 96 - off; x < cx + 96; x += 12) {
      const rx = Math.max(cx - 96, x), rw = Math.min(x + 11, cx + 96) - rx;
      if (rw <= 1) continue;
      g.fillStyle = tones[Math.floor(R() * tones.length)]; g.fillRect(rx, y, rw, 7);
      g.fillStyle = '#fff9f5'; g.fillRect(rx, y, rw, 1);
      g.fillStyle = '#d4bec4'; g.fillRect(rx, y + 7, rw, 1);
    }
  }
  g.fillStyle = '#e89ec0'; g.fillRect(cx - 98, 20, 2, WORLD_H - 40); g.fillRect(cx + 96, 20, 2, WORLD_H - 40);
  // 중앙 파스텔 하트 포인트 타일
  for (let y = 36; y < WORLD_H - 36; y += 44) {
    const x = cx - 3; g.fillStyle = '#f8b8d8'; g.fillRect(x, y, 2, 2); g.fillRect(x + 4, y, 2, 2); g.fillRect(x, y + 2, 6, 2); g.fillRect(x + 1, y + 4, 4, 1); g.fillRect(x + 2, y + 5, 2, 1);
  }
  // 좌우 화단 꽃
  for (let i = 0; i < 90; i++) {
    const side = R() < 0.5 ? rr(28, cx - 106) : rr(cx + 106, WORLD_W - 28), y = rr(36, WORLD_H - 36);
    g.fillStyle = '#3b7c32'; g.fillRect(Math.round(side), Math.round(y + 1), 2, 2);
    g.fillStyle = choice(['#ff7aa8', '#ffd84a', '#ffffff', '#b8d8ff']); g.fillRect(Math.round(side), Math.round(y), 2, 2);
  }
  void fy;
}
function groundGrass(X) {
  const { g, W, R, rr, cx, pathX, add, scatter, Z } = X;
  g.fillStyle = '#8cc96e'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.6 ? '#7ab95e' : '#a3d987'; g.fillRect(Math.floor(R() * WORLD_W), Math.floor(R() * WORLD_H), 1, R() < 0.3 ? 2 : 1); }
  for (let y = 0; y < WORLD_H; y++) { const px = Math.round(pathX(y)); g.fillStyle = '#b99260'; g.fillRect(px - 19, y, 38, 1); g.fillStyle = '#d6b47c'; g.fillRect(px - 17, y, 34, 1); }
  for (let i = 0; i < 700; i++) { const y = Math.floor(R() * WORLD_H); const px = pathX(y); g.fillStyle = R() < 0.5 ? '#c7a26c' : '#e2c48e'; g.fillRect(Math.round(px + rr(-16, 16)), y, 1, 1); }
  for (let i = 0; i < 40; i++) { g.fillStyle = choice(['#ffffff', '#ffd84a', '#ff9fcf']); const x = Math.round(rr(20, WORLD_W - 20)), y = Math.round(rr(20, WORLD_H - 20)); g.fillRect(x, y, 1, 1); g.fillRect(x - 1, y + 1, 3, 1); }
}
function groundCobble(X) {
  const { g, W, R, rr, cx, pathX, add, scatter, Z } = X;
  g.fillStyle = '#6e6878'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let y = 0; y < WORLD_H; y += 7) { const off = (y / 7) % 2 ? 5 : 0; for (let x = -off; x < WORLD_W; x += 10) { const onPath = Math.abs(x + 5 - cx) < 26; g.fillStyle = onPath ? choice(['#b8b0bf', '#b0a8b8', '#bcb4c4']) : choice(['#958ea0', '#8c8598', '#9a93a6']); g.fillRect(x + 1, y + 1, 8, 5); g.fillStyle = onPath ? '#cfc8d6' : '#a8a2b4'; g.fillRect(x + 2, y + 1, 5, 1); } }
}
function decorPlaza(X) {
  const { W, R, cx, add, scatter } = X;
  const lamp = dLamp('#ffe68a');
  for (let y = 130; y < WORLD_H - 80; y += 112) {
    if (Math.abs(y - 430) < 62) continue;
    add(lamp, cx - 98, y, 3, 12, { glow: '#ffe68a', artProp: 'lamp', artH: 38 });
    add(lamp, cx + 98, y, 3, 12, { glow: '#ffe68a', artProp: 'lamp', artH: 38 });
  }
  const t1 = dTree('#6cc04a', '#9be06e', '#3f8a34'), t2 = dTree('#f6a6c8', '#ffd1e3', '#c76a96');
  for (const [tx, ty, sak] of [[68, 160, 0], [WORLD_W - 68, 170, 1], [62, 310, 1], [WORLD_W - 62, 320, 0], [72, 560, 0], [WORLD_W - 72, 570, 1], [58, 690, 0], [WORLD_W - 58, 690, 0]]) {
    add(sak ? t2 : t1, tx, ty, 7, 22, { artProp: sak ? 'sakura' : 'tree', artH: 48 });
  }
  const bench = dBench();
  for (const [bx, by] of [[cx - 140, 240], [cx + 140, 240], [cx - 140, 560], [cx + 140, 560]]) {
    add(bench, bx, by, 4, 14, { artProp: 'bench', artH: 22 });
  }
  const cart = dBalloonCart(); scatter(3, () => cart, 5, 16, { pathGap: 112 });
  W.mainGate = { x: cx, y: WORLD_H + 6 };
}
function decorPastel(X) {
  const { cx, add, scatter } = X;
  add(dCarousel(), 120, 470, 27, 40);
  add(dTower('#e6d6f6', '#b45cff'), 455, 210, 8, 16); add(dTower('#ffe0ec', '#ff7ab8'), 475, 560, 8, 16); add(dTower('#e0f0ff', '#6fb8ff'), 85, 190, 8, 16);
  const lamp = dLamp('#ffb3d9');
  for (let y = 135; y < WORLD_H - 80; y += 116) {
    add(lamp, cx - 90, y, 3, 12, { glow: '#ffb3d9', artProp: 'lamp', artH: 38 });
    add(lamp, cx + 90, y, 3, 12, { glow: '#ffb3d9', artProp: 'lamp', artH: 38 });
  }
  const t = dTree('#f6a6c8', '#ffd1e3', '#c76a96');
  for (const [tx, ty] of [[60, 310], [WORLD_W - 64, 350], [64, 620], [WORLD_W - 64, 640]]) {
    add(t, tx, ty, 7, 22, { artProp: 'sakura', artH: 48 });
  }
  const bench = dBench();
  add(bench, cx - 125, 250, 4, 14, { artProp: 'bench', artH: 22 });
  add(bench, cx + 125, 510, 4, 14, { artProp: 'bench', artH: 22 });
  const c1 = dCandy('#ff7ab8'), c2 = dCandy('#6fb8ff'), c3 = dCandy('#b45cff');
  scatter(10, () => choice([c1, c2, c3]), 3, 14, { avoidBoss: true, pathGap: 102 });
  const cart = dBalloonCart(); scatter(2, () => cart, 5, 14, { pathGap: 102 });
}
function decorGrass(X) {
  const { g, W, R, rr, cx, pathX, add, scatter, Z } = X;
  const t1 = dTree('#4f9a3f', '#7ccf5a', '#2f6a26'), p1 = dPine('#3f8a34', '#5aa845');
  scatter(16, () => R() < 0.55 ? t1 : p1, 6, 18, { avoidBoss: true });
  const rock = dRock(); scatter(10, () => rock, 5, 12);
  const bush = dBush('#4f9a3f', '#7ccf5a'); scatter(14, () => bush, 0, 10);
  add(dJeep(), 120, 560, 12, 24); add(dJeep(), 440, 250, 12, 24);
}
function decorCobble(X) {
  const { g, W, R, rr, cx, pathX, add, scatter, Z } = X;
  const houses = [['#ffe3c8', '#c0543c'], ['#d8ecff', '#4a6aa8'], ['#ffd6e6', '#8a4a6a'], ['#e8f6d8', '#6a8a3a'], ['#fff2c0', '#a8603a']];
  let hi = 0;
  for (let y = 140; y < WORLD_H - 80; y += 120) { const [w1, r1] = houses[hi++ % houses.length]; add(dHouse(w1, r1), 64, y, 14, 30); const [w2, r2] = houses[hi++ % houses.length]; add(dHouse(w2, r2), WORLD_W - 64, y + 50, 14, 30); }
  const lamp = dLamp('#ffd27a');
  for (let y = 110; y < WORLD_H - 70; y += 92) { add(lamp, cx - 34, y, 2, 10, { glow: '#ffd27a', artProp: 'lamp', artH: 36 }); add(lamp, cx + 34, y, 2, 10, { glow: '#ffd27a', artProp: 'lamp', artH: 36 }); }
  const pil = dPillar();
  for (const ry of [250, 520]) { const rail = { y: ry - 46, x0: 30, x1: WORLD_W - 30 }; W.rails.push(rail); for (let x = 60; x < WORLD_W - 40; x += 80) { if (Math.abs(x - cx) < 40) continue; add(pil, x, ry, 3, 8); } }
  const t = dTree('#e0913a', '#ffc06a', '#a8602a'); scatter(8, () => t, 6, 16, { avoidBoss: true });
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
    boss4: { name: tt('chapters/ch1.46'), spr: 'clown',   scale: 4, crown: 1, hp: 20000, atk: 70, def: 14, spd: 24, xp: 3000, gold: [0, 0],     r: 21, ai: 'boss4', boss: 1, col: '#b45cff' },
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
    plaza: { bg: '#5a9e48', hedge: ['#3f8a34', '#6cc04a', '#2b6a26'], tint: [60, 40, 20, 0.03], glow: 0.14, ground: groundPlaza, decor: decorPlaza },
    pastel: { bg: '#5a9e48', hedge: ['#4c9a52', '#79c78a', '#2f6a3a'], tint: [90, 40, 80, 0.04], glow: 0.08, ground: groundPastel, decor: decorPastel },
    grass: { bg: '#2f6a26', hedge: ['#2f7a2a', '#4f9a3f', '#1f5a1c'], tint: [40, 20, 90, 0.08], glow: 0.2, winding: 1, ground: groundGrass, decor: decorGrass },
    cobble: { bg: '#2a2a36', hedge: ['#36603a', '#4f7f4a', '#22402a'], tint: [30, 8, 70, 0.24], glow: 0.32, ground: groundCobble, decor: decorCobble },
  },
  story: { prologue: [tt('chapters/ch1.52'), INTRO], stages: {}, ending: [tt('chapters/ch1.53'), ENDING] }
});
