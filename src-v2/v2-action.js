// ===================== 희수와 보리 V2 전용 다이내믹 액션 & 전투 연출 엔진 =====================
// - 4단 평타 리듬 콤보 (가로베기 → 역베기 → 스핀 X크로스 → 공중 도약 피니시 내려찍기)
// - 신규 16비트 액션 포즈 4종(slash_0, jump_0, cast_0, hurt_0) × 6캐릭터(기본 + 5대 전직)
// - 스킬(강타·잔소리·집에갈래·멘헤라)·5대 전직 전용기·피격·고속 대시 스텝·보리 우다다 잔상 트레일
// - 무기 테마별 슬래시 팔레트 + 16비트 충격파/음파/빛기둥/크로스 슬래시 FX (V1 src/ 무수정!)

const V2_ACT = {
  mode: '',
  started: 0,
  dur: 0,
  combo: 0,
  lastAtk: -9,
  ang: 0,
  fx: 1,
  fy: 0,
  dashCd: 0,
  dashMax: 1.35,
  ghosts: [],
  lastGhostT: 0,
  lastBoriGhostT: 0
};

function v2WeaponPalette(wpnId) {
  const id = typeof defOf === 'function' && wpnId ? defOf(wpnId) : (wpnId || '');
  const it = typeof ITEMS !== 'undefined' && ITEMS[id];
  const ic = (it && it.icon) || id;
  if (/rod|net|lure|fish|sea|sb_/.test(id) || /rod|net|lure/.test(ic)) {
    return { outer: '#1d8ff0', mid: '#6ee2ff', core: '#f0fcff', spark: '#8ceeff' };
  }
  if (/bouquet|wedding|bride/.test(id) || ic === 'bouquet') {
    return { outer: '#eb4991', mid: '#ffa3ce', core: '#fff5fa', spark: '#ffc4e0' };
  }
  if (/bat|cheer|lightstick/.test(id) || /bat|cheer|light/.test(ic)) {
    return { outer: '#e6324b', mid: '#ffd54a', core: '#fffdf0', spark: '#ff7a8a' };
  }
  if (/laptop|starstick|idcard|goldpan/.test(id) || /laptop|idcard/.test(ic)) {
    return { outer: '#1fc78c', mid: '#80ffda', core: '#f2fffa', spark: '#6effd0' };
  }
  return { outer: '#ff8c14', mid: '#ffe04e', core: '#fffdf0', spark: '#ffe86b' };
}

function v2SetAction(mode, dur, ang) {
  const T = (typeof G !== 'undefined' && G.time) || 0;
  V2_ACT.mode = mode;
  V2_ACT.started = T;
  V2_ACT.dur = dur;
  if (ang != null) {
    V2_ACT.ang = ang;
    V2_ACT.fx = Math.cos(ang);
    V2_ACT.fy = Math.sin(ang);
  }
}

function v2PushGhost(rel, x, y, h, flip, rot, tint) {
  const T = (typeof G !== 'undefined' && G.time) || 0;
  V2_ACT.ghosts.push({ rel, x, y, h, flip: !!flip, rot: rot || 0, born: T, life: 0.24, tint: tint || '#ffe478' });
  if (V2_ACT.ghosts.length > 22) V2_ACT.ghosts.shift();
}

function v2DrawGhosts() {
  if (!V2_ACT.ghosts.length) return;
  const T = (typeof G !== 'undefined' && G.time) || 0;
  for (let i = V2_ACT.ghosts.length - 1; i >= 0; i--) {
    const gh = V2_ACT.ghosts[i];
    const age = T - gh.born;
    if (age < 0 || age >= gh.life) {
      V2_ACT.ghosts.splice(i, 1);
      continue;
    }
    const alpha = (1 - age / gh.life) * 0.42;
    v2DrawPng(gh.rel, gh.x, gh.y, gh.h, { flip: gh.flip, rot: gh.rot, alpha, white: false });
  }
}

