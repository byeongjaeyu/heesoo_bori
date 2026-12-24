// ===================== 컷신 공용 소품 (12/24 사용자 「1~8장 스토리도 9·10장처럼」) =====================
// 장 파일의 이야기에서 배우 상태(A)에 적기만 하면 어느 장면에서든 그려짐 — cutProps() 를 story.js drawActors 다음에 부름.
//   A.note    메모지 한 장 {title, rows: [[글, 표시]], big, n0}  — 2장 「낚시 말고 한 말」 · 6장 계획표 · 7장 각서  (표시: v 했음 · x 줄 그음 · + 새로 적음)
//   A.folk    말하는 사람을 세울 때 [{k: FOLK 이름, x, y, v, flip}]
//   A.hee.band · A.band1 {x, y}   놀이공원 머리띠 (머리에 씀 · 날아감)   A.bori.hold   보리가 물고 있는 것 (HOLD 표)
//   A.hee.curtain 커튼 두른 희수 · A.btn4 {t0} 날아가는 단추 · A.worm4 지렁이 통 · A.hus.pink 분홍 낚싯대 · A.bundle8 {x} 봉투 묶음
//   사진 그림 PHOTO1[이름](x, y, w, h, T) — photo10 이 못 찾은 이름은 여기서 그림
import { ctx } from '../sys/dom.js';
import { CUTK, FONT, boriSpr, fr, heeSet, husSpr, mixHex, momSpr, papaSpr, pc, pxLine, txt } from './render.js';
import { bossSpr, makeSpr, pEll } from './sprite.js';
import { big10, eyes10 } from './ch10fx.js';
import { husPaint } from './hee2.js';
import { drawFolk } from './folk.js';
import { scat } from './scenery.js';

const LKP = '#2b1b24';
const WEDLOOK = { hat: 'veil', cloth: 'gown', shoe: 'heel', bag: 'none' };
let TUXP = null; const tuxP = () => TUXP || (TUXP = makeSpr(husPaint({ tux: true }), 2));
/** 희수·보리와 같은 고운 칸(반 칸)으로 그리기: f 안에서는 1 = 반 칸 */
function half(x, y, f, r) { ctx.save(); ctx.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); if (r) ctx.rotate(r); ctx.scale(0.5, 0.5); f(); ctx.restore(); }

const E1 = (x, y, rx, ry, c) => pEll(ctx, Math.round(x), Math.round(y), Math.round(rx), Math.round(ry), c);
/** 놀이공원 머리띠 (곰 귀): x 가운데, y 띠 양 끝 */
export function band1At(x, y, r) {
  half(x, y, () => {
    for (const d of [-1, 1]) { pc(d * 7, -9, 4, LKP); pc(d * 7, -9, 3, '#d98a4a'); fr(d * 7 - 1, -10, 3, 3, '#ffc0b0'); }
    for (let i = -11; i <= 11; i++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - (i / 11.6) ** 2)) * 7); fr(i, -h - 2, 1, 5, LKP); } for (let i = -10; i <= 10; i++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - (i / 11.6) ** 2)) * 7); fr(i, -h - 1, 1, 3, '#e8414f'); if (i % 5 === 0) fr(i, -h, 1, 1, '#ffd84a'); }
  }, r);
}
/** 보리가 입에 무는 것들 (반 칸) */
export const HOLD = {
  band: () => { for (const d of [-1, 1]) { pc(d * 5, -4, 3, LKP); pc(d * 5, -4, 2, '#d98a4a'); } fr(-8, -2, 17, 5, LKP); fr(-7, -1, 15, 3, '#e8414f'); fr(-4, 0, 2, 1, '#ffd84a'); fr(3, 0, 2, 1, '#ffd84a'); },
  loot: () => { HOLD.band(); ctx.save(); ctx.translate(1, 5); ctx.rotate(0.2); fr(-7, -4, 15, 9, LKP); fr(-6, -3, 13, 7, '#fff6e0'); fr(-6, -3, 13, 2, '#ff7ab8'); fr(-3, 0, 6, 1, '#b8a890'); fr(3, -3, 1, 7, '#d8c8a8'); ctx.restore(); },
  float: () => { fr(-1, -9, 2, 5, LKP); fr(-1, -8, 1, 4, '#ffd84a'); fr(-3, -5, 6, 10, LKP); fr(-2, -4, 4, 4, '#e8414f'); fr(-2, 0, 4, 4, '#ffffff'); fr(-1, 5, 2, 3, LKP); },
  ball: () => { pc(0, 0, 5, LKP); pc(0, 0, 4, '#ffffff'); for (const d of [-1, 1]) { fr(d * 2, -3, 1, 2, '#e8414f'); fr(d * 3 - (d < 0 ? 0 : 0), -1, 1, 3, '#e8414f'); fr(d * 2, 2, 1, 2, '#e8414f'); } },
  cushion: () => { fr(-9, -3, 18, 8, LKP); fr(-8, -2, 16, 6, '#ffb3d9'); fr(-8, 2, 16, 2, '#f28cc0'); fr(-6, -2, 4, 1, '#ffe0f0'); for (const d of [-9, 8]) fr(d, 4, 2, 2, '#ffd84a'); },
  coin: () => { pc(0, 0, 4, LKP); pc(0, 0, 3, '#ffd84a'); fr(0, -2, 1, 4, '#c98a1a'); fr(-2, -2, 1, 1, '#fff6b0'); },
  photo: () => { ctx.save(); ctx.rotate(-0.15); fr(-8, -6, 17, 14, LKP); fr(-7, -5, 15, 12, '#fffdf6'); fr(-6, -4, 13, 8, '#3a2a5a'); fr(-5, -1, 3, 4, '#ffd9bd'); fr(-1, 0, 3, 4, '#d98a4a'); fr(3, -1, 3, 4, '#ffd9bd'); fr(-3, -3, 1, 1, '#ffd84a'); fr(3, -3, 1, 1, '#ff7ab8'); ctx.restore(); }
};

