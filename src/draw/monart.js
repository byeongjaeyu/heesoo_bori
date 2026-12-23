// ===================== 몬스터 2배 도트 도구 (12/23 사용자 「억지스럽고 조잡한 그래픽 찾아서 고쳐놔줘」) =====================
// 예전 몬스터는 10×10 안팎 글자 도트를 늘려 그려서, 보스는 한 칸이 희수의 6~9배로 굵었음 → 희수·보리와 같은 칸 크기로 새로 그림.
//   그림 하나 = art(이름, 칸 폭, 칸 높이, 배율, q => {...}). 화면 크기 = 칸 ÷ 2 (보스는 배율까지 넣은 크기로 그림: 이름 뒤에 '@')
//   q.L(색, m => {...}, {…}) = 덩어리 하나: m 으로 모양을 찍으면 테두리·빛(왼쪽 위)·그늘(오른쪽 아래)을 알아서 넣음
//   나머지(안 그린 것)는 예전 글자 도트(MONSPR)를 매끈하게 늘린 뒤 polish 로 빛·그늘만 얹음
import { mkCanvas } from './sprite.js';

export const MK = '#2b1b24';
/** @type {Record<string, any>} */
export const MONART = {};
/** w·h 는 칸 수 (화면 크기의 2배), sc 는 몬스터 표의 scale. o.crown = 왕관 자리 [x, y](칸) 또는 0(안 씀) */
export function art(k, w, h, sc, paint, o) { MONART[k] = Object.assign({ w, h, sc: sc || 1, paint }, o || {}); }

const hexRGB = {};
const rgbOf = c => hexRGB[c] || (hexRGB[c] = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
/** 어둡게는 보랏빛, 밝게는 노란빛을 조금 섞음 (그냥 검정·흰색을 섞으면 탁함) */
export function ramp(c, k) {
  const a = rgbOf(c), b = k < 0 ? [44, 18, 62] : [255, 248, 214], t = Math.min(1, Math.abs(k));
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** 그림판 둘레 여유 칸: 정한 칸 밖으로 삐져나온 뿔·팔·꼬리와 그 테두리가 잘리지 않게. 다 그린 뒤 필요한 만큼만 남김(좌우는 같게 — 가운데가 안 밀리게) */
const MGN = 8;
/** 모양 찍는 도장 (칸마다 0/1). 좌표는 그림 기준(여유 칸 뺀 것), 저장은 여유 칸까지 */
function Mask(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); this.v = 1; }
Mask.prototype = {
  px(x, y) { x = Math.round(x) + MGN; y = Math.round(y) + MGN; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = this.v; return this; },
  r(x, y, w, h) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) this.px(x + i, y + j); return this; },
  /** 타원 (가운데 x·y, 반지름) */
  e(cx, cy, rx, ry) { if (ry == null) ry = rx; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) { const k = 1 - ((y + 0.5 - cy) / ry) ** 2; if (k <= 0) continue; const s = rx * Math.sqrt(k); for (let x = Math.ceil(cx - s - 0.5); x + 0.5 <= cx + s; x++) this.px(x, y); } return this; },
  /** 둥근 네모 */
  rr(x, y, w, h, q) { q = Math.min(q, w / 2, h / 2); for (let j = 0; j < h; j++) { const d = Math.min(j + 0.5, h - j - 0.5), s = d >= q ? 0 : Math.round(q - Math.sqrt(Math.max(0, q * q - (q - d) * (q - d)))); for (let i = s; i < w - s; i++) this.px(x + i, y + j); } return this; },
  /** 다각형 [[x,y],…] */
  p(P) { const ys = P.map(a => a[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)); for (let y = y0; y < y1; y++) { const c = y + 0.5, X = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] <= c) !== (b[1] <= c)) X.push(a[0] + (c - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.round(X[i]); x < Math.round(X[i + 1]); x++) this.px(x, y); } return this; },
  /** 굵은 선 (굵기 t) — 점을 이어 찍음. P = [[x,y],…] 여러 마디도 됨 */
  l(P, t) { t = t || 1; for (let i = 0; i + 1 < P.length; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; if (t <= 1) this.px(Math.floor(x), Math.floor(y)); else if (t <= 2) this.r(Math.floor(x), Math.floor(y), 2, 2); else this.e(x, y, t / 2, t / 2); } } return this; },
  /** 부드러운 곡선 (조절점 3개짜리 한 마디) */
  q(a, b, c, t) { const P = []; for (let i = 0; i <= 14; i++) { const k = i / 14, m = 1 - k; P.push([m * m * a[0] + 2 * m * k * b[0] + k * k * c[0], m * m * a[1] + 2 * m * k * b[1] + k * k * c[1]]); } return this.l(P, t); },
  /** 파내기: 그 안에서 찍은 모양만큼 지움 */
  cut(fn) { this.v = 0; fn(this); this.v = 1; return this; },
  /** 왼쪽에 찍은 것을 x = c 기준으로 오른쪽에도 */
  sym(c) { const o = this.d.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (o[y * this.w + x]) this.px(2 * c - 1 - (x - MGN), y - MGN); return this; },
  has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[y * this.w + x] === 1; }
};

