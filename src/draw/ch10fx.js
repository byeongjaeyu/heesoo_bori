// ===================== 10장·10번 던전 그림 (12/24) =====================
// draw10Ground 바닥(하나 둘 셋 발자국·지우기 칸·역광·망한 사진·캡처 화면) · draw10Fx 효과 · draw10Proj 탄 · draw10Over 화면 덮기(엄지·찰칵·저장 공간 막대)
// draw10Fake 보정 희수 · drawRodOnly 안 보이는 오빠의 낚싯대 · photo10 사진(컷신·로비 액자) · album10 크레딧 앨범. render.js·story.js·chapters/ch10.js 가 부름.
import { DPR, ctx, cv } from '../sys/dom.js';
import { G } from '../core/state.js';
import { CHAPTERS } from '../core/chapter.js';
import { CUTK, FONT, boriSpr, drawBoriAt, drawHeeAt, drawHusRod, drawPark, fr, heeSet, husSpr, mixHex, pRingE, pc, pxLine, setCUTK, shadow, txt } from './render.js';
import { bossSpr, drawSpr, inkNow, makeSpr, mkCanvas, monSpr, pEll } from './sprite.js';
import { drawFolk } from './folk.js';
import { PHOTO1 } from './cutprop.js';
import { tt } from '../sys/i18n.js';

const LK10 = '#2b1b24';
const h10 = (i, k) => { const v = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return v - Math.floor(v); };
/** 카메라 화면 모서리 네 개 */
function corners10(x, y, w, h, n, c) { for (const [dx, dy, a, b] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) { const X = x + dx * w, Y = y + dy * h; fr(a > 0 ? X : X - n, b > 0 ? Y : Y - 1, n, 1, c); fr(a > 0 ? X : X - 1, b > 0 ? Y : Y - n, 1, n, c); } }
/** 점선 네모 (개미 행렬) */
function dash10(x, y, w, h, t, c1, c2) { const L = Math.round((w + h) * 2), o = Math.floor(t * 18); for (let i = 0; i < L; i += 1) { const c = Math.floor((i + o) / 4) % 2 ? c1 : c2; let X, Y; if (i < w) { X = x + i; Y = y; } else if (i < w + h) { X = x + w; Y = y + i - w; } else if (i < w * 2 + h) { X = x + w - (i - w - h); Y = y + h; } else { X = x; Y = y + h - (i - w * 2 - h); } fr(X, Y, 1, 1, c); } }

/** 망한 사진에 나온 장마다 보스 (1~9장) */
export const FAIL10 = ['clown', 'bream', 'cutter', 'parrot', 'clock', 'photo', 'register', 'jeonpan', 'moleking9'];

/** 바닥 (몬스터보다 아래). 그렸으면 true */
export function draw10Ground(f) {
  const p = f.t / f.dur;
  switch (f.k) {
    case 'cheese10': { const a = Math.min(1, f.t * 6), n = f.said || 1, c = n > 2 ? '#7cf07c' : '#ffd84a'; ctx.globalAlpha = a; pEll(ctx, f.x, f.y, f.r + 5, Math.round((f.r + 5) * 0.6), 'rgba(255,255,255,0.32)'); pEll(ctx, f.x, f.y, Math.max(1, Math.round(f.r * p)), Math.max(1, Math.round(f.r * 0.6 * p)), n > 2 ? 'rgba(124,240,124,0.4)' : 'rgba(255,216,74,0.4)'); pRingE(f.x, f.y, f.r + 5, (f.r + 5) * 0.6, c);
      for (const d of [-1, 1]) { pEll(ctx, f.x + d * 6, f.y + 2, 4, 5, LK10); pEll(ctx, f.x + d * 6, f.y + 2, 3, 4, '#ffffff'); pEll(ctx, f.x + d * 6, f.y - 5, 3, 2, LK10); pEll(ctx, f.x + d * 6, f.y - 5, 2, 1, '#ffffff'); }
      ctx.globalAlpha = 1; return true; }
    case 'del10': { const x = f.x - f.w / 2, y = f.y - f.h / 2; ctx.fillStyle = `rgba(255,60,90,${0.1 + 0.22 * p})`; ctx.fillRect(Math.round(x), Math.round(y), f.w, f.h); for (let i = 0; i < f.h * p; i += 4) fr(x, y + i, f.w, 1, 'rgba(255,255,255,0.35)'); dash10(Math.round(x), Math.round(y), f.w, f.h, f.t, '#ffffff', '#e8414f'); return true; }
    case 'sun10': {
      const live = f.t > 1, al = Math.min(1, f.t * 2, (f.dur - f.t) * 3); ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = al;
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, f.len); g.addColorStop(0, live ? 'rgba(255,226,120,0.75)' : 'rgba(255,160,60,0.28)'); g.addColorStop(1, 'rgba(255,190,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, f.len, f.a - f.w, f.a + f.w); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = live ? 'rgba(255,255,220,0.8)' : 'rgba(255,90,50,0.8)'; ctx.lineWidth = 1; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(f.a + s * f.w) * f.len, Math.sin(f.a + s * f.w) * f.len); ctx.stroke(); } ctx.restore();
      for (const s of f.shades) { ctx.globalAlpha = al * 0.72; pEll(ctx, s.x, s.y, 29, 17, '#241a3a'); ctx.globalAlpha = al; pRingE(s.x, s.y, 29, 17, '#8ab8ff'); } ctx.globalAlpha = 1; return true; }
    case 'shot10': { const d = Math.min(1, f.t / 0.5), y = f.y - (1 - d) * 90, left = 1 - Math.max(0, f.t - 0.5) / (f.dur - 0.5); if (d < 1) { pEll(ctx, f.x, f.y, 8, 4, 'rgba(0,0,0,0.25)'); } ctx.globalAlpha = left < 0.3 && Math.floor(f.t * 10) % 2 ? 0.55 : 1; fr(f.x - 9, y - 13, 18, 24, LK10); fr(f.x - 8, y - 12, 16, 22, '#ffffff'); fr(f.x - 8, y - 12, 16, 3, '#5a86e8'); const k = f.v || 0; if (k === 0) { fr(f.x - 6, y - 7, 9, 3, '#ffe08a'); fr(f.x - 3, y - 2, 9, 3, '#dfe4ec'); fr(f.x - 6, y + 3, 11, 3, '#ffe08a'); } else if (k === 1) { fr(f.x - 6, y - 7, 12, 8, '#a8dcf4'); fr(f.x - 6, y - 2, 12, 3, '#7ccf5a'); fr(f.x - 6, y + 3, 12, 1, '#a0a6b0'); fr(f.x - 6, y + 6, 8, 1, '#a0a6b0'); } else { for (let i = 0; i < 4; i++) fr(f.x - 6, y - 7 + i * 4, 12 - (i % 2) * 4, 2, '#b8bec8'); }
      fr(f.x - 8, y + 9, Math.max(0, Math.round(16 * left)), 1, '#e8414f'); ctx.globalAlpha = 1; return true; }
    case 'fail10': { const b = Math.round(Math.sin(f.t * 4) * 1.5), a = Math.min(1, f.t * 4, (f.dur - f.t) * 3); ctx.globalAlpha = a * (0.4 + 0.2 * Math.sin(f.t * 6)); pEll(ctx, f.x, f.y + 2, 17, 9, '#ffd84a'); ctx.globalAlpha = a; polaroid10(f.x, f.y - 9 + b, 17, 20, -0.12 + Math.sin(f.t * 2) * 0.06, () => { ctx.fillStyle = ['#a8dcf4', '#8fb8e8', '#cdb8a0', '#ffd1e6', '#d8c8ff', '#ffd8a8', '#dfe8f0', '#fff0c8', '#c8b090'][f.n % 9]; ctx.fillRect(-7, -8, 14, 12); const s = bossSpr(FAIL10[f.n]), z = 11 / Math.max(s.W, s.H); ctx.imageSmoothingEnabled = true; ctx.drawImage(s.n, -s.W * z / 2, 4 - s.H * z, s.W * z, s.H * z); ctx.imageSmoothingEnabled = false; }); ctx.globalAlpha = 1; return true; }
  }
  return false;
}
/** 기울어진 즉석 사진 한 장: 안쪽은 inside() 가 (0,0) 기준으로 그림 */
function polaroid10(x, y, w, h, rot, inside) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.fillStyle = LK10; ctx.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2); ctx.fillStyle = '#fffdf6'; ctx.fillRect(-w / 2, -h / 2, w, h); inside(); ctx.restore(); }

