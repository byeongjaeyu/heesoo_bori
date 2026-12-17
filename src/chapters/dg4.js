// ===================== 보스 던전 4 · 7단 웨딩 케이크 대마왕 (12/12) =====================
// 4장 결혼 대작전의 추가금·옵션을 전부 만들어 낸 진짜 주인 「7단 웨딩 케이크 대마왕」.
// 광장 → 웨딩홀 광장 → 보스 문(play/dboss.js). 원래 「4장을 깬 Lv50 희수 4명」이 같이 잡는 보스 (파티는 나중에 — 지금은 혼자).
// 하루 2번 · Lv50 + 4장 1번 클리어 · 자동사냥 불가 · 낮은 확률로 단계 세트 「웨딩 케이크」(전설 5 · 신화 2)



import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, CUT, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const wcTop = () => (G.world.top || 34) + 20;
/** 예고 원 자리들에서 퍽 (반경 r, 피해 배수 k) */
function wcBoom(e, marks, r, k, col) {
  G.shake = 6; sfx('slam');
  for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); }
  if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e);
}
/** 점과 선분 사이 거리 (케이크 커팅 한 줄) */
function wcSegDist(px, py, x, y, a, len) {
  const dx = Math.cos(a), dy = Math.sin(a), t = clamp((px - x) * dx + (py - y) * dy, 0, len);
  return Math.hypot(px - (x + dx * t), py - (y + dy * t));
}
/** 4장 하객들 (하객 입장) */
const WC_GUESTS = ['planner', 'quote', 'addon', 'ribbon', 'flashm', 'camera'];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG4_STORY = [
  { scene: 'wwed', bgm: 'story', init(A) { clearA(A); Object.assign(A, { hee: { x: -24, pose: 'idle', dir: 'down' }, bori: { x: 2, pose: 'sit', face: 1, y: 2 }, hus: { x: 26 }, dark: 0 }); }, delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/dg4.1') },
      { who: 'sys', text: tt('chapters/dg4.2') },
      { who: 'hee', text: tt('chapters/dg4.3'), do() { A_().hee.alert = true; } },
      { who: 'hus', text: tt('chapters/dg4.4') },
      { who: 'hee', text: tt('chapters/dg4.5') },
      { who: 'bori', text: tt('chapters/dg4.6') }] },
  { scene: 'whall', bgm: 'dark', init(A) { A.dark = 0; A.mons = []; A.hee.alert = false; A.hee.x = -40; A.hee.dir = 'right'; A.bori.x = -60; A.hus.x = 30; },
    update(A, dt, t) { A.dark = Math.min(0.65, t / 1.6); if (t > 0.5 && !A.th) { A.th = 1; CUT.light = 1; sfx('thunder'); } if (t > 1.3 && !A.mons.length) { A.mons = [{ type: 'weddingcake', x: 62, y: 0, t0: G.time, sc: 2.2 }]; sfx('boss'); } }, dur: 2.2 },
  { delay: 0.2, lines: [
      { who: 'cake', text: tt('chapters/dg4.7') },
      { who: 'cake', text: tt('chapters/dg4.8') },
      { who: 'hus', text: tt('chapters/dg4.9') },
      { who: 'hee', text: tt('chapters/dg4.10'), do() { A_().hee.shake = true; } },
      { who: 'cake', text: tt('chapters/dg4.11') },
      { who: 'bori', text: tt('chapters/dg4.12') },
      { who: 'hee', text: tt('chapters/dg4.13'), do() { const A = A_(); A.hee.shake = false; A.hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 케이크 커팅(예고 선 → 한 줄 쓱) · 생크림 소용돌이 · 추가금 고지서(5갈래) · 웨딩 행진(2연속 돌진) · 하객 입장(4장 몬스터 호출)
// 2단계(체력 60% 아래, 「2부 드레스로 갈아입을 시간!」): + 부케 폭격(예고 원 여러 개) · 버진로드(가로 줄 3개 — 줄 밖으로) · 웨딩 사진 플래시(보스 둘레 — 멀리 도망)
// 3단계(25% 아래, 「신혼여행 가기 전엔 못 끝내!」): 더 빠르고 꽃가루 소나기(예고 원 비 3초)
const DG4_PATS = [
  ['cut', 'cream', 'invoice', 'march', 'guests'],
  ['bouquet', 'cut', 'aisle', 'cream', 'flash', 'invoice', 'guests'],
  ['petal', 'cut', 'aisle', 'march', 'flash', 'bouquet', 'cream', 'guests']
];
function dgWeddingcake(e, dt, sp) {
  const ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 20, r: 80, col: '#ffb3d9', t: 0, dur: 0.9 });
    bubble(e, ph === 1 ? tt('chapters/dg4.14') : tt('chapters/dg4.15'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 10, sp * (1 + ph * 0.2), dt); e.face = G.P.x > e.x ? -1 : 1; e.hopY = Math.abs(Math.sin(e.t * 3)) * 3;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG4_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0;
      if (pat === 'cut') { e.stT = 0.8 * fast; e.cutA = Math.atan2(G.P.y - e.y, G.P.x - e.x); G.fx.push({ k: 'line', x: e.x, y: e.y, a: e.cutA, len: 340, w: 24, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/dg4.16'), tt('chapters/dg4.17')]), 1); }
      if (pat === 'cream') { e.stT = 2.6; e.sa = rand(0, 6.28); bubble(e, tt('chapters/dg4.18'), 1.1); }
      if (pat === 'invoice') { e.stT = 0.9; bubble(e, tt('chapters/dg4.19'), 1); const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x); for (let i = -2; i <= 2; i++) shootAt(e, 'ticket', a0 + i * 0.24, 115 + ph * 15); }
      if (pat === 'march') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg4.20')); }
      if (pat === 'guests') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(WC_GUESTS), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), wcTop(), G.world.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg4.21'), 1.3); }
      if (pat === 'bouquet') { e.stT = 1.3 * fast; e.marks = []; for (let i = 0; i < 5 + ph * 2; i++) { const m = { x: clamp(G.P.x + rand(-90, 90), 30, G.world.W - 30), y: clamp(G.P.y + rand(-70, 70), wcTop(), G.world.H - 30) }; e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: e.stT }); } bubble(e, tt('chapters/dg4.22'), 1.1); }
      if (pat === 'aisle') { e.stT = 1.4 * fast; const y0 = clamp(G.P.y, wcTop() + 20, G.world.H - 50); e.rows = [y0, clamp(y0 - 80, wcTop() + 20, G.world.H - 50), clamp(y0 + 80, wcTop() + 20, G.world.H - 50)];
        for (const y of e.rows) G.fx.push({ k: 'line', x: 20, y, a: 0, len: G.world.W - 40, w: 40, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg4.23'), 1.2); }
      if (pat === 'flash') { e.stT = 1.5 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 10, r: 130, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg4.24'), 1.4); }
      if (pat === 'petal') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg4.25'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 18)) * 4;
    if (dashStep(e, 330 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'cut' && e.stT <= 0 && e.cutA != null) { const a = e.cutA; e.cutA = null; G.shake = 6; sfx('slam');
    for (let i = 1; i <= 6; i++) burst(e.x + Math.cos(a) * i * 50, e.y + Math.sin(a) * i * 50, '#fff6fb', 4, 60);
    if (wcSegDist(G.P.x, G.P.y, e.x, e.y, a, 340) < 17) hurtPlayer(e.atk * 2.4, e); }
  if (e.st === 'cream') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.12 - ph * 0.02; e.sa += 0.38; shootAt(e, 'heart', e.sa, 90); shootAt(e, 'heart', e.sa + Math.PI, 90); if (ph > 1) shootAt(e, 'heart', e.sa + Math.PI / 2, 80); } }
  if (e.st === 'bouquet' && e.stT <= 0 && e.marks) { const m = e.marks; e.marks = null; wcBoom(e, m, 30, 1.5, '#ffb3d9'); }
  if (e.st === 'aisle' && e.stT <= 0) { G.shake = 7; sfx('slam'); for (const y of e.rows || []) burst(G.P.x, y, '#fff6fb', 12, 120); if ((e.rows || []).some(y => Math.abs(G.P.y - y) < 20)) hurtPlayer(e.atk * 2.2, e); }
  if (e.st === 'flash' && e.stT <= 0) { G.shake = 9; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 10, r: 130, col: '#ffffff', t: 0, dur: 0.4 }); burst(e.x, e.y - 10, '#ffd84a', 24, 160); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 10)) < 130) hurtPlayer(e.atk * 2.6, e); }
  if (e.st === 'petal') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.3; const m = { x: clamp(G.P.x + rand(-70, 70), 30, G.world.W - 30), y: clamp(G.P.y + rand(-60, 60), wcTop(), G.world.H - 30) }; G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; wcBoom(e, [m], 30, 1.5, '#f28cc0'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; }
}

