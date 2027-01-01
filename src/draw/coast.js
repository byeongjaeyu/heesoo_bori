// ===================== 2장 바다낚시터 네 곳 (12/25 사용자 「응」 — 마을만 번듯하고 사냥터는 소품을 흩뿌린 예전 맵이라 새로 그림) =====================
// 주차장(lot) → 낮 좌대(pier) → 밤 좌대(night) → 갯바위 대물탕(rock). 규칙은 park.js 와 같음: 건물은 제 크기로 가장자리에 · 가운데는 싸울 자리로 비움 · 소품은 줄 맞춰 · 못 가는 곳은 block.
// 가장자리도 여기서 그림(THEME bare). 움직이는 물결·물고기 그림자·찌는 overCoast(THEME drawOver) — W.sea 물 네모 · W.pools 탕 · W.floats 찌 · W.shore 바위 물가.
import { pEll } from './sprite.js';
import { shadeHex } from '../core/util.js';
import { VH, ctx } from '../sys/dom.js';
import { P } from './deco.js';
import { kBench2, kBigTree, kDisc, kGb, kGd, kLawn, kPut, kRow, kTicket, pk } from './park.js';
import { tBoat, tCar, tDots, tFish, tHedge, tLight, tNets, tParasol, tPave, tPlank, tRock, tRowboat, tWater } from './town.js';
import { WORLD_H, WORLD_W, dLamp } from './world.js';

const CSK = '#2b1b24';
const SEA_N = ['#0c2244', '#163460', '#2a4c80'], SEA_R = ['#1a3a66', '#245083', '#5a8cc0'];

// ---------- 건물 ----------
/** 낚시터 관리동 (2층, 지붕 위에 큰 참돔) */
const csOffice = () => pk('csoffice', 140, 132, ({ r, o, e, win, awn }) => {
  r(5, 44, 130, 87, CSK); r(6, 45, 128, 85, '#f4f8fc'); for (let y = 51; y < 88; y += 6) r(6, y, 128, 1, '#dbe5ee'); r(6, 45, 3, 85, '#ffffff'); r(130, 45, 4, 85, '#d4dee8');
  r(1, 38, 138, 8, CSK); r(2, 39, 136, 6, '#3a78c0'); r(2, 39, 136, 2, '#7ab4ec');
  // 지붕 위 참돔 간판
  for (const x of [48, 88]) { r(x, 26, 5, 13, CSK); r(x + 1, 27, 3, 12, '#8a96a8'); }
  e(66, 17, 33, 14, CSK); for (let i = 0; i < 15; i++) r(97 + i, 17 - i * 0.9 - 2, 2, i * 1.8 + 5, CSK); for (let i = 0; i < 12; i++) r(98 + i, 17 - i * 0.9 - 1, 2, i * 1.8 + 3, '#e8606e');
  e(66, 17, 32, 13, '#ff8a94'); e(66, 21, 28, 8, '#ffb4ba'); e(66, 24, 22, 5, '#fff0ee'); for (let i = 0; i < 26; i++) r(52 + i, 3 - Math.sin(i / 25 * 3.14) * 3, 1, 4, i % 4 ? '#e8606e' : CSK);
  e(46, 13, 4, 4, CSK); e(46, 13, 3, 3, '#ffffff'); r(45, 12, 2, 3, CSK); r(34, 19, 7, 1, CSK); r(54, 9, 1, 15, '#e8606e'); for (let i = 0; i < 9; i++) r(62 + (i % 5) * 7, 11 + Math.floor(i / 5) * 6, 3, 1, '#e8606e'); for (let i = 0; i < 6; i++) r(60 + i * 0.6, 17 + i, 7 - i, 1, '#e8606e');
  for (const x of [16, 46, 76, 106]) win(x, 54, 18, 17, '#a8dcf8'); r(8, 78, 124, 2, CSK); r(8, 79, 124, 1, '#ffffff'); for (let x = 10; x < 132; x += 6) r(x, 79, 1, 8, CSK); r(6, 86, 128, 1, CSK); r(6, 87, 128, 43, '#d8e8f4');
  o(56, 98, 28, 31, '#a8dcf8'); r(70, 98, 1, 31, CSK); r(57, 99, 4, 20, '#e8f8ff'); r(72, 99, 4, 20, '#e8f8ff'); r(66, 113, 2, 5, '#ffd84a'); r(73, 113, 2, 5, '#ffd84a'); r(52, 129, 36, 3, '#c8bca8');
  // 왼쪽: 구명조끼 걸이 · 오른쪽: 활어 수조
  o(14, 100, 32, 22, '#8a5f3e'); for (const [x, c] of [[17, '#ff8a3c'], [27, '#ffd84a'], [37, '#ff8a3c']]) { r(+x, 103, 7, 16, CSK); r(+x + 1, 104, 5, 14, String(c)); r(+x + 3, 104, 1, 14, '#ffffff'); r(+x + 1, 110, 5, 1, CSK); }
  o(94, 100, 32, 22, '#4fa8d8'); r(94, 100, 32, 2, '#cff0ff'); tFish({ r, e }, 103, 108, '#ff8a94', 0.6); tFish({ r, e }, 114, 116, '#ffd84a', 0.6); r(94, 119, 32, 3, '#e8d8a8');
  awn(8, 89, 124, '#3a78c0', '#ffffff', 9);
});
/** 미끼 가게 (컨테이너) — 이 장 몬스터가 여기서 도망침: 엎어진 미끼통 */
export const csBait = () => pk('csbait', 116, 98, ({ r, o, e, awn }) => {
  r(4, 36, 108, 60, CSK); for (let x = 5; x < 111; x += 5) { r(x, 37, 5, 58, '#58b08c'); r(x, 37, 1, 58, '#7cd0ac'); r(x + 4, 37, 1, 58, '#3f8a6c'); } r(5, 37, 106, 2, '#a4e8cc'); r(5, 91, 106, 4, '#3f8a6c'); r(2, 94, 112, 3, CSK); r(3, 94, 110, 2, '#c8bca8');
  o(14, 56, 60, 24, '#4a3230'); r(14, 66, 60, 1, '#8a5f3e'); for (let i = 0; i < 5; i++) { o(17 + i * 11, 59, 8, 6, ['#e8606e', '#6fb8ff', '#ffd84a', '#ffffff', '#ff9fc4'][i]); } for (let i = 0; i < 4; i++) { r(20 + i * 14, 69, 8, 8, '#d8a868'); r(20 + i * 14, 69, 8, 2, '#f0d0a0'); r(22 + i * 14, 72, 4, 2, '#f28cc0'); }
  o(12, 80, 64, 4, '#d8a868'); awn(10, 46, 68, '#ff7ab8', '#ffffff', 10); o(84, 54, 20, 40, '#f4f0e8'); r(87, 58, 14, 14, CSK); r(88, 59, 12, 12, '#a8dcf8'); r(88, 59, 4, 6, '#e8f8ff'); r(100, 76, 2, 4, '#ffd84a');
  // 지붕 간판: 지렁이
  for (const x of [30, 82]) r(x, 28, 3, 9, CSK); o(18, 4, 78, 25, '#fff6e0'); r(18, 4, 78, 2, '#ffffff'); r(18, 27, 78, 2, '#e8d4a8');
  for (let i = 0; i < 44; i++) e(30 + i, 16 + Math.round(Math.sin(i / 5.2) * 5), 4, 4, CSK); for (let i = 0; i < 44; i++) e(30 + i, 16 + Math.round(Math.sin(i / 5.2) * 5), 3, 3, i % 8 < 2 ? '#d86aa0' : '#f28cc0'); { const x = 76, y = 16 + Math.round(Math.sin(44 / 5.2) * 5); e(x, y, 6, 6, CSK); e(x, y, 5, 5, '#f8a4d0'); r(x - 2, y - 2, 2, 3, CSK); r(x + 2, y - 2, 2, 3, CSK); r(x - 1, y + 2, 3, 1, CSK); }
});
/** 엎어진 미끼통 (꿈틀이 몇 마리) */
const csSpill = () => pk('csspill', 40, 22, ({ r, o, e }) => { e(20, 19, 17, 2, 'rgba(30,20,40,0.25)'); o(2, 5, 15, 13, '#ffffff'); r(2, 5, 15, 3, '#e8606e'); r(13, 6, 4, 11, '#4a3230'); r(18, 3, 3, 16, CSK); r(19, 4, 1, 14, '#ffb4ba'); for (const [x, y] of [[24, 12], [31, 16], [29, 7]]) { r(x - 1, y - 1, 8, 4, CSK); r(x, y, 3, 2, '#f28cc0'); r(x + 2, y - 1, 3, 2, '#f8a4d0'); r(x + 4, y, 2, 2, '#f28cc0'); } });

