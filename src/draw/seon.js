// ===================== 날개옷 선녀 희수 · 꽃구름 보리 (1/2, 꾸미기 h_seon · b_seon) =====================
// 사용자 「코디 재밌는 거 하나 이쁜 거 하나」 → 예쁜 것. 비치는 날개옷이 머리 뒤로 둥글게 감기고 발밑엔 꽃구름. 치마는 분홍 → 보라 → 하늘로 물듦.
// 처음엔 잘게 그렸다가(카툰·뜨개 인형 방식) 사용자 「기존이랑 그림체가 아예 다른데 일부러야?」 → 같은 날 다른 예쁜 옷(요정·백조·장미)과 같은 도트로 다시 그림.
// 희수 28×42 · 보리 앉음 24×24 · 달리기 30×20. v = 날개옷이 나부끼는 세 장 (draw/sprite.js waveSpr 가 번갈아 보여 줌).
import { cosPen } from './costume.js';
import { BF, cwMir } from './coswear.js';
import { c2Ear, c2Front, c2Pen, c2Side, c2Sit } from './coswear2.js';
import { shadeHex } from '../core/util.js';

const SNC = { K: '#2b1b24', X: '#ffffff', W: '#fff3fa', P: '#ffc9e0', p: '#ff8fba', d: '#ee9cc2', R: '#e0406f', r: '#a82a52', V: '#e4d0ff', v: '#bb9cec', A: '#bdeaff', a: '#86c8ee', G: '#ffd15c', g: '#d08d24', J: '#5fc8a8', o: '#8b74c6', c: '#ffe3ef', e: '#f7b9d4', q: '#b07fb4' };
/** 검정 대신 연한 색으로 테두리를 두른 모양 (비치는 천 · 구름) */
function snSoft(q, rows, rim) {
  const on = new Set(); for (const [y, a, b] of rows) for (let x = a; x <= b; x++) on.add(x + ',' + y);
  for (const k of on) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has((x + dx) + ',' + (y + dy))) q.p(x + dx, y + dy, rim); }
  for (const [y, a, b, k] of rows) q.r(a, y, b - a + 1, 1, k);
}
/** 나부낌: 줄 y 가 옆으로 밀리는 칸 (0~1) */
const snWave = (y, v) => Math.sin(y * 0.62 - v * 2.09) > 0 ? 1 : 0;
/** 머리 뒤로 둥글게 감긴 날개옷 (왼쪽 분홍 · 오른쪽 하늘). sv = 옆모습: 앞자락이 손까지 이어짐 */
function snArc(q, v, sv) {
  const { X, P, V, A, o } = SNC, L = /** @type {any[]} */ ([[1, 8, 13], [2, 6, 9], [3, 4, 7], [4, 3, 5], [5, 2, 4], [6, 2, 3], [7, 1, 3]]); for (let y = 8; y <= 21; y++) L.push([y, 1, 2]); L.push([22, 1, 3], [23, 2, 3], [24, 2, 4], [25, 3, 5], [26, 4, 6]);
  const at = (m, y) => y > 7 && y < 23 ? snWave(y, v + (m ? 1 : 0)) : 0, col = (m, y) => y < 5 || y > 19 || (y === 6 || y === 18) ? V : m ? A : P;
  const side = m => L.map(([y, a, b]) => { const k = at(m, y); return m ? [y, 27 - b - k, 27 - a - k, col(m, y)] : [y, a + k, b + k, col(m, y)]; });
  const a = side(0), b = side(1); if (sv) b.splice(b.length - 2, 2, [25, 21, 24, V], [26, 20, 23, V], [27, 19, 22, P], [28, 18, 21, P], [29, 17, 20, P], [30, 17, 19, P]); snSoft(q, [...a, ...b], o); for (const [y, x0] of a) if (y % 3 === 1) q.p(x0, y, X); for (const [y, , x1] of b) if (y % 3 === 2) q.p(x1, y, X);
}
/** 손끝에서 흘러내리는 날개옷 자락 (왼쪽 기준, m = 오른쪽) */
function snTail(q, v, m) {
  const { X, P, V, A, o } = SNC, R = /** @type {any[]} */ ([[30, 2, 4], [31, 2, 4], [32, 1, 4], [33, 1, 3], [34, 1, 3], [35, 1, 3], [36, 1, 2], [37, 1, 2], [38, 2, 2]]).map(([y, a, b]) => { const k = y > 32 ? snWave(y + 1, v + (m ? 2 : 0)) : 0; return [y, a + k, b + k, y < 32 ? V : y < 35 ? (m ? A : P) : m ? P : A]; });
  const T = m ? cwMir(R) : R; snSoft(q, T, o); for (const [y, a, b] of T) if (y % 3 === 0) q.p(m ? b : a, y, X);
}
/** 꽃구름: 동그라미 [x, y, r] 를 붙인 모양. 아래는 분홍 그늘, 바닥 줄 by 에서 평평하게 */
function snCloud(q, by, bs) {
  const { X, c, e, q: rim } = SNC, on = new Set(), rows = []; for (const [cx, cy, r] of bs) for (let y = Math.ceil(cy - r); y <= Math.min(by, cy + r); y++) for (let x = Math.ceil(cx - r); x <= cx + r; x++) if (Math.hypot(x - cx, y - cy) <= r + 0.15) on.add(x + ',' + y);
  const has = (x, y) => on.has(x + ',' + y); for (const k of on) { const [x, y] = k.split(',').map(Number); rows.push([y, x, x, !has(x, y + 1) ? e : !has(x, y + 2) ? c : X]); } snSoft(q, rows, rim);
  for (const [cx, cy, r] of bs.slice(1)) for (let y = Math.ceil(cy - r); y <= cy + 0.4; y++) for (let x = Math.ceil(cx - r); x < cx - 0.6; x++) { const h = Math.hypot(x - cx, y - cy); if (h <= r + 0.15 && h > r - 0.85 && has(x - 1, y)) q.p(x, y, e); } // 몽실몽실 겹친 자리
}
/** 큰 꽃 (5×4) · 작은 꽃 (3×3) */
const snFlower = (q, x, y) => { const { p: P, P: L, G, X } = SNC; q.blob([[y, x + 1, x + 3, P], [y + 1, x, x + 4, P], [y + 2, x, x + 4, P], [y + 3, x + 1, x + 1, P], [y + 3, x + 3, x + 3, P]]); q.p(x + 2, y, L); q.p(x, y + 1, L); q.p(x + 4, y + 1, L); q.r(x + 2, y + 1, 1, 2, G); q.p(x + 1, y + 1, X); };
const snBud = (q, x, y, bare) => { const { p: P, P: L, G } = SNC, F = [[y, x + 1, x + 1, L], [y + 1, x, x + 2, P], [y + 2, x + 1, x + 1, P]]; if (bare) for (const [yy, a, b, k] of F) q.r(a, yy, b - a + 1, 1, k); else q.blob(F); q.p(x + 1, y + 1, G); };

