// ===================== 길드 그림 — 문장 · 아지트 (12/27) =====================
// 아지트는 길드 레벨마다 하나씩 늘어남(GBUILD). 건물은 맵에서 쓰는 그림 그대로(draw/park.js·coast.js) — 희수와 같은 칸 크기.
import { mkCanvas, iconURL, spr, sprBlit, SPRC } from './sprite.js';
import { shadeHex } from '../core/util.js';
import { GCOL, GEMB } from '../core/guild.js';
import { ICONS } from './sprites.js';
import { kBcart, kBed, kBigTree, kCafe, kCastle, kHouse, kHut, kSpout, kStrLights } from './park.js';
import { csTent } from './coast.js';

const GK = '#2b1b24', GEC = /** @type {Record<string, HTMLCanvasElement>} */ ({}), GEU = /** @type {Record<string, string>} */ ({});
/** 문장: 방패(20×22) 안에 그림 */
export function guildEmb(e, c) {
  const k = e + '|' + c; if (GEC[k]) return GEC[k]; const v = mkCanvas(20, 22), g = v.getContext('2d'), col = GCOL[c] || GCOL[0], half = y => y < 13 ? 9 : Math.max(0, Math.round(9 * Math.sqrt(1 - ((y - 12) / 9.4) ** 2)));
  for (let y = 0; y < 22; y++) { const w = y < 1 || y > 20 ? half(y) : half(y - 1) + 1; if (y < 22) { g.fillStyle = GK; g.fillRect(10 - Math.min(10, w), y, Math.min(20, w * 2), 1); } }
  for (let y = 1; y < 21; y++) { const w = half(y); g.fillStyle = col; g.fillRect(10 - w, y, w * 2, 1); g.fillStyle = shadeHex(col, 0.3); if (w > 1) g.fillRect(10 - w, y, 1, 1); g.fillStyle = shadeHex(col, -0.18); if (w > 1) g.fillRect(9 + w, y, 1, 1); } g.fillStyle = shadeHex(col, 0.3); g.fillRect(1, 1, 18, 1);
  g.fillStyle = shadeHex(col, 0.62); for (let y = -7; y <= 7; y++) { const w = Math.round(Math.sqrt(56 - y * y)); g.fillRect(10 - w, 10 + y, w * 2, 1); }
  const s = spr('i_' + GEMB[e], ICONS[GEMB[e]] || ICONS.heart); g.drawImage(s.n, Math.round(10 - s.W / 2), Math.round(10 - s.H / 2)); return GEC[k] = v;
}
export function guildEmbURL(e, c, z = 3) { const k = e + '|' + c + '|' + z; if (GEU[k]) return GEU[k]; const s = guildEmb(e, c), o = mkCanvas(20 * z, 22 * z), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 20 * z, 22 * z); return GEU[k] = o.toDataURL(); }

