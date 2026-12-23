// ===================== 직업별 스킬 그림 (12/22) — 동작은 play/jobform.js =====================
// drawJobGround 바닥 장판 · drawJobFx 효과 · drawJobProj 탄 · drawJobUlt 직업 필살기(화면 전체). render.js 가 부름.

import { DPR, ctx, cv } from '../sys/dom.js';
import { ICONS } from './sprites.js';
import { drawSpr, monSpr, pEll, spr } from './sprite.js';
import { G } from '../core/state.js';
import { JF_COL, JOB_FORM } from '../core/job.js';
import { FONT, W2S, fr, ispr, pRingE, pc, pxLine, shadow, txt } from './render.js';
import { tt } from '../sys/i18n.js';

/** 자리마다 늘 같은 가짜 난수 0~1 (프레임마다 안 바뀌게) */
const jh = (i, k) => { const v = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return v - Math.floor(v); };
const JZ_LOOK = { bsod: ['rgba(50,100,235,0.24)', '#6fa8ff'], paper: ['rgba(255,236,190,0.2)', '#ffd45c'], cheer: ['rgba(255,78,66,0.16)', '#ff4e42'], petal: ['rgba(255,150,205,0.22)', '#ff9fcf'], net: ['rgba(120,235,240,0.16)', '#7ef0ff'] };

/** 바닥 (몬스터보다 아래) */
export function drawJobGround(f) {
  if (f.k === 'jzone') {
    const fade = Math.max(0, Math.min(1, (f.dur - f.t) / 0.5, f.t / 0.15)), L = JZ_LOOK[f.skin], ry = f.r * 0.6; ctx.globalAlpha = fade;
    pEll(ctx, f.x, f.y, f.r, Math.round(ry), L[0]); pRingE(f.x, f.y, f.r, ry, L[1]);
    if (f.skin === 'bsod') { for (let i = 0; i < 14; i++) { const s = Math.floor(f.t * 9 + i * 0.37), dx = (jh(i, s) * 2 - 1) * f.r * 0.8, dy = (jh(i + 40, s) * 2 - 1) * ry * 0.75; fr(f.x + dx, f.y + dy, 4 + jh(i, s + 9) * 14, 2, i % 3 ? '#6fa8ff' : '#ffffff'); } }
    else if (f.skin === 'cheer') { for (let k = 0; k < 3; k++) { const p = (f.t * 1.1 + k / 3) % 1; ctx.globalAlpha = fade * (1 - p); pRingE(f.x, f.y, f.r * p, ry * p, k % 2 ? '#ffd84a' : '#ff4e42'); pRingE(f.x, f.y, f.r * p - 1, ry * p - 1, '#ffffff'); } }
    else if (f.skin === 'net') { const sq = 1 - 0.08 * Math.sin(f.t * 6); ctx.globalAlpha = fade * 0.75; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pxLine(f.x, f.y, f.x + Math.cos(a) * f.r * sq, f.y + Math.sin(a) * ry * sq, '#d6fbff'); } for (const k of [0.33, 0.66]) pRingE(f.x, f.y, f.r * k * sq, ry * k * sq, '#d6fbff'); }
    ctx.globalAlpha = 1; return;
  }
  if (f.k === 'jschool') {
    const fade = Math.max(0, Math.min(1, (f.dur - f.t) / 0.4, f.t / 0.15)), ry = f.r * 0.6; ctx.globalAlpha = fade * 0.9;
    pEll(ctx, f.x, f.y, f.r, Math.round(ry), 'rgba(50,150,230,0.42)'); pRingE(f.x, f.y, f.r, ry, '#d6f0ff');
    for (let k = 0; k < 2; k++) { const p = (f.t * 0.9 + k / 2) % 1; ctx.globalAlpha = fade * (1 - p) * 0.8; pRingE(f.x, f.y, f.r * p, ry * p, '#ffffff'); }
    ctx.globalAlpha = 1; return;
  }
  if (f.k === 'jcoffee') { // 쏟은 커피: 갈색 웅덩이 + 얼음 + 김
    const fade = Math.max(0, Math.min(1, (f.dur - f.t) / 0.5)), g = Math.min(1, f.t / 0.12 + 0.35), r = f.r * g, ry = r * 0.6; ctx.globalAlpha = fade * 0.88;
    const bl = (k, c) => { ctx.fillStyle = c; const top = -Math.ceil(ry * k), h = 3; for (let y = top; y <= -top; y += h) { const q = 1 - (y / (ry * k)) ** 2; if (q <= 0) continue; const w = Math.sqrt(q) * r * k * (1 + 0.07 * Math.sin(y * 0.7 + f.x) + 0.05 * Math.sin(y * 1.9)); ctx.fillRect(Math.round(f.x - w), Math.round(f.y + y), Math.round(w * 2), h); } }; // 울퉁불퉁한 웅덩이
    bl(1, '#5c3418'); for (let i = 0; i < 9; i++) { const a = i * 0.72 + 0.4, d = r * (1.02 + jh(i) * 0.22), z = 2 + Math.round(jh(i, 2) * 4); fr(f.x + Math.cos(a) * d - z / 2, f.y + Math.sin(a) * d * 0.6 - z / 3, z, Math.max(2, z * 0.7), '#4a2814'); }
    bl(0.93, '#90552d'); bl(0.7, '#a86b3a'); for (const [x, y, w] of [[-0.5, -0.32, 0.34], [-0.62, -0.18, 0.16], [0.2, 0.42, 0.3]]) fr(f.x + x * r, f.y + y * r * 0.6, w * r, 2, '#c08a54'); // 빛 비친 자리
    for (let i = 0; i < 6; i++) { const a = i * 1.15 + 0.6, d = r * (0.42 + jh(i, 4) * 0.36), x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d * 0.55 + Math.sin(f.t * 4 + i) * 0.6; fr(x - 4, y - 4, 8, 7, '#4f8ea8'); fr(x - 3, y - 3, 6, 5, '#bfeaf8'); fr(x - 3, y - 3, 3, 2, '#ffffff'); }
    ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.rotate(1.75); drawSpr(ispr('jf_cup'), 0, 8, { scale: f.ev ? 1.8 : 1.5, alpha: fade }); ctx.restore(); // 넘어진 컵
    ctx.globalAlpha = 1;
  }
}