/** 메모지: 위쪽 가운데. 처음 나올 때 붙고, 새로 적은 줄(+)은 잠깐 반짝 */
export function noteCard(N, mid, gy, T) {
  if (N.t0 == null) N.t0 = T; const rows = N.rows || [], q = Math.min(1, (T - N.t0) * 5), W = N.w || 124, rh = 12, H = 20 + rows.length * rh + (N.big != null ? 24 : 3), x = Math.round(mid - W / 2), y = Math.round(Math.max(3, gy - 68 - H) - (1 - q) * 14);
  ctx.save(); ctx.globalAlpha = q; fr(x + 2, y + 3, W, H, 'rgba(43,27,36,0.28)'); fr(x - 1, y - 1, W + 2, H + 2, LKP); fr(x, y, W, H, '#fffbe6'); for (let i = 0; i < W; i += 4) fr(x + i, y + 15, 2, 1, '#e8b8c8'); fr(x, y + H - 2, W, 2, '#efe2b8'); fr(mid - 12, y - 4, 24, 8, 'rgba(255,190,215,0.92)'); fr(mid - 12, y - 4, 24, 1, '#ffe4ef');
  fit(N.title, mid, y + 10, 8, W - 14, '#a8486a', 'center');
  rows.forEach((r, i) => { const Y = y + 23 + i * rh, m = r[1], nw = m === '+'; if (N.big != null) { fit(r[0], mid, Y + 1, 7.6, W - 12, '#8a7a80', 'center'); return; } if (nw) fr(x + 3, Y - 6, W - 6, 11, Math.floor(T * 4) % 2 ? '#fff0a0' : '#ffe88a');
    if (m === 'v') { pxLine(x + 7, Y, x + 9, Y + 3, '#3f9a4a', 2); pxLine(x + 9, Y + 3, x + 14, Y - 4, '#3f9a4a', 2); } else if (m === 'x') { pxLine(x + 7, Y - 3, x + 12, Y + 3, '#d8405a', 2); pxLine(x + 12, Y - 3, x + 7, Y + 3, '#d8405a', 2); } else if (nw) { fr(x + 9, Y - 3, 2, 7, '#d8405a'); fr(x + 7, Y - 1, 6, 2, '#d8405a'); } else if (m === 'o') pc(x + 10, Y, 2, '#e8a0b4'); else { fr(x + 7, Y - 3, 6, 6, '#b8a890'); fr(x + 8, Y - 2, 4, 4, '#fffbe6'); }
    const w = fit(r[0], x + 17, Y + 1, 7.6, W - 24, m === 'x' ? '#8f8086' : '#4a3a44', 'left'); if (m === 'x') { ctx.fillStyle = 'rgba(216,64,90,0.75)'; ctx.fillRect(x + 16, Y + 1.2, w + 2, 0.6); } });
  if (N.big != null) { const b = N.pop ? 1 + Math.max(0, 0.5 - (T - N.pop)) : 1; txt(N.big, mid, y + H - 13, 15 * b, N.bigCol || '#d8405a', '#ffffff'); }
  ctx.restore();
}
/** 칸보다 길면 글자를 줄여서 (돌려주는 값 = 쓴 폭) */
function fit(s, x, y, size, w, col, al) { ctx.font = `bold ${Math.round(size)}px ${FONT}`; const m = ctx.measureText(s).width, z = m > w ? size * w / m : size; txt(s, x, y, z, col, null, al); return Math.min(m, w); }

