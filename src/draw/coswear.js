// ===================== 젤리 상점 옷 두 벌 (12/24, 표는 core/costume.js — jelly 값이 있는 옷) =====================
// 사용자 「유료재화로 살 수 있는 코디 — 로봇·카툰같이 재미있는 것 하나, 예쁜 것 하나」 → 참돔 희수(물고기 인형 옷, 입 안에서 얼굴이 나옴) · 달빛 요정 희수(날개·달 티아라·별가루 치마).
// 12/25 사용자 「희수만 만들게 아니라 보리도 같이 세트로」 → 참돔 보리 · 달빛 요정 보리(맨 아래, 앉음 24×24 · 달리기 30×20).
// 희수 28×42 칸, 자세는 다른 옷과 같음(앞·뒤·옆 걷기 3칸씩 · 폰 2칸). 붓은 draw/costume.js cosPen.
import { cosPen } from './costume.js';
import { shadeHex } from '../core/util.js';

const CWK = '#2b1b24';
/** 앞 얼굴 (y0 = 이마 줄). 콩알 눈 + 입 한 줄 */
export function cwFace(q, L, y0, ph, fr) {
  const { r, p } = q;
  if (ph) { r(8, y0 + 6, 3, 1, '#1b1418'); r(17, y0 + 6, 3, 1, '#1b1418'); }
  else for (const x of [8, 17]) { r(x, y0 + 3, 3, 5, '#1b1418'); r(x, y0 + 6, 3, 2, L.EY || '#6a4038'); p(x, y0 + 3, '#ffffff'); p(x, y0 + 4, '#ffffff'); p(x + 2, y0 + 7, '#ffe0ea'); }
  p(7, y0 + 8, '#ff9fb8'); p(20, y0 + 8, '#ff9fb8'); r(13, y0 + 9, 2, ph && fr ? 2 : 1, '#d0406a');
}
export const cwMir = rows => rows.map(([y, a, b, k]) => [y, 27 - b, 27 - a, k]);

