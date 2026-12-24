// ===================== 이야기 장면 꾸미기 (12/23 사용자 「배경에 나오는 사람이나 이런 게 너무 대충 그려져 있음」) =====================
// 장 파일이 그린 배경 위, 주인공들 뒤에 사람(draw/folk.js)·소품·하늘을 더함. story.js renderCut 이 배경 다음에 sceneryBack 을 부름.
// 새 장면 = SCN 에 한 칸. 사람은 꼭 바닥을 딛고(발 = gy 둘레, folkY) 색은 거의 그대로(haze 는 낮 0.08·저녁 0.16·밤 0.24 까지).
// 12/24 사용자 「이상한 거 못 느끼겠냐」: haze 를 0.28~0.5 섞었더니 유령처럼 비쳐 보였고, 발이 gy - 6 이라 벽·바다 위에 떠 있었음. 가게 안 사람은 winFolk 로 창문 안에만.
import { mkCanvas } from './sprite.js';
import { ctx } from '../sys/dom.js';
import { CUTK, fr, pc, pxLine } from './render.js';
import { drawFolk } from './folk.js';

const LN = '#2b1b24', SKY = new Map();
/** 자리마다 늘 같은 가짜 난수 0~1 — 별·물결·관중을 고르게 흩뿌릴 때 (i * 숫자 % 폭 은 줄무늬가 생김) */
export const scat = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
/** 색 띠 하늘을 점을 섞어 부드럽게 (한 번 그려 두고 다시 씀) — 6·7·8장 장면의 t6Band·h7Band·n8Band */
export function skyGrad(SW, y0, y1, cols) {
  const W = Math.ceil(SW), H = Math.max(1, Math.round(y1 - y0)), key = W + ',' + H + cols.join('');
  let c = SKY.get(key); if (!c) {
    if (SKY.size > 24) SKY.clear(); c = mkCanvas(W, H); const g = c.getContext('2d'), n = cols.length, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++) { const t = Math.min(n - 1.001, Math.max(0, (y + 0.5) / H * n - 0.5)), k = Math.floor(t), f = t - k; g.fillStyle = cols[k]; g.fillRect(0, y, W, 1); if (k + 1 < n && f > 0.05) { g.fillStyle = cols[k + 1]; for (let x = 0; x < W; x++) if (B[(y % 4) * 4 + (x % 4)] / 16 < f) g.fillRect(x, y, 1, 1); } }
    SKY.set(key, c);
  }
  ctx.drawImage(c, 0, Math.round(y0));
}