/** 고속 회피/기동 대시 스텝 (Shift / Space / HUD 대시 버튼) */
function v2TriggerDash() {
  if (typeof G === 'undefined' || G.state !== 'play' || !G.P || G.ult) return false;
  const P = G.P;
  const T = G.time || 0;
  if (T < V2_ACT.dashCd || P.castT > 0.05) return false;
  V2_ACT.dashCd = T + V2_ACT.dashMax;

  let dx = P.fx || 0, dy = P.fy || 1;
  if (typeof moveVec === 'function') {
    const [mx, my] = moveVec();
    if (Math.hypot(mx, my) > 0.2) {
      const m = Math.hypot(mx, my);
      dx = mx / m; dy = my / m;
      P.fx = dx; P.fy = dy; P.dir = dirOf(dx, dy);
    }
  }
  const ang = Math.atan2(dy, dx);
  const job = typeof v2ActiveJob === 'function' ? v2ActiveJob() : '';
  const rel = v2HeeRel('jump_0', job);
  const flip = dx < -0.1;

  // 시작점~도착점 4단 잔상 + 부드러운 순간 이동 (벽 충돌 준수)
  const ox = P.x, oy = P.y;
  const dist = 36;
  for (let i = 0; i < 4; i++) {
    const f = i / 4;
    v2PushGhost(rel, ox + dx * dist * f, oy + dy * dist * f - Math.sin(f * Math.PI) * 4, 35, flip, flip ? -0.18 : 0.18);
  }
  P.x += dx * dist;
  P.y += dy * dist;
  if (typeof collide === 'function') collide(P, 5);
  P.idleT = 0;
  v2SetAction('dash', 0.24, ang);

  G.fx.push({ k: 'v2_dashwind', x: ox, y: oy - 10, tx: P.x, ty: P.y - 10, t: 0, dur: 0.26, col: '#fff7d6' });
  for (let i = 0; i < 6; i++) {
    G.parts.push({ x: ox + rand(-5, 5), y: oy - 2, vx: -dx * 42 + rand(-14, 14), vy: -dy * 22 - rand(6, 18), life: 0.3, max: 0.3, col: i % 2 ? '#fff8e2' : '#d6f2ff', sz: 2.6, grav: -6 });
  }
  if (typeof sfx === 'function') sfx('swing');
  return true;
}

