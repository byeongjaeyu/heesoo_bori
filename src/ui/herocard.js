// ===================== 희수 정보 창 (12/25 사용자 「랭킹에서 캐릭터 클릭하면 캐릭터 현황이나 착용한 장비·스킬·직업 볼 수 있는 창 · 광장에서 다른 사람 클릭해도」) =====================
// 랭킹 줄·광장 접속자 목록은 data-hero="사용자 번호" 만 붙이면 끝(heroA), 광장에 서 있는 희수는 net/plaza.js plazaHit 이 heroOpen 을 부름.
// 보이는 값은 모두 랭킹 스냅샷(hb_fighters.snap)에서 — 자세한 것은 snap.det(core/detail.js, 남이 보낸 값이라 readDet 로만 읽음).
import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { BOOK_ALL, BSLOTS, EQ_SETS, ITEMS, SKILLS, SKILL_EVO, SKILL_EVO2, SLOTNAME, SLOTS } from '../core/data.js';
import { chKeys } from '../core/chapter.js';
import { G } from '../core/state.js';
import { FATE } from '../core/enhance.js';
import { JOB3, JOBS, JOB_FORM, JOB_SK } from '../core/job.js';
import { readDet } from '../core/detail.js';
import { SAND, sandGrName } from '../core/sand.js';
import { ICONS } from '../draw/sprites.js';
import { iconURL } from '../draw/sprite.js';
import { itemURL } from '../draw/render.js';
import { itA } from './itemcard.js';
import { jobTag } from '../features/job.js';
import { achTag } from '../features/achv.js';
import { PV, SB, esc, sbInit } from '../net/pvp.js';
import { fighterURL } from '../net/rank.js';
import { trTag } from '../features/trait.js';
import { friendBtn, friendPeek } from '../net/friend.js';
import { guildTagHtml } from '../draw/guildart.js';
import { tt } from '../sys/i18n.js';

const HCARD = { u: '', row: /** @type {any} */ (null), sk: '', rows: /** @type {Record<string, any>} */ ({}) };
/** 누르면 이 희수 정보가 뜨게 하는 속성 (f = hb_fighters 한 줄) */
export function heroA(f) { if (!f || !f.user_id) return ''; HCARD.rows[f.user_id] = f; return ` data-hero="${esc(f.user_id)}"`; }

const hcSec = (t, h) => `<section class="hcs"><h4>${t}</h4>${h}</section>`;
const hcPct = v => Math.round(v * 1000) / 10 + '%';

