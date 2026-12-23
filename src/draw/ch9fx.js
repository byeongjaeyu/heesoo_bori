// ===================== 9장·9번 던전·보리 조종 그림 (12/23) =====================
// draw9Ground 바닥(분리수거 칸·구멍·부채꼴 예고·미끄러운 거품·배수구) · draw9Fx 효과 · draw9Proj 탄 · drawSnow 눈 · drawConeView 넥카라 시야 · drawMound 땅속 두더지
// drawBoriPlayer 직접 움직이는 보리 · draw9Layer 뒤따르는 희수·지나가는 사람 · drawBoriUlt 거대 보리. render.js 가 부름.
import { DPR, S, ctx, cv } from '../sys/dom.js';
import { G } from '../core/state.js';
import { BORI_COL, BORI_FORM } from '../core/bori.js';
import { boriNow } from '../core/chapter.js';
import { W2S, boriSpr, drawBoriAt, drawHeeAt, fr, ispr, pRingE, pc, pxLine, shadow, txt } from './render.js';
import { drawSpr, inkNow, monSpr, pEll } from './sprite.js';
import { drawFolk } from './folk.js';
import { tt } from '../sys/i18n.js';

const LK9 = '#2b1b24', BIN = ['111,184,255', '255,216,74', '124,207,90'];
const h9 = (i, k) => { const v = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return v - Math.floor(v); };
/** 분리수거 물건: 0 페트병 · 1 상자 · 2 캔 */
function trash9(k, x, y, sc) {
  if (k < 2) { drawSpr(monSpr(k ? 'cbox9' : 'pbot9'), x, y, { scale: sc }); return; }
  const w = 7 * sc, h = 11 * sc; fr(x - w / 2 - 1, y - h - 1, w + 2, h + 2, LK9); fr(x - w / 2, y - h, w, h, '#c8d2dc'); fr(x - w / 2, y - h * 0.75, w, h * 0.5, '#e8414f'); fr(x - w / 2 + 1, y - h * 0.62, w * 0.35, h * 0.24, '#ffffff'); fr(x - w / 2, y - h, w, 1, '#8a919e'); fr(x - 1, y - h, 2, 1, LK9);
}

