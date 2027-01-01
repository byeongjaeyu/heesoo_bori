// ===================== 12장 캠핑장 네 곳 (1/2) =====================
// 텐트 자리(pitch12, 낮) → 계곡(brook12, 노을) → 모닥불(fire12, 밤) → 숲길(wood12, 새벽). 규칙은 park.js 와 같음: 큰 것은 제 크기로 가장자리에 · 가운데(y 300 둘레 96)는 비움 · 줄 맞춰 · 못 가는 곳은 block.
// 밝은 곳이 점점 줄어드는 장: 뒤 두 곳은 어둠(THEME dark). 불빛 자리 W.lights [{x, y, r}] 는 chapters/ch12.js 가 움직임 · W.lit(x, y) = 그 자리가 밝은지.
// 물살·모닥불·야광찌는 overCamp(THEME drawOver, 바닥 바로 위)와 W.live(희수·몬스터와 앞뒤 순서).
import { shadeHex } from '../core/util.js';
import { VH, ctx } from '../sys/dom.js';
import { G } from '../core/state.js';
import { csBoard, csChair, csSuv, csTent } from './coast.js';
import { kBench2, kGb, kGd, kPut, kStrLights, pk } from './park.js';
import { pEll } from './sprite.js';
import { tCar, tDots, tPave, tPine, tPlank } from './town.js';
import { WORLD_H, WORLD_W, dLamp } from './world.js';

const KK = '#2b1b24';

