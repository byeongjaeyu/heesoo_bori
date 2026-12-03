// ===================== 광장 희수 엄마 퀘스트 (11/29) =====================
// 사용자: 「30 찍는 게 좀 빡세다 — 광장에 희수 어머니 NPC 놓고 퀘스트 추가」. 레벨 30(2장 해금)까지 가는 길을 도와주는 순서 퀘스트 10개 +
// 다 끝나면 하루 한 번 「오늘의 심부름」. 경험치 보상은 지금 레벨에 필요한 경험치의 비율(xp: 1 = 한 레벨)이라 언제 받아도 도움이 됨.
// 세이브 pd.momq { i: 지금 퀘스트 번호, base: 시작할 때 세던 값, hi: 인사함, dd: 심부름 날짜, db: 심부름 시작 값, dg: 받음 }.
// 숫자를 세는 종류: kills·boss = 퀘스트를 받은 뒤부터 센 수 / wenh·enh·clear·lv = 지금 값.

import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { todayKey } from '../core/util.js';
import { G } from '../core/state.js';
import { SLOTS, xpNeed, FOODS } from '../core/data.js';
import { saveGame } from '../core/save.js';
import { gainXp } from '../core/progress.js';
import { applyRewards } from './goal.js';
import { faceURL } from '../ui/common.js';
import { iconURL } from '../draw/sprite.js';
import { ICONS } from '../draw/sprites.js';
import { toast } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';

export const MOMQ = [
  { t: tt('features/momq.1'), say: tt('features/momq.2'), kind: 'talk', n: 1, xp: 1, food: ['gangjeong', 5] },
  { t: tt('features/momq.3'), say: tt('features/momq.4'), kind: 'kills', n: 40, xp: 1 },
  { t: tt('features/momq.5'), say: tt('features/momq.6'), kind: 'wenh', n: 5, xp: 1, stones: 20 },
  { t: tt('features/momq.7'), say: tt('features/momq.8'), kind: 'boss', n: 2, xp: 1.2 },
  { t: tt('features/momq.9'), say: tt('features/momq.10'), kind: 'clear', n: 1, xp: 1.5, gold: 30000 },
  { t: tt('features/momq.11'), say: tt('features/momq.12'), kind: 'kills', n: 200, xp: 1.5, gold: 50000 },
  { t: tt('features/momq.13'), say: tt('features/momq.14'), kind: 'enh', n: 10, xp: 1.5, stones: 50 },
  { t: tt('features/momq.15'), say: tt('features/momq.16'), kind: 'clear', n: 2, xp: 2 },
  { t: tt('features/momq.17'), say: tt('features/momq.18'), kind: 'boss', n: 5, xp: 2 },
  { t: tt('features/momq.19'), say: tt('features/momq.20'), kind: 'lv', n: 30, stones: 300, gold: 300000 }
];
export const MOM_DAILY = { t: tt('features/momq.21'), say: tt('features/momq.22'), kind: 'kills', n: 100, xp: 0.6, stones: 15 };
const MOM_IDLE = [tt('features/momq.23'), tt('features/momq.24'), tt('features/momq.25'), tt('features/momq.26'), tt('features/momq.27')];
export const momIdle = () => MOM_IDLE[Math.floor(Math.random() * MOM_IDLE.length)];

