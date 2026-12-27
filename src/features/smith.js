// ===================== 강화 공방 · 한계 돌파 (12/26 사용자 「장비강화+한계돌파도 액션 넣어주셈」) =====================
// 강화하기·돌파를 누르면 화면 전체가 공방으로: 희수가 모루 위 장비를 두드리는 동안 바늘이 확률 막대 위를 오가다 멈춘 자리가 결과.
//  · 결과는 먼저 굴려 저장하고(중간에 꺼도 되돌아가지 않게) 보여 주기만 함. 바늘 자리 = 실제로 굴린 수 r (꾸민 게 아님 — 확률 막대 길이도 그대로).
//  · 한계 돌파는 모루를 내리쳐 장비를 위로 쏘아 올려 유리 천장(한계)을 깨는 장면. 실패하면 부딪혀 떨어짐(금은 바로 사라짐 — 쌓이는 게 아니니까).
//  · 톡 = 바로 결과, 강화하기를 꾹 = 연달아(갈수록 빨라짐). 파괴·+20 이상 성공·돌파 성공·강화석 떨어짐이면 저절로 멈춤.
// 상태 F.st: roll(두드리는 중) → done(결과·버튼). 시간은 smithTick(dt) 하나로 흐름(e2e 가 직접 부름).

import { $ } from '../sys/dom.js';
import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { inkNow, mkCanvas, spr, sprBlit } from '../draw/sprite.js';
import { boriSpr, heeSet, itemSpr } from '../draw/render.js';
import { ICONS } from '../draw/sprites.js';
import { BSLOTS, ITEMS } from '../core/data.js';
import { BRK_MAX, ENH_MAX, brkCost, brkOk, enhCap, enhCost, enhOdds, enhStoneCost, rarOf, tryBreak, tryEnhance } from '../core/enhance.js';
import { G } from '../core/state.js';
import { toast } from '../ui/dialog.js';
import { cmpChips, enhFx, enhStoneOn, enhStoneSet, lackTxt, renderMenu, wornKey } from '../ui/menu.js';
import { fmtGold } from '../net/rank.js';
import { fgAnvil, fgLight, fgRoom } from './forge.js';
import { tt } from '../sys/i18n.js';

/** 보이는 창(도트 단위) · 모루 위 자리 · 유리 천장 높이 */
const SM_V = { x: 9, y: 3, w: 104, h: 72 }, SM_A = { x: 63, y: 53 }, SM_ROOF = 11;
export const SMITH = {
  on: false, slot: 'weapon', id: '', brk: false, st: '', t: 0, D: 1, T: 0, rt: 0, r: /** @type {any} */ (null), N: /** @type {any} */ (null), fx: /** @type {any[]|null} */ (null), pos: 0.5, p0: 0.5, p1: 0.5, hitN: 0, sw: 9, shake: 0, zoom: 0, flash: 0, guard: 0, last: 0, k: 4,
  bits: /** @type {any[]} */ ([]), smoke: /** @type {any[]} */ ([]), gems: /** @type {any[]} */ ([]), chips: '', say: '', hold: false, ptr: false, held: 0, last2: 0, streak: 0, next: 0, soot: /** @type {any} */ (null), crack: /** @type {number[][]} */ ([])
};
const calmSm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const smItem = id => id === 'fist' ? spr('sk_fist', ICONS.fist) : itemSpr(id);
/** 단계마다 장비 뒤 빛 색 */
const smTint = en => en >= 26 ? `hsl(${Math.round(SMITH.T * 140 % 360)},95%,70%)` : en >= 25 ? '#ffd84a' : en >= 20 ? '#7ea8ff' : en >= 15 ? '#6cd0ff' : en >= 10 ? '#8be07a' : '#ffb06a';

/** 지금 낀 장비의 다음 한 번: 값·확률·끝 단계인지 */
function smithNext() {
  const pd = G.pd, id = wornKey(pd, SMITH.slot), en = (pd.enh || {})[id] || 0, brk = en >= ENH_MAX && brkOk(id), max = brk ? en >= BRK_MAX : en >= enhCap(id);
  if (max) return { id, en, brk, max, gold: 0, stones: 0, p: 0, on: false, sc: 0 };
  if (brk) { const c = brkCost(en); return { id, en, brk, max, gold: c.gold, stones: c.stones, p: c.p, on: false, sc: 0 }; }
  const sc = enhStoneCost(en), on = enhStoneOn() && (pd.stones || 0) >= sc;
  return { id, en, brk, max, gold: enhCost(en), stones: on ? sc : 0, p: enhOdds(en, on).p, on, sc };
}
/** 메뉴의 강화하기·돌파 버튼 → 여기 */
export function smithOpen(slot) { const F = SMITH; F.slot = slot; Object.assign(F, { pos: 0, hold: false, ptr: false, streak: 0, bits: [], smoke: [], gems: [], flash: 0, zoom: 0 }); if (smithGo()) smithShow(); }

