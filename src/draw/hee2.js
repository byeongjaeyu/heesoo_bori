// ===================== 희수 2배 도트 (28×42, 11/25) =====================
// 화면 크기는 예전(14×21)과 같고 칸만 2배로 잘게 — 장비마다 모양이 달라 보이게.
// look = { hat, cloth, shoe, bag } 모양 + 색. 장비 → 모양은 HEE_LOOK(장비 id), 없으면 아이콘으로 짐작.



import { BASEPAL } from './sprites.js';
import { shadeHex } from '../core/util.js';
import { mkCanvas } from './sprite.js';
import { ITEMS, defOf } from '../core/data.js';
import { newPD } from '../core/save.js';
import { hairPal, visEq } from '../core/items.js';
import { cosBoriPaint, cosLook, ribbonPaint, robotPaint } from './costume.js';
import { fairyBori, fairyPaint, fishBori, fishPaint } from './coswear.js';
import { dragonBori, dragonPaint, roseBori, rosePaint, swanBori, swanPaint } from './coswear2.js';
import { curtainBori, curtainPaint } from './coswear3.js';

export const HR = 2; // 해상도 배수
const HEE_LOOK = {
  hat: { hg_cap: 'ballcap', star_cap: 'capTiara', fire_pin: 'spark', fd_ribbon: 'bow', bn_pin: 'binyeo', cap_tiara: 'capTiara', cap_rainbow: 'capRainbow', bucket: 'bucket', cheercap: 'ballcap', pearlpin: 'pin', veil: 'veil', ev_band: 'pin', sb_hat: 'bucket', wo_helmet: 'ballcap', wc_tiara: 'pin', sn_cap: 'bucket', cb_beret: 'bucket', k7_scarf: 'bucket', k8_hat: 'bucket', sl_daenggi: 'pin', rb_roll: 'pin', pv_tiara: 'veil', k5_cap: 'ballcap', h6_strawhat: 'bucket', o9_visor: 'capTiara', bt_towel: 'pin', p10_band: 'pin', st_headset: 'pin' },
  cloth: { hg_vest: 'vest', star_coat: 'coat', fire_dress: 'dress', fd_dress: 'dress', bn_cardi: 'coat', fleece: 'fleece', hoodie: 'hoodie', padding: 'pad', aurorapad: 'pad', coat: 'coat', longpad: 'longpad', goosepad: 'longpad', vest: 'vest', uniform: 'jersey', wdress: 'gown', dress2: 'dress', ev_suit: 'hoodie', sb_suit: 'vest', wo_jacket: 'jersey', wc_dress: 'dress', sn_pajama: 'hoodie', cb_coat: 'coat', k7_apron: 'dress', k8_mompe: 'hoodie', sl_hanbok: 'hanbok', rb_robe: 'coat', pv_dress: 'gown', k5_overall: 'hoodie', h6_knit: 'hoodie', o9_coat: 'longpad', bt_rain: 'coat', p10_sweat: 'hoodie', st_case: 'pad' },
  shoe: { star_shoes: 'sneaker', fire_boots: 'boots', fd_shoes: 'heel', bn_shoes: 'slipon', sneakers: 'sneaker', airshoes: 'sneaker', slipon: 'slipon', ugly: 'chunky', wingshoes: 'chunky', running: 'sandal', skates: 'boots', rainboot: 'boots', spike: 'cleat', heels: 'heel', ev_boots: 'boots', sb_shoes: 'boots', wo_cleat: 'cleat', wc_heel: 'heel', sn_slipper: 'slipon', cb_loafer: 'slipon', k7_boots: 'boots', k8_gomusin: 'slipon', sl_kkotsin: 'slipon', rb_socks: 'slipon', pv_heel: 'heel', k5_velcro: 'sneaker', h6_hiking: 'boots', o9_boots: 'boots', bt_slip: 'slipon', p10_shoes: 'sneaker', st_slip: 'slipon' },
  bag: { star_bag: 'cross', fire_bag: 'backpack', fd_bag: 'handbag', bn_bag: 'box', silverbag: 'shoulder', cheerbag: 'shoulder', ecobag: 'tote', crossbag: 'cross', aurorabag: 'cross', backpack: 'backpack', clutch: 'handbag', limitbag: 'handbag', envbag: 'clutch', tackle: 'box', ev_bag: 'cross', sb_bag: 'cross', wo_bag: 'backpack', wc_bag: 'clutch', sn_bag: 'backpack', cb_bag: 'tote', k7_ecobag: 'tote', k8_bojagi: 'box', sl_pouch: 'clutch', rb_basket: 'tote', pv_bag: 'clutch', k5_schoolbag: 'backpack', h6_carrier: 'box', o9_leash: 'cross', bt_basket: 'tote', p10_album: 'cross', st_bag: 'backpack' }
};
function heeLookOf(slot, id) {
  const t = HEE_LOOK[slot], k = id && t[defOf(id)]; if (k) return k;
  const ic = id && ITEMS[id] ? ITEMS[id].icon : '';
  if (slot === 'hat') return ic === 'veil' ? 'veil' : 'cap';
  if (slot === 'cloth') return ic === 'dress' ? 'dress' : 'fleece';
  if (slot === 'shoe') return ic === 'boots' ? 'boots' : ic === 'sandal' ? 'sandal' : 'sneaker';
  return ic === 'handbag' ? 'handbag' : 'shoulder';
}
const HK = '#2b1b24';
/** 머리 줄이기(11/25 「얼굴 조금만 작게」): 머리 그림에서 단색 줄·칸 몇 개를 빼서 도트 모양을 지키며 작게.
 * rows: 뺄 줄(위쪽이 아래로 내려옴 — 턱·몸은 그대로), cols: 뺄 칸(가운데 cx 쪽으로 모임) */
