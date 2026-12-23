// ===================== 꾸미기 한 벌 옷 그림 (12/23, 표는 core/costume.js) =====================
// 사용자 「기존 장비를 바꾸는 식이 아니라 진짜 꾸미기 템을 입어서 — 한 벌 세트로만 · 신년한복 희수/보리 · 로봇 희수/보리」
// 희수 28×42(화면 14×21) · 보리 앉음 24×24 · 달리기 30×20 — 원래 몸과 칸·발 위치가 같아서 어디에 그려도 자리가 안 어긋남.
//   한복 희수 = heePaint 의 한복 모양에 색(hb)·아얌(hat 'ayam')·복주머니(bag 'pouch')를 더한 것 (hee2.js heeLook → cosLook) / 로봇 희수·보리 옷 두 벌은 여기서 통째로 그림.
import { mkCanvas } from './sprite.js';
import { shadeHex } from '../core/util.js';

const CK = '#2b1b24';
function cosPen(W, H) {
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

// ---------- 보리 옷 ----------
/** kind: sit/sitT · runA/runB. k: b_hanbok · b_robot */
export function cosBoriPaint(kind, k) {
  const run = kind === 'runA' || kind === 'runB', { c, r, p, rf, orn } = cosPen(run ? 30 : 24, run ? 20 : 24), A = kind === 'runA', T = kind === 'sitT';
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
