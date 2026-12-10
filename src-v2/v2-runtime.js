// ===================== 희수와 보리의 대모험 V2 런타임 =====================
// - 기존 src/ 및 Supabase DB(hb_saves / 랭킹 / 광장 / 경매장 / 던전) 100% 공유
// - 4방향 애니메이션(앞/뒤/좌/우 걷기 + 공격 런지 + 발밑 먼지)
// - 보리 4방향 달리기/뒷모습 꼬리 흔들기/점프 먼지 구름
// - 인게임 캐릭터와 100% 통일된 16비트 픽셀 초상화 (로비·HUD·대화창)
// - image.png 기반 햇살 공원 타일·분수·게이트·튤립·가로등·미니맵·황금 베기 이펙트

const V2_BASE = (typeof location !== 'undefined' && location.protocol === 'file:')
  ? '../../public/v2-art/'
  : '/v2-art/';

const V2_IMGS = {};
const V2_WHITE = {};

function v2Url(rel) { return V2_BASE + rel; }
function v2Img(rel) {
  let im = V2_IMGS[rel];
  if (!im) {
    im = new Image();
    im.decoding = 'async';
    im.src = v2Url(rel);
    V2_IMGS[rel] = im;
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

// 프리로드 (부팅 즉시 로딩 → 첫 프레임부터 깜빡임 없음)
const V2_PRELOAD = [
  'portraits/hee.png', 'portraits/bori.png', 'portraits/bori_shy.png', 'portraits/hus.png',
  'heesu/down_0.png', 'heesu/down_1.png', 'heesu/down_2.png',
  'heesu/up_0.png', 'heesu/up_1.png', 'heesu/up_2.png',
  'heesu/right_0.png', 'heesu/right_1.png', 'heesu/right_2.png',
  'heesu/atk_0.png', 'heesu/win_0.png',
  'bori/run_0.png', 'bori/run_1.png', 'bori/run_2.png',
  'bori/down_0.png', 'bori/down_1.png', 'bori/down_2.png',
  'bori/up_0.png', 'bori/up_1.png', 'bori/up_2.png', 'bori/bark_0.png',
  'mons/slime_0.png', 'mons/slime_1.png',
  'mons/balloon_0.png', 'mons/balloon_1.png',
  'mons/balloonb_0.png', 'mons/balloonb_1.png',
  'mons/soldier_0.png', 'mons/soldier_1.png',
  'mons/bear_0.png', 'mons/bear_1.png',
  'mons/clown_0.png', 'mons/raccoon_0.png',
  'bosses/mascot.png', 'bosses/parade.png', 'bosses/raincloud.png', 'bosses/kingbream.png', 'bosses/hus.png',
  'props/fountain.png', 'props/gate.png', 'props/tree.png', 'props/lamp.png', 'props/bench.png', 'props/planter.png',
  'ui/sword.png', 'ui/paw.png', 'ui/dash.png', 'ui/churro.png', 'ui/coin.png', 'ui/magic.png', 'ui/hp_pot.png', 'ui/mp_pot.png', 'ui/crit_star.png'
];
for (const p of V2_PRELOAD) v2Img(p);

function v2WhiteOf(rel, im) {
  if (V2_WHITE[rel]) return V2_WHITE[rel];
  const c = mkCanvas(im.naturalWidth, im.naturalHeight);
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  return (V2_WHITE[rel] = c);
}

/** 16비트 PNG를 월드 좌표 (발밑 x, y 기준)로 선명하게 그리기 */
function v2DrawPng(rel, x, y, targetH, o) {
  const im = v2Img(rel);
  if (!im) return false;
  o = o || {};
  const src = o.white ? v2WhiteOf(rel, im) : im;
  const h = targetH, w = targetH * (im.naturalWidth / im.naturalHeight);
  ctx.save();
  if (o.alpha != null && o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  const sx = (o.flip ? -1 : 1) * (o.sx || 1);
  const sy = o.sy || 1;
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, -w / 2, -h, w, h);
  ctx.restore();
  return true;
}

// ---------- 1. 통일된 초상화 (좌상단 HUD · 로비 프로필 · 대화창 100% 일치) ----------
function faceURL(who) {
  if (who === 'hee' || who === 'heePh') {
    if (typeof kidNow === 'function' && kidNow()) return __orig_faceURL(who);
    return v2Url('portraits/hee.png');
  }
  if (who === 'bori' || who === 'bori2') return v2Url('portraits/bori.png');
  if (who === 'boriShy') return v2Url('portraits/bori_shy.png');
  if (who === 'hus') return v2Url('portraits/hus.png');
  return __orig_faceURL(who);
}

// ---------- 2. 희수 4방향 걷기·뒤돌기·공격 애니메이션 ----------
const V2_WALK_SEQ = [1, 0, 2, 0];
let V2_HEE_DUST = 0;

function drawHeeAt(x, y, pose, dir, t, o) {
  o = o || {};
  const isKid = o.kid != null ? o.kid : (typeof kidNow === 'function' && kidNow());
  if (isKid) return __orig_drawHeeAt(x, y, pose, dir, t, o);

  // 걷기/공격/대기 상태에 따른 4방향 프레임 선택
  const d = dir || 'down';
  let rel = 'heesu/down_0.png';
  let flip = false;
  let bob = 0;
  let sx = 1, sy = 1;

  if (pose === 'atk') {
    if (d === 'right' || d === 'left') {
      rel = 'heesu/atk_0.png';
      flip = d === 'left';
      sx = 1.04; sy = 0.96;
    } else if (d === 'up') {
      rel = 'heesu/up_1.png';
      bob = -1.2;
      sx = 1.05; sy = 0.95;
    } else {
      rel = 'heesu/down_1.png';
      bob = -1.0;
      sx = 1.05; sy = 0.95;
    }
  } else if (pose === 'walk') {
    const fi = Math.floor((t || 0) * 8.5) % 4;
    const f = V2_WALK_SEQ[fi];
    bob = (fi % 2) ? -1.4 : 0;
    if (d === 'up') rel = `heesu/up_${f}.png`;
    else if (d === 'right') rel = `heesu/right_${f}.png`;
    else if (d === 'left') { rel = `heesu/right_${f}.png`; flip = true; }
    else rel = `heesu/down_${f}.png`;
    // 발밑 귀여운 흙먼지 파티클
    if (G.state === 'play' && G.P && Math.abs(x - G.P.x) < 2 && G.time > V2_HEE_DUST) {
      V2_HEE_DUST = G.time + 0.22;
      G.parts.push({ x: x + (flip ? 4 : -4), y: y - 1, vx: (flip ? 14 : -14), vy: -8, life: 0.28, max: 0.28, col: '#efe3cc', sz: 2, grav: -10 });
    }
  } else if (pose === 'phone' && G.state !== 'play') {
    // 로비/컷신 대기 시 숨쉬기 + 가벼운 미소 모션
    rel = Math.floor((t || 0) * 1.1) % 5 === 0 ? 'heesu/win_0.png' : 'heesu/down_0.png';
    sy = 1 + Math.sin((t || 0) * 3.2) * 0.02;
  } else {
    // idle (플레이 중 정지 시 마지막 바라보던 방향 그대로 유지 — 뒷모습/옆모습 자연스럽게!)
    if (d === 'up') rel = 'heesu/up_0.png';
    else if (d === 'right') rel = 'heesu/right_0.png';
    else if (d === 'left') { rel = 'heesu/right_0.png'; flip = true; }
    else rel = 'heesu/down_0.png';
    sy = 1 + Math.sin((G.time || 0) * 3.5) * 0.022;
  }

  const h = pose === 'atk' && (d === 'right' || d === 'left') ? 32 : 30;
  if (!v2DrawPng(rel, x, y + bob, h, { flip, white: o.white, alpha: o.alpha, sx, sy })) {
    return __orig_drawHeeAt(x, y, pose, dir, t, o);
  }
}

// ---------- 3. 보리 4방향 달리기·뒷모습 꼬리 흔들기·먼지 구름 애니메이션 ----------
let V2_BORI_PREV = { x: 0, y: 0, dir: 'right', dustT: 0 };

function drawBoriAt(x, y, pose, face, t, o) {
  o = o || {};
  const j = o.jump || 0;
  let dir = face < 0 ? 'left' : 'right';

  // 실제 이동 벡터로 위/아래/좌/우 방향 추적 (뒷모습·앞모습 자연 전환!)
  if (pose === 'run' && G.bori && Math.abs(x - G.bori.x) < 2) {
    const dx = x - V2_BORI_PREV.x, dy = y - V2_BORI_PREV.y;
    if (Math.hypot(dx, dy) > 0.25) {
      if (Math.abs(dy) > Math.abs(dx) * 1.15) dir = dy < 0 ? 'up' : 'down';
      else dir = dx < 0 ? 'left' : 'right';
      V2_BORI_PREV.dir = dir;
    } else {
      dir = V2_BORI_PREV.dir;
    }
    V2_BORI_PREV.x = x; V2_BORI_PREV.y = y;

    // 달릴 때 image.png 처럼 발뒤에 귀여운 뽀얗게 피어오르는 먼지 구름!
    if (G.state === 'play' && G.time > V2_BORI_PREV.dustT) {
      V2_BORI_PREV.dustT = G.time + 0.16;
      const ox = dir === 'left' ? 7 : dir === 'right' ? -7 : 0;
      const oy = dir === 'up' ? 3 : dir === 'down' ? -3 : 0;
      G.parts.push({ x: x + ox, y: y - 1 + oy, vx: ox * 1.8, vy: -10, life: 0.34, max: 0.34, col: '#f7efe0', sz: 3, grav: -6 });
      G.parts.push({ x: x + ox * 0.6, y: y - 2 + oy, vx: ox * 1.2, vy: -6, life: 0.26, max: 0.26, col: '#dfd0b8', sz: 2, grav: -4 });
    }
  }

  let rel = 'bori/down_0.png';
  let flip = false;
  let bob = 0;

  if (j > 1) {
    rel = 'bori/bark_0.png';
    flip = face < 0;
  } else if (pose === 'run') {
    const f = Math.floor((t || 0) * 11) % 3;
    bob = f === 1 ? -2.2 : 0;
    if (dir === 'up') rel = `bori/up_${f}.png`;
    else if (dir === 'down') rel = f === 1 ? 'bori/down_2.png' : 'bori/down_1.png';
    else { rel = `bori/run_${f}.png`; flip = dir === 'left'; }
  } else {
    // 대기/앉기: 숨쉬기 + 혀 내밀기(pant)
    rel = (o.pant && Math.floor((t || 0) * 3.5) % 2) ? 'bori/down_1.png' : 'bori/down_0.png';
  }

  if (!v2DrawPng(rel, x, y - j + bob, 21, { flip, alpha: o.alpha })) {
    return __orig_drawBoriAt(x, y, pose, face, t, o);
  }
}

// ---------- 4. 16비트 애니메이션 몬스터 & 보스 ----------
const V2_MON_ANIM = {
  slime:   { frames: ['mons/slime_0.png', 'mons/slime_1.png'], h: 21, fps: 4.2, float: 2.2 },
  balloon: { framesA: ['mons/balloon_0.png', 'mons/balloon_1.png'], framesB: ['mons/balloonb_0.png', 'mons/balloonb_1.png'], h: 26, fps: 3.4, float: 3.2 },
  soldier: { frames: ['mons/soldier_0.png', 'mons/soldier_1.png'], h: 28, fps: 6.5, float: 0 },
  bear:    { frames: ['mons/bear_0.png', 'mons/bear_1.png'], h: 27, fps: 5.5, float: 0 },
  clown:   { frames: ['mons/clown_0.png'], h: 27, fps: 4.5, float: 1.5 },
  raccoon: { frames: ['mons/raccoon_0.png'], h: 25, fps: 6, float: 1.2 },
  mascot:  { frames: ['bosses/mascot.png'], h: 52, fps: 3, float: 0, boss: 1 },
  parade:  { frames: ['bosses/parade.png'], h: 54, fps: 3, float: 0, boss: 1 },
  raincloud: { frames: ['bosses/raincloud.png'], h: 48, fps: 3, float: 3, boss: 1 },
  kingbream: { frames: ['bosses/kingbream.png'], h: 52, fps: 3, float: 2, boss: 1 }
};

function drawEnemy(e) {
  if (e.rival) return __orig_drawEnemy(e);
  const spec = V2_MON_ANIM[e.m && e.m.spr];
  if (!spec) return __orig_drawEnemy(e);

  const hy = Math.round(e.hopY || 0);
  const fl = spec.float ? Math.sin(G.time * spec.fps + (e.x * 0.13)) * spec.float : 0;
  shadow(e.x, e.y, Math.max(10, (spec.boss ? 26 : 12)));

  let frames = spec.frames;
  if (spec.framesA) {
    if (e._v2v == null) e._v2v = Math.random() < 0.5 ? 0 : 1;
    frames = e._v2v ? spec.framesB : spec.framesA;
  }
  const fi = Math.floor((G.time + (e.t || 0)) * spec.fps) % frames.length;
  const rel = frames[fi];

  let alpha = e.dead ? Math.max(0, e.deadT / 0.25) : (e.ghost != null ? e.ghost : 1);
  let yOff = -hy - fl;
  let white = e.flash > 0 || e.dead;
  if (e.spawnT > 0 && !e.boss) { alpha *= (1 - e.spawnT / 0.45); white = true; }
  if (e.spawnT > 0 && e.boss) { const p = 1 - e.spawnT / 1.3; alpha *= p; yOff -= (1 - p) * 40; white = Math.floor(G.time * 12) % 2 === 0; }
  if (e.dead) yOff += (1 - e.deadT / 0.25) * 4;

  const h = spec.boss ? spec.h : spec.h * (e.elite ? 1.2 : 1);
  const sy = frames.length === 1 ? (1 + Math.sin(G.time * 6 + e.x) * 0.04) : 1;
  if (e.elite && !e.dead) {
    ctx.globalAlpha = 0.45 + 0.25 * Math.sin(G.time * 6);
    pEll(ctx, Math.round(e.x), Math.round(e.y), Math.round(h * 0.35), 4, '#ffd84a');
    ctx.globalAlpha = 1;
  }
  if (!v2DrawPng(rel, e.x, e.y + yOff, h, { flip: e.face < 0, white, alpha, sy })) {
    return __orig_drawEnemy(e);
  }
  // HP 바 / 상태이상 표시는 깔끔하게 유지
  if (!e.boss && !e.dead && e.hp < e.maxHp) {
    const w = 16, bx = Math.round(e.x - w / 2), by = Math.round(e.y + yOff - h - 4);
    fr(bx - 1, by - 1, w + 2, 4, '#3b2518');
    fr(bx, by, w, 2, '#5a2030');
    fr(bx, by, Math.max(1, Math.round(w * e.hp / e.maxHp)), 2, '#ef4a58');
  }
  if (e.bug > 0 && !e.dead) {
    const by = Math.round(e.y + yOff - h - 9);
    for (let i = 0; i < e.bug; i++) { const bx = Math.round(e.x - 6 + i * 3); fr(bx - 1, by - 1, 3, 3, '#3b2518'); fr(bx, by, 1, 1, '#6fe0a0'); }
  }
  if (e.stun > 0 && !e.dead) {
    for (let i = 0; i < 3; i++) { const a = G.time * 6 + i * 2.1; fr(e.x + Math.cos(a) * 7, e.y + yOff - h - 2 + Math.sin(a) * 2, 2, 2, '#ffd84a'); }
  }
}

// ---------- 5. 반짝이는 16비트 황금 코인 드롭 + 황금 베기 궤적 + CRIT 별 ----------
function drawDrop(d) {
  if (d.kind === 'gold') {
    const bob = d.z > 0 ? d.z : Math.sin(d.t * 4.5 + d.x) * 1.4 + 1.4;
    shadow(d.x, d.y, 7);
    const sx = 0.72 + Math.abs(Math.cos(G.time * 5 + d.x)) * 0.28;
    if (v2DrawPng('ui/coin.png', d.x, d.y - bob, 10, { sx })) return;
  }
  return __orig_drawDrop(d);
}

function drawFx(f) {
  if (f.k === 'swing' && f.style !== 'punch') {
    const p = f.t / f.dur, O = f.ent || G.P;
    const e = 1 - Math.pow(1 - p, 2);
    const aStart = f.side ? f.a - f.arc * 0.58 : f.a + f.arc * 0.58;
    const aCur = f.side ? aStart + f.arc * 1.12 * e : aStart - f.arc * 1.12 * e;
    const r = Math.max(14, (f.reach || 20) * 0.92);
    const ox = O.x, oy = O.y - 11;
    // image.png 스타일 다층 황금빛 베기 호 + 흰색 코어 + 픽셀 별 스파클!
    ctx.save();
    ctx.lineCap = 'round';
    const ccw = !f.side;
    const a0 = f.side ? Math.max(aStart, aCur - 1.35) : Math.min(aStart, aCur + 1.35);
    ctx.globalAlpha = (1 - p) * 0.45;
    ctx.strokeStyle = '#ff9d1a'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(ox, oy, r, a0, aCur, ccw); ctx.stroke();
    ctx.globalAlpha = (1 - p) * 0.92;
    ctx.strokeStyle = '#ffe052'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ox, oy, r, a0, aCur, ccw); ctx.stroke();
    ctx.globalAlpha = (1 - p);
    ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(ox, oy, r + 0.5, a0, aCur, ccw); ctx.stroke();
    // 4각 픽셀 별 반짝이
    for (let i = 0; i < 4; i++) {
      const spA = a0 + (aCur - a0) * (i / 3);
      const sx = ox + Math.cos(spA) * (r + (i % 2 ? 4 : -3));
      const sy = oy + Math.sin(spA) * (r + (i % 2 ? 4 : -3));
      fr(sx - 2, sy, 5, 1, '#fffbe0');
      fr(sx, sy - 2, 1, 5, '#ffd84a');
    }
    ctx.restore();
    return;
  }
  if (f.k === 'hus') {
    const p = f.t / f.dur;
    const a = p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1;
    const hx = f.x - (1 - Math.min(1, p * 4)) * 30;
    if (v2DrawPng('bosses/hus.png', hx, f.y, 32, { alpha: a })) return;
  }
  return __orig_drawFx(f);
}

// ---------- 6. 스크린 오버레이: image.png "+12 CRIT" 황금 별 + 실시간 픽셀 미니맵 ----------
function renderScreen() {
  __orig_renderScreen();
  const U = S;
  // 치명타 시 황금 별 & CRIT 라벨 추가 연출 (image.png "+12 CRIT")
  const star = v2Img('ui/crit_star.png');
  for (const t of G.texts) {
    if (t.kind !== 'crit') continue;
    const p = t.t / t.dur;
    const [x, y0] = W2S(t.x, t.y);
    const y = y0 - p * 14 * U * 1.2;
    ctx.save();
    ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
    if (star) {
      const sz = Math.round(7.5 * U);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(star, Math.round(x - sz / 2), Math.round(y - U * 11 - sz / 2), sz, sz);
    }
    txt('CRIT', x, y + U * 6.2, U * 4.2, '#ffe875', '#3b2518');
    ctx.restore();
  }
  v2DrawMinimap();
}

// ---------- 7. 햇살 공원 타일·분수·아치 게이트·튤립 화단·관람차 월드 리뉴얼 ----------
const V2_PARK_THEMES = { plaza: 1, garden: 1, parade: 1, castle: 1 };

function v2PaintParkGround(W) {
  const gc = W.ground, g = gc.getContext('2d');
  const WW = W.W, WH = W.H, cx = WW / 2, cy = Math.round(WH * 0.44);
  // 1) 화사한 햇살 잔디 바닥 (image.png 톤)
  g.fillStyle = '#79b856';
  g.fillRect(0, 0, WW, WH);
  for (let y = 0; y < WH; y += 8) {
    for (let x = 0; x < WW; x += 8) {
      const n = ((x * 37 + y * 91) ^ (x * 13)) & 31;
      if (n < 7) { g.fillStyle = '#6aa849'; g.fillRect(x, y, 4, 3); }
      else if (n === 10) { g.fillStyle = '#8ecf66'; g.fillRect(x + 2, y + 1, 3, 2); }
      else if (n === 15) { // 작은 하얀 데이지 꽃
        g.fillStyle = '#ffffff'; g.fillRect(x + 2, y + 2, 2, 2);
        g.fillStyle = '#ffd84a'; g.fillRect(x + 3, y + 3, 1, 1);
      }
    }
  }

  // 2) 십자형 따뜻한 베이지 사암 코블스톤 산책로 + 중앙 분수 원형 광장
  const drawStoneRect = (rx, ry, rw, rh) => {
    g.fillStyle = '#d9c5a2'; g.fillRect(rx, ry, rw, rh);
    for (let y = ry; y < ry + rh; y += 8) {
      g.fillStyle = '#bba47e'; g.fillRect(rx, y, rw, 1);
      const off = ((y >> 3) & 1) * 7;
      for (let x = rx + off; x < rx + rw; x += 14) {
        g.fillStyle = '#bba47e'; g.fillRect(x, y, 1, 8);
        const h = ((x * 17 + y * 29) & 7);
        if (h === 0) { g.fillStyle = '#e5d4b4'; g.fillRect(x + 1, y + 1, 12, 6); }
        else if (h === 3) { g.fillStyle = '#cfb893'; g.fillRect(x + 1, y + 1, 12, 6); }
      }
    }
    // 돌 연석 테두리
    g.fillStyle = '#5e4736';
    g.fillRect(rx, ry, rw, 2); g.fillRect(rx, ry + rh - 2, rw, 2);
    g.fillRect(rx, ry, 2, rh); g.fillRect(rx + rw - 2, ry, 2, rh);
  };
  drawStoneRect(cx - 56, 36, 112, WH - 54);
  drawStoneRect(22, cy - 38, WW - 44, 76);

  // 중앙 원형 광장 + 동심원 석재 링
  g.save();
  g.beginPath(); g.arc(cx, cy, 86, 0, Math.PI * 2); g.fillStyle = '#decba8'; g.fill();
  g.lineWidth = 2; g.strokeStyle = '#6b5340'; g.stroke();
  for (const r of [68, 52, 36]) {
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
    g.lineWidth = 1.5; g.strokeStyle = '#bda680'; g.stroke();
  }
  g.restore();

  // 3) 산책로 가장자리 화사한 튤립 화단 (분홍·노랑·빨강·코랄 — image.png 재현!)
  const tulipCols = ['#ff6b98', '#ffd84a', '#ff5a52', '#ffa64d', '#ff8dc7'];
  const drawTulipBed = (bx, by, bw, bh) => {
    g.fillStyle = '#5a402e'; g.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    g.fillStyle = '#4f8a3e'; g.fillRect(bx, by, bw, bh);
    for (let y = by + 2; y < by + bh - 3; y += 6) {
      for (let x = bx + 2; x < bx + bw - 3; x += 6) {
        const col = tulipCols[((x * 7 + y * 13) >>> 2) % tulipCols.length];
        g.fillStyle = '#2d682a'; g.fillRect(x + 1, y + 3, 1, 3);
        g.fillStyle = '#3b2518'; g.fillRect(x - 1, y - 1, 5, 4);
        g.fillStyle = col; g.fillRect(x, y, 3, 3);
        g.fillStyle = '#fff8dc'; g.fillRect(x, y, 1, 1);
      }
    }
  };
  // 가로 도로 위/아래 튤립 화단
  drawTulipBed(26, cy - 52, cx - 108, 12);
  drawTulipBed(cx + 82, cy - 52, WW - cx - 108, 12);
  drawTulipBed(26, cy + 40, cx - 108, 12);
  drawTulipBed(cx + 82, cy + 40, WW - cx - 108, 12);
  // 세로 도로 좌/우 튤립 화단
  drawTulipBed(cx - 72, cy + 78, 14, 140);
  drawTulipBed(cx + 58, cy + 78, 14, 140);

  // 4) 상단 울타리 + 철제 펜스 + 생울타리 테두리
  g.fillStyle = '#3b2518'; g.fillRect(14, 42, cx - 56, 3); g.fillRect(cx + 42, 42, WW - cx - 56, 3);
  for (let x = 18; x < WW - 18; x += 8) {
    if (Math.abs(x - cx) < 42) continue;
    g.fillStyle = '#4a4e5a'; g.fillRect(x, 34, 2, 11);
  }
  const hedgeAt = (x, y) => { pCirc(g, x, y, 9, '#2e6b30'); pCirc(g, x, y - 1, 7, '#4fa346'); pCirc(g, x - 2, y - 3, 3, '#7fd668'); };
  for (let x = 0; x <= WW; x += 11) { if (Math.abs(x - cx) > 40) hedgeAt(x, 12); hedgeAt(x, WH - 3); }
  for (let y = 0; y <= WH; y += 11) { hedgeAt(5, y); hedgeAt(WW - 5, y); }
}

function v2PropCanvas(rel, targetH) {
  const im = v2Img(rel);
  if (!im) return null;
  const h = Math.round(targetH), w = Math.max(1, Math.round(targetH * im.naturalWidth / im.naturalHeight));
  const c = mkCanvas(w, h), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(im, 0, 0, w, h);
  return c;
}

function buildWorld(zi) {
  const W = __orig_buildWorld(zi);
  if (!V2_PARK_THEMES[W.theme]) return W;

  v2PaintParkGround(W);
  const cx = W.W / 2, cy = Math.round(W.H * 0.44);

  const applyV2Props = () => {
    if (G.world && G.world !== W && W._v2Applied) return;
    const gateC = v2PropCanvas('props/gate.png', 56);
    if (gateC) { W.gateClosed = gateC; W.gateOpen = gateC; }
    const fImg = v2PropCanvas('props/fountain.png', 48);
    const tImg = v2PropCanvas('props/tree.png', 54);
    const lImg = v2PropCanvas('props/lamp.png', 46);
    const bImg = v2PropCanvas('props/bench.png', 24);
    const pImg = v2PropCanvas('props/planter.png', 22);
    if (!fImg || !tImg || !lImg || !bImg || !pImg) return false;
    W._v2Applied = true;
    W.decor = []; W.solids = [];
    const put = (img, x, y, r, extra) => {
      const d = Object.assign({ img, x: Math.round(x), y: Math.round(y), r: r || 0 }, extra || {});
      W.decor.push(d);
      if (r) W.solids.push({ x: d.x, y: d.y - 4, r });
    };
    W.fountain = { x: cx, y: cy - 10 };
    put(fImg, cx, cy + 12, 22);
    put(pImg, cx - 54, 72, 8);
    put(pImg, cx + 54, 72, 8);
    put(lImg, cx - 78, 86, 5, { glow: '#ffe9a8' });
    put(lImg, cx + 78, 86, 5, { glow: '#ffe9a8' });
    put(lImg, cx - 70, cy - 36, 5, { glow: '#ffe9a8' });
    put(lImg, cx + 70, cy - 36, 5, { glow: '#ffe9a8' });
    put(lImg, cx - 70, cy + 68, 5, { glow: '#ffe9a8' });
    put(lImg, cx + 70, cy + 68, 5, { glow: '#ffe9a8' });
    put(bImg, cx - 138, cy - 58, 12);
    put(bImg, cx + 138, cy - 58, 12);
    put(bImg, cx - 138, cy + 64, 12);
    put(bImg, cx + 138, cy + 64, 12);
    for (const [tx, ty] of [
      [54, 118], [132, 92], [W.W - 54, 118], [W.W - 132, 92],
      [48, cy - 72], [W.W - 48, cy - 72],
      [56, cy + 126], [128, cy + 168], [W.W - 56, cy + 126], [W.W - 128, cy + 168],
      [62, W.H - 72], [W.W - 62, W.H - 72]
    ]) put(tImg, tx, ty, 13);
    return true;
  };
  if (!applyV2Props()) {
    for (const rel of ['props/gate.png', 'props/fountain.png', 'props/tree.png', 'props/lamp.png', 'props/bench.png', 'props/planter.png']) {
      v2Img(rel);
      const im = V2_IMGS[rel];
      if (im && !im.complete) im.addEventListener('load', applyV2Props, { once: true });
    }
  }
  return W;
}

// ---------- 8. 로비 타이틀 화면 (image.png 감성 햇살 공원 + 움직이는 희수 & 보리) ----------
function drawPark(SW, SH, mid, gy, dark, withGate, T) {
  if (dark > 0.35) return __orig_drawPark(SW, SH, mid, gy, dark, withGate, T);
  // 화사한 낮 하늘 + 뭉게구름
  skyBands(SW, gy, '#8fd3ff', '#e4f6ff');
  for (let i = 0; i < 4; i++) cloud(((i * 88 + T * 3.5) % (SW + 60)) - 30, 14 + (i % 2) * 14, '#ffffff');
  // 멀리 보이는 관람차 + 빨간 줄무늬 회전목마 천막 (image.png 상단 배경!)
  const fx = mid - 46, fy = gy - 26;
  ctx.save();
  ctx.strokeStyle = '#9aa8b8'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(fx, fy, 24, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + T * 0.2;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * 24, fy + Math.sin(a) * 24); ctx.stroke();
    fr(fx + Math.cos(a) * 24 - 2, fy + Math.sin(a) * 24 - 1, 4, 3, ['#ff8ab4', '#ffd84a', '#7ec8ff', '#8be07b'][i % 4]);
  }
  ctx.restore();
  // 회전목마 천막
  const tx = mid + 54, ty = gy - 22;
  for (let i = 0; i < 16; i++) {
    const hw = Math.round(i * 1.1);
    fr(tx - hw, ty - 14 + i, hw * 2, 1, (i % 4 < 2) ? '#e86878' : '#fff8e8');
  }
  fr(tx - 15, ty + 2, 30, 18, '#f5e4c4');

  // 잔디 & 생울타리
  fr(0, gy - 6, SW, SH - gy + 6, '#79b856');
  for (let x = -4; x < SW + 8; x += 8) { pCirc(ctx, x, gy - 4, 6, '#3e8538'); pCirc(ctx, x - 1, gy - 6, 4, '#6ec458'); }
  // 코블스톤 광장 바닥
  fr(0, gy + 4, SW, SH - gy - 4, '#decba8');
  for (let y = gy + 4; y < SH; y += 8) {
    fr(0, y, SW, 1, '#bfa882');
    for (let x = ((y >> 3) & 1) * 7; x < SW; x += 14) fr(x, y, 1, 8, '#bfa882');
  }
  // 튤립 라인
  const tc = ['#ff6b98', '#ffd84a', '#ff5a52', '#ffa64d'];
  for (let x = 6; x < SW - 6; x += 7) {
    if (Math.abs(x - mid) < 42) continue;
    fr(x, gy + 1, 3, 3, tc[(x / 7 | 0) % tc.length]);
  }
  // 아치 게이트 + 분수 + 나무 + 깃발 가로등
  v2DrawPng('props/gate.png', mid, gy + 6, 44);
  v2DrawPng('props/tree.png', mid - 72, gy + 10, 48);
  v2DrawPng('props/tree.png', mid + 72, gy + 10, 48);
  v2DrawPng('props/lamp.png', mid - 46, gy + 14, 36);
  v2DrawPng('props/lamp.png', mid + 46, gy + 14, 36);
  v2DrawPng('props/bench.png', mid - 66, gy + 28, 18);
  v2DrawPng('props/bench.png', mid + 66, gy + 28, 18);
  // 떠다니는 파스텔 풍선 & 솜사탕 슬라임
  v2DrawPng('mons/balloon_0.png', mid - 58, gy - 14 + Math.sin(T * 2.2) * 3, 18);
  v2DrawPng('mons/balloonb_1.png', mid + 56, gy - 18 + Math.sin(T * 2.5 + 1) * 3, 18);
}

