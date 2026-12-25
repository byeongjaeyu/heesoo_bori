// ===================== 에버랜드 네 곳 (12/24 사용자 「맵도 다 이상하고 … 자연스럽게 다 뜯어고쳐」) =====================
// 1장(보랏빛)과 10장(아침·낮·해질녘·밤)이 같은 곳이라 같은 배치를 씀. 예전엔 희수 무릎만 한 집·성·회전목마와 소품을 아무 데나 뿌렸음.
// 규칙: ① 건물은 제 크기(희수 키의 4~5배)로 양옆 가장자리에, 문 앞은 길로 이어짐 ② 가운데 370칸은 비워서 싸울 자리 ③ 나무·등·의자는 줄을 맞춤 ④ 벽은 block(네모)로 — 건물 뒤로 숨지 않게
import { mkCanvas } from './sprite.js';
import { shadeHex } from '../core/util.js';
import { WORLD_H, WORLD_W, dLamp } from './world.js';

const PK = '#2b1b24', PKC = {};
/** 그림 한 장 (이름으로 한 번만). r 칸 · o 테두리 칸 · e 타원 · eo 테두리 타원 */
export function pk(name, w, h, f) {
  if (PKC[name]) return PKC[name]; const c = mkCanvas(w, h), g = c.getContext('2d');
  const r = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); }, o = (x, y, a, b, col) => { r(x - 1, y - 1, a + 2, b + 2, PK); r(x, y, a, b, col); };
  const e = (x, y, rx, ry, col) => { for (let i = -ry; i <= ry; i++) { const q = Math.round(rx * Math.sqrt(Math.max(0, 1 - (i * i) / ((ry + 0.3) * (ry + 0.3))))); r(x - q, y + i, q * 2 + 1, 1, col); } }, eo = (x, y, rx, ry, col) => { e(x, y, rx + 1, ry + 1, PK); e(x, y, rx, ry, col); };
  const ln = (x0, y0, x1, y1, col, t = 1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) r(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t, t, col); };
  /** 기와 지붕: 위 폭 a → 아래 폭 b */
  const roof = (x, y, a, b, hh, col) => { const d = shadeHex(col, -0.18), l = shadeHex(col, 0.22); for (let i = 0; i < hh; i++) { const q = a + (b - a) * i / (hh - 1), L = Math.round(x - q / 2), Q = Math.round(q); r(L - 1, y + i, Q + 2, 1, PK); r(L, y + i, Q, 1, i < 2 ? l : col); if (i % 5 === 4) r(L, y + i, Q, 1, d); else for (let k = (Math.floor(i / 5) % 2) * 4 + 2; k < Q; k += 8) r(L + k, y + i, 1, 1, d); } r(x - a / 2 - 1, y - 1, a + 2, 1, PK); r(x - b / 2 - 1, y + hh, b + 2, 1, PK); };
  /** 줄무늬 차양 */
  const awn = (x, y, wd, c1, c2, hh = 9) => { r(x - 1, y - 1, wd + 2, hh + 1, PK); for (let i = 0; i < wd; i += 6) { const q = Math.min(6, wd - i), k = (i / 6) % 2 ? c2 : c1; r(x + i, y, q, hh - 2, k); r(x + i - 1, y + hh - 2, q + 2, 2, PK); r(x + i, y + hh - 2, q, 2, shadeHex(k, -0.08)); r(x + i + 1, y + hh, q - 2, 1, PK); } r(x, y, wd, 1, '#ffffff'); };
  /** 창문 (box = 아래 꽃 상자) */
  const win = (x, y, a, b, col, box) => { o(x, y, a, b, col); r(x, y, a, 1, '#ffffff'); r(x + Math.floor(a / 2), y, 1, b, PK); r(x, y + Math.floor(b / 2), a, 1, PK); r(x + 1, y + 2, 1, Math.max(1, Math.floor(b / 2) - 3), 'rgba(255,255,255,0.75)'); if (box) { r(x - 2, y + b + 1, a + 4, 4, PK); r(x - 1, y + b + 2, a + 2, 2, '#a8683a'); for (let i = 0; i < a + 2; i += 3) { r(x - 1 + i, y + b, 2, 2, ['#ff6b8a', '#ffd84a', '#ffffff'][(i / 3) % 3]); r(x + i, y + b + 1, 1, 1, '#4f9a3f'); } } };
  const door = (x, y, a, b, col) => { o(x, y, a, b, col); r(x + 1, y + 1, a - 2, 1, shadeHex(col, 0.3)); r(x + 2, y + 3, a - 4, Math.floor(b * 0.4), '#cfeaff'); r(x + a - 3, y + Math.floor(b * 0.62), 2, 2, '#ffd84a'); r(x - 2, y + b, a + 4, 2, '#c8bca8'); r(x - 3, y + b - 1, 1, 3, PK); r(x + a + 2, y + b - 1, 1, 3, PK); };
  f({ r, o, e, eo, ln, roof, awn, win, door, g }); return (PKC[name] = c);
}

