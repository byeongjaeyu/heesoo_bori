// ===================== 날개옷 선녀 희수 · 꽃구름 보리 (1/2, 꾸미기 h_seon · b_seon) =====================
// 사용자 「코디 재밌는 거 하나 이쁜 거 하나」 → 예쁜 것. 비치는 날개옷이 머리 뒤로 둥글게 감기고 발밑엔 꽃구름. 치마는 분홍 → 보라 → 하늘로 물듦.
// 카툰·뜨개 인형처럼 희수 28×42 · 보리 24×24 / 30×20 칸 좌표를 쓰되 한 칸을 SEON_Z 배로 잘게 그림. v = 날개옷이 나부끼는 세 장(draw/sprite.js inkSpr 가 번갈아 보여 줌).
import { mkCanvas } from './sprite.js';
import { shadeHex } from '../core/util.js';

export const SEON_Z = 4;
const SNC = { L: '#5b3a63', S: '#ffdcc2', s: '#f2b99c', P: '#ff9cc4', p: '#e8628f', R: '#e23e6c', W: '#ffffff', G: '#ffd15c', g: '#c98a2a', J: '#5fc8a8' };
/** @param {number} W @param {number} H */
function seonPen(W, H) {
  const c = mkCanvas(W * SEON_Z, H * SEON_Z), g = c.getContext('2d'); g.scale(SEON_Z, SEON_Z); const ft = W === 28 ? 0.945 : 0.965; g.translate(W / 2 * (1 - ft), (H - 0.4) * (1 - ft)); g.scale(ft, ft); g.lineCap = g.lineJoin = 'round';
  /** 점들을 지나는 부드러운 선 → 잘게 나눈 점 */
  const smooth = (pts, closed) => {
    const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))], out = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) { const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let j = 0; j < 8; j++) { const t = j / 8, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3))); } }
    if (!closed) out.push(pts[n - 1]); return out;
  };
  const trace = (q, closed) => { g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (closed) g.closePath(); };
  /** 세로(또는 비스듬히) 물드는 색 */
  const grad = (x0, y0, x1, y1, ...cs) => { const G = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((k, i) => G.addColorStop(i / (cs.length - 1), k)); return G; };
  /** 닫힌 모양: 바깥 선을 먼저 두껍게, 그 위에 색 */
  const shape = (pts, fill, w = 1.15, col = SNC.L) => { const q = smooth(pts, true); if (w) { trace(q, true); g.strokeStyle = col; g.lineWidth = w; g.stroke(); } trace(q, true); g.fillStyle = fill; g.fill(); };
  const line = (pts, w, col) => { trace(smooth(pts, false), false); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const dot = (x, y, rx, ry, col, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry == null ? rx : ry, rot, 0, 6.2832); g.fillStyle = col; g.fill(); };
  const clipTo = (pts, fn) => { g.save(); trace(smooth(pts, true), true); g.clip(); fn(); g.restore(); };
  /** 비치는 날개옷 한 자락. w = 반 폭(가운데가 넓고 끝이 뾰족) */
  const veil = (pts, w, a = 0.78, cs = ['#ffd0e6', '#e6d2ff', '#bfeaff']) => {
    const q = smooth(pts, false), n = q.length - 1, up = [], dn = []; q.forEach(([x, y], i) => { const [ax, ay] = q[Math.max(0, i - 1)], [bx, by] = q[Math.min(n, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, k = w * Math.min(1, 0.35 + Math.sin(Math.PI * i / n) * 0.9) * (0.86 + 0.14 * Math.sin(i * 0.5)); up.push([x - (by - ay) / l * k, y + (bx - ax) / l * k]); dn.push([x + (by - ay) / l * k, y - (bx - ax) / l * k]); });
    const poly = up.concat(dn.reverse()); trace(poly, true); g.globalAlpha = 0.85; g.strokeStyle = '#8d6bb0'; g.lineWidth = 0.55; g.stroke(); g.globalAlpha = a; trace(poly, true); g.fillStyle = grad(q[0][0], q[0][1], q[n][0], q[n][1], ...cs); g.fill();
    g.globalAlpha = 0.95; trace(up.map(([x, y], i) => [x * 0.72 + q[i][0] * 0.28, y * 0.72 + q[i][1] * 0.28]), false); g.strokeStyle = '#ffffff'; g.lineWidth = 0.32; g.stroke(); g.globalAlpha = 0.5; trace(q, false); g.strokeStyle = '#b48ad0'; g.lineWidth = 0.22; g.stroke(); g.globalAlpha = 1;
  };
  /** 꽃구름. 목록 [x, y, r] */
  const cloud = bs => {
    for (const [x, y, r] of bs) dot(x, y, r + 0.55, r * 0.86 + 0.55, '#a987b8'); for (const [x, y, r] of bs) { const G = g.createRadialGradient(x - r * 0.3, y - r * 0.45, 0, x, y, r); G.addColorStop(0, '#ffffff'); G.addColorStop(0.55, '#ffeef6'); G.addColorStop(1, '#ffc9de'); dot(x, y, r, r * 0.86, '#fff'); g.fillStyle = G; g.fill(); }
    for (const [x, y, r] of bs) { g.beginPath(); g.arc(x, y + r * 0.1, r * 0.55, 0.5, 2.4); g.strokeStyle = 'rgba(214,138,180,0.55)'; g.lineWidth = 0.3; g.stroke(); }
  };
  /** 다섯 잎 꽃 */
  const flower = (x, y, r, k = SNC.P, rim = true) => { if (rim) for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; dot(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.56 + 0.3, null, SNC.L); } for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; dot(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.54, null, k); dot(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.24, null, '#ffe2ee'); } dot(x, y, r * 0.34, null, SNC.G); };
  const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.7854, d = i % 2 ? r * 0.3 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fillStyle = '#fffbe0'; g.fill(); };
  /** 콩알 눈 */
  const eye = (x, y, k = 1) => { dot(x, y, 1.45 * k, 2.1 * k, '#2c1a28'); dot(x, y + 0.95 * k, 1.05 * k, 0.9 * k, '#8a5f9e'); dot(x - 0.42 * k, y - 0.85 * k, 0.56 * k, 0.66 * k, '#ffffff'); dot(x + 0.5 * k, y + 0.8 * k, 0.28 * k, 0.28 * k, '#ffffff'); };
  return { c, g, shape, line, dot, clipTo, veil, cloud, flower, star, eye, grad };
}