/** 공중 효과. 그렸으면 true */
export function draw10Fx(f) {
  const p = f.t / f.dur;
  switch (f.k) {
    case 'del10': case 'shot10': case 'fail10': case 'mgr10': case 'thumbv': case 'snap10': return true;
    case 'cheese10': { const n = f.said || 1, q = (p * 3) % 1, k = 1 + Math.max(0, 0.25 - q) * 2.2; corners10(f.x - 20, f.y - 42, 40, 52, 8, n > 2 ? '#7cf07c' : '#ffffff'); txt([tt('draw/ch10fx.1'), tt('draw/ch10fx.2'), tt('draw/ch10fx.3')][n - 1], f.x, f.y - 50, 11 * k, n > 2 ? '#7cf07c' : '#ffd84a', LK10); return true; }
    case 'sun10': for (const s of f.shades) drawSpr(shade10(s.k), s.x, s.y + 6, { alpha: Math.min(1, f.t * 3, (f.dur - f.t) * 3) }); return true;
    case 'stick10': { const L = f.len * (p < 0.35 ? p / 0.35 : p > 0.7 ? (1 - p) / 0.3 : 1), c = Math.cos(f.a), s = Math.sin(f.a); pxLine(f.x, f.y, f.x + c * L, f.y + s * L, LK10, 5); pxLine(f.x, f.y, f.x + c * L, f.y + s * L, '#b8c0d0', 3); ctx.save(); ctx.translate(Math.round(f.x + c * L), Math.round(f.y + s * L)); ctx.rotate(f.a + 1.57); ctx.fillStyle = LK10; ctx.fillRect(-8, -13, 16, 25); ctx.fillStyle = '#8fd8f8'; ctx.fillRect(-6, -11, 12, 19); ctx.fillStyle = '#ffffff'; ctx.fillRect(-4, -9, 3, 7); ctx.restore(); return true; }
    case 'gone10': { ctx.globalAlpha = 1 - p; for (let i = 0; i < 26; i++) { const x = f.x + (h10(i) - 0.5) * f.w, y = f.y + (h10(i, 1) - 0.5) * f.h - p * 16, z = 5 * (1 - p * 0.6); fr(x, y, z, z, i % 3 ? '#ffffff' : '#ff9fc4'); } ctx.globalAlpha = 1; return true; }
    case 'help10': return drawHelp10(f, p);
    case 'rod10': return true;
    case 'pat10': { const y = f.ent.y - 30 - Math.abs(Math.sin(f.t * 9)) * 5; pxLine(f.ent.x + 14, y - 10, f.ent.x + 1, y, '#c98a3a', 2); return true; }
    case 'sat10': { const e = f.ent; for (let k = 0; k < 3; k++) { const q = (f.t * 2.2 + k / 3) % 1, r = 8 + q * 34; ctx.globalAlpha = (1 - q) * Math.min(1, (f.dur - f.t) * 3); for (let i = -4; i <= 4; i++) fr(e.x + (f.face || 1) * Math.cos(i * 0.2) * r, e.y - 9 + Math.sin(i * 0.2) * r, 2, 2, k % 2 ? '#ff3a5a' : '#ff8a3c'); } ctx.globalAlpha = 1; return true; }
  }
  return false;
}
const SHC = {};
/** 그늘을 만들어 주는 그림자 동물: 0 나무 · 1 기린 · 2 코끼리 */
function shade10(k) {
  if (SHC[k]) return SHC[k]; const c = mkCanvas(56, 62), g = c.getContext('2d'), D = '#3a2c50', r = (x, y, w, h) => g.fillRect(x, y, w, h), e = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 6.2832); g.fill(); }; g.fillStyle = D;
  if (k === 0) { r(25, 24, 6, 36); r(18, 57, 20, 4); e(28, 18, 25, 11); e(14, 22, 12, 6); e(42, 21, 13, 7); r(20, 30, 6, 2); r(30, 27, 8, 2); }
  else if (k === 1) { for (const x of [16, 21, 32, 37]) r(x, 42, 3, 19); e(28, 39, 14, 8); g.beginPath(); g.moveTo(34, 38); g.lineTo(43, 38); g.lineTo(40, 10); g.lineTo(35, 10); g.fill(); e(42, 8, 8, 4); r(36, 1, 2, 5); r(40, 1, 2, 5); e(33, 8, 3, 2); }
  else { for (const x of [10, 19, 32, 40]) r(x, 42, 7, 19); e(28, 32, 21, 16); e(46, 27, 10, 10); g.beginPath(); g.moveTo(49, 26); g.quadraticCurveTo(58, 40, 50, 50); g.lineTo(46, 48); g.quadraticCurveTo(52, 38, 44, 30); g.fill(); e(38, 28, 7, 9); }
  // 짐승 눈이 졸고 있어서 무섭지 않게
  if (k) { g.fillStyle = '#ffe2a8'; r(k === 1 ? 43 : 47, k === 1 ? 7 : 25, 3, 1); } return (SHC[k] = makeSpr(c));
}