// ---------- V2 훅: 평타 4단 콤보 · 스킬 액션 · 5대 전직 전용기 · 피격 리액션 ----------
function doAttack() {
  const beforeFx = G.fx.length;
  __orig_doAttack();
  const P = G.P;
  if (!P) return;

  const T = G.time || 0;
  const chain = (T - V2_ACT.lastAtk) < 1.35;
  V2_ACT.combo = chain ? (V2_ACT.combo % 4) + 1 : 1;
  V2_ACT.lastAtk = T;

  const fx = P.fx || 0, fy = P.fy || 1;
  const ang = Math.atan2(fy, fx);
  const c = V2_ACT.combo;
  const dur = c === 4 ? 0.36 : (c === 3 ? 0.3 : 0.26);
  P.atkAnim = dur;
  P.punch = c % 2;
  P.idleT = 0;

  const wpnId = G.pd && G.pd.eq && G.pd.eq.weapon;
  const pal = v2WeaponPalette(wpnId);
  v2SetAction('c' + c, dur, ang);

  // 기존 swing FX 보강 및 투척 무기에도 시각 아크 부여
  const swing = G.fx.slice(beforeFx).find(f => f.k === 'swing');
  if (swing) {
    swing.dur = Math.max(swing.dur, dur * 0.88);
    swing.v2Combo = c;
    swing.v2Pal = pal;
  } else {
    G.fx.push({ k: 'swing', x: P.x, y: P.y - 8, a: ang, reach: 22, arc: 2.0, t: 0, dur: dur * 0.85, style: 'throw', side: P.punch, v2Combo: c, v2Pal: pal });
  }

  const job = typeof v2ActiveJob === 'function' ? v2ActiveJob() : '';
  const flip = P.dir === 'left' || fx < -0.15;

  if (c === 2) {
    v2PushGhost(v2HeeRel('atk_0', job), P.x - fx * 4, P.y - fy * 2, 35, flip, flip ? 0.14 : -0.14);
  } else if (c === 3) {
    // 3타: X자 크로스 더블 슬래시 + 잔상 2개
    v2PushGhost(v2HeeRel('slash_0', job), P.x - fx * 6, P.y - fy * 3, 36, flip, 0);
    G.fx.push({ k: 'v2_xslash', x: P.x + fx * 15, y: P.y - 10 + fy * 10, a: ang, r: 22, t: 0, dur: 0.28, pal });
  } else if (c === 4) {
    // 4타 피니시: 공중 도약 내려찍기 + 바닥 충격파 링 + 방사형 별빛 + 잔상
    v2PushGhost(v2HeeRel('jump_0', job), P.x - fx * 5, P.y - 7, 36, flip, 0);
    G.fx.push({ k: 'v2_impact', x: P.x + fx * 16, y: P.y - 2 + fy * 10, r: 30, t: 0, dur: 0.38, pal });
    G.shake = Math.max(G.shake || 0, 2.6);
    for (let i = 0; i < 8; i++) {
      const a2 = ang + (i - 3.5) * 0.42;
      G.parts.push({ x: P.x + fx * 14, y: P.y - 6 + fy * 8, vx: Math.cos(a2) * 58, vy: Math.sin(a2) * 34 - 24, life: 0.34, max: 0.34, col: i % 2 ? pal.mid : '#ffffff', sz: 2.6, grav: 90 });
    }
  }

  // 발밑 추진 흙먼지 & 무기 테마 스파크
  G.parts.push({ x: P.x - fx * 6, y: P.y - 2, vx: -fx * 28 + rand(-8, 8), vy: -10, life: 0.26, max: 0.26, col: '#f5ead6', sz: 3, grav: -6 });
  G.parts.push({ x: P.x + fx * 13, y: P.y - 12 + fy * 6, vx: fx * 30 + rand(-12, 12), vy: -18, life: 0.24, max: 0.24, col: pal.spark, sz: 2.2, grav: 20 });
}

function trySkill(id) {
  const P = G.P;
  const prevMp = P ? P.mp : 0;
  const prevCd = P && P.cds ? (P.cds[id] || 0) : 0;
  __orig_trySkill(id);
  if (!P) return;
  // 실제 스킬이 발동됐는지 확인 (MP 소비 또는 쿨타임 시작)
  const fired = (P.mp < prevMp) || ((P.cds[id] || 0) > prevCd) || (id === 'menhera' && G.ult);
  if (!fired) return;

  const ang = Math.atan2(P.fy || 1, P.fx || 0);
  const job = typeof v2ActiveJob === 'function' ? v2ActiveJob() : '';
  const flip = P.dir === 'left' || (P.fx || 0) < -0.15;

  if (id === 'smash') {
    v2SetAction('smash', 0.44, ang);
    v2PushGhost(v2HeeRel('jump_0', job), P.x - Math.cos(ang) * 8, P.y - 10, 38, flip, 0);
    G.fx.push({ k: 'v2_impact', x: P.x + Math.cos(ang) * 16, y: P.y - 2 + Math.sin(ang) * 12, r: 38, t: 0, dur: 0.46, pal: { outer: '#ff6a14', mid: '#ffe04e', core: '#fffdf2', spark: '#ffd84a' } });
  } else if (id === 'nag') {
    v2SetAction('nag', 0.36, ang);
    G.fx.push({ k: 'v2_sonic', x: P.x + Math.cos(ang) * 10, y: P.y - 12 + Math.sin(ang) * 8, a: ang, r: 34, t: 0, dur: 0.42, col: '#ff78b8', col2: '#ffe46b' });
  } else if (id === 'flash') {
    v2SetAction('flash', 0.56, ang);
    G.fx.push({ k: 'v2_pillar', x: P.x, y: P.y, r: 26, t: 0, dur: 0.55, col: '#ff7ab8', col2: '#fff6d6' });
  } else if (id === 'menhera') {
    v2SetAction('ult', 1.4, ang);
    G.fx.push({ k: 'v2_pillar', x: P.x, y: P.y, r: 34, t: 0, dur: 1.0, col: '#b45cff', col2: '#ff66b2' });
  }
}

