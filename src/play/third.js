// ===================== 3차 스킬 (11장부터, 12/31): 직업 기술 하나가 끝난 자리에 큰 한 방이 더 떨어짐 =====================
// 여는 법: 그 장을 1번 깨기 (core/job.js JOB3 — 11장 = 스매싱 자리, 12장부터 하나씩). 직업 여섯이 물건도 모양도 다름. 피해 = 원래 기술의 K3 배를 나눠서.
// 대결(PvP)에는 안 나감 — 상대 스냅샷에 없는 기술이라 (core/duel.js 어림과 어긋남). 스킬 강화(T)는 원래 기술과 똑같이 붙음 (trCast 안에서 생긴 효과라).
import { ctx } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { SKP, jobOf, sk3Open } from '../core/job.js';
import { pEll } from '../draw/sprite.js';
import { burst, dealDamage, nearestEnemy, word } from './player.js';
import { aimNearest } from './skills.js';
import { tt } from '../sys/i18n.js';

/** 3차 한 방의 크기 (원래 기술 한 번 = 1) */
export const K3 = 0.95;
const TL = '#2b1b24';
const near3 = (x, y, r) => G.enemies.filter(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - x, e.y - y) < r + e.r);
const box3 = (x, y, w, h, c) => { ctx.fillStyle = TL; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const bar3 = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const ball3 = (x, y, a, b, c) => { pEll(ctx, x, y, a + 1, b + 1, TL); pEll(ctx, x, y, a, b, c); };
const at3 = (x, y, r, k, f) => { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(r || 0); ctx.scale(k || 1, k || 1); f(); ctx.restore(); };
const hit3 = (x, y, r, dmg, o) => { for (const e of near3(x, y, r)) dealDamage(e, dmg, Object.assign({ kb: 90, ang: Math.atan2(e.y - y, e.x - x) }, o || {})); };
const boom3 = (x, y, r, col, shake) => { G.shake = Math.max(G.shake || 0, shake || 5); sfx('slam'); G.fx.push({ k: 'ring', x, y, r, col, t: 0, dur: 0.4 }); burst(x, y - 4, col, 14, 120); burst(x, y - 4, '#ffffff', 6, 80); };
/** 위에서 떨어지는 물건: wait 뒤 dur 초 동안 내려와 쾅 */
function drop3(x, y, wait, dur, draw, land) { G.fx.push({ k: 'th3', x, y, t: -wait, dur, gd(f) { if (f.t < 0) return; const p = f.t / f.dur; ctx.globalAlpha = 0.18 + p * 0.3; pEll(ctx, Math.round(x), Math.round(y), Math.round(8 + p * 16), Math.round(4 + p * 8), TL); ctx.globalAlpha = 1; }, onEnd: land }); G.fx.push({ k: 'th3b', x, y, t: -wait, dur, fd(f) { if (f.t < 0) return; const p = f.t / f.dur; draw(x, y - (1 - p * p) * 150, p); } }); }

const keyb = (x, y, p, i) => at3(x, y - 8, (i % 2 ? 1 : -1) * (0.5 - p * 0.4), 1, () => { box3(-17, -6, 34, 13, i % 2 ? '#3a4252' : '#eef2f8'); for (let r = 0; r < 3; r++) for (let q = 0; q < 8; q++) bar3(-15 + q * 4, -4 + r * 4, 3, 3, (q + r + i) % 5 === 0 ? '#36f5a7' : i % 2 ? '#7a869c' : '#b4c0d0'); });
const pantry = (x, y) => at3(x, y - 20, 0, 1, () => { box3(-20, -24, 40, 46, '#c8ced8'); bar3(-20, -24, 40, 4, '#eef2f8'); box3(-15, -17, 30, 12, '#30323d'); bar3(-12, -14, 9, 6, '#ffcf8a'); bar3(2, -14, 5, 2, '#ff5a6e'); bar3(9, -14, 3, 2, '#7cf07c'); box3(-12, 0, 24, 16, '#8a94a8'); bar3(-4, 0, 8, 4, '#30323d'); box3(-5, 7, 10, 8, '#ffffff'); bar3(-4, 8, 8, 2, '#8a5230'); });
const dinger = (x, y, p) => at3(x, y - 14, p * 7, 1, () => { ball3(0, 0, 17, 17, '#ffffff'); bar3(-12, 5, 24, 3, '#e4e0ec'); for (const d of [-1, 1]) for (let i = -5; i < 6; i++) { const a = i / 6; bar3(Math.round(d * (13 - Math.cos(a * 1.5) * 6)), Math.round(a * 14), 3, 1, '#e8414f'); } });
const gem3 = (x, y) => at3(x, y - 14, 0, 1, () => { for (let i = 0; i < 26; i++) { const w = i < 8 ? 11 + i * 1.4 : Math.max(1, 22 - (i - 8) * 1.25); bar3(-w - 1, -18 + i, w * 2 + 2, 1, TL); bar3(-w, -18 + i, w * 2, 1, i < 8 ? '#e8fbff' : '#9fe8ff'); bar3(-w, -18 + i, Math.max(1, w * 0.6), 1, '#ffffff'); bar3(w * 0.35, -18 + i, w * 0.6, 1, '#6fcff0'); } bar3(-22, -10, 44, 1, '#ffffff'); });
const tuna = (x, y, a, k) => at3(x, y, a, k, () => { for (let i = -30; i < 32; i++) { const h = 13 * Math.sqrt(Math.max(0, 1 - (i / 32) ** 2)); bar3(i, -h - 1, 1, h * 2 + 2, TL); bar3(i, -h, 1, h, '#2f5a9a'); bar3(i, 0, 1, h, '#dce8f4'); bar3(i, -h, 1, 2, '#5a8ad0'); } for (let i = 0; i < 12; i++) { bar3(-31 - i, -i * 1.1 - 2, 2, i * 2.2 + 4, TL); bar3(-30 - i, -i * 1.1 - 1, 1, i * 2.2 + 2, '#2f5a9a'); } bar3(-4, -19, 9, 7, TL); bar3(-3, -18, 7, 6, '#ffd84a'); ball3(21, -3, 3, 3, '#ffffff'); bar3(21, -4, 2, 3, TL); bar3(26, 3, 5, 1, TL); });

const THIRD = {
  /** 전 직원 키보드: 키보드 다섯 개가 줄줄이 */
  dev(x, y, S, a) { for (let i = 0; i < 5; i++) { const q = i - 2, X = x + Math.cos(a) * q * 15 + (i % 2 ? 9 : -9), Y = y + Math.sin(a) * q * 13; drop3(X, Y, 0.08 + i * 0.09, 0.26, (dx, dy, p) => keyb(dx, dy, p, i), () => { boom3(X, Y, 30, i % 2 ? '#36f5a7' : '#7ec8ff', 4); sfx('keys'); hit3(X, Y, 30, S / 3, { stun: 0.2 }); }); } },
  /** 탕비실 통째로: 커피 머신이 떨어져 뜨거운 바닥 */
  career(x, y, S) { drop3(x, y, 0.16, 0.36, pantry, () => { boom3(x, y, 58, '#8a5230', 7); sfx('splash'); hit3(x, y, 58, S * 0.8, { slow: 1.5 }); G.fx.push({ k: 'th3c', x, y, t: 0, dur: 1.6, tick: 0.35, gd(f) { const s = Math.min(1, f.t * 5, (f.dur - f.t) * 2); ctx.globalAlpha = s * 0.75; pEll(ctx, Math.round(x), Math.round(y), 52, 30, '#8a5230'); pEll(ctx, Math.round(x - 6), Math.round(y - 3), 38, 20, '#a86a3c'); ctx.globalAlpha = 1; }, onTick(f, dt) { f.tick -= dt; if (f.tick <= 0) { f.tick = 0.4; hit3(x, y, 50, S * 0.05, { kb: 0 }); } } }); }); },
  /** 장외 홈런: 날려 보낸 공이 하늘에서 돌아옴 */
  cheer(x, y, S) { drop3(x, y, 0.2, 0.34, dinger, () => { boom3(x, y, 62, '#ffd84a', 8); sfx('bat'); hit3(x, y, 62, S, { stun: 0.4, kb: 160 }); word(x, y - 44, tt('play/third.1'), '#ffd84a', 2); }); },
  /** 왕다이아 펀치: 커다란 다이아가 꽂히고 반짝이가 한 번 더 */
  bride(x, y, S) { drop3(x, y, 0.14, 0.32, gem3, () => { boom3(x, y, 46, '#9fe8ff', 7); sfx('ding'); hit3(x, y, 46, S * 0.65, { stun: 0.35 }); const P = G.P; P.hp = Math.min(G.st.hp, P.hp + G.st.hp * 0.02); G.fx.push({ k: 'th3w', x, y, t: 0, dur: 0.3, onEnd() { G.fx.push({ k: 'ring', x, y, r: 66, col: '#ffd1e6', t: 0, dur: 0.45 }); burst(x, y - 10, '#ffffff', 18, 140); sfx('lvl'); hit3(x, y, 66, S * 0.35); } }); }); },
  /** 참치 싸대기: 왕참치가 크게 한 바퀴 */
  fish(x, y, S, a) { const P = G.P; let done = 0; G.fx.push({ k: 'th3f', x: P.x, y: P.y, t: -0.12, dur: 0.42, fd(f) { if (f.t < 0) return; const p = f.t / f.dur, q = a - 1.9 + p * 3.8; ctx.globalAlpha = 0.3; tuna(P.x + Math.cos(q - 0.35) * 46, P.y - 10 + Math.sin(q - 0.35) * 34, q - 0.35, 0.95); ctx.globalAlpha = 1; tuna(P.x + Math.cos(q) * 46, P.y - 10 + Math.sin(q) * 34, q, 1); }, onTick(f) { if (!done && f.t > 0.2) { done = 1; const X = P.x + Math.cos(a) * 34, Y = P.y + Math.sin(a) * 28; boom3(X, Y, 64, '#7ec8ff', 7); sfx('splash'); hit3(X, Y, 64, S, { stun: 0.3, kb: 170 }); word(X, Y - 40, tt('play/third.2'), '#ffe169', 2); } } }); },
  /** 심쿵 메아리: 맞은 자리에서 심장 소리가 세 번 더 */
  mind(x, y, S) { for (let i = 0; i < 3; i++) G.fx.push({ k: 'th3m', x, y, t: -0.18 - i * 0.2, dur: 0.02, onEnd() { const r = 36 + i * 15; G.shake = Math.max(G.shake || 0, 4); sfx('drum'); G.fx.push({ k: 'ring', x, y, r, col: i % 2 ? '#ff9fc4' : '#c04a8a', t: 0, dur: 0.5 }); G.fx.push({ k: 'th3e', x, y, t: 0, dur: 0.45, gd(f) { const p = f.t / f.dur, R = r * (0.3 + p * 0.7); ctx.globalAlpha = (1 - p) * 0.9; for (let q = 0; q < 40; q++) { const g = q / 40 * 6.283, b = q % 8 === 3 ? 7 : q % 8 === 5 ? -5 : 0; bar3(Math.round(x + Math.cos(g) * (R + b)), Math.round(y + Math.sin(g) * (R + b) * 0.62), 3, 2, '#ff7ab8'); } ctx.globalAlpha = 1; } }); hit3(x, y, r, S / 3, { stun: 0.25, kb: 20 }); } }); }
};
/** 원래 기술이 나간 바로 뒤에 (skills.js trySkill) */
export function thirdCast(id, lv, ev, T) {
  if (id !== 'smash' || G.pvp || !sk3Open(G.pd, id)) return; const P = G.P, t = nearestEnemy(P.x, P.y - 6, 150), a = aimNearest(150), S = SKP.smash(lv, ev) * G.st.atk * T.d * K3;
  THIRD[jobOf(G.pd)](t ? t.x : P.x + Math.cos(a) * 46, t ? t.y : P.y + Math.sin(a) * 40, S, a);
}