function hcGear(D) {
  const cell = sl => { const g = D.gear[sl]; if (!g) return `<div class="hcq none"><em>${SLOTNAME[sl]}</em></div>`; const it = ITEMS[g.id], rar = g.f ? FATE.rar : it.rar;
    return `<div class="hcq q${rar}"${itA(g.id, { e: g.e, l: g.l, f: g.f ? 1 : 0, r: { lines: g.r } })}><em>${SLOTNAME[sl]}</em>${g.e ? `<u>+${g.e}</u>` : ''}<img src="${itemURL(g.id)}" alt=""><b class="r${rar}">${esc(it.name)}</b>${g.r.length ? `<i>${g.r.map(l => `<s class="g${l.g}"></s>`).join('')}</i>` : ''}</div>`; };
  const on = new Set(Object.values(D.gear).map(g => g.id)), sets = EQ_SETS.map(S => ({ S, n: S.ids.filter(id => on.has(id)).length })).filter(o => o.n >= o.S.tiers[0][0]).sort((a, b) => b.n - a.n);
  return `<div class="hcgrid">${[...SLOTS, ...(D.bori ? BSLOTS : [])].map(cell).join('')}</div>`
    + (sets.length ? `<div class="hcsets">${sets.map(o => `<span>${esc(o.S.name)} <b>${o.n}/${o.S.ids.length}</b></span>`).join('')}</div>` : '')
    + (D.full ? '' : tt('ui/herocard.1'));
}
/** 스킬 하나: 이름·그림·설명 — 직업이 있으면 직업 기술, 없으면 공용(진화했으면 진화형) */
function hcSkill(D, job, id) {
  const s = SKILLS[id], l = D.sk[id] || 0, E = SKILL_EVO[id], ev = !!E && D.ev(E.ch), F = job && JOB_FORM[job][id];
  if (F) return { name: F.name, icon: F.icon, l, max: s.max, ev, txt: F.desc(l, ev) + (ev ? ' · ' + F.ex : '') + (JOB3[id] && D.ev(JOB3[id].ch) ? tt('ui/herocard.52', { name: JOB3[id][job].name }) : '') };
  const X = ev && !D.off(id) ? (SKILL_EVO2[id] && D.ev(SKILL_EVO2[id].ch) ? SKILL_EVO2[id] : E) : null, q = X || s;
  return { name: q.name, icon: q.icon, l, max: s.max, ev: !!X, txt: q.desc(l) };
}
function hcSkills(D, job) {
  const J = job && JOBS[job], S = job && JOB_SK[job], L = Object.keys(D.sk).map(id => ({ id, who: SKILLS[id].who, ...hcSkill(D, job, id), up: job ? trTag(job, id, D.u[id]) : null }));
  const X = S ? [{ id: 'jsk', who: 'h', name: S.sk, icon: J.icon, l: 0, max: 0, ev: false, txt: S.skTxt, tag: tt('ui/herocard.2'), up: trTag(job, 'job', D.u.job) }, { id: 'jsys', who: 'h', name: S.sys, icon: J.icon, l: 0, max: 0, ev: false, txt: S.sysTxt, tag: tt('ui/herocard.3'), up: null }] : [];
  const all = [...L.filter(o => o.who === 'h'), ...X, ...(D.bori ? L.filter(o => o.who === 'b') : [])], sel = all.find(o => o.id === HCARD.sk);
  const head = J ? `<div class="hcjob" style="--jc:${J.color}"><img src="${iconURL('sk_' + J.icon, ICONS[J.icon])}" alt=""><div><b>${J.full}</b><small>${J.flavor}</small></div></div>` : tt('ui/herocard.4');
  if (!all.length) return head + tt('ui/herocard.5');
  const cell = o => `<button class="${o.id === HCARD.sk ? 'on ' : ''}${o.who === 'b' ? 'bo' : ''}" data-hc="sk" data-v="${o.id}"><img src="${iconURL('sk_' + o.icon, ICONS[o.icon])}" alt=""><span><b>${o.name}</b><small>${o.max ? `Lv.${o.l}${o.l >= o.max ? ' MAX' : ''}${o.ev ? tt('ui/herocard.6') : ''}` : /** @type {any} */ (o).tag}</small>${o.up ? `<small class="trtag" style="--tc:${o.up.col}">${o.up.t}</small>` : ''}</span></button>`;
  const L2 = all.map(cell); if (sel) L2.splice(Math.min(L2.length, (all.indexOf(sel) | 1) + 1), 0, `<p class="hcsd"><b>${sel.name}</b> ${sel.txt}${sel.up ? `<br><b style="color:${sel.up.col}">${sel.up.t}</b> ${sel.up.d}` : ''}</p>`); // 설명은 누른 칸 바로 아래 줄에
  return head + `<div class="hcsk">${L2.join('')}</div>` + (sel ? '' : tt('ui/herocard.7'));
}
function hcRec(D, f) {
  const R = D.r, L = /** @type {[string, string][]} */ ([]), add = (k, v, on = 1) => { if (on) L.push([k, String(v)]); };
  if (f.rating != null) add(tt('ui/herocard.8'), tt('ui/herocard.9', { v1: (Number(f.rating) || 0).toLocaleString(), v2: Number(f.wins) || 0, v3: Number(f.losses) || 0 }));
  add(tt('ui/herocard.10'), tt('ui/herocard.11', { ch: R.ch, length: chKeys().length }), R.ch); add(tt('ui/herocard.12'), tt('ui/herocard.13', { v1: R.lp.toLocaleString() }), R.lp); add(tt('ui/herocard.14'), tt('ui/herocard.15', { tw: R.tw }), R.tw); add(tt('ui/herocard.16'), tt('ui/herocard.17', { v1: R.dg.toLocaleString(), dk: R.dk }), R.dg);
  add(tt('ui/herocard.49'), tt('ui/herocard.50', { hd: R.hd }), R.hd); add(tt('ui/herocard.51'), sandGrName(Math.min(SAND.grade.length, R.sg) - 1), R.sg); add(tt('ui/herocard.18'), `${R.bk} / ${BOOK_ALL.length}`, R.bk); add(tt('ui/herocard.19'), tt('ui/herocard.20', { v1: R.cd / 10 }), R.cd); add(tt('ui/herocard.21'), tt('ui/herocard.22', { hu: R.hu }), R.hu); add(tt('ui/herocard.23'), tt('ui/herocard.24', { st: R.st }), R.st); add(tt('ui/herocard.25'), tt('ui/herocard.26', { v1: R.kl.toLocaleString() }), R.kl); add(tt('ui/herocard.27'), tt('ui/herocard.28', { wk: R.wk }), R.wk); add(tt('ui/herocard.29'), tt('ui/herocard.30', { achN: D.achN }), D.achN);
  return `<div class="hcrec">${L.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
}
/** f = hb_fighters 한 줄 (광장에서 아직 못 받았으면 보이는 것만), st = 'load' 불러오는 중 · 'fail' 못 불러옴 */
function hcRender(f, st = '') {
  HCARD.row = f; const s = f.snap || {}, D = readDet(s), job = Object.prototype.hasOwnProperty.call(JOBS, s.job) ? s.job : null, mine = f.user_id === PV.uid, me = !mine && PV.me && PV.me.power, pw = Number(f.power) || 0;
  let h = `<div class="hcst" style="--jc:${job ? JOBS[job].color : '#d98ab4'}"><div class="hcpic"><img src="${fighterURL(s, 6)}" alt=""></div><div class="hcwho"><div class="hctags">${achTag(s.ttl)}${jobTag(job)}</div><b class="hcnm">${esc(f.nickname)}</b><span class="hclv">Lv.${D.lv}${D.aw ? ` <i>★${D.aw.toLocaleString()}</i>` : ''}</span>${guildTagHtml(f.guild, esc)}`
    + (pw ? tt('ui/herocard.48', { v1: pw.toLocaleString(), v2: me ? tt('ui/herocard.31', { v1: pw > me ? 'up' : 'dn', v2: (Math.round(pw / me * 100) / 100).toLocaleString() }) : '' }) : '') + '</div></div>' + (mine ? '' : `<div id="hcFr" data-u="${esc(f.user_id)}">${friendBtn(f.user_id)}</div>`);
  if (st) h += `<p class="hcnote mid">${st === 'load' ? tt('ui/herocard.32') : tt('ui/herocard.33')}</p>`;
  else {
    const S = /** @type {[string, string][]} */ ([[tt('ui/herocard.34'), D.atk.toLocaleString()], [tt('ui/herocard.35'), D.hp.toLocaleString()], [tt('ui/herocard.36'), D.def.toLocaleString()], [tt('ui/herocard.37'), hcPct(D.crit)], [tt('ui/herocard.38'), hcPct(D.cd)], ...(D.bm > 1 ? [[tt('ui/herocard.39'), '+' + hcPct(D.bm - 1)]] : []), ...(D.skm > 1 ? [[tt('ui/herocard.40'), '+' + hcPct(D.skm - 1)]] : []), [tt('ui/herocard.41'), hcPct(D.spd)]]);
    h += hcSec(tt('ui/herocard.42'), `<div class="itst">${S.map(([k, v]) => `<span>${k}<b>${v}</b></span>`).join('')}</div>`) + hcSec(tt('ui/herocard.43'), hcGear(D)) + hcSec(tt('ui/herocard.44'), hcSkills(D, job)) + hcSec(tt('ui/herocard.45'), hcRec(D, f));
  }
  $('#hcBody').innerHTML = h;
}
/** 전투력 순위 (랭킹 1위 = 1) */
async function hcRankLoad(f) {
  const { count, error } = await SB.from('hb_fighters').select('user_id', { count: 'exact', head: true }).eq('played', true).gt('power', Number(f.power) || 0); const el = $('#hcRank');
  if (!error && el && HCARD.u === f.user_id && count != null) { el.hidden = false; el.textContent = tt('ui/herocard.46', { v1: count + 1 }); }
}
/** 열기. u = 사용자 번호 — 랭킹에서 막 받은 줄이 있으면 그걸로, 광장이면 서버에서 다시 받음 */
export async function heroOpen(u) {
  const W = $('#hcard'), o = G.plaza && G.plaza.others[u], c = HCARD.rows[u]; if (!W || !u) return; HCARD.u = u; HCARD.sk = '';
  const seen = c || (o ? { user_id: u, nickname: o.nick, power: 0, snap: { ...o.snap, lv: o.lv, aw: o.aw, bori: false } } : null); if (!seen) return; sfx('select'); W.hidden = false; hcRender(seen, c ? '' : 'load'); $('#hcBody').scrollTop = 0;
  friendPeek();
  try {
    await sbInit(); let f = c;
    if (!c || o) { const { data, error } = await SB.from('hb_fighters').select('user_id,nickname,snap,power,rating,wins,losses,guild').eq('user_id', u).maybeSingle(); if (error || !data) throw new Error('none'); if (HCARD.u !== u || W.hidden) return; f = HCARD.rows[u] = data; hcRender(f); }
    await hcRankLoad(f);
  } catch (e) { if (HCARD.u === u && !c) hcRender(seen, 'fail'); }
}
export function heroClose() { const W = $('#hcard'); if (W) W.hidden = true; HCARD.u = ''; }
export function heroBoot() {
  const W = document.createElement('div'); W.id = 'hcard'; W.className = 'ovl'; W.hidden = true;
  W.innerHTML = tt('ui/herocard.47'); document.body.appendChild(W);
  W.addEventListener('click', e => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-hc]'), k = b && b.getAttribute('data-hc'); if (e.target === W || k === 'x') { sfx('select'); heroClose(); return; }
    if (k === 'sk' && b) { const v = String(b.getAttribute('data-v')), B = $('#hcBody'), y = B.scrollTop, r = $('#hcRank'), t = r && !r.hidden ? r.textContent : ''; HCARD.sk = HCARD.sk === v ? '' : v; sfx('select'); hcRender(HCARD.row); B.scrollTop = y; if (t) { $('#hcRank').hidden = false; $('#hcRank').textContent = t; } }
  });
  document.addEventListener('click', e => { const t = e.target instanceof Element ? e.target.closest('[data-hero]') : null; if (t) heroOpen(String(t.getAttribute('data-hero'))); });
  window.addEventListener('keydown', e => { const it = $('#itd'); if (e.key !== 'Escape' || W.hidden || (it && !it.hidden)) return; e.preventDefault(); e.stopImmediatePropagation(); heroClose(); }, true);
}