// ---------- 건물 ----------
/** 가게 (104×96): 간판 그림 k — gift 선물 · snack 츄러스 · candy 사탕 · ice 아이스크림 · cam 사진관 */
export const kShop = (k, wall, roofC, a1) => pk('shop' + k + wall, 104, 98, ({ r, o, e, eo, roof, awn, win, door, ln }) => {
  r(5, 30, 94, 66, PK); r(6, 31, 92, 64, wall); for (let y = 36; y < 92; y += 7) for (let x = 8 + (y % 2) * 6; x < 94; x += 14) r(x, y, 5, 1, shadeHex(wall, -0.07)); r(6, 88, 92, 7, shadeHex(wall, -0.22)); r(6, 87, 92, 1, PK); r(6, 31, 2, 64, shadeHex(wall, 0.25));
  roof(52, 4, 70, 102, 25, roofC); for (const x of [22, 76]) { o(x, 8, 9, 10, wall); r(x + 2, 10, 5, 6, '#bfe4ff'); roof(x + 4.5, 3, 4, 13, 5, shadeHex(roofC, 0.15)); }
  win(12, 56, 22, 22, '#a8dcf8'); win(70, 56, 22, 22, '#a8dcf8'); door(43, 58, 18, 36, '#a8683a'); awn(8, 44, 88, a1, '#ffffff', 10);
  // 간판
  o(30, 26, 44, 15, '#fff6e0'); r(30, 26, 44, 2, '#ffffff'); r(30, 39, 44, 2, '#e8d4a8');
  if (k === 'gift') { r(16, 68, 8, 8, '#ff7ab8'); r(19, 68, 2, 8, '#ffffff'); r(25, 71, 7, 5, '#7ccf5a'); r(74, 66, 6, 10, '#ffd84a'); r(82, 70, 8, 6, '#b48af0'); o(47, 30, 10, 7, '#ff5a7a'); r(51, 30, 2, 7, '#ffffff'); r(48, 28, 3, 2, '#ff5a7a'); r(53, 28, 3, 2, '#ff5a7a'); }
  if (k === 'snack') { for (const x of [15, 20, 25]) { r(x, 64, 3, 12, '#c8782a'); r(x, 66, 3, 1, '#f0c080'); r(x, 70, 3, 1, '#f0c080'); } r(74, 66, 14, 10, '#e8414f'); for (let i = 0; i < 6; i++) r(75 + i * 2, 62 + (i % 2) * 2, 3, 4, '#ffe9a0'); ln(40, 36, 52, 29, '#a85a1a', 4); ln(52, 37, 64, 30, '#c8782a', 4); }
  if (k === 'candy') { for (const [x, c] of [[17, '#ff7ab8'], [25, '#6fb8ff'], [76, '#ffd84a'], [84, '#7ccf5a']]) { eo(+x, 66, 3, 3, String(c)); r(+x, 70, 1, 7, '#ffffff'); } eo(52, 33, 6, 4, '#ff7ab8'); r(43, 31, 4, 5, '#ff9fcf'); r(58, 31, 4, 5, '#ff9fcf'); r(50, 31, 2, 2, '#ffffff'); }
  if (k === 'ice') { for (const [x, c] of [[17, '#ff9fcf'], [25, '#a8e0c8'], [76, '#c89a6a'], [84, '#fff0b0']]) { eo(+x, 65, 3, 3, String(c)); for (let i = 0; i < 6; i++) r(+x - 2 + i / 2.4, 69 + i, 5 - i / 1.2, 1, '#d89a4a'); } eo(52, 31, 5, 3, '#ff9fcf'); for (let i = 0; i < 5; i++) r(48 + i, 35 + i, 9 - i * 2, 1, '#d89a4a'); }
  if (k === 'cam') { for (const [x, c] of [[14, '#a8dcf4'], [24, '#ffd1e6'], [73, '#ffe08a'], [83, '#b8e8a0']]) { o(+x, 60, 7, 9, '#ffffff'); r(+x + 1, 61, 5, 5, String(c)); } o(43, 29, 18, 9, '#4a4e60'); eo(52, 33, 3, 3, '#8fd8f8'); r(46, 27, 5, 2, '#4a4e60'); r(57, 30, 2, 2, '#e8414f'); }
  r(9, 94, 26, 3, '#4f9a3f'); r(69, 94, 26, 3, '#4f9a3f'); for (let i = 0; i < 8; i++) { r(10 + i * 3, 92, 2, 2, ['#ff6b8a', '#ffd84a', '#ffffff'][i % 3]); r(70 + i * 3, 92, 2, 2, ['#ffd84a', '#ffffff', '#ff6b8a'][i % 3]); }
});
/** 매표소 (48×62) */
export const kTicket = (c) => pk('ticket' + c, 48, 62, ({ r, o, roof, awn }) => { r(6, 22, 36, 39, PK); r(7, 23, 34, 37, '#fff2dc'); roof(24, 3, 6, 44, 18, c); r(24, 0, 1, 4, PK); r(25, 0, 5, 3, '#ffd84a'); o(11, 30, 26, 14, '#6a8fb4'); r(11, 30, 26, 2, '#54779a'); r(20, 34, 8, 8, '#ffdcc2'); r(19, 32, 10, 4, '#3a2218'); r(18, 42, 12, 2, '#ffffff'); r(8, 45, 32, 3, PK); r(9, 45, 30, 2, '#ffffff'); o(15, 51, 18, 6, c); r(18, 53, 12, 2, '#ffffff'); awn(7, 23, 34, c, '#ffffff', 6); });
/** 성 날개 (132×126): 탑 둘 + 성벽. m = 뒤집기 */
export const kCastle = (m) => pk('castle' + m, 132, 126, ({ r, o, win, g, ln }) => {
  if (m) { g.translate(132, 0); g.scale(-1, 1); } const W1 = '#f6e8fb', W2 = '#e4d0f2';
  const tower = (x, y, w, c, fl) => { r(x - 1, y - 1, w + 2, 127 - y, PK); r(x, y, w, 126 - y, W1); r(x + w - 4, y, 4, 126 - y, W2); r(x, y, 2, 126 - y, '#ffffff'); for (let q = y + 8; q < 120; q += 9) for (let i = x + 3 + (q % 2) * 5; i < x + w - 5; i += 11) r(i, q, 5, 1, W2); for (let i = 0; i < 24; i++) { const h = Math.round((w / 2 + 4) * (i + 1) / 24), cx = x + w / 2; r(cx - h - 1, y - 24 + i, h * 2 + 2, 1, PK); r(cx - h, y - 24 + i, h * 2, 1, c); r(cx - h, y - 24 + i, Math.max(1, h * 0.5), 1, shadeHex(c, 0.25)); if (i % 6 === 5) r(cx - h, y - 24 + i, h * 2, 1, shadeHex(c, -0.15)); } r(x - 4, y, w + 8, 1, PK); r(x + w / 2, y - 31, 1, 8, PK); r(x + w / 2 + 1, y - 31, 8, 5, fl); };
  // 성벽 (문 쪽으로 이어짐)
  r(34, 66, 98, 60, PK); r(34, 67, 98, 59, W1); r(34, 118, 98, 8, W2); for (let i = 0; i < 9; i++) { r(35 + i * 11, 58, 8, 9, PK); r(36 + i * 11, 59, 6, 9, W1); } for (let y = 76; y < 116; y += 9) for (let x = 60 + (y % 2) * 6; x < 128; x += 13) r(x, y, 6, 1, W2);
  tower(6, 40, 34, '#b06af0', '#ffd84a'); tower(84, 52, 26, '#ff7ab8', '#7ec8ff');
  for (const [x, y] of [[17, 54], [17, 82], [92, 66], [92, 92]]) { r(x - 1, y - 3, 12, 18, PK); r(x, y, 10, 14, '#ffe08a'); r(x + 2, y - 2, 6, 2, '#ffe08a'); r(x + 5, y - 2, 1, 16, PK); r(x, y + 6, 10, 1, PK); }
  for (const [x, c] of [[50, '#ff7ab8'], [64, '#7ec8ff'], [118, '#ffd84a']]) { r(+x - 1, 78, 10, 28, PK); r(+x, 78, 8, 24, String(c)); for (let i = 0; i < 4; i++) { r(+x + i, 102, 1, 3 - i, String(c)); r(+x + 7 - i, 102, 1, 3 - i, String(c)); } r(+x + 2, 84, 4, 4, '#ffffff'); }
});
/** 회전목마 (132×120) */
export const kCarousel = () => pk('carousel', 132, 122, ({ r, e, eo, ln, g }) => {
  eo(66, 107, 63, 12, '#c75b98'); e(66, 104, 63, 12, '#ff9fcf'); e(66, 103, 58, 10, '#fff0f8'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; e(66 + Math.cos(a) * 60, 105 + Math.sin(a) * 11, 1, 1, i % 2 ? '#ffd84a' : '#ffffff'); }
  const horse = (x, y, c, z) => { r(x, 44, 2, y - 40, PK); r(x, 44, 1, y - 42, '#ffd84a'); g.save(); g.translate(x, y); if (z) g.scale(-1, 1); const q = (a, b, w, h, k) => { g.fillStyle = k; g.fillRect(a, b, w, h); }; q(-10, -6, 19, 10, PK); q(-9, -5, 17, 8, '#ffffff'); q(6, -14, 9, 11, PK); q(7, -13, 7, 9, '#ffffff'); q(12, -10, 5, 6, PK); q(12, -9, 4, 4, '#ffffff'); q(5, -14, 3, 10, c); q(10, -11, 1, 2, PK); q(-14, -6, 5, 8, c); q(-4, -7, 9, 5, c); q(-3, -8, 7, 1, '#ffd84a'); for (const [a, b] of [[-9, 3], [-5, 5], [3, 5], [7, 3]]) { q(a, b, 3, 7, PK); q(a + 1, b, 1, 6, '#ffffff'); } g.restore(); };
  r(60, 40, 12, 60, PK); r(61, 40, 10, 59, '#ffe9a8'); r(61, 40, 3, 59, '#fff8d8'); for (let y = 46; y < 98; y += 10) { r(61, y, 10, 2, '#ff7ab8'); }
  horse(26, 78, '#6fb8ff', 1); horse(104, 78, '#b48af0', 0); horse(44, 90, '#ff7ab8', 0); horse(86, 92, '#7ccf5a', 1);
  for (let i = 0; i < 34; i++) { const h = 4 + i * 1.82; r(66 - h - 1, 8 + i, h * 2 + 2, 1, PK); for (let k = 0; k < 10; k++) { const a = -h + h * 2 * k / 10; r(66 + a, 8 + i, h * 2 / 10 + 1, 1, k % 2 ? '#ffffff' : '#ff7ab8'); } } r(0, 42, 132, 9, PK); r(1, 43, 130, 7, '#ffd84a'); r(1, 43, 130, 2, '#fff2a8'); for (let i = 0; i < 13; i++) { eo(6 + i * 10, 51, 3, 3, i % 2 ? '#ffffff' : '#ff7ab8'); r(5 + i * 10, 46, 2, 2, i % 2 ? '#ff7ab8' : '#ffffff'); }
  r(65, 0, 2, 9, PK); r(67, 0, 9, 6, '#e8414f'); eo(66, 9, 3, 2, '#ffd84a');
});
/** 빙글빙글 찻잔 (140×78) */
const kTeacups = () => pk('teacups', 140, 80, ({ r, e, eo }) => {
  eo(70, 58, 68, 20, '#8a6ac0'); e(70, 55, 68, 20, '#e8dcff'); e(70, 55, 56, 16, '#d0bcf4'); e(70, 55, 42, 11, '#e8dcff'); e(70, 55, 18, 5, '#d0bcf4');
  const cup = (x, y, c, k) => { e(x, y + 9, 21, 6, PK); e(x, y + 8, 20, 5, '#ffffff'); eo(x + 20, y - 4, 5, 6, c); e(x + 20, y - 4, 2, 3, '#d0bcf4'); for (let i = 0; i < 18; i++) { const w = 19 - Math.round((i / 17) ** 2 * 7); r(x - w - 1, y - 11 + i, w * 2 + 2, 1, PK); r(x - w, y - 11 + i, w * 2, 1, c); r(x - w, y - 11 + i, 4, 1, shadeHex(c, 0.35)); r(x + w - 4, y - 11 + i, 4, 1, shadeHex(c, -0.15)); } eo(x, y - 11, 19, 5, '#ffffff'); e(x, y - 11, 16, 3, '#b87a4a'); for (let i = -1; i < 2; i++) { r(x + i * 10 - 2, y - 3, 5, 4, k); r(x + i * 10 - 1, y - 4, 1, 1, k); r(x + i * 10 + 1, y - 4, 1, 1, k); r(x + i * 10 - 1, y + 1, 3, 1, k); } };
  cup(70, 34, '#ffd84a', '#ffffff'); cup(34, 52, '#ff9fcf', '#ffffff'); cup(104, 54, '#8fd0ff', '#ffffff');
});
/** 유럽 집 (100×112): 나무 틀 벽 + 1층 가게. k — bakery 빵 · flower 꽃 · clock 시계 · mirror 거울 · home 집 */
export const kHouse = (k, wall, roofC, lit) => pk('house' + k + wall + lit, 100, 114, ({ r, o, e, eo, roof, awn, win, door, ln }) => {
  const T = '#6a4630', gl = lit ? '#ffe08a' : '#a8dcf8'; r(7, 32, 86, 81, PK); r(8, 33, 84, 79, wall); r(8, 70, 84, 3, T); r(8, 33, 84, 3, T); for (const x of [8, 34, 62, 89]) r(x, 33, 3, 38, T); ln(11, 68, 32, 38, T, 2); ln(65, 38, 87, 68, T, 2); r(8, 73, 84, 39, shadeHex(wall, -0.1)); for (let y = 78; y < 108; y += 7) for (let x = 10 + (y % 2) * 6; x < 88; x += 13) r(x, y, 5, 1, shadeHex(wall, -0.18)); r(8, 107, 84, 5, '#9a93a6'); r(8, 106, 84, 1, PK);
  roof(50, 3, 48, 98, 28, roofC); o(74, 2, 9, 13, '#a8604a'); r(73, 0, 11, 3, PK); r(74, 1, 9, 1, '#d8a08a'); win(42, 14, 16, 12, gl); roof(50, 8, 6, 22, 6, shadeHex(roofC, 0.12));
  win(15, 46, 14, 15, gl, 1); win(43, 46, 14, 15, gl, 1); win(71, 46, 14, 15, gl, 1);
  const C = { bakery: ['#e8a04a', '#fff6e0'], flower: ['#ff7ab8', '#ffffff'], clock: ['#4a6aa8', '#ffffff'], mirror: ['#b48af0', '#ffffff'], home: ['#7ab86a', '#ffffff'] }[k] || ['#e8606e', '#ffffff'];
  o(14, 88, 26, 17, lit ? '#ffeeb8' : '#cfeaff'); door(58, 85, 17, 27, '#8a5a3a'); awn(10, 76, 80, C[0], C[1], 9);
  if (k === 'bakery') { for (let i = 0; i < 3; i++) { eo(19 + i * 8, 100, 3, 2, '#d8924a'); r(18 + i * 8, 99, 3, 1, '#f0c080'); } r(17, 92, 20, 2, '#a8683a'); }
  if (k === 'flower') { for (let i = 0; i < 6; i++) { e(17 + i * 4, 96 + (i % 2) * 3, 2, 2, ['#ff6b8a', '#ffd84a', '#ffffff', '#b48af0'][i % 4]); r(17 + i * 4, 99, 1, 5, '#4f9a3f'); } }
  if (k === 'clock') { eo(27, 96, 6, 6, '#fff6e0'); r(27, 92, 1, 5, PK); r(27, 96, 4, 1, PK); }
  if (k === 'mirror') { eo(27, 96, 5, 7, '#ffc94a'); e(27, 96, 3, 5, '#eaf6ff'); r(25, 95, 2, 1, '#ffffff'); }
  if (k === 'home') { r(16, 90, 22, 13, lit ? '#ffe08a' : '#cfeaff'); r(26, 90, 1, 13, PK); r(16, 96, 22, 1, PK); }
});
/** 풍차 (112×140) */
const kWindmill = () => pk('windmill', 112, 142, ({ r, o, e, eo, ln, win, door }) => {
  for (let i = 0; i < 84; i++) { const h = 17 + i * 0.16; r(56 - h - 1, 57 + i, h * 2 + 2, 1, PK); r(56 - h, 57 + i, h * 2, 1, '#fff2dc'); r(56 - h, 57 + i, 4, 1, '#ffffff'); r(56 + h - 5, 57 + i, 5, 1, '#e4d0b0'); if (i % 9 === 8) for (let q = -h + 6; q < h - 6; q += 12) r(56 + q, 57 + i, 5, 1, '#e4d0b0'); } r(24, 140, 64, 2, PK);
  for (let i = 0; i < 20; i++) { const h = Math.round(22 * Math.sqrt(1 - ((19 - i) / 20) ** 2)); r(56 - h - 1, 37 + i, h * 2 + 2, 1, PK); r(56 - h, 37 + i, h * 2, 1, '#c0543c'); r(56 - h, 37 + i, 5, 1, '#e07a5a'); } r(33, 57, 46, 2, PK);
  win(49, 76, 14, 14, '#ffe08a', 1); door(47, 110, 18, 30, '#8a5a3a');
  for (let i = 0; i < 4; i++) { const a = 0.5 + i * 1.5708, c = Math.cos(a), s = Math.sin(a); for (let q = 8; q < 50; q++) for (let w = -1; w <= 9; w++) { const x = 56 + c * q - s * w, y = 52 + s * q + c * w; r(x, y, 1, 1, w === -1 || w === 9 || q === 49 || q === 8 ? PK : w === 0 || w === 1 ? '#8a5a3a' : (q % 7 === 0 || w === 5) ? '#b8946a' : '#fffaf0'); } } eo(56, 52, 5, 5, '#8a5a3a'); e(55, 51, 2, 2, '#d0a06a');
});

