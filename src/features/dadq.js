// ===================== 광장 희수 아빠 퀘스트 (11/30) =====================
// 사용자: 「광장에 뽀글머리·콩알눈·낚시대 든 희수 아빠 — 퀘스트 놓고 보상은 랜덤 장비 or 랜덤 골드(확률 적당히)」.
// 하루 3번(한국 날짜): 낚시 심부름 하나씩(몬스터·보스·강화) → 다 하면 「아빠의 낚시 상자」 — 골드 60% / 장비 40%.
//   골드 = 하루 미션 골드 × 8 × 배수(×1 45% · ×2 30% · ×3 15% · ×5 8% · ×10 2%)
//   장비 등급 = 일반 30 · 희귀 30 · 영웅 22 · 전설 13 · 신화 4 · 초월 1 (%) — 신화는 1장 2회차부터·초월은 3회차부터(못 받으면 전설로), 보스 전용·직업·퀘스트 장비 제외
//   → 하루 3번이면 초월 약 1.2%·신화 약 4.8%. 중복은 사냥 때처럼(「같은 장비 또 나오면」 보관·장비 레벨 재료·강화석)
// 세이브 pd.dadq { day, n: 오늘 받은 수, q: 지금 퀘스트, base: 시작 값, last: 마지막 상자 결과 }

import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { todayKey, choice, wpick } from '../core/util.js';
import { G } from '../core/state.js';
import { ITEMS, RARITY } from '../core/data.js';
import { saveGame } from '../core/save.js';
import { giveItem } from '../play/drops.js';
import { faceURL } from '../ui/common.js';
import { iconURL } from '../draw/sprite.js';
import { itemURL } from '../draw/render.js';
import { itA } from '../ui/itemcard.js';
import { ICONS } from '../draw/sprites.js';
import { toast } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';
import { momReady, momCur, momHtml } from './momq.js';

export const DAD_PER_DAY = 3;
export const DADQ = [
  { t: tt('features/dadq.1'), say: tt('features/dadq.2'), kind: 'kills', n: 120 },
  { t: tt('features/dadq.3'), say: tt('features/dadq.4'), kind: 'kills', n: 250 },
  { t: tt('features/dadq.5'), say: tt('features/dadq.6'), kind: 'boss', n: 2 },
  { t: tt('features/dadq.7'), say: tt('features/dadq.8'), kind: 'enh', n: 5 }
];
const DAD_IDLE = [tt('features/dadq.9'), tt('features/dadq.10'), tt('features/dadq.11'), tt('features/dadq.12'), tt('features/dadq.13')];
export const dadIdle = () => DAD_IDLE[Math.floor(Math.random() * DAD_IDLE.length)];
/** 상자 확률 (화면에도 그대로 보여 줌) */
export const DAD_BOX = { gold: 0.6, goldMul: [[1, 45], [2, 30], [3, 15], [5, 8], [10, 2]], rar: [30, 30, 22, 13, 4, 1] };

