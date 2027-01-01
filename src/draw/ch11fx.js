// ===================== 11장 그림: 제주 이야기 장면 · 배우 소품 · 필드 효과 (12/31) =====================
// 이야기 배우 상태(A): A.hee.hat 감귤 모자 · A.hee.mess 산발 · A.hoard11 보물 창고 {k: 그림 개수, pick} · A.hats11 {n, fly} 바닥의 모자들 · A.lan11 {x} 랜턴 · A.map11 접힌 지도 · A.cal11 달력
//   A.haru11 [{x, k, up}] 돌하르방 · A.tree11 {x} 리본 묶인 나무 · A.foot11 {x} 조약돌 발자국 · A.wall11 셋이 앉은 돌담 · A.gyul11 귤 까기 · A.paw11 [{x, y}] 목격자 발자국 · A.sew11 턱끈 꿰매기 · A.tor11 {x, hat} 작은 회오리 · A.dusk 노을
import { ctx, CH, CW, VH, VW } from '../sys/dom.js';
import { G } from '../core/state.js';
import { CUTK, cloud, drawHusRod, fr, heeSet, boriSpr, husSpr, mixHex, pc, pxLine, shadow, txt } from './render.js';
import { drawSpr, mkCanvas, pEll } from './sprite.js';
import { drawFolk } from './folk.js';
import { big10 } from './ch10fx.js';
import { HOLD, PHOTO1 } from './cutprop.js';
import { scat, skyGrad } from './scenery.js';
import { jHaru, jPalm, jTree, jBoxes, jWallH } from './jeju.js';
import { csSuv } from './coast.js';
import { tCar } from './town.js';
import { tt } from '../sys/i18n.js';

const L11 = '#2b1b24', BA = ['#5e5a68', '#6a6674', '#565262', '#726e7e'];
/** 반 칸으로 그리기 (희수·보리와 같은 고운 칸) */
const hf = (x, y, f, r, k = 0.5) => { ctx.save(); ctx.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); if (r) ctx.rotate(r); ctx.scale(k, k); f(); ctx.restore(); };
const el = (x, y, a, b, c) => pEll(ctx, Math.round(x), Math.round(y), Math.round(a), Math.round(b), c);

// ---------- 감귤 모자 · 산발 ----------
/** 감귤 모자 한 개 (반 칸 단위 그림). strap = 턱끈 · R·E = 칸·타원 그리는 함수 (메뉴 그림은 다른 캔버스에) */
export const hatPix = (strap, R = fr, E = el) => { if (strap) for (const d of [-1, 1]) for (let i = 0; i < 12; i++) R(d * (10 - i * 0.55) - (d < 0 ? 0 : 1), 3 + i, 1, 1, '#ffffff'); E(0, 0, 14, 3, L11); E(0, 0, 13, 2, '#ffc861'); E(0, -5, 10, 8, L11); E(0, -5, 9, 7, '#ffa62e'); R(-13, 0, 27, 3, L11); R(-12, 0, 25, 2, '#ffc861'); R(-6, -8, 3, 1, '#ffd79a'); R(-7, -7, 1, 3, '#ffd79a'); for (const [x, y] of [[2, -9], [5, -5], [-2, -4], [1, -3]]) R(x, y, 1, 1, '#e88a1a'); R(1, -15, 2, 3, '#7a5a2a'); R(2, -16, 7, 4, L11); R(3, -15, 5, 2, '#4f9a3f'); };
/** 희수 머리에 (x 가운데, y 발) */
export const hat11At = (x, y, r) => hf(x, y - 17, () => hatPix(1), r || 0);
/** 바람에 다 헝클어진 머리 */
export const mess11 = (x, y, T) => hf(x, y - 17, () => { const c = '#4a2a1c'; for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.34, q = 9 + (i % 3) * 3 + Math.sin(T * 7 + i) * 1.6; for (let k = 5; k < q; k++) fr(Math.cos(a) * k * 1.25 + (k > 8 ? 2 : 0), Math.sin(a) * k * 0.95 + 2, 2, 2, k > q - 2 ? '#7a4a2e' : c); } for (let i = 0; i < 5; i++) { const y1 = 3 + i * 2, q = 7 + Math.sin(T * 9 + i) * 2; fr(-10, y1, q, 1, c); } });

