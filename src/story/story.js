// ===================== STORY / CUTSCENES =====================



import { $, CH, CW, ctx, cv } from '../sys/dom.js';
import { LOBBY_LIM } from '../ui/lobby.js';
import { clamp } from '../core/util.js';
import { bossSpr, drawSpr, monSpr } from '../draw/sprite.js';
import { MONART } from '../draw/monart.js';
import { playBgm } from '../sys/audio.js';
import { CHAPTERS } from '../core/chapter.js';
import { HAN_PAL, WED_PAL, husTuxSpr } from '../chapters/ch4.js';
import { G } from '../core/state.js';
import { CUTK, FONT, cutScale, drawBoriAt, drawEscape, drawHeeAt, drawHome, drawHusRod, drawPark, drawStars, fr, husSpr, ispr, pc, pxLine, setCUTK, shadow, txt } from '../draw/render.js';
import { DLG, dialog, dlgAuto, dlgOpts } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { drawLobbyPair } from '../ui/lobbyact.js';
import { sceneryBack } from '../draw/scenery.js';
import { cutProps, noteCard } from '../draw/cutprop.js';
import { e2DrawActors, e2DrawLake } from '../minigame/ep2story.js';
import { tt } from '../sys/i18n.js';

export const CUT = { steps: null, i: -1, t: 0, st: null, A: {}, scene: 'park', linesDone: true, started: false, onEnd: null, light: 0, autoT: 0, base: '#2b1b24', /** 직접 하는 장면(탐문·보리의 기억·수첩, 11장부터) */ play: /** @type {any} */ (null), hold: false, replay: false };
/** o.hold 처음 보는 긴 이야기(자동사냥이어도 안 넘어감) · o.replay 다시 보기(고른 것을 저장하지 않음) */
export function playCut(steps, onEnd, o) {
  CUT.hold = !!(o && o.hold); CUT.replay = !!(o && o.replay);
  G.state = 'cut'; CUT.steps = steps; CUT.i = -1; CUT.onEnd = onEnd; CUT.A = {}; CUT.light = 0; CUT.scene = 'park';
  showHUD(false); $('#skip').hidden = false; nextStep();
}
function nextStep() {
  CUT.i++; const st = CUT.steps && CUT.steps[CUT.i];
  if (!st) { endCut(); return; }
  if (CUT.play) { const p = CUT.play; CUT.play = null; if (p.end) p.end(); }
  if ((st.play && IS_V2) || (st.when && !st.when())) { nextStep(); return; } // V2 는 자기 컷신 화면이라 직접 하는 장면은 건너뜀
  CUT.st = st; CUT.t = 0; CUT.linesDone = !st.lines; CUT.started = false;
  if (st.scene) CUT.scene = st.scene; if (st.init) st.init(CUT.A); if (st.bgm) playBgm(st.bgm);
  if (st.play) CUT.play = st.play();
}
export function endCut() {
  if (!CUT.steps) return; if (CUT.play) { const p = CUT.play; CUT.play = null; if (p.end) p.end(); } CUT.hold = false;
  $('#skip').hidden = true; $('#dlg').hidden = true; DLG.cur = null; DLG.hold = false; dlgOpts(null); DLG.q = []; DLG.cb = null; $('#mission').hidden = true;
  const cb = CUT.onEnd; CUT.onEnd = null; CUT.steps = null; CUT.st = null; if (cb) cb();
}
export function updateCut(dt) {
  const st = CUT.st; if (!st) return; CUT.t += dt; if (CUT.play) { if (CUT.play.tick(dt) && CUT.play) nextStep(); dlgAuto(dt); return; }
  if (st.update) st.update(CUT.A, dt, CUT.t);
  if (st.lines && !CUT.started && CUT.t >= (st.delay || 0)) { CUT.started = true; dialog(st.lines, () => { CUT.linesDone = true; }, CUT.hold); }
  dlgAuto(dt);
  if (CUT.light > 0) CUT.light -= dt * 2.5;
  if (CUT.steps && CUT.linesDone && CUT.t >= (st.dur || 0)) nextStep();
}
export function clearA(A) { for (const k in A) delete A[k]; }