function tryJob() {
  const P = G.P;
  const prevCd = P && P.cds ? (P.cds.job || 0) : 0;
  __orig_tryJob();
  if (!P || !((P.cds.job || 0) > prevCd)) return;

  const j = (typeof jobOf === 'function' && G.pd) ? jobOf(G.pd) : '';
  const ang = Math.atan2(P.fy || 1, P.fx || 0);
  if (j === 'dev') {
    v2SetAction('job_dev', 0.42, ang);
    G.fx.push({ k: 'v2_pillar', x: P.x, y: P.y, r: 24, t: 0, dur: 0.48, col: '#2ee8a5', col2: '#b8fff0' });
  } else if (j === 'career') {
    v2SetAction('job_career', 0.48, ang);
    G.fx.push({ k: 'v2_pillar', x: P.x, y: P.y, r: 28, t: 0, dur: 0.55, col: '#e83878', col2: '#ffe078' });
  } else if (j === 'cheer') {
    v2SetAction('job_cheer', 0.54, ang);
    G.fx.push({ k: 'v2_pillar', x: P.x, y: P.y, r: 32, t: 0, dur: 0.58, col: '#ff4757', col2: '#ffe46b' });
    G.fx.push({ k: 'v2_sonic', x: P.x, y: P.y - 12, a: ang, r: 42, t: 0, dur: 0.48, col: '#ff4757', col2: '#ffe46b' });
  } else if (j === 'bride') {
    v2SetAction('job_bride', 0.44, ang);
    G.fx.push({ k: 'v2_xslash', x: P.x + Math.cos(ang) * 14, y: P.y - 10 + Math.sin(ang) * 10, a: ang, r: 26, t: 0, dur: 0.34, pal: { outer: '#eb4991', mid: '#ffa3ce', core: '#fff5fa', spark: '#ffc4e0' } });
  } else if (j === 'fish') {
    v2SetAction('job_fish', 0.46, ang);
    G.fx.push({ k: 'v2_sonic', x: P.x + Math.cos(ang) * 12, y: P.y - 10 + Math.sin(ang) * 8, a: ang, r: 36, t: 0, dur: 0.42, col: '#38b6ff', col2: '#c4f4ff' });
  }
}

function hurtPlayer(raw, src) {
  const P = G.P;
  const prevHp = P ? P.hp : 0;
  __orig_hurtPlayer(raw, src);
  if (P && P.hp < prevHp && P.hp > 0) {
    const ang = src ? Math.atan2(P.y - src.y, P.x - src.x) : 0;
    v2SetAction('hurt', 0.3, ang);
    G.fx.push({ k: 'v2_impact', x: P.x, y: P.y - 10, r: 18, t: 0, dur: 0.24, pal: { outer: '#e63946', mid: '#ff8fa3', core: '#ffffff', spark: '#ff6b6b' } });
  }
}