// ---------- 참돔 희수 ----------
const CWF = { R: '#ff7580', r: '#dd4a62', d: '#b8324e', L: '#ffb7ad', W: '#fff1e6', w: '#f5d5c6', B: '#6fdcff', Y: '#ffd84a', y: '#e0a020', F: '#ff9a86', f: '#e2607a' };
export function fishPaint(L, dir, fr) {
  const q = cosPen(28, 42), { c, r, p, rf, orn, blob } = q, side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { R, r: Rd, d, L: LP, W, w, B, Y, y: Yd, F, f } = CWF, SK = L.S, sk = L.s, Hh = L.Hh;
  const boot = (x, y, sv) => { orn(x, y, sv ? 5 : 4, 3, 1, Y); r(x, y + 2, sv ? 5 : 4, 1, Yd); p(x + 1, y, '#fff3b0'); };
  const shin = (x, y, h) => { r(x - 1, y, 5, h, CWK); r(x, y, 3, h, SK); r(x + 2, y, 1, h, sk); };
  /** 비늘 무늬 + 참돔의 파란 점 */
  const scales = (pts, dots) => { for (const [x, y] of pts) { p(x, y, Rd); p(x + 1, y + 1, Rd); p(x + 2, y, Rd); } for (const [x, y] of dots) p(x, y, B); };
  /** 부채꼴 꼬리지느러미 */
  const tail = rows => { blob(rows); for (const [y, a, b] of rows) for (let x = a + 1; x < b; x += 2) p(x, y, f); };
  if (side) {
    // 등지느러미(뒤) · 꼬리
    blob([[6, 3, 5, F], [8, 2, 5, F], [7, 2, 5, F], [9, 3, 5, F], [10, 1, 5, F], [11, 2, 5, F], [12, 3, 5, F], [13, 1, 5, F], [14, 2, 5, F], [15, 3, 6, F], [16, 1, 6, F], [17, 2, 6, F], [18, 3, 7, F], [19, 2, 7, F], [20, 3, 7, F], [21, 4, 8, F], [22, 3, 8, F], [23, 4, 8, F], [24, 5, 8, F]]); for (const y of [8, 11, 14, 17, 20, 23]) r(3, y, 2, 1, f);
    tail([[28, 1, 3, F], [29, 0, 4, F], [30, 1, 6, F], [31, 2, 8, F], [32, 3, 9, F], [33, 3, 8, F], [34, 2, 6, F], [35, 1, 5, F], [36, 1, 3, F]]);
    if (!walk) { shin(12, 35, 3); boot(11, 38, true); } else { shin(12 - 3 * walk, 35, 3); boot(10 - 3 * walk, 38, true); shin(13 + 3 * walk, 34, 3); boot(12 + 3 * walk, 37, true); }
    blob([[23, 8, 19, R], [24, 7, 20, R], [25, 7, 21, R], [26, 7, 21, R], [27, 7, 21, R], [28, 7, 21, R], [29, 7, 21, R], [30, 8, 20, R], [31, 8, 20, R], [32, 9, 19, R], [33, 10, 18, R], [34, 11, 17, Rd]]);
    for (const [y, a] of [[25, 17], [26, 17], [27, 17], [28, 17], [29, 17], [30, 16], [31, 16], [32, 15], [33, 14]]) r(a, y, (y < 30 ? 21 : y < 32 ? 20 : y < 33 ? 19 : 18) - a + 1, 1, W); r(8, 24, 1, 6, Rd);
    scales([[9, 25], [10, 28], [10, 31]], [[13, 26], [9, 27], [14, 30], [12, 32]]);
    const o = walk * 2; blob([[25, 12, 14, F], [26, 11 + Math.round(o / 2), 15 + Math.round(o / 2), F], [27, 11 + o, 15 + o, F], [28, 11 + o, 14 + o, F], [29, 12 + o, 13 + o, F]]); for (const x of [12, 14]) p(x + o, 27, f); // 가슴지느러미
    orn(5, 3, 18, 20, 7, R); r(9, 3, 9, 2, Rd); r(6, 9, 1, 8, Rd); r(10, 5, 4, 1, '#ffb0b4');
    orn(16, 9, 9, 14, 4, LP); r(22, 9, 3, 1, '#ffd6cc'); rf(17, 11, 7, 10, 3, '#7a2a3a'); // 벌린 입
    r(16, 12, 7, 9, SK); r(15, 13, 1, 7, SK); r(22, 16, 1, 2, SK); r(15, 12, 8, 2, Hh); for (const x of [15, 18, 21]) p(x, 14, Hh); r(15, 13, 1, 7, Hh);
    r(18, 15, 3, 4, '#1b1418'); r(18, 17, 3, 2, L.EY || '#6a4038'); p(18, 15, '#ffffff'); p(18, 16, '#ffffff'); p(18, 20, '#ff9fb8'); p(21, 20, '#d0406a');
    orn(9, 5, 6, 6, 2, '#ffffff'); r(12, 7, 2, 3, CWK); p(12, 7, '#ffffff'); // 물고기 눈
    scales([[7, 13], [9, 16], [7, 19]], [[11, 13], [13, 18], [8, 11]]);
    return c;
  }
  // ---- 뒤에 있는 것: 꼬리 · 지느러미 ----
  if (!back) { const t = [[31, 4, 6, F], [32, 3, 7, F], [33, 2, 8, F], [34, 2, 9, F], [35, 3, 8, F], [36, 4, 6, F]]; tail(t); tail(cwMir(t)); }
  const lu = fr === 1 && !ph ? 2 : 0, ru = fr === 2 ? 2 : 0; shin(9, 35, 3 - lu); shin(16, 35, 3 - ru); boot(8, 38 - lu); boot(16, 38 - ru);
  // ---- 몸통 (통통) ----
  blob([[23, 7, 20, R], [24, 6, 21, R], [25, 5, 22, R], [26, 5, 22, R], [27, 5, 22, R], [28, 5, 22, R], [29, 5, 22, R], [30, 6, 21, R], [31, 6, 21, R], [32, 7, 20, R], [33, 8, 19, R], [34, 9, 18, Rd]]);
  if (back) {
    scales([[7, 25], [18, 25], [9, 28], [16, 28], [7, 31], [18, 31]], [[11, 26], [17, 27], [8, 29], [20, 29], [10, 32]]);
    const t = [[32, 11, 16, F], [33, 9, 18, F], [34, 7, 20, F], [35, 6, 21, F], [36, 5, 22, F], [37, 5, 10, F], [38, 5, 8, F]]; tail(t); blob([[37, 17, 22, F], [38, 19, 22, F]]); for (const x of [18, 20]) p(x, 37, f);
  } else { rf(9, 24, 10, 10, 4, W); r(10, 32, 8, 1, w); for (const y of [26, 29]) r(10, y, 8, 1, w); scales([[6, 26], [5, 29], [20, 26], [20, 29]], [[7, 28], [20, 28], [8, 31], [19, 31]]); }
  // ---- 지느러미 팔 ----
  if (ph) { const a = [[25, 3, 6, F], [26, 3, 8, F], [27, 4, 10, F], [28, 6, 11, F], [29, 8, 11, F]]; blob(a); blob(cwMir(a)); orn(11, 25, 6, 6, 0, '#30323d'); r(12, 26, 4, 4, fr ? '#bfe4ff' : '#9fe8ff'); p(10, 28, f); p(17, 28, f); }
  else { const up = walk ? -2 : 0, a = [[25, 3, 5, F], [26 + (up ? -1 : 0), 1, 5, F], [27 + up, 0, 5, F], [28 + up, 0, 4, F], [29 + up, 1, 4, F], [30 + up, 2, 3, F]], b = cwMir(a); if (up) a.push([26, 2, 5, F]), b.push([26, 22, 25, F]); blob(a); blob(b); for (const [x, y] of [[1, 28 + up], [3, 27 + up], [3, 29 + up]]) { p(x, y, f); p(27 - x, y, f); } }
  // ---- 머리 (물고기 탈) ----
  blob([[0, 13, 14, F], [1, 11, 12, F], [1, 15, 16, F], [1, 13, 14, F], [2, 10, 17, F], [3, 9, 18, F]]); for (const x of [11, 14, 17]) p(x, 2, f); // 등지느러미 볏
  orn(3, 4, 22, 19, 8, R); r(9, 4, 10, 2, Rd); r(7, 5, 3, 1, '#ffb0b4');
  if (back) {
    blob([[4, 13, 14, F], [5, 12, 15, F], [6, 13, 14, F], [7, 12, 15, F], [8, 13, 14, F], [9, 12, 15, F], [10, 13, 14, F], [11, 12, 15, F], [12, 13, 14, F], [13, 12, 15, F], [14, 13, 14, F], [15, 12, 15, F], [16, 13, 14, F]]); for (let y = 4; y < 17; y += 2) r(13, y, 2, 1, f);
    scales([[6, 9], [18, 9], [8, 13], [17, 13], [6, 17], [18, 17], [12, 20]], [[9, 8], [19, 12], [7, 15], [17, 19], [10, 18]]);
    orn(2, 7, 4, 5, 2, '#ffffff'); orn(22, 7, 4, 5, 2, '#ffffff'); r(2, 8, 1, 3, CWK); r(25, 8, 1, 3, CWK);
  } else {
    orn(5, 9, 18, 14, 6, LP); r(8, 9, 12, 1, '#ffd6cc'); rf(6, 11, 16, 11, 5, '#7a2a3a'); // 벌린 입 = 얼굴 나오는 곳
    rf(7, 12, 14, 10, 4, SK); r(9, 12, 10, 2, Hh); r(8, 13, 12, 1, Hh); for (const x of [7, 8, 10, 12, 15, 17, 19, 20]) p(x, 14, Hh); r(7, 14, 1, 5, Hh); r(20, 14, 1, 5, Hh);
    cwFace(q, L, 12, ph, fr);
    for (const [x, px] of [[4, 5], [19, 21]]) { orn(x, 3, 5, 6, 2, '#ffffff'); r(px, 5, 2, 3, CWK); p(px + 1, 5, '#ffffff'); } // 멍한 물고기 눈
    p(5, 12, B); p(22, 13, B); p(4, 16, B); p(23, 17, B);
    if (!ph) { r(13, 23, 2, 1, CWK); orn(12, 24, 4, 5, 1, '#ffffff'); r(12, 24, 4, 2, '#e0354f'); p(12, 27, '#dfe6ef'); r(13, 30, 2, 1, CWK); } // 목걸이 = 오빠 찌
  }
  return c;
}

