// ===================== 11장 직접 하는 장면 그림: 제주 시장 거리 · 보리의 기억(보리 눈높이) (12/31) =====================
import { clamp } from '../core/util.js';
import { ctx } from '../sys/dom.js';
import { cloud, drawBoriAt, fr, mixHex, pc, pxLine, shadow, txt } from './render.js';
import { pEll } from './sprite.js';
import { scat, skyGrad } from './scenery.js';
import { hatPix } from './ch11fx.js';
import { jHaru, jPalm } from './jeju.js';
import { tFish } from './town.js';
import { tt } from '../sys/i18n.js';

const LP = '#2b1b24';
const obP = (x, y, w, h, c) => { fr(x - 1, y - 1, w + 2, h + 2, LP); fr(x, y, w, h, c); };
const elP = (x, y, a, b, c) => pEll(ctx, Math.round(x), Math.round(y), Math.round(a), Math.round(b), c);
const at = (x, y, f, k = 0.5, r = 0) => { ctx.save(); ctx.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); if (r) ctx.rotate(r); ctx.scale(k, k); f(); ctx.restore(); };
const put = (img, x, y, k) => ctx.drawImage(img, Math.round(x - img.width * k / 2), Math.round(y - img.height * k), Math.round(img.width * k), Math.round(img.height * k));