/** 현재 프레임의 희수 액션 포즈·점프·기울기·스쿼시&스트레치 계산 */
function v2ResolvePlayerMotion(P, T, job) {
  // 1) 멘헤라 궁극기 진행 중이면 공중 부양 차징 → 임팩트 폭발 포즈!
  if (G.ult && G.state === 'play') {
    const ut = G.ult.t || 0;
    if (ut < 0.95) {
      return { frame: 'cast_0', flip: false, lx: 0, ly: 0, jumpZ: 7 + Math.sin(ut * 11) * 2.4, rot: Math.sin(ut * 9) * 0.06, sx: 1.04, sy: 0.98, h: 37 };
    }
    if (ut < 1.55) {
      const p = (ut - 0.95) / 0.6;
      return { frame: 'jump_0', flip: false, lx: 0, ly: 0, jumpZ: (1 - p) * 10, rot: 0, sx: 1.08, sy: 0.94, h: 38 };
    }
  }

  const age = T - V2_ACT.started;
  if (!V2_ACT.mode || age < 0 || age > V2_ACT.dur) return null;

  const p = clamp(age / Math.max(0.01, V2_ACT.dur), 0, 1);
  const fx = V2_ACT.fx, fy = V2_ACT.fy;
  const flip = fx < -0.15;
  const sgn = flip ? -1 : 1;
  const m = V2_ACT.mode;

  // 야근 모드 버프 중에는 공격/대시 잔상 추가 생성
  if (P.buffs && P.buffs.overtime && T - V2_ACT.lastGhostT > 0.08) {
    V2_ACT.lastGhostT = T;
    v2PushGhost(v2HeeRel('slash_0', job), P.x, P.y, 35, flip, 0);
  }

  if (m === 'c1') {
    // 1타: 가로 베기 (윈드업 → 시원한 스윙 런지)
    const swing = Math.sin(p * Math.PI);
    const wind = p < 0.2 ? -0.14 * (1 - p / 0.2) : 0.16 * swing;
    return { frame: 'slash_0', flip, lx: fx * swing * 6.5, ly: fy * swing * 3.5, jumpZ: swing * 1.5, rot: sgn * wind, sx: 1 + swing * 0.1, sy: 1 - swing * 0.06, h: 37 };
  }
  if (m === 'c2') {
    // 2타: 역방향 올려치기 (살짝 점프 + 반대 기울기)
    const swing = Math.sin(p * Math.PI);
    return { frame: 'atk_0', flip, lx: fx * swing * 7.2, ly: fy * swing * 3.6, jumpZ: swing * 4.0, rot: -sgn * 0.15 * swing, sx: 1 + swing * 0.07, sy: 1 + swing * 0.04, h: 37 };
  }
  if (m === 'c3') {
    // 3타: 스핀 2연 베기 (빠른 회전 + 큰 런지)
    const swing = Math.sin(p * Math.PI);
    const spinFlip = p > 0.45 ? !flip : flip;
    return { frame: 'slash_0', flip: spinFlip, lx: fx * swing * 8.2, ly: fy * swing * 4.2, jumpZ: swing * 5.0, rot: sgn * (p - 0.5) * 0.38, sx: 1.09, sy: 0.94, h: 38 };
  }
  if (m === 'c4') {
    // 4타 피니시: 공중 도약 → 급강하 내려찍기!
    const arc = Math.sin(p * Math.PI);
    const slamming = p > 0.52;
    return {
      frame: slamming ? 'slash_0' : 'jump_0',
      flip,
      lx: fx * p * 7.5,
      ly: fy * p * 3.8,
      jumpZ: slamming ? (1 - (p - 0.52) / 0.48) * 10 : arc * 12,
      rot: slamming ? sgn * 0.22 * (1 - (p - 0.52)) : -sgn * 0.12,
      sx: slamming ? 1.12 : 0.94,
      sy: slamming ? 0.88 : 1.08,
      h: 38
    };
  }
  if (m === 'smash') {
    const slamming = p > 0.46;
    const jumpZ = slamming ? Math.max(0, 1 - (p - 0.46) / 0.35) * 14 : Math.sin((p / 0.46) * (Math.PI / 2)) * 15;
    return {
      frame: slamming ? 'slash_0' : 'jump_0',
      flip,
      lx: fx * Math.min(1, p * 1.4) * 8,
      ly: fy * Math.min(1, p * 1.4) * 4,
      jumpZ,
      rot: slamming ? sgn * 0.24 * Math.max(0, 1 - p) : -sgn * 0.14,
      sx: slamming && p < 0.72 ? 1.16 : 0.95,
      sy: slamming && p < 0.72 ? 0.86 : 1.08,
      h: 39
    };
  }
  if (m === 'nag') {
    const vib = Math.sin(p * Math.PI * 7);
    return { frame: 'cast_0', flip, lx: fx * 3 + vib * 1.4, ly: fy * 2, jumpZ: Math.abs(vib) * 2.2, rot: vib * 0.09, sx: 1 + Math.abs(vib) * 0.06, sy: 1 - Math.abs(vib) * 0.04, h: 37 };
  }
  if (m === 'flash' || m === 'job_cheer') {
    const arc = Math.sin(p * Math.PI);
    return { frame: 'win_0', flip: false, lx: 0, ly: 0, jumpZ: arc * 12.5, rot: Math.sin(p * Math.PI * 2) * 0.08, sx: 1 + arc * 0.06, sy: 1 + arc * 0.06, h: 38 };
  }
  if (m === 'job_dev' || m === 'job_career') {
    const pulse = Math.sin(p * Math.PI);
    return { frame: 'cast_0', flip, lx: fx * pulse * 3, ly: fy * pulse * 2, jumpZ: pulse * 4.5, rot: sgn * pulse * 0.08, sx: 1 + pulse * 0.08, sy: 1 - pulse * 0.04, h: 38 };
  }
  if (m === 'job_bride') {
    const arc = Math.sin(p * Math.PI);
    return { frame: p < 0.45 ? 'cast_0' : 'slash_0', flip: p > 0.55 ? !flip : flip, lx: fx * arc * 5, ly: fy * arc * 3, jumpZ: arc * 6, rot: sgn * (p - 0.5) * 0.3, sx: 1.05, sy: 1.02, h: 38 };
  }
  if (m === 'job_fish') {
    // 낚시왕 챔질: 뒤로 크게 젖혀 당기는 역동적 포즈!
    const pull = Math.sin(p * Math.PI);
    return { frame: 'cast_0', flip, lx: -fx * pull * 5.5, ly: -fy * pull * 2.5, jumpZ: pull * 3.5, rot: -sgn * 0.24 * pull, sx: 1.06, sy: 0.96, h: 38 };
  }
  if (m === 'dash') {
    const arc = Math.sin(p * Math.PI);
    return { frame: 'jump_0', flip, lx: fx * arc * 4, ly: fy * arc * 2, jumpZ: arc * 5.5, rot: sgn * 0.22 * arc, sx: 1.14, sy: 0.88, h: 36 };
  }
  if (m === 'hurt') {
    const recoil = Math.sin(p * Math.PI);
    return { frame: 'hurt_0', flip: !flip, lx: fx * recoil * 4, ly: fy * recoil * 2, jumpZ: recoil * 3, rot: -sgn * 0.22 * recoil, sx: 0.94, sy: 1.06, h: 36 };
  }
  return null;
}