/** 탄. 그렸으면 true */
export function drawJobProj(p) {
  const x = Math.round(p.x), y = Math.round(p.y);
  if (p.k === 'keycap') { ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillStyle = '#2b1b24'; ctx.fillRect(-4, -4, 8, 8); ctx.fillStyle = p.col === '#e8414f' ? '#a8222e' : '#a9b0bd'; ctx.fillRect(-3, -3, 6, 6); ctx.fillStyle = p.col; ctx.fillRect(-3, -3, 6, 4); ctx.fillStyle = '#2b1b24'; ctx.fillRect(-1, -2, 2, 2); ctx.restore(); return true; }
  if (p.k === 'errlog') { const a = Math.atan2(p.vy, p.vx); for (let i = 3; i >= 1; i--) { ctx.globalAlpha = 0.5 - i * 0.12; fr(p.x - Math.cos(a) * i * 6 - 3, p.y - Math.sin(a) * i * 6 - 2, 7, 4, '#ff4a5a'); } ctx.globalAlpha = 1;
    fr(x - 7, y - 5, 14, 10, '#2b1b24'); fr(x - 6, y - 4, 12, 2, '#ff4a5a'); fr(x - 6, y - 2, 12, 6, '#fff2f2'); fr(x - 1, y - 1, 2, 3, '#e8414f'); fr(x - 1, y + 3, 2, 1, '#e8414f'); return true; }
  if (p.k === 'baseball') { const a = Math.atan2(p.vy, p.vx); for (let i = 5; i >= 1; i--) { ctx.globalAlpha = 0.6 - i * 0.1; pc(p.x - Math.cos(a) * i * 6, p.y - Math.sin(a) * i * 6, Math.max(1, 6 - i), i % 2 ? '#ffd84a' : '#ff8a3c'); } ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot * 2); drawSpr(ispr('ball'), 0, 5); ctx.restore(); return true; }
  return false;
}

