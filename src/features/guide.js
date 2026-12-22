// ===================== 첫 걸음 가이드 (신규 유저 첫 10분) =====================
// pd.guide = 지금 단계(0부터). GUIDE.length 이상이면 끝. 단계마다 확정 보상.
// done(pd, ev) 가 true 가 되면 다음 단계로. ev 는 guideEv(kind) 로 들어오는 사건(처치·스킬·강화·보스).



import { $ } from '../sys/dom.js';
import { on } from '../core/events.js';
import { sfx } from '../sys/audio.js';
import { FOODS, ITEMS } from '../core/data.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { addItem, calcStats, ownsDef } from '../core/items.js';
import { novice } from '../core/novice.js';
import { learnNow } from '../play/skills.js';
import { FINE } from '../ui/common.js';
import { toast } from '../ui/dialog.js';
import { ENH_SEL, confirmBox, openMenu } from '../ui/menu.js';
import { PV } from '../net/pvp.js';
import { PXI, rewardCards, seasonModalShow } from '../net/rank.js';
import { tt } from '../sys/i18n.js';

/** @typedef {{ kind: string, n: number }} GuideEv */
const GUIDE = [
  { text: tt('features/guide.1'), how: tt('features/guide.24'), pc: 'J · Space', hl: '#ctrl .atk', need: 5, ev: 'kill', r: { g: 300 } },
  { text: tt('features/guide.3'), how: tt('features/guide.25'), pc: 'K', hl: '#bS1', done: pd => (pd.skills.smash || 0) > 0, r: { f: { persimmon: 3 } } },
  { text: tt('features/guide.5'), how: tt('features/guide.26'), pc: 'K', hl: '#bS1', need: 1, ev: 'skill:smash', r: { g: 300, it: 'churros' } },
  { text: tt('features/guide.27'), how: tt('features/guide.28'), go: tt('features/guide.29'), hl: '#guide .ggo', hm: () => ['.invdet [data-m="equip"]', '#mbody [data-m="equip"][data-v="churros"]'].find(q => $(q)) || '#eqgrid [data-m="invsel"][data-v="churros"]', done: pd => pd.eq.weapon !== 'fist', r: { g: 500 } },
  { text: tt('features/guide.9'), how: tt('features/guide.30'), go: tt('features/guide.31'), hl: '#guide .ggo', hm: () => '.egbtn', need: 1, ev: 'enh', r: { s: 5 } },
  { text: tt('features/guide.11'), how: tt('features/guide.12'), hl: '', hm: () => '#menu .xbtn', done: pd => !!pd.boriJoined, r: { f: { persimmon: 2, cornflakes: 2 } } },
  { text: tt('features/guide.13'), how: tt('features/guide.14'), hl: '', need: 1, ev: 'boss', r: { s: 10, g: 1000 } } // 자동사냥은 베타 동안 무제한이라 시간 대신 골드
];
export const GUIDE_DONE = GUIDE.length;
/** 진행 중 단계의 사건 수 (세이브 안 함: 단계 바뀌면 0부터) */
let guideCnt = 0;

function guideRewardText(r) {
  const t = []; if (r.it) t.push(ITEMS[r.it].name); if (r.g) t.push(`${r.g.toLocaleString()}G`); if (r.s) t.push(tt('features/guide.15', { s: r.s })); if (r.a) t.push(tt('features/guide.16', { v1: Math.round(r.a / 60) }));
  if (r.f) for (const id in r.f) t.push(tt('features/guide.17', { name: FOODS[id].name, v1: r.f[id] })); return t.join(' + ');
}
function guideApply(pd, r) {
  if (r.g) pd.gold += r.g; if (r.s) pd.stones = (pd.stones || 0) + r.s; if (r.a) pd.autoBonus = (pd.autoBonus || 0) + r.a;
  if (r.f) for (const id in r.f) pd.foods[id] = (pd.foods[id] || 0) + r.f[id];
  if (r.it && !ownsDef(pd, r.it)) { addItem(pd, r.it); pd.newItem = true; }
}
const guideOn = pd => !FORCE_EASY && !!pd && (pd.guide || 0) < GUIDE_DONE && !G.pvp && !G.inf && !G.raid;

/** 단계 완료 처리 → 보상 → 다음 단계 (여러 단계가 이미 충족이면 연달아) */
function guideCheck() {
  const pd = G.pd; if (!guideOn(pd)) return;
  let moved = false;
  for (let guard = 0; guard < GUIDE_DONE && (pd.guide || 0) < GUIDE_DONE; guard++) {
    const st = GUIDE[pd.guide || 0];
    if (pd.guide === 3 && pd.eq.weapon === 'fist' && !Object.keys(pd.inv).some(k => k !== 'fist' && ITEMS[k] && ITEMS[k].slot === 'weapon')) { addItem(pd, 'churros'); pd.newItem = true; } // 예전 안내(배달앱에서 사기) 도중이던 사람
    const ok = st.done ? st.done(pd) : guideCnt >= (st.need || 1);
    if (!ok) break;
    guideApply(pd, st.r); pd.guide = (pd.guide || 0) + 1; guideCnt = 0; moved = true;
    if (pd.guide >= GUIDE_DONE) { guideFinish(st.r); break; }
    toast(tt('features/guide.18', { text: st.text, v1: guideRewardText(st.r) }), 'lvl'); sfx('lvl');
  }
  if (moved) { calcStats(); saveGame(); }
  guideRender();
}
/** 사건 알림 (처치·스킬·강화 성공·보스) */
export function guideEv(kind) {
  const pd = G.pd; if (!guideOn(pd)) return;
  const st = GUIDE[pd.guide || 0]; if (st.ev !== kind) return;
  guideCnt++; guideCheck();
}
function guideFinish(last) {
  guideRender();
  $('#seasonModalBody').innerHTML = tt('features/guide.19', { v1: PXI('trophy') })
    + rewardCards([{ kind: 'stones', amount: last.s || 0 }, { kind: 'gold', amount: last.g || 0 }], true)
    + (PV.me ? '' : tt('features/guide.20')) + '</div>';
  seasonModalShow();
}
function guideSkip() {
  const pd = G.pd; if (!pd) return;
  confirmBox(tt('features/guide.21'), () => { pd.guide = GUIDE_DONE; saveGame(); guideRender(); });
}

