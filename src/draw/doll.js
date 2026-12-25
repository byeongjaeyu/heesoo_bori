// ===================== 뜨개 인형 희수 · 보리 (12/25, 꾸미기 h_doll · b_doll) =====================
// 도트가 아니라 털실: 모양마다 V자 코를 줄줄이 떠서 채우고, 머리카락은 꼬인 실 가닥, 눈은 까만 구슬.
// 카툰(draw/cartoon.js)처럼 희수 28×42 · 보리 24×24 / 30×20 칸 좌표를 그대로 쓰되 한 칸을 DOLL_Z 배로 잘게 그림.
import { mkCanvas } from './sprite.js';
import { shadeHex } from '../core/util.js';

export const DOLL_Z = 4;
const YLINE = '#4a2f2a';

function yarnPen(W, H) {
  const c = mkCanvas(W * DOLL_Z, H * DOLL_Z), g = c.getContext('2d'); g.scale(DOLL_Z, DOLL_Z); g.lineCap = g.lineJoin = 'round';
  /** 점들 사이를 둥글게 잇는 닫힌 모양 */
  const trace = pts => { const n = pts.length, mid = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2], m0 = mid(0); g.beginPath(); g.moveTo(m0[0], m0[1]); for (let i = 1; i <= n; i++) { const m = mid(i); g.quadraticCurveTo(pts[i % n][0], pts[i % n][1], m[0], m[1]); } g.closePath(); };
  const el = (x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); };
  /** 뜨개질한 면. how = 모양을 그리는 함수, col = 털실 색(또는 줄 번호 → 색), o.bare = 테두리 없이(보리 주둥이 — 얼굴 안쪽엔 검은 선 없음) */
  const knit = (how, box, col, o = {}) => {
    const [x0, y0, x1, y1] = box, C = i => typeof col === 'function' ? col(i) : col, sw = o.st || 2, sh = o.row || 1.5;
    if (!o.bare) { how(); g.strokeStyle = YLINE; g.lineWidth = 1.5; g.stroke(); } how(); g.fillStyle = shadeHex(C(0), -0.24); g.fill();
    g.save(); how(); g.clip();
    for (let y = y0, i = 0; y < y1 + sh; y += sh, i++) { const k = C(i), dk = shadeHex(k, -0.24), lt = shadeHex(k, 0.2); g.fillStyle = dk; g.fillRect(x0 - 1, y - 0.3, x1 - x0 + 2, sh + 0.1); for (let x = x0 - (o.off || 0); x < x1 + sw; x += sw) for (const m of [-1, 1]) { g.fillStyle = k; el(x + m * sw * 0.24, y + sh * 0.42, sw * 0.2, sh * 0.68, m * -0.5); g.fill(); g.fillStyle = lt; el(x + m * sw * 0.26, y + sh * 0.25, sw * 0.07, sh * 0.3, m * -0.5); g.fill(); } }
    // 솜이 든 것처럼 가장자리는 어둡게
    const G2 = g.createRadialGradient((x0 + x1) / 2 - (x1 - x0) * 0.12, (y0 + y1) / 2 - (y1 - y0) * 0.15, 0, (x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) * 0.62); G2.addColorStop(0, 'rgba(255,255,255,0.16)'); G2.addColorStop(0.55, 'rgba(255,255,255,0)'); G2.addColorStop(1, 'rgba(60,20,30,0.3)'); g.fillStyle = G2; g.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 3); g.restore();
  };
  const poly = pts => () => trace(pts), oval = (x, y, rx, ry, rot) => () => el(x, y, rx, ry, rot), bx = (x, y, rx, ry) => [x - rx, y - ry, x + rx, y + ry];
  const ball = (x, y, rx, ry, col, o) => knit(oval(x, y, rx, ry || rx, o && o.rot), bx(x, y, Math.max(rx, ry || rx), Math.max(rx, ry || rx)), col, o);
  const path = pts => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], e = i === pts.length - 2; g.quadraticCurveTo(a[0], a[1], e ? b[0] : (a[0] + b[0]) / 2, e ? b[1] : (a[1] + b[1]) / 2); } if (pts.length === 2) g.lineTo(pts[1][0], pts[1][1]); };
  const line = (pts, w, col) => { path(pts); g.strokeStyle = col || YLINE; g.lineWidth = w; g.stroke(); };
  /** 꼬인 털실 한 가닥 */
  const yarn = (pts, w, col) => {
    line(pts, w + 0.8, YLINE); line(pts, w, col); const P = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3)); for (let j = 0; j < n; j++) P.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, Math.atan2(b[1] - a[1], b[0] - a[0])]); }
    g.save(); path(pts); g.lineWidth = w; for (let i = 2; i < P.length - 1; i += 4) { const [x, y, a] = P[i], dx = Math.cos(a + 0.95) * w * 0.42, dy = Math.sin(a + 0.95) * w * 0.42; g.strokeStyle = shadeHex(col, -0.3); g.lineWidth = 0.34; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke(); g.strokeStyle = shadeHex(col, 0.28); g.lineWidth = 0.24; g.beginPath(); g.moveTo(x - dx * 0.5 + 0.34, y - dy * 0.5); g.lineTo(x + dx * 0.5 + 0.34, y + dy * 0.5); g.stroke(); } g.restore();
  };
  const dot = (x, y, rx, ry, col) => { el(x, y, rx, ry == null ? rx : ry); g.fillStyle = col; g.fill(); };
  /** 까만 구슬 눈 */
  const bead = (x, y, k) => { dot(x, y, 1.35 * k, 1.5 * k, '#1b1418'); dot(x - 0.4 * k, y - 0.55 * k, 0.5 * k, 0.55 * k, '#ffffff'); dot(x + 0.5 * k, y + 0.55 * k, 0.25 * k, 0.25 * k, '#8d7f86'); };
  /** 볼에 붙인 펠트 */
  const felt = (x, y, rx, ry) => { dot(x, y, rx, ry, '#ff9aae'); g.setLineDash([0.45, 0.55]); el(x, y, rx * 0.72, ry * 0.66); g.strokeStyle = '#fff0f3'; g.lineWidth = 0.24; g.stroke(); g.setLineDash([]); };
  /** 털 방울 */
  const pom = (x, y, rad, col) => { dot(x, y, rad + 0.55, null, YLINE); dot(x, y, rad, null, shadeHex(col, -0.16)); for (let i = 0; i < 34; i++) { const a = i * 2.4, d = rad * Math.sqrt((i + 0.5) / 34); line([[x + Math.cos(a) * d * 0.62, y + Math.sin(a) * d * 0.62], [x + Math.cos(a) * d, y + Math.sin(a) * d]], 0.42, i % 3 ? col : shadeHex(col, 0.35)); } };
  return { c, g, knit, poly, oval, ball, line, yarn, dot, bead, felt, pom };
}
const DOL = { skin: '#ffd9bd', A: '#f4ead6', B: '#e0525e', C: '#3f8f9c', M: '#f2b544', S: '#7a5bb0' };

