// ===================== 커튼 두른 희수 · 커튼 쓴 보리 (1/2, 꾸미기 h_curtain · b_curtain) =====================
// 사용자 「코디 재밌는 거 하나 이쁜 거 하나」 → 재밌는 것. 4장 드레스 투어에서 커튼을 두르고 나왔더니 오빠가 「그게 제일 좋아!」 한 그 커튼 — 커튼봉째 뽑아 와서 어깨 양옆으로 봉이 튀어나오고, 고리가 달랑거리고, 표정이 없음.
// 희수 28×42 · 보리 앉음 24×24 · 달리기 30×20, 자세는 다른 옷과 같음. 붓은 draw/costume.js cosPen, 얼굴은 draw/coswear2.js.
import { cosPen } from './costume.js';
import { BF, BLEG } from './coswear.js';
import { c2Ear, c2Front, c2Pen, c2Side, c2Sit } from './coswear2.js';

const CTN = { K: '#2b1b24', I: '#fff6e0', i: '#f2e0b8', d: '#d3b67e', D: '#a98a52', G: '#ffcf4a', g: '#c98a1c', H: '#fff3b8', T: '#ffb7d2', t: '#e57fa8' };
/** 주름진 천: 줄마다 [y, x0, x1] → 맨 윗줄의 주름을 아래로 벌려 가며 칠함. hem = 밑단 금색 줄 수 */
function cuCloth(q, rows, hem = 2, per = 4) {
  const { blob, p, r } = q, { I, i, d, D, G, g } = CTN, n = rows.length, [, a0, b0] = rows[0], w0 = b0 - a0 + 1;
  blob(rows.map(([y, a, b]) => [y, a, b, I]));
  rows.forEach(([y, a, b], k) => { for (let x = a; x <= b; x++) { const u = Math.floor((x - a) / (b - a + 1) * w0) % per; if (k >= n - hem) { p(x, y, k === n - 1 ? (x % 2 ? G : g) : G); continue; } if (u === per - 1) p(x, y, d); else if (u === per - 2) p(x, y, i); } });
  const top = rows[0]; r(top[1], top[0], w0, 1, i); for (let x = top[1] + 1; x < top[2]; x += per) p(x, top[0], D);
}
/** 커튼봉 한 토막 + 양 끝 장식 */
function cuRod(q, x0, x1, y, L, R) { const { r, p, orn } = q, { K, G, g, H } = CTN; r(x0, y - 1, x1 - x0 + 1, 4, K); r(x0, y, x1 - x0 + 1, 1, G); r(x0, y + 1, x1 - x0 + 1, 1, g); if (L) { orn(x0 - 1, y - 1, 3, 4, 1, G); p(x0 - 1, y, H); p(x0 + 1, y + 2, g); } if (R) { orn(x1 - 1, y - 1, 3, 4, 1, G); p(x1 - 1, y, H); p(x1 + 1, y + 2, g); } }
/** 커튼 고리 */
const cuRing = (q, x, y) => { q.r(x, y, 2, 2, CTN.G); q.p(x + 1, y + 1, CTN.g); q.p(x, y + 1, CTN.g); };
/** 머리에 걸린 고리 (검은 테두리) */
const cuHoop = (q, x, y) => { const { r, p } = q; r(x - 1, y - 1, 5, 5, CTN.K); r(x, y, 3, 3, CTN.G); p(x + 1, y + 1, CTN.K); p(x + 2, y + 2, CTN.g); p(x, y, CTN.H); };
/** 드레스 숍 이름표 */
const cuTag = (q, x, y) => { q.p(x + 1, y - 1, CTN.K); q.orn(x, y, 3, 4, 0, '#ffffff'); q.r(x, y + 1, 3, 1, CTN.t); q.p(x + 1, y + 3, CTN.T); };

