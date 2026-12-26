// ===================== 쿠폰 입력 (12/23) =====================
// 사용자 「유튜브에 영상 올리고 게임쿠폰 뿌리고 · 쿠폰에 들어갈 수 있는 건 거의 모든 게 될 수 있음」
// 로비 ⚙ 설정 「쿠폰 입력」(#tCpn) · 메뉴 도움말 → 창 #cpn. 주소 ?c=코드 로 들어오면 코드가 채워진 채로 열림.
// 흐름: cloudSync(서버에 세이브가 있어야 함) → hb_coupon_use(코드, 이 판이 아는 보상 종류) → cpnApply(core/coupon.js) → 세이브 pd.cpn[코드] = 받은 시각 → cloudSync.
//   서버는 세이브의 pd.cpn 을 보고 「받음」 처리. 보상을 받는 도중 끊기면(localStorage hb_cpn_wait) 다음에 켤 때 hb_coupon_pending 으로 다시 받음.
// 세이브가 없는 사람(영상 보고 처음 온 사람)은 코드를 기억해 뒀다가(hb_cpn_code) 게임을 시작하고 첫 가이드를 하나 끝내면 저절로 넣음.
// 쿠폰 만들기·보기: supabase/coupon.sql 맨 아래.
import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { INP } from '../sys/input.js';
import { ICONS } from '../draw/sprites.js';
import { iconURL } from '../draw/sprite.js';
import { FOODS, HAIRS, ITEMS, RARITY, SLOTNAME } from '../core/data.js';
import { CPN_KINDS, cpnApply, cpnNorm, cpnOk } from '../core/coupon.js';
import { G } from '../core/state.js';
import { SAVEKEY, loadGame } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { itemURL } from '../draw/render.js';
import { itA } from '../ui/itemcard.js';
import { toast } from '../ui/dialog.js';
import { cosPic, renderMenu } from '../ui/menu.js';
import { costumeOf, cosName } from '../core/costume.js';
import { showTitle } from '../ui/lobby.js';
import { SB, esc, pvErr, sbInit } from '../net/pvp.js';
import { cloudSync } from '../net/cloud.js';
import { fmtGold } from '../net/rank.js';
import { ACH_BY, achTag } from './achv.js';
import { jellyLoad } from './jelly.js';
import { packGrant } from './pack.js';
import { tt } from '../sys/i18n.js';

ICONS.coupon = ['KKKKKKKKKKKKKKK', 'KQQQQQQQQKWWWWK', 'KQRRQRRQQQWRRWK', 'KQRRRRRQQKWWWWK', 'KKQRRRQQQQWRRKK', 'KKQQRQQQQKWWWKK', 'KQQQQQQQQQWRRWK', 'KQQQQQQQQKWWWWK', 'KKKKKKKKKKKKKKK'];
const CODE_KEY = 'hb_cpn_code', WAIT_KEY = 'hb_cpn_wait';
const CPN = { busy: false, paused: false };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { } return ''; };
const cpnPd = () => G.pd || loadGame();

// ---------- 창 ----------
function cpnDom() {
  if ($('#cpn')) return;
  const d = document.createElement('div'); d.id = 'cpn'; d.className = 'ovl'; d.hidden = true;
  d.innerHTML = `<div class="panel cpnpanel"><div class="mhead rkhead"><b>${tt('features/coupon.1')}</b><button class="xbtn" data-cpn="close" aria-label="${tt('features/coupon.2')}">✕</button></div><div id="cpnBody"></div></div>`;
  document.body.appendChild(d);
  d.addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-cpn]'); if (!b) return; if (b.getAttribute('data-cpn') === 'close') cpnClose(); else cpnUse($('#cpnIn').value); });
  d.addEventListener('keydown', e => { if (/** @type {KeyboardEvent} */ (e).key === 'Enter' && $('#cpnIn')) cpnUse($('#cpnIn').value); });
}
function cpnShow() { cpnDom(); if (G.state === 'play') { G.state = 'menu'; CPN.paused = true; INP.atk = false; } $('#cpn').hidden = false; }
function cpnClose() {
  $('#cpn').hidden = true; if (CPN.paused && G.state === 'menu' && $('#menu').hidden) G.state = 'play'; CPN.paused = false;
  if (G.state === 'title' && !$('#title').hidden) showTitle(); else if (!$('#menu').hidden) renderMenu();
}
const cpnMsg = (t, bad) => { const m = $('#cpnMsg'); if (m) { m.textContent = t; m.className = bad ? 'bad' : ''; } };
export function cpnOpen(code = '') {
  if (FORCE_EASY) return; cpnShow(); const pd = cpnPd(), got = Object.entries((pd && pd.cpn) || {}).sort((a, b) => b[1] - a[1]);
  $('#cpnBody').innerHTML = `<img class="cpnic" src="${iconURL('cpn', ICONS.coupon)}" alt=""><p class="cpnlead">${tt('features/coupon.3')}</p>`
    + `<div class="cpnrow"><input id="cpnIn" type="text" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${tt('features/coupon.4')}"><button class="btn pk" data-cpn="go" id="cpnGo">${tt('features/coupon.5')}</button></div><p id="cpnMsg"></p>`
    + (got.length ? `<div class="cpngot"><b>${tt('features/coupon.6')}</b>${got.map(([c, t]) => `<span data-raw>${esc(c)}<small>${new Date(t).toLocaleDateString()}</small></span>`).join('')}</div>` : '');
  $('#cpnIn').value = code; if (!code) setTimeout(() => { if (!$('#cpn').hidden && $('#cpnIn')) $('#cpnIn').focus(); }, 60); sfx('select');
}

