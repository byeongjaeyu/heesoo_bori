// ===================== PvP 경기장 (12/22) — 링·관중석 (싸움은 play/duel.js) =====================
// 링은 화면에 한 번에 다 들어오게 화면 크기에 맞춰 지음(휴대폰은 세로로, PC 는 가로로 긴 링). 링 안은 W.box 로 막음(player.js collide).
// 왼쪽 분홍 코너 = 나, 오른쪽 파랑 코너 = 상대. 앞쪽 로프는 소품(decor)이라 희수보다 앞에 그려짐.

import { ctx } from '../sys/dom.js';
import { clamp } from '../core/util.js';
import { mkCanvas, pCirc, pEll, pRect } from './sprite.js';
import { OK, THEME } from './world.js';

const AR_SKIN = ['#ffe0c8', '#f7cfae', '#ffe8d6'], AR_HAIR = ['#3a2418', '#5a3420', '#8a5a34', '#c98a3a', '#2b1b24', '#d8788a', '#7a5ac0'], AR_TOP = ['#ff8fc0', '#7ec8ff', '#ffd84a', '#a8e08a', '#c8a0ff', '#ff9a7a', '#ffffff'];
/** 자리마다 늘 같은 가짜 난수 */
const arR = (i, k) => { const v = Math.sin(i * 91.7 + k * 217.3) * 43758.5453; return v - Math.floor(v); };
const AR_MX = 96, AR_TOPH = 118, AR_BOT = 150;

