// ===================== 카툰 희수 · 카툰 보리 (12/24, 꾸미기 한 벌 옷 h_cartoon · b_cartoon) =====================
// 사용자 「전체 머리부터 발끝까지 종이에 흑백으로 휘갈긴 만화체」 — 흰 종이에 까만 펜으로 막 그려서 오려 낸 그림.
// 도트가 아니라 펜 선: 희수 28×42 · 보리 24×24 / 30×20 칸 좌표 그대로 쓰되 한 칸을 INK_Z 배로 잘게 그림(그래서 자리·크기는 다른 옷과 같음).
// v = 떨림 번호(0~2). 같은 그림을 손으로 세 번 그린 것처럼 선만 살짝 달라서, 번갈아 보이면 살아서 꿈틀거림 (draw/sprite.js inkSpr).
import { mkCanvas } from './sprite.js';

export const INK_Z = 4;
const INK = '#17141a', PAPER = '#fffdf6';

/** 펜 한 자루. seed = 그림마다 다른 손버릇, v = 떨림 번호, fit = 오려 낸 종이 가장자리가 칸 밖으로 안 잘리게 살짝 줄임 */
function inkPen(W, H, seed, v, fit) {
  const c = mkCanvas(W * INK_Z, H * INK_Z), g = c.getContext('2d'); g.scale(INK_Z, INK_Z); g.translate(W / 2 * (1 - fit), H * (1 - fit) - 0.55); g.scale(fit, fit); g.lineCap = g.lineJoin = 'round';
  const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  const a = rng(seed * 7919 + 17), b = rng(seed * 104729 + v * 7907 + 91); // a 늘 같은 삐뚤빼뚤 · b 떨림마다 다른 흔들림
  for (let i = 0; i < 4; i++) { a(); b(); }
  const jit = (pts, k) => pts.map(([x, y]) => [x + a() * k + b() * k * 0.75, y + a() * k + b() * k * 0.75]);
  /** 점들을 지나는 부드러운 선 */
  const smooth = (pts, closed) => {
    const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))], out = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 1.6));
      for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3))); }
    }
    if (!closed) out.push(pts[n - 1]); return out;
  };
  const trace = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  /** 손에 힘을 줬다 뺐다 하는 펜 선 (taper = 끝을 날림) */
  const ink = (pts, w, taper, col) => {
    g.strokeStyle = col || INK; const n = pts.length - 1, ph = a() * 6, fq = 0.35 + a() * 0.2;
    for (let i = 0; i < n; i++) { const u = i / Math.max(1, n), e = taper ? Math.min(1, Math.min(u, 1 - u) * 5 + 0.25) : 1; g.lineWidth = Math.max(0.16, w * e * (1 + 0.32 * Math.sin(i * fq + ph))); g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke(); }
  };
  /** 열린 선. sharp = 꺾인 선 그대로 */
  const line = (pts, w = 0.7, sharp = false) => { const q = jit(pts, 0.35); ink(sharp ? q : smooth(q, false), w, true); };
  /** 닫힌 모양: 종이색으로 칠하고 테두리 + 한 번 더 겹쳐 그은 선 */
  const shape = (pts, o = {}) => {
    const q = jit(pts, o.j == null ? 0.4 : o.j), s = o.sharp ? q.concat([q[0]]) : smooth(q, true).concat([q[0]]);
    trace(s); g.fillStyle = o.fill || PAPER; if (o.fill !== 'none') g.fill(); if (o.draw) { g.save(); trace(s); g.clip(); o.draw(s); g.restore(); }
    const w = o.w || 0.85; ink(s, w, false);
    for (let n = o.again === 0 ? 0 : o.again || 2; n > 0; n--) { const r = jit(pts, 0.95), t = o.sharp ? r.concat([r[0]]) : smooth(r, true), k = Math.floor((a() + 0.5) * t.length), m = Math.floor(t.length * (0.45 + a() * 0.3)); ink(Array.from({ length: m }, (_, i) => t[(k + i) % t.length]), w * 0.45, true); }
    return s;
  };
  /** 휘갈겨 칠하기: 모양 안을 지그재그로 왔다 갔다 (끝이 조금 삐져나감) */
  const scrib = (poly, ang, gap, w, over = 0.35) => {
    const ca = Math.cos(ang), sa = Math.sin(ang), R = poly.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]), ys = R.map(p => p[1]), y1 = Math.max(...ys), out = []; let flip = false, run = [];
    const back = (x, y) => [x * ca - y * sa, x * sa + y * ca], flush = () => { if (run.length > 1) out.push(run); run = []; };
    for (let y = Math.min(...ys) + gap * 0.4; y < y1; y += gap * (1 + a() * 0.7)) {
      const xs = []; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; if ((p[1] <= y) !== (q[1] <= y)) xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      if (xs.length < 2) { flush(); continue; } xs.sort((m, n) => m - n); const l = xs[0] - over * (0.3 + a() + 0.5) + b() * 0.25, r = xs[xs.length - 1] + over * (0.3 + a() + 0.5) + b() * 0.25;
      run.push(...(flip ? [back(r, y), back(l, y + gap * 0.3)] : [back(l, y), back(r, y + gap * 0.3)])); flip = !flip;
    }
    flush(); for (const q of out) { g.strokeStyle = INK; for (let i = 0; i < q.length - 1; i++) { const [x0, y0] = q[i], [x1, y1] = q[i + 1], bow = (a() * 0.16 + 0.05) * (i % 2 ? 1 : -1); g.lineWidth = w * (0.75 + (a() + 0.5) * 0.6); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 - (y1 - y0) * bow, (y0 + y1) / 2 + (x1 - x0) * bow, x1, y1); g.stroke(); } }
  };
  const dot = (x, y, rx, ry, col) => { g.fillStyle = col || INK; g.beginPath(); g.ellipse(x + b() * 0.12, y + b() * 0.12, rx, ry == null ? rx : ry, 0, 0, 6.2832); g.fill(); };
  /** 다 그린 뒤: 흰 종이 가장자리를 남기고 오려 낸 것처럼 */
  const cut = () => {
    const tint = col => { const t = mkCanvas(c.width, c.height), q = t.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, t.width, t.height); return t; };
    const o = mkCanvas(c.width, c.height), q = o.getContext('2d'); for (const [r, t] of /** @type {[number, HTMLCanvasElement][]} */ ([[1.05, tint('#b9b2a6')], [0.78, tint(PAPER)]])) for (let i = 0; i < 20; i++) q.drawImage(t, Math.cos(i * 0.31416) * r * INK_Z, Math.sin(i * 0.31416) * r * INK_Z);
    q.drawImage(c, 0, 0); return o;
  };
  return { g, line, shape, scrib, dot, cut, a, b };
}

