// ===================== 보스 던전 5 · 오빠 코골이 대마왕 (12/14) =====================
// 신혼여행 다녀온 뒤로 밤마다 희수의 꿀잠을 빼앗는 오빠의 코골이가 꿈속에서 대마왕이 됨.
// 광장 → 꿈나라 광장 → 보스 문(play/dboss.js). 원래 「5장을 깬 Lv50 희수 4명」이 같이 잡는 보스 (파티는 나중에 — 지금은 혼자).
// 하루 2번 · Lv50 + 5장 1번 클리어 · 자동사냥 불가 · 3번 던전부터 보스 공격은 최대 HP 비례(%) 피해(stat.pct, play/player.js hurtPlayer)
// 낮은 확률로 단계 세트 「꿀잠」(전설 5 · 신화 2)



import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, CUT, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const snTop = () => (G.world.top || 34) + 20;
/** 예고 원 자리들에서 퐁 (반경 r, 피해 배수 k) */
function snBoom(e, marks, r, k, col) {
  G.shake = 6; sfx('slam');
  for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); }
  if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e);
}
/** 5장 꿈속 친구들 (양 대신 꿈 조각들 호출) */
const SN_DREAM = ['shadowkid', 'dust', 'bobber', 'moth', 'kite', 'nightshade'];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG5_STORY = [
  { scene: 'kroom', bgm: 'story', init(A) { clearA(A); Object.assign(A, { bed: true, husSleep: { x: 26 }, lampOff: true, dim: 0.7, zzz: true }); },
    update(A, dt) { if (A.sleepy) { A.dream = Math.min(1, (A.dream || 0) + dt * 0.3); } }, delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/dg5.1') },
      { who: 'sys', text: tt('chapters/dg5.2') },
      { who: 'hee', text: tt('chapters/dg5.3') },
      { who: 'hus', text: tt('chapters/dg5.4') },
      { who: 'hee', text: tt('chapters/dg5.5'), do() { const A = A_(); A.sleepy = true; } },
      { who: 'sys', text: tt('chapters/dg5.6') }] },
  { dur: 1.2, update(A, dt) { A.dream = 1; A.haze = Math.min(1, (A.haze || 0) + dt * 0.9); } },
  { scene: 'kdream', bgm: 'dark', init(A) { clearA(A); Object.assign(A, { hee: { x: -30, y: -6, pose: 'idle', dir: 'right' }, bori: { x: -54, pose: 'sit', face: 1, y: 2 }, dream: 1, haze: 1, mons: [] }); },
    update(A, dt, t) { A.haze = Math.max(0, A.haze - dt * 0.8); if (t > 0.6 && !A.th) { A.th = 1; CUT.light = 1; sfx('thunder'); } if (t > 1.2 && !A.mons.length) { A.mons = [{ type: 'snorer', x: 54, y: 0, t0: G.time, sc: 2.2 }]; sfx('boss'); } }, dur: 2.0 },
  { delay: 0.2, lines: [
      { who: 'snorer', text: tt('chapters/dg5.7') },
      { who: 'snorer', text: tt('chapters/dg5.8') },
      { who: 'bori', text: tt('chapters/dg5.9') },
      { who: 'snorer', text: tt('chapters/dg5.10') },
      { who: 'hee', text: tt('chapters/dg5.11'), do() { A_().hee.shake = true; } },
      { who: 'hee', text: tt('chapters/dg5.12'), do() { const A = A_(); A.hee.shake = false; A.hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 코골이 음파(보스 둘레 쿵 — 멀리) · Zzz 소용돌이 · 베개 던지기(5갈래) · 뒤척이기(2연속 굴러오기) · 꿈 조각 호출(5장 몬스터)
// 2단계(체력 60% 아래, 「잠꼬대 모드!」): + 베개 폭격(예고 원 여러 개) · 이불 뺏기(가로 줄 3개 — 줄 밖으로) · 무호흡 큰 숨(보스 둘레 150 — 더 멀리)
// 3단계(25% 아래, 「알람 따위 안 들려!!」): 더 빠르고 악몽 소나기(예고 원 비 3초)
const DG5_PATS = [
  ['snore', 'zzz', 'pillow', 'roll', 'dream'],
  ['pillowrain', 'snore', 'blanket', 'zzz', 'apnea', 'pillow', 'dream'],
  ['nightmare', 'snore', 'blanket', 'roll', 'apnea', 'pillowrain', 'zzz', 'dream']
];
function dgSnorer(e, dt, sp) {
  const ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 20, r: 80, col: '#b9a8ff', t: 0, dur: 0.9 });
    bubble(e, ph === 1 ? tt('chapters/dg5.13') : tt('chapters/dg5.14'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 10, sp * (1 + ph * 0.2), dt); e.face = G.P.x > e.x ? -1 : 1; e.hopY = Math.abs(Math.sin(e.t * 2)) * 4;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG5_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0;
      if (pat === 'snore') { e.stT = 1.1 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 10, r: 95, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/dg5.15'), tt('chapters/dg5.16')]), 1); }
      if (pat === 'zzz') { e.stT = 2.6; e.sa = rand(0, 6.28); bubble(e, tt('chapters/dg5.17'), 1.1); }
      if (pat === 'pillow') { e.stT = 0.9; bubble(e, tt('chapters/dg5.18'), 1); const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x); for (let i = -2; i <= 2; i++) shootAt(e, 'pebble', a0 + i * 0.24, 115 + ph * 15); }
      if (pat === 'roll') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg5.19')); }
      if (pat === 'dream') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(SN_DREAM), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), snTop(), G.world.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg5.20'), 1.3); }
      if (pat === 'pillowrain') { e.stT = 1.3 * fast; e.marks = []; for (let i = 0; i < 5 + ph * 2; i++) { const m = { x: clamp(G.P.x + rand(-90, 90), 30, G.world.W - 30), y: clamp(G.P.y + rand(-70, 70), snTop(), G.world.H - 30) }; e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: e.stT }); } bubble(e, tt('chapters/dg5.21'), 1.1); }
      if (pat === 'blanket') { e.stT = 1.4 * fast; const y0 = clamp(G.P.y, snTop() + 20, G.world.H - 50); e.rows = [y0, clamp(y0 - 80, snTop() + 20, G.world.H - 50), clamp(y0 + 80, snTop() + 20, G.world.H - 50)];
        for (const y of e.rows) G.fx.push({ k: 'line', x: 20, y, a: 0, len: G.world.W - 40, w: 40, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg5.22'), 1.2); }
      if (pat === 'apnea') { e.stT = 1.7 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 10, r: 150, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg5.23'), 1.6); }
      if (pat === 'nightmare') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg5.24'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 18)) * 4;
    if (dashStep(e, 320 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'snore' && e.stT <= 0 && !e.done1) { e.done1 = 1; G.shake = 8; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 10, r: 95, col: '#b9a8ff', t: 0, dur: 0.4 }); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 10)) < 95) hurtPlayer(e.atk * 2.0, e); }
  if (e.st === 'zzz') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.12 - ph * 0.02; e.sa += 0.36; shootAt(e, 'zzz', e.sa, 85); shootAt(e, 'zzz', e.sa + Math.PI, 85); if (ph > 1) shootAt(e, 'zzz', e.sa + Math.PI / 2, 75); } }
  if (e.st === 'pillowrain' && e.stT <= 0 && e.marks) { const m = e.marks; e.marks = null; snBoom(e, m, 30, 1.5, '#fff6e0'); }
  if (e.st === 'blanket' && e.stT <= 0) { G.shake = 7; sfx('slam'); for (const y of e.rows || []) burst(G.P.x, y, '#b9a8ff', 12, 120); if ((e.rows || []).some(y => Math.abs(G.P.y - y) < 20)) hurtPlayer(e.atk * 2.2, e); }
  if (e.st === 'apnea' && e.stT <= 0 && !e.done1) { e.done1 = 1; G.shake = 10; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 10, r: 150, col: '#e8e0ff', t: 0, dur: 0.45 }); burst(e.x, e.y - 10, '#b9a8ff', 26, 170); bubble(e, tt('chapters/dg5.25'), 1.2); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 10)) < 150) hurtPlayer(e.atk * 2.8, e); }
  if (e.st === 'nightmare') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.3; const m = { x: clamp(G.P.x + rand(-70, 70), 30, G.world.W - 30), y: clamp(G.P.y + rand(-60, 60), snTop(), G.world.H - 30) }; G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; snBoom(e, [m], 30, 1.5, '#6a4cc0'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; e.done1 = 0; }
}