// ---------- 소품 ----------
/** 장박 면텐트: 집처럼 큰 텐트 (lit 1 = 밤에 불 켬) */
export const cpCabin = (c, lit = 0) => pk('cpcabin' + c + lit, 104, 82, ({ r, e, ln }) => {
  e(52, 78, 48, 3, 'rgba(20,10,30,0.28)'); for (let i = 0; i < 26; i++) { const q = 8 + i * 1.55; r(52 - q - 1, 8 + i, q * 2 + 2, 1, KK); r(52 - q, 8 + i, q * 2, 1, shadeHex(c, 0.1)); r(52 - q, 8 + i, q * 0.9, 1, shadeHex(c, 0.28)); } r(43, 6, 18, 3, KK); r(44, 7, 16, 1, '#ffffff'); r(8, 33, 88, 4, KK); r(9, 34, 86, 2, shadeHex(c, -0.25)); r(10, 37, 84, 41, KK); r(11, 37, 82, 40, c); r(11, 37, 22, 40, shadeHex(c, 0.14)); r(74, 37, 19, 40, shadeHex(c, -0.14)); for (const x of [32, 73]) r(x, 37, 1, 40, shadeHex(c, -0.3));
  r(38, 42, 28, 36, KK); r(39, 43, 26, 34, lit ? '#ffdc8a' : '#5a4a50'); if (lit) { r(43, 47, 18, 30, '#ffedb4'); } for (let i = 0; i < 30; i++) { const q = Math.round(6 * (1 - i / 30)) + 2; r(39, 43 + i, q, 1, shadeHex(c, 0.2)); r(65 - q, 43 + i, q, 1, shadeHex(c, 0.2)); } r(15, 46, 13, 12, KK); r(16, 47, 11, 10, lit ? '#ffe9a8' : '#cfeaff'); r(77, 46, 13, 12, KK); r(78, 47, 11, 10, lit ? '#ffe9a8' : '#cfeaff'); ln(10, 36, 1, 79, KK); ln(94, 36, 102, 79, KK); r(0, 77, 3, 4, '#b8c4d4'); r(101, 77, 3, 4, '#b8c4d4');
});
/** 관리동 (통나무집) */
const cpOffice = () => pk('cpoffice', 122, 108, ({ r, o, roof, win, door }) => { r(8, 42, 106, 64, KK); for (let y = 0; y < 9; y++) { r(9, 43 + y * 7, 104, 7, y % 2 ? '#b07a48' : '#c08a56'); r(9, 49 + y * 7, 104, 1, '#7c5230'); } roof(61, 8, 74, 120, 34, '#4f7a5a'); r(88, 2, 10, 18, KK); r(89, 3, 8, 16, '#9a8a90'); r(87, 1, 12, 3, KK); win(16, 56, 22, 20, '#ffe9a8'); win(84, 56, 22, 20, '#ffe9a8'); door(50, 62, 22, 42, '#7a4a2e'); o(38, 26, 46, 13, '#fff6e0'); r(43, 30, 9, 2, '#c8783a'); r(55, 30, 24, 2, KK); r(43, 34, 36, 1, KK); { let i = 0; for (const x of [44, 47, 50]) r(x, 29 - (i++ % 2), 1, 5, '#8a5a30'); } r(9, 103, 104, 2, '#5a3a22'); });
/** 매점 */
const cpShop = () => pk('cpshop', 110, 96, ({ r, o, awn, win, e }) => { r(6, 30, 98, 64, KK); r(7, 31, 96, 62, '#fbf0dc'); r(2, 20, 106, 13, KK); r(3, 21, 104, 11, '#e8606e'); r(3, 21, 104, 2, '#ff9aa4'); o(28, 4, 54, 16, '#fff6e0'); e(39, 12, 4, 4, '#ff9a4a'); r(47, 9, 30, 2, KK); r(47, 13, 22, 2, '#c8606e'); awn(10, 36, 90, '#e8606e', '#ffffff', 10); win(14, 52, 32, 26, '#ffe9a8'); for (let i = 0; i < 4; i++) { r(17 + i * 7, 66, 5, 10, ['#ff9a4a', '#6fb8ff', '#7ccf5a', '#ffd84a'][i]); } o(58, 52, 38, 40, '#a8744a'); r(77, 52, 1, 40, KK); r(61, 56, 13, 18, '#ffe9a8'); r(80, 56, 13, 18, '#ffe9a8'); r(73, 76, 2, 4, '#ffd84a'); r(7, 84, 50, 8, '#d8a868'); r(7, 83, 50, 1, KK); });
/** 빨랫줄 (남의 양말들) */
const cpLine = () => pk('cpline', 92, 54, ({ r, ln }) => { for (const x of [3, 84]) { r(x, 4, 5, 50, KK); r(x + 1, 5, 3, 48, '#a8784a'); } ln(6, 9, 46, 14, '#efe8dc'); ln(46, 14, 87, 9, '#efe8dc'); [['#ffffff', '#e8606e'], ['#6fb8ff', '#3a78c0'], ['#ffd84a', '#c8901a'], ['#ffffff', '#4f9a5a'], ['#ff9fc4', '#d8508a']].forEach(([a, b], i) => { const x = 15 + i * 13, y = 12 + (i === 2 ? 2 : 1); r(x - 1, y - 2, 3, 3, '#d8a868'); r(x - 2, y, 8, 14, KK); r(x - 1, y + 1, 6, 12, a); r(x - 1, y + 3, 6, 2, b); r(x + 1, y + 11, 9, 6, KK); r(x + 1, y + 12, 8, 4, a); r(x + 6, y + 12, 3, 4, b); }); });
/** 캠핑 탁자 (컵·버너) */
const cpTable = () => pk('cptable', 54, 36, ({ r, o, e, ln }) => { e(27, 33, 22, 2, 'rgba(30,20,40,0.25)'); ln(9, 17, 5, 33, KK, 2); ln(43, 17, 48, 33, KK, 2); ln(14, 17, 18, 32, KK, 1); ln(38, 17, 34, 32, KK, 1); o(4, 12, 46, 5, '#d8a868'); r(4, 12, 46, 1, '#f0cc94'); o(9, 5, 7, 7, '#ffffff'); r(9, 7, 7, 2, '#e8606e'); o(26, 7, 14, 5, '#5a6478'); o(28, 1, 10, 6, '#b8c4d4'); r(25, 3, 3, 2, KK); });
/** 장작 더미 */
const cpLogs = () => pk('cplogs', 46, 28, ({ r, e }) => { e(23, 25, 21, 2, 'rgba(20,10,30,0.3)'); for (const [x, y] of [[9, 20], [20, 20], [31, 20], [14, 12], [26, 12], [20, 5]]) { r(x - 3, y - 6, 16, 11, KK); r(x - 2, y - 5, 14, 9, '#8a5f3e'); r(x - 2, y - 5, 14, 2, '#a87a50'); e(x, y - 1, 5, 5, KK); e(x, y - 1, 4, 4, '#e4c49a'); e(x, y - 1, 2, 2, '#b88a5a'); } });
/** 화로 돌 (불꽃은 W.live 가 그림). big 1 = 큰 모닥불 */
const cpPit = (big = 0) => pk('cppit' + big, big ? 76 : 44, big ? 40 : 26, ({ r, e, ln }) => { const w = big ? 76 : 44, h = big ? 40 : 26, a = w / 2 - 6, b = h / 2 - 5; e(w / 2, h / 2 + 1, a + 5, b + 4, 'rgba(20,10,30,0.35)'); e(w / 2, h / 2, a, b, '#3a2c30'); e(w / 2, h / 2 + 1, a - 4, b - 3, '#5a3a30'); for (let i = 0; i < (big ? 16 : 11); i++) { const t = i / (big ? 16 : 11) * 6.283, x = w / 2 + Math.cos(t) * a, y = h / 2 + Math.sin(t) * b; e(x, y, big ? 6 : 4, big ? 4 : 3, KK); e(x, y, big ? 5 : 3, big ? 3 : 2, ['#8a8698', '#9a96a8', '#7a7688'][i % 3]); r(x - 2, y - 2, 3, 1, '#b8b4c4'); } const q = big ? 15 : 8; ln(w / 2 - q, h / 2 + 3, w / 2 + q, h / 2 - 3, KK, big ? 6 : 4); ln(w / 2 - q, h / 2 + 4, w / 2 + q, h / 2 - 2, '#7a5034', big ? 4 : 2); ln(w / 2 + q, h / 2 + 3, w / 2 - q, h / 2 - 3, KK, big ? 6 : 4); ln(w / 2 + q, h / 2 + 4, w / 2 - q, h / 2 - 2, '#8a5f3e', big ? 4 : 2); });
/** 화장실 (새벽 2시에 제일 멀어 보이는 곳) */
export const cpWC = () => pk('cpwc', 96, 92, ({ r, o, roof, win, e }) => { r(7, 34, 82, 56, KK); r(8, 35, 80, 54, '#dfe6ee'); r(8, 74, 80, 15, '#a8b8c8'); r(8, 73, 80, 1, KK); roof(48, 6, 60, 94, 28, '#5a7a9a'); o(14, 46, 26, 42, '#6a8ab0'); o(56, 46, 26, 42, '#c87a94'); for (const [x, c] of [[27, '#ffffff'], [69, '#ffffff']]) { e(+x, 54, 2, 2, String(c)); r(+x - 2, 57, 5, 8, String(c)); } r(66, 61, 7, 3, '#ffffff'); r(36, 66, 2, 4, '#ffd84a'); r(58, 66, 2, 4, '#ffd84a'); o(42, 38, 12, 6, '#fff0a8'); r(43, 39, 10, 2, '#ffffff'); win(42, 50, 12, 9, '#fff6c8'); });
/** 쓰러진 통나무 */
const cpLog = () => pk('cplog', 84, 32, ({ r, e }) => { e(42, 28, 38, 3, 'rgba(0,0,20,0.35)'); r(6, 8, 66, 18, KK); r(7, 9, 64, 16, '#6a4a36'); r(7, 9, 64, 4, '#8a6448'); for (let i = 0; i < 7; i++) r(12 + i * 9, 14 + (i % 3) * 4, 6, 1, '#4a3226'); e(73, 17, 7, 9, KK); e(73, 17, 6, 8, '#c8a070'); e(73, 17, 3, 5, '#9a7448'); r(18, 5, 14, 5, '#5a8a4a'); r(20, 4, 9, 2, '#7cb05c'); e(48, 7, 4, 2, KK); e(48, 7, 3, 1, '#e8705a'); r(47, 8, 2, 4, '#f4ead8'); });
/** 밤 소나무 (어두운 색) */
const cpPineN = (k = 0) => pk('cppinen' + k, 52, 92, ({ r, e }) => { e(26, 88, 15, 2, 'rgba(0,0,20,0.35)'); r(21, 66, 10, 23, KK); r(22, 66, 8, 22, '#5a4236'); r(22, 66, 2, 22, '#765848'); const C = k ? ['#2c5a4a', '#3a6e58', '#24483e'] : ['#30604a', '#427658', '#264a3a']; for (const [y, w, h] of [[2, 12, 26], [19, 18, 29], [39, 24, 32]]) for (let i = 0; i < h; i++) { const q = 1 + w * i / h + (i % 6 > 3 ? 1 : 0); r(26 - q - 1, y + i, q * 2 + 2, 1, KK); r(26 - q, y + i, q * 2, 1, i > h - 5 ? C[2] : C[0]); r(26 - q, y + i, Math.max(1, q * 0.45), 1, C[1]); if (i === h - 1) r(26 - q - 1, y + i + 1, q * 2 + 2, 1, KK); } });
/** 산책로 안내 말뚝 (화살표 + 화장실 그림) */
const cpPost = () => pk('cppost', 42, 46, ({ r, e }) => { r(18, 10, 6, 36, KK); r(19, 11, 4, 34, '#a8784a'); r(4, 6, 32, 15, KK); r(5, 7, 30, 13, '#e4c48a'); r(36, 9, 3, 9, KK); r(38, 11, 2, 5, KK); e(13, 11, 2, 2, KK); r(11, 13, 5, 5, KK); r(20, 12, 11, 2, KK); r(28, 10, 2, 6, KK); });
/** 번호 적힌 조약돌 (땅에) */
export const cpPebble = (c = '#e8e4ec') => pk('cppeb' + c, 18, 13, ({ r, e }) => { e(9, 8, 8, 4, KK); e(9, 8, 7, 3, c); r(4, 6, 5, 1, '#ffffff'); r(8, 6, 2, 4, KK); r(11, 7, 2, 1, KK); });
/** 둥근 강돌 */
const cpRock = (k) => pk('cprock' + k, 56, 38, ({ r, e }) => { const C = ['#9a96a8', '#8a8a9c', '#a8a0a8'][k % 3]; e(28, 34, 25, 3, 'rgba(20,10,30,0.25)'); for (const [x, y, a, b] of k % 2 ? [[20, 22, 18, 13], [40, 26, 14, 9]] : [[32, 20, 21, 15], [13, 27, 11, 7]]) { e(x, y, a + 1, b + 1, KK); e(x, y, a, b, C); e(x - a * 0.25, y - b * 0.35, a * 0.55, b * 0.4, shadeHex(C, 0.22)); r(x + a * 0.2, y + b * 0.3, 6, 1, shadeHex(C, -0.25)); } r(18, 8 + (k % 2) * 4, 12, 3, '#6a9a52'); });