// ---------- 보물 창고 물건 ----------
export const FIVE = {
  hat: (R = fr, E = el) => hatPix(0, R, E),
  lan: (R = fr, E = el) => { R(-3, -13, 6, 2, L11); R(-5, -11, 1, 4, L11); R(4, -11, 1, 4, L11); R(-6, -8, 12, 14, L11); R(-5, -7, 10, 12, '#ffcf6a'); R(-3, -5, 6, 7, '#fff0b0'); R(-5, 3, 10, 2, '#8a6a4a'); R(-5, -7, 10, 2, '#8a6a4a'); R(6, -14, 4, 1, L11); R(9, -14, 1, 4, L11); },
  lift: (R = fr, E = el) => { R(-8, -9, 17, 15, L11); R(-7, -8, 15, 13, '#eaf6ff'); R(-7, -8, 15, 4, '#4a86d0'); for (let i = 0; i < 7; i++) { R(-3 + i, 2 - i, 1, 1, '#4a86d0'); R(-6 + i, 4 - Math.abs(3 - i), 1, 1 + Math.abs(3 - i) * 0, '#8ab4d8'); } for (let i = 0; i < 4; i++) { R(-5 + i * 4, -3, 2, 1, '#c8606e'); R(-5 + i * 4, 0, 2, 1, '#c8606e'); } },
  mom: (R = fr, E = el) => { R(-9, -9, 19, 5, L11); R(-8, -8, 17, 3, '#ff9fc4'); for (const d of [-1, 1]) { R(d < 0 ? -10 : 1, -5, 10, 12, L11); R(d < 0 ? -9 : 2, -5, 8, 11, '#d8508a'); } for (const [x, y] of [[-6, -1], [-3, 3], [4, 0], [7, 4], [-7, 5], [5, -4]]) { R(x, y, 2, 2, '#ffe08a'); } },
  star: (R = fr, E = el) => { E(0, -2, 8, 8, L11); E(0, -2, 7, 7, '#2f3a6a'); for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.257; for (let k = 0; k <= 5; k++) R(Math.cos(a) * k - 1, -3 + Math.sin(a) * k, 2, 2, '#ffd84a'); } E(0, -2, 2, 2, '#fff0a0'); }
};
export const FIVE11 = ['hat', 'lan', 'lift', 'mom', 'star'];
/** 기념품 그림 하나를 캔버스로 (메뉴 진열장) — 아직 못 찾은 건 모양만 */
export function giftCanvas(k, on) {
  const c = mkCanvas(34, 34), g = c.getContext('2d'); g.translate(17, 21); FIVE[k]((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, (x, y, a, b, col) => pEll(g, Math.round(x), Math.round(y), Math.round(a), Math.round(b), col));
  if (!on) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#cdbcc2'; g.fillRect(-40, -40, 120, 120); } return c;
}
Object.assign(HOLD, { hat11: () => hatPix(1) });

// ---------- 장면 배경 ----------
const jSky = (SW, gy, dusk) => skyGrad(SW, 0, gy, dusk ? ['#6a4a8a', '#c0608a', '#f29a6a', '#ffd08a'] : ['#6fbcf0', '#a8dcfa', '#dff4ff']);
const jClouds = (SW, T, y, c, v = 5) => { for (let i = 0; i < 4; i++) cloud(((i * 79 + T * v) % (SW + 60)) - 30, y + (i % 2) * 17, c); };
const oreum = (x, y, w, h, c) => { for (let i = 0; i < h; i++) { const q = w / 2 * Math.sqrt(1 - ((h - 1 - i) / h) ** 2); fr(x - q, y - h + i, q * 2, 1, i < 2 ? mixHex(c, '#ffffff', 0.25) : c); } };
const sea = (SW, y, h, dusk, T) => { fr(0, y, SW, h, dusk ? '#b86a8a' : '#4a9ad4'); for (let i = 0; i < 16; i++) { const x = (scat(i) * SW + T * 3 * (i % 2 ? 1 : -1) + SW * 4) % SW; fr(x, y + 1 + scat(i, 1) * (h - 2), 6, 1, dusk ? '#ffc8a0' : '#cfeeff'); } };
/** 야자 (흔들림) */
const palmC = (x, gy, T, k = 1, w = 0.1) => { const i = jPalm(), s = 0.62 * k; ctx.save(); ctx.translate(x, gy + 1); ctx.transform(1, 0, Math.sin(T * 2.4 + x) * w * 0.4 - w, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(i, -i.width * s / 2, -i.height * s, i.width * s, i.height * s); ctx.restore(); };
const putC = (img, x, y, k = 0.6) => ctx.drawImage(img, Math.round(x - img.width * k / 2), Math.round(y - img.height * k), Math.round(img.width * k), Math.round(img.height * k));
/** 돌담 띠 (화면 끝에서 끝까지) */
const wallC = (x0, x1, y, h, dusk) => { let n = 0; fr(x0, y - h + 2, x1 - x0, h, '#3a3644'); for (let yy = y, r = 0; yy > y - h; yy -= 6, r++) for (let x = x0 + (r % 2) * -5; x < x1; x += 10) { const c = mixHex(BA[(n * 5 + r) % 4], '#e0806a', dusk ? 0.2 : 0); n++; el(x + 5, yy - 3, 5, 3, L11); el(x + 5, yy - 3, 4, 2, c); fr(x + 2, yy - 5, 5, 1, mixHex(c, '#ffffff', 0.25)); } };
const reedC = (x, y, h, T, w, dusk) => { const s = Math.sin(T * 3 + x * 0.2) * 2 + w; for (let i = 0; i < h; i++) { const k = i / h; fr(x + s * k * k, y - i, 1, 1, dusk ? '#a8704a' : '#a89a5a'); } fr(x + s - 1, y - h - 3, 3, 5, dusk ? '#ffdcb0' : '#f6f0dc'); fr(x + s, y - h - 5, 2, 3, '#ffffff'); };
const turbC = (x, y, T, k, dusk) => { const c = dusk ? '#e8c0b0' : '#f4f8fc'; for (let i = 0; i < 46 * k; i++) { const w = 1.4 + i * 0.03; fr(x - w / 2, y - 46 * k + i, w, 1, c); } for (let i = 0; i < 3; i++) { const a = T * 1.6 + i * 2.0944 + x; pxLine(x, y - 46 * k, x + Math.cos(a) * 16 * k, y - 46 * k + Math.sin(a) * 16 * k, c, k > 0.8 ? 2 : 1); } };
export function drawJeju11(SW, SH, mid, gy, T, mode, A) {
  const K = CUTK, dusk = A.dusk;
  if (mode === 'jgate11') { // 제주공항 앞: 자동문이 열리면 바람
    jSky(SW, gy, 0); jClouds(SW, T, 16, '#ffffff', 16); oreum(mid + 74 * K, gy - 6, 90, 34, '#7ab07a'); oreum(mid + 14 * K, gy - 6, 60, 18, '#94c48a'); fr(0, gy - 7, SW, 8, '#8ac06a');
    const x = Math.round(mid - 66 * K), w = 78; fr(x - w / 2 - 40, gy - 78, w + 42, 79, L11); fr(x - w / 2 - 40, gy - 77, w + 41, 77, '#eef4fa'); fr(x - w / 2 - 40, gy - 77, w + 41, 10, '#ffa62e'); fr(x - w / 2 - 40, gy - 77, w + 41, 2, '#ffd08a'); fr(x - w / 2 - 40, gy - 67, w + 41, 1, L11); txt(tt('draw/ch11fx.1'), x + 4, gy - 69, 8, '#ffffff', '#a85a10');
    const o = A.door11 ? Math.min(1, (T - A.door11) * 3) * 13 : 0; fr(x - 18, gy - 52, 44, 52, L11); fr(x - 17, gy - 51, 42, 51, '#5a7a94'); fr(x - 17 - 0, gy - 51, Math.max(1, 20 - o), 51, '#bfe4f8'); fr(x + 5 + o, gy - 51, Math.max(1, 20 - o), 51, '#bfe4f8'); fr(x + 3 - o, gy - 51, 1, 51, L11); fr(x + 4 + o, gy - 51, 1, 51, L11); fr(x - 14, gy - 48, 3, 30, '#eaf8ff'); fr(x + 8 + o, gy - 48, 3, 30, '#eaf8ff'); for (const q of [x - 52, x - 34]) { fr(q, gy - 50, 13, 24, L11); fr(q + 1, gy - 49, 11, 22, '#a8dcf8'); fr(q + 2, gy - 48, 3, 14, '#eaf8ff'); }
    fr(0, gy, SW, SH - gy, '#d8ccc0'); for (let y = gy, r = 0; y < SH; y += 9, r++) for (let q = (r % 2) * -8; q < SW; q += 16) fr(q, y, 15, 8, scat(q, y) < 0.5 ? '#e4dacf' : '#dcd1c5'); fr(0, gy, SW, 2, '#b8a898'); palmC(mid + 34 * K, gy + 1, T, 1, 0.34); palmC(mid + 84 * K, gy + 1, T, 1.1, 0.34); putC(jHaru(0), mid + 58 * K, gy + 5, 0.62); for (let i = 0; i < 9; i++) { const q = (T * 120 + scat(i) * 300) % (SW + 60) - 30; fr(q, gy - 90 + scat(i, 1) * 86, 16, 1, 'rgba(255,255,255,0.75)'); }
  } else if (mode === 'jrent11') { // 렌터카 주차장
    jSky(SW, gy, 0); jClouds(SW, T, 18, '#ffffff', 7); sea(SW, gy - 20, 14, 0, T); fr(0, gy - 7, SW, 8, '#6aa84a'); for (let q = -4; q < SW + 8; q += 9) pc(q, gy - 6, 5, '#7cbc5a'); const x = Math.round(mid - 74 * K); fr(x - 32, gy - 58, 66, 59, L11); fr(x - 31, gy - 57, 64, 58, '#f8f4ec'); fr(x - 35, gy - 64, 72, 10, L11); fr(x - 34, gy - 63, 70, 8, '#ffa62e'); fr(x - 34, gy - 63, 70, 2, '#ffd08a'); txt(tt('draw/ch11fx.2'), x + 1, gy - 57, 7, '#ffffff', '#a85a10'); fr(x - 24, gy - 40, 22, 22, L11); fr(x - 23, gy - 39, 20, 20, '#a8dcf8'); fr(x - 22, gy - 38, 4, 14, '#eaf8ff'); fr(x + 6, gy - 42, 20, 42, L11); fr(x + 7, gy - 41, 18, 41, '#a8dcf8'); fr(x + 16, gy - 41, 1, 41, L11); fr(x + 9, gy - 38, 3, 28, '#eaf8ff');
    fr(0, gy, SW, SH - gy, '#7a7f90'); for (let i = 0; i < 60; i++) fr(scat(i) * SW, gy + 3 + scat(i, 1) * (SH - gy), 3, 1, i % 2 ? '#848a9c' : '#70758a'); for (let i = -2; i < 5; i++) { const q = mid + (i * 44 + 14) * K; for (let k = 0; k < 16; k++) fr(q - k * 0.5, gy + 1 + k, 2, 1, '#eef0f6'); } palmC(mid + 104 * K, gy, T, 0.9, 0.12); palmC(mid - 26 * K, gy, T, 0.8, 0.12);
    if (!A.nocar) { putC(tCar('#ffffff'), mid + 62 * K, gy + 2, 0.78); putC(csSuv('#8fd0f0'), mid + 112 * K, gy + 2, 0.74); const bl = Math.floor(T * 3) % 2 && A.blink11; if (bl) for (const q of [mid + 40 * K, mid + 86 * K]) el(q, gy - 11, 4, 3, '#ffb43c'); }
  } else if (mode === 'jride11') { // 차 안에서 잠든 희수: 바깥 풍경이 흐르고 해가 천천히 내려감
    const p = Math.min(1, (T - (A.ride11 || T)) / 14); skyGrad(SW, 0, gy - 10, ['#6fbcf0', '#a8dcfa', '#dff4ff']); if (p > 0.05) { ctx.globalAlpha = p; skyGrad(SW, 0, gy - 10, ['#8a7ac0', '#f0a88a', '#ffdca0']); ctx.globalAlpha = 1; } pc(mid + 70 * K - p * 40, 22 + p * 34, 9, '#fff0b0'); const mv = (k, w) => -((T * k) % w); for (let i = -1; i < 5; i++) oreum(mv(4, 96) + i * 96 + 40, gy - 12, 100, 26 + (i & 1) * 8, mixHex('#8ab890', '#c88a7a', p * 0.4)); sea(SW, gy - 16, 8, 0, T); for (let i = -1; i < 6; i++) palmC(mv(26, 74) + i * 74 + 20, gy - 2, T, 0.72, 0.12);
    ctx.save(); ctx.translate(mv(44, 20), 0); wallC(-20, SW + 40, gy + 2, 15); ctx.restore(); fr(0, gy + 2, SW, SH - gy, '#8a8696'); fr(0, gy + 2, SW, 2, '#5a5664'); for (let i = -1; i < 9; i++) fr(mv(90, 40) + i * 40, gy + 34, 22, 3, '#ffe08a'); // 방지턱이 하나도 없는 길
    const x = Math.round(mid), y = gy + 27; el(x, y + 2, 58, 5, 'rgba(43,27,36,0.35)'); hf(x, y, () => { const c = '#ffffff', r = (a, b, w, h, k) => fr(a, b, w, h, k); r(-112, -56, 226, 48, L11); r(-109, -53, 220, 42, c); r(-109, -28, 220, 5, '#ffa62e'); for (let i = 0; i < 44; i++) { const a = -66 + i * -0.4, b = 62 + i * 0.6; r(a - 3, -98 + i, b - a + 6, 1, L11); r(a, -98 + i, b - a, 1, c); } r(-66, -101, 128, 4, L11); r(-68, -92, 60, 38, L11); r(-66, -90, 56, 36, '#cfeaff'); r(2, -92, 70, 38, L11); r(4, -90, 66, 36, '#cfeaff'); });
    // 창문 안: 뒤쪽은 보리, 앞은 운전하는 오빠와 의자를 눕히고 자는 희수
    ctx.save(); ctx.beginPath(); ctx.rect(x - 33, y - 45, 28, 18); ctx.rect(x + 2, y - 45, 33, 18); ctx.clip(); drawSpr(boriSpr(Math.floor(T) % 5 ? 'sit' : 'sitT'), x - 20, y - 26, {}); drawSpr(husSpr(), x + 26, y - 22, {}); ctx.save(); ctx.translate(x + 10, y - 27); ctx.rotate(-0.5); drawSpr(heeSet(null).down[0], 0, 6, {}); fr(-4, -5, 3, 1, L11); fr(2, -5, 3, 1, L11); ctx.restore(); fr(x + 2, y - 31, 18, 6, '#ff9fcf'); fr(x + 2, y - 31, 18, 1, '#ffd1e6'); ctx.restore();
    hf(x, y, () => { for (const d of [-70, 72]) { pc(d, -4, 17, L11); pc(d, -4, 14, '#4a4654'); pc(d, -4, 7, '#c8ced8'); for (let i = 0; i < 4; i++) { const a = T * 9 + i * 1.57; fr(d + Math.cos(a) * 5 - 1, -4 + Math.sin(a) * 5 - 1, 2, 2, L11); } } fr(104, -40, 9, 9, '#fff0a0'); fr(-112, -40, 5, 9, '#ff6b6b'); fr(-6, -54, 3, 40, '#d8dce6'); }); for (let i = 0; i < 3; i++) { const q = (T * 0.45 + i / 3) % 1; ctx.globalAlpha = Math.sin(q * 3.14); txt('z', x + 6 + q * 12, y - 46 - q * 22, 6 + q * 4, '#ffffff', L11); ctx.globalAlpha = 1; }
  } else if (mode === 'jfarm11') { // 귤밭
    jSky(SW, gy, 0); jClouds(SW, T, 16, '#ffffff'); oreum(mid - 60 * K, gy - 10, 110, 36, '#94c48a'); oreum(mid + 60 * K, gy - 10, 150, 26, '#a8d49a'); wallC(0, SW, gy - 4, 13); fr(0, gy - 3, SW, SH - gy + 4, '#86c060'); for (let i = 0; i < 90; i++) { const x = scat(i) * SW, y = gy + scat(i, 1) * (SH - gy); fr(x, y - 2, 1, 3, '#6aa24a'); fr(x + 2, y - 1, 1, 2, '#9cd074'); } for (let y = gy + 5; y < SH; y++) { const q = 26 + (y - gy) * 0.9; fr(mid - q, y, q * 2, 1, y % 3 ? '#d8b888' : '#ccac7c'); }
    for (const [k, z] of [[-104, 0.86], [-70, 0.78], [100, 0.86], [66, 0.78], [128, 0.8]]) if (!(A.tree11 && k > 40 && k < 110)) putC(jTree(0), mid + k * K, gy + 2, z); if (A.tree11) { const x = mid + A.tree11.x * K; el(x, gy + 2, 32, 8, '#fff0a0'); el(x, gy + 2, 26, 6, '#b8e07a'); putC(jTree(1), x, gy + 3, 1.05); for (let i = 0; i < 5; i++) { ctx.globalAlpha = 0.16; for (let q = 0; q < 60; q += 2) fr(x - 26 + i * 11 + q * 0.3, gy - 62 + q, 4, 2, '#fff6c0'); ctx.globalAlpha = 1; } } if (!A.tree11) { putC(jBoxes(2), mid - 92 * K, gy + 7, 0.6); putC(jBoxes(1), mid - 76 * K, gy + 10, 0.6); }
  } else if (mode === 'jwall11') { // 돌담길
    jSky(SW, gy, dusk); jClouds(SW, T, 16, dusk ? '#ffd0c0' : '#ffffff', 3); sea(SW, gy - 34, 14, dusk, T); if (dusk) { pc(mid + 46 * K, gy - 34, 12, '#fff0b0'); fr(mid + 30 * K, gy - 33, 40, 14, '#b86a8a'); for (let i = 0; i < 6; i++) fr(mid + 46 * K - 12 + (i % 2) * 4, gy - 32 + i * 2, 20 - i * 2, 1, '#ffe08a'); } fr(0, gy - 21, SW, 22, dusk ? '#c8a04a' : '#a8c84a'); for (let i = 0; i < 150; i++) { const x = scat(i) * SW, y = gy - 20 + scat(i, 1) * 14; fr(x, y, 2, 2, i % 4 ? (dusk ? '#ffcf5a' : '#ffe14a') : '#fff6b0'); }
    if (A.wall11) { fr(0, gy - 4, SW, SH - gy + 6, dusk ? '#c0a078' : '#d4c4a4'); for (let i = 0; i < 40; i++) fr(scat(i, 3) * SW, gy + 4 + scat(i, 4) * (SH - gy), 4, 1, dusk ? '#a88a64' : '#bcac8c'); wallC(-4, SW + 4, gy + 12, 20, dusk); } else { wallC(-4, SW + 4, gy - 1, 24, dusk); fr(0, gy, SW, SH - gy, dusk ? '#c0a078' : '#d4c4a4'); for (let i = 0; i < 50; i++) { const x = scat(i, 3) * SW, y = gy + 4 + scat(i, 4) * (SH - gy); fr(x, y, 4, 1, dusk ? '#a88a64' : '#bcac8c'); if (i % 6 === 0) { el(x, y, 3, 2, L11); el(x, y, 2, 1, BA[i % 4]); } } }
    if (A.foot11) { const x = mid + A.foot11.x * K, y = gy + 13, st = (a, b, q) => { el(a, b, q + 1, Math.max(1, q * 0.6 + 1), L11); el(a, b, q, Math.max(1, q * 0.6), '#f4ecdc'); }; el(x, y, 34, 9, '#e4d8bc'); for (const [dx, k] of [[-22, 1.25], [-13, 1.25], [2, 1], [9, 1]]) { st(x + dx, y + 2, 2 * k); st(x + dx, y - 2, 1.6 * k); for (let i = -1; i <= 1; i++) fr(x + dx + i * 2 * k, y - 5, 1, 1, '#f4ecdc'); } for (const [a, b] of [[20, -2], [26, -2], [20, 3], [26, 3]]) st(x + a, y + b, 1); }
  } else { // 바람 언덕 'jhill11'
    jSky(SW, gy, dusk); jClouds(SW, T, 14, dusk ? '#ffd0c0' : '#ffffff', A.calm ? 3 : 22); sea(SW, gy - 26, 20, dusk, T); if (dusk) { pc(mid - 54 * K, gy - 27, 13, '#fff0b0'); fr(mid - 72 * K, gy - 26, 40, 20, '#b86a8a'); for (let i = 0; i < 8; i++) fr(mid - 54 * K - 13 + (i % 2) * 5, gy - 25 + i * 2, 24 - i * 2, 1, '#ffe08a'); } turbC(mid + 88 * K, gy - 4, T * (A.calm ? 0.5 : 2.2), 1, dusk); turbC(mid + 60 * K, gy - 6, T * (A.calm ? 0.5 : 2.2), 0.7, dusk); turbC(mid - 96 * K, gy - 6, T * (A.calm ? 0.5 : 2.2), 0.8, dusk);
    for (let x = 0; x < SW; x++) { const y = gy - 5 + Math.sin(x / 26) * 4; fr(x, y, 1, SH - y, dusk ? '#b89a5a' : '#a8c26a'); fr(x, y, 1, 2, dusk ? '#e0c078' : '#c4dc88'); } const w = A.calm ? 1 : 7; for (let i = 0; i < 46; i++) { const x = scat(i) * SW, y = gy - 1 + scat(i, 1) * 7; reedC(x, y, 9 + scat(i, 2) * 8, T, w, dusk); }
    for (let i = 0; i < 60; i++) { const x = scat(i, 5) * SW, y = gy + 9 + scat(i, 6) * (SH - gy); fr(x, y - 2, 1, 3, dusk ? '#987a44' : '#8aa452'); } if (!A.calm) for (let i = 0; i < 10; i++) { const q = (T * 150 + scat(i) * 300) % (SW + 60) - 30; fr(q, gy - 100 + scat(i, 1) * 110, 18, 1, 'rgba(255,255,255,0.7)'); }
  }
}

// ---------- 배우·소품 ----------
/** 고른 것(모자·사진)을 그림이 보는 값 — chapters/ch11.js 가 맞춤 */
export const PICK11 = /** @type {Record<string, number>} */ ({ hat: 0, photo: 0 });
export function drawJejuActors(A, mid, gy, T) {
  const K = CUTK;
  if (A.tor11) { const x = mid + A.tor11.x * K, y = gy + 6; shadow(x, y, 14); for (let i = 0; i < 6; i++) { const q = 4 + i * 2, d = Math.sin(T * 9 + i) * 2; el(x + d, y - 3 - i * 4, q + 1, 3, '#5a9ab8'); el(x + d, y - 3 - i * 4, q, 2, '#cfeefa'); } fr(x - 5, y - 24, 2, 3, L11); fr(x + 4, y - 24, 2, 3, L11); if (A.tor11.sad) fr(x - 2, y - 18, 5, 1, L11); else { fr(x - 3, y - 19, 2, 1, L11); fr(x - 1, y - 18, 3, 1, L11); fr(x + 2, y - 19, 2, 1, L11); } if (A.tor11.hat) hf(x, y - 28, () => hatPix(1), Math.sin(T * 3) * 0.05); }
  if (A.hats11) for (let i = 0; i < A.hats11.n; i++) { const x = mid + (-62 + (i * 37) % 130) * K, fl = A.hats11.fly, y = gy + 12 + (i % 3) * 7; if (fl) { const q = Math.min(1, (T - fl) * 1.2), a = T * 3 + i * 0.7; hf(x + (mid + Math.cos(a) * 46 * K - x) * q, y + (gy - 60 + Math.sin(a) * 18 - y) * q, () => hatPix(0), a); } else { el(x, y + 1, 7, 2, 'rgba(43,27,36,0.2)'); hf(x, y, () => hatPix(0), ((i % 3) - 1) * 0.3); } }
  if (A.big11) { const x = mid, y = gy - 66; fr(x - 39, y - 25, 78, 54, L11); fr(x - 38, y - 24, 76, 52, '#9ccbe8'); hf(x, y, () => hatPix(1), Math.sin(T * 1.6) * 0.06, 1.5); fr(x - 20, y + 8, 1, 1, '#ffffff'); }
  if (A.navi11) { const x = mid + 60 * K, y = gy - 58; fr(x - 27, y - 19, 54, 36, L11); fr(x - 25, y - 17, 50, 32, '#26324e'); fr(x - 23, y - 15, 46, 28, '#4a86d0'); fr(x - 23, y - 15, 46, 3, '#8ab4e8'); pxLine(x - 18, y + 9, x - 4, y + 2, '#ffd84a', 2); pxLine(x - 4, y + 2, x + 14, y - 8, '#ffd84a', 2); fr(x - 9, y - 6, 3, 4, '#ffffff'); fr(x + 6, y - 6, 3, 4, '#ffffff'); fr(x - 3, y + 2 + (Math.floor(T * 6) % 2), 6, 1 + (Math.floor(T * 6) % 2), '#ffffff'); fr(x - 1, y + 17, 2, 14, L11); }
  if (A.haru11) for (const h of A.haru11) { const x = mid + h.x * K; shadow(x, gy + 3, 18); putC(jHaru(h.k || 0), x, gy + 5 - (h.up ? Math.abs(Math.sin(T * 5 + h.x)) * 2 : 0), 0.86); }
  if (A.lan11) { const x = mid + A.lan11.x * K, y = gy + 6; ctx.globalAlpha = 0.17; el(x, y - 4, 46, 30, '#ffe08a'); el(x, y - 4, 28, 19, '#fff0b0'); ctx.globalAlpha = 1; hf(x, y - 3, FIVE.lan, 0, 0.7); }
  if (A.hoard11) { const x0 = mid + 34 * K, y = gy + 16; el(x0 + 4, y + 3, 44, 8, 'rgba(43,27,36,0.2)'); const old = ['photo', 'band', 'float', 'ball', 'cushion', 'coin']; if (A.hoard11.all) old.forEach((k, i) => hf(x0 - 30 + i * 11, y - 6 + (i % 2) * 3, HOLD[k])); FIVE11.forEach((k, i) => { if (A.hoard11.no === k) return; const up = A.hoard11.lit ? Math.abs(Math.sin(T * 3 + i)) * 2 : 0; hf(x0 - 28 + i * 14, y + 7 - up, FIVE[k]); if (A.hoard11.lit) for (let q = 0; q < 2; q++) { const a = T * 3 + i + q * 3.1; fr(x0 - 28 + i * 14 + Math.cos(a) * 8, y + 4 + Math.sin(a) * 6, 1, 1, '#ffd84a'); } }); }
  if (A.map11) { const q = Math.min(1, (T - A.map11) * 5), x = mid, y = gy - 66, w = 104 * q; fr(x - w / 2 - 1, y - 33, w + 2, 66, L11); fr(x - w / 2, y - 32, w, 64, '#f4ecd0'); if (q >= 1) { fr(x - 52, y - 32, 104, 64, '#f4ecd0'); for (const k of [-26, 0, 26]) fr(x + k, y - 32, 1, 64, '#d8ccaa'); el(x + 34, y - 20, 14, 8, '#a8d4f0'); for (const P of [[[-48, 20], [-20, 14], [-4, -8], [22, -14], [46, -22]], [[-30, -28], [-20, 14], [2, 28]], [[-48, -10], [-4, -8], [16, 20], [48, 10]], [[-10, -30], [22, -14], [40, 28]]]) for (let i = 0; i + 1 < P.length; i++) pxLine(x + P[i][0], y + P[i][1], x + P[i + 1][0], y + P[i + 1][1], '#b8a888', 2); for (let i = 0; i < 32; i++) { const a = x - 46 + scat(i, 7) * 92, b = y - 28 + scat(i, 8) * 56; pxLine(a - 2, b - 2, a + 2, b + 2, '#e8414f'); pxLine(a + 2, b - 2, a - 2, b + 2, '#e8414f'); } pxLine(x - 48, y + 20, x - 34, y + 27, '#4a86ff', 2); pxLine(x - 34, y + 27, x + 6, y + 24, '#4a86ff', 2); pxLine(x + 6, y + 24, x + 28, y + 2, '#4a86ff', 2); pxLine(x + 28, y + 2, x + 46, y - 22, '#4a86ff', 2); } }
  if (A.cal11) { const x = mid - 4, y = gy - 72; fr(x - 33, y - 28, 66, 56, L11); fr(x - 32, y - 27, 64, 54, '#fffdf6'); fr(x - 32, y - 27, 64, 11, '#4a86d0'); fr(x - 32, y - 27, 64, 2, '#8ab4e8'); for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const X = x - 29 + c * 9, Y = y - 12 + r * 8; fr(X, Y, 6, 5, c === 0 ? '#ffd8dc' : '#efe8dc'); if (c === 6) { fr(X - 1, Y - 1, 8, 7, Math.floor(T * 3) % 2 ? '#ffd84a' : '#ffb43c'); fr(X + 1, Y + 1, 4, 1, '#3a78c0'); fr(X + 3, Y + 1, 1, 4, '#3a78c0'); } } }
  if (A.wall11) { // 셋이 돌담에 나란히: 다리는 담 앞으로
    const y = gy - 4; drawHusRod(mid + 22 * K, y, T); drawSpr(husSpr(), mid + 22 * K, y); drawSpr(heeSet(null).down[0], mid - 20 * K, y); if (A.wall11.hat) hat11At(mid - 20 * K, y); if (A.wall11.mess) mess11(mid - 20 * K, y, T * 0.4); drawSpr(boriSpr('sit'), mid + 1, y + 1); for (const [x, c] of [[-20, '#4a5a8a'], [22, '#4a4e5c']]) for (const d of [-3, 2]) { const s = Math.sin(T * 2 + d + Number(x)) * 1; fr(mid + Number(x) * K + d - 1, y - 2, 4, 9, L11); fr(mid + Number(x) * K + d, y - 1, 2, 7, String(c)); fr(mid + Number(x) * K + d - 1 + s, y + 6, 5, 3, L11); } for (let i = 0; i < 5; i++) { const x = mid + (-2 + i * 3) * K - 6; el(x, y + 1 + (i % 2), 2, 2, L11); el(x, y + 1 + (i % 2), 1, 1, '#ff9a2e'); } }
  if (A.sew11 && A.hus) { const x = mid + A.hus.x * K - 9, y = gy - 6; hf(x, y, () => hatPix(1), 0.3); const q = Math.sin(T * 6); pxLine(x + 4, y + 2, x + 9 + q * 3, y - 5 + q * 2, '#ffffff'); }
  if (A.gyul11) { const x = mid + A.gyul11 * K; hf(x, gy - 8, () => { el(0, 0, 7, 6, L11); el(0, 0, 6, 5, '#ff9a2e'); fr(-3, -3, 2, 1, '#ffd79a'); }); }
  if (A.paw11) for (const p of A.paw11) pawAt(mid + p.x * K, gy - p.y - Math.abs(Math.sin(T * 3)) * 2, 1);
  if (A.hee && A.hee.x < 400) { const x = mid + A.hee.x * K, y = gy + (A.hee.y || 0); if (A.hee.hat) hat11At(x + (A.hee.dir === 'right' ? 0.5 : 0), y); else if (A.hee.mess) mess11(x, y, T); if (A.hee.kneel) fr(x - 4, y - 1, 9, 2, 'rgba(43,27,36,0.25)'); }
  if (A.bori && A.bori.hat11 && A.bori.x < 400) hf(mid + A.bori.x * K, gy + (A.bori.y || 2) - 11, () => hatPix(1), 0, 0.4);
  if (A.seat11) { const x = mid + A.seat11.x * K; hf(x, gy + 2, () => { fr(-10, -36, 12, 26, L11); fr(-8, -34, 8, 22, '#8a96a8'); fr(-10, -14, 26, 10, L11); fr(-8, -12, 22, 6, '#a8b4c4'); fr(-6, -30, 10, 7, L11); fr(-5, -29, 8, 5, '#ff9fcf'); }); }
  if (A.box11) for (let i = 0; i < A.box11; i++) putC(jBoxes(1), mid + (20 + i * 17) * K, gy + 8 - Math.abs(Math.sin(T * 6 + i)) * 4, 0.62);
  if (A.rib11) { const x = mid + 20 * K, y = gy - 5; for (const d of [-1, 1]) { el(x + d * 5, y - 7, 5, 3, L11); el(x + d * 5, y - 7, 4, 2, '#ff7ab8'); } fr(x - 1, y - 9, 3, 4, '#ffd1e6'); }
  if (A.wind11) for (let i = 0; i < 9; i++) { const q = (T * 170 + scat(i) * 260) % 260 - 130; fr(mid + q, gy - 80 + scat(i, 1) * 90, 15, 1, 'rgba(255,255,255,0.85)'); }
  if (A.folk11) { const f = A.folk11; drawFolk(f.k, mid + f.x * K, gy, { flip: !!f.flip, bob: T }); }
}
/** 보리 발자국 도장: 전에 만난 사람 표시 */
export function pawAt(x, y, k = 1, c = '#d8508a') { x = Math.round(x); y = Math.round(y); hf(x, y, () => { const g = [[0, 3, 5, 4], [-6, -2, 2, 3], [-2, -5, 2, 3], [2, -5, 2, 3], [6, -2, 2, 3]]; for (const [a, b, p, q] of g) el(a, b, p + 1, q + 1, '#ffffff'); for (const [a, b, p, q] of g) el(a, b, p, q, c); }, 0, 0.5 * k); }

// ---------- 사진 ----------
/** 발끝까지 다 나온 사진 · 수첩 적는 희수 몰래 찍은 사진 */
const photo11 = (x, y, w, h, T, sly) => { for (let i = 0; i < h; i += 2) fr(x, y + i, w, 2, mixHex('#7ec8f4', '#dff4ff', i / h)); fr(x, y + h * 0.5, w, h * 0.2, '#ffe14a'); for (let i = 0; i < 40; i++) fr(x + scat(i) * w, y + h * 0.5 + scat(i, 1) * h * 0.16, 2, 2, i % 3 ? '#fff6b0' : '#a8c84a'); for (let i = 0; i < w / 9; i++) { el(x + 4 + i * 9, y + h * 0.68, 5, 4, L11); el(x + 4 + i * 9, y + h * 0.68, 4, 3, BA[i % 4]); } fr(x, y + h * 0.72, w, h * 0.3, '#d4c4a4'); const B = y + h - 6, m = x + w / 2, hat = !PICK11.hat; if (!sly) big10(husSpr(), m - w * 0.22, B, 1.5); big10(heeSet(null)[sly ? 'right' : 'down'][0], m + w * 0.06, B, 1.5); if (hat) hf(m + w * 0.06, B - 26, () => hatPix(1), 0, 0.75); else hf(m + w * 0.06, B - 26, () => { for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.34; for (let k = 6; k < 12 + i % 3; k++) fr(Math.cos(a) * k * 1.2, Math.sin(a) * k, 2, 2, '#4a2a1c'); } }, 0, 0.75); big10(boriSpr('sit'), m + w * 0.32, B, 1.5); if (sly) { fr(m + w * 0.12, B - 14, 8, 10, L11); fr(m + w * 0.12 + 1, B - 13, 6, 8, '#fffbe6'); } fr(x + 2, B + 1, w - 4, 1, 'rgba(255,255,255,0.4)'); };
PHOTO1.foot11 = (x, y, w, h, T) => photo11(x, y, w, h, T, 0); PHOTO1.sly11 = (x, y, w, h, T) => photo11(x, y, w, h, T, 1);