// ---------- 보상 카드 ----------
const ic = (k, big = '') => `<img src="${iconURL('i_' + k, ICONS[k])}" alt=""${big}>`;
function cpnCard(o, i) {
  const n = o.n, N = (n || 0).toLocaleString(); let img = '', t = '', s = '', rar = -1, at = '';
  if (o.k === 'gold') { img = ic('gcoin'); t = fmtGold(n) + 'G'; s = tt('features/coupon.7'); }
  else if (o.k === 'stones') { img = ic('stone'); t = tt('features/coupon.8', { N }); s = tt('features/coupon.9'); }
  else if (o.k === 'auto') { img = ic('alarm'); t = tt('features/coupon.10', { N }); s = tt('features/coupon.11'); }
  else if (o.k === 'lv') { img = ic('bolt'); t = tt('features/coupon.12', { N }); s = `Lv.${o.to}`; }
  else if (o.k === 'aw') { img = ic('bolt'); t = tt('features/coupon.13', { N }); s = `★${o.to}`; }
  else if (o.k === 'sp') { img = ic('bolt'); t = `+${N}`; s = tt('features/coupon.14'); }
  else if (o.k === 'food') { const f = FOODS[o.id]; img = `<img src="${iconURL('f_' + o.id, ICONS[f.icon])}" alt="">`; t = tt('features/coupon.8', { N }); s = f.name; }
  else if (o.k === 'item') { const it = ITEMS[o.id]; at = itA(o.id); img = `<img src="${itemURL(o.id)}" alt="">`; rar = it.rar; t = it.name + (o.enh ? ' +' + o.enh : '') + (n > 1 ? ' ×' + n : ''); s = `${RARITY[it.rar]} · ${SLOTNAME[it.slot]}`; }
  else if (o.k === 'look') { const c = costumeOf(o.id); img = cosPic(c.who, c.k, 1); t = cosName(c.k); s = tt('features/coupon.41'); }
  else if (o.k === 'items') { img = ic('chest'); rar = o.rar; t = tt('features/coupon.16', { v1: RARITY[o.rar] }); s = tt('features/coupon.8', { N }); }
  else if (o.k === 'hair') { const h = HAIRS.find(x => x.k === o.id); img = `<i class="cpnhair" style="background:linear-gradient(135deg,${h.h} 45%,${h.H} 55%)"></i>`; t = h.name; s = tt('features/coupon.17'); }
  else if (o.k === 'title') { img = ic('trophy'); t = ''; s = tt('features/coupon.18'); }
  else if (o.k === 'stamp') { img = ic('stamp9'); t = tt('features/coupon.8', { N }); s = tt('features/coupon.19'); }
  else if (o.k === 'dg') { img = ic('swords'); t = tt('features/coupon.20', { N }); s = tt('features/coupon.21'); }
  else if (o.k === 'walk') { img = ic('stamp9'); t = tt('features/coupon.20', { N }); s = tt('features/coupon.22'); }
  else if (o.k === 'pack') { img = ic('gift'); t = n === 1 ? tt('features/coupon.23') : tt('features/coupon.24'); s = tt('features/coupon.25'); }
  else if (o.k === 'jelly') { img = ic('jelly'); t = tt('features/coupon.8', { N }); s = tt('features/coupon.42'); }
  else if (o.k === 'bxp') { img = ic('boostx'); t = tt('features/coupon.8', { N }); s = tt('features/coupon.43'); }
  else if (o.k === 'bgold') { img = ic('boostg'); t = tt('features/coupon.8', { N }); s = tt('features/coupon.44'); }
  else if (o.k === 'bat') { img = ic('battery'); t = tt('features/coupon.8', { N }); s = tt('features/coupon.45'); }
  return `<div class="cpnc${rar >= 0 ? ' r' + rar : ''}"${at} style="animation-delay:${Math.min(i, 12) * 0.09}s">${img}<b>${o.k === 'title' ? achTag(o.id) : esc(t)}</b><small>${esc(s)}</small></div>`;
}
function cpnResult(name, cards) {
  cpnShow(); $('#cpnBody').innerHTML = `<p class="cpnlead ok"><b>${esc(name)}</b>${tt('features/coupon.26')}</p><div class="cpngrid${cards.length === 1 ? ' one' : ''}">${cards.map(cpnCard).join('')}</div><button class="btn pk cpnok" data-cpn="close">${tt('features/coupon.27')}</button>`;
  sfx('lvl');
}

