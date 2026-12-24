// ===================== 보스 던전 10 · 저장 공간 부족 대마왕 (12/24) =====================
// 사진 48,392장이 든 희수 폰이 배탈이 나서 벌떡 일어섬. 「더는… 못 넣어…!」
// 광장 → 다시 온 에버랜드 광장 → 보스 문(play/dboss.js) → 전투는 유러피언 어드벤처 밤(10장 FINAL 맵).
// 새 규칙: 저장 공간 막대(G.dboss.store 0~100, draw/ch10fx.js draw10Over)가 저절로 차오름 → 떨어지는 캡처 화면(fx shot10)을 밟아 지움 → 100%면 모두 최대 HP 55%.
// 하루 2번 · Lv50 + 10장 1번 클리어 · 자동사냥 불가 · 최대 HP 비례 피해(stat.pct 13%) · 필살 패턴 7단계(play/dbult.js)
// 낮은 확률로 단계 세트 「용량 무제한」(전설 5 · 신화 2). 불멸은 아직 없음

import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward, word } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { cheese10, del10 } from './ch10.js';
import { o9In, o9Top } from './ch9.js';
import { A_, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

// ---------- 입장 이야기 (처음 한 번) ----------
const DG10_STORY = [
  { scene: 'hliving', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { night: true, hee: { x: -20, pose: 'phone', dir: 'down' }, hus: { x: 20 }, bori: { x: -48, pose: 'sit', face: 1, y: 4 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/dg10.1') },
      { who: 'phone10', text: tt('chapters/dg10.2') },
      { who: 'hus', text: tt('chapters/dg10.3') },
      { who: 'hee', text: tt('chapters/dg10.4') },
      { who: 'hus', text: tt('chapters/dg10.5') },
      { who: 'hee', text: tt('chapters/dg10.6') },
      { who: 'hus', text: tt('chapters/dg10.7') },
      { who: 'hee', text: tt('chapters/dg10.8') }] },
  { scene: 'a10euro', bgm: 'dark', init(A) { clearA(A); Object.assign(A, { hee: { x: -40, pose: 'idle', dir: 'right' }, hus: { x: -66 }, bori: { x: -22, pose: 'sit', face: 1, y: 6 }, mons: [] }); },
    update(A, dt, t) { if (t > 0.8 && !A.mons.length) { A.mons = [{ type: 'storage', x: 46, y: 2, t0: G.time, sc: 2.1 }]; G.shake = 7; sfx('boss'); } }, dur: 1.6 },
  { delay: 0.2, lines: [
      { who: 'sys', text: tt('chapters/dg10.9') },
      { who: 'stor', text: tt('chapters/dg10.10') },
      { who: 'stor', text: tt('chapters/dg10.11') },
      { who: 'hee', text: tt('chapters/dg10.12'), do() { A_().hee.alert = true; G.shake = 4; sfx('warn'); } },
      { who: 'hus', text: tt('chapters/dg10.13'), do() { A_().hee.alert = false; } },
      { who: 'hee', text: tt('chapters/dg10.14'), do() { A_().hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 늘: 저장 공간이 차오름 + 캡처 화면이 떨어짐(밟으면 비워짐, 놔두면 저장됨)
// 1단계: 알림 폭탄 · 팝업 창(지우기 칸) · 알림 종 부채꼴 · 진동 모드 돌진 · 하나 둘 셋(성공하면 저장 공간 -18%) · 필터 친구 호출
// 2단계(체력 60% 아래): + 버퍼링 소용돌이 · 앱 정리(세로 줄 가운데 빈 줄만 안전)
// 3단계(25% 아래): 빈 줄 1개 · 알림 소나기
const DG10_PATS = [
  ['noti', 'popup', 'cheese', 'bells', 'vib', 'kin'],
  ['clear', 'noti', 'cheese', 'buffer', 'popup', 'vib', 'bells', 'kin'],
  ['rain', 'clear', 'buffer', 'cheese', 'popup', 'vib', 'noti', 'bells', 'kin']
];
const DG10_KIN = ['stk10', 'cnt10', 'cut10', 'filt10'];
/** 저장 공간 더하기·빼기 */
function store10(n) { const D = G.dboss; if (D && D.store != null) D.store = clamp(D.store + n, 0, 100); }
function shotDrop10(e, ph) {
  const m = o9In(G.P.x + rand(-125, 125), G.P.y + rand(-85, 85)), f = /** @type {any} */ ({ k: 'shot10', x: m.x, y: m.y, v: Math.floor(rand(0, 3)), got: 0, t: 0, dur: 7 - ph * 0.7 });
  f.onTick = () => { if (f.got || f.t < 0.5 || e.dead) return; if (Math.hypot(G.P.x - f.x, G.P.y - f.y) < 17) { f.got = 1; f.dur = f.t; store10(-6); sfx('pop'); burst(f.x, f.y, '#8ab8ff', 12, 90); word(f.x, f.y - 20, tt('chapters/dg10.15'), '#8ab8ff', 1.4); } };
  f.onEnd = () => { if (f.got || e.dead) return; store10(6); burst(f.x, f.y, '#e8414f', 8, 60); }; G.fx.push(f);
}
function boom11(e, marks, r, dur, k) { for (const m of marks) G.fx.push({ k: 'circle', x: m.x, y: m.y, r, t: 0, dur, onEnd() { if (e.dead) return; G.shake = Math.max(G.shake || 0, 5); G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col: '#ff5a5a', t: 0, dur: 0.35 }); burst(m.x, m.y, '#ffd84a', 9, 90); if (Math.hypot(G.P.x - m.x, G.P.y - m.y) < r) hurtPlayer(e.atk * k, e); } }); sfx('ding'); }
function dgStore(e, dt, sp) {
  const P = G.P, W = G.world, D = G.dboss, ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (D && D.store == null) D.store = 18;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); burst(e.x, e.y - 20, '#ffffff', 26, 150); bubble(e, ph === 1 ? tt('chapters/dg10.16') : tt('chapters/dg10.17'), 1.8); if (D) D.phase = ph; for (let i = 0; i < 4; i++) shotDrop10(e, ph); }
  // 저장 공간
  if (D) { D.store = Math.min(100, D.store + (1.7 + ph * 0.45) * dt); e.dropT = (e.dropT == null ? 1.2 : e.dropT) - dt; if (e.dropT <= 0) { e.dropT = 2.1 - ph * 0.35; shotDrop10(e, ph); }
    if (D.store >= 75 && !e.warn75) { e.warn75 = 1; word(P.x, P.y - 40, tt('chapters/dg10.18'), '#ff8a8a', 1.6); sfx('warn'); } if (D.store < 70) e.warn75 = 0;
    if (D.store >= 100 && !(e.fullT > 0)) { e.fullT = 1.5; bubble(e, tt('chapters/dg10.19'), 1.6); sfx('ult'); G.fx.push({ k: 'circle', x: P.x, y: P.y, r: 150, t: 0, dur: 1.5 }); }
    if (e.fullT > 0) { e.fullT -= dt; if (D.store < 82) { e.fullT = 0; word(P.x, P.y - 40, tt('chapters/dg10.20'), '#7cf07c', 1.7); } else if (e.fullT <= 0) { G.shake = 14; sfx('slam'); G.fx.push({ k: 'snap10', t: 0, dur: 0.6 }); for (let i = 0; i < 26; i++) burst(P.x + rand(-120, 120), P.y + rand(-90, 90), i % 2 ? '#ffffff' : '#8ab8ff', 3, 110); hurtPlayer(1, { hpFrac: 0.55, force: true }); D.store = 35; } } }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = -1; }
  if (e.st === 'roam') { moveToward(e, P.x, P.y - 10, sp * (1 + ph * 0.2), dt); e.face = P.x > e.x ? -1 : 1;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG10_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0;
      if (pat === 'noti') { e.stT = 1.5; const M = [{ x: P.x, y: P.y }]; for (let i = 0; i < 5 + ph * 2; i++) M.push(o9In(P.x + rand(-120, 120), P.y + rand(-88, 88))); boom11(e, M, 34, 1.05 * fast, 1.8); bubble(e, choice([tt('chapters/dg10.21'), tt('chapters/dg10.22')]), 1.3); }
      if (pat === 'popup') { e.n = 2 + ph; e.stT = 0; bubble(e, tt('chapters/dg10.23'), 1.3); }
      if (pat === 'cheese') cheese10(e, 2.5 * fast, { k: 1.4, stun: 3, ok() { store10(-18); } });
      if (pat === 'bells') { e.stT = 1.5; e.left = 2 + ph; bubble(e, tt('chapters/dg10.24'), 1.2); }
      if (pat === 'vib') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg10.25')); }
      if (pat === 'kin') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(DG10_KIN), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), o9Top(), W.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg10.26'), 1.4); }
      if (pat === 'buffer') { e.stT = 2.8; e.sa = rand(0, 6.28); bubble(e, tt('chapters/dg10.27'), 1.5); }
      if (pat === 'clear') { e.stT = 1.6 * fast; const n = 6, w = (W.W - 40) / n, free = ph > 1 ? 1 : 2, c = clamp(Math.floor((P.x - 20) / w) + (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(rand(0, 2))), 0, n - free); e.lanes = []; for (let i = 0; i < n; i++) if (i < c || i >= c + free) { const x = 20 + w * (i + 0.5); e.lanes.push({ x, w }); G.fx.push({ k: 'line', x, y: o9Top() - 14, a: Math.PI / 2, len: W.H - o9Top(), w: w - 2, t: 0, dur: e.stT }); } bubble(e, tt('chapters/dg10.28'), 1.5); }
      if (pat === 'rain') { e.stT = 3.2; bubble(e, tt('chapters/dg10.29'), 1.5); G.shake = 6; } }
    return; }
  if (e.st === 'popup' && e.stT <= 0) { if (e.n-- > 0) { del10(e, o9In(P.x, P.y), 74, 50, 1.0 * fast, 2.0); for (let i = 0; i < 2 + ph; i++) del10(e, o9In(P.x + rand(-125, 125), P.y + rand(-90, 90)), rand(60, 96), rand(44, 66), 1.0 * fast, 2.0); e.stT = 0.8 * fast; return; } }
  if (e.st === 'bells') { e.shT -= dt; if (e.left > 0 && e.shT <= 0) { e.left--; e.shT = 0.38; const a0 = Math.atan2(P.y - e.y, P.x - e.x), n = 5 + ph * 2; for (let i = 0; i < n; i++) shootAt(e, 'bell10', a0 + (i - (n - 1) / 2) * 0.24, 102 + ph * 8); sfx('ding'); } }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 40)) * 2; if (dashStep(e, 340 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg10.30')); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'buffer') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.11; e.sa += 0.5; for (let i = 0; i < 2 + (ph > 1 ? 1 : 0); i++) { shootAt(e, 'pix10', e.sa + i * 6.2832 / (2 + (ph > 1 ? 1 : 0)), 90); G.projs[G.projs.length - 1].col = ['#8fc8f0', '#ffb6d0', '#ffe08a'][i % 3]; } } }
  if (e.st === 'clear' && e.stT <= 0 && e.lanes) { G.shake = 9; sfx('slam'); for (const l of e.lanes) for (let i = 0; i < 4; i++) burst(l.x + rand(-14, 14), P.y + rand(-90, 90), i % 2 ? '#8ab8ff' : '#ffffff', 5, 130); if (e.lanes.some(l => Math.abs(P.x - l.x) < l.w / 2)) hurtPlayer(e.atk * 2.2, e); e.lanes = null; }
  if (e.st === 'rain') { e.shT -= dt; if (e.shT <= 0) { e.shT = 0.28; boom11(e, [o9In(P.x + rand(-70, 70), P.y + rand(-60, 60))], 30, 0.8, 1.5); } }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; }
}