/** 한 번 두드리기. 모자라면 알리고 false */
function smithGo() {
  const F = SMITH, N = smithNext(), no = N.max ? tt('features/smith.1') : lackTxt(N.gold, N.stones);
  if (no) { toast(no, 'warn'); sfx('hurt'); return false; }
  const a = G.st, r = N.brk ? tryBreak(F.slot) : tryEnhance(N.on, F.slot); if (!r) return false;
  // 바늘이 멈출 자리: 강화는 굴린 수 그대로(성공 | 하락 | 파괴 | 그대로), 돌파는 성공 칸이 가운데
  const p = r.o.p, x = !N.brk ? r.r : r.r < p ? (1 - p) / 2 + r.r : (q => q < 0.5 ? q * (1 - p) : p + q * (1 - p))((r.r - p) / (1 - p)), sp = Math.min(4, 1 + F.streak * 0.35), lap = r.from < 10 && !N.brk ? 2 : 4;
  F.p0 = F.pos; F.p1 = Math.random() < 0.5 ? lap + x : lap + 2 - x;
  F.D = calmSm() ? 0.3 : (N.brk ? 2 : r.from < 10 ? 0.8 : r.from < 15 ? 1 : r.from < 20 ? 1.25 : 1.55) / sp;
  Object.assign(F, { id: r.id, brk: N.brk, r, N, fx: null, st: 'roll', t: 0, hitN: 0, sw: 9, chips: r.res === 'up' ? cmpChips(a, G.st, 3) : '', soot: null, crack: [] });
  F.say = BSLOTS.includes(F.slot) ? tt('features/smith.2') : N.brk ? tt('features/smith.3') : r.from >= 20 ? tt('features/smith.4') : tt('features/smith.5');
  F.gems = N.stones ? Array.from({ length: N.brk ? 14 : 7 }, (_, i) => ({ a: i * 0.9 + rand(0, 0.5), r: rand(26, 40), d: i * 0.02 })) : []; if (N.brk) sfx('drum');
  return true;
}