/** @param {any} L 생김새(머리색) @param {string} dir @param {number} fr @param {number} v 나부낌 0~2 */
export function seonPaint(L, dir, fr, v) {
  const q = cosPen(28, 42), { c, r, p, orn, blob } = q, side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0, u = v + fr;
  const { K, X, W, P, p: Pd, d, R, r: Rd, V, v: Vd, A, a, G, g, J, c: c1 } = SNC, { Hh, Hd, S: SK, s: sk } = L, hl = shadeHex(Hh, 0.22);
  /** 고리 머리 한 쪽 */
  const loop = (x, y) => { r(x + 1, y, 4, 5, K); r(x, y + 1, 6, 4, K); r(x + 2, y + 1, 2, 1, Hh); r(x + 1, y + 2, 1, 2, Hh); r(x + 4, y + 2, 1, 2, Hh); r(x + 2, y + 2, 2, 2, V); p(x + 2, y + 1, hl); p(x + 1, y + 2, hl); };
  snArc(q, u, side);
  if (side) { loop(5, 0); loop(11, 0); } else { loop(7, 0); loop(15, 0); }
  // ---- 길게 늘어뜨린 머리 ----
  if (side) { blob(Array.from({ length: 19 }, (_, i) => [13 + i, 4 + (i > 15 ? i - 15 : 0) - (walk && i > 9 ? 1 : 0), 11 - (i > 13 ? i - 13 : 0), Hh])); for (const x of [6, 9]) for (let y = 16; y < 28; y++) p(x, y, Hd); }
  else if (!back) blob(Array.from({ length: 18 }, (_, i) => [12 + i, 5 + (i > 15 ? 1 : 0), 22 - (i > 15 ? 1 : 0), Hh]));
  // ---- 치마: 분홍 → 보라 → 하늘 ----
  const sx = side ? 14 : 13.5, wd = side ? [4, 5, 6, 6, 7, 7, 8, 8, 9] : [5, 6, 7, 8, 8, 9, 9, 10, 10], C = [P, P, P, V, V, V, A, A, X], D = [d, d, d, Vd, Vd, Vd, a, a, P], sw = i => side && i > 5 ? walk : 0, sk0 = wd.map((n, i) => [29 + i, Math.ceil(sx - n) + sw(i), Math.floor(sx + n) + sw(i), C[i]]);
  blob(sk0); for (const f of side ? [-0.5, 0.35] : [-0.62, -0.2, 0.25, 0.66]) wd.forEach((n, i) => { if (i < 8 && i > 0) p(Math.round(sx + n * f) + sw(i), 29 + i, D[i]); }); // 주름
  for (const [x, y] of side ? [[9, 33], [16, 32]] : [[9, 32], [17, 33], [12, 34]]) snBud(q, x + (side ? 0 : walk), y, true);
  // ---- 꽃구름 (발은 구름 속) ----
  { const b = fr === 1 ? 0.5 : 0, t = fr === 2 ? 0.5 : 0; snCloud(q, 40, side ? [[5 - walk, 39.5, 1.2], [8.6, 38.8 - b, 2], [22.6 - walk, 39.5, 1.2], [19, 38.8 - t, 2], [13.8, 38.5, 2.4]] : [[3.7, 39.5, 1.2], [7.4, 38.8 - b, 2], [23.3, 39.5, 1.2], [19.6, 38.8 - t, 2], [13.5, 38.5, 2.5]]); }
  // ---- 저고리: 겹친 깃 + 붉은 허리끈 ----
  blob(side ? [[23, 12, 15, W], [24, 11, 16, W], [25, 11, 17, W], [26, 11, 17, W], [27, 11, 16, W], [28, 11, 16, R]] : [[23, 9, 18, W], [24, 9, 18, W], [25, 9, 18, W], [26, 10, 17, W], [27, 10, 17, W], [28, 10, 17, R]]);
  if (side) { p(15, 23, SK); p(16, 24, R); p(17, 25, R); p(16, 28, G); r(16, 29, 1, 3, R); p(17, 32, R); }
  else if (!back) { r(12, 23, 4, 1, SK); r(13, 24, 2, 1, sk); for (const [x, y] of [[11, 23], [12, 24], [13, 25], [14, 26], [15, 27], [16, 23], [15, 24], [14, 25]]) p(x, y, R); blob([[28, 12, 15, R]]); r(13, 28, 2, 1, G); for (const [x, y] of [[13, 29], [13, 30], [12, 31], [12, 32], [14, 29], [15, 30], [15, 31], [15, 32], [15, 33]]) p(x, y, y % 2 ? R : Rd); }
  // ---- 넓은 소매 · 손에 걸친 날개옷 자락 ----
  if (ph) { const s1 = [[23, 6, 8, W], [24, 5, 8, W], [25, 4, 8, W], [26, 4, 9, W], [27, 4, 9, c1], [28, 5, 10, c1], [29, 5, 9, P], [30, 6, 8, Pd]]; snTail(q, u, 0); snTail(q, u, 1); blob(s1); blob(cwMir(s1)); orn(11, 25, 6, 5, 0, '#6d63b4'); r(12, 26, 4, 3, fr ? '#bfe4ff' : '#9fe8ff'); r(10, 28, 1, 1, SK); r(17, 28, 1, 1, SK); }
  else if (side) {
    const T = (/** @type {any[]} */ ([[27, 8, 10], [28, 6, 9], [29, 4, 7], [30, 3, 6], [31, 2, 4], [32, 1, 4], [33, 1, 3], [34, 1, 2], [35, 1, 2]])).map(([y, x0, x1]) => { const k = y > 29 ? snWave(y, u) : 0; return [y, x0 + k, x1 + k, y < 30 ? V : y < 33 ? P : A]; }); snSoft(q, T, SNC.o); for (const [y, x0] of T) if (y % 3 === 0) p(x0, y, X); // 뒤로 날리는 자락
    const S1 = (/** @type {any[]} */ ([[24, 12, 15, W], [25, 12, 15, W], [26, 12, 16, W], [27, 11, 16, W], [28, 11, 16, c1], [29, 11, 17, c1], [30, 11, 17, P], [31, 12, 17, Pd]])).map(([y, x0, x1, k]) => { const o = Math.round(walk * (y - 24) / 3); return [y, x0 + o, x1 + o, k]; }); blob(S1); const o = Math.round(walk * 7 / 3); r(15 + o, 32, 2, 1, SK); p(14 + o, 32, K); p(17 + o, 32, K); r(15 + o, 33, 2, 1, K);
  } else { const A1 = [[23, 6, 8, W], [24, 5, 8, W], [25, 5, 8, W], [26, 4, 8, W], [27, 4, 8, W], [28, 4, 8, c1], [29, 3, 7, c1], [30, 3, 7, P], [31, 3, 7, Pd]]; r(4, 32, 3, 2, K); r(21, 32, 3, 2, K); blob(A1); blob(cwMir(A1)); r(5, 32, 2, 1, SK); r(21, 32, 2, 1, SK); snTail(q, u, 0); snTail(q, u, 1); }
  // ---- 머리 · 꽃 비녀 ----
  if (side) { c2Side(q, L, '#8a5cc8', false); r(6, 7, 3, 1, G); p(5, 8, g); r(16, 7, 3, 1, G); p(19, 8, g); snFlower(q, 10, 5); snBud(q, 7, 9); p(8, 13, G); p(8, 14, J); p(20, 12, R); }
  else if (back) {
    orn(5, 4, 18, 18, 6, Hh); blob(Array.from({ length: 18 }, (_, i) => [13 + i, 5 + (i > 9 ? Math.floor((i - 7) / 3) : 0), 22 - (i > 9 ? Math.floor((i - 7) / 3) : 0), Hh])); r(6, 12, 16, 8, Hh); r(9, 6, 6, 1, hl); r(8, 7, 2, 1, hl); for (const x of [9, 13, 17]) for (let y = 13; y < 29; y++) p(x + (y % 8 > 5 ? 1 : 0), y, Hd);
    r(6, 6, 4, 1, G); r(18, 6, 4, 1, G); p(5, 7, G); p(22, 7, G); p(4, 7, g); p(23, 7, g); snFlower(q, 11, 4); blob([[22, 9, 11, Pd], [23, 9, 12, Pd], [24, 9, 11, Pd], [22, 16, 18, Pd], [23, 15, 18, Pd], [24, 16, 18, Pd], [23, 13, 14, R], [25, 12, 12, Pd], [26, 11, 12, Pd], [27, 11, 11, Pd], [25, 15, 15, Pd], [26, 15, 16, Pd], [27, 16, 16, Pd]]); p(10, 23, P); p(17, 23, P); // 비녀 · 머리 끝 리본
  } else {
    c2Front(q, L, ph, fr, 24, '#8a5cc8'); r(5, 23, 2, 1, Hh); r(21, 23, 2, 1, Hh);
    r(6, 6, 4, 1, G); r(18, 6, 4, 1, G); p(5, 7, G); p(22, 7, G); p(4, 7, g); p(23, 7, g); snFlower(q, 11, 4); snBud(q, 5, 8); snBud(q, 20, 8); for (const x of [5, 22]) { p(x, 12, G); p(x, 13, G); p(x, 14, J); } // 비녀 · 꽃 · 떨잠
    p(13, 12, R); p(14, 12, R); p(13, 13, Pd); p(14, 13, Pd); // 이마 꽃 무늬
  }
  // 반짝이
  for (const [x, y] of v === 1 ? [[26, 29]] : v === 2 ? [[1, 28]] : [[26, 24]]) if (!side) p(x, y, X);
  return c;
}