export const A_ = () => CUT.A;


function drawActors(A, mid, gy, T) {
  if (A.balloon) { const x = mid + A.balloon.x * CUTK, y = gy + A.balloon.y; pc(x, y, 4, '#2b1b24'); pc(x, y, 3, '#ff4d6d'); fr(x - 1, y - 2, 1, 1, '#fff'); pxLine(x, y + 4, x - 2, y + 18, '#9aa0aa'); }
  if (A.mons) for (const m of A.mons) { const p = clamp((T - m.t0) * 4, 0, 1); if (p <= 0) continue; const big = (m.sc || 1) > 1 || !MONART[m.type], s = big ? bossSpr(m.type) : monSpr(m.type), sc = m.sc || (big ? 2 : 1); if (!m.sea || IS_V2) shadow(mid + m.x * CUTK, gy + m.y, Math.max(10, s.W * sc * 0.62)); drawSpr(s, mid + m.x * CUTK, gy + m.y - Math.abs(Math.sin(T * 3 + m.x)) * 3 - (1 - p) * 10, { alpha: p, white: p < 0.6, scale: sc, flip: !!(s.art && s.art.dir && m.x * s.art.dir > 0) }); }
  if (A.hus) {
    const hx = mid + A.hus.x * CUTK, y0 = gy; gy += A.hus.y || 0; if (!A.hus.sea) shadow(hx, gy, 12);
    if (A.hus.rodUp) { pxLine(hx + 6, gy - 7, hx + 30, gy - 52, '#3a3a46', 1); pxLine(hx + 5, gy - 6, hx + 9, gy - 12, '#c98a3a', 2); const tx = hx + 30, ty = gy - 52; for (let i = 0; i < 20; i++) fr(tx + i * 0.5, ty + i * 1.6 + Math.sin(i * 0.3) * 1, 1, 1, '#e8e8f0'); fr(tx + 9, ty + 30, 3, 2, '#e8414f'); fr(tx + 9, ty + 32, 3, 2, '#ffffff'); if (A.sparkle) for (let i = 0; i < 4; i++) { const a = T * 4 + i * 1.57; fr(tx + Math.cos(a) * 6, ty + Math.sin(a) * 6, 1, 1, '#ffd84a'); fr(tx + Math.cos(a) * 9, ty + Math.sin(a) * 9, 1, 1, '#fff6b0'); } }
    else if (!A.stick10) drawHusRod(hx, gy, T); // 오빠는 언제나 찌낚시대를 들고 있음
    drawSpr(A.hus.tux ? husTuxSpr() : husSpr(), hx, gy); gy = y0;
  }
  if (A.bori && A.bori.x < 400) { const bx = mid + A.bori.x * CUTK, by = gy + (A.bori.y || 2); shadow(bx, by, 10); drawBoriAt(bx, by, A.bori.pose, A.bori.face || 1, T, { pant: A.bori.pant, jump: A.bori.jump ? Math.round(Math.abs(Math.sin(T * 9)) * 5) : 0 }); }
  if (A.leash && A.hee && A.bori) pxLine(mid + A.hee.x * CUTK + 5, gy - 7, mid + A.bori.x * CUTK - 3, gy + (A.bori.y || 2) - 7, '#e8414f');
  if (A.hee) {
    const hx = mid + A.hee.x * CUTK + (A.hee.shake ? Math.round(Math.sin(T * 50)) : 0), hy = gy + (A.hee.y || 0);
    if (A.aura) { for (let i = 0; i < 10; i++) { const a = T * 2 + i * 0.63, r = 10 + Math.sin(T * 5 + i) * 2; fr(hx + Math.cos(a) * r, hy - 10 + Math.sin(a) * r * 0.9, 2, 2, i % 2 ? '#b45cff' : '#ff7ab8'); } }
    shadow(hx, hy, 12); drawHeeAt(hx, hy, A.hee.pose, A.hee.dir, T, { pal: A.hee.wed ? WED_PAL : A.hee.han ? HAN_PAL : null, kid: !!A.hee.kid });
    if (A.hee.fist) { drawSpr(ispr('fist'), hx - 9, hy - 9 + Math.round(Math.sin(T * 8))); drawSpr(ispr('fist'), hx + 9, hy - 9 - Math.round(Math.sin(T * 8))); }
    if (A.hee.sweat) { fr(hx + 7, hy - 22, 2, 3, '#7ec8ff'); fr(hx + 7, hy - 23, 1, 1, '#7ec8ff'); }
  }
}
export function renderCut() {
  const A = CUT.A; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  const CS = cutScale(), SW = cv.width / CS, SH = cv.height / CS; ctx.fillStyle = CUT.base; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(CS, 0, 0, CS, 0, 0); // 바탕부터 칠함: 장면이 덜 칠한 자리로 원래 있던 광장·필드가 비치지 않게 (12/23)
  const mid = Math.round(SW / 2), gy = Math.round(SH * 0.56), T = G.time; setCUTK(clamp(SW / 220, 0.6, 1));
  if (CUT.play && CUT.play.draw) { CUT.play.draw(SW, SH, gy, T, CS); ctx.setTransform(1, 0, 0, 1, 0, 0); return; }
  if (CUT.scene === 'park') drawPark(SW, SH, mid, gy, A.dark || 0, false, T);
  else if (CUT.scene === 'gate') { drawPark(SW, SH, mid, gy, 1, true, T); txt(tt('story/story.1'), mid + 36 * CUTK, gy + 6 - 54 + 5, 6, '#e8414f', '#ffffff'); }
  else if (CUT.scene === 'home') drawHome(SW, SH, mid, gy, T, A);
  else if (CUT.scene === 'escape') { drawEscape(SW, SH, mid, gy, T); txt(tt('story/story.2'), Math.round(mid - 80 * CUTK), gy + 4 - 54 + 6, 7, '#3f8a34', '#ffffff'); }
  else if (CUT.scene === 'ep2home') drawHome(SW, SH, mid, gy, T, A);
  else if (CUT.scene === 'e2lake') e2DrawLake(SW, SH, mid, gy, T);
  else { const ch = CHAPTERS.find(c => c && c.cut && c.cut.scenes.includes(CUT.scene)); if (ch) ch.cut.draw(SW, SH, mid, gy, T, CUT.scene); else drawStars(SW, SH, T); } // 장 컷신 장면 (장 파일 cut.draw)
  sceneryBack(CUT.scene, SW, SH, mid, gy, T, A); drawActors(A, mid, gy, T); cutProps(A, mid, gy, T); for (const ch of CHAPTERS) if (ch && ch.cut) ch.cut.actors(A, mid, gy, T); if (A.note) noteCard(A.note, mid, gy, T);
  if (A.b2 || A.cat || A.fish) e2DrawActors(A, mid, gy, T);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const cw = cv.width, ch = cv.height;
  if (A.dark) { ctx.fillStyle = `rgba(60,10,90,${A.dark * 0.16})`; ctx.fillRect(0, 0, cw, ch); }
  if (A.dim) { ctx.fillStyle = `rgba(8,10,30,${A.dim * 0.6})`; ctx.fillRect(0, 0, cw, ch); } // 불 끈 방
  if (A.dream) { // 꿈: 가장자리가 몽글몽글 분홍·보랏빛 + 떠다니는 반짝이
    const a = A.dream * (0.55 + Math.sin(G.time * 1.5) * 0.08), vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.2, cw / 2, ch / 2, Math.max(cw, ch) * 0.65);
    vg.addColorStop(0, 'rgba(255,220,250,0)'); vg.addColorStop(0.6, `rgba(230,170,240,${a * 0.35})`); vg.addColorStop(1, `rgba(255,210,245,${a})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 18; i++) { const p = (G.time * (0.05 + (i % 4) * 0.02) + i / 18) % 1, x = ((i * 0.618) % 1) * cw + Math.sin(G.time + i) * CS * 6, y = ch * (1 - p); ctx.globalAlpha = A.dream * Math.sin(p * Math.PI) * 0.9; ctx.fillStyle = i % 3 ? '#fff6ff' : '#ffd0f0'; const z = CS * (i % 3 ? 1 : 2); ctx.fillRect(Math.round(x), Math.round(y), z, z); } ctx.globalAlpha = 1;
  }
  if (A.haze) { ctx.fillStyle = `rgba(255,246,255,${Math.min(1, A.haze)})`; ctx.fillRect(0, 0, cw, ch); } // 꿈으로 넘어갈 때 하얗게
  if (A.hee && A.hee.alert) { const x = (mid + A.hee.x * CUTK) * CS, y = (gy - 28) * CS; txt('!', x, y - Math.abs(Math.sin(G.time * 8)) * CS * 2, CS * 10, '#ff4d6d', '#ffffff'); }
  if (A.aura) { const a = 0.18 + Math.sin(G.time * 4) * 0.08; const vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.7); vg.addColorStop(0, 'rgba(120,30,160,0)'); vg.addColorStop(1, `rgba(120,30,160,${a + 0.25})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch); }
  if (CUT.light > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, CUT.light)})`; ctx.fillRect(0, 0, cw, ch); }
  if (A.big && T > A.big && A.bigText) cutBig(A.bigText, mid * CS, 32 * CS, 13 * CS, cw, Math.min(1, (T - A.big) * 1.6), A.bigCol || '#ffd84a'); // 큰 글씨는 늘 맨 위 (12/23 「김치냉장고 뒤에 자막」 — 예전엔 3장 그림 차례에 그려서 뒤 장의 물건이 덮었음)
}
/** 컷신 큰 글씨: 도트 글꼴로, 화면보다 길면 줄여서 (예전엔 글꼴 이름이 달라서 기기 기본 글꼴로 나왔음) */
function cutBig(s, x, y, size, cw, a, col) {
  ctx.globalAlpha = a; ctx.font = `bold ${Math.round(size)}px ${FONT}`; const w = ctx.measureText(s).width;
  txt(s, x, y, Math.min(size, size * cw * 0.9 / Math.max(1, w)), col, '#2b1b24'); ctx.globalAlpha = 1;
}
export function renderTitle() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  const CS = cutScale(), SW = cv.width / CS, SH = cv.height / CS; ctx.setTransform(CS, 0, 0, CS, 0, 0);
  const mid = Math.round(SW / 2), T = G.time, land = !FORCE_EASY && !IS_V2 && CH <= 500 && CW >= 600;
  let gy = Math.round(SH * 0.56); if (!FORCE_EASY && !IS_V2 && !land && LOBBY_LIM > CH * 0.4) gy = Math.min(gy, Math.floor(LOBBY_LIM / CH * SH) - 18); // 이번 주 던전 줄이 붙으면 희수·보리가 버튼에 안 가리게 위로 (12/25)
  drawPark(SW, SH, mid, gy, 0, false, T);
  const mx = land ? Math.round(SW * 0.24) : mid; // 눕힌 휴대폰: 버튼은 오른쪽, 희수·보리는 왼쪽 (버튼에 가려서 안 보이던 것 12/24)
  const k = FORCE_EASY ? 1 : 1.5; ctx.setTransform(CS * k, 0, 0, CS * k, CS * mx * (1 - k), CS * (gy + 12) * (1 - k)); // 로비: 희수·보리 크게
  drawLobbyPair(mx, gy + 12, CS, k, CS * mx * (1 - k), CS * (gy + 12) * (1 - k)); // 몇 초마다 한 동작씩 · 누르면 반응 (ui/lobbyact.js)
}