// ---------- 나무·탈것·동물 ----------
/** 둥근 큰 나무 (44×54) */
export const kBigTree = (c1, c2, c3) => pk('tree' + c1, 44, 56, ({ r, e }) => { e(22, 53, 13, 2, 'rgba(40,20,40,0.25)'); r(18, 34, 8, 19, PK); r(19, 34, 6, 18, '#9a6a42'); r(19, 34, 2, 18, '#b88a5a'); for (const [x, y, q] of [[22, 16, 15], [12, 24, 11], [32, 24, 11], [22, 28, 11]]) e(x, y, q + 1, q, PK); for (const [x, y, q] of [[22, 16, 14], [12, 24, 10], [32, 24, 10], [22, 28, 10]]) e(x, y, q, q - 1, c1); for (const [x, y, q] of [[30, 29, 8], [20, 33, 6]]) e(x, y, q, 4, c3); for (const [x, y, q] of [[17, 11, 8], [9, 21, 5], [28, 19, 5]]) e(x, y, q, q - 2, c2); for (let i = 0; i < 9; i++) r(9 + (i * 13) % 27, 8 + (i * 7) % 24, 2, 1, i % 2 ? c2 : c3); });
/** 아카시아 (74×58) */
const kAcacia = (c1, c2, c3) => pk('acacia' + c1, 74, 60, ({ e, ln }) => { e(37, 57, 13, 2, 'rgba(40,20,40,0.25)'); for (const [t, k] of /** @type {[number, string][]} */ ([[6, PK], [4, '#8a5f3e']])) { ln(37 - t / 2, 57, 35 - t / 2, 32, k, t); ln(35 - t / 2, 38, 17 - t / 2, 21, k, t - 1); ln(36 - t / 2, 36, 56 - t / 2, 21, k, t - 1); } for (const [x, y, a, b] of [[19, 18, 18, 7], [54, 18, 18, 7], [37, 11, 23, 9]]) e(x, y, a + 1, b + 1, PK); for (const [x, y, a, b] of [[19, 18, 18, 7], [54, 18, 18, 7], [37, 11, 23, 9]]) { e(x, y, a, b, c1); e(x + 2, y + b - 2, a - 4, 2, c3); e(x - 4, y - 3, a - 8, 2, c2); } });
/** 사파리 버스 (100×56) */
const kBus = () => pk('sbus', 100, 58, ({ r, o, e, eo }) => { r(2, 8, 96, 40, PK); r(3, 9, 94, 38, '#fff2d0'); r(3, 9, 94, 3, '#ffffff'); for (const [x, y, w, h] of [[8, 12, 12, 6], [28, 34, 14, 7], [50, 11, 10, 5], [70, 36, 12, 6], [88, 14, 7, 8], [5, 36, 9, 6]]) { r(x, y, w, h, '#d8924a'); r(x + 2, y - 1, w - 4, h + 2, '#d8924a'); } r(3, 30, 94, 3, '#5aa84a'); for (let i = 0; i < 5; i++) { o(9 + i * 15, 16, 12, 12, '#a8dcf8'); r(9 + i * 15, 16, 4, 7, '#e8f8ff'); r(9 + i * 15, 24, 12, 1, PK); } o(85, 15, 11, 29, '#a8dcf8'); r(85, 15, 4, 14, '#e8f8ff'); for (const x of [22, 76]) { e(x, 48, 9, 8, PK); e(x, 48, 5, 5, '#c8ccd4'); e(x, 48, 2, 2, '#6a7080'); } r(0, 42, 3, 5, '#e8414f'); r(97, 38, 3, 5, '#ffe08a'); for (const x of [14, 38, 62]) { eo(x, 5, 3, 3, '#ffcf5a'); r(x - 4, 1, 2, 3, '#ffcf5a'); r(x + 3, 1, 2, 3, '#ffcf5a'); } });
/** 관리소 오두막 (96×84) */
const kHut = () => pk('hut', 96, 86, ({ r, o, roof, win, door }) => { r(7, 32, 82, 52, PK); for (let y = 0; y < 8; y++) { r(8, 33 + y * 6, 80, 6, y % 2 ? '#b8844a' : '#c8945a'); r(8, 38 + y * 6, 80, 1, '#8a5a34'); } roof(48, 4, 58, 94, 27, '#6a8a3a'); win(14, 46, 18, 16, '#a8dcf8'); win(64, 46, 18, 16, '#a8dcf8'); door(39, 48, 18, 35, '#7a4a2a'); o(32, 26, 32, 12, '#e8c88a'); r(37, 30, 6, 4, '#8a5a34'); r(36, 28, 2, 2, '#8a5a34'); r(40, 27, 2, 2, '#8a5a34'); r(44, 28, 2, 2, '#8a5a34'); r(48, 30, 12, 2, '#8a5a34'); r(48, 34, 9, 1, '#8a5a34'); });
/** 바위 언덕 위 사자 (108×78) */
const kLionRock = () => pk('lion', 108, 80, ({ r, e, eo }) => { for (const [x, y, a, b, c] of [[54, 62, 52, 16, '#a89684'], [36, 48, 30, 14, '#b8a694'], [74, 54, 28, 13, '#b09e8c'], [48, 38, 24, 9, '#c8b8a4']]) { e(+x, +y, +a + 1, +b + 1, PK); e(+x, +y, +a, +b, String(c)); e(+x - 5, +y - +b * 0.45, +a * 0.7, +b * 0.35, shadeHex(String(c), 0.18)); } for (const [x, y, w] of [[22, 58, 14], [66, 62, 20], [40, 70, 24], [82, 58, 12]]) r(x, y, w, 1, '#8a7866'); e(50, 26, 19, 8, PK); e(50, 26, 18, 7, '#e8b45a'); r(66, 26, 14, 3, PK); r(66, 27, 13, 1, '#e8b45a'); e(80, 27, 3, 3, PK); e(80, 27, 2, 2, '#a8602a'); r(26, 30, 14, 5, PK); r(27, 31, 12, 3, '#f0c880'); eo(32, 17, 12, 11, '#b8682a'); e(32, 17, 10, 9, '#c87a34'); eo(32, 18, 7, 6, '#f0c880'); r(28, 16, 3, 1, PK); r(34, 16, 3, 1, PK); r(31, 19, 3, 2, PK); r(32, 21, 1, 2, PK); r(24, 8, 4, 4, '#e8b45a'); r(37, 8, 4, 4, '#e8b45a'); });
/** 기린 (46×84) · m 뒤집기 */
const kGiraffe = (m) => pk('giraffe' + m, 46, 86, ({ r, g, ln, e }) => { if (m) { g.translate(46, 0); g.scale(-1, 1); } const Y = '#ffcf5a', S = '#c8783a'; e(23, 83, 15, 2, 'rgba(40,20,40,0.25)'); for (const x of [9, 14, 25, 30]) { r(x, 58, 5, 25, PK); r(x + 1, 58, 3, 23, Y); r(x + 1, 66, 3, 3, S); r(x + 1, 80, 3, 3, '#6a4630'); } r(6, 42, 32, 20, PK); r(7, 43, 30, 18, Y); r(3, 44, 4, 14, PK); r(4, 45, 2, 10, Y); r(3, 56, 3, 4, S); for (let i = 0; i < 34; i++) { r(27 + i * 0.14, 14 + i, 10, 1, PK); r(28 + i * 0.14 - 0, 14 + i, 8, 1, Y); } r(26, 6, 18, 12, PK); r(27, 7, 16, 10, Y); r(38, 11, 6, 6, '#ffe9b0'); r(41, 12, 1, 1, PK); r(33, 9, 2, 3, PK); r(28, 1, 2, 6, PK); r(33, 1, 2, 6, PK); r(28, 0, 2, 2, S); r(33, 0, 2, 2, S); r(23, 8, 4, 3, PK); r(24, 9, 3, 1, S); for (const [x, y, w, h] of [[10, 46, 6, 6], [19, 44, 7, 6], [28, 48, 6, 7], [14, 54, 6, 5], [23, 53, 4, 5], [30, 20, 4, 4], [30, 28, 5, 4], [32, 36, 4, 4]]) { r(x, y, w, h, S); } });
/** 얼룩말 (48×44) */
const kZebra = (m) => pk('zebra' + m, 50, 46, ({ r, g, e }) => { if (m) { g.translate(50, 0); g.scale(-1, 1); } e(24, 43, 16, 2, 'rgba(40,20,40,0.25)'); for (const x of [9, 14, 27, 32]) { r(x, 26, 5, 17, PK); r(x + 1, 26, 3, 16, '#ffffff'); r(x + 1, 30, 3, 2, PK); r(x + 1, 35, 3, 2, PK); } r(6, 13, 33, 16, PK); r(7, 14, 31, 14, '#ffffff'); r(8, 13, 28, 1, PK); for (let i = 0; i < 6; i++) r(10 + i * 5, 14, 2, 13 - (i % 2) * 4, PK); r(3, 15, 4, 11, PK); r(4, 16, 2, 6, '#ffffff'); r(32, 3, 9, 14, PK); r(33, 4, 7, 13, '#ffffff'); r(33, 7, 7, 1, PK); r(33, 11, 7, 1, PK); r(30, 1, 4, 14, PK); r(35, 1, 13, 9, PK); r(36, 2, 11, 7, '#ffffff'); r(43, 4, 4, 5, '#5a4a54'); r(39, 4, 2, 2, PK); r(35, 0, 2, 3, PK); });

