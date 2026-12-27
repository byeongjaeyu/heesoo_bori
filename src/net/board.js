// ===================== 베타 게시판 (11/30, 서버 supabase/board.sql) =====================
// 로비 「소셜」 시트 「베타 게시판」 #tBoard → #board. 버그·개선·기타 글 쓰기(500자, 레벨·스테이지·기기 정보 자동 첨부), 공감, 내 글 삭제.
// 운영자 답변은 SQL 로 (supabase/board.sql 맨 위). 내 글에 새 답변이 달리면 로비 소셜 탭·게시판 줄에 점(boardBadge).

import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { loadGame } from '../core/save.js';
import { curZone } from '../core/chapter.js';
import { toast } from '../ui/dialog.js';
import { confirmBox } from '../ui/menu.js';
import { SB, esc, pvErr, sbInit } from './pvp.js';
import { badClean } from './plaza.js';
import { tt } from '../sys/i18n.js';

export const BOARD_MAX = 500, BOARD_SEEN = 'hb_board_seen';
const BD = { tab: '', list: /** @type {any[]} */ ([]), more: false, write: false, kind: 'bug', busy: false, err: '', draft: '' };
const KINDS = [['bug', tt('net/board.1')], ['idea', tt('net/board.2')], ['etc', tt('net/board.3')]];
const kindName = k => (KINDS.find(x => x[0] === k) || KINDS[2])[1];
const STATUS = { new: tt('net/board.4'), seen: tt('net/board.5'), fixed: tt('net/board.6'), wont: tt('net/board.7') };
const BD_ERR = { len: tt('net/board.8'), rate: tt('net/board.9'), kind: tt('net/board.10'), not_found: tt('net/board.11'), nick: tt('net/board.41') };
export function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return tt('net/board.12'); if (s < 3600) return Math.floor(s / 60) + tt('net/board.13'); if (s < 86400) return Math.floor(s / 3600) + tt('net/board.14');
  return Math.floor(s / 86400) + tt('net/board.15');
}

