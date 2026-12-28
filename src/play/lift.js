// ===================== 보스 타워 100층 스킵권 (12/28, 젤리 상점) =====================
// 사용자 「보스타워 스펙 너무 심하게 차이나면 좀 스킵할 수 있는 젤리템 하나 내놓자 — 100층 스킵권 이런 거 (스킵할 스펙 될 때만)」
// 한 장 = 딱 100층. 100층 위까지 모든 보스를 거뜬히 잡을 세기일 때만 쓰고(liftOk) 살 수도 있음 — 못 쓰는 걸 사 두지 않게 상점에서도 막음(features/jelly.js jellyBuy).
// 건너뛴 층의 첫 돌파 보상(강화석·자동사냥·초월)은 그대로 다 받음. 사는 곳: 타워 로비 카드 `.twlift` · 젤리 상점. 개수는 세이브 pd.boost.l (산 만큼만 — 서버 hb_save_push 'boost').
import { $ } from '../sys/dom.js';
import { MONS } from '../core/data.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { calcStats, tryGear } from '../core/items.js';
import { towerAura, towerBest } from '../core/progress.js';
import { boostN, liftUse } from '../core/boost.js';
import { walkEst } from '../core/walk.js';
import { sfx } from '../sys/audio.js';
import { ICONS } from '../draw/sprites.js';
import { bossSpr, iconURL, sprBlit } from '../draw/sprite.js';
import { boriSpr, heeSet } from '../draw/render.js';
import { toast } from '../ui/dialog.js';
import { confirmBox } from '../ui/menu.js';
import { applyRewards } from '../features/goal.js';
import { jellyGo, jellyItem, jellyN, jellyOn } from '../features/jelly.js';
import { payOn, payOpen } from '../features/pay.js';
import { rewardCards } from '../net/rank.js';
import { towerBoss, towerHp, towerResult, towerReward } from './tower.js';
import { tt } from '../sys/i18n.js';

/** n 한 장에 올라가는 층 · sec 보스 체력 ÷ 내 초당 피해 어림(walkEst) 이 이 초 안 (처음에 필살기·스킬이 다 차 있어서 실제로는 2~7초 — 실제 세이브 4개로 잼) */
export const LIFT = { n: 100, sec: 10, id: 'tw1', dur: 2.8 };
ICONS.lift = ['.KKKKKKKKKKKK.', 'KVVVVVVVVVVVVK', 'KVVVVVWWVVVVVK', '.KVVVWWWWVVVK.', '.KVVWWWWWWVVK.', 'KVVVVVWWVVVVVK', 'KVVVVVWWVVVVVK', 'KDDDDDDDDDDDDK', '.KKKKKKKKKKKK.'];
/** 지금 스킵권을 쓸 수 있는 세기인지 (100층 위까지 층마다 봄 — 10층마다 대장은 체력이 더 많아서) */
export function liftOk(/** @type {SaveData} */ pd) {
  if (!pd || !((pd.cleared || 0) >= 1)) return false; const keep = G.pd; let d = 0; G.pd = pd; try { d = walkEst(tryGear(pd), pd); } finally { G.pd = keep; }
  for (let f = towerBest(pd) + LIFT.n; f > towerBest(pd); f--) if (towerHp(f) > d * LIFT.sec) return false; return true;
}
/** 타워 로비 카드: 쓸 수 있을 때만 보임. 스킵권을 가졌는데 아직 못 쓰면 한 줄 안내만 */
export function liftHtml(/** @type {SaveData} */ pd) {
  const n = boostN(pd, 'l'), p = jellyItem(LIFT.id); if (!p || (!n && !jellyOn())) return ''; const a = towerBest(pd);
  if (!liftOk(pd)) return n ? tt('play/lift.1', { n, v1: a + LIFT.n }) : '';
  return tt('play/lift.2', { v1: iconURL('i_lift', ICONS.lift), v2: LIFT.n, a, v3: a + LIFT.n, v4: n ? tt('play/lift.3', { n }) : `<img src="${iconURL('i_jelly', ICONS.jelly)}" alt=""><b>${Number(p[1]).toLocaleString()}</b>` });
}
/** 카드의 버튼: 확인 → (없으면 젤리로 사고) → 올라가기 */
export function liftAsk() {
  const pd = G.pd, p = /** @type {any} */ (jellyItem(LIFT.id)); if (!pd || !liftOk(pd)) return; const n = boostN(pd, 'l'), price = Number(p[1]), a = towerBest(pd);
  if (!n && jellyN() < price) { sfx('warn'); toast(tt('features/jelly.68', { v1: (price - jellyN()).toLocaleString() }), 'warn'); if (payOn()) payOpen('charge'); return; }
  confirmBox(tt('play/lift.4', { a, v1: a + LIFT.n, v2: n ? tt('play/lift.5', { n }) : tt('play/lift.6', { v1: price.toLocaleString(), v2: (jellyN() - price).toLocaleString() }) }), async () => {
    if (!boostN(G.pd, 'l') && !(await jellyGo(LIFT.id))) return; if (G.state === 'towerLobby') liftRide();
  });
}
/** 보상을 먼저 받아 저장하고(껐다 켜도 안 잃음) → 올라가는 장면 → 결과 창 */
export function liftRide() {
  const pd = G.pd, a = towerBest(pd); if (!liftOk(pd) || !liftUse(pd)) return null;
  const sum = {}, ex = {}; for (let f = a + 1; f <= a + LIFT.n; f++) { const r = applyRewards(pd, towerReward(f)); for (const c of r.cards) sum[c.kind] = (sum[c.kind] || 0) + c.amount; for (const x of r.extra) ex[x] = (ex[x] || 0) + 1; }
  pd.tower = Object.assign({}, pd.tower || {}, { best: a + LIFT.n }); calcStats(); saveGame();
  const lines = Object.keys(ex).map(x => ex[x] > 1 ? `${x} ×${ex[x]}` : x), body = tt('play/tower.24', { v1: Math.round(towerAura(pd) * 100) }) + rewardCards(Object.entries(sum).map(([kind, amount]) => ({ kind, amount })), true) + (lines.length ? `<p class="smsub">${lines.join('<br>')}</p>` : '');
  const end = () => { sfx('lvl'); towerResult(tt('play/lift.7', { v1: a + LIFT.n }), tt('play/lift.8', { v1: LIFT.n, body }), a + LIFT.n + 1); };
  $('#tower').hidden = true; G.state = 'towerEnd'; liftShow(a, end); return { a, sum, ex };
}