// ---------- 작은 것 ----------
export const kFenceH = (w) => pk('fence' + w, w, 18, ({ r }) => { for (const y of [4, 10]) { r(0, y, w, 4, PK); r(0, y + 1, w, 2, '#d0a06a'); } for (let x = 1; x < w - 4; x += 16) { r(x, 0, 6, 18, PK); r(x + 1, 1, 4, 16, '#e0b478'); r(x + 1, 1, 1, 16, '#f4d4a0'); } });
const kFenceV = (h) => pk('fencev' + h, 6, h, ({ r }) => { r(1, 4, 4, h - 6, PK); r(2, 4, 2, h - 7, '#c08a54'); for (let y = 0; y < h - 10; y += 18) { r(0, y, 6, 13, PK); r(1, y + 1, 4, 11, '#e0b478'); r(1, y + 1, 1, 11, '#f4d4a0'); } });
export const kSignpost = () => pk('spost', 34, 42, ({ r }) => { r(15, 6, 5, 36, PK); r(16, 7, 3, 34, '#a8734a'); for (const [x, y, w, c, d] of [[4, 6, 26, '#ffd84a', 1], [2, 16, 25, '#7ccf5a', -1]]) { r(+x, +y, +w, 9, PK); r(+x + 1, +y + 1, +w - 2, 7, String(c)); const t = d === 1 ? +x + +w : +x - 3; r(t, +y + 2, 3, 5, PK); r(+x + 5, +y + 4, +w - 11, 1, PK); r(+x + 5, +y + 6, +w - 15, 1, PK); } });
export const kTopiary = (c) => pk('topi' + c, 20, 36, ({ r, e }) => { for (const [y, q] of [[7, 5], [16, 7]]) { e(10, y, q + 1, q, PK); e(10, y, q, q - 1, '#4f9a3f'); e(8, y - 2, q - 3, q - 4, '#7ccf5a'); } r(8, 22, 4, 6, '#8a5a3a'); r(3, 26, 14, 10, PK); r(4, 27, 12, 8, c); r(4, 27, 12, 2, shadeHex(c, 0.3)); });
/** 두 등 사이를 잇는 꼬마전구 줄 (길 위에 걸림) */
export const kStrLights = (w) => pk('strl' + w, w, 66, ({ r }) => { for (const x of [0, w - 5]) { r(x, 0, 5, 66, PK); r(x + 1, 1, 3, 64, '#5a5a6a'); r(x + 1, 1, 1, 64, '#8a8a9a'); } let q = 0; for (let x = 3; x < w - 3; x++) { const y = 4 + Math.round(Math.sin((x - 3) / (w - 6) * 3.1416) * 13); r(x, y, 1, 1, PK); if (x % 13 === 6) { r(x - 1, y + 1, 4, 5, PK); r(x, y + 2, 2, 3, ['#ffe08a', '#ff9fcf', '#9fe0ff'][q++ % 3]); r(x, y + 2, 1, 1, '#ffffff'); } } });
export const kBench2 = () => pk('bench2', 38, 20, ({ r, o }) => { o(1, 1, 36, 4, '#c08a5a'); o(1, 7, 36, 4, '#d8a870'); r(1, 3, 36, 1, '#8a5a3a'); r(4, 12, 3, 7, PK); r(31, 12, 3, 7, PK); });
/** 카페 자리: 파라솔 + 둥근 상 + 의자 둘 (54×52) */
export const kCafe = (c) => pk('cafe' + c, 56, 54, ({ r, e, eo, o }) => { for (let y = 0; y < 15; y++) { const w = 10 + y * 2.8; r(28 - w / 2 - 1, y + 2, w + 2, 1, PK); for (let x = 0; x < w; x++) r(28 - w / 2 + x, y + 2, 1, 1, Math.floor((x - w / 2 + 100) / (w / 5)) % 2 ? '#ffffff' : c); } for (let i = 0; i < 7; i++) { r(3 + i * 7.2, 17, 7, 2, PK); r(4 + i * 7.2, 17, 5, 1, i % 2 ? '#ffffff' : c); } r(27, 0, 2, 3, PK); r(27, 19, 2, 16, PK); for (const x of [2, 45]) { o(x, 30, 8, 9, c); o(x, 40, 8, 3, '#e0b478'); r(x, 44, 1, 7, PK); r(x + 7, 44, 1, 7, PK); } eo(28, 37, 14, 5, '#ffffff'); e(28, 36, 11, 3, '#f4ead8'); r(21, 33, 4, 4, '#ffffff'); r(22, 33, 2, 1, '#8a4a2a'); r(30, 34, 6, 2, '#ffd0a0'); r(31, 32, 4, 2, '#ff7ab8'); r(27, 42, 2, 9, PK); r(22, 51, 12, 2, PK); });
/** 풍선 수레 (30×54) */
export const kBcart = () => pk('bcart', 32, 58, ({ r, e, ln }) => { const B = [[8, 10, '#ff6b8a'], [22, 8, '#6fb8ff'], [15, 15, '#ffd84a'], [26, 18, '#7ccf5a'], [5, 21, '#b48af0'], [16, 25, '#ff9a5a']]; for (const [x, y] of B) ln(+x, +y + 6, 16, 40, '#8a7a94'); for (const [x, y, c] of B) { e(+x, +y, 6, 7, PK); e(+x, +y, 5, 6, String(c)); r(+x - 3, +y - 3, 2, 3, '#ffffff'); } r(4, 38, 24, 13, PK); for (let i = 0; i < 22; i += 4) r(5 + i, 39, Math.min(4, 22 - i), 11, (i / 4) % 2 ? '#ffffff' : '#ff7ab8'); r(3, 36, 26, 3, PK); r(4, 37, 24, 1, '#ffd84a'); for (const x of [9, 23]) { e(x, 53, 4, 4, PK); e(x, 53, 2, 2, '#d8dce4'); } });
/** 분수 가운데 탑 (40×52) */
const kSpout = () => pk('spout', 44, 56, ({ r, e, eo }) => { r(19, 26, 7, 26, PK); r(20, 26, 5, 25, '#efe6d6'); r(20, 26, 2, 25, '#ffffff'); eo(22, 52, 8, 3, '#d8ccb8'); eo(22, 34, 18, 4, '#d8ccb8'); e(22, 33, 15, 2, '#8fd8ff'); eo(22, 20, 10, 3, '#d8ccb8'); e(22, 19, 8, 1, '#8fd8ff'); r(21, 6, 3, 13, '#cff2ff'); e(22, 5, 3, 3, '#ffffff'); for (const d of [-1, 1]) for (let i = 0; i < 9; i++) { r(22 + d * (2 + i * 0.9), 8 + i * i * 0.16, 1, 2, '#ffffff'); r(22 + d * (10 + i * 0.9), 21 + i * i * 0.17, 1, 2, '#e4f8ff'); } });

