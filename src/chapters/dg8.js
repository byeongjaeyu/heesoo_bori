// ===================== 보스 던전 8 · 명절 잔소리 대마왕 (12/22 사용자 「8스테이지랑 보스 만들어줘」) =====================
// 연휴 마지막 날 밤, 친척들 잔소리가 천장까지 차올라 커다란 말풍선 대마왕이 됨. 희수: 「잔소리라면 내가 원조야.」
// 잔소리 내용은 가벼운 것만(연봉·라떼·옆집 딸·보리는 언제 말하니) — 몸무게·임신·집 이야기는 쓰지 말 것(실제 부부가 주인공).
// 광장 → 설날 마당 광장 → 보스 문(play/dboss.js) → 전투는 큰집 거실(8장 STAGE 32 맵).
// 하루 2번 · Lv50 + 8장 1번 클리어 · 자동사냥 불가 · 보스 공격은 최대 HP 비례(%) 피해(stat.pct 11%) · 필살 패턴 5단계(play/dbult.js)
// 낮은 확률로 단계 세트 「색동 설빔」(전설 5 · 신화 2). 불멸은 아직 없음(다음 세대 불멸 세트를 넣을 자리).

import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { regDungeon } from '../core/chapter.js';
import { G } from '../core/state.js';
import { bubble, burst, hurtPlayer, moveToward, word } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { A_, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const nkTop = () => (G.world.top || 34) + 20;
const nkIn = (x, y) => ({ x: clamp(x, 40, G.world.W - 40), y: clamp(y, nkTop(), G.world.H - 36) });
/** 바닥 원 = 세로 0.6 배 타원 (그림과 같은 모양) */
const nkEll = (c, r) => { const dx = (G.P.x - c.x) / r, dy = (G.P.y - c.y) / (r * 0.6); return dx * dx + dy * dy <= 1; };
function nkBoom(e, marks, r, k, col) {
  G.shake = 6; sfx('slam');
  for (const m of marks) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r, col, t: 0, dur: 0.35 }); burst(m.x, m.y, col, 10, 90); }
  if (marks.some(m => Math.hypot(G.P.x - m.x, G.P.y - m.y) < r)) hurtPlayer(e.atk * k, e);
}
/** 8장 명절 친구들 (친척 호출) */
const NK_KIN = ['remote8', 'pear8', 'cushion8', 'yut8', 'horse8', 'bowl8'];
/** 질문 타임: [질문, 피하는 대답(안전), 걸려드는 대답 둘] */
const NK_ASK = () => [
  [tt('chapters/dg8.1'), tt('chapters/dg8.2'), tt('chapters/dg8.3'), tt('chapters/dg8.4')],
  [tt('chapters/dg8.5'), tt('chapters/dg8.6'), tt('chapters/dg8.7'), tt('chapters/dg8.8')],
  [tt('chapters/dg8.9'), tt('chapters/dg8.10'), tt('chapters/dg8.11'), tt('chapters/dg8.12')],
  [tt('chapters/dg8.13'), tt('chapters/dg8.14'), tt('chapters/dg8.15'), tt('chapters/dg8.16')]
];