// ---------- 차 ----------
/** 낚시꾼 차: 지붕 짐칸에 낚싯대 가방 */
export const csSuv = (c, m = 0) => pk('cssuv' + c + m, 74, 46, ({ r, e, eo, g, ln }) => {
  if (m) { g.translate(74, 0); g.scale(-1, 1); } e(37, 43, 33, 3, 'rgba(30,20,40,0.3)'); ln(12, 6, 56, 3, CSK, 4); ln(13, 7, 55, 4, '#7a5a3a', 2); ln(14, 9, 54, 8, CSK, 3); ln(15, 10, 53, 9, '#4a6a4a', 1); r(10, 11, 46, 2, CSK);
  r(7, 13, 50, 14, CSK); r(8, 14, 48, 13, c); r(8, 14, 48, 2, shadeHex(c, 0.35)); for (const [x, w] of [[11, 12], [26, 13], [42, 13]]) { r(x, 17, w, 9, CSK); r(x + 1, 18, w - 2, 7, '#a8dcf8'); r(x + 1, 18, 3, 5, '#e8f8ff'); }
  r(3, 25, 67, 15, CSK); r(4, 26, 65, 13, c); r(4, 26, 65, 2, shadeHex(c, 0.3)); r(4, 35, 65, 4, shadeHex(c, -0.25)); r(65, 29, 4, 4, '#ffe08a'); r(4, 29, 3, 5, '#ff6b6b'); r(28, 30, 5, 1, CSK); r(46, 30, 5, 1, CSK); r(25, 26, 1, 10, shadeHex(c, -0.3)); r(41, 26, 1, 10, shadeHex(c, -0.3));
  for (const x of [17, 56]) { eo(x, 39, 7, 6, '#3a3440'); e(x, 39, 3, 3, '#c8ced8'); }
});
/** 캠핑카 */
const csCamper = (m = 0) => pk('cscamper' + m, 96, 60, ({ r, e, eo, g, o }) => {
  if (m) { g.translate(96, 0); g.scale(-1, 1); } e(48, 57, 43, 3, 'rgba(30,20,40,0.3)'); r(3, 4, 70, 48, CSK); r(4, 5, 68, 46, '#fff8ec'); r(4, 5, 68, 3, '#ffffff'); r(4, 32, 68, 4, '#ff9a4a'); r(4, 37, 68, 2, '#ffd08a'); r(4, 46, 68, 5, '#d8ccc0');
  r(60, 2, 24, 16, CSK); r(61, 3, 22, 14, '#fff8ec'); r(72, 17, 20, 35, CSK); r(73, 18, 17, 33, '#fff8ec'); r(75, 20, 14, 12, CSK); r(76, 21, 12, 10, '#a8dcf8'); r(76, 21, 4, 7, '#e8f8ff'); r(73, 32, 17, 4, '#ff9a4a'); r(88, 38, 4, 5, '#ffe08a'); r(73, 46, 19, 5, '#d8ccc0');
  o(9, 12, 18, 14, '#a8dcf8'); r(9, 12, 5, 9, '#e8f8ff'); r(18, 12, 1, 14, CSK); o(48, 12, 15, 36, '#fff0dc'); o(51, 15, 9, 11, '#a8dcf8'); r(60, 32, 2, 3, '#ffd84a'); o(32, 13, 11, 8, '#a8dcf8'); r(24, 1, 14, 4, CSK); r(25, 2, 12, 2, '#c8ced8');
  for (const x of [20, 78]) { eo(x, 52, 7, 6, '#3a3440'); e(x, 52, 3, 3, '#c8ced8'); }
});
/** 활어차 (파란 1톤 트럭 + 물탱크) */
const csFishTruck = (m = 0) => pk('csftruck' + m, 90, 52, ({ r, e, eo, g, o }) => {
  if (m) { g.translate(90, 0); g.scale(-1, 1); } e(45, 49, 40, 3, 'rgba(30,20,40,0.3)'); r(3, 30, 84, 14, CSK); r(4, 31, 82, 12, '#3a6ab0'); r(4, 38, 82, 5, '#2a4a80'); r(3, 7, 56, 25, CSK); r(4, 8, 54, 23, '#dfe8f0'); r(4, 8, 54, 3, '#ffffff'); for (const x of [8, 34]) { o(x, 13, 20, 14, '#4fa8d8'); r(x, 13, 20, 2, '#cff0ff'); } tFish({ r, e }, 17, 21, '#ff8a94', 0.6); tFish({ r, e }, 43, 20, '#c8d0dc', 0.6);
  r(61, 11, 24, 24, CSK); r(62, 12, 22, 22, '#4a86d0'); r(62, 12, 22, 2, '#8ab8f0'); r(66, 15, 16, 11, CSK); r(67, 16, 14, 9, '#a8dcf8'); r(67, 16, 4, 6, '#e8f8ff'); r(83, 33, 4, 4, '#ffe08a'); r(68, 29, 5, 1, CSK); for (const x of [18, 72]) { eo(x, 43, 7, 6, '#3a3440'); e(x, 43, 3, 3, '#c8ced8'); }
});

// ---------- 주차장 작은 것 ----------
export const csCone = () => pk('cscone', 15, 20, ({ r }) => { for (let y = 1; y < 16; y++) { const q = 1 + y * 0.28; r(7 - q, y, q * 2 + 1, 1, CSK); r(8 - q, y, q * 2 - 1, 1, (y > 5 && y < 9) || (y > 11 && y < 14) ? '#ffffff' : '#ff7a2a'); } r(1, 15, 13, 4, CSK); r(2, 16, 11, 2, '#ff7a2a'); });
/** 차단기 (올라간 상태). m 뒤집기 */
const csBarrier = (m) => pk('csbarr' + m, 26, 86, ({ r, o, g }) => { if (m) { g.translate(26, 0); g.scale(-1, 1); } for (let y = 0; y < 62; y++) { const x = 13 + (61 - y) * 0.12; r(x - 1, y, 6, 1, CSK); r(x, y, 4, 1, Math.floor(y / 8) % 2 ? '#ffffff' : '#e8414f'); } o(8, 56, 14, 28, '#ffd84a'); r(8, 56, 14, 3, '#fff0a0'); r(8, 66, 14, 4, CSK); r(10, 67, 3, 2, '#7ccf5a'); r(6, 82, 18, 3, CSK); });
/** 조황 게시판: 물고기 사진들 */
export const csBoard = () => pk('csboard', 74, 60, ({ r, o, e, roof }) => { e(37, 57, 30, 2, 'rgba(30,20,40,0.25)'); for (const x of [8, 62]) { r(x, 14, 5, 45, CSK); r(x + 1, 15, 3, 43, '#a8784a'); } roof(37, 2, 56, 72, 9, '#3a78c0'); o(6, 15, 62, 31, '#d8a868'); r(6, 15, 62, 2, '#f0c890'); for (const [x, y, c, f] of [[9, 19, '#cfeaff', '#ff8a94'], [25, 18, '#fff0c0', '#8a9ab8'], [41, 20, '#d4f0d8', '#ffb04a'], [55, 18, '#ffe0ea', '#5a7ab0'], [16, 33, '#e8e0ff', '#ffd84a'], [34, 33, '#cfeaff', '#e8606e'], [51, 33, '#fff0c0', '#7a8a5a']]) { r(+x - 1, +y - 1, 13, 12, CSK); r(+x, +y, 11, 10, '#ffffff'); r(+x + 1, +y + 1, 9, 6, String(c)); r(+x + 2, +y + 3, 5, 3, String(f)); r(+x + 7, +y + 2, 2, 5, String(f)); r(+x + 5, +y - 1, 1, 2, '#e8414f'); } });
/** 짐 무더기: 아이스박스·릴 가방·접은 의자 */
const csGear = (k = 0) => pk('csgear' + k, 48, 38, ({ r, o, e, ln }) => { e(24, 35, 21, 2, 'rgba(30,20,40,0.25)'); ln(8, 30, 22, 2, CSK, 5); ln(9, 30, 23, 3, k ? '#4a6a4a' : '#7a4a3a', 3); ln(4, 28, 12, 4, CSK, 3); ln(5, 28, 13, 5, '#c98a3a', 1); o(18, 18, 25, 16, '#ffffff'); r(18, 18, 25, 5, k ? '#e8606e' : '#3a78c0'); r(18, 18, 25, 1, k ? '#ffb4ba' : '#8ac0f4'); r(26, 15, 10, 3, CSK); r(27, 16, 8, 1, '#c8ced8'); r(18, 23, 25, 1, CSK); r(29, 22, 4, 4, '#c8ced8'); o(2, 26, 12, 8, '#ffd84a'); r(2, 26, 12, 2, '#fff0a0'); r(5, 24, 6, 2, CSK); });