// ---------- 달빛 요정 희수 ----------
const CWY = { D: '#b9c3ff', d: '#8f9aea', T: '#dfe5ff', t: '#c3ccff', M: '#ffe27a', m: '#e8b53a', X: '#ffffff', A: '#c9f0ff', a: '#9fd8f5', P: '#ecd2ff', o: '#7d79c4' };
export function fairyPaint(L, dir, fr) {
  const q = cosPen(28, 42), { c, g, r, p, orn, blob } = q, side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { D, d, T, t, M, m, X, A, a, P, o } = CWY, { Hh, Hd, S: SK, s: sk } = L, hl = shadeHex(Hh, 0.22);
  /** 비치는 날개: 테두리를 검정 대신 연보라로 */
  const wing = rows => { const on = new Set(); for (const [y, x0, x1] of rows) for (let x = x0; x <= x1; x++) on.add(x + ',' + y); for (const k of on) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has((x + dx) + ',' + (y + dy))) p(x + dx, y + dy, o); } for (const [y, x0, x1, k] of rows) r(x0, y, x1 - x0 + 1, 1, k); };
  const W0 = walk ? /** @type {any[]} */ ([[13, 2, 4, A], [14, 1, 6, A], [15, 1, 7, A], [16, 1, 8, P], [17, 2, 9, P], [18, 2, 9, P], [19, 3, 9, P], [20, 4, 9, A], [21, 5, 9, A], [23, 4, 9, P], [24, 3, 9, P], [25, 3, 8, A], [26, 3, 8, A], [27, 4, 7, A], [22, 6, 9, A]])
    : /** @type {any[]} */ ([[10, 1, 3, A], [11, 0, 5, A], [12, 0, 6, A], [13, 0, 7, A], [14, 0, 8, P], [15, 0, 8, P], [16, 1, 9, P], [17, 1, 9, P], [18, 2, 9, P], [19, 3, 9, A], [20, 4, 9, A], [21, 5, 9, A], [22, 4, 9, P], [23, 2, 9, P], [24, 1, 9, P], [25, 1, 8, A], [26, 1, 8, A], [27, 2, 7, A], [28, 3, 6, A]]);
  const vein = (f1) => { for (const [x, y] of walk ? [[3, 15], [5, 17], [7, 19], [5, 25]] : [[2, 12], [4, 14], [6, 17], [3, 25], [5, 24]]) p(f1 ? 27 - x : x, y, X); for (const [x, y] of walk ? [[4, 16], [6, 18], [6, 25]] : [[3, 13], [5, 16], [7, 18], [4, 26], [6, 25]]) p(f1 ? 27 - x : x, y, a); };
  if (side) { const sh = W0.map(([y, x0, x1, k]) => [y, x0, Math.min(9, x1), k]); wing(sh); vein(false); }
  else if (!back) { wing(W0); wing(cwMir(W0)); vein(false); vein(true); }
  // ---- 뒷머리 (긴 물결 머리) ----
  const wave = [0, 0, 1, 1, 0, 0, -1, -1, 0, 0, 1, 1, 0, 0, -1, -1];
  if (side) blob(Array.from({ length: 17 }, (_, i) => [13 + i, 5 + (wave[i] || 0) - (i > 12 ? 1 : 0), 12 + (wave[i] || 0) - (i > 13 ? i - 12 : 0), Hh]));
  else if (!back) blob(Array.from({ length: 17 }, (_, i) => [12 + i, 5 + (wave[i] || 0), 22 - (wave[i] || 0), Hh]));
  // ---- 다리 · 유리 구두 ----
  const leg = (x, y1, dx) => { const rows = []; for (let y = 34; y <= y1; y++) { const k = Math.round(dx * (y - 34) / Math.max(1, y1 - 34)); rows.push([y, x + k, x + 2 + k, SK]); } blob(rows); for (const [y, x0] of rows) p(x0 + 2, y, sk); };
  const shoe = (x, y, sv) => { blob([[y, x + 1, x + (sv ? 4 : 3), T], [y + 1, x, x + (sv ? 5 : 3), D]]); p(x + 1, y, X); p(x + 2, y + 1, M); };
  if (side) { if (!walk) { leg(11, 38, 0); leg(13, 38, 0); shoe(10, 39, true); shoe(12, 39, true); } else { leg(13, 38, -3 * walk); shoe(9 - 3 * walk + 3, 39, true); leg(13, 37, 3 * walk); shoe(12 + 3 * walk, 38, true); } }
  else { const lu = fr === 1 && !ph ? 2 : 0, ru = fr === 2 ? 2 : 0; leg(10, 38 - lu, 0); leg(15, 38 - ru, 0); shoe(9, 39 - lu); shoe(15, 39 - ru); }
  // ---- 치마: 겹겹이 비치는 튤 (아래로 갈수록 밝아짐) + 별가루 ----
  const sx = side ? 14 : 13.5, sw = walk * (side ? 1 : 0), wd = side ? [4, 5, 6, 7, 7, 8, 8] : [5, 6, 7, 8, 9, 9, 10], K = [d, D, D, D, t, T, T];
  blob(wd.map((n, i) => [30 + i, Math.ceil(sx - n - (sw > 0 ? 0 : 0)), Math.floor(sx + n), K[i]])); { const x0 = Math.ceil(sx - wd[6]), x1 = Math.floor(sx + wd[6]); for (let x = x0; x <= x1; x += 4) { r(x, 37, 2, 1, T); p(x - 1, 37, CWK); p(x + 2, 37, CWK); r(x, 38, 2, 1, CWK); } r(x0 + 1, 35, x1 - x0 - 1, 1, X); }
  for (const [x, y, k] of side ? [[11, 32, M], [16, 33, X], [13, 34, M], [18, 34, X], [9, 34, X]] : [[8, 33, X], [11, 32, M], [14, 34, M], [17, 32, X], [19, 34, M], [6, 34, M], [21, 33, X]]) { p(x, y, k); }
  // ---- 윗옷 ----
  blob(side ? [[24, 11, 16, SK], [25, 11, 17, D], [26, 11, 17, D], [27, 11, 16, D], [28, 11, 16, D], [29, 11, 16, X]] : [[24, 9, 18, back ? SK : SK], [25, 9, 18, D], [26, 9, 18, D], [27, 10, 17, D], [28, 10, 17, D], [29, 10, 17, X]]);
  if (side) { r(11, 25, 1, 4, d); p(16, 26, M); } else if (back) { r(13, 25, 2, 4, d); for (const y of [25, 27]) { p(12, y, X); p(15, y, X); } } else { r(13, 25, 2, 1, SK); p(12, 25, X); p(15, 25, X); r(13, 26, 2, 1, M); r(9, 26, 1, 2, d); r(18, 26, 1, 2, d); r(12, 24, 4, 1, sk); }
  // ---- 팔: 봉긋한 비침 소매 → 맨팔 → 별 팔찌 ----
  if (ph) { const up = [[24, 6, 8, T], [25, 5, 8, T], [26, 5, 8, SK], [27, 6, 9, SK], [28, 7, 11, SK], [29, 9, 11, sk]]; blob(up); blob(cwMir(up)); orn(11, 26, 6, 5, 0, '#5a5fae'); r(12, 27, 4, 3, fr ? '#bfe4ff' : '#9fe8ff'); r(10, 29, 1, 1, SK); r(17, 29, 1, 1, SK); }
  else if (side) { const rows = []; for (let i = 0; i < 9; i++) { const k = Math.round(walk * i / 3); rows.push([24 + i, 12 + k, 14 + k, i < 3 ? T : i === 7 ? M : SK]); } blob(rows); }
  else { const A1 = [[24, 6, 8, T], [25, 5, 8, T], [26, 5, 8, t], [27, 6, 7, SK], [28, 6, 7, SK], [29, 5, 7, SK], [30, 5, 6, SK], [31, 5, 6, M], [32, 5, 6, SK]]; blob(A1); blob(cwMir(A1)); }
  // ---- 머리 · 달 티아라 ----
  if (side) {
    orn(5, 4, 18, 18, 6, Hh); orn(13, 11, 9, 11, 3, SK); r(13, 11, 9, 3, SK); r(22, 16, 1, 2, SK); r(13, 10, 9, 2, Hh); r(18, 12, 3, 1, Hh); r(20, 13, 2, 1, Hh); r(5, 10, 9, 12, Hh); r(13, 12, 2, 8, Hh); p(15, 12, Hh); r(8, 6, 6, 1, hl); r(7, 7, 2, 1, hl); r(6, 12, 1, 7, Hd); r(10, 14, 1, 8, Hd);
    r(17, 14, 3, 5, '#1b1418'); r(17, 17, 3, 2, L.EY || '#6f6ad0'); p(17, 14, X); p(17, 15, X); r(16, 13, 4, 1, CWK); p(17, 20, '#ff9fb8'); p(21, 20, '#d0406a');
    r(9, 9, 1, 1, M); p(8, 10, M); p(9, 10, X); p(10, 10, M); p(9, 11, M); // 별 핀
    orn(14, 2, 4, 3, 1, M); r(15, 2, 2, 2, CWK); r(15, 2, 2, 1, '#a0e4ff'); r(12, 5, 8, 1, m); // 달 티아라
  } else if (back) {
    orn(5, 4, 18, 18, 6, Hh); blob(Array.from({ length: 16 }, (_, i) => [15 + i, 6 + (wave[i] || 0), 21 - (wave[i] || 0), Hh])); r(6, 14, 16, 6, Hh); r(9, 6, 6, 1, hl); r(8, 7, 2, 1, hl); for (const x of [9, 13, 17]) for (let y = 12; y < 29; y++) p(x + (wave[(y - 12) % 16] || 0), y, Hd);
    for (const [x, y] of [[8, 12], [19, 14], [11, 18], [17, 22]]) { p(x, y, M); p(x + 1, y, X); }
    { const w2 = W0.map(([y, x0, x1, k]) => [y + 2, x0, Math.min(8, x1), k]); wing(w2); wing(cwMir(w2)); } r(12, 4, 4, 1, m);
  } else {
    orn(5, 4, 18, 18, 6, Hh); orn(7, 11, 14, 11, 3, SK); r(7, 11, 14, 3, SK);
    r(7, 10, 14, 2, Hh); r(7, 12, 5, 1, Hh); r(7, 13, 3, 1, Hh); r(16, 12, 5, 1, Hh); r(18, 13, 3, 1, Hh); r(5, 11, 2, 12, Hh); r(21, 11, 2, 12, Hh); p(7, 14, Hh); p(20, 14, Hh); r(9, 6, 6, 1, hl); r(8, 7, 2, 1, hl); r(5, 13, 1, 9, Hd); r(22, 13, 1, 9, Hd); // 가르마 앞머리
    cwFace(q, Object.assign({}, L, { EY: L.EY || '#6f6ad0' }), 11, ph, fr); if (!ph) { r(8, 13, 4, 1, CWK); r(16, 13, 4, 1, CWK); }
    r(8, 6, 12, 1, m); blob([[1, 12, 14, M], [2, 11, 12, M], [3, 11, 12, M], [4, 11, 16, M], [5, 12, 15, M]]); r(16, 3, 1, 1, M); g.clearRect(13, 2, 3, 2); g.clearRect(15, 1, 2, 1); p(14, 2, '#a0e4ff'); p(12, 1, '#fff6c8'); p(11, 3, '#fff6c8'); p(9, 5, X); p(18, 5, X); p(8, 6, X); p(19, 6, X); // 초승달 티아라
    p(5, 9, M); p(4, 10, M); p(5, 10, X); p(6, 10, M); p(5, 11, M); // 별 핀
    p(6, 23, M); p(21, 23, M);
  }
  // 별가루
  for (const [x, y] of fr === 1 ? [[2, 31], [25, 9]] : fr === 2 ? [[25, 31], [2, 8]] : [[3, 32], [24, 32]]) if (!side || x < 9) { p(x, y, M); }
  return c;
}