// ---------- 입장 이야기 (처음 한 번) ----------
const DG8_STORY = [
  { scene: 'ninlaw', bgm: 'story',
    init(A) { clearA(A); Object.assign(A, { hee: { x: -26, pose: 'idle', dir: 'down', han: true }, hus: { x: 14 }, bori: { x: -54, pose: 'sit', face: 1, y: 4 } }); },
    delay: 0.8, lines: [
      { who: 'sys', text: tt('chapters/dg8.17') },
      { who: 'sys', text: tt('chapters/dg8.18') },
      { who: 'hee', text: tt('chapters/dg8.19'), do() { A_().hee.sweat = true; } },
      { who: 'hus', text: tt('chapters/dg8.20') },
      { who: 'sys', text: tt('chapters/dg8.21'), do() { A_().hee.sweat = false; G.shake = 8; sfx('boss'); } }] },
  { scene: 'ninlaw', bgm: 'dark', init(A) { clearA(A); Object.assign(A, { hee: { x: -30, pose: 'idle', dir: 'right', han: true }, hus: { x: -6 }, bori: { x: -54, pose: 'sit', face: 1, y: 2 }, mons: [] }); },
    update(A, dt, t) { if (t > 0.8 && !A.mons.length) { A.mons = [{ type: 'nagking', x: 56, y: 0, t0: G.time, sc: 2.2 }]; G.shake = 6; sfx('boss'); } }, dur: 1.6 },
  { delay: 0.2, lines: [
      { who: 'nagk', text: tt('chapters/dg8.22') },
      { who: 'nagk', text: tt('chapters/dg8.23') },
      { who: 'hee', text: tt('chapters/dg8.24'), do() { A_().hee.alert = true; A_().hee.shake = true; } },
      { who: 'hus', text: tt('chapters/dg8.25'), do() { A_().hee.alert = false; A_().hee.shake = false; } },
      { who: 'hee', text: tt('chapters/dg8.26') },
      { who: 'hee', text: tt('chapters/dg8.27'), do() { A_().hee.fist = true; sfx('smash'); } }] }
];

