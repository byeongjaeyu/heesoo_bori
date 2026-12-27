// ===================== 친구 그림 — 둘이 앉은 돗자리 (12/27) =====================
// 우정 레벨이 오를 때마다 하나씩 늘어남: 1 도시락 · 2 파라솔 · 3 풍선 수레와 꽃 · 4 벚꽃 · 5 저녁 하늘과 불꽃놀이. 소품은 맵 그림 그대로(draw/park.js).
import { mkCanvas } from './sprite.js';
import { kBcart, kBigTree } from './park.js';

const FRK = '#2b1b24', FBASE = /** @type {Record<string, HTMLCanvasElement>} */ ({});
export const FSW = 176, FSH = 88;
/** 배경 한 장 (우정 레벨 0~5) */
export function friendBase(lv) {
  if (FBASE[lv]) return FBASE[lv]; const v = mkCanvas(FSW, FSH), g = v.getContext('2d'), eve = lv >= 5; g.imageSmoothingEnabled = false;
  const R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, put = (im, x, y) => g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height)); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // 하늘 (점을 섞어 띠가 안 보이게)
  const S = eve ? ['#1f1a44', '#2f2660', '#4d3a7c', '#7a4f92', '#b0689c', '#e88a94'] : ['#7cc4f0', '#98d2f4', '#b6e0f6', '#d2ecf6', '#eef6ee'], hz = 34;
  for (let y = 0; y < hz; y++) for (let x = 0; x < FSW; x++) { const q = y / hz * (S.length - 1), i = Math.floor(q), f = q - i, d = ((x & 1) * 2 + (y & 1) * 3 - ((x & 1) * (y & 1)) * 4) / 4 + 0.12; R(x, y, 1, 1, S[Math.min(S.length - 1, i + (f > d ? 1 : 0))]); }
  if (eve) for (let i = 0; i < 18; i++) R(rnd() * FSW, rnd() * 20, 1, 1, i % 3 ? '#e8d8ff' : '#ffffff');
  else for (const [x, y, w] of [[34, 9, 20], [118, 6, 26], [84, 17, 14]]) { R(x, y, w, 4, '#ffffff'); R(x + 4, y - 3, w - 10, 3, '#ffffff'); R(x - 3, y + 2, w + 6, 2, '#ffffff'); R(x - 3, y + 4, w + 6, 1, '#d8ecf6'); }
  // 먼 산 · 건너편 나무 · 호수
  for (let x = 0; x < FSW; x++) { const h = 7 + Math.sin(x * 0.034 + 1) * 5 + Math.sin(x * 0.09) * 1.6; R(x, hz - h, 1, h, eve ? '#5a4478' : '#9cc6b4'); } for (let x = 0; x < FSW; x++) { const h = 3 + Math.abs(Math.sin(x * 0.21)) * 3 + Math.sin(x * 0.05) * 1.4; R(x, hz - h, 1, h, eve ? '#40386a' : '#6fa884'); }
  for (let y = hz; y < 47; y++) R(0, y, FSW, 1, eve ? (y < 38 ? '#8a5a94' : '#5a4684') : y < 38 ? '#a8dcf0' : '#7cc2e4'); for (let i = 0; i < 46; i++) R(rnd() * FSW, hz + 1 + rnd() * 11, 3 + rnd() * 5, 1, eve ? (i % 3 ? '#a8709c' : '#f0b0a0') : i % 3 ? '#c4eaf6' : '#ffffff');
  // 풀밭
  R(0, 46, FSW, 1, eve ? '#c8a878' : '#f0dca8'); for (let y = 47; y < FSH; y++) R(0, y, FSW, 1, eve ? (y < 49 ? '#6a7a58' : '#566a4e') : y < 49 ? '#a4d47a' : '#8cc468'); const gr = eve ? ['#61775a', '#4c5f46', '#6e8462'] : ['#9ad076', '#7cb45a', '#aadc84']; for (let i = 0; i < 190; i++) R(rnd() * FSW, 49 + rnd() * (FSH - 50), 2, 1, gr[i % 3]);
  if (lv >= 3) for (let i = 0; i < 30; i++) { const x = i % 2 ? rnd() * 36 : 136 + rnd() * 40, y = 58 + rnd() * 28; R(x, y, 2, 2, ['#ffd84a', '#ff9fcf', '#ffffff'][i % 3]); R(x, y + 2, 1, 2, eve ? '#46583e' : '#5a9a44'); }
  // 나무 (우정 4부터 벚꽃)
  const T = lv >= 4 ? eve ? ['#d884b0', '#f0a4c8', '#ffc4dc'] : ['#f49cc4', '#ffbcd8', '#ffdcec'] : ['#4f9a4a', '#66b45a', '#86cc6c']; put(kBigTree(T[0], T[1], T[2]), 15, 68); put(kBigTree(T[0], T[1], T[2]), 163, 66);
  if (lv >= 4) for (let i = 0; i < 44; i++) R(i % 2 ? rnd() * 44 : 130 + rnd() * 46, 62 + rnd() * 24, 2, 1, i % 3 ? '#ffbcd8' : '#ffe4f0');
  if (lv >= 3) put(kBcart(), 146, 74);
  // 파라솔 (돗자리 뒤)
  if (lv >= 2) { R(86, 26, 4, 38, FRK); R(87, 27, 2, 36, '#e8d0a8'); for (let y = 0; y < 13; y++) { const w = Math.round(8 + y * 4.1); R(88 - w / 2 - 1, 15 + y, w + 2, 1, FRK); for (let x = 0; x < w; x++) R(88 - w / 2 + x, 15 + y, 1, 1, Math.floor(x / (w / 7)) % 2 ? '#ffffff' : eve ? '#e8609c' : '#ff7ab8'); } for (let i = 0; i < 7; i++) { R(59 + i * 8.3, 28, 9, 3, FRK); R(60 + i * 8.3, 28, 7, 2, i % 2 ? '#ffffff' : eve ? '#e8609c' : '#ff7ab8'); } R(87, 12, 2, 4, FRK); }
  // 돗자리 (멀리가 좁게)
  for (let y = 0; y < 21; y++) { const w = Math.round(92 + y * 1.1); R(88 - w / 2 - 1, 63 + y, w + 2, 1, FRK); if (y && y < 20) { const s = w / 10; for (let i = 0; i < 10; i++) R(88 - w / 2 + i * s, 63 + y, Math.ceil(s), 1, (i + Math.floor(y / 4.8)) % 2 ? '#ffffff' : eve ? '#d8648c' : '#ff9fc0'); } } R(88 - 47, 84, 95, 1, 'rgba(30,20,40,.25)');
  // 도시락 바구니 + 츄러스
  if (lv >= 1) { R(80, 58, 17, 11, FRK); R(81, 60, 15, 8, '#c8904a'); for (let i = 0; i < 5; i++) R(82 + i * 3, 60, 1, 8, '#a8703a'); R(81, 60, 15, 1, '#e8b46a'); R(82, 56, 5, 5, FRK); R(83, 57, 3, 3, '#fff2dc'); R(83, 58, 3, 1, '#7ccf5a'); R(88, 55, 6, 6, FRK); R(89, 56, 4, 4, '#ff8a6a'); R(99, 65, 10, 4, FRK); R(100, 66, 8, 2, '#e0a050'); R(101, 66, 1, 2, '#ffffff'); R(104, 66, 1, 2, '#ffffff'); }
  return FBASE[lv] = v;
}
/** 움직이는 것: 벚꽃잎(4부터) · 불꽃놀이(5) — T 초 */
export function friendAir(g, lv, T) {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  if (lv >= 5) for (let i = 0; i < 3; i++) {
    const p = T * 0.42 + i / 3, n = Math.floor(p), t = p - n, x = 26 + ((n * 53 + i * 47) % 124), y = 9 + ((n * 7 + i * 5) % 9), col = ['#ffd84a', '#ff8ac0', '#8ae0ff', '#b8ff9a'][(n + i) % 4];
    if (t < 0.3) R(x, 34 - (34 - y) * (t / 0.3), 1, 3, '#ffe9c0'); else { const q = (t - 0.3) / 0.7, r = 11 * (1 - (1 - q) ** 3); g.globalAlpha = Math.max(0, 1 - q * q); for (let a = 0; a < 12; a++) { const c = Math.cos(a * 0.5236), s = Math.sin(a * 0.5236); R(x + c * r, y + s * r * 0.8 + q * q * 4, 2, 2, a % 2 ? '#ffffff' : col); R(x + c * r * 0.55, y + s * r * 0.45 + q * q * 3, 1, 1, col); } g.globalAlpha = 1; }
  }
  if (lv >= 4) for (let i = 0; i < 12; i++) { const t = (T * 0.09 + i * 0.137) % 1; R((i * 31 + Math.sin(T * 0.9 + i * 2) * 9 + t * 22) % FSW, 20 + t * 66, 2, 1, i % 3 ? '#ffc4dc' : '#ffffff'); }
}
/** 도트 하트 (가운데 x, y) · z 크기 */
export function friendHeart(g, x, y, z = 1, col = '#ff5a92') {
  const H = ['.KK.KK.', 'KQQKQQK', 'KWQQQQK', 'KQQQQQK', '.KQQQK.', '..KQK..', '...K...']; x = Math.round(x - 3.5 * z); y = Math.round(y - 3.5 * z);
  H.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') { g.fillStyle = c === 'K' ? FRK : c === 'W' ? '#ffffff' : col; g.fillRect(x + i * z, y + j * z, z, z); } }));
}