// ---------- 소품 ----------
const ob = (x, y, w, h, c) => { fr(x - 1, y - 1, w + 2, h + 2, LN); fr(x, y, w, h, c); };
const gull = (x, y, T, i) => { const u = Math.sin(T * 5 + i) > 0 ? 1 : 0; fr(x - 4, y - u, 3, 1, '#ffffff'); fr(x - 1, y + 1 - u, 2, 1, '#ffffff'); fr(x + 1, y - u, 3, 1, '#ffffff'); fr(x - 1, y + 2 - u, 2, 1, '#8a96a8'); };
const gulls = (n, SW, y, T) => { for (let i = 0; i < n; i++) gull(Math.round(((i * 57 + T * (6 + i * 2)) % (SW + 30)) - 15), Math.round(y + (i % 3) * 13 + Math.sin(T + i * 2) * 3), T, i); };
const boat = (x, y, T, c) => { y += Math.round(Math.sin(T * 1.4 + x) * 0.8); fr(x - 11, y - 4, 22, 5, LN); fr(x - 10, y - 3, 20, 2, c); fr(x - 9, y - 1, 18, 1, '#ffffff'); ob(x - 3, y - 9, 8, 5, '#ffffff'); fr(x - 1, y - 8, 2, 2, '#6fb8ff'); fr(x + 2, y - 8, 2, 2, '#6fb8ff'); fr(x - 7, y - 14, 1, 10, LN); fr(x - 6, y - 14, 4, 3, '#e8414f'); };
const isle = (x, y, w, c) => { for (let i = 0; i < 7; i++) { const k = Math.round(w * (1 - i / 7) * 0.5); fr(x - k, y - i - 1, k * 2, 1, c); } };
const lampC = (x, y, c) => { fr(x, 0, 1, y - 6, LN); fr(x - 6, y - 6, 13, 6, LN); fr(x - 5, y - 5, 11, 4, c); fr(x - 3, y, 7, 2, '#fff6c0'); ctx.globalAlpha = 0.16; for (let i = 0; i < 26; i += 2) fr(x - 6 - i * 0.6, y + 2 + i, 13 + i * 1.2, 2, '#fff0a0'); ctx.globalAlpha = 1; };
const clock = (x, y, T) => { pc(x, y, 7, LN); pc(x, y, 6, '#ffffff'); pxLine(x, y, x + Math.round(Math.cos(T * 0.6 - 1.57) * 4), y + Math.round(Math.sin(T * 0.6 - 1.57) * 4), '#e8414f'); pxLine(x, y, x + 3, y, LN); };
const shelf = (x, y, w) => { fr(x, y, w, 3, LN); fr(x + 1, y, w - 2, 2, '#c08a5a'); let q = x + 2; const C = ['#e8606e', '#6fa8d8', '#f2c04a', '#7cb87a', '#b89ad8', '#ffffff']; for (let i = 0; q < x + w - 14; i++) { const h = 7 + (i * 5) % 4; ob(q + 1, y - h, 3, h, C[i % 6]); q += 4; } fr(x + w - 10, y - 5, 7, 5, LN); fr(x + w - 9, y - 4, 5, 4, '#ffffff'); fr(x + w - 11, y - 10, 9, 6, LN); fr(x + w - 10, y - 9, 7, 4, '#7ccf5a'); };
const bunting = (SW, y, C) => { let px = -4, py = y; for (let x = 0; x <= SW + 8; x += 4) { const yy = y + Math.round(Math.sin(x / 34 * 3.14) * Math.sin(x / 34 * 3.14) * 6); pxLine(px, py, x, yy, '#6a5a6a'); if ((x / 4) % 2 === 0) { const c = C[(x / 8) % C.length]; for (let i = 0; i < 5; i++) fr(x - 2 + Math.floor(i / 2), yy + 1 + i, 5 - Math.floor(i / 2) * 2, 1, c); } px = x; py = yy; } };
const tree = (x, y, c1, c2) => { fr(x - 2, y - 12, 4, 12, LN); fr(x - 1, y - 12, 2, 11, '#8a5a3a'); pc(x, y - 20, 11, LN); pc(x - 6, y - 15, 7, LN); pc(x + 6, y - 15, 7, LN); pc(x, y - 20, 10, c1); pc(x - 6, y - 15, 6, c1); pc(x + 6, y - 15, 6, c1); pc(x - 3, y - 23, 5, c2); };
const tent = (x, y, c) => { for (let i = 0; i < 12; i++) { const w = 6 + i * 2; fr(x - w / 2 - 1, y - 40 + i, w + 2, 1, LN); fr(x - w / 2, y - 40 + i, w, 1, i % 12 < 11 ? c : '#ffffff'); } for (let i = 0; i < 5; i++) fr(x - 15 + i * 6, y - 28, 6, 4, i % 2 ? '#ffffff' : c); fr(x - 15, y - 28, 1, 28, LN); fr(x + 14, y - 28, 1, 28, LN); ob(x - 11, y - 11, 22, 9, '#ffffff'); fr(x - 11, y - 7, 22, 2, c); };
const umb = (x, y, c, T, i) => { const w = Math.round(Math.sin(T * 3 + i)); fr(x + 4, y - 18, 1, 12, LN); for (let k = -10; k <= 10; k++) { const h = Math.round(Math.sqrt(Math.max(0, 100 - k * k)) * 0.62); fr(x + 4 + k + w, y - 18 - h - 1, 1, h + 1, LN); fr(x + 4 + k + w, y - 18 - h, 1, Math.max(0, h - 1), Math.abs(k) % 7 === 3 ? '#ffffff' : c); } };
const pigeon = (x, y, T, i) => { const d = Math.floor(T * 3 + i) % 3 === 0 ? 1 : 0; fr(x - 3, y - 4, 6, 3, LN); fr(x - 2, y - 4, 4, 2, '#a8b0c0'); fr(x + 2, y - 6 + d * 2, 3, 3, LN); fr(x + 2, y - 6 + d * 2, 2, 2, '#6a7a98'); fr(x + 5, y - 5 + d * 2, 1, 1, '#ff9a4a'); fr(x - 1, y - 1, 1, 1, '#e8606e'); fr(x + 1, y - 1, 1, 1, '#e8606e'); };
const curtain = (x, y, w, h, c, c2) => { fr(x - 1, y, w + 2, h + 1, LN); for (let i = 0; i < w; i++) fr(x + i, y, 1, h, i % 4 < 2 ? c : c2); fr(x, y + h - 14, w, 2, '#ffd84a'); };
const city = (x, y, w, h) => { for (let i = 0; i * 9 < w; i++) { const bh = 10 + (i * 13) % 20, bw = Math.min(8, w - i * 9); fr(x + i * 9, y + h - bh, bw, bh, i % 2 ? '#9fb8d0' : '#b4c8dc'); for (let r = 2; r < bh - 2; r += 4) for (let k = 1; k < bw - 1; k += 3) fr(x + i * 9 + k, y + h - bh + r, 1, 2, '#e8f4ff'); } };
/** 천장에 걸린 안내판 (글자 대신 그림) */
const sign = (x, y, w, c, ic) => { fr(x - w / 2 + 5, 0, 1, y, '#6a7486'); fr(x + w / 2 - 6, 0, 1, y, '#6a7486'); ob(x - w / 2, y, w, 13, c); ic(x, y + 6); };
const cup = (x, y) => { for (let i = 0; i < 5; i++) { const w = 13 - i; fr(x - w / 2 - 1, y - 23 + i * 2, w + 2, 2, LN); fr(x - w / 2, y - 23 + i * 2, w, 2, i < 1 ? '#fff2a8' : '#ffd84a'); } for (const m of [-1, 1]) { fr(x + m * 9 - 2, y - 22, 4, 7, LN); fr(x + m * 9 - 1, y - 21, 2, 5, '#ffe88a'); fr(x + m * 7 - 1, y - 20, 2, 3, '#ffd84a'); } fr(x - 4, y - 22, 2, 7, '#fff8d0'); fr(x + 3, y - 21, 2, 7, '#e0a828'); fr(x - 3, y - 13, 6, 2, LN); fr(x - 2, y - 13, 4, 6, LN); fr(x - 1, y - 13, 2, 6, '#e0a828'); fr(x - 6, y - 7, 12, 7, LN); fr(x - 5, y - 6, 10, 5, '#8a5a3a'); fr(x - 3, y - 5, 6, 2, '#ffd84a'); fr(x - 1, y - 20, 3, 3, '#ffffff'); };
export const goldCup = cup;