// ---------- 화면 ----------
function smithShow() {
  let el = $('#smith');
  if (!el) {
    el = document.createElement('div'); el.id = 'smith';
    el.innerHTML = '<div class="fgbox"><div class="fghd"><b class="smt"></b><span class="fggold"></span><button class="xbtn" data-sm="end" aria-label="' + tt('html.87') + '">✕</button></div><canvas class="fgcv"></canvas><div class="smlv"></div><div class="smbar"><div class="smseg"></div><u class="smnd"></u></div><div class="smleg"></div><div class="fgsay"></div><div class="smst"></div><div class="smopt"></div><div class="smft"></div><p class="smhint"></p></div>';
    document.body.appendChild(el);
    el.addEventListener('pointerdown', e => { const t = /** @type {any} */ (e.target).closest('[data-sm="go"]'), F = SMITH; if (!t || t.disabled || e.button || F.st !== 'done') return; F.ptr = true; if (F.T < F.guard) return; F.hold = true; F.held = 0; F.streak = 0; smithAgain(); });
    for (const k of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(k, () => { SMITH.hold = false; if (k !== 'pointerup') SMITH.ptr = false; });
    el.addEventListener('contextmenu', e => e.preventDefault()); // 꾹 눌러도 메뉴가 안 뜨게
    el.addEventListener('click', e => { const F = SMITH, t = /** @type {any} */ (e.target).closest('[data-sm]'); if (F.ptr) { F.ptr = false; if (t && t.dataset.sm === 'go') return; } if (t && (F.st === 'done' || t.dataset.sm === 'end')) smithClick(t.dataset.sm); else smithSkip(); });
    document.addEventListener('keydown', e => { if (!SMITH.on || !['Escape', 'Enter', ' '].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; if (SMITH.st === 'roll') smithSkip(); else smithClick(e.key === 'Escape' ? 'end' : 'go'); }, true);
  }
  el.hidden = false; const F = SMITH, c = /** @type {HTMLCanvasElement} */ (el.querySelector('.fgcv'));
  F.k = clamp(Math.round(c.clientWidth * Math.min(3, window.devicePixelRatio || 1) / SM_V.w), 3, 9); c.width = SM_V.w * F.k; c.height = SM_V.h * F.k;
  smithPaint(); if (!F.on) { F.on = true; F.last = 0; requestAnimationFrame(smithLoop); }
}
function smithLoop(now) { const F = SMITH; if (!F.on) return; const dt = F.last ? Math.min(0.05, (now - F.last) / 1000) : 0.016; F.last = now; smithTick(dt); if (F.on) requestAnimationFrame(smithLoop); }
function smithEnd() { const F = SMITH; F.on = false; F.st = ''; F.hold = false; $('#smith').hidden = true; if (!$('#menu').hidden) renderMenu(); }
function smithClick(k) {
  const F = SMITH; if (!F.on) return; if (k === 'end') { sfx('select'); smithEnd(); return; } // X 는 두드리는 중에도 (결과는 이미 저장됨)
  if (F.T < F.guard) return; // 막 끝난 자리에서 잘못 눌리는 것 막기
  if (k === 'stone') { enhStoneSet(!enhStoneOn()); sfx('select'); smithPaint(); return; }
  if (k === 'go') { F.streak = 0; smithAgain(); }
}
function smithAgain() { if (smithGo()) smithPaint(); else { SMITH.hold = false; smithPaint(); } }
/** 톡: 바로 결과 */
function smithSkip() { const F = SMITH; if (F.on && F.st === 'roll') { F.t = F.D; F.hold = false; smithTick(0); } }

const SM_RES = () => ({ up: SMITH.brk ? tt('features/smith.6') : tt('features/smith.7'), keep: SMITH.brk ? tt('features/smith.8') : tt('features/smith.9'), down: tt('features/smith.10'), saved: tt('features/smith.11'), boom: tt('features/smith.12') });
/** 두드리는 동안엔 값·확률을 방금 쓴 것(F.N)으로 — 다음 단계 값이 먼저 보이면 결과를 알게 됨 */
function smithPaint() {
  const F = SMITH, el = $('#smith'), pd = G.pd, r = F.r, roll = F.st === 'roll', N = roll ? F.N : smithNext(), o = r.o, pc = x => Math.round(x * 1000) / 10, put = (q, h) => { el.querySelector(q).innerHTML = h; }; if (!el) return;
  el.dataset.st = F.st; el.dataset.res = roll ? '' : r.res; el.classList.toggle('brk', F.brk);
  put('.smt', F.brk ? tt('features/smith.13') : tt('features/smith.14')); put('.fggold', tt('features/smith.15', { v1: fmtGold(pd.gold), v2: (pd.stones || 0).toLocaleString() }));
  put('.smlv', roll ? `<span>+${r.from}</span><i>▸</i><b>+${r.from + 1}</b>` : `<b class="${r.res}">+${r.to}</b><em>${SM_RES()[r.res]}</em>`);
  // 확률 막대 = 실제 확률 길이
  const S = F.brk ? [['keep', (1 - o.p) / 2], ['up', o.p], ['keep', (1 - o.p) / 2]] : [['up', o.p], ['down', o.dn], ['boom', o.ds], ['keep', Math.max(0, 1 - o.p - o.dn - o.ds)]], NM = { up: tt('features/smith.16'), down: tt('features/smith.17'), boom: o.protect ? tt('features/smith.18') : tt('features/smith.19'), keep: tt('features/smith.20') };
  put('.smseg', S.map(([k, w]) => `<i class="s-${k}${!roll && (r.res === 'saved' ? 'boom' : r.res) === k ? ' on' : ''}" style="width:${w * 100}%"></i>`).join(''));
  put('.smleg', (F.brk ? [['up', o.p], ['keep', 1 - o.p]] : S).filter(s => s[1] > 0.0005).map(([k, w]) => `<span class="l-${k}">${NM[k]} ${k === 'keep' ? Math.round(w * 100) : pc(w)}%</span>`).join(''));
  put('.fgsay', F.say); const nm = `<b class="r${rarOf(pd, F.id)}">${ITEMS[F.id].name}</b>`; put('.smst', !roll && F.chips ? F.chips : nm);
  const stn = pd.stones || 0, can = stn >= N.sc;
  put('.smopt', N.max || N.brk ? '' : tt('features/smith.32', { v1: N.on ? ' on' : '', v2: can && !roll ? '' : ' disabled', v3: N.sc.toLocaleString(), v4: can ? tt('features/smith.21') : tt('features/smith.22') }));
  const lack = N.max ? '' : lackTxt(N.gold, N.stones), cost = [tt('features/smith.23', { v1: pc(N.p) }), N.stones ? tt('features/smith.24', { v1: N.stones.toLocaleString() }) : '', `${N.gold.toLocaleString()}G`].filter(Boolean).join(' · ');
  put('.smft', (N.max ? tt('features/smith.26') : `<button class="btn pk smgo${N.brk ? ' b' : ''}" data-sm="go"${lack ? ` data-no="${lack}"` : ''}>${roll ? tt('features/smith.27') : N.brk ? tt('features/smith.28') : tt('features/smith.29')}<small>${cost}</small></button>`));
  put('.smhint', roll ? tt('features/smith.30') : N.max ? '' : tt('features/smith.31'));
}

// ---------- 흐름 ----------
const smTri = f => { const x = f % 2; return x > 1 ? 2 - x : x; };
/** 희수가 내려치는 순간들 (마지막 = 결과 / 돌파는 결과 조금 앞에 모루를 쳐서 쏘아 올림) */
const smSlam = () => SMITH.brk ? SMITH.D * 0.88 : SMITH.D;
export function smithTick(dt) {
  const F = SMITH; if (!F.on) return; F.T += dt; F.t += dt; F.sw += dt; F.rt += dt; F.shake = Math.max(0, F.shake - dt * 14); F.zoom = Math.max(0, F.zoom - dt * 0.5); F.flash = Math.max(0, F.flash - dt * 4);
  if (F.st === 'roll') {
    const u = clamp(F.t / F.D, 0, 1), H = [F.D * 0.14, F.D * 0.44, smSlam()]; F.pos = smTri(F.p0 + (F.p1 - F.p0) * (1 - Math.pow(1 - u, 2.6)));
    while (F.hitN < 3 && F.t >= H[F.hitN]) { const big = F.hitN === 2; F.hitN++; if (u < 1 || big) smHit(big); }
    if (F.t >= F.D) smithDone();
  } else if (F.fx && F.rt >= F.fx[0]) { const x = F.fx; F.fx = null; enhFx(x[1], x[2], x[3]); }
  else if (F.st === 'done' && F.hold) {
    F.held += dt; if (F.rt >= F.next && F.T >= F.guard) { F.streak++; smithAgain(); }
  }
  const nd = /** @type {any} */ (document.querySelector('#smith .smnd')); if (nd) nd.style.left = F.pos * 100 + '%';
  smithDraw();
}
function smHit(big) {
  const F = SMITH, c = calmSm(); F.sw = 0; sfx('anvil'); if (big && (F.brk || F.r.from >= 15)) sfx('slam'); F.shake = c ? 0 : big ? 2.6 : 1; if (big && !c) F.zoom = 0.07;
  for (let i = 0; i < (big ? 18 : 7); i++) smBit(rand(-1, 1), 0, choice(['#ffe28a', '#ffb347', '#fff6d0']), big ? 1.3 : 1);
}
/** 튀는 조각 하나 (d = 옆으로, y = 모루에서 위로 얼마나) */
function smBit(d, y, c, v, o) { const F = SMITH, s = v || 1; F.bits.push(Object.assign({ x: SM_A.x + d * 5, y: SM_A.y - 2 - y, vx: d * rand(24, 70) * s, vy: -rand(20, 80) * s, t: 0, d: rand(0.3, 0.75), c, z: 1.5, g: 200 }, o)); if (F.bits.length > 180) F.bits.shift(); }
const smPuff = (n, col) => { for (let i = 0; i < n; i++) SMITH.smoke.push({ x: SM_A.x + rand(-10, 10), y: SM_A.y - rand(2, 14), t: -rand(0, 0.12), c: col, z: rand(3, 6) }); };
function smithDone() {
  const F = SMITH, r = F.r, c = calmSm(), b = BSLOTS.includes(F.slot), col = smTint(r.to); F.st = 'done'; F.rt = 0; F.pos = smTri(F.p1); F.guard = F.T + (F.hold ? 0 : 0.22); F.gems = [];
  F.next = 0.42 / Math.min(3, 1 + F.streak * 0.3); let stop = false;
  if (r.res === 'up') {
    F.flash = c ? 0 : 0.8; for (let i = 0; i < 26 + Math.min(20, r.to); i++) smBit(rand(-1.4, 1.4), F.brk ? 26 : 8, choice([col, '#ffffff', '#ffe28a', r.to >= 25 ? '#ff9ad0' : col]), 1.3, { g: 120, d: rand(0.5, 1.1), star: i % 3 === 0 });
    if (F.brk) { sfx('shatter'); for (let i = 0; i < 34; i++) smBit(0, 0, choice(['#d8f2ff', '#a8dcff', '#ffffff']), 1, { x: SM_A.x + rand(-34, 34), y: SM_ROOF + rand(-1, 3), vx: rand(-40, 40), vy: rand(-30, 40), z: rand(1.5, 4), d: rand(0.7, 1.4), g: 170 }); }
    if (r.to >= 20 || F.brk) { sfx('myth'); F.fx = [F.brk ? 0.75 : 0.4, F.brk ? 'brk' : r.to >= 25 ? 'e25' : 'e20', F.brk ? tt('ui/menu.97', { to: r.to }) : tt('ui/menu.106', { to: r.to }), ITEMS[r.id].name]; stop = true; } // 천장이 깨지는 걸 먼저 보고 화면 전체 연출 else sfx('lvl');
    F.say = b ? choice([tt('ui/menu.92'), tt('ui/menu.91'), tt('ui/menu.108'), tt('ui/menu.99')]) : F.brk ? choice([tt('ui/menu.100'), tt('ui/menu.101')]) : choice([tt('ui/menu.109'), tt('ui/menu.110'), tt('ui/menu.111')]);
  } else if (r.res === 'keep') {
    if (F.brk) { sfx('clonk'); F.shake = c ? 0 : 2; F.crack = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + rand(0, 0.6); return [Math.cos(a) * rand(5, 12), Math.sin(a) * rand(1, 3), Math.cos(a + 0.3) * rand(13, 22), Math.sin(a + 0.3) * rand(2, 4)]; }); } else { sfx('fizz'); smPuff(5, '#b9aeb6'); }
    F.say = b ? tt('ui/menu.103') : F.brk ? choice([tt('ui/menu.104'), tt('ui/menu.105')]) : choice([tt('ui/menu.113'), tt('ui/menu.114')]);
  } else if (r.res === 'down') { sfx('hurt'); smPuff(4, '#8fa8c8'); for (let i = 0; i < 8; i++) smBit(rand(-1, 1), 10, '#8fb8e8', 0.8); F.say = b ? tt('ui/menu.116') : tt('ui/menu.117'); }
  else if (r.res === 'saved') { sfx('ding'); sfx('hurt'); F.flash = c ? 0 : 0.4; for (let i = 0; i < 24; i++) smBit(rand(-1.3, 1.3), 12, choice(['#b8a4ff', '#8a7ae0', '#ffffff']), 1.1, { z: 2 }); F.say = b ? tt('ui/menu.119') : tt('ui/menu.120'); }
  else { sfx('slam'); sfx('thunder'); F.flash = c ? 0 : 1; F.shake = c ? 0 : 5; stop = true; smPuff(16, '#3a2c34'); const cs = ITEMS[r.id].color ? [ITEMS[r.id].color, '#ffb347', '#e8414f'] : ['#ffb347', '#e8414f', '#c8c0c8']; for (let i = 0; i < 40; i++) smBit(rand(-1.6, 1.6), 8, choice(cs), 1.6, { z: rand(1.5, 3.5), d: rand(0.5, 1.2) }); F.say = b ? tt('ui/menu.122') : tt('ui/menu.123'); }
  if (stop) F.hold = false; if (F.hold) { const N = smithNext(); if (N.max || N.brk !== F.brk || (r.o.protect && !N.on)) F.hold = false; } // 강화석이 떨어지면 막아 주지 못하니 멈춤
  try { if (navigator.vibrate && (r.res === 'boom' || stop)) navigator.vibrate([30, 40, 60]); } catch (e) { }
  smithPaint();
}