/** 꽃구름 탄 보리: 꽃 머리띠 + 날개옷 목도리. 앉아도 달려도 구름 위 (얼굴·귀는 보리 그대로) */
export function seonBoriPaint(kind, v) {
  const q = c2Pen(kind), { c, r, p, rf, orn, blob, run, A: RA, T } = q, { K, X, P, V, A, G, g, R, o } = SNC, F = BF.F, m = BF.m, u = v + (T || RA ? 1 : 0);
  if (!run) {
    snSoft(q, [[1, 7, 16, V], [2, 6, 17, V], [3, 6, 17, V]], o); p(8, 1, X); p(14, 1, X); // 머리 뒤 날개옷
    for (const M of [0, 1]) { const W = (/** @type {any[]} */ ([[12, 0, 2], [13, 0, 2], [14, 0, 3], [15, 0, 3], [16, 0, 3], [17, 0, 3], [18, 0, 2], [19, 0, 2]])).map(([y, a, b]) => { const k = snWave(y, u + M); return M ? [y, 23 - b - k, 23 - a - k, y < 15 ? V : y < 18 ? A : P] : [y, a + k, b + k, y < 15 ? V : y < 18 ? P : A]; }); snSoft(q, W, o); for (const [y, a, b] of W) if (y % 3 === 0) p(M ? b : a, y, X); }
    orn(18, T ? 12 : 13, 4, 4, 2, F); r(19, T ? 13 : 14, 2, 2, m); orn(5, 13, 14, 8, 3, m); r(5, 13, 3, 7, F); r(16, 13, 3, 7, F);
    snCloud(q, 22, [[2.7, 21.4, 1.2], [6.2, 20.8 - (T ? 0.5 : 0), 1.9], [20.3, 21.4, 1.2], [16.8, 20.8, 1.9], [11.5, 20.5, 2.4]]); for (const x of [7, 13]) { orn(x, 18, 4, 2, 1, F); r(x, 19, 4, 1, m); } // 구름에 올린 앞발
    c2Ear(q, 2, 0, false); c2Ear(q, 16, 0, true); orn(1, 4, 22, 11, 5, F); c2Sit(q, T); r(3, 11, 4, 3, m); r(17, 11, 4, 3, m); r(7, 12, 10, 2, m); c2Sit(q, T); p(4, 12, '#ffb3c6'); p(19, 12, '#ffb3c6');
    r(5, 5, 14, 1, G); p(4, 6, g); p(19, 6, g); snFlower(q, 9, 2); snBud(q, 5, 4); snBud(q, 15, 4); if (!T) { r(8, 16, 8, 1, R); r(11, 17, 2, 2, G); p(11, 17, '#fff6c8'); p(12, 18, g); }
  } else {
    const W = (/** @type {any[]} */ (RA ? [[0, 2, 6], [1, 1, 9], [2, 1, 12], [3, 4, 14], [4, 9, 16], [5, 12, 17]] : [[1, 1, 4], [2, 1, 8], [3, 2, 12], [4, 6, 15], [5, 11, 17]])).map(([y, a, b], i) => { const k = snWave(y * 3, u); return [y, a + k, b + k, i < 2 ? A : i < 4 ? V : P]; }); snSoft(q, W, o); for (const [y, a] of W) p(a + 2, y, X); // 뒤로 날리는 날개옷
    orn(1, 5, 5, 5, 2, F); r(2, 6, 3, 2, m); orn(4, 8, 20, 7, 3, F); r(6, 13, 16, 2, m); blob([[8, 13, 16, V], [9, 12, 15, V], [10, 10, 14, P], [11, 8, 13, P], [12, 6, 10, A]]); p(14, 8, X); p(11, 11, X);
    snCloud(q, 18, RA ? [[3, 17.4, 1.2], [6.6, 16.8, 1.9], [21.6, 17.4, 1.2], [17.8, 16.8, 1.9], [12.2, 16.5, 2.3]] : [[4, 17.4, 1.2], [7.4, 16.9, 1.8], [22.4, 17.4, 1.2], [18.6, 16.8, 1.9], [13, 16.4, 2.4]]); orn(RA ? 21 : 20, 14, 5, 2, 1, F); r(RA ? 23 : 22, 14, 3, 2, m);
    c2Ear(q, 18, 0, false); c2Ear(q, 23, 0, true); orn(17, 3, 12, 10, 4, F); orn(24, 8, 5, 4, 1, m); rf(17, 3, 12, 10, 4, F); rf(24, 8, 5, 4, 1, m); r(19, 10, 4, 2, m); r(22, 6, 2, 3, BF.E); p(22, 6, X); r(27, 8, 2, 2, K); p(21, 10, '#ffb3c6'); r(18, 4, 9, 1, G); snFlower(q, 19, 1); snBud(q, 25, 3);
  }
  return c;
}