const dadCount = (pd, k) => { const s = pd.stats || {}; return k === 'kills' ? s.kills || 0 : k === 'boss' ? s.boss || 0 : (s.enhTry || 0) + (s.brkTry || 0); };
function dq(pd) {
  const d = pd.dadq = pd.dadq || /** @type {any} */ ({}), day = todayKey();
  if (d.day !== day) { d.day = day; d.n = 0; d.q = null; }
  if (d.q == null && d.n < DAD_PER_DAY) { const prev = d.lastQ; let q; do { q = Math.floor(Math.random() * DADQ.length); } while (q === prev && DADQ.length > 1); d.q = q; d.lastQ = q; d.base = dadCount(pd, DADQ[q].kind); }
  return d;
}
/** 지금 퀘스트·진행도 (오늘 다 했으면 q 없음) */
export function dadCur(pd) {
  const d = dq(pd); if (d.q == null) return { done: true, d };
  const q = DADQ[d.q]; return { q, v: Math.max(0, Math.min(q.n, dadCount(pd, q.kind) - (d.base || 0))), d };
}
export const dadReady = pd => { const c = dadCur(pd); return !c.done && c.v >= c.q.n; };
const dadGoldBase = pd => Math.round(300 + (pd.lv || 1) * 60 * (1 + Math.min(pd.cleared || 0, 10) * 0.3)) * 8; // 하루 미션 골드(daily.js) × 8
/** 상자 굴리기 (결과만 — 지급은 dadClaim) */
export function dadRoll(pd) {
  if (Math.random() < DAD_BOX.gold) { const m = wpick(DAD_BOX.goldMul); return { kind: 'gold', mul: m, gold: dadGoldBase(pd) * m }; }
  let r = wpick(DAD_BOX.rar.map((w, i) => [i, w]));
  const cl = pd.cleared || 0; if (r === 5 && cl < 2) r = cl >= 1 ? 4 : 3; if (r === 4 && cl < 1) r = 3; // 드롭처럼 신화 2회차·초월 3회차부터
  const pool = Object.keys(ITEMS).filter(id => { const it = ITEMS[id]; return it.rar === r && it.tier && !it.bossOnly && !it.quest && !it.job && !it.start && (!it.bori || pd.boriJoined); });
  return pool.length ? { kind: 'item', id: choice(pool), rar: r } : { kind: 'gold', mul: 1, gold: dadGoldBase(pd) };
}
const DAD_JUST = { t: 0 };
export function dadClaim() {
  const pd = G.pd; if (!pd || !dadReady(pd)) return; const d = pd.dadq, res = dadRoll(pd);
  if (res.kind === 'gold') { pd.gold += res.gold; toast(tt('features/dadq.26', { v1: res.gold.toLocaleString(), v2: res.mul >= 5 ? tt('features/dadq.14', { mul: res.mul }) : '' }), res.mul >= 5 ? 'lvl' : 'gold'); sfx('coin'); }
  else { res.got = giveItem(res.id); if (res.rar >= 4) sfx('lvl'); }
  d.n = (d.n || 0) + 1; d.q = null; d.last = res; DAD_JUST.t = Date.now(); dq(pd);
  saveGame(); dadRender(true);
}

// ---------- 창 ----------
export function dadOpen() {
  const pd = G.pd; if (!pd) return; let el = $('#dadq');
  if (!el) {
    el = document.createElement('div'); el.id = 'dadq'; el.className = 'ovl'; el.hidden = true;
    el.innerHTML = tt('features/dadq.15');
    document.body.appendChild(el);
    el.addEventListener('click', e => { const t = /** @type {HTMLElement} */ (e.target); if (t.id === 'dadqX' || t === el) el.hidden = true; else if (t.closest('[data-dq="get"]')) dadClaim(); });
  }
  dadRender(false); el.hidden = false; sfx('select');
}
function boxHtml(r) {
  if (!r) return '';
  if (r.kind === 'gold') return tt('features/dadq.27', { v1: r.mul >= 5 ? ' big' : '', v2: iconURL('i_coin', ICONS.coin), v3: r.gold.toLocaleString(), v4: r.mul > 1 ? `<em>×${r.mul}${r.mul >= 5 ? tt('features/dadq.16') : ''}</em>` : '' });
  const it = ITEMS[r.id]; return tt('features/dadq.28', { rar: r.rar, it: itA(r.id), v1: itemURL(r.id), v2: RARITY[r.rar], name: it.name, v3: r.got === 'dup' || r.got === 'fed' ? tt('features/dadq.17') : '' });
}
export function dadRender(justGot) { const el = $('#dadqBody'); if (G.pd && el) el.innerHTML = dadHtml(G.pd, justGot); }
/** 아빠 심부름 카드 (광장 창 · 메뉴 「심부름」 탭 공용). justGot = 방금 상자 연 결과 보여 주기 */
export function dadHtml(pd, justGot) {
  const c = dadCur(pd), d = c.d;
  const say = justGot ? (d.last && (d.last.rar >= 4 || d.last.mul >= 5) ? tt('features/dadq.18') : tt('features/dadq.19'))
    : c.done ? tt('features/dadq.20') : c.v >= c.q.n ? tt('features/dadq.21') : c.q.say;
  const P = DAD_BOX, pct = P.rar.map((w, i) => `${RARITY[i]} ${w}`).join(' · ');
  return `<div class="mqsay"><img src="${faceURL('papa')}" alt=""><p>「${say}」</p></div>`
    + (justGot ? boxHtml(d.last) : '')
    + (c.done ? tt('features/dadq.22', { DAD_PER_DAY })
      : tt('features/dadq.29', { v1: c.v >= c.q.n ? ' done' : '', v2: (d.n || 0) + 1, DAD_PER_DAY, t: c.q.t, v3: Math.round(c.v / c.q.n * 100), v4: c.v.toLocaleString(), v5: c.q.n.toLocaleString(), v6: iconURL('i_coin', ICONS.coin), v7: c.v >= c.q.n ? '' : 'disabled', v8: c.v >= c.q.n ? tt('features/dadq.23') : tt('features/dadq.24') }))
    + tt('features/dadq.25', { v1: Math.round(P.gold * 100), v2: Math.round((1 - P.gold) * 100), pct });
}

