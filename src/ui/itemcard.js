// ===================== 장비 상세 창 (12/25 사용자 「템 아이콘 한번 클릭하면 템 상세 — 템 아이콘 뜨는 곳 전부」) =====================
// 장비 그림이 나오는 곳에 itA(장비) 속성만 붙이면 끝: 누르면 #itd 창이 뜸 (문서 전체에서 한 번에 받음, 그 아래 버튼은 안 눌림).
// 가방 격자·위 부위 칸은 원래 누르는 일이 따로 있어서(고르기) 안 붙임 — 가방은 바로 아래 상세(.invdet)가 이 창 노릇을 하고, 부위 칸은 한 번 더 누르면 뜸.
import { $ } from '../sys/dom.js';
import { tt } from '../sys/i18n.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { loadGame, ILV_BONUS } from '../core/save.js';
import { EQ_SETS, ITEMS, RARITY, SLOTNAME, defOf } from '../core/data.js';
import { eqSetN, keysOf, ownsDef, tierTxt, wornSet } from '../core/items.js';
import { ENH_FX, FATE, enhCap, enhTop, isFate, rarOf } from '../core/enhance.js';
import { refLineTxt } from '../core/refine.js';
import { huntAt, whereOf } from '../core/loot.js';
import { huntOpen } from '../core/hunt.js';
import { zoneCh } from '../core/chapter.js';
import { ICONS } from '../draw/sprites.js';
import { iconURL } from '../draw/sprite.js';
import { itemURL } from '../draw/render.js';
import { esc } from '../net/pvp.js';
import { bagShow, closeMenu, cmpHtml, statStr, wornKey } from './menu.js';
import { huntWin } from './hunt.js';

/** 장비 그림에 붙이는 속성. x 없음 = 이 종류(내가 가졌으면 내 것) · { k: 1 } = 내 가방의 바로 이 장비 키 · { e, l, r, f } = 남의 장비(강화·레벨·재련·운명) */
export const itA = (id, x) => ` data-it="${id}"${x ? ` data-itx="${encodeURIComponent(JSON.stringify(x))}"` : ''}`;
const ITD_TMP = '#view';
/** 「사냥터 보기」 버튼 — 로비에서만, 열린 사냥터 중 가장 뒤 장으로 */
function huntBtn(pd, id) { const L = pd && (G.state === 'title' || G.state === 'lobbyMenu') ? huntAt(id).filter(z => huntOpen(pd, z)) : []; return L.length ? tt('ui/itemcard.21', { c: zoneCh(L[L.length - 1]) }) : ''; }
const itSec = (t, h) => `<div class="itsec"><h4>${t}</h4>${h}</div>`;

function itdHtml(/** @type {SaveData|null} */ pd, id, x) {
  const def = defOf(id), it = ITEMS[def], other = !!x && !x.k; let key = '';
  const worn = pd ? wornKey(pd, it.slot) : null, enOf = k => ((pd && pd.enh) || {})[k] || 0;
  if (pd && !other) key = x ? id : keysOf(pd, def).sort((a, b) => +(b === worn) - +(a === worn) || enOf(b) - enOf(a))[0] || '';
  const mine = !!key, tmp = def + ITD_TMP; if (!mine) key = tmp;
  // 남의 장비·아직 없는 장비는 잠깐 가짜 키로 넣어 놓고 같은 계산을 씀 (끝나면 지움)
  if (pd && !mine) { const o = x || {}; (pd.enh = pd.enh || {})[tmp] = o.e || 0; (pd.ilv = pd.ilv || {})[tmp] = o.l || 0; if (o.r && o.r.lines) (pd.ref = pd.ref || {})[tmp] = o.r; if (o.f) (pd.fate = pd.fate || {})[tmp] = 1; }
  try {
    const en = mine || !pd ? enOf(key) : (x && x.e) || 0, lv = pd ? (pd.ilv || {})[key] || 0 : (x && x.l) || 0, ref = pd ? (pd.ref || {})[key] : x && x.r, fate = pd ? isFate(pd, key) : !!(x && x.f), rar = pd ? rarOf(pd, key) : it.rar, n = pd ? keysOf(pd, def).length : 0;
    const tag = (t, c = '') => `<i${c ? ` class="${c}"` : ''}>${t}</i>`;
    const state = other ? '' : mine && key === worn ? tag(tt('ui/itemcard.1'), 'on') : n ? tag(n > 1 ? tt('ui/itemcard.2', { n }) : tt('ui/itemcard.3'), 'own') : tag(tt('ui/itemcard.4'), 'no');
    let h = `<div class="ittop"><span class="itic q${rar}"><img src="${def === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(def)}" alt=""></span><div><b class="itnm r${rar}">${esc(it.name)}${en ? ' +' + en : ''}</b><div class="ittags">${tag(RARITY[rar])}${tag(SLOTNAME[it.slot])}${lv ? tag('Lv.' + lv) : ''}${state}</div></div></div>`;
    if (it.desc) h += `<p class="itdesc">${it.desc}</p>`;
    // 능력치
    const L = (it.bori ? tt('ui/itemcard.5', { v1: Math.round(it.bdmg * 100) }) : statStr(it)).split(' · ').map(s => { const m = s.match(/^(.*) (\S+)$/); return `<span>${m ? `${m[1]}<b>${m[2]}</b>` : s}</span>`; }).join('');
    let more = ''; const line = (t, s) => { more += `<p class="itl"><b>${t}</b><span>${s}</span></p>`; };
    if (fate) line(tt('ui/itemcard.6'), tt('ui/itemcard.7', { v1: Math.round((FATE.mul - 1) * 100) }));
    if (lv) line(tt('ui/itemcard.8', { lv }), tt('ui/itemcard.7', { v1: Math.round(ILV_BONUS * 100 * lv) }));
    if (en) line(tt('ui/itemcard.9', { en }), ENH_FX[it.slot].txt(en));
    if (ref && ref.lines && ref.lines.length) line(tt('ui/itemcard.10'), ref.lines.map(l => `<i class="g${l.g}">${refLineTxt(l)}</i>`).join(''));
    if (!it.start) more += tt('ui/itemcard.11', { v1: enhTop(key) });
    h += itSec(tt('ui/itemcard.12'), `<div class="itst">${L}</div>${more}`);
    // 지금 낀 것과 비교
    if (pd && worn && key !== worn && !it.quest && !it.job && (!it.bori || pd.boriJoined)) {
      const top = enOf(worn), to = Math.min(top, enhCap(key)), plan = !mine && !other && to > 0;
      h += itSec(tt('ui/itemcard.13', { v1: esc(ITEMS[worn].name), v2: top ? ' +' + top : '' }), (plan ? tt('ui/itemcard.14', { to }) : '') + cmpHtml(pd, key, worn, plan ? to : undefined));
    }
    // 세트
    const on = pd ? wornSet(pd) : new Set();
    for (const S of EQ_SETS) if (S.ids.includes(def)) { const k = pd ? eqSetN(pd, S, on) : 0;
      h += itSec(tt('ui/itemcard.15', { v1: esc(S.name), k, length: S.ids.length }), `<div class="itset">${S.ids.map(q => `<span class="${on.has(q) ? 'w' : pd && ownsDef(pd, q) ? 'h' : 'x'}${q === def ? ' me' : ''}"${itA(q)} title="${esc(ITEMS[q].name)}"><img src="${itemURL(q)}" alt=""></span>`).join('')}</div>${S.tiers.map(t => `<i class="eqtier${k >= t[0] ? ' on' : ''}">${tierTxt(t)}</i>`).join('')}`); }
    h += itSec(tt('ui/itemcard.16'), `<ul class="itwh">${whereOf(def).map(w => `<li>${esc(w)}</li>`).join('')}</ul>` + huntBtn(pd, def));
    return { h, key: mine ? key : '' };
  } finally { if (pd) for (const m of [pd.enh, pd.ilv, pd.ref, pd.fate]) if (m) delete m[tmp]; }
}

