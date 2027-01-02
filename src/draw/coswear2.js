// ===================== 꾸미기 옷 세 벌 더 (12/25, 표는 core/costume.js) =====================
// 사용자 「코디 카툰 로봇처럼 느낌있는거 2개 이쁜거 2개 멋있는거 1개 총 5개」
//   느낌 = 네온사인(draw/neon.js) · 뜨개 인형(draw/doll.js) / 예쁜 것 = 백조 발레리나 · 장미 아가씨 / 멋있는 것 = 흑룡 기사. 옷마다 보리 짝.
// 희수 28×42 · 보리 앉음 24×24 · 달리기 30×20, 자세는 다른 옷과 같음. 붓은 draw/costume.js cosPen.
import { cosPen } from './costume.js';
import { BF, BLEG, cwFace, cwMir } from './coswear.js';
import { shadeHex } from '../core/util.js';

const C2K = '#2b1b24', C2W = '#ffffff';

// ---------- 백조 발레리나 ----------
const SWN = { W: '#ffffff', w: '#dbe4f6', s: '#aebddd', P: '#ffd0e0', p: '#f08fb2', G: '#ffd84a', g: '#d99a20', T: '#ffe9ef', t: '#f3c4d3', J: '#8fe4ff', B: '#ffa53a', b: '#d9701a' };
/** 앞머리를 가르마로 넘긴 앞 얼굴. low = 옆머리가 내려오는 줄 */
export function c2Front(q, L, ph, fr, low, ey) {
  const { r, p, orn } = q, { Hh, Hd, S: SK } = L, hl = shadeHex(Hh, 0.22);
  orn(5, 4, 18, 18, 6, Hh); orn(7, 11, 14, 11, 3, SK); r(7, 11, 14, 3, SK); r(7, 10, 14, 2, Hh); r(7, 12, 5, 1, Hh); r(7, 13, 3, 1, Hh); r(16, 12, 5, 1, Hh); r(18, 13, 3, 1, Hh); r(5, 11, 2, low - 11, Hh); r(21, 11, 2, low - 11, Hh); p(7, 14, Hh); p(20, 14, Hh);
  r(9, 6, 6, 1, hl); r(8, 7, 2, 1, hl); r(5, 13, 1, low - 14, Hd); r(22, 13, 1, low - 14, Hd);
  cwFace(q, Object.assign({}, L, { EY: L.EY || ey }), 11, ph, fr); if (!ph) { r(8, 13, 4, 1, C2K); r(16, 13, 4, 1, C2K); }
}
/** 옆 얼굴 (오른쪽을 봄). up = 올린 머리(목덜미가 보임) */
export function c2Side(q, L, ey, up) {
  const { r, p, orn } = q, { Hh, Hd, S: SK, s: sk } = L, hl = shadeHex(Hh, 0.22);
  orn(5, 4, 18, 18, 6, Hh); orn(13, 11, 9, 11, 3, SK); r(13, 11, 9, 3, SK); r(22, 16, 1, 2, SK); r(13, 10, 9, 2, Hh); r(18, 12, 3, 1, Hh); r(20, 13, 2, 1, Hh); r(5, 10, 9, 12, Hh); r(13, 12, 2, up ? 3 : 8, Hh); p(15, 12, Hh); r(8, 6, 6, 1, hl); r(7, 7, 2, 1, hl); r(6, 12, 1, 7, Hd);
  if (up) { r(9, 18, 5, 4, SK); r(8, 20, 1, 2, SK); r(9, 18, 3, 1, Hh); r(12, 15, 2, 3, SK); p(12, 16, sk); r(9, 21, 5, 1, sk); } else r(10, 14, 1, 8, Hd);
  r(17, 14, 3, 5, '#1b1418'); r(17, 17, 3, 2, L.EY || ey); p(17, 14, C2W); p(17, 15, C2W); r(16, 13, 4, 1, C2K); p(17, 20, '#ff9fb8'); p(21, 20, '#d0406a');
}
/** 다리 한 쪽 (dx = 발이 앞뒤로 간 만큼). 발끝 줄 y1 */
function c2Leg(q, x, y0, y1, dx, a, b) { const rows = []; for (let y = y0; y <= y1; y++) { const k = Math.round(dx * (y - y0) / Math.max(1, y1 - y0)); rows.push([y, x + k, x + 2 + k, a]); } q.blob(rows); for (const [y, x0] of rows) q.p(x0 + 2, y, b); }
export function swanPaint(L, dir, fr) {
  const q = cosPen(28, 42), { c, r, p, orn, blob } = q, side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { W, w, s, P, p: Pd, G, g, T, t, J } = SWN, { Hh, Hd, S: SK, s: sk } = L;
  /** 깃털 장식 (머리 옆) */
  const plume = (m, dy) => { const F = [[6 + dy, 1, 2, W], [7 + dy, 0, 3, W], [8 + dy, 0, 4, W], [9 + dy, 1, 5, W], [10 + dy, 0, 5, w], [11 + dy, 0, 6, W], [12 + dy, 1, 6, W], [13 + dy, 1, 6, w], [14 + dy, 2, 6, W], [15 + dy, 3, 5, W]]; blob(m ? cwMir(F) : F); for (const [x, y] of [[2, 8], [3, 9], [2, 11], [4, 12], [4, 14], [5, 13]]) p(m ? 27 - x : x, y + dy, s); };
  const bun = (x, y, n) => { orn(x, y, n, 6, 3, Hh); r(x + 2, y + 1, n - 5, 1, shadeHex(Hh, 0.22)); r(x + 1, y + 3, n - 3, 1, Hd); };
  // ---- 올린 머리 뭉치 (머리 뒤) ----
  if (side) bun(2, 3, 8); else if (!back) { orn(10, 0, 8, 6, 3, Hh); r(12, 1, 3, 1, shadeHex(Hh, 0.22)); p(11, 2, shadeHex(Hh, 0.22)); }
  // ---- 다리 · 토슈즈 (리본을 엇갈려 묶음) ----
  const toe = (x, y) => { blob([[y, x, x + 2, P], [y + 1, x, x + 2, P], [y + 2, x, x + 1, Pd]]); p(x, y, W); };
  const wrap = (x, y) => { p(x, y - 1, Pd); p(x + 1, y - 2, Pd); p(x + 2, y - 3, Pd); p(x + 2, y - 1, Pd); p(x, y - 3, Pd); };
  if (side) { if (!walk) { c2Leg(q, 11, 33, 37, 0, T, t); c2Leg(q, 13, 33, 37, 0, T, t); wrap(13, 38); toe(11, 38); toe(13, 38); } else { c2Leg(q, 13, 33, 37, -4 * walk, T, t); toe(13 - 4 * walk, 38); c2Leg(q, 13, 33, 36, 4 * walk, T, t); toe(13 + 4 * walk, 37); } }
  else { const lu = fr === 1 && !ph ? 3 : 0, ru = fr === 2 ? 3 : 0; c2Leg(q, 10, 33, 37 - lu, 0, T, t); c2Leg(q, 15, 33, 37 - ru, 0, T, t); wrap(10, 38 - lu); wrap(15, 38 - ru); toe(10, 38 - lu); toe(15, 38 - ru); }
  // ---- 튀튀: 옆으로 활짝 편 깃털 치마 ----
  const cx = side ? 13 : 13.5, U = (y, n, k) => [y, Math.ceil(cx - n), Math.floor(cx + n), k];
  blob([U(28, 5, W), U(29, 9, W), U(30, 12, W), U(31, 13, w), U(32, 11, P), U(33, 8, T)]);
  for (let i = -12; i <= 12; i += 3) { const x = Math.round(cx + i); p(x, 31, W); p(x + 1, 31, W); p(x, 30, i % 2 ? w : W); if (Math.abs(i) < 10) p(x + 1, 32, Pd); } for (let i = -7; i <= 7; i += 2) p(Math.round(cx + i), 33, t);
  for (const i of [-8, -3, 3, 8]) p(Math.round(cx + i), 29, i % 2 ? G : J); // 치마의 구슬
  // ---- 몸통 ----
  blob(side ? [[23, 12, 15, SK], [24, 11, 16, W], [25, 11, 17, W], [26, 11, 17, W], [27, 11, 16, w]] : [[23, 9, 18, SK], [24, 9, 18, W], [25, 9, 18, W], [26, 10, 17, W], [27, 10, 17, w]]);
  if (side) { p(16, 25, G); r(12, 28, 5, 1, G); } else if (back) { r(11, 23, 6, 2, SK); r(12, 25, 4, 1, SK); for (const y of [25, 27]) { p(12, y, Pd); p(15, y, Pd); } p(13, 26, Pd); p(14, 26, Pd); } else { r(11, 23, 6, 1, SK); r(12, 24, 1, 1, SK); r(15, 24, 1, 1, SK); r(13, 24, 2, 2, SK); r(13, 26, 2, 1, J); p(13, 26, W); for (const x of [10, 12, 15, 17]) p(x, 28, G); }
  if (back) { blob([[28, 9, 12, W], [28, 15, 18, W], [29, 7, 12, W], [29, 15, 20, W], [30, 8, 12, w], [30, 15, 19, w], [29, 13, 14, Pd], [31, 11, 12, W], [31, 15, 16, W], [32, 10, 11, w], [32, 16, 17, w], [33, 10, 10, W], [33, 17, 17, W]]); } // 허리 뒤 깃털 리본
  // ---- 팔: 깃털 소매 → 맨팔 (둥글게 내려 모은 손) ----
  if (ph) { const up = [[23, 6, 8, W], [24, 5, 8, W], [25, 5, 8, w], [26, 5, 8, SK], [27, 6, 9, SK], [28, 7, 11, SK], [29, 9, 11, sk]]; blob(up); blob(cwMir(up)); orn(11, 25, 6, 5, 0, '#8fa3cf'); r(12, 26, 4, 3, fr ? '#bfe4ff' : '#9fe8ff'); r(10, 28, 1, 1, SK); r(17, 28, 1, 1, SK); }
  else if (side) { const rows = []; for (let i = 0; i < 8; i++) { const k = Math.round(walk * i / 2.4); rows.push([24 + i, 12 + k + (i > 4 ? 1 : 0), 14 + k + (i > 4 ? 1 : 0), i < 2 ? W : i === 2 ? w : SK]); } blob(rows); p(12, 25, s); }
  else { const A1 = [[23, 6, 8, W], [24, 5, 8, W], [25, 4, 7, w], [26, 4, 6, SK], [27, 3, 5, SK], [28, 3, 5, SK], [29, 4, 6, SK], [30, 5, 7, SK], [31, 6, 7, SK]]; blob(A1); blob(cwMir(A1)); p(6, 24, s); p(21, 24, s); }
  // ---- 머리 · 왕관 ----
  if (side) { c2Side(q, L, '#5a86c8', true); plume(false, 0); r(11, 5, 8, 1, g); for (const x of [11, 13, 15, 17]) p(x, 4, G); r(14, 2, 2, 2, G); p(14, 3, J); p(4, 7, W); p(6, 8, W); p(8, 8, W); }
  else if (back) {
    orn(5, 5, 18, 16, 6, Hh); r(10, 19, 8, 3, SK); r(9, 18, 10, 1, Hh); r(8, 7, 3, 1, shadeHex(Hh, 0.22)); for (const [x, y] of [[7, 12], [8, 14], [9, 16], [20, 12], [19, 14], [18, 16]]) { p(x, y, Hd); p(x, y + 1, Hd); }
    orn(9, 6, 10, 9, 4, Hh); r(11, 7, 5, 1, shadeHex(Hh, 0.22)); r(12, 10, 4, 1, Hd); r(11, 11, 1, 2, Hd); r(16, 9, 1, 3, Hd); r(12, 13, 4, 1, Hd); for (const x of [8, 10, 12, 15, 17, 19]) p(x, x < 10 || x > 17 ? 13 : 15, W); plume(false, -1); plume(true, -1);
  } else {
    c2Front(q, L, ph, fr, 18, '#5a86c8'); r(5, 18, 2, 1, SK); r(21, 18, 2, 1, SK); r(6, 19, 1, 2, SK); r(21, 19, 1, 2, SK); r(5, 19, 1, 3, C2K); r(22, 19, 1, 3, C2K); p(5, 18, C2K); p(22, 18, C2K);
    plume(false, 0); plume(true, 0);
    for (const x of [10, 12, 15, 17]) p(x, 4, W); r(8, 9, 12, 1, g); for (const x of [8, 10, 12, 15, 17, 19]) p(x, 8, G); r(13, 7, 2, 2, G); p(13, 6, G); p(14, 6, G); p(10, 7, G); p(17, 7, G); r(13, 8, 2, 1, J); p(13, 8, W); p(6, 21, W); p(21, 21, W); p(6, 22, '#cfd9ee'); p(21, 22, '#cfd9ee'); // 진주 핀 · 왕관 · 귀걸이
  }
  // 떨어지는 깃털
  for (const [x, y] of fr === 1 ? [[1, 36]] : fr === 2 ? [[25, 37]] : []) if (!side) { r(x, y, 2, 1, W); p(x + 1, y + 1, w); }
  return c;
}

