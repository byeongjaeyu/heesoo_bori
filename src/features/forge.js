// ===================== 재련 공방 (12/22 사용자 「장비제련 액션이 막 한번에 50번 한번에 200번 너무 uiux가 민숭맹숭해」) =====================
// 재련을 누르면 화면 전체가 공방으로: 희수가 모루 위 장비를 망치로 두드리고, 줄이 슬롯처럼 돌다가 하나씩 멈춤.
//  · 한 번 재련 = 결과를 먼저 굴려 저장하고(중간에 꺼도 되돌아가지 않게) 보여 주기만 함.
//  · 자동 재련 = refRun(features/refine.js)을 정말 한 번씩 굴림 — 처음엔 천천히, 갈수록 빨라짐. 아무 때나 「멈추기」, 목표 아닌 신화가 나와도 멈춰서 물어봄.
// 상태 F.st: roll(두드리는 중) → reveal(줄이 하나씩 멈춤) → done(버튼) / pause(목표 아닌 신화). 시간은 forgeTick(dt) 하나로 흐름(e2e 가 직접 부름).

import { $ } from '../sys/dom.js';
import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { sprBlit } from '../draw/sprite.js';
import { boriSpr, heeSet, itemSpr } from '../draw/render.js';
import { ITEMS } from '../core/data.js';
import { REF_GRADE, refAim, refCost, refFrac, refHit, refLineN, refLineTxt, refOf, refOptName, refPool, refRoll } from '../core/refine.js';
import { refAimIt, refCommit, refLock, refOldLoose, refRun, refine } from './refine.js';
import { G } from '../core/state.js';
import { toast } from '../ui/dialog.js';
import { confirmBox, enhFx, renderMenu } from '../ui/menu.js';
import { tt } from '../sys/i18n.js';

/** 공방 장면 크기 (도트 단위) · 보이는 창의 왼쪽 위 */
const FG_W = 108, FG_H = 64, FG_X = 4, FG_Y = 11, FG_GLOW = ['#ffb06a', '#6cc4ff', '#ffb52e', '#ff7ad0'];
export const FORGE = {
  on: false, drawT: 0, id: '', auto: false, st: '', t: 0, T: 0, run: /** @type {any} */ (null), seen: [0, 0, 0, 0], pass: false, plan: /** @type {any[]} */ ([]), end: 0, guard: 0, saveT: 0, spinT: 0,
  rows: /** @type {any[]} */ ([]), hot: 0, sw: 1, swT: 0, shake: 0, glow: 0, glowG: 0, hop: 9, sparks: /** @type {any[]} */ ([]), smoke: /** @type {any[]} */ ([]), k: 4, last: 0, say: ''
};
const calmFg = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const lineOf = () => (refOf(G.pd, FORGE.id) || { lines: [] }).lines;

/** 메뉴의 재련 버튼 → 여기. auto = 자동 재련 */
export function forgeOpen(id, auto) { askOld(id, () => { if (forgeStart(id, auto)) forgeShow(); }); }
/** 못 되찾는 예전 옵션(전설↑)이 열려 있으면 한 번 물어보고 굴림 (12/22 부위별 옵션) */
function askOld(id, go) { const o = refOldLoose(id); if (o) confirmBox(tt('ui/menu.226', { v1: refLineTxt(o) }), go); else go(); }

/** 한 판 시작. 골드가 모자라거나 이미 목표 줄이 열려 있으면 알리고 false */
function forgeStart(id, auto) {
  const F = FORGE, pd = G.pd;
  if (auto) {
    const R = refRun(id); if (!R) return false;
    if (R.already) { toast(tt('ui/menu.199'), 'sub'); return false; }
    if (pd.gold < refCost(pd, id)) { toast(tt('features/refine.2'), 'warn'); sfx('hurt'); return false; }
    F.run = R;
  } else { if (!refine(id)) return false; F.run = null; }
  Object.assign(F, { id, auto: !!auto, st: 'roll', t: 0, seen: [0, 0, 0, 0], pass: false, plan: [], saveT: 0, spinT: 0, sw: 1, swT: 0.18, glow: 0, glowG: 0, hot: auto ? 0 : 0.35 });
  F.say = auto ? tt('features/forge.1') : tt('features/forge.2');
  F.rows = Array.from({ length: Math.max(1, lineOf().length || refLineN(ITEMS[id])) }, (_, i) => { const l = lineOf()[i]; return { spin: !(l && l.lk), l: l && l.lk ? l : null }; });
  return true;
}

