// @ts-nocheck — 숫자·색이 섞인 그림 표라 타입 검사를 끔 (tests/unit/monart.test.mjs 가 모두 그려 봄)
// ===================== 오빠 기강잡기 그림 (12/29): 샌드백 인형 옷을 입은 오뚝이 오빠 · 수상한 택배 =====================
// 태도 다섯 가지(sandhus0~4@: 말대꾸 · 딴청 · 반성 · 설거지 · 「희수 말이 다 맞아」) + 맞는 순간(sandhusH@). 오빠는 어느 그림에서나 낚싯대를 들고 있고, 다친 그림은 만들지 않음.
import { ctx } from '../sys/dom.js';
import { G } from '../core/state.js';
import { MK, art, artCanvas } from './monart.js';
import { drawSpr, makeSpr, mkCanvas, pEll } from './sprite.js';
import { W2S, pRingE, shadow, txt } from './render.js';
import { guildEmb } from './guildart.js';
import { tt } from '../sys/i18n.js';

const BAG = '#d8485a', BAG2 = '#a82c42', SKIN = '#ffdcc2', HAT = '#e6d39e', HAT2 = '#b8a46e', VEST = '#8f8c5a', GLOVE = '#ff8ab8';
/** 낚싯대: 오른손에서 위로, 끝에 찌. flag = 끝에 흰 손수건 */
function rod(q, flag) {
  q.L('#3a3a46', m => m.l([[82, 74], [96, 6]], 2), { flat: 1 }); q.L('#c98a3a', m => m.l([[80, 84], [84, 66]], 4), { sd: 1 }); q.L('#9aa0aa', m => m.e(88, 66, 4, 4), { sd: 1 }); q.F('#5a6070', m => m.e(88, 66, 1.6, 1.6));
  if (flag) { q.L('#ffffff', m => m.p([[96, 5], [112, 9], [108, 15], [112, 22], [94, 19]]), { sd: 2 }); q.F('#d8dce8', m => { m.r(99, 11, 7, 1); m.r(99, 15, 6, 1); }); }
  else { q.F('#c8ccd8', m => m.q([96, 6], [106, 20], [104, 40], 1)); q.L('#ffffff', m => m.e(104, 45, 3, 4), { flat: 1 }); q.F('#e8414f', m => { m.e(104, 43, 3, 2.4); }); q.F('#ffd84a', m => m.r(103, 37, 2, 3)); }
}
/** face = q.face 옵션 · look 눈이 옆으로 간 정도 · kind 태도 */
function hus(q, kind, face, look = 0) {
  const wash = kind >= 3 && kind < 9;
  q.L('#3a3f58', m => { m.e(54, 101, 36, 13); m.r(20, 92, 68, 8); }, { sd: 3 }); q.F('#5a6080', m => m.r(26, 95, 56, 2)); q.F('#ffd84a', m => m.r(48, 103, 12, 3)); // 오뚝이 밑동
  if (kind !== 3) rod(q, kind === 4); else rod(q, 0);
  const b = q.L(BAG, m => { m.rr(20, 20, 68, 80, 26); }, { sd: 6 }); // 샌드백
  q.F(BAG2, m => { m.r(18, 78, 72, 3); m.r(18, 92, 72, 3); }, { in: b }); q.F('#ffffff', m => { for (let i = 0; i < 9; i++) { m.r(22 + i * 8, 80, 4, 1); m.r(22 + i * 8, 94, 4, 1); } }, { in: b });
  if (!wash) { q.L(VEST, m => { m.rr(26, 70, 20, 28, 3); m.rr(62, 70, 20, 28, 3); }, { sd: 2, in: b }); for (const x of [30, 66]) { q.L('#6e6c44', m => m.rr(x, 80, 12, 9, 2), { sd: 1 }); q.F('#b0ad78', m => m.r(x, 80, 12, 2)); } }
  else { q.L('#ffffff', m => { m.rr(32, 68, 44, 32, 6); }, { sd: 2, in: b }); q.F('#ffb6d0', m => { m.r(32, 70, 44, 2); for (let i = 0; i < 6; i++) m.e(36 + i * 8, 98, 4, 3); }, { in: b }); q.L('#ffd6e6', m => m.rr(44, 80, 20, 12, 3), { sd: 1 }); q.F('#ff8ab8', m => { m.e(51, 85, 2.4, 2.2); m.e(56, 85, 2.4, 2.2); m.p([[49, 86], [58, 86], [53.5, 91]]); }); }
  // 얼굴이 나온 구멍
  q.L('#8c2236', m => m.e(54, 47, 27, 24), { flat: 1 }); q.L(SKIN, m => m.e(54, 48, 24, 21), { sd: 2 }); q.F('#f0bb9c', m => m.q([44, 66], [54, 70], [64, 66], 1)); // 두 턱
  q.F('#2a1c1c', m => { m.r(31, 38, 4, 9); m.r(73, 38, 4, 9); });
  q.face(54 + look, 47, 10, Object.assign({ r: 3, w: 12, my: 58, ck: '#ff9fa8', c: '#1b1418' }, face));
  // 벙거지
  q.L(HAT, m => { m.rr(32, 12, 44, 22, 12); }, { sd: 3 }); q.F('#d8c48c', m => m.r(33, 27, 42, 2)); q.L(HAT2, m => m.rr(25, 29, 58, 7, 3), { sd: 2 }); q.F('#8f8c5a', m => { m.r(52, 18, 5, 3); }); q.F('#f4e6be', m => m.r(39, 16, 9, 2));
  // 손: 오른손은 늘 낚싯대
  q.L(wash ? GLOVE : SKIN, m => m.e(83, 76, 7, 6), { sd: 2 }); if (wash) q.F('#ffc0da', m => m.r(78, 71, 8, 2));
  if (kind === 3) { q.L('#ffffff', m => m.e(17, 74, 13, 12), { sd: 2 }); q.F('#d8ecff', m => m.e(17, 74, 8, 7)); q.L(GLOVE, m => m.e(25, 79, 7, 6), { sd: 2 }); for (const [x, y, r] of [[8, 64, 4], [27, 63, 3], [13, 88, 4], [22, 90, 3]]) { q.L('#eaf6ff', m => m.e(x, y, r, r), { flat: 1, o: '#8ab8e0' }); q.F('#ffffff', m => m.r(x - 1, y - 2, 2, 1)); } }
  else if (kind === 4) q.L(GLOVE, m => m.e(26, 82, 7, 6), { sd: 2 });
  else q.L(SKIN, m => m.e(24, kind === 2 ? 86 : 80, 7, 6), { sd: 2 });
}
const O = { crown: 0 };
art('sandhus0@', 112, 114, 3, q => hus(q, 0, { b: '1', m: 's' }), O); // 말대꾸
art('sandhus1@', 112, 114, 3, q => { hus(q, 1, { e: 'dot', m: 'o', w: 7, b: 'f' }, 4); q.F('#6a5a8a', m => { m.r(12, 40, 2, 11); m.r(12, 40, 7, 2); m.r(18, 40, 2, 9); m.e(11, 51, 3, 2.4); m.e(17, 49, 3, 2.4); }); }, O); // 딴청: 휘파람
art('sandhus2@', 112, 114, 3, q => hus(q, 2, { b: 's', m: 'w', sw: 1 }), O); // 반성
art('sandhus3@', 112, 114, 3, q => hus(q, 3, { e: 'half', b: 's', m: '-', w: 9 }), O); // 설거지
art('sandhus4@', 112, 114, 3, q => hus(q, 4, { e: 'sh', m: 'v', w: 14 }), O); // 희수 말이 다 맞아
art('sandhusH@', 112, 114, 3, q => hus(q, 9, { e: 'x', m: 'o', w: 10, b: 's' }), O); // 맞는 순간