/** 희수 한 장. H = 털실 머리색 */
export function dollPaint(H, dir, fr) {
  const { c, knit, poly, ball, line, yarn, dot, bead, felt, pom } = yarnPen(28, 42), side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const { skin, A, B, C, M } = DOL, MIR = [1, -1], X = (x, m) => 14 + (x - 14) * m, str = i => i % 4 < 2 ? A : B;
  // ---- 뒤로 내려온 실 머리 ----
  const hang = [[4.6, 26.4], [6.4, 27.6], [8.3, 26.8]];
  if (side) for (const [i, x] of [4.4, 6.2, 8, 9.8].entries()) yarn([[8 + i * 0.6, 8], [x + 0.4, 14], [x - 0.3, 20], [x - walk * 0.5, 26.6 + (i % 2)]], 1.9, H);
  else if (!back) for (const m of MIR) for (const [x, y] of hang) yarn([[X(x + 1.4, m), 9], [X(x, m), 15], [X(x + 0.2, m), 21], [X(x - 0.4, m), y]], 1.9, H);
  // ---- 다리 · 털신 ----
  const leg = (x0, y0, x1, y1) => { yarn([[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], 2.4, skin); }, boot = (x, y, sv) => { ball(x + (sv ? 0.7 : 0), y, sv ? 2.7 : 2.15, 1.65, C, { row: 1.1, st: 1.5 }); line([[x - 1.7, y - 1.3], [x + (sv ? 1.6 : 1.7), y - 1.3]], 0.75, A); };
  if (side) { if (!walk) { leg(12.4, 34, 12.2, 37.6); boot(12, 39.3, true); leg(14.6, 34, 14.6, 37.6); boot(14.4, 39.3, true); } else { leg(13.4, 34, 13.2 - 3.4 * walk, 37.4); boot(13 - 3.7 * walk, 39.2, true); leg(13.8, 34, 13.8 + 3.4 * walk, 36.6); boot(13.8 + 3.7 * walk, 38.3, true); } }
  else { const lu = fr === 1 && !ph ? 1.9 : 0, ru = fr === 2 ? 1.9 : 0; leg(11, 34, 10.8, 37.6 - lu); leg(17, 34, 17.2, 37.6 - ru); boot(10.6, 39.3 - lu); boot(17.4, 39.3 - ru); }
  // ---- 치마 · 줄무늬 스웨터 ----
  const sk = side ? [[10, 28.6], [14, 28.2], [18, 28.6], [20.6, 34], [19.6, 36], [14, 36.4], [8.4, 36], [7.6, 34]] : [[9, 28.4], [14, 28], [19, 28.4], [22.8, 34], [21.6, 36], [14, 36.6], [6.4, 36], [5.2, 34]];
  knit(poly(sk), [5, 28, 23, 37], M); for (let i = 0; i < 6; i++) { const x = (side ? 8.6 : 6.6) + i * (side ? 2.2 : 3); line([[x, 34.6], [x + 0.9, 35.5], [x + 1.8, 34.6]], 0.55, A); } // 밑단 흰 실
  knit(poly(side ? [[10.6, 22.6], [14, 22], [17.6, 22.6], [18.6, 27], [18, 31], [14, 31.4], [10, 31], [9.6, 27]] : [[8.6, 22.6], [14, 22], [19.4, 22.6], [20.6, 27], [19.6, 31], [14, 31.5], [8.4, 31], [7.4, 27]]), [7, 22, 21, 32], str);
  if (!side && !back) { dot(14, 26.6, 1.25, null, YLINE); dot(14, 26.6, 0.95, null, C); dot(13.7, 26.4, 0.2, null, '#ffffff'); dot(14.3, 26.8, 0.2, null, '#ffffff'); } // 단추
  if (back) { line([[14, 22.6], [14, 31]], 0.45, YLINE); for (let y = 23.4; y < 31; y += 1.4) line([[13.2, y], [14.8, y + 0.5]], 0.4, A); } // 솜 넣고 꿰맨 자리
  // ---- 팔 ----
  const sleeve = pts => { yarn(pts, 3, B); }, mitt = (x, y) => { ball(x, y, 1.7, 1.7, C, { row: 1.1, st: 1.5 }); line([[x - 1.3, y - 1.3], [x + 1.3, y - 1.3]], 0.7, A); };
  if (side) { const o = walk * 3; sleeve([[13.8, 24.6], [13.8 + o * 0.5, 27.6], [13.8 + o, 30]]); mitt(13.8 + o, 32); }
  else if (ph) { for (const m of MIR) { sleeve([[X(8.6, m), 24.6], [X(5.4, m), 27.4], [X(9.4, m), 29.6]]); } knit(poly([[10.6, 25], [14, 24.8], [17.4, 25], [17.4, 28], [17.4, 31], [14, 31.2], [10.6, 31], [10.6, 28]]), [10, 24, 18, 32], fr ? '#9fd6ff' : '#8ccaf2', { row: 1.2, st: 1.6 }); for (const m of MIR) mitt(X(10.2, m), 29.8); }
  else for (const m of MIR) { const sw = walk * m; sleeve([[X(8.6, m), 24.4], [X(5.8, m), 27 - sw * 0.4], [X(5, m), 30 - sw]]); mitt(X(5, m), 32 - sw); }
  // ---- 머리 ----
  const cap = i => i % 4 < 2 ? B : A;
  if (back) {
    ball(14, 13.4, 9.4, 9, H); for (const x of [5.4, 7.6, 9.8, 12, 14.2, 16.4, 18.6, 20.8, 22.8]) yarn([[14 + (x - 14) * 0.6, 9], [x, 15], [x + (x < 14 ? -0.2 : 0.2), 21], [x + (x < 14 ? -0.6 : 0.6), 26.6 + (Math.round(x * 5) % 2)]], 2.1, H);
  } else if (side) {
    ball(14.4, 14, 8.8, 8.4, skin); dot(23, 16.6, 0.95, 0.9, YLINE); dot(22.7, 16.6, 0.8, 0.75, skin);
    bead(19, 15.8, 1); felt(17.4, 19.2, 1.35, 0.85); line([[19.6, 19.5], [20.7, 19.9], [21.6, 19.1]], 0.5, '#b03a4e');
    for (const [i, x] of [5.2, 7, 8.8, 10.6].entries()) yarn([[12, 6.6], [x + 0.8, 11], [x, 16], [x + 0.2, 20.6 + (i % 2)]], 2, H); yarn([[14, 7], [13.6, 11], [12.6, 15.4], [12.4, 19]], 1.9, H);
    for (const [a, b] of [[15, 14.4], [17.4, 17], [19.8, 19.8]]) yarn([[a, 8], [a - 0.1, 10.6], [b, 12.6]], 1.8, H);
  } else {
    ball(14, 14, 9, 8.5, skin);
    if (ph) for (const m of MIR) line([[X(8.6, m), 15.8], [X(10, m), 16.8], [X(11.4, m), 15.8]], 0.75, '#1b1418'); else for (const m of MIR) { bead(X(9.8, m), 15.9, 1.08); }
    for (const m of MIR) felt(X(7.4, m), 18.9, 1.45, 0.9); if (ph && fr) dot(14, 19.4, 0.7, 0.85, '#b03a4e'); else line([[12.7, 19], [13.4, 19.7], [14.6, 19.7], [15.3, 19]], 0.5, '#b03a4e');
    for (const m of MIR) { yarn([[X(9, m), 7], [X(5.6, m), 11], [X(5, m), 16], [X(5.3, m), 21.4]], 2, H); }
    for (const [a, b] of [[8, 7.6], [10.4, 10], [12.8, 12.6], [15.2, 15.4], [17.6, 18], [20, 20.4]]) yarn([[a, 7.6], [a, 10.4], [b, 12.7]], 1.95, H);
  }
  // ---- 털모자 + 방울 ----
  knit(poly([[5, 8.6], [5.4, 5.4], [9.4, 1.9], [14, 1.2], [18.6, 1.9], [22.6, 5.4], [23, 8.6], [14, 9.4]]), [4, 1, 24, 10], cap);
  knit(poly([[4.2, 7.6], [9, 7.9], [14, 8], [19, 7.9], [23.8, 7.6], [24.4, 9.4], [23.6, 10.8], [14, 11.4], [4.4, 10.8], [3.6, 9.4]]), [3, 7.2, 25, 11.4], A, { st: 1.6, row: 4.4 }); // 접힌 밑단 (세로 골)
  pom(side ? 12.4 : 14, 2.5, 1.75, A);
  if (!back) line([[20.6, 31], [22.6, 32.4], [21.8, 34.2], [23.6, 35.4]], 0.62, B); // 풀린 실 한 올
  return c;
}

/** 보리 한 장. 다리는 솜 넣은 짧은 원통, 꼬리는 실타래 */
export function dollBoriPaint(kind) {
  const run = kind === 'runA' || kind === 'runB', A1 = kind === 'runA', T = kind === 'sitT', { c, g, knit, poly, ball, line, yarn, dot, bead, felt } = yarnPen(run ? 30 : 24, run ? 20 : 24);
  const F = '#e08a34', m = '#fbeedd', { A, B, C } = DOL, MIR = [1, -1], X = (x, k) => 12 + (x - 12) * k;
  const coil = (x, y, rad) => { ball(x, y, rad, rad, F, { row: 1.2, st: 1.6 }); g.strokeStyle = '#a85a1c'; g.lineWidth = 0.4; for (const [a, b, q] of [[0.6, 4.6, 0.68], [2, 5.8, 0.36]]) { g.beginPath(); g.arc(x, y, rad * q, a, b); g.stroke(); } };
  const ear = (pts, bb) => { knit(poly(pts), bb, F, { row: 1.2, st: 1.6 }); const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; dot(cx, cy + 0.7, 0.9, 1.1, '#9c5418'); };
  if (!run) {
    coil(20.4, T ? 15.4 : 16.4, 2.5);
    ball(12, 17.2, 6.6, 4.8, F); ball(12, 18.2, 3.6, 3.6, m, { row: 1.2, st: 1.6 });
    for (const x of [8, 16]) { ball(x, 21.2, 2.3, 1.7, m, { row: 1.1, st: 1.5 }); for (const o of [-0.7, 0.7]) line([[x + o, 21.6], [x + o, 22.6]], 0.36); }
    for (const k of MIR) ear([[X(2.4, k), 7], [X(2.6, k), 1.4], [X(3.8, k), 0.8], [X(8.6, k), 4.2], [X(7, k), 7]], [Math.min(X(2, k), X(9, k)), 0, Math.max(X(2, k), X(9, k)), 8]);
    ball(12, 9.4, 10.4, 5.7, F);
    g.save(); g.beginPath(); g.ellipse(12, 9.4, 10.4, 5.7, 0, 0, 6.2832); g.clip(); for (const k of MIR) { dot(X(4.2, k), 12.4, 3.2, 2.5, m); } g.restore(); ball(12, 12.2, 4.3, 2.7, m, { row: 1.1, st: 1.5, bare: 1 });
    for (const k of MIR) { dot(X(6.4, k), 6.6, 0.95, 0.65, m); bead(X(6.6, k), 9.7, 0.98); felt(X(4, k), 12.2, 1.2, 0.75); }
    dot(12, 10.7, 1.5, 1.05, '#1b1418'); dot(11.6, 10.4, 0.45, 0.28, '#ffffff'); line([[12, 11.6], [12, 12.5]], 0.45); line([[10.2, 12.5], [11.1, 13.1], [12, 12.5], [12.9, 13.1], [13.8, 12.5]], 0.45);
    if (T) { knit(poly([[10.8, 13], [13.2, 13], [13.3, 15.4], [12, 16.6], [10.7, 15.4]]), [10, 13, 14, 17], '#ff8b9a', { row: 1, st: 1.2 }); }
    yarn([[5.6, 14.8], [9, 16.2], [12, 16.5], [15, 16.2], [18.4, 14.8]], 1.9, B); yarn([[15, 16.4], [15.6, 18.4], [15, 20.2]], 1.8, B); for (const o of [-0.6, 0, 0.6]) line([[15 + o, 20.6], [15 + o * 1.4, 21.6]], 0.36, A); if (T) { knit(poly([[10.8, 13.2], [13.2, 13.2], [13.3, 15.4], [12, 16.6], [10.7, 15.4]]), [10, 13, 14, 17], '#ff8b9a', { row: 1, st: 1.2 }); }
  } else {
    coil(3.6, 6, 2.5);
    for (const [x, y] of A1 ? [[6.5, 16.4], [10.4, 17.4], [18.4, 17.4], [22.4, 16.4]] : [[7.6, 17.4], [9.8, 16.4], [19.4, 16.4], [21.4, 17.4]]) { yarn([[x < 14 ? 8 : 19.6, 13.6], [x, y - 0.6]], 2.6, F); ball(x, y + 0.3, 1.7, 1.35, m, { row: 1.1, st: 1.4 }); }
    ball(13.4, 11.4, 9.4, 4.4, F); g.save(); g.beginPath(); g.ellipse(13.4, 11.4, 9.4, 4.4, 0, 0, 6.2832); g.clip(); dot(13.4, 16.2, 7.4, 2.6, m); g.restore(); line([[7, 9.4], [7.6, 13.2]], 0.42, '#a85a1c'); for (const y of [9.8, 11, 12.2]) line([[6.4, y + 0.3], [8, y - 0.1]], 0.36, A); // 꿰맨 자리
    ear([[18.4, 5.4], [18.2, 1], [19.2, 0.6], [22.8, 3.4], [21, 5.4]], [18, 0, 23, 6]); ear([[23, 3.4], [26.4, 0.6], [27.4, 1.2], [27, 5.4], [24, 5.4]], [22, 0, 28, 6]);
    ball(22.4, 8.2, 6, 5, F); ball(26.4, 10.2, 2.8, 2.1, m, { row: 1.1, st: 1.4 }); ball(22.4, 8.2, 6, 5, F, { bare: 1 }); g.save(); g.beginPath(); g.ellipse(22.4, 8.2, 6, 5, 0, 0, 6.2832); g.clip(); dot(20.4, 11.8, 2.6, 1.7, m); g.restore(); ball(26.4, 10.2, 2.8, 2.1, m, { row: 1.1, st: 1.4, bare: 1 });
    bead(22.8, 7.6, 0.92); dot(28.3, 9, 1.1, 0.9, '#1b1418'); line([[25.2, 11.3], [26.6, 11.7], [28, 10.9]], 0.42); felt(20.6, 10.6, 1, 0.65); dot(22, 5, 0.8, 0.5, m);
    yarn([[17, 10.6], [18.4, 12.6], [21, 13.6]], 1.8, B); yarn(A1 ? [[17.4, 11.4], [14.6, 10.6], [12, 11.6]] : [[17.4, 11.4], [14.8, 12], [12.4, 10.8]], 1.7, B); const e = A1 ? [11.4, 11.7] : [11.8, 10.6]; for (const o of [-0.6, 0, 0.6]) line([[e[0], e[1] + o], [e[0] - 1.1, e[1] + o * 1.4]], 0.36, A);
  }
  return c;
}
