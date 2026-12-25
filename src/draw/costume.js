// ===================== 꾸미기 한 벌 옷 그림 (12/23, 표는 core/costume.js) =====================
// 사용자 「기존 장비를 바꾸는 식이 아니라 진짜 꾸미기 템을 입어서 — 한 벌 세트로만 · 신년한복 희수/보리 · 로봇 희수/보리」
// 희수 28×42(화면 14×21) · 보리 앉음 24×24 · 달리기 30×20 — 원래 몸과 칸·발 위치가 같아서 어디에 그려도 자리가 안 어긋남.
//   한복 희수 = heePaint 의 한복 모양에 색(hb)·아얌(hat 'ayam')·복주머니(bag 'pouch')를 더한 것 (hee2.js heeLook → cosLook) / 로봇 희수·보리 옷 두 벌은 여기서 통째로 그림.
import { mkCanvas } from './sprite.js';
import { shadeHex } from '../core/util.js';

const CK = '#2b1b24';
export function cosPen(W, H) {
  const c = mkCanvas(W, H), g = c.getContext('2d');
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0) { g.fillStyle = col; g.fillRect(x, y, w, h); } }, p = (x, y, col) => r(x, y, 1, 1, col);
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, CK); rf(x, y, w, h, rad, col); };
  /** 줄 목록 [y, x0, x1, 색] 을 바깥 테두리와 함께 */
  const blob = rows => { const on = new Set(); for (const [y, a, b] of rows) for (let x = a; x <= b; x++) on.add(x + ',' + y); for (const k of on) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has((x + dx) + ',' + (y + dy))) p(x + dx, y + dy, CK); } for (const [y, a, b, col] of rows) r(a, y, b - a + 1, 1, col); };
  return { c, g, r, p, rf, orn, blob };
}
/** 희수 생김새 L 에 옷을 입힘 (한복: 색·모자·주머니) */
export function cosLook(L, k) {
  if (k === 'h_hanbok') Object.assign(L, { hat: 'ayam', cloth: 'hanbok', shoe: 'slipon', bag: 'pouch', C: '#d63a5c', c: '#a8274a', W: '#d63a5c', w: '#a8274a', O: '#ff8fb0', o: '#ffe27a', G: '#e8414f', g: '#ffd84a', GL: null, gl: null,
    hb: { J: '#fff6e2', j: '#e9d9b8', S: ['#fff6e2', '#fff6e2', '#fff6e2', '#fff6e2', '#ff9fbf', '#d63a5c', '#ffffff'], k: '#d63a5c', K: '#ff7a9c', vest: '#2c4a86', vestd: '#1f3563', fur: '#ffffff', furd: '#dfe6ef', gold: '#ffd84a' } });
  L.cos = k; return L;
}

