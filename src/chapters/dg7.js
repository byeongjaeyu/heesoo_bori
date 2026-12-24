// ===================== 보스 던전 7 · 낚싯줄 먹은 로봇청소기 대마왕 (12/18 사용자 「7장이랑 보스 만들어」) =====================
// 신혼집 새벽 3시, 오빠가 거실에 둔 낚싯줄을 감은 로봇청소기가 폭주해 대마왕이 됨. 실존 가전 브랜드 로고 없음.
// 광장 → 신혼집 광장 → 보스 문(play/dboss.js) → 전투는 신혼집 대청소 거실(7장 STAGE 27 맵). 원래 「7장을 깬 Lv50 희수 4명」이 같이 잡는 보스 (파티는 나중에).
// 하루 2번 · Lv50 + 7장 1번 클리어 · 자동사냥 불가 · 보스 공격은 최대 HP 비례(%) 피해(stat.pct 10%)
// 낮은 확률로 단계 세트 「반짝반짝 살림」(전설 5 · 신화 2). 불멸은 아직 없음(다음 세대 불멸 세트를 넣을 자리).

import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const rvTop = () => (G.world.top || 34) + 20;
/** 예고 원 자리들에서 쾅 (반경 r, 피해 배수 k) */
function rvBoom(e, marks, r, k, col) {
  G.shake = 6; sfx('slam');
  for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); }
  if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e);
}
/** 7장 신혼집 친구들 (집안일 호출) */
const RV_HOME = ['parcel7', 'line7', 'sock7', 'mop7', 'oil7', 'tissue7'];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG7_STORY = [
  { scene: 'hliving', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { night: 1, hee: { x: -24, pose: 'idle', dir: 'down' }, hus: { x: 14 }, bori: { x: -52, pose: 'sit', face: 1, y: 4 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/dg7.1') },
      { who: 'sys', text: tt('chapters/dg7.2'), do() { const A = A_(); A.big = G.time + 0.2; A.bigText = tt('chapters/dg7.3'); A.bigCol = '#ff4d6d'; G.shake = 5; sfx('warn'); } },
      { who: 'hus', text: tt('chapters/dg7.4'), do() { A_().big = 0; } },
      { who: 'hee', text: tt('chapters/dg7.5'), do() { A_().hee.alert = true; A_().hee.shake = true; } },
      { who: 'hee', text: tt('chapters/dg7.6'), do() { A_().hee.alert = false; A_().hee.shake = false; A_().aura = true; sfx('ult'); } },
      { who: 'bori', text: tt('chapters/dg7.7'), do() { A_().aura = false; sfx('bark'); } },
      { who: 'sys', text: tt('chapters/dg7.8'), do() { G.shake = 8; sfx('boss'); } }] },
  { scene: 'hliving', bgm: 'dark', init(A) { clearA(A); Object.assign(A, { night: 1, hee: { x: -30, pose: 'idle', dir: 'right' }, hus: { x: -6 }, bori: { x: -54, pose: 'sit', face: 1, y: 2 }, mons: [] }); },
    update(A, dt, t) { if (t > 0.8 && !A.mons.length) { A.mons = [{ type: 'robovac', x: 56, y: 0, t0: G.time, sc: 2.2 }]; G.shake = 6; sfx('boss'); } }, dur: 1.6 },
  { delay: 0.2, lines: [
      { who: 'robo', text: tt('chapters/dg7.9') },
      { who: 'robo', text: tt('chapters/dg7.10') },
      { who: 'hus', text: tt('chapters/dg7.11') },
      { who: 'bori', text: tt('chapters/dg7.12'), do() { sfx('bark'); } },
      { who: 'hee', text: tt('chapters/dg7.13'), do() { A_().hee.shake = true; } },
      { who: 'hee', text: tt('chapters/dg7.14'), do() { const A = A_(); A.hee.shake = false; A.hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 흡입(끌려감 → 보스 둘레 꿀꺽) · 회전 브러시(보스 둘레 95) · 먼지 소용돌이 · 벽 튕기기 돌진(2연속) · 집안일 호출(7장 몬스터)
// 2단계(체력 60% 아래, 「터보 모드!」): + 먼지통 폭발(예고 원 여러 개) · 청소 경로(가로 줄 3개 — 줄 밖으로) · 터보 흡입(보스 둘레 150 — 멀리)
// 3단계(25% 아래, 「배터리 부족… 그래도 끝까지!!」): 더 빠르고 먼지 소나기(예고 원 비 3초)
const DG7_PATS = [
  ['suck', 'brush', 'dust', 'bump', 'home'],
  ['bin', 'suck', 'route', 'brush', 'turbo', 'dust', 'home'],
  ['dustrain', 'suck', 'route', 'bump', 'turbo', 'bin', 'brush', 'home']
];
function dgRobovac(e, dt, sp) {
  const ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 20, r: 80, col: '#9fe8ff', t: 0, dur: 0.9 });
    bubble(e, ph === 1 ? tt('chapters/dg7.15') : tt('chapters/dg7.16'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 10, sp * (1 + ph * 0.2), dt); e.face = G.P.x > e.x ? -1 : 1; e.hopY = Math.abs(Math.sin(e.t * 3)) * 2;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG7_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0;
      if (pat === 'suck') { e.stT = 1.6 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 6, r: 64, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/dg7.17'), tt('chapters/dg7.18')]), 1.2); }
      if (pat === 'brush') { e.stT = 0.9 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 6, r: 95, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg7.19'), 1); }
      if (pat === 'dust') { e.stT = 2.6; e.sa = rand(0, 6.28); bubble(e, tt('chapters/dg7.20'), 1.1); }
      if (pat === 'bump') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, choice([tt('chapters/dg7.21'), tt('chapters/dg7.22')])); }
      if (pat === 'home') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(RV_HOME), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), rvTop(), G.world.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg7.23'), 1.3); }
      if (pat === 'bin') { e.stT = 1.3 * fast; e.marks = []; for (let i = 0; i < 5 + ph * 2; i++) { const m = { x: clamp(G.P.x + rand(-90, 90), 30, G.world.W - 30), y: clamp(G.P.y + rand(-70, 70), rvTop(), G.world.H - 30) }; e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: e.stT }); } bubble(e, tt('chapters/dg7.24'), 1.1); }
      if (pat === 'route') { e.stT = 1.4 * fast; const y0 = clamp(G.P.y, rvTop() + 20, G.world.H - 50); e.rows = [y0, clamp(y0 - 80, rvTop() + 20, G.world.H - 50), clamp(y0 + 80, rvTop() + 20, G.world.H - 50)];
        for (const y of e.rows) G.fx.push({ k: 'line', x: 20, y, a: 0, len: G.world.W - 40, w: 40, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg7.25'), 1.2); }
      if (pat === 'turbo') { e.stT = 1.7 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 10, r: 150, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg7.26'), 1.6); }
      if (pat === 'dustrain') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg7.27'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'suck') { const d = Math.hypot(e.x - G.P.x, e.y - G.P.y) || 1; if (d > e.r && d < 260) { const k = (60 + ph * 15) * dt; G.P.x += (e.x - G.P.x) / d * k; G.P.y += (e.y - G.P.y) / d * k; }
    if (e.stT <= 0 && !e.done1) { e.done1 = 1; G.shake = 7; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 6, r: 64, col: '#9fe8ff', t: 0, dur: 0.4 }); burst(e.x, e.y - 6, '#cfd8e0', 18, 120); bubble(e, tt('chapters/dg7.28'), 1); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 6)) < 64) hurtPlayer(e.atk * 2.2, e); } }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 18)) * 3;
    if (dashStep(e, 330 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'brush' && e.stT <= 0 && !e.done1) { e.done1 = 1; G.shake = 7; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 6, r: 95, col: '#9fe8ff', t: 0, dur: 0.4 }); burst(e.x, e.y - 6, '#9fe8ff', 20, 140); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 6)) < 95) hurtPlayer(e.atk * 2.0, e); }
  if (e.st === 'dust') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.12 - ph * 0.02; e.sa += 0.36; shootAt(e, 'pebble', e.sa, 85); shootAt(e, 'pebble', e.sa + Math.PI, 85); if (ph > 1) shootAt(e, 'pebble', e.sa + Math.PI / 2, 75); } }
  if (e.st === 'bin' && e.stT <= 0 && e.marks) { const m = e.marks; e.marks = null; rvBoom(e, m, 30, 1.5, '#a0a6b0'); }
  if (e.st === 'route' && e.stT <= 0) { G.shake = 7; sfx('slam'); for (const y of e.rows || []) burst(G.P.x, y, '#9fe8ff', 12, 120); if ((e.rows || []).some(y => Math.abs(G.P.y - y) < 20)) hurtPlayer(e.atk * 2.2, e); e.rows = null; }
  if (e.st === 'turbo' && e.stT <= 0 && !e.done1) { e.done1 = 1; G.shake = 10; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 10, r: 150, col: '#cfeaff', t: 0, dur: 0.45 }); burst(e.x, e.y - 10, '#9fe8ff', 26, 170); bubble(e, tt('chapters/dg7.29'), 1.2); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 10)) < 150) hurtPlayer(e.atk * 2.8, e); }
  if (e.st === 'dustrain') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.3; const m = { x: clamp(G.P.x + rand(-70, 70), 30, G.world.W - 30), y: clamp(G.P.y + rand(-60, 60), rvTop(), G.world.H - 30) }; G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; rvBoom(e, [m], 30, 1.5, '#a0a6b0'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; e.done1 = 0; }
}