// ---------- 화면 ----------
function forgeShow() {
  let el = $('#forge');
  if (!el) {
    el = document.createElement('div'); el.id = 'forge';
    el.innerHTML = tt('features/forge.3');
    document.body.appendChild(el);
    el.addEventListener('click', e => { const t = /** @type {any} */ (e.target).closest('[data-fg]'); if (t) forgeClick(t.dataset.fg, t.dataset.v); else forgeSkip(); });
    document.addEventListener('keydown', e => { if (!FORGE.on || !$('#confirm').hidden || !['Escape', 'Enter', ' '].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape' && FORGE.st !== 'reveal') forgeClick(FORGE.st === 'roll' && FORGE.auto ? 'stop' : 'end'); else forgeSkip(); }, true);
  }
  el.hidden = false; const F = FORGE, cv2 = /** @type {HTMLCanvasElement} */ (el.querySelector('.fgcv'));
  F.k = clamp(Math.round(cv2.clientWidth * Math.min(3, window.devicePixelRatio || 1) / FG_W), 3, 9); cv2.width = FG_W * F.k; cv2.height = FG_H * F.k;
  forgePaint(true);
  if (!F.on) { F.on = true; F.last = 0; requestAnimationFrame(forgeLoop); }
}
function forgeLoop(now) { const F = FORGE; if (!F.on) return; const dt = F.last ? Math.min(0.05, (now - F.last) / 1000) : 0.016; F.last = now; forgeTick(dt); if (F.on) requestAnimationFrame(forgeLoop); }
function forgeEnd() { const F = FORGE; F.on = false; F.st = ''; F.run = null; $('#forge').hidden = true; if (!$('#menu').hidden) renderMenu(); }

/** 줄 하나의 HTML */
function rowHtml(r, i) {
  const l = r.l, L = lineOf()[i], lk = !!(L && L.lk), can = FORGE.st === 'done' || FORGE.st === 'pause';
  return `<div class="fgl${l ? ' g' + l.g : ''}${r.spin && !(FORGE.auto && FORGE.st === 'roll') ? ' spin' : ''}${r.pre ? ' pre p' + r.pre : ''}${r.pop ? ' pop' : ''}${lk ? ' lk' : ''}">`
    + (l ? `<em>${REF_GRADE[l.g].n}</em><span>${refOptName(l.k)}</span><b>+${l.v}%</b><u><s style="width:${Math.round(refFrac(l) * 100)}%"></s></u>` : tt('features/forge.4'))
    + (can || lk ? `<button class="lk${lk ? ' on' : ''}" data-fg="lock" data-v="${i}"${can ? '' : ' disabled'}>${lk ? tt('features/forge.5') : tt('features/forge.6')}</button>` : '') + '</div>';
}
/** 글·줄·버튼 다시 그리기. ft = 버튼도 */
function forgePaint(ft) {
  const F = FORGE, el = $('#forge'), pd = G.pd, r = refOf(pd, F.id); if (!el) return;
  el.querySelector('.fggold').textContent = tt('features/forge.7', { v1: pd.gold.toLocaleString() });
  el.querySelector('.fgsay').textContent = F.say;
  const R = F.run;
  el.querySelector('.fgmt').innerHTML = R ? tt('features/forge.8', { v1: R.n.toLocaleString(), v2: R.aim.n.toLocaleString(), v3: R.spent.toLocaleString(), v4: (R.n / R.aim.n * 100).toFixed(1), v5: F.seen.map((n, g) => `<i class="g${g}${n ? '' : ' z'}">${REF_GRADE[g].n} ${n.toLocaleString()}</i>`).join('') })
    : tt('features/forge.9', { name: ITEMS[F.id].name, v1: (r ? r.n : 0).toLocaleString() });
  el.querySelector('.fgrows').innerHTML = F.rows.map(rowHtml).join('');
  if (ft) el.querySelector('.fgft').innerHTML = footHtml();
  el.classList.toggle('auto', !!R); el.dataset.st = F.st;
}
/** 지금 열려 있는 줄 중 잠글 만한 것 (목표 줄 → 전설↑ 중 가장 높은 것) */
const openHit = () => refHit(lineOf(), refAimIt(G.pd, ITEMS[FORGE.id]));
function bestOpen() { const L = lineOf(), h = FORGE.auto && openHit(); if (h) return h; return L.filter(l => !l.lk && l.g >= 2).sort((a, b) => b.g - a.g || refFrac(b) - refFrac(a))[0] || null; }
function footHtml() {
  const F = FORGE, pd = G.pd, R = F.run, L = lineOf(), c = refCost(pd, F.id), lk = L.filter(l => l.lk).length, c1 = c / (1 + lk) * (2 + lk), best = F.st === 'done' || F.st === 'pause' ? bestOpen() : null, can = best && L.length - lk > 1;
  const b = (k, cls, t, sub) => `<button class="btn ${cls}" data-fg="${k}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`, one = x => `${x.toLocaleString()}G`, per = x => tt('features/forge.10', { v1: one(x) });
  if (F.st === 'roll' && R) return `<div>${b('stop', 'pk', tt('features/forge.11'), tt('features/forge.12'))}${b('fast', '', tt('features/forge.13'), tt('features/forge.14'))}</div>`;
  if (F.st === 'roll' || F.st === 'reveal') return tt('features/forge.15');
  if (F.st === 'pause') return tt('features/forge.42', { v1: can ? b('lockgo', 'pk', tt('features/forge.16'), per(c1)) : '', v2: b('end', can ? '' : 'pk', tt('features/forge.17'), tt('features/forge.18')) });
  // 결과: 「한 번씩 | 자동」을 고르고 그 방식으로 이어서 (12/22 사용자 「이제 무조건 자동제련이고 한 번씩은 못해?」 — 자동으로 열면 한 번만 굴릴 길이 없었음)
  const n = refAim(pd).n.toLocaleString(), A = F.auto, sub = x => A ? per(x) : one(x), stuck = A && openHit();
  const seg = tt('features/forge.44', { v1: A ? '' : 'on', v2: A ? 'on' : '', n });
  const go = b('again', best ? '' : 'pk', best ? tt('features/forge.23') : A ? tt('features/forge.45') : tt('features/forge.46'), sub(c));
  if (best && !can) return `${seg}<div>${b('end', 'pk', tt('features/forge.18'))}${stuck ? '' : go}</div>`;
  return `${seg}<div>${can ? b('lockgo', 'pk', A ? tt('features/forge.48') : tt('features/forge.49'), sub(c1)) : ''}${stuck ? '' : go}</div>`;
}

// ---------- 누르기 ----------
function forgeClick(k, v) {
  const F = FORGE; if (!F.on) return; if (k === 'x') { if (F.run && F.st !== 'done') refCommit(); sfx('select'); forgeEnd(); return; } // X 는 언제나 (굴린 만큼 저장하고 닫음)
  if (F.T < F.guard) return; // 막 멈춘 자리에 버튼이 생겨 잘못 눌리는 것 막기
  if (k === 'stop') { F.say = tt('features/forge.25'); forgeReveal(); forgeSkip(); return; } // 직접 멈춘 줄은 이미 본 것이라 바로
  if (k === 'fast') { const R = F.run; while (R && !R.over) { if (!forgeRoll()) break; if (F.st === 'pause') return; } forgeReveal(); return; }
  if (k === 'end') { sfx('select'); if (F.st === 'pause') refCommit(); forgeEnd(); return; }
  if (k === 'mode') { F.auto = v === 'auto'; sfx('select'); forgePaint(true); return; }
  if (k === 'lock') { refLock(F.id, +v); sfx('select'); forgePaint(true); return; }
  if (k === 'pass') { F.pass = true; F.st = 'roll'; F.say = tt('features/forge.26'); sfx('select'); F.rows.forEach((r, i) => { const l = lineOf()[i]; r.spin = !(l && l.lk); }); forgePaint(true); if (F.run.over) forgeReveal(); return; }
  if (k === 'lockgo') {
    const L = lineOf(), i = L.indexOf(bestOpen()); if (i < 0) return; const go = F.st === 'pause' && !F.run.over; refLock(F.id, i); sfx('ding');
    if (go) { F.st = 'roll'; F.say = tt('features/forge.27'); F.rows.forEach((r, j) => { r.spin = !L[j].lk; r.l = L[j]; r.pop = r.pre = 0; }); forgePaint(true); return; }
  }
  if (k === 'lockgo' || k === 'again') askOld(F.id, () => { if (forgeStart(F.id, F.auto)) forgePaint(true); else { F.st = 'done'; forgePaint(true); } });
}
/** 아무 데나 톡: 남은 줄을 바로 멈춤 */
function forgeSkip() { const F = FORGE; if (!F.on) return; if (F.st === 'roll' && !F.auto) forgeReveal(); if (F.st === 'reveal') { for (const p of F.plan) if (!p.done) forgeStopRow(p, true); forgeDone(); } }

// ---------- 흐름 ----------
/** 몇 초 동안 몇 번이나 굴렸어야 하는지: 처음엔 한 번씩 보이고 갈수록 빨라짐 (50번 약 4초 · 200번 약 8초 · 1,000번 약 13초) */
const forgeWant = (t, max) => 1 + Math.floor(3 * t + (max <= 50 ? 2.2 : max <= 200 ? 2.7 : 5.6) * t * t);
/** 자동 재련 한 번 굴리기. 목표 아닌 신화면 멈춤(pause) */
function forgeRoll() {
  const F = FORGE, R = F.run, L = R.step(); if (!L) return false;
  for (const l of L) if (!l.lk) { F.seen[l.g]++; if (l.g >= 2 && F.glow < 0.5) { F.glow = 1; F.glowG = l.g; } }
  if (R.myth && !F.pass) { F.st = 'pause'; F.rows.forEach((r, i) => { r.l = L[i]; r.spin = false; r.pop = L[i] === R.myth ? 1 : 0; }); F.say = tt('features/forge.28'); F.guard = F.T + 0.5; refCommit(); sfx('myth'); forgeBurst(3); forgePaint(true); }
  return true;
}
/** 줄이 하나씩 멈추는 순서 만들기: 좋은 줄(전설↑·목표)은 맨 뒤, 멈추기 전에 두근두근 */
function forgeReveal() {
  const F = FORGE, L = lineOf(), best = bestOpen(), slow = calmFg() ? 0.4 : 1; if (F.run) refCommit();
  F.rows = L.map(l => ({ spin: !l.lk, l: l.lk ? l : F.rows[0] && refRoll(refPool(ITEMS[F.id]), []) }));
  const idx = L.map((l, i) => i).filter(i => !L[i].lk).sort((a, b) => +(L[a] === best) - +(L[b] === best) || a - b); let t = 0.1;
  F.plan = idx.map(i => { const g = L[i].g, big = L[i] === best || g >= 2; t += (big ? g >= 3 ? 1.05 : 0.65 : 0.28) * slow; return { i, g, at: t, pre: big ? t - (g >= 3 ? 0.95 : 0.55) * slow : 9e9, done: false }; });
  F.end = t + 0.2; F.st = 'reveal'; F.t = 0; F.spinT = 0; F.hot = Math.max(F.hot, 0.5); forgePaint(true);
}
function forgeStopRow(p, quiet) {
  const F = FORGE, l = lineOf()[p.i]; p.done = true; F.rows[p.i] = { spin: false, l, pop: 1 }; F.sw = 0;
  if (!quiet || l.g >= 2) { sfx(l.g >= 3 ? 'myth' : l.g === 2 ? 'lvl' : l.g === 1 ? 'ding' : 'tick'); if (l.g) forgeBurst(l.g); else puff9(); }
  forgePaint(false);
}
function forgeDone() {
  const F = FORGE, R = F.run, L = lineOf(), open = L.filter(l => !l.lk), top = open.slice().sort((a, b) => b.g - a.g)[0], hit = R && R.hit; F.st = 'done'; F.guard = F.T + 0.35;
  F.say = hit ? tt('features/forge.29') : top && top.g >= 3 ? tt('features/forge.30') : top && top.g === 2 ? tt('features/forge.31') : R && R.broke ? tt('features/forge.32') : R && R.over ? tt('features/forge.33') : choice([tt('features/forge.34'), tt('features/forge.35'), tt('features/forge.36'), tt('features/forge.37')]);
  if (top && top.g >= 3) enhFx('brk', tt('features/forge.38'), refLineTxt(top)); else if (hit) enhFx(hit.g >= 2 ? 'e25' : 'e20', tt('features/forge.39'), refLineTxt(hit)); else if (!top || !top.g) sfx('fizz');
  try { if (navigator.vibrate && (hit || (top && top.g >= 3))) navigator.vibrate([30, 40, 60]); } catch (e) { }
  forgePaint(true);
}
export function forgeTick(dt) {
  const F = FORGE; if (!F.on) return; F.T += dt; F.t += dt; F.sw += dt; F.hop += dt; F.shake = Math.max(0, F.shake - dt * 9); F.glow = Math.max(0, F.glow - dt * 1.6);
  const R = F.run;
  if (F.st === 'roll') {
    // 망치질
    const n0 = R ? R.n : 0;
    if (R) {
      F.hot = clamp(0.15 + R.n / R.aim.n * 0.85, 0, 1); const want = Math.min(R.aim.n, forgeWant(F.t, R.aim.n)); while (F.st === 'roll' && !R.over && R.n < want) if (!forgeRoll()) break;
      if (F.st === 'roll') {
        F.saveT += dt; if (F.saveT > 0.7) { F.saveT = 0; refCommit(); } // 중간에 꺼도 쓴 골드와 나온 옵션이 어긋나지 않게
        if (R.n > n0) { const L = lineOf(); F.spinT -= dt; if (F.spinT <= 0) { F.spinT = 0.06; F.rows.forEach((r, i) => { r.l = L[i]; r.pop = 0; }); forgePaint(false); } }
        F.swT -= dt; if (F.swT <= 0 && R.n > n0) { F.swT = Math.max(0.13, 0.32 - F.t * 0.03); forgeHit(0.5 + F.hot); }
        if (F.t > 3 && F.t < 3.1) F.say = tt('features/forge.40'); if (F.t > 7 && F.t < 7.1) F.say = tt('features/forge.41');
        if (R.over) forgeReveal();
      }
    } else { F.swT -= dt; if (F.swT <= 0) { F.swT = 0.3; forgeHit(1); } if (F.t > (calmFg() ? 0.2 : 0.62)) forgeReveal(); }
  }
  if (F.st === 'roll' && !R || F.st === 'reveal') {
    // 아직 안 멈춘 줄은 슬롯처럼 돌아감 (한 번 재련은 결과가 이미 정해져 있어 아무 옵션이나 보여 줌)
    F.spinT -= dt; const turn = F.spinT <= 0; if (turn) F.spinT = 0.07; let ch = turn;
    if (turn) for (const r of F.rows) if (r.spin) r.l = refRoll(refPool(ITEMS[F.id]), []);
    if (F.st === 'reveal') {
      for (const p of F.plan) if (!p.done && F.t >= p.pre && !F.rows[p.i].pre) { F.rows[p.i].pre = Math.max(1, p.g); F.glow = 1; F.glowG = p.g; sfx('drum'); ch = true; }
      if (ch) forgePaint(false);
      for (const p of F.plan) if (!p.done && F.t >= p.at) forgeStopRow(p, false);
      if (F.t >= F.end) forgeDone();
    } else if (ch) forgePaint(false);
  }
  if (F.st === 'done' || F.st === 'pause') F.hot = Math.max(0.2, F.hot - dt * 0.4);
  forgeDraw();
}

// ---------- 공방 그림 ----------
const FX = { ax: 62, ay: 52 }; // 모루 위 장비 자리
function forgeHit(p) { const F = FORGE; F.sw = 0; sfx('anvil'); F.shake = calmFg() ? 0 : Math.min(2, 0.6 + p); for (let i = 0; i < 4 + p * 5; i++) spark(rand(-1, 1), choice(['#ffe28a', '#ffb347', '#fff6d0'])); }
function spark(d, c, v) { const s = v || 1; FORGE.sparks.push({ x: FX.ax + d * 3, y: FX.ay - 1, vx: d * rand(18, 60) * s, vy: -rand(26, 74) * s, t: 0, d: rand(0.25, 0.6), c }); if (FORGE.sparks.length > 140) FORGE.sparks.shift(); }
function forgeBurst(g) { const F = FORGE; F.glow = 1.6; F.glowG = g; F.shake = calmFg() ? 0 : g + 1; if (g >= 2) F.hop = 0; const cs = [FG_GLOW[g], '#ffffff', FG_GLOW[g]]; for (let i = 0; i < 10 + g * 14; i++) spark(rand(-1.2, 1.2), g === 3 ? choice(['#ff7ad0', '#b47cff', '#ffe28a', '#7ee0c8']) : choice(cs), 1 + g * 0.2); }
function puff9() { for (let i = 0; i < 4; i++) FORGE.smoke.push({ x: FX.ax + rand(-7, 7), y: FX.ay - 4, t: 0 }); }
/** 공방 빛 (더하기로 겹침) */
export function fgLight(g, x, y, r, col, a) { const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
/** 공방 방: 벽·바닥·벽에 걸린 도구·화덕 (강화 공방 features/smith.js 도 씀). hot = 불 세기 0~1, bare = 벽 도구 없이 */
export function fgRoom(g, T, hot, bare) {
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  // 벽돌 벽·바닥
  R(-8, -14, 132, 98, '#3a2834'); for (let y = -14; y < 54; y += 7) for (let x = (y / 7 % 2 ? -7 : 0); x < 126; x += 14) R(x, y, 13, 6, (x * 7 + y * 3) % 5 ? '#48323f' : '#523a48');
  R(-8, 56, 132, 24, '#5a4034'); for (let y = 60; y < 78; y += 6) R(-8, y, 132, 1, '#4a332a'); R(-8, 55, 132, 2, '#2a1c22');
  // 벽에 걸린 도구: 집게·작은 망치·보리 뼈다구
  if (!bare) { g.save(); g.translate(-2, 4); R(50, 12, 46, 2, '#2a1c22'); R(56, 14, 1, 10, '#9aa0aa'); R(58, 14, 1, 10, '#9aa0aa'); R(56, 22, 3, 1, '#9aa0aa'); R(68, 14, 2, 10, '#8a5a34'); R(65, 23, 8, 4, '#8d939e'); R(84, 14, 1, 5, '#8a5a34'); R(80, 20, 9, 2, '#f7f3ea'); R(79, 18, 2, 2, '#f7f3ea'); R(79, 22, 2, 2, '#f7f3ea'); R(88, 18, 2, 2, '#f7f3ea'); R(88, 22, 2, 2, '#f7f3ea'); g.restore(); }
  // 화덕
  R(3, 14, 36, 44, '#2a1c22'); R(5, 16, 32, 40, '#7a6a72'); for (let y = 16; y < 56; y += 6) R(5, y, 32, 1, '#5d5058'); R(9, 26, 24, 30, '#1c0f14'); R(11, 24, 20, 2, '#1c0f14');
  for (let i = 0; i < 11; i++) { const h = (7 + hot * 13) * (0.62 + 0.38 * Math.sin(T * (7 + i % 3 * 2.3) + i * 1.9)), x = 10 + i * 2; R(x, 55 - h, 2, h, '#e8414f'); R(x, 55 - h * 0.72, 2, h * 0.72, '#ff8a2a'); R(x, 55 - h * 0.4, 2, h * 0.4, '#ffe28a'); } R(9, 53, 24, 3, '#6a3020');
  fgLight(g, 21, 46, 40 + hot * 14, '#ff8a2a', 0.22 + hot * 0.2 + Math.sin(T * 11) * 0.02);
}
export function fgAnvil(g) {
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R(52, 53, 22, 5, '#8a92a2'); R(48, 54, 5, 3, '#8a92a2'); R(52, 53, 22, 1, '#c8d0de'); R(57, 58, 12, 4, '#5e6574'); R(53, 62, 20, 5, '#4c5260'); R(53, 62, 20, 1, '#7a8294');
}
export function forgeDraw() {
  const F = FORGE, el = $('#forge'), c = el && /** @type {HTMLCanvasElement} */ (el.querySelector('.fgcv')); if (!c) return; const g = c.getContext('2d'), k = F.k, T = F.T, R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  g.setTransform(k, 0, 0, k, -FG_X * k, -FG_Y * k); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (F.shake > 0) g.translate(rand(-F.shake, F.shake) * 0.25, rand(-F.shake, F.shake) * 0.25);
  const hot = F.hot, light = (x, y, r, col, a) => fgLight(g, x, y, r, col, a); fgRoom(g, T, hot);
  // 보리 (좋은 게 나오면 펄쩍)
  const jump = F.hop < 0.5 ? Math.sin(F.hop / 0.5 * Math.PI) * 11 : F.hop < 0.95 ? Math.sin((F.hop - 0.5) / 0.45 * Math.PI) * 7 : 0, bs = boriSpr(jump || Math.floor(T * 4) % 2 ? 'sitT' : 'sit'); g.globalAlpha = 0.3; R(40, 69, 11, 2, '#000'); g.globalAlpha = 1; sprBlit(g, bs, 45.5 - bs.W / 2, 70 - bs.H - jump);
  fgAnvil(g);
  // 장비: 달아오름 + 등급 빛
  if (F.glow > 0) light(FX.ax, FX.ay - 5, 22 + F.glow * 12, FG_GLOW[F.glowG] || FG_GLOW[0], Math.min(0.95, F.glow * 0.7)); light(FX.ax, FX.ay - 4, 14, '#ff9a4a', hot * 0.5);
  const it = itemSpr(F.id), sc = Math.min(1.3, 17 / Math.max(it.W, it.H)), squ = F.sw < 0.08 ? 1 : 0, iw = it.W * sc, ih = it.H * sc, spinning = F.st === 'roll' || F.st === 'reveal', up = spinning ? 0 : 2 + Math.sin(T * 3) * 1.2; g.drawImage(it.n, FX.ax - iw / 2, FX.ay + 1 - ih + squ - up, iw, ih - squ); if (hot > 0.3 && spinning) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (hot - 0.3) * 0.7; g.drawImage(it.n, FX.ax - iw / 2, FX.ay + 1 - ih + squ, iw, ih - squ); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // 희수와 망치 (왼쪽을 보고 내려침)
  const s = F.sw, down = s < 0.05 ? s / 0.05 : s < 0.1 ? 1 : Math.max(0, 1 - (s - 0.1) / 0.16), rest = !spinning, ang = 1.95 - down * 1.4, set = heeSet(), hs = rest ? set.down[0] : set.right[down > 0.5 ? 1 : 0], hx = 88, hy = 70 - (rest && F.hop < 0.95 ? jump * 0.5 : 0);
  g.globalAlpha = 0.3; R(82, 69, 13, 2, '#000'); g.globalAlpha = 1; g.save(); g.translate(hx, hy - hs.H); if (!rest) g.scale(-1, 1); sprBlit(g, hs, -hs.W / 2, 0); g.restore();
  g.save(); g.translate(rest ? 96 : 82, hy - 9); g.rotate(rest ? 0.35 : ang); if (rest) { R(-1, -12, 2, 16, '#8a5a34'); R(-5, -16, 10, 6, '#8d939e'); R(-5, -16, 10, 1, '#d6dce6'); } else { R(-18, -1, 20, 2, '#8a5a34'); R(-24, -5, 7, 10, '#8d939e'); R(-24, -5, 7, 1, '#d6dce6'); R(-24, 4, 7, 1, '#6a707c'); } g.restore();
  // 불똥·연기 (여기서 dt 는 그린 간격으로 어림)
  const dt = clamp(T - (F.drawT || T), 0, 0.05); F.drawT = T;
  for (const p of F.sparks) { p.t += dt; p.vy += 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > 68) { p.y = 68; p.vy *= -0.35; } g.globalAlpha = clamp(1.6 - p.t / p.d * 1.6, 0, 1); R(p.x, p.y, 1.4, 1.4, p.c); } F.sparks = F.sparks.filter(p => p.t < p.d);
  for (const p of F.smoke) { p.t += dt; g.globalAlpha = Math.max(0, 0.5 - p.t * 0.6); const z = 3 + p.t * 5; R(p.x - z / 2, p.y - p.t * 16 - z / 2, z, z, '#b9aeb6'); } g.globalAlpha = 1; F.smoke = F.smoke.filter(p => p.t < 0.8);
}