export function curtainPaint(L, dir, fr) {
  const q = cosPen(28, 42), { c, r, p, orn, blob } = q, side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { K, I, i, D, G, g, H, T, t } = CTN, { Hh, Hd, S: SK, s: sk } = L;
  const foot = (x, y, sv) => { r(x - 1, y - 1, 4, 1, K); r(x, y - 1, 2, 1, SK); orn(x, y, sv ? 4 : 3, 2, 0, '#fff0e0'); r(x, y + 1, sv ? 4 : 3, 1, '#e6bfa8'); };
  if (side) {
    foot(walk ? 12 + 4 * walk : 14, 39, true); if (walk) foot(12 - 3 * walk, 39, true);
    // 바닥에 끌리는 커튼 자락
    const w = Math.abs(walk), rows = []; for (let y = 24; y <= 38; y++) { const k = y - 24, a = 9 - Math.round(k * 0.28) - (k > 10 ? (k - 10) * 2 : 0) + (k > 11 && w ? 1 : 0), b = 18 + Math.round(k * 0.12) + (k > 9 && walk > 0 ? 1 : 0); rows.push([y, Math.max(0, a), b]); } cuCloth(q, rows);
    r(17, 27, 2, 1, SK); r(16, 28, 3, 1, SK); p(16, 27, K); p(19, 27, K); p(19, 28, K); r(16, 29, 3, 1, D); // 커튼을 여민 손
    c2Side(q, L, '#6a4038', false); r(17, 14, 3, 1, SK); r(16, 13, 4, 1, SK); r(16, 15, 5, 1, K); p(20, 13, SK); r(18, 12, 3, 1, Hh); p(19, 20, '#b0506a'); r(20, 20, 2, 1, '#b0506a');
    orn(12, 22, 5, 5, 2, G); r(13, 23, 3, 3, g); r(13, 23, 2, 2, G); p(13, 23, H); cuRing(q, 9, 23); cuRing(q, 18, 24); cuTag(q, 5, 25); // 봉 끝이 이쪽을 봄
    cuHoop(q, 7, 11); return c;
  }
  const lu = fr === 1 && !ph ? 1 : 0, ru = fr === 2 ? 1 : 0; foot(10, 39 - lu); foot(15, 39 - ru);
  const HW = [10, 10, 9, 9, 9, 10, 10, 10, 10, 11, 11, 11, 11, 12, 12], sw = y => y > 34 ? walk : 0, rows = HW.map((n, k) => [24 + k, 14 - n + sw(24 + k), 13 + n + sw(24 + k)]);
  if (back) {
    cuCloth(q, rows); cuRod(q, 1, 26, 23, true, true); for (const x of [4, 22]) cuRing(q, x, 25);
    orn(5, 4, 18, 18, 6, Hh); r(5, 14, 18, 8, Hh); blob(Array.from({ length: 11 }, (_, k) => [17 + k, 6 + (k > 7 ? k - 7 : 0), 21 - (k > 7 ? k - 7 : 0), Hh])); r(6, 14, 16, 5, Hh); for (const x of [9, 13, 17]) r(x, 14, 1, 11, Hd); r(9, 6, 6, 1, L.Hl || '#5a4650'); r(8, 7, 2, 1, L.Hl || '#5a4650'); cuHoop(q, 18, 9); cuTag(q, 3, 28); return c;
  }
  cuCloth(q, rows);
  // 가운데 여민 자리: 아래로 갈수록 벌어져 분홍 드레스가 살짝 보임
  for (let y = 28; y <= 38; y++) { const n = y < 33 ? 0 : y < 36 ? 1 : 2, x = 13 + sw(y); if (!n) { p(x, y, D); p(x + 1, y, CTN.d); continue; } r(x - n, y, 2 + n * 2, 1, K); r(x - n + 1, y, n * 2, 1, y > 36 ? '#ffffff' : n > 1 && y % 2 ? t : T); }
  if (ph) { orn(11, 28, 6, 5, 0, '#6b5a8a'); r(12, 29, 4, 3, fr ? '#bfe4ff' : '#9fe8ff'); for (const x of [9, 17]) { orn(x, 30, 2, 2, 0, SK); p(x, 31, sk); } }
  else { for (const x of [11, 15]) { orn(x, 28, 2, 2, 0, SK); r(x, 29, 2, 1, sk); } } // 안에서 꼭 쥔 두 손
  c2Front(q, L, ph, fr, 22, '#6a4038');
  if (!ph) { r(10, 13, 2, 1, SK); r(16, 13, 2, 1, SK); r(8, 13, 2, 1, Hh); r(8, 14, 3, 1, SK); r(17, 14, 3, 1, SK); r(7, 15, 5, 1, K); r(16, 15, 5, 1, K); } // 반쯤 감은 눈
  r(13, 20, 2, 2, SK); r(12, 20, 4, 1, '#b0506a');
  cuRod(q, 1, 26, 23, true, true); for (const x of [5, 9, 13, 17, 21]) cuRing(q, x, 25); cuTag(q, 21, 30);
  cuHoop(q, 4, 9); return c;
}

