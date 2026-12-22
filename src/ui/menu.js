// ===================== 메뉴 (탭·장비·스킬·도감·칭호·전직·꾸미기·배달앱·이야기·정보) =====================
// ---------- menu ----------


import { ICONS } from '../draw/sprites.js';
import { $ } from '../sys/dom.js';
import { choice, fmtTime } from '../core/util.js';
import { iconURL, mkCanvas, spr, sprBlit } from '../draw/sprite.js';
import { SND, setSound, sfx } from '../sys/audio.js';
import { INP, hideJoy } from '../sys/input.js';
import { AWK, awkNeed, BOOK_ALL, BOOK_PER_HP, BOOK_SETS, bookIds, BSLOTS, defOf, EQ_SETS, FOOD_ORDER, FOODS, HAIRS, ITEMS, LOOK_SLOTS, RARITY, SKILL_EVO, SKILL_EVO2, SKILL_TYPE, SKILLS, SLOTNAME, SLOTS } from '../core/data.js';
import { REF_AUTO_N, REF_GRADE, refAim, refLineTxt, refOf, xchPlan } from '../core/refine.js';
import { refCardHtml, refLock, refOldLoose, refine, refineAuto, xchBuy, xchCardHtml } from '../features/refine.js';
import { G } from '../core/state.js';
import { ILV_BONUS, ILV_NEED, loadGame, saveGame, sk } from '../core/save.js';
import { BAG_MAX, addItem, bookStats, calcStats, dropItem, eqSetN, hairOk, ilvOf, ownsDef, visEq } from '../core/items.js';
import { bubble } from '../play/player.js';
import { bookNotify } from '../play/drops.js';
import { FATE, fateDo, fatePlan, isFate, rarOf } from '../core/enhance.js';
import { BRK_MAX, BRK_STEP, ENH_FX, ENH_MAX, brkCost, brkOk, enhCap, enhTop, canDismantle, dismantle, enhCost, enhOdds, enhReset, enhStoneCost, mergeDo, mergePlan, sellPrice, stoneYield, tryBreak, tryEnhance } from '../core/enhance.js';
import { eatFood, foodSellPrice, POT_HPS, potBest, potHp } from '../play/food.js';
import { MAX_LV, awkLv } from '../core/progress.js';
import { JOBS, JOB_BADGE, JOB_LV, cardWeapon, jobForm, jobOf } from '../core/job.js';
import { jobAsk, jobHtml, jobTag } from '../features/job.js';
import { boriSpr, itemURL } from '../draw/render.js';
import { toast } from './dialog.js';
import { WOOD, WOOD_PRICE, buyWood, ch5WeaponLocked, woodBuyable } from '../chapters/ch5.js';
import { setHudImages } from './hud.js';
import { skEvo2Open, skEvoOpen } from '../core/chapter.js';
import { newGame, showTitle } from './lobby.js';
import { esc } from '../net/pvp.js';
import { infLeave } from '../play/inf.js';
import { fighterURL, rankSync } from '../net/rank.js';
import { dailyClaimable, dailyHtml, dailyScrollToday } from '../features/daily.js';
import { achvHtml } from '../features/achv.js';
import { replayHtml, replayPlay } from '../story/replay.js';
import { tt } from '../sys/i18n.js';
import { questTabHtml, questReady, dadClaim } from '../features/dadq.js';
import { momClaim } from '../features/momq.js';

export let MTAB = 'skill';
export function setMTab(t) { MTAB = t; }
/** 메뉴 묶음: [id, 이름, 탭들] (음식은 플레이 중에만) */
/** @type {[string, string, string[]][]} */
const MGROUPS = [['grow', tt('ui/menu.151'), ['equip', 'bori', 'skill', 'job']], ['me', tt('ui/menu.152'), ['look', 'book', 'achv', 'story']], ['shop', tt('ui/menu.153'), ['food', 'shop']], ['etc', tt('ui/menu.154'), ['daily', 'quest', 'info']]];
const TABS = [['quest', tt('ui/menu.178')], ['skill', tt('ui/menu.1')], ['equip', tt('ui/menu.2')], ['bori', tt('ui/menu.3')], ['daily', tt('ui/menu.4')], ['book', tt('ui/menu.5')], ['achv', tt('ui/menu.6')], ['job', tt('ui/menu.7')], ['look', tt('ui/menu.8')], ['food', tt('ui/menu.9')], ['shop', tt('ui/menu.10')], ['story', tt('ui/menu.11')], ['info', tt('ui/menu.12')]];
export function openMenu(tab) { if (G.state !== 'play') return; G.state = 'menu'; INP.atk = false; INP.joy.on = false; hideJoy(); if (tab) MTAB = tab; else if (G.pd.sp > 0) MTAB = 'skill'; else if (G.pd.newItem) MTAB = 'equip'; else if (G.pd.newBori) MTAB = 'bori'; $('#menu').hidden = false; renderMenu(true); sfx('select'); }
/** 로비(타이틀)에서 메뉴 열기 — 음식 탭 빼고 장비·스킬·강화·도감·칭호·꾸미기 등 */
export function lobbyMenu(tab) {
  const saved = loadGame(); if (!saved || G.state !== 'title') return;
  G.pd = saved; G.P = null; G.bori = null; calcStats(); G.state = 'lobbyMenu'; $('#title').hidden = true;
  MTAB = tab || (G.pd.sp > 0 ? 'skill' : G.pd.newItem ? 'equip' : G.pd.newBori ? 'bori' : 'equip'); $('#menu').hidden = false; renderMenu(true);
}
export function closeMenu() { if (G.state === 'lobbyMenu') { $('#menu').hidden = true; saveGame(); showTitle(); return; }
  $('#menu').hidden = true; if (G.state === 'menu') G.state = 'play'; saveGame(); setHudImages(); }