/** 희수 한 장. dir: down/up/right/phone, fr: 0 서기 · 1·2 걷기 */
export function cartoonPaint(dir, fr, v) {
  const side = dir === 'right', back = dir === 'up', ph = dir === 'phone', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0, MIR = [1, -1], X = (x, m) => 14 + (x - 14) * m;
  const { line, shape, scrib, dot, cut } = inkPen(28, 42, { down: 1, up: 2, right: 3, phone: 4 }[dir] || 1, v, 0.96);
  /** 머리: 굵은 펜으로 한 번, 비스듬히 한 번 더 — 사이사이 흰 종이가 보임 */
  const hair = (pts, ang, o) => shape(pts, Object.assign({ w: 1, j: 0.5, draw: s => { scrib(s, ang, 1.25, 0.82); scrib(s, ang + 0.34, 2, 0.6); } }, o));
  const shoe = (x, y, sv) => { shape(sv ? [[x - 1.6, y - 1.6], [x + 0.6, y - 1.7], [x + 3, y - 0.3], [x + 3.2, y + 1.1], [x - 1.7, y + 1.1]] : [[x - 1.7, y - 1.4], [x + 1.7, y - 1.4], [x + 2.2, y + 0.4], [x + 1.9, y + 1.2], [x - 1.9, y + 1.2], [x - 2.2, y + 0.4]], { w: 0.8, again: 1 }); line(sv ? [[x - 1.6, y + 0.3], [x + 3, y + 0.4]] : [[x - 2, y + 0.3], [x + 2, y + 0.3]], 0.5); line([[x - 0.8, y - 1], [x + 0.7, y - 0.4]], 0.45); };
  const leg = (x0, y0, x1, y1) => shape([[x0 - 1.25, y0], [x0 + 1.25, y0], [x1 + 1.05, y1], [x1 - 1.05, y1]], { w: 0.65, again: 0, j: 0.25, sharp: true });
  // ---- 뒤로 흐르는 머리 (끝은 삐죽삐죽) ----
  if (side) { hair([[10, 6], [5, 9], [3.8, 15], [3.2, 21], [2.5 - walk * 0.4, 26.6], [4.8, 26], [5.6, 28.6], [8, 26.6], [10.4, 27.6], [12.4, 22], [13, 12]], 1.35); line([[3.4, 22], [2.3 - walk * 0.3, 25.4], [2.2 - walk * 0.5, 28.4]], 0.5); }
  else if (!back) { hair([[14, 5], [5.5, 7], [3.2, 13], [3.4, 20], [2.2, 27], [5, 26], [6.4, 28.8], [9, 26.8], [14, 28], [19, 26.8], [21.6, 28.8], [23, 26], [25.8, 27], [24.6, 20], [24.8, 13], [22.5, 7]], 1.45); for (const m of MIR) line([[X(3.2, m), 21], [X(2, m), 24.6], [X(2.2, m), 29]], 0.5); }
  // ---- 다리 · 운동화 ----
  if (side) { if (!walk) { leg(12.4, 33, 12.2, 38.2); shoe(12, 39, true); leg(14.6, 33, 14.6, 38.2); shoe(14.4, 39, true); } else { leg(13.4, 33, 13.4 - 3.4 * walk, 38); shoe(13.2 - 3.6 * walk, 39, true); leg(13.8, 33, 13.8 + 3.4 * walk, 37.2); shoe(13.8 + 3.6 * walk, 38, true); } }
  else { const lu = fr === 1 && !ph ? 2 : 0, ru = fr === 2 ? 2 : 0; leg(11.2, 33, 10.9, 38 - lu); leg(16.8, 33, 17.1, 38 - ru); shoe(10.4, 39 - lu, false); shoe(17.6, 39 - ru, false); }
  // ---- 치마 (펜으로 북북) ----
  shape(side ? [[10.4, 28.6], [17.4, 28.6], [19.8, 34.8], [17, 35.4], [14, 34.8], [11, 35.5], [8, 34.8]] : [[9.6, 28.6], [18.4, 28.6], [21, 34.8], [18.4, 35.5], [16, 34.8], [13.6, 35.6], [11, 34.8], [7, 35.2]], { draw: s => { scrib(s, 1.2, 1.1, 0.55); scrib(s, 0.5, 2.1, 0.45); } });
  // ---- 줄무늬 티 ----
  shape(side ? [[11, 23], [16.4, 23], [18, 26], [17.8, 30], [10, 30], [10, 26]] : [[9.4, 23], [18.6, 23], [19.6, 26], [19, 30.2], [9, 30.2], [8.4, 26]], { draw: () => { for (const y of [25, 27, 29]) line([[7, y + 0.2], [12, y + 0.5], [21, y]], 0.95); } });
  // ---- 팔 ----
  const arm = pts => shape(pts, { w: 0.75, again: 1, j: 0.25 });
  if (side) { const o = walk * 3; arm([[12.2, 24], [15.4, 24], [15.6 + o * 0.6, 28.5], [15.6 + o, 32], [13.8 + o, 33.2], [12 + o, 32], [12.2 + o * 0.6, 28.5]]); line([[12.2 + o * 0.4, 27.2], [15.6 + o * 0.4, 27.4]], 0.7); line([[12.2 + o * 0.25, 25.6], [15.4 + o * 0.25, 25.8]], 0.7); }
  else if (ph) {
    for (const m of MIR) { arm([[8.8, 24], [6, 25], [5, 28], [7, 30.6], [11, 30.4], [11.4, 28.4], [8.4, 28]].map(([x, y]) => [X(x, m), y])); line([[X(5.2, m), 27], [X(8.2, m), 26.4]], 0.7); }
    shape([[11, 25.6], [17, 25.6], [17, 31], [11, 31]], { sharp: true, w: 0.85, j: 0.25, again: 1 }); line([[12.2, 27.2], [15.6, 27.1]], 0.5); line([[12.2, 28.7], [fr ? 15.8 : 14.2, 28.6]], 0.5);
  } else for (const m of MIR) { const sw = walk * m; arm([[9.2, 23.8], [6.6, 24.6], [5, 28.6 - sw * 0.5], [4.4, 32 - sw], [6.2, 33.2 - sw], [7.6, 32 - sw], [8.6, 28]].map(([x, y]) => [X(x, m), y])); line([[X(5.8, m), 26.2], [X(9, m), 26.6]], 0.75); line([[X(5.2, m), 28.2], [X(8.6, m), 28.6]], 0.65); }
  // ---- 머리 ----
  if (back) {
    hair([[14, 2.6], [7.4, 3.6], [3.8, 8.6], [3.2, 15], [3.4, 21], [2.4, 27.6], [5, 26.2], [6.6, 29], [9.4, 27.2], [12, 29.2], [14.4, 27.4], [17, 29.2], [19, 27.2], [21.8, 29], [23, 26.2], [25.6, 27.6], [24.6, 21], [24.8, 15], [24.2, 8.6], [20.6, 3.6]], 1.5);
    for (const m of MIR) line([[X(3.2, m), 21], [X(2, m), 24.6], [X(2.2, m), 29]], 0.5);
  } else if (side) {
    shape([[12, 8], [19.4, 8], [22.2, 11.4], [22.6, 14.6], [23.1, 16.8], [22.2, 19.4], [19.4, 22], [15, 22.2], [12.2, 19.4]], { again: 1, j: 0.2 });
    dot(19.2, 16, 1.2, 2); dot(19.65, 15.1, 0.5, 0.65, PAPER); dot(18.8, 17, 0.25, 0.3, PAPER); line([[17.2, 15], [18.2, 13.8], [19.6, 13.4], [20.9, 13.8]], 0.7); for (const x of [15, 16.1, 17.2]) line([[x + 0.8, 18.5], [x, 19.9]], 0.42); line([[19.6, 19.7], [20.6, 20], [21.4, 19.3]], 0.65);
    hair([[13, 2.6], [6.4, 4], [3.8, 9], [4.2, 15], [5, 21], [8, 22.6], [11.6, 21.8], [13.2, 17], [13.4, 13.4], [15, 11.4], [16.2, 13.2], [18, 10.4], [20.2, 12.4], [22.2, 10.2], [22.8, 7.8], [19.6, 3.8]], 1.2);
  } else {
    shape([[14, 7], [7.6, 9], [6, 14], [6.8, 18.6], [10, 21.8], [14, 22.8], [18, 21.8], [21.2, 18.6], [22, 14], [20.4, 9]], { again: 1 });
    for (const m of MIR) {
      if (ph) { line([[X(8.4, m), 16.4], [X(10, m), 17.5], [X(11.6, m), 16.6]], 0.85); line([[X(8.8, m), 17], [X(8.1, m), 17.8]], 0.5); }
      else { dot(X(10, m), 16.4, 1.35, 2.15); dot(X(10, m) + 0.45, 15.4, 0.55, 0.72, PAPER); dot(X(10, m) - 0.45, 17.5, 0.28, 0.34, PAPER); line([[X(7.2, m), 15.6], [X(8.3, m), 14.3], [X(9.9, m), 13.6], [X(11.5, m), 13.9]], 0.7); }
      for (const k of [0, 1, 2]) { const x = m > 0 ? 7.4 + k * 1.05 : 17.7 + k * 1.05; line([[x + 0.8, 19], [x, 20.3]], 0.42); }
    }
    if (ph && fr) dot(14, 20.3, 0.6, 0.8); else line([[12.6, 19.8], [13.4, 20.4], [14.7, 20.4], [15.5, 19.7]], 0.6);
    hair([[14, 2.6], [7.4, 3.6], [4, 8.4], [3.8, 14], [4.6, 20.6], [6.3, 16], [7, 12.4], [9, 13.6], [10.6, 10.8], [12.4, 13], [14.4, 10.4], [16.2, 13], [18, 10.8], [19.6, 13.4], [21.1, 12.2], [21.9, 16], [23.4, 20.6], [24.2, 14], [24, 8.4], [20.6, 3.6]], 1.15);
  }
  // 삐친 머리 두 가닥
  line(side ? [[13, 3], [11.8, 1.9], [9.4, 2.1]] : [[14, 3], [15.4, 1.8], [17.8, 2.2]], 0.75); line(side ? [[14, 3], [13.8, 2.2], [12.6, 1.7]] : [[13, 3], [13, 2.2], [14, 1.7]], 0.5);
  return cut();
}