/** 망한 사진에서 튀어나온 예전 보스 */
function drawHelp10(f, p) {
  const s = bossSpr(FAIL10[f.n]), sc = 1.7 * (f.n === 0 ? 0.95 : 1), al = Math.min(1, f.t * 5, (f.dur - f.t) * 4), x = Math.round(f.x), y = Math.round(f.y - (f.hop || 0)); ctx.globalAlpha = al * 0.35; pEll(ctx, x, Math.round(f.y), 18, 6, '#000000'); ctx.globalAlpha = 1;
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) drawSpr(s, x + dx, y + dy, { scale: sc, white: true, alpha: al }); drawSpr(s, x, y, { scale: sc, alpha: al, flip: !!f.flip });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + f.t * 2, r = 20 + (p * 40) % 22; ctx.globalAlpha = al * (1 - p); fr(x + Math.cos(a) * r, y - s.H * sc * 0.5 + Math.sin(a) * r, 2, 2, i % 2 ? '#ffd84a' : '#ffffff'); } ctx.globalAlpha = 1;
  if (f.n === 1) for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, r = 16 + p * 80; ctx.globalAlpha = 1 - p; pc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6 - Math.sin(p * 3.14) * 20, 3, i % 2 ? '#6fb8ff' : '#ffffff'); }
  if (f.n === 7) { ctx.globalAlpha = al * 0.7; pEll(ctx, x, Math.round(f.y) + 6, 50, 22, 'rgba(255,216,90,0.55)'); } if (f.n === 8) { ctx.globalAlpha = al; pEll(ctx, Math.round(f.bx), Math.round(f.by) + 2, 34, 14, '#6a4a30'); pEll(ctx, Math.round(f.bx), Math.round(f.by) + 3, 29, 11, '#2b1b24'); }
  if (f.n === 5) { ctx.globalAlpha = al; dash10(Math.round(f.bx - 30), Math.round(f.by - 12), 60, 20, f.t, '#ffffff', LK10); } ctx.globalAlpha = 1; return true;
}

/** 탄. 그렸으면 true */
export function draw10Proj(p) {
  const x = Math.round(p.x), y = Math.round(p.y);
  switch (p.k) {
    case 'star10': { const a = p.rot || 0; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = LK10; ctx.fillRect(-5, -1.5, 10, 3); ctx.fillRect(-1.5, -5, 3, 10); ctx.fillRect(-3, -3, 6, 6); ctx.fillStyle = p.col || '#ffd84a'; ctx.fillRect(-4, -0.5, 8, 1); ctx.fillRect(-0.5, -4, 1, 8); ctx.fillRect(-2, -2, 4, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); return true; }
    case 'ban10': ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillStyle = LK10; ctx.fillRect(-5, -2, 10, 5); ctx.fillRect(-6, -4, 4, 4); ctx.fillRect(3, -4, 4, 4); ctx.fillStyle = '#ffd84a'; ctx.fillRect(-4, -1, 8, 3); ctx.fillRect(-5, -3, 2, 3); ctx.fillRect(4, -3, 2, 3); ctx.fillStyle = '#8a5a3a'; ctx.fillRect(5, -4, 1, 1); ctx.restore(); return true;
    case 'bell10': fr(x - 5, y - 5, 11, 9, LK10); fr(x - 3, y - 7, 7, 3, LK10); fr(x - 4, y - 4, 9, 7, '#ffd84a'); fr(x - 2, y - 6, 5, 3, '#ffd84a'); fr(x - 1, y + 4, 3, 2, LK10); pc(x + 5, y - 5, 3, LK10); pc(x + 5, y - 5, 2, '#e8414f'); return true;
    case 'pix10': fr(x - 3, y - 3, 7, 7, LK10); fr(x - 2, y - 2, 5, 5, p.col || '#8fc8f0'); fr(x - 2, y - 2, 2, 2, '#ffffff'); return true;
  }
  return false;
}