regDungeon({
  id: 'snore', ch: 5, lv: 50, chNeed: 5, map: 19, tries: 2, time: 300, L: 30,
  name: tt('chapters/dg5.26'), boss: 'snorer', region: tt('chapters/dg5.27'), party: tt('chapters/dg5.28'),
  desc: tt('chapters/dg5.29'),
  // 4인 기준 능력치 · 공격은 최대 HP 비례(pct: 기본 한 대 = 최대 HP 8%) — 12/14 시뮬레이션은 CLAUDE.md 참고
  stat: { hp: 90000000, atk: 3600, def: 220, pct: 0.08 },
  reward: { gold: 3000000, stones: 300, first: 1000 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg */
  drop: { imm: 0.02, myth: 0.01, leg: 0.04 }, // 불멸 2% (12/25 사용자, 예전 0.5%). (4번 < 5번 < 6번)
  story: DG5_STORY,
  mons: {
    snorer: { name: tt('chapters/dg5.26'), spr: 'snorer', scale: 3.4, crown: 1, hp: 90000000, atk: 3600, def: 220, spd: 32, xp: 500000, gold: [50000, 60000], r: 27, ai: 'snorer', boss: 1, col: '#b9a8ff', drops: [] }
  },
  ai: { snorer: dgSnorer },
  items: {
    sn_pillow: { slot: 'weapon', name: tt('chapters/dg5.30'), rar: 4, atk: 86, crit: 0.09, icon: 'pillow', tier: 7, w: { reach: 110, arc: 0, mul: 1.15, rate: 2.1, kb: 70, style: 'throw' }, desc: tt('chapters/dg5.31') },
    sn_pajama: { slot: 'armor', name: tt('chapters/dg5.32'), rar: 4, def: 48, hp: 500, color: '#c8c0ff', icon: 'jacket', tier: 7, desc: tt('chapters/dg5.33') },
    sn_cap: { slot: 'hat', name: tt('chapters/dg5.34'), rar: 3, def: 16, mp: 100, crit: 0.07, color: '#3a3570', icon: 'hat', tier: 4, desc: tt('chapters/dg5.35') },
    sn_slipper: { slot: 'shoes', name: tt('chapters/dg5.36'), rar: 3, spd: 0.32, def: 10, color: '#fff0f6', icon: 'shoes', tier: 4, desc: tt('chapters/dg5.37') },
    sn_bag: { slot: 'bag', name: tt('chapters/dg5.38'), rar: 3, atk: 13, mp: 85, crit: 0.065, color: '#f6f2e8', icon: 'bag', tier: 4, desc: tt('chapters/dg5.39') },
    sn_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg5.40'), rar: 3, atk: 16, crit: 0.065, hp: 110, cd: 0.22, color: '#9a7cff', icon: 'lens', tier: 4, desc: tt('chapters/dg5.41') },
    sn_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg5.42'), rar: 3, atk: 31, def: 15, aspd: 0.095, color: '#b9a8ff', icon: 'glove', tier: 4, desc: tt('chapters/dg5.43') },
    // 불멸 (12/15): 4번 던전 불멸보다 셈
    // 불멸 「평생 서약」 세트: 5번 던전 = 모자·장갑·렌즈
    pv_tiara: { slot: 'hat', name: tt('chapters/dg5.52'), rar: 6, ims: 'pv', def: 26, mp: 160, crit: 0.1, color: '#fffaf0', icon: 'veil', tier: 8, desc: tt('chapters/dg5.53') },
    pv_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg5.54'), rar: 6, ims: 'pv', atk: 52, def: 24, aspd: 0.15, color: '#fff6e0', icon: 'glove', tier: 8, desc: tt('chapters/dg5.55') },
    pv_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg5.56'), rar: 6, ims: 'pv', atk: 27, crit: 0.1, hp: 200, cd: 0.38, color: '#ffc8e8', icon: 'lens', tier: 8, desc: tt('chapters/dg5.57') }
  },
  book: { k: 'dg_snore', name: tt('chapters/dg5.44'), txt: tt('chapters/dg5.45'), mul: 1.08 },
  eqSets: [{ k: 'sn_set', name: tt('chapters/dg5.46'), ids: ['sn_pillow', 'sn_pajama', 'sn_cap', 'sn_slipper', 'sn_bag', 'sn_lens', 'sn_glove'],
    tiers: [[2, { atk: 0.1 }], [3, { def: 0.16 }], [5, { cd: 0.45, boss: 0.25 }], [7, { atk: 0.18, hp: 0.18, boss: 0.25 }]],
    tierTxt: [tt('chapters/dg5.47'), tt('chapters/dg5.48'), tt('chapters/dg5.49'), tt('chapters/dg5.50')],
    txt: tt('chapters/dg5.51') }]
});