// ---------- 장미 아가씨 ----------
const RSE = { R: '#e8365c', r: '#b81c46', D: '#8a1238', L: '#ff7a92', l: '#ffc0c8', G: '#4fa84e', g: '#2f7a3c', Y: '#ffd84a' };
/** 장미 한 송이 (7×6) + 잎 */
function roseAt(q, x, y, leaf) {
  const { p, r, blob } = q, { R, r: Rd, D, L: LP, l, G, g } = RSE;
  if (leaf) { blob([[y + 5, x - 1, x + 1, G], [y + 6, x - 1, x, g], [y + 5, x + 5, x + 7, G], [y + 6, x + 6, x + 7, g]]); }
  blob([[y, x + 1, x + 5, R], [y + 1, x, x + 6, R], [y + 2, x, x + 6, R], [y + 3, x, x + 6, R], [y + 4, x, x + 6, Rd], [y + 5, x + 1, x + 5, Rd]]);
  r(x + 2, y, 3, 1, LP); p(x + 1, y + 1, LP); p(x, y + 2, LP); r(x + 2, y + 2, 3, 1, D); p(x + 4, y + 3, D); p(x + 2, y + 3, D); p(x + 3, y + 1, l); p(x + 3, y + 3, LP); p(x + 5, y + 4, LP); r(x + 1, y + 4, 2, 1, LP); p(x + 6, y + 2, Rd);
}
/** 큰 꽃잎을 아래부터 겹쳐 붙인 치마 (cx2 = 가운데 × 2, sw = 걸을 때 쏠림) */
function petalSkirt(q, wd, y0, cx2, sw) {
  const { p, blob } = q, { R, r: Rd, D, L: LP, l } = RSE, W = 6, rows = /** @type {any[]} */ (wd.map((n, i) => [y0 + i, Math.ceil(cx2 / 2 - n) + (i > 5 ? -sw : 0), Math.floor(cx2 / 2 + n) + (i > 5 ? sw : 0), Rd])), last = rows[rows.length - 1];
  const x0 = i => (cx2 + 1) / 2 - 3 + (i % 2 ? 3 : 0), hem = []; for (let x = x0(0) - W * 3; x <= last[2]; x += W) { const a = Math.max(last[1], x + 1), b = Math.min(last[2], x + W - 2); if (b - a >= 1) hem.push([last[0] + 1, a, b, LP]); }
  blob([...rows, ...hem]); const at = y => rows.find(z => z[0] === y), put = (x, y, k) => { const z = at(y); if (z && x >= z[1] && x <= z[2]) p(x, y, k); };
  for (let i = 0; i < 3; i++) for (let x = x0(i) - W * 3; x <= last[2] + W; x += W) { const y = last[0] - 2 - i * 3; for (let j = 0; j < 4; j++) for (let n = 0; n < W; n++) { if (j === 3 && (n === 0 || n === W - 1)) { put(x + n, y + j, D); continue; } put(x + n, y + j, j === 3 || (j === 2 && (n === 0 || n === W - 1)) ? LP : n === W - 1 || (j === 0 && i < 2) ? Rd : R); } put(x + 2, y + 1, l); put(x + 1, y + 1, LP); if (i) for (let n = 1; n < W - 1; n++) put(x + n, y + 4, D); }
}
export function rosePaint(L, dir, fr) {
  const q = cosPen(28, 42), { c, r, p, orn, blob } = q, side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { R, r: Rd, D, L: LP, l, G, g, Y } = RSE, { Hh, Hd, S: SK, s: sk } = L, hl = shadeHex(Hh, 0.22);
  const wv = [0, 0, -1, -1, 0, 0, 1, 1, 0, 0, -1, -1, -1, 0, 0, 1, 1, 2];
  // ---- 긴 물결 머리 ----
  if (side) blob(wv.map((k, i) => [12 + i, 4 + k, 12 - (i > 14 ? i - 13 : 0), Hh])); else if (!back) blob(wv.map((k, i) => [12 + i, 4 + k, 23 - k, Hh]));
  if (!back) for (const [x, y] of [[4, 16], [4, 20], [5, 24]]) { r(x, y, 1, 2, hl); if (!side) r(27 - x, y, 1, 2, hl); }
  // ---- 구두 끝 · 꽃잎 치마 ----
  const sho = (x, y) => { blob([[y, x, x + 3, Rd], [y + 1, x, x + 3, D]]); p(x + 1, y, LP); };
  if (side) { sho(12 + (walk ? 3 * walk : 1), 39); if (walk) sho(12 - 3 * walk, 39); } else { sho(9, 39 - (fr === 1 && !ph ? 1 : 0)); sho(15, 39 - (fr === 2 ? 1 : 0)); }
  const wd = side ? [4, 5, 6, 7, 8, 9, 9, 10, 10] : [5, 6, 7, 8, 9, 10, 11, 11, 12], sw = side && walk ? 1 : 0;
  petalSkirt(q, wd, 29, 27, sw);
  // ---- 몸통: 어깨 드러난 꽃잎 깃 · 잎사귀 허리띠 ----
  blob(side ? [[23, 11, 16, SK], [24, 10, 17, SK], [25, 10, 18, LP], [26, 10, 18, R], [27, 11, 17, R], [28, 11, 17, Rd]] : [[23, 9, 18, SK], [24, 7, 20, SK], [25, 6, 21, LP], [26, 6, 21, R], [27, 10, 17, R], [28, 10, 17, Rd]]);
  if (side) { for (const x of [11, 14, 17]) p(x, 25, l); r(11, 29, 7, 1, G); p(12, 29, g); p(15, 29, g); p(17, 28, Y); }
  else { for (const x of [7, 10, 13, 16, 19]) { p(x, 25, l); p(x + 1, 26, Rd); } r(9, 29, 10, 1, G); for (const x of [10, 13, 16]) p(x, 29, g); if (!back) { r(13, 27, 2, 1, LP); blob([[28, 12, 15, G]]); r(13, 28, 2, 1, Y); p(11, 29, g); p(16, 29, g); r(12, 23, 4, 1, sk); } else { blob([[28, 10, 12, G], [28, 15, 17, G], [29, 9, 12, g], [29, 15, 18, g], [28, 13, 14, Y], [30, 11, 12, G], [30, 15, 16, G], [31, 11, 11, G], [31, 16, 16, G]]); } }
  // ---- 팔: 맨팔 + 긴 장갑 ----
  if (ph) { const up = [[25, 5, 8, LP], [26, 5, 8, R], [27, 6, 9, SK], [28, 7, 11, Rd], [29, 9, 11, Rd]]; blob(up); blob(cwMir(up)); orn(11, 25, 6, 5, 0, '#8a1238'); r(12, 26, 4, 3, fr ? '#bfe4ff' : '#9fe8ff'); r(10, 28, 1, 1, Rd); r(17, 28, 1, 1, Rd); }
  else if (side) { const rows = []; for (let i = 0; i < 9; i++) { const k = Math.round(walk * i / 3); rows.push([25 + i, 12 + k, 14 + k, i < 1 ? LP : i === 1 ? R : i < 4 ? SK : i === 4 ? LP : Rd]); } blob(rows); }
  else { const A1 = [[27, 5, 7, SK], [28, 5, 7, SK], [29, 4, 6, LP], [30, 4, 6, Rd], [31, 4, 6, Rd], [32, 4, 6, Rd], [33, 4, 5, D]]; blob(A1); blob(cwMir(A1)); r(6, 25, 3, 1, LP); r(19, 25, 3, 1, LP); }
  // ---- 머리 · 장미 ----
  if (side) { c2Side(q, L, '#c8364e', false); for (const y of [16, 20]) r(7, y, 1, 2, hl); roseAt(q, 7, 6, true); }
  else if (back) { orn(5, 4, 18, 18, 6, Hh); blob(wv.map((k, i) => [12 + i, 4 + k, 23 - k, Hh])); r(6, 12, 16, 8, Hh); r(9, 6, 6, 1, hl); r(8, 7, 2, 1, hl); for (const x of [8, 12, 16, 20]) for (let y = 13; y < 29; y++) p(x + (wv[y - 12] || 0), y, Hd); roseAt(q, 18, 3, true); }
  else { c2Front(q, L, ph, fr, 23, '#c8364e'); r(4, 14, 1, 6, Hh); r(23, 14, 1, 6, Hh); roseAt(q, 2, 3, true); r(18, 6, 3, 3, R); p(18, 6, LP); p(19, 6, LP); p(19, 7, D); r(18, 8, 3, 1, Rd); p(17, 8, G); p(17, 9, g); p(21, 8, G); p(21, 7, g); }
  // 흩날리는 꽃잎
  for (const [x, y] of fr === 1 ? [[1, 27], [25, 33]] : fr === 2 ? [[25, 26], [1, 34]] : [[24, 12]]) { if (side && x > 20) continue; r(x, y, 2, 1, LP); p(x + 1, y + 1, R); }
  return c;
}

