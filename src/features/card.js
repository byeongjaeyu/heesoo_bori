// ===================== 몬스터 카드 — 화면 (12/23, 규칙은 core/card.js) =====================
// 메뉴 성장 「카드」 탭(cardTabHtml, 클릭 data-m="card" data-c=…): 카드로 오른 공격력 · 카드 팩 · 곧 오를 카드 · 앨범(장마다) · 「공격력 올리는 길」.
// 필드: 카드가 나오면 몬스터 자리에서 카드가 빙글 돌며 희수에게(fx 'mcard'), 새 카드·별이 오르면 알림, 보스 카드는 화면 위 큰 카드(#cardpop, 눌러도 게임을 안 막음).
import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { on } from '../core/events.js';
import { BOOK_SETS, ITEMS, MONS, SLOTNAME, ZONES } from '../core/data.js';
import { CARD, cardAtk, cardBuy, cardChName, cardDef, cardList, cardMax, cardMet, cardN, cardNext, cardOdds, cardOfSet, cardOpen, cardPacks, cardPool, cardPrice, cardSetLv, cardSets, cardStar, cardSync, cardUnit } from '../core/card.js';
import { DUNGEONS } from '../core/chapter.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { bookStats, calcStats } from '../core/items.js';
import { BRK_MAX } from '../core/enhance.js';
import { awkLv, towerAura, towerBest } from '../core/progress.js';
import { REF_GRADE, REF_OPT, refLineN, refOf } from '../core/refine.js';
import { JOBS } from '../core/job.js';
import { addText } from '../play/player.js';
import { monFaceURL } from '../ui/common.js';
import { esc } from '../net/pvp.js';
import { toast } from '../ui/dialog.js';
import { MTAB, renderMenu } from '../ui/menu.js';
import { fmtGold } from '../net/rank.js';
import { GUIDE_DONE } from './guide.js';
import { tt } from '../sys/i18n.js';

const CV = { ch: -1, sel: /** @type {string|null} */ (null), ways: false, got: /** @type {any[]} */ ([]), flip: 0, guard: 0 };
/** 0.01% 단위 → 「0.15」 */
const cardPct = u => (Math.round(u) / 100).toString();
const cardPctF = f => (Math.round(f * 1000) / 10).toString();
const CARD_KIND = { m: tt('features/card.1'), b: tt('features/card.2'), d: tt('features/card.3') };
const cardStars = n => `<i class="mcst">${[1, 2, 3, 4, 5].map(i => `<u${i <= n ? ' class="on"' : ''}>★</u>`).join('')}</i>`;
/** 카드 한 장 그림. o.star 별 · o.lock 아직 못 만남 */
export function cardHtml(id, o = {}) {
  const d = /** @type {any} */ (cardDef(id)), m = MONS[id], s = o.star == null ? cardStar(G.pd, id) : o.star;
  return `<span class="mc k${d.k} s${s}${o.lock ? ' lock' : ''}${s ? '' : ' none'}"><img src="${monFaceURL(m.spr, d.k !== 'm')}" alt=""><b>${o.lock ? '???' : esc(m.name)}</b>${cardStars(s)}</span>`;
}
/** 어디서 나오는지 */
function cardWhere(d) { return d.dg ? DUNGEONS[d.dg].region + tt('features/card.4') : `${ZONES[d.z].sub} · ${ZONES[d.z].name}`; }

// ---------- 필드 ----------
on('card', (r, e) => {
  const pd = G.pd, m = MONS[r.id], boss = r.k !== 'm', quiet = (pd.guide || 0) < GUIDE_DONE;
  if (G.fx) G.fx.push({ k: 'mcard', x: e.x, y: e.y - Math.min(e.h, 40) / 2, spr: m.spr, kind: r.k, t: 0, dur: boss ? 1.5 : 1.1 });
  if (!r.up) { addText(e.x, e.y - e.h - 12, tt('features/card.5', { n: r.n, v1: CARD.need[r.star] }), 'mana'); return; }
  if (quiet) return; sfx('coin');
  if (boss || r.star === 5) cardPop(r); else toast(tt('features/card.48', { v1: r.first ? tt('features/card.6') : tt('features/card.7') + r.star + '!', name: m.name, gain: r.gain }), 'item mcardt');
});
let cardPopT = /** @type {any} */ (0);
/** 화면 위 큰 카드 (보스 카드·★5) — 누를 필요 없이 저절로 사라짐 */
function cardPop(r) {
  let el = $('#cardpop'); if (!el) { el = document.createElement('div'); el.id = 'cardpop'; document.body.appendChild(el); }
  el.innerHTML = tt('features/card.49', { v1: cardHtml(r.id, { star: r.star }), v2: r.first ? tt('features/card.8') : tt('features/card.9', { star: r.star }), gain: r.gain });
  el.className = ''; el.hidden = false; void el.offsetWidth; el.className = 'on'; clearTimeout(cardPopT); cardPopT = setTimeout(() => { el.hidden = true; }, 2600);
}