// ---------- 좌대 ----------
/** 물 위 좌대 방갈로. c 지붕 색 · lit 불 켜짐 */
const csCabin = (c, lit = 0) => pk('cscabin' + c + lit, 104, 104, ({ r, o, e, roof, win, door }) => {
  const W = lit ? '#b08a5c' : '#e8c890', gl = lit ? '#ffe08a' : '#a8dcf8'; r(2, 90, 100, 13, CSK); r(3, 91, 98, 5, lit ? '#6a5238' : '#b8844a'); for (let i = 0; i < 6; i++) { r(5 + i * 16, 96, 14, 6, CSK); r(6 + i * 16, 97, 12, 4, lit ? '#2a5a7a' : '#4a9ad0'); r(6 + i * 16, 97, 12, 1, lit ? '#5a8aa8' : '#a8dcf8'); }
  r(9, 38, 86, 53, CSK); for (let y = 0; y < 9; y++) { r(10, 39 + y * 6, 84, 6, y % 2 ? W : shadeHex(W, 0.08)); r(10, 44 + y * 6, 84, 1, shadeHex(W, -0.28)); } r(9, 38, 4, 53, CSK); r(10, 38, 2, 53, shadeHex(W, -0.4)); r(91, 38, 4, 53, CSK); r(92, 38, 2, 53, shadeHex(W, -0.4));
  roof(52, 6, 62, 102, 31, c); o(44, 26, 17, 11, '#fff6e0'); r(47, 30, 8, 4, c); r(55, 29, 3, 6, c); r(48, 31, 1, 1, '#ffffff');
  win(17, 52, 20, 18, gl, lit ? 0 : 1); door(45, 52, 18, 38, lit ? '#6a4a30' : '#8a5a3a'); win(70, 52, 18, 18, gl); if (lit) { r(47, 55, 14, 14, '#ffe08a'); r(53, 55, 1, 14, CSK); }
  // 구명환 + 에어컨
  e(79, 81, 6, 6, CSK); e(79, 81, 5, 5, '#ff7a2a'); r(78, 76, 3, 2, '#ffffff'); r(78, 84, 3, 2, '#ffffff'); r(74, 80, 2, 3, '#ffffff'); r(82, 80, 2, 3, '#ffffff'); e(79, 81, 2, 2, W); o(18, 78, 16, 10, '#f0f4f8'); for (let i = 0; i < 3; i++) r(20, 80 + i * 3, 12, 1, '#a8b4c4');
});
/** 낚시 자리: 접이의자 + 받침대에 걸린 낚싯대 (왼쪽 바다를 봄, m 뒤집기) */
export const csSeat = (c, m = 0) => pk('csseat' + c + m, 62, 48, ({ r, o, g, ln, e }) => { if (m) { g.translate(62, 0); g.scale(-1, 1); } e(46, 45, 13, 2, 'rgba(30,20,40,0.25)'); for (let i = 0; i < 34; i++) { const x = 34 - i, y = 31 - i * 0.82 + (i / 34) ** 2 * 5; r(x, y, 2, 2, CSK); if (i < 12) r(x, y, 1, 1, '#c98a3a'); } r(31, 29, 5, 5, CSK); r(32, 30, 3, 3, '#c8ced8'); ln(28, 27, 24, 45, CSK, 1); ln(28, 27, 33, 45, CSK, 1); o(48, 20, 5, 16, c); r(49, 20, 1, 16, shadeHex(c, 0.35)); o(38, 33, 15, 4, shadeHex(c, 0.12)); ln(39, 38, 51, 46, CSK, 1); ln(51, 38, 39, 46, CSK, 1); r(37, 30, 9, 2, CSK); });
/** 캠핑 의자 (화롯불 옆) */
export const csChair = (c, m = 0) => pk('cschair' + c + m, 28, 32, ({ r, o, g, ln, e }) => { if (m) { g.translate(28, 0); g.scale(-1, 1); } e(14, 29, 12, 2, 'rgba(0,0,20,0.3)'); o(4, 3, 6, 18, c); r(5, 3, 1, 18, shadeHex(c, 0.35)); o(4, 17, 19, 5, shadeHex(c, 0.12)); r(10, 11, 13, 2, CSK); r(21, 12, 2, 6, CSK); ln(6, 23, 21, 30, CSK, 1); ln(21, 23, 6, 30, CSK, 1); });
/** 활어 수조 */
const csTank = () => pk('cstank', 80, 50, ({ r, o, e }) => { e(40, 47, 34, 2, 'rgba(30,20,40,0.25)'); r(4, 36, 72, 11, CSK); r(5, 37, 70, 9, '#8a96a8'); r(5, 37, 70, 2, '#c8d0dc'); o(3, 8, 74, 28, '#4fa8d8'); r(3, 8, 74, 3, '#cff0ff'); r(3, 31, 74, 5, '#e0cc98'); for (const x of [27, 52]) r(x, 8, 1, 28, CSK); tFish({ r, e }, 14, 19, '#ff8a94', 0.9); tFish({ r, e }, 38, 24, '#c8d0dc', 0.9); tFish({ r, e }, 63, 18, '#ffb04a', 0.8); for (const [x, y] of [[21, 13], [22, 10], [46, 14], [47, 11], [71, 24]]) r(x, y, 2, 2, '#e8f8ff'); r(1, 5, 78, 3, CSK); r(2, 6, 76, 1, '#f0f4f8'); });
/** 라면 끓이는 자리 (2장 이야기) */
const csRamen = () => pk('csramen', 54, 40, ({ r, o, e, ln }) => { e(27, 37, 22, 2, 'rgba(30,20,40,0.25)'); o(4, 19, 46, 5, '#d8a868'); r(4, 19, 46, 1, '#f4d4a0'); ln(9, 24, 6, 37, CSK, 2); ln(45, 24, 47, 37, CSK, 2); o(8, 13, 18, 6, '#4a86d0'); r(10, 16, 4, 1, '#ff9a4a'); o(10, 5, 14, 8, '#ffd84a'); r(10, 5, 14, 2, '#fff0a0'); r(7, 7, 3, 2, CSK); r(24, 7, 3, 2, CSK); r(12, 3, 10, 2, '#ffb04a'); r(14, 2, 2, 2, '#ffe9a0'); r(18, 2, 2, 2, '#ffe9a0'); o(31, 12, 7, 7, '#e8414f'); r(31, 14, 7, 2, '#ffffff'); o(41, 14, 6, 5, '#ffffff'); r(41, 11, 1, 5, '#c98a3a'); r(44, 10, 1, 6, '#c98a3a'); });
/** 구명환 걸이 */
const csRing = () => pk('csring', 26, 42, ({ r, e, o }) => { r(11, 8, 4, 33, CSK); r(12, 9, 2, 31, '#ffffff'); r(7, 38, 12, 3, CSK); o(2, 2, 22, 4, '#e8414f'); e(13, 17, 9, 9, CSK); e(13, 17, 8, 8, '#ff7a2a'); for (const [x, y, w, h] of [[11, 9, 4, 4], [11, 21, 4, 4], [5, 15, 4, 4], [17, 15, 4, 4]]) r(x, y, w, h, '#ffffff'); e(13, 17, 4, 4, CSK); e(13, 17, 3, 3, '#8ac0e4'); });
/** 길 위 만국기 줄 (두 기둥 사이) */
const csFlags = (w) => pk('csflags' + w, w, 70, ({ r }) => { for (const x of [0, w - 5]) { r(x, 0, 5, 70, CSK); r(x + 1, 1, 3, 68, '#e8d8c0'); r(x + 1, 1, 1, 68, '#ffffff'); r(x - 1, 0, 7, 3, CSK); } let q = 0; for (let x = 4; x < w - 4; x++) { const y = 4 + Math.round(Math.sin((x - 3) / (w - 6) * 3.1416) * 12); r(x, y, 1, 1, CSK); if (x % 14 === 7) { const c = ['#e8606e', '#ffd84a', '#6fb8ff', '#7ccf9a', '#ffffff'][q++ % 5]; for (let i = 0; i < 9; i++) { r(x - 5 + i * 0.5, y + 1 + i, 11 - i, 1, CSK); if (i < 8) r(x - 4 + i * 0.5, y + 1 + i, 9 - i, 1, c); } } } });

// ---------- 밤 ----------
/** 불 켜진 텐트 */
export const csTent = (c) => pk('cstent' + c, 88, 62, ({ r, e, ln }) => { e(44, 59, 40, 2, 'rgba(0,0,20,0.4)'); const h = i => Math.round(41 * Math.sqrt(Math.max(0, 1 - ((49 - i) / 50) ** 2))); for (let i = 0; i < 50; i++) { r(44 - h(i) - 1, 8 + i, h(i) * 2 + 2, 1, CSK); r(44 - h(i), 8 + i, h(i) * 2, 1, c); r(44 - h(i), 8 + i, Math.max(1, h(i) * 0.35), 1, shadeHex(c, 0.18)); r(44 + h(i) * 0.62, 8 + i, h(i) * 0.38, 1, shadeHex(c, -0.22)); } r(34, 7, 20, 1, CSK); for (let i = 0; i < 38; i++) { const q = 1 + i * 0.4; r(44 - q - 1, 20 + i, q * 2 + 2, 1, CSK); r(44 - q, 20 + i, q * 2, 1, i < 20 ? '#ffe9a0' : '#ffd070'); } r(43, 20, 1, 38, '#c8783a'); r(38, 48, 5, 9, '#a8602a'); r(46, 51, 7, 6, '#a8602a'); ln(4, 50, 0, 60, CSK); ln(84, 50, 87, 60, CSK); r(2, 57, 84, 2, CSK); });
/** 집어등 켠 배 */
const csSquid = (m = 0) => pk('cssquid' + m, 112, 84, ({ r, g, e, ln }) => { g.drawImage(tBoat('#3a5a9a', m), 0, 6); const X = x => m ? 112 - x : x; ln(X(20), 30, X(100), 26, CSK, 2); for (let i = 0; i < 9; i++) { const x = X(22 + i * 9.5), y = 31 - i * 0.5; e(x, y + 4, 5, 5, 'rgba(255,214,110,0.25)'); r(x - 2, y + 1, 5, 7, CSK); r(x - 1, y + 2, 3, 5, '#fff6c0'); r(x - 1, y + 2, 1, 5, '#ffffff'); } });
/** 랜턴 기둥 */
export const csLantern = () => pk('cslant', 17, 44, ({ r, e }) => { r(7, 12, 3, 31, CSK); r(8, 13, 1, 29, '#a8784a'); r(4, 40, 9, 3, CSK); r(5, 41, 7, 1, '#8a5f3e'); r(6, 0, 5, 2, CSK); r(2, 2, 13, 13, CSK); r(3, 3, 11, 11, '#ffcf6a'); r(5, 5, 7, 7, '#fff0b0'); r(7, 6, 3, 5, '#ffffff'); r(3, 3, 11, 1, '#8a6a4a'); r(3, 13, 11, 1, '#8a6a4a'); e(8, 43, 5, 1, 'rgba(0,0,20,0.3)'); });
/** 야광 찌 (밤바다에 떠 있음) */
const csChemi = (c) => pk('cschemi' + c, 9, 14, ({ r }) => { r(3, 0, 3, 7, CSK); r(4, 1, 1, 5, c); r(2, 6, 5, 5, CSK); r(3, 7, 3, 1, '#ffffff'); r(3, 8, 3, 2, '#e8414f'); r(0, 11, 9, 1, 'rgba(190,232,255,0.6)'); });
/** 버너 + 냄비 옆 화롯불 */
const csFire = () => pk('csfire', 40, 36, ({ r, e }) => { e(20, 32, 17, 3, 'rgba(0,0,20,0.4)'); r(6, 21, 28, 11, CSK); r(7, 22, 26, 9, '#5a5a6a'); r(7, 22, 26, 2, '#8a8a9a'); for (let x = 10; x < 32; x += 5) r(x, 26, 2, 4, '#ff9a4a'); r(9, 31, 3, 4, CSK); r(28, 31, 3, 4, CSK); for (const [x, h, c] of [[11, 12, '#ff6a3a'], [17, 19, '#ff8a3a'], [23, 14, '#ff6a3a']]) for (let i = 0; i < +h; i++) { const q = Math.min(4, 1 + i * 0.35); r(+x + 3 - q, 22 - +h + i, q * 2, 1, String(c)); } for (let i = 0; i < 11; i++) { const q = 0.8 + i * 0.25; r(20 - q, 11 + i, q * 2, 1, '#ffe08a'); } r(13, 20, 3, 2, '#ffe08a'); r(25, 20, 3, 2, '#ffe08a'); });