const mq = pd => (pd.momq = pd.momq || { i: 0, base: 0 });
function count(pd, kind) {
  const st = pd.stats || {};
  if (kind === 'kills') return st.kills || 0;
  if (kind === 'boss') return st.boss || 0;
  if (kind === 'wenh') return (pd.enh || {})[pd.eq.weapon] || 0;
  if (kind === 'enh') return Math.max(0, ...SLOTS.map(sl => (pd.enh || {})[pd.eq[sl]] || 0));
  if (kind === 'clear') return pd.cleared || 0;
  if (kind === 'lv') return pd.lv;
  return 0;
}
const relKind = k => k === 'kills' || k === 'boss';
/** 지금 퀘스트(없으면 하루 심부름)와 진행도 */
export function momCur(pd) {
  const m = mq(pd);
  if (m.i < MOMQ.length) { const q = MOMQ[m.i], v = q.kind === 'talk' ? (m.hi ? 1 : 0) : relKind(q.kind) ? count(pd, q.kind) - (m.base || 0) : count(pd, q.kind); return { q, v: Math.max(0, Math.min(q.n, v)), daily: false }; }
  const day = todayKey(); if (m.dd !== day) { m.dd = day; m.db = count(pd, 'kills'); m.dg = 0; }
  return { q: MOM_DAILY, v: Math.max(0, Math.min(MOM_DAILY.n, count(pd, 'kills') - (m.db || 0))), daily: true, got: !!m.dg };
}
/** 받을 수 있는 게 있으면 true (광장 머리 위 「!」) */
export const momReady = pd => { const c = momCur(pd); return c.v >= c.q.n && !c.got; };
const xpOf = (pd, k) => Math.round(xpNeed(Math.min(pd.lv, 49)) * k);
function momRwTxt(pd, q) {
  const a = [];
  if (q.xp) a.push(tt('features/momq.28', { v1: xpOf(pd, q.xp).toLocaleString() }));
  if (q.food) a.push(`${FOODS[q.food[0]].name} ×${q.food[1]}`);
  if (q.stones) a.push(tt('features/momq.29', { stones: q.stones }));
  if (q.gold) a.push(`${q.gold.toLocaleString()}G`);
  return a.join(' · ');
}
export function momClaim() {
  const pd = G.pd; if (!pd) return; const m = mq(pd), c = momCur(pd), q = c.q;
  if (c.v < q.n || c.got) return;
  if (q.xp) gainXp(xpOf(pd, q.xp));
  if (q.food) { pd.foods = pd.foods || {}; pd.foods[q.food[0]] = (pd.foods[q.food[0]] || 0) + q.food[1]; }
  const rw = []; if (q.stones) rw.push(['stones', q.stones]); if (q.gold) rw.push(['gold', q.gold]); applyRewards(pd, rw);
  if (c.daily) m.dg = 1; else { m.i++; const nq = MOMQ[m.i]; m.base = nq ? count(pd, nq.kind) : 0; }
  sfx('lvl'); toast(tt('features/momq.30') + (c.daily ? tt('features/momq.31') : tt('features/momq.32')) + '」 ' + momRwTxt(pd, q), 'lvl');
  saveGame(); momRender();
}

// ---------- 창 ----------
export function momOpen() {
  const pd = G.pd; if (!pd) return; mq(pd).hi = 1;
  let el = $('#momq');
  if (!el) {
    el = document.createElement('div'); el.id = 'momq'; el.className = 'ovl'; el.hidden = true;
    el.innerHTML = tt('features/momq.33');
    document.body.appendChild(el);
    el.addEventListener('click', e => { const t = /** @type {HTMLElement} */ (e.target); if (t.id === 'momqX' || t === el) el.hidden = true; else if (t.closest('[data-mq="get"]')) momClaim(); });
  }
  momRender(); el.hidden = false; sfx('select');
}
export function momRender() { const el = $('#momqBody'); if (G.pd && el) el.innerHTML = momHtml(G.pd); }
/** 엄마 심부름 카드 (광장 창 · 메뉴 「심부름」 탭 공용 — 버튼은 data-mq(창)·data-m="quest"(메뉴) 둘 다) */
export function momHtml(pd) {
  const m = mq(pd), c = momCur(pd), q = c.q, done = c.v >= q.n;
  const step = c.daily ? tt('features/momq.34') : tt('features/momq.35', { v1: m.i + 1, length: MOMQ.length });
  return `<div class="mqsay"><img src="${faceURL('mom')}" alt=""><p>「${done && !c.got ? tt('features/momq.36') : c.got ? tt('features/momq.37') : q.say}」</p></div>
    <div class="mqcard${done ? ' done' : ''}"><small>${step}</small><b>${q.t}</b>
      <div class="mqbar"><i style="width:${Math.round(c.v / q.n * 100)}%"></i><span>${c.v.toLocaleString()} / ${q.n.toLocaleString()}</span></div>
      <div class="mqrw"><img src="${iconURL('i_coin', ICONS.coin)}" alt="">${momRwTxt(pd, q)}</div>
      <button class="btn pk" data-mq="get" data-m="quest" data-v="mom" ${done && !c.got ? '' : 'disabled'}>${c.got ? tt('features/momq.38') : done ? tt('features/momq.39') : tt('features/momq.40')}</button></div>
    ${c.daily ? '' : tt('features/momq.42', { v1: relKind(q.kind) ? tt('features/momq.41') : '' })}`;
}
