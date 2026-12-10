// ===================== 희수와 보리의 대모험 V2 런타임 =====================
// - 기존 src/ 및 Supabase DB(hb_saves / 랭킹 / 광장 / 경매장 / 던전) 100% 공유
// - 기본 희수 + 5대 전직(새신부·응원단장·낚시왕·커리어우먼·개발자) 4방향 애니메이션 + 통일 초상화
// - 보리(아담한 포메라니안 비율) 4방향 달리기/뒷모습 꼬리 흔들기/점프 먼지 구름
// - 메뉴(내 희수·전직·보리·랭킹·PvP·광장·동료·월드보스·공유카드) 전체 옛날 도트 완전 교체
// - image.png 기반 햇살 공원 타일·분수·게이트·튤립·가로등·미니맵·황금 베기 이펙트

const V2_BASE = (typeof location !== 'undefined' && location.protocol === 'file:')
  ? '../../public/v2-art/'
  : '/v2-art/';

const V2_IMGS = {};
const V2_WHITE = {};
const V2_JOBS = ['bride', 'cheer', 'fish', 'career', 'dev'];
const V2_HEE_FRAMES = ['down_0', 'down_1', 'down_2', 'up_0', 'up_1', 'up_2', 'right_0', 'right_1', 'right_2', 'atk_0', 'win_0'];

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