// ---------- 보리 짝 옷 ----------
export const BF = { F: '#d9822b', f: '#9c5418', m: '#fbeedd', E: '#1b1418' };
export const BLEG = { A: [[5, 15], [9, 16], [17, 16], [21, 15]], B: [[6, 16], [8, 15], [18, 15], [20, 16]] };
/** 앉은 보리 얼굴 (안쪽에 검은 선 없음). dy = 아래로 */
function bfSit(q, dy, T) {
  const { r, p, rf } = q, { m, E } = BF;
  r(5, 9 + dy, 3, 3, E); r(16, 9 + dy, 3, 3, E); p(5, 9 + dy, '#ffffff'); p(16, 9 + dy, '#ffffff');
  rf(8, 11 + dy, 8, 4, 2, m); r(11, 11 + dy, 2, 1, CWK); r(11, 12 + dy, 2, 1, '#5a4a52');
  if (T) { r(10, 13 + dy, 4, 1, CWK); r(11, 14 + dy, 2, 3, '#ff7b8a'); r(11, 16 + dy, 2, 1, '#e0606e'); } else { p(10, 13 + dy, CWK); p(13, 13 + dy, CWK); r(11, 14 + dy, 2, 1, CWK); }
}
/** 참돔 보리: 물고기 탈 + 통통한 몸통 + 부채꼴 꼬리. 발만 보리 */
export function fishBori(kind) {
  const run = kind === 'runA' || kind === 'runB', q = cosPen(run ? 30 : 24, run ? 20 : 24), { c, r, p, rf, orn, blob } = q, A = kind === 'runA', T = kind === 'sitT';
  const { R, r: Rd, L: LP, W, w, B, F, f } = CWF, fur = BF.F, m = BF.m;
  const fin = rows => { blob(rows); for (const [y, a, b] of rows) for (let x = a + 1; x < b; x += 2) p(x, y, f); };
  if (!run) {
    fin(T ? [[11, 20, 22, F], [12, 19, 23, F], [13, 18, 23, F], [14, 18, 22, F], [15, 18, 21, F], [16, 18, 20, F]] : [[13, 21, 23, F], [14, 19, 23, F], [15, 18, 23, F], [16, 18, 23, F], [17, 18, 22, F], [18, 18, 20, F]]); // 꼬리지느러미 (살랑)
    orn(5, 13, 14, 8, 3, R); rf(8, 14, 8, 7, 2, W); r(9, 17, 6, 1, w); r(9, 20, 6, 1, w); for (const [x, y] of [[6, 16], [17, 15], [6, 19], [17, 18]]) p(x, y, Rd); p(6, 17, B); p(17, 17, B);
    fin([[15, 3, 5, F], [16, 2, 5, F], [17, 3, 5, F]]); // 가슴지느러미
    for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, fur); r(x, 22, 4, 1, m); r(x, 20, 4, 1, F); }
    blob([[0, 11, 12, F], [1, 9, 14, F], [2, 8, 15, F]]); for (const x of [10, 13]) p(x, 2, f); p(11, 1, f); // 볏
    orn(1, 3, 22, 12, 5, R); r(8, 3, 8, 1, Rd); r(5, 4, 3, 1, '#ffb0b4'); p(1, 9, B); p(22, 10, B); p(2, 12, B); p(21, 7, B);
    rf(2, 6, 20, 9, 4, LP); r(6, 6, 12, 1, '#ffd6cc'); rf(3, 7, 18, 8, 4, fur); r(3, 12, 3, 2, m); r(18, 12, 3, 2, m); // 벌린 입 안에서 보리 얼굴
    for (const [x, px] of [[3, 3], [16, 18]]) { orn(x, 1, 5, 4, 1, '#ffffff'); r(px + 1, 2, 2, 2, CWK); p(px + 2, 2, '#ffffff'); r(x + 1, 4, 3, 1, '#dfe6ef'); } // 멍한 물고기 눈
    bfSit(q, 0, T);
  } else {
    fin(A ? [[5, 0, 2, F], [6, 0, 3, F], [7, 0, 4, F], [8, 1, 4, F], [9, 2, 5, F], [10, 2, 5, F], [11, 1, 4, F], [12, 0, 3, F], [13, 0, 2, F]] : [[4, 0, 1, F], [5, 0, 3, F], [6, 0, 4, F], [7, 1, 4, F], [8, 2, 5, F], [9, 2, 5, F], [10, 2, 5, F], [11, 1, 4, F], [12, 0, 3, F], [13, 1, 2, F]]);
    for (const [x, y] of A ? BLEG.A : BLEG.B) { orn(x, y, 3, 3, 0, fur); r(x, y + 2, 3, 1, m); }
    fin([[4, 9, 11, F], [5, 7, 13, F], [6, 6, 15, F], [7, 6, 16, F]]); // 등지느러미
    orn(4, 8, 20, 8, 3, R); r(6, 13, 16, 3, W); r(7, 15, 14, 1, w); r(8, 8, 8, 1, Rd); for (const [x, y] of [[7, 10], [11, 10], [9, 12], [14, 12]]) { p(x, y, Rd); p(x + 1, y + 1, Rd); } p(9, 9, B); p(13, 11, B); p(6, 12, B); fin([[12, 14, 16, F], [13, 12, 16, F], [14, 13, 15, F]]);
    orn(16, 3, 13, 11, 4, R); r(19, 3, 6, 1, Rd); p(17, 8, B); p(18, 11, B); rf(19, 6, 10, 8, 3, LP); rf(20, 7, 9, 6, 2, fur); orn(24, 9, 5, 4, 1, m); rf(20, 7, 8, 6, 2, fur); rf(24, 9, 5, 4, 1, m); r(20, 11, 3, 2, m);
    r(22, 8, 2, 3, BF.E); p(22, 8, '#ffffff'); r(27, 9, 2, 2, CWK); orn(17, 1, 5, 4, 1, '#ffffff'); r(19, 2, 2, 2, CWK); p(20, 2, '#ffffff'); r(18, 4, 3, 1, '#dfe6ef');
  }
  return c;
}
/** 달빛 요정 보리: 초승달 티아라 + 비치는 날개 + 별가루 튤 치마. 귀·얼굴은 보리 그대로 */
export function fairyBori(kind) {
  const run = kind === 'runA' || kind === 'runB', q = cosPen(run ? 30 : 24, run ? 20 : 24), { c, r, p, rf, orn, blob, g } = q, A = kind === 'runA', T = kind === 'sitT';
  const { D, d, T: T1, t, M, m, X, A: WA, a, P, o } = CWY, F = BF.F, f = BF.f, cr = BF.m;
  const wing = rows => { const on = new Set(); for (const [y, x0, x1] of rows) for (let x = x0; x <= x1; x++) on.add(x + ',' + y); for (const k of on) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has((x + dx) + ',' + (y + dy))) p(x + dx, y + dy, o); } for (const [y, x0, x1, k] of rows) r(x0, y, x1 - x0 + 1, 1, k); };
  const ear = (x, y, flip) => { for (let i = 0; i < 6; i++) { const wd = 1 + Math.floor(i * 0.8), xx = flip ? x + 5 - wd : x; r(xx - 1, y + i, wd + 2, 1, CWK); r(xx, y + i, wd, 1, F); if (i > 1) p(flip ? xx + wd - 2 : xx + 1, y + i, f); } };
  /** 초승달 (cx = 왼쪽 끝) */
  const moon = (x, y) => { blob([[y, x + 1, x + 3, M], [y + 1, x, x + 1, M], [y + 2, x, x + 1, M], [y + 3, x + 1, x + 4, M]]); g.clearRect(x + 2, y + 1, 2, 2); p(x + 3, y + 1, '#a0e4ff'); p(x + 1, y, '#fff6c8'); p(x + 1, y + 3, m); };
  if (!run) {
    const W1 = /** @type {any[]} */ (T ? [[12, 1, 3, WA], [13, 0, 4, WA], [14, 0, 5, P], [15, 0, 5, P], [16, 1, 5, WA], [17, 0, 5, P], [18, 0, 4, WA], [19, 1, 3, WA]] : [[14, 0, 3, WA], [15, 0, 4, WA], [16, 0, 5, P], [17, 1, 5, P], [18, 0, 5, WA], [19, 0, 4, P], [20, 1, 3, WA]]);
    wing(W1); wing(W1.map(([y, x0, x1, k]) => [y, 23 - x1, 23 - x0, k])); for (const x of [2, 21]) { p(x, 15, X); p(x, 18, a); }
    orn(5, 13, 14, 8, 3, cr); r(5, 13, 3, 8, F); r(16, 13, 3, 8, F); r(6, 14, 12, 3, D); r(6, 16, 12, 1, d); // 윗옷
    blob([[17, 5, 18, D], [18, 4, 19, t], [19, 3, 20, T1]]); for (let x = 3; x <= 20; x += 3) p(x, 20, T1); for (const [x, y, k] of [[6, 18, M], [10, 19, X], [14, 18, M], [18, 19, M]]) p(x, y, k); r(6, 16, 12, 1, D); r(8, 16, 8, 1, T1); p(5, 16, d); p(18, 16, d); // 윗옷이 얼굴 밑으로 보이게
    for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, F); r(x, 22, 4, 1, cr); } p(8, 22, CWK); p(16, 22, CWK);
    ear(2, 0, false); ear(16, 0, true); orn(1, 4, 22, 11, 4, F); r(3, 10, 4, 4, cr); r(17, 10, 4, 4, cr); rf(7, 10, 10, 5, 2, cr); r(5, 7, 2, 1, cr); r(17, 7, 2, 1, cr);
    r(5, 9, 3, 3, BF.E); r(16, 9, 3, 3, BF.E); p(5, 9, X); p(16, 9, X); r(11, 10, 3, 2, CWK); p(12, 10, '#5a4a52'); p(4, 12, '#ffb3c6'); p(19, 12, '#ffb3c6');
    if (T) { r(10, 13, 4, 1, CWK); r(11, 14, 2, 3, '#ff7b8a'); r(11, 16, 2, 1, '#e0606e'); } else { p(10, 13, CWK); p(13, 13, CWK); r(11, 13, 2, 1, CWK); r(11, 16, 2, 2, M); p(11, 16, '#fff6c8'); } // 별 방울
    r(7, 5, 10, 1, m); p(8, 5, X); p(15, 5, X); moon(10, 1); p(T ? 1 : 22, 2, M); p(T ? 22 : 1, 11, X);
  } else {
    orn(1, 4, 5, 5, 2, F); r(2, 5, 3, 2, cr); for (const [x, y] of A ? BLEG.A : BLEG.B) { orn(x, y, 3, 3, 0, F); r(x, y + 2, 3, 1, cr); }
    orn(4, 8, 20, 8, 3, F); r(6, 13, 16, 3, cr); r(12, 8, 8, 6, D); r(12, 13, 8, 1, d); p(16, 10, M);
    blob([[9, 8, 12, D], [10, 6, 12, D], [11, 5, 12, t], [12, 4, 12, t], [13, 4, 12, T1], [14, 3, 12, T1]]); for (const x of [4, 7, 10]) p(x, 15, T1); for (const [x, y, k] of [[8, 11, M], [6, 13, X], [10, 13, M], [11, 10, X]]) p(x, y, k); // 치마
    wing(A ? [[0, 6, 9, WA], [1, 5, 11, WA], [2, 5, 13, P], [3, 6, 14, P], [4, 7, 15, P], [5, 9, 15, WA], [6, 11, 15, WA], [7, 12, 15, P]] : [[3, 4, 7, WA], [4, 3, 10, WA], [5, 3, 13, P], [6, 4, 14, P], [7, 6, 15, WA], [8, 9, 15, WA], [9, 12, 15, P]]); for (const [x, y] of A ? [[7, 1], [9, 3], [12, 5]] : [[5, 4], [8, 6], [12, 7]]) { p(x, y, X); p(x + 1, y, a); }
    ear(18, 0, false); ear(23, 0, true); orn(17, 3, 12, 10, 4, F); orn(24, 8, 5, 4, 1, cr); rf(17, 3, 12, 10, 4, F); rf(24, 8, 5, 4, 1, cr); r(19, 10, 4, 2, cr); r(22, 6, 2, 3, BF.E); p(22, 6, X); r(27, 8, 2, 2, CWK); p(21, 10, '#ffb3c6');
    r(19, 4, 8, 1, m); moon(21, 0); p(A ? 2 : 1, A ? 14 : 12, M); p(A ? 0 : 3, 11, X);
  }
  return c;
}