function boardEl() {
  let el = $('#board'); if (el) return el;
  el = document.createElement('div'); el.id = 'board'; el.className = 'ovl'; el.hidden = true;
  el.innerHTML = tt('net/board.16')
    + `<div class="auctabs bdtabs">${[['', tt('net/board.17')], ['bug', tt('net/board.1')], ['idea', tt('net/board.2')], ['mine', tt('net/board.18')]].map(([k, n]) => `<button class="btn sm" data-bd-tab="${k}">${n}</button>`).join('')}</div>`
    + `<div id="bdBody"></div></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', boardClick); el.addEventListener('input', e => { const t = /** @type {HTMLTextAreaElement} */ (e.target); if (t.id === 'bdText') { BD.draft = t.value; const c = $('#bdCnt'); if (c) c.textContent = t.value.length + ' / ' + BOARD_MAX; } });
  return el;
}
export async function boardOpen() {
  if (FORCE_EASY) return; boardEl().hidden = false; BD.write = false; BD.err = '';
  try { localStorage.setItem(BOARD_SEEN, new Date().toISOString()); } catch (e) { }
  boardDot(0); boardLoad();
}
export function boardClose() { const el = $('#board'); if (el) el.hidden = true; }
async function boardLoad(more = false) {
  const body = $('#bdBody'); if (!more) { body.innerHTML = tt('net/board.19'); BD.list = []; }
  for (const b of document.querySelectorAll('[data-bd-tab]')) b.classList.toggle('on', b.getAttribute('data-bd-tab') === BD.tab);
  try {
    await sbInit();
    const before = more && BD.list.length ? BD.list[BD.list.length - 1].id : null;
    const { data, error } = await SB.rpc('hb_post_list', { p_kind: BD.tab === 'mine' ? '' : BD.tab, p_mine: BD.tab === 'mine', p_before: before }); if (error) throw error;
    const rows = Array.isArray(data) ? data : []; BD.list = BD.list.concat(rows); BD.more = rows.length >= 30; BD.err = '';
  } catch (e) { BD.err = tt('net/board.20') + pvErr(e); }
  boardRender();
}
function postHtml(p) {
  return `<div class="bdpost${p.mine ? ' mine' : ''}" data-id="${p.id}"><div class="bdtop"><i class="bdk ${esc(p.kind)}">${kindName(p.kind)}</i><i class="bds ${esc(p.status)}">${STATUS[p.status] || ''}</i>`
    + `<span>${p.nick ? esc(p.nick) : tt('net/board.21')}${p.mine ? tt('net/board.22') : ''} · ${ago(p.at)}</span></div>`
    + `<div class="bdtext" data-raw>${esc(p.body)}</div>`
    + (p.reply ? tt('net/board.23', { v1: p.replied_at ? ` · ${ago(p.replied_at)}` : '', v2: esc(p.reply) }) : '')
    + tt('net/board.24', { v1: p.liked ? ' on' : '', id: p.id, v2: p.likes || 0 })
    + (p.mine ? tt('net/board.25', { id: p.id }) : '') + '</div></div>';
}
function boardRender() {
  const body = $('#bdBody'); if (!body) return;
  if (BD.write) {
    body.innerHTML = tt('net/board.26', { v1: KINDS.map(([k, n]) => `<button class="aucchip${BD.kind === k ? ' on' : ''}" data-bd="kind" data-v="${k}">${n}</button>`).join('') })
      + tt('net/board.40', { BOARD_MAX, v1: BD.kind === 'bug' ? tt('net/board.27') : tt('net/board.28'), v2: esc(BD.draft) })
      + tt('net/board.29', { length: BD.draft.length, BOARD_MAX })
      + (BD.err ? `<p class="bderr">${esc(BD.err)}</p>` : '')
      + tt('net/board.30', { v1: BD.busy ? 'disabled' : '' });
    return;
  }
  body.innerHTML = tt('net/board.31')
    + (BD.err ? `<p class="bderr">${esc(BD.err)}</p>` : '')
    + (BD.list.length ? BD.list.map(postHtml).join('') : BD.err ? '' : `<p class="bdnote">${BD.tab === 'mine' ? tt('net/board.32') : tt('net/board.33')}</p>`)
    + (BD.more ? tt('net/board.34') : '');
}
function boardMeta() {
  const pd = G.pd || loadGame(); const m = { ed: FORCE_EASY ? 'onetouch' : 'main', w: innerWidth, h: innerHeight, ua: navigator.userAgent.slice(0, 180), st: G.state || '' };
  if (pd) Object.assign(m, { lv: pd.lv, aw: pd.aw || 0, job: pd.job || '', ch: pd.chap || 1, z: curZone(pd), cl: pd.cleared || 0 });
  try { m.lang = localStorage.getItem('hb_lang') || ''; } catch (e) { }
  return m;
}
async function boardSend() {
  const t = badClean(String(BD.draft || '').trim()); if (t.length < 2) { BD.err = BD_ERR.len; boardRender(); return; }
  BD.busy = true; boardRender();
  try {
    await sbInit(); const { data, error } = await SB.rpc('hb_post_write', { p_kind: BD.kind, p_body: t.slice(0, BOARD_MAX), p_meta: boardMeta() }); if (error) throw error;
    if (!data || !data.ok) { BD.err = BD_ERR[data && data.reason] || tt('net/board.35'); BD.busy = false; boardRender(); return; }
    BD.busy = false; BD.write = false; BD.draft = ''; BD.err = ''; sfx('lvl'); toast(tt('net/board.36'), 'lvl'); BD.tab = 'mine'; boardLoad();
  } catch (e) { BD.busy = false; BD.err = tt('net/board.37') + pvErr(e); boardRender(); }
}
async function boardClick(e) {
  const t = /** @type {HTMLElement} */ (e.target); if (t.id === 'board') return boardClose();
  const tb = t.closest('[data-bd-tab]'); if (tb) { BD.tab = tb.getAttribute('data-bd-tab'); BD.write = false; sfx('select'); return boardLoad(); }
  const b = t.closest('[data-bd]'); if (!b) return; const a = b.getAttribute('data-bd'), v = b.getAttribute('data-v');
  if (a === 'close') return boardClose();
  if (a === 'write') { BD.write = true; BD.err = ''; sfx('select'); boardRender(); const ta = $('#bdText'); if (ta) ta.focus(); return; }
  if (a === 'cancel') { BD.write = false; BD.err = ''; return boardRender(); }
  if (a === 'kind') { BD.kind = v; BD.draft = (/** @type {HTMLTextAreaElement} */ ($('#bdText')) || { value: BD.draft }).value; return boardRender(); }
  if (a === 'send') return boardSend();
  if (a === 'more') return boardLoad(true);
  if (a === 'like') {
    try { const { data, error } = await SB.rpc('hb_post_like', { p_id: +v }); if (error) throw error; if (!data || !data.ok) return toast(BD_ERR[data && data.reason] || tt('net/board.38'), 'warn');
      const p = BD.list.find(x => x.id === +v); if (p) Object.assign(p, { likes: data.likes, liked: data.liked }); sfx('select'); boardRender(); } catch (err) { toast(pvErr(err), 'warn'); }
    return;
  }
  if (a === 'del') {
    confirmBox(tt('net/board.39'), async () => {
      try { const { error } = await SB.rpc('hb_post_delete', { p_id: +v }); if (error) throw error; BD.list = BD.list.filter(x => x.id !== +v); boardRender(); } catch (err) { toast(pvErr(err), 'warn'); }
    });
  }
}
/** 로비: 내 글에 새 답변이 있으면 소셜 탭·게시판 줄에 점 */
function boardDot(n) { for (const el of document.querySelectorAll('#tnav [data-nav="soc"], #tBoard')) el.classList.toggle('bddot', n > 0); }
export async function boardBadge() {
  if (FORCE_EASY) return;
  try { let since = null; try { since = localStorage.getItem(BOARD_SEEN); } catch (e) { }
    await sbInit(); const { data, error } = await SB.rpc('hb_post_news', { p_since: since }); if (!error) boardDot(+data || 0); } catch (e) { }
}