// 프리로드 (부팅 즉시 로딩 → 깜빡임 없음)
const V2_PRELOAD = [
  'portraits/hee.png', 'portraits/bori.png', 'portraits/bori_shy.png', 'portraits/hus.png',
  ...V2_HEE_FRAMES.map(f => `heesu/${f}.png`),
  ...V2_JOBS.flatMap(j => [`jobs/${j}/portrait.png`, ...V2_HEE_FRAMES.map(f => `jobs/${j}/${f}.png`)]),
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

/** 현재 활성 직업 ID (있으면 5대 전직 스프라이트 & 통일 초상화 사용) */
function v2ActiveJob(pd) {
  const src = pd || G.pd || (typeof TITLE_PD !== 'undefined' ? TITLE_PD : null);
  const j = src && typeof jobOf === 'function' ? jobOf(src) : (src && src.job);
  return (j && V2_JOBS.includes(j)) ? j : '';
}

/** 장비(eq)만으로 직업을 추정 (PvP/동료 초상화용) */
function v2JobFromEq(eq) {
  if (!eq || typeof JOBS === 'undefined') return '';
  const vals = Object.values(eq).map(k => (typeof defOf === 'function' && k) ? defOf(k) : k);
  for (const j of V2_JOBS) {
    const sig = JOBS[j] && JOBS[j].sig;
    if (sig && vals.some(v => sig.includes(v))) return j;
  }
  return '';
}

function v2HeeRel(frame, job) {
  return (job && V2_JOBS.includes(job)) ? `jobs/${job}/${frame}.png` : `heesu/${frame}.png`;
}
function v2HeePortraitRel(job) {
  return (job && V2_JOBS.includes(job)) ? `jobs/${job}/portrait.png` : 'portraits/hee.png';
}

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

// ---------- 1. 통일된 초상화 (전직 포함 · 좌상단 HUD · 로비 · 대화창 · PvP · 동료 100% 일치) ----------
function faceURL(who) {
  if (who === 'hee' || who === 'heePh') {
    if (typeof kidNow === 'function' && kidNow()) return __orig_faceURL(who);
    return v2Url(v2HeePortraitRel(v2ActiveJob()));
  }
  if (who === 'bori' || who === 'bori2') return v2Url('portraits/bori.png');
  if (who === 'boriShy') return v2Url('portraits/bori_shy.png');
  if (who === 'hus') return v2Url('portraits/hus.png');
  return __orig_faceURL(who);
}

function pvpFaceURL(eq, hair) {
  const j = v2JobFromEq(eq);
  return v2Url(v2HeePortraitRel(j));
}

/** 메뉴 > 내 희수 · 랭킹 · 공유 카드용 16비트 전신 미리보기 (옛날 도트 완전 교체!) */
const V2_FIGHTER_CACHE = {};
function fighterURL(snap, scale) {
  snap = snap || {};
  const j = (snap.job && V2_JOBS.includes(snap.job))
    ? snap.job
    : (v2JobFromEq(snap.vis || snap.eq) || v2ActiveJob());
  const withBori = !!snap.bori;
  const hRel = v2HeeRel('down_0', j);
  const bRel = 'bori/down_0.png';
  const hIm = v2Img(hRel), bIm = withBori ? v2Img(bRel) : null;
  // 아직 프리로드 전이면 직접 PNG URL 반환 (옛날 도트 절대 안 나오게!)
  if (!hIm || (withBori && !bIm)) return v2Url(hRel);
  const key = `${j}|${withBori ? 1 : 0}`;
  if (V2_FIGHTER_CACHE[key]) return V2_FIGHTER_CACHE[key];
  const cw = withBori ? 168 : 112, ch = 120;
  const c = mkCanvas(cw, ch), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  // 발밑 부드러운 그림자
  g.fillStyle = 'rgba(59,37,24,0.22)';
  g.beginPath(); g.ellipse(withBori ? 60 : 56, ch - 8, 26, 6, 0, 0, Math.PI * 2); g.fill();
  const hh = 104, hw = Math.round(hh * hIm.naturalWidth / hIm.naturalHeight);
  g.drawImage(hIm, Math.round((withBori ? 60 : 56) - hw / 2), ch - 8 - hh, hw, hh);
  if (withBori && bIm) {
    // 아담한 포메라니안 보리 (희수 키의 ~46% 비율!)
    g.fillStyle = 'rgba(59,37,24,0.22)';
    g.beginPath(); g.ellipse(122, ch - 8, 16, 4.5, 0, 0, Math.PI * 2); g.fill();
    const bh = 48, bw = Math.round(bh * bIm.naturalWidth / bIm.naturalHeight);
    g.drawImage(bIm, Math.round(122 - bw / 2), ch - 8 - bh, bw, bh);
  }
  try {
    return (V2_FIGHTER_CACHE[key] = c.toDataURL());
  } catch (e) {
    return v2Url(hRel);
  }
}

/** 월드보스 · 보스 던전 · 로비 도전 시트 보스 초상화 (16비트 V2 보스 이미지 적용) */
const V2_BOSS_MAP = {
  mascot: 'bosses/mascot.png', boss4: 'bosses/mascot.png', ev_boss: 'bosses/mascot.png',
  parade: 'bosses/parade.png',
  raincloud: 'bosses/raincloud.png',
  kingbream: 'bosses/kingbream.png', sea_boss: 'bosses/kingbream.png'
};
const raidBossURL = boss => {
  const sprKey = (typeof MONS !== 'undefined' && MONS[boss] && MONS[boss].spr) || boss;
  const rel = V2_BOSS_MAP[boss] || V2_BOSS_MAP[sprKey];
  if (rel) return v2Url(rel);
  return __orig_raidBossURL(boss);
};

// ---------- 2. 희수 4방향 걷기·뒤돌기·공격 애니메이션 (5대 전직 전부 적용!) ----------
const V2_WALK_SEQ = [1, 0, 2, 0];
let V2_HEE_DUST = 0;

function drawHeeAt(x, y, pose, dir, t, o) {
  o = o || {};
  const isKid = o.kid != null ? o.kid : (typeof kidNow === 'function' && kidNow());
  if (isKid) return __orig_drawHeeAt(x, y, pose, dir, t, o);

  // 전직 캐릭터 우선 (o.job 지정 시 우선, 아니면 현재 플레이어 직업)
  const job = o.job !== undefined ? o.job : v2ActiveJob();
  const d = dir || 'down';
  let frame = 'down_0';
  let flip = false;
  let bob = 0;
  let sx = 1, sy = 1;

  if (pose === 'atk') {
    if (d === 'right' || d === 'left') {
      frame = 'atk_0';
      flip = d === 'left';
      sx = 1.04; sy = 0.96;
    } else if (d === 'up') {
      frame = 'up_1';
      bob = -1.2; sx = 1.05; sy = 0.95;
    } else {
      frame = 'down_1';
      bob = -1.0; sx = 1.05; sy = 0.95;
    }
  } else if (pose === 'walk') {
    const fi = Math.floor((t || 0) * 8.5) % 4;
    const f = V2_WALK_SEQ[fi];
    bob = (fi % 2) ? -1.4 : 0;
    if (d === 'up') frame = `up_${f}`;
    else if (d === 'right') frame = `right_${f}`;
    else if (d === 'left') { frame = `right_${f}`; flip = true; }
    else frame = `down_${f}`;
    // 발밑 귀여운 흙먼지 파티클
    if (G.state === 'play' && G.P && Math.abs(x - G.P.x) < 2 && G.time > V2_HEE_DUST) {
      V2_HEE_DUST = G.time + 0.22;
      G.parts.push({ x: x + (flip ? 4 : -4), y: y - 1, vx: (flip ? 14 : -14), vy: -8, life: 0.28, max: 0.28, col: '#efe3cc', sz: 2, grav: -10 });
    }
  } else if (pose === 'phone' && G.state !== 'play') {
    frame = Math.floor((t || 0) * 1.1) % 5 === 0 ? 'win_0' : 'down_0';
    sy = 1 + Math.sin((t || 0) * 3.2) * 0.02;
  } else {
    if (d === 'up') frame = 'up_0';
    else if (d === 'right') frame = 'right_0';
    else if (d === 'left') { frame = 'right_0'; flip = true; }
    else frame = 'down_0';
    sy = 1 + Math.sin((G.time || 0) * 3.5) * 0.022;
  }

  const rel = v2HeeRel(frame, job);
  const h = pose === 'atk' && (d === 'right' || d === 'left') ? 32 : 30;
  if (!v2DrawPng(rel, x, y + bob, h, { flip, white: o.white, alpha: o.alpha, sx, sy })) {
    return __orig_drawHeeAt(x, y, pose, dir, t, o);
  }
}

/** PvP 상대 · 동료(Buddy) · 광장 다른 유저도 16비트 4방향 애니메이션 + 전직 스프라이트로! */
function drawRival(e) {
  const snap = e.snap || {};
  const job = (snap.job && V2_JOBS.includes(snap.job)) ? snap.job : v2JobFromEq(snap.vis || snap.eq);
  const d = dirOf(Math.cos(e.ang || 0), Math.sin(e.ang || 0));
  const pose = (e.mv > 8 && !e.cast) ? 'walk' : (e.atkAnim > 0 ? 'atk' : 'idle');
  shadow(e.x, e.y, 12);
  if (snap && !e.dead) enhAura(e.x, e.y, Math.max(snap.enh || 0, snap.tenh || 0), e.t || G.time);
  if (e.spawnT > 0) {
    const p = 1 - e.spawnT / 1.3;
    drawHeeAt(e.x, e.y - (1 - p) * 30, 'idle', d, e.t || G.time, { job, alpha: p, white: Math.floor(G.time * 12) % 2 === 0 });
    return;
  }
  drawHeeAt(e.x, e.y, pose, d, e.t || G.time, { job, white: e.flash > 0 || e.dead, alpha: e.dead ? e.deadT / 0.25 : 1 });
  if (e.stun > 0 && !e.dead) {
    for (let i = 0; i < 3; i++) { const a = G.time * 6 + i * 2.1; fr(e.x + Math.cos(a) * 6, e.y - 26 + Math.sin(a) * 2, 2, 2, '#ffd84a'); }
  }
}

// ---------- 3. 아담하고 귀여운 포메라니안 보리 (희수 키의 ~48%, 4방향 달리기·뒷모습·먼지 구름) ----------
let V2_BORI_PREV = { x: 0, y: 0, dir: 'right', dustT: 0 };

function drawBoriAt(x, y, pose, face, t, o) {
  o = o || {};
  const j = o.jump || 0;
  let dir = face < 0 ? 'left' : 'right';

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

    if (G.state === 'play' && G.time > V2_BORI_PREV.dustT) {
      V2_BORI_PREV.dustT = G.time + 0.16;
      const ox = dir === 'left' ? 6 : dir === 'right' ? -6 : 0;
      const oy = dir === 'up' ? 2 : dir === 'down' ? -2 : 0;
      G.parts.push({ x: x + ox, y: y - 1 + oy, vx: ox * 1.8, vy: -9, life: 0.32, max: 0.32, col: '#f7efe0', sz: 2, grav: -6 });
      G.parts.push({ x: x + ox * 0.5, y: y - 2 + oy, vx: ox * 1.1, vy: -5, life: 0.24, max: 0.24, col: '#dfd0b8', sz: 2, grav: -4 });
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
    bob = f === 1 ? -1.8 : 0;
    if (dir === 'up') rel = `bori/up_${f}.png`;
    else if (dir === 'down') rel = f === 1 ? 'bori/down_2.png' : 'bori/down_1.png';
    else { rel = `bori/run_${f}.png`; flip = dir === 'left'; }
  } else {
    rel = (o.pant && Math.floor((t || 0) * 3.5) % 2) ? 'bori/down_1.png' : 'bori/down_0.png';
  }

  // 보리 크기 축소: 21 → 14.5 (아담한 포메라니안 비율!)
  if (!v2DrawPng(rel, x, y - j + bob, 14.5, { flip, alpha: o.alpha })) {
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
  if (e.rival) return drawRival(e);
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

// ---------- 6. 스크린 오버레이: "+12 CRIT" 황금 별 + 실시간 픽셀 미니맵 ----------
function renderScreen() {
  __orig_renderScreen();
  const U = S;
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
  if (V2_CUTIN.active && G.state === 'dialog') v2DrawCutCard(G.time);
}

// ---------- 7. 햇살 공원 타일·분수·아치 게이트·튤립 화단·관람차 월드 리뉴얼 ----------
const V2_PARK_THEMES = { plaza: 1, garden: 1, parade: 1, castle: 1 };

function v2PaintParkGround(W) {
  const gc = W.ground, g = gc.getContext('2d');
  const WW = W.W, WH = W.H, cx = WW / 2, cy = Math.round(WH * 0.44);
  g.fillStyle = '#79b856';
  g.fillRect(0, 0, WW, WH);
  for (let y = 0; y < WH; y += 8) {
    for (let x = 0; x < WW; x += 8) {
      const n = ((x * 37 + y * 91) ^ (x * 13)) & 31;
      if (n < 7) { g.fillStyle = '#6aa849'; g.fillRect(x, y, 4, 3); }
      else if (n === 10) { g.fillStyle = '#8ecf66'; g.fillRect(x + 2, y + 1, 3, 2); }
      else if (n === 15) {
        g.fillStyle = '#ffffff'; g.fillRect(x + 2, y + 2, 2, 2);
        g.fillStyle = '#ffd84a'; g.fillRect(x + 3, y + 3, 1, 1);
      }
    }
  }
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
    g.fillStyle = '#5e4736';
    g.fillRect(rx, ry, rw, 2); g.fillRect(rx, ry + rh - 2, rw, 2);
    g.fillRect(rx, ry, 2, rh); g.fillRect(rx + rw - 2, ry, 2, rh);
  };
  drawStoneRect(cx - 56, 36, 112, WH - 54);
  drawStoneRect(22, cy - 38, WW - 44, 76);

  g.save();
  g.beginPath(); g.arc(cx, cy, 86, 0, Math.PI * 2); g.fillStyle = '#decba8'; g.fill();
  g.lineWidth = 2; g.strokeStyle = '#6b5340'; g.stroke();
  for (const r of [68, 52, 36]) {
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
    g.lineWidth = 1.5; g.strokeStyle = '#bda680'; g.stroke();
  }
  g.restore();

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
  drawTulipBed(26, cy - 52, cx - 108, 12);
  drawTulipBed(cx + 82, cy - 52, WW - cx - 108, 12);
  drawTulipBed(26, cy + 40, cx - 108, 12);
  drawTulipBed(cx + 82, cy + 40, WW - cx - 108, 12);
  drawTulipBed(cx - 72, cy + 78, 14, 140);
  drawTulipBed(cx + 58, cy + 78, 14, 140);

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

// ---------- 8. 로비 타이틀 화면 (햇살 공원 + 현재 전직 희수 + 아담한 보리) ----------
function drawPark(SW, SH, mid, gy, dark, withGate, T) {
  if (dark > 0.35) return __orig_drawPark(SW, SH, mid, gy, dark, withGate, T);
  skyBands(SW, gy, '#8fd3ff', '#e4f6ff');
  for (let i = 0; i < 4; i++) cloud(((i * 88 + T * 3.5) % (SW + 60)) - 30, 14 + (i % 2) * 14, '#ffffff');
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
  const tx = mid + 54, ty = gy - 22;
  for (let i = 0; i < 16; i++) {
    const hw = Math.round(i * 1.1);
    fr(tx - hw, ty - 14 + i, hw * 2, 1, (i % 4 < 2) ? '#e86878' : '#fff8e8');
  }
  fr(tx - 15, ty + 2, 30, 18, '#f5e4c4');

  fr(0, gy - 6, SW, SH - gy + 6, '#79b856');
  for (let x = -4; x < SW + 8; x += 8) { pCirc(ctx, x, gy - 4, 6, '#3e8538'); pCirc(ctx, x - 1, gy - 6, 4, '#6ec458'); }
  fr(0, gy + 4, SW, SH - gy - 4, '#decba8');
  for (let y = gy + 4; y < SH; y += 8) {
    fr(0, y, SW, 1, '#bfa882');
    for (let x = ((y >> 3) & 1) * 7; x < SW; x += 14) fr(x, y, 1, 8, '#bfa882');
  }
  const tc = ['#ff6b98', '#ffd84a', '#ff5a52', '#ffa64d'];
  for (let x = 6; x < SW - 6; x += 7) {
    if (Math.abs(x - mid) < 42) continue;
    fr(x, gy + 1, 3, 3, tc[(x / 7 | 0) % tc.length]);
  }
  v2DrawPng('props/gate.png', mid, gy + 6, 44);
  v2DrawPng('props/tree.png', mid - 72, gy + 10, 48);
  v2DrawPng('props/tree.png', mid + 72, gy + 10, 48);
  v2DrawPng('props/lamp.png', mid - 46, gy + 14, 36);
  v2DrawPng('props/lamp.png', mid + 46, gy + 14, 36);
  v2DrawPng('props/bench.png', mid - 66, gy + 28, 18);
  v2DrawPng('props/bench.png', mid + 66, gy + 28, 18);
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
  const stepPhase = Math.floor(T * 0.8) % 3;
  const heePose = stepPhase === 1 ? 'walk' : 'phone';
  const heeDir = stepPhase === 1 ? (Math.floor(T * 0.4) % 2 ? 'right' : 'down') : 'down';
  shadow(mid - 9, gy + 16, 13);
  drawHeeAt(mid - 9, gy + 16, heePose, heeDir, T, {});
  const bJump = Math.max(0, Math.sin(T * 5.2)) * 2.0;
  shadow(mid + 12, gy + 17, 7);
  drawBoriAt(mid + 12, gy + 17, Math.sin(T * 1.4) > 0.3 ? 'run' : 'sit', 1, T, { pant: true, jump: bJump });
  for (let i = 0; i < 3; i++) {
    const p = ((T * 0.45 + i / 3) % 1);
    ctx.globalAlpha = 1 - p;
    drawSpr(ispr('heart'), mid + 1 + Math.sin(p * 6 + i) * 5, gy - 14 - p * 18);
  }
  ctx.globalAlpha = 1;
}

// ---------- 9. 메뉴 > 전직 탭 5대 전직 16비트 캐릭터 초상화 + 전신 미리보기 ----------
function jobHtml(pd) {
  let h = __orig_jobHtml(pd);
  for (const j of V2_JOBS) {
    const J = JOBS[j];
    if (!J) continue;
    // 각 전직 카드 헤더에는 깔끔한 16비트 전직 초상화만 표시 (서 있는 전신 이미지 제거)
    const oldSrc = iconURL('jb_' + j, ICONS[J.icon]);
    const v2Head = `<span class="v2jprev"><img class="v2jp" src="${v2Url(`jobs/${j}/portrait.png`)}" alt=""></span>`;
    h = h.replace(`<img src="${oldSrc}" alt="">`, v2Head);
  }
  return h;
}

// V2에서는 전직별 전용 16비트 의상을 사용하므로 구 '꾸미기(look)' 탭 완전 제거
if (typeof MGROUPS !== 'undefined') {
  for (const g of MGROUPS) {
    const idx = g[2].indexOf('look');
    if (idx >= 0) g[2].splice(idx, 1);
  }
}
if (typeof TABS !== 'undefined') {
  const ti = TABS.findIndex(t => t[0] === 'look');
  if (ti >= 0) TABS.splice(ti, 1);
}

function renderMenu(top) {
  if (typeof MTAB !== 'undefined' && MTAB === 'look' && typeof setMTab === 'function') setMTab('book');
  const mb = $('#mbody');
  const prevScroll = (!top && mb) ? mb.scrollTop : 0;
  __orig_renderMenu(top);
  if ($('#pfImg')) $('#pfImg').src = faceURL('hee');
  v2EnhanceMenuUI();
  if (!top && mb) mb.scrollTop = prevScroll;
}

/** 모험 수첩(Adventure Journal) 메뉴 상단 히어로 배너 + 탭 아이콘 + 장비 3×2 스탯 그리드 */
function v2EnhanceMenuUI() {
  const pd = G.pd;
  if (!pd) return;
  const panel = $('#menu .panel');
  if (!panel) return;
  // 1) 상단 그룹 탭 아이콘 부여
  const gIcons = { grow: '⚔', me: '✨', shop: '🛒', etc: '📜' };
  for (const b of panel.querySelectorAll('.mgrp .mg')) {
    const g = b.getAttribute('data-g');
    if (g && gIcons[g] && !b.dataset.v2ic) {
      b.dataset.v2ic = '1';
      b.innerHTML = `<i class="v2gic">${gIcons[g]}</i>` + b.innerHTML;
    }
  }
  // 2) 모험가 상태 배너 (#v2MenuHero) — 전직 통일 초상화 · Lv · 전투력 · 골드 · 강화석 한눈에!
  let hero = $('#v2MenuHero');
  if (!hero) {
    hero = document.createElement('div');
    hero.id = 'v2MenuHero';
    const mhead = panel.querySelector('.mhead');
    if (mhead && mhead.nextSibling) panel.insertBefore(hero, mhead.nextSibling);
    else panel.appendChild(hero);
  }
  let pw = 0;
  try { pw = pvpSnap().power; } catch (e) { }
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const j = v2ActiveJob(pd);
  const nick = (typeof PV !== 'undefined' && PV.me && PV.me.nickname) || (isEn ? 'Heesu' : '희수');
  const jTag = j && typeof jobTag === 'function' ? jobTag(j) : '';
  hero.innerHTML = `<img class="v2mh-pf" src="${faceURL('hee')}" alt="">`
    + `<div class="v2mh-info"><div class="v2mh-top"><b>${esc(nick)}</b>${jTag}<span class="v2mh-lv">Lv.${pd.lv}${pd.aw ? ' ★' + pd.aw : ''}</span></div>`
    + `<div class="v2mh-sub">${isEn ? 'Power' : '전투력'} <b>${pw.toLocaleString()}</b></div></div>`
    + `<div class="v2mh-cur"><span><img src="${v2Url('ui/coin.png')}" alt="">${hudGold(pd.gold)}</span><span>💎 ${(pd.stones || 0).toLocaleString()}</span></div>`;

  // 3) 장비 탭: 메이플식 착용장비(페이퍼돌) + 5열 그리드 인벤토리 + 탭 툴팁으로 전면 개편
  if (MTAB === 'equip') v2RenderMapleEquip();
}

// ---------- 9-b. 메이플식 착용장비창 + 5열 그리드 인벤토리 (메뉴 > 성장 > 장비) ----------
let V2_INV_FILTER = 'all';
let V2_INV_SEL = null;
let V2_TIDY_OPEN = false;

function v2EqSlotBtn(pd, sl, curSel) {
  const id = pd.eq[sl], it = id && ITEMS[id], en = id ? ((pd.enh || {})[id] || 0) : 0;
  const img = !it ? '' : (id === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(id));
  const rar = it ? it.rar : 0;
  const sel = sl === curSel ? ' on' : '';
  const glow = en >= 25 ? ' g25' : (en >= 20 ? ' g20' : '');
  return `<button class="v2eq-slot r${rar}${sel}${glow}" data-m="enhSel" data-v="h:${sl}" title="${it ? esc(it.name) : SLOTNAME[sl]}">`
    + `<span class="v2eq-lbl">${SLOTNAME[sl]}</span>`
    + (img ? `<img src="${img}" alt="">` : `<i class="v2eq-empty">—</i>`)
    + (en ? `<b class="v2eq-en">+${en}</b>` : '')
    + `</button>`;
}

function v2InvDetailHtml(pd, id) {
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const it = id && ITEMS[id];
  if (!it) {
    return `<div class="v2inv-detail empty">${isEn ? 'Select an item from the grid to inspect.' : '그리드에서 장비를 눌러 상세 정보와 장착/판매/분해를 확인하세요.'}</div>`;
  }
  const eq = pd.eq[it.slot] === id;
  const en = (pd.enh || {})[id] || 0;
  const img = id === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(id);
  const acts = eq
    ? `<span class="v2eq-onbadge">✔ ${isEn ? 'Equipped' : '착용 중'}</span>`
      + `<button class="btn sm" data-m="enhSel" data-v="h:${it.slot}">${isEn ? 'Enhance' : '강화 선택'}</button>`
    : `<button class="btn pk sm" data-m="equip" data-v="${id}">${isEn ? 'Equip' : '장착하기'}</button>`
      + (it.start ? '' : `<button class="btn wh sm" data-m="sell" data-v="${id}">${isEn ? 'Sell' : '판매'} ${sellPrice(id).toLocaleString()}G</button>`)
      + (canDismantle(id) ? `<button class="btn wh sm" data-m="dismantle" data-v="${id}">${isEn ? 'Dismantle' : '분해'} +${stoneYield(id)}💎</button>` : '');
  return `<div class="v2inv-detail r${it.rar}">`
    + `<div class="v2id-top">`
    + `<div class="v2id-ic r${it.rar}"><img src="${img}" alt=""></div>`
    + `<div class="v2id-meta"><div class="v2id-nm"><span class="r${it.rar}">${esc(it.name)}${ilvTag(id)}${en ? ' +' + en : ''}</span><span class="tag">${RARITY[it.rar]}</span><span class="v2id-sl">${SLOTNAME[it.slot]}</span></div>`
    + `<div class="v2id-st">${statStr(it)}${ilvLine(id, eq)}${refLine(id)}</div>`
    + (it.desc ? `<div class="v2id-ds">${esc(it.desc)}</div>` : '')
    + `</div></div>`
    + `<div class="v2id-acts">${acts}</div></div>`;
}

function v2BuildInvHtml(pd) {
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const tidyInner = (typeof mergeListHtml === 'function' && typeof keepDupHtml === 'function')
    ? `<div class="v2tidy-in"><div class="gbar"><span>💎 ${(pd.stones || 0).toLocaleString()}</span></div>${mergeListHtml(pd, SLOTS)}${keepDupHtml(pd)}</div>`
    : '';

  const allOwned = Object.keys(pd.inv).filter(id => ITEMS[id] && SLOTS.includes(ITEMS[id].slot));
  if (V2_INV_FILTER !== 'all' && !SLOTS.includes(V2_INV_FILTER)) V2_INV_FILTER = 'all';
  const filtered = allOwned.filter(id => V2_INV_FILTER === 'all' || ITEMS[id].slot === V2_INV_FILTER).sort((a, b) => {
    const ea = pd.eq[ITEMS[a].slot] === a ? 1 : 0;
    const eb = pd.eq[ITEMS[b].slot] === b ? 1 : 0;
    if (ea !== eb) return eb - ea;
    const ra = ITEMS[a].rar || 0, rb = ITEMS[b].rar || 0;
    if (ra !== rb) return rb - ra;
    const ha = (pd.enh || {})[a] || 0, hb = (pd.enh || {})[b] || 0;
    if (ha !== hb) return hb - ha;
    return (ITEMS[b].tier || 0) - (ITEMS[a].tier || 0);
  });

  if (!V2_INV_SEL || !filtered.includes(V2_INV_SEL)) {
    V2_INV_SEL = filtered.find(id => pd.eq[ITEMS[id].slot] !== id) || filtered[0] || null;
  }

  const counts = { all: allOwned.length };
  for (const sl of SLOTS) counts[sl] = 0;
  for (const id of allOwned) counts[ITEMS[id].slot] = (counts[ITEMS[id].slot] || 0) + 1;
  const fTabs = `<button class="v2inv-tab${V2_INV_FILTER === 'all' ? ' on' : ''}" data-v2f="all">${isEn ? 'All' : '전체'}<b>${counts.all}</b></button>`
    + SLOTS.map(sl => `<button class="v2inv-tab${V2_INV_FILTER === sl ? ' on' : ''}" data-v2f="${sl}">${SLOTNAME[sl]}<b>${counts[sl] || 0}</b></button>`).join('');

  const minCells = Math.max(15, Math.ceil(filtered.length / 5) * 5);
  let cellsHtml = '';
  for (let i = 0; i < minCells; i++) {
    const id = filtered[i];
    if (!id) {
      cellsHtml += '<div class="v2inv-cell empty" aria-hidden="true"></div>';
      continue;
    }
    const it = ITEMS[id], eq = pd.eq[it.slot] === id, en = (pd.enh || {})[id] || 0, ilv = ilvOf(id);
    const img = id === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(id);
    const sel = id === V2_INV_SEL ? ' sel' : '';
    cellsHtml += `<button class="v2inv-cell r${it.rar}${eq ? ' eq' : ''}${sel}" data-v2id="${id}" title="${esc(it.name)}">`
      + `<img src="${img}" alt="">`
      + (eq ? '<i class="v2ic-e">E</i>' : '')
      + (en ? `<b class="v2ic-en">+${en}</b>` : '')
      + (ilv ? `<em class="v2ic-lv">L${ilv}</em>` : '')
      + `</button>`;
  }

  return `<div class="v2inv-wrap">`
    + `<div class="v2inv-hd"><b>🎒 ${isEn ? 'Inventory' : '장비 인벤토리'} <span>${allOwned.length}</span></b>`
    + `<button class="v2inv-tidy-btn${V2_TIDY_OPEN ? ' on' : ''}" data-v2tidy="1">⚙ ${isEn ? 'Merge / Tidy' : '합성 · 정리'}</button></div>`
    + (V2_TIDY_OPEN ? tidyInner : '')
    + `<div class="v2inv-tabs">${fTabs}</div>`
    + `<div class="v2inv-grid">${cellsHtml}</div>`
    + v2InvDetailHtml(pd, V2_INV_SEL)
    + `</div>`;
}

function v2RenderMapleEquip() {
  const body = $('#mbody');
  const pd = G.pd, st = G.st;
  if (!body || !pd || !st) return;
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';

  const statsEl = body.querySelector('.stats');
  const eqdetEl = body.querySelector('.eqdet');
  const setEls = [...body.querySelectorAll('.eqset')];

  const curSel = (typeof ENH_SEL !== 'undefined' && SLOTS.includes(ENH_SEL.h)) ? ENH_SEL.h : SLOTS[0];
  const j = v2ActiveJob(pd);
  const heeSrc = v2Url(v2HeeRel('down_0', j));
  const boriSrc = pd.boriJoined ? v2Url('bori/down_1.png') : '';
  const jTag = j && typeof jobTag === 'function' ? jobTag(j) : '';

  const leftSlots = ['hat', 'armor', 'shoes'].filter(s => SLOTS.includes(s));
  const rightSlots = ['weapon', 'glove', 'bag', 'lens'].filter(s => SLOTS.includes(s));
  const dollHtml = `<div class="v2eq-doll">`
    + `<div class="v2eq-hd"><b>🛡 ${isEn ? 'Equipped Gear' : '착용 장비'}</b><small>${isEn ? 'Tap a slot to enhance or reforge' : '부위를 누르면 아래에서 바로 강화·재련'}</small></div>`
    + `<div class="v2eq-stage">`
    + `<div class="v2eq-col">${leftSlots.map(s => v2EqSlotBtn(pd, s, curSel)).join('')}</div>`
    + `<div class="v2eq-center"><div class="v2eq-av"><img class="v2eq-hee" src="${heeSrc}" alt="">${boriSrc ? `<img class="v2eq-bori" src="${boriSrc}" alt="">` : ''}</div>${jTag ? `<div class="v2eq-jtag">${jTag}</div>` : ''}</div>`
    + `<div class="v2eq-col">${rightSlots.map(s => v2EqSlotBtn(pd, s, curSel)).join('')}</div>`
    + `</div></div>`;

  body.innerHTML = dollHtml
    + (statsEl ? statsEl.outerHTML : '')
    + (eqdetEl ? eqdetEl.outerHTML : '')
    + setEls.map(e => e.outerHTML).join('')
    + v2BuildInvHtml(pd);

  // 그리드/필터/정리 위임 클릭 핸들러 1회 바인딩 (스크롤 위치 유지!)
  if (!body.dataset.v2invBound) {
    body.dataset.v2invBound = '1';
    body.addEventListener('click', (ev) => {
      const fBtn = ev.target.closest('[data-v2f]');
      if (fBtn) {
        const prevY = body.scrollTop;
        V2_INV_FILTER = fBtn.getAttribute('data-v2f') || 'all';
        V2_INV_SEL = null;
        if (typeof sfx === 'function') sfx('ui');
        const wrap = body.querySelector('.v2inv-wrap');
        if (wrap && G.pd) wrap.outerHTML = v2BuildInvHtml(G.pd);
        body.scrollTop = prevY;
        return;
      }
      const cBtn = ev.target.closest('[data-v2id]');
      if (cBtn) {
        V2_INV_SEL = cBtn.getAttribute('data-v2id');
        if (typeof sfx === 'function') sfx('ui');
        for (const el of body.querySelectorAll('.v2inv-cell.sel')) el.classList.remove('sel');
        cBtn.classList.add('sel');
        const det = body.querySelector('.v2inv-detail');
        if (det && G.pd) det.outerHTML = v2InvDetailHtml(G.pd, V2_INV_SEL);
        return;
      }
      const tBtn = ev.target.closest('[data-v2tidy]');
      if (tBtn) {
        const prevY = body.scrollTop;
        V2_TIDY_OPEN = !V2_TIDY_OPEN;
        if (typeof sfx === 'function') sfx('ui');
        const wrap = body.querySelector('.v2inv-wrap');
        if (wrap && G.pd) wrap.outerHTML = v2BuildInvHtml(G.pd);
        body.scrollTop = prevY;
      }
    });
  }
}

// ---------- 10. 일러스트 스토리 앨범 (메뉴 > 내 희수 > 이야기) ----------
const V2_CH_THUMB = {
  1: { img: 'props/gate.png', scenes: ['props/gate.png', 'bori/bark_0.png', 'bosses/mascot.png', 'bori/run_0.png'], bg: 'linear-gradient(135deg,#9fe0ff,#79b856)', tag: '에버랜드', tagEn: 'Everland' },
  2: { img: 'jobs/fish/down_0.png', scenes: ['jobs/fish/down_0.png', 'bosses/hus.png', 'bosses/kingbream.png', 'bori/bark_0.png'], bg: 'linear-gradient(135deg,#66b8ff,#2a6cb0)', tag: '바다낚시터', tagEn: 'Sea Pier' },
  3: { img: 'jobs/cheer/down_0.png', scenes: ['jobs/cheer/down_0.png', 'jobs/cheer/win_0.png', 'bosses/mascot.png', 'bori/bark_0.png'], bg: 'linear-gradient(135deg,#ff94a0,#e45a3c)', tag: '야구장', tagEn: 'Stadium' },
  4: { img: 'jobs/bride/down_0.png', scenes: ['jobs/bride/down_0.png', 'jobs/bride/win_0.png', 'bosses/hus.png', 'bori/down_1.png'], bg: 'linear-gradient(135deg,#ffd6eb,#ff9ec7)', tag: '결혼식', tagEn: 'Wedding' },
  5: { img: 'bori/down_1.png', scenes: ['bori/down_1.png', 'jobs/career/win_0.png', 'jobs/dev/win_0.png', 'bori/bark_0.png'], bg: 'linear-gradient(135deg,#d8b8ff,#8a62c8)', tag: '꿈속', tagEn: 'Dream' },
  6: { img: 'props/fountain.png', scenes: ['props/fountain.png', 'props/gate.png', 'jobs/bride/win_0.png', 'bori/bark_0.png'], bg: 'linear-gradient(135deg,#ffe29a,#e09854)', tag: '유럽여행', tagEn: 'Europe' }
};

function replayHtml(pd) {
  if (typeof REPLAY === 'undefined') return __orig_replayHtml(pd);
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  let totalOpen = 0, totalAll = 0;
  const sections = REPLAY.map(ch => {
    const open = ch.c === 1 || chOpen(pd, ch.c) || ch.list.some(it => it[2](pd));
    if (!open) return '';
    let got = 0;
    const th = V2_CH_THUMB[ch.c] || V2_CH_THUMB[1];
    const cards = ch.list.map((it, i) => {
      totalAll++;
      const ok = it[2](pd);
      if (ok) { got++; totalOpen++; }
      const kind = i === 0 ? 'PROLOGUE' : (i === ch.list.length - 1 ? 'ENDING' : `SCENE ${i}`);
      const pool = th.scenes || [th.img];
      const iconRel = i === ch.list.length - 1 ? pool[pool.length - 1] : pool[i % Math.max(1, pool.length - 1)];
      const playTxt = isEn ? '▶ Watch Cutscene' : '▶ 컷신 감상하기';
      const lockTxt = isEn ? '🔒 Undiscovered Story' : '🔒 아직 만나지 못한 이야기';
      return `<button class="v2scard${ok ? '' : ' lock'}" data-m="replay" data-v="${ch.c}:${i}" ${ok ? '' : 'disabled'}>`
        + `<div class="v2sth" style="background:${th.bg}"><img src="${v2Url(iconRel)}" alt=""><em>${kind}</em></div>`
        + `<div class="v2sinfo"><b>${esc(it[0])}</b><small>${ok ? playTxt : lockTxt}</small></div></button>`;
    }).join('');
    const pct = Math.round(got / Math.max(1, ch.list.length) * 100);
    return `<div class="v2ssec"><div class="v2shd"><div><span class="v2stag">${isEn ? th.tagEn : th.tag}</span><b>${esc(ch.name)}</b></div><small>${got} / ${ch.list.length}</small></div>`
      + `<div class="v2sprog"><i style="width:${pct}%"></i></div><div class="v2sgrid">${cards}</div></div>`;
  }).join('');
  const hdTitle = isEn ? '📖 Heesu & Bori Story Album' : '📖 희수와 보리의 이야기 앨범';
  const hdSub = isEn ? 'Replay unlocked cutscenes with 16-bit illustrations' : '모험 중 본 컷신을 일러스트와 함께 다시 감상하세요';
  return `<div class="v2salbum-hd"><div><b>${hdTitle}</b><small>${hdSub}</small></div><span>${totalOpen} / ${Math.max(1, totalAll)}</span></div>` + sections;
}

// ---------- 11. 깔끔한 시네마 컷신 + 핵심 순간 리프레시 컷인 (과하지 않게, 화면 가림 없이!) ----------
const V2_CUTIN = { theme: 'park', title: '', sub: '', active: false, cardUntil: 0, shownBeats: new Set() };

function v2EnsureCinemaDom() {
  if (!$('#v2CinemaTop')) {
    const top = document.createElement('div');
    top.id = 'v2CinemaTop';
    top.hidden = true;
    top.innerHTML = `<div class="v2ct-l"><span class="v2ct-badge">🎬 CUTSCENE</span><b id="v2CinemaTitle">희수와 보리의 이야기</b></div><div id="v2CinemaDots" class="v2ct-dots"></div>`;
    document.body.appendChild(top);
  }
  if (!$('#v2CutCard')) {
    const card = document.createElement('div');
    card.id = 'v2CutCard';
    card.hidden = true;
    card.innerHTML = `<div class="v2cc-frame"><canvas id="v2CutCanvas" width="280" height="96"></canvas><div class="v2cc-cap"><b id="v2CutCap"></b><small id="v2CutSub"></small></div></div>`;
    document.body.appendChild(card);
  }
}

/**
 * 리프레시 컷인이 뜰 핵심 스토리 비트만 선별!
 * 매 대사마다 억지로 띄우지 않고, 보스 등장·보리/오빠 첫 합류·클라이맥스 전환 때만 1회 짧게(2.4초) 리프레시 연출!
 */
function v2MatchRefreshBeat(who) {
  const sc = (typeof CUT !== 'undefined' && G.state === 'cut') ? CUT.scene : '';
  if (who === 'master') return { key: 'boss_master', theme: 'danger', title: '✦ 대마왕의 위협!', sub: '놀이공원에 어둠이 드리운다' };
  if (who === 'kingbream') return { key: 'boss_kingbream', theme: 'sea', title: '✦ 대왕 돌돔 출현!', sub: '바다낚시터의 전설이 깨어난다' };
  if (who === 'bori' || who === 'bori2') return { key: 'beat_bori', theme: 'bori', title: '✦ 용감한 포메라니안 보리!', sub: '언니는 내가 지킬 거야, 멍멍!' };
  if (who === 'hus') return { key: 'beat_hus', theme: 'hus', title: '✦ 오빠의 등장!', sub: '찌낚시대 하나면 든든해!' };
  if (sc === 'escape') return { key: 'sc_escape', theme: 'sunset', title: '✦ 노을빛 대탈출!', sub: '집으로 돌아가는 길' };
  if (sc === 'home' || sc === 'ep2home') return { key: 'sc_home', theme: 'home', title: '✦ 포근한 우리 집', sub: '희수 · 오빠 · 보리의 행복한 저녁' };
  return null;
}

function v2HideCutCard() {
  V2_CUTIN.cardUntil = 0;
  const card = $('#v2CutCard');
  if (card) {
    card.classList.remove('pop', 'fadeout');
    card.hidden = true;
  }
}

function v2FlashRefreshCutin(beat) {
  if (!beat || V2_CUTIN.shownBeats.has(beat.key)) return;
  v2EnsureCinemaDom();
  V2_CUTIN.shownBeats.add(beat.key);
  V2_CUTIN.theme = beat.theme;
  V2_CUTIN.title = beat.title;
  V2_CUTIN.sub = beat.sub;
  V2_CUTIN.cardUntil = (G.time || 0) + 2.4;
  if ($('#v2CinemaTitle')) $('#v2CinemaTitle').textContent = beat.title;
  if ($('#v2CutCap')) $('#v2CutCap').textContent = beat.title;
  if ($('#v2CutSub')) $('#v2CutSub').textContent = beat.sub;
  const card = $('#v2CutCard');
  if (card) {
    card.hidden = false;
    card.classList.remove('pop', 'fadeout');
    void card.offsetWidth;
    card.classList.add('pop');
  }
  v2DrawCutCard(G.time || 0);
}

function v2SetCinema(on) {
  v2EnsureCinemaDom();
  const top = $('#v2CinemaTop');
  if (!on) {
    V2_CUTIN.active = false;
    if (top) top.hidden = true;
    v2HideCutCard();
    return;
  }
  V2_CUTIN.active = true;
  V2_CUTIN.shownBeats = new Set();
  v2HideCutCard();
  if ($('#v2CinemaTitle')) $('#v2CinemaTitle').textContent = '희수와 보리의 이야기';
  if (top) top.hidden = false;
  v2UpdateCinemaDots();
}

function v2UpdateCinemaDots() {
  const dots = $('#v2CinemaDots');
  if (!dots) return;
  if (G.state === 'cut' && typeof CUT !== 'undefined' && CUT.steps) {
    const n = Math.min(10, CUT.steps.length);
    const cur = Math.min(n - 1, Math.max(0, CUT.i));
    dots.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i === cur ? 'on' : i < cur ? 'done' : ''}"></i>`).join('');
  } else {
    dots.innerHTML = '<i class="on"></i>';
  }
}

/** 핵심 순간에만 짧게 뜨는 16비트 스토리북 리프레시 컷인 */
function v2DrawCutCard(T) {
  const card = $('#v2CutCard'), c = $('#v2CutCanvas');
  if (!card || card.hidden || !c) return;
  if (V2_CUTIN.cardUntil > 0 && T >= V2_CUTIN.cardUntil) {
    v2HideCutCard();
    return;
  }
  if (V2_CUTIN.cardUntil > 0 && V2_CUTIN.cardUntil - T < 0.35) {
    card.classList.add('fadeout');
  }
  const g = c.getContext('2d'), W = c.width, H = c.height;
  g.imageSmoothingEnabled = false;
  const th = V2_CUTIN.theme;
  const drawIm = (rel, cx, by, h, flip) => {
    const im = v2Img(rel); if (!im) return;
    const w = Math.round(h * im.naturalWidth / im.naturalHeight);
    g.save();
    g.translate(Math.round(cx), Math.round(by));
    if (flip) g.scale(-1, 1);
    g.drawImage(im, Math.round(-w / 2), Math.round(-h), w, h);
    g.restore();
  };

  if (th === 'danger') {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#2a123e'); gr.addColorStop(0.7, '#6e286e'); gr.addColorStop(1, '#3b2518');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,216,74,0.22)'; g.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + T * 0.4;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 32, H / 2 + Math.sin(a) * 20);
      g.lineTo(W / 2 + Math.cos(a) * 160, H / 2 + Math.sin(a) * 100); g.stroke();
    }
    drawIm('bosses/mascot.png', W / 2 + Math.sin(T * 3) * 3, H - 6, 74);
    drawIm('mons/slime_0.png', 62, H - 10 + Math.sin(T * 4) * 2, 34);
    drawIm('mons/soldier_0.png', W - 62, H - 8, 46, true);
  } else if (th === 'bori') {
    const gr = g.createRadialGradient(W / 2, H / 2, 8, W / 2, H / 2, 145);
    gr.addColorStop(0, '#fff7cc'); gr.addColorStop(0.55, '#ffd4e6'); gr.addColorStop(1, '#f090b8');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      const sx = (i * 49 + T * 24) % W, sy = 12 + ((i * 27) % (H - 28));
      drawIm('ui/crit_star.png', sx, sy + 8, 12);
    }
    const hop = Math.abs(Math.sin(T * 7)) * 8;
    drawIm('bori/bark_0.png', W / 2, H - 10 - hop, 60);
    drawIm('ui/paw.png', 48, H - 20 + Math.sin(T * 4) * 4, 28);
    drawIm('ui/paw.png', W - 48, H - 20 - Math.sin(T * 4) * 4, 28);
  } else if (th === 'hus') {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#72c2ff'); gr.addColorStop(0.65, '#bfe8ff'); gr.addColorStop(1, '#3b7fc4');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    drawIm('bosses/hus.png', W / 2 - 20, H - 6, 74);
    drawIm('bosses/kingbream.png', W / 2 + 56, H - 10 + Math.sin(T * 4) * 5, 48);
  } else if (th === 'sea') {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#50a6f0'); gr.addColorStop(0.6, '#9fdcff'); gr.addColorStop(1, '#2568a8');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    drawIm('bosses/kingbream.png', W / 2 + Math.sin(T * 2.5) * 6, H - 8 + Math.sin(T * 4) * 4, 72);
    drawIm(v2HeeRel('down_0', v2ActiveJob() || 'fish'), 58, H - 8, 60);
  } else if (th === 'sunset') {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#6a3a8a'); gr.addColorStop(0.55, '#f0866a'); gr.addColorStop(0.85, '#ffd080'); gr.addColorStop(1, '#c89b6e');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff0a8'; g.beginPath(); g.arc(W / 2, H - 24, 20, 0, Math.PI * 2); g.fill();
    const f = V2_WALK_SEQ[Math.floor(T * 7) % 4];
    drawIm(v2HeeRel(`right_${f}`, v2ActiveJob()), W / 2 - 16, H - 6, 62);
    drawIm(`bori/run_${Math.floor(T * 9) % 3}.png`, W / 2 + 24, H - 6 - Math.abs(Math.sin(T * 8)) * 4, 30);
  } else {
    g.fillStyle = '#f8ead4'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#d4a376'; g.fillRect(0, H - 20, W, 20);
    drawIm(v2HeeRel('win_0', v2ActiveJob()), W / 2 - 32, H - 6, 62);
    drawIm('bosses/hus.png', W / 2 + 30, H - 6, 64);
    drawIm('bori/down_1.png', W / 2, H - 5, 30);
  }
}

