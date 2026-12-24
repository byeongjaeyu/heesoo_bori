// ===================== 보스 던전 3 · 9회말의 불펜 대마왕 (12/11) =====================
// 3장 사직 야구장 몬스터들을 풀어놓고, 9회말마다 공을 던져 희수네 팀을 지게 만든 진짜 주인 「불펜 대마왕」.
// 광장 → 야구장 광장 → 보스 문(play/dboss.js). 원래 「3장을 깬 Lv50 희수 4명」이 같이 잡는 보스 (파티는 나중에 — 지금은 혼자).
// 하루 2번 · Lv50 + 3장 1번 클리어 · 자동사냥 불가 · 낮은 확률로 단계 세트 「끝내기 홈런」(전설 5 · 신화 2)
// 구단 이름·로고는 쓰지 않음 (CLAUDE.md 「하지 말 것」)



import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, CUT, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const bpTop = () => (G.world.top || 34) + 20;
/** 예고 원 자리들에서 쾅 (반경 r, 피해 배수 k) */
function bpBoom(e, marks, r, k, col) {
  G.shake = 6; sfx('slam');
  for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); }
  if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e);
}
/** 점 (px,py) 와 선분 (x,y)→(x + cos a·len, y + sin a·len) 사이 거리 */
function bpSegDist(px, py, x, y, a, len) {
  const dx = Math.cos(a), dy = Math.sin(a), t = clamp((px - x) * dx + (py - y) * dy, 0, len);
  return Math.hypot(px - (x + dx * t), py - (y + dy * t));
}
/** 3장 친구들 (벤치 클리어링) */
const BP_BENCH = ['cutter', 'foul', 'stick', 'flag', 'pigeon', 'chickbox'];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG3_STORY = [
  { scene: 'pstand', bgm: 'story', init(A) { clearA(A); Object.assign(A, { hee: { x: -24, pose: 'idle', dir: 'down' }, bori: { x: 2, pose: 'sit', face: 1, y: 2 }, hus: { x: 26 }, dark: 0 }); }, delay: 0.6, lines: [
      { who: 'sys', text: tt('chapters/dg3.1') },
      { who: 'sys', text: tt('chapters/dg3.2') },
      { who: 'hee', text: tt('chapters/dg3.3'), do() { A_().hee.alert = true; } },
      { who: 'hus', text: tt('chapters/dg3.4') },
      { who: 'hee', text: tt('chapters/dg3.5') },
      { who: 'bori', text: tt('chapters/dg3.6') }] },
  { scene: 'prain', bgm: 'dark', init(A) { A.dark = 0; A.mons = []; A.hee.alert = false; A.hee.x = -40; A.hee.dir = 'right'; A.bori.x = -60; A.hus.x = 16; },
    update(A, dt, t) { A.dark = Math.min(0.65, t / 1.6); if (t > 0.5 && !A.th) { A.th = 1; CUT.light = 1; sfx('thunder'); } if (t > 1.3 && !A.mons.length) { A.mons = [{ type: 'bullpen', x: 62, y: 0, t0: G.time, sc: 2.2 }]; sfx('boss'); } }, dur: 2.2 },
  { delay: 0.2, lines: [
      { who: 'bullpen', text: tt('chapters/dg3.7') },
      { who: 'bullpen', text: tt('chapters/dg3.8') },
      { who: 'hee', text: tt('chapters/dg3.9'), do() { A_().hee.shake = true; } },
      { who: 'hus', text: tt('chapters/dg3.10') },
      { who: 'hee', text: tt('chapters/dg3.11') },
      { who: 'bullpen', text: tt('chapters/dg3.12') },
      { who: 'bori', text: tt('chapters/dg3.13') },
      { who: 'hee', text: tt('chapters/dg3.14'), do() { const A = A_(); A.hee.shake = false; A.hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 강속구(예고 선 → 한 줄 쾅) · 변화구(5갈래 부채꼴) · 견제구(희수 쪽 3연발) · 도루(2연속 돌진) · 벤치 클리어링(3장 몬스터 호출)
// 2단계(체력 60% 아래, 「사인 바꿔!」): + 파울볼 소나기(예고 원 여러 개) · 홈런 더비(가로 줄 3개 — 줄 밖으로) · 전광판 플래시(보스 둘레 — 멀리 도망)
// 3단계(25% 아래, 「우천 중단은 없다!」): 더 빠르고 번개 소나기(예고 원 비 3초)
const DG3_PATS = [
  ['fastball', 'curve', 'pickoff', 'steal', 'bench'],
  ['foulrain', 'fastball', 'homerun', 'curve', 'board', 'pickoff', 'bench'],
  ['storm', 'fastball', 'homerun', 'steal', 'board', 'foulrain', 'curve', 'bench']
];
function dgBullpen(e, dt, sp) {
  const ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 20, r: 80, col: '#ffd84a', t: 0, dur: 0.9 });
    bubble(e, ph === 1 ? tt('chapters/dg3.15') : tt('chapters/dg3.16'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 10, sp * (1 + ph * 0.2), dt); e.face = G.P.x > e.x ? -1 : 1; e.hopY = Math.abs(Math.sin(e.t * 3)) * 3;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG3_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0;
      if (pat === 'fastball') { e.stT = 0.8 * fast; e.fbA = Math.atan2(G.P.y - e.y, G.P.x - e.x); G.fx.push({ k: 'line', x: e.x, y: e.y, a: e.fbA, len: 340, w: 22, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/dg3.17'), '160km!']), 1); }
      if (pat === 'curve') { e.stT = 0.9; bubble(e, tt('chapters/dg3.18'), 1); const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x); for (let i = -2; i <= 2; i++) shootAt(e, 'ticket', a0 + i * 0.24, 110 + ph * 15); }
      if (pat === 'pickoff') { e.stT = 1.1; e.shN = 3; bubble(e, tt('chapters/dg3.19'), 0.9); }
      if (pat === 'steal') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg3.20')); }
      if (pat === 'bench') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(BP_BENCH), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), bpTop(), G.world.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg3.21'), 1.3); }
      if (pat === 'foulrain') { e.stT = 1.3 * fast; e.marks = []; for (let i = 0; i < 5 + ph * 2; i++) { const m = { x: clamp(G.P.x + rand(-90, 90), 30, G.world.W - 30), y: clamp(G.P.y + rand(-70, 70), bpTop(), G.world.H - 30) }; e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: e.stT }); } bubble(e, tt('chapters/dg3.22'), 1.1); }
      if (pat === 'homerun') { e.stT = 1.4 * fast; const y0 = clamp(G.P.y, bpTop() + 20, G.world.H - 50); e.rows = [y0, clamp(y0 - 80, bpTop() + 20, G.world.H - 50), clamp(y0 + 80, bpTop() + 20, G.world.H - 50)];
        for (const y of e.rows) G.fx.push({ k: 'line', x: 20, y, a: 0, len: G.world.W - 40, w: 40, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg3.23'), 1.2); }
      if (pat === 'board') { e.stT = 1.5 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 10, r: 130, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg3.24'), 1.4); }
      if (pat === 'storm') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg3.25'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 18)) * 4;
    if (dashStep(e, 330 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'fastball' && e.stT <= 0 && e.fbA != null) { const a = e.fbA; e.fbA = null; G.shake = 6; sfx('slam');
    for (let i = 1; i <= 6; i++) burst(e.x + Math.cos(a) * i * 50, e.y + Math.sin(a) * i * 50, '#f7f3ea', 4, 60);
    if (bpSegDist(G.P.x, G.P.y, e.x, e.y, a, 340) < 16) hurtPlayer(e.atk * 2.4, e); }
  if (e.st === 'pickoff') { e.shT -= dt; if (e.shT <= 0 && e.shN > 0) { e.shN--; e.shT = 0.28; shootAt(e, 'ticket', Math.atan2(G.P.y - e.y, G.P.x - e.x), 150 + ph * 20); } }
  if (e.st === 'foulrain' && e.stT <= 0 && e.marks) { const m = e.marks; e.marks = null; bpBoom(e, m, 30, 1.5, '#f7f3ea'); }
  if (e.st === 'homerun' && e.stT <= 0) { G.shake = 7; sfx('slam'); for (const y of e.rows || []) burst(G.P.x, y, '#ffd84a', 12, 120); if ((e.rows || []).some(y => Math.abs(G.P.y - y) < 20)) hurtPlayer(e.atk * 2.2, e); }
  if (e.st === 'board' && e.stT <= 0) { G.shake = 9; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 10, r: 130, col: '#fff6c8', t: 0, dur: 0.4 }); burst(e.x, e.y - 10, '#ffd84a', 24, 160); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 10)) < 130) hurtPlayer(e.atk * 2.6, e); }
  if (e.st === 'storm') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.3; const m = { x: clamp(G.P.x + rand(-70, 70), 30, G.world.W - 30), y: clamp(G.P.y + rand(-60, 60), bpTop(), G.world.H - 30) }; G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; bpBoom(e, [m], 30, 1.5, '#ffe25a'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; }
}

regDungeon({
  id: 'ball', ch: 3, lv: 50, chNeed: 3, map: 11, tries: 2, time: 300, L: 22,
  name: tt('chapters/dg3.26'), boss: 'bullpen', region: tt('chapters/dg3.27'), party: tt('chapters/dg3.28'),
  desc: tt('chapters/dg3.29'),
  // 4인 기준 능력치 — 12/11 시뮬레이션(자동 전투, 5분)으로 맞춤: 3장 클리어급(테브급) 혼자 약 25~30% → 4명이면 약 4분
  stat: { hp: 46000000, atk: 2200, def: 140, pct: 0.06 }, // 12/14 공격은 최대 HP 비례 (한 대 = 6%)
  reward: { gold: 1500000, stones: 180, first: 600 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg */
  drop: { myth: 0.01, leg: 0.04 },
  story: DG3_STORY,
  mons: {
    bullpen: { name: tt('chapters/dg3.26'), spr: 'bullpen', scale: 3.4, crown: 1, hp: 46000000, atk: 2200, def: 140, spd: 36, xp: 260000, gold: [30000, 36000], r: 26, ai: 'bullpen', boss: 1, col: '#f7f3ea', drops: [] }
  },
  ai: { bullpen: dgBullpen },
  items: {
    wo_bat: { slot: 'weapon', name: tt('chapters/dg3.30'), rar: 4, atk: 70, crit: 0.08, icon: 'bat', tier: 7, w: { reach: 30, arc: 140, mul: 1.1, rate: 1.9, kb: 160, style: 'swing' }, desc: tt('chapters/dg3.31') },
    wo_jacket: { slot: 'armor', name: tt('chapters/dg3.32'), rar: 4, def: 40, hp: 420, color: '#2e3a5c', icon: 'jacket', tier: 7, desc: tt('chapters/dg3.33') },
    wo_helmet: { slot: 'hat', name: tt('chapters/dg3.34'), rar: 3, def: 14, mp: 90, crit: 0.06, color: '#2e3a5c', icon: 'hat', tier: 4, desc: tt('chapters/dg3.35') },
    wo_cleat: { slot: 'shoes', name: tt('chapters/dg3.36'), rar: 3, spd: 0.28, def: 8, color: '#f7f3ea', icon: 'boots', tier: 4, desc: tt('chapters/dg3.37') },
    wo_bag: { slot: 'bag', name: tt('chapters/dg3.38'), rar: 3, atk: 11, mp: 75, crit: 0.055, color: '#e8414f', icon: 'bag', tier: 4, desc: tt('chapters/dg3.39') },
    wo_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg3.40'), rar: 3, atk: 14, crit: 0.055, hp: 100, cd: 0.2, color: '#ffd84a', icon: 'lens', tier: 4, desc: tt('chapters/dg3.41') },
    wo_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg3.42'), rar: 3, atk: 27, def: 13, aspd: 0.085, color: '#e8414f', icon: 'glove', tier: 4, desc: tt('chapters/dg3.43') }
  },
  book: { k: 'dg_ball', name: tt('chapters/dg3.44'), txt: tt('chapters/dg3.45'), mul: 1.06 },
  eqSets: [{ k: 'wo_set', name: tt('chapters/dg3.46'), ids: ['wo_bat', 'wo_jacket', 'wo_helmet', 'wo_cleat', 'wo_bag', 'wo_lens', 'wo_glove'],
    tiers: [[2, { atk: 0.08 }], [3, { def: 0.12 }], [5, { cd: 0.35, boss: 0.2 }], [7, { atk: 0.14, hp: 0.14, boss: 0.2 }]],
    tierTxt: [tt('chapters/dg3.47'), tt('chapters/dg3.48'), tt('chapters/dg3.49'), tt('chapters/dg3.50')],
    txt: tt('chapters/dg3.51') }]
});