// ---------- 시장 ----------
/** 가게 한 칸: 벽 + 차양 + 간판 + 진열대. f = 진열 그림 */
function stall(x, y, w, c1, c2, wall, name, f, T) {
  fr(x - 1, y - 62, w + 2, 63, LP); fr(x, y - 61, w, 61, wall); fr(x, y - 61, w, 2, mixHex(wall, '#ffffff', 0.5)); fr(x + 4, y - 40, w - 8, 24, LP); fr(x + 5, y - 39, w - 10, 22, '#5a4450'); fr(x + 5, y - 39, w - 10, 3, '#43303c');
  f(x, y, w, T); fr(x + 2, y - 17, w - 4, 17, LP); fr(x + 3, y - 16, w - 6, 15, '#c08a5a'); fr(x + 3, y - 16, w - 6, 2, '#e0b078'); for (let i = 8; i < w - 6; i += 9) fr(x + i, y - 14, 1, 13, '#8a5a3a');
  fr(x - 4, y - 49, w + 8, 12, LP); for (let i = 0, q = x - 3; q < x + w + 3; q += 7, i++) { const z = Math.min(7, x + w + 3 - q); fr(q, y - 48, z, 8, i % 2 ? c2 : c1); fr(q + 1, y - 40, Math.max(0, z - 2), 2, i % 2 ? c2 : c1); } obP(x + w / 2 - 25, y - 60, 50, 10, '#fff6e0'); txt(name, x + w / 2, y - 52, 7, '#5a3a2a', null);
}
const goods = {
  juice: (x, y, w) => { for (let i = 0; i < 4; i++) { const q = x + 11 + i * 11; obP(q - 3, y - 27, 7, 10, '#ffb040'); fr(q - 3, y - 27, 7, 3, '#ffe0a0'); fr(q, y - 32, 1, 5, '#e8606e'); } for (let i = 0; i < 5; i++) { elP(x + 9 + i * 9, y - 19, 4, 4, LP); elP(x + 9 + i * 9, y - 19, 3, 3, '#ff9a2e'); } void w; },
  fish: (x, y, w) => { fr(x + 6, y - 23, w - 12, 6, '#dff2ff'); const g = { r: (a, b, c, d, k) => fr(a, b, c, d, k), e: (a, b, c, d, k) => elP(a, b, c, d, k) }; tFish(g, x + 15, y - 24, '#ff8a94', 0.8); tFish(g, x + 32, y - 23, '#a8b4c4', 0.8); tFish(g, x + 47, y - 24, '#ffb04a', 0.7); for (const [q, c] of [[14, '#ff8a94'], [26, '#a8b4c4'], [38, '#ffb04a']]) { fr(x + +q, y - 38, 1, 4, '#ffffff'); elP(x + +q, y - 31, 2, 4, LP); elP(x + +q, y - 31, 1, 3, String(c)); } },
  hat: (x, y, w, T) => { for (let i = 0; i < 4; i++) at(x + 12 + i * 12, y - 29 + (i % 2) * 1, () => hatPix(0), 0.4); for (let i = 0; i < 3; i++) at(x + 15 + i * 14, y - 19, () => hatPix(0), 0.44, Math.sin(T * 2 + i) * 0.05); void w; },
  tack: (x, y, w) => { for (let i = 0; i < 5; i++) { pxLine(x + 9 + i * 9, y - 18, x + 13 + i * 9, y - 38, '#8a5a3a', 1); fr(x + 8 + i * 9, y - 22, 3, 4, '#c98a3a'); } for (const [q, c] of [[13, '#ffffff'], [24, '#7cf07c'], [35, '#ffd84a'], [46, '#ff9fc4']]) { elP(x + +q, y - 20, 4, 3, LP); elP(x + +q, y - 20, 3, 2, String(c)); } void w; },
  gift: (x, y, w) => { for (const [q, c] of [[12, '#6a6674'], [26, '#7c7484'], [40, '#6a6674']]) { obP(x + +q - 3, y - 28, 8, 11, String(c)); fr(x + +q - 4, y - 28, 10, 2, LP); fr(x + +q - 1, y - 24, 1, 2, '#ffffff'); fr(x + +q + 2, y - 24, 1, 2, '#ffffff'); } void w; }
};
export function drawMarket11(SW, SH, gy, T, cam, w) {
  skyGrad(SW, 0, gy, ['#6fbcf0', '#a8dcfa', '#e8f8ff']); for (let i = 0; i < 4; i++) cloud(((i * 83 + T * 6 - cam * 0.12) % (SW + 70) + SW + 70) % (SW + 70) - 34, 14 + (i % 2) * 15, '#ffffff'); for (let i = 0; i < 4; i++) { const x = i * 150 + 40 - cam * 0.3, h = 26 + (i % 2) * 12; for (let k = 0; k < h; k++) { const q = 62 * Math.sqrt(1 - ((h - 1 - k) / h) ** 2); fr(x - q, gy - 14 - h + k, q * 2, 1, k < 2 ? '#c4e4b8' : i % 2 ? '#8ac08a' : '#9ccc94'); } }
  fr(0, gy - 15, SW, 16, '#e8dcc8'); for (let x = -((cam * 0.6) % 40); x < SW; x += 40) { fr(x, gy - 34, 26, 20, mixHex('#f2e4d0', '#d8c0a8', scat(Math.floor((x + cam * 0.6) / 40 + 0.5)))); fr(x - 2, gy - 37, 30, 4, '#c8785a'); }
  ctx.save(); ctx.translate(-cam, 0); fr(-20, gy, w + 60, SH - gy, '#cfc4b4'); for (let y = gy, r = 0; y < SH; y += 9, r++) for (let x = -20 + (r % 2) * -9; x < w + 40; x += 18) if (x > cam - 20 && x < cam + SW + 4) fr(x, y, 17, 8, scat(x, y) < 0.5 ? '#dcd2c4' : '#d4c9ba'); fr(-20, gy, w + 60, 2, '#a89a8a');
  const L = /** @type {[number, number, string, string, string, string, Function][]} */ ([[164, 56, '#ffa62e', '#fff6e0', '#ffe8c8', tt('draw/ch11play.1'), goods.juice], [228, 56, '#4a9ad0', '#ffffff', '#dcecf6', tt('draw/ch11play.2'), goods.fish], [300, 58, '#ff7ab8', '#fff6e0', '#ffe4ec', tt('draw/ch11play.3'), goods.hat], [372, 54, '#7cbc5a', '#fff6e0', '#e8f4dc', tt('draw/ch11play.4'), goods.gift], [436, 58, '#3a6a9a', '#ffd84a', '#d8e4ee', tt('draw/ch11play.5'), goods.tack]]); for (const [x, a, c1, c2, wl, n, f] of L) if (x + a > cam - 10 && x < cam + SW + 10) stall(x, gy, a, c1, c2, wl, n, f, T);
  put(jPalm(), 26, gy + 2, 0.66); put(jPalm(), 146, gy + 2, 0.6); put(jPalm(), 506, gy + 2, 0.66); put(jHaru(0), 48, gy + 3, 0.6); { // 택시
    const x = 92, y = gy + 1; at(x, y, () => { fr(-42, -28, 84, 22, LP); fr(-40, -26, 80, 18, '#ffb43c'); fr(-40, -26, 80, 3, '#ffe08a'); for (let i = 0; i < 18; i++) { fr(-24 - i * 0.4, -46 + i, 50 + i * 0.9, 1, LP); fr(-22 - i * 0.4, -46 + i, 46 + i * 0.9, 1, '#ffb43c'); } fr(-24, -43, 20, 15, LP); fr(-22, -42, 17, 13, '#cfeaff'); fr(0, -43, 24, 15, LP); fr(2, -42, 20, 13, '#cfeaff'); fr(-9, -53, 18, 8, LP); fr(-7, -52, 14, 6, '#ffffff'); for (const d of [-24, 24]) { pc(d, -6, 8, LP); pc(d, -6, 4, '#c8ced8'); } }); }
  // 하얀 강아지 (생선 가게 앞) — 보리는 여기서 희수 뒤로 숨음
  { const x = 268, y = gy + 3, wag = Math.sin(T * 12) * 2; shadow(x, y, 11); at(x, y, () => { elP(0, -9, 12, 8, LP); elP(0, -9, 11, 7, '#ffffff'); elP(-10, -19, 8, 7, LP); elP(-10, -19, 7, 6, '#ffffff'); fr(-17, -26, 4, 7, LP); fr(-6, -26, 4, 7, LP); fr(-16, -25, 2, 5, '#f0e0d8'); fr(-5, -25, 2, 5, '#f0e0d8'); fr(-14, -20, 2, 3, LP); fr(-8, -20, 2, 3, LP); fr(-12, -17, 3, 2, LP); fr(-11, -15, 2, 3, '#ff8a9a'); for (const q of [-8, -3, 4, 8]) { fr(q - 1, -4, 4, 5, LP); fr(q, -4, 2, 4, '#ffffff'); } pxLine(11, -12, 16 + wag, -20, LP, 4); pxLine(11, -12, 16 + wag, -20, '#ffffff', 2); }); }
  { const x = w - 26, y = gy + 1; fr(x - 1, y - 36, 4, 37, LP); fr(x, y - 35, 2, 35, '#a8734a'); fr(x - 20, y - 46, 40, 14, LP); fr(x - 19, y - 45, 38, 12, '#ffa62e'); txt(tt('draw/ch11play.6'), x - 2, y - 36, 7, '#ffffff', '#a85a10'); for (let i = 0; i < 6; i++) fr(x + 20 + i, y - 45 + i, 1, 12 - i * 2, i === 5 ? LP : '#ffa62e'); } for (let x = 0; x < w; x += 34) { pxLine(x, gy - 74 + Math.sin(x) * 2, x + 34, gy - 74 + Math.sin(x + 34) * 2, '#8a7a80'); fr(x + 8, gy - 73, 6, 6, ['#ff7ab8', '#ffd84a', '#7ec8ff', '#7cbc5a'][(x / 34) % 4]); fr(x + 22, gy - 73, 6, 6, ['#ffd84a', '#7ec8ff', '#ff7ab8', '#ffffff'][(x / 34) % 4]); }
  ctx.restore();
}