function drawActors(A, mid, gy, T) {
  if (A.balloon) {
    v2DrawPng('mons/balloon_0.png', mid + A.balloon.x * CUTK, gy + A.balloon.y + 12, 22);
  }
  if (A.mons) {
    for (const m of A.mons) {
      const p = clamp((T - m.t0) * 4, 0, 1); if (p <= 0) continue;
      const spec = V2_MON_ANIM[m.type];
      const by = gy + m.y - Math.abs(Math.sin(T * 3 + m.x)) * 3 - (1 - p) * 10;
      shadow(mid + m.x * CUTK, gy + m.y, 10);
      if (spec) {
        const frames = spec.frames || spec.framesA;
        v2DrawPng(frames[Math.floor(T * 4) % frames.length], mid + m.x * CUTK, by, spec.h * (m.sc || 1), { alpha: p, white: p < 0.6 });
      } else {
        drawSpr(monSpr(m.type), mid + m.x * CUTK, by, { alpha: p, white: p < 0.6, scale: m.sc || 1 });
      }
    }
  }
  if (A.hus) {
    const hx = mid + A.hus.x * CUTK; shadow(hx, gy, 12);
    if (!v2DrawPng('bosses/hus.png', hx, gy, 32)) {
      drawSpr(A.hus.tux ? husTuxSpr() : husSpr(), hx, gy);
    }
  }
  if (A.bori && A.bori.x < 400) {
    const bx = mid + A.bori.x * CUTK, by = gy + (A.bori.y || 2); shadow(bx, by, 7);
    drawBoriAt(bx, by, A.bori.pose, A.bori.face || 1, T, { pant: A.bori.pant, jump: A.bori.jump ? Math.round(Math.abs(Math.sin(T * 9)) * 4) : 0 });
  }
  if (A.leash && A.hee && A.bori) pxLine(mid + A.hee.x * CUTK + 5, gy - 7, mid + A.bori.x * CUTK - 3, gy + (A.bori.y || 2) - 6, '#e8414f');
  if (A.hee) {
    const hx = mid + A.hee.x * CUTK + (A.hee.shake ? Math.round(Math.sin(T * 50)) : 0), hy = gy + (A.hee.y || 0);
    if (A.aura) { for (let i = 0; i < 10; i++) { const a = T * 2 + i * 0.63, r = 10 + Math.sin(T * 5 + i) * 2; fr(hx + Math.cos(a) * r, hy - 10 + Math.sin(a) * r * 0.9, 2, 2, i % 2 ? '#b45cff' : '#ff7ab8'); } }
    shadow(hx, hy, 12);
    drawHeeAt(hx, hy, A.hee.pose, A.hee.dir, T, { job: A.hee.wed ? 'bride' : v2ActiveJob(), kid: !!A.hee.kid });
    if (A.hee.sweat) { fr(hx + 7, hy - 24, 2, 3, '#7ec8ff'); fr(hx + 7, hy - 25, 1, 1, '#7ec8ff'); }
  }
}

