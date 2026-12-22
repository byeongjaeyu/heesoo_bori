// ===================== 로비 희수·보리 움직임 (12/22 사용자 「메인화면 희수랑 보리 간단한 액션 넣어줘 보리가 펄쩍 뛴다거나」) =====================
// 몇 초마다 저절로 한 가지씩(LOBBY_ACTS), 희수나 보리를 누르면 바로 반응. 그리기는 story/story.js renderTitle → drawLobbyPair 하나.
// 좌표는 로비 배율(k) 안의 도트 단위, 희수 (hx, y) · 보리 (bx, y+1). 말풍선만 화면 단위로 따로.

import { $, ctx, cv } from '../sys/dom.js';
import { choice, clamp, lerp, rand } from '../core/util.js';
import { drawSpr } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { hasSave } from '../core/save.js';
import { walkLeft } from '../core/walk.js';
import { G } from '../core/state.js';
import { TITLE_PD } from './lobby.js';
import { bubbleBox, drawBoriAt, drawHeeAt, drawHusRod, fr, husSpr, ispr, shadow } from '../draw/render.js';
import { tt } from '../sys/i18n.js';

/** 지금 하는 동작 k · 지난 시간 t · 다음 동작까지 wait · 화면에서 희수·보리 자리(누르기 판정) */
export const LOBBY = { k: '', t: 0, T: 0, wait: 2.2, last: '', puffs: /** @type {any[]} */ ([]), hit: { hx: 0, bx: 0, y: 0, k: 1 }, said: '', pt: 0 };
const hop = (t, dur, h) => t < 0 || t > dur ? 0 : Math.sin(t / dur * Math.PI) * h;
const ease = p => { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); };
/** 동작 표: dur 길이(초) · w 저절로 나올 비중(0 = 눌렀을 때만) · at(t, o) 가 그 순간의 자세를 o 에 적음
 *  o = { hp 희수 자세, hd 방향, hx, hy(뛴 높이), bp 보리 자세, bf 방향, bx, by(뛴 높이), hearts, say: [누구, 말] , ball, hus } */