// ---------- 로봇 희수 ----------
const RB = { M: '#f4f7fc', m: '#ccd6e6', d: '#8d9ab0', J: '#59647a', j: '#434c60', P: '#ff8fc0', q: '#d8619a', S: '#14223c', s: '#24406a', E: '#8af4ff', e: '#35bfe6', R: '#ff5fa2' };
export function robotPaint(L, dir, fr) {
  const { c, r, p, rf, orn, blob } = cosPen(28, 42), side = dir === 'right', back = dir === 'up', ph = dir === 'phone', hd = shadeHex(L.Hh, -0.28);
  const { M, m, d, J, j, P, q, S, s, E, e, R } = RB, walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  /** 머리카락 = 머리색 금속 판 (마디가 있음) */
  const plate = (x, y, w, h) => { orn(x, y, w, h, 2, L.Hh); for (let i = y + 4; i < y + h - 1; i += 5) r(x, i, w, 1, hd); r(x + 1, y + 1, 1, h - 3, L.Hd); };
  const boot = (x, y, sv) => { orn(x, y, sv ? 6 : 5, 4, 1, M); r(x, y + 3, sv ? 6 : 5, 1, e); r(x + 1, y, 3, 1, P); p(x + (sv ? 5 : 4), y + 2, m); };
  const shin = (x, y, h) => { r(x - 1, y, 5, h, CK); r(x, y, 3, h, J); for (let i = 1; i < h; i += 2) r(x, y + i, 3, 1, j); };
  // 뒤에 있는 것: 머리판 · 제트팩
  if (!side && !back) { plate(3, 11, 5, 17); plate(20, 11, 5, 17); }
  if (side) { plate(3, 9, 6, 18); orn(4, 24, 5, 9, 1, d); r(5, 25, 1, 7, '#b7c2d4'); r(5, 33, 3, 2, J); if (fr) { r(5, 35, 3, 2, '#ffb43a'); p(6, 37, '#ff6a3a'); } }
  // 다리
  if (side) { if (!walk) { shin(12, 35, 3); boot(11, 37, true); } else { shin(12 - 3 * walk, 35, 3); boot(10 - 3 * walk, 37, true); shin(13 + 3 * walk, 35, 2); boot(12 + 3 * walk, 36, true); } }
  else { const lu = fr === 1 && !ph ? 2 : 0, ru = fr === 2 ? 2 : 0; shin(9, 35, 3 - lu); shin(16, 35, 3 - ru); boot(8, 37 - lu); boot(15, 37 - ru); }
  // 치마 갑옷
  { const cx = side ? 14 : 13.5, W0 = side ? [5, 6, 7, 7] : [6, 7, 8, 8]; blob(W0.map((w, i) => [32 + i, Math.ceil(cx - w), Math.floor(cx + w), i === 3 ? q : P])); for (const x of side ? [11, 16] : [9, 13, 14, 18]) r(x, 33, 1, 3, i5(x) ? q : '#ffc1dc'); }
  // 몸통
  if (side) { orn(9, 24, 10, 8, 3, M); r(9, 30, 10, 2, m); r(16, 26, 2, 3, R); p(16, 26, '#ffd6e8'); }
  else { orn(8, 24, 12, 8, 3, M); r(8, 30, 12, 2, m); if (!back) { rf(10, 25, 8, 6, 2, m); for (const [y, a, b] of [[26, 11, 12], [26, 15, 16], [27, 11, 16], [28, 12, 15], [29, 13, 14]]) r(a, y, b - a + 1, 1, R); p(11, 26, '#ffe3f0'); p(12, 27, '#ff9cc8'); } }
  // 팔
  const arm = (x, up) => { orn(x, 24, 4, 4, 2, P); p(x + 1, 25, '#ffd0e4'); if (up) return; r(x, 29, 4, 2, CK); r(x + 1, 28, 2, 3, J); orn(x, 31, 4, 3, 1, M); r(x, 33, 4, 1, m); r(x, 35, 1, 1, CK); r(x + 1, 35, 2, 1, J); };
  if (side) { const o = walk * 3; orn(12, 24, 4, 4, 2, P); p(13, 25, '#ffd0e4'); r(12 + Math.round(o / 2), 28, 4, 2, CK); r(13 + Math.round(o / 2), 28, 2, 2, J); orn(12 + o, 30, 4, 3, 1, M); r(12 + o, 32, 4, 1, m); r(13 + o, 33, 2, 1, J); }
  else if (ph) { arm(4, true); arm(20, true); blob([[28, 6, 8, J], [29, 7, 10, M], [30, 8, 11, M]]); blob([[28, 19, 21, J], [29, 17, 20, M], [30, 16, 19, M]]); orn(11, 26, 6, 5, 0, '#30323d'); r(12, 27, 4, 3, fr ? '#bfe4ff' : '#9fe8ff'); p(10, 29, M); p(17, 29, M); }
  else { arm(3); arm(21); }
  if (back) { orn(9, 24, 10, 9, 1, d); r(10, 25, 3, 6, '#b7c2d4'); r(15, 25, 3, 6, '#b7c2d4'); r(13, 25, 2, 8, J); r(10, 34, 3, 1, J); r(15, 34, 3, 1, J); if (fr) { r(10, 35, 3, 2, '#ffb43a'); r(15, 35, 3, 2, '#ffb43a'); p(11, 37, '#ff6a3a'); p(16, 37, '#ff6a3a'); } }
  // 머리: 안테나 · 헬멧 · 귀 · 얼굴 화면
  const ax = side ? 12 : 13; r(ax - 1, 2, 4, 3, CK); r(ax, 2, 2, 3, d); orn(ax - 1, 0, 4, 2, 1, fr ? '#ffd84a' : R); p(ax, 0, '#ffffff');
  if (side) {
    orn(4, 5, 20, 17, 6, M); r(7, 19, 13, 2, m); r(8, 6, 3, 1, '#ffffff'); r(11, 5, 5, 3, P); r(11, 7, 5, 1, q);
    r(13, 9, 11, 11, CK); r(12, 10, 1, 9, CK); r(24, 10, 1, 9, CK); r(13, 10, 11, 9, S); r(14, 10, 9, 1, s); // 옆으로 감싸는 얼굴 화면
    r(18, 12, 3, 5, E); r(18, 15, 3, 2, e); p(18, 12, '#ffffff'); p(18, 13, '#ffffff'); p(20, 16, '#d8fbff'); r(15, 17, 2, 1, R); p(22, 17, E);
    orn(6, 11, 4, 6, 1, P); r(7, 13, 2, 2, E);
  } else if (back) {
    orn(4, 5, 20, 17, 6, M); r(10, 5, 8, 3, P); r(10, 7, 8, 1, q); plate(6, 9, 16, 16); for (const x of [10, 14, 18]) r(x, 10, 1, 14, hd);
    orn(2, 11, 3, 6, 1, P); orn(23, 11, 3, 6, 1, P); r(3, 13, 1, 2, E); r(24, 13, 1, 2, E);
  } else {
    orn(4, 5, 20, 17, 6, M); r(6, 19, 16, 2, m); r(7, 6, 3, 1, '#ffffff'); r(11, 5, 6, 3, P); r(11, 7, 6, 1, q);
    rf(5, 9, 18, 11, 4, CK); rf(6, 10, 16, 9, 3, S); r(8, 10, 12, 1, s); p(7, 11, s);
    if (ph) { r(8, 15, 4, 1, E); r(16, 15, 4, 1, E); r(8, 16, 4, 1, e); r(16, 16, 4, 1, e); }
    else for (const x of [8, 17]) { r(x, 12, 3, 5, E); r(x, 15, 3, 2, e); p(x, 12, '#ffffff'); p(x, 13, '#ffffff'); p(x + 2, 16, '#d8fbff'); }
    r(6, 17, 2, 1, R); r(20, 17, 2, 1, R); r(13, 17, 2, 1, E);
    orn(2, 11, 3, 6, 1, P); orn(23, 11, 3, 6, 1, P); r(3, 13, 1, 2, E); r(24, 13, 1, 2, E);
  }
  return c;
}
const i5 = x => x === 13 || x === 14;