regDungeon({
  id: 'wed', ch: 4, lv: 50, chNeed: 4, map: 12, tries: 2, time: 300, L: 26,
  name: tt('chapters/dg4.26'), boss: 'weddingcake', region: tt('chapters/dg4.27'), party: tt('chapters/dg4.28'),
  desc: tt('chapters/dg4.29'),
  // 4인 기준 능력치 — 12/12 시뮬레이션(자동 전투, 5분): 테브급 혼자 약 20% · 원조희수급 약 260초(9,000만이면 89%로 실패) · 이신모찌급 약 180초
  stat: { hp: 70000000, atk: 3000, def: 180, pct: 0.07 }, // 12/14 공격은 최대 HP 비례 (한 대 = 7%)
  reward: { gold: 800000, stones: 240, first: 800 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg */
  drop: { imm: 0.005, myth: 0.01, leg: 0.04 }, // 12/15 불멸 0.5% (4번 던전부터 — 4번 < 5번 < 6번)
  story: DG4_STORY,
  mons: {
    weddingcake: { name: tt('chapters/dg4.26'), spr: 'weddingcake', scale: 3.4, crown: 1, hp: 70000000, atk: 3000, def: 180, spd: 34, xp: 380000, gold: [40000, 48000], r: 27, ai: 'weddingcake', boss: 1, col: '#ffb3d9', drops: [] }
  },
  ai: { weddingcake: dgWeddingcake },
  items: {
    wc_knife: { slot: 'weapon', name: tt('chapters/dg4.30'), rar: 4, atk: 78, crit: 0.09, icon: 'knife', tier: 7, w: { reach: 30, arc: 150, mul: 1.12, rate: 2.0, kb: 120, style: 'swing' }, desc: tt('chapters/dg4.31') },
    wc_dress: { slot: 'armor', name: tt('chapters/dg4.32'), rar: 4, def: 44, hp: 460, color: '#fff6fb', icon: 'dress', tier: 7, desc: tt('chapters/dg4.33') },
    wc_tiara: { slot: 'hat', name: tt('chapters/dg4.34'), rar: 3, def: 15, mp: 95, crit: 0.065, color: '#ffd84a', icon: 'hat', tier: 4, desc: tt('chapters/dg4.35') },
    wc_heel: { slot: 'shoes', name: tt('chapters/dg4.36'), rar: 3, spd: 0.3, def: 9, color: '#fff6e0', icon: 'shoes', tier: 4, desc: tt('chapters/dg4.37') },
    wc_bag: { slot: 'bag', name: tt('chapters/dg4.38'), rar: 3, atk: 12, mp: 80, crit: 0.06, color: '#f0d8a8', icon: 'handbag', tier: 4, desc: tt('chapters/dg4.39') },
    wc_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg4.40'), rar: 3, atk: 15, crit: 0.06, hp: 105, cd: 0.21, color: '#ff9fa8', icon: 'lens', tier: 4, desc: tt('chapters/dg4.41') },
    wc_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg4.42'), rar: 3, atk: 29, def: 14, aspd: 0.09, color: '#fff6fb', icon: 'glove', tier: 4, desc: tt('chapters/dg4.43') },
    // 불멸 (12/15): 세트 조각 자리(base)로 같이 셈 — 4번 던전 불멸이 가장 약하고 5번·6번으로 갈수록 셈
    // 불멸 「평생 서약」 세트 (12/17 사용자 「불멸을 세트로 — 4번에선 옷, 5번부턴 다른 부위」): 4번 던전 = 옷·신발
    pv_dress: { slot: 'armor', name: tt('chapters/dg4.52'), rar: 6, ims: 'pv', def: 70, hp: 760, crit: 0.04, color: '#fff1c8', icon: 'dress', tier: 8, desc: tt('chapters/dg4.53') },
    pv_heel: { slot: 'shoes', name: tt('chapters/dg4.54'), rar: 6, ims: 'pv', def: 16, spd: 0.42, crit: 0.03, color: '#ffe08a', icon: 'shoes', tier: 8, desc: tt('chapters/dg4.55') }
  },
  book: { k: 'dg_wed', name: tt('chapters/dg4.44'), txt: tt('chapters/dg4.45'), mul: 1.07 },
  eqSets: [{ k: 'wc_set', name: tt('chapters/dg4.46'), ids: ['wc_knife', 'wc_dress', 'wc_tiara', 'wc_heel', 'wc_bag', 'wc_lens', 'wc_glove'],
    tiers: [[2, { atk: 0.09 }], [3, { def: 0.14 }], [5, { cd: 0.4, boss: 0.22 }], [7, { atk: 0.16, hp: 0.16, boss: 0.22 }]],
    tierTxt: [tt('chapters/dg4.47'), tt('chapters/dg4.48'), tt('chapters/dg4.49'), tt('chapters/dg4.50')],
    txt: tt('chapters/dg4.51') },
    { k: 'pv_set', imm: 1, name: tt('chapters/dg4.56'), ids: ['pv_ring', 'pv_dress', 'pv_tiara', 'pv_heel', 'pv_bag', 'pv_lens', 'pv_glove'],
      tiers: [[2, { atk: 0.12 }], [3, { def: 0.2 }], [5, { cd: 0.55, boss: 0.3 }], [7, { atk: 0.25, hp: 0.25, boss: 0.35 }]],
      tierTxt: [tt('chapters/dg4.57'), tt('chapters/dg4.58'), tt('chapters/dg4.59'), tt('chapters/dg4.60')],
      txt: tt('chapters/dg4.61') }]
});