// ---------- 장면마다 ----------
/** o = { SW, SH, mid, gy, T, K, A, P(이름, dx, dy, 옵션) 서 있는 사람, Wk(이름, 속도, 시작, dy, 옵션) 지나가는 사람, hz 안개 색 } */
/** 가게 창문 안에 선 사람: 창문 칸 밖으로는 안 그림 (지붕 위에 떠 있던 요리사, 12/24) */
const winFolk = (k, x, gy, x0, y0, w, h, q) => { ctx.save(); ctx.beginPath(); ctx.rect(Math.round(x0), Math.round(y0), w, h); ctx.clip(); drawFolk(k, x, gy, Object.assign({ ns: 1, nb: 1 }, q || {})); ctx.restore(); };
/** 구경꾼 발 자리: 장면마다 적은 dy(-14~0)를 바닥 줄 ±1 로 — 바닥에 서게 */
const folkY = (gy, dy) => gy + Math.max(-1, Math.min(1, Math.round((dy + 5) * 0.5)));
const SCN = {
  park(o) { const { SW, mid, gy, T, P, Wk, A } = o; if (A.dark) return; bunting(SW, gy - 104, ['#ff7ab8', '#ffd84a', '#7ec8ff', '#a8e08a']);
    o.hz = '#bfe8ff'; tree(SW * 0.5, gy - 5, '#6cc06a', '#96dc84'); tree(SW * 0.62, gy - 5, '#f2a8c8', '#ffd0e2'); Wk('dadF', 7, 0.1, -5); Wk('girl', 7, 0.24, -4); Wk('momF', -6, 0.55, -6); P('boy', 58, -4); },
  home(o) { const { mid, gy, T, K } = o; lampC(mid + 2, gy - 92, '#f2a8b8'); clock(Math.round(mid - 28 * K), gy - 82, T); shelf(Math.round(mid - 112 * K), gy - 64, 40); },
  lot(o) { const { SW, gy, T, P, Wk } = o; isle(SW * 0.3, gy - 23, 60, '#5a8ab0'); gulls(3, SW, gy - 78, T); o.hz = '#a8d4f4'; P('fishB', 34, -4, { flip: 1 }); Wk('fishC', -5, 0.7, -5); },
  sea(o) { seaside(o, '#4f86b4', '#bfe2ff'); },
  seaS(o) { seaside(o, '#7a4a88', '#e89a88'); },
  seaN(o) { seaside(o, '#1c2f52', '#22345a', 1); },
  rocks(o) { const { SW, gy, T } = o; isle(SW * 0.2, gy - 21, 70, '#16284a'); boat(Math.round((T * 3 + 20) % (SW + 40)) - 20, gy - 19, T, '#6a4a8a'); fr(SW * 0.8, gy - 24, 2, 2, Math.floor(T) % 2 ? '#ffd84a' : '#6a5a2a'); },
  pgate(o) { const { P, Wk } = o; o.hz = '#b8bcc6'; P('fanD', 20, -5, { v: 's' }); P('fanE', 34, -4, { v: 's' }); P('fanB', 6, -5, { v: 's', ns: 1 }); P('fanA', -38, -6); P('fanC', -74, -5, { v: 's' }); Wk('dadF', 6, 0.9, -7); },
  pfood(o) { const { P, Wk, SW, gy } = o; bunting(SW, gy - 70, ['#e8414f', '#ffffff', '#ff8a3c']); o.hz = '#f4e2c4'; const { mid, K, T } = o; for (const [d, q] of [[-95, 8], [90, 6]]) { const x = Math.round(mid + d * K - 20); fr(x + 3, gy - 21, 34, 9, '#c89a6a'); winFolk('chef', x + 20 + q, gy - 1, x + 3, gy - 21, 34, 9, { bob: T + d }); fr(x + 4, gy - 12, 32, 3, LN); fr(x + 5, gy - 12, 30, 2, '#c98a5a'); for (const z of d < 0 ? [6, 11, 16] : [6, 11, 32]) { fr(x + z - 2, gy - 15, 5, 3, LN); fr(x + z - 1, gy - 15, 3, 2, z % 2 ? '#d9822b' : '#e8414f'); } } P('fanB', -58, -5, { v: 'b' }); P('fanD', 62, -5, { v: 'b' }); Wk('fanE', 8, 0.3, -7); },
  pstand(o) { stands(o, 0.55); }, prain(o) { stands(o, 0.4); }, pwin(o) { stands(o, 1); },
  whall(o) { const { P, Wk } = o; o.hz = '#efe2cc'; P('staff', 52, -5, { flip: 1 }); Wk('gentA', 4, 0.05, -7); Wk('ladyB', 4, 0.17, -7); },
  wdress(o) { const { P, gy, mid, K } = o; lampC(mid, gy - 100, '#ffd84a'); o.hz = '#f6d6e2'; P('staff', -46, -5); P('ladyA', 52, -5, { flip: 1 }); },
  wstudio(o) { const { P, gy, SW, T } = o; o.hz = '#eceaf2'; P('parM', 58, -3, { v: 's', flip: 1 }); P('clerk', -64, -5, { v: 's' }); const x = Math.round(o.mid - 54 * o.K); pc(x + 6, gy - 22, 9, LN); pc(x + 6, gy - 22, 8, '#ffe88a'); pc(x + 3, gy - 25, 3, '#fff8d0'); fr(0, 6, SW, 2, '#b8b4c4'); for (let i = 0; i < SW; i += 34) fr(i + 12, 8, 6, 7, i % 3 ? '#8a8698' : '#5a5668'); },
  wselect(o) { const { mid, gy } = o; lampC(mid - 40, gy - 108, '#8fb8e8'); lampC(mid + 40, gy - 108, '#8fb8e8'); },
  kroom(o) { const { mid, gy, K, T } = o; clock(Math.round(mid - 6 * K), gy - 70, T); shelf(Math.round(mid - 104 * K), gy - 62, 38); },
  kmorn(o) { const { mid, gy, K, T } = o; clock(Math.round(mid - 6 * K), gy - 70, T); shelf(Math.round(mid - 104 * K), gy - 62, 38); lampC(mid, gy - 100, '#ffd0a0'); },
  kshop(o) { const { mid, gy, K } = o; lampC(mid - 20, gy - 86, '#e8c078'); shelf(Math.round(mid + 40 * K), gy - 78, 44); },
  klot(o) { const { SW, gy } = o; tree(SW * 0.86, gy - 4, '#5aa84a', '#86cc6a'); },
  kdusk(o) { const { Wk } = o; if (o.A.mons) return; o.hz = '#7a3a5a'; o.a = 0.16; Wk('uncle', -5, 0.5, -5); },
  tairport(o) { const { mid, gy, P, Wk, T } = o; sign(mid + 34, gy - 106, 46, '#2f4f8a', (x, y) => { fr(x - 16, y - 1, 10, 3, '#ffffff'); fr(x - 12, y - 4, 3, 9, '#ffffff'); fr(x - 2, y - 3, 16, 2, '#ffd84a'); fr(x - 2, y + 1, 11, 2, '#ffffff'); });
    o.hz = '#dfe8f2'; P('bizM', -66, -6, { v: 's' }); Wk('pilot', 9, 0.05, -7); Wk('crew', 9, 0.22, -7); Wk('travF', -7, 0.6, -5); P('travM', 74, -5, { flip: 1 }); if (Math.floor(T) % 9 === 0) fr(mid + 18, gy - 103, 2, 2, '#ff4d6d'); },
  tplane(o) { const { SW, gy, T, P } = o; for (let x = 0; x < SW; x += 44) { ob(x + 3, gy - 94, 38, 14, '#f8f2e6'); fr(x + 4, gy - 84, 36, 3, '#d8cfc0'); fr(x + 19, gy - 88, 6, 1, '#a89e8c'); } o.hz = '#efe6d8'; const L = ['uncle', 'ladyC', 'bizM', 'momF', 'tourM', 'gentB', 'britB', 'dadF']; for (let i = 0, x = 19; x < SW; x += 40, i++) drawFolk(L[i % 8], x, gy - 5, { cut: 0.36, haze: o.hz, a: 0.08, bob: T * 0.5 + i, ns: 1 }); for (let x = 4; x < SW; x += 40) { fr(x, gy - 13, 30, 15, LN); fr(x + 1, gy - 12, 28, 13, '#3a5a9a'); fr(x + 1, gy - 12, 28, 2, '#5a7aba'); } },
  tlondon(o) { const { SW, gy, T, K } = o; o.hz = '#9aa4b2'; const S = SW + 40; /** @type {any[]} */ ([['britA', 7, 0.1, '#30323d'], ['britB', -6, 0.5, '#e8414f'], ['bizM', 6, 0.75, '#3a78c0']]).forEach(([k, v, p, c], i) => { const x = v > 0 ? ((T * v + p * S) % S) - 20 : S - 20 - ((T * -v + p * S) % S); drawFolk(k, x, gy - 1, { v: 's', flip: v < 0, walk: T, haze: o.hz, a: 0.12 }); umb(Math.round(x) - (v < 0 ? 6 : 2), gy - 7, c, T, i); }); },
  tparis(o) { const { gy, T, P, Wk, mid, K, SW } = o; o.hz = '#f0b498'; const ex = Math.round(mid - 44 * K); for (const d of [-5, 5]) pxLine(ex, gy - 26, ex + d, gy - 5, '#8a5a3a'); ob(ex - 7, gy - 28, 14, 12, '#fffaf0'); fr(ex - 5, gy - 26, 10, 8, '#ffb88a'); fr(ex - 1, gy - 24, 2, 6, '#5a3a4a'); fr(ex - 3, gy - 19, 6, 1, '#5a3a4a'); P('parM', -58, -5, { v: 's' }); P('parF', 78, -5, { flip: 1 }); Wk('tourF', 6, 0.3, -7); for (let i = 0; i < 4; i++) pigeon(Math.round(mid + (-20 + i * 26) * K), gy + 16 + (i % 2) * 7, T, i); },
  tflor(o) { const { P, Wk, gy, T, mid, K } = o; o.hz = '#f4c49a'; P('itaM', 60, -5, { flip: 1 }); P('itaF', 74, -4, { flip: 1 }); Wk('tourM', 6, 0.6, -6); gulls(2, o.SW, gy - 118, T); for (let i = 0; i < 3; i++) pigeon(Math.round(mid + (-54 + i * 40) * K), gy + 18 + (i % 2) * 6, T, i); },
  trome(o) { const { P, gy, T, mid, K } = o; o.hz = '#e8dcc4'; P('tourF', -58, -3, { v: 'b' }); P('tourM', -74, -2, { v: 'b' }); P('itaM', 56, -3, { v: 'b' }); P('itaF', 71, -2); for (let i = 0; i < 4; i++) pigeon(Math.round(mid + (-40 + i * 30) * K), gy + 18 + (i % 2) * 7, T, i); },
  a10magic(o) { const { SW, gy, P, Wk, A } = o; bunting(SW, gy - 116, ['#ff7ab8', '#ffffff', '#b48af0', '#ffd84a']); o.hz = '#d8ecff'; if (A.mons) return; if (!A.elder10) Wk('dadF', 6, 0.1, -5); P('momF', 82, -4, { flip: 1 }); P('girl', 96, -3, { flip: 1 }); },
  a10safari(o) { const { gy, T, mid, K } = o; for (let i = 0; i < 5; i++) { const x = Math.round(((i * 61 + T * 7) % (o.SW + 40)) - 20), y = Math.round(gy - 92 + (i % 3) * 9), u = Math.sin(T * 6 + i) > 0 ? 1 : 0; fr(x - 3, y - u, 3, 1, '#3a2444'); fr(x, y + 1 - u, 1, 1, '#3a2444'); fr(x + 1, y - u, 3, 1, '#3a2444'); } fr(Math.round(mid - 108 * K), gy - 22, 2, 22, LN); ob(Math.round(mid - 118 * K), gy - 30, 24, 10, '#d8a868'); fr(Math.round(mid - 114 * K), gy - 27, 14, 1, LN); fr(Math.round(mid - 114 * K), gy - 24, 10, 1, LN); },
  a10euro(o) { const { P, A } = o; if (A.mons) return; o.hz = '#5a3a6a'; o.a = 0.2; P('ladyB', -98, -6, { v: 'b' }); P('travM', -84, -6, { v: 'b' }); P('girl', 92, -5, { v: 'b' }); P('dadF', 104, -6, { v: 'b' }); },
  thome(o) { const { mid, gy, K, T } = o; lampC(mid - 4, gy - 96, '#ff9fcf'); clock(Math.round(mid + 20 * K), gy - 88, T); shelf(Math.round(mid - 104 * K), gy - 58, 46); ob(Math.round(mid - 40 * K), gy - 92, 20, 16, '#fff6e6'); fr(Math.round(mid - 40 * K) + 3, gy - 86, 14, 7, '#a8dcff'); fr(Math.round(mid - 40 * K) + 7, gy - 89, 6, 10, '#c8708a'); },
  hkitchen(o) { const { SW, gy, mid, K } = o; for (let x = -10, i = 0; x < SW; x += 34, i++) { if (i === 3) { ob(x + 3, gy - 92, 28, 9, '#c8d0da'); ob(x + 9, gy - 104, 16, 12, '#dfe6ee'); continue; } ob(x + 1, gy - 104, 32, 30, '#ffffff'); fr(x + 16, gy - 104, 1, 30, '#c8d0da'); fr(x + 13, gy - 92, 2, 6, '#a0a6b0'); fr(x + 19, gy - 92, 2, 6, '#a0a6b0'); fr(x + 1, gy - 76, 32, 2, '#e4e8ee'); }
    fr(0, gy - 62, SW, 2, '#a0a6b0'); for (let i = 0, x = Math.round(mid - 84 * K); i < 5; i++, x += 13) { fr(x + 3, gy - 60, 1, 4, '#6a7080'); if (i % 2) { fr(x, gy - 56, 7, 9, LN); fr(x + 1, gy - 55, 5, 7, '#8a919e'); } else { fr(x + 2, gy - 56, 3, 8, '#8a5a3a'); pc(x + 3, gy - 46, 3, LN); pc(x + 3, gy - 46, 2, '#c8d0da'); } } },
  hmart(o) { const { SW, gy, T, P, Wk } = o; const S = [['#e8414f', 'fruit'], ['#3f8a34', 'leaf'], ['#3a78c0', 'milk']]; S.forEach(([c], i) => sign(SW * (0.18 + i * 0.32), gy - 82, 30, c, (x, y) => { if (i === 0) { pc(x - 5, y + 1, 3, '#ff9a8a'); pc(x + 1, y + 1, 3, '#ffd84a'); pc(x + 7, y + 1, 2, '#b45cff'); } else if (i === 1) { fr(x - 5, y - 3, 10, 7, '#7ccf5a'); fr(x - 1, y - 4, 2, 9, '#dff6d0'); } else { fr(x - 4, y - 4, 7, 9, '#ffffff'); fr(x - 4, y - 1, 7, 3, '#9fd8ff'); } }));
    const C = ['#ff7ab8', '#ffd84a', '#6fb8ff', '#7ccf5a', '#ff8a3c', '#ffffff', '#b89ad8']; for (let r = 0; r < 2; r++) { const y = gy - 60 + r * 20; fr(0, y - 1, SW, 18, '#dfe4ea'); for (let x = 1, i = r * 3; x < SW; i++) { const w = 5 + (i * 7) % 5, h = 9 + (i * 5) % 6; ob(x + 1, y + 15 - h, w, h, C[i % 7]); fr(x + 2, y + 17 - h, w - 2, 2, 'rgba(255,255,255,0.75)'); x += w + 2; } fr(0, y + 15, SW, 3, '#8a919e'); fr(0, y + 15, SW, 1, '#c8ced8'); for (let x = 8; x < SW; x += 22) fr(x, y + 16, 8, 2, '#ffd84a'); }
    fr(0, gy - 20, SW, 16, LN); fr(0, gy - 19, SW, 14, '#e8414f'); for (let x = 6; x < SW; x += 30) { fr(x, gy - 16, 18, 8, '#ffffff'); fr(x + 2, gy - 14, 8, 2, '#e8414f'); fr(x + 2, gy - 11, 12, 1, '#c8ced8'); }
    o.hz = '#eef0f4'; P('clerk', 66, -8, { cut: 0.3 }); P('granny', -78, -4, { v: 's' }); Wk('shopF', -7, 0.35, -5); Wk('shopM', 6, 0.05, -6); Wk('boy', 9, 0.62, -5); },
  hliving(o) { const { mid, gy, K, T, A, SW, P } = o; const vx = Math.round(mid + 40 * K), h = gy - 18, nt = !!A.night; if (nt) { fr(vx, 12, 76, h, '#141a38'); for (let i = 0; i < 26; i++) if ((Math.floor(T * 2) + i) % 5) fr(vx + scat(i) * 74, 14 + scat(i, 1) * (gy - 104), 1, 1, '#ffffff'); pc(vx + 22, gy - 116, 6, '#fff6c0'); pc(vx + 25, gy - 118, 5, '#141a38'); } city(vx, gy - 82, 76, 52); if (nt) { fr(vx, gy - 82, 76, 52, 'rgba(14,18,48,0.72)'); for (let i = 0; i < 16; i++) if (scat(i, 6) < 0.6) fr(vx + 4 + scat(i, 7) * 68, gy - 60 + scat(i, 8) * 26, 2, 2, '#ffd88a'); } fr(vx, gy - 30, 76, 2, '#a0a6b0'); for (let i = 0; i < 9; i++) fr(vx + i * 9, gy - 30, 1, 24, '#c8d0da'); fr(vx + 37, 12, 2, h, LN); for (let i = 0; i < (nt ? 0 : 3); i++) { const x = vx + ((i * 31 + T * 2) % 90) - 12, y = gy - 128 + i * 15; if (x > vx && x < vx + 58) { fr(x, y, 14, 4, '#ffffff'); fr(x + 3, y - 3, 7, 3, '#ffffff'); } } curtain(vx - 5, 10, 12, gy - 16, '#ffd8e8', '#f6bcd2'); if (vx + 66 < SW) curtain(vx + 66, 10, 12, gy - 16, '#ffd8e8', '#f6bcd2');
    lampC(mid - 8, gy - 88, '#f2c04a'); shelf(Math.round(mid - 104 * K), gy - 58, 46); clock(Math.round(mid + 14 * K), gy - 84, T); if (A.guests) { P('fishA', 66, 0, { flip: 1, a: 0 }); P('fishB', 86, 0, { flip: 1, a: 0 }); } },
  hpier(o) { const { SW, gy, T, P, mid, K } = o; isle(SW * 0.25, gy - 29, 60, '#6a7ab0'); boat(Math.round(SW - ((T * 4) % (SW + 40)) + 20), gy - 26, T, '#e8414f'); gulls(4, SW, gy - 92, T); tent(Math.round(mid - 82 * K), gy - 3, '#3a78c0'); o.hz = '#e8c0b0'; P('gentB', -82, -5, { cut: 0.24 }); rodder(o, 'fishC', -56, 0.8); rodder(o, 'fishA', 72, 1.7); rodder(o, 'tourM', 94, 2.6); },
  bapt(o) { const { Wk } = o; o.hz = '#e2ebf3'; Wk('granny', 5, 0.12, -7); },
  bgroom(o) { const { mid, gy } = o; lampC(mid - 44, gy - 100, '#ff9fc4'); lampC(mid + 58, gy - 100, '#7cc8b8'); },
  bvet(o) { const { mid, gy, P, A, T, K } = o; clock(Math.round(mid + 30 * K), gy - 98, T); if (!A.mons) { o.hz = '#dff4ee'; P('momF', 98, -4, { nb: 1 }); } },
  bhill(o) { const { SW, gy, T } = o; gulls(2, SW, gy - 96, T); },
  nrest(o) { const { P, Wk, gy, T, SW } = o; o.hz = '#d0dce8'; P('granny', -72, -5, { v: 's' }); P('uncle', 38, -6, { v: 's' }); Wk('boy', 10, 0.2, -6); Wk('momF', 8, 0.05, -7); gulls(0, SW, gy, T); },
  njeon(o) { const { P } = o; o.hz = '#e8cc9a'; P('auntie', -62, -5); P('uncle', 56, -6, { flip: 1 }); },
  ninlaw(o) { const { P, A, mid, gy, K } = o; lampC(Math.round(mid + 46 * K), gy - 92, '#f2d08a'); if (A.kin) { o.hz = '#e8d4b4'; P('uncle', -70, -6); P('granny', -50, -6); P('auntie', 44, -6, { flip: 1 }); P('gentB', 60, -6, { flip: 1 }); P('girl', -88, -4, { nb: 1 }); } },
  nsun(o) { const { SW, gy, T, P } = o; isle(SW * 0.86, gy - 31, 50, '#4a3a78'); boat(Math.round(SW * 0.16), gy - 28, T, '#6a4a8a'); gulls(2, SW, gy - 74, T); o.hz = '#a8587a'; o.a = 0.16; P('momF', -80, -4, { v: 'b' }); P('dadF', -66, -4, { v: 'b' }); P('ladyC', 84, -4, { v: 'b' }); }
};
/** 바닷가: 섬·배·갈매기 + 옆에서 낚시하는 사람들 */
function seaside(o, isl, hz, night) { const { SW, gy, T } = o; isle(SW * 0.72, gy - 22, 64, isl); isle(SW * 0.16, gy - 22, 40, isl); boat(Math.round((T * 3.5) % (SW + 40)) - 20, gy - 18, T, night ? '#4a3a6a' : '#ffffff'); if (!night) gulls(3, SW, gy - 86, T); o.hz = hz; o.a = night ? 0.24 : 0.08; rodder(o, 'fishC', -92, 0.4); rodder(o, 'fishB', 94, 1.9); }
/** 바다 쪽을 보고 낚시하는 사람 (뒷모습 + 낚싯대) */
function rodder(o, k, dx, p) { const { mid, gy, T, K } = o, x = Math.round(mid + dx * K), b = Math.round(Math.sin(T * 1.2 + p) * 1.5); pxLine(x + 5, gy - 14, x + 13, gy - 38 + b, '#4a3a34'); pxLine(x + 13, gy - 38 + b, x + 15, gy - 22, 'rgba(255,255,255,0.55)'); fr(x + 14, gy - 22, 2, 2, '#ff5247'); drawFolk(k, x, gy, { v: 'b', haze: o.hz, a: o.a, bob: T + p }); }
/** 응원석: 앞줄 의자에 앉은 관중 뒷모습 (hype = 들썩이는 정도) */
function stands(o, hype) { const { SW, SH, mid, gy, T, A } = o, L = ['fanA', 'fanD', 'fanB', 'dadF', 'fanE', 'fanC', 'momF', 'fanB', 'fanC']; const j = (A.hr || A.walk) ? 1 : hype;
  for (let r = 0; r < 3; r++) for (let i = 0; i < Math.ceil(SW / 15) + 1; i++) { const q = (i * 7 + r * 5) % 11; if (q > 7) continue; const x = 7 + i * 15 + (r % 2) * 6, y = gy + 19 + r * 16, up = Math.max(0, Math.sin(T * (5 + (i % 3)) + i * 1.7 + r)) * 3 * j; if (Math.abs(x - mid) < 8 && r === 0) continue; drawFolk(L[(i + r * 4) % 9], x, y + 6 - up, { v: 'b', cut: 0.42, ns: 1, haze: '#2a2c44', a: 0.16 }); ob(x - 6, y - 3, 12, 9, (Math.abs(x - mid) < SW * 0.32 ? '#d8303e' : '#2f4fa8')); fr(x - 6, y - 3, 12, 2, 'rgba(255,255,255,0.3)'); } }

export function sceneryBack(mode, SW, SH, mid, gy, T, A) {
  const f = SCN[mode]; if (!f) return; const K = CUTK, o = { SW, SH, mid, gy, T, K, A, hz: '', a: 0.08, P: null, Wk: null }; let n = 0;
  o.P = (k, dx, dy, q) => drawFolk(k, mid + dx * K, q && q.cut ? gy + dy : folkY(gy, dy), Object.assign({ haze: o.hz, a: o.a, bob: T + n++ * 1.3 }, q || {}));
  o.Wk = (k, sp, p, dy, q) => { const S = SW + 44, x = sp > 0 ? ((T * sp + p * S) % S) - 22 : S - 22 - ((T * -sp + p * S) % S); drawFolk(k, x, folkY(gy, dy), Object.assign({ v: 's', flip: sp < 0, walk: T + n++ * 0.4, haze: o.hz, a: o.a, bob: T + n }, q || {})); };
  f(o);
}