function playCut(steps, onEnd) {
  if ($('#title')) $('#title').hidden = true;
  v2SetCinema(true);
  __orig_playCut(steps, onEnd);
}

function endCut() {
  v2SetCinema(false);
  __orig_endCut();
}

function renderCut() {
  __orig_renderCut();
  if (V2_CUTIN.active) {
    v2UpdateCinemaDots();
    v2DrawCutCard(G.time);
  }
}

function dialog(lines, cb) {
  // 필드 일반 대화에서는 시네마 상단 바를 억지로 켜지 않고, 핵심 화자 등장 시에만 1회 리프레시 컷인!
  if (G.state !== 'cut') V2_CUTIN.shownBeats = new Set();
  __orig_dialog(lines, () => {
    if (G.state !== 'cut') v2HideCutCard();
    if (cb) cb();
  });
}

function nextLine() {
  __orig_nextLine();
  if (!DLG.cur) {
    v2HideCutCard();
    return;
  }
  const beat = v2MatchRefreshBeat(DLG.cur.who);
  if (beat && !V2_CUTIN.shownBeats.has(beat.key)) {
    v2FlashRefreshCutin(beat);
  } else {
    // 일반 대사로 넘어가면 컷인을 치워 본 컷신 화면이 가려지지 않게!
    v2HideCutCard();
  }
}