// ---------- 갯바위 ----------
/** 바위 기둥 */
const csCrag = (k) => pk('cscrag' + k, 92, 118, ({ r, e, ln }) => {
  const L = k ? [[30, 0.95, 70, 26], [58, 1, 42, 30], [76, 0.9, 84, 14]] : [[60, 0.95, 64, 27], [30, 1, 30, 27], [12, 0.9, 88, 11]]; e(46, 110, 44, 7, 'rgba(200,232,255,0.55)'); e(46, 111, 40, 5, '#dff2ff');
  for (const [x, , y0, w] of L) { for (let y = y0; y < 112; y++) { const p = (y - y0) / (112 - y0), q = Math.round(w * (0.42 + 0.58 * Math.sqrt(p)) + Math.sin(y / 5 + x) * 1.4); r(x - q - 1, y - 1, q * 2 + 2, 3, CSK); } for (let y = y0; y < 111; y++) { const p = (y - y0) / (112 - y0), q = Math.round(w * (0.42 + 0.58 * Math.sqrt(p)) + Math.sin(y / 5 + x) * 1.4); r(x - q, y, q * 2, 1, '#6e6a7c'); r(x - q, y, q * 0.7, 1, '#8a8698'); r(x - q + 1, y, q * 0.28, 1, '#a8a4b4'); r(x + q * 0.55, y, q * 0.45, 1, '#575366'); } r(x - w * 0.4, y0, w * 0.8, 2, '#c4c0cc'); for (let i = 0; i < 4; i++) { const yy = y0 + 14 + i * 13; if (yy < 104) ln(x - w * 0.3 + i * 3, yy, x + w * 0.35 - i * 2, yy + 4, '#4a4658'); } }
  for (const [x, y] of k ? [[56, 41], [63, 42], [30, 69]] : [[28, 29], [36, 30], [60, 63]]) { r(x - 2, y - 4, 7, 5, CSK); r(x - 1, y - 3, 5, 3, '#ffffff'); r(x - 3, y - 6, 4, 4, CSK); r(x - 2, y - 5, 2, 2, '#ffffff'); r(x - 4, y - 4, 2, 1, '#ffb04a'); r(x + 3, y - 2, 3, 1, '#8a96a8'); }
  for (let i = 0; i < 12; i++) r(6 + (i * 29) % 78, 98 + (i * 5) % 10, 5, 2, i % 2 ? '#4f8a5a' : '#6aa86a');
});
/** 대물 걸이: 매달린 큰 자바리 */
const csTrophy = () => pk('cstrophy', 72, 104, ({ r, e, ln, o }) => { e(36, 100, 32, 3, 'rgba(0,0,20,0.3)'); for (const x of [5, 61]) { r(x, 6, 6, 96, CSK); r(x + 1, 7, 4, 94, '#a8784a'); r(x + 1, 7, 1, 94, '#c8985a'); } r(1, 4, 70, 7, CSK); r(2, 5, 68, 5, '#b8844a'); r(2, 5, 68, 1, '#e0b070'); r(35, 11, 2, 9, CSK); r(33, 18, 6, 4, '#c8ced8');
  // 머리를 아래로
  for (let i = 0; i < 12; i++) { r(36 - 5 - i * 0.7, 32 - i, 10 + i * 1.4, 1, CSK); r(37 - 5 - i * 0.7, 32 - i, 8 + i * 1.4, 1, '#6e4c2a'); } e(36, 55, 17, 25, CSK); e(36, 55, 16, 24, '#8a6238'); e(33, 55, 9, 20, '#a67c4c'); e(42, 60, 8, 14, '#6a4826'); for (const [x, y] of [[28, 42], [40, 40], [32, 52], [43, 54], [27, 62], [38, 66], [34, 45], [45, 46]]) e(x, y, 2, 2, '#4c3018'); for (let i = 0; i < 20; i++) r(52 + Math.sin(i / 19 * 3.14) * 5, 40 + i * 1.3, 3, 2, i % 3 ? '#6a4826' : CSK); e(28, 70, 3, 3, CSK); e(28, 70, 2, 2, '#ffffff'); r(28, 70, 1, 2, CSK); r(31, 78, 11, 2, CSK); r(33, 77, 7, 1, '#ffe0c0');
  o(8, 84, 20, 14, '#ffffff'); r(10, 86, 16, 6, '#3a4a5a'); r(12, 88, 3, 2, '#7cf07c'); r(17, 88, 3, 2, '#7cf07c'); r(22, 88, 2, 2, '#7cf07c'); });
/** 대물 주의 표지판 */
const csWarn = () => pk('cswarn', 40, 52, ({ r, e }) => { r(17, 28, 6, 24, CSK); r(18, 29, 4, 22, '#a8784a'); for (let i = 0; i < 32; i++) { const q = i * 0.58; r(20 - q - 2, 1 + i, q * 2 + 4, 1, CSK); if (i > 1) r(20 - q, 1 + i, q * 2, 1, '#ffd84a'); } r(1, 32, 38, 3, CSK); r(3, 31, 34, 2, '#ffd84a'); e(19, 23, 9, 5, CSK); r(27, 18, 5, 11, CSK); r(14, 21, 2, 2, '#ffffff'); for (let i = 0; i < 3; i++) r(9 + i * 3, 26, 2, 2, '#ffd84a'); });
/** 부서진 배 */
const csWreck = () => pk('cswreck', 118, 62, ({ r, ln, e }) => { e(59, 57, 54, 4, 'rgba(0,0,20,0.3)'); for (let i = 0; i < 30; i++) { const a = 8 + i * 0.9, b = 112 - i * 0.7, y = 26 + i; r(a - 1, y, b - a + 2, 1, CSK); r(a, y, b - a, 1, i < 4 ? '#d8b080' : i % 7 === 6 ? '#5a3a28' : i < 18 ? '#a8704a' : '#7a4c34'); } r(6, 23, 108, 4, CSK); r(7, 24, 106, 2, '#e8c890'); r(56, 24, 22, 15, CSK); r(58, 23, 18, 14, '#3a2a30'); for (const [x, h] of [[58, 5], [63, 9], [69, 6], [74, 10]]) { r(x, 24, 3, h, '#a8704a'); r(x, 24 + h, 3, 1, CSK); } ln(34, 0, 30, 26, CSK, 4); ln(35, 1, 31, 26, '#c8985a', 2); ln(34, 3, 52, 14, CSK, 1); r(22, 5, 14, 11, CSK); r(23, 6, 12, 9, '#f0e4d0'); r(25, 9, 4, 3, '#c8b8a0'); for (const x of [26, 90]) { e(x, 40, 5, 5, CSK); e(x, 40, 3, 3, '#a8dcf8'); } for (let i = 0; i < 9; i++) r(16 + i * 11, 51 + (i % 2) * 2, 6, 3, i % 2 ? '#4f8a5a' : '#6aa86a'); });

