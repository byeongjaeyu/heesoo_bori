// ===================== 몬스터 2배 도트 도구 (12/23 사용자 「억지스럽고 조잡한 그래픽 찾아서 고쳐놔줘」) =====================
// 예전 몬스터는 10×10 안팎 글자 도트를 늘려 그려서, 보스는 한 칸이 희수의 6~9배로 굵었음 → 희수·보리와 같은 칸 크기로 새로 그림.
//   그림 하나 = art(이름, 칸 폭, 칸 높이, 배율, q => {...}). 화면 크기 = 칸 ÷ 2 (보스는 배율까지 넣은 크기로 그림: 이름 뒤에 '@')
//   q.L(색, m => {...}, {…}) = 덩어리 하나: m 으로 모양을 찍으면 테두리·빛(왼쪽 위)·그늘(오른쪽 아래)을 알아서 넣음
//   나머지(안 그린 것)는 예전 글자 도트(MONSPR)를 매끈하게 늘린 뒤 polish 로 빛·그늘만 얹음
//   보스('@')는 희수·몬스터 옆에서 튀지 않게 그늘 한 겹만(빛·두 번째 그늘 없음), 얼굴은 q.face(콩알 눈 + 짧은 입) — 빨간 눈동자·송곳니·짙은 눈썹 쓰지 말 것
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
function Pad(w, h, big) { this.big = big; this.w = w + MGN * 2; this.h = h + MGN * 2; this.c = new Array(this.w * this.h).fill(''); }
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
    const sz = Math.min(x1 - x0 + 1, y1 - y0 + 1), cap = this.big ? 3 : 99, sd = Math.min(cap, o.sd != null ? o.sd : Math.max(1, Math.round(sz * 0.15))), hd = Math.min(cap, o.hd != null ? o.hd : Math.max(1, Math.round(sz * 0.09)));
    const lo = o.lo != null ? o.lo : this.big ? 0.18 : 0.24, hi = this.big ? 0 : o.hi != null ? o.hi : 0.3, C1 = ramp(col, -lo), C2 = ramp(col, -lo * 1.8), CH = ramp(col, hi), ink = o.o != null ? o.o : MK, inner = ramp(col, -0.72);
    if (ink) for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x1 + 1); x++) if (!m.d[y * w + x] && (m.has(x - 1, y) || m.has(x + 1, y) || m.has(x, y - 1) || m.has(x, y + 1))) this.c[y * w + x] = this.c[y * w + x] && this.c[y * w + x] !== MK ? inner : ink;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!m.d[y * w + x]) continue; let c = col;
      if (!o.flat) {
        const gx = Math.max(1, Math.round(sd * 0.6)), s1 = !m.has(x + gx, y + sd) || !m.has(x, y + sd), s2 = sd >= 4 && (!m.has(x + Math.round(gx / 2), y + Math.round(sd / 2)) || !m.has(x, y + Math.round(sd / 2)));
        if (s2) c = C2; else if (s1) c = C1;
        else if (hi && !m.has(x - hd, y - hd) && (hd < 2 || m.has(x - 1, y - 1))) c = CH;
      }
      this.c[y * w + x] = c;
    }
    return m;
  },
  /** 테두리 없는 덩어리 (무늬·얼룩) */
  F(col, fn, o) { return this.L(col, fn, Object.assign({ o: 0, flat: 1 }, o || {})); },
  /** 반짝이는 자리 */
  G(x, y, rx, ry, c) { if (this.big) { rx = Math.min(rx, 1.6); ry = Math.min(ry, 1.6); } this.F(c || '#ffffff', m => m.e(x, y, rx, ry)); },
  /** 콩알 눈 한 쌍: 가운데 cx, 벌어짐 g(반), 크기 rx·ry. o.b 'a' 화난 눈썹 · 's' 처진 눈썹 / o.c 눈 색 */
  dots(cx, y, g, rx, ry, o) {
    o = o || {}; const c = o.c || '#1b1418';
    for (const d of [-1, 1]) { const x = cx + d * g; this.F(c, m => m.e(x, y, rx, ry)); const gl = Math.max(1, Math.round(rx * 0.7)); this.s(Math.round(x - rx + (rx > 1.6 ? 0.6 : 0)), Math.round(y - ry + (ry > 2 ? 0.6 : 0)), gl, gl, '#ffffff'); if (rx > 2.4) this.dot(x + rx * 0.35, y + ry * 0.4, '#8a7a9a'); }
    if (o.b) { const L = rx * 1.7, t = Math.max(1, Math.round(rx * 0.7)); for (const d of [-1, 1]) { const x = cx + d * g, up = o.b === 'a' ? 1 : -1, yy = y - ry - 1.4 - t / 2; this.F(o.bc || MK, m => m.l([[x + d * L * 0.8, yy - up * L * 0.45], [x - d * L, yy + up * L * 0.45]], t)); } }
  },
  /** 보스 얼굴 (12/24 사용자 「보스들만 너무 그래픽 좋아서 이질적 · 표정이 특히」 → 희수·몬스터처럼 콩알 눈 + 짧은 입 한 줄). 가운데 cx, 눈 y, 벌어짐 g(반)
   *  e 눈: 'dot' · 'half' 반쯤 감음(뻔뻔·졸림) · 'sh' 웃는 눈 · 'zz' 감은 눈 · 'x' 질끈 · 'sp' 빙글빙글 / b 눈썹: 'a' 화남 · 's' 울상 · 'f' 무뚝뚝 · '1' 한쪽만 올림
   *  m 입: '-' · '^' 삐죽 · 'v' 미소 · 'D' 벌린 입 · 'o' · 'w' 울먹 · 's' 한쪽만 씩 (0 = 없음) / r 눈 크기 · w 입 폭 · my 입 y · c 선 색 · ck 볼터치 색(0 = 없음) · tr 눈물 · sw 땀 */
  face(cx, y, g, o) {
    o = o || {}; const c = o.c || '#1b1418', r = o.r || 3, ry = r * 1.35, e = o.e || 'dot', t = Math.max(1, Math.round(r * 0.6)), my = o.my != null ? o.my : y + r * 2.6, w = o.w || g * 0.8, k = o.m == null ? '-' : o.m;
    if (o.ck !== 0) this.cheek(cx, y + r * 1.9, g + r * 1.5, r * 1.1, r * 0.65, o.ck);
    if (e === 'dot') this.dots(cx, y, g, r, ry, { c });
    for (const d of [-1, 1]) {
      const x = cx + d * g;
      if (e === 'half') this.F(c, m => { m.e(x, y, r, ry); m.cut(n => n.r(x - r - 2, y - ry - 2, r * 2 + 4, ry + 1.5)); m.r(x - r - 1, y - 1, r * 2 + 2, Math.max(1, t - 1)); });
      else if (e === 'sh') this.F(c, m => m.q([x - r - 1, y + r * 0.6], [x, y - r * 1.5], [x + r + 1, y + r * 0.6], t));
      else if (e === 'zz') this.F(c, m => m.q([x - r - 1, y - r * 0.3], [x, y + r * 1.6], [x + r + 1, y - r * 0.3], t));
      else if (e === 'x') this.F(c, m => m.l([[x + d * (r + 0.5), y - r], [x - d * r, y], [x + d * (r + 0.5), y + r]], t));
      else if (e === 'sp') this.F(c, m => { m.e(x, y, r + 1.6, r + 1.6); m.cut(n => n.e(x, y, r + 1.6 - t, r + 1.6 - t)); m.e(x, y, 1.2, 1.2); });
      if (o.b) { const by = y - ry - 1.8 - t / 2, u = o.b === 'a' ? 1 : o.b === 's' ? -1 : 0, L = r * 1.3, up = o.b === '1' && d > 0 ? r * 1.1 : 0; this.F(c, m => m.l([[x + d * L, by - u * r * 0.45 - up], [x - d * L, by + u * r * 0.45 - up * 0.6]], Math.max(1, Math.round(r * 0.45)))); }
      if (o.tr) this.F('#7ac8ff', m => m.r(x - 1, y + ry + 1, 2, r * 2.2));
    }
    if (o.sw) { const x = cx + g + r * 2.6, yy = y - ry - 1; this.F('#7ac8ff', m => { m.e(x, yy + 1.5, 1.8, 2.2); m.r(x - 0.5, yy - 2, 1, 2); }); }
    const h = w / 2, line = P => this.F(c, m => m.q(P[0], P[1], P[2], t));
    if (k === '-') this.F(c, m => m.r(cx - h, my, w, t));
    else if (k === '^') line([[cx - h, my + w * 0.18], [cx, my - w * 0.26], [cx + h, my + w * 0.18]]);
    else if (k === 'v') line([[cx - h, my - w * 0.12], [cx, my + w * 0.36], [cx + h, my - w * 0.12]]);
    else if (k === 's') line([[cx - h, my + 0.5], [cx + h * 0.4, my + w * 0.22], [cx + h, my - w * 0.24]]);
    else if (k === 'w') { const P = []; for (let i = 0; i <= 4; i++) P.push([cx - h + w * i / 4, my + (i % 2) * Math.max(2, r * 0.7)]); this.F(c, m => m.l(P, r > 3.8 ? 2 : 1)); }
    else if (k === 'o') this.F('#7a2a3a', m => m.e(cx, my + h * 0.7, h * 0.7, h * 0.85));
    else if (k === 'D') { const m1 = this.F('#7a2a3a', m => { m.e(cx, my, h, w * 0.42); m.cut(n => n.r(cx - w, my - w, w * 2, w)); }); this.F('#ff8a96', m => m.e(cx, my + w * 0.42, h * 0.6, w * 0.17), { in: m1 }); }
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
export function artCanvas(k) { const a = MONART[k], q = new Pad(a.w, a.h, k.endsWith('@')); a.paint(q); return q.canvas(a); }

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