/** 커튼 사이 보리: 머리에 커튼봉을 이고 양옆 커튼 사이로 얼굴을 내밂(무대 커튼) · 달릴 땐 커튼이 망토처럼 펄럭 */
export function curtainBori(kind) {
  const q = c2Pen(kind), { c, r, p, rf, orn, blob, run, A, T } = q, { I, i, d, G, g, K, H } = CTN, F = BF.F, m = BF.m;
  if (!run) {
    orn(5, 13, 14, 8, 3, m); r(5, 13, 3, 8, F); r(16, 13, 3, 8, F); for (const x of [6, 14]) { orn(x, 20, 4, 3, 1, F); r(x, 22, 4, 1, m); p(x + 2, 22, K); }
    c2Ear(q, 3, 0, false); c2Ear(q, 15, 0, true); rf(1, 4, 22, 12, 6, K); rf(2, 5, 20, 10, 5, F); r(4, 9, 16, 5, F); c2Sit(q, T);
    for (const M of [0, 1]) { // 묶어 놓은 커튼 두 쪽
      const u = (x, n) => M ? 24 - x - n : x, W = [[5, 1, 3], [6, 1, 3], [7, 1, 3], [8, 1, 2], [9, 1, 2], [10, 1, 2], [11, 1, 2], [12, 1, 2], [13, 1, 3], [14, 1, 3], [15, 1, 2], [16, 1, 2], [17, 1, 3], [18, 1, 4], [19, 1, 5], [20, 1, 5], [21, 1, 5]];
      blob(W.map(([y, a, b]) => M ? [y, 23 - b, 23 - a, I] : [y, a, b, I])); for (const [y, , b] of W) { p(u(2, 1), y, i); if (b > 2) p(u(3, 1), y, d); if (b > 4) p(u(5, 1), y, d); } r(u(1, 5), 21, 5, 1, G); for (const x of [2, 4]) p(u(x, 1), 21, g);
      r(u(1, 2), 15, 2, 2, G); r(u(1, 2), 16, 2, 1, g); p(u(3, 1), 15, K); p(u(3, 1), 16, K); p(u(1, 1), 15, H); // 묶는 끈
    }
    cuRod(q, 1, 22, 3, true, true); for (const x of [3, 19]) cuRing(q, x, 5); r(10, 2, 4, 1, K); // 커튼봉
  } else {
    orn(1, 4, 5, 5, 2, F); r(2, 5, 3, 2, m); for (const [x, y] of A ? BLEG.A : BLEG.B) { orn(x, y, 3, 3, 0, F); r(x, y + 2, 3, 1, m); }
    orn(4, 8, 20, 8, 3, F); r(6, 13, 16, 3, m);
    const R = A ? [[5, 9, 18], [6, 6, 19], [7, 3, 19], [8, 1, 19], [9, 0, 18], [10, 0, 18], [11, 2, 17], [12, 6, 16]] : [[7, 9, 19], [8, 6, 19], [9, 4, 19], [10, 2, 18], [11, 0, 18], [12, 0, 17], [13, 1, 12]];
    blob(R.map(([y, a, b]) => [y, a, b, I])); for (const [y, a, b] of R) { p(a, y, G); p(a + 1, y, y % 2 ? g : G); if (y % 2) for (let x = a + 3; x < b - 1; x++) p(x, y, x % 5 ? i : d); }
    c2Ear(q, 18, 0, false); c2Ear(q, 23, 0, true); orn(17, 3, 12, 10, 4, F); orn(24, 8, 5, 4, 1, m); r(24, 8, 1, 3, m); r(23, 9, 1, 2, m); r(20, 10, 4, 2, m); r(22, 7, 2, 3, BF.E); p(22, 7, '#ffffff'); r(27, 8, 2, 2, K); p(22, 5, m); p(23, 5, m);
    orn(16, 9, 4, 4, 1, G); r(17, 10, 2, 2, g); p(17, 10, H); cuRing(q, 13, A ? 5 : 7); // 봉 끝이 이쪽을 봄
  }
  return c;
}