// ---------- 핑크 리본 희수 (12/23 사용자 「살짝 일본풍 리본·프릴 코디 하나 — 이름에 그 두 단어는 없게」) ----------
// 분홍 프릴 블라우스 + 목에 큰 검정 리본 · 허리 높은 레이스 치마(끈 장식) · 검정 스타킹 · 통굽 구두 · 양쪽으로 묶은 머리 + 분홍 리본 · 하트 가방 · 눈 밑 분홍 화장
const RP = { P: '#ffb9d4', q: '#f08fb6', W: '#fff7fb', w: '#efd6e4', B: '#3b2f49', b: '#5d4b73', T: '#4a3b57', t: '#382c44', H: '#ff7fb0', h: '#d9568c', X: '#ff9fc4' };
export function ribbonPaint(L, dir, fr) {
  const { c, r, p, rf, orn, blob } = cosPen(28, 42), side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { P, q, W, w, B, b, T, t, H, h, X } = RP, { Hh, Hd, S: SK, s: sk } = L, mir = rows => rows.map(([y, x0, x1, k]) => [y, 27 - x1, 27 - x0, k]);
  /** 묶은 머리 한 갈래 (왼쪽 기준, sw = 흔들림) */
  const tail = (x, sw) => { const rows = []; for (let y = 7; y <= 22; y++) { const d = y > 14 ? sw : 0; rows.push([y, x + d + (y === 22 ? -1 : 0), x + 2 + d - (y > 20 ? 1 : 0) - (y === 22 ? 1 : 0), Hh]); } return rows; };
  /** 머리 리본 (cx = 매듭) */
  const bow = (cx, cy, A, a, wide) => { const n = wide || 3; blob([[cy - 1, cx - n, cx - 2, A], [cy, cx - n, cx - 1, A], [cy + 1, cx - n, cx - 2, A], [cy - 1, cx + 2, cx + n, A], [cy, cx + 1, cx + n, A], [cy + 1, cx + 2, cx + n, A], [cy, cx, cx, a]]); p(cx - n + 1, cy, a); p(cx + n - 1, cy, a); };
  const boot = (x, y, sv, fl) => { const n = sv ? 5 : 4; blob([[y, x + 1, x + 3, W], [y + 1, x, x + n, B], [y + 2, x, x + n, '#8b7aa6']]); p(sv ? x + 3 : fl ? x + 1 : x + 3, y + 1, H); }; // 통굽 + 작은 리본
  const heart = (x, y) => { blob([[y, x, x + 1, H], [y, x + 4, x + 5, H], [y + 1, x, x + 5, H], [y + 2, x, x + 5, H], [y + 3, x + 1, x + 4, H], [y + 4, x + 2, x + 3, h]]); p(x + 1, y + 1, '#ffffff'); p(x + 2, y + 2, W); p(x + 3, y + 2, W); };
  // ---- 뒤 머리 · 묶은 머리 ----
  if (side) { orn(5, 12, 8, 16, 2, Hh); r(6, 26, 5, 1, Hd); blob(tail(3, -walk)); for (const y of [10, 15, 20]) r(4 - (y > 14 ? walk : 0), y, 1, 3, Hd); }
  else { if (!back) { orn(6, 12, 16, 13, 2, Hh); } blob(tail(1, 0)); blob(mir(tail(1, 0))); r(1, 9, 1, 11, Hd); r(26, 9, 1, 11, Hd); r(2, 12, 1, 4, Hd); r(25, 12, 1, 4, Hd); }
  // ---- 다리 (검정 스타킹) · 통굽 구두 ----
  const leg = (x, y1, dx) => { const rows = []; for (let y = 34; y <= y1; y++) { const o = Math.round(dx * (y - 34) / Math.max(1, y1 - 34)); rows.push([y, x + o, x + 2 + o, T]); } blob(rows); for (const [y, a] of rows) p(a + 2, y, t); r(rows[rows.length - 1][1], y1, 3, 1, W); p(rows[rows.length - 1][1] + 1, y1, w); };
  if (side) { if (!walk) { leg(11, 37, 0); leg(13, 37, 0); boot(10, 38, true); boot(12, 38, true); } else { leg(13, 37, -3 * walk); boot(12 - 3 * walk, 38, true); leg(13, 36, 3 * walk); boot(12 + 3 * walk, 37, true); } }
  else { const lu = fr === 1 && !ph ? 2 : 0, ru = fr === 2 ? 2 : 0; leg(10, 37 - lu, 0); leg(15, 37 - ru, 0); boot(9, 38 - lu); boot(14, 38 - ru, false, true); }
  // ---- 치마: 허리 높은 검정 + 레이스 끝단 ----
  const S0 = side ? 10 : 9, S1 = side ? 17 : 18, sk1 = [[29, 0], [30, 1], [31, 2], [32, 3], [33, 4]].map(([y, k]) => [y, S0 - k, S1 + k, B]); blob([...sk1, [34, S0 - 4, S1 + 4, W]]);
  for (let x = S0 - 4; x <= S1 + 4; x += 2) p(x, 34, w); for (let x = S0 - 3; x <= S1 + 4; x += 3) p(x, 33, W); // 레이스
  for (const k of side ? [2, 5] : [1, 4, 5, 8]) for (let y = 30; y <= 32; y++) p(S0 + k + Math.round((k - (S1 - S0) / 2) * (y - 29) * 0.2), y, b); // 주름
  // ---- 블라우스 ----
  blob(side ? [[24, 11, 16, P], [25, 10, 17, P], [26, 10, 17, P], [27, 10, 17, P], [28, 10, 17, q]] : [[24, 9, 18, P], [25, 8, 19, P], [26, 8, 19, P], [27, 8, 19, P], [28, 9, 18, q]]);
  if (side) { r(15, 29, 1, 3, X); } else if (!back) for (const [x, y] of [[12, 29], [15, 29], [13, 30], [14, 30], [12, 31], [15, 31]]) p(x, y, X); // 끈 장식
  // ---- 소매 (봉긋 → 손목 프릴) ----
  if (ph) { const up = [[24, 6, 7, P], [25, 4, 7, P], [26, 3, 7, P], [27, 4, 8, P], [28, 5, 10, q], [29, 8, 11, W]]; blob(up); blob(mir(up)); }
  else if (side) { const rows = []; for (let i = 0; i < 10; i++) { const o = Math.round(walk * i / 4), y = 24 + i, wd = i === 1 || i === 2 || i === 3 ? 4 : 3; rows.push([y, 12 + o + (wd === 4 ? 0 : 1), 12 + o + 3, i === 4 ? B : i < 6 ? P : i === 6 ? W : i === 9 ? sk : SK]); } blob(rows); }
  else { const A = [[24, 6, 7, P], [25, 4, 7, P], [26, 3, 7, P], [27, 3, 7, q], [28, 4, 6, B], [29, 4, 6, P], [30, 3, 6, W], [31, 4, 6, SK], [32, 4, 6, SK], [33, 5, 6, sk]]; blob(A); blob(mir(A)); }
  // ---- 큰 깃 + 목 리본 / 뒤는 허리 리본 ----
  if (back) { bow(14, 29, H, h, 5); r(13, 31, 1, 3, H); r(15, 31, 1, 3, H); }
  else if (side) { r(14, 24, 4, 1, W); r(16, 25, 2, 1, B); r(15, 26, 3, 1, B); r(16, 27, 2, 1, B); p(15, 26, X); }
  else { r(9, 24, 10, 1, W); for (const x of [8, 10, 17, 19]) p(x, 25, W); for (const m of [0, 1]) { const u = (x, y, n, k) => r(m ? 28 - x - n : x, y, n, 1, k); u(10, 25, 2, B); u(9, 26, 4, B); u(10, 27, 2, B); u(9, 25, 1, CK); u(9, 27, 1, CK); } r(13, 25, 2, 2, X); r(12, 27, 1, 2, B); r(15, 27, 1, 2, B); p(11, 26, b); p(16, 26, b); }
  // ---- 하트 가방 ----
  if (ph) { r(10, 25, 8, 7, CK); r(11, 26, 6, 5, H); r(12, 27, 4, 3, fr ? '#bfe4ff' : '#9fe8ff'); r(11, 24, 1, 2, H); r(16, 24, 1, 2, H); blob([[29, 10, 11, SK], [30, 10, 11, SK]]); blob([[29, 16, 17, SK], [30, 16, 17, SK]]); }
  else if (side) { r(12, 27, 1, 4, b); heart(8, 30); } else if (back) heart(1, 30); else heart(21, 30);
  // ---- 머리 ----
  if (side) {
    orn(5, 4, 18, 18, 5, Hh); orn(13, 11, 9, 11, 3, SK); r(13, 11, 9, 3, SK); r(22, 16, 1, 2, SK); r(13, 10, 9, 3, Hh); for (const x of [14, 17, 20]) p(x, 13, Hh); r(5, 10, 9, 12, Hh); r(13, 13, 2, 9, Hh); r(8, 6, 5, 1, Hd); r(7, 7, 2, 1, Hd); r(6, 12, 1, 7, Hd); r(14, 14, 1, 7, Hd);
    r(17, 14, 3, 5, '#1b1418'); r(17, 17, 3, 2, L.EY || '#6a4038'); p(17, 14, '#ffffff'); p(17, 15, '#ffffff'); r(16, 13, 5, 1, CK); p(20, 12, CK); r(17, 19, 3, 1, '#ff6f9a'); r(19, 20, 2, 1, '#ff9fb8'); p(21, 21, '#d0406a');
    bow(8, 6, H, h, 4); r(7, 8, 1, 2, H); r(9, 8, 1, 2, H);
  } else if (back) {
    orn(5, 4, 18, 18, 5, Hh); orn(6, 17, 16, 10, 2, Hh); r(6, 15, 16, 3, Hh); r(9, 6, 5, 1, Hd); r(8, 7, 2, 1, Hd); for (let x = 7; x < 22; x += 4) r(x, 19, 1, 6, Hd); r(14, 5, 1, 10, Hd);
    bow(5, 6, H, h, 4); bow(22, 6, H, h, 4);
  } else {
    orn(5, 4, 18, 18, 5, Hh); orn(7, 11, 14, 11, 3, SK); r(7, 11, 14, 3, SK);
    r(7, 10, 14, 3, Hh); for (const x of [7, 8, 10, 11, 13, 14, 16, 17, 19, 20]) p(x, 13, Hh); r(5, 10, 2, 13, Hh); r(21, 10, 2, 13, Hh); p(6, 23, Hh); p(21, 23, Hh); r(10, 6, 5, 1, Hd); r(9, 7, 2, 1, Hd); r(5, 12, 1, 9, Hd); r(22, 12, 1, 9, Hd); // 일자 앞머리 + 옆머리
    if (ph) { r(8, 17, 3, 1, '#1b1418'); r(17, 17, 3, 1, '#1b1418'); p(7, 16, CK); p(20, 16, CK); r(8, 18, 3, 1, '#ff6f9a'); r(17, 18, 3, 1, '#ff6f9a'); }
    else for (const [x, fl] of [[8, -1], [17, 1]]) { r(x, 14, 3, 5, '#1b1418'); r(x, 17, 3, 2, L.EY || '#6a4038'); p(x, 14, '#ffffff'); p(x, 15, '#ffffff'); p(x + 2, 18, '#ffe0ea'); r(x - (fl < 0 ? 1 : 0), 13, 4, 1, CK); r(x, 19, 3, 1, '#ff6f9a'); p(fl < 0 ? x - 1 : x + 3, 18, '#ff8fb0'); }
    p(7, 20, '#ff9fb8'); p(20, 20, '#ff9fb8'); r(13, 20, 2, 1, '#d0406a'); if (ph && fr) r(13, 20, 2, 2, '#d0406a');
    bow(5, 6, H, h, 4); bow(22, 6, H, h, 4); for (const x of [4, 6, 21, 23]) r(x, 8, 1, 2, H);
  }
  return c;
}