/** 화면 전체: 렌즈 가린 엄지 · 찰칵 · 저장 공간 막대 */
export function draw10Over(cw, ch) {
  for (const f of G.fx) {
    if (f.k === 'thumbv') { const a = Math.min(1, f.t * 3, (f.dur - f.t) * 3), q = a * a * (3 - 2 * a), wob = Math.sin(f.t * 3) * cw * 0.012; ctx.save(); ctx.translate(f.side < 0 ? 0 : cw, ch * 0.46 + wob); if (f.side > 0) ctx.scale(-1, 1); const w = Math.min(cw * 0.5, ch * 0.42) * q, h = ch * 0.62; const g = ctx.createRadialGradient(-w * 0.25, 0, w * 0.2, -w * 0.25, 0, w * 1.3); g.addColorStop(0, 'rgba(236,160,128,1)'); g.addColorStop(0.75, 'rgba(244,184,154,1)'); g.addColorStop(0.94, 'rgba(250,206,180,0.92)'); g.addColorStop(1, 'rgba(255,220,200,0)'); ctx.fillStyle = g; ctx.scale(1, h / Math.max(1, w * 2)); ctx.beginPath(); ctx.arc(-w * 0.25, 0, w * 1.3, 0, 6.2832); ctx.fill(); ctx.strokeStyle = 'rgba(210,130,100,0.35)'; ctx.lineWidth = 3 * DPR; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.arc(-w * 0.1, 0, w * 0.17 * i, -1.25, 1.25); ctx.stroke(); } ctx.restore(); }
    if (f.k === 'snap10') { const q = f.t / f.dur; ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - q)})`; ctx.fillRect(0, 0, cw, ch); }
  }
  const D = G.dboss; if (D && D.store != null && G.P) { const v = Math.min(100, D.store), w = Math.min(cw * 0.52, 300 * DPR), h = 13 * DPR, x = (cw - w) / 2, y = ch * 0.205, hot = v > 75; ctx.fillStyle = LK10; ctx.fillRect(x - 2 * DPR, y - 2 * DPR, w + 4 * DPR, h + 4 * DPR); ctx.fillStyle = '#e8e4ec'; ctx.fillRect(x, y, w, h); ctx.fillStyle = hot && Math.floor(G.time * 8) % 2 ? '#ff8a8a' : hot ? '#e8414f' : v > 50 ? '#ff9a3c' : '#5a86e8'; ctx.fillRect(x, y, w * v / 100, h); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y, w * v / 100, h * 0.35); txt(tt('draw/ch10fx.4', { v1: Math.floor(v) }), cw / 2, y + h * 0.82, 10 * DPR, '#ffffff', LK10); }
}

/** 보정 희수: 내 희수와 똑같이 생겼는데 너무 반짝거림 */
export function draw10Fake(e) {
  const T = G.time, k = 1.5, x = Math.round(e.x), y = Math.round(e.y - (e.hopY || 0)); shadow(e.x, e.y, 20); const c = e.col10 || ['#ff9fd0', '#ffffff'];
  ctx.globalAlpha = 0.5 + 0.2 * Math.sin(T * 5); pRingE(x, e.y, 19, 9, c[0]); pRingE(x, e.y, 17, 8, '#ffffff'); ctx.globalAlpha = 1;
  if (e.spawnT <= 0 && !e.dead) for (let i = 0; i < 8; i++) { const q = (T * 0.7 + i / 8) % 1, X = x + Math.sin(i * 2.4 + T) * 20, Y = y + 2 - q * 56; ctx.globalAlpha = Math.sin(q * 3.14); fr(X - 1, Y, 3, 1, i % 2 ? c[0] : '#ffffff'); fr(X, Y - 1, 1, 3, i % 2 ? c[0] : '#ffffff'); } ctx.globalAlpha = 1;
  const set = heeSet(null), dir = e.dir10 || 'down', d = dir === 'left' ? 'right' : dir, arr = set[d], s = e.mv10 ? arr[[1, 0, 2, 0][Math.floor(T * 8) % 4]] : e.atk10 > 0 ? arr[1] : arr[0], a = e.dead ? e.deadT / 0.25 : e.spawnT > 0 ? 1 - e.spawnT / 1.3 : 1;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) drawSpr(s, x + dx, y + dy, { scale: k, white: true, flip: dir === 'left', alpha: a * 0.7 }); drawSpr(s, x, y, { scale: k, flip: dir === 'left', white: e.flash > 0 || e.dead, alpha: a });
  if (e.stun > 0 && !e.dead) for (let i = 0; i < 3; i++) { const q = T * 6 + i * 2.1; fr(x + Math.cos(q) * 9, y - 36 + Math.sin(q) * 3, 2, 2, '#ffd84a'); }
}

/** 컷신의 보정 희수: 희수와 같은 크기, 하얀 테두리와 반짝이 */
export function drawFake10At(x, y, T, dir, a) {
  x = Math.round(x); y = Math.round(y); const set = heeSet(null), s = set[dir === 'left' ? 'right' : dir][0], flip = dir === 'left'; const g = ctx.createRadialGradient(x, y - 15, 3, x, y - 15, 27); g.addColorStop(0, `rgba(255,255,255,${0.75 * a})`); g.addColorStop(0.55, `rgba(255,190,224,${0.45 * a})`); g.addColorStop(1, 'rgba(255,190,224,0)'); ctx.fillStyle = g; ctx.fillRect(x - 28, y - 43, 56, 56); ctx.globalAlpha = a * (0.7 + 0.2 * Math.sin(T * 5)); pRingE(x, y, 13, 5, '#ff9fd0'); ctx.globalAlpha = 1;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) drawSpr(s, x + dx, y + dy, { white: true, flip, alpha: a * 0.8 }); drawSpr(s, x, y, { flip, white: a < 0.6, alpha: a });
  for (let i = 0; i < 7; i++) { const q = (T * 0.7 + i / 7) % 1, X = x + Math.round(Math.sin(i * 2.4 + T) * 14), Y = Math.round(y - q * 36); ctx.globalAlpha = a * Math.sin(q * 3.14); fr(X - 1, Y, 3, 1, i % 2 ? '#ff9fd0' : '#ffffff'); fr(X, Y - 1, 1, 3, i % 2 ? '#ff9fd0' : '#ffffff'); } ctx.globalAlpha = 1;
}
/** 안 보이는 오빠: 낚싯대만 둥둥. g = 'nod' 끄덕 · 'yes' 신나게 끄덕 · 'no' 도리도리 · 'q' 물음표 · 'sh' 으쓱 */
export function drawRodOnly(x, y, T, g) {
  const b = Math.sin(T * 2.2) * 2 - 4; let r = 0, dx = 0, dy = b; if (g === 'nod') r = Math.max(0, Math.sin(T * 7)) * 0.3; if (g === 'yes') { r = Math.max(0, Math.sin(T * 15)) * 0.36; dy -= Math.abs(Math.sin(T * 7.5)) * 5; } if (g === 'no') r = Math.sin(T * 10) * 0.24; if (g === 'sh') { dy -= Math.max(0, Math.sin(T * 4)) * 6; r = Math.sin(T * 4) * 0.08; } if (g === 'pat') { r = 0.25 + Math.max(0, Math.sin(T * 8)) * 0.3; }
  ctx.save(); ctx.translate(Math.round(x + 5 + dx), Math.round(y - 7 + dy)); ctx.rotate(r); if (g !== 'stick') drawHusRod(-5, 7, T); ctx.restore();
  // 있던 자리: 옅은 점선 (모자와 어깨만)
  ctx.globalAlpha = 0.5; const o = Math.floor(T * 4) % 2; for (let i = 0; i < 26; i++) if ((i + o) % 3) { const a = i / 26 * 6.283; fr(x - 1 + Math.cos(a) * 9, y - 15 + b * 0.4 + Math.sin(a) * 8, 1, 1, i % 2 ? '#ffffff' : '#6a5a8a'); } for (let i = 0; i < 12; i++) if ((i + o) % 3) { fr(x - 7, y - 6 + i * 0.5 + b * 0.4, 1, 1, '#ffffff'); fr(x + 6, y - 6 + i * 0.5 + b * 0.4, 1, 1, '#ffffff'); } ctx.globalAlpha = 1;
  if (g === 'q') txt('?', x + 20, y - 40 + Math.sin(T * 4) * 2, 11, '#ffd84a', LK10);
}
/** 필드에서 따라다니는 낚싯대 (그리기 순서 목록에) */
export function draw10Layer(L) { const f = G.fx.find(q => q.k === 'rod10'); if (!f || !G.P) return; L.push({ y: f.y - 0.5, f: () => { shadow(f.x, f.y, 9); drawRodOnly(f.x, f.y, G.time, f.g); } }); }

// ---------- 사진 ----------
const SKYP = { closed: ['#8fd0f4', '#d4f0ff'], peek: ['#8fd0f4', '#d4f0ff'], crowd: ['#8fd0f4', '#d4f0ff'], sock: ['#fbeee0', '#f6e2d0'], horse: ['#a8dcff', '#ffe0ee'], thumb: ['#a8dcff', '#ffe0ee'], backlit: ['#ff8a4a', '#ffe08a'], mirror: ['#4a3a6a', '#6a4a7a'], mirror0: ['#4a3a6a', '#6a4a7a'], mirrorF: ['#4a3a6a', '#6a4a7a'], sky99: ['#1a1440', '#5a3a7a'], p100: ['#1a1440', '#5a3a7a'] };
const FLR10 = { sock: '#d9a878', backlit: '#8a4a34', mirror: '#5a4a68', mirror0: '#5a4a68', mirrorF: '#5a4a68', sky99: '#6a5a78', p100: '#6a5a78' };
/** 사진 한 장 (w × h 안에). kind: sock 양말이 찍힌 거실 · closed 눈 감은 오빠 · peek 화면 속 오빠(손 흔듦) · crowd 셀카 찍는 사람들 · horse 목마 탄 오빠 · thumb 엄지 · backlit 새까만 셋 · mirror 거울 속 셋 · mirror0 거울만 · mirrorF 보정된 희수 · sky99 흔들린 하늘 · p100 백 번째 */
export function photo10(kind, x, y, w, h, T) {
  ctx.save(); ctx.beginPath(); ctx.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); ctx.clip(); if (PHOTO1[kind]) { PHOTO1[kind](x, y, w, h, T); ctx.restore(); return; } const C = SKYP[kind] || SKYP.peek, gy = y + h * 0.8, mx = x + w / 2, B = y + h; for (let i = 0; i < h; i += 2) fr(x, y + i, w, 2, mixHex(C[0], C[1], i / h)); fr(x, gy, w, h, FLR10[kind] || '#d8c8a0');
  if (kind === 'sock') { fr(x + w * 0.08, y + 8, w * 0.26, 20, '#ffffff'); fr(x + w * 0.08 + 1, y + 9, w * 0.26 - 2, 18, '#a8dcf4'); fr(x, gy - 1, w, 2, '#c08a5a'); big10(heeSet(null).down[0], x + w * 0.24, B + 6, 1.9); big10(boriSpr('sitT'), x + w * 0.52, B + 4, 1.9); const X = x + w * 0.74, Y = B - 23; ctx.save(); ctx.translate(X, Y); ctx.scale(1.5, 1.5); sock10(0, 0); ctx.restore(); dash10(Math.round(X - 4), Math.round(Y - 4), 29, 26, T, '#ffffff', '#e8414f'); }
  else if (kind === 'closed') { fr(x + w * 0.05, gy - 26, w * 0.2, 26, '#f3e6ff'); fr(x + w * 0.76, gy - 34, w * 0.2, 34, '#ffd8e8'); big10(husSpr(), mx + w * 0.12, B + 8, 2.1); eyes10(mx + w * 0.12, B + 8, 2.1); big10(heeSet(null).down[0], mx - w * 0.2, B + 10, 1.9); big10(boriSpr('sitT'), mx - w * 0.04, B + 3, 1.7); }
  else if (kind === 'peek') { // 화면 속 오빠: 낚싯대를 든 채 다른 손을 흔듦
    fr(x + w * 0.03, gy - 34, w * 0.2, 34, '#ffd8e8'); fr(x + w * 0.8, gy - 27, w * 0.2, 27, '#e6d8ff'); for (let i = 0; i < 3; i++) pc(x + w * (0.3 + i * 0.22), gy, 9, '#7ccf6a'); const X = mx - 4, Y = B + 8, k = 2.3; ctx.save(); ctx.translate(X + 9, Y - 3); ctx.scale(1.25, 1.25); drawHusRod(0, 0, T); ctx.restore(); big10(husSpr(), X, Y, k); const v = Math.round(Math.sin(T * 9) * 3), hx = X - 22 + v; pxLine(X - 12, Y - 14, hx, Y - 27, LK10, 7); pc(hx, Y - 31, 5, LK10); pxLine(X - 12, Y - 14, hx, Y - 27, '#6a6a42', 5); pc(hx, Y - 31, 4, '#ffdcc2'); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) fr(hx + d * (9 + (i === 1 ? 1 : 0)), Y - 35 + i * 3, 1, 2, '#ffffff'); }
  else if (kind === 'crowd') { // 아침 정문: 셀카봉 숲. 오빠는 저 뒤에 조그맣게
    fr(x, gy - 22, w, 22, '#cfe0a8'); big10(husSpr(), mx + 3, gy + 1, 0.95); const F = ['momF', 'tourF', 'boy', 'tourM', 'girl']; for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(x + w * (0.1 + i * 0.2), B + 13 - (i % 2) * 5); ctx.scale(1.6, 1.6); drawFolk(F[i], 0, 0, { bob: T + i * 1.7, nb: 1 }); ctx.restore(); }
    for (const [q, ty, t2, c] of /** @type {[number, number, number, string][]} */ ([[0.02, 0.2, 0.2, '#ff7ab8'], [0.34, 0.06, 0.4, '#6fb8ff'], [0.7, 0.14, 0.6, '#ffd84a'], [1, 0.24, 0.84, '#7ccf5a']])) { const X = x + w * t2, Y = y + h * ty; pxLine(x + w * q, B + 4, X, Y + 12, LK10, 5); pxLine(x + w * q, B + 4, X, Y + 12, '#c8d0dc', 3); fr(X - 9, Y - 10, 18, 26, LK10); fr(X - 8, Y - 9, 16, 24, c); fr(X - 6, Y - 7, 12, 18, '#eaf8ff'); fr(X - 5, Y - 6, 4, 8, '#ffffff'); } }
  else if (kind === 'horse') { fr(x, y + 6, w, 5, '#ff7ab8'); for (let i = 0; i < w; i += 12) fr(x + i, y + 11, 6, 5, i % 24 ? '#ffd84a' : '#ffffff'); for (const k of [0.24, 0.66]) { const q = Math.sin(T * 3 + k * 9) * 3, X = x + w * k; fr(X, y + 11, 3, h, '#d9a520'); if (k > 0.5) { ctx.save(); ctx.translate(X + 4, gy - 8 + q); drawHusRod(0, 0, T); ctx.restore(); } big10(monSpr('horse'), X, gy + 10 + q, 2); if (k > 0.5) { const Y = gy - 17 + q; ctx.save(); ctx.beginPath(); ctx.rect(X - 30, Y - 60, 60, 61); ctx.clip(); big10(husSpr(), X - 5, Y + 11, 1.5); ctx.restore(); fr(X - 9, Y, 7, 12, LK10); fr(X - 8, Y, 5, 8, '#3a4a78'); fr(X - 8, Y + 8, 7, 3, LK10); } } }
  else if (kind === 'thumb') { big10(heeSet(null).down[0], x + w * 0.16, B + 6, 1.7); ctx.fillStyle = '#eaa084'; ctx.beginPath(); ctx.ellipse(x + w * 0.72, y + h * 0.5, w * 0.5, h * 0.66, 0.2, 0, 6.2832); ctx.fill(); ctx.fillStyle = '#f4b898'; ctx.beginPath(); ctx.ellipse(x + w * 0.76, y + h * 0.48, w * 0.42, h * 0.56, 0.2, 0, 6.2832); ctx.fill(); for (let i = 1; i < 6; i++) { ctx.strokeStyle = 'rgba(200,120,96,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x + w * 0.78, y + h * 0.5, w * 0.07 * i, h * 0.09 * i, 0.2, 0, 6.2832); ctx.stroke(); } }
  else if (kind === 'backlit') { // 해를 등진 셋: 한 덩어리
    pc(mx, y + h * 0.46, h * 0.44, '#ffc85a'); pc(mx, y + h * 0.46, h * 0.36, '#fff0b0'); const D = '#241a34'; big10(sil10(heeSet(null).down[0], D), mx - 24, B + 9, 2.2); big10(sil10(husSpr(), D), mx + 25, B + 9, 2.3); big10(sil10(boriSpr('sitT'), D), mx, B - 8, 2.1); fr(mx - 20, B - 26, 40, 28, D); pxLine(mx + 40, B - 8, mx + 50, y + 8, D, 2); pxLine(mx + 50, y + 8, mx + 56, y + 34, D, 1); }
  else if (kind === 'mirror' || kind === 'mirror0' || kind === 'mirrorF') { // 거울 가게 앞 큰 거울
    for (let i = 0; i < h; i += 8) fr(x, y + i, w, 1, 'rgba(255,255,255,0.06)'); const rx = w * 0.43, ry = h * 0.5, cy = y + h * 0.52; pEll(ctx, mx, cy, rx + 5, ry + 3, LK10); pEll(ctx, mx, cy, rx + 4, ry + 2, '#ffc94a'); pEll(ctx, mx, cy, rx + 2, ry, '#e8a83a'); pEll(ctx, mx, cy, rx, ry - 2, LK10); ctx.save(); ctx.beginPath(); ctx.ellipse(mx, cy, rx - 1, ry - 3, 0, 0, 6.2832); ctx.clip(); for (let i = 0; i < h; i += 2) fr(x, y + i, w, 2, mixHex('#c8e4ff', '#f4ecff', i / h));
    for (const [d, z] of [[-0.5, 5], [-0.3, 2], [0.55, 3]]) { ctx.save(); ctx.translate(mx + rx * d, cy); ctx.rotate(0.35); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(0, -ry, z, ry * 2); ctx.restore(); }
    if (kind === 'mirrorF') { pEll(ctx, mx, B - 22, 33, 33, 'rgba(255,190,220,0.55)'); pEll(ctx, mx, B - 22, 26, 27, 'rgba(255,255,255,0.6)'); big10(heeSet(null).down[0], mx, B + 13, 3); }
    if (kind === 'mirror') { big10(husSpr(), mx + 19, B + 3, 1.7); big10(heeSet(null).down[0], mx - 17, B + 3, 1.7); fr(mx - 22, B - 14, 10, 14, LK10); fr(mx - 21, B - 13, 8, 12, '#ff9fcf'); fr(mx - 20, B - 12, 3, 3, '#3a3a52'); big10(boriSpr('sitT'), mx + 1, B - 1, 1.6); } ctx.restore();
    if (kind === 'mirror0' || kind === 'mirrorF') for (let i = 0; i < 9; i++) { const q = (T * 0.8 + i * 0.37) % 1, X = mx + (h10(i) - 0.5) * rx * 1.7, Y = cy + (h10(i, 1) - 0.5) * ry * 1.5; ctx.globalAlpha = Math.sin(q * 3.14); fr(X - 3, Y, 7, 1, '#ffffff'); fr(X, Y - 3, 1, 7, '#ffffff'); ctx.globalAlpha = 1; } }
  else if (kind === 'sky99') { fire10(x, y, w, h * 0.7, T * 0.2 + 3); ctx.globalAlpha = 0.4; for (let i = 0; i < 9; i++) fr(x + (i * 17) % w, y + (i * 13) % (h * 0.7), 26, 1, '#ffffff'); ctx.globalAlpha = 1; const s = x + w * 0.72, q = y + h * 0.66; pxLine(s - 22, q + 9, s - 38, q + 13, '#ffffff'); pxLine(s - 20, q + 3, s - 36, q + 5, '#ffffff'); ctx.save(); ctx.translate(s, q); ctx.rotate(-0.5); shoe10(0, 0, 1); ctx.restore(); }
  else if (kind === 'p100') { // 백 번째: 뒤에 보스들, 앞에 딱 붙은 얼굴 셋
    fire10(x, y, w, h * 0.5, 2.6); const L = ['parrot', 'bream', 'clock', 'photo', 'jeonpan', 'register', 'cutter', 'moleking9', 'clown'], u = w / 118; for (let i = 0; i < 9; i++) big10(bossSpr(L[i]), x + w * (0.06 + i * 0.11), gy - (i % 2 ? 26 : 9) * u, 1.25 * u); const Y = y + h + 17 * u;
    big10(husSpr(), mx + 25 * u, Y, 2.7 * u); eyes10(mx + 25 * u, Y, 2.7 * u); ctx.globalAlpha = 0.35; big10(heeSet(null).down[0], mx - 26 * u, Y, 2.6 * u); big10(heeSet(null).down[0], mx - 21 * u, Y, 2.6 * u); ctx.globalAlpha = 1; big10(heeSet(null).down[0], mx - 23.5 * u, Y, 2.6 * u); big10(boriSpr('sitT'), mx + u, Y - 14 * u, 2.3 * u); const by = Y - 27.6 * u; pc(mx + u, by, 4 * u, LK10); pc(mx + u, by + 0.7 * u, 3 * u, '#ff8fa0'); }
  ctx.restore();
}
/** 까맣게 칠한 그림자 (그림마다 한 번만) */
const SIL10 = new WeakMap();
function sil10(s, c) { let q = SIL10.get(s); if (q) return q; const m = mkCanvas(s.n.width, s.n.height), g = m.getContext('2d'); g.drawImage(s.n, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, m.width, m.height); q = { n: m, W: s.W, H: s.H, sm: s.sm }; SIL10.set(s, q); return q; }
/** 오빠 양말 한 짝 (왼쪽 위 기준, 14 × 13 — 목·뒤꿈치·앞코는 흰색, 구멍 하나) */
export function sock10(x, y) { const R = [[0, 5], [0, 5], [1, 5], [1, 5], [1, 5], [1, 6], [1, 8], [1, 10], [2, 11], [3, 11], [4, 10]]; R.forEach(([a, b], i) => { fr(x + a, y + i, b - a + 3, 3, LK10); }); R.forEach(([a, b], i) => { fr(x + a + 1, y + i + 1, b - a + 1, 1, i < 2 ? '#ffffff' : i % 3 === 0 && i < 5 ? '#ffffff' : '#7a9ad8'); }); fr(x + 2, y + 8, 2, 2, '#ffffff'); fr(x + 10, y + 8, 2, 3, '#ffffff'); fr(x + 7, y + 9, 2, 1, '#ffdcc2'); }
/** 도망간 신발 한 짝 (가운데 기준) */
export function shoe10(x, y, k) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fr(-13, -9, 14, 13, LK10); fr(-3, -4, 17, 11, LK10); fr(-13, 1, 27, 6, LK10); fr(-12, -8, 12, 11, '#5a7ac8'); fr(0, -3, 13, 6, '#5a7ac8'); fr(-12, 3, 25, 3, '#ffffff'); fr(-2, -4, 6, 2, '#ffffff'); ctx.restore(); }
/** 그림 크게 (가운데 아래 기준) */
export function big10(s, x, y, k) { s = inkNow(s); ctx.imageSmoothingEnabled = !!s.sm; ctx.drawImage(s.n, Math.round(x - s.W * k / 2), Math.round(y - s.H * k), Math.round(s.W * k), Math.round(s.H * k)); }
/** 오빠 눈 감기기 (얼굴 위에 살색을 덮고 선만) */
export function eyes10(x, y, k) { const q = k / 2, ox = x - 14 * q, oy = y - 42 * q; for (const e of [7, 16]) { ctx.fillStyle = '#ffdcc2'; ctx.fillRect(ox + e * q, oy + 11 * q, 5 * q, 6 * q); ctx.fillStyle = LK10; ctx.fillRect(ox + (e + 0.5) * q, oy + 14.4 * q, 4 * q, 1.2 * q); } }
/** 불꽃놀이 */
export function fire10(x0, y0, w, h, T) {
  const C = [['#ff7ab8', '#ffd1e6'], ['#ffd84a', '#fff6c0'], ['#6fd0ff', '#dff6ff'], ['#b48aff', '#ecdcff'], ['#8af0a0', '#e0ffe6']];
  for (let i = 0; i < 6; i++) { const c = (T * 0.42 + i * 0.37) % 1, n = Math.floor(T * 0.42 + i * 0.37), x = x0 + w * (0.1 + 0.8 * h10(i, n)), y = y0 + h * (0.16 + 0.5 * h10(i + 9, n)), k = C[(i + n) % 5]; if (c < 0.22) { const q = c / 0.22; fr(x, y0 + h + (y - y0 - h) * q, 1, 5, '#fff0c0'); continue; } const q = (c - 0.22) / 0.78, r = (1 - (1 - q) * (1 - q)) * Math.min(w, h) * 0.3; ctx.globalAlpha = Math.max(0, 1 - q * q); for (let j = 0; j < 22; j++) { const a = j / 22 * 6.283, z = j % 2 ? r : r * 0.62; fr(x + Math.cos(a) * z, y + Math.sin(a) * z + q * q * 9, 2, 2, k[j % 2]); if (q < 0.6) fr(x + Math.cos(a) * z * 0.8, y + Math.sin(a) * z * 0.8 + q * q * 7, 1, 1, k[1]); } ctx.globalAlpha = 1; }
}
/** 사진을 화면 가운데 크게 (컷신) — t 뜬 뒤 지난 시간 · wide 넓게 · live 찍기 전 폰 화면(테두리·격자·셔터) */
export function bigPhoto10(kind, mid, gy, T, t, wide, live) {
  const w = wide ? 132 : 100, h = wide ? 84 : 76, q = Math.min(1, t * 5), y0 = wide && !live ? Math.max(gy - 128, Math.min(8, gy - 118)) : gy - 118, y = y0 + (1 - q) * -30, x = mid - w / 2; ctx.save(); ctx.globalAlpha = q; // 넓은 사진은 머리를 안 가리게 조금 위로
  if (live) { const s = Math.round(x - 14), W = w + 34; fr(s - 1, y - 6, W + 2, h + 12, LK10); fr(s, y - 7, W, h + 14, LK10); fr(s, y - 5, W, h + 10, '#3a3548'); fr(s + 1, y - 6, W - 2, 1, '#6a6280'); fr(x - 1, y - 1, w + 2, h + 2, LK10); pc(s + 7, y + h / 2, 2, LK10); photo10(kind, x, y, w, h, T); ctx.globalAlpha = q * 0.22; for (const k of [1, 2]) { fr(x + w * k / 3, y, 1, h, '#ffffff'); fr(x, y + h * k / 3, w, 1, '#ffffff'); } ctx.globalAlpha = q; corners10(Math.round(x + 5), Math.round(y + 5), w - 10, h - 10, 7, '#ffffff'); if (Math.floor(T * 2) % 2) pc(x + w - 9, y + 9, 2, '#e8414f'); pc(x + w + 10, y + h / 2, 6, '#ffffff'); pc(x + w + 10, y + h / 2, 5, LK10); pc(x + w + 10, y + h / 2, 4, '#ffffff'); }
  else { ctx.translate(mid, y + h / 2); ctx.rotate((1 - q) * 0.2 - (PHOTO1[kind] ? 0 : 0.03)); // 줄마다 그린 그림(PHOTO1)은 기울이면 줄무늬가 생김
    ctx.translate(-mid, -(y + h / 2)); fr(x - 6, y - 6, w + 12, h + 24, LK10); fr(x - 5, y - 5, w + 10, h + 22, '#fffdf6'); photo10(kind, x, y, w, h, T); }
  ctx.restore();
}

const ALB = [];
/** 크레딧 앨범: 장마다 실제 장면을 작은 사진으로 n 장까지 */
export function album10(SW, SH, mid, gy, T, n) {
  fr(0, 0, SW, SH, '#8a5a3a'); for (let y = 0; y < SH; y += 9) fr(0, y, SW, 1, '#7a4c30'); const cols = 2, pw = Math.min(88, (SW - 36) / 2), ph = pw * 0.62, x0 = mid - pw - 6, top = 12; fr(x0 - 8, top - 6, pw * 2 + 28, SH - 24, LK10); fr(x0 - 7, top - 5, pw * 2 + 26, SH - 26, '#fff6e6'); fr(mid - 1, top - 5, 2, SH - 26, '#e8d8c0');
  const row = Math.min(ph + 19, (gy + 8 - top) / 5);
  for (let i = 0; i < 10; i++) { if (i >= n) break; const x = x0 + (i % cols) * (pw + 12), y = top + 2 + Math.floor(i / cols) * row, h = Math.min(ph, row - 17), age = Math.min(1, (n - i) * 2.2); ctx.save(); ctx.translate(x + pw / 2, y + h / 2); ctx.scale(1 + (1 - age) * 0.4, 1 + (1 - age) * 0.4); ctx.rotate((h10(i) - 0.5) * 0.07); ctx.globalAlpha = age; ctx.translate(-pw / 2, -h / 2); ctx.fillStyle = LK10; ctx.fillRect(-3, -3, pw + 6, h + 15); ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, -2, pw + 4, h + 13); ctx.drawImage(shot10(i + 1), 0, 0, pw, h); ctx.fillStyle = '#ffd84a'; ctx.fillRect(pw / 2 - 9, -6, 18, 6); { const s = CHAPTERS[i + 1].title; ctx.font = `bold 6px ${FONT}`; txt(s, pw / 2, h + 8.4, Math.min(6, 6 * pw * 0.97 / Math.max(1, ctx.measureText(s).width)), '#5a3a4a', null); } ctx.restore(); }
}
const SH10 = ['park', 'lot', 'pwin', 'wwed', 'kdream', 'tparis', 'hliving', 'nyut', 'bhill', 'a10euro'];
/** 그 장의 장면을 작은 캔버스에 한 번만 (본 화면에 그려서 옮겨 담음) */
function shot10(c) {
  if (ALB[c]) return ALB[c]; const W = 136, H = 84, k = 3, out = mkCanvas(W * k, H * k), K0 = CUTK, scene = SH10[c - 1], ch = CHAPTERS[c]; const keep = mkCanvas(W * k, H * k); keep.getContext('2d').drawImage(cv, 0, 0);
  ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = 1; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); setCUTK(0.62); const mid = W / 2, gy = 66, A0 = G.time;
  try { if (scene === 'park') drawPark(W, H, mid, gy, 1, true, 3); else ch.cut.draw(W, H, mid, gy, 3, scene); } catch (e) { fr(0, 0, W, H, '#bfe8ff'); }
  shadow(mid - 16, gy + 6, 12); drawHeeAt(mid - 16, gy + 6, 'idle', 'down', A0, { kid: c === 5 }); if (c !== 5) { drawBoriAt(mid + 3, gy + 8, 'sit', 1, 0, {}); drawHusRod(mid + 24, gy + 6, 3); drawSpr(husSpr(), mid + 24, gy + 6); } else for (const [d, n] of [[22, 'uncle'], [40, 'boy']]) drawFolk(n, mid + /** @type {number} */ (d), gy + 5, {});
  ctx.restore(); out.getContext('2d').drawImage(cv, 0, 0, W * k, H * k, 0, 0, W * k, H * k); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(keep, 0, 0); ctx.restore(); setCUTK(K0); return (ALB[c] = out);
}
/** 로비에 걸리는 백 번째 사진 (10장을 깨면): 이젤 위 액자 */
export function frame10(x, y, T) { for (const d of [-1, 1]) pxLine(x, y - 30, x + d * 13, y + 2, '#8a5a3a', 2); fr(x - 15, y - 9, 30, 2, LK10); fr(x - 19, y - 42, 38, 32, LK10); fr(x - 18, y - 41, 36, 30, '#ffc94a'); fr(x - 18, y - 41, 36, 1, '#ffe69a'); fr(x - 16, y - 39, 32, 26, LK10); photo10('p100', x - 15, y - 38, 30, 24, T); if (Math.floor(T * 1.4) % 4 === 0) { fr(x + 12, y - 43, 5, 1, '#ffffff'); fr(x + 14, y - 45, 1, 5, '#ffffff'); } }