function heeSeam(src, rows, cols, cx) {
  const W = src.width, H = src.height, a = mkCanvas(W, H), ag = a.getContext('2d');
  for (let x = 0; x < W; x++) { if (cols.includes(x)) continue; const dx = x + cols.filter(c => c < cx && c > x).length - cols.filter(c => c >= cx && c < x).length; ag.drawImage(src, x, 0, 1, H, dx, 0, 1, H); }
  const b = mkCanvas(W, H), bg = b.getContext('2d');
  for (let y = 0; y < H; y++) { if (rows.includes(y)) continue; bg.drawImage(a, 0, y, W, 1, 0, y + rows.filter(r => r > y).length, W, 1); }
  return b;
}
/** 28×42 캔버스에 희수 한 장 그리기. dir: down/up/right/phone, fr: 0 서기·1·2 걷기 */
export function heePaint(L, dir, fr) {
  if (L.cos === 'h_robot') return robotPaint(L, dir, fr); if (L.cos === 'h_ribbon') return ribbonPaint(L, dir, fr); if (L.cos === 'h_fish') return fishPaint(L, dir, fr); if (L.cos === 'h_fairy') return fairyPaint(L, dir, fr);
  if (L.cos === 'h_swan') return swanPaint(L, dir, fr); if (L.cos === 'h_rose') return rosePaint(L, dir, fr); if (L.cos === 'h_dragon') return dragonPaint(L, dir, fr); if (L.cos === 'h_curtain') return curtainPaint(L, dir, fr); // 꾸미기 한 벌 옷 (draw/costume.js · coswear.js · coswear2.js)
  const W = 14 * HR, H = 21 * HR, c = mkCanvas(W, H); let g = c.getContext('2d');
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0 && col) { g.fillStyle = col; g.fillRect(x, y, w, h); } };
  const p = (x, y, col) => r(x, y, 1, 1, col);
  const ob = (x, y, w, h, col) => { r(x - 1, y - 1, w + 2, h + 2, HK); r(x, y, w, h, col); }; // 테두리 있는 칸
  const orr = (x, y, w, h, col) => { r(x, y - 1, w, h + 2, HK); r(x - 1, y, w + 2, h, HK); r(x, y, w, h, col); }; // 모서리 둥근 테두리
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const dith = (x, y, w, h, rad) => { // 레이스 망사 (한 칸 건너 흰 점 + 가장자리 흰 줄)
    const m = mkCanvas(w, h), mg = m.getContext('2d'); mg.fillStyle = '#ffffff';
    for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); for (let j = ins; j < w - ins; j++) if ((i + j) % 2 === 0 || j === ins || j === w - ins - 1 || i === h - 1) mg.fillRect(j, i, 1, 1); }
    g.globalAlpha = 0.9; g.drawImage(m, x, y); g.globalAlpha = 1;
  };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, HK); rf(x, y, w, h, rad, col); }; // 둥근 테두리
  const side = dir === 'right', back = dir === 'up', front = !side && !back;
  const { Hh, Hd, S: SK, s: sk } = L;
  const longC = L.cloth === 'longpad' || L.cloth === 'coat', gown = L.cloth === 'gown', dress = L.cloth === 'dress', hanbok = L.cloth === 'hanbok';
  const walk = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const SEAM_R = [4, 9, 18], SEAM_C = side ? [5, 9, 15] : [4, 12, 15, 23];
  const layer = () => { const g0 = g, LC = mkCanvas(W, H); g = LC.getContext('2d'); return () => { g = g0; g.drawImage(heeSeam(LC, SEAM_R, SEAM_C, 14), 0, 0); }; };
  let done = layer();
  // ---- 면사포 (머리 뒤로 길게) ----
  if (L.hat === 'veil') { // 몸 뒤로 늘어지는 면사포 자락
    if (back) { /* 머리 위에 덮음 (아래) */ } else if (side) dith(0, 6, 10, 36, 2); else { dith(0, 8, 5, 33, 2); dith(23, 8, 5, 33, 2); }
  }
  // ---- 긴 머리 (몸 뒤) ----
  if (front || dir === 'phone') { orn(2, 10, 24, 22, 2, Hh); r(3, 30, 3, 1, Hd); r(22, 30, 3, 1, Hd); }
  else if (side) orn(2, 8, 9, 24, 2, Hh);
  done();
  // ---- 백팩 (뒤) ----
  if (L.bag === 'backpack') { if (back) { orr(6, 22, 16, 13, L.G); r(8, 26, 12, 1, L.g); orr(9, 28, 10, 5, L.g); r(13, 29, 2, 1, '#ffffff'); } else if (side) { orr(1, 23, 6, 11, L.G); r(2, 28, 4, 1, L.g); } }
  /** rows: [y, x0, x1, 색] — 테두리는 바깥쪽에만(몸통 안쪽은 생략) */
  const blob = (rows, skip) => {
    const on = new Set(rows.map(([y, x0, x1]) => { const a = []; for (let x = x0; x <= x1; x++) a.push(x + ',' + y); return a; }).flat());
    const inSkip = (x, y) => skip && x >= skip[0] && x <= skip[1] && y >= skip[2] && y <= skip[3];
    for (const k of on) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!on.has(nx + ',' + ny) && !inSkip(nx, ny)) p(nx, ny, HK); } }
    for (const [y, x0, x1, col] of rows) r(x0, y, x1 - x0 + 1, 1, col);
  };
  // ---- 다리·신발 (11/25: 허벅지→종아리로 가늘어지는 다리 + 걸을 때 한 발씩 들기, 옆모습은 비스듬히 벌림) ----
  const legCol = gown || dress ? SK : L.P, legSh = gown || dress ? sk : L.p;
  const shoe = (x, y, flip, sideV) => {
    const O = L.O, o = L.o, s = L.shoe;
    if (s === 'heel') { if (sideV) { blob([[y, x + 1, x + 3, O], [y + 1, x, x + 4, O]]); p(x, y + 2, HK); p(x + 4, y, o); } else { blob([[y, x + 1, x + 3, O], [y + 1, x + 1, x + 3, O]]); p(x + (flip ? 1 : 3), y + 2, HK); p(x + 2, y, o); } return; }
    if (s === 'sandal') { blob([[y, x, x + 4, SK], [y + 1, x, x + 4, SK]]); r(x, y, 5, 1, O); p(x + 2, y + 1, O); return; }
    if (s === 'chunky') { blob([[y - 1, x + 1, x + 3, O], [y, x, x + 4 + (sideV ? 1 : 0), O], [y + 1, x, x + 4 + (sideV ? 1 : 0), o]]); p(x + 2, y - 1, o); return; }
    if (s === 'boots') { blob([[y - 4, x, x + 4, O], [y - 3, x, x + 4, O], [y - 2, x, x + 4, O], [y - 1, x, x + 4, O], [y, x, x + 4 + (sideV ? 1 : 0), O], [y + 1, x, x + 4 + (sideV ? 1 : 0), o]]); r(x, y - 4, 5, 1, o); p(x + 1, y - 2, shadeHex(O, 0.4)); return; }
    blob([[y, x + 1, x + 3 + (sideV ? 1 : 0), O], [y + 1, x, x + 4 + (sideV ? 1 : 0), O]]);
    if (s === 'cleat') { p(x + 1, y + 2, HK); p(x + 3, y + 2, HK); p(x + 2, y, '#ffffff'); }
    else if (s === 'slipon') r(x, y + 1, 5, 1, o);
    else { r(x, y + 1, 5 + (sideV ? 1 : 0), 1, o); p(x + 2, y, '#ffffff'); } // 운동화: 흰 밑창·끈
  };
  /** 다리 한 쪽: 위 4칸 → 아래 3칸, dx = 줄마다 기울기(옆모습 걸음) */
  const leg = (x, y0, len, inner, dx) => {
    const rows = [];
    for (let i = 0; i < len; i++) { const o = Math.round(dx * i / Math.max(1, len - 1)), w = i < 2 ? 4 : 3, ax = x + o + (i >= 2 && inner === 'L' ? 1 : 0); rows.push([y0 + i, ax, ax + w - 1, legCol]); }
    blob(rows); if (!dress && !gown) for (const [y, a2, b2] of rows) p(inner === 'L' ? b2 : a2, y, legSh);
    return rows[rows.length - 1];
  };
  if (!gown) {
    if (side) {
      const a = walk;
      if (a === 0) { if (!longC) { leg(11, 34, 5, 'R', 0); leg(14, 34, 5, 'R', 0); } shoe(11, 39, false, true); shoe(14, 39, false, true); }
      else { // 뒤로 간 다리 먼저, 앞으로 간 다리 나중에
        const back = !longC ? leg(13, 34, 5, 'R', -3 * a) : [38, 13 - 3 * a];
        shoe(back[1] - (a > 0 ? 1 : 0), 39, false, true);
        const fwd = !longC ? leg(13, 34, 5, 'R', 3 * a) : [38, 13 + 3 * a];
        shoe(fwd[1] - (a > 0 ? 0 : 1), 39 - 1, false, true);
      }
    } else {
      const lu = fr === 1 ? 2 : 0, ru = fr === 2 ? 2 : 0; // 걷기: 한 발씩 2칸 들기
      if (!longC) { leg(9, 34, 5 - lu, 'L', 0); leg(15, 34, 5 - ru, 'R', 0); }
      shoe(9, 39 - lu, false); shoe(14, 39 - ru, true);
    }
  }
  // ---- 몸통 ----
  const Wc = L.W, wc = L.w;
  const tx = side ? 9 : 7, tw = side ? 10 : 14; // 몸통 x·폭
  let bot = 34; // 몸통 아래 끝
  if (gown) {
    // 볼가운 치마: 아래로 넓게 퍼지고 발을 덮음
    const gk = y => Math.round((y - 29) * (side ? 0.5 : 0.52));
    for (let y = 29; y <= 41; y++) r((side ? 8 : 6) - gk(y) - 1, y, (side ? 12 : 16) + gk(y) * 2 + 2, 1, HK);
    for (let y = 29; y <= 40; y++) r((side ? 8 : 6) - gk(y), y, (side ? 12 : 16) + gk(y) * 2, 1, y === 40 ? wc : (y - 29) % 4 === 3 ? '#f4ece2' : Wc);
    for (const [x, y] of [[9, 33], [17, 35], [12, 38], [21, 38], [6, 37]]) if (!side || x < 20) p(x, y, '#ffffff');
  } else if (dress) {
    for (let y = 29; y <= 36; y++) { const k = Math.round((y - 29) * 0.55); r((side ? 9 : 7) - k - 1, y, (side ? 10 : 14) + k * 2 + 2, 1, HK); }
    for (let y = 29; y <= 35; y++) { const k = Math.round((y - 29) * 0.55); r((side ? 9 : 7) - k, y, (side ? 10 : 14) + k * 2, 1, y === 35 ? wc : Wc); }
    if (!side) for (let x = 5; x < 23; x += 3) p(x, 35, '#ffffff');
  } else if (hanbok) {
    // 한복 (12/22): 가슴부터 풍성하게 퍼지는 치마(발목까지, 주름) — 저고리는 아래 윗몸에서
    const hk = y => Math.min(6, Math.round((y - 28) * 0.55)), hx = side ? 9 : 7, hw = side ? 10 : 14;
    for (let y = 28; y <= 40; y++) r(hx - hk(y) - 1, y, hw + hk(y) * 2 + 2, 1, HK);
    for (let y = 28; y <= 39; y++) { r(hx - hk(y), y, hw + hk(y) * 2, 1, y === 39 ? wc : Wc); }
    for (const k of side ? [1, 4, 7] : [1, 4, 9, 12]) for (let y = 31; y <= 38; y++) p(hx + k + Math.round((k - hw / 2) * (y - 31) * 0.07), y, wc);
  } else if (longC) bot = 38;
  // 윗몸 — 줄마다 폭을 정한 모양(둥근 어깨·잘록한 허리·살짝 퍼지는 밑단)으로 따로 그린 뒤 그 모양으로 자름 (11/25 「허리 얇게」「로봇 같다」)
  const topY = 23; const gMain = g, TC = mkCanvas(W, H); g = TC.getContext('2d');
  const puffyT = L.cloth === 'pad' || L.cloth === 'longpad';
  const spans = []; {
    const n = gown || dress ? 6 : hanbok ? 5 : bot - topY - 1, pf = gown || dress ? 0 : puffyT ? 1 : 0;
    for (let d = 1; d <= n; d++) {
      let a, b;
      if (side) { a = d === 1 ? 10 : 9; b = d === 1 ? 17 : 18; if (d >= 5 && d <= 7) { a = 10; b = 17; } if (gown || dress) { if (d >= 5) { a = 10; b = 17; } } }
      else if (gown || dress) { a = d === 1 ? 9 : d <= 3 ? 8 : 9; b = W - 1 - a; if (d >= 5) { a = 10; b = W - 1 - 10; } }
      else { a = d === 1 ? 9 : d <= 4 ? 8 : d <= 7 ? 9 : d >= n - 1 ? 7 : 8; b = W - 1 - a; }
      spans.push([topY + d, a - pf, b + pf]);
    }
  }
  const hb = L.hb || null, JG = hb ? hb.J : '#ffe27a', JGd = hb ? hb.j : '#e8c24a'; // 저고리
  for (const [y, a, b] of spans) r(a, y, b - a + 1, 1, hanbok ? JG : Wc);
  if (hanbok) {
    r(tx, topY + 5, tw, 1, JGd);
    if (front || dir === 'phone') { for (let i = 0; i < 3; i++) { p(12 - i + 1, topY + 1 + i, '#ffffff'); p(14 + i, topY + 1 + i, '#ffffff'); } p(13, topY + 1, SK); p(14, topY + 1, SK); }
    else if (side) { r(tx + tw - 3, topY + 1, 2, 1, '#ffffff'); }
  } else if (gown || dress) {
    if (!back) { r(tx, topY + 1, tw, 2, SK); r(tx + (side ? 0 : 2), topY + 3, side ? tw : tw - 4, 1, Wc); if (!side) { p(13, topY + 3, SK); p(14, topY + 3, SK); } } else r(tx + 2, topY + 1, tw - 4, 1, SK);
    r(tx, topY + 6, tw, 1, gown ? '#ffe3ef' : wc); if (!side && !back) { r(12, topY + 5, 4, 3, gown ? '#ffd1e6' : '#ffffff'); p(13, topY + 6, gown ? '#ff9fcf' : wc); } // 허리 리본
    if (gown && !back) { p(tx + 3, topY + 4, '#ffffff'); p(tx + tw - 4, topY + 5, '#ffffff'); }
  } else {
    const x0 = Math.min(...spans.map(s => s[1])), w0 = Math.max(...spans.map(s => s[2])) - x0 + 1;
    const C = L.cloth;
    if (C === 'pad' || C === 'longpad') { for (let y = topY + 4; y < bot; y += 3) r(x0, y, w0, 1, wc); if (!back) r(side ? x0 + w0 - 2 : 13, topY + 1, 1, bot - topY - 1, shadeHex(Wc, -0.3)); if (L.aur) for (let y = topY + 1; y < bot; y++) r(x0, y, w0, 1, y % 6 < 3 ? Wc : L.aur); }
    else if (C === 'fleece') { for (let i = 0; i < 18; i++) p(x0 + ((i * 7) % w0), topY + 2 + ((i * 5) % (bot - topY - 2)), wc); if (!back) { r(side ? x0 + w0 - 3 : 12, topY + 1, side ? 2 : 4, 2, wc); } }
    else if (C === 'hoodie') { if (front) { r(9, topY + 7, 10, 4, wc); r(9, topY + 7, 10, 1, HK); p(12, topY + 2, '#ffffff'); p(12, topY + 3, '#ffffff'); p(15, topY + 2, '#ffffff'); p(15, topY + 3, '#ffffff'); } if (back) orr(9, topY + 1, 10, 4, wc); }
    else if (C === 'coat') { if (!back) { if (front) { for (let i = 0; i < 4; i++) { p(12 - i, topY + 1 + i, wc); p(15 + i, topY + 1 + i, wc); } r(13, topY + 1, 2, 3, '#ffffff'); for (const y of [topY + 6, topY + 9, topY + 12]) { p(11, y, HK); p(16, y, HK); } } r(x0, topY + 8, w0, 2, wc); p(side ? x0 + w0 - 3 : 13, topY + 8, '#ffd84a'); } else r(13, topY + 8, 2, bot - topY - 8, wc); }
    else if (C === 'vest') { r(x0 + 3, topY + 1, w0 - 6, bot - topY - 1, back ? Wc : '#ffffff'); if (!back) { r(x0 + 3, topY + 1, 1, bot - topY - 1, HK); r(x0 + w0 - 4, topY + 1, 1, bot - topY - 1, HK); } r(x0, topY + 6, w0, 1, '#ffe86a'); r(x0, topY + 9, w0, 1, '#2b2b34'); }
    else if (C === 'jersey') { for (let x = x0 + 1; x < x0 + w0; x += 3) r(x, topY + 1, 1, bot - topY - 1, wc); if (front) { r(13, topY + 1, 2, bot - topY - 1, Wc); r(13, topY + 1, 1, bot - topY - 1, wc); for (let y = topY + 3; y < bot; y += 3) p(14, y, '#3a5ab0'); r(11, topY + 1, 6, 1, '#3a5ab0'); } if (back) { r(11, topY + 3, 2, 5, '#3a5ab0'); r(15, topY + 3, 2, 5, '#3a5ab0'); } }
    else { if (!back) r(side ? x0 + w0 - 3 : 12, topY + 1, side ? 2 : 4, 2, wc); }
    if (C === 'longpad' || C === 'coat') r(x0, bot - 1, w0, 1, wc);
  }
  g = gMain;
  { // 모양대로 자르고 바깥 테두리
    const tg = TC.getContext('2d'), M = mkCanvas(W, H), mg = M.getContext('2d'); mg.fillStyle = '#000'; for (const [y, a2, b2] of spans) mg.fillRect(a2, y, b2 - a2 + 1, 1);
    tg.globalCompositeOperation = 'destination-in'; tg.drawImage(M, 0, 0); tg.globalCompositeOperation = 'source-over';
    const on = new Set(); for (const [y, a2, b2] of spans) for (let x = a2; x <= b2; x++) on.add(x + ',' + y);
    for (const k of on) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has((x + dx) + ',' + (y + dy)) && !(gown || dress ? y + dy > topY + 6 : hanbok ? y + dy > topY + 5 : false)) p(x + dx, y + dy, HK); }
  }
  g.drawImage(TC, 0, 0);
  if (L.pt) { // 초월·불멸 옷 무늬 (12/25): 옷 색인 칸에만 — 별·불꽃·하트·금박을 엇갈려 찍고, 금박 옷은 밑단에 금줄
    const PT = { star: ['#ffe27a', '#fff6c8'], fire: ['#ff6aa0', '#ffd84a', '#6fd8ff', '#ff8a3c'], heart: ['#ffffff', '#ff4f82'], gold: ['#ffd84a', '#ffb43c'] }[L.pt] || ['#ffffff'], im = g.getImageData(0, 0, W, H).data, hx = '#' + String(Wc).slice(1).toLowerCase();
    const on = (x, y) => { const i = (y * W + x) * 4; return x >= 0 && x < W && y < H && im[i + 3] && '#' + [im[i], im[i + 1], im[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('') === hx; }, px = (x, y, c) => { if (on(x, y)) p(x, y, c); };
    for (let y = topY + 2, k = 0; y < H - 1; y += 3, k++) for (let x = 2 + (k % 2) * 3; x < W; x += 6) { const c = PT[(k + (x / 6 | 0)) % PT.length]; px(x, y, c); if (L.pt !== 'heart') { px(x - 1, y, c); px(x + 1, y, c); px(x, y - 1, c); if (L.pt === 'star') px(x, y + 1, c); } else { px(x + 1, y, c); px(x, y + 1, c); } }
    if (L.pt === 'gold') for (let x = 0; x < W; x++) for (let y = H - 2; y > topY; y--) if (on(x, y)) { p(x, y, '#ffd84a'); break; }
  }
  if (hb) { // 신년 한복: 털배자(조끼, 허리 아래까지) · 치마 금박 띠
    const { vest: V, vestd: v, fur: FR, furd: fd, gold: GD } = hb, y0 = topY + 1, y1 = topY + 7;
    for (let y = y0; y <= y1; y++) { const e = y === y0 ? 2 : 1; if (back) r(tx + e, y, tw - e * 2, 1, V); else if (side) r(tx + e - 1, y, tw - e - 2, 1, V); else { r(tx + e, y, 5 - e, 1, V); r(tx + tw - 5, y, 5 - e, 1, V); } }
    if (front || dir === 'phone') { for (let y = y0; y <= y1; y++) { p(tx + 5, y, y % 2 ? FR : fd); p(tx + tw - 6, y, y % 2 ? FR : fd); } r(tx, y1 + 1, 6, 1, FR); r(tx + tw - 6, y1 + 1, 6, 1, FR); r(tx, y1 + 2, 6, 1, HK); r(tx + tw - 6, y1 + 2, 6, 1, HK); for (const x of [tx + 2, tx + tw - 3]) { p(x, y0 + 4, GD); p(x, y0 + 5, GD); } }
    else if (side) { for (let y = y0; y <= y1; y++) p(tx + tw - 3, y, y % 2 ? FR : fd); r(tx - 1, y1 + 1, tw - 1, 1, FR); r(tx - 1, y1 + 2, tw - 1, 1, HK); }
    else { r(tx, y1 + 1, tw, 1, FR); r(tx, y1 + 2, tw, 1, HK); r(tx + 6, y0 + 3, 2, 2, GD); p(tx + 5, y0 + 4, GD); p(tx + tw - 6, y0 + 4, GD); r(tx + 2, y0 + 6, tw - 4, 1, v); }
    const hk = y => Math.min(6, Math.round((y - 28) * 0.55)), hx = side ? 9 : 7, hw = side ? 10 : 14; r(hx - hk(36), 36, hw + hk(36) * 2, 1, GD); for (let x = hx - hk(37) + 1; x < hx + hw + hk(37); x += 3) p(x, 37, GD);
  }
  if (hanbok && !back) { const gx = side ? tx + tw - 4 : 14; const k1 = hb ? hb.k : '#c0306a', k2 = hb ? hb.K : '#e8609a'; r(gx, topY + 3, 2, 2, k1); r(gx, topY + 5, 1, 9, k1); r(gx + 2, topY + 5, 1, 7, k2); p(gx + 1, topY + 4, k2); } // 고름
  // ---- 팔 (11/25 「팔이 로봇 같다」: 어깨에서 살짝 벌어지며 내려오는 둥근 팔 + 동그란 손) ----
  const SAEK = hb ? hb.S : ['#ffe27a', '#ffe27a', '#e8414f', '#7ccf5a', '#6fb8ff', '#ff9fcf', '#ffffff']; // 색동 소매
  const sleeveless = gown || dress, armC = sleeveless ? SK : Wc, puffArm = L.cloth === 'pad' || L.cloth === 'longpad';
  const T0 = topY, body = [tx + 1, tx + tw - 2, T0 + 1, bot - 1];
  const armRows = (mir, sh) => { // 왼팔 기준 좌표 → mir면 좌우 뒤집기
    const pw = puffArm ? 1 : 0, rows = [];
    const spec = [[1, 6, 7], [2, 5, 7], [3, 4 - pw, 6], [4, 4 - pw, 6], [5, 4 - pw, 6], [6, 4 - pw, 6], [7, 4 - pw, 6]]; // 11/25 「팔 너무 벌어짐」: 밖으로 벌어지지 않고 몸 옆으로 곧게
    for (const [dy, x0, x1] of spec) rows.push([T0 + dy + sh, x0, x1, hanbok ? SAEK[dy - 1] : dy === 7 && !sleeveless ? wc : gown && dy >= 6 ? '#ffffff' : armC]);
    const HN = L.GL || (gown ? '#ffffff' : SK), hn = L.GL ? L.gl : (gown ? '#f0ece8' : sk); // 장갑이면 손 색
    rows.push([T0 + 8 + sh, 4, 6, HN], [T0 + 9 + sh, 4, 6, HN], [T0 + 10 + sh, 5, 6, hn]);
    return mir ? rows.map(([y, x0, x1, c]) => [y, W - 1 - x1, W - 1 - x0, c]) : rows;
  };
  if (dir !== 'phone') {
    if (side) {
      const a = walk, rows = [];
      for (let i = 0; i < 10; i++) { const o = Math.round(a * i / 4), y = T0 + 1 + i, w = i < 2 ? 3 : 3; const c = i >= 7 ? (i === 9 ? (L.gl || sk) : (L.GL || SK)) : hanbok ? SAEK[i] : i === 6 && !sleeveless ? wc : armC; rows.push([y, 13 + o + (i === 0 ? 1 : 0), 13 + o + w - 1, c]); }
      blob(rows, [tx + 1, tx + tw - 2, T0 + 1, T0 + 2]);
    } else {
      blob(armRows(false, 0), body); blob(armRows(true, 0), body);
    }
  } else {
    // 폰 보기: 팔꿈치를 굽혀 두 손을 가운데로
    const up = [[T0 + 1, 6, 7, armC], [T0 + 2, 5, 7, armC], [T0 + 3, 5, 7, armC], [T0 + 4, 5, 8, armC], [T0 + 5, 6, 10, armC], [T0 + 6, 7, 11, sleeveless ? SK : wc]]; if (hanbok) up.forEach((q, i) => { q[3] = SAEK[i + 1]; });
    blob(up, body); blob(up.map(([y, x0, x1, c]) => [y, W - 1 - x1, W - 1 - x0, c]), body);
    orr(11, T0 + 3, 6, 5, '#30323d'); r(12, T0 + 4, 4, 3, fr ? '#bfe4ff' : '#9fe8ff'); blob([[T0 + 6, 10, 11, L.GL || SK], [T0 + 7, 10, 11, L.GL || SK]]); blob([[T0 + 6, 16, 17, L.GL || SK], [T0 + 7, 16, 17, L.GL || SK]]);
  }
  // ---- 가방 (앞) ----
  const G0 = L.G, g0 = L.g;
  if (L.bag === 'backpack' && front) { r(9, topY + 1, 2, 8, g0); r(17, topY + 1, 2, 8, g0); }
  else if (L.bag === 'shoulder') { if (front) { r(20, topY + 1, 1, 7, g0); orr(21, topY + 7, 5, 5, G0); r(21, topY + 8, 5, 1, g0); p(23, topY + 9, '#ffd84a'); } else if (back) { r(7, topY + 1, 1, 7, g0); orr(2, topY + 7, 5, 5, G0); } else { orr(8, topY + 7, 5, 5, G0); r(10, topY + 1, 1, 6, g0); } }
  else if (L.bag === 'tote') { if (!side) { const x = back ? 1 : 22; orr(x, topY + 8, 5, 7, G0); r(x + 1, topY + 6, 1, 2, g0); r(x + 3, topY + 6, 1, 2, g0); r(x, topY + 10, 5, 1, g0); } else { orr(13, topY + 9, 5, 6, G0); r(14, topY + 7, 3, 1, g0); } }
  else if (L.bag === 'cross') { if (front) { for (let i = 0; i < 9; i++) p(9 + i, topY + 1 + i, g0); orr(17, topY + 9, 5, 4, G0); p(19, topY + 10, '#ffffff'); } else if (back) { for (let i = 0; i < 9; i++) p(18 - i, topY + 1 + i, g0); } else { orr(15, topY + 8, 4, 4, G0); r(13, topY + 1, 1, 7, g0); } }
  else if (L.bag === 'handbag' && dir !== 'phone') { const x = side ? 14 : 0; orr(x, topY + 11, 6, 5, G0); r(x + 1, topY + 9, 1, 2, HK); r(x + 4, topY + 9, 1, 2, HK); r(x + 1, topY + 9, 4, 1, HK); r(x, topY + 12, 6, 1, g0); p(x + 3, topY + 13, '#ffd84a'); }
  else if (L.bag === 'clutch' && dir !== 'phone') { const x = side ? 14 : 0; orr(x, topY + 10, 6, 4, G0); for (let i = 0; i < 3; i++) { p(x + i, topY + 10 + i, g0); p(x + 5 - i, topY + 10 + i, g0); } p(x + 2, topY + 12, '#e8414f'); p(x + 3, topY + 12, '#e8414f'); }
  else if (L.bag === 'box' && dir !== 'phone') { const x = side ? 14 : 22; orr(x, topY + 11, 6, 5, G0); r(x, topY + 13, 6, 1, g0); r(x + 2, topY + 9, 2, 2, HK); p(x + 2, topY + 14, '#ffd84a'); }
  else if (L.bag === 'pouch' && !back) { const x = side ? 10 : 20; r(x + 1, topY + 9, 2, 2, g0); orn(x - 1, topY + 11, 5, 5, 2, G0); r(x - 1, topY + 11, 5, 1, g0); r(x + 1, topY + 13, 1, 2, g0); p(x, topY + 13, '#ff8a94'); r(x, topY + 17, 1, 2, g0); r(x + 2, topY + 17, 1, 2, g0); } // 복주머니
  // ---- 머리 ----
  done = layer();
  if (side) {
    orn(3, 2, 22, 20, 5, Hh); // 머리통
    orn(11, 8, 13, 14, 3, SK); r(11, 8, 13, 3, SK); r(23, 13, 1, 2, SK); // 얼굴 (오른쪽)
    r(11, 8, 13, 3, Hh); for (const x of [12, 15, 18, 21]) p(x, 11, Hh); r(3, 8, 9, 14, Hh); // 앞머리·옆머리
    r(7, 4, 5, 1, Hd); r(6, 5, 2, 1, Hd); r(4, 10, 2, 8, Hd);
    r(18, 13, 3, 5, '#1b1418'); r(18, 16, 3, 2, '#6a4038'); p(18, 13, '#ffffff'); p(18, 14, '#ffffff'); p(20, 17, '#ffe0ea'); r(17, 12, 5, 1, HK); p(21, 11, HK); r(20, 19, 2, 1, '#ff9fa8'); p(22, 20, '#d0606a');
  } else if (back) {
    orn(2, 1, 24, 22, 5, Hh); r(6, 4, 5, 1, Hd); r(5, 5, 2, 1, Hd); orn(4, 18, 20, 14, 2, Hh); r(6, 30, 16, 1, Hd); for (let x = 5; x < 23; x += 4) r(x, 24, 1, 6, Hd);
  } else {
    orn(2, 1, 24, 22, 5, Hh);
    orn(5, 8, 18, 14, 3, SK); r(5, 8, 18, 3, SK); r(6, 22, 16, 1, HK); r(7, 22, 14, 1, SK); r(6, 23, 16, 1, HK); // 얼굴 + 턱
    // 앞머리
    r(5, 8, 18, 3, Hh); for (const x of [5, 6, 9, 10, 11, 14, 15, 18, 19, 22]) p(x, 11, Hh); for (const x of [5, 10, 15, 22]) p(x, 12, Hh);
    r(2, 8, 3, 15, Hh); r(23, 8, 3, 15, Hh); r(7, 3, 5, 1, Hd); r(6, 4, 2, 1, Hd); r(3, 10, 1, 10, Hd); r(24, 10, 1, 10, Hd);
    // 눈·볼·입
    const blink = dir === 'phone' && fr === 1;
    if (dir === 'phone') { r(7, 16, 3, 1, '#1b1418'); r(18, 16, 3, 1, '#1b1418'); p(6, 15, HK); p(21, 15, HK); r(7, 17, 3, 1, '#6a4038'); r(18, 17, 3, 1, '#6a4038'); }
    else { // 큰 눈 (11/25): 3×5 눈동자 + 갈색 홍채 + 반짝이 두 개 + 속눈썹
      for (const [x, fl] of [[7, -1], [18, 1]]) {
        r(x, 13, 3, 5, '#1b1418'); r(x, 16, 3, 2, '#6a4038'); r(x + 1, 15, 1, 1, '#3a2428');
        if (L.EY) { r(x, 15, 3, 3, L.EY); p(x + 1, 16, L.ey); if (L.heart) { p(x, 15, L.EY); p(x + 2, 15, L.EY); p(x + 1, 17, L.ey); } } // 컬러렌즈
        p(x, 13, '#ffffff'); p(x, 14, '#ffffff'); p(x + 2, 17, '#ffe0ea');
        r(x - (fl < 0 ? 1 : 0), 12, 4, 1, HK); p(fl < 0 ? x - 1 : x + 3, 11, HK);
      }
    }
    r(5, 19, 3, 1, '#ff9fa8'); r(20, 19, 3, 1, '#ff9fa8');
    r(13, 20, 2, 1, '#d0606a'); if (blink) r(13, 20, 2, 2, '#d0606a');
  }
  // ---- 모자 ----
  const C0 = L.C, c0 = L.c, hat = L.hat;
  const capCrown = () => {
    if (side) { orn(4, 1, 18, 7, 3, C0); r(19, 7, 8, 2, c0); r(19, 7, 8, 1, HK); r(19, 9, 8, 1, HK); r(27, 7, 1, 3, HK); r(5, 7, 15, 1, c0); }
    else if (back) { orn(3, 1, 22, 8, 4, C0); r(3, 8, 22, 1, c0); orr(11, 6, 6, 2, Hh); r(12, 5, 4, 1, c0); }
    else { orn(3, 0, 22, 9, 4, C0); r(3, 7, 22, 2, c0); orn(2, 8, 24, 2, 1, c0); r(7, 2, 1, 4, shadeHex(C0, 0.35)); }
  };
  if (hat === 'cap' || hat === 'ballcap' || hat === 'capTiara' || hat === 'capRainbow') {
    capCrown();
    if (hat === 'capRainbow') { const cols = ['#ff6b6b', '#ffb84a', '#ffe86a', '#7ad07a', '#6fb8ff', '#b45cff']; for (let i = 0; i < 6; i++) r(side ? 4 + i * 3 : 3 + i * 4 - (i === 5 ? 0 : 0), side ? 1 : 0, side ? 3 : 4, side ? 6 : 7, cols[i]); r(side ? 5 : 3, side ? 7 : 7, side ? 15 : 22, 1, c0); }
    if (hat === 'ballcap' && front) { r(9, 1, 10, 6, '#ffffff'); r(9, 1, 10, 1, HK); r(12, 3, 4, 2, C0); }
    if (hat === 'cap' && front) r(13, 3, 2, 2, L.N || '#2e3a5c');
    if (hat === 'capTiara' && !back) { const x = side ? 6 : 8; r(x, 0, side ? 10 : 12, 1, '#ffd84a'); for (let i = 0; i < (side ? 3 : 4); i++) p(x + 1 + i * 3, -0 + 0, '#ffd84a'); p(x + (side ? 5 : 6), 0, '#ff7ab8'); r(x + (side ? 4 : 5), 1, 3, 1, '#ffd84a'); }
  } else if (hat === 'bucket') {
    if (side) { orn(5, 0, 14, 7, 3, C0); r(2, 6, 22, 2, c0); r(2, 6, 22, 1, HK); r(1, 8, 24, 1, HK); }
    else { orn(5, 0, 18, 8, 4, C0); orn(1, 7, 26, 2, 1, c0); r(5, 5, 18, 1, shadeHex(C0, -0.15)); }
  } else if (hat === 'pin') {
    // 진주 헤어핀: 모자 없이 머리 + 옆머리에 진주 세 알
    const pearl = (x, y) => { r(x - 1, y, 4, 2, HK); r(x, y - 1, 2, 4, HK); r(x, y, 2, 2, '#fffaf0'); p(x + 1, y + 1, '#e0d2c0'); p(x, y, '#ffffff'); };
    if (side) { pearl(5, 6); pearl(8, 4); pearl(11, 6); r(8, 8, 2, 1, '#ffd84a'); }
    else if (back) { pearl(9, 8); pearl(13, 7); pearl(17, 8); }
    else { pearl(18, 5); pearl(21, 7); pearl(20, 3); p(17, 8, '#ffd84a'); r(13, 1, 1, 5, Hd); }
  } else if (hat === 'bow') { // 첫 데이트 리본: 머리 위 큰 리본
    const bow = (x, y) => { orn(x, y, 5, 5, 1, C0); orn(x + 7, y, 5, 5, 1, C0); r(x + 1, y + 2, 3, 1, c0); r(x + 8, y + 2, 3, 1, c0); p(x + 1, y + 1, '#ffffff'); p(x + 8, y + 1, '#ffffff'); r(x + 4, y + 1, 4, 3, HK); r(x + 5, y + 1, 2, 3, c0); };
    if (side) bow(5, 2); else if (back) bow(8, 3); else bow(14, 1);
  } else if (hat === 'spark') { // 불꽃 머리핀: 사방으로 터지는 작은 불꽃
    const x = side ? 8 : back ? 13 : 20, y = 5, cs = [C0, '#ffd84a', '#6fd8ff', '#ff8a3c'];
    r(x - 1, y - 1, 4, 4, HK); r(x, y, 2, 2, '#ffffff'); [[-3, 0], [4, 0], [0, -3], [1, 4], [-2, -2], [3, -2], [-2, 3], [3, 3]].forEach(([a, b], i) => { p(x + a, y + b, cs[i % 4]); p(x + Math.round(a * 1.5), y + Math.round(b * 1.5), cs[(i + 1) % 4]); });
  } else if (hat === 'binyeo') { // 백년해로 은비녀: 뒤로 틀어 올린 머리에 가로지른 비녀
    if (back) { orn(9, 9, 10, 7, 3, Hd); r(3, 12, 22, 1, HK); r(4, 11, 20, 1, C0); r(4, 12, 20, 1, c0); orn(22, 10, 3, 3, 1, '#ffd84a'); p(23, 11, '#e8414f'); }
    else if (side) { orn(2, 6, 6, 7, 2, Hd); r(3, 8, 9, 1, C0); r(3, 9, 9, 1, c0); orn(11, 7, 2, 3, 1, '#ffd84a'); p(11, 8, '#e8414f'); }
    else { r(1, 4, 7, 2, HK); r(2, 4, 6, 1, C0); r(20, 4, 6, 2, HK); r(20, 4, 5, 1, C0); orn(24, 3, 3, 3, 1, '#ffd84a'); p(25, 4, '#e8414f'); }
  } else if (hat === 'ayam') { // 아얌: 다홍 비단에 금박 + 흰 털 + 옆 술 · 뒤로 긴 댕기
    const fur = (x, y, w) => { orn(x, y, w, 3, 1, '#ffffff'); for (let i = x + 1; i < x + w; i += 3) p(i, y + 2, '#dfe6ef'); };
    const GD = '#ffd84a', gem = (x, y) => { r(x - 1, y - 1, 5, 5, HK); r(x, y - 1, 3, 5, GD); r(x - 1, y, 5, 3, GD); r(x, y, 3, 3, '#4fd6b0'); p(x, y, '#ffffff'); };
    const tas = (x, y) => { r(x - 1, y, 4, 8, HK); r(x, y, 2, 1, GD); r(x, y + 1, 2, 5, '#ff6a8a'); r(x, y + 6, 2, 1, '#d63a5c'); };
    if (side) { orn(4, 1, 18, 7, 3, C0); r(5, 6, 16, 1, c0); for (const x of [7, 11]) { p(x, 3, GD); p(x + 1, 2, GD); p(x + 1, 3, GD); } fur(3, 7, 20); gem(17, 5); tas(10, 10); r(3, 10, 5, 1, HK); r(3, 11, 5, 15, HK); r(4, 11, 3, 14, '#d63a5c'); r(4, 13, 3, 1, GD); r(4, 23, 3, 1, GD); }
    else if (back) { orn(3, 1, 22, 8, 4, C0); r(4, 6, 20, 1, c0); for (const x of [6, 13, 20]) { p(x, 3, GD); p(x + 1, 2, GD); p(x + 1, 3, GD); } fur(2, 8, 24); r(10, 11, 8, 18, HK); r(11, 11, 6, 17, '#d63a5c'); r(11, 13, 6, 1, GD); r(13, 16, 2, 2, GD); r(13, 21, 2, 2, GD); r(11, 26, 6, 1, GD); }
    else { orn(3, 0, 22, 9, 4, C0); r(4, 6, 20, 1, c0); for (const x of [6, 20]) { p(x, 3, GD); p(x + 1, 2, GD); p(x + 1, 3, GD); } fur(2, 7, 24); gem(13, 3); tas(2, 10); tas(24, 10); }
  } else if (hat === 'veil') {
    const y = 1;
    if (side) { r(6, y, 10, 2, '#ffd84a'); p(9, y - 1, '#ffd84a'); p(12, y - 1, '#ffd84a'); p(10, y, '#ff7ab8'); p(14, y, '#9fe8ff'); }
    else if (back) { r(7, y, 14, 2, '#ffd84a'); }
    else { r(7, y, 14, 2, '#ffd84a'); for (const x of [8, 11, 16, 19]) p(x, y - 1, '#ffd84a'); r(13, y - 1, 2, 1, '#ffd84a'); p(13, y, '#ff7ab8'); p(14, y, '#ff7ab8'); p(10, y, '#ffffff'); p(17, y, '#ffffff'); }
    // 머리 위로 덮인 얇은 망사
    if (back) dith(3, 3, 22, 39, 4);
    else if (side) dith(3, 3, 8, 20, 3);
    else { dith(2, 3, 5, 21, 2); dith(21, 3, 5, 21, 2); }
  }
  done();
  return c;
}
export function heeLook(pd, over) {
  const eq = pd ? visEq(pd) : newPD().eq, hr = hairPal(pd && pd.look && pd.look.hair);
  const col = (id, k) => (ITEMS[id] && ITEMS[id].color) || BASEPAL[k];
  const hc = col(eq.hat, 'C'), wc = col(eq.armor, 'W'), oc = col(eq.shoes, 'O'), gc = col(eq.bag, 'G');
  const L = {
    hat: heeLookOf('hat', eq.hat), cloth: heeLookOf('cloth', eq.armor), shoe: heeLookOf('shoe', eq.shoes), bag: heeLookOf('bag', eq.bag),
    C: hc, c: shadeHex(hc, -0.22), W: wc, w: shadeHex(wc, wc === '#3a3a46' ? 0.12 : -0.15), O: oc, o: shadeHex(oc, -0.18), G: gc, g: shadeHex(gc, -0.25),
    Hh: hr.H, Hd: hr.h, S: '#ffdcc2', s: '#f0bb9c', P: '#3b3f58', p: '#2c2f44', V: 'rgba(255,255,255,0.62)', N: '#2e3a5c', aur: defOf(eq.armor) === 'aurorapad' ? '#c8b0ff' : null, pt: (ITEMS[eq.armor] || {}).pt || undefined
  };
  // 렌즈 = 눈동자 색, 장갑 = 손 색 (11/29, 시작 장비 「투명 렌즈」·「맨손」은 그대로)
  const ly = eq.lens && ITEMS[eq.lens], gl = eq.glove && ITEMS[eq.glove];
  if (ly && !ly.start && ly.color) { L.EY = ly.color; L.ey = shadeHex(ly.color, -0.35); L.heart = defOf(eq.lens) === 'lens_heart' ? 1 : 0; }
  if (gl && !gl.start && gl.color) { L.GL = gl.color; L.gl = shadeHex(gl.color, -0.2); }
  if (defOf(eq.hat) === 'cap_gold') L.N = '#ffffff';
  if (over || eq.cos) L.pt = undefined;
  if (!over && eq.cos) return cosLook(L, eq.cos); // 꾸미기 한 벌 옷 — 컷신 전용 옷(over)이 있으면 그게 먼저
  return Object.assign(L, over || {});
}

// ===================== 오빠 2배 (28×42) =====================
/** o: { tux, sleep } */
export function husPaint(o) {
  o = o || {}; const W = 28, H = 42, c = mkCanvas(W, H), g = c.getContext('2d');
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0) { g.fillStyle = col; g.fillRect(x, y, w, h); } }, p = (x, y, col) => r(x, y, 1, 1, col);
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, HK); rf(x, y, w, h, rad, col); };
  const tux = !!o.tux, SK = '#ffdcc2', jk = tux ? '#2b2b34' : '#8f8c5a', jd = tux ? '#1c1c24' : '#6e6c44', sh = tux ? '#ffffff' : '#a0a6b0', pa = tux ? '#2b2b34' : '#4a78c0', pd = tux ? '#1c1c24' : '#3a5f9a';
  // 다리·신발
  orn(9, 34, 4, 5, 0, pa); orn(15, 34, 4, 5, 0, pa); r(12, 34, 1, 4, pd); r(15, 34, 1, 4, pd);
  orn(8, 39, 5, 2, 1, tux ? '#16161c' : '#2a2630'); orn(15, 39, 5, 2, 1, tux ? '#16161c' : '#2a2630'); if (tux) { p(10, 39, '#6a6a78'); p(17, 39, '#6a6a78'); }
  // 몸통 (오빠는 살짝 통통 — 감량 실패)
  orn(6, 24, 16, 11, 2, jk); r(11, 24, 6, 11, sh);
  if (tux) { for (let i = 0; i < 5; i++) { p(10 - 0 + i * 0, 24 + i, '#3a3a46'); } r(10, 24, 1, 9, jd); r(17, 24, 1, 9, jd); r(12, 24, 4, 2, '#e8414f'); p(13, 25, '#a8222e'); p(14, 25, '#a8222e'); p(14, 28, HK); p(14, 31, HK); r(13, 28, 1, 1, HK); r(19, 26, 2, 1, '#ffffff'); }
  else { r(7, 28, 4, 3, jd); r(17, 28, 4, 3, jd); r(7, 28, 4, 1, HK); r(17, 28, 4, 1, HK); r(10, 24, 1, 11, jd); r(17, 24, 1, 11, jd); p(19, 25, '#ffd84a'); p(14, 27, '#6a6f7c'); p(14, 30, '#6a6f7c'); }
  r(6, 34, 16, 1, jd);
  // 팔
  orn(3, 25, 3, 7, 1, jk); orn(22, 25, 3, 7, 1, jk); r(3, 32, 3, 2, SK); r(22, 32, 3, 2, SK); if (tux) { r(3, 31, 3, 1, '#ffffff'); r(22, 31, 3, 1, '#ffffff'); }
  // 머리
  orn(3, 2, 22, 21, 6, SK);
  const hair = '#2a1c1c';
  if (tux) { // 모자 대신 넘긴 머리
    rf(3, 1, 22, 9, 5, hair); r(3, 6, 3, 6, hair); r(22, 6, 3, 6, hair); r(7, 2, 6, 1, '#4a3430'); r(6, 3, 2, 1, '#4a3430'); for (const x of [8, 12, 17]) p(x, 9, hair); 
  } else {
    r(3, 7, 3, 5, hair); r(22, 7, 3, 5, hair);
    orn(3, 0, 22, 8, 5, '#e6d39e'); r(4, 6, 20, 1, '#d8c48c'); orn(2, 8, 24, 2, 1, '#b8a46e'); r(6, 2, 4, 1, '#f4e6be'); p(13, 3, '#8f8c5a'); p(14, 3, '#8f8c5a');
  }
  // 얼굴
  if (o.sleep) { r(7, 15, 4, 1, '#1b1418'); r(17, 15, 4, 1, '#1b1418'); r(13, 19, 2, 1, '#d0606a'); }
  else { r(8, 13, 2, 3, '#1b1418'); r(18, 13, 2, 3, '#1b1418'); p(8, 13, '#ffffff'); p(18, 13, '#ffffff'); r(7, 11, 4, 1, hair); r(17, 11, 4, 1, hair); r(11, 19, 6, 1, '#d0606a'); p(11, 18, '#d0606a'); p(16, 18, '#d0606a'); }
  r(5, 17, 2, 1, '#ff9fa8'); r(21, 17, 2, 1, '#ff9fa8');
  r(9, 22, 10, 1, '#f0bb9c'); // 두 턱
  return c;
}
// ===================== 보리 2배 =====================
/** kind: sit/sitT(앉음 24×24) · runA/runB(달리기 30×20). cl = 옷 장비 */
/** cos = 꾸미기 한 벌 옷 (있으면 옷 장비 대신) */
export function boriPaint(kind, cl, cos) {
  if (cos) return cos === 'b_fish' ? fishBori(kind) : cos === 'b_fairy' ? fairyBori(kind) : cos === 'b_swan' ? swanBori(kind) : cos === 'b_rose' ? roseBori(kind) : cos === 'b_dragon' ? dragonBori(kind) : cos === 'b_curtain' ? curtainBori(kind) : cosBoriPaint(kind, cos);
  const run = kind === 'runA' || kind === 'runB', W = run ? 30 : 24, H = run ? 20 : 24, c = mkCanvas(W, H), g = c.getContext('2d');
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0) { g.fillStyle = col; g.fillRect(x, y, w, h); } }, p = (x, y, col) => r(x, y, 1, 1, col);
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, HK); rf(x, y, w, h, rad, col); };
  const F = '#d9822b', f = '#9c5418', m = '#fbeedd', it = cl && ITEMS[cl], Y = it ? it.color : null, y2 = Y ? shadeHex(Y, -0.2) : null, pat = it && it.pat;
  const cloth = (x, y, w, h) => { if (!Y) return; if (pat === 'bow') { const bx = run ? x + 10 : x + 3, by = run ? y + 4 : y + 2; orn(bx, by, 3, 3, 1, Y); orn(bx + 5, by, 3, 3, 1, Y); r(bx + 3, by + 1, 2, 2, y2); return; } for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) p(x + j, y + i, pat === 'knit' ? ((i + j) % 2 ? Y : y2) : (i % 3 === 2 ? y2 : Y)); r(x, y + h - 1, w, 1, y2); if (pat === 'star' || pat === 'fire') { const PC = pat === 'star' ? ['#ffe27a', '#ffffff'] : ['#ffd84a', '#6fd8ff', '#ff9fcf']; for (let i = 0; i < h - 1; i++) for (let j = 1; j < w - 1; j++) if ((j * 5 + i * 3) % 13 === 4 && i % 2) p(x + j, y + i, PC[(i + j) % PC.length]); } };
  const ear = (x, y, flip) => { for (let i = 0; i < 6; i++) { const w = 1 + Math.floor(i * 0.8); const xx = flip ? x + 5 - w : x; r(xx - 1, y + i, w + 2, 1, HK); r(xx, y + i, w, 1, F); if (i > 1) p(flip ? xx + w - 2 : xx + 1, y + i, f); } };
  if (!run) {
    // 꼬리 (오른쪽 뒤로 말림)
    orn(18, 14, 5, 5, 2, F); r(19, 15, 3, 2, m);
    // 몸·앞발
    orn(5, 13, 14, 8, 3, m); r(5, 13, 3, 8, F); r(16, 13, 3, 8, F);
    cloth(5, 13, 14, 6);
    orn(6, 20, 4, 3, 1, F); orn(14, 20, 4, 3, 1, F); r(6, 22, 4, 1, m); r(14, 22, 4, 1, m); p(8, 22, HK); p(16, 22, HK);
    // 머리
    ear(2, 0, false); ear(16, 0, true);
    orn(1, 4, 22, 11, 4, F);
    r(3, 10, 4, 4, m); r(17, 10, 4, 4, m); rf(7, 10, 10, 5, 2, m); // 하얀 뺨·주둥이 (12/22 사용자 「얼굴에 어색한 검은 원형 테두리」 → 얼굴 안쪽엔 검은 테두리 안 그림)
    r(5, 7, 2, 1, m); r(17, 7, 2, 1, m); // 눈썹 점 (눈에 안 붙게 한 줄 위)
    r(5, 9, 3, 3, '#1b1418'); r(16, 9, 3, 3, '#1b1418'); p(5, 9, '#ffffff'); p(16, 9, '#ffffff');
    r(11, 10, 3, 2, HK); p(12, 10, '#5a4a52');
    if (kind === 'sitT') { r(10, 13, 4, 1, HK); r(11, 14, 2, 3, '#ff7b8a'); r(11, 16, 2, 1, '#e0606e'); } else { p(10, 13, HK); p(13, 13, HK); r(11, 13, 2, 1, HK); }
  } else {
    const A = kind === 'runA';
    // 꼬리 (위로 말림)
    orn(1, 4, 5, 5, 2, F); r(2, 5, 3, 2, m);
    // 다리
    const lg = A ? [[5, 15], [9, 16], [17, 16], [21, 15]] : [[6, 16], [8, 15], [18, 15], [20, 16]];
    for (const [x, y] of lg) { orn(x, y, 3, 3, 0, F); r(x, y + 2, 3, 1, m); }
    // 몸
    orn(4, 8, 20, 8, 3, F); r(6, 13, 16, 3, m); cloth(6, 8, 15, 7);
    // 머리 (오른쪽)
    ear(18, 0, false); ear(23, 0, true);
    orn(17, 3, 12, 10, 4, F); orn(24, 8, 5, 4, 1, m); rf(17, 3, 12, 10, 4, F); rf(24, 8, 5, 4, 1, m); r(19, 10, 4, 2, m); // 주둥이는 바깥 윤곽만 검게, 얼굴 안쪽 선은 털색으로 덮음
    r(22, 6, 2, 3, '#1b1418'); p(22, 6, '#ffffff'); r(27, 8, 2, 2, HK);
  }
  return c;
}

