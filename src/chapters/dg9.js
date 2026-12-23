// ===================== 보스 던전 9 · 목욕 대마왕 (12/23) =====================
// 보물 창고에서 뒹군 보리(와 사흘 안 씻은 오빠)를 씻기려는 욕조가 벌떡 일어섬. 「우리 애는 내가 씻겨!」 · 「너부터 때를 밀어 주지!」
// 광장 → 눈 온 아파트 광장 → 보스 문(play/dboss.js) → 전투는 애견 미용실(9장 STAGE 35 맵).
// 하루 2번 · Lv50 + 9장 1번 클리어 · 자동사냥 불가 · 최대 HP 비례 피해(stat.pct 12%) · 필살 패턴 6단계(play/dbult.js)
// 낮은 확률로 단계 세트 「뽀송뽀송」(전설 5 · 신화 2). 불멸은 아직 없음

import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward, word } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const btTop = () => (G.world.top || 34) + 20;
const btIn = (x, y) => ({ x: clamp(x, 40, G.world.W - 40), y: clamp(y, btTop(), G.world.H - 36) });
const btEll = (c, r) => { const dx = (G.P.x - c.x) / r, dy = (G.P.y - c.y) / (r * 0.6); return dx * dx + dy * dy <= 1; };
function btBoom(e, marks, r, k, col) { G.shake = 6; sfx('slam'); for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); } if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e); }
/** 미용실 친구들 호출 */
const BT_KIN = ['foam9', 'dryer9', 'snip9', 'fur9'];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG9_STORY = [
  { scene: 'hliving', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -22, pose: 'idle', dir: 'down' }, hus: { x: 18 }, bori: { x: -54, pose: 'sit', face: 1, y: 4 }, mud: -100 }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/dg9.1') },
      { who: 'hee', text: tt('chapters/dg9.2') },
      { who: 'sys', text: tt('chapters/dg9.3'), do() { A_().bori.x = 900; sfx('gohome'); } },
      { who: 'hee', text: tt('chapters/dg9.4') },
      { who: 'hus', text: tt('chapters/dg9.5') },
      { who: 'hee', text: tt('chapters/dg9.6') }] },
  { scene: 'bgroom', bgm: 'dark', init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'right' }, hus: { x: -58 }, bori: { x: -80, pose: 'sit', face: 1, y: 4 }, mons: [] }); },
    update(A, dt, t) { if (t > 0.8 && !A.mons.length) { A.mons = [{ type: 'bathtub', x: 46, y: 0, t0: G.time, sc: 2.1 }]; G.shake = 6; sfx('boss'); } }, dur: 1.6 },
  { delay: 0.2, lines: [
      { who: 'sys', text: tt('chapters/dg9.7') },
      { who: 'bath', text: tt('chapters/dg9.8') },
      { who: 'hee', text: tt('chapters/dg9.9') },
      { who: 'hus', text: tt('chapters/dg9.10') },
      { who: 'bath', text: tt('chapters/dg9.11') },
      { who: 'hee', text: tt('chapters/dg9.12'), do() { A_().aura = true; G.shake = 4; sfx('ult'); } },
      { who: 'hee', text: tt('chapters/dg9.13'), do() { A_().aura = false; A_().hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 거품 함정(밟으면 미끄러짐) · 고무오리 부채꼴 · 때밀이 돌진 · 회전 샤워(물줄기 2개) · 미용실 친구 호출
// 2단계(체력 60% 아래): + 배수구(끌려감 → 한가운데 쾅) · 물 넘친다(세로 줄 가운데 빈 줄만 안전)
// 3단계(25% 아래): 물줄기 3개 · 빈 줄 1개 · 소나기
const DG9_PATS = [
  ['soap', 'duck', 'scrub', 'shower', 'kin'],
  ['drain', 'duck', 'flood', 'soap', 'scrub', 'shower', 'kin'],
  ['rain', 'flood', 'shower', 'scrub', 'drain', 'duck', 'soap', 'kin']
];
function dgBath(e, dt, sp) {
  const P = G.P, W = G.world, ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'bubpop', x: e.x, y: e.y - 20, r: 70, t: 0, dur: 0.9 }); bubble(e, ph === 1 ? tt('chapters/dg9.14') : tt('chapters/dg9.15'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  // 거품 함정: 밟으면 가던 쪽으로 쭉 미끄러짐
  e.slipT = (e.slipT || 0) - dt; if (e.slipT <= 0 && !(P.inv > 1)) for (const f of G.fx) if (f.k === 'soap9' && f.t > 0.5 && btEll(f, f.r)) { e.slipT = 1.1; const a = P.moving ? Math.atan2(P.fy, P.fx) : Math.atan2(P.y - e.y, P.x - e.x); P.kbx = Math.cos(a) * 230; P.kby = Math.sin(a) * 230; hurtPlayer(e.atk * 0.55, { pct: e.pct, atk: e.atk, noKb: 1, x: f.x, y: f.y }); word(P.x, P.y - 32, tt('chapters/dg9.16'), '#9fe8ff', 1.8); G.fx.push({ k: 'bubpop', x: P.x, y: P.y - 4, r: 24, t: 0, dur: 0.45 }); f.dur = Math.min(f.dur, f.t + 0.4); break; }
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, P.x, P.y - 10, sp * (1 + ph * 0.2), dt); e.face = P.x > e.x ? -1 : 1;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG9_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0; e.done1 = 0;
      if (pat === 'soap') { e.stT = 0.9; const n = 5 + ph * 2; for (let i = 0; i < n; i++) { const m = btIn(P.x + (i ? rand(-120, 120) : 0), P.y + (i ? rand(-90, 90) : 26)); G.fx.push({ k: 'soap9', x: m.x, y: m.y, r: 26, t: 0, dur: 8.5 }); } bubble(e, choice([tt('chapters/dg9.17'), tt('chapters/dg9.18')]), 1.2); sfx('pop'); }
      if (pat === 'duck') { e.stT = 1.5; e.left = 2 + ph; bubble(e, tt('chapters/dg9.19'), 1.2); }
      if (pat === 'scrub') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, choice([tt('chapters/dg9.20'), tt('chapters/dg9.21')])); }
      if (pat === 'shower') { e.stT = 3.6; e.ja = Math.atan2(P.y - e.y, P.x - e.x) + 0.7; e.js = Math.random() < 0.5 ? 1 : -1; const n = 2 + (ph > 1 ? 1 : 0); e.jf = { k: 'jet9', x: e.x, y: e.y - 10, ang: Array.from({ length: n }, (_, i) => e.ja + i * 6.2832 / n), len: 260, w: 26, live: false, t: 0, dur: 3.6 }; G.fx.push(e.jf); bubble(e, tt('chapters/dg9.22'), 1.4); sfx('warn'); }
      if (pat === 'kin') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(BT_KIN), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), btTop(), W.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg9.23'), 1.3); }
      if (pat === 'drain') { e.stT = 2.9 * fast; const m = btIn(P.x + rand(-50, 50), P.y + rand(-36, 36)); e.dr = m; e.drT = e.stT; G.fx.push({ k: 'drain9', x: m.x, y: m.y, r: 120, t: 0, dur: e.stT + 0.2 }); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 48, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg9.24'), 1.5); sfx('gohome'); }
      if (pat === 'flood') { e.stT = 1.6 * fast; const n = 6, w = (W.W - 40) / n, free = ph > 1 ? 1 : 2, c = clamp(Math.floor((P.x - 20) / w) + (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(rand(0, 2))), 0, n - free); e.lanes = []; for (let i = 0; i < n; i++) if (i < c || i >= c + free) { const x = 20 + w * (i + 0.5); e.lanes.push({ x, w }); G.fx.push({ k: 'line', x, y: btTop() - 14, a: Math.PI / 2, len: W.H - btTop(), w: w - 2, t: 0, dur: e.stT }); } bubble(e, tt('chapters/dg9.25'), 1.4); }
      if (pat === 'rain') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg9.26'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'duck') { e.shT -= dt; if (e.left > 0 && e.shT <= 0) { e.left--; e.shT = 0.38; const a0 = Math.atan2(P.y - e.y, P.x - e.x), n = 5 + ph * 2; for (let i = 0; i < n; i++) shootAt(e, 'duckp', a0 + (i - (n - 1) / 2) * 0.24, 98 + ph * 8); sfx('pop'); } }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 14)) * 4; if (Math.random() < dt * 8) G.fx.push({ k: 'soap9', x: e.x, y: e.y, r: 20, t: 0, dur: 4 });
    if (dashStep(e, 330 + ph * 40, dt) || e.stT <= 0) { e.hopY = 0; G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg9.27')); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'shower') { const f = e.jf; if (f) { f.x = e.x; f.y = e.y - 10; if (f.t > 1.0 * fast) { if (!f.live) { f.live = true; sfx('gohome'); } const n = f.ang.length; e.ja += e.js * (0.75 + ph * 0.14) * dt; f.ang = Array.from({ length: n }, (_, i) => e.ja + i * 6.2832 / n); e.jhT = (e.jhT || 0) - dt; if (e.jhT <= 0) for (const a of f.ang) { const ux = Math.cos(a), uy = Math.sin(a), rx = P.x - f.x, ry = P.y - 8 - f.y, al = rx * ux + ry * uy; if (al > 12 && al < 274 && Math.abs(-rx * uy + ry * ux) < 15) { e.jhT = 0.7; hurtPlayer(e.atk * 1.7, e); break; } } } } }
  if (e.st === 'drain' && e.dr) { const d = Math.hypot(P.x - e.dr.x, P.y - e.dr.y) || 1, el = e.drT - e.stT; if (d < 170 && el > 0.35) { const k = (52 + ph * 12) * dt; P.x -= (P.x - e.dr.x) / d * Math.min(d, k); P.y -= (P.y - e.dr.y) / d * Math.min(d, k); } if (e.stT <= 0) { btBoom(e, [e.dr], 48, 2.3, '#6fb8ff'); e.dr = null; } }
  if (e.st === 'flood' && e.stT <= 0 && e.lanes) { G.shake = 9; sfx('slam'); for (const l of e.lanes) for (let i = 0; i < 4; i++) burst(l.x + rand(-14, 14), P.y + rand(-90, 90), i % 2 ? '#6fb8ff' : '#d6f0ff', 5, 130); if (e.lanes.some(l => Math.abs(P.x - l.x) < l.w / 2)) hurtPlayer(e.atk * 2.2, e); e.lanes = null; }
  if (e.st === 'rain') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.28; const m = btIn(P.x + rand(-70, 70), P.y + rand(-60, 60)); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; btBoom(e, [m], 30, 1.5, '#6fb8ff'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; e.done1 = 0; e.jf = null; }
}

regDungeon({
  id: 'bath', ch: 9, lv: 50, chNeed: 9, map: 34, tries: 2, time: 300, L: 46,
  name: tt('chapters/dg9.28'), boss: 'bathking', region: tt('chapters/dg9.29'), party: tt('chapters/dg9.30'),
  desc: tt('chapters/dg9.31'),
  // 4인 기준 능력치 · 공격은 최대 HP 비례(pct: 기본 한 대 = 최대 HP 12%)
  stat: { hp: 185000000, atk: 6000, def: 380, pct: 0.12 },
  reward: { gold: 1800000, stones: 540, first: 1800 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg (불멸 없음) */
  drop: { myth: 0.01, leg: 0.04 },
  story: DG9_STORY,
  mons: {
    bathking: { name: tt('chapters/dg9.28'), spr: 'bathtub', scale: 3.0, crown: 1, hp: 185000000, atk: 6000, def: 380, spd: 36, xp: 900000, gold: [88000, 105000], r: 27, ai: 'bathking', boss: 1, col: '#9fe8ff', drops: [] }
  },
  ai: { bathking: dgBath },
  items: {
    bt_shower: { slot: 'weapon', name: tt('chapters/dg9.32'), rar: 4, atk: 121, crit: 0.116, icon: 'shower9', tier: 7, w: { reach: 36, arc: 172, mul: 1.22, rate: 2.2, kb: 150, style: 'swing' }, desc: tt('chapters/dg9.33') },
    bt_rain: { slot: 'armor', name: tt('chapters/dg9.34'), rar: 4, def: 68, hp: 700, color: '#ffd84a', icon: 'jacket', tier: 7, desc: tt('chapters/dg9.35') },
    bt_towel: { slot: 'hat', name: tt('chapters/dg9.36'), rar: 3, def: 22, mp: 135, crit: 0.096, color: '#ffffff', icon: 'hat', tier: 4, desc: tt('chapters/dg9.37') },
    bt_slip: { slot: 'shoes', name: tt('chapters/dg9.38'), rar: 3, spd: 0.4, def: 14, color: '#6fb8ff', icon: 'shoes', tier: 4, desc: tt('chapters/dg9.39') },
    bt_basket: { slot: 'bag', name: tt('chapters/dg9.40'), rar: 3, atk: 19, mp: 117, crit: 0.091, color: '#7cc8b8', icon: 'bag', tier: 4, desc: tt('chapters/dg9.41') },
    bt_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg9.42'), rar: 3, atk: 22, crit: 0.091, hp: 148, cd: 0.3, color: '#4fc8ff', icon: 'lens', tier: 4, desc: tt('chapters/dg9.43') },
    bt_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg9.44'), rar: 3, atk: 42, def: 21, aspd: 0.13, color: '#5fb04a', icon: 'glove', tier: 4, desc: tt('chapters/dg9.45') }
  },
  book: { k: 'dg_bath', name: tt('chapters/dg9.46'), txt: tt('chapters/dg9.47'), mul: 1.12 },
  eqSets: [{ k: 'bt_set', name: tt('chapters/dg9.48'), ids: ['bt_shower', 'bt_rain', 'bt_towel', 'bt_slip', 'bt_basket', 'bt_lens', 'bt_glove'],
    tiers: [[2, { atk: 0.14 }], [3, { def: 0.24 }], [5, { cd: 0.65, boss: 0.34 }], [7, { atk: 0.26, hp: 0.26, boss: 0.34 }]],
    tierTxt: [tt('chapters/dg9.49'), tt('chapters/dg9.50'), tt('chapters/dg9.51'), tt('chapters/dg9.52')],
    txt: tt('chapters/dg9.53') }]
});