/** bw×bh = 희수가 걸어 다닐 수 있는 넓이 */
export function buildArena(bw, bh) {
  const GW = bw + AR_MX * 2, GH = bh + AR_TOPH + AR_BOT, x0 = AR_MX, y0 = AR_TOPH, x1 = x0 + bw, y1 = y0 + bh, gc = mkCanvas(GW, GH), g = /** @type {CanvasRenderingContext2D} */ (gc.getContext('2d'));
  const mx0 = x0 - 10, mx1 = x1 + 10, my0 = y0 - 12, my1 = y1 + 8, cx = (x0 + x1) / 2, cy = (my0 + my1) / 2, crowd = [];
  pRect(g, 0, 0, GW, GH, '#22142f');
  // 관중석: 뒤쪽(위)은 얼굴, 앞쪽(아래)은 뒤통수
  const seat = (x, y, i, back) => {
    const hair = AR_HAIR[Math.floor(arR(i, 1) * AR_HAIR.length)], top = AR_TOP[Math.floor(arR(i, 2) * AR_TOP.length)], skin = AR_SKIN[Math.floor(arR(i, 3) * 3)];
    pRect(g, x - 5, y + 4, 11, 8, OK); pRect(g, x - 4, y + 5, 9, 7, top); pCirc(g, x, y, 5, OK); pCirc(g, x, y, 4, back ? hair : skin);
    if (!back) { pRect(g, x - 4, y - 4, 9, 3, hair); pRect(g, x - 5, y - 2, 2, 4, hair); pRect(g, x + 4, y - 2, 2, 4, hair); pRect(g, x - 2, y, 1, 2, OK); pRect(g, x + 2, y, 1, 2, OK); }
    if (arR(i, 4) < 0.4) crowd.push({ x: x + (arR(i, 5) < 0.5 ? -6 : 6), y: y + (back ? -4 : 2), c: AR_TOP[Math.floor(arR(i, 6) * 6)], p: arR(i, 7) * 6.28, s: 2 + arR(i, 8) * 2.5 });
  };
  let n = 0;
  for (let y = 6; y < my0 - 24; y += 13) for (let x = (n++ % 2) * 7 - 2; x < GW + 6; x += 14) seat(Math.round(x + arR(n, x) * 2), y, n * 97 + x, false);
  for (let y = my0 - 10; y < my1 + 10; y += 14) for (const side of [-1, 1]) for (let k = 0; k < 6; k++) { const x = side < 0 ? mx0 - 21 - k * 14 : mx1 + 21 + k * 14; seat(Math.round(x - side * ((y / 14) % 2) * 5), Math.round(y), y * 3 + k * 7 + side, false); }
  for (let y = my1 + 34; y < GH + 8; y += 14) for (let x = (n++ % 2) * 7 - 2; x < GW + 6; x += 15) seat(Math.round(x + arR(n, x) * 2), y, n * 131 + x, true);
  g.fillStyle = 'rgba(24,10,38,0.5)'; g.fillRect(0, 0, GW, GH); // 관중석은 어둡게 — 링이 눈에 들어오게
  // 링 옆면(두께) + 바닥
  pRect(g, mx0 - 5, my0 - 5, mx1 - mx0 + 10, my1 - my0 + 30, OK); pRect(g, mx0 - 4, my1 + 2, mx1 - mx0 + 8, 21, '#c0407a'); pRect(g, mx0 - 4, my1 + 2, mx1 - mx0 + 8, 3, '#ff9ccb');
  for (let i = 0; i < Math.floor((mx1 - mx0) / 22); i++) { const x = mx0 + 11 + i * 22, y = my1 + 14; if (i % 2) { pCirc(g, x - 2, y - 1, 2, '#ffd1e6'); pCirc(g, x + 2, y - 1, 2, '#ffd1e6'); pRect(g, x - 3, y, 7, 1, '#ffd1e6'); pRect(g, x - 2, y + 1, 5, 1, '#ffd1e6'); pRect(g, x - 1, y + 2, 3, 1, '#ffd1e6'); pRect(g, x, y + 3, 1, 1, '#ffd1e6'); } else pRect(g, x - 1, y - 1, 3, 3, '#ff7ab8'); }
  pRect(g, mx0 - 4, my0 - 4, mx1 - mx0 + 8, my1 - my0 + 6, '#ff7ab8'); pRect(g, mx0 - 1, my0 - 1, mx1 - mx0 + 2, my1 - my0 + 2, OK);
  for (let y = my0; y < my1; y++) for (let x = mx0; x < mx1; x += 12) { const v = (Math.floor(x / 12) + Math.floor(y / 12)) % 2, l = x < cx; const w = Math.min(12, mx1 - x), L = l ? Math.min(w, Math.ceil(cx - x)) : 0; if (L) { g.fillStyle = v ? '#ffeef4' : '#fff6f0'; g.fillRect(x, y, L, 1); } if (w > L) { g.fillStyle = v ? '#eaf3ff' : '#f4f8ff'; g.fillRect(x + L, y, w - L, 1); } }
  // 코너 색 + 가운데 원·선
  const tri = (x, y, dx, dy, c) => { for (let i = 0; i < 26; i++) { g.fillStyle = c; g.fillRect(dx > 0 ? x : x - (26 - i), y + dy * i, 26 - i, 1); } };
  tri(mx0, my0, 1, 1, 'rgba(255,122,184,0.45)'); tri(mx0, my1 - 1, 1, -1, 'rgba(255,122,184,0.45)'); tri(mx1, my0, -1, 1, 'rgba(94,160,255,0.45)'); tri(mx1, my1 - 1, -1, -1, 'rgba(94,160,255,0.45)');
  g.fillStyle = 'rgba(200,120,160,0.35)'; for (let y = my0 + 4; y < my1 - 4; y += 6) g.fillRect(Math.round(cx), y, 1, 3);
  const R = Math.min(34, Math.round(bh * 0.17)); pEll(g, Math.round(cx), Math.round(cy), R, Math.round(R * 0.7), 'rgba(255,122,184,0.4)'); pEll(g, Math.round(cx), Math.round(cy), R - 2, Math.round(R * 0.7) - 2, '#fff8fb');
  { const hx = Math.round(cx), hy = Math.round(cy) - 2; for (const [r, c] of /** @type {[number, string][]} */ ([[8, '#ff7ab8'], [7, '#ff9ccb']])) { pCirc(g, hx - 6, hy - 3, r - 1, c); pCirc(g, hx + 6, hy - 3, r - 1, c); for (let i = 0; i < 13; i++) { const w = Math.round((13 - i) * (r === 8 ? 1 : 0.86)); g.fillStyle = c; g.fillRect(hx - w, hy - 2 + i, w * 2 + 1, 1); } } pRect(g, hx - 8, hy - 6, 3, 2, '#ffffff'); }
  // 로프 (뒤·옆): 세 줄
  const ROPE = ['#ffffff', '#ff7ab8', '#ffffff'];
  for (let i = 0; i < 3; i++) { const y = my0 - 6 - i * 6; pRect(g, mx0 - 2, y + 1, mx1 - mx0 + 4, 1, 'rgba(43,27,36,0.6)'); pRect(g, mx0 - 2, y, mx1 - mx0 + 4, 1, ROPE[i]); }
  for (let i = 0; i < 3; i++) for (const [x, s] of [[mx0 - 3, -1], [mx1 + 2, 1]]) { g.fillStyle = ROPE[i]; g.fillRect(x + s * i * 2, my0 - 6 - i * 6, 1, my1 - my0 + 6); }
  const post = (x, y, c1, c2) => { pRect(g, x - 4, y - 24, 8, 28, OK); pRect(g, x - 3, y - 23, 6, 26, c1); pRect(g, x - 3, y - 23, 2, 26, c2); pRect(g, x - 5, y - 26, 10, 4, OK); pRect(g, x - 4, y - 25, 8, 2, '#ffd84a'); };
  post(mx0 - 3, my0 + 2, '#ff5a9a', '#ff9ccb'); post(mx1 + 3, my0 + 2, '#3a86e8', '#8ac0ff');
  // 앞쪽 로프·기둥 (소품)
  const fw = mx1 - mx0 + 18, fc = mkCanvas(fw, 32), f = /** @type {CanvasRenderingContext2D} */ (fc.getContext('2d'));
  for (let i = 0; i < 3; i++) { const y = 25 - i * 6; pRect(f, 6, y + 1, fw - 12, 1, 'rgba(43,27,36,0.55)'); pRect(f, 6, y, fw - 12, 1, ROPE[i]); }
  for (const [x, c1, c2] of [[6, '#ff5a9a', '#ff9ccb'], [fw - 6, '#3a86e8', '#8ac0ff']]) { const X = /** @type {number} */ (x); pRect(f, X - 4, 4, 8, 28, OK); pRect(f, X - 3, 5, 6, 26, c1); pRect(f, X - 3, 5, 2, 26, c2); pRect(f, X - 5, 1, 10, 4, OK); pRect(f, X - 4, 2, 8, 2, '#ffd84a'); }
  const none = mkCanvas(1, 1);
  return { W: GW, H: GH, ground: gc, decor: [{ img: fc, x: Math.round((mx0 + mx1) / 2), y: my1 + 6 }], solids: [], start: { x: x0 + 40, y: (y0 + y1) / 2 }, gate: { x: -999, y: -999 }, theme: 'arena', bg: '#22142f', tint: [40, 10, 60, 0.02], glowA: 0.3, fountain: null, rails: [], gateClosed: none, gateOpen: none, dark: false, rain: false, field: null, top: y0,
    box: { x0, y0, x1, y1 }, cx, cy: (y0 + y1) / 2, crowd, hype: 0 };
}
/** 스킬 연습장 (12/26, 메뉴 「스킬 강화」 안 작은 화면 — play/trdemo.js): 효과가 잘 보이게 어두운 매트 바닥 */
export function buildYard() {
  const GW = 420, GH = 320, gc = mkCanvas(GW, GH), g = /** @type {CanvasRenderingContext2D} */ (gc.getContext('2d')), cx = GW / 2, cy = GH / 2; pRect(g, 0, 0, GW, GH, '#3b2c4c');
  for (let y = 0; y < GH; y += 16) for (let x = 0; x < GW; x += 16) if ((x + y) / 16 % 2) pRect(g, x, y, 16, 16, '#423255'); g.fillStyle = '#4b3a60'; for (let y = 0; y < GH; y += 16) g.fillRect(0, y, GW, 1); for (let x = 0; x < GW; x += 16) g.fillRect(x, 0, 1, GH);
  for (const [r, c] of /** @type {[number, string][]} */ ([[62, '#5a4572'], [60, '#45345a'], [30, '#5a4572'], [28, '#4a3861']])) pEll(g, cx - 4, cy + 2, Math.round(r * 1.5), Math.round(r * 0.72), c);
  const none = mkCanvas(1, 1);
  return { W: GW, H: GH, ground: gc, decor: [], solids: [], start: { x: cx, y: cy }, gate: { x: -999, y: -999 }, theme: 'arena', bg: '#3b2c4c', tint: [40, 10, 60, 0], glowA: 0, fountain: null, rails: [], gateClosed: none, gateOpen: none, noGate: 1, dark: false, rain: false, field: null, top: 20, box: { x0: 30, y0: 40, x1: GW - 30, y1: GH - 30 }, cx, cy, crowd: [], hype: 0 };
}
/** 움직이는 관중: 야광봉 흔들기 · 카메라 플래시 (W.hype 0~1 = 함성) */
THEME.arena = { bg: '#22142f', tint: [40, 10, 60, 0.02], glow: 0.3, hedge: ['#22142f', '#22142f', '#22142f'], drawOver(W, T) {
  const h = clamp(W.hype || 0, 0, 1);
  for (const c of W.crowd) { const a = Math.sin(T * c.s * (1 + h) + c.p), x = Math.round(c.x + a * (2 + h * 2)), y = Math.round(c.y - 7 - h * 4 - Math.abs(a) * h * 3); ctx.fillStyle = c.c; ctx.globalAlpha = 0.65 + 0.35 * h; ctx.fillRect(x, y, 2, 6); ctx.globalAlpha = 0.22 + 0.2 * h; ctx.fillRect(x - 1, y - 1, 4, 8); }
  ctx.globalAlpha = 1;
  const k = Math.floor(T * (3 + h * 10)), q = W.crowd[(k * 37) % Math.max(1, W.crowd.length)]; if (q && (T * (3 + h * 10)) % 1 < 0.35) { ctx.fillStyle = '#ffffff'; ctx.fillRect(q.x - 3, q.y - 1, 7, 1); ctx.fillRect(q.x, q.y - 4, 1, 7); ctx.fillRect(q.x - 1, q.y - 2, 3, 3); }
} };