export function renderMenu(top) {
  const pd = G.pd;
  if (G.state === 'lobbyMenu' && MTAB === 'food') MTAB = 'equip';
  // 위 줄 = 묶음 4개(성장·내 희수·상점·미션·도움말), 아래 줄 = 그 묶음의 탭. 탭이 하나뿐인 묶음은 아래 줄 없이 묶음 버튼이 바로 그 탭
  const name = Object.fromEntries(TABS), shown = k => !(G.state === 'lobbyMenu' && k === 'food');
  const badge = k => k === 'quest' && questReady(pd) ? '<em>!</em>' : k === 'skill' && pd.sp > 0 ? `<em>${pd.sp}</em>` : k === 'equip' && pd.newItem ? '<em>N</em>' : k === 'job' && pd.lv >= JOB_LV && !JOBS[pd.job] ? '<em>!</em>' : k === 'bori' && pd.newBori ? '<em>N</em>' : k === 'achv' && pd.achNew ? '<em>N</em>' : k === 'daily' && dailyClaimable(pd) ? `<em>${dailyClaimable(pd)}</em>` : '';
  const grp = MGROUPS.find(g => g[2].includes(MTAB)) || MGROUPS[0], subs = grp[2].filter(shown);
  $('#tabs').innerHTML = `<div class="mgrp">${MGROUPS.map(([g, n, ks]) => { const vis = ks.filter(shown), one = vis.length === 1;
      return `<button class="mg${g === grp[0] ? ' on' : ''}" data-m="${one ? 'tab' : 'grp'}" data-g="${g}"${one ? ` data-v="${vis[0]}"` : ''}>${n}${vis.some(badge) ? '<i class="mdot"></i>' : ''}</button>`; }).join('')}</div>`
    + (subs.length > 1 ? `<div class="msub">${subs.map(k => `<button class="tab ${k === MTAB ? 'on' : ''}" data-m="tab" data-v="${k}">${name[k]}${badge(k)}</button>`).join('')}</div>` : '');
  const b = $('#mbody'), sc = b.scrollTop; b.innerHTML = (MTAB === 'equip' || MTAB === 'bori' ? walletHtml(pd) : '') + MREN[MTAB](); b.scrollTop = top ? 0 : sc;
  if (MTAB === 'equip' && pd.newItem) { pd.newItem = false; }
  if (MTAB === 'bori' && pd.newBori) { pd.newBori = false; }
}
/** 장비·보리 탭 맨 위: 보유 골드·강화석 */
const walletHtml = pd => tt('ui/menu.13', { v1: iconURL('i_coin', ICONS.coin), v2: pd.gold.toLocaleString(), v3: iconURL('i_stone', ICONS.stone), v4: (pd.stones || 0).toLocaleString() });
const ilvTag = id => ilvOf(id) ? ` Lv.${ilvOf(id)}` : '';
/** 장비 가방 격자 (12/15 사용자 「V2 의 그리드식 필터 장비창 좋다」 — v1 도트로 새로 만듦): 부위 필터 칩(개수) · 5칸 격자(등급 테두리·E·+강화·Lv) · 누른 칸 바로 아래 줄에 상세(장착·판매·분해) */
/** 탭마다 따로: 고른 부위 필터·고른 칸 (보리 탭도 같은 격자, 12/15 「응」) */
const INV = { equip: { f: 'all', sel: null }, bori: { f: 'all', sel: null } };
function invGridHtml(/** @type {SaveData} */ pd, slots, bori) {
  const S = INV[bori ? 'bori' : 'equip'], eqm = bori ? (pd.beq || {}) : pd.eq;
  const own = Object.keys(pd.inv).filter(id => ITEMS[id] && slots.includes(ITEMS[id].slot) && !!ITEMS[id].bori === !!bori);
  if (S.f !== 'all' && !slots.includes(S.f)) S.f = 'all';
  const isEq = id => eqm[ITEMS[id].slot] === id ? 1 : 0, en = id => (pd.enh || {})[id] || 0;
  const list = own.filter(id => S.f === 'all' || ITEMS[id].slot === S.f)
    .sort((a, b) => (isEq(b) - isEq(a)) || (rarOf(pd, b) - rarOf(pd, a)) || (en(b) - en(a)) || ((ITEMS[b].tier || 0) - (ITEMS[a].tier || 0)) || (a < b ? -1 : 1));
  if (!S.sel || !list.includes(S.sel)) S.sel = list.find(id => !isEq(id)) || list[0] || null;
  const cnt = { all: own.length }; for (const id of own) cnt[ITEMS[id].slot] = (cnt[ITEMS[id].slot] || 0) + 1;
  const chip = (v, nm) => `<button class="invchip${S.f === v ? ' on' : ''}" data-m="invf" data-v="${v}">${nm}<b>${cnt[v] || 0}</b></button>`;
  let h = `<div class="invg" id="eqgrid"><div class="invchips">${chip('all', tt('ui/menu.197'))}${slots.map(sl => chip(sl, SLOTNAME[sl])).join('')}</div><div class="invcells">`;
  const cols = 5, total = Math.max(cols * 2, Math.ceil(list.length / cols) * cols), selAt = list.indexOf(S.sel), rowEnd = selAt < 0 ? -1 : Math.min(total, (Math.floor(selAt / cols) + 1) * cols) - 1;
  for (let i = 0; i < total; i++) {
    const id = list[i];
    if (!id) h += '<i class="invc empty"></i>';
    else { const it = ITEMS[id], e = en(id), lv = ilvOf(id);
      h += `<button class="invc r${rarOf(pd, id)}${isEq(id) ? ' eq' : ''}${id === S.sel ? ' sel' : ''}" data-m="invsel" data-v="${id}" title="${it.name}"><img src="${itemURL(id)}">${isEq(id) ? '<i class="ive">E</i>' : ''}${e ? `<b class="ivn">+${e}</b>` : ''}${lv ? `<em class="ivl">Lv${lv}</em>` : ''}</button>`; }
    if (i === rowEnd) h += bori ? invDetBoriHtml(pd, S.sel) : invDetHtml(pd, S.sel); // 누른 칸이 있는 줄 바로 아래에 상세
  }
  if (!list.length) h += bori ? `<div class="invnone">${tt('ui/menu.71')}</div>` : tt('ui/menu.198');
  return h + '</div></div>';
}
function invDetHtml(/** @type {SaveData} */ pd, id) {
  const it = ITEMS[id], eq = pd.eq[it.slot] === id, e = (pd.enh || {})[id] || 0;
  const fate = isFate(pd, id);
  return `<div class="card invdet"><div class="ic"><img src="${itemURL(id)}"></div><div class="mid"><div class="nm"><span class="r${rarOf(pd, id)}">${it.name}${ilvTag(id)}${e ? ' +' + e : ''}</span><span class="tag">${RARITY[rarOf(pd, id)]}</span><span class="tag sl">${SLOTNAME[it.slot]}</span></div><div class="ds">${statStr(it)}${fate ? tt('ui/menu.206', { v1: Math.round((FATE.mul - 1) * 100) }) : ''}${ilvLine(id, eq)}${refLine(id)}${it.desc ? `<br><small>${it.desc}</small>` : ''}</div></div>${eq ? tt('ui/menu.65') : tt('ui/menu.138', { id, v1: it.start || fate ? '' : tt('ui/menu.66', { id, v1: sellPrice(id) }), v2: canDismantle(id) ? tt('ui/menu.67', { id, v1: stoneYield(id) }) : '' })}</div>`;
}
function invDetBoriHtml(/** @type {SaveData} */ pd, id) {
  const it = ITEMS[id], eq = (pd.beq || {})[it.slot] === id, ten = (pd.enh || {})[id] || 0;
  return tt('ui/menu.150', { v1: itemURL(id), rar: it.rar, name: it.name, v2: ilvTag(id), v3: ten ? ' +' + ten : '', v4: RARITY[it.rar], v5: Math.round(it.bdmg * 100), v6: ten ? tt('ui/menu.72', { v1: 3 * ten }) : '', v7: ilvLine(id, eq), v8: refLine(id) + (it.slot === 'btoy' ? tt('ui/menu.70') : ''), desc: it.desc, v9: eq ? tt('ui/menu.65') : tt('ui/menu.141', { id, v1: sellPrice(id), v2: canDismantle(id) ? tt('ui/menu.67', { id, v1: stoneYield(id) }) : '' }) }).replace('class="card"', 'class="card invdet"');
}
/** 가방 정리 (일괄 분해·중복 보관) — 접어 둠 */
const tidyHtml = inner => tt('ui/menu.155', { v1: EQ_TIDY ? ' open' : '', v2: EQ_TIDY ? '▲' : '▼', v3: EQ_TIDY ? `<div class="eqtb">${inner}</div>` : '' });
/** 같은 장비가 또 나오면: 강화석(기본) / 등급 이상 가방에 보관 */
function keepDupHtml(/** @type {SaveData} */ pd) {
  const cur = pd.keepDup == null ? -1 : pd.keepDup, n = Object.keys(pd.inv).length;
  const opt = [[-1, tt('ui/menu.14')], [3, tt('ui/menu.15')], [4, tt('ui/menu.16')], [5, tt('ui/menu.17')]];
  return tt('ui/menu.18', { n, BAG_MAX, v1: opt.map(([v, t]) => `<button class="btn sm${cur === v ? ' on' : ''}" data-m="keepDup" data-v="${v}">${t}</button>`).join('') });
}
/** 같은 장비 합치기 줄 (12/7 게시판 7번) — 강화 높은 하나로, 나머지는 장비 레벨 경험치·골드(+돌파 강화석) 환급 */
function mergeRowHtml(/** @type {SaveData} */ pd, def, short) {
  const m = mergePlan(pd, def); if (!m) return '';
  const it = ITEMS[def], en = (pd.enh || {})[m.target] || 0, back = tt('ui/menu.186', { v1: m.gold.toLocaleString(), v2: m.stones ? tt('ui/menu.180', { v1: m.stones.toLocaleString() }) : '' });
  const head = short ? `<b class="r${it.rar}">${it.name}</b> ×${m.keys.length}` : tt('ui/menu.181', { length: m.others.length });
  return tt('ui/menu.182', { head, en, exp: m.exp, back, def });
}
/** 가방 정리: 합칠 수 있는 장비 목록 (지금 고른 부위 카드에 이미 보이는 건 빼고) */
function mergeListHtml(/** @type {SaveData} */ pd, slots) {
  const defs = [...new Set(Object.keys(pd.inv).map(k => defOf(k)))].filter(d => ITEMS[d] && slots.includes(ITEMS[d].slot) && mergePlan(pd, d));
  if (!defs.length) return '';
  return tt('ui/menu.183', { v1: defs.map(d => mergeRowHtml(pd, d, true)).join('') });
}
/** 이 장비에 붙은 추가 옵션 (재련은 장비마다 — 벗거나 넘기면 옵션도 같이 감) */
function refLine(id) { const r = refOf(G.pd, id); if (!r || !r.lines.length) return ''; return tt('ui/menu.19', { v1: r.lines.map(l => `<b class="g${l.g}">${refLineTxt(l)}</b>`).join(' · ') }); }
function ilvLine(id, eq) { const lv = ilvOf(id), x = (G.pd.iexp || {})[id] || 0; if (!lv && !x && !eq) return ''; return tt('ui/menu.131', { lv, x, ILV_NEED, v1: lv ? tt('ui/menu.20', { v1: Math.round(ILV_BONUS * 100 * lv) }) : '', v2: eq ? tt('ui/menu.21') : '' }); }
function statStr(it) {
  const a = [];
  if (it.atk) a.push(tt('ui/menu.22', { atk: it.atk })); if (it.def) a.push(tt('ui/menu.23', { def: it.def })); if (it.hp) a.push(`HP +${it.hp}`); if (it.mp) a.push(`MP +${it.mp}`);
  if (it.spd) a.push(tt('ui/menu.24', { v1: Math.round(it.spd * 100) })); if (it.crit) a.push(tt('ui/menu.25', { v1: Math.round(it.crit * 100) }));
  if (it.w) a.push(G.pd && jobOf(G.pd) === 'career' && !it.bori ? tt('ui/menu.219', { reach: cardWeapon(it.w).reach, rate: it.w.rate }) : tt('ui/menu.26', { reach: it.w.reach, rate: it.w.rate })); // 커리어우먼은 어떤 무기든 명함 투척
  return a.join(' · ') || tt('ui/menu.27');
}
function awkPanel() {
  const pd = G.pd;
  if (pd.lv < MAX_LV) return tt('ui/menu.28', { MAX_LV });
  const ap = pd.ap || 0, aw = pd.aw || 0, spent = Object.values(pd.awp || {}).reduce((a, b) => a + b, 0), pct = Math.min(100, Math.round(pd.xp / awkNeed(aw) * 100));
  const rows = Object.keys(AWK).map(k => { const A = AWK[k], lv = awkLv(k), full = A.max && lv >= A.max, lock = A.bori && !pd.boriJoined;
    return tt('ui/menu.132', { v1: lock ? ' dim' : '', v2: iconURL('sk_' + A.icon, ICONS[A.icon]), name: A.name, v3: A.fmt(A.per * lv), lv, v4: A.fmt(A.per), v5: A.max ? tt('ui/menu.29', { max: A.max }) : '', v6: A.desc ? '<br>' + A.desc : '', k, v7: ap > 0 && !full && !lock ? '' : 'disabled', v8: full ? 'MAX' : '+1', v9: full ? 'hidden' : ap > 1 && !lock ? '' : 'disabled', v10: Math.max(1, Math.min(10, ap > 1 ? ap : 10, A.max ? A.max - lv : 10)) }); }).join('');
  return tt('ui/menu.30', { aw, pct, ap, v1: spent ? '' : 'disabled', rows });
}
export let ENH_SEL = { h: 'weapon', b: 'btoy' };
/** 장비 카드 아래 탭: 강화(+25면 한계 돌파) / 재련 */
const ENH_MODE = { h: 'enh', b: 'enh' };
let ENH_STONE = false, EQ_TIDY = false;
/** 강화석 쓰기 스위치 + 강화하기 버튼 하나 */
function enhGoHtml(sl, goldOk, stoneOk, sc, stn) {
  const on = ENH_STONE && stoneOk;
  return tt('ui/menu.163', { v1: on ? ' on' : '', v2: stoneOk ? '' : ' disabled', sc, v3: stoneOk ? tt('ui/menu.156', { v1: stn.toLocaleString() }) : tt('ui/menu.157', { v1: stn.toLocaleString() }) })
    + `<button class="btn pk egbtn" data-m="${on ? 'enhanceS' : 'enhance'}" data-v="${sl}"${goldOk ? '' : ' disabled'}>${on ? tt('ui/menu.158') : tt('ui/menu.159')}</button></div>`;
}
/** 부위 고르기 (누르면 아래 카드가 그 부위 장비) */
function eqPickHtml(slots) {
  const pd = G.pd, grp = slots === BSLOTS ? 'b' : 'h', bori = grp === 'b', job = !bori && jobOf(pd); let sl = ENH_SEL[grp]; if (!slots.includes(sl) && !(job && sl === 'job')) sl = slots[0];
  const jobTile = job ? tt('ui/menu.204', { v1: sl === 'job' ? ' on' : '', color: JOBS[job].color, v2: iconURL('jb_' + job, ICONS[JOBS[job].icon]), name: JOBS[job].name }) : '';
  return `<div class="eqpick${bori ? ' b' : ''}">${slots.map(s => { const id = bori ? pd.beq[s] : pd.eq[s], it = ITEMS[id], en = id ? (pd.enh || {})[id] || 0 : 0;
    const img = !it ? '' : id === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(id);
    return `<button class="eqp${s === sl ? ' on' : ''}${en >= 25 ? ' g25' : en >= 20 ? ' g20' : ''}" data-m="enhSel" data-v="${grp}:${s}">${img ? `<img src="${img}" alt="">` : '<i class="eqe">-</i>'}<small>${SLOTNAME[s]}</small><b class="r${it ? rarOf(pd, id) : 0}">${en ? '+' + en : it ? '+0' : ''}</b></button>`; }).join('')}${jobTile}</div>`;
}
/** 직업 칸 카드 (12/17): 직업 상징 — 장비 7부위와 따로, 대표 장비 효과를 늘 줌 */
function jobSlotHtml(pd) {
  const j = jobOf(pd), J = JOBS[j];
  return tt('ui/menu.205', { color: J.color, v1: iconURL('jb_' + j, ICONS[J.icon]), name: JOB_BADGE[j].name, name2: J.name, sigTxt: J.sigTxt, always: J.always });
}
/** 고른 부위 카드: 위에 [강화 | 재련] 탭 + 장비 바꾸기 */
function eqDetailHtml(slots) {
  const pd = G.pd, grp = slots === BSLOTS ? 'b' : 'h', bori = grp === 'b'; let sl = ENH_SEL[grp];
  if (!bori && sl === 'job' && jobOf(pd)) return jobSlotHtml(pd);
  if (!slots.includes(sl)) sl = slots[0];
  const id = bori ? pd.beq[sl] : pd.eq[sl], it = ITEMS[id], en = id ? (pd.enh || {})[id] || 0 : 0, canRef = it && !it.start;
  const mode = canRef ? ENH_MODE[grp] : 'enh';
  const seg = it ? tt('ui/menu.164', { v1: mode === 'enh' ? 'on' : '', grp, v2: en >= ENH_MAX && id && brkOk(id) ? tt('ui/menu.160') : tt('ui/menu.161'), v3: canRef ? tt('ui/menu.162', { v1: mode === 'ref' ? 'on' : '', grp }) : '', sl }) : '';
  return `<div class="eqdet">${seg}${mode === 'ref' ? refCardHtml(pd, slots) : enhCard(slots)}${id ? mergeRowHtml(pd, defOf(id), false) : ''}</div>`;
}
function enhCard(slots) {
  const pd = G.pd, grp = slots === BSLOTS ? 'b' : 'h', bori = grp === 'b';
  let sl = ENH_SEL[grp]; if (!slots.includes(sl)) sl = slots[0];
  const eqOf = s => bori ? pd.beq[s] : pd.eq[s];
  const chips = '';
  const id = eqOf(sl), it = ITEMS[id];
  if (!it) return tt('ui/menu.133', { chips, v1: SLOTNAME[sl], v2: bori ? tt('ui/menu.31') : '' });
  const en = (pd.enh || {})[id] || 0, cap = enhCap(id), cost = enhCost(en), max = en >= cap, sc = enhStoneCost(en), stn = pd.stones || 0, o = max ? null : enhOdds(en, false), pct = x => Math.round(x * 100) + '%';
  const img = id === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(id);
  if (en >= ENH_MAX && brkOk(id)) return brkCardHtml(pd, sl, id, it, en, img, chips);
  return tt('ui/menu.149', { chips, v1: en >= 20 ? ' glow20' : '', img, v2: SLOTNAME[sl], rar: it.rar, name: it.name, v3: en ? ' +' + en : '', v4: ENH_FX[sl].txt(en), v5: max ? '' : tt('ui/menu.134', { en, v1: en + 1, v2: pct(o.p), v3: o.dn ? tt('ui/menu.32', { v1: pct(o.dn) }) : '', v4: o.ds ? tt('ui/menu.33', { v1: pct(o.ds), v2: enhReset(en) }) : '' }), v6: max ? (cap < ENH_MAX || !brkOk(id) ? tt('ui/menu.177', { v1: RARITY[it.rar], cap, v2: en > cap ? tt('ui/menu.173') : '', v3: cap < ENH_MAX ? tt('ui/menu.174') : tt('ui/menu.175') }) : tt('ui/menu.34', { ENH_MAX })) : tt('ui/menu.35', { v1: cost.toLocaleString(), v2: pd.gold.toLocaleString() }) + tt('ui/menu.176', { v1: enhTop(id) }), v7: max ? '<button class="btn pk" disabled>MAX</button>' : enhGoHtml(sl, pd.gold >= cost, stn >= sc, sc, stn) });
}
/** +20 이상 강화·한계 돌파 성공 연출 (메뉴 위 화면 전체) */
function enhFx(kind, big, sub) {
  const el = document.createElement('div'); el.className = 'enhfx ' + kind;
  el.innerHTML = `<i class="rays"></i><i class="ring"></i>${Array.from({ length: kind === 'brk' ? 18 : 12 }, (_, i) => `<i class="sp" style="--a:${i * (360 / (kind === 'brk' ? 18 : 12))}deg;--d:${0.6 + (i % 3) * 0.15}s"></i>`).join('')}<b>${esc(big)}</b><small>${esc(sub || '')}</small>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), kind === 'brk' ? 2200 : 1700);
}
/** +25 장비: 한계 돌파 카드 (+26~+30) */
function brkCardHtml(pd, sl, id, it, en, img, chips) {
  const done = en >= BRK_MAX, c = done ? null : brkCost(en), stn = pd.stones || 0, can = c && pd.gold >= c.gold && stn >= c.stones;
  const bonus = Math.round(BRK_STEP * (en - ENH_MAX) * 100);
  return tt('ui/menu.37', { chips, v1: en > 25 ? 'glowB' : 'glow25', img, v2: SLOTNAME[sl], rar: rarOf(pd, id), name: it.name, en })
    + tt('ui/menu.135', { v1: ENH_FX[sl].txt(en), v2: bonus ? tt('ui/menu.38', { bonus }) : '', v3: done ? '' : tt('ui/menu.39', { en, v1: en + 1, v2: Math.round(c.p * 100), v3: Math.round(BRK_STEP * 100) }) })
    + `<div class="nx">${done ? tt('ui/menu.40', { BRK_MAX }) : tt('ui/menu.41', { v1: c.stones.toLocaleString(), v2: c.gold.toLocaleString(), v3: stn.toLocaleString() })}</div></div>`
    + (done ? '<button class="btn pk" disabled>MAX</button>' : tt('ui/menu.42', { sl, v1: can ? '' : 'disabled', v2: c.stones.toLocaleString() })) + '</div></div>'
    + (it.rar === 6 ? fateCardHtml(pd, sl, id) : '');
}
/** 불멸 장비: 「운명」 승급 카드 (12/18) — +30 돌파 + 다른 불멸 1개 + 강화석·골드 */
function fateCardHtml(pd, sl, id) {
  if (isFate(pd, id)) return tt('ui/menu.207', { v1: Math.round((FATE.mul - 1) * 100) });
  const P = fatePlan(pd, id), en = (pd.enh || {})[id] || 0, ok = c => c ? '✓' : '·';
  const mat = P.mat ? ITEMS[P.mat].name + ((pd.enh || {})[P.mat] ? ' +' + pd.enh[P.mat] : '') : tt('ui/menu.208');
  return tt('ui/menu.209', { v1: Math.round((FATE.mul - 1) * 100) })
    + tt('ui/menu.210', { v1: en >= BRK_MAX ? 'on' : '', v2: ok(en >= BRK_MAX), BRK_MAX, en })
    + tt('ui/menu.211', { v1: P.mat ? 'on' : '', v2: ok(P.mat), mat })
    + tt('ui/menu.212', { v1: (pd.stones || 0) >= FATE.stones ? 'on' : '', v2: ok((pd.stones || 0) >= FATE.stones), v3: FATE.stones.toLocaleString() })
    + tt('ui/menu.213', { v1: pd.gold >= FATE.gold ? 'on' : '', v2: ok(pd.gold >= FATE.gold), v3: FATE.gold.toLocaleString() })
    + tt('ui/menu.214')
    + tt('ui/menu.215', { sl, v1: P.ok ? '' : ' disabled' });
}
/** 스킬 탭 맨 위 한 줄: 직업 스킬 안내 (12/22) */
function jobFormBar(pd) {
  const j = jobOf(pd); if (j) return tt('ui/menu.220', { color: JOBS[j].color, v1: jobTag(j) });
  return tt('ui/menu.225', { v1: pd.lv >= JOB_LV ? tt('ui/menu.221') : tt('ui/menu.222', { JOB_LV }) });
}
function skillCard(id) {
  const s = SKILLS[id], lv = sk(id), pd = G.pd; const locked = s.who === 'b' && !pd.boriJoined; const reqOk = pd.lv >= s.req;
  const can = pd.sp > 0 && lv < s.max && reqOk && !locked;
  const dots = Array.from({ length: s.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
  const E2open = skEvo2Open(pd, id), E = E2open ? SKILL_EVO2[id] : SKILL_EVO[id], eOpen = skEvoOpen(pd, id), eOn = eOpen && !(pd.evoOff || {})[id], F = jobForm(pd, id), dsc = F ? l => F.desc(l, eOpen) : eOn ? E.desc : s.desc; // 진화형이면 설명도 진화형 · 전직했으면 직업 스킬(12/22)
  const cur = lv ? dsc(lv) : (id === 'bite' ? s.desc(0) : tt('ui/menu.43'));
  const meta = s.mp ? tt('ui/menu.44', { mp: s.mp, v1: s.cd(Math.max(1, lv)) }) : '';
  const nx = locked ? tt('ui/menu.45') : (!reqOk ? tt('ui/menu.46', { req: s.req }) : (lv < s.max ? tt('ui/menu.47', { v1: dsc(lv + 1) }) : tt('ui/menu.48')));
  const evo = !E ? '' : F ? `<div class="evo${eOpen ? ' on' : ''}"><img src="${iconURL('sk_' + E.icon, ICONS[E.icon])}" alt=""><div><b>${eOpen ? tt('ui/menu.223', { name: E.name }) : tt('ui/menu.224', { ch: E.ch })}</b><small>${F.ex}</small></div></div>` : eOpen
    ? tt('ui/menu.171', { v1: iconURL('sk_' + E.icon, ICONS[E.icon]), name: E.name, v2: eOn ? tt('ui/menu.172', { name: s.name }) : E.desc(Math.max(1, lv)), v3: eOn ? ' on' : '', id, v4: eOn ? tt('ui/menu.168') : tt('ui/menu.169') })
    : tt('ui/menu.170', { v1: iconURL('sk_' + E.icon, ICONS[E.icon]), ch: E.ch, name: E.name, v2: E.desc(Math.max(1, lv)) });
  const evo2 = !F && SKILL_EVO2[id] && eOpen && !E2open ? tt('ui/menu.189', { ch: SKILL_EVO2[id].ch, name: SKILL_EVO2[id].name }) : '';
  const ic = F ? F.icon : eOn ? E.icon : s.icon;
  return `<div class="card ${(!reqOk || locked) ? 'dim' : ''}${E ? ' hasevo' : ''}${F ? ' jfc' : ''}"${F ? ` style="--jc:${JOBS[jobOf(pd)].color}"` : ''}><div class="ic"><img src="${iconURL('sk_' + ic, ICONS[ic])}"></div><div class="mid"><div class="nm">${F ? F.name : eOn ? E.name : s.name}<span class="tag ${s.type}">${SKILL_TYPE[s.type]}</span>${F ? jobTag(jobOf(pd)) : ''}<span class="lvdots">${dots}</span></div><div class="ds">${lv ? tt('ui/menu.49') : ''}${cur}${meta}</div><div class="nx">${nx}</div>${evo}${evo2}</div><button class="btn plus" data-m="learn" data-v="${id}" ${can ? '' : 'disabled'}>+</button></div>`;
}
/** 착용 세트 카드 (조각을 하나라도 가지면 보임) */
function eqSetHtml(pd) {
  return EQ_SETS.filter(S => S.ids.some(id => ownsDef(pd, id))).map(S => { const n = eqSetN(pd, S), all = n >= S.ids.length, on = new Set([...SLOTS.map(sl => defOf(pd.eq[sl])), ...BSLOTS.map(sl => pd.beq && pd.beq[sl] ? defOf(pd.beq[sl]) : '')]);
    return tt('ui/menu.136', { v1: all ? ' on' : '', name: S.name, n, length: S.ids.length, v2: S.ids.map(id => `<img class="${on.has(id) ? 'w' : ownsDef(pd, id) ? 'h' : 'x'}" src="${itemURL(id)}" title="${ITEMS[id].name}">`).join(''), v3: S.tiers ? S.tiers.map(([need], i) => `<i class="eqtier${n >= need ? ' on' : ''}">${S.tierTxt[i]}</i>`).join('') : all ? tt('ui/menu.50') + S.txt : tt('ui/menu.51', { length: S.ids.length, txt: S.txt }) }); }).join('');
}
const MREN = {
  quest() { return questTabHtml(G.pd); },
  story() { return replayHtml(G.pd); },
  look() {
    const pd = G.pd, L = pd.look || {}, b = pd.book || {};
    const prev = fighterURL({ vis: visEq(pd), hair: L.hair || 'base', bori: pd.boriJoined, beq: pd.beq }, 6);
    let h = tt('ui/menu.52', { prev });
    h += tt('ui/menu.53') + HAIRS.filter(hr => !hr.excl || hairOk(pd, hr)).map(hr => { const ok = hairOk(pd, hr), on = (L.hair || 'base') === hr.k;
      return `<button class="hair${on ? ' on' : ''}${ok ? '' : ' lock'}" data-m="hair" data-v="${hr.k}" ${ok ? '' : 'disabled'}><i style="background:linear-gradient(135deg,${hr.h},${hr.H})"></i><small>${ok ? hr.name : '🔒 ' + hr.cond}</small></button>`; }).join('') + '</div>';
    for (const sl of LOOK_SLOTS) {
      const own = Object.keys(b).filter(id => ITEMS[id] && ITEMS[id].slot === sl && !ITEMS[id].bori && ITEMS[id].color).sort((x, y) => ITEMS[x].rar - ITEMS[y].rar || (ITEMS[x].tier || 0) - (ITEMS[y].tier || 0));
      h += tt('ui/menu.54', { v1: SLOTNAME[sl], length: own.length })
        + tt('ui/menu.55', { v1: !L[sl] ? ' on' : '', sl })
        + own.map(id => `<button class="lk${L[sl] === id ? ' on' : ''}" data-m="look" data-v="${sl}:${id}" title="${ITEMS[id].name}"><img src="${itemURL(id)}"><small class="r${ITEMS[id].rar}">${ITEMS[id].name}</small></button>`).join('') + '</div>';
    }
    return h;
  },
  book() {
    const pd = G.pd, bk = bookStats(pd), b = pd.book || {};
    let h = tt('ui/menu.56', { n: bk.n, length: BOOK_ALL.length, BOOK_PER_HP, v1: BOOK_PER_HP * bk.n });
    for (const s of BOOK_SETS) {
      const ids = bookIds(s).sort((x, y) => (ITEMS[x].tier || 0) - (ITEMS[y].tier || 0) || ITEMS[x].slot.localeCompare(ITEMS[y].slot)), got = ids.filter(id => b[id]).length, done = bk.done[s.k];
      h += tt('ui/menu.57', { v1: done ? ' done' : '', v2: s.bori ? '' : 'r' + s.rar, name: s.name, got, length: ids.length, v3: done ? '✔ ' : '', txt: s.txt })
        + ids.map(id => { const it = ITEMS[id], has = !!b[id]; return `<div class="bcell${has ? '' : ' no'}" title="${has ? it.name : '???'}"><img src="${itemURL(id)}"><small>${has ? it.name : '???'}</small></div>`; }).join('') + '</div></div>';
    }
    return h;
  },
  daily() { dailyScrollToday(); return dailyHtml(G.pd); },
  achv() { return achvHtml(G.pd); },
  job() { return jobHtml(G.pd); },
  skill() {
    const pd = G.pd; const used = Object.values(pd.skills).reduce((a, b) => a + b, 0);
    return awkPanel() + jobFormBar(pd) + tt('ui/menu.137', { sp: pd.sp, v1: used ? '' : 'disabled', v2: Object.keys(SKILLS).filter(k => SKILLS[k].who === 'h').map(skillCard).join(''), v3: pd.boriJoined ? tt('ui/menu.58') : tt('ui/menu.59'), v4: Object.keys(SKILLS).filter(k => SKILLS[k].who === 'b').map(skillCard).join('') });
  },
  equip() {
    const pd = G.pd, st = G.st;
    let h = tt('ui/menu.60', { atk: st.atk, def: st.def, v1: Math.round(st.crit * 100), hp: st.hp, mp: st.mp, v2: Math.round(st.spd * 100) });
    h += eqPickHtml(SLOTS) + eqDetailHtml(SLOTS);
    h += eqSetHtml(pd);
    h += tt('ui/menu.61');
    h += tt('ui/menu.62') + tidyHtml(tt('ui/menu.63', { v1: pd.stones || 0 }) + mergeListHtml(pd, SLOTS) + keepDupHtml(pd));
    h += invGridHtml(pd, SLOTS, false);
    return h;
  },
  bori() {
    const pd = G.pd, st = G.st; let h = '';
    if (!pd.boriJoined) h += tt('ui/menu.68');
    else {
      h += eqSetHtml(pd);
      h += tt('ui/menu.139', { v1: boriPreviewURL(), v2: Math.round((st.boriMul - 1) * 100), v3: '' });
      h += eqPickHtml(BSLOTS) + eqDetailHtml(BSLOTS);
      h += tidyHtml(tt('ui/menu.63', { v1: pd.stones || 0 }) + mergeListHtml(pd, BSLOTS));
      h += invGridHtml(pd, BSLOTS, true);
    }
    return h;
  },
  food() {
    const pd = G.pd;
    const ph = potHp(pd), best = potBest(pd);
    const pot = tt('ui/menu.190', { v1: POT_HPS.map(v => `<button class="aucchip${v === ph ? ' on' : ''}" data-m="pothp" data-v="${v}">HP ${v}%</button>`).join('') })
      + tt('ui/menu.191', { v1: best ? '' : ' on', v2: best ? ' on' : '' })
      + tt('ui/menu.195', { v1: best ? tt('ui/menu.192') : tt('ui/menu.193') });
    return `<div class="gbar"><span>HP ${Math.ceil(G.P.hp)}/${G.st.hp} · MP ${Math.floor(G.P.mp)}/${G.st.mp}</span></div>` + pot + FOOD_ORDER.map(id => { const f = FOODS[id], n = pd.foods[id] || 0; return tt('ui/menu.142', { v1: n ? '' : 'dim', v2: iconURL('f_' + id, ICONS[f.icon]), v3: f.rar ? 'r' + f.rar : '', name: f.name, v4: f.rar === 3 ? tt('ui/menu.73') : '', n, desc: f.desc, id, v5: n ? '' : 'disabled' }); }).join('') + tt('ui/menu.74');
  },
  shop() {
    const pd = G.pd;
    let h = tt('ui/menu.75', { v1: pd.gold.toLocaleString() }) + xchCardHtml(pd);
    if (woodBuyable(pd)) h += tt('ui/menu.165', { v1: itemURL(WOOD), name: ITEMS[WOOD].name, v2: pd.gold >= WOOD_PRICE ? '' : ' disabled', v3: WOOD_PRICE.toLocaleString() });
    h += tt('ui/menu.76');
    h += FOOD_ORDER.filter(id => !FOODS[id].noShop).map(id => { const f = FOODS[id]; return tt('ui/menu.143', { v1: iconURL('f_' + id, ICONS[f.icon]), v2: f.rar ? 'r' + f.rar : '', name: f.name, v3: f.rar === 3 ? tt('ui/menu.73') : '', v4: pd.foods[id] || 0, desc: f.desc, id, v5: pd.gold >= f.price ? '' : 'disabled', price: f.price, v6: pd.gold >= f.price * 10 ? '' : 'disabled', v7: (f.price * 10).toLocaleString() }); }).join('');
    const bitems = Object.keys(ITEMS).filter(id => ITEMS[id].bori && ITEMS[id].price && (ITEMS[id].tier || 0) <= G.zone + 1 && !ownsDef(pd, id)).sort((a, b) => ITEMS[a].price - ITEMS[b].price);
    h += tt('ui/menu.144', { v1: pd.boriJoined ? tt('ui/menu.77') : tt('ui/menu.78') });
    h += bitems.length ? bitems.map(id => { const it = ITEMS[id]; return tt('ui/menu.79', { v1: pd.boriJoined ? '' : 'dim', v2: itemURL(id), rar: it.rar, name: it.name, v3: SLOTNAME[it.slot], v4: Math.round(it.bdmg * 100), desc: it.desc, id, v5: pd.boriJoined && pd.gold >= it.price ? '' : 'disabled', v6: it.price.toLocaleString() }); }).join('') : tt('ui/menu.80');
    const items = Object.keys(ITEMS).filter(id => !ITEMS[id].bori && ITEMS[id].price && (ITEMS[id].tier || 0) <= G.zone + 1 && !ownsDef(pd, id)).sort((a, b) => ITEMS[a].price - ITEMS[b].price);
    h += tt('ui/menu.81');
    h += items.length ? items.map(id => { const it = ITEMS[id]; return `<div class="card"><div class="ic"><img src="${itemURL(id)}"></div><div class="mid"><div class="nm"><span class="r${it.rar}">${it.name}</span><span class="tag">${SLOTNAME[it.slot]}</span></div><div class="ds">${statStr(it)}</div></div><button class="btn" data-m="buyItem" data-v="${id}" ${pd.gold >= it.price ? '' : 'disabled'}>${it.price.toLocaleString()}G</button></div>`; }).join('') : tt('ui/menu.82');
    return h;
  },
  info() {
    const s = G.pd.stats;
    return tt('ui/menu.145', { v1: fmtTime(s.time), kills: s.kills, ults: s.ults, eaten: s.eaten, deaths: s.deaths, v2: SND.on ? tt('ui/menu.83') : tt('ui/menu.84'), v3: G.inf ? tt('ui/menu.85') : '' });
  }
};
function boriPreviewURL() {
  const c = mkCanvas(32, 32), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(2, 2); const s = boriSpr('sit'); sprBlit(g, s, 2, 3);
  const toy = G.pd.beq && G.pd.beq.btoy; if (toy && ITEMS[toy]) { const ts = spr('t_' + toy, ICONS[ITEMS[toy].icon]); const bottom = 15 - 4 + Math.ceil(ts.H / 2); g.drawImage(ts.n, Math.round(8 - ts.W / 2), bottom - ts.H); }
  const o = mkCanvas(96, 96), og = o.getContext('2d'); og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, 96, 96); return o.toDataURL();
}
export function confirmBox(text, yes) { $('#confirmT').textContent = text; $('#confirm').hidden = false; $('#cfYes').onclick = () => { $('#confirm').hidden = true; yes(); }; $('#cfNo').onclick = () => { $('#confirm').hidden = true; }; }
export function menuClick(e) {
  const t = e.target.closest('[data-m]'); if (!t || t.disabled) return;
  const m = t.dataset.m, v = t.dataset.v, pd = G.pd;
  if (m === 'close') { closeMenu(); return; }
  if (m === 'quest') { if (v === 'mom') momClaim(); else dadClaim(); renderMenu(); return; }
  if (m === 'tab') { MTAB = v; renderMenu(true); sfx('select'); return; }
  if (m === 'grp') { const g = MGROUPS.find(x => x[0] === t.dataset.g); if (g) { MTAB = g[2].find(k => !(G.state === 'lobbyMenu' && k === 'food')) || g[2][0]; renderMenu(true); sfx('select'); } return; }
  if (m === 'job') { jobAsk(v); return; }
  if (m === 'replay') { replayPlay(v); return; }
  if (m === 'xch') {
    if (v === 'max') { const { n, c } = xchPlan(pd, Infinity); if (n > 0) { confirmBox(tt('ui/menu.86', { n, v1: c.toLocaleString(), v2: pd.gold.toLocaleString(), v3: (pd.gold - c).toLocaleString() }), () => { xchBuy(n); renderMenu(); }); return; } }
    xchBuy(v === 'max' ? Infinity : +v); renderMenu(); return;
  }
  // 못 되찾는 예전 옵션(전설↑)이 열려 있으면 한 번 물어보고 굴림 (12/22 부위별 옵션)
  if ((m === 'refine' || m === 'refAuto') && !t.dataset.ok) { const o = refOldLoose(v); if (o) { confirmBox(tt('ui/menu.226', { v1: refLineTxt(o) }), () => { t.dataset.ok = '1'; t.click(); }); return; } }
  if (m === 'refine') { if (refine(v)) { const r = refOf(pd, v); const best = r.lines.filter(l => !l.lk).sort((a, b) => b.g - a.g)[0]; if (best && best.g >= 2) toast(tt('ui/menu.87', { n: REF_GRADE[best.g].n, v1: refLineTxt(best) }), 'lvl'); } renderMenu(); return; }
  if (m === 'refAimK' || m === 'refAimG' || m === 'refAimN') { const a = refAim(pd); if (m === 'refAimK') a.k = v; else if (m === 'refAimG') a.g = Math.max(1, Math.min(3, +v)); else if (REF_AUTO_N.includes(+v)) a.n = +v; pd.refAim = a; sfx('select'); saveGame(); renderMenu(); return; }
  if (m === 'refAuto') { const r = refineAuto(v); if (r && r.already) toast(tt('ui/menu.199'), 'sub');
    else if (r && r.hit) toast(tt('ui/menu.200', { n: r.n, n2: REF_GRADE[r.hit.g].n, v1: refLineTxt(r.hit), v2: r.spent.toLocaleString() }), 'lvl');
    else if (r) toast(r.broke ? tt('ui/menu.201', { n: r.n, v1: r.spent.toLocaleString() }) : tt('ui/menu.202', { n: r.n, v1: r.spent.toLocaleString() }), 'sub');
    renderMenu(); return; }
  if (m === 'refLock') { const [id, i] = v.split(':'); refLock(id, +i); renderMenu(); return; }
  if (m === 'ttl') { if (v && !(pd.ach || {})[v]) return; pd.title = v || undefined; sfx('ding'); saveGame(); renderMenu(); if (typeof rankSync === 'function') rankSync(true); return; }
  if (m === 'hair') { const hr = HAIRS.find(x => x.k === v); if (!hr || !hairOk(pd, hr)) return; pd.look = Object.assign({}, pd.look, { hair: v }); sfx('ding'); renderMenu(); setHudImages(); saveGame(); return; }
  if (m === 'look') { const [sl, id] = v.split(':'); pd.look = Object.assign({}, pd.look); if (id) pd.look[sl] = id; else delete pd.look[sl]; sfx('ding'); renderMenu(); setHudImages(); saveGame(); return; }
  if (m === 'evo') { pd.evoOff = pd.evoOff || {}; if (pd.evoOff[v]) delete pd.evoOff[v]; else pd.evoOff[v] = 1; sfx('select'); renderMenu(); if (G.P) setHudImages(); saveGame(); return; }
  if (m === 'learn') { const s = SKILLS[v], lv = sk(v); if (pd.sp <= 0 || lv >= s.max || pd.lv < s.req) return; pd.sp--; pd.skills[v] = lv + 1; calcStats(); sfx('ding'); if (!lv && s.btn) toast(tt('ui/menu.88', { name: s.name }), 'item r2'); renderMenu(); saveGame(); return; }
  if (m === 'awk' || m === 'awk10') { const A = AWK[v], lv = awkLv(v); if (!A || !(pd.ap > 0) || (A.max && lv >= A.max) || (A.bori && !pd.boriJoined)) return; const n = Math.min(m === 'awk10' ? 10 : 1, pd.ap, A.max ? A.max - lv : 1e9); pd.ap -= n; pd.awp = pd.awp || {}; pd.awp[v] = lv + n; calcStats(); sfx('ding'); renderMenu(); saveGame(); return; }
  if (m === 'awkReset') { confirmBox(tt('ui/menu.89'), () => { const n = Object.values(pd.awp || {}).reduce((a, b) => a + b, 0); pd.ap = (pd.ap || 0) + n; pd.awp = {}; calcStats(); renderMenu(); sfx('select'); saveGame(); }); return; }
  if (m === 'reset') { confirmBox(tt('ui/menu.90'), () => { const used = Object.values(pd.skills).reduce((a, b) => a + b, 0); pd.sp += used; pd.skills = {}; if (G.P) G.P.cds = {}; calcStats(); renderMenu(); sfx('select'); saveGame(); }); return; }
  if (m === 'buyWood') { if (buyWood(pd)) { sfx('ding'); toast(tt('ui/menu.166'), 'item'); saveGame(); } renderMenu(); return; }
  if (m === 'equip' && ITEMS[v] && ITEMS[v].slot === 'weapon' && !ITEMS[v].bori && ch5WeaponLocked(pd) && defOf(v) !== WOOD) { toast(tt('ui/menu.167'), 'sub'); return; }
  if (m === 'equip') { const it = ITEMS[v]; if (it.bori) { pd.beq[it.slot] = v; if (G.bori) bubble(G.bori, it.slot === 'btoy' ? tt('ui/menu.91') : tt('ui/menu.92'), 1.4); } else pd.eq[it.slot] = v; calcStats(); sfx('ding'); renderMenu(); saveGame(); return; }
  if (m === 'merge') { const p = mergePlan(pd, v); if (!p) return; const it = ITEMS[v], en = (pd.enh || {})[p.target] || 0;
    confirmBox(tt('ui/menu.187', { name: it.name, length: p.keys.length, en, v1: p.gold.toLocaleString(), v2: p.stones ? tt('ui/menu.184', { v1: p.stones.toLocaleString() }) : '' }), () => {
      const r = mergeDo(pd, v); if (!r) return; saveGame(); sfx('lvl'); toast(tt('ui/menu.188', { name: it.name, v1: r.gold.toLocaleString(), v2: r.stones ? tt('ui/menu.185', { v1: r.stones.toLocaleString() }) : '' }), 'lvl'); renderMenu(); });
    return; }
  if (m === 'keepDup') { const n = +v; if (n < 0) delete pd.keepDup; else pd.keepDup = n; sfx('select'); renderMenu(); saveGame(); return; }
  if (m === 'sell') { const it = ITEMS[v]; if (isFate(pd, v)) return; confirmBox(tt('ui/menu.93', { name: it.name, v1: sellPrice(v) }), () => { const g = sellPrice(v); dropItem(pd, v); pd.gold += g; sfx('coin'); renderMenu(); saveGame(); }); return; }
  if (m === 'eat' && !G.P) return;
  if (m === 'eat' && G.walk) { toast(tt('play/food.11'), 'warn'); return; } // 보리 산책 중엔 가방 음식을 못 먹음
  if (m === 'eat') { G.P.eatCd = 0; eatFood(v); G.P.eatCd = 0; renderMenu(); return; }
  if (m === 'pothp') { pd.potHp = +v; saveGame(); sfx('select'); renderMenu(); return; }
  if (m === 'potmode') { pd.potMode = v === 'best' ? 'best' : 'save'; saveGame(); sfx('select'); renderMenu(); return; }
  if (m === 'dropfood') { const n = pd.foods[v] || 0; if (!n) return; const each = foodSellPrice(v), sum = each * n; confirmBox(tt('ui/menu.194', { name: FOODS[v].name, n, each: each.toLocaleString(), sum: sum.toLocaleString() }), () => { pd.foods[v] = 0; pd.gold += sum; saveGame(); sfx('coin'); toast(tt('ui/menu.196', { name: FOODS[v].name, n, sum: sum.toLocaleString() }), 'lvl'); renderMenu(); }); return; }
  if (m === 'buy' || m === 'buy10') { const f = FOODS[v], k = m === 'buy10' ? 10 : 1; if (pd.gold < f.price * k) return; pd.gold -= f.price * k; pd.foods[v] = (pd.foods[v] || 0) + k; sfx('coin'); renderMenu(); return; }
  if (m === 'buyItem') { const it = ITEMS[v]; if (pd.gold < it.price || ownsDef(pd, v)) return; const isNewBook = !(pd.book || {})[v]; pd.gold -= it.price; const k = addItem(pd, v); sfx('ding'); if (isNewBook) bookNotify(v); if (it.bori) { pd.beq[it.slot] = k; calcStats(); toast(tt('ui/menu.146', { name: it.name, v1: it.slot === 'btoy' ? tt('ui/menu.94') : tt('ui/menu.95') }), 'item r' + it.rar); if (G.bori) bubble(G.bori, tt('ui/menu.92'), 1.4); } else toast(tt('ui/menu.96', { name: it.name }), 'item r' + it.rar); renderMenu(); saveGame(); return; }
  if (m === 'enhSel') { const [g, s2] = v.split(':'); ENH_SEL[g] = s2; sfx('select'); renderMenu(); return; }
  if (m === 'enhMode') { const [g, md] = v.split(':'); ENH_MODE[g] = md; sfx('select'); renderMenu(); return; }
  if (m === 'enhStone') { ENH_STONE = !ENH_STONE; sfx('select'); renderMenu(); return; }
  if (m === 'tidy') { EQ_TIDY = !EQ_TIDY; sfx('select'); renderMenu(); return; }
  if (m === 'invf') { const S = INV[MTAB === 'bori' ? 'bori' : 'equip']; S.f = v; S.sel = null; sfx('select'); renderMenu(); return; }
  if (m === 'invsel') { INV[MTAB === 'bori' ? 'bori' : 'equip'].sel = v; sfx('select'); renderMenu(); return; }
  if (m === 'eqJump') { const S = INV[BSLOTS.includes(v) ? 'bori' : 'equip']; S.f = v; S.sel = null; renderMenu(); const a = $('#eqgrid'); if (a) try { a.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { } return; }
  if (m === 'fate') { const k = pd.eq[v]; if (!k) return; const P = fatePlan(pd, k); if (!P.ok) return;
    confirmBox(tt('ui/menu.216', { name: ITEMS[k].name, name2: ITEMS[P.mat].name, v1: FATE.stones.toLocaleString(), v2: FATE.gold.toLocaleString() }), () => {
      if (!fateDo(pd, k)) return; sfx('lvl'); G.shake = 8; enhFx('brk', tt('ui/menu.217'), ITEMS[k].name); toast(tt('ui/menu.218', { name: ITEMS[k].name }), 'lvl r7'); renderMenu();
    }); return; }
  if (m === 'brk') {
    const toy = BSLOTS.includes(v), r = tryBreak(v || 'weapon'); if (!r) return; const nm = ITEMS[r.id].name, P = toy && G.bori ? G.bori : G.P;
    if (r.res === 'up') { sfx('lvl'); G.shake = 6; enhFx('brk', tt('ui/menu.97', { to: r.to }), nm); toast(tt('ui/menu.98', { nm, to: r.to }), 'lvl'); if (P) { G.fx.push({ k: 'lvl', x: P.x, y: P.y, t: 0, dur: 1.2 }); bubble(P, toy ? tt('ui/menu.99') : choice([tt('ui/menu.100'), tt('ui/menu.101')]), 1.5); } }
    else { sfx('warn'); toast(tt('ui/menu.102', { to: r.to }), 'sub'); if (P) bubble(P, toy ? tt('ui/menu.103') : choice([tt('ui/menu.104'), tt('ui/menu.105')]), 1.2); }
    renderMenu(); return;
  }
  if (m === 'enhance' || m === 'enhanceS') {
    const toy = BSLOTS.includes(v), r = tryEnhance(m === 'enhanceS', v || 'weapon'); if (!r) return; const nm = ITEMS[r.id].name, P = toy && G.bori ? G.bori : G.P;
    if (r.res === 'up') { sfx('lvl'); if (r.to >= 20) enhFx(r.to >= 25 ? 'e25' : 'e20', tt('ui/menu.106', { to: r.to }), nm); toast(tt('ui/menu.107', { nm, to: r.to }), 'lvl'); if (P) { G.fx.push({ k: 'lvl', x: P.x, y: P.y, t: 0, dur: 1.0 }); bubble(P, toy ? choice([tt('ui/menu.92'), tt('ui/menu.91'), tt('ui/menu.108')]) : choice([tt('ui/menu.109'), tt('ui/menu.110'), tt('ui/menu.111')]), 1.3); } }
    else if (r.res === 'keep') { sfx('warn'); toast(tt('ui/menu.112', { to: r.to }), 'sub'); if (P) bubble(P, toy ? tt('ui/menu.103') : choice([tt('ui/menu.113'), tt('ui/menu.114')]), 1.2); }
    else if (r.res === 'down') { sfx('hurt'); toast(tt('ui/menu.115', { from: r.from, to: r.to }), 'warn'); if (P) bubble(P, toy ? tt('ui/menu.116') : tt('ui/menu.117'), 1.2); }
    else if (r.res === 'saved') { sfx('hurt'); toast(tt('ui/menu.118', { from: r.from, to: r.to }), 'item r2'); if (P) bubble(P, toy ? tt('ui/menu.119') : tt('ui/menu.120'), 1.3); }
    else { sfx('slam'); G.shake = 8; toast(tt('ui/menu.121', { nm, from: r.from, to: r.to }), 'warn'); if (P) bubble(P, toy ? tt('ui/menu.122') : tt('ui/menu.123'), 1.6); }
    renderMenu(); return;
  }
  if (m === 'dis') { const it = ITEMS[v]; if (!canDismantle(v)) return; confirmBox(tt('ui/menu.124', { name: it.name, v1: stoneYield(v) }), () => { const r = dismantle([v]); sfx('coin'); toast(tt('ui/menu.125', { s: r.s }), 'sub'); renderMenu(); saveGame(); }); return; }
  if (m === 'bulk') { const mx = +v, ids = Object.keys(pd.inv).filter(id => canDismantle(id) && ITEMS[id].rar <= mx), s = ids.reduce((a, id) => a + stoneYield(id), 0);
    if (!ids.length) { toast(tt('ui/menu.147', { v1: [tt('ui/menu.126'), tt('ui/menu.127'), tt('ui/menu.128')][mx] }), 'sub'); return; }
    confirmBox(tt('ui/menu.148', { v1: [tt('ui/menu.126'), tt('ui/menu.127'), tt('ui/menu.128')][mx], length: ids.length, s }), () => { const r = dismantle(ids); sfx('coin'); toast(tt('ui/menu.129', { n: r.n, s: r.s }), 'lvl'); renderMenu(); saveGame(); }); return; }
  if (m === 'sound') { setSound(!SND.on); renderMenu(); updateSndBtn(); return; }
  if (m === 'infLeave') { infLeave(); return; }
  if (m === 'title') { saveGame(); $('#menu').hidden = true; showTitle(); return; }
  if (m === 'restart') { confirmBox(tt('ui/menu.130'), () => setTimeout(() => confirmBox(tt('ui/menu.179'), () => { $('#menu').hidden = true; newGame(); }), 50)); return; } // 두 번 확인 (12/5 사용자 「경고성으로 분리」)
}
export function updateSndBtn() { $('#sndBtn').textContent = SND.on ? '♪' : '×'; }