// ---------- 보리의 기억: 보리 눈높이 ----------
const Z = 1.72;
/** 오빠 다리 (무릎까지만 보임 — 그 위는 화면 밖) */
function legs(x, gy, T, sit) {
  const P = '#4a4e5c', D = '#3a3d4a'; if (sit) { // 풀밭에 앉아 모자를 꼼지락
    elP(x + 4, gy - 2, 34, 6, 'rgba(43,27,36,0.3)'); for (const d of [0, 1]) { const q = d * 9; fr(x - 24 + q, gy - 24 + d * 6, 40, 15, LP); fr(x - 23 + q, gy - 23 + d * 6, 38, 13, d ? P : D); fr(x + 12 + q, gy - 22 + d * 6, 14, 22 - d * 4, LP); fr(x + 13 + q, gy - 21 + d * 6, 12, 18 - d * 4, d ? P : D); fr(x + 10 + q, gy - 6, 23, 9, LP); fr(x + 11 + q, gy - 5, 21, 6, '#f4f0e8'); fr(x + 11 + q, gy + 1, 21, 2, '#c8b8a8'); } fr(x - 30, 0, 26, gy - 18, LP); fr(x - 29, 0, 24, gy - 19, '#6a8ab0'); fr(x - 29, 0, 5, gy - 19, '#587698');
    at(x + 6, gy - 28, () => hatPix(1), 0.9, 0.12); const q = Math.sin(T * 7); elP(x - 6, gy - 27, 5, 4, LP); elP(x - 6, gy - 27, 4, 3, '#ffd9bd'); elP(x + 20 + q * 2, gy - 31 + q * 2, 5, 4, LP); elP(x + 20 + q * 2, gy - 31 + q * 2, 4, 3, '#ffd9bd'); pxLine(x + 18 + q * 2, gy - 31 + q * 2, x + 8, gy - 22, '#ffffff'); return; }
  const h = Math.abs(Math.sin(T * 10)) * (sit === 0 ? 0 : 0); elP(x, gy, 24, 5, 'rgba(43,27,36,0.3)'); for (const d of [-1, 1]) { const X = x + d * 11 - 7; fr(X - 1, -4, 16, gy - 4 - h, LP); fr(X, -4, 14, gy - 5 - h, P); fr(X, -4, 4, gy - 5 - h, '#5e6374'); fr(X + 10, -4, 4, gy - 5 - h, D); for (let i = 0; i < 4; i++) fr(X + 2, gy - 52 + i * 11, 9, 1, D); fr(X - 3, gy - 9 - h, 22, 11, LP); fr(X - 2, gy - 8 - h, 20, 7, '#f4f0e8'); fr(X - 2, gy - 1 - h, 20, 2, '#c8b8a8'); fr(X + 3, gy - 8 - h, 7, 2, '#e8606e'); }
  pxLine(x + 34, gy - 4, x + 27, -6, LP, 6); pxLine(x + 34, gy - 4, x + 27, -6, '#c98a3a', 4); fr(x + 28, gy - 36, 13, 13, LP); fr(x + 29, gy - 35, 11, 11, '#9aa0aa'); fr(x + 32, gy - 32, 5, 5, '#c8ced8'); // 낚싯대는 여기서도
}
/** 처음 보는 큰 강아지와 그 주인 다리 */
function bigDog(x, gy, T) {
  for (const d of [0, 14]) { fr(x + 40 + d, -4, 12, gy - 2, LP); fr(x + 41 + d, -4, 10, gy - 3, '#7a5a4a'); fr(x + 37 + d, gy - 7, 18, 9, LP); fr(x + 38 + d, gy - 6, 16, 6, '#3a3440'); } pxLine(x + 8, gy - 40, x + 50, gy - 86, '#e8414f', 2); elP(x, gy, 34, 5, 'rgba(43,27,36,0.3)'); const b = Math.sin(T * 3) * 1; for (const q of [-18, -8, 10, 20]) { fr(x + q - 1, gy - 18, 10, 20, LP); fr(x + q, gy - 18, 8, 18, '#fffaf0'); } elP(x + 2, gy - 26 + b, 27, 15, LP); elP(x + 2, gy - 26 + b, 26, 14, '#fffaf0'); elP(x + 6, gy - 20 + b, 20, 8, '#efe4d4');
  elP(x - 20, gy - 44 + b, 16, 14, LP); elP(x - 20, gy - 44 + b, 15, 13, '#fffaf0'); for (const d of [-1, 1]) { fr(x - 20 + d * 11 - 3, gy - 62 + b, 7, 11, LP); fr(x - 20 + d * 11 - 2, gy - 61 + b, 5, 9, '#efd8c8'); } fr(x - 28, gy - 48 + b, 3, 4, LP); fr(x - 17, gy - 48 + b, 3, 4, LP); elP(x - 24, gy - 40 + b, 6, 4, '#efe4d4'); fr(x - 26, gy - 43 + b, 5, 3, LP); fr(x - 25, gy - 37 + b, 4, 6, '#ff8a9a'); const w = Math.sin(T * 9) * 5; pxLine(x + 26, gy - 34, x + 40 + w, gy - 52, LP, 8); pxLine(x + 26, gy - 34, x + 40 + w, gy - 52, '#fffaf0', 6);
}
export function drawMemory11(S, SW0, SH0, T, CS) {
  ctx.setTransform(CS * Z, 0, 0, CS * Z, 0, 0); const SW = SW0 / Z, SH = SH0 / Z, gy = Math.round(SH * 0.6), cam = Math.round(clamp(S.x - SW * 0.42, 0, Math.max(0, 360 - SW))), g = S.gust > 0 ? Math.min(1, S.gust) : 0;
  skyGrad(SW, 0, gy, ['#f8e4c0', '#fdf0d8', '#fff8ea']); for (let i = 0; i < 3; i++) cloud(((i * 71 + T * (8 + g * 60) - cam * 0.2) % (SW + 60) + SW + 60) % (SW + 60) - 30, 12 + i * 11, '#ffffff'); fr(0, gy - 12, SW, 8, '#c8dcd8'); for (let i = 0; i < 9; i++) fr((scat(i) * SW + T * 4) % SW, gy - 10 + (i % 3) * 2, 5, 1, '#ffffff');
  ctx.save(); ctx.translate(-cam, 0); for (let x = -4; x < 380; x++) if (x > cam - 2 && x < cam + SW + 2) { const y = gy - 4 + Math.sin(x / 31) * 2; fr(x, y, 1, SH - y, '#c4c890'); fr(x, y, 1, 2, '#dce0ac'); }
  if (S.st === 'tree' || (S.hat && S.hat.tree)) { const x = 214; fr(x - 4, gy - 60, 9, 62, LP); fr(x - 3, gy - 60, 7, 61, '#a88a6a'); pxLine(x, gy - 40, x - 24, gy - 48, LP, 5); pxLine(x, gy - 40, x - 24, gy - 48, '#a88a6a', 3); for (const [a, b, q] of [[0, -72, 26], [-22, -62, 17], [22, -62, 18]]) { elP(x + a, gy + b, q + 1, q * 0.7 + 1, LP); elP(x + a, gy + b, q, q * 0.7, '#a8c08a'); elP(x + a - 5, gy + b - 4, q * 0.5, q * 0.3, '#c4d8a4'); } }
  if (S.dog) bigDog(292, gy, T); if (!(S.st === 'last' || S.st === 'take') || S.x < 200) legs(40, gy, T + (S.st === 'glad' ? 0 : 0), S.legs === 'sit'); if (S.st === 'glad') { ctx.save(); ctx.restore(); }
  const H = S.hat; if (H) { const y = gy - 3 - H.y + (H.land && !H.tree && !H.away ? 1 : 0); if (!H.away) shadow(H.x, gy, 10); at(H.x, y, () => hatPix(0), 0.86, H.away || !H.land || H.roll ? H.r : 0); }
  const jy = Math.sin(S.j * 3.14) * 22, sh = S.st === 'fear' ? Math.round(Math.sin(T * 60)) : 0; shadow(S.x, gy + 1, 15); ctx.save(); ctx.translate(S.x + sh, gy + 2 - jy); ctx.scale(1.7, 1.7); drawBoriAt(0, 0, S.mv || S.j > 0 ? 'run' : 'sit', S.f, T, { pant: S.st === 'glad' }); if (S.on) at(0, -11, () => hatPix(1), 0.44, g * Math.sin(T * 30) * 0.08); ctx.restore(); if (S.st === 'fear') { fr(S.x + 12, gy - 30, 2, 4, '#7ec8ff'); fr(S.x - 13, gy - 27, 2, 4, '#7ec8ff'); }
  for (let i = 0; i < 44; i++) { const x = scat(i, 2) * 380, h = 7 + scat(i, 3) * 9; if (x < cam - 6 || x > cam + SW + 6) continue; const s = Math.sin(T * (3 + g * 8) + x) * (1 + g * 2) + 1 + g * 9; for (let k = 0; k < h; k++) { const q = k / h; fr(x + s * q * q, gy + 13 + (i % 4) * 4 - k, 1, 1, i % 3 ? '#9ca86a' : '#b4be80'); } } ctx.restore();
  if (g) for (let i = 0; i < 14; i++) { const q = (T * 260 + scat(i) * 300) % (SW + 60) - 30; fr(q, scat(i, 1) * gy * 1.2, 20, 1, 'rgba(255,255,255,0.8)'); }
  // 오래된 기억: 가장자리가 뽀얗고, 무서울 땐 어두워짐
  ctx.setTransform(1, 0, 0, 1, 0, 0); const W = SW0 * CS, Hh = SH0 * CS, v = ctx.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.28, W / 2, Hh / 2, Math.max(W, Hh) * 0.68), dk = S.st === 'fear'; v.addColorStop(0, dk ? 'rgba(30,20,50,0.1)' : 'rgba(255,244,220,0)'); v.addColorStop(1, dk ? 'rgba(20,10,40,0.82)' : 'rgba(255,240,210,0.85)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, Hh); if (S.shut > 0) { ctx.fillStyle = `rgba(20,12,30,${Math.min(1, S.shut * 3)})`; ctx.fillRect(0, 0, W, Hh); }
}