// ---------- 공격력 올리는 길 ----------
/** 공격력을 올릴 수 있는 곳들: 지금 얼마나 했고 얼마나 남았는지. go = 바로 가는 메뉴 탭 */
export function atkWays(pd) {
  const en = sl => (pd.enh || {})[pd.eq[sl]] || 0, W = ['weapon', 'glove'], itOf = sl => ITEMS[pd.eq[sl]];
  const rl = W.map(sl => { const it = itOf(sl), r = refOf(pd, pd.eq[sl]); return { n: it && !it.start ? refLineN(it) : 0, v: r ? r.lines.filter(l => l.k === 'atkP').reduce((a, l) => a + l.v, 0) : 0 }; });
  const O = REF_OPT.atkP, top = O.lo + (O.hi - O.lo) * REF_GRADE[3].b, ref = rl.reduce((a, r) => a + r.v, 0), refTop = 6 * top;
  const bk = bookStats(pd), bs = BOOK_SETS.filter(s => s.mul), bd = bs.filter(s => bk.done[s.k]).length;
  const tb = towerBest(pd), ta = towerAura(pd), ca = cardAtk(pd), cm = cardMax(), aw = awkLv('atk'), jb = JOBS[pd.job || ''];
  return [
    { n: tt('features/card.10'), s: W.map(sl => `${SLOTNAME[sl]} +${en(sl)}`).join(' · ') + ` / +${BRK_MAX}`, f: (en('weapon') + en('glove')) / (2 * BRK_MAX), go: 'equip' },
    { n: tt('features/card.11'), s: tt('features/card.12', { v1: cardPctF(ca), v2: cardPctF(cm) }), f: ca / cm, go: '' },
    { n: tt('features/card.13'), s: tt('features/card.14', { v1: Math.round(ref * 10) / 10, v2: Math.round(refTop) }), f: ref / refTop, go: 'equip' },
    { n: tt('features/card.15'), s: tt('features/card.16', { bd, length: bs.length }), f: bd / bs.length, go: 'book' },
    { n: tt('features/card.17'), s: tt('features/card.50', { aw, v1: pd.ap ? tt('features/card.18', { ap: pd.ap }) : '' }), f: Math.min(1, aw / 300), go: 'skill' },
    { n: tt('features/card.19'), s: tt('features/card.20', { v1: cardPctF(ta), v2: (Math.floor(tb / 10) + 1) * 10 }), f: (tb % 10) / 10, go: '' },
    { n: tt('features/card.21'), s: jb ? tt('features/card.22', { name: jb.name }) : tt('features/card.23'), f: jb ? 1 : 0, go: 'job' }
  ];
}
const cardWaysHtml = pd => tt('features/card.51', { v1: CV.ways ? ' open' : '', v2: G.st.atk.toLocaleString(), v3: CV.ways ? '▲' : '▼', v4: CV.ways ? `<div class="mcwl">${atkWays(pd).map(w => `<div class="mcw"><div><b>${w.n}</b><small>${w.s}</small><i class="mcg"><i style="width:${Math.round(Math.min(1, w.f) * 100)}%"></i></i></div>${w.go ? tt('features/card.24', { go: w.go }) : ''}</div>`).join('')}</div>` : '' });