// ===================== 광장 심부름 알리기 (12/1 사용자 「광장 퀘스트 인지처리」) =====================
// 로비: 소셜 탭 점 + 광장 줄 설명·배지(npcHint). 필드: 엄마·아빠 심부름을 다 하면 한 번 토스트(npcWatch, 1초마다).
/** 아빠 심부름 — 오늘 이미 받은 게 있을 때만 봄(여기서 새로 시작시키지 않음: 「받은 뒤부터 셈」) */
const dadPeek = pd => dadReady(pd); // 12/3 심부름 탭: 아빠 심부름은 날이 바뀌면 저절로 시작(광장에 안 가도 됨)
/** 로비 광장 줄: { dot, sub, tag } — dot = 소셜 탭 점 */
export function npcHint(pd) {
  if (FORCE_EASY || !pd) return { dot: false, sub: '', tag: '' };
  const mom = momReady(pd), dad = dadPeek(pd), m = pd.momq || {}, d = pd.dadq || {};
  const left = d.day === todayKey() ? Math.max(0, DAD_PER_DAY - (d.n || 0)) : DAD_PER_DAY;
  if (mom || dad) return { dot: true, sub: mom && dad ? tt('features/dadq.30') : mom ? tt('features/dadq.31') : tt('features/dadq.32'), tag: tt('features/dadq.33') };
  if (!m.i && !m.hi) return { dot: true, sub: tt('features/dadq.34'), tag: 'NEW' };
  if (left > 0) return { dot: false, sub: tt('features/dadq.35', { left }), tag: '' };
  return { dot: false, sub: '', tag: '' };
}
const NPC_TOLD = { mom: false, dad: false };
/** 필드에서 심부름을 다 하면 한 번 알림 (광장 밖, 랭킹 등록한 희수) */
export function npcWatch() {
  if (FORCE_EASY || G.state !== 'play' || G.plaza || G.pvp || !G.pd) return;
  const pd = G.pd;
  for (const [k, ok, msg] of [['mom', momReady(pd) && momCur(pd).q.kind !== 'talk', tt('features/dadq.36')], ['dad', dadPeek(pd), tt('features/dadq.37')]]) {
    if (ok && !NPC_TOLD[k]) { NPC_TOLD[k] = true; toast(msg, 'lvl'); }
    else if (!ok) NPC_TOLD[k] = false;
  }
}
export function npcBoot() { if (FORCE_EASY) return; setInterval(() => { try { npcWatch(); } catch (e) { } }, 1000); }

// ===================== 메뉴 「심부름」 탭 (12/3 사용자 「퀘스트를 따로 들어가서 받는 게 번거로움」 게시판 5번) =====================
// 엄마·아빠 심부름을 어디서나(필드·로비 메뉴) 보고 받기. 광장 NPC 창도 그대로(같은 카드).
export function questTabHtml(pd) {
  mq0(pd); // 탭을 열면 엄마에게 인사한 셈
  const just = Date.now() - DAD_JUST.t < 8000;
  return tt('features/dadq.38', { v1: momHtml(pd), v2: dadHtml(pd, just) })
    + tt('features/dadq.39');
}
const mq0 = pd => { pd.momq = pd.momq || /** @type {any} */ ({}); pd.momq.hi = 1; };
/** 메뉴 탭 배지 */
export const questReady = pd => !FORCE_EASY && !!pd && (momReady(pd) || dadReady(pd));