// ---------- 그림 ----------
/** 그림을 한 색으로 물들인 사본 (그을린 희수·번쩍이는 장비) */
function smDye(s, col, a) { const q = inkNow(s).n, c = mkCanvas(q.width, q.height), g = c.getContext('2d'); g.drawImage(q, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
const SM_WHITE = /** @type {Record<string, any>} */ ({});
export function smithDraw() {
  const F = SMITH, el = $('#smith'), c = el && /** @type {HTMLCanvasElement} */ (el.querySelector('.fgcv')); if (!c || !F.r) return; const g = c.getContext('2d'), k = F.k, T = F.T, roll = F.st === 'roll', r = F.r, res = roll ? '' : r.res, rt = F.rt, R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const u = clamp(F.t / F.D, 0, 1), en = roll ? r.from : r.to, tint = smTint(en), slam = smSlam(), charge = roll ? clamp((F.t - (slam - Math.min(0.4, F.D * 0.3))) / Math.min(0.3, F.D * 0.22), 0, 1) * (F.t < slam ? 1 : 0) : 0;
  g.setTransform(k, 0, 0, k, -SM_V.x * k, -SM_V.y * k); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const z = 1 + F.zoom + charge * 0.03, sh = F.shake; g.translate(SM_A.x + rand(-sh, sh) * 0.25, SM_A.y - 12 + rand(-sh, sh) * 0.25); g.scale(z, z); g.translate(-SM_A.x, -(SM_A.y - 12));
  fgRoom(g, T, roll ? 0.35 + u * 0.6 : 0.35, true);
  if (F.brk) { R(-8, -14, 132, 100, 'rgba(24,10,52,.58)'); }
  // 장비 뒤 빛: 높은 단계일수록 크고, +15 부터 빛살
  const it = smItem(F.id), sc = Math.min(2.2, 21 / Math.max(it.W, it.H)), iw = it.W * sc, ih = it.H * sc, base = SM_A.y + 1; let dx = 0, dy = 0, rot = 0, sx = 1, sy = 1, show = true;
  const roofY = SM_ROOF + 4, up0 = base - ih - roofY; // 천장에 닿기까지 올라갈 높이
  if (roll) {
    if (F.sw < 0.09) { sy = 0.8; sx = 1.12; }
    if (F.brk) { if (F.t >= slam) { const q = clamp((F.t - slam) / Math.max(0.01, F.D - slam), 0, 1); dy = -up0 * q; sy = 1.12; sx = 0.92; } else if (F.hitN) dy = -(4 + F.hitN * 4) * Math.sin(Math.PI * clamp(F.sw / 0.34, 0, 1)); }
    if (charge) { dx = Math.sin(T * 70) * 0.5 * charge; }
  } else if (res === 'up') { if (F.brk) dy = -up0 * 0.42 - Math.sin(T * 2.4) * 1.5 - Math.max(0, 1 - rt / 0.5) * up0 * 0.5; else dy = rt < 0.55 ? -15 * Math.sin(Math.PI * rt / 0.55) : -2 - Math.sin(T * 3) * 1.2; const b = Math.max(0, 1 - rt / 0.35); sx = sy = 1 + 0.3 * b; }
  else if (res === 'keep') { if (F.brk) { const f = clamp(rt / 0.32, 0, 1); dy = -up0 * (1 - f * f); rot = (1 - f) * 0.5 + (rt > 0.32 ? Math.sin((rt - 0.32) * 26) * 0.16 * Math.max(0, 1 - (rt - 0.32) / 0.4) : 0); if (rt > 0.32 && rt < 0.42) { sy = 0.82; sx = 1.1; } } else rot = Math.sin(rt * 28) * 0.14 * Math.max(0, 1 - rt / 0.55); }
  else if (res === 'down' || res === 'saved') { const f = clamp(rt / 0.25, 0, 1); rot = 0.2 * f + Math.sin(rt * 24) * 0.08 * Math.max(0, 1 - rt / 0.5); dx = 2 * f; }
  else if (res === 'boom') { if (rt < 0.55) show = false; else { const f = clamp((rt - 0.55) / 0.3, 0, 1); dy = -26 * (1 - f * f); rot = (1 - f) * 0.8 + 0.12; } }
  const cx = SM_A.x + dx, cy = base - ih / 2 + dy, pow = en < 10 ? 0.25 : en < 20 ? 0.42 : 0.6, lit = roll ? pow + u * 0.4 : res === 'up' ? pow + Math.max(0, 1 - rt / 0.8) * 0.5 : res === 'boom' || res === 'down' ? 0.08 : pow;
  if (show && (en >= 15 || res === 'up')) { g.save(); g.translate(cx, cy); g.rotate(T * 0.5); g.globalCompositeOperation = 'lighter'; const n = en >= 25 ? 12 : 8, L = 24 + (en >= 20 ? 8 : 0) + (res === 'up' ? Math.max(0, 1 - rt) * 24 : 0); for (let i = 0; i < n; i++) { g.rotate(Math.PI * 2 / n); g.globalAlpha = lit * 0.3; g.fillStyle = en >= 26 ? `hsl(${(i * 360 / n + T * 120) % 360},95%,68%)` : tint; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, -2.6); g.lineTo(L, 2.6); g.fill(); } g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  fgLight(g, cx, cy, 20 + lit * 14, tint, Math.min(0.9, lit));
  if (res === 'up') { const a = Math.max(0, 1 - rt / 1.1); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(0, -10, 0, base); q.addColorStop(0, tint); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = a * 0.55; g.fillStyle = q; const w = F.brk ? 22 : 13; g.beginPath(); g.moveTo(SM_A.x - w * 0.6, -14); g.lineTo(SM_A.x + w * 0.6, -14); g.lineTo(SM_A.x + w, base + 2); g.lineTo(SM_A.x - w, base + 2); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // 보리: 성공하면 펄쩍, 터지면 웅크리고 떪
  const hop = res === 'up' ? rt < 0.5 ? Math.sin(rt / 0.5 * Math.PI) * 11 : rt < 0.95 ? Math.sin((rt - 0.5) / 0.45 * Math.PI) * 7 : 0 : 0, bs = boriSpr(hop || Math.floor(T * 4) % 2 ? 'sitT' : 'sit'), bx = 40 + (res === 'boom' && rt < 1.4 ? -3 + Math.sin(T * 60) * 0.5 : 0); g.globalAlpha = 0.3; R(bx - 5, 69, 11, 2, '#000'); g.globalAlpha = 1; sprBlit(g, bs, bx - bs.W / 2, 70 - bs.H - hop);
  fgAnvil(g);
  // 유리 천장 (한계)
  if (F.brk) {
    const gone = res === 'up', x0 = -8, w = 132; if (!gone) { const wob = res === 'keep' ? Math.sin(rt * 40) * 0.8 * Math.max(0, 1 - rt / 0.4) : 0; g.save(); g.translate(0, wob); R(x0, -14, w, SM_ROOF + 14, 'rgba(255,236,170,.32)'); R(x0, SM_ROOF, w, 4, 'rgba(150,214,255,.72)'); R(x0, SM_ROOF, w, 1, '#ffffff'); R(x0, SM_ROOF + 4, w, 1, '#4a78b8'); for (let x = x0 + 4; x < 124; x += 17) { R(x, SM_ROOF + 1, 5, 1, 'rgba(255,255,255,.8)'); R(x + 2, SM_ROOF + 2, 2, 1, 'rgba(255,255,255,.6)'); }
      if (F.crack.length && rt < 1) { g.globalAlpha = Math.max(0, 1 - rt / 0.9); g.strokeStyle = '#ffffff'; g.lineWidth = 0.7; for (const q of F.crack) { g.beginPath(); g.moveTo(SM_A.x, SM_ROOF + 4); g.lineTo(SM_A.x + q[0], SM_ROOF + 3 - Math.abs(q[1])); g.lineTo(SM_A.x + q[2], SM_ROOF + 4 - Math.abs(q[3])); g.stroke(); } g.globalAlpha = 1; } g.restore(); }
    else { const a = Math.max(0.25, 1 - rt / 1.6); const q = g.createLinearGradient(0, 0, 0, 30); q.addColorStop(0, `rgba(255,240,190,${0.5 * a})`); q.addColorStop(1, 'rgba(255,240,190,0)'); R(x0, -14, w, 44, q); }
  }
  // 빨려 드는 강화석
  if (roll) for (const q of F.gems) { const f = clamp((F.t / F.D - q.d) / 0.36, 0, 1); if (f >= 1) continue; const e = f * f, x = SM_A.x + Math.cos(q.a + f * 2) * q.r * (1 - e), y = SM_A.y - 10 + Math.sin(q.a + f * 2) * q.r * 0.7 * (1 - e); R(x - 1, y - 2, 2, 4, '#8a7ae0'); R(x - 2, y - 1, 4, 2, '#8a7ae0'); R(x - 1, y - 1, 2, 2, '#e6deff'); }
  // 장비
  if (show) {
    g.save(); g.translate(cx, base + dy); g.rotate(rot); g.scale(sx, sy); g.drawImage(it.n, -iw / 2, -ih, iw, ih);
    const hot = roll ? u * 0.45 + (F.sw < 0.08 ? 0.5 : 0) : res === 'up' ? Math.max(0, 1 - rt / 0.4) : 0; if (hot > 0.02) { const id = F.id, W = SM_WHITE[id] || (SM_WHITE[id] = smDye(it, '#fff2c8', 1)); g.globalAlpha = Math.min(1, hot); g.drawImage(W, -iw / 2, -ih, iw, ih); g.globalAlpha = 1; }
    if (res === 'down' || res === 'boom') { g.globalAlpha = res === 'boom' ? 0.45 : 0.28 * Math.max(0.4, 1 - rt / 1.4); g.drawImage(SM_WHITE['d' + F.id] || (SM_WHITE['d' + F.id] = smDye(it, '#1c1830', 1)), -iw / 2, -ih, iw, ih); g.globalAlpha = 1; } g.restore();
  }
  if (res === 'saved' && rt < 0.5) { const a = 1 - rt / 0.5; g.globalAlpha = a; g.strokeStyle = '#c8b8ff'; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, 15 + rt * 14, 0, 7); g.stroke(); g.globalAlpha = a * 0.3; g.fillStyle = '#a08cff'; g.fill(); g.globalAlpha = 1; }
  if (res === 'boom' && rt < 0.45) { for (const [q, col] of /** @type {[number, string][]} */ ([[26, '#e8414f'], [19, '#ff8a2a'], [12, '#ffe28a']])) { g.globalAlpha = Math.max(0, 1 - rt / 0.45); g.fillStyle = col; g.beginPath(); g.arc(SM_A.x, base - 10, q * (0.4 + clamp(rt / 0.2, 0, 1) * 0.6), 0, 7); g.fill(); } g.globalAlpha = 1; }
  // 희수: 두드리다가 마지막엔 펄쩍 뛰어 내려침. 터지면 까맣게 그을림
  const s = F.sw, down = s < 0.05 ? s / 0.05 : s < 0.12 ? 1 : Math.max(0, 1 - (s - 0.12) / 0.16), rest = !roll && rt > 0.16, set = heeSet(), hs = rest ? set.down[0] : set.right[down > 0.5 || charge > 0.3 ? 1 : 0], lift = charge * 13, hx = 91, hy = 70 - lift - (rest ? hop * 0.5 : 0), ang = 1.95 - down * 1.45 + charge * 0.55;
  g.globalAlpha = 0.3; R(85, 69, 13, 2, '#000'); g.globalAlpha = 1; g.save(); g.translate(hx, hy - hs.H); if (!rest) g.scale(-1, 1);
  if (res === 'boom' && rt < 2.2) { if (!F.soot || F.soot.s !== hs) F.soot = { s: hs, c: smDye(hs, '#1a1216', 0.8) }; g.globalAlpha = 1; sprBlit(g, hs, -hs.W / 2, 0); g.globalAlpha = Math.min(1, (2.2 - rt) / 0.6); g.drawImage(F.soot.c, -hs.W / 2, 0, hs.W, hs.H); g.globalAlpha = 1; } else sprBlit(g, hs, -hs.W / 2, 0);
  g.restore(); g.save(); g.translate(rest ? 99 : 85, hy - 9); g.rotate(rest ? 0.35 : ang); if (rest) { R(-1, -13, 2, 17, '#8a5a34'); R(-6, -18, 12, 7, '#8d939e'); R(-6, -18, 12, 1, '#d6dce6'); } else { R(-19, -1, 21, 2, '#8a5a34'); R(-26, -6, 8, 12, '#8d939e'); R(-26, -6, 8, 1, '#d6dce6'); R(-26, 5, 8, 1, '#6a707c'); } g.restore();
  // 조각·연기
  const dt = clamp(T - (F.last2 || T), 0, 0.05); F.last2 = T;
  for (const p of F.bits) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > 68) { p.y = 68; p.vy *= -0.35; p.vx *= 0.7; } g.globalAlpha = clamp(1.7 - p.t / p.d * 1.7, 0, 1); if (p.star) { R(p.x - 0.5, p.y - 2, 1, 4, p.c); R(p.x - 2, p.y - 0.5, 4, 1, p.c); } else R(p.x, p.y, p.z, p.z, p.c); } F.bits = F.bits.filter(p => p.t < p.d);
  for (const p of F.smoke) { p.t += dt; if (p.t < 0) continue; g.globalAlpha = Math.max(0, 0.75 - p.t * 0.7); const q = p.z + p.t * 7; R(p.x - q / 2, p.y - p.t * 18 - q / 2, q, q, p.c); } F.smoke = F.smoke.filter(p => p.t < 1.05); g.globalAlpha = 1;
  if (F.flash > 0) { g.globalAlpha = Math.min(0.85, F.flash); R(-20, -30, 160, 140, '#ffffff'); g.globalAlpha = 1; }
}