// ---------- 바닥 ----------
/** 좌대 바닥: 판자를 한 장씩이 아니라 덩어리로 (예전엔 색이 제각각이라 어지러웠음) */
function csDeck(g, R, x0, y0, x1, y1, tones, line, seam) {
  kGb(g, x0 - 5, y0 - 3, x1 - x0 + 10, y1 - y0 + 6, CSK); const mw = 88, mh = 56;
  for (let y = y0, j = 0; y < y1; y += mh, j++) for (let x = x0 - (j % 2) * (mw / 2); x < x1; x += mw) { const a = Math.max(x0, x), b = Math.min(x1, x + mw), h = Math.min(mh, y1 - y), c = tones[Math.floor(R() * tones.length)]; if (b <= a) continue; for (let i = 0; i < h; i += 8) { const t = shadeHex(c, (R() - 0.5) * 0.05); kGb(g, a, y + i, b - a, Math.min(8, h - i), t); kGb(g, a, y + i, b - a, 1, shadeHex(t, 0.09)); kGb(g, a, y + i + 7, b - a, 1, line); if (R() < 0.35) kGb(g, a + 6 + R() * (b - a - 26), y + i + 3, 10 + R() * 10, 1, line); } kGb(g, a, y, 1, h, seam); kGb(g, a, y, b - a, 1, seam); for (const q of [a + 3, b - 4]) for (let i = 3; i < h; i += 8) kGb(g, q, y + i, 1, 1, seam); }
}
/** 좌대 가장자리: 말뚝 + 밧줄 (세로) */
function csRope(g, x, y0, y1, d, c = '#8a5a34', rope = '#f4e4c0') { for (let y = y0; y < y1; y++) { const q = Math.round(Math.sin(((y - y0) % 44) / 44 * 3.1416) * 4); kGb(g, x + d * q, y, 2, 1, CSK); kGb(g, x + d * q, y, 1, 1, rope); } for (let y = y0; y <= y1; y += 44) { kGb(g, x - 5, y - 9, 11, 15, CSK); kGb(g, x - 4, y - 8, 9, 13, c); kGb(g, x - 4, y - 8, 9, 3, shadeHex(c, 0.4)); kGb(g, x - 4, y - 5, 2, 10, shadeHex(c, 0.18)); } }
/** 가두리 (좌대 안의 낚시 구멍) */
function csPen(g, R, x, y, w, h, c, wood) { const x0 = x - w / 2, y0 = y - h / 2; kGb(g, x0 - 9, y0 - 9, w + 18, h + 18, CSK); kGb(g, x0 - 8, y0 - 8, w + 16, h + 16, wood); kGb(g, x0 - 8, y0 - 8, w + 16, 2, shadeHex(wood, 0.3)); for (let i = 0; i < w + 14; i += 14) { kGb(g, x0 - 7 + i, y0 - 8, 1, 8, shadeHex(wood, -0.3)); kGb(g, x0 - 7 + i, y0 + h, 1, 8, shadeHex(wood, -0.3)); } for (let i = 0; i < h; i += 14) { kGb(g, x0 - 8, y0 + i, 8, 1, shadeHex(wood, -0.3)); kGb(g, x0 + w, y0 + i, 8, 1, shadeHex(wood, -0.3)); } kGb(g, x0 - 1, y0 - 1, w + 2, h + 2, CSK); tWater(g, R, x0, y0, x0 + w, y0 + h, c); kGb(g, x0, y0, w, 5, shadeHex(c[0], -0.3)); g.globalAlpha = 0.22; for (let i = 8; i < w; i += 10) kGb(g, x0 + i, y0 + 5, 1, h - 5, '#ffffff'); for (let i = 12; i < h; i += 10) kGb(g, x0, y0 + i, w, 1, '#ffffff'); g.globalAlpha = 1; for (const [a, b] of [[x0 - 4, y0 - 4], [x0 + w + 3, y0 - 4], [x0 - 4, y0 + h + 3], [x0 + w + 3, y0 + h + 3]]) { kGd(g, a, b, 6, 6, CSK); kGd(g, a, b, 5, 5, '#ff7a2a'); kGd(g, a, b, 2, 2, '#ffffff'); } }
/** 바닥에 칠한 참돔 문양 */
function csFishMark(g, x, y, c1, c2, c3) { kGd(g, x + 2, y, 30, 17, c1); for (let i = 0; i < 17; i++) kGb(g, x + 28 + i, y - i * 0.95, 1, i * 1.9 + 1, c1); kGd(g, x + 1, y + 4, 25, 10, c2); for (let i = 0; i < 28; i++) kGb(g, x - 12 + i, y - 17 - Math.sin(i / 27 * 3.14) * 6, 1, 8, c1); kGd(g, x - 16, y - 4, 4, 4, '#ffffff'); kGd(g, x - 16, y - 4, 2, 2, c3); for (let i = 0; i < 12; i++) kGb(g, x - 2 + (i % 4) * 7 + (Math.floor(i / 4) % 2) * 3, y - 9 + Math.floor(i / 4) * 6, 4, 1, c2); kGb(g, x - 8, y - 10, 1, 19, c3); }

// ---------- 주차장 ----------
const LOT_Y = 276, LOT_H = 50;
export function groundLot(X) {
  const { g, R, cx, W } = X; kGb(g, 0, 0, WORLD_W, WORLD_H, '#6b7082'); tDots(g, R, 0, 0, WORLD_W, WORLD_H, 2600, ['#636879', '#747a8c', '#5f6474'], 2, 1);
  for (let i = 0; i < 16; i++) kGd(g, 40 + R() * 480, 160 + R() * 560, 24 + R() * 30, 8 + R() * 10, R() < 0.5 ? '#686d7f' : '#6f7486');
  // 바다 + 안벽 + 낚시터로 건너가는 다리
  tWater(g, R, 0, 0, WORLD_W, 88); W.sea = [[0, 0, WORLD_W, 84]];
  kGb(g, 0, 88, WORLD_W, 18, CSK); for (let x = 0; x < WORLD_W; x += 18) { kGb(g, x + 1, 89, 16, 8, '#c4bccc'); kGb(g, x + 1, 89, 16, 2, '#dcd6e2'); kGb(g, x - 8, 98, 16, 7, '#a49cb0'); } for (const x of [30, 96, 176, 384, 464, 530]) { kGb(g, x - 5, 82, 11, 10, CSK); kGb(g, x - 4, 83, 9, 8, '#ffd84a'); kGb(g, x - 4, 87, 9, 2, CSK); }
  tPlank(g, R, cx - 32, 0, cx + 32, 110);
  // 인도 (가게 앞)
  tPave(g, R, 0, 106, WORLD_W, 134, 14, ['#d8d4dc', '#d0ccd6', '#e0dce4'], '#bab6c4'); for (const [x0, x1] of [[0, 138], [402, WORLD_W]]) { tPave(g, R, x0, 134, x1, 256, 14, ['#d8d4dc', '#d0ccd6', '#e0dce4'], '#bab6c4'); kGb(g, x0, 256, x1 - x0, 5, '#8a8698'); kGb(g, x0, 256, x1 - x0, 2, '#efecf2'); } kGb(g, 138, 134, 4, 127, '#8a8698'); kGb(g, 138, 134, 2, 125, '#efecf2'); kGb(g, 398, 134, 4, 127, '#8a8698'); kGb(g, 400, 134, 2, 125, '#efecf2'); kGb(g, 138, 134, 264, 4, '#8a8698'); kGb(g, 138, 133, 264, 2, '#efecf2');
  // 차로: 가운데 점선 · 화살표 · 횡단보도 · 과속 방지턱
  const Wh = '#e8eaf2'; for (let y = 176; y < WORLD_H; y += 26) kGb(g, cx - 2, y, 4, 15, '#ffd35a'); for (const d of [-1, 1]) kGb(g, cx + d * 54 - 1, 176, 3, WORLD_H - 176, Wh); for (let i = 0; i < 9; i++) kGb(g, cx - 52 + i * 12, 142, 7, 26, Wh);
  for (const [x, y, d] of [[cx - 28, 400, 1], [cx + 28, 300, -1], [cx - 28, 580, 1], [cx + 28, 500, -1]]) { for (let i = 0; i < 9; i++) kGb(g, x - i, d < 0 ? y + i : y + 34 - i, i * 2 + 1, 1, Wh); kGb(g, x - 3, d < 0 ? y + 9 : y, 7, 26, Wh); }
  kGb(g, cx - 54, 640, 108, 10, CSK); for (let i = 0; i < 9; i++) for (let k = 0; k < 8; k++) kGb(g, cx - 53 + i * 12 + k, 641 + k, 6, 1, '#ffd35a');
  // 주차 칸 (한 칸 50, 차는 옆으로)
  for (const d of [-1, 1]) { const a = d < 0 ? 14 : WORLD_W - 108; for (let i = 0; i <= 7; i++) kGb(g, a, LOT_Y + i * LOT_H - 1, 94, 3, Wh); kGb(g, d < 0 ? 14 : WORLD_W - 16, LOT_Y, 3, LOT_H * 7, Wh); for (let i = 0; i < 7; i++) { const x = d < 0 ? 20 : WORLD_W - 26; kGb(g, x - 1, LOT_Y + i * LOT_H + 13, 8, 26, CSK); for (let k = 0; k < 24; k += 6) kGb(g, x, LOT_Y + i * LOT_H + 14 + k, 6, 6, (k / 6) % 2 ? '#ffd35a' : '#4a4a58'); } }
  // P 표시 (양쪽)
  for (const x of [166, 394]) { kGb(g, x - 17, 318, 34, 34, Wh); kGb(g, x - 15, 320, 30, 30, '#4a7ac8'); kGb(g, x - 7, 325, 5, 20, '#ffffff'); kGb(g, x - 2, 325, 9, 4, '#ffffff'); kGb(g, x - 2, 333, 9, 4, '#ffffff'); kGb(g, x + 5, 327, 4, 8, '#ffffff'); }
  // 나무 섬
  for (const x of [168, 392]) { kLawn(g, R, x - 20, 428, 40, 118, '#7cc060', '#efecf2', ['#ff7aa8', '#ffffff', '#ffd84a']); }
  for (const [x, y, q] of [[208, 226, 16], [348, 392, 14], [330, 600, 15], [136, 600, 13], [420, 612, 14]]) { kGd(g, x, y, q, q * 0.4, '#56607a'); kGd(g, x - 2, y - 1, q * 0.6, q * 0.18, '#9ab4dc'); } for (const [x, y] of [[126, 398], [440, 340], [330, 250], [228, 520]]) { kGd(g, x, y, 9, 4, '#4e5262'); kGd(g, x + 2, y, 4, 2, '#6a5a86'); }
  tHedge(X, ['#7a9a5a', '#a8c47a', '#4e6e3a'], 116, false); kGb(g, cx - 56, WORLD_H - 14, 112, 14, '#6b7082'); for (const d of [-1, 1]) kGb(g, cx + d * 54 - 1, WORLD_H - 14, 3, 14, Wh);
}
export function decorLot(X) {
  const { add, cx } = X, lamp = dLamp('#ffe68a'), tree = kBigTree('#5fb548', '#93d873', '#3f8a34');
  X.block(0, 0, cx - 33, 90); X.block(cx + 33, 0, WORLD_W, 90);
  add(tBoat('#e8606e', 1), 116, 82, 0, 50); add(tBoat('#3a78c0'), 446, 80, 0, 50); add(tRowboat('#7ccf9a', 0), 204, 60, 0, 26); add(tRowboat('#ffb04a', 0), 354, 74, 0, 26);
  kPut(X, csBait(), 72, 238); kPut(X, csOffice(), WORLD_W - 82, 240); add(csSpill(), 116, 262, 0, 14); add(kBench2(), 160, 128, 0, 12); add(P.vending(), 384, 130, 5, 12); add(P.vending(), 362, 130, 5, 12);
  // 차: 칸마다 하나 (빈칸엔 자리 맡아 둔 짐)
  const cars = [[csSuv('#e8606e'), 0, tCar('#ffffff'), csFishTruck(), 0, csSuv('#4a86d0'), tCar('#ffb04a')], [csCamper(1), tCar('#7ccf9a', 1), 1, csSuv('#5a5f72', 1), tCar('#e8606e', 1), 0, csSuv('#f4f0e8', 1)]];
  [-1, 1].forEach((d, k) => { let y0 = 0, y1 = 0; const flush = () => { if (y1) X.block(d < 0 ? 16 : WORLD_W - 108, y0, d < 0 ? 108 : WORLD_W - 16, y1); y0 = y1 = 0; };
    cars[k].forEach((c, i) => { const y = LOT_Y + i * LOT_H + 43; if (typeof c === 'object') { add(c, d < 0 ? 66 : WORLD_W - 66, y, 0, 30); if (!y1) y0 = y - 30; y1 = y; } else { flush(); add(csGear(c), d < 0 ? 58 : WORLD_W - 58, y, 6, 16); add(csCone(), d < 0 ? 102 : WORLD_W - 102, y - 2, 2, 6); } }); flush(); });
  for (const x of [168, 392]) { add(tree, x, 472, 0, 14); add(tree, x, 532, 0, 14); X.block(x - 16, 446, x + 16, 536); }
  for (const d of [-1, 1]) { for (const y of [166, 410, 564]) add(lamp, cx + d * 66, y, 2, 8, { glow: '#ffe68a' }); for (const y of [214, 268]) add(csCone(), cx + d * 66, y, 2, 6); }
  // 들어오는 문: 차단기 + 요금소
  add(csBarrier(0), cx - 72, 722, 5, 10); add(csBarrier(1), cx + 72, 722, 5, 10); kPut(X, kTicket('#3a78c0'), cx - 112, 726); add(csBoard(), 76, 712, 0, 24); X.block(46, 700, 108, 713); add(tree, 26, 736, 6, 14); add(tree, WORLD_W - 30, 730, 6, 14); add(tree, WORLD_W - 78, 738, 6, 14); add(kBench2(), WORLD_W - 132, 700, 0, 12); add(P.trash(), WORLD_W - 96, 676, 0, 10); add(P.cat(), WORLD_W - 164, 704, 0, 8); add(P.crate(), 28, 262, 0, 10); add(P.fishbox(), 58, 258, 0, 10);
}

