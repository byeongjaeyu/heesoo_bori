// ===================== 배경 사람들 (12/23 사용자 「가끔 배경에 나오는 사람이 너무 대충 그려져 있음」) =====================
// 손님·하객·여행객·관중을 희수·오빠와 같은 2배 도트(28×42 → 화면 14×21)로 그림. 새 사람 = FOLK 에 한 줄.
//   folkSpr(이름, 보는 쪽, 걸음, 안개) — 보는 쪽 'f' 앞 · 'b' 뒤 · 's' 오른쪽 옆 / 안개 = 멀리 있는 사람(하늘·벽 색을 살짝 섞음)
//   drawFolk(이름, x, 발 y, {v, fr, flip, haze, item}) — 컷신 장면에서 씀 (draw/scenery.js)
import { makeSpr, mkCanvas } from './sprite.js';
import { shadeHex } from '../core/util.js';
import { ctx } from '../sys/dom.js';
import { shadow } from './render.js';

const FK = '#2b1b24', SKN = ['#ffdcc2', '#f4c8a4', '#e0a880', '#c48a62'];
/** h 머리 모양: short·long·bob·pony·bun·perm·bald·cap·bucket·sun(챙 넓은)·beret·bowler / H 머리색 / C 모자색 / t 윗옷 T색 u 속옷 / b pants·skirt·dress·coat B색 / S 피부 번호 / x 덧붙임 */
export const FOLK = {
  shopM: { h: 'short', H: '#2a1c1c', t: 'shirt', T: '#6fa8d8', b: 'pants', B: '#4a5068', x: ['basket'] },
  shopF: { h: 'long', H: '#5a3422', t: 'knit', T: '#f2b04a', b: 'skirt', B: '#8a4a5a', x: ['tote'] },
  granny: { h: 'perm', H: '#8a8494', t: 'vest', T: '#b05a8a', u: '#f4e6f0', b: 'pants', B: '#6a5a7a', x: ['tote'] },
  clerk: { h: 'pony', H: '#2a1c1c', t: 'apron', T: '#ffffff', A: '#e8414f', b: 'pants', B: '#30323d' },
  chef: { h: 'cap', H: '#2a1c1c', C: '#ffffff', t: 'apron', T: '#ffffff', A: '#ff8a3c', b: 'pants', B: '#4a5068' },
  boy: { kid: 1, h: 'cap', H: '#2a1c1c', C: '#3a78c0', t: 'stripe', T: '#7ccf5a', u: '#ffffff', b: 'pants', B: '#3a5a9a', x: ['balloon'] },
  girl: { kid: 1, h: 'pony', H: '#6a3a22', t: 'shirt', T: '#ff9fc4', b: 'skirt', B: '#e8606e', x: ['balloon'] },
  dadF: { h: 'short', H: '#3a2a26', t: 'shirt', T: '#e8dcc4', b: 'pants', B: '#5a7a4a' },
  momF: { h: 'bob', H: '#3a2218', t: 'knit', T: '#ffffff', b: 'skirt', B: '#6fa8d8', x: ['tote'] },
  travM: { h: 'short', H: '#4a3020', t: 'hood', T: '#5a8a5a', b: 'pants', B: '#3a4a6a', x: ['pack', 'case'], K: '#e8a53a' },
  travF: { h: 'sun', H: '#6a3a22', C: '#f4e0b0', t: 'shirt', T: '#ffffff', b: 'skirt', B: '#e07a5a', x: ['case'], K: '#c0506a' },
  crew: { h: 'bun', H: '#2a1c1c', t: 'suit', T: '#2f4f8a', u: '#ffffff', b: 'skirt', B: '#2f4f8a', x: ['scarf', 'case'], K: '#30323d' },
  staff: { h: 'bun', H: '#3a2218', t: 'suit', T: '#5a4a68', u: '#ffffff', b: 'skirt', B: '#5a4a68', x: ['scarf'] },
  pilot: { h: 'cap', H: '#2a1c1c', C: '#26324e', t: 'suit', T: '#26324e', u: '#ffffff', b: 'pants', B: '#26324e', x: ['tie'] },
  bizM: { h: 'short', H: '#1e1a1e', t: 'suit', T: '#4a4e5c', u: '#ffffff', b: 'pants', B: '#4a4e5c', x: ['tie'] },
  gentA: { h: 'short', H: '#2a1c1c', t: 'suit', T: '#2f3a56', u: '#ffffff', b: 'pants', B: '#2f3a56', x: ['bow'] },
  gentB: { h: 'bald', H: '#b8b0b8', t: 'suit', T: '#5a4a44', u: '#fff6e6', b: 'pants', B: '#5a4a44', x: ['tie'] },
  ladyA: { h: 'bun', H: '#3a2218', t: 'dress', T: '#8fb8e8', b: 'dress', B: '#8fb8e8' },
  ladyB: { h: 'long', H: '#5a3422', t: 'dress', T: '#f2a8b8', b: 'dress', B: '#f2a8b8' },
  ladyC: { h: 'perm', H: '#6a6070', t: 'dress', T: '#b89ad8', b: 'dress', B: '#b89ad8' },
  fishA: { h: 'cap', H: '#2a1c1c', C: '#e8414f', t: 'vest', T: '#5a7a4a', u: '#f4e6d0', b: 'pants', B: '#4a5068', x: ['pocket'] },
  fishB: { h: 'bucket', H: '#3a2a26', C: '#f2c04a', t: 'vest', T: '#d8703a', u: '#6fa8d8', b: 'pants', B: '#5a4a3a', S: 1, x: ['pocket'] },
  fishC: { h: 'bucket', H: '#6a6070', C: '#6a8aa8', t: 'vest', T: '#3a6a8a', u: '#ffffff', b: 'pants', B: '#3a3f58', x: ['pocket'] },
  britA: { h: 'bowler', H: '#5a3a24', C: '#26222e', t: 'coat', T: '#4a4452', u: '#ffffff', b: 'pants', B: '#30323d', x: ['tie'] },
  britB: { h: 'bob', H: '#c8783a', t: 'coat', T: '#a8323e', u: '#f4e6d0', b: 'pants', B: '#30323d' },
  parF: { h: 'beret', H: '#4a2a1c', C: '#c8283a', t: 'stripe', T: '#2f3a56', u: '#ffffff', b: 'skirt', B: '#2b2b34', x: ['baguette'] },
  parM: { h: 'beret', H: '#2a1c1c', C: '#2b2b34', t: 'coat', T: '#b08a5a', u: '#ffffff', b: 'pants', B: '#4a4452' },
  itaM: { h: 'short', H: '#1e1a1e', S: 1, t: 'shirt', T: '#ffffff', b: 'pants', B: '#b8a07a', x: ['shades'] },
  itaF: { h: 'long', H: '#2a1814', S: 1, t: 'dress', T: '#f2d04a', b: 'dress', B: '#f2d04a', x: ['shades'] },
  tourM: { h: 'bucket', H: '#c8a04a', C: '#f4f0e4', t: 'shirt', T: '#4ab0a8', b: 'pants', B: '#c8b48a', x: ['camera', 'pack'] },
  tourF: { h: 'sun', H: '#d8b050', C: '#ffffff', t: 'shirt', T: '#e86a8a', b: 'pants', B: '#7a9ac8', x: ['camera'] },
  fanA: { h: 'cap', H: '#2a1c1c', C: '#e8414f', t: 'shirt', T: '#ffffff', u: '#e8414f', b: 'pants', B: '#4a5068', x: ['jersey', 'sticks'] },
  fanB: { h: 'pony', H: '#4a2a1c', t: 'shirt', T: '#ffffff', b: 'pants', B: '#30323d', x: ['jersey', 'sticks'] },
  fanC: { h: 'short', H: '#1e1a1e', t: 'shirt', T: '#e8414f', b: 'pants', B: '#4a5068', x: ['sticks'] },
  fanD: { h: 'long', H: '#2a1c1c', t: 'shirt', T: '#ffd84a', b: 'pants', B: '#4a5068' },
  fanE: { kid: 1, h: 'cap', H: '#2a1c1c', C: '#ffffff', t: 'shirt', T: '#e8414f', b: 'pants', B: '#4a5068', x: ['sticks'] },
  auntie: { h: 'perm', H: '#2a1c1c', t: 'apron', T: '#e8a0b8', A: '#f4e6d0', b: 'pants', B: '#6a5a7a' },
  vet: { h: 'bun', H: '#3a2218', t: 'coat', T: '#ffffff', u: '#4fae9a', b: 'pants', B: '#7cc8b8', x: ['glasses'] },
  groomer: { h: 'pony', H: '#8a4a2a', t: 'apron', T: '#ffffff', A: '#ff9fc4', b: 'pants', B: '#6a5a7a' },
  mil8: { h: 'bun', H: '#6a5a5e', t: 'apron', T: '#7fb08a', A: '#fff2dc', b: 'skirt', B: '#8a5a7a', x: ['glasses'] },
  taxi11: { h: 'cap', H: '#8a8494', C: '#ffb43c', t: 'vest', T: '#3a4a6a', u: '#ffffff', b: 'pants', B: '#3a3f58', x: ['glasses'] },
  juice11: { h: 'cap', H: '#2a1c1c', C: '#ffa62e', t: 'apron', T: '#ffffff', A: '#ff9a2e', b: 'pants', B: '#5a7a4a' },
  hatm11: { h: 'sun', H: '#3a2218', C: '#ffa62e', t: 'apron', T: '#f4e6d0', A: '#ff7ab8', b: 'skirt', B: '#6a5a7a', x: ['glasses'] },
  rent11: { h: 'pony', H: '#2a1c1c', t: 'shirt', T: '#ffa62e', u: '#ffffff', b: 'pants', B: '#30323d', x: ['scarf'] },
  gran11: { h: 'perm', H: '#d8d4e0', t: 'vest', T: '#7c9a5a', u: '#f4e6d0', b: 'pants', B: '#c0508a' },
  mgr12: { h: 'bucket', H: '#6a5e5e', C: '#4f7a4a', t: 'vest', T: '#4f7a4a', u: '#e8525f', b: 'pants', B: '#5a5048', x: ['scarf'] },
  next12: { h: 'short', H: '#2a1e1e', t: 'hood', T: '#3a78b8', b: 'pants', B: '#4a5068', x: ['glasses'] },
  shop12: { h: 'perm', H: '#3a2218', t: 'apron', T: '#c86a5a', A: '#fff2dc', b: 'pants', B: '#5a5a7a', x: ['scarf'] },
  kid12: { kid: 1, h: 'cap', H: '#2a1c1c', C: '#ffd84a', t: 'hood', T: '#ff8a3c', b: 'pants', B: '#4a7a9a' },
  uncle: { h: 'short', H: '#4a4450', t: 'knit', T: '#8a5a3a', b: 'pants', B: '#4a4452', x: ['glasses'] }
};
const FC = {};
/** @param {string} k @param {'f'|'b'|'s'} v @param {number} fr */
export function folkPaint(k, v, fr) {
  const o = /** @type {any} */ (FOLK[k]), W = 28, H = 42, c = mkCanvas(W, H), g = c.getContext('2d'), X = o.x || [], has = n => X.includes(n);
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0 && col) { g.fillStyle = col; g.fillRect(x, y, w, h); } }, p = (x, y, col) => r(x, y, 1, 1, col);
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, FK); rf(x, y, w, h, rad, col); };
  const S = SKN[o.S || 0], s = shadeHex(S, -0.14), Hc = o.H, Hl = shadeHex(Hc, 0.22), T = o.T, Td = shadeHex(T, -0.2), Tl = shadeHex(T, 0.2), B = o.B, Bd = shadeHex(B, -0.22), u = o.u || '#ffffff';
  const side = v === 's', back = v === 'b', w = fr === 1 ? -1 : fr === 2 ? 1 : 0, long = o.t === 'coat', dress = o.b === 'dress', skirt = o.b === 'skirt' || dress;
  // 배낭 (앞·옆에서 뒤쪽)
  if (has('pack') && side) orn(4, 24, 6, 10, 2, '#c8783a');
  // 긴 머리 뒤쪽
  if (!back && o.h === 'long') side ? orn(4, 9, 10, 17, 3, Hc) : orn(4, 9, 20, 17, 3, Hc);
  if (!back && o.h === 'pony') side ? orn(1, 9, 5, 12, 2, Hc) : orn(21, 6, 4, 11, 2, Hc);
  // 다리 · 신발
  const shoe = o.b === 'dress' || o.t === 'dress' ? '#e8dce4' : '#3a3038', lc = skirt ? S : B, ld = skirt ? s : Bd;
  if (side) { const L = (x, y) => { orn(x, 34, 4, y - 34, 0, lc); r(x, 34, 1, y - 34, ld); orn(x, y, 6, 2, 1, shoe); }; if (!w) { L(11, 39); L(14, 39); } else { L(12 - 3 * w, 39); L(13 + 3 * w, 38); } }
  else { const lu = fr === 1 ? 1 : 0, ru = fr === 2 ? 1 : 0; orn(9, 33, 4, 6 - lu, 0, lc); orn(15, 33, 4, 6 - ru, 0, lc); r(12, 33, 1, 6 - lu, ld); r(15, 33, 1, 6 - ru, ld); orn(8, 39 - lu, 5, 2, 1, shoe); orn(15, 39 - ru, 5, 2, 1, shoe); }
  // 몸통
  const bx = side ? 8 : 7, bw = side ? 12 : 14;
  if (dress) { for (let y = 28; y <= 36; y++) { const e = Math.round((y - 28) * 0.45); r(bx - e - 1, y, bw + e * 2 + 2, 1, FK); } for (let y = 28; y <= 35; y++) { const e = Math.round((y - 28) * 0.45); r(bx - e, y, bw + e * 2, 1, y > 34 ? Td : B); } }
  else if (skirt) { orn(bx - 1, 30, bw + 2, 6, 1, B); r(bx - 1, 35, bw + 2, 1, Bd); for (let x = bx + 1; x < bx + bw; x += 4) r(x, 31, 1, 4, Bd); }
  orn(bx, 23, bw, long ? 14 : dress ? 7 : 10, 2, T); r(bx, long ? 36 : dress ? 29 : 32, bw, 1, Td); r(bx + bw - 1, 25, 1, long ? 11 : dress ? 4 : 7, Td);
  if (o.t === 'stripe') for (let y = 25; y < 33; y += 3) r(bx, y, bw, 1, u);
  if (o.t === 'knit') for (let y = 25; y < 32; y += 2) for (let x = bx + 1 + (y % 4 ? 1 : 0); x < bx + bw - 1; x += 3) p(x, y, Tl);
  if (!back && (o.t === 'suit' || o.t === 'coat')) { const cx = side ? 17 : 14; r(cx - 2, 23, 4, 5, u); r(cx - 3, 23, 1, 7, Td); r(cx + 2, 23, 1, 7, Td); if (long && !side) for (const y of [30, 33]) p(16, y, '#ffd84a'); }
  if (!back && o.t === 'vest') { r(side ? 15 : 11, 23, side ? 5 : 6, 10, u); r(side ? 14 : 10, 23, 1, 10, Td); if (!side) r(17, 23, 1, 10, Td); }
  if (o.t === 'apron') { if (!back) { r(side ? 13 : 9, 26, side ? 7 : 10, 10, FK); r(side ? 14 : 10, 26, side ? 6 : 8, 9, o.A); r(side ? 15 : 11, 23, 1, 3, o.A); if (!side) r(16, 23, 1, 3, o.A); r(side ? 15 : 12, 30, 4, 2, shadeHex(o.A, -0.15)); } else { r(bx, 29, bw, 1, o.A); r(12, 30, 4, 3, o.A); } }
  if (o.t === 'hood' && !side) { r(10, 23, 8, 2, Td); if (!back) { p(12, 26, '#ffffff'); p(15, 26, '#ffffff'); } }
  if (has('jersey')) { if (back) { r(11, 26, 3, 5, '#e8414f'); r(15, 26, 2, 5, '#e8414f'); r(12, 27, 1, 1, T); } else r(side ? 16 : 12, 27, 4, 2, '#e8414f'); }
  if (!back && has('tie')) { const cx = side ? 16 : 13; r(cx, 24, 2, 5, '#c8283a'); } if (!back && has('bow')) { r(side ? 15 : 12, 24, 4, 2, '#c8283a'); p(side ? 17 : 14, 24, '#8a1826'); } if (!back && has('scarf')) { r(side ? 14 : 10, 23, side ? 5 : 8, 2, '#e8606e'); r(side ? 17 : 16, 25, 2, 3, '#e8606e'); }
  if (!back && has('pocket')) for (const [x, y] of side ? [[10, 28]] : [[8, 28], [18, 28], [8, 25]]) { r(x, y, 2, 3, Td); r(x, y, 2, 1, FK); }
  if (has('pack') && back) { orn(8, 23, 12, 11, 2, '#c8783a'); r(9, 28, 10, 1, '#8a4a1e'); orn(10, 29, 8, 4, 1, '#e09a5a'); }
  if (has('pack') && !back && !side) { r(9, 23, 2, 8, '#8a4a1e'); r(17, 23, 2, 8, '#8a4a1e'); }
  // 팔 · 손
  const armC = o.t === 'vest' ? u : T, up = has('sticks');
  if (side) { const o1 = Math.round(w * 2); orn(12 - o1, 24, 4, 7, 1, armC); r(12 - o1, 31, 4, 2, S); }
  else if (up) { /* 응원: 머리 다음에 그림 */ }
  else { orn(4, 24, 3, 7, 1, armC); orn(21, 24, 3, 7, 1, armC); r(4, 31, 3, 2, S); r(21, 31, 3, 2, S); }
  // 든 것
  if (has('tote')) { const x = side ? 11 : 20; r(x + 1, 30, 1, 3, FK); r(x + 5, 30, 1, 3, FK); orn(x, 32, 7, 6, 0, '#f4e6d0'); r(x + 2, 34, 3, 2, '#e8606e'); }
  if (has('basket')) { const x = side ? 12 : 19; r(x + 1, 30, 6, 1, FK); orn(x, 32, 8, 5, 0, '#e8414f'); r(x + 1, 31, 2, 2, '#7ccf5a'); r(x + 4, 30, 2, 3, '#ffd84a'); r(x, 34, 8, 1, '#a8222e'); }
  if (has('camera') && !back) { const x = side ? 15 : 11; orn(x, 27, 6, 4, 0, '#30323d'); r(x + 2, 28, 2, 2, '#9fe8ff'); }
  if (has('baguette')) { const x = side ? 17 : 20; r(x, 17, 4, 15, FK); r(x + 1, 18, 2, 13, '#d89a4a'); for (let y = 20; y < 30; y += 3) r(x + 1, y, 2, 1, '#a8682a'); r(x - 1, 27, 6, 6, FK); r(x, 28, 4, 4, '#f4e6d0'); }
  // 머리
  const hx = side ? 5 : 4, hw = side ? 18 : 20;
  if (back) { orn(4, 2, 20, 20, 6, o.h === 'bald' ? S : Hc); if (o.h === 'long') orn(5, 14, 18, 14, 3, Hc); if (o.h === 'bob') orn(4, 12, 20, 10, 2, Hc); if (o.h === 'bald') { r(4, 12, 20, 5, Hc); r(8, 17, 12, 4, S); } if (o.h === 'pony') { orn(11, 8, 6, 17, 2, Hc); r(11, 9, 6, 2, '#ff7ab8'); } if (o.h !== 'long' && o.h !== 'pony' && o.h !== 'bob' && o.h !== 'bald') r(9, 20, 10, 3, S); r(9, 5, 5, 1, Hl); r(8, 6, 2, 1, Hl); }
  else {
    orn(hx, 3, hw, 19, 6, S); if (side) p(23, 13, S);
    const ex = side ? [18] : [8, 18]; for (const x of ex) { r(x, 12, 2, 4, '#1b1418'); p(x, 12, '#ffffff'); } // 작은 눈
    if (has('glasses')) for (const x of ex) { r(x - 1, 11, 4, 1, FK); r(x - 1, 16, 4, 1, FK); r(x - 2, 11, 1, 6, FK); r(x + 3, 11, 1, 6, FK); } if (has('shades')) { r(ex[0] - 1, 12, side ? 5 : 14, 1, FK); for (const x of ex) r(x - 1, 12, 5, 4, '#26222e'); for (const x of ex) p(x, 13, '#8aa0c0'); }
    r(side ? 16 : 6, 17, 2, 1, '#ff9fa8'); if (!side) r(20, 17, 2, 1, '#ff9fa8'); r(side ? 20 : 13, 18, 2, 1, '#c85a62');
    // 앞머리 · 옆머리
    if (o.h === 'bald') { r(hx, 9, 2, 6, Hc); if (!side) r(22, 9, 2, 6, Hc); r(9, 4, 4, 1, '#ffffff'); r(ex[0] - 1, 10, 3, 1, Hc); if (!side) r(17, 10, 3, 1, Hc); }
    else {
      rf(hx, 2, hw, 8, 5, Hc); r(hx, 7, side ? 8 : 3, o.h === 'short' ? 6 : 11, Hc); if (!side) r(21, 7, 3, o.h === 'short' ? 6 : 11, Hc);
      const cut = o.h === 'short' ? [7, 8, 12, 13, 17] : [8, 9, 13, 14, 15, 19]; for (const x of cut) if (x < hx + hw - 1 && x > hx) p(x, 10, Hc);
      if (o.h === 'bob') { r(hx, 9, side ? 8 : 4, 11, Hc); if (!side) r(20, 9, 4, 11, Hc); }
      r(8, 4, 5, 1, Hl); r(7, 5, 2, 1, Hl);
      if (o.h === 'pony') r(side ? 5 : 20, 7, 2, 2, '#ff7ab8');
    }
  }
  if (o.h === 'perm') { for (const [x, y] of back ? [[5, 3], [10, 1], [15, 1], [20, 3], [4, 8], [22, 8], [5, 14], [21, 14], [9, 17], [14, 18], [18, 17], [9, 8], [15, 9]] : side ? [[6, 3], [11, 1], [16, 1], [20, 4], [4, 8], [5, 13], [8, 16], [9, 8]] : [[5, 3], [10, 1], [15, 1], [20, 3], [3, 8], [22, 8], [3, 13], [22, 13]]) { rf(x - 2, y - 2, 6, 6, 3, FK); rf(x - 1, y - 1, 4, 4, 2, Hc); p(x, y, Hl); } }
  if (o.h === 'bun') { orn(side ? 4 : 10, -1 + 1, 8, 5, 2, Hc); r(side ? 5 : 11, 1, 3, 1, Hl); }
  const C = o.C, Cd = C && shadeHex(C, -0.2), Cl = C && shadeHex(C, 0.3);
  if (o.h === 'cap') { orn(hx, 1, hw, 7, 4, C); r(hx + 1, 7, hw - 2, 1, Cd); r(hx + 3, 2, 4, 1, Cl); if (side) { orn(19, 7, 8, 2, 1, Cd); } else if (!back) orn(5, 8, 18, 2, 1, Cd); else { r(11, 6, 6, 2, FK); r(12, 6, 4, 2, Hc); } }
  if (o.h === 'bucket') { orn(hx, 0, hw, 7, 4, C); orn(hx - 2, 6, hw + 4, 3, 1, Cd); r(hx + 3, 1, 5, 1, Cl); r(hx + 1, 5, hw - 2, 1, '#8a6a44'); }
  if (o.h === 'sun') { orn(hx + 2, 0, hw - 4, 6, 4, C); rf(-1, 5, 30, 5, 2, FK); rf(0, 6, 28, 3, 1, C); r(1, 8, 26, 1, Cd); r(hx + 2, 4, hw - 4, 2, '#e8606e'); }
  if (o.h === 'beret') { orn(hx - 1, 0, hw, 6, 3, C); r(hx + 1, 1, 6, 1, Cl); r(hx + 9, 0, 2, 1, FK); r(hx + 1, 6, hw - 4, 1, Cd); }
  if (o.h === 'bowler') { orn(hx + 2, 0, hw - 4, 7, 4, C); orn(hx - 2, 6, hw + 4, 2, 1, C); r(hx + 2, 5, hw - 4, 1, '#6a6072'); r(hx + 5, 1, 4, 1, Cl); }
  if (up && !side) for (const m of [0, 1]) { const x = m ? 24 : 1; orn(x, 19, 3, 9, 1, armC); r(x, 17, 3, 2, S); r(x - 1 + m, 3, 4, 14, FK); r(x + m * 1, 4, 2, 13, m ? '#ffd84a' : '#ff6a74'); r(x + m * 1, 4, 1, 12, '#ffffff'); } // 막대풍선을 든 팔
  return c;
}
/** 멀리 있는 사람: 하늘·벽 색을 a 만큼 섞음 */
export function folkSpr(k, v = 'f', fr = 0, haze = '', a = 0.3) {
  const key = k + v + fr + haze + a; if (FC[key]) return FC[key];
  const c = folkPaint(k, /** @type {any} */ (v), fr); if (haze) { const g = c.getContext('2d'); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = haze; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; }
  const s = /** @type {any} */ (makeSpr(c, 2)); s.kid = FOLK[k].kid ? 0.76 : 1; return (FC[key] = s);
}
/** 장면에 한 사람 (발이 y). o: v 보는 쪽 · walk 걷는 중(시간) · flip 왼쪽 보기 · haze 색 · a 섞는 정도 · bob 숨쉬기 · cut 허리 아래 안 그림(의자·카운터 뒤) */
export function drawFolk(k, x, y, o) {
  o = o || {}; const fr = o.walk != null ? [0, 1, 0, 2][Math.floor(o.walk * 6) % 4] : 0, s = folkSpr(k, o.v || 'f', fr, o.haze || '', o.a), q = s.kid || 1, w = s.W * q, h = s.H * q, b = o.bob != null ? Math.round(Math.max(0, Math.sin(o.bob * 2.2))) * 0.5 : 0;
  x = Math.round(x); y = Math.round(y); if (!o.cut && !o.ns) shadow(x, y, 6 * q);
  ctx.save(); ctx.translate(x, y); if (o.flip) ctx.scale(-1, 1); const n = s.n, ch = o.cut ? n.height * (1 - o.cut) : n.height; ctx.drawImage(n, 0, 0, n.width, ch, -w / 2, -h - b, w, h * ch / n.height); ctx.restore();
  const X = FOLK[k].x || [];
  if (X.includes('case') && !o.cut) folkCase(x + (o.flip ? 1 : -1) * (o.v === 's' ? 9 : 11), y, FOLK[k].K, o.haze, o.a);
  if (X.includes('balloon') && !o.cut && !o.nb) { const bx = x + (o.flip ? -5 : 5), by = y - 30 + Math.round(Math.sin((o.bob || 0) * 1.6) * 1.5), c = k === 'girl' ? '#ff7ab8' : '#ffd84a'; ctx.fillStyle = 'rgba(60,50,70,0.6)'; ctx.fillRect(bx, by + 6, 1, 14); ctx.fillStyle = FK; ctx.beginPath(); ctx.ellipse(bx + 0.5, by, 4.6, 5.6, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(bx + 0.5, by, 3.8, 4.8, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 1.5, by - 3, 1, 1.5); }
}
/** 여행 가방 (2배 도트) */
const CC = {};
function folkCase(x, y, col, haze, a) {
  const key = col + (haze || '') + (a || ''); if (!CC[key]) { const c = mkCanvas(14, 26), g = c.getContext('2d'), r = (X, Y, W, H, k) => { g.fillStyle = k; g.fillRect(X, Y, W, H); }; r(4, 0, 1, 9, FK); r(9, 0, 1, 9, FK); r(4, 0, 6, 2, FK); r(1, 7, 12, 17, FK); r(2, 8, 10, 15, col); r(2, 8, 10, 2, shadeHex(col, 0.25)); r(4, 11, 1, 11, shadeHex(col, -0.25)); r(9, 11, 1, 11, shadeHex(col, -0.25)); r(2, 24, 3, 2, FK); r(9, 24, 3, 2, FK); if (haze) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a || 0.3; g.fillStyle = haze; g.fillRect(0, 0, 14, 26); } CC[key] = makeSpr(c, 2); }
  const s = CC[key]; ctx.drawImage(s.n, Math.round(x - s.W / 2), Math.round(y - s.H), s.W, s.H);
}