// ---------- 카드 탭 ----------
const cardSetName = c => c ? tt('features/card.25', { c }) : tt('features/card.26');
/** 처음 열 때 보여 줄 장: 지금 하는 장 */
const cardChNow = pd => pd.chap && cardSets().includes(pd.chap) ? pd.chap : 1;
function cardPackHtml(pd) {
  const n = cardPacks(pd), c = pd.card || {}, pr = cardPrice(pd), left = CARD.pack.price.length - (c.buy || 0), none = !cardPool(pd).length;
  return tt('features/card.52', { n, v1: none ? tt('features/card.27') : tt('features/card.28'), v2: n && !none ? '' : ' disabled' })
    + tt('features/card.53', { left, v1: pr ? tt('features/card.29', { v1: pd.gold >= pr && !none ? '' : ' disabled', v2: fmtGold(pr) }) : tt('features/card.30') });
}
function cardNextHtml(pd) {
  const L = cardNext(pd, 3); if (!L.length) return '';
  return tt('features/card.54', { v1: L.map(x => tt('features/card.31', { id: x.o.id, v1: monFaceURL(MONS[x.o.id].spr, x.o.k !== 'm'), v2: esc(MONS[x.o.id].name), star: x.star, left: x.left, v3: cardWhere(x.o), v4: cardPct(x.gain) })).join('') });
}
function cardDetHtml(pd, id) {
  const d = /** @type {any} */ (cardDef(id)), m = MONS[id], n = cardN(pd, id), s = cardStar(pd, id), met = cardMet(pd, d), q = cardOdds(pd, id);
  const tiers = CARD.atk[d.k].map((u, i) => `<i class="${i < s ? 'on' : i === s ? 'nx' : ''}">★${i + 1} +${cardPct(u)}%</i>`).join('');
  return `<div class="mcdet"><div class="mcdt"><b>${met ? esc(m.name) : tt('features/card.32')}</b><small>${CARD_KIND[d.k]} · ${cardWhere(d)}</small></div><div class="mctr">${tiers}</div>${!q ? tt('features/card.33') : tt('features/card.55', { v1: s + 1, v2: CARD.need[s] - n, v3: Math.round(q.miss / q.cap * 100), v4: (q.cap - q.miss).toLocaleString(), v5: d.k === 'd' ? tt('features/card.34') : tt('features/card.35'), v6: cardPctF(q.p) })}</div>`;
}
function cardAlbumHtml(pd) {
  const c = CV.ch, L = cardOfSet(c), lv = cardSetLv(pd, c), cols = 4, at = L.findIndex(o => o.id === CV.sel), end = at < 0 ? -1 : Math.min(L.length, (Math.floor(at / cols) + 1) * cols) - 1;
  const chips = cardSets().map(k => { const l = cardOfSet(k), h = l.filter(o => cardN(pd, o.id)).length; return `<button class="mcch${k === c ? ' on' : ''}" data-m="card" data-c="ch" data-v="${k}"><b>${cardSetName(k)}</b><small>${h}/${l.length}</small></button>`; }).join('');
  let h = tt('features/card.56', { chips, v1: c ? cardChName(c) : tt('features/card.36'), v2: CARD.set.map(([s, u], i) => tt('features/card.37', { v1: i < lv ? 'on' : '', s, v2: cardPct(u) })).join('') });
  L.forEach((o, i) => {
    const n = cardN(pd, o.id), s = cardStar(pd, o.id), a = s ? CARD.need[s - 1] : 0, b = CARD.need[s];
    h += `<button class="mcb${o.id === CV.sel ? ' sel' : ''}" data-m="card" data-c="sel" data-v="${o.id}">${cardHtml(o.id, { star: s, lock: !cardMet(pd, o) })}<i class="mcg"><i style="width:${b ? Math.round((n - a) / (b - a) * 100) : 100}%"></i></i><small>${b ? `${n}/${b}` : tt('features/card.38')}</small></button>`;
    if (i === end) h += cardDetHtml(pd, CV.sel);
  });
  return h + '</div>';
}
export function cardTabHtml() {
  const pd = G.pd; cardSync(pd); if (CV.ch < 0) CV.ch = cardChNow(pd);
  const ca = cardAtk(pd), cm = cardMax(), L = cardList(), have = L.filter(o => cardN(pd, o.id)).length, five = L.filter(o => cardStar(pd, o.id) === 5).length;
  return tt('features/card.39', { v1: cardPctF(ca), v2: Math.max(ca ? 1 : 0, Math.round(ca / cm * 100)), have, length: L.length, five, v3: cardPctF(cm) })
    + cardPackHtml(pd) + cardWaysHtml(pd) + cardNextHtml(pd) + cardAlbumHtml(pd);
}
export function cardClick(c, v) {
  const pd = G.pd;
  if (c === 'ways') { CV.ways = !CV.ways; sfx('select'); renderMenu(); }
  else if (c === 'ch') { CV.ch = +v; CV.sel = null; sfx('select'); renderMenu(); }
  else if (c === 'sel') { CV.sel = CV.sel === v ? null : v; sfx('select'); renderMenu(); }
  else if (c === 'go') { CV.ch = /** @type {any} */ (cardDef(v)).ch; CV.sel = v; sfx('select'); renderMenu(); const el = $('#mbody .mcdet'); if (el) el.scrollIntoView({ block: 'center' }); }
  else if (c === 'buy') { if (cardBuy(pd)) { saveGame(); sfx('coin'); renderMenu(); } else { sfx('hurt'); toast(tt('features/card.40'), 'warn'); } }
  else if (c === 'open') cardPackOpen();
}