// ---------- 바닥 공용 ----------
const turf = (g, R, c, T, n = 2400) => { kGb(g, 0, 0, WORLD_W, WORLD_H, c); tDots(g, R, 0, 0, WORLD_W, WORLD_H, n, T, 2, 1); for (let i = 0; i < 240; i++) { const x = R() * WORLD_W, y = R() * WORLD_H; kGb(g, x, y - 3, 1, 4, T[0]); kGb(g, x + 2, y - 2, 1, 3, T[1]); } };
/** 텐트 데크 (나무 판) */
const deck = (g, R, x0, y0, x1, y1, C, E) => { kGb(g, x0 - 1, y0 + 3, x1 - x0 + 2, y1 - y0 + 4, 'rgba(20,10,30,0.35)'); kGb(g, x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2, KK); for (let y = y0; y < y1; y += 8) { kGb(g, x0, y, x1 - x0, 7, C[Math.floor(R() * C.length)]); kGb(g, x0, y + 7, x1 - x0, 1, E); for (const x of [x0 + 4, x1 - 6]) kGb(g, x, y + 3, 1, 1, KK); } };
const gravel = (X, w, c, edge) => { const { g, R, pathX } = X; for (let y = 0; y < WORLD_H; y++) { const x = pathX(y), q = w + Math.sin(y / 27) * 4; kGb(g, x - q - 2, y, q * 2 + 4, 1, edge); kGb(g, x - q, y, q * 2, 1, c); } for (let i = 0; i < 620; i++) { const y = R() * WORLD_H, x = pathX(y) + (R() - 0.5) * w * 1.9; kGb(g, x, y, 2, 1, shadeHex(c, R() < 0.5 ? -0.12 : 0.14)); } };
const DECKS = [[10, 226, 112, 304], [10, 396, 112, 474], [10, 566, 112, 644], [WORLD_W - 112, 226, WORLD_W - 10, 304], [WORLD_W - 112, 396, WORLD_W - 10, 474], [WORLD_W - 112, 566, WORLD_W - 10, 644]];
const pines = (X, img, night) => { const { add, cx } = X; for (let x = 20; x < WORLD_W; x += 38) if (Math.abs(x - cx) > 54) add(img(x % 3 === 0 ? 1 : 0), x, 70 + (x % 2) * 8, 0, 14, night); for (const [x, y] of [[18, 214], [18, 384], [20, 554], [16, 724], [WORLD_W - 18, 214], [WORLD_W - 20, 384], [WORLD_W - 16, 554], [WORLD_W - 18, 724]]) add(img((y / 2) % 2 ? 1 : 0), x, y, 0, 12, night); X.block(0, 0, cx - 36, 78); X.block(cx + 36, 0, WORLD_W, 78); X.block(0, 78, 12, WORLD_H); X.block(WORLD_W - 12, 78, WORLD_W, WORLD_H); };