// ---------- 아지트 ----------
export const GSW = 240, GSH = 176, GFIRE = { x: 120, y: 143 };
const GBASE = /** @type {Record<string, HTMLCanvasElement>} */ ({});
/** 배경 한 장 (레벨·문장이 바뀔 때만 다시 그림) */
export function guildBase(lv, e, c) {
  const k = [lv, e, c].join('|'); if (GBASE[k]) return GBASE[k]; const v = mkCanvas(GSW, GSH), g = v.getContext('2d'), col = GCOL[c] || GCOL[0]; g.imageSmoothingEnabled = false;
  const R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, put = (im, x, y) => g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height)); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // 해 지는 하늘 (점을 섞어 띠가 안 보이게)
  const S = ['#2a2250', '#3a2c62', '#543a76', '#7a4a86', '#a85e8c', '#d87c88', '#f4a07c', '#ffc88a'], hz = 88; for (let y = 0; y < hz; y++) for (let x = 0; x < GSW; x++) { const q = y / hz * (S.length - 1), i = Math.floor(q), f = q - i, d = ((x & 1) * 2 + (y & 1) * 3 - ((x & 1) * (y & 1)) * 4) / 4 + 0.12; R(x, y, 1, 1, S[Math.min(S.length - 1, i + (f > d ? 1 : 0))]); }
  for (let i = 0; i < 26; i++) { const x = rnd() * GSW, y = rnd() * 42; R(x, y, 1, 1, i % 4 ? '#e8d8ff' : '#ffffff'); }
  for (let x = 0; x < GSW; x++) { const h = 10 + Math.sin(x * 0.026 + 1) * 7 + Math.sin(x * 0.07) * 2; R(x, hz - h, 1, h, '#6a4a7a'); } for (let x = 0; x < GSW; x++) { const h = 4 + Math.sin(x * 0.045 + 3) * 3; R(x, hz - h, 1, h, '#4e3f68'); }
  for (let i = 0; i < 17; i++) { const x = i * 15 + rnd() * 6, h = 9 + rnd() * 8; for (let y = 0; y < h; y++) { const w = Math.round(1 + y * 0.42 + (y % 4) * 0.4); R(x - w, hz - h + y + 1, w * 2 + 1, 1, '#3c3458'); } }
  // 풀밭
  for (let y = hz; y < GSH; y++) R(0, y, GSW, 1, y < hz + 2 ? '#6f8a4e' : '#5c7c48'); const gr = ['#668a4e', '#527042', '#74985a']; for (let i = 0; i < 420; i++) { const y = hz + 3 + rnd() * (GSH - hz - 3); R(rnd() * GSW, y, 2 + (rnd() > 0.5 ? 1 : 0), 1, gr[i % 3]); }
  for (let i = 0; i < 26; i++) { const x = rnd() * GSW, y = hz + 12 + rnd() * (GSH - hz - 16); R(x, y, 2, 2, ['#ffd84a', '#ff9fcf', '#ffffff'][i % 3]); R(x, y + 2, 1, 2, '#4a6a3a'); }
  // 불 둘레 흙바닥
  for (let y = -17; y <= 24; y++) { const w = Math.round(92 * Math.sqrt(Math.max(0, 1 - ((y - 3) / 21) ** 2))); R(GFIRE.x - w, GFIRE.y + y, w * 2, 1, (y + 40) % 7 === 0 ? '#a8825a' : '#b08a60'); } for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()); R(GFIRE.x + Math.cos(a) * 84 * q, GFIRE.y + 3 + Math.sin(a) * 18 * q, 2, 1, i % 2 ? '#c09a70' : '#9a7450'); }
  put(kBigTree('#3f6a3a', '#4f7c46', '#648f56'), 12, 116); put(kBigTree('#3f6a3a', '#4f7c46', '#648f56'), 230, 114);
  // 레벨마다 늘어나는 것 (ko·en 이름은 net/guild.js GBUILD)
  if (lv >= 9) { put(kHouse('flower', '#ffe9d2', '#c8606a', 1), 44, 114); put(kHouse('bakery', '#fff2dc', '#5a86b0', 1), 198, 114); }
  if (lv >= 10) put(kCastle(0), 120, 122); else if (lv >= 5) put(kHouse('home', '#fff2dc', col, 1), 120, 120); else if (lv >= 3) put(kHut(), 120, 119); else put(csTent(col), 120, 118);
  if (lv >= 4) { kBed(g, 48, 116, 26, 9, ['#ff6b8a', '#ffd84a', '#ffffff']); kBed(g, 166, 116, 26, 9, ['#b48af0', '#ffd84a', '#ff9fcf']); }
  if (lv >= 8) put(kSpout(), 178, 128);
  if (lv >= 6) put(kBcart(), 214, 134);
  if (lv >= 7) put(kCafe(col), 30, 136);
  if (lv >= 2) put(kStrLights(212), 120, 126);
  // 깃발: 문장
  const fx = lv >= 7 ? 66 : 58, fy = 126; R(fx - 1, fy - 50, 4, 51, GK); R(fx, fy - 49, 2, 49, '#d8c0a0'); R(fx - 2, fy - 53, 6, 4, GK); R(fx - 1, fy - 52, 4, 2, '#ffd84a'); g.drawImage(guildEmb(e, c), fx + 3, fy - 48);
  return GBASE[k] = v;
}
const glowC = () => { if (SPRC.gfire) return /** @type {any} */ (SPRC.gfire); const c = mkCanvas(200, 120), g = c.getContext('2d'); g.scale(1, 0.6); const q = g.createRadialGradient(100, 100, 6, 100, 100, 98); q.addColorStop(0, 'rgba(255,196,110,0.62)'); q.addColorStop(0.45, 'rgba(255,150,70,0.24)'); q.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 200, 200); return SPRC.gfire = /** @type {any} */ (c); };
/** 모닥불 (T 초) */
export function guildFire(g, T) {
  const { x, y } = GFIRE, R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  for (const [a, b] of [[-11, -1], [-8, 2], [-2, 4], [4, 3], [8, 0]]) { R(a - 1, b - 1, 6, 5, GK); R(a, b, 4, 3, '#a8a0b0'); R(a, b, 4, 1, '#d0c8d8'); }
  R(-8, -3, 16, 4, GK); R(-7, -2, 14, 2, '#8a5a34'); R(-5, -5, 10, 3, GK); R(-4, -4, 8, 2, '#a8703a');
  const f = Math.floor(T * 9); for (const [w, h, c] of /** @type {[number, number, string][]} */ ([[6, 19, '#f0603a'], [4, 14, '#ffa63a'], [2, 9, '#ffe98a']])) for (let i = 0; i < h; i++) { const q = i / h, s = Math.sin(f * 1.7 + i * 0.6) * q * 1.6, a = Math.max(0.5, w * (1 - q) ** 0.75 * (0.85 + 0.15 * Math.sin(f + i))); g.fillStyle = c; g.fillRect(Math.round(x + s - a), y - 4 - i, Math.max(1, Math.round(a * 2)), 1); }
  for (let i = 0; i < 5; i++) { const t = (T * 0.55 + i / 5) % 1; g.globalAlpha = 1 - t; g.fillStyle = i % 2 ? '#ffd27a' : '#ff9a4a'; g.fillRect(Math.round(x + Math.sin(T * 2 + i * 2.4) * (4 + t * 8)), Math.round(y - 18 - t * 44), 1, 1); } g.globalAlpha = 1;
}
/** 불빛 (희수까지 다 그린 뒤) */
export function guildGlow(g, T) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 + Math.sin(T * 7) * 0.04 + Math.sin(T * 11.3) * 0.03; g.drawImage(glowC(), GFIRE.x - 100, GFIRE.y - 66); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
/** 자는 희수: 침낭 (색 col) 밖으로 머리만. hs = 희수 앞모습 그림, 발 자리 (x, y) */
export function guildSleep(g, hs, x, y, col, T) {
  const d = shadeHex(col, -0.25), l = shadeHex(col, 0.28), R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x + a), Math.round(y + b), w, h); }, br = Math.sin(T * 2) > 0 ? 1 : 0;
  R(-15, -8, 9, 7, GK); R(-14, -7, 7, 5, '#fff6ea'); // 베개
  g.save(); g.translate(Math.round(x - 14), Math.round(y - 1)); g.rotate(-Math.PI / 2); g.beginPath(); g.rect(-1, -2, 14, 14); g.clip(); sprBlit(g, hs, 5 - hs.W / 2, -1); g.restore();
  R(-3, -10 - br, 17, 11 + br, GK); R(14, -8, 1, 8, GK); R(-2, -9 - br, 15, 9 + br, col); R(-2, -9 - br, 15, 1, l); R(-2, -1, 15, 1, d); R(-2, -9 - br, 3, 9 + br, l); for (let i = 3; i < 13; i += 4) R(i, -8 - br, 1, 7 + br, d);
}
/** 길드 이름표 (랭킹·정보 창·목록): 문장 + 이름. g = {n, e, c} */
export const guildTagHtml = (g, esc) => g && g.n ? `<span class="gtag" style="--gc:${GCOL[g.c] || GCOL[0]}"><img src="${guildEmbURL(g.e, g.c)}" alt="">${esc(g.n)}</span>` : '';
/** 문장 고르기 칸 그림 */
export const guildIconURL = e => iconURL('i_' + GEMB[e], ICONS[GEMB[e]] || ICONS.heart);