/** 허리까지 물에 잠긴 것 앞을 덮는 물결. 폭 = 2w */
function seaFoam(x, y, w, T) { x = Math.round(x); y = Math.round(y); for (let i = 0; i < 9; i++) fr(x - w, y - 7 + i, w * 2 + 1, 1, i % 3 ? '#14305a' : '#1c3f70'); for (let i = 0; i < (w * 2 + 1) / 3; i++) { const q = Math.sin(T * 7 + i * 1.7); fr(x - w + i * 3, y - 8 + q * 1.5, 3, 2, i % 3 ? '#ffffff' : '#a8d8ff'); } }

/** 이야기마다 쓰는 소품 */
export function cutProps(A, mid, gy, T) {
  const K = CUTK;
  if (A.folk) for (const f of A.folk) drawFolk(f.k, mid + f.x * K, gy + (f.y || 0), { v: f.v || 'f', flip: !!f.flip, bob: T + f.x, nb: 1 });
  if (A.band1) { const x = mid + A.band1.x * K, y = gy + A.band1.y; // 풍선이 머리띠를 낚아채 감
    half(x, y - 30, () => { fr(0, 16, 1, 34, '#9aa0aa'); E1(0, 0, 11, 13, LKP); E1(0, 0, 10, 12, '#b45cff'); E1(-4, -5, 3, 4, '#d8a8ff'); fr(-2, 13, 5, 3, LKP); fr(-1, 13, 3, 2, '#7a2fc0'); for (const d of [-4, 3]) { fr(d, -1, 2, 4, LKP); fr(d, -1, 1, 1, '#ffffff'); } fr(-2, 6, 5, 1, LKP); }); if (A.band1.on) band1At(x, y, Math.sin(T * 5) * 0.2); }
  if (A.mons) for (const m of A.mons) if (m.sea && T > m.t0 + 0.15) seaFoam(mid + m.x * K, gy + m.y, 33, T); // 물에서 솟은 물고기: 아랫배는 물속
  if (A.hus && A.hus.sea && !IS_V2) { const x = Math.round(mid + A.hus.x * K), y = gy + (A.hus.y || 0); seaFoam(x, y, 13, T); for (let i = 0; i < 4; i++) fr(x + 16 + i * 5 + Math.sin(T * 9 + i) * 2, y - 3 + (i % 2) * 3, 4, 1, '#7ab0dc'); } // V2 는 오빠를 바닥에 세워 그려서 물을 안 덮음
  if (A.hee) { const hx = mid + A.hee.x * K + (A.hee.shake ? Math.round(Math.sin(T * 50)) : 0), hy = gy + (A.hee.y || 0);
    if (A.hee.band) band1At(hx + (A.hee.dir === 'right' ? 0.5 : 0), hy - 17.5);
    if (A.hee.curtain) half(hx, hy, () => { // 탈의실 커튼을 어깨에 두름: 쇠고리까지 그대로
      const W = y => 11 + Math.round((y + 19) * 0.22) + (y > -16 ? 2 : 0); for (let y = -19; y <= 3; y++) fr(-W(y) - 1, y, W(y) * 2 + 3, 1, LKP); for (let y = -18; y <= 2; y++) for (let i = -W(y); i <= W(y); i++) { const f = (i + 60) % 6; fr(i, y, 1, 1, f < 2 ? '#d8507c' : f < 4 ? '#ff8fb0' : '#ffb0c8'); }
      for (let y = -15; y <= 2; y++) fr(1 + (y > -6 ? 1 : 0), y, 1, 1, '#a83a62'); fr(-W(2), 0, W(2) * 2 + 1, 1, '#ffe08a'); for (let i = -9; i <= 9; i += 6) { pc(i, -19, 2, LKP); pc(i, -19, 1, '#ffd84a'); } }); }
  if (A.hus && A.hus.pink) { const x = Math.round(mid + A.hus.x * K) - 9; pxLine(x, gy - 4, x - 9, gy - 47, LKP, 2); pxLine(x, gy - 4, x - 9, gy - 47, '#ff7ab8', 1); half(x, gy - 9, () => { fr(-3, -6, 7, 16, LKP); fr(-2, -5, 5, 14, '#ffd0e4'); pc(6, 0, 4, LKP); pc(6, 0, 3, '#ff9fcf'); fr(6, 0, 1, 1, '#ffffff'); }); pxLine(x - 9, gy - 47, x - 12, gy - 30, '#e8e8f0'); half(x - 13, gy - 27, () => { fr(-7, -4, 15, 10, LKP); fr(-6, -3, 13, 8, '#ffffff'); fr(-6, -3, 13, 2, '#e8414f'); fr(-3, 1, 7, 1, '#8a7a80'); fr(-3, 3, 5, 1, '#8a7a80'); }); } // 가격표가 그대로 달림
  if (A.bori && A.bori.hold && A.bori.x < 400 && HOLD[A.bori.hold]) { const f = A.bori.face || 1, run = A.bori.pose === 'run'; half(mid + A.bori.x * K + f * (run ? 9 : 6.5), gy + (A.bori.y || 2) - (run ? 5 : 5.5) - (A.bori.jump ? Math.round(Math.abs(Math.sin(T * 9)) * 5) : 0), HOLD[A.bori.hold]); }
  if (A.worm4 && A.hus) half(mid + A.hus.x * K - 13, gy + 3, () => { // 뚜껑을 연 지렁이 통
    for (let i = 0; i < 3; i++) { const bx = -5 + i * 5, s = Math.sin(T * 6 + i * 2); for (let k = 0; k < 7; k++) { const px = bx + Math.sin(k * 0.8 + T * 5 + i) * 2 + s * k * 0.25; fr(px - 1, -8 - k * 1.6, 4, 3, LKP); } for (let k = 0; k < 7; k++) { const px = bx + Math.sin(k * 0.8 + T * 5 + i) * 2 + s * k * 0.25; fr(px, -8 - k * 1.6, 2, 2, k % 3 === 1 ? '#c86a7a' : '#f0a0a8'); } }
    fr(-10, -8, 21, 10, LKP); fr(-9, -7, 19, 8, '#6fb8ff'); fr(-9, -7, 19, 2, '#a8d8ff'); fr(-6, -3, 12, 3, '#ffffff'); fr(-4, -2, 6, 1, '#e8606e'); });
  if (A.btn4) { const p = Math.min(1, (T - A.btn4.t0) / 0.32), x0 = mid + 24 * K, x1 = mid - 50 * K, x = x0 + (x1 - x0) * p, y = gy - 8 - Math.sin(p * 3.14) * 16 - p * 16; if (p < 1) { for (let i = 1; i < 5; i++) fr(x + i * 4, y + i * 0.6, 3, 1, '#ffffff'); half(x, y, () => { pc(0, 0, 4, LKP); pc(0, 0, 3, '#f4e6d0'); fr(-1, 0, 1, 1, LKP); fr(1, 0, 1, 1, LKP); }); } else { const q = T - A.btn4.t0 - 0.32; if (q < 0.7) for (let i = 0; i < 8; i++) { const a = i * 0.785, r = 5 + q * 26; fr(x1 + Math.cos(a) * r, gy - 24 + Math.sin(a) * r, 2, 2, i % 2 ? '#ffd84a' : '#ffffff'); } half(x1 + 5, gy + 5, () => { pc(0, 0, 4, LKP); pc(0, 0, 3, '#f4e6d0'); fr(-1, 0, 1, 1, LKP); fr(1, 0, 1, 1, LKP); }); } }
  if (A.fall7) { const x0 = mid + 62 * K; for (let i = 0; i < 13; i++) { // 냉동실에서 쏟아지는 언 생선. 맨 밑에 만두 봉지
    const t = Math.max(0, T - A.fall7.t0 - i * 0.05), q = Math.min(1, t / 0.4), lay = Math.floor(i / 5), tx = mid + (20 + (i % 5) * 13 + (lay % 2) * 6) * K, ty = gy + 12 - lay * 5, x = x0 + (tx - x0) * q, y = gy - 58 + (ty - gy + 58) * q * q - (t > 0.4 && t < 0.7 ? Math.sin((t - 0.4) / 0.3 * 3.14) * 5 : 0); if (t <= 0) continue;
    half(x, y, () => { if (!i) { fr(-9, -6, 19, 13, LKP); fr(-8, -5, 17, 11, '#ffd84a'); fr(-8, -5, 17, 3, '#e8606e'); pc(-3, 2, 3, '#fffaf0'); pc(4, 2, 3, '#fffaf0'); fr(-4, 1, 1, 1, LKP); fr(3, 1, 1, 1, LKP); return; } const c = ['#b9c8d8', '#8fa4b8', '#ffb0b8', '#c8b088'][i % 4]; for (let k = -11; k <= 8; k++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - ((k + 2) / 9.5) ** 2)) * 5); if (h >= 0 && k > -12) fr(k, -h - 1, 1, h * 2 + 2, LKP); } for (let k = -10; k <= 7; k++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - ((k + 2) / 9.5) ** 2)) * 5) - 1; if (h > 0) { fr(k, -h, 1, h * 2, c); fr(k, h - 1, 1, 1, '#eef4fa'); } } fr(7, -4, 5, 8, LKP); fr(8, -3, 3, 2, c); fr(8, 1, 3, 2, c); fr(-9, -2, 2, 2, '#ffffff'); fr(-8, -2, 1, 2, LKP); fr(-3, -3, 4, 1, '#eaf8ff'); }, (scat(i, 5) - 0.5) * 0.9 * q); } }
  if (A.think7 && A.hee) { const x = Math.round(mid + 2), y = gy - 72, hx = mid + A.hee.x * K; for (const [k, r] of [[0.15, 2], [0.45, 3], [0.8, 4]]) { const px = hx + (x - 20 - hx) * k, py = gy - 26 + (y + 24 - gy + 26) * k; pc(px, py, r + 1, LKP); pc(px, py, r, '#ffffff'); } // 희수 머릿속: 우럭 방 · 만두 방
    for (const g of [1, 0]) for (const [dx, dy, rx, ry] of [[0, 0, 44, 25], [-32, 6, 20, 16], [32, 6, 20, 16], [-18, -14, 22, 16], [20, -15, 22, 16]]) E1(x + dx, y + dy, rx + g, ry + g, g ? LKP : '#ffffff');
    for (const [d, c, c2] of /** @type {[number, string, string][]} */ ([[-1, '#d8ecff', '#6fa8d8'], [1, '#ffe4ec', '#e8809a']])) { const X = x + d * 18; fr(X - 16, y - 18, 32, 34, LKP); fr(X - 15, y - 17, 30, 32, c); fr(X - 15, y - 17, 30, 3, c2); fr(X - 12, y + 8, 24, 5, c2); fr(X - 12, y + 6, 24, 3, '#ffffff'); }
    half(x - 18, y + 1, () => { for (let k = -14; k <= 10; k++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - ((k + 2) / 12.5) ** 2)) * 8); fr(k, -h - 1, 1, h * 2 + 2, LKP); if (h > 1) { fr(k, -h, 1, h * 2, '#8a7a68'); fr(k, h - 3, 1, 3, '#e8dcc8'); } } fr(10, -6, 7, 12, LKP); fr(11, -5, 5, 4, '#8a7a68'); fr(11, 1, 5, 4, '#8a7a68'); fr(-9, -1, 4, 1, LKP); }); half(x + 18, y + 1, () => { E1(0, 0, 12, 8, LKP); E1(0, 0, 11, 7, '#fff6e6'); for (let i = -6; i <= 6; i += 4) fr(i, -7, 2, 3, '#e8d4b8'); fr(-5, 0, 3, 1, LKP); fr(3, 0, 3, 1, LKP); fr(-1, 2, 2, 1, '#e8606e'); });
    for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const p = (T * 0.4 + i * 0.5 + (d > 0 ? 0.2 : 0)) % 1; ctx.globalAlpha = 1 - p; const zx = x + d * 18 + 7 + p * 4, zy = y - 6 - p * 8; fr(zx, zy, 3, 1, '#7a8ab8'); fr(zx + 1, zy + 1, 1, 1, '#7a8ab8'); fr(zx, zy + 2, 3, 1, '#7a8ab8'); ctx.globalAlpha = 1; } }
  if (A.ride8) { const x = Math.round(mid + A.ride8.x * K), y = gy + 17; E1(x, y + 1, 32, 4, 'rgba(43,27,36,0.28)'); // 우리 차: 창문 밖으로 길쭉한 선물 상자가 삐져나옴
    half(x, y, () => { fr(-34, -46, 60, 24, LKP); fr(-32, -44, 56, 22, '#3a78c0'); fr(-32, -44, 56, 3, '#6fa8e0'); fr(-29, -39, 24, 17, LKP); fr(-28, -38, 22, 15, '#cfeaff'); fr(-1, -39, 22, 17, LKP); fr(0, -38, 20, 15, '#cfeaff'); fr(-26, -36, 4, 8, '#ffffff'); fr(2, -36, 3, 8, '#ffffff'); });
    ctx.save(); ctx.translate(x + 4, y - 14); ctx.rotate(0.98); ctx.scale(0.5, 0.5); fr(-13, -104, 26, 122, LKP); fr(-11, -102, 22, 118, '#e8606e'); fr(-2, -102, 4, 118, '#ffd84a'); fr(-11, -74, 22, 4, '#ffd84a'); pc(-6, -76, 5, '#ffd84a'); pc(6, -76, 5, '#ffd84a'); fr(-9, -52, 18, 22, '#fff6e0'); for (let i = 0; i < 3; i++) fr(-6, -48 + i * 6, 12, 2, LKP); ctx.restore(); half(x, y, () => { fr(-56, -24, 112, 22, LKP); fr(-54, -22, 108, 18, '#3a78c0'); fr(-54, -22, 108, 3, '#6fa8e0'); fr(-54, -9, 108, 4, '#2a5a98'); fr(-3, -22, 1, 17, '#2a5a98'); fr(4, -17, 7, 2, LKP); fr(-26, -17, 7, 2, LKP); fr(48, -19, 6, 6, '#fff2b0'); fr(-54, -19, 5, 6, '#ff5a5a'); for (const d of [-32, 32]) { pc(d, -3, 10, LKP); pc(d, -3, 6, '#8a919e'); pc(d, -3, 3, '#cfd6e0'); } }); }
  if (A.awn6) { // 런던 가게 처마 밑: 줄무늬 차양과 김 나는 피쉬 앤 칩스
    const x0 = Math.round(mid - 70 * K), x1 = Math.round(mid + 44 * K), y = gy - 40; for (const x of [x0 + 2, x1 - 4]) { fr(x, y + 8, 3, 33, LKP); fr(x + 1, y + 8, 1, 32, '#8a5a3a'); }
    fr(x0 - 3, y - 7, x1 - x0 + 6, 15, LKP); for (let x = x0 - 2, i = 0; x < x1 + 2; x += 7, i++) { const w = Math.min(7, x1 + 2 - x); fr(x, y - 6, w, 11, i % 2 ? '#fff6e6' : '#2f6a5a'); fr(x + 1, y + 5, Math.max(0, w - 2), 2, i % 2 ? '#fff6e6' : '#2f6a5a'); } fr(x0 - 2, y - 6, x1 - x0 + 4, 1, 'rgba(255,255,255,0.35)');
    half(mid - 2 * K, gy + 5, () => { fr(-15, -7, 31, 10, LKP); for (let i = 0; i < 6; i++) { fr(-13 + i * 3, -14 + (i * 5) % 4, 3, 9, LKP); fr(-12 + i * 3, -13 + (i * 5) % 4, 2, 8, '#ffd45a'); } fr(3, -13, 12, 8, LKP); fr(4, -12, 10, 6, '#d99038'); fr(5, -11, 5, 1, '#f4c070'); fr(-14, -6, 29, 8, '#f4ead8'); for (let i = 0; i < 4; i++) fr(-12 + i * 7, -4, 4, 1, '#b8aca0'); });
    for (let i = 0; i < 3; i++) { const p = (T * 0.55 + i / 3) % 1; ctx.globalAlpha = 0.75 * (1 - p); fr(mid - 2 * K - 5 + i * 5 + Math.sin(T * 3 + i) * 1.5, gy - 4 - p * 16, 2, 3, '#ffffff'); } ctx.globalAlpha = 1; }
  if (A.bundle8) { const y = gy - 27 + Math.round(Math.sin(T * 2.2) * 2); half(mid + A.bundle8.x * K, y, () => { for (let i = 8; i >= 0; i--) { const dx = Math.round((scat(i) - 0.5) * 5), Y = i * 3 - 14; fr(-17 + dx, Y - 8, 35, 18, LKP); fr(-16 + dx, Y - 7, 33, 16, i % 3 ? '#fffaf0' : '#f4e6cc'); fr(-16 + dx, Y + 7, 33, 2, '#dccdb0'); if (!i) { pxLine(-16 + dx, Y - 7, dx, Y + 2, '#d8c8b0'); pxLine(16 + dx, Y - 7, dx, Y + 2, '#d8c8b0'); fr(-3 + dx, Y - 1, 6, 5, '#e8414f'); } } fr(8, -23, 4, 43, LKP); fr(9, -23, 2, 43, '#c8d84a'); }); if (Math.floor(T * 3) % 2) { const x = Math.round(mid + A.bundle8.x * K + 12); fr(x, y - 14, 1, 5, '#ffe88a'); fr(x - 2, y - 12, 5, 1, '#ffe88a'); } }
}