// ---------- STAGE 46 텐트 자리 (오후 3시) ----------
/** 1번 조약돌 자리 (이야기) */
export const ONE12 = { x: 372, y: 470 };
export function groundPitch12(X) {
  const { g, R, cx } = X; turf(g, R, '#c2b878', ['#ada262', '#d4cc92', '#9a9056']); for (let i = 0; i < 26; i++) { const x = R() * WORLD_W, y = 100 + R() * 640; kGd(g, x, y, 14 + R() * 24, 6 + R() * 9, R() < 0.6 ? '#b4b06a' : '#cec484'); } gravel(X, 30, '#e0d4b4', '#b8a888');
  tPave(g, R, 130, 96, 430, 196, 12, ['#dcd0b8', '#d2c6ac', '#e4dac4'], '#b8aa90'); for (const [a, b, c, d] of [[128, 94, 432, 2], [128, 196, 432, 2], [128, 94, 2, 104], [430, 94, 2, 104]]) kGb(g, a, b, c - (c > 10 ? a : 0), d, '#9a8c74');
  kGd(g, cx, 300, 108, 64, '#a89c60'); kGd(g, cx, 300, 105, 61, '#cfc68a'); for (let i = 0; i < 60; i++) { const a = R() * 6.28, q = R() * 96; kGb(g, cx + Math.cos(a) * q, 300 + Math.sin(a) * q * 0.56, 3, 1, '#bcb274'); }
  for (const [x0, y0, x1, y1] of DECKS) deck(g, R, x0, y0, x1, y1, ['#c8945a', '#bc8850', '#d09c64'], '#8a5f38');
  // 팩 구멍 쉰 개 (그날 네 시간의 흔적)
  for (let i = 0; i < 50; i++) { const a = R() * 6.28, q = 20 + R() * 40, x = 186 + Math.cos(a) * q, y = 560 + Math.sin(a) * q * 0.7; kGd(g, x, y, 2, 1, '#6a5a38'); kGb(g, x - 1, y - 2, 3, 1, '#e0d8a4'); } for (let i = 0; i < 40; i++) { const x = R() * WORLD_W, y = 130 + R() * 610; kGb(g, x, y, 4, 2, ['#c8783a', '#d89a4a', '#a8603a'][i % 3]); }
}
export function decorPitch12(X) {
  const { add, cx } = X; pines(X, k => tPine(0), undefined); kPut(X, cpOffice(), 84, 190, { glow: '#ffe9a8', gy: 44 }); kPut(X, cpShop(), WORLD_W - 78, 190, { glow: '#ffe9a8', gy: 40 });
  [cpCabin('#e8dcc0'), csTent('#d8784a'), cpCabin('#9ab08a'), csTent('#4a86a8'), cpCabin('#d8b890'), csTent('#6a9a5a')].forEach((img, i) => { const [x0, , x1, y1] = DECKS[i]; kPut(X, img, (x0 + x1) / 2, y1 - 6); });
  add(cpLine(), 196, 690, 0, 30); X.block(150, 682, 158, 690); X.block(232, 682, 242, 690); add(cpTable(), 148, 366, 0, 20); X.block(124, 354, 172, 366); add(csChair('#a85a6a'), 128, 384, 0, 10); add(cpTable(), WORLD_W - 148, 536, 0, 20); X.block(WORLD_W - 172, 524, WORLD_W - 124, 536); add(csChair('#5a7ab0', 1), WORLD_W - 128, 554, 0, 10); add(cpPit(0), 166, 462, 0, 20); X.solid(166, 456, 14); add(cpPit(0), WORLD_W - 166, 372, 0, 20); X.solid(WORLD_W - 166, 366, 14); add(cpLogs(), WORLD_W - 150, 690, 0, 20); X.block(WORLD_W - 172, 676, WORLD_W - 128, 690);
  for (const y of [222, 656]) { add(kStrLights(170), cx, y, 0, 20); X.solid(cx - 83, y - 3, 3); X.solid(cx + 83, y - 3, 3); } add(csBoard(), cx - 92, 128, 0, 20); X.block(cx - 124, 118, cx - 60, 128); add(tCar('#ffffff'), 372, 128, 0, 20); X.block(342, 114, 402, 128); add(kBench2(), cx + 62, 198, 4, 12); add(cpPebble(), ONE12.x, ONE12.y, 0, 6);
}
// ---------- STAGE 47 계곡 (해 질 무렵) ----------
/** 징검돌 (이 위에서는 물살에 안 밀림) */
export const STEP12 = [[206, 602], [244, 590], [282, 600], [320, 588], [356, 600], [200, 486], [236, 470], [366, 480], [334, 466], [222, 372], [344, 378], [212, 262], [350, 252], [246, 196], [284, 186], [322, 198]];
/** 17번 조약돌 자리 (이야기) — 가운데 징검돌 */
export const BLOT12 = { x: 282, y: 486 };
const shore = (y, d) => 280 + d * (112 + Math.sin(y / 41 + d) * 9 + Math.sin(y / 17) * 3);
/** 물살이 안 미는 곳: 물 밖이나 징검돌 위 */
export const lee12 = (x, y) => y < 122 || y > 648 || x < shore(y, -1) + 2 || x > shore(y, 1) - 2 || STEP12.some(([a, b]) => Math.hypot(x - a, (y - b) * 1.5) < 19) || Math.hypot(x - BLOT12.x, (y - BLOT12.y) * 1.5) < 21;
export function groundBrook12(X) {
  const { g, R, cx, W } = X; W.lee = lee12; W.brook = 1; turf(g, R, '#a8a468', ['#948f56', '#bcb87c', '#868048']); // 양쪽 둔치: 풀 → 자갈
  for (let i = 0; i < 1500; i++) { const y = 100 + R() * 560, d = R() < 0.5 ? -1 : 1, x = shore(y, d) + d * R() * R() * 52; kGd(g, x, y, 2 + R() * 3, 1 + R() * 2, ['#b8b0b4', '#a49ca4', '#ccc4c4', '#98909c'][Math.floor(R() * 4)]); }
  for (let y = 100; y < 668; y++) { const a = Math.round(shore(y, -1)), b = Math.round(shore(y, 1)); kGb(g, a - 3, y, b - a + 6, 1, '#6a5a6a'); kGb(g, a, y, b - a, 1, '#3f7eb4'); kGb(g, a, y, 9, 1, '#6aa4cc'); kGb(g, b - 9, y, 9, 1, '#6aa4cc'); const m = 34 + Math.sin(y / 23) * 8; kGb(g, cx - m, y, m * 2, 1, '#346ea4'); }
  for (let i = 0; i < 420; i++) { const y = 104 + R() * 560, a = shore(y, -1) + 6, b = shore(y, 1) - 6, x = a + R() * (b - a); kGb(g, x, y, 1, 4 + R() * 7, R() < 0.6 ? '#4c8cc2' : '#8ac0e0'); } for (let i = 0; i < 70; i++) { const y = 110 + R() * 540, x = shore(y, -1) + 14 + R() * 196; kGd(g, x, y, 3 + R() * 4, 2, '#2f6294'); }
  for (const [x, y] of STEP12.concat([[BLOT12.x, BLOT12.y]])) { const q = x === BLOT12.x ? 23 : 19; kGd(g, x, y + 3, q + 2, q * 0.62 + 2, '#2a5684'); kGd(g, x, y + 2, q + 1, q * 0.6 + 1, '#d4ecfa'); kGd(g, x, y, q, q * 0.58, KK); kGd(g, x, y, q - 1, q * 0.58 - 1, '#aaa4b0'); kGd(g, x - 3, y - 2, q * 0.6, q * 0.28, '#c4bec8'); kGb(g, x + 4, y + 3, 6, 1, '#8a8494'); }
  tPlank(g, R, 150, 650, 410, 700, ['#a87c54', '#9c724c', '#b4885e']); tPlank(g, R, 150, 84, 410, 122, ['#a87c54', '#9c724c', '#b4885e']); for (const y of [648, 700, 82, 122]) { kGb(g, 146, y, 268, 3, KK); kGb(g, 147, y, 266, 1, '#d8b080'); } kGb(g, cx - 30, 700, 60, 60, '#d8c8a4'); kGb(g, cx - 30, 0, 60, 84, '#d8c8a4'); tDots(g, R, cx - 30, 704, cx + 30, WORLD_H, 60, ['#c4b48e', '#e8dabc'], 2, 1); tDots(g, R, cx - 30, 0, cx + 30, 80, 60, ['#c4b48e', '#e8dabc'], 2, 1);
}
export function decorBrook12(X) {
  const { add, cx } = X; pines(X, () => tPine(0), undefined); for (const [x, y, k] of [[92, 156, 0], [56, 322, 1], [96, 468, 2], [50, 622, 0], [466, 168, 1], [510, 330, 0], [468, 484, 2], [512, 636, 1], [66, 740, 2], [492, 742, 0]]) { add(cpRock(k), x, y, 0, 26); X.block(x - 24, y - 15, x + 24, y); }
  for (const [x, y] of [[126, 246], [434, 250], [38, 534], [520, 552], [122, 594], [440, 600]]) { add(tPine(0), x, y, 0, 14); X.block(x - 9, y - 8, x + 9, y); } add(csChair('#a85a6a'), 92, 372, 0, 12); add(csChair('#5a7ab0', 1), 470, 394, 0, 12); add(cpTable(), 60, 406, 0, 18); X.block(36, 394, 84, 406); add(cpPit(0), 496, 430, 0, 18, { glow: '#ff9a4a', gy: 14 }); X.solid(496, 424, 14); add(cpLogs(), 92, 704, 0, 18); X.block(70, 690, 114, 704); add(cpPebble(), BLOT12.x, BLOT12.y - 1, 0, 6); void cx;
}
// ---------- STAGE 48 모닥불 (밤 9시) ----------
/** 큰 모닥불 · 41번 조약돌 자리 */
export const FIRE12 = { x: 280, y: 448 }, HERE12 = { x: 404, y: 604 };
export function groundFire12(X) {
  const { g, R, cx } = X; turf(g, R, '#55684c', ['#485a42', '#647a58', '#3e5038']); gravel(X, 26, '#8a7c6a', '#5a5048'); kGd(g, cx, 300, 108, 64, '#485a42'); kGd(g, cx, 300, 105, 61, '#5e7252'); kGd(g, FIRE12.x, FIRE12.y, 96, 60, '#4a3e38'); kGd(g, FIRE12.x, FIRE12.y, 93, 57, '#8a6e54'); for (let i = 0; i < 160; i++) { const a = R() * 6.28, q = R() * 90; kGb(g, FIRE12.x + Math.cos(a) * q, FIRE12.y + Math.sin(a) * q * 0.62, 3, 1, R() < 0.5 ? '#7a5e48' : '#9c8064'); }
  for (const [x0, y0, x1, y1] of DECKS) deck(g, R, x0, y0, x1, y1, ['#8a6848', '#80603f', '#947152'], '#57402a'); kGd(g, HERE12.x, HERE12.y - 6, 30, 17, '#6c8060'); kGd(g, HERE12.x, HERE12.y - 6, 27, 15, '#78906a'); // 의자 자국 (한자리에서 맴돈 소용돌이)
  for (let i = 0; i < 41; i++) { const t = i * 0.62, q = 30 + (41 - i) * 2.1, x = HERE12.x + Math.cos(t) * q, y = HERE12.y - 6 + Math.sin(t) * q * 0.62; if (x < 20 || x > WORLD_W - 20 || y > WORLD_H - 20) continue; for (const [a, b] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) kGb(g, x + a, y + b, 2, 1, '#3a4a34'); }
}
export function decorFire12(X) {
  const { add, cx, W } = X, L = { glow: '#ffcf6a', gy: 30, gr: 42 }; pines(X, k => cpPineN(k), undefined); W.fire = { x: FIRE12.x, y: FIRE12.y, k: 1 }; W.darkA = 0.72; W.heroR = 56; W.lights = [{ x: FIRE12.x, y: FIRE12.y - 8, r: 142 }];
  [cpCabin('#d8c8a8', 1), csTent('#d8784a'), cpCabin('#8aa07a', 1), csTent('#4a86a8'), cpCabin('#c8a880', 1), csTent('#6a9a5a')].forEach((img, i) => { const [x0, , x1, y1] = DECKS[i]; kPut(X, img, (x0 + x1) / 2, y1 - 6, L); });
  add(cpPit(1), FIRE12.x, FIRE12.y + 20, 0, 30, { sy: FIRE12.y - 6 }); X.solid(FIRE12.x, FIRE12.y, 26); W.live = [{ y: FIRE12.y + 1, f: T => flame12(FIRE12.x, FIRE12.y, T, W.fire.k) }]; for (const [x, y, c, m] of [[196, 440, '#a85a6a', 0], [364, 440, '#5a7ab0', 1], [212, 500, '#6a8a5a', 0], [346, 502, '#b8864a', 1]]) add(csChair(String(c), +m), +x, +y, 5, 12);
  add(cpOffice(), 84, 190, 0, 50, Object.assign({}, L, { gy: 44 })); X.block(26, 104, 142, 191); add(cpShop(), WORLD_W - 78, 190, 0, 50, Object.assign({}, L, { gy: 40 })); X.block(WORLD_W - 130, 114, WORLD_W - 26, 191); add(cpLogs(), 168, 612, 0, 20); X.block(146, 598, 190, 612); add(cpTable(), WORLD_W - 148, 372, 0, 20); X.block(WORLD_W - 172, 360, WORLD_W - 124, 372); for (const y of [222, 676]) { add(kStrLights(170), cx, y, 0, 20); X.solid(cx - 83, y - 3, 3); X.solid(cx + 83, y - 3, 3); for (const d of [-60, 0, 60]) add(cpDot(), cx + d, y - 44, 0, 2, { glow: '#ffdf8a', gy: 0, gr: 17 }); } add(cpPebble('#fff6e0'), HERE12.x, HERE12.y, 0, 6);
}
/** 불빛만 있는 점 (줄 전구 자리) */
const cpDot = () => pk('cpdot', 2, 2, () => {});
/** 모닥불 불꽃 k 0~1.4, lean -1~1 (불꽃이 기우는 쪽) */
export function flame12(x, y, T, k, lean) {
  const s = 0.55 + k * 0.6, ln = lean || (G.world && G.world.fire && G.world.fire.lean) || 0, q = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
  ctx.globalAlpha = 0.16; pEll(ctx, x, y, 46 * s, 26 * s, '#ffb04a'); ctx.globalAlpha = 1; for (const [dx, h, w, c, sp] of /** @type {[number, number, number, string, number][]} */ ([[-9, 22, 8, '#e8502a', 7], [9, 24, 8, '#e8502a', 8.3], [0, 36, 11, '#ff7a2a', 6.1], [-5, 21, 6, '#ffb03a', 9], [5, 23, 6, '#ffb03a', 7.7], [0, 20, 5, '#fff0a0', 10]])) { const H = h * s * (0.86 + Math.sin(T * sp + dx) * 0.14), ox = ln * 15 * s + Math.sin(T * sp * 0.7 + dx) * 2; for (let i = 0; i < H; i++) { const p = i / H, W = w * s * Math.sin(Math.min(1, (1 - p) * 1.25) * 1.57) * (1 - p * 0.35); q(x + dx * s * (1 - p * 0.6) + ox * p * p - W, y - i, W * 2, 1, c); } }
  for (let i = 0; i < 7; i++) { const p = (T * 0.55 + i * 0.37) % 1, a = Math.sin(i * 7.3 + Math.floor(T * 0.55 + i * 0.37) * 3) * 12; ctx.globalAlpha = 1 - p; q(x + a + ln * 34 * p + Math.sin(T * 5 + i) * 3, y - 18 * s - p * 52, 2, 2, i % 2 ? '#ffd84a' : '#ff8a3c'); } ctx.globalAlpha = 1;
}
// ---------- FINAL 숲길 (새벽 2시) ----------
/** 발자국 자리 (이야기) */
export const SHOE12 = { x: 300, y: 440 };
export function groundWood12(X) {
  const { g, R, pathX } = X; turf(g, R, '#3e4c3e', ['#34402f', '#4a5a46', '#2c382c']); for (let i = 0; i < 900; i++) { const x = R() * WORLD_W, y = R() * WORLD_H, c = ['#7a4e34', '#8a5e36', '#64402e', '#9a7040'][Math.floor(R() * 4)]; kGb(g, x, y, 4, 2, c); kGb(g, x + 1, y - 1, 2, 1, c); }
  for (let y = 0; y < WORLD_H; y++) { const x = pathX(y), q = 74 + Math.sin(y / 31) * 7; kGb(g, x - q - 4, y, q * 2 + 8, 1, '#3a342c'); kGb(g, x - q, y, q * 2, 1, '#6e5e4c'); kGb(g, x - q + 10, y, q * 2 - 20, 1, '#7a6a56'); } for (let i = 0; i < 700; i++) { const y = R() * WORLD_H, x = pathX(y) + (R() - 0.5) * 148; if (i % 3) kGb(g, x, y, 3, 1, R() < 0.5 ? '#665644' : '#8a7a64'); else kGb(g, x, y, 4, 2, ['#9a6038', '#b07a3e', '#7c4c32'][i % 9 / 3]); }
  // 그날 밤 발자국: 신발, 양말, 신발, 양말 (한 걸음이 2미터)
  for (let i = 0; i < 9; i++) { const y = 250 + i * 46, x = pathX(y) + (i % 2 ? 12 : -12) + 8; if (i % 2) { kGd(g, x, y, 5, 7, '#4e4234'); kGd(g, x, y - 2, 4, 4, '#5a4c3c'); for (let k = 0; k < 4; k++) kGb(g, x - 3 + k * 2, y - 9, 1, 2, '#4e4234'); } else { kGd(g, x, y, 5, 8, '#453a2e'); kGb(g, x - 4, y - 3, 8, 1, '#7a6a56'); kGb(g, x - 4, y, 8, 1, '#7a6a56'); kGb(g, x - 3, y + 4, 6, 1, '#7a6a56'); } }
  kGd(g, 280, 300, 104, 60, '#64543f'); kGd(g, 280, 300, 101, 57, '#7e6e58'); for (let i = 0; i < 70; i++) { const a = R() * 6.28, q = R() * 92; kGb(g, 280 + Math.cos(a) * q, 300 + Math.sin(a) * q * 0.56, 4, 2, ['#9a6038', '#b07a3e', '#7c4c32'][i % 3]); }
}
export function decorWood12(X) {
  const { add, cx, pathX, W } = X; for (let y = 86, r = 0; y < WORLD_H + 30; y += 34, r++) for (const d of [-1, 1]) for (let k = 0; k < 4; k++) { const x = pathX(y) + d * (112 + k * 44 + (r % 2) * 20); if (x < -10 || x > WORLD_W + 10) continue; if (y < 200 && d < 0 && Math.abs(x - 148) < 74) continue; add(cpPineN((r + k) % 2), x, y, 0, 12); } for (let y = 60; y < WORLD_H; y += 24) for (const d of [-1, 1]) { const x = Math.round(pathX(y) + d * 96); if (d < 0 && y < 190) continue; if (d < 0) X.block(0, y - 24, x, y + 2); else X.block(x, y - 24, WORLD_W, y + 2); } X.block(0, 0, cx - 36, 40); X.block(cx + 36, 0, WORLD_W, 40); X.block(0, 40, 96, 190);
  kPut(X, cpWC(), 150, 168, { glow: '#fff0b0', gy: 48, gr: 46 }); add(cpPost(), Math.round(pathX(690)) + 62, 690, 4, 12); add(cpPost(), Math.round(pathX(400)) - 66, 400, 4, 12); add(cpLog(), Math.round(pathX(560)) - 52, 566, 0, 24); X.block(Math.round(pathX(560)) - 92, 552, Math.round(pathX(560)) - 14, 566); add(csLanternOff(), Math.round(pathX(620)) + 70, 622, 3, 8); add(csLanternOff(), Math.round(pathX(230)) + 76, 232, 3, 8);
  // 나뭇가지에 걸어 둔 야광찌 (처음엔 켜져 있다가 꺼짐 — ch12.js 가 W.chemi 의 on 을 바꿈)
  W.chemi = []; for (let i = 0; i < 12; i++) { const y = 700 - i * 50, d = i % 2 ? 1 : -1; W.chemi.push({ x: Math.round(pathX(y) + d * 82), y, on: 1 }); } W.darkA = 0.84; W.heroR = 84; W.lights = W.chemi.map(c => ({ x: c.x, y: c.y - 24, r: 30 })); W.live = W.chemi.map(c => ({ y: c.y + 2, f: T => chemi12At(c.x, c.y, T, c.on) }));
}
const csLanternOff = () => pk('cplanoff', 17, 44, ({ r, e }) => { r(7, 12, 3, 31, KK); r(8, 13, 1, 29, '#6a4e3a'); r(6, 0, 5, 2, KK); r(2, 2, 13, 13, KK); r(3, 3, 11, 11, '#4a4658'); r(5, 5, 4, 6, '#6a6678'); r(4, 40, 9, 3, KK); e(8, 43, 5, 1, 'rgba(0,0,20,0.3)'); });
/** 실에 매달린 야광찌 한 개 */
export function chemi12At(x, y, T, on) { const s = Math.round(Math.sin(T * 1.6 + y) * 1.5), q = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a), Math.round(b), w, h); }; for (let i = 0; i < 16; i++) q(x + s * i / 16, y - 44 + i, 1, 1, '#c8c0b0'); const X = x + s, Y = y - 28; if (on) { ctx.globalAlpha = 0.25; pEll(ctx, X, Y + 3, 8, 8, '#7cffb0'); ctx.globalAlpha = 1; } q(X - 2, Y, 5, 9, KK); q(X - 1, Y + 1, 3, 7, on ? '#7cffb0' : '#6a7a80'); if (on) q(X, Y + 2, 1, 5, '#eafff2'); q(X - 3, Y + 8, 7, 7, KK); q(X - 2, Y + 9, 5, 2, '#ffffff'); q(X - 2, Y + 11, 5, 3, '#e8414f'); }