// ---------- 필드 효과 ----------
/** 바람 줄기 (화면 전체): G.world.wind = {a 방향, k 세기 0~1} */
export function windOver(f) { const W = G.world.wind; if (!W || W.k < 0.06) return; const n = Math.round(10 + W.k * 34), T = f.t, c = Math.cos(W.a), s = Math.sin(W.a), x0 = G.cam.x, y0 = G.cam.y, D = Math.hypot(VW, VH) + 60; for (let i = 0; i < n; i++) { const p = ((T * (90 + W.k * 260) + scat(i) * D) % D) - D / 2, q = (scat(i, 1) - 0.5) * D, x = x0 + VW / 2 + c * p - s * q, y = y0 + VH / 2 + s * p + c * q, L = 8 + W.k * 26; ctx.globalAlpha = 0.25 + W.k * 0.4; pxLine(x, y, x + c * L, y + s * L, '#ffffff'); if (i % 5 === 0) { ctx.globalAlpha = 0.9; fr(x, y + Math.sin(T * 6 + i) * 4, 3, 2, i % 2 ? '#ffb04a' : '#7ab84a'); } } ctx.globalAlpha = 1; void CH; void CW; }
/** 필드에서 희수 머리: 감귤 모자 또는 산발 */
export function head11(f) { const P = G.P; if (!P || G.state === 'cut') return; const y = P.y - (P.atkAnim > 0 ? 0 : 0); if (f.hat) hat11At(P.x + (P.dir === 'right' ? 0.5 : P.dir === 'left' ? -0.5 : 0), y); else mess11(P.x, y, G.time); }
/** 필드에서 따라다니는 오빠 (낚싯대) */
export function hus11Draw(f) { shadow(f.x, f.y, 12); const b = f.mv ? Math.abs(Math.sin(f.t * 9)) * 1.5 : 0; drawHusRod(f.x, f.y - b, G.time); drawSpr(husSpr(), f.x, f.y - b); }
/** 가라는 쪽 화살표 (내비 대마왕): f.a 방향 · f.lie 거짓말(지지직) */
export function arrow11(f) {
  const p = f.t / f.dur, x = f.ent.x, y = f.ent.y - (f.ent.h || 16) - 30 - Math.abs(Math.sin(f.t * 6)) * 3, j = f.lie ? Math.round(Math.sin(f.t * 60) * 1.4) : 0, c = f.lie ? '#c04aff' : '#3a86ff'; ctx.save(); ctx.translate(Math.round(x + j), Math.round(y)); fr(-19, -14, 38, 28, L11); fr(-18, -13, 36, 26, f.lie ? '#f4e4ff' : '#eaf4ff'); if (f.lie) for (let i = 0; i < 5; i++) fr(-18, -13 + ((f.t * 90 + i * 7) % 26), 36, 1, i % 2 ? '#b48af0' : '#ffffff'); ctx.rotate(f.a); fr(-12, -4, 14, 8, c); for (let i = 0; i < 12; i++) fr(1 + i, -11 + i * 0.92, 1, 22 - i * 1.84, c); ctx.restore(); fr(x - 19, y + 16, 38 * (1 - p), 2, c);
}
/** 바람 방향 표시 (보스 머리 위 바람 주머니) */
export function sock11(f) { const W = G.world.wind, e = f.ent; if (!W || !e || e.dead) return; const x = e.x, y = Math.max(e.y - e.h - 16, G.cam.y + VH * 0.2); ctx.save(); // 위쪽 보스 막대에 안 가리게
  ctx.translate(Math.round(x), Math.round(y)); pc(0, 0, 13, L11); pc(0, 0, 12, '#ffffff'); ctx.rotate(W.a); fr(-8, -2, 10, 4, '#3aa0d8'); for (let i = 0; i < 8; i++) fr(1 + i, -6 + i * 0.8, 1, 12 - i * 1.6, '#3aa0d8'); ctx.restore(); }