export const LOBBY_ACTS = /** @type {Record<string, { dur: number, w: number, at: Function, ok?: Function }>} */ ({
  /** 보리 펄쩍펄쩍 */
  hop: { dur: 1.7, w: 5, at(t, o) { o.by = hop(t, 0.5, 15) + hop(t - 0.55, 0.45, 11) + hop(t - 1.05, 0.4, 7); land(t, [0.5, 1, 1.45], o.bx); o.say = t < 1.2 && ['b', tt('ui/lobbyact.1')]; } },
  /** 꼬리잡기: 제자리에서 빙글빙글 */
  spin: { dur: 1.9, w: 3, at(t, o) { o.bp = 'run'; o.bf = Math.floor(t * 7) % 2 ? 1 : -1; o.bx += Math.cos(t * 22) * 2.5; o.by = Math.abs(Math.sin(t * 11)) * 2; if (t > 1.6) o.bp = 'sit'; } },
  /** 희수 둘레 한 바퀴 우다다 */
  lap: { dur: 2.6, w: 3, at(t, o) { const p = ease(t / 2.4), a = p * Math.PI * 2; if (t < 2.4) { o.bx = o.hx + 19 * Math.cos(a) + (o.bx - o.hx - 19) * (1 - Math.abs(Math.cos(a / 2))); o.bz = -Math.sin(a) * 5; o.bp = 'run'; o.bf = Math.sin(a) > 0 ? -1 : 1; o.by = Math.abs(Math.sin(t * 14)) * 2.5; if (Math.random() < 0.25) puff(o.bx, 0); } } },
  /** 공 던지기: 희수가 던지면 보리가 뛰어가 물고 옴 */
  ball: { dur: 3.6, w: 3, at(t, o) { const far = o.bx + 26; o.hp = t < 0.35 ? 'atk' : 'idle'; o.hd = 'right';
    if (t < 1) { const p = clamp((t - 0.2) / 0.8, 0, 1); if (t > 0.2) o.ball = [lerp(o.hx + 6, far + 4, p), 12 + Math.sin(p * Math.PI) * 26 - p * 6]; }
    const b0 = o.bx; if (t > 0.45 && t < 1.25) { o.bp = 'run'; o.bf = 1; o.bx = lerp(b0, far, ease((t - 0.45) / 0.8)); o.by = hop(t - 0.8, 0.5, 12); } else if (t >= 1.25 && t < 2.5) { o.bp = 'run'; o.bf = -1; o.bx = lerp(far, b0, ease((t - 1.4) / 1)); o.by = Math.abs(Math.sin(t * 13)) * 2; o.ball = [o.bx - 7, 6 + o.by]; } else if (t >= 2.5) { o.hearts = true; o.by = hop(t - 2.6, 0.35, 5); o.say = ['h', tt('ui/lobbyact.2')]; } } },
  /** 쓰다듬기 */
  pet: { dur: 2.6, w: 4, at(t, o) { const p = ease(Math.min(t, 2.6 - t) / 0.35); o.hx += 4 * p; o.hp = 'idle'; o.hd = 'right'; o.bx += Math.sin(t * 16) * 0.7 * p; o.hearts = t > 0.4; o.say = t > 0.3 && t < 2 && ['h', tt('ui/lobbyact.3')]; } },
  /** 둘이 같이 폴짝 */
  both: { dur: 1.5, w: 2, at(t, o) { o.hp = 'idle'; o.hd = 'down'; o.hy = hop(t, 0.45, 9) + hop(t - 0.6, 0.45, 9); o.by = hop(t - 0.08, 0.45, 13) + hop(t - 0.68, 0.45, 13); land(t, [0.5, 1.12], o.bx); o.say = t < 1.2 && ['h', tt('ui/lobbyact.4')]; } },
  /** 「산책 갈까?」 → 보리 난리 (오늘 산책이 남았을 때만) */
  walk: { dur: 3, w: 4, ok: () => walkLeft(TITLE_PD) > 0, at(t, o) { o.hp = 'idle'; o.hd = 'right'; if (t < 1.1) o.say = ['h', tt('ui/lobbyact.5')]; else { o.by = [0, 0.4, 0.8, 1.2].reduce((a, d) => a + hop(t - 1.15 - d, 0.36, 14), 0); o.bp = t < 2.8 ? 'run' : 'sit'; o.bf = Math.floor(t * 5) % 2 ? 1 : -1; land(t, [1.5, 1.9, 2.3, 2.7], o.bx); o.say = t < 2.5 && ['b', tt('ui/lobbyact.6')]; } } },
  /** 오빠가 낚싯대 들고 슬쩍 지나감 → 「빼.」 */
  hus: { dur: 5, w: 1, at(t, o) { o.hus = lerp(-62, 66, t / 5); if (t > 1.1 && t < 4.2) { o.hp = 'idle'; o.hd = t < 2.3 ? 'left' : 'right'; } o.say = t < 1.6 ? null : t < 3 ? ['h', tt('ui/lobbyact.7')] : t < 4.2 ? ['o', tt('ui/lobbyact.8')] : null; } },
  /** 눌렀을 때만: 희수가 폰에서 고개를 듦 */
  hi: { dur: 1.6, w: 0, at(t, o) { o.hp = 'idle'; o.hd = 'down'; o.hy = hop(t, 0.35, 5); o.say = t < 1.4 && ['h', LOBBY.said]; } }
});
function puff(x, y) { LOBBY.puffs.push({ x: x + rand(-3, 3), y, t: 0 }); }
/** 착지 순간마다 흙먼지 */
function land(t, ats, x) { for (const a of ats) if (LOBBY.pt < a && t >= a) for (let i = 0; i < 4; i++) puff(x + (i - 1.5) * 4, 0); }
export function lobbyAct(k) { const L = LOBBY; L.k = k; L.t = 0; L.pt = 0; L.last = k; }
function lobbyPick() {
  const ks = Object.keys(LOBBY_ACTS).filter(k => LOBBY_ACTS[k].w && k !== LOBBY.last && (!LOBBY_ACTS[k].ok || (TITLE_PD && LOBBY_ACTS[k].ok()))); let r = Math.random() * ks.reduce((a, k) => a + LOBBY_ACTS[k].w, 0);
  for (const k of ks) if ((r -= LOBBY_ACTS[k].w) <= 0) return k; return 'hop';
}
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
/** 희수·보리 한 장면 (story/story.js renderTitle). CS·k = 화면 배율, (mx, y) = 가운데 아래 자리 */
export function drawLobbyPair(mx, y, CS, k, ox, oy) {
  const L = LOBBY, T = G.time, dt = clamp(T - L.T, 0, 0.05); L.T = T; const on = !$('#title').hidden;
  if (L.k) { L.pt = L.t; L.t += dt; if (L.t >= LOBBY_ACTS[L.k].dur) { L.k = ''; L.wait = rand(2.4, 5); } } else if (on && !calm()) { L.wait -= dt; if (L.wait <= 0) lobbyAct(lobbyPick()); }
  const o = /** @type {any} */ ({ hp: 'phone', hd: 'down', hx: mx - 8, hy: 0, bp: 'sit', bf: 1, bx: mx + 11, by: 0, bz: 0, hearts: !L.k, say: null, ball: null, hus: null });
  if (L.k) LOBBY_ACTS[L.k].at(L.t, o);
  L.hit = { hx: (ox + o.hx * CS * k), bx: (ox + o.bx * CS * k), y: oy + y * CS * k, k: CS * k };
  if (o.hus != null) { const x = mx + o.hus, by = y - 5; shadow(x, by, 11); drawHusRod(x, by, T); drawSpr(husSpr(), x, by + (Math.floor(T * 6) % 2 ? -1 : 0), { flip: false }); }
  const bori = () => { shadow(o.bx, y + 1 + o.bz, Math.max(6, 10 - o.by * 0.25)); drawBoriAt(o.bx, y + 1 + o.bz, o.bp, o.bf, T, { pant: true, jump: o.by }); };
  if (o.bz < 0) bori();
  shadow(o.hx, y, Math.max(7, 12 - o.hy * 0.3)); drawHeeAt(o.hx, y - o.hy, o.hp, o.hd, T, {});
  if (o.bz >= 0) bori();
  if (o.ball) { const [x, h] = o.ball, Y = y - h; fr(x - 2, Y - 1, 5, 3, '#2b1b24'); fr(x - 1, Y - 2, 3, 5, '#2b1b24'); fr(x - 1, Y - 1, 3, 3, '#ff4d6d'); fr(x - 1, Y - 1, 1, 1, '#ffd0dc'); }
  for (const p of L.puffs) { p.t += dt; const a = p.t / 0.45; if (a < 1) { ctx.globalAlpha = (1 - a) * 0.8; const z = a < 0.5 ? 2 : 3; fr(p.x, y - p.y - a * 5, z, z, '#fff6e0'); } } ctx.globalAlpha = 1; L.puffs = L.puffs.filter(p => p.t < 0.45);
  if (o.hearts) { const hx = L.k === 'pet' || L.k === 'ball' ? o.bx : o.hx + 4; for (let i = 0; i < 3; i++) { const p = ((T * 0.5 + i / 3) % 1); ctx.globalAlpha = 1 - p; drawSpr(ispr('heart'), hx + Math.sin(p * 6 + i) * 6, y - (hx === o.bx ? 14 : 26) - p * 20); } ctx.globalAlpha = 1; }
  if (o.say && o.say[1]) { const w = o.say[0], x = w === 'b' ? o.bx : w === 'o' ? mx + o.hus : o.hx, h = w === 'b' ? 18 + o.by : 25 + (w === 'h' ? o.hy : 5), px = CS * k * 5.2;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = `bold ${Math.round(px)}px HB`; const half = ctx.measureText(o.say[1]).width / 2 + px; bubbleBox(o.say[1], clamp(ox + x * CS * k, half, cv.width - half), oy + (y - h) * CS * k, px); }
}
/** 로비에서 희수·보리 누르기: 보리 = 펄쩍·빙글·우다다·쓰다듬기, 희수 = 한마디 */
export function lobbyTap(e) {
  if (G.state !== 'title' || (e.target && e.target.closest && e.target.closest('button, a, input, .tsheet, .tprof'))) return false;
  const r = cv.getBoundingClientRect(), q = cv.width / r.width, x = (e.clientX - r.left) * q, y = (e.clientY - r.top) * q, H = LOBBY.hit, up = (H.y - y) / H.k; if (up < -4 || up > 30) return false;
  const db = Math.abs(x - H.bx) / H.k, dh = Math.abs(x - H.hx) / H.k;
  if (db < 11 && db <= dh) { sfx('bark'); lobbyAct(choice(['hop', 'hop', 'spin', 'lap', 'pet'].filter(k => k !== LOBBY.last))); return true; }
  if (dh < 10) { sfx('select'); LOBBY.said = choice(hasSave() ? [tt('ui/lobbyact.9'), tt('ui/lobbyact.10'), tt('ui/lobbyact.11'), tt('ui/lobbyact.12')] : [tt('ui/lobbyact.13'), tt('ui/lobbyact.14')]); lobbyAct(choice(['hi', 'hi', 'ball', 'both'].filter(k => k !== LOBBY.last || k === 'hi'))); return true; }
  return false;
}