/** 선녀 희수 한 장. H = 머리색 */
export function seonPaint(H, dir, fr, v) {
  const q = seonPen(28, 42), { c, g, shape, line, dot, clipTo, veil, cloud, flower, star, eye, grad } = q, side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { S, s, P, p, R, W, G, g: Gd, J, L } = SNC, t = v * 2.0944, w = (a, k = 0.7) => Math.sin(t + a) * k, MIR = [1, -1], X = (x, m) => 14 + (x - 14) * m, hi = shadeHex(H, 0.3), up = walk ? 0.7 : 0, sw = walk * 0.7;
  /** 위로 틀어 올린 고리 머리 */
  const loops = (cx, k) => { for (const m of MIR) { const x = cx + 3.5 * m * k, pt = [[cx + 1 * m * k, 6.4 - up], [cx + 1.5 * m * k, 2.2 - up], [x + 0.6 * m, 0.9 - up], [x + 1.5 * m, 3.2 - up], [cx + 3.4 * m * k, 6.6 - up]]; line(pt, 2.3, L); line(pt, 1.5, H); line(pt.slice(1, 4).map(([a, b]) => [a - 0.25, b - 0.25]), 0.32, hi); } };
  const arc = a => veil(a, 1.55);
  if (!side) {
    const R0 = [[4.6, 30.4], [1.9 + w(0), 25], [1.7 + w(1), 17], [3.3, 9 + w(2, 0.5)], [8, 3.4], [14, 2 + w(3, 0.4)], [20, 3.4], [24.7, 9 + w(4, 0.5)], [26.3 - w(5), 17], [26.1 - w(0), 25], [23.4, 30.4]];
    if (!back) arc(R0); // 머리 뒤로 감기는 날개옷
    // 뒤로 흐르는 긴 머리
    if (!back) { shape([[6.4, 9], [5, 15], [5.2, 21], [4.8 + w(1, 0.3), 27], [6.6, 31], [9.6, 29.4], [14, 30], [18.4, 29.4], [21.4, 31], [23.2 + w(2, 0.3), 27], [22.8, 21], [23, 15], [21.6, 9]], grad(0, 9, 0, 31, H, shadeHex(H, 0.12))); }
    // 꽃구름
    cloud([[7.6, 39 - up * 0.4, 2.3], [20.6, 39 + up * 0.2, 2.2], [11.2 + sw * 0.4, 38.6, 2.5], [17 + sw * 0.4, 38.6, 2.6], [14, 39.6, 2.3]]);
    // 치마
    const dy = -up, sk = [[10.4, 26 + dy], [8.6, 29 + dy], [6.9 - sw * 0.3, 33 + dy], [5.3 - sw, 37.2 + dy], [7.4 - sw, 38.5 + dy], [10 - sw, 37.7 + dy], [12.3 - sw, 38.9 + dy], [14.6 - sw, 37.8 + dy], [17 - sw, 38.9 + dy], [19.4 - sw, 37.7 + dy], [21.4 - sw, 38.4 + dy], [22.7 - sw, 37 + dy], [21 - sw * 0.3, 33 + dy], [19.4, 29 + dy], [17.6, 26 + dy]];
    shape(sk, grad(0, 26, 0, 39, '#fff3f8', '#ffc2dc', '#cdb5f6', '#9adcf4'));
    clipTo(sk, () => { for (const x of [-7, -4.2, -1.4, 1.4, 4.2, 7]) { line([[14 + x * 0.36, 26 + dy], [14 + x * 0.75, 32 + dy], [14 + x * 1.14 - sw, 39 + dy]], 0.42, x % 2 > 0 ? 'rgba(255,255,255,0.85)' : 'rgba(150,110,190,0.4)'); } for (const [x, y, r] of [[8.4, 35.4, 1.1], [13, 36.4, 1.2], [18, 35.2, 1.15], [20.7, 36.6, 0.8], [10.8, 32.4, 0.75], [16.3, 32.6, 0.8]]) flower(x - sw * 0.6, y + dy, r, '#ff8fbc', false); });
    // 저고리
    const tp = [[9.2, 23.2 + dy], [11.6, 22.2 + dy], [16.4, 22.2 + dy], [18.8, 23.2 + dy], [18.7, 27.6 + dy], [14, 28.4 + dy], [9.3, 27.6 + dy]]; shape(tp, grad(0, 22, 0, 28, '#fffdf7', '#ffdcea'));
    if (!back) {
      shape([[11.9, 21.4 + dy], [14, 23.8 + dy], [16.1, 21.4 + dy], [15.6, 20.6 + dy], [12.4, 20.6 + dy]], S, 0); line([[11.3, 21.8 + dy], [12.8, 23.6 + dy], [15.2, 26.2 + dy]], 1.35, R); line([[16.8, 21.8 + dy], [15.6, 23.3 + dy], [14.2, 24.9 + dy]], 1.35, R); line([[11.5, 21.9 + dy], [12.9, 23.5 + dy], [15.2, 26.1 + dy]], 0.62, W); line([[16.6, 21.9 + dy], [15.5, 23.2 + dy], [14.3, 24.7 + dy]], 0.62, W);
    }
    // 허리띠 · 노리개
    line([[9.4, 27.4 + dy], [14, 28.3 + dy], [18.6, 27.4 + dy]], 1.5, L); line([[9.4, 27.4 + dy], [14, 28.3 + dy], [18.6, 27.4 + dy]], 0.95, p); line([[10, 27.3 + dy], [14, 28 + dy], [18, 27.3 + dy]], 0.28, G);
    if (!back) { for (const [x0, x1, y1] of [[14.6, 13.2, 34.2], [15.4, 16.6, 33]]) { const a = [[x0, 28 + dy], [(x0 + x1) / 2 + w(1, 0.3), 31 + dy], [x1 + w(2, 0.5), y1 + dy]]; line(a, 1.35, L); line(a, 0.85, p); } for (const m of MIR) { dot(15 + m * 1.15, 28 + dy, 1.25, 0.85, L, m * 0.5); dot(15 + m * 1.15, 28 + dy, 0.95, 0.58, P, m * 0.5); } dot(15, 28 + dy, 0.62, null, G); dot(11.3, 29.6 + dy, 0.75, null, L); dot(11.3, 29.6 + dy, 0.5, null, J); line([[11.3, 30.3 + dy], [11.3 + w(0, 0.2), 32.4 + dy]], 0.6, G); }
    // 소매
    for (const m of MIR) {
      const o = -walk * m * 0.8;
      if (ph) { shape([[X(9.6, m), 22.9], [X(6.2, m), 24.8], [X(5, m), 28.4], [X(6.6, m), 31.2], [X(9.8, m), 31.4], [X(11.6, m), 29.2], [X(10, m), 27.2]], grad(0, 23, 0, 31, '#fffdf7', '#ffd2e6', '#cbb6f4')); dot(X(11.2, m), 29, 0.95, null, S); continue; }
      const sl = [[X(9.8, m), 22.9 + dy], [X(6.8, m), 24.6 + dy], [X(4, m), 28.8 + dy + o], [X(2.9, m), 33 + dy + o], [X(5.4, m), 34.6 + dy + o], [X(8, m), 32.6 + dy + o], [X(9.6, m), 28.6 + dy]];
      shape(sl, grad(0, 23, 0, 35, '#fffdf7', '#ffd2e6', '#cbb6f4', '#9fe0f4')); clipTo(sl, () => { line([[X(2.5, m), 31.6 + dy + o], [X(5.4, m), 33 + dy + o], [X(8.6, m), 31 + dy + o]], 0.5, W); line([[X(8.8, m), 24.4 + dy], [X(6.6, m), 28.4 + dy + o], [X(5.4, m), 32 + dy + o]], 0.35, 'rgba(150,110,190,0.5)'); }); dot(X(4.5, m), 31 + dy + o, 1.25, null, L); dot(X(4.5, m), 31 + dy + o, 0.95, null, S);
    }
    // 팔에서 떨어지는 날개옷 자락
    for (const m of MIR) veil([[X(4.6, m), 30.6 + dy], [X(2.6 + w(m), m), 33.6], [X(3.8 + w(m + 1), m), 36.8], [X(1.9 + w(m + 2), m), 40.4]], 1.15, 0.85, ['#ffc2de', '#dcc8ff', '#b4e6ff']);
    if (ph) { shape([[11.4, 26.4], [14, 26.2], [16.6, 26.4], [16.8, 29], [16.6, 31], [14, 31.2], [11.4, 31], [11.2, 29]], '#7d6aa8'); dot(14, 28.7, 1.95, 1.75, fr ? '#d2f0ff' : '#b5e4ff'); for (const m of MIR) dot(X(11.3, m), 29.6, 0.85, null, S); }
    // 머리
    loops(14, 1);
    const hy = -up;
    if (back) {
      shape([[14, 4.2 + hy], [8, 5.4 + hy], [4.8, 10 + hy], [4.5, 16 + hy], [5, 22], [5.4 + w(1, 0.3), 28], [7.4, 32.4], [10.6, 31], [14, 33.4], [17.4, 31], [20.6, 32.4], [22.6 + w(2, 0.3), 28], [23, 22], [23.5, 16 + hy], [23.2, 10 + hy], [20, 5.4 + hy]], grad(0, 4, 0, 33, H, H, shadeHex(H, 0.12)));
      for (const [x, k] of [[8, 1], [11, 0.6], [17, -0.6], [20, -1]]) line([[14 + (x - 14) * 0.5, 9 + hy], [x - k * 0.4, 16], [x, 23], [x + k * 0.3 + w(x, 0.2), 30]], 0.32, shadeHex(H, 0.22)); line([[8.6, 8 + hy], [10.4, 6.9 + hy], [12.4, 6.5 + hy]], 0.6, hi);
      for (const m of MIR) { const a = [[14 + m * 0.6, 19.4], [14 + m * 3.6, 17.6], [14 + m * 4, 20.6], [14 + m * 0.6, 20]]; shape(a, P, 0.9); } for (const m of MIR) { const a = [[14 + m * 0.4, 20], [14 + m * 1.8 + w(m, 0.3), 24], [14 + m * 2.2 + w(m + 1, 0.5), 27.6]]; line(a, 1.5, L); line(a, 0.95, P); } dot(14, 19.7, 0.95, null, L); dot(14, 19.7, 0.66, null, G);
      flower(14, 5.2 + hy, 1.7); arc(R0);
    } else {
      shape([[14, 3.9 + hy], [8.4, 4.8 + hy], [5.2, 9 + hy], [4.7, 15 + hy], [6.4, 20.4 + hy], [14, 22.6 + hy], [21.6, 20.4 + hy], [23.3, 15 + hy], [22.8, 9 + hy], [19.6, 4.8 + hy]], H);
      const fc = [[14, 9.6 + hy], [8.6, 10.8 + hy], [6.4, 15 + hy], [7.6, 19.4 + hy], [11, 21.6 + hy], [14, 22 + hy], [17, 21.6 + hy], [20.4, 19.4 + hy], [21.6, 15 + hy], [19.4, 10.8 + hy]]; shape(fc, S, 0); clipTo(fc, () => { dot(14, 23.4 + hy, 8, 1.8, s); });
      if (ph) for (const m of MIR) line([[X(8.4, m), 15.4 + hy], [X(10, m), 16.5 + hy], [X(11.6, m), 15.4 + hy]], 0.7, '#2c1a28'); else for (const m of MIR) { eye(X(9.9, m), 15.7 + hy); line([[X(7.9, m), 14.4 + hy], [X(9.3, m), 13.3 + hy], [X(11.3, m), 13.7 + hy]], 0.62, '#2c1a28'); line([[X(7.9, m), 14.4 + hy], [X(7.2, m), 13.7 + hy]], 0.45, '#2c1a28'); }
      for (const m of MIR) dot(X(8, m), 18.7 + hy, 1.5, 0.85, 'rgba(255,120,150,0.6)'); if (ph && fr) dot(14, 19.4 + hy, 0.65, 0.8, '#c8385c'); else line([[12.9, 19.1 + hy], [14, 19.8 + hy], [15.1, 19.1 + hy]], 0.55, '#c8385c');
      // 가르마 앞머리
      for (const m of MIR) { shape([[14, 7 + hy], [X(9, m), 7.4 + hy], [X(6, m), 11 + hy], [X(5.4, m), 17 + hy], [X(6.3, m), 20 + hy], [X(7.5, m), 16 + hy], [X(8.6, m), 12.8 + hy], [X(11.4, m), 11.6 + hy], [14, 9.4 + hy]], H, 0); line([[X(7.4, m), 10.4 + hy], [X(9, m), 8.2 + hy], [X(11.4, m), 7.2 + hy]], 0.55, hi); }
      for (let i = 0; i < 4; i++) { const a = i * 1.5708; dot(14 + Math.cos(a) * 0.55, 12 + hy + Math.sin(a) * 0.55, 0.42, null, R); } dot(14, 12 + hy, 0.25, null, G); // 꽃 연지
      // 관 · 꽃 · 떨잠
      line([[8.4, 7.6 + hy], [14, 6.2 + hy], [19.6, 7.6 + hy]], 1.25, Gd); line([[8.4, 7.5 + hy], [14, 6.1 + hy], [19.6, 7.5 + hy]], 0.75, G); for (const x of [10, 12, 16, 18]) dot(x, 6.9 + hy - (x > 11 && x < 17 ? 0.4 : 0), 0.42, null, x % 4 ? J : P); flower(14, 5.6 + hy, 1.95);
      for (const m of MIR) { flower(X(6.4, m), 9.6 + hy, 1.45, m > 0 ? '#ffb0d0' : '#ffb0d0'); line([[X(5.3, m), 11 + hy], [X(5 + w(m, 0.3), m), 13.4 + hy]], 0.4, G); dot(X(5 + w(m, 0.3), m), 13.9 + hy, 0.62, null, L); dot(X(5 + w(m, 0.3), m), 13.9 + hy, 0.42, null, J); }
    }
  } else {
    const hy = -up;
    veil([[16.6, 30 + hy], [21.6 + w(0, 0.4), 25], [22.4 + w(1, 0.4), 14], [18.4, 4.6 + w(2, 0.4)], [11, 2 + w(3, 0.4)], [4.4, 6.4], [1.8 + w(4), 14], [2.4 + w(5), 22]], 1.5);
    shape([[10, 7 + hy], [5.6, 11 + hy], [4.6, 18], [3.4 + w(1, 0.3) - Math.abs(sw), 25], [3.2 - Math.abs(sw), 30.6], [6.6, 30], [9.4, 28], [12.4, 23], [13, 12 + hy]], grad(0, 7, 0, 31, H, shadeHex(H, 0.12)));
    cloud([[5.2, 39.8, 1.5], [8.2, 39.2, 2.1], [20.6, 39.2, 2.1], [12 + sw * 0.4, 38.7, 2.5], [17 + sw * 0.4, 38.7, 2.5]]);
    const sk = [[11, 26 + hy], [9.4, 30 + hy], [7 - Math.abs(sw), 34 + hy], [3.6 - Math.abs(sw) * 1.4, 37.4 + hy], [6.4, 38.5 + hy], [9.4, 37.7 + hy], [12.2, 38.9 + hy], [15, 37.8 + hy], [17.6 + sw * 0.5, 38.8 + hy], [20 + sw * 0.5, 37.4 + hy], [18.8, 32 + hy], [17.6, 27 + hy], [16.6, 25.8 + hy]];
    shape(sk, grad(0, 26, 0, 39, '#fff3f8', '#ffc2dc', '#cdb5f6', '#9adcf4')); clipTo(sk, () => { for (const x of [-4, -1.4, 1.4, 4]) line([[14 + x * 0.5, 26 + hy], [13.4 + x * 0.9, 32 + hy], [12 + x * 1.7, 39 + hy]], 0.42, x > 0 ? 'rgba(255,255,255,0.85)' : 'rgba(150,110,190,0.4)'); for (const [x, y, r] of [[7.4, 36, 1.05], [12.4, 35.4, 1.15], [17, 36, 1.1], [14.6, 32, 0.75]]) flower(x, y + hy, r, '#ff8fbc', false); });
    shape([[10.8, 22.8 + hy], [13.4, 22 + hy], [16.4, 22.6 + hy], [17.6, 25 + hy], [17.2, 27.6 + hy], [14, 28.2 + hy], [10.8, 27.6 + hy]], grad(0, 22, 0, 28, '#fffdf7', '#ffdcea')); line([[14.8, 21.8 + hy], [16.2, 23.4 + hy], [17.3, 25.6 + hy]], 1.3, R); line([[14.8, 21.9 + hy], [16.1, 23.4 + hy], [17.1, 25.5 + hy]], 0.6, W);
    line([[10.8, 27.3 + hy], [14, 28 + hy], [17.3, 27.3 + hy]], 1.5, L); line([[10.8, 27.3 + hy], [14, 28 + hy], [17.3, 27.3 + hy]], 0.95, p); { const a = [[17, 27.8 + hy], [18.4 + w(1, 0.3), 30.6 + hy], [17.8 + w(2, 0.5), 33.4 + hy]]; line(a, 1.3, L); line(a, 0.82, p); }
    const o = walk * 1.5, sl = [[12.6, 23 + hy], [10.8, 26 + hy], [10 + o * 0.6, 30.6 + hy], [11.4 + o, 34 + hy], [14.6 + o, 34.4 + hy], [17 + o, 32 + hy], [16.2 + o * 0.4, 27.4 + hy], [15, 23.4 + hy]]; shape(sl, grad(0, 23, 0, 35, '#fffdf7', '#ffd2e6', '#cbb6f4', '#9fe0f4')); clipTo(sl, () => line([[9 + o, 32.2 + hy], [13.6 + o, 33 + hy], [17.6 + o, 30.6 + hy]], 0.5, W)); dot(16.4 + o, 31.6 + hy, 1.2, null, L); dot(16.4 + o, 31.6 + hy, 0.92, null, S);
    veil([[13 + o, 33 + hy], [8.6, 32 + w(1)], [4.8, 34 + w(2)], [1.2, 32.4 + w(3)]], 1.25, 0.85, ['#ffc2de', '#dcc8ff', '#b4e6ff']);
    loops(11.8, 0.82);
    shape([[13.4, 3.9 + hy], [8, 5 + hy], [5, 9.4 + hy], [5, 15.4 + hy], [7.4, 20.4 + hy], [13, 22 + hy], [18.4, 21.8 + hy], [21.8, 19.6 + hy], [22.8, 16 + hy], [22.2, 10 + hy], [18.8, 4.8 + hy]], H);
    const fc = [[14, 11 + hy], [13.4, 16 + hy], [14, 20.6 + hy], [17.4, 21.7 + hy], [20.8, 20.3 + hy], [22, 18 + hy], [22.9, 16.6 + hy], [22.2, 15 + hy], [22, 11.6 + hy], [18.6, 9.6 + hy]]; shape(fc, S, 0);
    eye(18.9, 15.6 + hy); line([[17.1, 13.9 + hy], [18.6, 13.1 + hy], [20.4, 13.6 + hy]], 0.62, '#2c1a28'); dot(16.9, 18.6 + hy, 1.35, 0.8, 'rgba(255,120,150,0.6)'); line([[19.6, 19.1 + hy], [20.5, 19.5 + hy], [21.3, 18.9 + hy]], 0.52, '#c8385c');
    shape([[13.6, 6.4 + hy], [9, 9 + hy], [7.4, 15 + hy], [8.4, 21 + hy], [11.6, 23 + hy], [13.6, 19 + hy], [14, 14.6 + hy], [16.8, 12 + hy], [21.9, 11.6 + hy], [21.4, 8.8 + hy], [18, 6 + hy]], H, 0); line([[9.4, 10 + hy], [11.6, 7.6 + hy], [14.8, 6.6 + hy]], 0.55, hi); line([[9.4, 14 + hy], [9.6, 18 + hy], [10.8, 21 + hy]], 0.34, shadeHex(H, 0.22));
    line([[9.4, 7.8 + hy], [15, 6.2 + hy], [20.8, 8.6 + hy]], 1.25, Gd); line([[9.4, 7.7 + hy], [15, 6.1 + hy], [20.8, 8.5 + hy]], 0.75, G); flower(14.4, 6 + hy, 1.8); flower(10.2, 10.8 + hy, 1.6, '#ffb0d0'); line([[9.8, 12.4 + hy], [9.4 + w(1, 0.3), 15 + hy]], 0.4, G); dot(9.4 + w(1, 0.3), 15.5 + hy, 0.62, null, L); dot(9.4 + w(1, 0.3), 15.5 + hy, 0.42, null, J);
  }
  for (const [x, y, r] of [[[3.4, 12.6, 0.9], [25.4, 21, 0.8]], [[25, 11.6, 0.9], [2.4, 22, 0.7]], [[4.4, 20, 0.7], [24.4, 15.6, 0.9]]][v]) star(x, y, r);
  return c;
}