// ---------- 12. HUD & 로비 UI 패치 ----------
function v2EnsureDom() {
  v2EnsureCinemaDom();
  const bars = $('#hudL .bars');
  if (bars && !$('#v2SubSlots')) {
    const sub = document.createElement('div');
    sub.id = 'v2SubSlots';
    sub.innerHTML = `<span class="v2ms"><img id="v2WpnMini" src="${v2Url('ui/churro.png')}" alt=""></span><span class="v2gmini"><img src="${v2Url('ui/coin.png')}" alt=""><b id="v2GoldMini">0</b></span>`;
    bars.appendChild(sub);
  }
  if (!$('#v2MinimapWrap')) {
    const wrap = document.createElement('div');
    wrap.id = 'v2MinimapWrap';
    wrap.hidden = true;
    wrap.innerHTML = '<canvas id="v2Minimap" width="96" height="70"></canvas>';
    document.body.appendChild(wrap);
  }
}

function v2DrawMinimap() {
  const wrap = $('#v2MinimapWrap'), mc = $('#v2Minimap');
  if (!wrap || !mc || wrap.hidden || !G.world || !G.P) return;
  const W = G.world, g = mc.getContext('2d'), mw = mc.width, mh = mc.height;
  const sx = mw / W.W, sy = mh / W.H;
  g.imageSmoothingEnabled = false;
  g.fillStyle = V2_PARK_THEMES[W.theme] ? '#76b355' : '#4a684a';
  g.fillRect(0, 0, mw, mh);
  g.fillStyle = '#decba8';
  g.fillRect(Math.round((W.W / 2 - 56) * sx), 3, Math.round(112 * sx), mh - 6);
  g.fillRect(3, Math.round((W.H * 0.44 - 38) * sy), mw - 6, Math.round(76 * sy));
  if (W.fountain) {
    g.fillStyle = '#6ec8ff';
    g.fillRect(Math.round(W.fountain.x * sx) - 3, Math.round(W.fountain.y * sy) - 3, 6, 6);
  }
  if (W.gate) {
    g.fillStyle = G.exitOpen ? '#ffd84a' : '#d68ba8';
    g.fillRect(Math.round(W.gate.x * sx) - 4, Math.max(1, Math.round(W.gate.y * sy) - 2), 8, 4);
  }
  for (const e of G.enemies) {
    if (e.dead) continue;
    g.fillStyle = e.boss ? '#ff3355' : '#ff8cb8';
    const sz = e.boss ? 5 : 2;
    g.fillRect(Math.round(e.x * sx - sz / 2), Math.round(e.y * sy - sz / 2), sz, sz);
  }
  if (G.bori && !G.bori.hidden) {
    g.fillStyle = '#3b2518'; g.fillRect(Math.round(G.bori.x * sx) - 2, Math.round(G.bori.y * sy) - 2, 4, 4);
    g.fillStyle = '#f2b05e'; g.fillRect(Math.round(G.bori.x * sx) - 1, Math.round(G.bori.y * sy) - 1, 2, 2);
  }
  const px = Math.round(G.P.x * sx), py = Math.round(G.P.y * sy);
  g.fillStyle = '#3b2518'; g.fillRect(px - 3, py - 3, 6, 6);
  g.fillStyle = '#ff9933'; g.fillRect(px - 2, py - 2, 4, 4);
  g.fillStyle = '#fff2b0'; g.fillRect(px - 1, py - 1, 1, 1);
}