function renderTitle() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  const CS = cutScale(), SW = cv.width / CS, SH = cv.height / CS; ctx.setTransform(CS, 0, 0, CS, 0, 0);
  const mid = Math.round(SW / 2), gy = Math.round(SH * 0.56), T = G.time;
  drawPark(SW, SH, mid, gy, 0, false, T);
  const k = 1.45;
  ctx.setTransform(CS * k, 0, 0, CS * k, CS * mid * (1 - k), CS * (gy + 16) * (1 - k));
  // 살짝 제자리 산책 / 인사 모션으로 살아 움직이는 희수 & 깡총 뛰는 보리!
  const stepPhase = Math.floor(T * 0.8) % 3;
  const heePose = stepPhase === 1 ? 'walk' : 'phone';
  const heeDir = stepPhase === 1 ? (Math.floor(T * 0.4) % 2 ? 'right' : 'down') : 'down';
  shadow(mid - 11, gy + 16, 14);
  drawHeeAt(mid - 11, gy + 16, heePose, heeDir, T, {});
  const bJump = Math.max(0, Math.sin(T * 5.2)) * 2.5;
  shadow(mid + 12, gy + 17, 11);
  drawBoriAt(mid + 12, gy + 17, Math.sin(T * 1.4) > 0.3 ? 'run' : 'sit', 1, T, { pant: true, jump: bJump });
  for (let i = 0; i < 3; i++) {
    const p = ((T * 0.45 + i / 3) % 1);
    ctx.globalAlpha = 1 - p;
    drawSpr(ispr('heart'), mid - 1 + Math.sin(p * 6 + i) * 6, gy - 14 - p * 18);
  }
  ctx.globalAlpha = 1;
}