// ---------- 낮낚시 ----------
const PX0 = 62, PX1 = WORLD_W - 62;
export function groundPier(X) {
  const { g, R, cx, W } = X, T = ['#d2a46c', '#cc9d65', '#d8ab74']; tWater(g, R, 0, 0, WORLD_W, WORLD_H); W.sea = [[0, 0, PX0 - 8, WORLD_H], [PX1 + 8, 0, WORLD_W, WORLD_H], [PX0, 0, cx - 40, 92], [cx + 40, 0, PX1, 92]];
  for (const [x, y, a] of [[8, 420, 36], [516, 250, 34], [10, 700, 30], [512, 590, 36], [90, 40, 44], [420, 52, 46]]) { kGb(g, x, y, a, 1, '#cff0ff'); kGb(g, x + 5, y + 3, a - 12, 1, '#7ec0f0'); }
  kGb(g, PX0 - 8, 104, PX1 - PX0 + 16, WORLD_H - 104, '#245a94'); csDeck(g, R, PX0, 98, PX1, WORLD_H, T, '#b98a54', '#94683c');
  tPlank(g, R, cx - 32, 0, cx + 32, 104); tPlank(g, R, cx - 26, 104, cx + 26, WORLD_H, ['#e4bc86', '#dcb27a', '#eac592']); for (const d of [-1, 1]) for (let y = 14; y < 98; y += 30) { kGb(g, cx + d * 37 - 4, y, 9, 13, CSK); kGb(g, cx + d * 37 - 3, y + 1, 7, 11, '#8a5a34'); kGb(g, cx + d * 37 - 3, y + 1, 7, 3, '#d8a868'); }
  csRope(g, PX0 + 1, 112, WORLD_H, -1); csRope(g, PX1 - 1, 112, WORLD_H, 1); for (let x = PX0 + 8; x < PX1; x += 40) if (Math.abs(x - cx) > 40) { kGb(g, x - 4, 92, 10, 13, CSK); kGb(g, x - 3, 93, 8, 11, '#8a5a34'); kGb(g, x - 3, 93, 8, 3, '#d8a868'); }
  kDisc(g, cx, 300, 66, [['#f4e0b8', '#ead2a2'], ['#5aa0d8', '#4a90ca'], ['#8ac8f0', '']], 20, '#fff6e0'); csFishMark(g, cx - 4, 302, '#eaf6ff', '#c4e2f6', '#3a7ab0'); // 보스(핑크 참돔 왕)와 안 헷갈리게 흰색
  csPen(g, R, 160, 482, 98, 66, ['#2f7fc0', '#4a9ad8', '#a8e0ff'], '#b8844a'); csPen(g, R, WORLD_W - 160, 482, 98, 66, ['#2f7fc0', '#4a9ad8', '#a8e0ff'], '#b8844a');
  W.pools = [{ x: 160, y: 484, rx: 40, ry: 24, n: 3, s: 7, c: '#174a78' }, { x: WORLD_W - 160, y: 484, rx: 40, ry: 24, n: 3, s: 7, c: '#174a78' }];
  W.floats = [[138, 468], [186, 492], [WORLD_W - 184, 472], [WORLD_W - 140, 496], [40, 288], [44, 344], [42, 392], [518, 294], [516, 350], [518, 400], [40, 692], [520, 696]];
  for (const [x, y] of [[214, 180], [338, 398], [220, 610], [352, 640], [110, 690], [446, 700], [120, 392]]) { kGd(g, x, y, 13, 4, '#b98f5c'); kGd(g, x - 3, y - 1, 6, 1, '#ecd4ac'); }
}
export function decorPier(X) {
  const { add, cx } = X, lamp = dLamp('#ffe68a');
  X.block(0, 0, PX0 + 6, WORLD_H); X.block(PX1 - 6, 0, WORLD_W, WORLD_H); X.block(0, 0, cx - 33, 100); X.block(cx + 33, 0, WORLD_W, 100); X.block(102, 440, 218, 522); X.block(WORLD_W - 218, 440, WORLD_W - 102, 522);
  add(tBoat('#e8606e', 1), 128, 84, 0, 50); add(tBoat('#3a78c0'), 436, 80, 0, 50); add(tRowboat('#ffb04a', 0), 28, 300, 0, 26); add(tRowboat('#7ccf9a', 0), 534, 500, 0, 26); add(tRock(0), 534, 384, 0, 20); add(tRock(1), 26, 540, 0, 20);
  kPut(X, csCabin('#3a78c0'), 88, 260); kPut(X, csCabin('#e8784a'), WORLD_W - 88, 260); kPut(X, csCabin('#5fae7a'), 88, 664); kPut(X, csCabin('#d8586a'), WORLD_W - 88, 664);
  // 낚시 자리: 가장자리를 따라 의자·낚싯대, 하나 걸러 파라솔
  kRow(3, i => { const y = [322, 374, 426][i]; add(csSeat(['#e8606e', '#3a9ad0', '#f2b04a'][i]), 82, y, 0, 14); add(csSeat(['#3a9ad0', '#7cb87a', '#e8606e'][i], 1), WORLD_W - 82, y + 6, 0, 14); X.block(68, y - 12, 106, y); X.block(WORLD_W - 106, y - 6, WORLD_W - 68, y + 6); });
  add(tParasol('#e8606e'), 130, 398, 4, 20); add(tParasol('#3a9ad0'), WORLD_W - 130, 402, 4, 20); add(csSeat('#7cb87a'), 82, 724, 0, 14); add(csSeat('#f2b04a', 1), WORLD_W - 82, 728, 0, 14); X.block(68, 712, 106, 724); X.block(WORLD_W - 106, 716, WORLD_W - 68, 728);
  add(csFlags(168), cx, 198, 0, 60, { sy: 130 }); X.solid(cx - 82, 196, 3); X.solid(cx + 82, 196, 3);
  for (const d of [-1, 1]) for (const y of [146, 410, 552, 624]) add(lamp, cx + d * 38, y, 2, 8, { glow: '#ffe68a' });
  add(csTank(), 150, 152, 0, 26); X.block(112, 132, 188, 152); add(csRamen(), WORLD_W - 156, 150, 0, 20); X.block(WORLD_W - 182, 132, WORLD_W - 130, 149); add(csRing(), 226, 436, 3, 10); add(csRing(), WORLD_W - 226, 436, 3, 10); add(csGear(0), 172, 580, 6, 16); add(csGear(1), WORLD_W - 172, 580, 6, 16); add(kBench2(), 176, 640, 0, 12); add(kBench2(), WORLD_W - 176, 640, 0, 12); add(P.pail(), 122, 326, 0, 8); add(P.pail(), WORLD_W - 122, 330, 0, 8); add(csBoard(), 176, 716, 0, 24); X.block(146, 704, 208, 717); add(P.ropecoil(), WORLD_W - 160, 700, 0, 10); add(P.fishbox(), WORLD_W - 196, 704, 4, 10); add(P.cat(), WORLD_W - 214, 588, 0, 8);
}