/** 바닥 (몬스터보다 아래). 그렸으면 true */
export function draw9Ground(f) {
  const p = f.t / f.dur;
  switch (f.k) {
    case 'bin9': for (const z of f.zones) { const c = BIN[z.k]; pEll(ctx, z.x, z.y, f.r + 1, Math.round(f.r * 0.6) + 1, 'rgba(43,27,36,0.4)'); pEll(ctx, z.x, z.y, f.r, Math.round(f.r * 0.6), `rgba(${c},0.62)`); pEll(ctx, z.x, z.y, Math.max(1, Math.round(f.r * p)), Math.max(1, Math.round(f.r * 0.6 * p)), 'rgba(255,255,255,0.3)'); pRingE(z.x, z.y, f.r, f.r * 0.6, `rgb(${c})`); pRingE(z.x, z.y, f.r - 3, f.r * 0.6 - 2, '#ffffff'); trash9(z.k, z.x, z.y + 6, 1.1); } return true;
    case 'hot9': { ctx.save(); ctx.translate(f.x, f.y); ctx.fillStyle = `rgba(255,90,50,${0.14 + 0.2 * p})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, f.len, f.a - f.w, f.a + f.w); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,170,70,0.3)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, Math.max(1, f.len * p), f.a - f.w, f.a + f.w); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,70,40,0.95)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, f.len, f.a - f.w, f.a + f.w); ctx.closePath(); ctx.stroke(); ctx.restore(); return true; }
    case 'holes9': for (const h of f.holes) { const a = Math.min(1, f.t * 5, (f.dur - f.t) * 4); ctx.globalAlpha = a; pEll(ctx, h.x, h.y + 1, 21, 11, '#7a5434'); pEll(ctx, h.x, h.y, 18, 9, LK9); pEll(ctx, h.x, h.y + 1, 16, 7, '#3a2618'); for (let i = 0; i < 5; i++) fr(h.x - 18 + i * 8, h.y + 8 + (i % 2) * 2, 4, 2, i % 2 ? '#8a6240' : '#6a4a30'); ctx.globalAlpha = 1; } return true;
    case 'soap9': { const a = Math.min(1, f.t * 5, (f.dur - f.t) * 2); ctx.globalAlpha = a * 0.75; pEll(ctx, f.x, f.y, f.r, Math.round(f.r * 0.6), 'rgba(200,238,255,0.75)'); ctx.globalAlpha = a; pRingE(f.x, f.y, f.r, f.r * 0.6, '#4aa8d8'); pRingE(f.x, f.y, f.r - 1, f.r * 0.6 - 1, '#ffffff'); for (let i = 0; i < 9; i++) { const q = i * 0.7 + f.x, d = f.r * (0.35 + h9(i) * 0.5), b = 2 + Math.round(h9(i, 2) * 2 + Math.sin(f.t * 3 + i)); pRingE(f.x + Math.cos(q) * d, f.y + Math.sin(q) * d * 0.55, b, b, '#ffffff'); } fr(f.x - f.r * 0.4, f.y - f.r * 0.25, f.r * 0.4, 1, '#ffffff'); ctx.globalAlpha = 1; return true; }
    case 'drain9': { const a = Math.min(1, f.t * 3, (f.dur - f.t) * 3); ctx.globalAlpha = a * 0.5; pEll(ctx, f.x, f.y, f.r, Math.round(f.r * 0.6), 'rgba(90,170,230,0.6)'); ctx.globalAlpha = a; for (let k = 0; k < 3; k++) for (let i = 0; i < 34; i++) { const q = i / 34, r = f.r * (1 - q), g = k * 2.09 + q * 7 + f.t * 6; fr(f.x + Math.cos(g) * r, f.y + Math.sin(g) * r * 0.6, 3, 2, i % 4 ? '#4a9ad8' : '#ffffff'); } pEll(ctx, f.x, f.y, 12, 7, LK9); pEll(ctx, f.x, f.y, 10, 5, '#30323d'); for (let i = -2; i <= 2; i++) fr(f.x + i * 4, f.y - 3, 1, 7, '#8a919e'); ctx.globalAlpha = 1; return true; }
    case 'jet9': for (const a of f.ang) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(a); if (f.live) { ctx.fillStyle = 'rgba(90,180,255,0.6)'; ctx.fillRect(14, -f.w / 2, f.len, f.w); ctx.fillStyle = 'rgba(230,248,255,0.92)'; for (let i = 0; i < 7; i++) ctx.fillRect(14 + ((i * 41 + G.time * 420) % f.len), -f.w / 2 + 2 + (i * 5) % Math.max(1, f.w - 5), 16, 2); } else { ctx.fillStyle = `rgba(255,60,90,${0.12 + 0.16 * Math.sin(f.t * 16) ** 2})`; ctx.fillRect(14, -f.w / 2, f.len, f.w); ctx.fillStyle = 'rgba(255,40,70,0.85)'; ctx.fillRect(14, -f.w / 2, f.len, 1); ctx.fillRect(14, f.w / 2 - 1, f.len, 1); } ctx.restore(); } return true;
  }
  return false;
}

/** 공중 효과. 그렸으면 true */
export function draw9Fx(f) {
  const p = f.t / f.dur;
  switch (f.k) {
    case 'bin9': { const e = f.boss; if (e && !e.dead) { const y = e.y - e.h - 12 + Math.sin(f.t * 6) * 2; ctx.globalAlpha = Math.min(1, f.t * 6); fr(e.x - 15, y - 27, 30, 30, LK9); fr(e.x - 14, y - 26, 28, 28, '#ffffff'); fr(e.x - 2, y + 3, 4, 4, LK9); trash9(f.want, e.x, y, 1.9); ctx.globalAlpha = 1; } const X = G.P.x, Y = G.P.y - 27 + Math.sin(f.t * 6); fr(X - 9, Y - 17, 18, 18, LK9); fr(X - 8, Y - 16, 16, 16, '#ffffff'); fr(X - 1, Y + 1, 3, 2, LK9); trash9(f.want, X, Y - 1, 1); return true; } // 희수 머리 위에도(대마왕이 화면 밖일 때)
    case 'hot9': case 'holes9': case 'soap9': case 'drain9': case 'jet9': return true;
    case 'wind9': { const a = f.a, al = Math.min(1, f.t * 4, (f.dur - f.t) * 3); for (let i = 0; i < 30; i++) { const q = (f.t * (1.2 + h9(i) * 0.9) + h9(i, 1)) % 1, s = (h9(i, 2) - 0.5) * 220, d = (q - 0.5) * 260, x = G.P.x + Math.cos(a) * d - Math.sin(a) * s, y = G.P.y - 10 + Math.sin(a) * d + Math.cos(a) * s, L = 20 + h9(i, 3) * 26; ctx.globalAlpha = al * Math.sin(q * Math.PI) * 0.95; pxLine(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, i % 3 ? '#ffffff' : '#ff9a70', i % 3 ? 1 : 2); } ctx.globalAlpha = 1; return true; }
    case 'conefall': { const y = f.y - (1 - p) * (1 - p) * 120; ctx.save(); ctx.translate(Math.round(f.x), Math.round(y - 6)); ctx.rotate((1 - p) * 6); for (let i = 0; i < 14; i++) { const w = 12 + i * 1.6; ctx.fillStyle = LK9; ctx.fillRect(-w / 2 - 1, 7 - i, w + 2, 1); ctx.fillStyle = i % 4 === 0 ? '#ffffff' : 'rgba(170,225,245,0.92)'; ctx.fillRect(-w / 2, 7 - i, w, 1); } ctx.restore(); return true; }
    case 'chomp': { const o = Math.sin(Math.min(1, p * 1.6) * Math.PI), k = f.big ? 1.7 : 1.1; ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.rotate(f.a); ctx.globalAlpha = 1 - Math.max(0, p - 0.5) * 2; for (const s of [-1, 1]) { const y = s * (2 + o * 7) * k; ctx.fillStyle = LK9; ctx.fillRect(-6 * k, y - 1.5, 13 * k, 4); ctx.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) ctx.fillRect(-5 * k + i * 3 * k, y - (s > 0 ? 2 : -1), 2 * k, 3); } if (p > 0.45) for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 6 + p * 12 * k; ctx.fillStyle = f.big ? '#ffd84a' : '#ffffff'; ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2); } ctx.restore(); ctx.globalAlpha = 1; return true; }
    case 'barkw': { const col = f.ev ? ['#ff2a4a', '#ffb43c'] : ['#ff5a3c', '#ffd84a']; ctx.globalAlpha = 1 - p; for (let k = 0; k < 2; k++) { const r = f.r * Math.min(1, 0.15 + p * 1.1) - k * 7; if (r < 3) continue; const n = Math.floor(r * 3.2), sp = Math.round(n / 26); for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = i % (sp * 2), z = r + (q < sp ? q : sp * 2 - q) / sp * 6 - 3; fr(f.x + Math.cos(a) * z, f.y + Math.sin(a) * z * 0.66, 2, 2, col[k]); } } for (let i = 0; i < 7; i++) { const a = f.a + (i - 3) * 0.24, r0 = f.r * p * 0.7 + 8, r1 = r0 + 9 * (1 - p); pxLine(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0 * 0.8, f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1 * 0.8, '#ffffff', 2); }
      ctx.globalAlpha = Math.min(1, (1 - p) * 1.6); txt(tt('draw/ch9fx.1'), f.x + Math.cos(f.a) * (16 + p * 20) + (f.i - 1) * 11, f.y - 20 - f.i * 5 - p * 6, 9 + f.i * 2.5, col[0], '#ffffff'); ctx.globalAlpha = 1; return true; }
    case 'belly': { const n = 12; ctx.globalAlpha = Math.max(0, 1 - p); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + p, r = f.r * Math.sqrt(p); drawSpr(ispr('heart'), f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.66, {}); } pRingE(f.x, f.y, f.r * Math.sqrt(p), f.r * 0.66 * Math.sqrt(p), '#ff9fcf'); ctx.globalAlpha = 1; return true; }
    case 'lovee': { const e = f.ent; if (!e || e.dead) return true; ctx.globalAlpha = Math.min(1, (f.dur - f.t) * 4); drawSpr(ispr('heart'), e.x + Math.sin(f.t * 5) * 3, e.y - e.h - 5 - (e.hopY || 0) - Math.abs(Math.sin(f.t * 6)) * 3, {}); ctx.globalAlpha = 1; return true; }
    case 'ghostb': drawSpr(boriSpr('runA'), f.x, f.y, { flip: f.face < 0, alpha: 0.35 * (1 - p) }); return true;
    case 'hug9': for (let i = 0; i < 6; i++) { const q = (p + i / 6) % 1, x = f.x + Math.sin(i * 2.1 + f.t * 3) * 11, y = f.y - q * 26; ctx.globalAlpha = (1 - q) * Math.min(1, (1 - p) * 3); drawSpr(ispr('heart'), x, y, {}); } ctx.globalAlpha = 1; pRingE(f.x, f.y + 4, 13 + p * 8, 11 + p * 6, '#ffd1e6'); return true;
    case 'bubpop': { ctx.globalAlpha = 1 - p; for (let i = 0; i < 10; i++) { const a = i * 0.63, r = 6 + p * f.r; pRingE(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.7, 2 + (i % 3), 2 + (i % 3), i % 2 ? '#ffffff' : '#9fe8ff'); } ctx.globalAlpha = 1; return true; }
  }
  return false;
}

/** 탄. 그렸으면 true */
export function draw9Proj(p) {
  const x = Math.round(p.x), y = Math.round(p.y);
  switch (p.k) {
    case 'furb': pc(x, y, 5, LK9); pc(x, y, 4, '#c8743a'); pc(x - 1, y - 1, 2, '#f0b070'); for (let i = 0; i < 5; i++) { const a = i * 1.26 + p.rot; fr(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 2, 1, '#e09a5a'); } return true;
    case 'pet': ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillStyle = LK9; ctx.fillRect(-6, -3, 11, 7); ctx.fillRect(5, -1, 3, 3); ctx.fillStyle = '#9fe8ff'; ctx.fillRect(-5, -2, 9, 5); ctx.fillStyle = '#3a78c0'; ctx.fillRect(-2, -2, 3, 5); ctx.fillStyle = '#ffffff'; ctx.fillRect(-5, -2, 2, 1); ctx.restore(); return true;
    case 'soap': pc(x, y, 5, 'rgba(120,190,230,0.55)'); pRingE(x, y, 5, 5, '#ffffff'); pRingE(x, y, 4, 4, '#ff9fe0'); fr(x - 2, y - 3, 2, 1, '#ffffff'); return true;
    case 'pill': ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillStyle = LK9; ctx.fillRect(-6, -3, 12, 6); ctx.fillStyle = '#ff5a6e'; ctx.fillRect(-5, -2, 5, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -2, 5, 4); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-4, -2, 3, 1); ctx.restore(); return true;
    case 'ball9': drawSpr(ispr('ball'), x, y + 5); return true;
    case 'duckp': { const m = p.vx < 0 ? -1 : 1; fr(x - 5, y - 2, 11, 7, LK9); fr(x + (m > 0 ? 0 : -6), y - 7, 7, 7, LK9); fr(x - 4, y - 1, 9, 5, '#ffd84a'); fr(x + (m > 0 ? 1 : -5), y - 6, 5, 6, '#ffd84a'); fr(x + (m > 0 ? 6 : -9), y - 4, 3, 2, '#ff8a3c'); fr(x + (m > 0 ? 4 : -3), y - 5, 1, 1, LK9); return true; }
  }
  return false;
}

/** 내리는 눈 (화면 전체). k = 양 0~1 */
export function drawSnow(cw, ch, k) {
  const n = Math.round(80 * k), T = G.time; ctx.fillStyle = 'rgba(255,255,255,0.88)';
  for (let i = 0; i < n; i++) { const z = 1 + h9(i, 3) * 1.4, sp = 0.05 + h9(i) * 0.06, y = ((T * sp + h9(i, 1)) % 1) * (ch + 20) - 10, x = ((h9(i, 2) + T * 0.012 + Math.sin(T * 0.7 + i) * 0.012) % 1) * cw, s = Math.max(1, Math.round(z * S * 0.55)); ctx.fillRect(Math.round(x), Math.round(y), s, s); }
}
/** 넥카라를 쓴 시야: 앞만 동그랗게 보이고 플라스틱 테두리가 보임 */
export function drawConeView(cw, ch, left) {
  const a = Math.min(1, left * 2, (5 - left) * 5 + 0.2), [x, y] = W2S(G.P.x, G.P.y - 10), r = Math.min(cw, ch) * 0.2; ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(14,20,34,0.93)'; ctx.beginPath(); ctx.rect(0, 0, cw, ch); ctx.ellipse(x, y, r * 1.42, r * 1.24, 0, 0, 6.2832, true); ctx.fill('evenodd');
  for (let i = 0; i < 8; i++) { const k = 1 + i * 0.056; ctx.strokeStyle = `rgba(176,226,246,${0.5 - i * 0.04})`; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.ellipse(x, y, r * k, r * 0.86 * k, 0, 0, 6.2832); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2 * DPR; ctx.beginPath(); ctx.ellipse(x, y, r * 1.42, r * 1.24, 0, 0, 6.2832); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y, r * 1.2, r * 1.04, 0, -2.6, -1.9); ctx.stroke(); ctx.restore();
}
/** 땅속에 있는 두더지: 솟은 흙 무더기 */
export function drawMound(e) { const w = Math.sin(G.time * 22) * 1.4, x = Math.round(e.x + w), y = Math.round(e.y); pEll(ctx, x, y + 1, 24, 9, LK9); pEll(ctx, x, y - 1, 22, 9, '#7a5434'); pEll(ctx, x, y - 5, 15, 7, '#8a6240'); pEll(ctx, x, y - 8, 7, 4, '#a07850'); for (let i = 0; i < 6; i++) { const q = (G.time * 2 + i / 6) % 1; fr(x - 16 + i * 6, y - 8 - Math.sin(q * 3.14) * 12, 2, 2, i % 2 ? '#8a6240' : '#5a3f28'); } if (Math.floor(G.time * 4) % 3 === 0) { fr(x - 4, y - 13, 2, 2, '#ffd84a'); } }

// ---------- 보리 직접 조종 ----------
/** 경계 모드 눈: 빨갛게 */
function eyes9(x, y, run, face) { const c = Math.floor(G.time * 14) % 2 ? '#ff2a3a' : '#ff8a5a'; if (run) { fr(x + 4 * face - (face < 0 ? 1 : 0), y - 7, 2, 2, c); } else { fr(x - 4, y - 8, 2, 2, c); fr(x + 2, y - 8, 2, 2, c); } }
export function drawBoriPlayer() {
  const P = G.P, T = G.time, face = P.fx < -0.05 ? -1 : 1; if (G.ult && G.ult.bori && G.ult.t > 0.05) return; shadow(P.x, P.y, 10);
  if (G.state === 'dead') { drawBoriAt(P.x, P.y, 'sit', 1, T, { pant: true }); for (let i = 0; i < 3; i++) { const a = T * 3 + i * 2.1; fr(P.x + Math.cos(a) * 8, P.y - 17 + Math.sin(a) * 2, 2, 2, '#ffd84a'); } return; }
  const run = P.moving || !!P.zoomB || P.atkAnim > 0, blink = P.inv > 0 && P.flash <= 0 && !(P.scare > 0) && !P.zoomB && Math.floor(T * 20) % 2 === 0;
  let x = P.x, y = P.y; if (P.atkAnim > 0) { const k = Math.sin(Math.min(1, (0.18 - P.atkAnim) / 0.18) * Math.PI) * 5; x += P.fx * k; y += P.fy * k; }
  if (P.scare > 0) x += Math.sin(T * 60) * 0.9; // 덜덜
  if (P.buffs.guard) { for (let i = 0; i < 7; i++) { const q = (T * 1.8 + i / 7) % 1; ctx.globalAlpha = 1 - q; fr(x - 7 + i * 2.3, y - 3 - q * 17, 2, 3, i % 2 ? '#ff3a4a' : '#ff9a3c'); } ctx.globalAlpha = 1; }
  if (P.belly > 0) { const s = boriSpr('sitT'); ctx.save(); ctx.translate(Math.round(x), Math.round(y - 6)); ctx.rotate(Math.PI + Math.sin(T * 18) * 0.12); drawSpr(s, 0, 6, {}); ctx.restore(); return; }
  drawBoriAt(x, y, run ? 'run' : 'sit', face, P.zoomB ? T * 2 : P.walkT + (P.atkAnim > 0 ? T : 0), { pant: !run && !(P.scare > 0) && Math.floor(T) % 3 > 0, alpha: blink ? 0.45 : 1 });
  if (P.flash > 0) drawSpr(boriSpr(run ? 'runA' : 'sit'), x, y, { flip: run && face < 0, white: true });
  if (P.buffs.guard || P.rage > 0) eyes9(x, y, run, face); if (P.scare > 0) { fr(x + 7, y - 15 + (Math.floor(T * 6) % 2), 2, 3, '#7ec8ff'); fr(x - 9, y - 13 + (Math.floor(T * 6 + 1) % 2), 2, 3, '#7ec8ff'); }
  if (P.shield9 > 0) { ctx.globalAlpha = 0.45 + 0.2 * Math.sin(T * 5); pRingE(P.x, P.y - 7, 12, 11, '#ffd1e6'); pRingE(P.x, P.y - 7, 11, 10, '#ffffff'); ctx.globalAlpha = 1; }
}
/** 그리기 순서 목록에: 뒤따르는 희수 · 지나가는 사람(강아지) */
export function draw9Layer(L) {
  if (!boriNow()) return; const H = G.heeF, S9 = G.pas;
  if (H) L.push({ y: H.y, f: () => { shadow(H.x, H.y, 12); drawHeeAt(H.x, H.y, H.atkT > 0 ? 'atk' : H.moving ? 'walk' : 'idle', H.dir, H.t, {}); } });
  if (S9) L.push({ y: S9.y, f: () => { const x = S9.x, y = S9.y; shadow(x, y, 12); drawFolk(S9.folk, x, y, { v: 's', flip: S9.dir < 0, walk: S9.t * (S9.st === 'run' ? 2.4 : 1), nb: 1 }); if (S9.st === 'run') { fr(x + 6 * -S9.dir, y - 26, 2, 3, '#7ec8ff'); fr(x + 9 * -S9.dir, y - 22, 2, 3, '#7ec8ff'); }
    if (S9.dog) { const dx = x + S9.dir * 22, hop = Math.abs(Math.sin(S9.t * 8)); shadow(dx, y + 1, 9); drawSpr(monSpr('poodle9'), dx, y + 1 - Math.round(hop), { flip: S9.dir > 0 }); pxLine(x + S9.dir * 5, y - 10, dx - S9.dir * 3, y - 7 - hop, '#e8414f'); } } });
}
/** 거대 보리 (화면 전체) */
export function drawBoriUlt(U) {
  const t = U.t, cw = cv.width, ch = cv.height, T0 = 0.95, ev = U.evo, base = Math.min(cw, ch), P = G.P, [hx, hy] = W2S(P.x, P.y), F = BORI_FORM.menhera, end = U.dur;
  const a = t < T0 ? Math.min(0.6, t / 0.4 * 0.6) : Math.max(0, 0.6 * (1 - (t - T0) / (end - T0))); ctx.fillStyle = ev ? `rgba(48,6,10,${a * 1.2})` : `rgba(40,20,8,${a})`; ctx.fillRect(0, 0, cw, ch);
  const q = Math.min(1, t / T0), grow = t < T0 ? q * q * (3 - 2 * q) : t > end - 0.35 ? Math.max(0, (end - t) / 0.35) : 1, max = base * (ev ? 0.68 : 0.56) / 12, hit = U.waves.length ? t - U.waves[U.waves.length - 1] : 9, puff = hit < 0.25 ? 1 + 0.14 * Math.sin(hit / 0.25 * Math.PI) : 1, k = Math.max(S, max * grow * puff);
  const open = hit < 0.36, s = inkNow(boriSpr(open || t < T0 ? 'sitT' : 'sit')), jx = t < T0 ? Math.sin(t * 70) * base * 0.006 * q : 0;
  // 발밑 그림자와 먼지
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(hx, hy, 6 * k, 1.6 * k, 0, 0, 6.2832); ctx.fill();
  if (t < T0) { ctx.lineWidth = 2 * DPR; for (let i = 0; i < 14; i++) { const g = i * 2.4 + t * 2, r0 = base * 0.55 * (1 - ((t * 1.6 + i * 0.13) % 1)), r1 = r0 + base * 0.07; ctx.strokeStyle = i % 2 ? `rgba(255,138,60,${0.8 * q})` : `rgba(255,216,74,${0.8 * q})`; ctx.beginPath(); ctx.moveTo(hx + Math.cos(g) * r1, hy - base * 0.1 + Math.sin(g) * r1); ctx.lineTo(hx + Math.cos(g) * r0, hy - base * 0.1 + Math.sin(g) * r0); ctx.stroke(); } }
  ctx.imageSmoothingEnabled = !!s.sm; ctx.drawImage(s.n, hx - s.W * k / 2 + jx, hy - s.H * k + k, s.W * k, s.H * k); ctx.imageSmoothingEnabled = false;
  // 눈: 빨갛게 이글이글 + 벌린 입
  const px = k / 2, ox = hx - s.W * k / 2 + jx, oy = hy - s.H * k + k; if (t > 0.3) { const c = ev && Math.floor(t * 20) % 2 ? '#ffd84a' : '#ff2a3a'; for (const e of [5, 16]) { ctx.fillStyle = LK9; ctx.fillRect(ox + e * px, oy + 9 * px, 3 * px, 3 * px); ctx.fillStyle = c; ctx.fillRect(ox + (e + 0.4) * px, oy + 9.4 * px, 2.2 * px, 2.2 * px); ctx.fillStyle = LK9; ctx.fillRect(ox + (e + 1.1) * px, oy + 9.8 * px, 0.8 * px, 1.8 * px); ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + (e + 0.4) * px, oy + 9.4 * px, 0.7 * px, 0.7 * px); } ctx.fillStyle = LK9; ctx.fillRect(ox + 4 * px, oy + 7 * px, 2 * px, px); ctx.fillRect(ox + 6 * px, oy + 8 * px, 2 * px, px); ctx.fillRect(ox + 18 * px, oy + 7 * px, 2 * px, px); ctx.fillRect(ox + 16 * px, oy + 8 * px, 2 * px, px); }
  if (open) { ctx.fillStyle = LK9; ctx.fillRect(ox + 8 * px, oy + 12 * px, 8 * px, 5 * px); ctx.fillStyle = '#e8414f'; ctx.fillRect(ox + 9 * px, oy + 14 * px, 6 * px, 2 * px); ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + 8.5 * px, oy + 12 * px, px, 1.6 * px); ctx.fillRect(ox + 14.5 * px, oy + 12 * px, px, 1.6 * px); }
  // 짖을 때마다 충격파와 큰 글씨
  U.waves.forEach((w, i) => { const b = t - w; if (b < 0 || b > 0.8) return; const mx = hx, my = oy + 13 * px; for (let j = 0; j < 3; j++) { const rt = b - j * 0.08; if (rt < 0 || rt > 0.62) continue; const r = rt / 0.62 * base * 1.2, al = 1 - rt / 0.62; ctx.lineWidth = (12 - j * 4) * DPR * al + DPR; ctx.strokeStyle = j % 2 ? `rgba(255,216,74,${al})` : ev ? `rgba(255,42,74,${al})` : `rgba(255,122,60,${al})`; ctx.beginPath(); for (let n = 0; n <= 40; n++) { const g = n / 40 * 6.2832, z = r * (n % 2 ? 1.05 : 0.95); const X = mx + Math.cos(g) * z, Y = my + Math.sin(g) * z * 0.76; if (n) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); } ctx.stroke(); }
    if (b < 0.6) { const pop = b < 0.1 ? 1.7 - b * 7 : 1; ctx.save(); ctx.globalAlpha = Math.min(1, (0.6 - b) * 4); ctx.translate(cw * [0.26, 0.74, 0.5][i], ch * [0.36, 0.3, 0.2][i]); ctx.rotate([-0.2, 0.17, -0.04][i]); ctx.scale(pop, pop); txt(tt('draw/ch9fx.1'), 0, 0, base * (i === 2 ? 0.17 : 0.13), ev ? '#ff2a4a' : '#ff5a3c', '#ffffff'); ctx.restore(); } });
  if (t < T0 && t > 0.1) { const nm = ev ? F.ultEv : F.ult, fs = Math.min(base * 0.1, cw * 0.09); ctx.globalAlpha = Math.min(1, (t - 0.1) * 6); txt(nm, cw / 2, ch * 0.2, fs, BORI_COL[ev ? 1 : 0], '#2b1b24'); ctx.globalAlpha = 1; }
}
