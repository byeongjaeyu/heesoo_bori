// ===================== 11장 제주 네 곳 (12/31) =====================
// 렌터카 주차장(rent11) → 귤밭(farm11) → 돌담길(wall11) → 바람 언덕(wind11). 규칙은 park.js 와 같음: 건물은 제 크기로 가장자리에 · 가운데는 비움 · 줄 맞춰 · 못 가는 곳은 block.
// 가장자리도 여기서 그림(THEME bare). 바람에 눕는 억새·풍차 날개·나는 귤잎은 overJeju(THEME drawOver).
import { shadeHex } from '../core/util.js';
import { VH, VW, ctx } from '../sys/dom.js';
import { G } from '../core/state.js';
import { csBoard, csCone, csSuv } from './coast.js';
import { kBench2, kBigTree, kGb, kGd, kPut, pk } from './park.js';
import { P } from './deco.js';
import { tCar, tDots, tHedge, tPave, tWater } from './town.js';
import { WORLD_H, WORLD_W, dLamp } from './world.js';

const JK = '#2b1b24', BAS = ['#5e5a68', '#6a6674', '#565262', '#726e7e'];

// ---------- 소품 ----------
/** 야자나무 */
export const jPalm = () => pk('jpalm', 64, 92, ({ r, e, ln }) => {
  e(32, 88, 13, 3, 'rgba(30,20,40,0.25)'); for (let i = 0; i < 52; i++) { const x = 30 + Math.sin(i / 52 * 1.5) * 4 - 2, w = 5 + i * 0.05; r(x - 1, 36 + i, w + 2, 1, JK); r(x, 36 + i, w, 1, i % 6 < 1 ? '#7a5434' : '#a8784a'); r(x, 36 + i, 2, 1, i % 6 < 1 ? '#8a6444' : '#c8985a'); }
  for (const [a, L] of [[-2.9, 27], [-2.35, 27], [-1.8, 24], [-1.25, 24], [-0.75, 27], [-0.2, 27], [0.35, 20], [2.8, 20]]) for (const [t, c] of /** @type {[number, string][]} */ ([[4, JK], [2, '#4fa04a'], [0, '#8ad070']])) { for (let i = 0; i < L; i++) { const x = 32 + Math.cos(a) * i, y = 34 + Math.sin(a) * i + (i / L) ** 2 * 17, h = Math.max(1, (1 - Math.abs(i / L - 0.45)) * 5); if (t === 4) r(x - 1, y - h / 2 - 1, 3, h + 3, c); else if (t === 2) r(x, y - h / 2, 1, h + 1, i % 3 ? c : '#3a7a3a'); else r(x, y - h / 2, 1, 1, c); } }
  for (const [x, y] of [[28, 38], [35, 39], [31, 41]]) { e(x, y, 3, 3, JK); e(x, y, 2, 2, '#8a5a34'); }
  void ln;
});
/** 돌하르방 (맵에 서 있는 것) */
export const jHaru = (k = 0) => pk('jharu' + k, 40, 60, ({ r, e }) => {
  const C = k ? '#7c7484' : '#6a6674', L = shadeHex(C, 0.2), D = shadeHex(C, -0.3); e(20, 56, 16, 3, 'rgba(30,20,40,0.3)'); r(3, 50, 34, 7, JK); r(4, 51, 32, 5, D); e(20, 39, 14, 15, JK); e(20, 39, 13, 14, C); e(20, 21, 12, 13, JK); e(20, 21, 11, 12, C); e(16, 34, 5, 9, L);
  e(20, 9, 13, 8, JK); e(20, 9, 12, 7, C); r(3, 11, 34, 5, JK); r(4, 12, 32, 3, L); for (const d of [-1, 1]) { e(20 + d * 5, 20, 4, 4, D); e(20 + d * 5, 20, 3, 3, '#f4f0e8'); r(20 + d * 5 - 1, 19, 2, 3, JK); } r(18, 21, 5, 7, D); r(18, 21, 4, 6, L); r(16, 30, 9, 1, D);
  r(8, 38, 12, 5, JK); r(9, 39, 11, 3, L); r(20, 43, 13, 5, JK); r(20, 44, 12, 3, L); for (const [x, y] of [[12, 28], [27, 32], [13, 47], [26, 50], [24, 8], [11, 13]]) r(x, y, 2, 1, D);
});
/** 현무암 돌담 (가로) */
export const jWallH = (w, h = 24) => pk('jwall' + w + '_' + h, w, h + 6, ({ r, e, ln }) => {
  void ln; r(0, h + 2, w, 3, 'rgba(30,20,40,0.25)'); let n = 0; for (let y = h + 2, row = 0; y > 6; y -= 8, row++) for (let x = (row % 2) * -6; x < w; x += 13) { const q = 6 + (n * 7) % 3, c = BAS[(n * 5 + row) % 4], cx = Math.max(4, Math.min(w - 5, x + 6)); n++; e(cx, y - 4, q, 4, JK); e(cx, y - 4, q - 1, 3, c); r(cx - q + 3, y - 7, q, 1, shadeHex(c, 0.25)); r(cx + 1, y - 4, 2, 1, shadeHex(c, -0.35)); if (n % 3 === 0) r(cx - 3, y - 3, 1, 1, shadeHex(c, -0.4)); }
});
/** 렌터카 사무실 */
const jOffice = () => pk('joffice', 148, 104, ({ r, o, win, awn }) => {
  r(4, 34, 140, 69, JK); r(5, 35, 138, 67, '#f8f4ec'); r(5, 35, 138, 3, '#ffffff'); r(0, 26, 148, 11, JK); r(1, 27, 146, 9, '#ffa62e'); r(1, 27, 146, 2, '#ffd08a'); o(26, 2, 96, 24, '#fff6e0'); r(26, 2, 96, 3, '#ffffff'); // 간판: 차 + 귤
  { const x = 40, y = 9; r(x + 4, y - 1, 16, 8, JK); r(x + 5, y, 14, 6, '#8fd0f0'); r(x, y + 5, 26, 7, JK); r(x + 1, y + 6, 24, 5, '#4a86d0'); r(x + 4, y + 10, 5, 4, JK); r(x + 17, y + 10, 5, 4, JK); } for (const x of [78, 90, 102]) { r(x - 4, 9, 10, 10, JK); r(x - 3, 10, 8, 8, '#ff9a2e'); r(x - 2, 11, 2, 2, '#ffd79a'); r(x + 1, 7, 4, 3, '#4f9a3f'); }
  win(12, 50, 30, 26, '#a8dcf8'); win(48, 50, 30, 26, '#a8dcf8'); o(90, 50, 40, 51, '#a8dcf8'); r(110, 50, 1, 51, JK); r(92, 52, 6, 34, '#e8f8ff'); r(113, 52, 6, 34, '#e8f8ff'); r(106, 74, 2, 8, '#ffa62e'); r(113, 74, 2, 8, '#ffa62e'); awn(8, 40, 74, '#ffa62e', '#ffffff', 9); r(5, 92, 82, 10, '#e0d4c0'); r(5, 91, 82, 1, JK);
});
/** 세차장 */
const jWash = () => pk('jwash', 104, 84, ({ r, o, e }) => { r(4, 14, 96, 69, JK); r(5, 15, 94, 67, '#dfeef8'); r(1, 6, 102, 11, JK); r(2, 7, 100, 9, '#4a9ad0'); r(2, 7, 100, 2, '#8ad0f4'); o(16, 28, 72, 54, '#5a6a80'); for (const x of [24, 76]) { r(x - 6, 30, 13, 52, JK); for (let y = 31; y < 81; y += 4) { r(x - 5, y, 11, 2, '#ff7ab8'); r(x - 5, y + 2, 11, 2, '#ffb0d4'); } } r(34, 30, 38, 10, JK); for (let x = 35; x < 71; x += 4) { r(x, 31, 2, 8, '#6fb8ff'); r(x + 2, 31, 2, 8, '#a8dcff'); } for (const [x, y, q] of [[40, 74, 4], [50, 78, 5], [60, 73, 4], [68, 77, 3]]) { e(x, y, q, q - 1, '#ffffff'); } });
/** 귤나무: k 1 = 낚싯줄 리본이 묶인 나무 */
export const jTree = (k = 0) => pk('jtree' + k, 58, 62, ({ r, e, ln }) => {
  e(29, 58, 18, 3, 'rgba(30,20,40,0.25)'); r(25, 40, 8, 18, JK); r(26, 41, 6, 16, '#8a5a3a'); r(26, 41, 2, 16, '#b07a4a'); for (const [x, y, q] of [[29, 19, 18], [15, 29, 13], [43, 29, 13], [29, 33, 14]]) e(x, y, q + 1, q, JK); for (const [x, y, q] of [[29, 19, 17], [15, 29, 12], [43, 29, 12], [29, 33, 13]]) e(x, y, q, q - 1, k ? '#5fb04a' : '#4a9a44'); for (const [x, y, q] of [[22, 12, 9], [11, 25, 6], [39, 24, 6]]) e(x, y, q, q - 2, k ? '#9ce07a' : '#7ac462');
  for (const [x, y] of [[20, 14], [34, 11], [41, 20], [12, 27], [25, 24], [48, 29], [33, 31], [20, 36], [39, 37], [8, 33]]) { e(x, y, 4, 4, JK); e(x, y, 3, 3, '#ff9a2e'); r(x - 2, y - 2, 2, 1, '#ffd79a'); }
  if (k) { r(23, 44, 12, 3, '#ffffff'); for (const d of [-1, 1]) { ln(29, 45, 29 + d * 9, 40, '#ffffff', 2); ln(29 + d * 9, 40, 29 + d * 9, 47, '#ffffff', 2); ln(29 + d * 9, 47, 29, 45, '#ffffff', 2); ln(29, 46, 29 + d * 5, 55, '#e8f0f4', 1); } r(27, 43, 5, 5, JK); r(28, 44, 3, 3, '#cfe6f0'); }
});
/** 귤 창고 */
const jBarn = () => pk('jbarn', 116, 104, ({ r, o, roof, win }) => { r(8, 36, 100, 66, JK); r(9, 37, 98, 64, '#f4e6d0'); for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { r(10 + x * 11 + (y % 2) * -4, 66 + y * 7, 10, 6, BAS[(x + y * 3) % 4]); } r(9, 65, 98, 1, JK); roof(58, 4, 74, 114, 32, '#e8762a'); o(42, 58, 32, 43, '#8a5a3a'); for (let x = 46; x < 74; x += 7) r(x, 59, 1, 41, '#6a4028'); r(43, 72, 30, 2, '#6a4028'); r(66, 80, 3, 4, '#ffd84a'); win(16, 46, 17, 14, '#a8dcf8'); win(83, 46, 17, 14, '#a8dcf8'); });
/** 귤 상자 (쌓인 수 n) */
export const jBoxes = (n) => pk('jboxes' + n, 40, 14 + n * 15, ({ r, e }) => { const H = 14 + n * 15; r(3, H - 3, 34, 3, 'rgba(30,20,40,0.25)'); for (let i = 0; i < n; i++) { const y = H - 17 - i * 15; r(3, y, 34, 16, JK); r(4, y + 1, 32, 14, '#ffd23e'); r(4, y + 1, 32, 2, '#ffe88a'); r(4, y + 6, 32, 1, '#d89a1a'); r(4, y + 11, 32, 1, '#d89a1a'); r(10, y + 7, 6, 3, '#a8781a'); r(24, y + 7, 6, 3, '#a8781a'); } const y = H - 17 - (n - 1) * 15; for (const x of [9, 17, 25, 31]) { e(x, y - 1, 5, 5, JK); e(x, y - 1, 4, 4, '#ff9a2e'); r(x - 2, y - 4, 2, 1, '#ffd79a'); } r(3, y + 2, 34, 1, JK); });
/** 손수레 */
const jCart = () => pk('jcart', 64, 42, ({ r, e, ln }) => { e(30, 39, 24, 2, 'rgba(30,20,40,0.25)'); ln(46, 24, 61, 12, JK, 4); ln(47, 25, 61, 13, '#c89a5a', 2); r(6, 14, 42, 16, JK); r(7, 15, 40, 14, '#b8844a'); r(7, 15, 40, 2, '#e0b478'); r(7, 22, 40, 1, '#8a5a34'); for (const x of [12, 21, 30, 39]) { e(x, 12, 6, 6, JK); e(x, 12, 5, 5, '#ff9a2e'); r(x - 3, 8, 2, 2, '#ffd79a'); } r(6, 14, 42, 2, JK); e(18, 33, 7, 7, JK); e(18, 33, 5, 5, '#8a96a8'); e(18, 33, 2, 2, JK); r(40, 30, 3, 9, JK); });
/** 초가집 (돌벽 + 그물 묶은 지붕) */
const jChoga = (k = 0) => pk('jchoga' + k, 122, 96, ({ r, o, e, ln }) => {
  r(12, 46, 98, 48, JK); for (let y = 0; y < 6; y++) for (let x = 0; x < 9; x++) { const c = BAS[(x * 3 + y * 5) % 4]; r(13 + x * 11 - (y % 2) * 4, 47 + y * 8, 10, 7, c); r(13 + x * 11 - (y % 2) * 4, 47 + y * 8, 10, 1, shadeHex(c, 0.2)); } r(8, 46, 5, 48, JK); r(109, 46, 5, 48, JK);
  for (let i = 0; i < 44; i++) { const q = Math.round(58 * Math.sqrt(1 - ((43 - i) / 46) ** 2)); r(61 - q - 1, 6 + i, q * 2 + 2, 1, JK); r(61 - q, 6 + i, q * 2, 1, i % 5 === 4 ? '#c8a050' : '#e0bc6a'); r(61 - q, 6 + i, Math.max(2, q * 0.35), 1, i % 5 === 4 ? '#d8b460' : '#f4d890'); } for (let x = 12; x < 112; x += 14) for (let y = 14; y < 50; y += 10) { const q = 58 * Math.sqrt(1 - ((49 - y) / 46) ** 2); if (Math.abs(x - 61) < q - 4) { ln(x, y, x + 7, y + 5, '#a8803a', 1); ln(x + 7, y + 5, x + 14, y, '#a8803a', 1); } } r(3, 49, 116, 3, JK); r(4, 50, 114, 1, '#a8803a');
  o(50, 58, 24, 36, k ? '#6a8a5a' : '#8a5a3a'); r(62, 58, 1, 36, JK); r(58, 74, 2, 4, '#ffd84a'); r(65, 74, 2, 4, '#ffd84a'); o(24, 62, 16, 14, '#fff0c8'); r(32, 62, 1, 14, JK); r(24, 69, 16, 1, JK); o(84, 62, 16, 14, '#fff0c8'); r(92, 62, 1, 14, JK); r(84, 69, 16, 1, JK); e(0, 0, 0, 0, JK);
});
/** 유채꽃 무더기 */
const jCanola = (k = 0) => pk('jcanola' + k, 34, 26, ({ r }) => { for (let i = 0; i < 9; i++) { const x = 3 + i * 3.4, h = 11 + (i * 5 + k * 3) % 7; r(x, 25 - h, 1, h, '#5a9a3a'); r(x - 2, 25 - h - 3, 5, 4, '#e0b81a'); r(x - 1, 25 - h - 4, 3, 4, '#ffe14a'); r(x, 25 - h - 4, 1, 1, '#fff6b0'); if (i % 2) r(x + 1, 25 - h / 2, 2, 1, '#7ab84a'); } });
/** 풍력 발전기 기둥 (날개는 overJeju) */
const jTurbine = () => pk('jturbine', 30, 128, ({ r, e }) => { e(15, 124, 13, 3, 'rgba(30,20,40,0.25)'); for (let i = 0; i < 108; i++) { const w = 4 + i * 0.05; r(15 - w / 2 - 1, 16 + i, w + 2, 1, JK); r(15 - w / 2, 16 + i, w, 1, '#f4f8fc'); r(15 + w / 2 - 2, 16 + i, 2, 1, '#c8d4e0'); } r(9, 9, 13, 9, JK); r(10, 10, 11, 7, '#ffffff'); });
/** 바닥에 떨어진 감귤 모자 */
export const jHat = () => pk('jhat', 24, 16, ({ r, e }) => { e(12, 13, 11, 2, 'rgba(30,20,40,0.2)'); e(12, 8, 8, 6, JK); e(12, 8, 7, 5, '#ffa62e'); e(12, 11, 11, 3, JK); e(12, 11, 10, 2, '#ffc861'); r(13, 1, 5, 3, JK); r(14, 1, 3, 2, '#4f9a3f'); r(8, 6, 2, 1, '#ffd79a'); });
/** 길 안내 */
const jSign = () => pk('jsign', 44, 48, ({ r }) => { r(20, 8, 5, 39, JK); r(21, 9, 3, 37, '#a8734a'); for (const [x, y, w, c, d] of [[6, 5, 32, '#ffa62e', 1], [4, 18, 32, '#6fb8ff', -1]]) { r(+x, +y, +w, 10, JK); r(+x + 1, +y + 1, +w - 2, 8, String(c)); const t = d === 1 ? +x + +w : +x - 3; r(t, +y + 2, 3, 6, JK); r(+x + 6, +y + 4, +w - 13, 1, JK); r(+x + 6, +y + 6, +w - 17, 1, JK); } });
/** 평상 (귤 쉬는 자리) */
const jBench = () => pk('jbench', 60, 34, ({ r, e }) => { e(30, 31, 26, 2, 'rgba(30,20,40,0.25)'); r(3, 10, 54, 14, JK); for (let y = 0; y < 3; y++) r(4, 11 + y * 4, 52, 4, y % 2 ? '#c8945a' : '#d8a86a'); r(3, 24, 5, 8, JK); r(52, 24, 5, 8, JK); for (const [x, y] of [[20, 13], [26, 11], [32, 14]]) { e(x, y, 4, 4, JK); e(x, y, 3, 3, '#ff9a2e'); } });