/** 보리 한 장. kind: sit/sitT(헥헥) · runA/runB — 털색 자리는 촘촘한 빗금, 주둥이·뺨·가슴·눈썹 점은 흰 종이 */
export function cartoonBoriPaint(kind, v) {
  const run = kind === 'runA' || kind === 'runB', A = kind === 'runA', T = kind === 'sitT', MIR = [1, -1], X = (x, m) => 12 + (x - 12) * m;
  const { line, shape, scrib, dot, cut } = inkPen(run ? 30 : 24, run ? 20 : 24, run ? 6 : 5, v, run ? 0.91 : 0.92);
  const fur = (q, ang) => scrib(q, ang, 0.66, 0.36, 0.1), ear = (pts, m) => shape(pts, { sharp: true, j: 0.25, again: 1, draw: s => { scrib(s, 1.1 * m, 0.55, 0.42); } });
  if (!run) {
    shape([[17.4, 19.6], [21.6, 19.4], [22.8, 16], [21, 13.4], [18.4, 14.4], [18.8, 16.8]], { again: 1, draw: s => fur(s, 0.5) }); line([[18.8, 16.9], [20.2, 17.2], [20.8, 16], [20, 15.2]], 0.7); // 말린 꼬리
    shape([[6.4, 13], [17.6, 13], [19, 17.6], [18.2, 21], [12, 21.6], [5.8, 21], [5, 17.6]], { draw: () => { for (const m of MIR) fur([[4.4, 14], [8, 14], [7.6, 20], [4.6, 21.4]].map(([x, y]) => [X(x, m), y]), 0.8 * m); } });
    for (const x of [8, 16]) { shape([[x - 2, 20.4], [x, 19.4], [x + 2, 20.4], [x + 2.1, 22.2], [x - 2.1, 22.2]], { w: 0.75, again: 1, j: 0.25 }); line([[x - 0.6, 21.2], [x - 0.6, 22.1]], 0.42); line([[x + 0.6, 21.2], [x + 0.6, 22.1]], 0.42); }
    for (const m of MIR) ear([[2.8, 7], [3.2, 1.5], [4.4, 1.4], [8, 5.4]].map(([x, y]) => [X(x, m), y]), m);
    // 목줄 + 이름표
    shape([[7, 14.6], [12, 15.8], [17, 14.6], [17.2, 16.2], [12, 17.4], [6.8, 16.2]], { fill: INK, again: 0, w: 0.4, j: 0.2 }); 
    shape([[12, 3.8], [5.4, 4.6], [2, 8.6], [2, 11.8], [5, 14.4], [12, 15.6], [19, 14.4], [22, 11.8], [22, 8.6], [18.6, 4.6]], { draw: () => { for (const m of MIR) { fur([[12.2, 3.4], [5.4, 4.2], [1.8, 8.6], [1.8, 11], [4.4, 10], [5, 8.2], [8.6, 8], [10.4, 10], [12.2, 7]].map(([x, y]) => [X(x, m), y]), m > 0 ? 0.95 : 2.2); dot(X(6.9, m), 7.1, 1.05, 0.7, PAPER); } } });
    for (const x of [6.6, 17.4]) { dot(x, 10.6, 1.35, 1.65); dot(x + 0.4, 9.9, 0.5, 0.6, PAPER); }
    dot(12, 10.7, 1.75, 1.2); dot(11.5, 10.2, 0.5, 0.28, PAPER); line([[12, 11.6], [12, 12.8]], 0.5);
    if (T) { shape([[10.7, 13], [13.3, 13], [13.4, 16.2], [12, 17.2], [10.6, 16.2]], { w: 0.65, again: 0, j: 0.2 }); line([[12, 13.6], [12, 15.6]], 0.42); }
    line([[9.4, 12.4], [10.6, 13.2], [12, 12.8], [13.4, 13.2], [14.6, 12.4]], 0.7);
    if (!T) { shape([[12, 16], [13.3, 17.2], [12, 18.5], [10.7, 17.2]], { w: 0.6, again: 0, j: 0.15 }); }
  } else {
    shape([[5.4, 10.4], [2, 9], [1.6, 5.4], [4.2, 3.6], [6.2, 5.4], [5.2, 7.2], [7, 8.6]], { again: 1, draw: s => fur(s, 0.5) });
    for (const [x, y] of A ? [[5.6, 17.2], [9.8, 17.8], [17.8, 17.8], [22, 17.2]] : [[7, 17.8], [9.2, 17], [19, 17], [21, 17.8]]) { const bx = x < 14 ? 8 : 19.6; shape([[bx - 1.5, 13.4], [bx + 1.5, 13.4], [x + 1.6, y - 0.6], [x + 1.6, y + 0.8], [x - 1.4, y + 0.8], [x - 1.3, y - 0.6]], { w: 0.7, again: 0, j: 0.25 }); }
    shape([[5, 9.2], [10, 7.8], [18, 8], [22, 9.6], [22, 13.8], [17, 15.6], [9, 15.6], [4.6, 13.8]], { draw: () => fur([[4, 9], [10, 7], [22, 7.6], [20, 12], [10, 12.6], [4, 13]], 0.8) });
    ear([[18.6, 5], [18, 1.3], [19.2, 1.2], [22.4, 3.8]], 1); ear([[23.4, 3.8], [26, 1.2], [27.2, 1.6], [26.8, 5]], -1);
    shape([[22, 3], [18, 4.2], [16.8, 7.8], [18, 11.4], [21.6, 12.8], [25.6, 12.6], [28.4, 11.4], [28.8, 9.2], [27.2, 7.8], [26.4, 4.4]], { draw: () => { fur([[22.4, 2.4], [17.6, 3.8], [16, 8], [17.6, 11], [19.6, 9.6], [21, 6.6], [24.6, 6], [26.6, 7.4], [27, 4]], 0.9); dot(22.6, 5.2, 0.85, 0.55, PAPER); } });
    dot(22.9, 8, 1.2, 1.55); dot(23.3, 7.3, 0.45, 0.55, PAPER); dot(27.9, 8.8, 1.2, 0.95); line([[24, 11.1], [25.8, 11.5], [27.4, 10.7]], 0.65); line([[17.6, 11.6], [19.2, 13], [21.2, 13.8]], 1.1);
    line(A ? [[0.9, 13], [3.2, 12.8]] : [[1.1, 15], [3.8, 14.8]], 0.5); line(A ? [[1.2, 16], [2.9, 16]] : [[0.9, 12.2], [2.6, 12]], 0.45); // 휙
  }
  return cut();
}