/** V2 신규 16비트 전투 이펙트 렌더러 (X자 크로스·충격파·음파·빛기둥·대시바람·강화슬랩) */
function v2DrawActionFx(f) {
  if (f.k === 'v2_xslash') {
    const p = f.t / f.dur;
    const pal = f.pal || v2WeaponPalette();
    const len = (f.r || 22) * (0.55 + Math.sin(Math.min(1, p * 1.4) * Math.PI / 2) * 0.7);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.a || 0);
    ctx.lineCap = 'round';
    for (const ang of [-0.72, 0.72]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.strokeStyle = pal.outer; ctx.lineWidth = 7 * (1 - p * 0.4);
      ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke();
      ctx.globalAlpha = (1 - p) * 0.95;
      ctx.strokeStyle = pal.mid; ctx.lineWidth = 3.6 * (1 - p * 0.3);
      ctx.beginPath(); ctx.moveTo(-len * 0.92, 0); ctx.lineTo(len * 0.92, 0); ctx.stroke();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = pal.core; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-len * 0.75, 0); ctx.lineTo(len * 0.75, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return true;
  }
  if (f.k === 'v2_impact') {
    const p = f.t / f.dur;
    const pal = f.pal || v2WeaponPalette();
    const r = (f.r || 30) * (0.25 + 0.85 * (1 - Math.pow(1 - p, 2)));
    ctx.save();
    ctx.translate(f.x, f.y);
    // 2중 바닥 충격 타원 링
    ctx.globalAlpha = (1 - p) * 0.75;
    ctx.strokeStyle = pal.outer; ctx.lineWidth = 4.2 * (1 - p * 0.5);
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = (1 - p) * 0.95;
    ctx.strokeStyle = pal.mid; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.72, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    // 방사형 임팩트 스파크 라인 8줄
    ctx.strokeStyle = pal.core; ctx.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.2;
      const r0 = r * 0.45, r1 = r * (0.95 + (i % 2) * 0.25);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.55);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.55);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }
  if (f.k === 'v2_sonic') {
    const p = f.t / f.dur;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.a || 0);
    for (let i = 0; i < 3; i++) {
      const pp = clamp(p * 1.35 - i * 0.16, 0, 1);
      if (pp <= 0 || pp >= 1) continue;
      const r = 8 + pp * (f.r || 34);
      ctx.globalAlpha = (1 - pp) * 0.9;
      ctx.strokeStyle = i % 2 ? (f.col2 || '#ffe46b') : (f.col || '#ff78b8');
      ctx.lineWidth = 3.2 * (1 - pp * 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, r, -0.78, 0.78);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }
  if (f.k === 'v2_pillar') {
    const p = f.t / f.dur;
    const w = (f.r || 26) * (p < 0.25 ? p / 0.25 : 1 - (p - 0.25) * 0.65);
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.55;
    const gr = ctx.createLinearGradient(f.x, f.y, f.x, f.y - 96);
    gr.addColorStop(0, f.col || '#ff7ab8');
    gr.addColorStop(0.6, f.col2 || '#fff6d6');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(f.x - w, f.y - 96, w * 2, 98);
    // 바닥 마법진 링
    ctx.globalAlpha = (1 - p) * 0.9;
    ctx.strokeStyle = f.col2 || '#fff6d6';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, w * 1.4, w * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return true;
  }
  if (f.k === 'v2_dashwind') {
    const p = f.t / f.dur;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.75;
    ctx.strokeStyle = f.col || '#fff7d6';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.2 * (1 - p);
    ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.tx, f.ty); ctx.stroke();
    ctx.lineWidth = 1.8 * (1 - p);
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(f.x, f.y - 4); ctx.lineTo(f.tx, f.ty - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(f.x, f.y + 4); ctx.lineTo(f.tx, f.ty + 4); ctx.stroke();
    ctx.restore();
    return true;
  }
  return false;
}