// ---------- 밤낚시 ----------
const NX0 = 92, NX1 = WORLD_W - 92;
export function groundNight(X) {
  const { g, R, cx, W } = X, T = ['#6b5040', '#664b3b', '#725645']; tWater(g, R, 0, 0, WORLD_W, WORLD_H, SEA_N); W.sea = [[0, 0, NX0 - 8, WORLD_H], [NX1 + 8, 0, WORLD_W, WORLD_H], [NX0, 0, cx - 40, 92], [cx + 40, 0, NX1, 92]]; W.seaC = '#6a90c8';
  kGb(g, NX0 - 8, 104, NX1 - NX0 + 16, WORLD_H - 104, '#081830');
  // 양옆으로 내민 텐트 자리
  for (const [x0, x1, y0, y1] of [[8, 110, 216, 300], [8, 110, 520, 604], [450, 552, 348, 432], [450, 552, 610, 694]]) { kGb(g, x0 - 4, y0 + 6, x1 - x0 + 8, y1 - y0 + 6, '#081830'); csDeck(g, R, x0, y0, x1, y1, T, '#4a3826', '#3a2a1c'); }
  csDeck(g, R, NX0, 98, NX1, WORLD_H, T, '#4a3826', '#3a2a1c'); tPlank(g, R, cx - 32, 0, cx + 32, 104, ['#6e553a', '#66502f', '#775d40']); tPlank(g, R, cx - 26, 104, cx + 26, WORLD_H, ['#866a48', '#7e6342', '#8e7250']);
  csRope(g, NX0 + 1, 112, 210, -1, '#5a4430', '#b8a480'); csRope(g, NX0 + 1, 314, 514, -1, '#5a4430', '#b8a480'); csRope(g, NX0 + 1, 618, WORLD_H, -1, '#5a4430', '#b8a480'); csRope(g, NX1 - 1, 112, 342, 1, '#5a4430', '#b8a480'); csRope(g, NX1 - 1, 446, 604, 1, '#5a4430', '#b8a480'); csRope(g, NX1 - 1, 708, WORLD_H, 1, '#5a4430', '#b8a480');
  for (const [x, y, r] of [[172, 452, 46], [394, 200, 40], [394, 566, 46]]) { kGd(g, x, y, r + 2, r * 0.6 + 2, '#4a3826'); kGd(g, x, y, r, r * 0.6, '#8a6a4a'); kGd(g, x, y, r - 5, r * 0.6 - 4, '#7a3a48'); kGd(g, x, y, r - 9, r * 0.6 - 7, '#8a4a58'); }
}
export function decorNight(X) {
  const { add, cx } = X, lan = csLantern(), W0 = { glow: '#ffcf6a', gy: 34, gr: 44 };
  X.block(0, 0, NX0 + 6, WORLD_H); X.block(NX1 - 6, 0, WORLD_W, WORLD_H); X.block(0, 0, cx - 33, 100); X.block(cx + 33, 0, WORLD_W, 100);
  add(csSquid(1), 124, 84, 0, 50, { glow: '#fff0b0', gy: 48, gr: 60 }); add(tLight(), 470, 128, 0, 30, { glow: '#fff0a8', gy: 104, gr: 54 }); add(csSquid(), 528, 250, 0, 50, { glow: '#fff0b0', gy: 48, gr: 60 }); add(tRowboat('#5a7a8a', 0), 40, 402, 0, 26); add(tRock(1), 36, 696, 0, 20); add(tRock(0), 520, 530, 0, 20);
  for (const [c, x, y] of [['#d8784a', 56, 288], ['#4a86a8', 56, 592], ['#6a9a5a', 504, 420], ['#c8586a', 504, 682]]) add(csTent(c), x, y, 0, 40, { glow: '#ffcf6a', gy: 24, gr: 48 });
  // 야광 찌 (바다)
  for (const [x, y, k] of [[26, 160, 0], [64, 196, 1], [22, 344, 1], [70, 462, 0], [28, 490, 1], [58, 648, 0], [76, 738, 1], [496, 304, 0], [538, 322, 1], [488, 470, 1], [540, 590, 0], [500, 736, 0]]) add(csChemi(k ? '#7cffb0' : '#ffe86a'), x, y, 0, 8, { glow: k ? '#7cffb0' : '#ffe86a', gy: 10, gr: 13 });
  kPut(X, csCabin('#4a6a9a', 1), 152, 250, { glow: '#ffcf6a', gy: 42, gr: 50 }); kPut(X, csCabin('#8a5a6a', 1), WORLD_W - 152, 744, { glow: '#ffcf6a', gy: 42, gr: 50 });
  // 화롯불 둘레에 의자 (라면 자리 하나)
  add(csFire(), 172, 458, 8, 14, { glow: '#ff9a4a', gy: 14, gr: 46 }); add(csChair('#5a7ab0'), 134, 450, 6, 14); add(csChair('#a85a6a', 1), 210, 446, 6, 14); add(csSeat('#6a8a5a'), 116, 386, 0, 14); add(csSeat('#b8864a'), 116, 700, 0, 14); X.block(98, 374, 136, 386); X.block(98, 688, 136, 700);
  add(csRamen(), 394, 206, 0, 20, { glow: '#ffcf6a', gy: 26, gr: 40 }); X.block(368, 190, 420, 206); add(csChair('#6a8a5a', 1), 434, 220, 6, 14); add(csChair('#a85a6a'), 356, 218, 6, 14); add(csSeat('#5a7ab0', 1), WORLD_W - 116, 300, 0, 14); add(csSeat('#a85a6a', 1), WORLD_W - 116, 520, 0, 14); X.block(WORLD_W - 136, 288, WORLD_W - 98, 300); X.block(WORLD_W - 136, 508, WORLD_W - 98, 520); add(csFire(), 394, 572, 8, 14, { glow: '#ff9a4a', gy: 14, gr: 46 }); add(csChair('#b8864a'), 356, 562, 6, 14); add(csChair('#5a7ab0', 1), 432, 566, 6, 14);
  // 길가 랜턴
  for (const [d, y] of [[-1, 142], [1, 142], [-1, 330], [1, 396], [-1, 520], [1, 470], [-1, 610], [1, 650]]) add(lan, cx + d * 40, y, 2, 8, W0);
  add(csRing(), 128, 330, 3, 10); add(csGear(0), 134, 646, 6, 16); add(csGear(1), 420, 352, 6, 16); add(P.pail(), 150, 392, 0, 8); add(P.fishbox(), 172, 716, 4, 10); add(P.ropecoil(), 200, 726, 0, 10); add(P.net(), 420, 470, 0, 14); add(P.cat(), 206, 470, 0, 8); add(kBench2(), 172, 566, 0, 12);
}