/** 그림판 하나 */
function Pad(w, h) { this.w = w + MGN * 2; this.h = h + MGN * 2; this.c = new Array(this.w * this.h).fill(''); }
Pad.prototype = {
  dot(x, y, c) { x = Math.round(x) + MGN; y = Math.round(y) + MGN; if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y * this.w + x] = c; },
  /** 네모 칠하기 (테두리·그늘 없음) */
  s(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c); },
  /** 덩어리: 테두리 + 빛·그늘. o: sd 그늘 두께 · hd 빛 두께 · o 테두리 색(0 = 없음) · flat 그늘 없음 · sym 좌우 대칭 축 · in 이 도장 안에만 · hi·lo 세기 · a 이미 그린 데만 */
  L(col, fn, o) {
    o = o || {}; const w = this.w, h = this.h, m = new Mask(w, h); fn(m); if (o.sym != null) m.sym(o.sym);
    if (o.in) for (let i = 0; i < m.d.length; i++) if (!o.in.d[i]) m.d[i] = 0;
    let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m.d[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) return m;
    const sz = Math.min(x1 - x0 + 1, y1 - y0 + 1), sd = o.sd != null ? o.sd : Math.max(1, Math.round(sz * 0.15)), hd = o.hd != null ? o.hd : Math.max(1, Math.round(sz * 0.09));
    const lo = o.lo != null ? o.lo : 0.24, hi = o.hi != null ? o.hi : 0.3, C1 = ramp(col, -lo), C2 = ramp(col, -lo * 1.8), CH = ramp(col, hi), ink = o.o != null ? o.o : MK, inner = ramp(col, -0.72);
    if (ink) for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x1 + 1); x++) if (!m.d[y * w + x] && (m.has(x - 1, y) || m.has(x + 1, y) || m.has(x, y - 1) || m.has(x, y + 1))) this.c[y * w + x] = this.c[y * w + x] && this.c[y * w + x] !== MK ? inner : ink;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!m.d[y * w + x]) continue; let c = col;
      if (!o.flat) {
        const gx = Math.max(1, Math.round(sd * 0.6)), s1 = !m.has(x + gx, y + sd) || !m.has(x, y + sd), s2 = sd >= 4 && (!m.has(x + Math.round(gx / 2), y + Math.round(sd / 2)) || !m.has(x, y + Math.round(sd / 2)));
        if (s2) c = C2; else if (s1) c = C1;
        else if (!m.has(x - hd, y - hd) && (hd < 2 || m.has(x - 1, y - 1))) c = CH;
      }
      this.c[y * w + x] = c;
    }
    return m;
  },
  /** 테두리 없는 덩어리 (무늬·얼룩) */
  F(col, fn, o) { return this.L(col, fn, Object.assign({ o: 0, flat: 1 }, o || {})); },
  /** 반짝이는 자리 */
  G(x, y, rx, ry, c) { this.F(c || '#ffffff', m => m.e(x, y, rx, ry)); },
  /** 콩알 눈 한 쌍: 가운데 cx, 벌어짐 g(반), 크기 rx·ry. o.b 'a' 화난 눈썹 · 's' 처진 눈썹 / o.c 눈 색 */
  dots(cx, y, g, rx, ry, o) {
    o = o || {}; const c = o.c || '#1b1418';
    for (const d of [-1, 1]) { const x = cx + d * g; this.F(c, m => m.e(x, y, rx, ry)); const gl = Math.max(1, Math.round(rx * 0.7)); this.s(Math.round(x - rx + (rx > 1.6 ? 0.6 : 0)), Math.round(y - ry + (ry > 2 ? 0.6 : 0)), gl, gl, '#ffffff'); if (rx > 2.4) this.dot(x + rx * 0.35, y + ry * 0.4, '#8a7a9a'); }
    if (o.b) { const L = rx * 1.7, t = Math.max(1, Math.round(rx * 0.7)); for (const d of [-1, 1]) { const x = cx + d * g, up = o.b === 'a' ? 1 : -1, yy = y - ry - 1.4 - t / 2; this.F(o.bc || MK, m => m.l([[x + d * L * 0.8, yy - up * L * 0.45], [x - d * L, yy + up * L * 0.45]], t)); } }
  },
  /** 보스 눈 한 쌍: 흰자 + 눈동자 + 내려온 눈꺼풀. o.i 눈동자 색 · o.w 흰자 색 · o.l 눈꺼풀 색(기본 테두리) · o.d 보는 쪽 */
  mad(cx, y, g, rx, ry, o) {
    o = o || {}; const lk = o.d || 0;
    for (const d of [-1, 1]) {
      const x = cx + d * g, W = o.w || '#ffffff', eye = this.L(W, m => { m.e(x, y, rx, ry); m.cut(n => n.p([[x - d * (rx + 2), y - ry * 0.1], [x + d * (rx + 2), y - ry * 1.1], [x + d * (rx + 2), y - ry * 2.4], [x - d * (rx + 2), y - ry * 2.4]].sort((a, b) => 0))); }, { sd: Math.max(1, Math.round(ry * 0.3)), hd: 1, hi: 0, lo: 0.14 });
      const px = x - d * rx * 0.18 + lk * rx * 0.3, r = Math.min(rx, ry) * 0.62; this.F(o.i || '#e8414f', m => m.e(px, y + ry * 0.2, r, r * 1.1), { in: eye }); this.F('#1b1418', m => m.e(px, y + ry * 0.22, r * 0.55, r * 0.75), { in: eye }); this.s(Math.round(px - r * 0.5), Math.round(y), Math.max(1, Math.round(r * 0.35)), Math.max(1, Math.round(r * 0.35)), '#ffffff');
      if (o.l !== 0) this.F(o.l || MK, m => m.l([[x + d * (rx + 0.5), y - ry * 1.12], [x - d * (rx + 1), y - ry * 0.12]], Math.max(2, Math.round(ry * 0.5))));
    }
  },
  /** 입: 가운데 cx, 위 y, 폭 w, 높이 h. o.k 'D' 크게 웃는 입 · 'o' 동그란 입 · 'n' 시무룩 · 'z' 이빨 간 입 / o.t 윗니 수 · o.b 아랫니 수 · o.g 혀 */
  mouth(cx, y, w, h, o) {
    o = o || {}; const k = o.k || 'D', C = o.c || '#5a1830', hw = w / 2; let m;
    if (k === 'o') m = this.L(C, a => a.e(cx, y + h / 2, hw, h / 2), { flat: 1 });
    else if (k === 'n') m = this.L(C, a => { a.e(cx, y + h, hw, h); a.cut(b => b.r(cx - w, y + h, w * 2, h + 2)); }, { flat: 1 });
    else if (k === 'z') m = this.L('#fff8ec', a => a.rr(cx - hw, y, w, h, Math.min(3, h / 2)), { flat: 1 });
    else m = this.L(C, a => { a.e(cx, y, hw, h); a.cut(b => b.r(cx - w, y - h * 2, w * 2, h * 2)); a.r(cx - hw, y, w, Math.max(1, Math.round(h * 0.25))); }, { flat: 1 });
    if (k === 'z') { const n = o.t || 5; for (let i = 1; i < n; i++) this.F('#5a4a58', a => a.r(cx - hw + w * i / n, y, 1, h), { in: m }); this.F('#5a4a58', a => a.r(cx - hw, y + h / 2, w, 1), { in: m }); return m; }
    if (o.g !== 0) this.F(o.gc || '#ff7a8a', a => a.e(cx + (o.gx || 0), y + h * (k === 'n' ? 1.05 : 0.95), hw * 0.55, h * 0.42), { in: m });
    const tw = o.tw || w / ((o.t || 4) + 0.6), th = o.th || Math.max(2, h * 0.34);
    if (o.t) for (let i = 0; i < o.t; i++) { const x = cx - tw * o.t / 2 + tw * (i + 0.5); this.F('#fffaf0', a => o.sq ? a.r(x - tw * 0.42, y - (k === 'n' ? 0 : 1), tw * 0.84, th) : a.p([[x - tw / 2, y - 1], [x + tw / 2, y - 1], [x, y + th]]), { in: m }); }
    if (o.b) { const bw = w * 0.7 / o.b; for (let i = 0; i < o.b; i++) { const x = cx - bw * o.b / 2 + bw * (i + 0.5); this.F('#fffaf0', a => a.p([[x - bw / 2, y + h + 1], [x + bw / 2, y + h + 1], [x, y + h - th]]), { in: m }); } }
    return m;
  },
  /** 볼터치 */
  cheek(cx, y, g, rx, ry, c) { for (const d of [-1, 1]) this.F(c || '#ff9fa8', m => m.e(cx + d * g, y, rx, ry)); },
  /** 캔버스로: 여유 칸은 그림이 있는 데까지만 (a.ob = 아래로 늘어난 칸, 왕관 자리 계산에 씀) */
  canvas(a) {
    let x0 = MGN, x1 = this.w - MGN - 1, y0 = MGN, y1 = this.h - MGN - 1; for (let i = 0; i < this.c.length; i++) if (this.c[i]) { const x = i % this.w, y = (i - x) / this.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const mx = Math.max(MGN - x0, x1 - (this.w - MGN - 1)), ob = y1 - (this.h - MGN - 1); let ot = MGN - y0; if ((ot + ob) % 2) ot++; ot = Math.min(ot, MGN); if (a) a.ob = ob;
    const w = this.w - (MGN - mx) * 2, h = this.h - MGN * 2 + ot + ob, c = mkCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = this.c[(y + MGN - ot) * this.w + x + MGN - mx]; if (!v) continue; const [r, gg, b] = rgbOf(v), i = (y * w + x) * 4; D[i] = r; D[i + 1] = gg; D[i + 2] = b; D[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
};
export function artCanvas(k) { const a = MONART[k], q = new Pad(a.w, a.h); a.paint(q); return q.canvas(a); }

/** 예전 글자 도트를 늘린 그림에 빛·그늘만 얹기 (새로 안 그린 몬스터) */
export function polish(c) {
  const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), D = im.data, S = D.slice(), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : (y * w + x) * 4), dark = i => i < 0 || S[i + 3] < 20 || (S[i] === 0x2b && S[i + 1] === 0x1b && S[i + 2] === 0x24);
  const same = (i, j) => j >= 0 && S[i] === S[j] && S[i + 1] === S[j + 1] && S[i + 2] === S[j + 2] && S[j + 3] > 20;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y); if (dark(i)) continue; let k = 0;
    if (dark(at(x, y + 1)) || dark(at(x + 1, y + 1)) && dark(at(x + 1, y))) k = -0.2; else if (dark(at(x - 1, y)) && dark(at(x, y - 1)) || (dark(at(x, y - 1)) && same(i, at(x + 1, y)) && same(i, at(x, y + 1)))) k = 0.28;
    if (!k) continue; const b = k < 0 ? [44, 18, 62] : [255, 248, 214], t = Math.abs(k); for (let n = 0; n < 3; n++) D[i + n] = Math.round(S[i + n] + (b[n] - S[i + n]) * t);
  }
  g.putImageData(im, 0, 0); return c;
}