/** 키보드 Shift / Space 대시 & HUD 대시 버튼 바인딩 */
function v2EnsureDashControls() {
  if (!window._v2DashKeyBound) {
    window._v2DashKeyBound = true;
    window.addEventListener('keydown', (ev) => {
      if (ev.repeat) return;
      if (ev.key === 'Shift' || ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') {
        if (typeof G !== 'undefined' && G.state === 'play') {
          v2TriggerDash();
        }
      }
    });
  }
  const ctrl = $('#ctrl');
  if (ctrl && !$('#v2DashBtn')) {
    const b = document.createElement('button');
    b.id = 'v2DashBtn';
    b.type = 'button';
    b.className = 'v2dash-btn';
    b.title = '대시 스텝 (Shift)';
    b.innerHTML = `<img src="${v2Url('ui/dash.png')}" alt=""><span>대시</span><i class="v2dash-cd"></i>`;
    b.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      v2TriggerDash();
    });
    ctrl.appendChild(b);
  }
}

function v2UpdateDashHud() {
  const b = $('#v2DashBtn');
  if (!b || typeof G === 'undefined') return;
  const rem = Math.max(0, V2_ACT.dashCd - (G.time || 0));
  const cdEl = b.querySelector('.v2dash-cd');
  if (rem > 0.02) {
    b.classList.add('cd');
    if (cdEl) cdEl.textContent = rem.toFixed(1);
  } else {
    b.classList.remove('cd');
    if (cdEl) cdEl.textContent = '';
  }
}