// ---------- 보리 옷 ----------
/** 핑크 리본 보리 (12/25): 두 귀에 분홍 리본 · 목에 큰 검정 리본 · 분홍 프릴 옷 + 검정 레이스 치마 · 하트 가방 · 눈 밑 분홍 화장 */
function ribbonBori(q, kind) {
  const { c, r, p, rf, orn, blob } = q, run = kind === 'runA' || kind === 'runB', A = kind === 'runA', T = kind === 'sitT', { P, q: q1, W, w, B, b, H, h, X } = RP, F = '#d9822b', f = '#9c5418', m = '#fbeedd', E = '#1b1418';
  const ear = (x, y, flip) => { for (let i = 0; i < 6; i++) { const wd = 1 + Math.floor(i * 0.8), xx = flip ? x + 5 - wd : x; r(xx - 1, y + i, wd + 2, 1, CK); r(xx, y + i, wd, 1, F); if (i > 1) p(flip ? xx + wd - 2 : xx + 1, y + i, f); } };
  const bow = (cx, cy, n, C, k) => { blob([[cy - 1, cx - n, cx - 2, C], [cy, cx - n, cx - 1, C], [cy + 1, cx - n, cx - 2, C], [cy - 1, cx + 2, cx + n, C], [cy, cx + 1, cx + n, C], [cy + 1, cx + 2, cx + n, C], [cy, cx, cx, k]]); p(cx - n + 1, cy, k); p(cx + n - 1, cy, k); };
  if (!run) {
    orn(18, T ? 13 : 14, 5, 5, 2, F); r(19, T ? 14 : 15, 3, 2, m); r(18, 18, 2, 1, H);
    orn(5, 13, 14, 8, 3, P); r(5, 16, 14, 1, q1); blob([[18, 4, 19, B], [19, 3, 20, W]]); for (let x = 3; x <= 20; x += 2) p(x, 19, w); for (let x = 5; x <= 18; x += 3) p(x, 18, b); r(5, 16, 14, 1, P); r(5, 17, 14, 1, q1); for (const x of [6, 17]) p(x, 16, W);
    for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, F); r(x, 22, 4, 1, m); r(x, 20, 4, 1, W); } p(8, 22, CK); p(16, 22, CK);
    ear(2, 0, false); ear(16, 0, true); orn(1, 4, 22, 11, 4, F); r(3, 10, 4, 4, m); r(17, 10, 4, 4, m); rf(7, 10, 10, 5, 2, m); r(5, 7, 2, 1, m); r(17, 7, 2, 1, m);
    r(5, 9, 3, 3, E); r(16, 9, 3, 3, E); p(5, 9, '#ffffff'); p(16, 9, '#ffffff'); r(5, 12, 3, 1, '#ff8fb0'); r(16, 12, 3, 1, '#ff8fb0'); r(11, 10, 3, 2, CK); p(12, 10, '#5a4a52');
    if (T) { r(10, 13, 4, 1, CK); r(11, 14, 2, 2, '#ff7b8a'); } else { p(10, 13, CK); p(13, 13, CK); r(11, 13, 2, 1, CK); }
    r(8, 15, 3, 3, B); r(13, 15, 3, 3, B); r(11, 16, 2, 1, X); r(11, 17, 2, 1, h); p(8, 16, b); p(15, 16, b); if (!T) r(11, 15, 2, 1, CK); // 목 리본
    bow(4, 4, 3, H, h); bow(19, 4, 3, H, h);
  } else {
    orn(1, 4, 5, 5, 2, F); r(2, 5, 3, 2, m); r(4, 9, 2, 1, H);
    for (const [x, y] of A ? [[5, 15], [9, 16], [17, 16], [21, 15]] : [[6, 16], [8, 15], [18, 15], [20, 16]]) { orn(x, y, 3, 3, 0, F); r(x, y + 2, 3, 1, m); r(x, y, 3, 1, W); }
    orn(4, 8, 20, 8, 3, F); r(6, 13, 16, 3, m); r(12, 8, 9, 6, P); r(12, 13, 9, 1, q1); r(20, 9, 1, 5, W);
    blob([[8, 8, 12, B], [9, 7, 12, B], [10, 6, 12, B], [11, 5, 12, B], [12, 5, 12, B], [13, 4, 12, W], [14, 4, 12, W]]); for (let x = 4; x <= 12; x += 2) p(x, 14, w); for (const [x, y] of [[8, 10], [7, 12], [10, 9], [10, 11]]) p(x, y, b); for (const x of [6, 9, 12]) p(x, 12, W);
    blob([[10, 14, 15, H], [10, 17, 18, H], [11, 14, 18, H], [12, 15, 17, H], [13, 16, 16, h]]); p(14, 10, '#ffffff'); // 하트 가방
    ear(18, 0, false); ear(23, 0, true); orn(17, 3, 12, 10, 4, F); orn(24, 8, 5, 4, 1, m); rf(17, 3, 12, 10, 4, F); rf(24, 8, 5, 4, 1, m); r(19, 10, 4, 2, m);
    r(22, 6, 2, 3, E); p(22, 6, '#ffffff'); r(21, 9, 3, 1, '#ff8fb0'); r(27, 8, 2, 2, CK); bow(17, 3, 3, H, h); bow(21, 13, 2, B, X);
  }
  return c;
}
/** kind: sit/sitT · runA/runB. k: b_hanbok · b_robot · b_ribbon (참돔·달빛 요정은 draw/coswear.js) */
export function cosBoriPaint(kind, k) {
  const run = kind === 'runA' || kind === 'runB', q = cosPen(run ? 30 : 24, run ? 20 : 24), { c, r, p, rf, orn } = q, A = kind === 'runA', T = kind === 'sitT';
  if (k === 'b_ribbon') return ribbonBori(q, kind);
  if (k === 'b_robot') {
    const { M, m, d, J, j, P, S, s, E, e, R } = RB, F = '#f09a3e', f = '#c06a1c';
    const ear = (x, flip) => { for (let i = 0; i < 6; i++) { const w = 1 + Math.floor(i * 0.8), xx = flip ? x + 5 - w : x; r(xx - 1, i, w + 2, 1, CK); r(xx, i, w, 1, F); if (i > 1 && i < 5) p(flip ? xx + w - 2 : xx + 1, i, E); } };
    if (!run) {
      // 용수철 꼬리 + 전구
      r(19, 15, 3, 1, CK); r(19, 17, 4, 1, CK); r(20, 16, 3, 1, d); r(20, 14, 2, 1, d); orn(20, 11, 3, 3, 1, T ? '#ffd84a' : R); p(20, 11, '#ffffff');
      orn(5, 13, 14, 8, 3, M); r(5, 18, 14, 3, m); r(5, 15, 2, 5, F); r(17, 15, 2, 5, F); r(5, 14, 14, 1, P); r(10, 14, 4, 2, '#ffd84a'); // 목걸이
      r(10, 17, 4, 2, R); r(11, 19, 2, 1, R); p(10, 17, '#ffd6e8'); // 하트
      for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, F); r(x, 22, 4, 1, e); r(x, 20, 4, 1, M); }
      ear(2, false); ear(16, true); orn(1, 4, 22, 11, 4, F); r(9, 4, 6, 3, M); r(9, 6, 6, 1, m); p(2, 9, f); p(21, 9, f); r(1, 8, 1, 3, d); r(22, 8, 1, 3, d);
      rf(3, 7, 18, 7, 3, CK); rf(4, 8, 16, 6, 2, S); r(6, 8, 12, 1, s);
      r(6, 9, 3, 3, E); r(15, 9, 3, 3, E); p(6, 9, '#ffffff'); p(15, 9, '#ffffff'); r(6, 11, 3, 1, e); r(15, 11, 3, 1, e); r(4, 12, 1, 1, R); r(19, 12, 1, 1, R); r(11, 10, 2, 1, E); p(10, 12, E); p(13, 12, E); r(11, 12, 2, 1, e);
      if (T) { r(11, 13, 2, 3, R); r(11, 15, 2, 1, '#d8397c'); }
    } else {
      r(2, 9, 3, 1, CK); r(1, 7, 4, 1, CK); r(2, 8, 2, 1, d); r(2, 6, 2, 1, d); orn(1, 3, 3, 3, 1, A ? '#ffd84a' : R); p(1, 3, '#ffffff');
      for (const [x, y] of A ? [[5, 15], [9, 16], [17, 16], [21, 15]] : [[6, 16], [8, 15], [18, 15], [20, 16]]) { r(x - 1, y - 1, 5, 4, CK); r(x, y - 1, 3, 2, J); r(x, y + 1, 3, 1, M); r(x, y + 2, 3, 1, e); }
      orn(4, 8, 20, 8, 3, M); r(5, 13, 18, 3, m); r(6, 8, 6, 5, F); r(6, 12, 6, 1, f); r(13, 9, 1, 6, d); r(9, 10, 2, 2, R); r(14, 8, 2, 7, P); p(8, 14, j); p(18, 14, j);
      { const e2 = (x, flip) => { for (let i = 0; i < 6; i++) { const w = 1 + Math.floor(i * 0.8), xx = flip ? x + 5 - w : x; r(xx - 1, i, w + 2, 1, CK); r(xx, i, w, 1, F); if (i > 1 && i < 5) p(flip ? xx + w - 2 : xx + 1, i, E); } }; e2(18, false); e2(23, true); }
      orn(17, 3, 12, 10, 4, F); r(20, 3, 5, 2, M); rf(20, 5, 10, 7, 3, CK); rf(21, 6, 8, 5, 2, S); r(22, 6, 6, 1, s); r(24, 7, 2, 3, E); p(24, 7, '#ffffff'); r(24, 9, 2, 1, e); p(28, 9, E); p(22, 10, R); orn(17, 6, 2, 3, 0, d);
    }
    return c;
  }
  // 신년 한복 보리: 다홍 털배자 + 색동 소매 + 작은 갓 + 복주머니
  const F = '#d9822b', f = '#9c5418', w0 = '#fbeedd', V = '#d63a5c', v = '#a8274a', J0 = '#fff6e2', FR = '#ffffff', G = '#ffd84a', K0 = '#1c1a26', K1 = '#3d3a52';
  const ear = (x, y, flip) => { for (let i = 0; i < 6; i++) { const w = 1 + Math.floor(i * 0.8), xx = flip ? x + 5 - w : x; r(xx - 1, y + i, w + 2, 1, CK); r(xx, y + i, w, 1, F); if (i > 1) p(flip ? xx + w - 2 : xx + 1, y + i, f); } };
  const SA = ['#ffe27a', '#7ccf5a', '#6fb8ff', '#ff9fcf'];
  if (!run) {
    orn(18, 14, 5, 5, 2, F); r(19, 15, 3, 2, w0);
    orn(4, 13, 16, 9, 3, J0); r(4, 14, 3, 7, V); r(17, 14, 3, 7, V); r(5, 13, 5, 7, V); r(14, 13, 5, 7, V); r(5, 18, 5, 1, v); r(14, 18, 5, 1, v);
    r(10, 14, 1, 7, FR); r(13, 14, 1, 7, FR); r(4, 20, 6, 1, FR); r(14, 20, 6, 1, FR); r(11, 14, 2, 7, J0); p(7, 16, G); p(16, 16, G); p(11, 17, G); p(12, 17, G); // 금박·단추
    for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, SA[0]); r(x, 20, 1, 2, SA[1]); r(x + 1, 20, 1, 2, SA[3]); r(x + 2, 20, 1, 2, SA[2]); r(x, 22, 4, 1, w0); }
    r(11, 18, 2, 1, '#2c4a86'); orn(10, 19, 4, 3, 1, '#2c4a86'); r(11, 20, 2, 1, G); // 복주머니
    ear(1, 1, false); ear(17, 1, true); orn(1, 5, 22, 10, 4, F);
    r(3, 10, 4, 4, w0); r(17, 10, 4, 4, w0); rf(7, 10, 10, 5, 2, w0); r(5, 7, 2, 1, w0); r(17, 7, 2, 1, w0);
    r(5, 9, 3, 3, '#1b1418'); r(16, 9, 3, 3, '#1b1418'); p(5, 9, '#ffffff'); p(16, 9, '#ffffff'); r(11, 10, 3, 2, CK); p(12, 10, '#5a4a52');
    if (T) { r(10, 13, 4, 1, CK); r(11, 14, 2, 3, '#ff7b8a'); r(11, 16, 2, 1, '#e0606e'); } else { p(10, 13, CK); p(13, 13, CK); r(11, 13, 2, 1, CK); }
    r(8, 0, 8, 4, K0); r(9, 0, 1, 4, K1); r(8, 3, 8, 1, V); rf(3, 4, 18, 2, 1, K0); r(5, 4, 14, 1, K1); p(12, 3, G); p(11, 3, G); // 갓
    for (let y = 6; y < 13; y++) { p(3, y, y % 2 ? '#6fb8ff' : V); p(20, y, y % 2 ? '#6fb8ff' : V); } // 갓끈 구슬
  } else {
    orn(1, 4, 5, 5, 2, F); r(2, 5, 3, 2, w0);
    for (const [x, y] of A ? [[5, 15], [9, 16], [17, 16], [21, 15]] : [[6, 16], [8, 15], [18, 15], [20, 16]]) { orn(x, y, 3, 3, 0, F); r(x, y - 1, 3, 2, x > 14 ? SA[A ? 2 : 3] : SA[A ? 0 : 1]); r(x, y + 2, 3, 1, w0); }
    orn(4, 8, 20, 8, 3, F); r(6, 7, 16, 1, CK); r(6, 8, 16, 7, V); r(6, 13, 16, 1, v); r(6, 14, 16, 2, FR); r(6, 8, 1, 7, FR); for (const x of [9, 13, 17]) { p(x, 10, G); p(x + 1, 11, G); } orn(12, 14, 3, 3, 1, '#2c4a86'); p(13, 15, G);
    ear(18, 1, false); ear(23, 1, true); orn(17, 4, 12, 9, 4, F); orn(24, 8, 5, 4, 1, w0); rf(17, 4, 12, 9, 4, F); rf(24, 8, 5, 4, 1, w0); r(19, 10, 4, 2, w0);
    r(22, 7, 2, 3, '#1b1418'); p(22, 7, '#ffffff'); r(27, 8, 2, 2, CK);
    r(20, 0, 6, 3, K0); r(21, 0, 1, 3, K1); r(20, 2, 6, 1, V); rf(16, 3, 14, 2, 1, K0); r(18, 3, 10, 1, K1); p(23, 2, G); for (let y = 5; y < 11; y++) p(19, y, y % 2 ? '#6fb8ff' : V);
  }
  return c;
}