function showHUD(on) {
  v2EnsureDom();
  __orig_showHUD(on);
  const mw = $('#v2MinimapWrap'); if (mw) mw.hidden = !on;
}

function setHudImages() {
  v2EnsureDom();
  __orig_setHudImages();
  if ($('#pfImg')) $('#pfImg').src = faceURL('hee');
  if ($('#boriImg')) $('#boriImg').src = faceURL('bori');
  if ($('#atkImg')) $('#atkImg').src = v2Url('ui/sword.png');
  const s1 = $('#bS1 img'); if (s1) s1.src = v2Url('ui/dash.png');
  const s2 = $('#bS2 img'); if (s2) s2.src = v2Url('ui/paw.png');
  const s3 = $('#bS3 img'); if (s3) s3.src = v2Url('ui/churro.png');
  const ult = $('#bULT img'); if (ult) ult.src = v2Url('ui/magic.png');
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
  const hpi = $('#bHP img'); if (hpi && !hpi.src.includes('hp_pot.png')) hpi.src = v2Url('ui/hp_pot.png');
  const mpi = $('#bMP img'); if (mpi && !mpi.src.includes('mp_pot.png')) mpi.src = v2Url('ui/mp_pot.png');
}

function showTitle() {
  v2EnsureDom();
  v2SetCinema(false);
  __orig_showTitle();
  const pImg = $('.tprof img');
  if (pImg) pImg.src = faceURL('hee');
  const prof = $('.tprof');
  if (prof) prof.onclick = () => { if (typeof audioInit === 'function') audioInit(); if (typeof sfx === 'function') sfx('select'); lobbyMenu('equip'); };
  const h1 = $('.ttl h1');
  if (h1 && !$('#v2Badge')) {
    const b = document.createElement('span');
    b.id = 'v2Badge';
    b.textContent = 'V2';
    h1.appendChild(b);
  }
  // 로비 상단 바에 깔끔하게 통합된 V1 돌아가기 칩 (떠다니는 고아 버튼 제거!)
  const tcur = $('#tbar .tcur');
  if (tcur && !$('#v2SwitchV1')) {
    const a = document.createElement('a');
    a.id = 'v2SwitchV1';
    a.href = '../';
    a.textContent = '← V1';
    tcur.appendChild(a);
  } else if (!$('#v2SwitchV1') && $('#tbar')) {
    const a = document.createElement('a');
    a.id = 'v2SwitchV1';
    a.href = '../';
    a.textContent = '← V1';
    $('#tbar').appendChild(a);
  }
}