// ---------- 흑룡 기사 ----------
const DRG = { K: '#40405c', k: '#2a2a40', h: '#7c7ca6', G: '#ffcb45', g: '#c8871c', R: '#e23350', r: '#a51c38', D: '#6e1028', E: '#ff5a4a', F: '#ffb03a' };
export function dragonPaint(L, dir, fr) {
  const q = cosPen(28, 42), { c, r, p, orn, blob } = q, side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { K, k, h, G, g, R, r: Rd, D, E, F } = DRG, { Hh, Hd, S: SK } = L, hl = shadeHex(Hh, 0.24);
  /** 용 뿔 (왼쪽) */
  const horn = (m, dy) => { const H = [[0 + dy, 1, 2, G], [1 + dy, 1, 3, G], [2 + dy, 2, 4, G], [3 + dy, 2, 5, G], [4 + dy, 3, 7, G], [5 + dy, 4, 8, g]]; blob(m ? cwMir(H) : H); for (const [x, y] of [[3, 2], [5, 4]]) p(m ? 27 - x : x, y + dy, g); p(m ? 26 : 1, dy, '#fff3b0'); };
  // ---- 망토 ----
  if (side) { blob(Array.from({ length: 17 }, (_, i) => [23 + i, Math.max(0, 9 - Math.round(i * 0.42) - (walk ? Math.round(i * 0.18) : 0)), 13, i % 6 === 5 ? Rd : R])); for (let i = 3; i < 17; i++) p(Math.max(0, 9 - Math.round(i * 0.42) - (walk ? Math.round(i * 0.18) : 0)), 23 + i, k); for (const y of [30, 35]) r(6, y, 3, 1, D); }
  else if (!back) { blob(Array.from({ length: 16 }, (_, i) => { const n = Math.min(11, 7 + Math.round(i * 0.35)); return [24 + i, 13 - n, 14 + n, i > 12 ? Rd : R]; })); for (const x of [4, 7, 20, 23]) r(x, 30, 1, 9, Rd); for (const x of [2, 6, 21, 25]) p(x, 39, C2K); r(9, 34, 10, 6, D); }
  // ---- 다리: 검은 정강이 갑옷 + 금 무릎 ----
  const boot = (x, y, sv) => { orn(x, y, sv ? 6 : 5, 3, 1, K); r(x, y + 2, sv ? 6 : 5, 1, k); r(x + 1, y, 2, 1, h); p(x + (sv ? 5 : 2), y + 1, G); };
  const shin = (x, y, n) => { r(x - 1, y, 5, n, C2K); r(x, y, 3, n, K); r(x, y, 1, n, h); };
  if (side) { if (!walk) { shin(12, 34, 4); r(12, 34, 3, 1, G); boot(11, 38, true); } else { shin(12 - 3 * walk, 34, 4); boot(10 - 3 * walk, 38, true); shin(13 + 3 * walk, 34, 3); r(13 + 3 * walk, 34, 3, 1, G); boot(12 + 3 * walk, 37, true); } }
  else { const lu = fr === 1 && !ph ? 2 : 0, ru = fr === 2 ? 2 : 0; shin(9, 34, 4 - lu); shin(16, 34, 4 - ru); r(9, 34, 3, 1, G); r(16, 34, 3, 1, G); boot(8, 38 - lu); boot(15, 38 - ru); }
  // ---- 허리 갑옷 (비늘) ----
  { const cx = side ? 14 : 13.5, W0 = side ? [4, 5, 6, 6] : [5, 6, 7, 8]; blob(W0.map((n, i) => [30 + i, Math.ceil(cx - n), Math.floor(cx + n), i === 3 ? g : K])); r(Math.ceil(cx - W0[0]), 30, side ? 3 : 2, 1, h); if (!side) r(17, 30, 2, 1, h); for (const x of side ? [11, 17] : [9, 18]) { p(x, 31, h); p(x, 32, k); } if (!side && !back) { blob([[31, 12, 15, R], [32, 12, 15, R], [33, 12, 15, R], [34, 12, 15, Rd], [35, 13, 14, Rd]]); p(13, 32, G); p(14, 33, G); } if (side) r(13, 33, 3, 1, G); }
  // ---- 가슴 갑옷 + 용의 심장 ----
  if (side) { orn(10, 23, 8, 7, 2, K); r(10, 28, 8, 1, k); r(11, 29, 6, 1, G); r(16, 25, 2, 2, E); p(16, 25, '#ffd0b0'); }
  else { orn(8, 23, 12, 7, 2, K); r(9, 28, 10, 1, k); r(9, 29, 10, 1, G); if (!back) { for (const [x, y] of [[9, 24], [10, 25], [11, 26], [12, 27], [18, 24], [17, 25], [16, 26], [15, 27]]) p(x, y, G); r(13, 25, 2, 3, E); p(13, 25, '#ffd0b0'); p(14, 27, Rd); r(10, 24, 2, 1, h); r(16, 24, 1, 1, h); } }
  // ---- 뒤: 용 날개 망토 ----
  if (back) {
    blob(Array.from({ length: 17 }, (_, i) => { const n = Math.min(12, 6 + Math.round(i * 0.6)); return [23 + i, 13 - n, 14 + n, K]; })); for (let i = 2; i < 17; i++) { const y = 23 + i; for (const m of [0, 1]) { const u = x => m ? 27 - x : x; p(u(11 - Math.round(i * 0.55)), y, h); p(u(12 - Math.round(i * 0.24)), y, k); } }
    for (const x of [2, 3, 7, 8, 13, 14, 19, 20, 24, 25]) { r(x, 38, 1, 2, C2K); } r(1, 40, 26, 1, C2K); for (const [x0, n] of [[4, 3], [9, 4], [15, 4], [21, 3]]) r(x0, 39, n, 1, g);
    for (const [x, y] of [[13, 29], [14, 29], [12, 30], [15, 30], [11, 31], [16, 31], [13, 31], [14, 31], [13, 32], [14, 32], [12, 33], [15, 33], [13, 34], [14, 34], [10, 30], [17, 30]]) p(x, y, G); p(13, 30, E); p(14, 30, E); // 금실 용 무늬
  }
  // ---- 팔: 어깨 갑옷(뾰족) + 손 갑옷 ----
  const pad = m => { const P = [[21, 3, 4, G], [22, 3, 5, K], [23, 3, 8, K], [24, 3, 8, K], [25, 3, 8, K], [26, 4, 8, G]]; blob(m ? cwMir(P) : P); r(m ? 22 : 4, 23, 2, 1, h); };
  if (ph) { const up = [[27, 4, 7, K], [28, 5, 9, K], [29, 7, 11, k]]; blob(up); blob(cwMir(up)); pad(false); pad(true); orn(11, 26, 6, 5, 0, '#241a2c'); r(12, 27, 4, 3, fr ? '#ffd0b0' : '#ffb08a'); r(10, 29, 1, 1, K); r(17, 29, 1, 1, K); }
  else if (side) { const o = walk * 3; blob([[27, 12 + Math.round(o / 3), 14 + Math.round(o / 3), k], [28, 12 + Math.round(o / 2), 14 + Math.round(o / 2), k], [29, 12 + Math.round(o * 0.7), 14 + Math.round(o * 0.7), G], [30, 12 + o, 15 + o, K], [31, 12 + o, 15 + o, K], [32, 12 + o, 15 + o, K], [33, 13 + o, 14 + o, k]]); p(12 + o, 30, h); blob([[21, 9, 10, G], [22, 10, 12, K], [23, 10, 15, K], [24, 10, 16, K], [25, 10, 16, K], [26, 11, 15, G]]); r(11, 23, 3, 1, h); }
  else { const A1 = [[27, 4, 6, k], [28, 4, 6, G], [29, 3, 6, K], [30, 3, 6, K], [31, 3, 6, K], [32, 4, 6, k], [33, 4, 5, k]]; blob(A1); blob(cwMir(A1)); p(3, 29, h); p(24, 29, h); pad(false); pad(true); }
  // ---- 머리 · 뿔 투구 ----
  if (side) {
    blob([[1, 3, 4, g], [2, 3, 6, g], [3, 5, 9, g], [4, 7, 11, g]]); c2Side(q, L, '#e8323c', false); r(5, 21, 8, 3, Hh); p(4, 22, C2K); r(5, 24, 8, 1, C2K); p(13, 23, C2K);
    r(6, 8, 16, 2, K); r(6, 8, 16, 1, h); r(6, 10, 17, 1, G); p(5, 8, C2K); blob([[0, 1, 1, G], [1, 1, 2, G], [2, 1, 3, G], [3, 2, 5, G], [4, 3, 8, G], [5, 5, 10, G], [6, 7, 11, g]]); p(1, 0, '#fff3b0'); p(3, 3, g); p(5, 4, g); p(7, 5, g); r(20, 8, 2, 2, E); blob([[11, 9, 11, K], [12, 9, 12, K], [13, 9, 12, K], [14, 10, 12, K], [15, 11, 12, G]]); p(10, 12, h);
  } else if (back) {
    horn(false, 0); horn(true, 0); orn(5, 4, 18, 18, 6, Hh); r(5, 14, 18, 8, Hh); blob(Array.from({ length: 11 }, (_, i) => [17 + i, 6 + (i > 7 ? i - 7 : 0), 21 - (i > 7 ? i - 7 : 0), Hh])); r(6, 14, 16, 5, Hh); for (const x of [9, 13, 17]) r(x, 14, 1, 11, Hd); r(6, 8, 16, 2, K); r(6, 8, 16, 1, h); r(5, 10, 18, 1, G);
  } else {
    horn(false, 0); horn(true, 0); c2Front(q, L, ph, fr, 24, '#e8323c'); r(5, 23, 2, 2, Hh); r(21, 23, 2, 2, Hh); r(4, 22, 1, 3, C2K); r(23, 22, 1, 3, C2K);
    r(6, 7, 16, 2, K); r(7, 7, 14, 1, h); r(5, 9, 18, 1, G); blob([[6, 12, 15, G], [7, 12, 15, G], [8, 12, 15, G], [9, 13, 14, g]]); r(13, 7, 2, 2, E); p(13, 7, '#ffd0b0'); // 이마 보석
    r(7, 22, 2, 1, Hh); r(19, 22, 2, 1, Hh); for (const m of [0, 1]) { const u = (x, n) => m ? 28 - x - n : x; r(u(4, 2), 10, 2, 5, K); r(u(4, 1), 10, 1, 5, h); p(u(5, 1), 15, G); r(u(3, 1), 10, 1, 5, C2K); }
  }
  // 불티
  for (const [x, y] of fr === 1 ? [[1, 33], [25, 28], [24, 18]] : fr === 2 ? [[25, 34], [2, 28], [2, 17]] : [[1, 20], [26, 31]]) if (!side || x < 6) p(x, y, y > 30 || y < 21 ? F : E);
  return c;
}