// ---------- 대물탕 (갯바위) ----------
/** 물가 선: 왼쪽·오른쪽 바위가 어디서 끝나는지 */
const shL = y => 40 + Math.sin(y / 47) * 12 + Math.sin(y / 17) * 4, shR = y => WORLD_W - 42 + Math.sin(y / 53 + 2) * 12 + Math.sin(y / 19) * 4;
const POOLS = [[134, 214, 60, 36], [432, 246, 58, 36], [136, 534, 74, 46], [428, 520, 66, 42]];
export function groundRock(X) {
  const { g, R, cx, W } = X; tWater(g, R, 0, 0, WORLD_W, WORLD_H, SEA_R); W.sea = [[0, 0, 26, WORLD_H], [WORLD_W - 26, 0, WORLD_W, WORLD_H], [0, 0, cx - 40, 84], [cx + 40, 0, WORLD_W, 84]]; W.seaC = '#8ab8e0'; W.shore = 1;
  const top = x => 96 + Math.round(Math.sin(x / 31) * 6 + Math.sin(x / 11) * 3);
  // 바위판: 물거품 → 테두리 → 젖은 바위 → 마른 바위
  for (const [k, c] of /** @type {[number, string][]} */ ([[7, '#7ab0d8'], [4, '#cfeaff'], [1, CSK], [0, '#4e4a5e']])) for (let y = 80; y < WORLD_H; y++) { const a = Math.round(shL(y)) - k, b = Math.round(shR(y)) + k; let x0 = a, x1 = b; for (let x = x0; x < x1; x += 2) if (y >= top(x) - k) kGb(g, x, y, 2, 1, c); }
  const inn = (x, y, m) => x > shL(y) + m && x < shR(y) - m && y > top(x) + m; for (let y = 90; y < WORLD_H; y += 1) { const a = shL(y) + 9, b = shR(y) - 9; for (let x = Math.round(a); x < b; x += 2) if (y > top(x) + 8) kGb(g, x, y, 2, 1, '#6c687c'); }
  // 넓적한 바위 덩어리 (겹쳐 놓기)
  for (let i = 0; i < 190; i++) { const x = 60 + R() * 440, y = 112 + R() * 650, a = 16 + R() * 26, b = 7 + R() * 10; if (!inn(x - a, y, 12) || !inn(x + a, y, 12) || !inn(x, y - b, 10)) continue; const c = ['#767288', '#7c788c', '#706c82', '#827e92'][Math.floor(R() * 4)]; kGd(g, x, y + 2, a, b, '#55516a'); kGd(g, x, y, a, b, c); kGd(g, x - a * 0.15, y - b * 0.3, a * 0.62, b * 0.42, shadeHex(c, 0.09)); }
  for (let i = 0; i < 34; i++) { let x = 70 + R() * 420, y = 120 + R() * 610; for (let k = 0; k < 14; k++) { if (inn(x, y, 14)) kGb(g, x, y, 3, 1, '#4e4a5e'); x += 2.4; y += (R() - 0.42) * 3; } }
  // 물웅덩이 · 해초 · 따개비 · 불가사리
  for (const [x, y, q] of [[214, 154, 14], [350, 176, 12], [92, 330, 18], [470, 360, 20], [226, 420, 13], [336, 616, 17], [108, 660, 18], [464, 640, 15], [210, 648, 11]]) { kGd(g, x, y, q + 2, q * 0.5 + 1, '#4e4a5e'); kGd(g, x, y, q, q * 0.45, '#3a6a9a'); kGd(g, x - 3, y - 1, q * 0.5, q * 0.14, '#9ac8ec'); }
  for (let i = 0; i < 60; i++) { const s = R() < 0.5, y = 120 + R() * 630, x = s ? shL(y) + 5 + R() * 16 : shR(y) - 5 - R() * 16; kGb(g, x, y, 5, 2, R() < 0.5 ? '#3f7a5a' : '#5a9a6a'); kGb(g, x + 1, y - 2, 1, 2, '#6ab07a'); } for (let i = 0; i < 50; i++) { const x = 60 + R() * 440, y = 120 + R() * 630; if (inn(x, y, 12)) { kGb(g, x, y, 3, 2, '#c8c4d0'); kGb(g, x + 1, y, 1, 1, '#4e4a5e'); } }
  for (const [x, y, c] of [[230, 606, '#ff8a6a'], [300, 424, '#ffb04a'], [84, 386, '#ff8a6a'], [476, 700, '#ff9fb4']]) { for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; for (let i = 0; i < 6; i++) kGd(g, +x + Math.cos(a) * i, +y + Math.sin(a) * i, 2 - i * 0.25, 2 - i * 0.25, CSK); } for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; for (let i = 0; i < 5; i++) kGb(g, +x + Math.cos(a) * i, +y + Math.sin(a) * i, 1, 1, String(c)); } kGb(g, +x - 1, +y - 1, 3, 3, String(c)); }
  // 대물탕: 바위로 두른 깊은 물
  W.pools = []; POOLS.forEach(([x, y, a, b], i) => { for (let k = 0; k < 26; k++) { const t = k / 26 * 6.283, q = 7 + R() * 5, X0 = x + Math.cos(t) * (a + 6), Y0 = y + Math.sin(t) * (b + 5); kGd(g, X0, Y0 + 1, q + 1, q * 0.72 + 1, '#38344a'); } for (let k = 0; k < 26; k++) { const t = k / 26 * 6.283, q = 7 + R() * 4, X0 = x + Math.cos(t) * (a + 6), Y0 = y + Math.sin(t) * (b + 5), c = ['#8a8698', '#928ea2', '#827e92'][k % 3]; kGd(g, X0, Y0, q, q * 0.72, c); kGd(g, X0 - 1, Y0 - 2, q * 0.55, q * 0.3, shadeHex(c, 0.18)); } kGd(g, x, y, a + 1, b + 1, CSK); kGd(g, x, y, a, b, '#122c50'); kGd(g, x, y + 3, a - 3, b - 5, '#1a3f6c'); kGd(g, x, y + 5, a - 14, b - 14, '#23548a'); for (let k = 0; k < 10; k++) { const t = R() * 6.28, q = R() * 0.72; kGb(g, x + Math.cos(t) * a * q - 4, y + Math.sin(t) * b * q, 6 + R() * 6, 1, '#4a86bc'); } W.pools.push({ x, y: y + 2, rx: a - 24, ry: b - 18, n: i > 1 ? 1 : 2, s: i > 1 ? 21 : 12, c: '#0a1c38' }); });
  // 널빤지 길 (위·아래만, 가운데는 맨 바위)
  tPlank(g, R, cx - 32, 0, cx + 32, 150, ['#a8805a', '#a07852', '#b08a64']); tPlank(g, R, cx - 26, 640, cx + 26, WORLD_H, ['#a8805a', '#a07852', '#b08a64']); for (const d of [-1, 1]) for (const y of [20, 60, 104, 142]) { kGb(g, cx + d * 37 - 4, y, 9, 13, CSK); kGb(g, cx + d * 37 - 3, y + 1, 7, 11, '#7a5434'); kGb(g, cx + d * 37 - 3, y + 1, 7, 3, '#c8985a'); }
  W.floats = [[116, 206], [452, 238], [104, 548], [452, 530]];
}
export function decorRock(X) {
  const { add, cx } = X, lan = csLantern(), L = { glow: '#ffcf6a', gy: 34 };
  X.block(0, 0, 40, WORLD_H); X.block(WORLD_W - 40, 0, WORLD_W, WORLD_H); X.block(0, 0, cx - 33, 104); X.block(cx + 33, 0, WORLD_W, 104);
  for (const [x, y, a, b] of POOLS) { X.block(x - a * 0.72, y - b - 6, x + a * 0.72, y + b + 6); X.block(x - a - 8, y - b * 0.66, x + a + 8, y + b * 0.66); }
  add(tLight(), 494, 142, 0, 30, { glow: '#fff0a8', gy: 104, gr: 54 }); X.block(464, 100, 524, 144); add(csCrag(0), 46, 128, 0, 30); add(csCrag(1), 44, 440, 0, 30); X.block(0, 400, 82, 440); add(csCrag(0), WORLD_W - 40, 424, 0, 30); X.block(WORLD_W - 78, 384, WORLD_W, 424); add(tRock(1), 196, 74, 0, 20); add(csSquid(), 408, 88, 0, 40);
  add(csTrophy(), 100, 730, 0, 30); X.block(66, 716, 134, 731); add(csWreck(), WORLD_W - 100, 726, 0, 40); X.block(WORLD_W - 156, 700, WORLD_W - 44, 727); add(csWarn(), 214, 260, 3, 10); add(csWarn(), 352, 458, 3, 10); add(tNets(), 350, 226, 0, 26); X.solid(318, 224, 4); X.solid(382, 224, 4);
  for (const [x, y] of [[cx - 42, 176], [cx + 42, 176], [222, 356], [342, 372], [224, 508], [cx - 42, 640], [cx + 42, 640], [82, 300], [484, 316]]) add(lan, x, y, 2, 8, L);
  add(csGear(0), 104, 296, 6, 16); add(csGear(1), 446, 330, 6, 16); add(csSeat('#5a7ab0'), 236, 566, 0, 14); X.solid(246, 564, 6); add(csSeat('#a85a6a', 1), 334, 546, 0, 14); X.solid(323, 544, 6); add(P.pail(), 202, 296, 0, 8); add(P.crate(), 188, 636, 5, 10); add(P.fishbox(), 164, 646, 4, 10); add(P.ropecoil(), 386, 640, 0, 10); add(P.net(), 156, 690, 0, 14); add(csRing(), 380, 604, 3, 10);
}

// ---------- 움직이는 물 ----------
/** 물 반짝임 · 탕 속 큰 물고기 그림자 · 찌 · 바위에 부딪히는 물거품 (THEME drawOver — 바닥 바로 위, 소품 아래) */
export function overCoast(W, T, cy) {
  if (!W.sea) return; const c1 = cy + VH + 10, q = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  let k = 0; for (const [x0, y0, x1, y1] of W.sea) { const n = Math.min(60, Math.round((x1 - x0) * (y1 - y0) / 620)); for (let i = 0; i < n; i++, k++) { const y = y0 + ((k * 61.7) % (y1 - y0)); if (y < cy - 4 || y > c1) continue; const s = Math.sin(T * 1.7 + k * 2.1); if (s < 0.25) continue; const w = 3 + Math.round(s * 5), x = x0 + ((k * 37.3 + T * 5) % Math.max(1, x1 - x0 - w)); q(x, y, w, 1, W.seaC || '#d6f0ff'); } }
  for (const p of W.pools || []) { if (p.y + p.ry + 30 < cy || p.y - p.ry - 30 > c1) continue; for (let i = 0; i < p.n; i++) { const a = T * (0.34 + i * 0.07) * (i % 2 ? -1 : 1) + i * 2.4 + p.x, x = p.x + Math.cos(a) * p.rx, y = p.y + Math.sin(a) * p.ry, f = (Math.sin(a) > 0 ? 1 : -1) * (i % 2 ? -1 : 1), s = p.s, tl = Math.round(Math.sin(T * 5 + i) * s * 0.14); ctx.globalAlpha = 0.62; pEll(ctx, x, y, s, Math.round(s * 0.42), p.c); ctx.fillStyle = p.c; for (let j = 0; j < s * 0.55; j++) ctx.fillRect(Math.round(x + f * (s * 0.8 + j)), Math.round(y + tl - j * 0.7), 1, Math.round(j * 1.4) + 1); pEll(ctx, x - f * s * 0.1, y - s * 0.4, Math.round(s * 0.35), Math.round(s * 0.2), p.c); ctx.globalAlpha = 1; } }
  if (W.floats) W.floats.forEach(([x, y0], i) => { if (y0 < cy - 8 || y0 > c1) return; const y = y0 + Math.round(Math.sin(T * 2 + i * 1.3)), r = (T * 0.6 + i * 0.37) % 1; ctx.globalAlpha = (1 - r) * 0.6; const w = 3 + Math.round(r * 7); q(x - w, y + 3, w * 2 + 1, 1, '#d6f0ff'); ctx.globalAlpha = 1; q(x - 1, y - 5, 3, 4, CSK); q(x, y - 4, 1, 3, '#ffd84a'); q(x - 2, y - 2, 5, 6, CSK); q(x - 1, y - 1, 3, 2, '#e8414f'); q(x - 1, y + 1, 3, 2, '#ffffff'); });
  if (W.shore) for (let y = Math.max(96, Math.floor(cy / 6) * 6); y < Math.min(WORLD_H, c1); y += 6) for (const d of [-1, 1]) { const s = Math.sin(T * 1.5 + y / 26 + d), w = 3 + Math.round((s + 1) * 3), x = d < 0 ? shL(y) - w : shR(y); q(x, y, w, 3, s > 0 ? '#eaf6ff' : '#bfe0f6'); }
}