// ---------- 바닥 공용 ----------
const grass = (g, R, c, T) => { kGb(g, 0, 0, WORLD_W, WORLD_H, c); tDots(g, R, 0, 0, WORLD_W, WORLD_H, 2600, T, 2, 1); for (let i = 0; i < 260; i++) { const x = R() * WORLD_W, y = R() * WORLD_H; kGb(g, x, y - 3, 1, 4, T[0]); kGb(g, x + 2, y - 2, 1, 3, T[1]); } };
/** 구불구불한 흙길 (가운데 pathX) */
const dirt = (X, w, c, edge) => { const { g, R, pathX } = X; for (let y = 0; y < WORLD_H; y++) { const x = pathX(y), q = w + Math.sin(y / 23) * 5; kGb(g, x - q - 3, y, q * 2 + 6, 1, edge); kGb(g, x - q, y, q * 2, 1, c); } for (let i = 0; i < 420; i++) { const y = R() * WORLD_H, x = pathX(y) + (R() - 0.5) * w * 1.9; kGb(g, x, y, 3, 1, shadeHex(c, R() < 0.5 ? -0.08 : 0.08)); } };
/** 가장자리 돌담 (좌우) */
const edgeWall = (g, x, d) => { for (let y = 0; y < WORLD_H; y += 9) for (let k = 0; k < 2; k++) { const px = x + d * k * 9 + (y / 9 % 2) * 3, c = BAS[(y / 9 + k * 2) % 4]; kGd(g, px, y + 4, 7, 5, JK); kGd(g, px, y + 4, 6, 4, c); kGb(g, px - 3, y + 1, 5, 1, shadeHex(c, 0.25)); } };