// ---------- 보스 패턴 ----------
// 1단계: 잔소리 부채꼴 · 질문 타임(맞는 대답 칸으로) · 「나 때는 말이야」 연속 돌진 · 삿대질(예고 선 3개) · 친척 호출(8장 몬스터)
// 2단계(체력 60% 아래, 「내가 그런 뜻이 아니고!」): + 「옆집 딸은~」 비교(가로·세로 줄) · 한숨 「에휴~」(밀려남 — 보스 곁이 안전)
// 3단계(25% 아래, 「내 말 아직 안 끝났다!!」): 더 빠르고 질문 칸 색 힌트가 사라짐 · 덕담 소나기(예고 원 비 3초)
const DG8_PATS = [
  ['ask', 'nagfan', 'latte', 'finger', 'kin'],
  ['sigh', 'nagfan', 'compare', 'ask', 'latte', 'finger', 'kin'],
  ['bless', 'ask', 'compare', 'latte', 'sigh', 'nagfan', 'finger', 'kin']
];
function dgNagking(e, dt, sp) {
  const ph = e.hp < e.maxHp * 0.25 ? 2 : e.hp < e.maxHp * 0.6 ? 1 : 0, fast = 1 - ph * 0.15; e.stT -= dt;
  if (ph !== (e.ph || 0)) { e.ph = ph; e.st = 'roam'; e.stT = 1.2; G.shake = 10; sfx('boss'); G.fx.push({ k: 'ring', x: e.x, y: e.y - 20, r: 80, col: '#ff7b8a', t: 0, dur: 0.9 });
    bubble(e, ph === 1 ? tt('chapters/dg8.28') : tt('chapters/dg8.29'), 1.8); if (G.dboss) G.dboss.phase = ph; }
  if (e.st !== 'dash') e.hopY = 6 + Math.sin(e.t * 2.2) * 4;
  if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.8; e.cyc = 0; }
  if (e.st === 'roam') { moveToward(e, G.P.x, G.P.y - 14, sp * (1 + ph * 0.2), dt); e.face = G.P.x > e.x ? -1 : 1;
    if (e.stT <= 0) { e.cyc = (e.cyc || 0) + 1; const L = DG8_PATS[ph], pat = L[e.cyc % L.length]; e.st = pat; e.shT = 0; e.done1 = 0;
      if (pat === 'nagfan') { e.stT = 1.5; e.left = 2 + ph; bubble(e, choice([tt('chapters/dg8.30'), tt('chapters/dg8.31'), tt('chapters/dg8.32')]), 1.3); }
      if (pat === 'ask') { // 질문 타임: 대답 칸 3개 — 맞는 칸(초록) 안에 있어야 안전
        const Q = choice(NK_ASK()), order = [0, 1, 2].sort(() => Math.random() - 0.5), c = nkIn(G.P.x, G.P.y), cx = clamp(c.x, 120, G.world.W - 120), cy = clamp(c.y, nkTop() + 50, G.world.H - 90);
        const at = [[-78, 26], [0, -44], [78, 26]]; e.zones = at.map(([dx, dy], i) => Object.assign(nkIn(cx + dx, cy + dy), { label: Q[1 + order[i]], ok: order[i] === 0 }));
        e.stT = ph > 1 ? 2.9 : 2.5; G.fx.push({ k: 'quiz', zones: e.zones, r: 36, hint: ph < 2, x: cx, y: cy, t: 0, dur: e.stT }); bubble(e, Q[0], e.stT); sfx('warn'); }
      if (pat === 'latte') { e.st = 'tele'; e.dashN = 2 + (ph > 1 ? 1 : 0); e.stT = 0.6 * fast; aimDash(e, 280, e.r * 1.2, choice([tt('chapters/dg8.33'), tt('chapters/dg8.34')])); }
      if (pat === 'finger') { e.stT = 1.0 * fast; const a = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = ph > 1 ? 5 : 3; e.las = Array.from({ length: n }, (_, i) => a + (i - (n - 1) / 2) * 0.42); for (const l of e.las) G.fx.push({ k: 'line', x: e.x, y: e.y - 8, a: l, len: 270, w: 24, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg8.35'), 1.1); }
      if (pat === 'kin') { e.stT = 0.8; for (let i = 0; i < 3 + ph; i++) { const m = spawnEnemy(choice(NK_KIN), e.x + rand(-60, 60), clamp(e.y + rand(-10, 40), nkTop(), G.world.H - 30)); m.spawnT = 0.6; } bubble(e, tt('chapters/dg8.36'), 1.3); }
      if (pat === 'compare') { e.stT = 1.4 * fast; const W = G.world, cx = clamp(G.P.x, 40, W.W - 40), cy = clamp(G.P.y, nkTop() + 10, W.H - 40); e.cols = [cx, cx + (cx > W.W / 2 ? -84 : 84)]; e.rows = [cy, cy + (cy > W.H / 2 ? -84 : 84)];
        for (const x of e.cols) G.fx.push({ k: 'line', x, y: nkTop() - 10, a: Math.PI / 2, len: W.H - nkTop(), w: 30, t: 0, dur: e.stT }); for (const y of e.rows) G.fx.push({ k: 'line', x: 20, y, a: 0, len: W.W - 40, w: 30, t: 0, dur: e.stT }); bubble(e, choice([tt('chapters/dg8.37'), tt('chapters/dg8.38')]), 1.3); }
      if (pat === 'sigh') { e.stT = 2.0 * fast; const W = G.world; G.fx.push({ k: 'ultzone', holes: [{ x: e.x, y: e.y }], r: 84, W: W.W, H: W.H, t: 0, dur: e.stT }); bubble(e, tt('chapters/dg8.39'), 1.8); sfx('gohome'); }
      if (pat === 'bless') { e.stT = 3.2; e.skyT = 0; bubble(e, tt('chapters/dg8.40'), 1.4); G.shake = 6; } }
    return; }
  if (e.st === 'nagfan') { e.shT -= dt; if (e.left > 0 && e.shT <= 0) { e.left--; e.shT = 0.36; const a0 = Math.atan2(G.P.y - e.y, G.P.x - e.x), n = 5 + ph * 2; for (let i = 0; i < n; i++) shootAt(e, 'saying', a0 + (i - (n - 1) / 2) * 0.24, 96 + ph * 8); sfx('nag'); } }
  if (e.st === 'ask' && e.stT <= 0 && !e.done1) { e.done1 = 1; const Z = e.zones || [], ok = Z.find(z => z.ok), hit = Z.find(z => nkEll(z, 36)); G.shake = 7; sfx('slam');
    for (const z of Z) G.fx.push({ k: 'ring', x: z.x, y: z.y, r: 36, col: z.ok ? '#7cf07c' : '#ff3a5a', t: 0, dur: 0.45 });
    if (ok && hit === ok) { word(G.P.x, G.P.y - 34, tt('chapters/dg8.41'), '#7cf07c', 1.8); sfx('ding'); e.stT = 0.8; } else { bubble(e, tt('chapters/dg8.42'), 1.2); hurtPlayer(e.atk * 2.4, e); } e.zones = null; if (hit === ok) { e.st = 'dizzy'; return; } }
  if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.9; } return; }
  if (e.st === 'dash') { e.hopY = Math.abs(Math.sin(e.t * 14)) * 5;
    if (dashStep(e, 330 + ph * 40, dt) || e.stT <= 0) { G.shake = 4; if (--e.dashN > 0) { e.st = 'tele'; e.stT = 0.45 * fast; aimDash(e, 280, e.r * 1.2, tt('chapters/dg8.43')); } else { e.st = 'roam'; e.stT = 1.4 * fast; } } return; }
  if (e.st === 'finger' && e.stT <= 0 && e.las) { G.shake = 6; sfx('slam'); const on = e.las.some(l => { const ux = Math.cos(l), uy = Math.sin(l), rx = G.P.x - e.x, ry = G.P.y - (e.y - 8), al = rx * ux + ry * uy; return al > -6 && al < 276 && Math.abs(-rx * uy + ry * ux) < 16; }); for (const l of e.las) burst(e.x + Math.cos(l) * 70, e.y + Math.sin(l) * 70, '#ff7b8a', 8, 120); if (on) hurtPlayer(e.atk * 2.0, e); e.las = null; }
  if (e.st === 'compare' && e.stT <= 0 && e.cols) { G.shake = 7; sfx('slam'); burst(G.P.x, G.P.y, '#ffd84a', 14, 130); if (e.cols.some(x => Math.abs(G.P.x - x) < 17) || e.rows.some(y => Math.abs(G.P.y - y) < 17)) hurtPlayer(e.atk * 2.2, e); e.cols = e.rows = null; }
  if (e.st === 'sigh') { // 한숨에 밀려남 — 보스 둘레 84 안에서 버텨야 안전
    const d = Math.hypot(G.P.x - e.x, G.P.y - e.y) || 1; if (d < 300) { const k = (46 + ph * 10) * dt; G.P.x = clamp(G.P.x + (G.P.x - e.x) / d * k, 24, G.world.W - 24); G.P.y = clamp(G.P.y + (G.P.y - e.y) / d * k, nkTop() - 10, G.world.H - 20); }
    if (e.stT <= 0 && !e.done1) { e.done1 = 1; G.shake = 9; sfx('slam'); G.fx.push({ k: 'ring', x: e.x, y: e.y, r: 84, col: '#7cf07c', t: 0, dur: 0.4 }); if (!nkEll(e, 84)) hurtPlayer(e.atk * 2.6, e); } }
  if (e.st === 'bless') { e.skyT -= dt; if (e.skyT <= 0) { e.skyT = 0.3; const m = nkIn(G.P.x + rand(-70, 70), G.P.y + rand(-60, 60)); G.fx.push({ k: 'circle', x: m.x, y: m.y, r: 30, t: 0, dur: 0.8 }); (e.rain = e.rain || []).push({ x: m.x, y: m.y, t: 0.8 }); }
    for (const m of e.rain || []) if ((m.t -= dt) <= 0 && !m.done) { m.done = 1; nkBoom(e, [m], 30, 1.5, '#ff7b8a'); } e.rain = (e.rain || []).filter(m => !m.done); }
  if (e.stT <= 0 && e.st !== 'roam') { e.st = 'roam'; e.stT = (ph ? 1.1 : 1.6) * fast; e.rain = []; e.done1 = 0; }
}