/** 꽃구름 보리 한 장 (달릴 땐 구름을 타고 날아감). 얼굴 안쪽엔 검은 선 없음 */
export function seonBoriPaint(kind, v) {
  const run = kind === 'runA' || kind === 'runB', A1 = kind === 'runA', T = kind === 'sitT', q = seonPen(run ? 30 : 24, run ? 20 : 24), { c, shape, line, dot, clipTo, veil, cloud, flower, star, grad } = q;
  const F = '#e08c36', f = '#b0651f', m = '#fff1df', K = '#2c1a28', { G, L, P } = SNC, t = v * 2.0944, w = (a, k = 0.6) => Math.sin(t + a) * k, MIR = [1, -1], X = (x, k) => 12 + (x - 12) * k;
  const ey = (x, y, k = 1) => { dot(x, y, 1.15 * k, 1.35 * k, K); dot(x - 0.35 * k, y - 0.5 * k, 0.42 * k, 0.48 * k, '#ffffff'); dot(x + 0.4 * k, y + 0.5 * k, 0.2 * k, 0.2 * k, '#ffffff'); };
  if (!run) {
    veil([[4.4, 18.6], [1.5 + w(0, 0.4), 14], [1.5 + w(1, 0.4), 7], [5.4, 2.4 + w(2, 0.3)], [12, 1.1 + w(3, 0.3)], [18.6, 2.4 + w(4, 0.3)], [22.5 - w(5, 0.4), 7], [22.5 - w(0, 0.4), 14], [19.6, 18.6]], 1.2);
    shape([[19, 18], [18.6, 14.6], [20.6, 13.4 - (T ? 0.8 : 0)], [22.6, 15 - (T ? 0.8 : 0)], [21.8, 17.8]], F, 0.95); dot(20.7, 15.6 - (T ? 0.8 : 0), 1, null, m);
    shape([[7, 13], [5.4, 17], [6, 20.6], [12, 21.6], [18, 20.6], [18.6, 17], [17, 13]], grad(0, 13, 0, 21, F, '#d57f2c'), 0.95); shape([[9.6, 14.6], [8.8, 18], [10, 21], [14, 21], [15.2, 18], [14.4, 14.6]], m, 0);
    cloud([[3.6, 21.6, 1.7], [20.4, 21.6, 1.7], [7.2, 20.9, 2.1], [16.8, 20.9, 2.1], [12, 21.3, 2.4]]); for (const x of [8.6, 15.4]) { dot(x, 19.9, 1.85, 1.35, L); dot(x, 19.9, 1.5, 1.02, m); for (const o of [-0.5, 0.5]) line([[x + o, 20.1], [x + o, 20.8]], 0.26, '#a57a62'); }
    for (const k of MIR) { shape([[X(2.8, k), 7.6], [X(2.7, k), 2.2], [X(4, k), 1.3], [X(8.4, k), 4.4], [X(7, k), 7.6]], F, 0.95); shape([[X(3.9, k), 6], [X(3.9, k), 3.2], [X(4.5, k), 2.9], [X(6.6, k), 4.7]], '#f7b9a4', 0); }
    const hd = [[12, 3.9], [6, 4.5], [2.4, 7.6], [1.9, 11.2], [4.4, 14.2], [8.4, 15.4], [12, 15.6], [15.6, 15.4], [19.6, 14.2], [22.1, 11.2], [21.6, 7.6], [18, 4.5]]; shape(hd, F, 0.95); clipTo(hd, () => { for (const k of MIR) dot(X(4.6, k), 13, 3.9, 2.7, m); dot(12, 13.4, 5, 3.3, m); });
    for (const k of MIR) { dot(X(6.8, k), 6.9, 0.95, 0.62, m); ey(X(6.7, k), 9.9); dot(X(4.2, k), 12.3, 1.25, 0.72, 'rgba(255,120,150,0.55)'); }
    dot(12, 11, 1.35, 0.95, K); dot(11.6, 10.7, 0.4, 0.24, '#ffffff'); line([[10.4, 12.5], [11.2, 13.1], [12, 12.4], [12.8, 13.1], [13.6, 12.5]], 0.42, K); if (T) { shape([[11, 13], [13, 13], [13.1, 15], [12, 16], [10.9, 15]], '#ff8b9a', 0.6, '#c8506a'); line([[12, 13.4], [12, 14.8]], 0.25, '#d8607a'); }
    line([[7.6, 4.9], [12, 3.7], [16.4, 4.9]], 0.95, SNC.g); line([[7.6, 4.8], [12, 3.6], [16.4, 4.8]], 0.55, G); flower(12, 3.6, 1.75); flower(8, 4.7, 1.15, '#ffb0d0'); flower(16, 4.7, 1.15, '#ffb0d0');
    for (const k of MIR) veil([[X(4.6, k), 17.6], [X(2.6 + w(k, 0.4), k), 19.4], [X(1.4 + w(k + 1, 0.5), k), 22.8]], 0.9, 0.85, ['#ffc2de', '#dcc8ff', '#b4e6ff']); dot(12, 16.9, 0.95, null, L); dot(12, 16.9, 0.66, null, G); dot(11.8, 16.7, 0.2, null, '#ffffff');
  } else {
    const d = A1 ? 0 : 0.7;
    veil([[17, 11 + d], [14, 4.6 + w(0, 0.4)], [9, 2 + w(1, 0.5)], [4, 3.6 + w(2, 0.6)], [0.9, 1.6 + w(3, 0.6)]], 1.3); 
    shape([[6, 10 + d], [3, 9 + d], [1.6, 6.4 + d], [3.4, 4.6 + d], [5.8, 5.6 + d], [6.8, 8.4 + d]], F, 0.95); dot(3.6, 6.7 + d, 1.05, null, m);
    for (const [x, y] of A1 ? [[7, 14.6], [21.6, 14]] : [[8.4, 15.2], [20.4, 15]]) { shape([[x - 1.3, y - 2.6], [x - 1.5, y + 0.6], [x + 1.6, y + 0.8], [x + 1.4, y - 2.6]], f, 0.95); }
    const bd = [[5, 10 + d], [6, 7.4 + d], [12, 6.6 + d], [19, 7.4 + d], [21, 11 + d], [18.6, 14.8 + d], [12, 15.4 + d], [6.4, 14.4 + d]]; shape(bd, F, 0.95); clipTo(bd, () => dot(13, 16 + d, 8, 2.8, m));
    cloud([[2.6, 17.9, 1.2], [5.6, 17.4, 1.7], [23.6, 17.5, 1.5], [9.4, 16.9, 2.1], [19.6, 16.9, 2.1], [14.4, 17.1, 2.4]]); for (const [x, y] of A1 ? [[22.4, 14.6], [18.6, 15.4]] : [[21.6, 15.4], [17.6, 15]]) { dot(x, y, 1.75, 1.2, L); dot(x, y, 1.4, 0.88, m); }
    shape([[18.4, 5.6 + d], [18.2, 1.2 + d], [19.4, 0.8 + d], [22.8, 3.6 + d]], f, 0.95); shape([[22.8, 3.8 + d], [26, 0.8 + d], [27.2, 1.4 + d], [27, 5.6 + d]], F, 0.95); shape([[24.2, 3.9 + d], [26, 2.2 + d], [26.2, 4.8 + d]], '#f7b9a4', 0);
    const hd = [[22.4, 3.2 + d], [18.2, 4.8 + d], [16.6, 8.6 + d], [18.4, 12.2 + d], [22.6, 13.4 + d], [26.4, 12.6 + d], [29, 11 + d], [29.2, 9 + d], [27.6, 7.6 + d], [26.6, 4.8 + d]]; shape(hd, F, 0.95); clipTo(hd, () => { dot(26.8, 11 + d, 3.6, 2.3, m); dot(21, 12.6 + d, 3.4, 1.9, m); });
    ey(23.4, 7.7 + d, 0.95); dot(28.4, 9 + d, 0.95, 0.75, K); line([[25, 11.3 + d], [26.4, 11.8 + d], [27.9, 11 + d]], 0.42, K); dot(21.2, 10.3 + d, 1.05, 0.62, 'rgba(255,120,150,0.55)'); dot(22.8, 5 + d, 0.8, 0.5, m);
    line([[18.6, 5.6 + d], [22, 3.5 + d], [25.6, 4.2 + d]], 0.95, SNC.g); line([[18.6, 5.5 + d], [22, 3.4 + d], [25.6, 4.1 + d]], 0.55, G); flower(21.4, 3.7 + d, 1.6);
    line([[17.4, 9.4 + d], [18.4, 12.2 + d], [21, 13.9 + d]], 1.5, L); line([[17.4, 9.4 + d], [18.4, 12.2 + d], [21, 13.9 + d]], 0.95, P); dot(20.2, 14 + d, 0.85, null, L); dot(20.2, 14 + d, 0.58, null, G);
    veil([[17.2, 10.4 + d], [13, 9 + w(1, 0.5) + d], [9, 10.6 + w(2, 0.5) + d], [5, 9.4 + w(3, 0.6) + d]], 1.05, 0.85, ['#ffc2de', '#dcc8ff', '#b4e6ff']);
  }
  const st = run ? [[[6, 1.4, 0.7]], [[12.6, 3.4, 0.7]], [[2.4, 12.6, 0.7]]] : [[[2.4, 4.4, 0.7]], [[21.8, 5, 0.7]], [[1.6, 17.6, 0.7]]]; for (const [x, y, r] of st[v]) star(x, y, r);
  return c;
}