/** 희수 둘레에서 가야 할 쪽을 가리키는 화살표 */
export function goto11(x, y, to, t, c) { const a = Math.atan2(to.y - y, to.x - x), d = Math.hypot(to.x - x, to.y - y); if (d < 26) return; const r = 24 + Math.sin(t * 10) * 3; ctx.save(); ctx.translate(Math.round(x + Math.cos(a) * r), Math.round(y - 10 + Math.sin(a) * r)); ctx.rotate(a); for (let i = 0; i < 11; i++) fr(-1 + i, -9 + i * 0.8, 1, 19 - i * 1.6, L11); for (let i = 0; i < 8; i++) fr(i, -7 + i * 0.85, 1, 15 - i * 1.7, c); ctx.restore(); }
/** 귤 상자 벽 한 칸 */
export function boxDraw(f) { const q = Math.min(1, f.t / 0.35), y = f.y - (1 - q * q) * 90; shadow(f.x, f.y, 16); const i = jBoxes(f.n || 1); ctx.drawImage(i, Math.round(f.x - i.width / 2), Math.round(y - i.height)); }
/** 떠다니는 모자 (바람 대마왕) */
export function hatFx(f) { shadow(f.x, f.y + 10, 9); hf(f.x, f.y - 4, () => hatPix(0), f.t * 7, 0.8); }
/** 눈 (돌하르방이 나를 보는지) */
export function stare11(f) { const e = f.ent; if (!e || e.dead) return; const x = e.x, y = e.y - e.h - 9, on = e.see11; fr(x - 10, y - 5, 20, 10, L11); fr(x - 9, y - 4, 18, 8, on ? '#d8d4e0' : '#ffd8d8'); for (const d of [-1, 1]) { if (on) fr(x + d * 4 - 2, y, 4, 1, L11); else { fr(x + d * 4 - 1, y - 2, 3, 4, '#e8414f'); } } }
export const LEEWALL = jWallH;
