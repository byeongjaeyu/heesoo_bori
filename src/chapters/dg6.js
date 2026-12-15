// ===================== 보스 던전 6 · 신혼여행 카드값 대마왕 (12/15) =====================
// 신혼여행 다녀온 한 달 뒤 날아온 카드 명세서(면세점 릴 하나 = 이백만 원)가 대마왕이 됨. 카드는 이름 없는 검은 카드(실존 카드사 로고 없음).
// 광장 → 파리 광장 → 보스 문(play/dboss.js) → 전투는 공항 면세점(6장 STAGE 21 맵). 원래 「6장을 깬 Lv50 희수 4명」이 같이 잡는 보스 (파티는 나중에).
// 하루 2번 · Lv50 + 6장 1번 클리어 · 자동사냥 불가 · 보스 공격은 최대 HP 비례(%) 피해(stat.pct 9%)
// 낮은 확률로 단계 세트 「일시불」(전설 5 · 신화 2) + 불멸(0.5%, 6번 던전 불멸이 가장 셈)

import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const cbTop = () => (G.world.top || 34) + 20;
/** 예고 원 자리들에서 쾅 (반경 r, 피해 배수 k) */
function cbBoom(e, marks, r, k, col) {
  G.shake = 6; sfx('slam');
  for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); }
  if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e);
}
/** 점 (px,py) 와 선분 (x,y)→(x + cos a·len, y + sin a·len) 사이 거리 */
function cbSegDist(px, py, x, y, a, len) {
  const dx = Math.cos(a), dy = Math.sin(a), t = clamp((px - x) * dx + (py - y) * dy, 0, len);
  return Math.hypot(px - (x + dx * t), py - (y + dy * t));
}
/** 6장 여행지 친구들 (관광객 단체 입장) */
const CB_TOUR = ['carrier', 'passport', 'dfbag', 'macaron', 'wishcoin', 'scooter'];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG6_STORY = [
  { scene: 'thome', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -14, pose: 'idle', dir: 'down' }, hus: { x: 26 }, bori: { x: -40, pose: 'sit', face: 1, y: 6 }, case6: { x: 62 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/dg6.1') },
      { who: 'sys', text: tt('chapters/dg6.2'), do() { const A = A_(); A.big = G.time + 0.2; A.bigText = tt('chapters/dg6.3'); A.bigCol = '#ff4d6d'; G.shake = 5; sfx('warn'); } },
      { who: 'hee', text: tt('chapters/dg6.4'), do() { const A = A_(); A.big = 0; A.hee.alert = true; } },
      { who: 'hee', text: tt('chapters/dg6.5'), do() { A_().hee.alert = false; } },
      { who: 'hus', text: tt('chapters/dg6.6') },
      { who: 'hee', text: tt('chapters/dg6.7') },
      { who: 'hus', text: tt('chapters/dg6.8') },
      { who: 'hee', text: tt('chapters/dg6.9'), do() { A_().aura = true; sfx('ult'); } },
      { who: 'sys', text: tt('chapters/dg6.10'), do() { const A = A_(); A.aura = false; G.shake = 8; sfx('boss'); } }] },
  { scene: 'tairport', bgm: 'dark', init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'right' }, hus: { x: -6 }, bori: { x: -54, pose: 'sit', face: 1, y: 2 }, mons: [] }); },
    update(A, dt, t) { if (t > 0.8 && !A.mons.length) { A.mons = [{ type: 'cardbill', x: 56, y: 0, t0: G.time, sc: 2.2 }]; G.shake = 6; sfx('boss'); } }, dur: 1.6 },
  { delay: 0.2, lines: [
      { who: 'cardbill', text: tt('chapters/dg6.11') },
      { who: 'cardbill', text: tt('chapters/dg6.12') },
      { who: 'hus', text: tt('chapters/dg6.13') },
      { who: 'bori', text: tt('chapters/dg6.14'), do() { sfx('bark'); } },
      { who: 'hee', text: tt('chapters/dg6.15'), do() { A_().hee.shake = true; } },
      { who: 'hee', text: tt('chapters/dg6.16'), do() { const A = A_(); A.hee.shake = false; A.hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 결제 승인(예고 선 → 한 줄 쾅) · 영수증 소용돌이 · 포인트 적립(코인 5갈래) · 연체 돌진(2연속) · 관광객 단체 입장(6장 몬스터)
// 2단계(체력 60% 아래, 「할부 모드!」): + 이자 폭탄(예고 원 여러 개) · 한도 초과(가로 줄 3개 — 줄 밖으로) · 포인트 소멸(보스 둘레 150 — 멀리)
// 3단계(25% 아래, 「리볼빙 시작이다!!」): 더 빠르고 청구서 소나기(예고 원 비 3초)
const DG6_PATS = [
  ['swipe', 'receipt', 'points', 'overdue', 'tour'],
  ['interest', 'swipe', 'limit', 'receipt', 'expire', 'points', 'tour'],
  ['billrain', 'swipe', 'limit', 'overdue', 'expire', 'interest', 'receipt', 'tour']
];
function dgCardbill(e, dt, sp) {
  const ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 20, r: 80, col: '#ffd84a', t: 0, dur: 0.9 });
    bubble(e, ph === 1 ? tt('chapters/dg6.17') : tt('chapters/dg6.18'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 10, sp * (1 + ph * 0.2), dt); e.face = G.P.x > e.x ? -1 : 1; e.hopY = Math.abs(Math.sin(e.t * 2)) * 4;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG6_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0;
      if (pat === 'swipe') { e.stT = 0.8 * fast; e.swA = Math.atan2(G.P.y - e.y, G.P.x - e.x); G.fx.push({ k: 'line', x: e.x, y: e.y, a: e.swA, len: 340, w: 22, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/dg6.19'), tt('chapters/dg6.20')]), 1); }
      if (pat === 'receipt') { e.stT = 2.6; e.sa = rand(0, 6.28); bubble(e, tt('chapters/dg6.21'), 1.1); }
      if (pat === 'points') { e.stT = 0.9; bubble(e, tt('chapters/dg6.22'), 1); const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x); for (let i = -2; i <= 2; i++) shootAt(e, 'coin', a0 + i * 0.24, 120 + ph * 15); }
      if (pat === 'overdue') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg6.23')); }
      if (pat === 'tour') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(CB_TOUR), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), cbTop(), G.world.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg6.24'), 1.3); }
      if (pat === 'interest') { e.stT = 1.3 * fast; e.marks = []; for (let i = 0; i < 5 + ph * 2; i++) { const m = { x: clamp(G.P.x + rand(-90, 90), 30, G.world.W - 30), y: clamp(G.P.y + rand(-70, 70), cbTop(), G.world.H - 30) }; e.marks.push(m); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: e.stT }); } bubble(e, tt('chapters/dg6.25'), 1.1); }
      if (pat === 'limit') { e.stT = 1.4 * fast; const y0 = clamp(G.P.y, cbTop() + 20, G.world.H - 50); e.rows = [y0, clamp(y0 - 80, cbTop() + 20, G.world.H - 50), clamp(y0 + 80, cbTop() + 20, G.world.H - 50)];
        for (const y of e.rows) G.fx.push({ k: 'line', x: 20, y, a: 0, len: G.world.W - 40, w: 40, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg6.26'), 1.2); }
      if (pat === 'expire') { e.stT = 1.7 * fast; G.fx.push({ k: 'circle', x: e.x, y: e.y - 10, r: 150, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg6.27'), 1.6); }
      if (pat === 'billrain') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg6.28'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 18)) * 4;
    if (dashStep(e, 330 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'swipe' && e.stT <= 0 && e.swA != null) { const a = e.swA; e.swA = null; G.shake = 6; sfx('slam');
    for (let i = 1; i <= 6; i++) burst(e.x + Math.cos(a) * i * 50, e.y + Math.sin(a) * i * 50, '#ffd84a', 4, 60);
    if (cbSegDist(G.P.x, G.P.y, e.x, e.y, a, 340) < 16) hurtPlayer(e.atk * 2.4, e); }
  if (e.st === 'receipt') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.12 - ph * 0.02; e.sa += 0.36; shootAt(e, 'ticket', e.sa, 85); shootAt(e, 'ticket', e.sa + Math.PI, 85); if (ph > 1) shootAt(e, 'ticket', e.sa + Math.PI / 2, 75); } }
  if (e.st === 'interest' && e.stT <= 0 && e.marks) { const m = e.marks; e.marks = null; cbBoom(e, m, 30, 1.5, '#ffd84a'); }
  if (e.st === 'limit' && e.stT <= 0) { G.shake = 7; sfx('slam'); for (const y of e.rows || []) burst(G.P.x, y, '#ff4d6d', 12, 120); if ((e.rows || []).some(y => Math.abs(G.P.y - y) < 20)) hurtPlayer(e.atk * 2.2, e); }
  if (e.st === 'expire' && e.stT <= 0 && !e.done1) { e.done1 = 1; G.shake = 10; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 10, r: 150, col: '#ffe6a8', t: 0, dur: 0.45 }); burst(e.x, e.y - 10, '#ffd84a', 26, 170); bubble(e, tt('chapters/dg6.29'), 1.2); if (Math.hypot(G.P.x - e.x, G.P.y - (e.y - 10)) < 150) hurtPlayer(e.atk * 2.8, e); }
  if (e.st === 'billrain') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.3; const m = { x: clamp(G.P.x + rand(-70, 70), 30, G.world.W - 30), y: clamp(G.P.y + rand(-60, 60), cbTop(), G.world.H - 30) }; G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; cbBoom(e, [m], 30, 1.5, '#ff4d6d'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; e.done1 = 0; }
}

regDungeon({
  id: 'bill', ch: 6, lv: 50, chNeed: 6, map: 20, tries: 2, time: 300, L: 34,
  name: tt('chapters/dg6.30'), boss: 'cardbill', region: tt('chapters/dg6.31'), party: tt('chapters/dg6.32'),
  desc: tt('chapters/dg6.33'),
  // 4인 기준 능력치 · 공격은 최대 HP 비례(pct: 기본 한 대 = 최대 HP 9%) — 12/15 시뮬레이션은 CLAUDE.md 참고
  stat: { hp: 110000000, atk: 4200, def: 260, pct: 0.09 },
  reward: { gold: 1200000, stones: 360, first: 1200 },
  /** 클리어할 때마다 한 번 굴림: 불멸 drop.imm · 신화 조각 drop.myth · 전설 조각 drop.leg */
  drop: { imm: 0.005, myth: 0.01, leg: 0.04 },
  story: DG6_STORY,
  mons: {
    cardbill: { name: tt('chapters/dg6.30'), spr: 'cardbill', scale: 3.4, crown: 1, hp: 110000000, atk: 4200, def: 260, spd: 34, xp: 620000, gold: [60000, 72000], r: 27, ai: 'cardbill', boss: 1, col: '#ffd84a', drops: [] }
  },
  ai: { cardbill: dgCardbill },
  items: {
    cb_card: { slot: 'weapon', name: tt('chapters/dg6.34'), rar: 4, atk: 94, crit: 0.1, icon: 'ccard', tier: 7, w: { reach: 112, arc: 0, mul: 1.16, rate: 2.2, kb: 70, style: 'throw' }, desc: tt('chapters/dg6.35') },
    cb_coat: { slot: 'armor', name: tt('chapters/dg6.36'), rar: 4, def: 52, hp: 540, color: '#c89a5a', icon: 'jacket', tier: 7, desc: tt('chapters/dg6.37') },
    cb_beret: { slot: 'hat', name: tt('chapters/dg6.38'), rar: 3, def: 17, mp: 105, crit: 0.075, color: '#e8414f', icon: 'hat', tier: 4, desc: tt('chapters/dg6.39') },
    cb_loafer: { slot: 'shoes', name: tt('chapters/dg6.40'), rar: 3, spd: 0.34, def: 11, color: '#8a5a3a', icon: 'shoes', tier: 4, desc: tt('chapters/dg6.41') },
    cb_bag: { slot: 'bag', name: tt('chapters/dg6.42'), rar: 3, atk: 14, mp: 90, crit: 0.07, color: '#f6f2e8', icon: 'bag', tier: 4, desc: tt('chapters/dg6.43') },
    cb_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg6.44'), rar: 3, atk: 17, crit: 0.07, hp: 115, cd: 0.23, color: '#6fd0ff', icon: 'lens', tier: 4, desc: tt('chapters/dg6.45') },
    cb_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg6.46'), rar: 3, atk: 33, def: 16, aspd: 0.1, color: '#a0683e', icon: 'glove', tier: 4, desc: tt('chapters/dg6.47') },
    // 불멸 (12/15): 6번 던전 불멸이 가장 셈 (4번 < 5번 < 6번)
    cb_card_im: { slot: 'weapon', name: tt('chapters/dg6.48'), rar: 6, base: 'cb_card', atk: 128, crit: 0.14, cd: 0.21, icon: 'ccard', tier: 8, w: { reach: 118, arc: 0, mul: 1.26, rate: 2.2, kb: 80, style: 'throw' }, desc: tt('chapters/dg6.49') },
    cb_coat_im: { slot: 'armor', name: tt('chapters/dg6.50'), rar: 6, base: 'cb_coat', def: 72, hp: 800, crit: 0.04, color: '#ffcf6a', icon: 'jacket', tier: 8, desc: tt('chapters/dg6.51') }
  },
  book: { k: 'dg_bill', name: tt('chapters/dg6.52'), txt: tt('chapters/dg6.53'), mul: 1.09 },
  eqSets: [{ k: 'cb_set', name: tt('chapters/dg6.54'), ids: ['cb_card', 'cb_coat', 'cb_beret', 'cb_loafer', 'cb_bag', 'cb_lens', 'cb_glove'],
    tiers: [[2, { atk: 0.11 }], [3, { def: 0.18 }], [5, { cd: 0.5, boss: 0.28 }], [7, { atk: 0.2, hp: 0.2, boss: 0.28 }]],
    tierTxt: [tt('chapters/dg6.55'), tt('chapters/dg6.56'), tt('chapters/dg6.57'), tt('chapters/dg6.58')],
    txt: tt('chapters/dg6.59') }]
});
