// ===================== 보스 던전 1 · 에버랜드 본체 (12/7) =====================
// 1장 에버랜드에 몬스터를 쏟아낸 진짜 주인 「보랏빛 마스코트」. 스테이지와 따로 — 광장 → 에버랜드 광장 → 보스 문(play/dboss.js)으로 들어감.
// 원래 「레벨 30 희수 4명」이 같이 잡는 보스 (파티는 나중에 — 지금은 혼자, 4인 기준 체력·공격 그대로). 하루 2번 · Lv30 · 자동사냥 불가.
// 낮은 확률로 단계 세트 장비(전설 5 · 신화 2) — 끼는 개수마다 공격·방어·치명 피해·보스 피해



import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, CUT, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const dgTop = () => (G.world.top || 34) + 20;
/** 예고 원 위치들에서 쾅 (반경 r, 피해 배수 k) */
function dgBoom(e, marks, r, k, col) {
  G.shake = 6; sfx('slam');
  for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); }
  if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e);
}
/** 1장 몬스터 친구들 (퍼레이드 호출) */
const DG_PARADE = ['clown', 'coaster', 'soldier', 'bear', 'horse', 'balloon'];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG1_STORY = [
  { scene: 'park', bgm: 'story', init(A) { clearA(A); Object.assign(A, { hee: { x: -20, pose: 'idle', dir: 'down' }, bori: { x: 2, pose: 'sit', face: 1, y: 2 }, dark: 0 }); }, delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/dg1.1') },
      { who: 'sys', text: tt('chapters/dg1.2') },
      { who: 'hee', text: tt('chapters/dg1.3') },
      { who: 'bori', text: tt('chapters/dg1.4') }] },
  { scene: 'gate', bgm: 'dark', init(A) { A.dark = 0; A.mons = []; A.hee.x = -40; A.hee.dir = 'right'; A.bori.x = -60; },
    update(A, dt, t) { A.dark = Math.min(1, t / 1.4); if (t > 0.5 && !A.th) { A.th = 1; CUT.light = 1; sfx('thunder'); } if (t > 1.3 && !A.mons.length) { A.mons = [{ type: 'mascot', x: 46, y: 4, t0: G.time, sc: 2.2 }]; sfx('boss'); } }, dur: 2.2 },
  { delay: 0.2, lines: [
      { who: 'master', text: tt('chapters/dg1.5') },
      { who: 'master', text: tt('chapters/dg1.6') },
      { who: 'master', text: tt('chapters/dg1.7') },
      { who: 'hee', text: tt('chapters/dg1.8'), do() { A_().hee.alert = true; } },
      { who: 'master', text: tt('chapters/dg1.9') },
      { who: 'hee', text: tt('chapters/dg1.10'), do() { A_().hee.shake = true; } },
      { who: 'bori', text: tt('chapters/dg1.11') },
      { who: 'hee', text: tt('chapters/dg1.12'), do() { const A = A_(); A.hee.shake = false; A.hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 풍선 폭격 · 회전컵 3연속 돌진 · 츄러스 소용돌이 · 퍼레이드 호출
// 2단계(체력 60% 아래, 지퍼 반쯤 열림): + 폭주 열차(가로 줄 3개) · 「사진 찍어 줘!」 큰 플래시(보스 둘레 — 멀리 도망)
// 3단계(25% 아래, 본체 등장): 더 빠르고 보랏빛 하늘(예고 원 비 3초)
const DG1_PATS = [
  ['balloons', 'cups', 'churros', 'parade'],
  ['balloons', 'train', 'cups', 'flash', 'churros', 'parade'],
  ['sky', 'train', 'cups', 'flash', 'balloons', 'churros', 'parade']
];
function dgEvmaster(e, dt, sp) {
  const ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 20, r: 80, col: '#b45cff', t: 0, dur: 0.9 });
    bubble(e, ph === 1 ? tt('chapters/dg1.13') : tt('chapters/dg1.14'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 10, sp * (1 + ph * 0.2), dt); e.face = G.P.x > e.x ? -1 : 1; e.hopY = Math.abs(Math.sin(e.t * 3)) * 3;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG1_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0;
      if (pat === 'balloons') { e.stT = 1.2 * fast; const n = 5 + ph * 2; e.marks = []; for (let i = 0; i < n; i++) { const m = { x: clamp(G.P.x + (i ? rand(-100, 100) : 0), 30, G.world.W - 30), y: clamp(G.P.y + (i ? rand(-80, 80) : 0), dgTop(), G.world.H - 30) }; e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 34, t: 0, dur: e.stT }); } bubble(e, choice([tt('chapters/dg1.15'), tt('chapters/dg1.16')]), 1.1); }
      if (pat === 'cups') { e.st = 'tele'; e.dashN = 3; e.stT = 0.6 * fast; aimDash(e, 260, e.r * 1.2, tt('chapters/dg1.17')); }
      if (pat === 'churros') { e.stT = 2.4; e.sa = rand(0, 6.28); bubble(e, tt('chapters/dg1.18'), 1.1); }
      if (pat === 'parade') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(DG_PARADE), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), dgTop(), G.world.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg1.19'), 1.3); }
      if (pat === 'train') { e.stT = 1.2 * fast; const gap = 46; e.rows = [-1, 0, 1].map(k => clamp(G.P.y + k * gap, dgTop(), G.world.H - 30)); for (const y of e.rows) G.fx.push({ k: 'line', x: 30, y, a: 0, len: G.world.W - 60, w: 20, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg1.20'), 1.2); }
      if (pat === 'flash') { e.stT = 1.5 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 10, r: 120, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg1.21'), 1.4); }
      if (pat === 'sky') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg1.22'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'balloons' && e.stT <= 0) dgBoom(e, e.marks || [], 34, 1.8, '#b45cff');
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 18)) * 4;
    if (dashStep(e, 300 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 260, e.r * 1.2); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'churros') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.13 - ph * 0.02; e.sa += 0.42; shootAt(e, 'churro', e.sa, 80); if (ph) shootAt(e, 'churro', e.sa + Math.PI, 80); if (ph > 1) shootAt(e, 'confetti', e.sa + Math.PI / 2, 70); } }
  if (e.st === 'train' && e.stT <= 0) { G.shake = 7; sfx('slam'); for (const y of e.rows || []) burst(G.P.x, y, '#e8414f', 10, 110); if ((e.rows || []).some(y => Math.abs(G.P.y - y) < 14)) hurtPlayer(e.atk * 2.2, e); }
  if (e.st === 'flash' && e.stT <= 0) { G.shake = 9; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 10, r: 120, col: '#fffbe0', t: 0, dur: 0.4 }); burst(e.x, e.y - 10, '#ffffff', 24, 160); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 10)) < 120) hurtPlayer(e.atk * 2.6, e); }
  if (e.st === 'sky') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.35; const m = { x: clamp(G.P.x + rand(-70, 70), 30, G.world.W - 30), y: clamp(G.P.y + rand(-60, 60), dgTop(), G.world.H - 30) }; G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; dgBoom(e, [m], 30, 1.5, '#7a2fc0'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; }
}