// ---------- 보리 짝 옷 ----------
/** 보리 귀 */
export function c2Ear(q, x, y, flip) { for (let i = 0; i < 6; i++) { const wd = 1 + Math.floor(i * 0.8), xx = flip ? x + 5 - wd : x; q.r(xx - 1, y + i, wd + 2, 1, C2K); q.r(xx, y + i, wd, 1, BF.F); if (i > 1) q.p(flip ? xx + wd - 2 : xx + 1, y + i, BF.f); } }
/** 탈 안의 앉은 얼굴 (안쪽에 검은 선 없음) */
export function c2Sit(q, T) {
  const { r, p, rf } = q, { m, E } = BF; r(4, 12, 3, 2, m); r(17, 12, 3, 2, m); r(5, 7, 2, 1, m); r(17, 7, 2, 1, m); r(5, 9, 3, 3, E); r(16, 9, 3, 3, E); p(5, 9, C2W); p(16, 9, C2W); rf(8, 11, 8, 4, 2, m); r(11, 11, 2, 1, C2K); r(11, 12, 2, 1, '#5a4a52');
  if (T) { r(10, 13, 4, 1, C2K); r(11, 14, 2, 3, '#ff7b8a'); r(11, 16, 2, 1, '#e0606e'); } else { p(10, 13, C2K); p(13, 13, C2K); r(11, 14, 2, 1, C2K); }
}
export const c2Pen = kind => { const run = kind === 'runA' || kind === 'runB'; return Object.assign(cosPen(run ? 30 : 24, run ? 20 : 24), { run, A: kind === 'runA', T: kind === 'sitT' }); };
/** 아기 백조 보리: 부리 달린 흰 모자 + 날개 + 튀튀 */
export function swanBori(kind) {
  const q = c2Pen(kind), { c, r, p, rf, orn, blob, run, A, T } = q, { W, w, s, P, p: Pd, G, B, b } = SWN, F = BF.F, m = BF.m;
  if (!run) {
    blob([[14, 19, 21, W], [15, 19, 22, W], [16, 18, 22, W], [17, 18, 21, w]]); // 꽁지깃
    orn(5, 13, 14, 8, 3, W); const V = /** @type {any[]} */ (T ? [[14, 0, 3, W], [15, 0, 4, W], [16, 1, 5, W], [17, 2, 5, w]] : [[15, 2, 5, W], [16, 1, 5, W], [17, 1, 5, W], [18, 2, 4, w], [19, 3, 4, w]]); blob(V); blob(V.map(([y, x0, x1, k]) => [y, 23 - x1, 23 - x0, k])); for (const x of [3, 20]) p(x, 16, s);
    blob([[17, 5, 18, W], [18, 3, 20, W], [19, 2, 21, P]]); for (let x = 3; x <= 20; x += 3) { p(x, 19, W); p(x + 1, 18, w); } r(6, 15, 12, 3, W);
    for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, F); r(x, 21, 4, 1, Pd); r(x, 22, 4, 1, m); }
    c2Ear(q, 2, 0, false); c2Ear(q, 16, 0, true); orn(1, 4, 22, 11, 5, W); r(3, 5, 3, 1, w); r(2, 13, 20, 1, w); rf(3, 6, 18, 9, 4, F); r(4, 7, 16, 7, F);
    c2Sit(q, T); r(6, 6, 12, 1, W); r(8, 3, 8, 1, W); r(9, 4, 6, 1, C2K); r(9, 5, 6, 1, B); r(9, 6, 6, 1, B); r(10, 7, 4, 1, B); r(11, 8, 2, 1, b); p(8, 5, C2K); p(15, 5, C2K); p(8, 6, C2K); p(15, 6, C2K); p(9, 7, C2K); p(14, 7, C2K); p(10, 8, C2K); p(13, 8, C2K); p(10, 5, '#ffd8a0'); p(11, 5, '#ffd8a0'); // 부리
    for (const x of [5, 17]) p(x, 5, C2K); r(9, 1, 6, 1, C2K); r(8, 2, 8, 1, C2K); r(9, 2, 6, 1, W); p(11, 1, G); p(12, 1, G); p(10, 1, G); p(13, 1, G); p(11, 0, G); p(12, 0, G);
  } else {
    blob([[5, 1, 3, W], [6, 0, 4, W], [7, 1, 5, W], [8, 2, 6, W], [9, 3, 6, w]]); for (const [x, y] of A ? BLEG.A : BLEG.B) { orn(x, y, 3, 3, 0, F); r(x, y, 3, 1, Pd); r(x, y + 2, 3, 1, m); }
    orn(4, 8, 20, 8, 3, W); r(6, 14, 16, 1, w); blob([[11, 5, 14, W], [12, 4, 15, W], [13, 3, 16, W], [14, 3, 16, P]]); for (let x = 4; x < 16; x += 3) { p(x, 14, W); p(x + 1, 13, w); }
    blob(A ? [[2, 8, 11, W], [3, 7, 13, W], [4, 7, 14, W], [5, 8, 15, W], [6, 10, 16, W], [7, 11, 16, w], [8, 13, 16, w]] : [[7, 7, 15, W], [8, 5, 16, W], [9, 4, 16, W], [10, 5, 14, w], [11, 7, 12, w]]); for (const [x, y] of A ? [[9, 4], [11, 5], [13, 6]] : [[7, 9], [9, 9], [11, 10]]) p(x, y, s);
    c2Ear(q, 18, 0, false); c2Ear(q, 23, 0, true); orn(17, 3, 12, 10, 4, W); r(18, 11, 9, 1, w); orn(24, 8, 5, 4, 1, m); rf(20, 5, 9, 8, 3, F); rf(24, 8, 5, 4, 1, m); r(20, 10, 4, 2, m); r(22, 7, 2, 3, BF.E); p(22, 7, W); r(27, 8, 2, 2, C2K);
    blob([[2, 25, 27, B], [3, 24, 29, B], [4, 25, 28, b]]); p(25, 3, C2K); r(21, 3, 2, 2, C2K); p(21, 3, W); // 부리 · 눈
  }
  return c;
}
/** 장미 보리: 얼굴 둘레가 전부 꽃잎 + 잎사귀 망토 */
export function roseBori(kind) {
  const q = c2Pen(kind), { c, r, p, rf, orn, blob, run, A, T } = q, { R, r: Rd, D, L: LP, l, G, g, Y } = RSE, F = BF.F, m = BF.m;
  /** 꽃잎 한 장 */
  const pet = (x, y, n, k) => { orn(x, y, n, n, 3, k || R); r(x + 1, y, n - 2, 1, LP); p(x + 1, y + 1, l); };
  if (!run) {
    orn(18, T ? 13 : 14, 5, 5, 2, F); r(19, T ? 14 : 15, 3, 2, m); orn(5, 13, 14, 8, 3, m); r(5, 13, 3, 8, F); r(16, 13, 3, 8, F);
    blob([[15, 5, 18, G], [16, 4, 19, G], [17, 4, 19, G], [18, 4, 8, G], [18, 15, 19, G], [19, 5, 7, g], [19, 16, 18, g], [18, 10, 13, G], [19, 11, 12, g]]); for (const x of [6, 11, 17]) r(x, 16, 1, 3, g); // 잎사귀 목도리
    for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, F); r(x, 22, 4, 1, m); p(x + 2, 22, C2K); }
    for (const [x, y, k] of [[8, 1, Rd], [3, 2, R], [13, 2, R], [0, 5, Rd], [17, 5, Rd], [1, 9, R], [16, 9, R], [5, 11, Rd], [12, 11, Rd]]) pet(x, y, 7, k);
    c2Ear(q, 4, 1, false); c2Ear(q, 14, 1, true); rf(3, 5, 18, 10, 5, F); r(4, 8, 16, 5, F); c2Sit(q, T); r(8, 5, 8, 1, F); p(11, 5, l); p(12, 6, LP);
    p(T ? 1 : 22, 1, LP); p(T ? 2 : 21, 1, l);
  } else {
    orn(1, 4, 5, 5, 2, F); r(2, 5, 3, 2, m); for (const [x, y] of A ? BLEG.A : BLEG.B) { orn(x, y, 3, 3, 0, F); r(x, y + 2, 3, 1, m); }
    orn(4, 8, 20, 8, 3, F); r(6, 13, 16, 3, m); blob([[7, 8, 16, G], [8, 6, 17, G], [9, 5, 17, G], [10, 5, 17, G], [11, 6, 8, G], [11, 11, 13, G], [11, 16, 17, G], [12, 7, 7, g], [12, 12, 12, g]]); for (const x of [7, 12, 16]) r(x, 8, 1, 3, g); roseAt(q, 7, 4, false);
    for (const [x, y, k] of [[19, 0, Rd], [15, 1, R], [23, 1, R], [13, 5, Rd], [15, 9, R], [20, 9, Rd]]) pet(x, y, 6, k);
    c2Ear(q, 19, 0, false); c2Ear(q, 23, 0, true); orn(24, 8, 5, 4, 1, m); rf(18, 4, 10, 9, 4, F); rf(24, 8, 5, 4, 1, m); r(20, 10, 4, 2, m); r(22, 6, 2, 3, BF.E); p(22, 6, C2W); r(27, 8, 2, 2, C2K);
    p(A ? 3 : 1, A ? 12 : 14, LP); p(A ? 4 : 2, A ? 12 : 14, l);
  }
  return c;
}
/** 아기 흑룡 보리: 뿔 달린 용 모자 + 작은 날개 + 비늘 갑옷 */
export function dragonBori(kind) {
  const q = c2Pen(kind), { c, r, p, rf, orn, blob, run, A, T } = q, { K, k, h, G, g, R, r: Rd, E, F: FL } = DRG, F = BF.F, m = BF.m;
  if (!run) {
    const V = /** @type {any[]} */ (T ? [[10, 0, 1, K], [11, 0, 2, K], [12, 0, 3, R], [13, 0, 4, R], [14, 0, 5, R], [15, 1, 5, Rd], [16, 3, 5, Rd]] : [[13, 0, 1, K], [14, 0, 3, K], [15, 0, 4, R], [16, 0, 5, R], [17, 1, 5, Rd], [18, 3, 5, Rd]]); blob(V); blob(V.map(([y, x0, x1, z]) => [y, 23 - x1, 23 - x0, z])); for (const x of [2, 21]) r(x, T ? 13 : 16, 1, 2, K);
    orn(5, 13, 14, 8, 3, K); for (const [x, y] of [[6, 16], [8, 18], [6, 19], [17, 16], [15, 18], [17, 19]]) p(x, y, h); rf(9, 15, 6, 6, 2, g); r(9, 16, 6, 1, G); r(9, 18, 6, 1, G); r(10, 20, 4, 1, G); r(11, 17, 2, 2, E); p(11, 17, '#ffd0b0');
    for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, K); r(x, 20, 4, 1, G); for (const o of [0, 2]) p(x + o, 22, C2W); }
    const HN = /** @type {any[]} */ ([[0, 1, 1, G], [1, 1, 2, G], [2, 1, 3, G], [3, 2, 4, G], [4, 2, 5, G], [5, 3, 6, g]]); blob(HN); blob(HN.map(([y, x0, x1, z]) => [y, 23 - x1, 23 - x0, z])); // 귀 자리에 뿔
    orn(1, 4, 22, 11, 5, K); blob([[0, 11, 12, R], [1, 10, 13, R], [2, 9, 14, R], [3, 8, 15, Rd]]); for (const x of [10, 13]) p(x, 2, Rd); r(5, 4, 4, 1, h); r(15, 4, 3, 1, h); r(9, 4, 6, 1, K); for (const m1 of [0, 1]) { const u = x => m1 ? 23 - x : x; r(m1 ? 19 : 2, 3, 3, 1, G); p(u(2), 4, G); p(u(3), 4, G); p(u(4), 4, g); p(u(1), 0, '#fff3b0'); p(u(3), 2, g); }
    rf(2, 6, 20, 9, 4, G); rf(3, 7, 18, 8, 4, F); r(4, 8, 16, 5, F); c2Sit(q, T); r(11, 5, 2, 2, E); p(11, 5, '#ffd0b0');
    if (T) { p(12, 18, FL); p(23, 8, FL); p(0, 7, E); } else p(22, 11, FL);
  } else {
    blob([[4, 0, 1, G], [5, 0, 2, G], [6, 1, 3, K], [7, 1, 4, K], [8, 2, 5, K], [9, 3, 6, K], [10, 3, 6, K]]); p(3, 5, G); p(4, 6, G); for (const [x, y] of A ? BLEG.A : BLEG.B) { orn(x, y, 3, 3, 0, K); r(x, y, 3, 1, G); p(x + 2, y + 2, C2W); p(x, y + 2, C2W); }
    orn(4, 8, 20, 8, 3, K); r(6, 14, 16, 2, g); for (let x = 7; x < 21; x += 3) p(x, 14, G); for (const [x, y] of [[6, 10], [9, 12], [12, 10], [15, 12]]) { p(x, y, h); p(x + 1, y + 1, k); } for (const x of [7, 10, 13]) blob([[7, x, x + 1, G]]);
    blob(A ? [[0, 6, 8, K], [1, 5, 10, K], [2, 5, 12, R], [3, 6, 13, R], [4, 7, 14, R], [5, 9, 15, Rd], [6, 11, 15, Rd], [7, 13, 15, K]] : [[4, 3, 5, K], [5, 3, 8, K], [6, 4, 11, R], [7, 5, 13, R], [8, 7, 15, Rd], [9, 10, 15, Rd], [10, 13, 15, K]]); for (const [x, y] of A ? [[8, 2], [10, 3], [12, 4], [13, 5]] : [[7, 6], [9, 7], [11, 8], [13, 9]]) p(x, y, K);
    blob([[0, 19, 20, G], [1, 20, 22, G], [2, 21, 24, g]]); orn(16, 3, 13, 10, 4, K); r(18, 4, 4, 1, h); blob([[2, 25, 27, R], [3, 24, 28, Rd]]); rf(19, 5, 10, 8, 3, G); orn(24, 8, 5, 4, 1, m); rf(20, 6, 8, 7, 3, F); rf(24, 8, 5, 4, 1, m); r(21, 10, 3, 2, m); r(22, 7, 2, 3, BF.E); p(22, 7, C2W); r(27, 8, 2, 2, C2K);
    blob([[0, 13, 14, G], [1, 13, 16, G], [2, 14, 18, G], [3, 16, 20, G], [4, 18, 20, g]]); p(13, 0, '#fff3b0'); p(16, 2, g); r(24, 5, 2, 1, E); p(A ? 0 : 2, A ? 13 : 14, FL);
  }
  return c;
}