// ---------- 팩 뜯기 ----------
function cpkDom() {
  let el = $('#cpk'); if (el) return el; el = document.createElement('div'); el.id = 'cpk'; el.hidden = true; document.body.appendChild(el);
  el.addEventListener('click', e => { const t = /** @type {any} */ (e.target).closest('[data-ck]'); if (!t) { cpkFlip(true); return; } if (Date.now() < CV.guard) return; const k = t.dataset.ck; if (k === 'more') cardPackOpen(); else if (k === 'buy') { if (cardBuy(G.pd)) cardPackOpen(); else { sfx('hurt'); toast(tt('features/card.40'), 'warn'); } } else cpkClose(); });
  return el;
}
function cpkClose() { $('#cpk').hidden = true; CV.got = []; if (!$('#menu').hidden && MTAB === 'card') renderMenu(); }
/** 결과를 먼저 저장하고(중간에 꺼도 그대로) 한 장씩 뒤집어 보여 줌 */
export function cardPackOpen() {
  const got = cardOpen(G.pd); if (!got) { toast(tt('features/card.41'), 'sub'); return; }
  calcStats(); saveGame(); CV.got = got; CV.flip = 0; const el = cpkDom(); el.hidden = false; sfx('open');
  el.innerHTML = `<div class="cpkin"><div class="cpkc">${got.map(r => `<div class="cpk1 k${r.k}"><div class="cpkf"><i class="cpkb"></i>${cardHtml(r.id, { star: r.star })}</div><small>${r.first ? '<em>NEW</em>' : r.up ? `★${r.from} → ★${r.star}` : tt('features/card.42', { n: r.n, v1: CARD.need[r.star] })}</small></div>`).join('')}</div><p class="cpks"></p><div class="cpkr"></div></div>`;
  for (let i = 0; i < got.length; i++) setTimeout(() => { if (CV.got === got) cpkFlip(false, i); }, 450 + i * 420);
}
function cpkFlip(all, i = 0) {
  const got = CV.got, L = document.querySelectorAll('#cpk .cpk1'); if (!got.length || CV.flip >= got.length) return;
  L.forEach((el, k) => { if ((all || k <= i) && !el.classList.contains('open')) { el.classList.add('open'); CV.flip++; sfx(got[k].k === 'd' || got[k].star === 5 ? 'myth' : got[k].k === 'b' ? 'lvl' : 'coin'); } });
  if (CV.flip < got.length) return; CV.guard = Date.now() + 350;
  const pd = G.pd, sum = got.reduce((a, r) => a + r.gain, 0), n = cardPacks(pd), pr = cardPrice(pd), ok = cardPool(pd).length;
  $('#cpk .cpks').innerHTML = sum > 0 ? tt('features/card.43', { v1: Math.round(sum * 100) / 100 }) : tt('features/card.44');
  $('#cpk .cpkr').innerHTML = (ok && n ? tt('features/card.45', { n }) : ok && pr && pd.gold >= pr ? tt('features/card.46', { v1: fmtGold(pr) }) : '') + tt('features/card.47');
}
