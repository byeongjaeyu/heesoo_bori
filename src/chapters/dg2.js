// ===================== 보스 던전 2 · 전설의 대왕 돌돔 (12/10) =====================
// 2장 바다낚시터 물고기들을 키운 진짜 주인 「전설의 대왕 돌돔」. 광장 → 바다낚시터 광장 → 보스 문(play/dboss.js)으로 들어감.
// 원래 「2장을 깬 Lv50 희수 4명」이 같이 잡는 보스 (파티는 나중에 — 지금은 혼자, 4인 기준 체력·공격 그대로). 하루 2번 · Lv50 + 2장 1번 클리어 · 자동사냥 불가.
// 낮은 확률로 단계 세트 장비 「돌돔 줄무늬」(전설 5 · 신화 2) — 끼는 개수마다 공격·방어·치명 피해·보스 피해



import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, CUT, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const sbTop = () => (G.world.top || 34) + 20;
/** 예고 원 위치들에서 첨벙 (반경 r, 피해 배수 k) */
function sbSplash(e, marks, r, k, col) {
  G.shake = 6; sfx('slam');
  for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); }
  if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e);
}
/** 2장 물고기 친구들 (떼로 몰려오기) */
const SB_SCHOOL = ['bream', 'stripe', 'bass', 'rockfish', 'shrimp'];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG2_STORY = [
  { scene: 'seaN', bgm: 'story', init(A) { clearA(A); Object.assign(A, { hee: { x: -20, pose: 'idle', dir: 'down' }, bori: { x: 2, pose: 'sit', face: 1, y: 2 }, dark: 0 }); }, delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/dg2.1') },
      { who: 'sys', text: tt('chapters/dg2.2') },
      { who: 'hee', text: tt('chapters/dg2.3'), do() { A_().hee.alert = true; } },
      { who: 'bori', text: tt('chapters/dg2.4') }] },
  { scene: 'rocks', bgm: 'dark', init(A) { A.dark = 0; A.mons = []; A.hee.alert = false; A.hee.x = -40; A.hee.dir = 'right'; A.bori.x = -60; A.hus = { x: 26, rodUp: true }; },
    update(A, dt, t) { A.dark = Math.min(0.7, t / 1.6); if (t > 0.5 && !A.th) { A.th = 1; CUT.light = 1; sfx('thunder'); } if (t > 1.3 && !A.mons.length) { A.mons = [{ type: 'kingbream', x: 60, y: 0, t0: G.time, sc: 2.4 }]; sfx('boss'); } }, dur: 2.2 },
  { delay: 0.2, lines: [
      { who: 'hus', text: tt('chapters/dg2.5') },
      { who: 'kingbream', text: tt('chapters/dg2.6') },
      { who: 'kingbream', text: tt('chapters/dg2.7') },
      { who: 'hee', text: tt('chapters/dg2.8'), do() { A_().hee.shake = true; } },
      { who: 'hee', text: tt('chapters/dg2.9') },
      { who: 'kingbream', text: tt('chapters/dg2.10') },
      { who: 'bori', text: tt('chapters/dg2.11') },
      { who: 'hee', text: tt('chapters/dg2.12'), do() { const A = A_(); A.hee.shake = false; A.hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 갯바위 박치기 2연속 · 줄무늬 물대포 소용돌이 · 그물 던지기(맞으면 끌려감) · 물고기 떼 호출
// 2단계(체력 60% 아래, 줄무늬가 빛남): + 밀물(가로 띠 2개 — 띠 밖으로) · 큰 파도(보스 둘레 — 멀리 도망)
// 3단계(25% 아래, 폭풍): 더 빠르고 소나기 물기둥(예고 원 비 3초)
const DG2_PATS = [
  ['charge', 'spin', 'net', 'school'],
  ['tide', 'charge', 'net', 'wave', 'spin', 'school'],
  ['storm', 'tide', 'charge', 'wave', 'net', 'spin', 'school']
];
function dgKingbream(e, dt, sp) {
  const ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 20, r: 80, col: '#6fb8ff', t: 0, dur: 0.9 });
    bubble(e, ph === 1 ? tt('chapters/dg2.13') : tt('chapters/dg2.14'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 10, sp * (1 + ph * 0.2), dt); e.face = G.P.x > e.x ? -1 : 1; e.hopY = Math.abs(Math.sin(e.t * 3)) * 3;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG2_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0;
      if (pat === 'charge') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg2.15')); }
      if (pat === 'spin') { e.stT = 2.6; e.sa = rand(0, 6.28); bubble(e, tt('chapters/dg2.16'), 1.1); }
      if (pat === 'net') { e.stT = 1.1 * fast; e.netAt = { x: G.P.x, y: G.P.y }; G.fx.push({ k: 'circle', x: G.P.x, y: G.P.y, r: 46, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/dg2.17'), tt('chapters/dg2.18')]), 1.1); }
      if (pat === 'school') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(SB_SCHOOL), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), sbTop(), G.world.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg2.19'), 1.3); }
      if (pat === 'tide') { e.stT = 1.4 * fast; const y0 = clamp(G.P.y, sbTop() + 30, G.world.H - 60); e.rows = [y0, clamp(y0 + (Math.random() < 0.5 ? -110 : 110), sbTop() + 30, G.world.H - 60)];
        for (const y of e.rows) G.fx.push({ k: 'line', x: 20, y, a: 0, len: G.world.W - 40, w: 56, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg2.20'), 1.2); }
      if (pat === 'wave') { e.stT = 1.5 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 10, r: 130, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg2.21'), 1.4); }
      if (pat === 'storm') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg2.22'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 18)) * 4;
    if (dashStep(e, 320 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'spin') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.12 - ph * 0.02; e.sa += 0.38; shootAt(e, 'water', e.sa, 90); shootAt(e, 'water', e.sa + Math.PI, 90); if (ph > 1) shootAt(e, 'water', e.sa + Math.PI / 2, 80); } }
  if (e.st === 'net' && e.stT <= 0 && e.netAt) { const m = e.netAt; e.netAt = null; sbSplash(e, [m], 46, 1.4, '#c8d2dc');
    if (Math.hypot(G.P.x - m.x, G.P.y - m.y) < 46) { e.st = 'reel'; e.stT = 0.9; bubble(G.P, tt('chapters/dg2.23'), 1); } }
  if (e.st === 'reel') { const d = Math.hypot(e.x - G.P.x, e.y - G.P.y) || 1; if (d > e.r) { const k = 110 * dt; G.P.x += (e.x - G.P.x) / d * k; G.P.y += (e.y - G.P.y) / d * k; } }
  if (e.st === 'tide' && e.stT <= 0) { G.shake = 7; sfx('slam'); for (const y of e.rows || []) burst(G.P.x, y, '#6fb8ff', 12, 120); if ((e.rows || []).some(y => Math.abs(G.P.y - y) < 28)) hurtPlayer(e.atk * 2.2, e); }
  if (e.st === 'wave' && e.stT <= 0) { G.shake = 9; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 10, r: 130, col: '#d6f0ff', t: 0, dur: 0.4 }); burst(e.x, e.y - 10, '#6fb8ff', 24, 160); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 10)) < 130) hurtPlayer(e.atk * 2.6, e); }
  if (e.st === 'storm') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.32; const m = { x: clamp(G.P.x + rand(-70, 70), 30, G.world.W - 30), y: clamp(G.P.y + rand(-60, 60), sbTop(), G.world.H - 30) }; G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; sbSplash(e, [m], 30, 1.5, '#3a6ac0'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; }
}

regDungeon({
  id: 'sea', ch: 2, lv: 50, chNeed: 2, map: 7, tries: 2, time: 300, L: 14,
  name: tt('chapters/dg2.24'), boss: 'kingbream', region: tt('chapters/dg2.25'), party: tt('chapters/dg2.26'),
  desc: tt('chapters/dg2.27'),
  // 4인 기준 능력치 — 12/10 시뮬레이션(자동 전투, 5분): 2장 막 깬 Lv50(+18~20 전설·신화) 혼자 30% · 테브급 93% → 2장 클리어급 4명이면 약 4분.
  // 원조희수급 약 60초 · 이신모찌급 약 40초 (상위권은 혼자도 깸)
  stat: { hp: 14000000, atk: 1500, def: 100 },
  reward: { gold: 1000000, stones: 120, first: 400 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg */
  drop: { myth: 0.01, leg: 0.04 },
  story: DG2_STORY,
  mons: {
    kingbream: { name: tt('chapters/dg2.24'), spr: 'kingbream', scale: 4.4, crown: 1, hp: 14000000, atk: 1500, def: 100, spd: 34, xp: 160000, gold: [20000, 24000], r: 28, ai: 'kingbream', boss: 1, col: '#c8d2dc', drops: [] }
  },
  ai: { kingbream: dgKingbream },
  items: {
    sb_rod: { slot: 'weapon', name: tt('chapters/dg2.28'), rar: 4, atk: 62, crit: 0.07, icon: 'rod', tier: 7, w: { reach: 32, arc: 150, mul: 1.05, rate: 2.4, kb: 110, style: 'swing' }, desc: tt('chapters/dg2.29') },
    sb_suit: { slot: 'armor', name: tt('chapters/dg2.30'), rar: 4, def: 36, hp: 380, color: '#e9edf2', icon: 'jacket', tier: 7, desc: tt('chapters/dg2.31') },
    sb_hat: { slot: 'hat', name: tt('chapters/dg2.32'), rar: 3, def: 13, mp: 85, crit: 0.055, color: '#e9edf2', icon: 'hat', tier: 4, desc: tt('chapters/dg2.33') },
    sb_shoes: { slot: 'shoes', name: tt('chapters/dg2.34'), rar: 3, spd: 0.25, def: 7, color: '#3a4250', icon: 'boots', tier: 4, desc: tt('chapters/dg2.35') },
    sb_bag: { slot: 'bag', name: tt('chapters/dg2.36'), rar: 3, atk: 10, mp: 70, crit: 0.05, color: '#c8d2dc', icon: 'bag', tier: 4, desc: tt('chapters/dg2.37') },
    sb_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg2.38'), rar: 3, atk: 13, crit: 0.05, hp: 95, cd: 0.19, color: '#3a6ac0', icon: 'lens', tier: 4, desc: tt('chapters/dg2.39') },
    sb_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg2.40'), rar: 3, atk: 25, def: 12, aspd: 0.08, color: '#3a4250', icon: 'glove', tier: 4, desc: tt('chapters/dg2.41') }
  },
  book: { k: 'dg_sea', name: tt('chapters/dg2.42'), txt: tt('chapters/dg2.43'), mul: 1.05 },
  eqSets: [{ k: 'sb_set', name: tt('chapters/dg2.44'), ids: ['sb_rod', 'sb_suit', 'sb_hat', 'sb_shoes', 'sb_bag', 'sb_lens', 'sb_glove'],
    tiers: [[2, { atk: 0.07 }], [3, { def: 0.1 }], [5, { cd: 0.3, boss: 0.18 }], [7, { atk: 0.12, hp: 0.12, boss: 0.18 }]],
    tierTxt: [tt('chapters/dg2.45'), tt('chapters/dg2.46'), tt('chapters/dg2.47'), tt('chapters/dg2.48')],
    txt: tt('chapters/dg2.49') }]
});