/** 창 열기. act = 이 그림이 들어 있던 버튼의 원래 할 일 { t: 글, f: 할 일 } */
export function itdOpen(id, x, act) {
  if (!ITEMS[defOf(id)]) return; let el = $('#itd');
  if (!el) {
    el = document.createElement('div'); el.id = 'itd'; el.className = 'ovl'; el.hidden = true;
    el.innerHTML = tt('ui/itemcard.17');
    document.body.appendChild(el);
    el.addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-itd]'); if (e.target === el || (b && b.getAttribute('data-itd') === 'x')) { sfx('select'); itdClose(); return; } if (b && b.getAttribute('data-itd') === 'hunt') { sfx('select'); itdClose(); if (G.state === 'lobbyMenu') closeMenu(); huntWin(Number(b.getAttribute('data-v'))); } });
  }
  // 로비 창(경매장 등)에선 G.pd 가 없을 수 있음 → 저장된 세이브로 잠깐 계산
  const had = G.pd, pd = had || loadGame(); let R; try { if (!had) G.pd = pd; R = itdHtml(pd, id, x); } finally { if (!had) G.pd = had; }
  const bag = !act && R.key && had && !IS_V2 && !$('#menu').hidden && !document.querySelector(`#eqgrid .invc.sel[data-v="${R.key}"]`);
  const b = $('#itdBody'); b.innerHTML = R.h + (act ? `<button class="btn pk itgo" data-itd="act">${act.t}</button>` : bag ? tt('ui/itemcard.18') : '');
  const go = /** @type {HTMLElement|null} */ (b.querySelector('.itgo')); if (go) go.onclick = () => { itdClose(); if (act) act.f(); else { sfx('select'); bagShow(R.key); } };
  el.hidden = false; b.scrollTop = 0; sfx('select');
}
export function itdClose() { const el = $('#itd'); if (el) el.hidden = true; }
export function itdBoot() {
  document.addEventListener('click', e => {
    const t = e.target instanceof Element ? /** @type {HTMLElement|null} */ (e.target.closest('[data-it]')) : null; if (!t) return;
    e.preventDefault(); e.stopPropagation(); let x; try { x = t.dataset.itx ? JSON.parse(decodeURIComponent(t.dataset.itx)) : undefined; } catch (er) { }
    const b = /** @type {HTMLElement|null} */ (t.closest('.xcitem')); // 1:1 교환: 그림 = 상세, 이름 = 고르기
    itdOpen(t.dataset.it, x, b ? { t: b.classList.contains('on') ? tt('ui/itemcard.19') : tt('ui/itemcard.20'), f: () => b.click() } : undefined);
  }, true);
  window.addEventListener('keydown', e => { const el = $('#itd'); if (e.key !== 'Escape' || !el || el.hidden) return; e.preventDefault(); e.stopImmediatePropagation(); itdClose(); }, true);
}