// ---------- 바닥 ----------
export const kGb = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const kGd = (g, x, y, rx, ry, c) => { g.fillStyle = c; for (let i = -Math.round(ry); i <= ry; i++) { const q = Math.round(rx * Math.sqrt(Math.max(0, 1 - (i * i) / (ry * ry)))); g.fillRect(Math.round(x - q), Math.round(y + i), q * 2 + 1, 1); } };
/** 네모 타일 바닥 */
export function kPave(g, R, s, tones, line) { for (let y = 0; y < WORLD_H; y += s) for (let x = 0; x < WORLD_W; x += s) { kGb(g, x, y, s, s, tones[Math.floor(R() * tones.length)]); kGb(g, x, y, s, 1, line); kGb(g, x, y, 1, s, line); } }
/** 벽돌 길 (가로로 쌓은 벽돌 + 양옆 경계석) */
export function kBrick(g, R, x0, y0, x1, y1, tones, line, curb) { kGb(g, x0, y0, x1 - x0, y1 - y0, line); for (let y = y0; y < y1; y += 5) { const off = Math.floor((y - y0) / 5) % 2 ? 5 : 0; for (let x = x0 - off; x < x1; x += 10) { const a = Math.max(x0, x + 1), b = Math.min(x1, x + 10); if (b > a) kGb(g, a, y + 1, b - a, Math.min(4, y1 - y - 1), tones[Math.floor(R() * tones.length)]); } } if (curb) { const v = y1 - y0 > x1 - x0; if (v) for (const x of [x0 - 5, x1]) { kGb(g, x, y0, 5, y1 - y0, shadeHex(curb, -0.3)); for (let y = y0; y < y1; y += 12) kGb(g, x + 1, y + 1, 3, 10, curb); } else for (const y of [y0 - 5, y1]) { kGb(g, x0, y, x1 - x0, 5, shadeHex(curb, -0.3)); for (let x = x0; x < x1; x += 12) kGb(g, x + 1, y + 1, 10, 3, curb); } } }
/** 둥근 광장: 바깥 경계석 → 쐐기 무늬 고리들 */
export function kDisc(g, x, y, r, cols, n, curb) { kGd(g, x, y, r + 5, r + 5, shadeHex(curb, -0.3)); kGd(g, x, y, r + 4, r + 4, curb); const K = cols.length; for (let k = 0; k < K; k++) { const q = r * (1 - k / K), [a, b] = cols[k]; kGd(g, x, y, q, q, a); if (b) { g.save(); g.beginPath(); g.arc(x, y, q, 0, 6.3); g.clip(); g.fillStyle = b; for (let i = 0; i < n; i += 2) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, q + 2, i / n * 6.2832, (i + 1) / n * 6.2832); g.fill(); } g.restore(); } g.strokeStyle = 'rgba(60,30,50,0.22)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, q, 0, 6.3); g.stroke(); } }
/** 잔디밭 (모서리 둥글게 + 경계석 + 깎은 결 + 꽃) */
export function kLawn(g, R, x, y, w, h, c, curb, fl) {
  const rr = (X, Y, W, H, q, k) => { g.fillStyle = k; for (let i = 0; i < H; i++) { const d = Math.min(i, H - 1 - i), s = d >= q ? 0 : Math.round(q - Math.sqrt(q * q - (q - d) * (q - d))); g.fillRect(X + s, Y + i, W - s * 2, 1); } };
  rr(x - 4, y - 4, w + 8, h + 8, 14, shadeHex(curb, -0.3)); rr(x - 3, y - 3, w + 6, h + 5, 13, curb); rr(x, y, w, h, 10, shadeHex(c, -0.2)); rr(x, y + 2, w, h - 2, 10, c);
  g.save(); g.beginPath(); g.rect(x + 3, y + 3, w - 6, h - 6); g.clip(); for (let i = 0; i < h; i += 22) kGb(g, x, y + i, w, 11, shadeHex(c, 0.05)); for (let i = 0; i < w * h / 70; i++) { const X = x + 4 + R() * (w - 8), Y = y + 4 + R() * (h - 8); kGb(g, X, Y, 1, 2, shadeHex(c, R() < 0.5 ? -0.12 : 0.16)); } g.restore();
  if (fl) for (let i = 0; i < (w + h) / 7; i++) { const top = R() < 0.5, X = top ? x + 9 + R() * (w - 18) : (R() < 0.5 ? x + 6 : x + w - 7), Y = top ? (R() < 0.5 ? y + 7 : y + h - 6) : y + 9 + R() * (h - 18); kGb(g, X - 1, Y, 3, 1, fl[i % fl.length]); kGb(g, X, Y - 1, 1, 3, fl[i % fl.length]); kGb(g, X, Y, 1, 1, '#ffe08a'); kGb(g, X, Y + 2, 1, 1, shadeHex(c, -0.3)); }
}
/** 꽃밭 (줄 맞춰 심은 꽃) */
export function kBed(g, x, y, w, h, cols) { kGb(g, x - 2, y - 2, w + 4, h + 4, '#5a3a2a'); kGb(g, x - 1, y - 1, w + 2, h + 2, '#d8ccb4'); kGb(g, x, y, w, h, '#6a4630'); for (let j = 0; j * 5 + 4 <= h; j++) for (let i = 0; i * 5 + 4 <= w; i++) { const c = cols[Math.floor((i + j) / 2) % cols.length], X = x + 1 + i * 5, Y = y + 1 + j * 5; kGb(g, X, Y + 1, 4, 3, '#3f8a34'); kGb(g, X, Y, 3, 2, c); kGb(g, X + 1, Y, 1, 1, '#ffffff'); } }