regDungeon({
  id: 'holi', ch: 8, lv: 50, chNeed: 8, map: 31, tries: 2, time: 300, L: 42,
  name: tt('chapters/dg8.44'), boss: 'nagking', region: tt('chapters/dg8.45'), party: tt('chapters/dg8.46'),
  desc: tt('chapters/dg8.47'),
  // 4인 기준 능력치 · 공격은 최대 HP 비례(pct: 기본 한 대 = 최대 HP 11%)
  stat: { hp: 155000000, atk: 5400, def: 340, pct: 0.11 },
  reward: { gold: 1600000, stones: 480, first: 1600 },
  /** 클리어할 때마다 한 번 굴림: 신화 조각 drop.myth · 전설 조각 drop.leg (불멸 없음) */
  drop: { myth: 0.01, leg: 0.04 },
  story: DG8_STORY,
  mons: {
    nagking: { name: tt('chapters/dg8.44'), spr: 'nagking', scale: 3.0, crown: 1, hp: 155000000, atk: 5400, def: 340, spd: 36, xp: 800000, gold: [80000, 96000], r: 27, ai: 'nagking', boss: 1, col: '#ff7b8a', fly: 1, drops: [] }
  },
  ai: { nagking: dgNagking },
  items: {
    sl_hyoja: { slot: 'weapon', name: tt('chapters/dg8.48'), rar: 4, atk: 110, crit: 0.11, icon: 'hyoja', tier: 7, w: { reach: 35, arc: 172, mul: 1.2, rate: 2.2, kb: 150, style: 'swing' }, desc: tt('chapters/dg8.49') },
    sl_hanbok: { slot: 'armor', name: tt('chapters/dg8.50'), rar: 4, def: 62, hp: 640, color: '#e8414f', icon: 'dress', tier: 7, desc: tt('chapters/dg8.51') },
    sl_daenggi: { slot: 'hat', name: tt('chapters/dg8.52'), rar: 3, def: 20, mp: 123, crit: 0.088, color: '#fff2e6', icon: 'hat', tier: 4, desc: tt('chapters/dg8.53') },
    sl_kkotsin: { slot: 'shoes', name: tt('chapters/dg8.54'), rar: 3, spd: 0.38, def: 13, color: '#ff9fcf', icon: 'shoes', tier: 4, desc: tt('chapters/dg8.55') },
    sl_pouch: { slot: 'bag', name: tt('chapters/dg8.56'), rar: 3, atk: 17, mp: 106, crit: 0.083, color: '#c0306a', icon: 'bag', tier: 4, desc: tt('chapters/dg8.57') },
    sl_lens: { slot: 'lens', acc: 1, name: tt('chapters/dg8.58'), rar: 3, atk: 20, crit: 0.083, hp: 135, cd: 0.27, color: '#b45cff', icon: 'lens', tier: 4, desc: tt('chapters/dg8.59') },
    sl_glove: { slot: 'glove', acc: 1, name: tt('chapters/dg8.60'), rar: 3, atk: 38, def: 19, aspd: 0.12, color: '#ffe27a', icon: 'glove', tier: 4, desc: tt('chapters/dg8.61') }
  },
  book: { k: 'dg_holi', name: tt('chapters/dg8.62'), txt: tt('chapters/dg8.63'), mul: 1.11 },
  eqSets: [{ k: 'sl_set', name: tt('chapters/dg8.64'), ids: ['sl_hyoja', 'sl_hanbok', 'sl_daenggi', 'sl_kkotsin', 'sl_pouch', 'sl_lens', 'sl_glove'],
    tiers: [[2, { atk: 0.13 }], [3, { def: 0.22 }], [5, { cd: 0.6, boss: 0.32 }], [7, { atk: 0.24, hp: 0.24, boss: 0.32 }]],
    tierTxt: [tt('chapters/dg8.65'), tt('chapters/dg8.66'), tt('chapters/dg8.67'), tt('chapters/dg8.68')],
    txt: tt('chapters/dg8.69') }]
});