// ---------- 넣기 ----------
function cpnWhy(d) {
  const w = d && d.reason;
  if (w === 'none') return tt('features/coupon.28');
  if (w === 'used') return tt('features/coupon.29');
  if (w === 'full') return tt('features/coupon.30');
  if (w === 'end') return tt('features/coupon.31');
  if (w === 'soon') return tt('features/coupon.32');
  if (w === 'lv') return tt('features/coupon.33', { lv: d.lv });
  if (w === 'old') return tt('features/coupon.34');
  if (w === 'slow') return tt('features/coupon.35');
  if (w === 'update') return tt('features/coupon.36');
  return tt('features/coupon.37');
}
/** 서버가 준 쿠폰들을 세이브에 넣음 (이미 넣은 코드는 건너뜀) → 넣은 개수 */
async function cpnGive(list) {
  const pd = cpnPd(); if (!pd) return 0; let cards = /** @type {any[]} */ ([]), names = /** @type {string[]} */ ([]);
  for (const c of list) {
    if ((pd.cpn || {})[c.code]) continue;
    if (!Array.isArray(c.rewards) || !c.rewards.every(r => cpnOk(r) && (r.k !== 'title' || ACH_BY[r.id]))) { cpnMsg(cpnWhy({ reason: 'update' }), true); toast(cpnWhy({ reason: 'update' }), 'warn'); continue; } // 예전 판 — 새로고침하면 hb_coupon_pending 으로 다시 받음
    cards = cards.concat(cpnApply(pd, c.rewards, n => packGrant(pd, n))); (pd.cpn = pd.cpn || {})[c.code] = Date.now(); names.push(c.name);
  }
  if (!names.length) return 0;
  try { localStorage.setItem(SAVEKEY, JSON.stringify(pd)); } catch (e) { }
  if (G.pd === pd) calcStats();
  cpnResult(names.join(' · '), cards); if (cards.some(c => c.k === 'jelly')) jellyLoad();
  if (await cloudSync(true)) ls(WAIT_KEY, '');
  return names.length;
}
export async function cpnUse(raw, auto = false) {
  const code = cpnNorm(raw); if (CPN.busy || FORCE_EASY) return; if (code.length < 2) { cpnMsg(tt('features/coupon.38'), true); return; }
  const pd = cpnPd();
  if (!pd) { ls(CODE_KEY, code); cpnMsg(tt('features/coupon.39')); sfx('ding'); return; }
  if ((pd.cpn || {})[code]) { ls(CODE_KEY, ''); cpnMsg(cpnWhy({ reason: 'used' }), true); return; }
  CPN.busy = true; const b = $('#cpnGo'); if (b) b.disabled = true; cpnMsg(tt('features/coupon.40'));
  try {
    await sbInit(); if (!(await cloudSync(true))) throw new Error('save');
    ls(WAIT_KEY, '1');
    const { data, error } = await SB.rpc('hb_coupon_use', { p_code: code, p_kinds: CPN_KINDS }); if (error) throw error;
    ls(CODE_KEY, '');
    if (data && data.ok) await cpnGive([data]);
    else { ls(WAIT_KEY, ''); if (auto) toast(cpnWhy(data), 'warn'); else { cpnMsg(cpnWhy(data), true); sfx('warn'); } }
  } catch (e) { const m = String(e && e.message) === 'save' ? cpnWhy(null) : pvErr(e); if (!auto) cpnMsg(m, true); }
  finally { CPN.busy = false; const g = $('#cpnGo'); if (g) g.disabled = false; }
}
/** 받다가 끊긴 쿠폰이 있으면 다시 받음 */
async function cpnResume() {
  if (!ls(WAIT_KEY) || CPN.busy || !cpnPd()) return; CPN.busy = true;
  try { await sbInit(); await cloudSync(true); const { data, error } = await SB.rpc('hb_coupon_pending', { p_kinds: CPN_KINDS }); if (error) throw error; if (Array.isArray(data) && data.length) await cpnGive(data); else ls(WAIT_KEY, ''); }
  catch (e) { } finally { CPN.busy = false; }
}
/** 싸우는 중이 아닌 보통 스테이지에서만 저절로 넣음 (대결·던전 화면을 막지 않게) */
const cpnCalm = () => G.state === 'play' && !G.pvp && !G.raid && !G.tower && !G.dboss && !G.walk && !G.plaza && !G.inf && !G.boss && !!G.pd && (G.pd.guide || 0) >= 1;
export function cpnBoot() {
  if (FORCE_EASY) return;
  let c = ''; try { const q = new URLSearchParams(location.search); c = cpnNorm(q.get('c')); if (q.has('c')) { q.delete('c'); const s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); } } catch (e) { }
  if (c.length >= 2) ls(CODE_KEY, c);
  if (c.length >= 2 && cpnPd()) setTimeout(() => { if (G.state === 'title') cpnOpen(c); }, 900);
  setTimeout(cpnResume, 2600);
  let last = 0; setInterval(() => { try { const code = ls(CODE_KEY); if (code && !CPN.busy && cpnCalm() && Date.now() - last > 60000) { last = Date.now(); cpnUse(code, true); } } catch (e) { } }, 1500);
}