regDungeon({
  id: 'ev', ch: 1, lv: 30, party: tt('chapters/dg1.49'), map: 3, tries: 2, time: 300, L: 9,
  name: tt('chapters/dg1.23'), boss: 'evmaster', region: tt('chapters/dg1.24'),
  desc: tt('chapters/dg1.25'),
  // 4인 기준 능력치 (레벨 30 희수: HP 약 1,500 · 공격 약 200 · 방어 약 130 · 초당 피해 약 1,200 → 4명 약 3분)
  stat: { hp: 800000, atk: 480, def: 60 },
  reward: { gold: 150000, stones: 50, first: 200 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg (12/10 사용자 「드롭률 너무 높아」: 4%·16% + 첫 클리어 확정 → 1%·4%) */
  drop: { myth: 0.01, leg: 0.04 },
  story: DG1_STORY,
  mons: {
    evmaster: { name: tt('chapters/dg1.26'), spr: 'mascot', scale: 3.4, crown: 1, hp: 800000, atk: 480, def: 60, spd: 32, xp: 60000, gold: [9000, 11000], r: 26, ai: 'evmaster', boss: 1, col: '#b45cff', drops: [] }
  },
  ai: { evmaster: dgEvmaster },
  items: {
    ev_baton: { slot: 'weapon', name: tt('chapters/dg1.27'), rar: 4, atk: 54, crit: 0.06, icon: 'cheerstick', tier: 7, w: { reach: 28, arc: 140, mul: 1.05, rate: 2.6, kb: 90, style: 'swing' }, desc: tt('chapters/dg1.28') },
    ev_suit: { slot: 'armor', name: tt('chapters/dg1.29'), rar: 4, def: 31, hp: 320, color: '#9a5ad8', icon: 'jacket', tier: 7, desc: tt('chapters/dg1.30') },
    ev_band: { slot: 'hat', name: tt('chapters/dg1.31'), rar: 3, def: 11, mp: 75, crit: 0.05, color: '#b45cff', icon: 'hat', tier: 4, desc: tt('chapters/dg1.32') },
    ev_boots: { slot: 'shoes', name: tt('chapters/dg1.33'), rar: 3, spd: 0.23, def: 6, color: '#7a2fc0', icon: 'boots', tier: 4, desc: tt('chapters/dg1.34') },
    ev_bag: { slot: 'bag', name: tt('chapters/dg1.35'), rar: 3, atk: 9, mp: 62, crit: 0.045, color: '#ffb3d9', icon: 'handbag', tier: 4, desc: tt('chapters/dg1.36') },
    ev_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg1.37'), rar: 3, atk: 12, crit: 0.046, hp: 85, cd: 0.17, color: '#b45cff', icon: 'lens', tier: 4, desc: tt('chapters/dg1.38') },
    ev_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg1.39'), rar: 3, atk: 23, def: 11, aspd: 0.075, color: '#f4eaff', icon: 'glove', tier: 4, desc: tt('chapters/dg1.40') }
  },
  book: { k: 'dg_ev', name: tt('chapters/dg1.41'), txt: tt('chapters/dg1.42'), mul: 1.04 },
  eqSets: [{ k: 'ev_set', name: tt('chapters/dg1.43'), ids: ['ev_baton', 'ev_suit', 'ev_band', 'ev_boots', 'ev_bag', 'ev_lens', 'ev_glove'],
    tiers: [[2, { atk: 0.06 }], [3, { def: 0.08 }], [5, { cd: 0.25, boss: 0.15 }], [7, { atk: 0.1, hp: 0.1, boss: 0.15 }]],
    tierTxt: [tt('chapters/dg1.44'), tt('chapters/dg1.45'), tt('chapters/dg1.46'), tt('chapters/dg1.47')],
    txt: tt('chapters/dg1.48') }]
});