/** 수상한 택배 상자 (칸 = 화면 2배). v 0 작은 것 · 1 길쭉한 것(누가 봐도 낚싯대) · 2 큰 것 */
export function parcel(v) {
  const [w, h] = v === 1 ? [92, 22] : v === 2 ? [48, 40] : [32, 26], c = mkCanvas(w + 4, h + 4), g = c.getContext('2d'), R = (col, x, y, a, b) => { g.fillStyle = col; g.fillRect(x + 2, y + 2, a, b); };
  R(MK, -1, -1, w + 2, h + 2); R('#c89a5e', 0, 0, w, h); R('#dcb078', 0, 0, w, Math.round(h * 0.36)); R('#a87c46', 0, h - 3, w, 3); R('#a87c46', w - 3, Math.round(h * 0.36), 3, h);
  const tx = v === 1 ? 40 : Math.round(w / 2 - 4); R('#f2e2b8', tx, 0, 8, h); R('#d8c490', tx, 0, 1, h); R('#d8c490', tx + 7, 0, 1, h);
  const lx = v === 1 ? 58 : 4, ly = Math.round(h * 0.45); R('#ffffff', lx, ly, 13, 9); R('#8a8a9a', lx + 2, ly + 2, 9, 1); R('#8a8a9a', lx + 2, ly + 4, 6, 1); R('#2b1b24', lx + 2, ly + 6, 1, 2); R('#2b1b24', lx + 4, ly + 6, 2, 2); R('#2b1b24', lx + 7, ly + 6, 1, 2); R('#2b1b24', lx + 9, ly + 6, 2, 2);
  if (v) { const fx = v === 1 ? 12 : 30, fy = ly + 1; R('#e8414f', fx, fy, 10, 7); R('#ffffff', fx + 4, fy + 1, 2, 3); R('#ffffff', fx + 4, fy + 5, 2, 1); } // 「취급 주의」
  return c;
}