// ---------- 9. HUD & 로비 UI 패치 (좌상단 초상화 통일 · 미니슬롯 · 픽셀 미니맵 · 원형 아이콘) ----------
function v2EnsureDom() {
  // 좌상단 목재 패널 하단 미니 슬롯 (장착 무기 + 코인)
  const bars = $('#hudL .bars');
  if (bars && !$('#v2SubSlots')) {
    const sub = document.createElement('div');
    sub.id = 'v2SubSlots';
    sub.innerHTML = `<span class="v2ms"><img id="v2WpnMini" src="${v2Url('ui/churro.png')}" alt=""></span><span class="v2gmini"><img src="${v2Url('ui/coin.png')}" alt=""><b id="v2GoldMini">0</b></span>`;
    bars.appendChild(sub);
  }
  // 좌측 하단 픽셀 미니맵
  if (!$('#v2MinimapWrap')) {
    const wrap = document.createElement('div');
    wrap.id = 'v2MinimapWrap';
    wrap.hidden = true;
    wrap.innerHTML = '<canvas id="v2Minimap" width="96" height="70"></canvas>';
    document.body.appendChild(wrap);
  }
  // 로비 우측/좌측 하단에 기존 V1으로 돌아가기 작은 버튼
  if (!$('#v2SwitchV1')) {
    const a = document.createElement('a');
    a.id = 'v2SwitchV1';
    a.href = '../';
    a.textContent = '← V1 기존 버전';
    document.body.appendChild(a);
  }
}