/** 공중 효과. 그렸으면 true */
export function drawJobFx(f) {
  const p = f.t / f.dur, P = f.by || G.P;
  switch (f.k) {
    case 'jwait': return true;
    case 'jkeyb': { // 키보드 내리치기
      const d = Math.min(1, p * 6), y = f.y - (1 - d) * 26 + 10; ctx.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1; ctx.save(); ctx.translate(Math.round(f.x), Math.round(y)); ctx.rotate((1 - d) * -0.7 + Math.sin(f.t * 60) * 0.06 * (1 - p)); drawSpr(ispr('jf_keyb'), 0, 8, { scale: 2 }); ctx.restore();
      if (d >= 1) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, r0 = 12 + p * 14, r1 = r0 + 7 * (1 - p); pxLine(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0 * 0.7, f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1 * 0.7, i % 2 ? '#36f5a7' : '#ffffff', 2); } ctx.globalAlpha = 1; return true; }
    case 'jblue': { // 블루스크린: 파란 화면이 퍼지며 줄무늬
      const r = f.r * Math.min(1, p * 2.2), al = 1 - p; ctx.globalAlpha = al * 0.55; pEll(ctx, f.x, f.y - 4, Math.round(r), Math.round(r * 0.66), '#2b5cf0'); ctx.globalAlpha = al; for (let i = 0; i < 9; i++) { const yy = (i / 8 * 2 - 1) * r * 0.6, w = Math.sqrt(Math.max(0, 1 - (yy / (r * 0.66 || 1)) ** 2)) * r; fr(f.x - w, f.y - 4 + yy + Math.sin(f.t * 50 + i) * 1.5, w * 2, 1, i % 2 ? '#9fc4ff' : '#ffffff'); }
      pRingE(f.x, f.y - 4, r, r * 0.66, '#ffffff'); txt(':(', f.x, f.y - 40, 20 + p * 6, '#ffffff', '#1a3cb0'); ctx.globalAlpha = 1; return true; }
    case 'jbsod': { // 멈춘 적 머리 위 작은 파란 창
      const e = f.ent; if (!e || e.dead) return true; const x = Math.round(e.x), y = Math.round(e.y - e.h - 13 - (e.hopY || 0)); ctx.globalAlpha = Math.min(1, (f.dur - f.t) * 5, f.t * 10); fr(x - 8, y - 6, 16, 12, '#2b1b24'); fr(x - 7, y - 5, 14, 10, '#2b5cf0'); fr(x - 4, y - 2, 1, 1, '#ffffff'); fr(x - 4, y + 1, 1, 1, '#ffffff'); fr(x, y - 2, 1, 1, '#ffffff'); fr(x - 1, y - 1, 1, 2, '#ffffff'); fr(x, y + 1, 1, 1, '#ffffff'); if (Math.floor(f.t * 6) % 2) fr(x + 3, y + 2, 3, 1, '#ffffff'); ctx.globalAlpha = 1; return true; }
    case 'jcode': { // 긴급 배포: 하늘에서 꽂히는 코드 기둥
      const h = 110 * Math.min(1, p * 4), al = 1 - p; ctx.globalAlpha = al * 0.5; fr(f.x - 4, f.y - 110, 8, h, '#36f5a7'); ctx.globalAlpha = al; for (let i = 0; i < 9; i++) { const y = f.y - 108 + i * 12; if (y > f.y - 110 + h) break; fr(f.x - 3 + jh(i, f.x) * 3, y, 2 + jh(i, 3) * 3, 5, i % 3 ? '#b8ffe2' : '#ffffff'); } if (p > 0.2) pRingE(f.x, f.y, 14 * p + 4, 8 * p + 2, '#36f5a7'); ctx.globalAlpha = 1; return true; }
    case 'jcup': { // 날아가는 아메리카노
      const x = f.x + (f.tx - f.x) * p, y = f.y + (f.ty - 8 - f.y) * p - Math.sin(p * 3.14) * 30; shadow(x, f.y + 14 + (f.ty - f.y - 14) * p, 9);
      for (let i = 1; i < 6; i++) { const q = Math.max(0, p - i * 0.06), xx = f.x + (f.tx - f.x) * q, yy = f.y + (f.ty - 8 - f.y) * q - Math.sin(q * 3.14) * 30; ctx.globalAlpha = 0.8 - i * 0.13; fr(xx - 1, yy - 2 + (i % 2) * 3, 3, 3, i % 2 ? '#8a5230' : '#e4f8ff'); } ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(p * 9 * (f.tx < f.x ? -1 : 1)); drawSpr(ispr('jf_cup'), 0, 9, { scale: f.ev ? 2 : 1.6 }); ctx.restore(); return true; }
    case 'jcoffee': { // 모락모락 김
      const fade = Math.max(0, Math.min(1, (f.dur - f.t) / 0.5)); for (let i = 0; i < 6; i++) { const q = (f.t * 0.7 + jh(i)) % 1, x = f.x + (jh(i, 2) * 2 - 1) * f.r * 0.6 + Math.sin(f.t * 5 + i) * 2, y = f.y - 4 - q * 24 + (jh(i, 3) * 2 - 1) * f.r * 0.25; ctx.globalAlpha = fade * (1 - q) * 0.6; fr(x, y, 2, 4, '#ffffff'); fr(x + 1, y - 3, 2, 3, '#ffffff'); } ctx.globalAlpha = 1; return true; }
    case 'jmail': { // 휘어서 날아가는 메일 + 꼬리 줄
      const ex = f.ent && !f.ent.dead ? f.ent.x : f.tx, ey = f.ent && !f.ent.dead ? f.ent.y - f.ent.h * 0.45 : f.ty, dx = ex - f.x, dy = ey - f.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, at = q => { const b = Math.sin(q * 3.14) * f.bend; return [f.x + dx * q + nx * b, f.y + dy * q + ny * b - Math.sin(q * 3.14) * 8]; };
      for (let i = 6; i >= 1; i--) { const [x, y] = at(Math.max(0, p - i * 0.07)); ctx.globalAlpha = 0.7 - i * 0.1; fr(x - 1, y - 1, 3, 2, f.ev ? '#ffe28a' : '#8fd8ff'); }
      const [x, y] = at(p); ctx.globalAlpha = f.ent ? 1 : 1 - p; const X = Math.round(x), Y = Math.round(y); fr(X - 6, Y - 4, 12, 9, '#2b1b24'); fr(X - 5, Y - 3, 10, 7, f.ev ? '#fff2c0' : '#ffffff'); for (let i = 0; i < 5; i++) { fr(X - 5 + i, Y - 3 + Math.floor(i * 0.8), 1, 1, '#6aa8d8'); fr(X + 4 - i, Y - 3 + Math.floor(i * 0.8), 1, 1, '#6aa8d8'); } fr(X + 3, Y - 5, 4, 4, '#ff4a5a'); ctx.globalAlpha = 1; return true; }
    case 'jpaper': { // 퇴근: 서류가 흩날림
      ctx.globalAlpha = 1 - p; for (let i = 0; i < 16; i++) { const a = jh(i) * 6.283, r = f.r * (0.2 + p * (0.5 + jh(i, 2) * 0.5)), x = f.x + Math.cos(a) * r, y = f.y - 10 + Math.sin(a) * r * 0.6 - Math.sin(p * 3.14) * 22 * jh(i, 5); jPaper(x, y, f.t * 6 + i, i); } drawSpr(ispr('jf_exit'), f.x, f.y - 14 - p * 14, { scale: 2, alpha: 1 - p }); ctx.globalAlpha = 1; return true; }
    case 'jzone': { const fade = Math.max(0, Math.min(1, (f.dur - f.t) / 0.5, f.t / 0.15)); ctx.globalAlpha = fade;
      if (f.skin === 'paper') for (let i = 0; i < 14; i++) { const a = f.t * (2.2 + jh(i) * 1.2) + i * 0.9, r = f.r * (0.25 + jh(i, 3) * 0.7); jPaper(f.x + Math.cos(a) * r, f.y - 8 + Math.sin(a) * r * 0.55 - jh(i, 7) * 26, a * 1.5, i); }
      else if (f.skin === 'petal') for (let i = 0; i < 20; i++) { const a = -f.t * (1.4 + jh(i)) + i, r = f.r * (0.2 + jh(i, 3) * 0.75), k = (f.t * 0.6 + jh(i, 9)) % 1; fr(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.55 - k * 22, 3, 2, ['#ff9fcf', '#ffd1e6', '#ffffff', '#ffd966'][i % 4]); }
      else if (f.skin === 'bsod' && Math.floor(f.t * 5) % 2) txt(':(', f.x, f.y - 26, 13, '#cfe0ff', '#1a3cb0');
      ctx.globalAlpha = 1; return true; }
    case 'jschool': { // 물고기 떼가 뛰어오름
      const fade = Math.max(0, Math.min(1, (f.dur - f.t) / 0.4)); for (let i = 0; i < (f.ev ? 9 : 7); i++) { const q = (f.t * 1.5 + jh(i)) % 1, dir = i % 2 ? 1 : -1, bx = f.x + Math.cos(i * 2.4) * f.r * 0.62, by = f.y + Math.sin(i * 2.4) * f.r * 0.34, x = bx + (q - 0.5) * 22 * dir, y = by - Math.sin(q * 3.14) * 22;
        if (q < 0.12 || q > 0.88) { ctx.globalAlpha = fade * 0.9; fr(x - 3, by - 2, 2, 3, '#ffffff'); fr(x + 2, by - 3, 2, 4, '#d6f0ff'); fr(x, by - 1, 1, 2, '#ffffff'); continue; }
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate((q - 0.5) * 2.2 * dir); jMinnow(dir, i); ctx.restore(); } ctx.globalAlpha = 1; return true; }
    case 'jbat': { // 풀스윙
      const e = 1 - Math.pow(1 - p, 2.4), a = f.a - 1.9 + 3.8 * e, R = f.r; for (let k = 0; k < 22; k++) { const aa = a - k * 0.075; if (aa < f.a - 1.95) break; ctx.globalAlpha = (1 - k / 22) * (1 - p * 0.5); for (const rr of [1, 0.86, 0.72]) fr(P.x + Math.cos(aa) * R * rr - 1, P.y - 9 + Math.sin(aa) * R * rr * 0.85 - 1, 3, 3, rr === 1 ? '#ffd84a' : rr > 0.8 ? '#ff8a3c' : '#fff2c0'); } ctx.globalAlpha = 1;
      const s = ispr('bat'), k = R / 15; ctx.save(); ctx.translate(Math.round(P.x), Math.round(P.y - 9)); ctx.rotate(a + Math.PI / 4); ctx.drawImage(s.n, 0, 0, s.W, s.H, 1, -s.H * k * 0.94, s.W * k, s.H * k); ctx.restore(); return true; }
    case 'jcone': { // 메가폰 함성: 퍼지는 소리 물결
      const c = f.evo ? '#ffd84a' : '#ff4e42'; for (let k = 0; k < 4; k++) { const r = 12 + (f.r - 12) * Math.min(1, p * 1.25) - k * 11; if (r < 8) continue; ctx.globalAlpha = Math.max(0, (1 - p) * (1 - k * 0.2)); const n = Math.ceil(r * f.half / 1.6); for (let i = -n; i <= n; i++) { const aa = f.a + i / n * f.half; fr(f.x + Math.cos(aa) * r - 1, f.y + Math.sin(aa) * r - 1, 3, 3, k === 0 ? '#ffffff' : k % 2 ? c : '#ffd1c8'); } }
      ctx.globalAlpha = 1 - p * 0.6; const left = Math.cos(f.a) < 0; ctx.save(); ctx.translate(Math.round(f.x + Math.cos(f.a) * 4), Math.round(f.y + Math.sin(f.a) * 4)); ctx.rotate(left ? f.a + Math.PI : f.a); drawSpr(ispr('jf_mega'), 0, 7, { flip: left }); ctx.restore(); ctx.globalAlpha = 1; return true; }
    case 'jfans': { // 파도타기: 고리 따라 손 든 관중
      const n = 14, q = Math.min(1, p * 2); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + f.i * 0.3, up = Math.max(0, Math.sin(p * 6.3 - i * 0.45 + 1.2)) * 9; ctx.globalAlpha = 1 - p; const x = f.x + Math.cos(a) * f.r * q, y = f.y + Math.sin(a) * f.r * 0.6 * q; fr(x - 3, y - 6 - up, 7, 7, '#2b1b24'); fr(x - 2, y - 5 - up, 5, 5, i % 2 ? '#ff4e42' : '#ffd84a'); fr(x - 3, y - 11 - up, 2, 5, '#ffdcc2'); fr(x + 2, y - 11 - up, 2, 5, '#ffdcc2'); } ctx.globalAlpha = 1; return true; }
    case 'jboom': { // 만루홈런 폭죽
      const C = ['#ff4e42', '#ffd84a', '#5cd6ff', '#ff82c4', '#72f08a'], r = 34 * (1 - Math.pow(1 - p, 2)); for (let k = 0; k < 2; k++) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + f.s + k * 0.2, rr = r * (k ? 0.6 : 1); ctx.globalAlpha = 1 - p; fr(f.x + Math.cos(a) * rr - 1, f.y + Math.sin(a) * rr + p * p * 16 - 1, k ? 2 : 3, k ? 2 : 3, C[(f.s + k + (i % 2)) % C.length]); } ctx.globalAlpha = 1; return true; }
    case 'jgem': { // 반지 펀치: 주먹 + 다이아 번쩍
      ctx.globalAlpha = p > 0.55 ? (1 - p) / 0.45 : 1; const k = p < 0.2 ? p * 5 : 1; ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.scale(Math.cos(f.a) < 0 ? -1 : 1, 1); drawSpr(ispr('fist'), 0, 14, { scale: 1.2 + 2.3 * k }); ctx.restore(); drawSpr(ispr('jf_ring'), f.x, f.y - 12 - p * 12, { scale: 2 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2, r0 = 10 + p * 10, r1 = r0 + (i % 2 ? 8 : 16) * (1 - p); pxLine(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0, f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1, i % 2 ? '#9fe8ff' : '#ffffff', 2); } ctx.globalAlpha = 1; return true; }
    case 'jorbit': { // 청첩장 돌리기
      const fade = Math.min(1, (f.dur - f.t) / 0.4, f.t / 0.12); pRingE(P.x, P.y - 6, f.r, f.r * 0.62, f.ev ? 'rgba(255,217,102,0.5)' : 'rgba(255,159,207,0.45)'); for (let i = 0; i < f.n; i++) { const a = f.t * 5.2 + i / f.n * 6.283, r = f.r * Math.min(1, f.t * 5); for (let k = 3; k >= 1; k--) { ctx.globalAlpha = fade * (0.4 - k * 0.1); fr(P.x + Math.cos(a - k * 0.16) * r - 3, P.y - 8 + Math.sin(a - k * 0.16) * r * 0.62 - 2, 6, 4, f.ev ? '#ffd966' : '#ff9fcf'); } ctx.globalAlpha = Math.max(0, fade); drawSpr(ispr('jf_invite'), P.x + Math.cos(a) * r, P.y - 3 + Math.sin(a) * r * 0.62); } ctx.globalAlpha = 1; return true; }
    case 'jbell': { const sw = Math.sin(f.t * 15) * 0.45 * (1 - p); ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : Math.min(1, p * 8); ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y - 32)); ctx.rotate(sw); drawSpr(ispr('jf_bell'), 0, 32, { scale: 3 }); ctx.restore(); for (let k = 0; k < 2; k++) { const q = (f.t * 2.2 + k / 2) % 1; ctx.globalAlpha = (1 - q) * (1 - p) * 0.9; pRingE(f.x, f.y - 14, 20 + q * 34, 14 + q * 24, '#ffe9a8'); } ctx.globalAlpha = 1; return true; }
    case 'jpetals': { // 부케 폭풍 뒤 희수를 감싸는 꽃잎
      const fade = Math.min(1, (f.dur - f.t) / 0.6, f.t / 0.2); for (let i = 0; i < 26; i++) { const a = f.t * (2.6 + jh(i) * 1.6) + i * 1.3, r = f.r * (0.45 + jh(i, 2) * 0.6), y = f.y - 10 + Math.sin(a) * r * 0.55 - jh(i, 4) * 16; ctx.globalAlpha = fade * (0.65 + 0.35 * Math.sin(a)); fr(f.x + Math.cos(a) * r, y, i % 3 ? 3 : 4, i % 3 ? 2 : 3, ['#ff82b8', '#ffd1e6', '#ffffff', '#ff5a9a', '#ffd966'][i % 5]); } ctx.globalAlpha = 1; return true; }
    case 'jfish': { // 참돔 싸대기
      const e = 1 - Math.pow(1 - p, 2), a = f.a + f.side * (-1.5 + 3 * e), R = f.r * 0.62; for (let k = 1; k < 9; k++) { const aa = a - f.side * k * 0.13; ctx.globalAlpha = (1 - k / 9) * (1 - p) * 0.9; fr(f.x + Math.cos(aa) * f.r * 0.95 - 1, f.y + Math.sin(aa) * f.r * 0.8 - 1, 3, 3, k % 2 ? '#d6f0ff' : '#7ec8ff'); } ctx.globalAlpha = 1;
      const s = monSpr('bream'), W = s.W * 2, H = s.H * 2; ctx.save(); ctx.translate(Math.round(f.x + Math.cos(a) * R), Math.round(f.y + Math.sin(a) * R * 0.85)); ctx.rotate(a); if (f.side > 0) ctx.scale(1, -1); ctx.scale(-1, 1); ctx.drawImage(s.n, -W / 2, -H / 2, W, H); ctx.restore(); return true; }
    case 'jbait': { const x = f.x + (f.tx - f.x) * p, y = f.y + (f.ty - f.y) * p - Math.sin(p * 3.14) * 34; shadow(f.x + (f.tx - f.x) * p, f.y + 12 + (f.ty - f.y - 12) * p, 8); ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(p * 7); drawSpr(ispr('jf_bait'), 0, 5); ctx.restore(); return true; }
    case 'jnet': { // 투망: 확 퍼졌다가 조여듦
      const q = p < 0.35 ? 1 - Math.pow(1 - p / 0.35, 2) : 1 - (p - 0.35) / 0.65 * 0.68, r = f.r * q, ry = r * 0.62, lift = p < 0.35 ? (1 - p / 0.35) * 26 : 0; ctx.globalAlpha = p > 0.8 ? (1 - p) / 0.2 : 0.95; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; pxLine(f.x, f.y - 14 - lift, f.x + Math.cos(a) * r, f.y - lift * 0.4 + Math.sin(a) * ry, '#d6fbff'); } for (const k of [0.3, 0.55, 0.78, 1]) pRingE(f.x, f.y - (1 - k) * 14 - lift * (1 - k * 0.6), r * k, ry * k, k === 1 ? '#ffffff' : '#9fe8ff');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; fr(f.x + Math.cos(a) * r - 1, f.y - lift * 0.4 + Math.sin(a) * ry - 1, 3, 3, '#6a707c'); } ctx.globalAlpha = 1; return true; }
  }
  return false;
}
function jPaper(x, y, rot, i) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.fillStyle = '#2b1b24'; ctx.fillRect(-4, -5, 8, 10); ctx.fillStyle = i % 4 === 0 ? '#ffe79e' : '#fffdf4'; ctx.fillRect(-3, -4, 6, 8); ctx.fillStyle = '#c8a878'; ctx.fillRect(-2, -2, 4, 1); ctx.fillRect(-2, 0, 3, 1); if (i % 5 === 1) { ctx.fillStyle = '#ff363c'; ctx.fillRect(0, 1, 2, 2); } ctx.restore(); }
function jMinnow(dir, i) { const c = i % 3 === 0 ? '#ffb03a' : i % 3 === 1 ? '#6fd0ff' : '#ff8a9a'; const m = dir > 0 ? 1 : -1; const b = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(m > 0 ? x : -x - w, y, w, h); }; b(-5, -3, 9, 6, '#2b1b24'); b(-6, -2, 12, 4, '#2b1b24'); b(-10, -4, 4, 3, '#2b1b24'); b(-10, 1, 4, 3, '#2b1b24'); b(-8, -2, 3, 4, '#2b1b24'); b(-4, -2, 7, 4, c); b(-5, -1, 10, 2, c); b(-9, -3, 2, 2, c); b(-9, 1, 2, 2, c); b(-7, -1, 3, 2, c); b(-3, 1, 5, 1, '#ffffff'); b(2, -1, 1, 1, '#2b1b24'); }