// ---------- 사진 ----------
const sky = (x, y, w, h, a, b) => { for (let i = 0; i < h; i += 2) fr(x, y + i, w, 2, mixHex(a, b, i / h)); };
/** 1장 콧구멍 · 3장 새치기 · 4장 단추 · 6장 희수만 큰 인생샷 · 8장 해돋이 가족사진 */
export const PHOTO1 = {
  nose1(x, y, w, h) { // 바닥에 떨어진 폰이 올려다본 퍼레이드 대왕
    sky(x, y, w, h, '#3a1f5a', '#b45cff'); const X = x + w * 0.54, Y = y + h * 0.46; for (let i = 0; i < 26; i++) fr(x + scat(i) * w, y + scat(i, 1) * h, 3, 2, ['#ff7ab8', '#ffd84a', '#6fb8ff', '#ffffff'][i % 4]);
    for (const [d, c] of /** @type {[number, string][]} */ ([[-1, '#ff7ab8'], [1, '#6fb8ff']])) for (const [q, z, r] of [[0.36, -0.28, 13], [0.44, -0.02, 14], [0.4, 0.24, 11]]) { E1(X + d * w * q, Y + h * z, r + 1, r + 1, LKP); E1(X + d * w * q, Y + h * z, r, r, z > -0.1 && z < 0.1 ? '#ffd84a' : c); } E1(X, Y, w * 0.4, h * 0.62, LKP); E1(X, Y, w * 0.39, h * 0.6, '#ffe6d8'); for (const d of [-1, 1]) { E1(X + d * w * 0.24, Y + h * 0.2, 7, 5, '#ffb0b8'); E1(X + d * w * 0.17, Y - h * 0.4, 5, 2, LKP); } E1(X, Y + h * 0.36, w * 0.17, 5, LKP); E1(X, Y + h * 0.37, w * 0.15, 4, '#e8606e');
    E1(X, Y, 18, 15, LKP); E1(X, Y, 17, 14, '#e8414f'); E1(X - 6, Y - 6, 5, 3, '#ff8a90'); for (const d of [-1, 1]) { E1(X + d * 7, Y + 6, 5, 4, LKP); E1(X + d * 7, Y + 7, 3, 2, '#5a1a2a'); }
    big10(heeSet(null).down[0], x + w * 0.06, y + h + 9, 1.9); big10(boriSpr('sitT'), x + w * 0.95, y + h + 8, 1.7); },
  cut3(x, y, w, h) { // 셋이 섰는데 한가운데에 모르는 아저씨
    sky(x, y, w, h * 0.7, '#8fd0f4', '#e4f4ff'); fr(x, y + h * 0.34, w, h * 0.4, '#d8cfc4'); for (let i = 0; i < 6; i++) { fr(x + 4 + i * w / 6, y + h * 0.4, w / 6 - 7, h * 0.34, '#8a7a78'); fr(x + 4 + i * w / 6, y + h * 0.4, w / 6 - 7, 3, '#e8414f'); } fr(x, y + h * 0.74, w, h, '#c8948a');
    big10(heeSet(null).down[0], x + 3, y + h + 6, 1.9); big10(husSpr(), x + w - 3, y + h + 6, 2); big10(boriSpr('sitT'), x + w * 0.24, y + h + 5, 1.2); const s = bossSpr('cutter'), k = h * 1.02 / s.H; big10(s, x + w * 0.52, y + h + 5, k); },
  btn4(x, y, w, h) { // 팅! 하고 단추가 날아간 순간: 희수가 제일 크게 웃음
    sky(x, y, w, h, '#f4eef8', '#e0d8ec'); fr(x, y + h * 0.8, w, h, '#d8ccd8'); E1(x + w * 0.5, y + h * 0.1, w * 0.4, 8, '#ffffff'); const H = heeSet(WEDLOOK).down[0], X = x + w * 0.33, Y = y + h + 4, k = 2.15; big10(tuxP(), x + w * 0.72, Y, k); eyes10(x + w * 0.72, Y, k); big10(H, X, Y, k); const Q = k / 2, ox = X - 14 * Q, oy = Y - 42 * Q; for (const e of [7, 16]) { fr(ox + e * Q - 1, oy + 11 * Q - 1, 5 * Q + 2, 6 * Q + 2, '#ffdcc2'); pxLine(ox + (e + 0.4) * Q, oy + 15 * Q, ox + (e + 2.4) * Q, oy + 13 * Q, LKP); pxLine(ox + (e + 2.4) * Q, oy + 13 * Q, ox + (e + 4.4) * Q, oy + 15 * Q, LKP); } // 눈이 ^^ 가 되게 웃음
    fr(X - 4, Y - 11.8 * k, 9, 1, LKP); fr(X - 4, Y - 11.8 * k + 1, 9, 2, '#ffffff'); fr(X - 3, Y - 11.8 * k + 3, 7, 1, '#e8606e'); fr(X - 2, Y - 11.8 * k + 4, 5, 1, LKP); fr(X - 5, Y - 11.8 * k, 1, 2, LKP); fr(X + 5, Y - 11.8 * k, 1, 2, LKP); const bx = x + w * 0.52, by = y + h * 0.3; for (let i = 0; i < 4; i++) fr(bx + 8 + i * 5, by + 5 + i * 5, 4, 1, '#b8a8c0'); pc(bx, by, 5, LKP); pc(bx, by, 4, '#fff0d0'); fr(bx - 2, by - 1, 1, 2, LKP); fr(bx + 1, by - 1, 1, 2, LKP); for (let i = 0; i < 6; i++) { const a = i * 1.05; fr(bx + Math.cos(a) * 9, by + Math.sin(a) * 9, 2, 2, '#ffd84a'); } big10(boriSpr('sitT'), x + w * 0.52, y + h + 3, 1.3); },
  paris6(x, y, w, h) { // 에펠탑도 발도 없고 희수 얼굴만
    sky(x, y, w, h, '#f29ab0', '#ffd8a8'); fr(x + w * 0.86, y + h * 0.12, 3, h, '#8a5a4a'); fr(x + w * 0.82, y + h * 0.08, 11, 7, '#ffe8a0'); ctx.save(); ctx.translate(x + w * 0.44, y + h * 1.02); ctx.rotate(0.13); big10(heeSet(null).down[0], 0, 44, 4.6); ctx.restore(); },
  sun8(x, y, w, h, T) { // 해돋이 앞 온 가족. 찍어 준 오빠는 낚싯대 끝만
    sky(x, y, w, h * 0.72, '#5a4a8a', '#ffb878'); const sy = y + h * 0.56; pc(x + w * 0.5, sy, 15, '#ffd070'); pc(x + w * 0.5, sy, 12, '#fff0b0'); fr(x, sy + 3, w, h * 0.22, '#5a4a88'); for (let i = 0; i < 6; i++) fr(x + w * 0.5 - 14 + i * 2, sy + 5 + i * 2, 28 - i * 4, 1, '#ffd9a0'); fr(x, y + h * 0.78, w, h, '#e0c08a'); const Y = y + h + 5, k = 1.55;
    big10(momSpr(), x + w * 0.18, Y, k); big10(papaSpr(), x + w * 0.42, Y, k); big10(heeSet(null).down[0], x + w * 0.74, Y, k); big10(boriSpr('sitT'), x + w * 0.58, Y - 1, 1.3); pxLine(x + w * 0.9, y + h, x + w * 0.99, y + 10, '#3a3a46', 2); pxLine(x + w * 0.99, y + 10, x + w * 0.97, y + 34, '#e8e8f0'); drawFloatP(x + w * 0.97, y + 36); }
};
function drawFloatP(x, y) { fr(x - 2, y - 2, 4, 4, '#e8414f'); fr(x - 2, y + 2, 4, 3, '#ffffff'); }