regDungeon({
  id: 'robo', ch: 7, lv: 50, chNeed: 7, map: 26, tries: 2, time: 300, L: 38,
  name: tt('chapters/dg7.30'), boss: 'robovac', region: tt('chapters/dg7.31'), party: tt('chapters/dg7.32'),
  desc: tt('chapters/dg7.33'),
  // 4인 기준 능력치 · 공격은 최대 HP 비례(pct: 기본 한 대 = 최대 HP 10%) — 12/18 시뮬레이션은 CLAUDE.md 참고
  stat: { hp: 130000000, atk: 4800, def: 300, pct: 0.1 },
  reward: { gold: 5000000, stones: 420, first: 1400 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg (불멸 없음) */
  drop: { myth: 0.01, leg: 0.04 },
  story: DG7_STORY,
  mons: {
    robovac: { name: tt('chapters/dg7.30'), spr: 'robovac', scale: 3.4, crown: 1, hp: 130000000, atk: 4800, def: 300, spd: 36, xp: 700000, gold: [70000, 84000], r: 27, ai: 'robovac', boss: 1, col: '#9fe8ff', drops: [] }
  },
  ai: { robovac: dgRobovac },
  items: {
    rb_mop: { slot: 'weapon', name: tt('chapters/dg7.34'), rar: 4, atk: 100, crit: 0.1, icon: 'mop', tier: 7, w: { reach: 34, arc: 170, mul: 1.18, rate: 2.2, kb: 150, style: 'swing' }, desc: tt('chapters/dg7.35') },
    rb_robe: { slot: 'armor', name: tt('chapters/dg7.36'), rar: 4, def: 56, hp: 580, color: '#9fd8ff', icon: 'jacket', tier: 7, desc: tt('chapters/dg7.37') },
    rb_roll: { slot: 'hat', name: tt('chapters/dg7.38'), rar: 3, def: 18, mp: 112, crit: 0.08, color: '#ff9fcf', icon: 'hat', tier: 4, desc: tt('chapters/dg7.39') },
    rb_socks: { slot: 'shoes', name: tt('chapters/dg7.40'), rar: 3, spd: 0.36, def: 12, color: '#f7f3ea', icon: 'shoes', tier: 4, desc: tt('chapters/dg7.41') },
    rb_basket: { slot: 'bag', name: tt('chapters/dg7.42'), rar: 3, atk: 15, mp: 96, crit: 0.075, color: '#7ccf5a', icon: 'bag', tier: 4, desc: tt('chapters/dg7.43') },
    rb_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg7.44'), rar: 3, atk: 18, crit: 0.075, hp: 122, cd: 0.25, color: '#cfd8e0', icon: 'lens', tier: 4, desc: tt('chapters/dg7.45') },
    rb_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg7.46'), rar: 3, atk: 35, def: 17, aspd: 0.11, color: '#9fe8ff', icon: 'glove', tier: 4, desc: tt('chapters/dg7.47') }
  },
  book: { k: 'dg_robo', name: tt('chapters/dg7.48'), txt: tt('chapters/dg7.49'), mul: 1.1 },
  eqSets: [{ k: 'rb_set', name: tt('chapters/dg7.50'), ids: ['rb_mop', 'rb_robe', 'rb_roll', 'rb_socks', 'rb_basket', 'rb_lens', 'rb_glove'],
    tiers: [[2, { atk: 0.12 }], [3, { def: 0.2 }], [5, { cd: 0.55, boss: 0.3 }], [7, { atk: 0.22, hp: 0.22, boss: 0.3 }]],
    tierTxt: [tt('chapters/dg7.51'), tt('chapters/dg7.52'), tt('chapters/dg7.53'), tt('chapters/dg7.54')],
    txt: tt('chapters/dg7.55') }]
});