// ---------- 직업 필살기 (화면 전체) ----------
const JU_BG = { dev: '4,22,26', career: '16,14,44', cheer: '36,8,14', bride: '48,14,36', fish: '6,26,54' };
const jRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
export function drawJobUlt(U) {
  const t = U.t, cw = cv.width, ch = cv.height, T0 = 0.95, ev = U.evo, j = U.job, F = JOB_FORM[j].menhera, base = Math.min(cw, ch), c1 = jRgb(JF_COL[j][0]), c2 = jRgb(JF_COL[j][1]);
  const O = U.by || G.P, [hx, hy] = W2S(O.x, O.y - 12), q = Math.min(1, t / T0), after = Math.max(0, t - T0);
  // 어두워짐
  const a = t < T0 ? Math.min(0.74, t / 0.4 * 0.74) : Math.max(0, 0.74 * (1 - after / (U.dur - T0))); ctx.fillStyle = `rgba(${JU_BG[j]},${Math.min(0.86, a * (ev ? 1.12 : 1))})`; ctx.fillRect(0, 0, cw, ch);
  JU_BACK[j](U, { t, q, after, cw, ch, base, hx, hy, c1, c2, ev });
  // 모으기: 희수 둘레 기운 + 빨려 드는 줄 (공용 필살기와 같은 느낌, 색만 직업)
  if (t < T0) {
    const rr = base * (0.06 + q * 0.12) * (1 + Math.sin(t * 40) * 0.06), rg = ctx.createRadialGradient(hx, hy, 0, hx, hy, rr); rg.addColorStop(0, `rgba(255,255,255,${0.55 * q})`); rg.addColorStop(0.35, `rgba(${c1},${0.7 * q})`); rg.addColorStop(1, `rgba(${c2},0)`); ctx.fillStyle = rg; ctx.fillRect(hx - rr, hy - rr, rr * 2, rr * 2);
    ctx.lineWidth = 2 * DPR; for (let i = 0; i < 14; i++) { const ang = i * 2.4 + t * 2, r0 = base * 0.55 * (1 - ((t * 1.6 + i * 0.13) % 1)), r1 = r0 + base * 0.08; ctx.strokeStyle = `rgba(${i % 2 ? c1 : c2},${0.8 * q})`; ctx.beginPath(); ctx.moveTo(hx + Math.cos(ang) * r1, hy + Math.sin(ang) * r1); ctx.lineTo(hx + Math.cos(ang) * r0, hy + Math.sin(ang) * r0); ctx.stroke(); }
  }
  // 터질 때마다 희수 자리에서 섬광·충격파
  for (const b of U.blasts) {
    const bt = t - b.t; if (bt < 0 || bt > 0.75) continue; if (b.small) { if (bt < 0.08) { ctx.fillStyle = `rgba(${c1},${0.12 * (1 - bt / 0.08)})`; ctx.fillRect(0, 0, cw, ch); } continue; }
    if (bt < 0.18) { const fl = ctx.createRadialGradient(hx, hy, 0, hx, hy, base * 0.55); fl.addColorStop(0, `rgba(255,255,255,${0.85 * (1 - bt / 0.18)})`); fl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = fl; ctx.fillRect(0, 0, cw, ch); }
    for (let k = 0; k < 2; k++) { const rt = bt - k * 0.1; if (rt < 0 || rt > 0.6) continue; const r = rt / 0.6 * base * 1.15, al = 1 - rt / 0.6; ctx.lineWidth = (9 - k * 4) * DPR * al + DPR; ctx.strokeStyle = `rgba(${k ? c2 : c1},${al})`; ctx.beginPath(); ctx.ellipse(hx, hy, r, r * 0.72, 0, 0, 6.283); ctx.stroke(); }
  }
  JU_FRONT[j](U, { t, q, after, cw, ch, base, hx, hy, c1, c2, ev });
  // 기술 이름
  if (t >= T0 - 0.1 && t < 1.95) { const lt = t - (T0 - 0.1), s = lt < 0.15 ? 2.2 - lt * 8 : 1, nm = ev ? F.ultEv : F.ult, fs = Math.min(base * 0.1, cw * 0.092, cw * 0.9 / [...nm].reduce((w, c) => w + (c > '\u2fff' ? 1 : 0.62), 0)); ctx.save(); ctx.globalAlpha = t > 1.6 ? Math.max(0, (1.95 - t) / 0.35) : 1; ctx.translate(cw / 2, ch * 0.27); ctx.scale(s, s); ctx.rotate(-0.05); txt(nm, 0, 0, fs, JF_COL[j][ev ? 1 : 0], `rgb(${JU_BG[j]})`); txt(F.sub, 0, fs * 0.88, fs * 0.42, JF_COL[j][ev ? 0 : 1], `rgb(${JU_BG[j]})`); ctx.restore(); }
}
/** 희수보다 뒤 느낌으로 먼저 그리는 것 */
const JU_BACK = {
  dev(U, o) { // 코드 비 + 배포 진행 막대
    const { t, q, after, cw, ch, base, hx, hy } = o, n = 16, cell = cw / n, fs = Math.round(base * 0.034), al = Math.min(1, t * 4) * Math.max(0, 1 - Math.max(0, after - 0.9) / 0.9), GL = '01{}<>/;=$#'; ctx.font = `bold ${fs}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let c = 0; c < n; c++) { const sp = ch * (0.9 + jh(c) * 0.8), head = (t * sp + jh(c, 2) * ch * 1.3) % (ch * 1.3); for (let r = 0; r < 9; r++) { const y = head - r * fs * 1.25; if (y < -fs || y > ch + fs) continue; ctx.fillStyle = r === 0 ? `rgba(230,255,245,${al})` : `rgba(${o.ev && c % 3 === 0 ? '90,212,255' : '54,245,167'},${al * (1 - r / 9) * 0.8})`; ctx.fillText(GL[Math.floor(jh(c * 9 + r, Math.floor(t * 9)) * GL.length)], (c + 0.5) * cell, y); } }
    if (t < 1.25) { const w = base * 0.46, h = base * 0.05, x = hx - w / 2, y = hy - base * 0.2, pct = Math.round(q * 100); ctx.globalAlpha = t > 1.05 ? Math.max(0, (1.25 - t) / 0.2) : Math.min(1, t * 6); ctx.fillStyle = 'rgba(4,20,24,0.92)'; ctx.fillRect(x - 6 * DPR, y - h * 1.25, w + 12 * DPR, h * 2.7); ctx.strokeStyle = '#36f5a7'; ctx.lineWidth = 2 * DPR; ctx.strokeRect(x - 6 * DPR, y - h * 1.25, w + 12 * DPR, h * 2.7); ctx.fillStyle = '#12403a'; ctx.fillRect(x, y + h * 0.35, w, h * 0.75); ctx.fillStyle = pct >= 100 ? '#ffffff' : '#36f5a7'; ctx.fillRect(x, y + h * 0.35, w * q, h * 0.75); ctx.font = `bold ${Math.round(h * 0.95)}px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#b8ffe2'; ctx.fillText(pct >= 100 ? 'DEPLOYED!' : `DEPLOY ${pct}%`, x, y - h * 0.35); ctx.globalAlpha = 1; } },
  career(U, o) { // 밤의 승강장: 도시 불빛 + 안내 전광판(17:59 → 18:00) + 선로
    const { t, after, cw, ch, base, hx, hy } = o, al = Math.min(1, t * 3) * Math.max(0, 1 - Math.max(0, after - 1.1) / 0.6); if (al <= 0) return; ctx.globalAlpha = al;
    const n = Math.ceil(cw / (base * 0.13)); for (let i = 0; i < n; i++) { const w = base * 0.115, h = base * (0.16 + jh(i) * 0.26), x = i * base * 0.13, y = hy - base * 0.2; ctx.fillStyle = 'rgba(38,34,84,0.75)'; ctx.fillRect(x, y - h, w, h); for (let k = 0; k < 12; k++) { if (jh(i * 12 + k, 5) < 0.45) continue; ctx.fillStyle = `rgba(255,214,120,${0.75 - 0.5 * o.q * jh(k, i)})`; ctx.fillRect(x + w * (0.14 + (k % 3) * 0.28), y - h + base * 0.02 + Math.floor(k / 3) * base * 0.036, w * 0.16, base * 0.018); } }
    const ry = hy + base * 0.045; ctx.fillStyle = 'rgba(20,18,40,0.9)'; ctx.fillRect(0, ry, cw, base * 0.05); ctx.fillStyle = '#8d93b0'; ctx.fillRect(0, ry + base * 0.006, cw, base * 0.008); ctx.fillRect(0, ry + base * 0.034, cw, base * 0.008); ctx.fillStyle = '#4a3a34'; for (let x = 0; x < cw; x += base * 0.055) ctx.fillRect(x, ry + base * 0.014, base * 0.02, base * 0.02);
    if (t < 1.15) { const w = Math.min(cw * 0.8, base * 0.62), h = base * 0.1, x = cw / 2 - w / 2, y = Math.max(ch * 0.05, hy - base * 0.62), on = t > 0.62; ctx.globalAlpha = al * (t > 0.95 ? Math.max(0, (1.15 - t) / 0.2) : 1); ctx.fillStyle = '#0c0a18'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#6a6f88'; ctx.lineWidth = 2 * DPR; ctx.strokeRect(x, y, w, h); txt(on ? '18:00' : '17:59', x + w * 0.2, y + h * 0.54, h * 0.62, on ? '#ff5a4a' : '#ffc23a'); if (!on || Math.floor(t * 14) % 2) txt(on ? tt('draw/jobfx.3') : tt('draw/jobfx.4'), x + w * 0.66, y + h * 0.54, h * 0.4, '#ffc23a'); }
    ctx.globalAlpha = 1; },
  cheer(U, o) { // 경기장 조명
    const { t, after, cw, ch, hx, hy, base } = o, al = Math.min(1, t * 4) * Math.max(0, 1 - after / 1.7); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const sx = cw * [0.02, 0.32, 0.68, 0.98][i], tx = hx + Math.sin(t * 3 + i * 1.7) * base * 0.18 * (1 - o.q * 0.8), g = ctx.createLinearGradient(sx, 0, tx, hy); g.addColorStop(0, `rgba(255,250,220,${0.34 * al})`); g.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx - base * 0.02, 0); ctx.lineTo(sx + base * 0.02, 0); ctx.lineTo(tx + base * 0.2, hy + base * 0.12); ctx.lineTo(tx - base * 0.2, hy + base * 0.12); ctx.closePath(); ctx.fill(); } ctx.restore(); },
  bride(U, o) { // 성당 빛기둥 + 도는 빛살
    const { t, q, after, cw, ch, base, hx, hy, c2 } = o, al = Math.max(0, 1 - after / 1.8), w = base * (0.1 + q * 0.16), g = ctx.createLinearGradient(hx - w, 0, hx + w, 0); g.addColorStop(0, 'rgba(255,230,160,0)'); g.addColorStop(0.5, `rgba(255,242,200,${0.55 * q * al})`); g.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = g; ctx.fillRect(hx - w, 0, w * 2, hy + base * 0.06); ctx.save(); ctx.translate(hx, hy); ctx.rotate(t * 0.5); for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillStyle = `rgba(${i % 2 ? c2 : '255,255,255'},${0.1 * q * al})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(base, -base * 0.07); ctx.lineTo(base, base * 0.07); ctx.closePath(); ctx.fill(); } ctx.restore(); },
  fish(U, o) { // 차오르는 바닷물 + 팽팽한 낚싯줄
    const { t, q, after, cw, ch, base, hx, hy } = o, al = Math.max(0, 1 - Math.max(0, after - 1) / 0.7), lv = t < 0.95 ? q * 0.16 : 0.16 * al; for (let k = 0; k < 3; k++) { ctx.fillStyle = ['rgba(20,110,210,0.5)', 'rgba(61,196,255,0.4)', 'rgba(214,240,255,0.3)'][k]; ctx.beginPath(); ctx.moveTo(0, ch); for (let x = 0; x <= cw + 20; x += cw / 28) ctx.lineTo(x, ch * (1 - lv + k * 0.03) + Math.sin(x / cw * 18 + t * (5 + k * 2) + k) * base * 0.014); ctx.lineTo(cw, ch); ctx.closePath(); ctx.fill(); }
    if (t < 1.1) { const tx = hx + Math.cos(Math.atan2((U.by || G.P).fy, (U.by || G.P).fx)) * base * 0.3, vib = Math.sin(t * 90) * base * 0.006 * q; ctx.globalAlpha = Math.min(1, t * 5) * (t > 0.95 ? Math.max(0, (1.1 - t) / 0.15) : 1); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * DPR; ctx.beginPath(); ctx.moveTo(hx, hy - base * 0.04); ctx.quadraticCurveTo((hx + tx) / 2 + vib, hy - base * (0.32 - q * 0.12), tx, ch * (1 - lv)); ctx.stroke(); ctx.fillStyle = '#ff5247'; ctx.beginPath(); ctx.arc(tx, ch * (1 - lv), base * 0.016, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; } }
};
/** 앞에 덮는 것 */
const JU_FRONT = {
  dev() { },
  career(U, o) { // 화면을 쓸고 가는 급행열차 (진화하면 막차가 반대쪽에서 한 번 더)
    const { t, cw, base, hy } = o, H = base * 0.3, CAR = base * 0.62, N = 4, run = (t0, dir, col, night) => { const lt = t - t0 + 0.14; if (lt < 0 || lt > 0.86) return; const p = lt / 0.72, L = CAR * N, y = hy + base * 0.05 - H;
      ctx.save(); if (dir < 0) { ctx.translate(cw, 0); ctx.scale(-1, 1); } const fx = -base * 0.1 + (cw + L + base * 0.5) * p; ctx.globalAlpha = lt > 0.72 ? Math.max(0, 1 - (lt - 0.72) / 0.14) : 1;
      for (let i = 0; i < 16; i++) { const yy = y + H * (jh(i, 3) * 1.5 - 0.35), w = base * (0.2 + jh(i) * 0.5), x = ((jh(i, 2) * cw * 1.4 + t * cw * 4) % (cw * 1.6)) - cw * 0.3; ctx.fillStyle = `rgba(255,255,255,${0.12 + jh(i, 6) * 0.25})`; ctx.fillRect(x - w, yy, w, base * 0.005); } // 바람 줄
      const lg = ctx.createLinearGradient(fx, 0, fx + base * 0.7, 0); lg.addColorStop(0, 'rgba(255,244,190,0.7)'); lg.addColorStop(1, 'rgba(255,244,190,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(fx, y + H * 0.66); ctx.lineTo(fx + base * 0.7, y + H * 0.3); ctx.lineTo(fx + base * 0.7, y + H * 1.2); ctx.lineTo(fx, y + H * 0.84); ctx.closePath(); ctx.fill(); // 전조등
      for (let c = 0; c < N; c++) { const x1 = fx - c * CAR, x0 = x1 - CAR * 0.975, w = x1 - x0, nose = c === 0 ? H * 0.42 : 0; if (x1 < -10 || x0 > cw + 10) continue;
        ctx.fillStyle = '#1a1628'; ctx.beginPath(); ctx.moveTo(x0, y - H * 0.03); ctx.lineTo(x1 - nose, y - H * 0.03); ctx.quadraticCurveTo(x1 + H * 0.02, y + H * 0.1, x1 + H * 0.04, y + H * 0.92); ctx.lineTo(x0, y + H * 0.92); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#eef1f8'; ctx.beginPath(); ctx.moveTo(x0 + H * 0.03, y); ctx.lineTo(x1 - nose, y); ctx.quadraticCurveTo(x1 - H * 0.02, y + H * 0.12, x1, y + H * 0.88); ctx.lineTo(x0 + H * 0.03, y + H * 0.88); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col; ctx.fillRect(x0 + H * 0.03, y + H * 0.6, w - H * 0.05, H * 0.13); ctx.fillStyle = '#b9c0d4'; ctx.fillRect(x0 + H * 0.03, y + H * 0.8, w - H * 0.05, H * 0.08);
        const wn = c === 0 ? 3 : 4, ww = w * 0.17; for (let i = 0; i < wn; i++) { const wx = x0 + w * (0.06 + i * 0.235); ctx.fillStyle = '#1a1628'; ctx.fillRect(wx - H * 0.02, y + H * 0.15, ww + H * 0.04, H * 0.36); ctx.fillStyle = night ? '#ffd98a' : '#fff1b8'; ctx.fillRect(wx, y + H * 0.17, ww, H * 0.32); ctx.fillStyle = '#3a3358'; const k = jh(c * 4 + i, 8); for (let m = 0; m < 2; m++) { const px = wx + ww * (0.16 + m * 0.42 + k * 0.1), r = H * 0.06; ctx.beginPath(); ctx.arc(px + r, y + H * 0.31, r, 0, 6.283); ctx.fill(); ctx.fillRect(px - r * 0.2, y + H * 0.37, r * 2.4, H * 0.12); } } // 창가에 앉은 퇴근길 사람들
        if (c === 0) { ctx.fillStyle = '#1a1628'; ctx.beginPath(); ctx.moveTo(x1 - H * 0.36, y + H * 0.14); ctx.lineTo(x1 - H * 0.1, y + H * 0.2); ctx.lineTo(x1 - H * 0.03, y + H * 0.5); ctx.lineTo(x1 - H * 0.36, y + H * 0.5); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8fd8ff'; ctx.beginPath(); ctx.moveTo(x1 - H * 0.32, y + H * 0.18); ctx.lineTo(x1 - H * 0.13, y + H * 0.23); ctx.lineTo(x1 - H * 0.07, y + H * 0.46); ctx.lineTo(x1 - H * 0.32, y + H * 0.46); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(x1 - H * 0.04, y + H * 0.76, H * 0.055, 0, 6.283); ctx.fill(); }
        for (const q of [0.16, 0.3, 0.7, 0.84]) { ctx.fillStyle = '#1a1628'; ctx.beginPath(); ctx.arc(x0 + w * q, y + H * 0.94, H * 0.075, 0, 6.283); ctx.fill(); ctx.fillStyle = '#8d93b0'; ctx.beginPath(); ctx.arc(x0 + w * q, y + H * 0.94, H * 0.035, 0, 6.283); ctx.fill(); }
        for (let i = 0; i < 6; i++) { const s = jh(c * 6 + i, Math.floor(t * 30)); ctx.fillStyle = s > 0.5 ? '#ffe28a' : '#ff9a4a'; ctx.fillRect(x0 + w * jh(i, c + 2) - s * base * 0.05, y + H * (0.98 + s * 0.08), base * 0.014, base * 0.004); } }
      ctx.restore(); };
    run(0.95, 1, '#ffb02e', false); if (o.ev) run(1.8, -1, '#7a6cff', true); },
  cheer(U, o) { // 담장 넘어가는 공 + 폭죽 + 1루·2루·3루·홈인
    const { t, cw, ch, base, hx, hy } = o, lt = t - 0.9; if (lt > 0 && lt < 0.7) { const p = lt / 0.7, bx = hx + (cw * 0.86 - hx) * p, by = hy - (hy + base * 0.1) * (1 - Math.pow(1 - p, 1.6)); for (let i = 8; i >= 1; i--) { const pp = Math.max(0, p - i * 0.02), x = hx + (cw * 0.86 - hx) * pp, y = hy - (hy + base * 0.1) * (1 - Math.pow(1 - pp, 1.6)); ctx.fillStyle = `rgba(255,${120 + i * 14},40,${0.5 - i * 0.05})`; ctx.beginPath(); ctx.arc(x, y, base * 0.03 * (1 - i / 10), 0, 6.283); ctx.fill(); } const s = ispr('ball'), w = base * 0.075 * (1 - p * 0.4); ctx.save(); ctx.translate(bx, by); ctx.rotate(t * 20); ctx.imageSmoothingEnabled = false; ctx.drawImage(s.n, -w / 2, -w / 2, w, w); ctx.restore(); }
    const C = ['255,78,66', '255,216,74', '92,214,255', '255,130,196', '114,240,138']; U.blasts.forEach((b, i) => { const bt = t - b.t; if (bt > 0.9) return; for (let k = 0; k < 3; k++) { const x = cw * (0.12 + jh(i * 3 + k, 1) * 0.76), y = ch * (0.1 + jh(i * 3 + k, 2) * 0.34), r = base * 0.17 * (1 - Math.pow(1 - bt / 0.9, 2)); for (let n = 0; n < 16; n++) { const a = n / 16 * 6.283 + k; ctx.fillStyle = `rgba(${C[(i + k + n % 2) % 5]},${1 - bt / 0.9})`; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r + bt * bt * base * 0.06, base * 0.008, 0, 6.283); ctx.fill(); } } });
    if (U.base) { const bt = t - U.base.t, last = U.base.i === 3, s = bt < 0.1 ? 1.9 - bt * 9 : 1; if (bt < (last ? 0.8 : 0.34)) { ctx.save(); ctx.translate(cw / 2, ch * 0.7); ctx.scale(s, s); ctx.globalAlpha = last && bt > 0.55 ? Math.max(0, (0.8 - bt) / 0.25) : 1; txt(U.base.txt, 0, 0, base * (last ? 0.13 : 0.085), last ? '#ffd84a' : '#ffffff', '#5a0c10'); ctx.restore(); } } },
  bride(U, o) { // 꽃잎이 희수에게서 소용돌이치며 퍼짐
    const { t, q, after, cw, ch, base, hx, hy, ev } = o, C = ev ? ['#ff5a9a', '#ff82b8', '#ffd966', '#ffffff'] : ['#ff82b8', '#ffd1e6', '#ffffff', '#ffd966']; for (let i = 0; i < 70; i++) { const s0 = jh(i), a = i * 2.4 + t * (t < 0.95 ? 5 : 2.2) + s0, r = t < 0.95 ? base * (0.75 - q * 0.6) * (0.4 + s0 * 0.8) : base * (0.1 + after * (0.35 + s0 * 0.5)) , al = t < 0.95 ? q * 0.9 : Math.max(0, 1 - Math.max(0, after - 0.6) / 1.1); if (al <= 0) continue; ctx.save(); ctx.globalAlpha = al; ctx.translate(hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.75); ctx.rotate(a * 1.7 + t * 3); ctx.fillStyle = C[i % 4]; ctx.beginPath(); ctx.ellipse(0, 0, base * 0.016, base * 0.008, 0, 0, 6.283); ctx.fill(); ctx.restore(); } ctx.globalAlpha = 1; },
  fish(U, o) { // 화면을 쓸고 가는 해일 (진화하면 반대쪽에서 한 번 더)
    const { t, cw, ch, base } = o, wave = (t0, dir) => { const lt = t - t0; if (lt < -0.12 || lt > 0.85) return; const p = (lt + 0.12) / 0.97, H = ch * 0.62, W = cw * 0.75; ctx.save(); if (dir < 0) { ctx.translate(cw, 0); ctx.scale(-1, 1); } const fx = -W * 0.35 + (cw + W * 1.25) * p, al = p > 0.75 ? Math.max(0, (1 - p) / 0.25) : 1; ctx.globalAlpha = al;
      for (let k = 0; k < 3; k++) { const h = H * (1 - k * 0.13), x0 = fx - k * W * 0.07; ctx.fillStyle = ['rgba(24,112,214,0.72)', 'rgba(61,176,246,0.62)', 'rgba(150,224,255,0.5)'][k]; ctx.beginPath(); ctx.moveTo(x0 - W, ch); ctx.quadraticCurveTo(x0 - W * 0.45, ch - h * 0.35, x0 - W * 0.2, ch - h * 0.82); ctx.quadraticCurveTo(x0 - W * 0.05, ch - h * 1.08, x0 + W * 0.17, ch - h * 0.86); ctx.quadraticCurveTo(x0 + W * 0.02, ch - h * 0.84, x0 - W * 0.02, ch - h * 0.55); ctx.quadraticCurveTo(x0 - W * 0.02, ch - h * 0.2, x0 + W * 0.12, ch); ctx.closePath(); ctx.fill(); }
      for (let i = 0; i < 26; i++) { const k = i / 26, x = fx - W * 0.2 + k * W * 0.38, y = ch - H * (0.82 + Math.sin(k * 3.14) * 0.2) + Math.sin(t * 30 + i) * base * 0.012; ctx.fillStyle = i % 3 ? '#ffffff' : '#d6f0ff'; ctx.beginPath(); ctx.arc(x, y, base * (0.012 + jh(i) * 0.016), 0, 6.283); ctx.fill(); }
      for (let i = 0; i < 18; i++) { const x = fx + W * (jh(i, 1) * 0.5 - 0.1), y = ch - H * (0.4 + jh(i, 2) * 0.9) - p * base * 0.1; ctx.fillStyle = 'rgba(214,240,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, base * 0.007, 0, 6.283); ctx.fill(); }
      const s = spr('i_jf_bream', ICONS.jf_bream), w = base * 0.16; ctx.imageSmoothingEnabled = false; for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(fx - W * (0.05 + i * 0.22), ch - H * (0.55 + 0.2 * Math.sin(t * 9 + i * 2))); ctx.rotate(-0.5 + Math.sin(t * 8 + i) * 0.4); ctx.scale(-1, 1); ctx.drawImage(s.n, -w / 2, -w * 0.28, w, w * 0.56); ctx.restore(); } ctx.restore(); };
    wave(0.95, 1); if (o.ev) wave(2.45, -1); }
};