/** 건물 세우기: 그림 + 뒤로 못 가게 네모 벽. dp = 벽 깊이(그림 높이에서 뺄 값) */
export function kPut(X, img, x, y, extra) { X.add(img, x, y, 0, img.width / 2, extra); X.block(x - img.width / 2 + 3, y - img.height * 0.8, x + img.width / 2 - 3, y + 1); }
export const kRow = (n, f) => { for (let i = 0; i < n; i++) f(i); };

// ---------- 정문 광장 ----------
export function groundPlaza(X) {
  const { g, W, R, cx } = X, fy = 430; kPave(g, R, 20, ['#ecdcba', '#e8d6b2', '#f0e2c4', '#ebdab6'], '#dcc8a0');
  kBrick(g, R, 0, fy - 24, WORLD_W, fy + 24, ['#e8b890', '#e2ae86', '#eec29c'], '#c8926a', '#fff2dc'); kBrick(g, R, cx - 26, 0, cx + 26, WORLD_H, ['#d98b6a', '#cf7f60', '#e09a78'], '#a8604a', '#fff2dc');
  for (const d of [-1, 1]) { const x = d < 0 ? cx - 140 : cx + 46; kLawn(g, R, x, 118, 94, 252, '#7cc060', '#f4e8d0', ['#ff7aa8', '#ffffff', '#ffd84a']); kBed(g, x + 26, 146, 42, 24, ['#ff6b8a', '#ffd84a']); kBed(g, x + 26, 318, 42, 24, ['#b48af0', '#ffffff']); kLawn(g, R, d < 0 ? 24 : WORLD_W - 214, 494, 190, 128, '#7cc060', '#f4e8d0', ['#ffd84a', '#ffffff', '#ff9fcf']); }
  kDisc(g, cx, fy, 84, [['#f4e4c4', '#ecd6ae'], ['#e8b890', '#dea47a'], ['#f4e4c4', '']], 24, '#fff2dc'); kGd(g, cx, fy, 36, 36, PK); kGd(g, cx, fy, 35, 35, '#efe6d6'); kGd(g, cx, fy, 30, 30, '#8a8378'); kGd(g, cx, fy, 29, 29, '#5fb0ea'); kGd(g, cx, fy - 1, 25, 24, '#7ec8ff'); kGd(g, cx, fy - 2, 17, 16, '#a8e0ff');
  W.fountain = { x: cx, y: fy }; W.solids.push({ x: cx, y: fy, r: 33 });
}
export function decorPlaza(X) {
  const { add, cx, W } = X, lamp = dLamp('#ffe68a'), green = kBigTree('#5fb548', '#93d873', '#3f8a34'), pink = kBigTree('#f4a0c4', '#ffd0e4', '#cc6f9c');
  kPut(X, kShop('gift', '#ffe8ee', '#e8607e', '#ff7ab8'), 68, 220); kPut(X, kShop('snack', '#fff0d0', '#d8783a', '#ff9a4a'), 68, 372); kPut(X, kShop('ice', '#e4f4ff', '#4a8ad0', '#6fb8ff'), WORLD_W - 68, 220); kPut(X, kShop('candy', '#f2e6ff', '#9a6ad8', '#b48af0'), WORLD_W - 68, 372);
  kPut(X, kTicket('#ff7ab8'), 178, 712); kPut(X, kTicket('#6fb8ff'), 382, 712);
  kRow(4, i => { for (const d of [-1, 1]) add(lamp, cx + d * 38, [130, 218, 306, 620][i], 2, 8, { glow: '#ffe68a' }); });
  for (const d of [-1, 1]) { add(kTopiary('#e8785a'), cx + d * 62, 366, 4, 8); add(kTopiary('#e8785a'), cx + d * 124, 366, 4, 8); add(kBench2(), cx + d * 104, 476, 0, 12); add(kBench2(), cx + d * 104, 398, 0, 12); }
  kRow(3, i => { add(i % 2 ? pink : green, 52 + i * 64, 556, 6, 14); add(i % 2 ? green : pink, 380 + i * 64, 556, 6, 14); add(i % 2 ? green : pink, 52 + i * 64, 614, 6, 14); add(i % 2 ? pink : green, 380 + i * 64, 614, 6, 14); });
  add(kBcart(), 120, 452, 6, 14); add(kBcart(), WORLD_W - 110, 452, 6, 14); add(kSignpost(), cx - 60, 660, 3, 8); add(kSpout(), cx, 446, 0, 10); W.mainGate = { x: cx, y: WORLD_H + 6 };
}
// ---------- 매직랜드 ----------
export function groundPastel(X) {
  const { g, W, R, cx } = X; kPave(g, R, 20, ['#fbe6f2', '#f6e0f4', '#f2e2fa', '#fdeaf4'], '#ecd2e8');
  kBrick(g, R, cx, 316, WORLD_W, 352, ['#ffe0ee', '#ffd4e6', '#ffe8f2'], '#f0b4d0', '#ffffff'); kBrick(g, R, 0, 380, cx, 416, ['#ffe0ee', '#ffd4e6', '#ffe8f2'], '#f0b4d0', '#ffffff'); kBrick(g, R, cx, 566, WORLD_W, 602, ['#ffe0ee', '#ffd4e6', '#ffe8f2'], '#f0b4d0', '#ffffff');
  kBrick(g, R, cx - 25, 0, cx + 25, WORLD_H, ['#fff6fb', '#ffeef6', '#fffafd'], '#f4c4dc', '#ff9fcf'); for (let y = 130; y < WORLD_H; y += 30) { kGb(g, cx - 4, y, 3, 3, '#ff9fcf'); kGb(g, cx + 1, y, 3, 3, '#ff9fcf'); kGb(g, cx - 4, y + 2, 8, 2, '#ff9fcf'); kGb(g, cx - 3, y + 4, 6, 1, '#ff9fcf'); kGb(g, cx - 1, y + 5, 2, 1, '#ff9fcf'); }
  kDisc(g, cx, 288, 70, [['#fff2fa', '#ffe8f2'], ['#efe6ff', '#e6daff'], ['#fff2fa', '']], 20, '#ffffff'); kDisc(g, 104, 384, 78, [['#fff6d8', '#ffeeb8'], ['#ffe0ee', '#ffd0e4']], 24, '#ffffff'); kDisc(g, WORLD_W - 100, 556, 80, [['#e4f2ff', '#d0e6ff'], ['#f2e8ff', '#e2d2fc']], 24, '#ffffff');
  kLawn(g, R, 24, 134, 88, 118, '#a4dca0', '#ffffff', ['#ff9fcf', '#ffffff', '#ffd84a']); kLawn(g, R, WORLD_W - 112, 134, 88, 70, '#a4dca0', '#ffffff', ['#ff9fcf', '#ffffff', '#ffd84a']); kLawn(g, R, 24, 620, 196, 106, '#a4dca0', '#ffffff', ['#ff9fcf', '#ffffff', '#b48af0']); kLawn(g, R, WORLD_W - 220, 662, 196, 66, '#a4dca0', '#ffffff', ['#ff9fcf', '#ffffff', '#ffd84a']); kBed(g, 140, 640, 52, 24, ['#ff9fcf', '#ffffff', '#b48af0']);
}
const kLolly = (c) => pk('lolly' + c, 18, 44, ({ r, e, g }) => { r(7, 16, 4, 28, PK); for (let y = 16; y < 43; y++) r(8, y, 2, 1, y % 6 < 3 ? '#ffffff' : c); e(9, 9, 8, 8, PK); e(9, 9, 7, 7, '#ffffff'); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.33, q = i * 0.17; g.lineTo(9.5 + Math.cos(a) * q, 9.5 + Math.sin(a) * q); } g.stroke(); r(4, 4, 2, 2, '#ffffff'); });
export function decorPastel(X) {
  const { add, cx } = X, pink = kBigTree('#f4a0c4', '#ffd0e4', '#cc6f9c'), lav = kBigTree('#c4a4ec', '#e2d0fa', '#9470c8');
  kPut(X, kCastle(0), cx - 99, 118); kPut(X, kCastle(1), cx + 99, 118);
  add(kCarousel(), 104, 414, 0, 66); X.block(42, 330, 166, 412); add(kTeacups(), WORLD_W - 100, 590, 0, 70); X.block(WORLD_W - 166, 536, WORLD_W - 34, 588);
  kPut(X, kShop('candy', '#ffe8f4', '#ff7ab8', '#ff9fcf'), WORLD_W - 68, 322); kPut(X, kShop('ice', '#eae0ff', '#8a6ac8', '#b48af0'), 68, 566);
  kRow(6, i => { for (const d of [-1, 1]) add(kLolly(['#ff7ab8', '#7ab8ff', '#b48af0'][i % 3]), cx + d * 38, [152, 234, 372, 454, 536, 638][i], 2, 8, { glow: '#ffb3d9', gy: 34 }); });
  for (const [x, y, k] of [[46, 206, 0], [90, 230, 1], [470, 186, 1], [518, 192, 0], [52, 700, 1], [104, 708, 0], [196, 700, 1], [368, 712, 0], [440, 708, 1], [510, 712, 0]]) add(k ? lav : pink, x, y, 6, 14);
  add(kBcart(), 412, 440, 6, 14); add(kBench2(), 400, 372, 0, 12); add(kBench2(), 160, 604, 0, 12); add(kTopiary('#b48af0'), cx - 44, 122, 3, 6); add(kTopiary('#b48af0'), cx + 44, 122, 3, 6);
}
// ---------- 사파리 ----------
export function groundGrass(X) {
  const { g, R, pathX } = X, A = [14, 128, 174, 300], B = [398, 372, WORLD_W - 14, 540]; kGb(g, 0, 0, WORLD_W, WORLD_H, '#92c866'); for (let i = 0; i < 26; i++) { const x = R() * WORLD_W, y = R() * WORLD_H; kGd(g, x, y, 26 + R() * 34, 10 + R() * 14, R() < 0.5 ? '#9ad070' : '#8ac05e'); } for (let i = 0; i < 2600; i++) kGb(g, R() * WORLD_W, R() * WORLD_H, 1, 2, R() < 0.55 ? '#7cb253' : '#aadc84');
  for (const [a, b, c, d] of [A, B]) { kGb(g, a, b, c - a, d - b, '#dcc07a'); for (let i = 0; i < 300; i++) kGb(g, a + R() * (c - a), b + R() * (d - b), 2, 1, R() < 0.5 ? '#c8a860' : '#ecd49a'); for (let i = 0; i < 16; i++) { const x = a + 8 + R() * (c - a - 16), y = b + 10 + R() * (d - b - 14); kGb(g, x, y - 4, 1, 5, '#b8983a'); kGb(g, x + 2, y - 3, 1, 4, '#d8b850'); kGb(g, x - 2, y - 2, 1, 3, '#d8b850'); } }
  kGd(g, 58, 276, 34, 13, '#b89a5a'); kGd(g, 58, 276, 30, 10, '#5fa8d8'); kGd(g, 54, 273, 18, 4, '#8fd0f0'); kGd(g, 500, 512, 36, 13, '#b89a5a'); kGd(g, 500, 512, 32, 10, '#5fa8d8'); kGd(g, 496, 509, 18, 4, '#8fd0f0');
  const road = (px, y, w) => { kGb(g, px - w - 3, y, w * 2 + 6, 1, '#a8845a'); kGb(g, px - w, y, w * 2, 1, '#dcbc88'); }; for (let y = 0; y < WORLD_H; y++) road(Math.round(pathX(y)), y, 24); for (let x = 118; x < 206; x++) { const y = 470 + Math.round(Math.sin(x / 40) * 4); kGb(g, x, y - 17, 1, 34, '#a8845a'); kGb(g, x, y - 14, 1, 28, '#dcbc88'); } for (let y = 0; y < WORLD_H; y++) road(Math.round(pathX(y)), y, 20);
  for (let y = 0; y < WORLD_H; y++) { const px = Math.round(pathX(y)); if (y % 5 < 3) for (const d of [-10, 9]) kGb(g, px + d, y, 4, 1, '#c8a470'); } for (let i = 0; i < 260; i++) { const y = R() * WORLD_H; kGb(g, pathX(y) - 19 + R() * 38, y, 2, 1, R() < 0.5 ? '#c4a06a' : '#ecd4a4'); }
  for (const [x, y] of [[250, 150], [380, 330], [150, 380], [300, 520], [360, 640], [180, 680], [480, 300], [40, 360]]) { for (let i = 0; i < 7; i++) { const X0 = x + R() * 26 - 13, Y0 = y + R() * 14 - 7; kGb(g, X0, Y0, 3, 1, ['#ffffff', '#ffd84a', '#ff9a5a'][i % 3]); kGb(g, X0 + 1, Y0 - 1, 1, 3, ['#ffffff', '#ffd84a', '#ff9a5a'][i % 3]); } }
}
function kPen(X, x0, y0, x1, y1) { const w = x1 - x0; X.add(kFenceH(w), (x0 + x1) / 2, y0 + 6, 0, 10); X.add(kFenceH(w), (x0 + x1) / 2, y1 + 4, 0, 10); X.add(kFenceV(y1 - y0), x0 < 100 ? x1 - 2 : x0 + 2, y1, 0, 10); X.block(x0, y0 - 6, x1, y1 + 4); }
export function decorGrass(X) {
  const { add } = X, ac = kAcacia('#6aa84a', '#94cc6a', '#4a7e34'), tr = kBigTree('#5fa548', '#8ccc6a', '#3f7a34');
  add(kGiraffe(0), 66, 224, 0, 20); add(kGiraffe(1), 124, 262, 0, 20); add(ac, 134, 186, 0, 30); kPen(X, 14, 128, 174, 300);
  add(kZebra(1), 440, 448, 0, 20); add(kZebra(0), 484, 484, 0, 20); add(ac, 500, 430, 0, 30); kPen(X, 398, 372, WORLD_W - 14, 540);
  kPut(X, kLionRock(), WORLD_W - 70, 216); kPut(X, kBus(), 76, 470); kPut(X, kHut(), 66, 644);
  for (const [x, y, k] of [[214, 128, 1], [420, 128, 1], [404, 262, 0], [464, 306, 1], [520, 330, 0], [36, 396, 1], [150, 560, 1], [352, 584, 0], [420, 634, 1], [500, 604, 1], [470, 706, 0], [530, 690, 1], [150, 712, 1], [380, 716, 1], [210, 236, 0]]) add(k ? tr : ac, x, y, 6, 16);
  add(kSignpost(), 246, 640, 3, 8); add(kSignpost(), 330, 338, 3, 8); add(kBench2(), 330, 480, 0, 12); add(kBench2(), 200, 330, 0, 12);
}
// ---------- 유러피언 어드벤처 ----------
export function groundCobble(X) {
  const { g, R, cx } = X; kGb(g, 0, 0, WORLD_W, WORLD_H, '#847c90'); for (let y = 0; y < WORLD_H; y += 8) { const off = (y / 8) % 2 ? 6 : 0; for (let x = -off; x < WORLD_W; x += 12) { const c = ['#a49cb0', '#9c94a8', '#aca4b8', '#a098ac'][Math.floor(R() * 4)]; kGb(g, x + 1, y + 1, 10, 6, c); kGb(g, x + 2, y + 1, 7, 1, shadeHex(c, 0.14)); } }
  kBrick(g, R, 0, 474, WORLD_W, 510, ['#c8bccc', '#c0b4c6', '#d0c4d4'], '#968aa0', '#e4dae6'); kBrick(g, R, cx - 26, 0, cx + 26, WORLD_H, ['#d4c8d4', '#ccc0ce', '#dcd0da'], '#9a8ea4', '#efe6ee');
  kDisc(g, cx, 300, 88, [['#cfc3d1', '#c5b8c8'], ['#ddb8b0', '#d2aca6'], ['#d8ccd8', '#cec1cf'], ['#ddb8b0', '']], 28, '#efe6ee');
}
export function decorCobble(X, lit = 1) {
  const { add, cx } = X, lamp = dLamp('#ffd27a'), au = kBigTree('#e8964a', '#ffc47a', '#b8682e');
  kPut(X, kHouse('bakery', '#fff0d8', '#c0543c', lit), 64, 190); kPut(X, kHouse('flower', '#ffe0ea', '#8a4a6a', lit), 64, 318); kPut(X, kHouse('home', '#e6f4dc', '#5a7a3a', lit), 64, 446); kPut(X, kHouse('clock', '#dcecff', '#4a6aa8', lit), 64, 640);
  kPut(X, kHouse('home', '#dcecff', '#4a6aa8', lit), WORLD_W - 64, 190); kPut(X, kWindmill(), WORLD_W - 70, 348); kPut(X, kHouse('mirror', '#f2e6ff', '#7a4aa8', lit), WORLD_W - 64, 462); kPut(X, kHouse('bakery', '#fff2c8', '#a8603a', lit), WORLD_W - 64, 640);
  for (const y of [214, 420, 604]) { add(kStrLights(196), cx, y, 0, 60, { glow: '#ffd27a', gy: 50, sy: y - 64 }); X.solid(cx - 95, y, 3); X.solid(cx + 95, y, 3); }
  kRow(5, i => { for (const d of [-1, 1]) add(lamp, cx + d * 38, [128, 180, 456, 530, 664][i], 2, 8, { glow: '#ffd27a' }); });
  add(kCafe('#e8606e'), 148, 548, 8, 20); add(kCafe('#4a8ad0'), 158, 412, 8, 20); add(kCafe('#7ab86a'), 418, 556, 8, 20); add(kTopiary('#a8683a'), 122, 196, 4, 8); add(kTopiary('#a8683a'), 122, 324, 4, 8); add(kTopiary('#a8683a'), 438, 196, 4, 8); add(kTopiary('#a8683a'), 438, 468, 4, 8);
  for (const [x, y] of [[40, 716], [116, 722], [444, 722], [520, 716]]) add(au, x, y, 6, 14); add(kBench2(), 176, 700, 0, 12); add(kBench2(), 384, 700, 0, 12); add(kBcart(), 398, 250, 6, 14);
}