function v2DrawMinimap() {
  const wrap = $('#v2MinimapWrap'), mc = $('#v2Minimap');
  if (!wrap || !mc || wrap.hidden || !G.world || !G.P) return;
  const W = G.world, g = mc.getContext('2d'), mw = mc.width, mh = mc.height;
  const sx = mw / W.W, sy = mh / W.H;
  g.imageSmoothingEnabled = false;
  // 배경 잔디
  g.fillStyle = V2_PARK_THEMES[W.theme] ? '#76b355' : '#4a684a';
  g.fillRect(0, 0, mw, mh);
  // 십자 길 + 중앙 광장
  g.fillStyle = '#decba8';
  g.fillRect(Math.round((W.W / 2 - 56) * sx), 3, Math.round(112 * sx), mh - 6);
  g.fillRect(3, Math.round((W.H * 0.44 - 38) * sy), mw - 6, Math.round(76 * sy));
  // 분수
  if (W.fountain) {
    g.fillStyle = '#6ec8ff';
    g.fillRect(Math.round(W.fountain.x * sx) - 3, Math.round(W.fountain.y * sy) - 3, 6, 6);
  }
  // 출구 게이트
  if (W.gate) {
    g.fillStyle = G.exitOpen ? '#ffd84a' : '#d68ba8';
    g.fillRect(Math.round(W.gate.x * sx) - 4, Math.max(1, Math.round(W.gate.y * sy) - 2), 8, 4);
  }
  // 몬스터 점
  for (const e of G.enemies) {
    if (e.dead) continue;
    g.fillStyle = e.boss ? '#ff3355' : '#ff8cb8';
    const sz = e.boss ? 5 : 2;
    g.fillRect(Math.round(e.x * sx - sz / 2), Math.round(e.y * sy - sz / 2), sz, sz);
  }
  // 보리 점 (카라멜색)
  if (G.bori && !G.bori.hidden) {
    g.fillStyle = '#3b2518'; g.fillRect(Math.round(G.bori.x * sx) - 2, Math.round(G.bori.y * sy) - 2, 4, 4);
    g.fillStyle = '#f2b05e'; g.fillRect(Math.round(G.bori.x * sx) - 1, Math.round(G.bori.y * sy) - 1, 2, 2);
  }
  // 희수 점 (오렌지 + 갈색 테두리 — image.png 미니맵 동일!)
  const px = Math.round(G.P.x * sx), py = Math.round(G.P.y * sy);
  g.fillStyle = '#3b2518'; g.fillRect(px - 3, py - 3, 6, 6);
  g.fillStyle = '#ff9933'; g.fillRect(px - 2, py - 2, 4, 4);
  g.fillStyle = '#fff2b0'; g.fillRect(px - 1, py - 1, 1, 1);
}