// ---------- 올라가는 장면 (유리 엘리베이터에 탄 희수와 보리, 층마다 기다리던 보스가 지나감) ----------
const LIFTV = { id: 0, end: /** @type {null | (() => void)} */ (null) };
function liftShow(a, end) {
  let el = $('#lift');
  if (!el) { el = document.createElement('div'); el.id = 'lift'; el.className = 'ovl'; el.innerHTML = `<div class="dbox lfbox"><b class="lfn"></b><canvas width="600" height="400"></canvas><small>${tt('play/lift.9')}</small></div>`; document.body.appendChild(el); el.addEventListener('click', liftSkip); }
  LIFTV.end = end; const id = ++LIFTV.id, t0 = performance.now(), num = /** @type {HTMLElement} */ (el.querySelector('.lfn')), g = /** @type {CanvasRenderingContext2D} */ (/** @type {HTMLCanvasElement} */ (el.querySelector('canvas')).getContext('2d')); el.hidden = false; let was = a;
  let calm = false; try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { } if (calm) { liftSkip(); return; }
  const step = () => {
    if (id !== LIFTV.id || !LIFTV.end) return; const t = (performance.now() - t0) / 1000, k = Math.min(1, t / LIFT.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, at = a + e * LIFT.n, f = Math.round(at);
    num.textContent = tt('play/lift.10', { f }); if (Math.floor(f / 5) !== Math.floor(was / 5) && k < 1) sfx('tick'); was = f; liftDraw(g, at, t, k); if (t > LIFT.dur + 0.55) { liftSkip(); return; } requestAnimationFrame(step);
  }; step();
}
/** 누르거나 다 올라가면 결과로 */
export function liftSkip() { const e = LIFTV.end; if (!e) return; LIFTV.end = null; LIFTV.id++; const el = $('#lift'); if (el) el.hidden = true; e(); }
function liftDraw(g, at, T, k) {
  const W = 150, H = 100, FH = 84, R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; g.setTransform(4, 0, 0, 4, 0, 0); g.imageSmoothingEnabled = false; R(0, 0, W, H, '#2a2250');
  for (let f = Math.max(1, Math.floor(at) - 1); f <= Math.ceil(at) + 1; f++) {
    const y = 88 + (at - f) * FH; R(58, y - FH + 6, W - 58, FH - 6, f % 2 ? '#4a3a7e' : '#43367a'); for (let i = 0; i < 3; i++) R(66 + i * 30, y - FH + 14, 16, 22, '#372b68'); R(58, y, W - 58, 6, '#8a78c8'); R(58, y, W - 58, 1.5, '#b8a8ee');
    if (y > -10 && y < H + 70) { const s = bossSpr(MONS[towerBoss(f)].spr), z = Math.min(60 / s.H, 80 / s.W), hop = k < 1 ? 0 : Math.abs(Math.sin(T * 9)) * 2; g.globalAlpha = 0.3; R(104 - s.W * z * 0.36, y - 1.5, s.W * z * 0.72, 3, '#000'); g.globalAlpha = 1; sprBlit(g, s, 104 - s.W * z / 2, y - s.H * z - hop, z); }
  }
  R(0, 0, 58, H, '#1c1738'); for (let i = -1; i < 7; i++) R(4, i * 18 + (at * FH * 0.6) % 18, 3, 8, '#3a2f66'); R(52, 0, 3, H, '#3a2f66'); R(29, 0, 1.5, 32, '#8a8fa8');
  const sh = k > 0 && k < 1 ? Math.sin(T * 40) * 0.4 : 0; g.save(); g.translate(0, sh); R(8, 30, 43, 60, '#efe7ff'); R(10, 32, 39, 54, '#bfe6ff'); R(12, 34, 3, 48, '#e6f6ff'); R(18, 34, 1.5, 48, '#e6f6ff'); R(8, 84, 43, 6, '#c79a4a'); R(8, 84, 43, 1.5, '#ffe08a'); R(24, 25, 12, 6, '#c79a4a');
  const up = k < 0.12 || k >= 1 ? 0 : 0.6, hs = heeSet().down[0], bs = boriSpr(Math.floor(T * 5) % 2 ? 'sitT' : 'sit'); sprBlit(g, hs, 15, 84 - hs.H * 1.35 + up, 1.35); if (G.pd && G.pd.boriJoined) sprBlit(g, bs, 34, 84 - bs.H * 1.15 + up, 1.15); g.restore();
  if (k >= 1) { g.globalAlpha = Math.max(0, 1 - (T - LIFT.dur) / 0.4) * 0.8; R(0, 0, W, H, '#fff'); g.globalAlpha = 1; }
}