// ===================== 5장 어린 시절 (11/28): 어린 희수 · 동네 형들 · 아빠 (28×42, 화면 14×21) =====================
/** 어린아이 한 장. o: { hair: 'pig'(희수 양갈래)·'buzz'(짧은 머리)·'cap'(거꾸로 쓴 모자), H 머리색, T 윗옷, t 윗옷 그림자, B 바지·치마, skirt, O 신발, tie 머리끈, tall 키 +줄 } */
export function kidPaint(dir, fr, o) {
  o = Object.assign({ hair: 'pig', H: '#4a2c1e', T: '#ffd84a', t: '#e0b030', B: '#e8608a', skirt: true, O: '#ff7ab8', tie: '#e8414f', tall: 0, cap: '#e8414f' }, o || {});
  const W = 28, H = 42, c = mkCanvas(W, H), g = c.getContext('2d');
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0 && col) { g.fillStyle = col; g.fillRect(x, y, w, h); } }, p = (x, y, col) => r(x, y, 1, 1, col);
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, HK); rf(x, y, w, h, rad, col); };
  const side = dir === 'right', back = dir === 'up', SK = '#ffdcc2', sk = '#f0bb9c', walk = fr === 1 ? -1 : fr === 2 ? 1 : 0, T0 = 7 - o.tall; // 머리 맨 위 줄
  const hy = T0, bodyY = T0 + 19; // 머리 19줄(큰 머리) · 몸
  // ---- 다리·신발 ----
  const legY = bodyY + 9, footY = 39;
  const legL = (x, lift, dx) => { const top = legY, bot = footY - lift; for (let y = top; y < bot; y++) { const ox = Math.round(dx * (y - top) / Math.max(1, bot - top)); r(x + ox - 1, y, 5, 1, HK); r(x + ox, y, 3, 1, y >= bot - 2 ? '#ffffff' : SK); } const fx = x + dx; orn(fx - (side ? 0 : 1), bot, side ? 5 : 5, 2, 1, o.O); r(fx - (side ? 0 : 1), bot + 1, 5, 1, shadeHex(o.O, -0.25)); };
  if (side) { if (!walk) { legL(12, 0, 0); legL(14, 0, 0); } else { legL(13, 0, -3 * walk); legL(13, 1, 3 * walk); } }
  else { legL(10, fr === 1 ? 2 : 0, 0); legL(15, fr === 2 ? 2 : 0, 0); }
  // ---- 몸 (티셔츠 + 바지/치마) ----
  const bx = side ? 9 : 7, bw = side ? 10 : 14;
  orn(bx, bodyY, bw, 7, 2, o.T); r(bx, bodyY + 3, bw, 1, o.t); if (!back) { r(bx + 2, bodyY + 1, bw - 4, 1, shadeHex(o.T, 0.25)); if (o.hair === 'pig' && !side) { p(13, bodyY + 4, '#ff7ab8'); p(14, bodyY + 4, '#ff7ab8'); p(13, bodyY + 5, '#ff7ab8'); } }
  if (o.skirt) { for (let y = 0; y < 4; y++) { const k = Math.round(y * 0.7); r(bx - k - 1, bodyY + 7 + y, bw + k * 2 + 2, 1, HK); r(bx - k, bodyY + 7 + y, bw + k * 2, 1, y === 3 ? shadeHex(o.B, -0.2) : o.B); } }
  else { orn(bx + 1, bodyY + 7, bw - 2, 3, 1, o.B); if (!side) r(13, bodyY + 8, 2, 2, shadeHex(o.B, -0.25)); }
  // ---- 팔 (짧고 동그란 손) ----
  if (side) { const sw = walk * 2; orn(12 + sw, bodyY + 1, 3, 5, 1, o.T); orn(12 + sw, bodyY + 6, 3, 2, 1, SK); }
  else { orn(4, bodyY + 1, 3, 5, 1, o.T); orn(21, bodyY + 1, 3, 5, 1, o.T); orn(4, bodyY + 6, 3, 2, 1, SK); orn(21, bodyY + 6, 3, 2, 1, SK); }
  // ---- 머리 ----
  const Hh = o.H, Hd = shadeHex(o.H, -0.25);
  if (o.hair === 'pig') { // 양갈래 (머리끈)
    if (!side) { orn(1, hy + 7, 5, 8, 2, Hh); orn(22, hy + 7, 5, 8, 2, Hh); r(2, hy + 13, 3, 1, Hd); r(23, hy + 13, 3, 1, Hd); orn(4, hy + 7, 2, 2, 0, o.tie); orn(22, hy + 7, 2, 2, 0, o.tie); }
    else { orn(2, hy + 8, 5, 8, 2, Hh); orn(6, hy + 8, 2, 2, 0, o.tie); }
  }
  const fx0 = side ? 6 : 4, fw = side ? 17 : 20;
  orn(fx0, hy + 1, fw, 18, 7, SK);
  if (back) { rf(fx0, hy + 1, fw, 18, 7, Hh); r(fx0 + 3, hy + 14, fw - 6, 1, Hd); if (o.hair === 'pig') { p(13, hy + 4, Hd); p(14, hy + 5, Hd); p(13, hy + 6, Hd); } }
  else {
    // 머리 윗부분·앞머리
    if (o.hair === 'cap') { rf(fx0, hy, fw, 7, 4, o.cap); r(fx0, hy + 5, fw, 1, shadeHex(o.cap, -0.3)); if (!side) orn(fx0 + fw - 4, hy + 4, 5, 2, 1, o.cap); else orn(fx0 - 3, hy + 4, 4, 2, 1, o.cap); r(fx0 + 1, hy + 6, fw - 2, 2, Hh); }
    else if (o.hair === 'buzz') { rf(fx0, hy + 1, fw, 7, 5, Hh); for (let x = fx0 + 2; x < fx0 + fw - 2; x += 2) p(x, hy + 7, Hh); }
    else { rf(fx0, hy + 1, fw, 8, 6, Hh); if (side) { r(fx0 + 10, hy + 8, 6, 2, Hh); r(fx0, hy + 8, 6, 6, Hh); } else { for (const [x, d] of [[fx0 + 2, 3], [fx0 + 6, 2], [fx0 + 9, 3], [fx0 + 13, 2], [fx0 + 16, 3]]) r(x, hy + 8, 3, d, Hh); r(fx0, hy + 8, 2, 7, Hh); r(fx0 + fw - 2, hy + 8, 2, 7, Hh); } p(fx0 + 5, hy + 3, shadeHex(Hh, 0.35)); p(fx0 + 6, hy + 3, shadeHex(Hh, 0.35)); }
    // 눈 (크고 동그랗게 · 반짝이) · 볼 · 입
    const ey = hy + 11, eyes = side ? [fx0 + 12] : [fx0 + 4, fx0 + 13];
    for (const ex of eyes) { r(ex, ey, 3, 4, '#1b1418'); p(ex, ey, '#ffffff'); p(ex + 1, ey + 2, '#5a3a2a'); if (o.hair === 'pig') p(ex - 1, ey, '#1b1418'); }
    if (side) { r(fx0 + 11, ey + 5, 2, 1, '#ff9fa8'); p(fx0 + 15, ey + 6, '#d0606a'); p(fx0 + 16, ey + 5, SK); }
    else { r(fx0 + 2, ey + 5, 3, 1, '#ff9fa8'); r(fx0 + 15, ey + 5, 3, 1, '#ff9fa8'); r(fx0 + 9, ey + 5, 2, 1, '#d0606a'); p(fx0 + 8, ey + 4, '#d0606a'); p(fx0 + 11, ey + 4, '#d0606a'); }
  }
  return c;
}
/** 아빠 (목공소에서 일하는 모습): 짧은 머리·콧수염·목에 두른 수건·남색 작업복·연필 */
export function dadPaint() {
  const W = 28, H = 42, c = mkCanvas(W, H), g = c.getContext('2d');
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0) { g.fillStyle = col; g.fillRect(x, y, w, h); } }, p = (x, y, col) => r(x, y, 1, 1, col);
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, HK); rf(x, y, w, h, rad, col); };
  const SK = '#f4cfb0', jk = '#34466e', jd = '#26345a', pa = '#6a6f7c';
  orn(9, 34, 4, 5, 0, pa); orn(15, 34, 4, 5, 0, pa); orn(8, 39, 5, 2, 1, '#6a4a2a'); orn(15, 39, 5, 2, 1, '#6a4a2a');
  orn(6, 23, 16, 12, 2, jk); r(13, 23, 2, 11, jd); r(7, 28, 5, 4, jd); r(7, 28, 5, 1, HK); r(16, 26, 4, 3, '#ffffff'); r(17, 27, 2, 1, '#e8414f'); // 주머니·명찰
  r(6, 34, 16, 1, jd); for (let y = 25; y < 34; y += 3) p(14, y, '#ffd84a'); // 지퍼
  orn(3, 24, 3, 8, 1, jk); orn(22, 24, 3, 8, 1, jk); r(3, 32, 3, 2, SK); r(22, 32, 3, 2, SK);
  orn(8, 21, 12, 3, 1, '#ffffff'); r(9, 23, 2, 3, '#ffffff'); r(9, 22, 10, 1, '#e8e8f0'); // 목 수건
  orn(4, 3, 20, 18, 6, SK);
  rf(4, 2, 20, 7, 5, '#22181a'); r(4, 7, 2, 6, '#22181a'); r(22, 7, 2, 6, '#22181a'); r(7, 3, 5, 1, '#4a3a3a'); // 짧은 머리
  r(23, 9, 3, 1, '#c98a3a'); p(26, 9, '#2b1b24'); // 귀에 꽂은 연필
  r(8, 12, 2, 3, '#1b1418'); r(18, 12, 2, 3, '#1b1418'); p(8, 12, '#ffffff'); p(18, 12, '#ffffff'); r(7, 10, 4, 1, '#22181a'); r(17, 10, 4, 1, '#22181a');
  r(10, 17, 8, 2, '#22181a'); r(12, 19, 4, 1, '#d0606a'); r(6, 15, 2, 1, '#ff9fa8'); r(20, 15, 2, 1, '#ff9fa8'); // 콧수염·웃는 입
  return c;
}
/** 희수 엄마 (광장 NPC, 11/29) — 뽀글 파마·장미색 가디건·앞치마, 웃는 눈 */
export function momPaint() {
  const W = 28, H = 42, c = mkCanvas(W, H), g = c.getContext('2d');
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0) { g.fillStyle = col; g.fillRect(x, y, w, h); } }, p = (x, y, col) => r(x, y, 1, 1, col);
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, HK); rf(x, y, w, h, rad, col); };
  const SK = '#f6d2b6', cd = '#c05a7a', cdd = '#9a4060', ap = '#fff4e0', apd = '#ecd8c0', hr = '#3a2620', hl = '#5e3e30';
  orn(9, 35, 4, 4, 0, '#5a4a58'); orn(15, 35, 4, 4, 0, '#5a4a58'); orn(8, 39, 5, 2, 1, '#8a4a3a'); orn(15, 39, 5, 2, 1, '#8a4a3a'); // 바지·단화
  orn(6, 23, 16, 13, 3, cd); r(6, 34, 16, 1, cdd); // 가디건
  orn(8, 25, 12, 10, 2, ap); r(10, 30, 8, 4, apd); r(10, 30, 8, 1, HK); r(13, 31, 2, 2, '#ff9fb8'); // 앞치마·주머니·하트
  r(8, 24, 1, 2, ap); r(19, 24, 1, 2, ap); // 앞치마 끈
  orn(3, 24, 3, 9, 1, cd); orn(22, 24, 3, 9, 1, cd); r(3, 32, 3, 2, SK); r(22, 32, 3, 2, SK); r(3, 31, 3, 1, cdd); r(22, 31, 3, 1, cdd);
  orn(11, 21, 6, 3, 1, SK); // 목
  for (const [x, y, rr] of [[6, 6, 4], [11, 3, 4], [17, 3, 4], [22, 6, 4], [5, 11, 3], [23, 11, 3]]) { rf(x - rr - 1, y - rr - 1, rr * 2 + 3, rr * 2 + 3, rr + 1, HK); }
  orn(5, 6, 18, 16, 6, SK); // 얼굴
  for (const [x, y, rr] of [[6, 6, 4], [11, 3, 4], [17, 3, 4], [22, 6, 4], [5, 11, 3], [23, 11, 3]]) { rf(x - rr, y - rr, rr * 2 + 1, rr * 2 + 1, rr, hr); p(x - 1, y - 1, hl); p(x + 1, y + 1, hl); } // 뽀글 파마
  r(7, 6, 14, 3, hr); p(9, 7, hl); p(14, 6, hl); p(18, 7, hl);
  r(8, 12, 3, 1, '#5a3a30'); r(17, 12, 3, 1, '#5a3a30'); // 순한 눈썹
  for (const x of [9, 18]) { r(x, 14, 2, 2, '#1b1418'); p(x, 14, '#fff'); } // 콩알 눈 (11/29 사용자 「희수처럼 콩알 같은 눈」)
  r(7, 16, 3, 1, '#ff9fa8'); r(18, 16, 3, 1, '#ff9fa8'); r(12, 18, 4, 1, '#c0505a'); p(11, 17, '#c0505a'); p(16, 17, '#c0505a'); // 볼·웃는 입
  p(4, 13, '#ffd84a'); p(24, 13, '#ffd84a'); // 진주 귀걸이 대신 금 귀걸이
  return c;
}
/** 지금의 희수 아빠 (광장 NPC, 11/30 사용자 「뽀글머리·콩알눈·낚시대」) — 낚시 조끼·체크 셔츠. 낚싯대는 광장에서 drawHusRod 로 같이 그림 */
export function papaPaint() {
  const W = 28, H = 42, c = mkCanvas(W, H), g = c.getContext('2d');
  const r = (x, y, w, h, col) => { if (w > 0 && h > 0) { g.fillStyle = col; g.fillRect(x, y, w, h); } }, p = (x, y, col) => r(x, y, 1, 1, col);
  const rf = (x, y, w, h, rad, col) => { for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i), ins = d >= rad ? 0 : Math.round(rad - Math.sqrt(rad * rad - (rad - d) * (rad - d))); r(x + ins, y + i, w - ins * 2, 1, col); } };
  const orn = (x, y, w, h, rad, col) => { rf(x - 1, y - 1, w + 2, h + 2, rad + 1, HK); rf(x, y, w, h, rad, col); };
  const SK = '#eabf9a', sh = '#5a7ab0', shd = '#3f5c8e', vs = '#8f8a5a', vsd = '#6d6a42', hr = '#2c2826', hl = '#6a625c';
  orn(9, 35, 4, 4, 0, '#4a4a52'); orn(15, 35, 4, 4, 0, '#4a4a52'); orn(8, 39, 5, 2, 1, '#5a3a2a'); orn(15, 39, 5, 2, 1, '#5a3a2a'); // 바지·장화
  orn(6, 23, 16, 13, 3, sh); for (let y = 24; y < 35; y += 3) r(7, y, 14, 1, shd); for (let x = 9; x < 21; x += 4) r(x, 24, 1, 11, shd); // 체크 셔츠
  orn(7, 24, 5, 11, 1, vs); orn(16, 24, 5, 11, 1, vs); r(8, 28, 3, 3, vsd); r(17, 28, 3, 3, vsd); r(8, 32, 3, 2, vsd); r(17, 32, 3, 2, vsd); p(9, 28, '#c8c08a'); p(18, 28, '#c8c08a'); // 낚시 조끼·주머니
  orn(3, 24, 3, 9, 1, sh); orn(22, 24, 3, 9, 1, sh); r(3, 32, 3, 2, SK); r(22, 32, 3, 2, SK);
  orn(11, 21, 6, 3, 1, SK); // 목
  const curls = [[7, 7, 3], [11, 5, 3], [15, 5, 3], [19, 6, 3], [21, 10, 2], [6, 11, 2], [9, 4, 2], [17, 4, 2]];
  for (const [x, y, rr] of curls) rf(x - rr - 1, y - rr - 1, rr * 2 + 3, rr * 2 + 3, rr + 1, HK);
  orn(5, 7, 18, 15, 6, SK); // 얼굴
  for (const [x, y, rr] of curls) { rf(x - rr, y - rr, rr * 2 + 1, rr * 2 + 1, rr, hr); p(x - 1, y - 1, hl); } // 짧은 뽀글 파마
  r(7, 7, 14, 2, hr); p(10, 7, hl); p(15, 7, hl);
  r(8, 12, 3, 1, '#2c2826'); r(17, 12, 3, 1, '#2c2826'); // 짙은 눈썹
  for (const x of [9, 18]) { r(x, 14, 2, 2, '#1b1418'); p(x, 14, '#fff'); } // 콩알 눈 (희수랑 같은)
  r(11, 17, 6, 1, '#5a4038'); // 콧수염
  r(12, 19, 4, 1, '#b0605a'); p(11, 18, '#b0605a'); p(16, 18, '#b0605a'); // 웃는 입
  r(7, 16, 2, 1, '#f0a090'); r(19, 16, 2, 1, '#f0a090');
  return c;
}
/** 동네 형 (v 0: 짧은 머리·파란 티 / 1: 거꾸로 쓴 빨간 모자·초록 티) — 어린 희수보다 조금 큼 */
export const broPaint = (v, dir, fr) => kidPaint(dir || 'down', fr || 0, v ? { hair: 'cap', H: '#2a1c1c', T: '#5aa845', t: '#3f8a34', B: '#3b3f58', skirt: false, O: '#6fb8ff', tall: 2 } : { hair: 'buzz', H: '#2a1c1c', T: '#6fb8ff', t: '#3a78c0', B: '#6a4a2a', skirt: false, O: '#ffffff', tall: 3 });