// ---------- STAGE 42 렌터카 주차장 ----------
const BAY_Y = 300, BAY_H = 50;
export function groundRent11(X) {
  const { g, R, cx } = X; kGb(g, 0, 0, WORLD_W, WORLD_H, '#7a7f90'); tDots(g, R, 0, 0, WORLD_W, WORLD_H, 2400, ['#727788', '#848a9c', '#6c7182'], 2, 1); for (let i = 0; i < 14; i++) kGd(g, 60 + R() * 440, 160 + R() * 560, 22 + R() * 26, 8 + R() * 8, R() < 0.5 ? '#767b8c' : '#7f8596');
  tWater(g, R, 0, 0, WORLD_W, 60); kGb(g, 0, 58, WORLD_W, 3, '#eaf6ff'); kGb(g, 0, 61, WORLD_W, 24, '#f2e2b8'); tDots(g, R, 0, 62, WORLD_W, 84, 160, ['#e0cc98', '#fff2d0'], 2, 1); kGb(g, 0, 84, WORLD_W, 3, JK); tPave(g, R, 0, 87, WORLD_W, 122, 14, ['#e4dcd0', '#dcd4c8', '#ece4d8'], '#c4b8a8'); for (const [a, b] of [[0, 178], [398, WORLD_W]]) tPave(g, R, a, 122, b, 268, 14, ['#e4dcd0', '#dcd4c8', '#ece4d8'], '#c4b8a8'); kGb(g, 178, 122, 4, 146, '#9a92a2'); kGb(g, 394, 122, 4, 146, '#9a92a2'); kGb(g, 0, 266, 180, 4, '#9a92a2'); kGb(g, 396, 266, 170, 4, '#9a92a2'); kGb(g, 178, 120, 220, 4, '#9a92a2');
  tPave(g, R, cx - 32, 40, cx + 32, 124, 14, ['#ffd8a0', '#ffcf90', '#ffe2b4'], '#e0a860'); const Wh = '#eef0f6';
  for (const d of [-1, 1]) { const a = d < 0 ? 16 : WORLD_W - 110; for (let i = 0; i <= 7; i++) kGb(g, a, BAY_Y + i * BAY_H - 1, 94, 3, Wh); kGb(g, d < 0 ? 16 : WORLD_W - 18, BAY_Y, 3, BAY_H * 7, Wh); }
  // 화살표가 서로 다른 쪽을 가리키는 바닥 (이 장 내비가 그린 것)
  const ar = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); for (let i = 0; i < 11; i++) { g.fillStyle = Wh; g.fillRect(-i, -20 + i, i * 2 + 1, 1); } g.fillRect(-4, -9, 9, 30); g.restore(); }; ar(cx - 30, 250, 0); ar(cx + 34, 330, 1.57); ar(cx - 34, 420, -1.57); ar(cx + 28, 500, 0); ar(cx - 26, 600, 2.4); for (let y = 170; y < WORLD_H; y += 28) kGb(g, cx - 1, y, 3, 14, '#ffd35a');
  // 방지턱
  for (const y of [560, 384]) { kGb(g, cx - 92, y, 184, 11, JK); for (let i = 0; i < 15; i++) for (let k = 0; k < 9; k++) kGb(g, cx - 91 + i * 12 + k, y + 1 + k, 6, 1, '#ffd35a'); }
  tHedge(X, ['#6aa84a', '#a0d070', '#40742e'], 122, false); kGb(g, cx - 56, WORLD_H - 14, 112, 14, '#7a7f90');
}
export function decorRent11(X) {
  const { add, cx } = X, palm = jPalm(), lamp = dLamp('#ffe68a'); X.block(0, 0, cx - 33, 86); X.block(cx + 33, 0, WORLD_W, 86); kPut(X, jOffice(), 84, 240); kPut(X, jWash(), WORLD_W - 70, 238);
  const cars = [[tCar('#ffffff'), csSuv('#ffa62e'), 0, tCar('#8fd0f0'), tCar('#ffffff'), 0, csSuv('#e8606e')], [tCar('#ffb04a', 1), 0, csSuv('#ffffff', 1), tCar('#7ccf9a', 1), 0, csSuv('#4a86d0', 1), tCar('#ffffff', 1)]];
  [-1, 1].forEach((d, k) => { let y0 = 0, y1 = 0; const flush = () => { if (y1) X.block(d < 0 ? 18 : WORLD_W - 110, y0, d < 0 ? 110 : WORLD_W - 18, y1); y0 = y1 = 0; }; cars[k].forEach((c, i) => { const y = BAY_Y + i * BAY_H + 43; if (c) { add(c, d < 0 ? 66 : WORLD_W - 66, y, 0, 30); if (!y1) y0 = y - 30; y1 = y; } else { flush(); add(csCone(), d < 0 ? 100 : WORLD_W - 100, y - 6, 2, 6); } }); flush(); });
  for (const x of [30, 112, 196, 364, 448, 530]) add(palm, x, 112, 0, 20); for (const d of [-1, 1]) { add(palm, cx + d * 128, 262, 5, 16); add(palm, cx + d * 146, 700, 5, 16); for (const y of [180, 440, 620]) add(lamp, cx + d * 122, y, 2, 8, { glow: '#ffe68a' }); } add(jHaru(0), cx - 52, 150, 8, 18); add(jHaru(1), cx + 52, 150, 8, 18); add(jSign(), cx + 84, 706, 4, 14); add(csBoard(), 72, 716, 0, 24); X.block(42, 704, 104, 717); add(kBench2(), WORLD_W - 150, 150, 0, 12); add(P.vending(), 158, 252, 5, 12); 
}
// ---------- STAGE 43 귤밭 ----------
/** 낚싯줄이 묶인 나무 자리 (이야기) */
export const TREE11 = { x: 452, y: 326 };
export function groundFarm11(X) {
  const { g, R, cx } = X; grass(g, R, '#86c060', ['#74ae52', '#98d070', '#6aa24a']); for (const d of [-1, 1]) for (const x of [70, 150]) { const px = d < 0 ? x : WORLD_W - x; kGb(g, px - 30, 130, 60, 590, '#a8865a'); for (let y = 130; y < 720; y += 6) kGb(g, px - 30, y, 60, 1, y % 12 ? '#98764c' : '#b8966a'); for (let y = 130; y < 720; y += 4) { kGb(g, px - 31, y, 2, 2, '#6aa24a'); kGb(g, px + 29, y + 2, 2, 2, '#6aa24a'); } }
  dirt(X, 58, '#d8b888', '#b8966a'); kGd(g, cx, 300, 104, 62, '#b8966a'); kGd(g, cx, 300, 100, 58, '#dcbe90'); for (let i = 0; i < 46; i++) { const a = R() * 6.28, q = R() * 90; kGb(g, cx + Math.cos(a) * q, 300 + Math.sin(a) * q * 0.55, 3, 1, '#c8a878'); }
  for (let i = 0; i < 34; i++) { const x = 40 + R() * 480, y = 130 + R() * 590; if (Math.abs(x - cx) < 70 && R() < 0.7) continue; kGd(g, x, y, 4, 4, JK); kGd(g, x, y, 3, 3, '#ff9a2e'); kGb(g, x - 1, y - 2, 1, 1, '#ffd79a'); } edgeWall(g, 6, -1); edgeWall(g, WORLD_W - 6, 1); for (let x = 0; x < WORLD_W; x += 12) if (Math.abs(x - cx) > 36) for (let k = 0; k < 2; k++) { const c = BAS[(x / 12 + k) % 4]; kGd(g, x + k * 5, 4 + k * 7, 7, 5, JK); kGd(g, x + k * 5, 4 + k * 7, 6, 4, c); } kGd(g, TREE11.x, TREE11.y - 4, 34, 18, '#fff0a0'); kGd(g, TREE11.x, TREE11.y - 4, 28, 14, '#b8e07a');
}
export function decorFarm11(X) {
  const { add, cx } = X; X.block(0, 0, 18, WORLD_H); X.block(WORLD_W - 18, 0, WORLD_W, WORLD_H); X.block(0, 0, cx - 34, 20); X.block(cx + 34, 0, WORLD_W, 20); kPut(X, jBarn(), 92, 126);
  for (const d of [-1, 1]) for (const x of [70, 150]) for (let i = 0; i < 6; i++) { const y = 212 + i * 98 + (x === 150 ? 40 : 0), px = d < 0 ? x : WORLD_W - x; if (y > 716 || (Math.abs(px - TREE11.x) < 70 && Math.abs(y - TREE11.y) < 62)) continue; add(jTree(0), px, y, 0, 24); X.block(px - 17, y - 16, px + 17, y); }
  add(jTree(1), TREE11.x, TREE11.y, 0, 24, { glow: '#fff0a0', gy: 30 }); X.block(TREE11.x - 14, TREE11.y - 12, TREE11.x + 14, TREE11.y); add(jCart(), 412, 124, 0, 24); X.block(386, 112, 440, 124); add(jBoxes(3), 498, 126, 0, 18); add(jBoxes(2), 462, 130, 0, 18); X.block(442, 116, 518, 130); add(jBoxes(2), 176, 128, 8, 16); add(jBoxes(1), 214, 420, 8, 16); add(jBoxes(1), 350, 560, 8, 16); add(jBench(), 214, 690, 0, 22); X.block(188, 676, 240, 690); add(jHaru(0), cx - 54, 86, 8, 16); add(jHaru(1), cx + 54, 86, 8, 16); add(jSign(), cx + 70, 712, 4, 14);
}
// ---------- STAGE 44 돌담길 ----------
/** 조약돌 발자국 자리 (이야기) */
export const FOOT11 = { x: 196, y: 420 };
export function groundWall11(X) {
  const { g, R, cx, pathX } = X; grass(g, R, '#94c25c', ['#80ae4c', '#a8d470', '#76a246']); // 유채밭
  for (const [x0, x1] of [[0, 120], [WORLD_W - 120, WORLD_W]]) for (let i = 0; i < 1500; i++) { const x = x0 + R() * (x1 - x0), y = 20 + R() * (WORLD_H - 20); kGb(g, x, y, 1, 4, '#5a9a3a'); kGb(g, x - 1, y - 2, 3, 3, R() < 0.3 ? '#e0b81a' : '#ffe14a'); }
  dirt(X, 92, '#d4c4a4', '#a89878'); for (let i = 0; i < 90; i++) { const y = R() * WORLD_H, x = pathX(y) + (R() - 0.5) * 150; kGd(g, x, y, 3, 2, BAS[Math.floor(R() * 4)]); kGb(g, x - 1, y - 1, 2, 1, '#a8a4b4'); }
  // 조약돌로 만든 발 세 쌍: 큰 발 · 작은 발 · 콩알만 한 발 네 개
  { const { x, y } = FOOT11, st = (a, b, q) => { kGd(g, a, b, q, Math.max(1, q * 0.7), JK); kGd(g, a, b, Math.max(1, q - 1), Math.max(1, q * 0.7 - 1), '#f4ecdc'); }; kGd(g, x, y, 40, 20, '#e4d8bc'); const foot = (a, b, k) => { st(a, b + 3 * k, 3 * k); st(a, b - 2 * k, 2.4 * k); for (let i = -1; i <= 1; i++) st(a + i * 2 * k, b - 6 * k, 1.4 * k); }; foot(x - 26, y, 1.3); foot(x - 15, y, 1.3); foot(x + 4, y + 1, 1); foot(x + 12, y + 1, 1); for (const [a, b] of [[24, -4], [31, -4], [24, 4], [31, 4]]) { st(x + a, y + b, 2); } }
  kGb(g, 0, 0, cx - 40, 16, '#4a4654'); kGb(g, cx + 40, 0, WORLD_W, 16, '#4a4654');
}
export function decorWall11(X) {
  const { add, cx, pathX } = X; for (let y = 60; y < WORLD_H; y += 24) for (const d of [-1, 1]) { const x = Math.round(pathX(y) + d * 118); const gap = d < 0 && Math.abs(y - FOOT11.y) < 40; if (d < 0) X.block(0, y - 24, gap ? x - 34 : x + 24, y + 2); else X.block(x - 24, y - 24, WORLD_W, y + 2); if (!gap) add(jWallH(46, 26), x, y, 0, 20); } // 담 바깥은 통째로 막음 (몬스터가 갇혀 생기지 않게)
  X.block(0, 0, cx - 36, 34); X.block(cx + 36, 0, WORLD_W, 34);
  add(jChoga(0), 62, 262, 0, 40); add(jChoga(1), WORLD_W - 60, 420, 0, 40); add(jChoga(0), WORLD_W - 58, 660, 0, 40); add(jChoga(1), 60, 610, 0, 40); for (const [x, y] of [[40, 150], [86, 330], [40, 480], [70, 700], [520, 130], [478, 300], [522, 540], [500, 720], [30, 380], [534, 240]]) add(jCanola((x + y) % 2), x, y, 0, 14); for (const d of [-1, 1]) { add(jHaru(d < 0 ? 0 : 1), cx + d * 48, 96, 8, 16); } add(kBigTree('#5a9a48', '#8ac46a', '#3a7434'), 118, 170, 0, 14); add(jBench(), Math.round(pathX(560)) + 64, 566, 0, 20); X.block(Math.round(pathX(560)) + 38, 552, Math.round(pathX(560)) + 90, 566);
}
// ---------- FINAL 바람 언덕 ----------
/** 바람막이 돌담들: 뒤(아래쪽 네모)에 있으면 바람이 안 붊 */
export const LEE11 = [[150, 250], [410, 250], [150, 480], [410, 480]];
export function groundWind11(X) {
  const { g, R, cx, W } = X; W.lee = lee11; grass(g, R, '#a8c26a', ['#96b05a', '#bcd480', '#8aa452']); tWater(g, R, 0, 0, WORLD_W, 56, ['#3a86c0', '#5aa4d8', '#c0e8ff']); for (const [x, w, h, c] of /** @type {[number, number, number, string][]} */ ([[90, 130, 26, '#7aa86a'], [470, 150, 30, '#6a9a5e']])) for (let i = 0; i < h; i++) { const q = w / 2 * Math.sqrt(1 - ((h - 1 - i) / h) ** 2); kGb(g, x - q, 58 - h + i, q * 2, 1, i < 2 ? shadeHex(c, 0.2) : c); } for (let x = 0; x < WORLD_W; x += 2) { const y = 58 + Math.sin(x / 19) * 5 + Math.sin(x / 7) * 2; kGb(g, x, y - 4, 2, 4, '#eaf8ff'); kGb(g, x, y, 2, 10, '#5a5664'); kGb(g, x, y + 8, 2, 3, '#8aa452'); }
  dirt(X, 40, '#d8c89a', '#b0a070'); kGd(g, cx, 300, 128, 76, '#b4cc76'); kGd(g, cx, 300, 122, 70, '#bed682'); for (const [x, y] of LEE11) { kGd(g, x, y + 14, 44, 18, '#98b45e'); kGd(g, x, y + 14, 40, 15, '#a4be68'); } W.reeds = []; for (let i = 0; i < 230; i++) { const d = R() < 0.5 ? -1 : 1, x = cx + d * (150 + R() * 130), y = 90 + R() * 640; if (LEE11.some(([a, b]) => Math.abs(x - a) < 50 && Math.abs(y - b) < 34)) continue; W.reeds.push([Math.round(x), Math.round(y), 9 + Math.round(R() * 8), R()]); } W.reeds.sort((a, b) => a[1] - b[1]);
  kGb(g, 0, WORLD_H - 8, WORLD_W, 8, '#6a7a42');
}
export function decorWind11(X) {
  const { add, cx, W } = X; X.block(0, 0, cx - 34, 74); X.block(cx + 34, 0, WORLD_W, 74); X.block(0, 0, 14, WORLD_H); X.block(WORLD_W - 14, 0, WORLD_W, WORLD_H); for (const [x, y] of LEE11) { add(jWallH(74, 24), x, y, 0, 30); X.block(x - 37, y - 16, x + 37, y); } W.blades = [[66, 176], [494, 176], [40, 640]]; for (const [x, y] of W.blades) add(jTurbine(), x, y, 7, 20); add(jSign(), cx + 60, 716, 4, 14); add(jHaru(0), cx - 58, 112, 8, 16); add(jHaru(1), cx + 58, 112, 8, 16);
  for (const [x, y] of [[cx - 60, 356], [cx + 74, 262], [cx + 40, 400], [cx - 92, 258], [cx + 104, 340], [cx - 20, 232], [cx - 112, 540], [cx + 120, 610], [cx + 6, 560]]) add(jHat(), x, y, 0, 8, { hat11: 1 }); add(jBench(), 104, 716, 0, 22); X.block(78, 702, 130, 716); add(jCanola(0), 510, 720, 0, 14); add(jCanola(1), 470, 690, 0, 14);
}
/** 바람에 눕는 억새 · 도는 날개 · 날리는 잎 (바닥 바로 위) */
export function overJeju(W, T, cy) {
  const b = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }, wd = W.wind || { a: 0, k: 0.12 }, wx = Math.cos(wd.a || 0) * (wd.k || 0), cx = G.cam.x;
  if (W.reeds) for (const [x, y, h, q] of W.reeds) { if (y < cy - 4 || y - h > cy + VH + 4 || x < cx - 12 || x > cx + VW + 12) continue; const s = wx * 18 + Math.sin(T * (3 + Math.abs(wx) * 8) + q * 9 + x * 0.05) * (1 + Math.abs(wx) * 4); for (let i = 0; i < h; i++) { const k = i / h; b(x + s * k * k, y - i, 1, 1, '#a89a5a'); } b(x + s - 1, y - h - 4, 3, 5, '#f4ecd8'); b(x + s * 1.15, y - h - 6, 2, 3, '#ffffff'); b(x + 3 + s * 0.8, y - h * 0.8, 2, 4, '#e8dcc0'); }
}
/** 풍차 날개 (소품 위) */
export function bladesJeju(W, x, y) { { const k = 0.8 + ((W.wind && W.wind.k) || 0) * 5, X = x, Y = y - 114; if (y === W.blades[0][1] && x === W.blades[0][0]) W.spin = (W.spin || 0) + 0.016 * k; for (let i = 0; i < 3; i++) { const a = W.spin + i * 2.0944 + x; for (let q = 3; q < 40; q++) { const w = q < 9 ? 2 : Math.max(1, 5 - q * 0.1); ctx.fillStyle = JK; ctx.fillRect(Math.round(X + Math.cos(a) * q - w / 2 - 0.5), Math.round(Y + Math.sin(a) * q - w / 2 - 0.5), w + 1, w + 1); } for (let q = 3; q < 39; q++) { const w = q < 9 ? 1 : Math.max(1, 4 - q * 0.09); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(X + Math.cos(a) * q - w / 2), Math.round(Y + Math.sin(a) * q - w / 2), w, w); } } ctx.fillStyle = JK; ctx.fillRect(X - 3, Y - 3, 6, 6); ctx.fillStyle = '#e8414f'; ctx.fillRect(X - 2, Y - 2, 4, 4); } }
/** 이 자리가 돌담 뒤(바람 안 부는 곳)인지 */
export const lee11 = (x, y) => LEE11.some(([a, b]) => Math.abs(x - a) < 44 && y > b - 4 && y < b + 38);