// ---------- 화면: 상단 카드 + 눌러야 할 버튼 반짝임 ----------
let guideHl = '', guideHtml = '';
function guideRender() {
  const pd = G.pd, el = $('#guide'); if (!el) return;
  const live = guideOn(pd), on = live && G.state === 'play' && !$('#hud').hidden;
  document.body.classList.toggle('guiding', on);
  if (!on) { el.hidden = true; const st = live && G.state === 'menu' ? GUIDE[pd.guide || 0] : null; guideHighlight(st && st.hm ? st.hm() : ''); return; } // 메뉴 안에서도 눌러야 할 곳을 반짝
  const i = pd.guide || 0, st = GUIDE[i], prog = st.need && st.need > 1 ? ` (${Math.min(guideCnt, st.need)}/${st.need})` : '';
  const h = tt('features/guide.22', { v1: i + 1, GUIDE_DONE }) + tt('features/guide.23', { text: st.text, prog, how: st.how + (FINE && st.pc ? ` (${st.pc})` : ''), v1: guideRewardText(st.r) })
    + (st.go ? `<button class="btn pk ggo" onclick="guideGo()">${st.go}</button>` : '');
  if (h !== guideHtml || el.hidden) { guideHtml = h; el.innerHTML = h; } // 0.5초마다 다시 그리면 누르던 버튼이 사라져서 바뀔 때만
  el.hidden = false; guideHighlight(st.hl);
}
function guideHighlight(sel) {
  if (guideHl && sel !== guideHl) for (const e of document.querySelectorAll(guideHl)) e.classList.remove('gpulse');
  const moved = sel !== guideHl; guideHl = sel; if (!sel) return;
  const L = document.querySelectorAll(sel); for (const e of L) e.classList.add('gpulse'); // 메뉴·HUD 가 다시 그려지면 표시가 지워져서 매번
  if (moved && L[0] && G.state === 'menu') L[0].scrollIntoView({ block: 'center' }); // 메뉴 안에서는 눌러야 할 곳이 보이게
}
/** 가이드 카드의 버튼: 그 일을 하는 화면으로 바로 */
export function guideGo() { ENH_SEL.h = 'weapon'; openMenu('equip'); guideRender(); }

// ---------- 처음 1장을 깨는 동안: 움직이는 법 · AUTO 는 조금 싸워 본 뒤에 (12/22) ----------
function noviceHud() {
  const pd = G.pd, nov = novice() && G.state === 'play' && !$('#hud').hidden, B = document.body.classList;
  let hint = $('#moveHint');
  if (!nov) { if (hint) hint.hidden = true; if (G.state === 'play') { B.remove('nvAuto', 'nvBud'); } return; }
  const tip = pd.tip || (pd.tip = {}), P = G.P, W = G.world, first = G.zone === 0;
  if (!tip.move && first && P && Math.hypot(P.x - W.start.x, P.y - W.start.y) > 26) tip.move = 1;
  if (!hint) { hint = document.createElement('div'); hint.id = 'moveHint'; hint.innerHTML = `<i><u></u></i><b>${FINE ? tt('features/guide.32') : tt('features/guide.33')}</b>`; document.body.appendChild(hint); }
  hint.hidden = !!tip.move || !first || (pd.guide || 0) > 0;
  const auto = !first || (pd.guide || 0) >= 5 || pd.stats.kills >= 15 || pd.stats.deaths > 0;
  B.toggle('nvAuto', !auto); B.toggle('nvBud', first);
  if (auto && !tip.autoSaid) { tip.autoSaid = 1; toast(tt('features/guide.34'), 'item r2'); }
  if (G.auto) { tip.auto = 1; for (const id of ['smash', 'nag', 'flash', 'menhera']) if (learnNow(id)) break; } // AUTO 로만 하는 사람은 새 스킬도 저절로 배움
  $('#bAuto').classList.toggle('gpulse', auto && !tip.auto && !GUIDE[Math.min(pd.guide || 0, GUIDE_DONE - 1)].hl);
}
export function guideBoot() {
  if (FORCE_EASY) return;
  // 상태로 끝나는 단계(스킬 배움·무기 착용·보리 합류)와 화면 표시를 주기적으로 확인
  setInterval(() => { try { guideCheck(); noviceHud(); } catch (e) { } }, 500);
}

on('guide', guideEv); // core 이벤트 (강화)