// ---------- 움직이는 바닥 ----------
/** 물살(아래로 흐름) · 모닥불 둘레 빛 */
export function overCamp(W, T, cy) {
  const b = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  if (W.brook) { const k = (W.wind && W.wind.k) || 0.3, sp = 46 + k * 130; for (let i = 0; i < 76; i++) { const y = 124 + ((i * 47.3 + T * sp * (0.8 + (i % 5) * 0.1)) % 522); if (y < cy - 12 || y > cy + VH + 12) continue; const a = shore(y, -1) + 7, z = shore(y, 1) - 7, x = a + ((i * 61.7) % 100) / 100 * (z - a) + Math.sin(T * 2 + i) * 2, h = 4 + Math.round(k * 12) + (i % 3) * 2; if (STEP12.some(([p, q]) => Math.abs(x - p) < 18 && Math.abs(y - q) < 11)) continue; b(x, y, 1, h, i % 3 ? '#8ecbea' : '#e8f8ff'); } for (const [x, y] of STEP12) { const s = Math.sin(T * 5 + x) * 1.5; b(x - 15 + s, y - 11, 9, 1, '#eaf8ff'); b(x + 6 - s, y - 11, 9, 1, '#eaf8ff'); } for (let y = Math.max(124, Math.floor(cy / 7) * 7); y < Math.min(646, cy + VH); y += 7) for (const d of [-1, 1]) { const s = Math.sin(T * 2.2 + y / 19 + d); b(shore(y, d) - (d > 0 ? 3 + s : 0), y, 3 + Math.round(s), 3, s > 0 ? '#eaf8ff' : '#b8dcf0'); } }
}