function showHUD(on) {
  v2EnsureDom();
  __orig_showHUD(on);
  const mw = $('#v2MinimapWrap'); if (mw) mw.hidden = !on;
  const sw = $('#v2SwitchV1'); if (sw) sw.hidden = !!on;
}

function setHudImages() {
  v2EnsureDom();
  __orig_setHudImages();
  // 좌상단 초상화: 인게임 희수·보리와 100% 동일한 픽셀 초상화!
  if ($('#pfImg')) $('#pfImg').src = faceURL('hee');
  if ($('#boriImg')) $('#boriImg').src = faceURL('bori');
  // 우측 하단 원형 메달리온 아이콘을 image.png 16비트 아이콘으로 교체
  if ($('#atkImg')) $('#atkImg').src = v2Url('ui/sword.png');
  const s1 = $('#bS1 img'); if (s1) s1.src = v2Url('ui/dash.png');
  const s2 = $('#bS2 img'); if (s2) s2.src = v2Url('ui/paw.png');
  const s3 = $('#bS3 img'); if (s3) s3.src = v2Url('ui/churro.png');
  const ult = $('#bULT img'); if (ult) ult.src = v2Url('ui/magic.png');
  // 미니 슬롯 무기 아이콘
  const wm = $('#v2WpnMini');
  if (wm && G.pd) {
    const w = G.pd.eq && G.pd.eq.weapon;
    wm.src = (!w || w === 'fist' || w === 'churros') ? v2Url('ui/churro.png') : itemURL(w);
  }
}

function updateHUD() {
  __orig_updateHUD();
  const gm = $('#v2GoldMini');
  if (gm && G.pd) gm.textContent = hudGold(G.pd.gold);
  // HP/MP 물약 아이콘도 image.png 스타일 포션으로 유지
  const hpi = $('#bHP img'); if (hpi && !hpi.src.includes('hp_pot.png')) hpi.src = v2Url('ui/hp_pot.png');
  const mpi = $('#bMP img'); if (mpi && !mpi.src.includes('mp_pot.png')) mpi.src = v2Url('ui/mp_pot.png');
}

function showTitle() {
  v2EnsureDom();
  __orig_showTitle();
  const sw = $('#v2SwitchV1'); if (sw) sw.hidden = false;
  // 로비 좌상단 프로필 초상화도 인게임 캐릭터와 100% 통일!
  const pImg = $('.tprof img');
  if (pImg) pImg.src = faceURL('hee');
  // 로비 타이틀에 세련된 V2 배지 표시
  const h1 = $('.ttl h1');
  if (h1 && !$('#v2Badge')) {
    const b = document.createElement('span');
    b.id = 'v2Badge';
    b.textContent = 'V2';
    h1.appendChild(b);
  }
}