// ---------- 필드 (render.js 가 부름, G.raid.sand 일 때만) ----------
const SDC = /** @type {Record<string, any>} */ ({});
const boxSpr = v => SDC[v] || (SDC[v] = makeSpr(parcel(v), 2));
/** 창·결과에 쓰는 오빠 그림 (태도 0~4) */
export const sandURL = m => SDC['u' + m] || (SDC['u' + m] = artCanvas('sandhus' + m + '@').toDataURL());
/** 바닥: 말대꾸 = 줄어드는 금빛 고리(남은 시간) · 보리가 막을 때 = 쓰다듬을 자리 */
export function drawSandFloor() {
  const V = G.raid.sand, e = V.e, ev = V.ev; if (!ev || !e) return; const p = Math.min(1, ev.t / ev.dur), pu = 0.5 + 0.5 * Math.sin(G.time * 12);
  if (ev.k === 'talk') { pEll(ctx, e.x, e.y, 34, 17, `rgba(255,216,74,${0.24 + 0.14 * pu})`); pRingE(e.x, e.y, 34, 17, '#ffb020'); const r = 34 + (1 - p) * 26; pRingE(e.x, e.y, r, r * 0.5, '#ffd84a'); pRingE(e.x, e.y, r + 1, (r + 1) * 0.5, '#fff3b0'); }
  else { pEll(ctx, ev.x, ev.y, 24, 12, `rgba(255,138,184,${0.2 + 0.14 * pu})`); pRingE(ev.x, ev.y, 24, 12, '#ff7ab8'); if (ev.pet > 0) { const k = Math.min(1, ev.pet / 0.4); pRingE(ev.x, ev.y, 24 * k, 12 * k, '#ffffff'); } }
}
/** 길드 깃발 (문장) */
const flagSpr = (e, c, l) => { const k = 'f' + e + '|' + c + (l ? 'l' : ''); if (SDC[k]) return SDC[k]; const v = mkCanvas(30, 62), g = v.getContext('2d'), R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(l ? 30 - x - w : x, y, w, h); }; R(2, 4, 5, 58, MK); R(3, 5, 3, 56, '#d8c0a0'); R(3, 5, 1, 56, '#f0dcc0'); R(1, 0, 7, 6, MK); R(2, 1, 5, 4, '#ffd84a'); g.drawImage(guildEmb(e, c), l ? 2 : 8, 8); return SDC[k] = makeSpr(v, 2); };
/** 둘레의 길드원: 콤보가 이어지면 폴짝폴짝 */
export function drawSandLayer(L) {
  const V = G.raid.sand, e = V.e; for (const m of V.mates) L.push({ y: m.y, f: () => { const h = m.s.h[0], b = m.s.b, hot = V.comb > 12 || (V.ev && V.ev.k === 'talk'), up = Math.abs(Math.sin(G.time * (hot ? 7 : 2) + m.ph)) * (hot ? 6 : 1); shadow(m.x, m.y, 12); const bx = m.x + (m.x < G.world.W / 2 ? -13 : 13); if (b) { shadow(bx, m.y, 9); drawSpr(b, bx, m.y); } drawSpr(h, m.x, m.y - up); } });
  if (V.gd && e) for (const x of [-38, 38]) L.push({ y: 316 - 44, f: () => { const s = flagSpr(V.gd.e, V.gd.c, x < 0), fx = G.world.W / 2 + x; shadow(fx + (x < 0 ? 5 : -5), 316 - 44, 7); drawSpr(s, fx, 316 - 44); } });
  for (const b of G.raid.sand.box) L.push({ y: b.y, f: () => { const s = boxSpr(b.v); shadow(b.x, b.y, s.W * 0.9); drawSpr(s, b.x, b.y); } });
}
/** 글자: 말대꾸하는 동안 머리 위 ×2 · 막아선 보리 위 「쓰다듬기」 */
export function drawSandOver(U) {
  const V = G.raid.sand, e = V.e, ev = V.ev; for (const m of V.mates) { const [x, y] = W2S(m.x, m.y - 27); txt(m.n, x, y, U * 4, '#ffffff', '#2b1b24'); }
  if (!ev || !e || G.state !== 'play') return;
  if (ev.k === 'talk') { const [x, y] = W2S(e.x + 25, e.y - e.h * 0.62), k = 1 + 0.12 * Math.sin(G.time * 12); txt('×2', x, y, U * 8 * k, '#ffd84a', '#2b1b24'); }
  else { const [x, y] = W2S(ev.x, ev.y - 25 - Math.abs(Math.sin(G.time * 5)) * 2); txt(tt('draw/sandart.1'), x, y, U * 5, '#ffffff', '#d0306e'); }
}