regDungeon({
  id: 'stor', ch: 10, lv: 50, chNeed: 10, map: 40, tries: 2, time: 300, L: 50,
  name: tt('chapters/dg10.31'), boss: 'storking', region: tt('chapters/dg10.32'), party: tt('chapters/dg10.33'),
  desc: tt('chapters/dg10.34'),
  // 4인 기준 능력치 · 공격은 최대 HP 비례(pct: 기본 한 대 = 최대 HP 13%)
  stat: { hp: 220000000, atk: 6700, def: 420, pct: 0.13 },
  reward: { gold: 8000000, stones: 600, first: 2000 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg (불멸 없음) */
  drop: { myth: 0.01, leg: 0.04 },
  story: DG10_STORY,
  mons: {
    storking: { name: tt('chapters/dg10.31'), spr: 'storage', scale: 3.2, crown: 1, hp: 220000000, atk: 6700, def: 420, spd: 36, xp: 1050000, gold: [97000, 115000], r: 28, ai: 'storking', boss: 1, col: '#8ab8ff', drops: [] }
  },
  ai: { storking: dgStore },
  items: {
    st_cable: { slot: 'weapon', name: tt('chapters/dg10.35'), rar: 4, atk: 130, crit: 0.12, icon: 'cable10', tier: 8, w: { reach: 38, arc: 172, mul: 1.25, rate: 2.2, kb: 150, style: 'swing' }, desc: tt('chapters/dg10.36') },
    st_case: { slot: 'armor', name: tt('chapters/dg10.37'), rar: 4, def: 69, hp: 740, color: '#4a5a8a', icon: 'jacket', tier: 8, desc: tt('chapters/dg10.38') },
    st_headset: { slot: 'hat', name: tt('chapters/dg10.39'), rar: 3, def: 24, mp: 148, crit: 0.1, color: '#ffffff', icon: 'hat', tier: 5, desc: tt('chapters/dg10.40') },
    st_slip: { slot: 'shoes', name: tt('chapters/dg10.41'), rar: 3, spd: 0.42, def: 15, color: '#8ab8ff', icon: 'shoes', tier: 5, desc: tt('chapters/dg10.42') },
    st_bag: { slot: 'bag', name: tt('chapters/dg10.43'), rar: 3, atk: 21, mp: 129, crit: 0.095, color: '#5a6078', icon: 'bag', tier: 5, desc: tt('chapters/dg10.44') },
    st_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg10.45'), rar: 3, atk: 24, crit: 0.095, hp: 163, cd: 0.33, color: '#a8dcff', icon: 'lens', tier: 5, desc: tt('chapters/dg10.46') },
    st_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg10.47'), rar: 3, atk: 46, def: 23, aspd: 0.14, color: '#6a6f8a', icon: 'glove', tier: 5, desc: tt('chapters/dg10.48') }
  },
  book: { k: 'dg_stor', name: tt('chapters/dg10.49'), txt: tt('chapters/dg10.50'), mul: 1.13 },
  eqSets: [{ k: 'st_set', name: tt('chapters/dg10.51'), ids: ['st_cable', 'st_case', 'st_headset', 'st_slip', 'st_bag', 'st_lens', 'st_glove'],
    tiers: [[2, { atk: 0.15 }], [3, { def: 0.26 }], [5, { cd: 0.7, boss: 0.36 }], [7, { atk: 0.28, hp: 0.28, boss: 0.36 }]],
    tierTxt: [tt('chapters/dg10.52'), tt('chapters/dg10.53'), tt('chapters/dg10.54'), tt('chapters/dg10.55')],
    txt: tt('chapters/dg10.56') }]
});
