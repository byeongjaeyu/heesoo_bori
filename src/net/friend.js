// ===================== 친구 (12/27 사용자 「친구시스템도만들어줘」, 규칙 core/friend.js · 그림 draw/friendart.js · 서버 supabase/friend.sql + fn/hb_friend_*) =====================
// 로비 「소셜」 #tFriend → #friend: 친구 | 찾기, 친구를 누르면 둘만의 방(돗자리 그림 · 우정 · 쪽지). 희수 정보 창(ui/herocard.js)에서도 신청·방으로.
// 하루 한 번 하트(받은 친구 강화석) → 둘이 보낸 것을 더한 만큼 우정 레벨 → 둘 다 강화석 + 동료로 데려오면 더 세게(net/buddy.js).
// 진짜 값은 서버에만. 세이브 pd.fr 은 업적용 사본(가장 높았던 값). 광장에 있는 동안은 어느 마을인지 1분마다 알려서(friendHere) 친구가 놀러 올 수 있음.
import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { clamp } from '../core/util.js';
import { G } from '../core/state.js';
import { loadGame } from '../core/save.js';
import { FRIEND, FRIEND_MAX, buddyMulOf, friendLv, friendStep } from '../core/friend.js';
import { ICONS } from '../draw/sprites.js';
import { iconURL, sprBlit } from '../draw/sprite.js';
import { FONT } from '../draw/render.js';
import { FSH, FSW, friendAir, friendBase, friendHeart } from '../draw/friendart.js';
import { toast } from '../ui/dialog.js';
import { confirmBox, enhFx } from '../ui/menu.js';
import { heroA, heroClose, heroOpen } from '../ui/herocard.js';
import { PV, SB, esc, pvErr, pvpNickBox, rpcSafe, sbInit } from './pvp.js';
import { RK, claimGifts, fighterSpr, fighterURL } from './rank.js';
import { tradeWithPd } from './trade.js';
import { ago } from './board.js';
import { guildInvite, guildSync } from './guild.js';
import { PLAZA_REG, plazaGo, plazaOpen, plazaPing } from './plaza.js';
import { jobTag } from '../features/job.js';
import { LANG, tt } from '../sys/i18n.js';

const FERR = /** @type {Record<string, string>} */ ({ auth: tt('net/friend.1'), nick: tt('net/friend.2'), none: tt('net/friend.3'), self: tt('net/friend.4'), in: tt('net/friend.5'), max: tt('net/friend.6', { max: FRIEND.max }), full: tt('net/friend.7'),
  asks: tt('net/friend.8', { asks: FRIEND.asks }), cool: tt('net/friend.9'), gone: tt('net/friend.10'), done: tt('net/friend.11'), off: tt('net/friend.12'), ban: tt('net/friend.13'), len: tt('net/friend.14'), fast: tt('net/friend.15') });
/** 우정 레벨 이름 (0~5) */
const FNAME = [tt('net/friend.16'), tt('net/friend.17'), tt('net/friend.18'), tt('net/friend.19'), tt('net/friend.20'), tt('net/friend.21')];
const FR = { I: /** @type {any} */ (null), tab: 'list', u: '', busy: false, err: '', at: 0, fullAt: 0, msgs: /** @type {any[]} */ ([]), last: 0, poll: 0, more: false, T: 0, t0: 0, on: false, fly: /** @type {{ t: number, d: number }[]} */ ([]), hop: [-9, -9], me: /** @type {any} */ (null), fr: /** @type {any} */ (null), said: /** @type {Record<string, number>} */ ({}), n0: -1, hereT: 0, here: '', pingT: 0, dirty: false };
const fErr = d => FERR[d && d.reason] || tt('net/friend.22');
const fList = () => (FR.I && FR.I.list) || [], fOf = u => fList().find(f => f.user_id === u);
const heartURL = () => iconURL('heart', ICONS.heart);
const isOn = t => !!t && Date.now() - new Date(t).getTime() < 6e5;
/** 이 사람과의 우정 레벨 (친구가 아니면 -1) — 이름표·동료 창에서 */
export const friendLvOf = u => { const f = u && fOf(u); return f ? friendLv(f.pts) : -1; };
/** 이름 (친구면 앞에 작은 하트). name = 이미 esc 한 글 */
export const friendMark = (u, name) => friendLvOf(u) >= 0 ? `<bdi class="frn">${tt('net/friend.23', { v1: heartURL() })}${name}</bdi>` : name;
const hearts = l => tt('net/friend.24', { l, v1: Array.from({ length: FRIEND_MAX }, (_, i) => `<img${i < l ? '' : ' class="no"'} src="${heartURL()}" alt="">`).join('') });

// ---------- 서버 ----------
/** 부르고 답이 ok 면 돌려줌, 아니면 이유를 알려 주고 null */
async function fCall(name, args) {
  await sbInit(); const { data, error } = await SB.rpc(name, args || {}); if (error) throw error;
  if (!data || data.ok === false) { toast(fErr(data), 'warn'); return null; } return data;
}
/** 받은 값을 넣어 둠: 업적용 사본 · 새 신청과 쪽지 알림 */
function friendSet(I, full) {
  if (!I || I.ok === false) return; const old = FR.I; FR.I = full || !old ? I : { ...old, ...I, list: I.list.map(f => ({ ...(fOf(f.user_id) || {}), ...f })), asks: I.asks.map(a => ({ ...((old.asks || []).find(o => o.user_id === a.user_id) || {}), ...a })), out: old.out, rec: old.rec };
  if (full) { FR.fullAt = Date.now(); for (const f of [...(I.list || []), ...(I.asks || []), ...(I.out || []), ...(I.rec || [])]) heroA(f); }
  const n = fList().length, l = Math.max(0, ...fList().map(f => friendLv(f.pts))), pd = G.pd || loadGame(), o = (pd && pd.fr) || { n: 0, l: 0 }; if (pd && (n > o.n || l > o.l)) tradeWithPd(p => { p.fr = { n: Math.max(n, o.n), l: Math.max(l, o.l) }; });
  // 새로 온 것만 한 번 알림 (처음 켤 때 쌓여 있던 것도 한 줄)
  const el = $('#friend'), open = el && !el.hidden; for (const a of I.asks || []) if (!FR.said['a' + a.user_id]) { FR.said['a' + a.user_id] = 1; if (!open) toast(tt('net/friend.25', { nickname: a.nickname }), 'lvl'); }
  for (const f of I.list || []) { const k = 'm' + f.user_id; if (f.new > (FR.said[k] || 0) && !open) toast(tt('net/friend.26', { nickname: f.nickname, new: f.new }), 'sub'); FR.said[k] = f.new || 0; }
  friendBadge();
}
/** 접속할 때·게임 중 3분에 한 번 (net/rank.js rankSyncNow) */
export async function friendSync(force) {
  if (FORCE_EASY || (!force && Date.now() - FR.at < 180000)) return; FR.at = Date.now();
  const { data, error } = await SB.rpc('hb_friend_info', { p_full: false }); if (error || !data || data.ok === false || data.nick === false) return; friendSet(data, false);
}
/** 그림까지 다 받아 둠 (친구 창·동료 창·정보 창) */
export async function friendFull(age = 0) {
  if (FORCE_EASY || (FR.I && FR.I.rec && Date.now() - FR.fullAt < age)) return FR.I; await sbInit();
  const { data, error } = await SB.rpc('hb_friend_info', { p_full: true }); if (error) throw error; if (!data || data.ok === false) throw new Error(fErr(data)); if (data.nick === false) { FR.I = data; return data; } FR.at = Date.now(); friendSet(data, true); return FR.I;
}
const fNews = I => !!(I && I.nick && ((I.asks || []).length || (I.list || []).some(f => f.new)));
/** 받은 신청·안 읽은 쪽지가 있으면 소셜 탭·친구 줄에 점 */
export function friendBadge() { const on = fNews(FR.I); for (const el of [$('#tnav [data-nav="soc"]'), $('#tFriend')]) if (el) el.classList.toggle('frdot', on); }
/** 로비 소셜 시트의 친구 줄 글 */
export function friendRow() {
  const I = FR.I, L = fList(), on = L.filter(f => isOn(f.on)); if (!I || !L.length) return { sm: I && (I.asks || []).length ? tt('net/friend.27') : tt('net/friend.28'), tag: I && (I.asks || []).length ? tt('net/friend.29') + I.asks.length : '' };
  const m = L.reduce((a, f) => a + (f.new || 0), 0), h = L.filter(f => !f.sent).length;
  return { sm: on.length ? on.length > 1 ? tt('net/friend.30', { nickname: on[0].nickname, v1: on.length - 1 }) : tt('net/friend.31', { nickname: on[0].nickname }) : tt('net/friend.32', { length: L.length }), tag: (I.asks || []).length ? tt('net/friend.29') + I.asks.length : m ? tt('net/friend.33') + m : h ? tt('net/friend.34') + h : '' };
}
/** 광장에 있는 동안: 어느 마을인지 (바뀌면 바로, 그대로면 1분마다). '' = 나감 */
export function friendHere(rg) {
  if (FORCE_EASY || !SB || !fList().length) return; const t = Date.now(); if (rg === FR.here && t - FR.hereT < 60000) return; if (!rg && !FR.here) return; FR.here = rg; FR.hereT = t; rpcSafe('hb_friend_here', { p_place: rg || null });
}
/** 같은 광장의 친구가 신청·쪽지·하트를 보냈다고 알려 옴 → 바로 다시 받음 (15초에 한 번까지) */
export function friendPinged() { const t = Date.now(); if (t - FR.pingT < 15000) return; FR.pingT = t; friendSync(true).catch(() => { }); guildSync(true).catch(() => { }); }

// ---------- 창 ----------
function friendEl() {
  let el = $('#friend'); if (el) return el;
  el = document.createElement('div'); el.id = 'friend'; el.className = 'ovl'; el.hidden = true;
  el.innerHTML = tt('net/friend.35', { v1: tt('html.87') });
  document.body.appendChild(el); el.addEventListener('click', e => { if (e.target === el) friendClose(); else if (/** @type {HTMLElement} */ (e.target).classList.contains('fcv') && FR.u) heroOpen(FR.u); });
  el.addEventListener('keydown', e => { const id = /** @type {HTMLElement} */ (e.target).id; if (e.key !== 'Enter' || e.isComposing) return; if (id === 'frIn') { e.preventDefault(); friendSay(); } if (id === 'frQ') { e.preventDefault(); friendAskNick(); } });
  return el;
}
/** u = 이 친구의 방으로 바로 */
export function friendOpen(u) {
  if (FORCE_EASY) return; if (!loadGame() && !G.pd) { toast(tt('net/friend.36'), 'warn'); return; }
  friendEl().hidden = false; FR.err = ''; FR.more = false; FR.tab = 'list'; FR.u = ''; friendRender();
  friendFull().then(I => { if (u && fOf(u)) roomOpen(u); else { if (I.nick && !fList().length && !(I.asks || []).length) FR.tab = 'find'; friendRender(); } }).catch(e => { FR.err = tt('net/friend.37') + pvErr(e); friendRender(); });
}
export function friendClose() { const el = $('#friend'); if (el) el.hidden = true; FR.on = false; FR.u = ''; clearTimeout(FR.poll); friendBadge(); const r = $('#tFriend'); if (r) { const q = friendRow(), s = r.querySelector('small'), t = r.querySelector('.tget'); if (s) s.textContent = q.sm; if (t) { t.className = q.tag ? 'tget' : 'tget off'; t.textContent = q.tag || '›'; } } }
async function friendReload() { try { await friendFull(); FR.err = ''; } catch (e) { FR.err = tt('net/friend.37') + pvErr(e); } friendRender(); }
function friendRender() {
  const el = $('#friend'); if (!el || el.hidden) return; const I = FR.I, B = $('#frBody'), T = $('#frTabs'), y = B.scrollTop, f = FR.u && fOf(FR.u);
  /** @type {HTMLElement} */ (el.querySelector('.frbk')).hidden = !f; $('#frTitle').textContent = f ? f.nickname : tt('net/friend.38'); T.hidden = !!f || !I || !I.nick; FR.on = false;
  if (!T.hidden) T.innerHTML = [['list', tt('net/friend.38') + (fList().length ? ' ' + fList().length : '')], ['find', tt('net/friend.39')]].map(([k, n]) => `<button class="btn sm${FR.tab === k ? ' on' : ''}${k === 'list' && FR.tab !== 'list' && fNews(I) ? ' gnew' : ''}" data-fr="tab" data-v="${k}">${n}</button>`).join('');
  B.className = f ? 'frroom' : ''; if (FR.err) { B.innerHTML = `<p class="bdnote">${esc(FR.err)}</p>`; return; }
  if (!I || (I.nick && !I.rec)) { B.innerHTML = tt('net/friend.40'); return; }
  if (!I.nick) { B.innerHTML = tt('net/friend.41'); return; }
  if (f) { roomHtml(B, f); return; } B.innerHTML = FR.tab === 'find' ? findHtml(I) : listHtml2(I); B.scrollTop = y;
}
const who = (f, sub) => `<img src="${fighterURL(f.snap || {}, 3)}" alt=""><span><em>${jobTag((f.snap || {}).job)}${esc(f.nickname || '?')}</em>${sub}</span>`;
const lvTxt = f => `Lv.${(f.snap && f.snap.lv) || '?'}${f.snap && f.snap.aw ? ' ★' + f.snap.aw : ''}`;
const placeName = p => { const R = p && PLAZA_REG()[p]; return R ? R.name : ''; };
const state = f => placeName(f.place) ? `<small class="fron">${placeName(f.place)}</small>` : isOn(f.on) ? tt('net/friend.43') : `<small>${f.on ? ago(f.on) : ''}</small>`;
function listHtml2(I) {
  const L = [...fList()].sort((a, b) => Number(!!b.new) - Number(!!a.new) || Number(isOn(b.on)) - Number(isOn(a.on)) || b.pts - a.pts), n = L.filter(f => !f.sent).length;
  return ((I.asks || []).length ? tt('net/friend.44', { length: I.asks.length }) + I.asks.map(a => tt('net/friend.45', { v1: heroA(a), v2: who(a, `<small>${lvTxt(a)}</small>`), v3: esc(a.user_id) })).join('') : '')
    + (L.length ? tt('net/friend.86', { v1: n ? '' : ' disabled', v2: n ? tt('net/friend.46', { n }) : tt('net/friend.11'), heart: FRIEND.heart })
      + L.map(f => `<div class="gmem frow" data-fr="room" data-v="${esc(f.user_id)}"><div class="gmw">${who(f, state(f) + hearts(friendLv(f.pts)))}</div>${f.new ? `<u class="frnew">${f.new}</u>` : ''}<button class="frhb${f.sent ? ' done' : ''}" data-fr="heart" data-v="${esc(f.user_id)}"><img src="${heartURL()}" alt=""><small>${f.sent ? tt('net/friend.47') : f.got ? tt('net/friend.48') : tt('net/friend.49')}</small></button></div>`).join('')
      : tt('net/friend.50'));
}
function findHtml(I) {
  const row = (f, b) => `<div class="gmem"><div class="gmw"${heroA(f)}>${who(f, `<small>${lvTxt(f)}${f.on ? ' · ' + (isOn(f.on) ? tt('net/friend.51') : ago(f.on)) : ''}</small>`)}</div>${b}</div>`;
  return tt('net/friend.52')
    + ((I.out || []).length ? tt('net/friend.53', { length: I.out.length }) + I.out.map(f => row(f, tt('net/friend.54', { v1: esc(f.user_id) }))).join('') : '')
    + ((I.rec || []).length ? tt('net/friend.55') + I.rec.map(f => row(f, tt('net/friend.56', { v1: esc(f.user_id) }))).join('') : (I.out || []).length ? '' : tt('net/friend.57'));
}

// ---------- 둘만의 방 ----------
function roomOpen(u) {
  const f = fOf(u); if (!f) return; FR.u = u; FR.more = false; FR.msgs = []; FR.last = 0; FR.fly = f.got ? [{ t: FR.T + 0.5, d: -1 }] : []; FR.hop = [-9, -9]; FR.me = fighterSpr((PV.me && PV.me.snap) || {}); FR.fr = fighterSpr(f.snap || {}); friendRender(); friendTalk();
}
function roomTop(f) {
  const l = friendLv(f.pts), st = friendStep(f.pts), here = placeName(f.place), go = here && (G.state === 'title' || (G.plaza && G.plaza.rg !== f.place));
  return `<div class="glv"><div class="gxpb"><i style="width:${st ? Math.min(100, st[0] / st[1] * 100).toFixed(1) : 100}%"></i></div><p>${st ? tt('net/friend.58', { v1: st[1] - st[0], v2: FRIEND.gift[l], v3: Math.round(buddyMulOf(l + 1) * 100) }) : tt('net/friend.59', { v1: Math.round(buddyMulOf(l) * 100) })}</p></div>`
    + `<div class="frbt"><button class="btn${f.sent ? '' : ' pk'}" data-fr="heart" data-v="${esc(f.user_id)}"${f.sent ? ' disabled' : ''}>${f.sent ? tt('net/friend.60') : f.got ? tt('net/friend.61') : tt('net/friend.62')}</button>${go ? tt('net/friend.63') : tt('net/friend.64', { v1: heroA(f) })}<button class="gdots" data-fr="more" aria-label="…">⋯</button></div>`
    + (canInvite(f) ? `<button class="btn frgi${f.ginv ? '' : ' wh'}" data-fr="ginv"${f.ginv ? ' disabled' : ''}>${f.ginv ? tt('net/friend.87') : tt('net/friend.88')}</button>` : '')
    + (FR.more ? tt('net/friend.65') : '');
}
/** 나는 길드가 있고 친구는 없을 때 */
const canInvite = f => { const pd = G.pd || loadGame(); return !!(pd && pd.gd && !(f.guild && f.guild.i)); };
const roomTag = f => { const l = friendLv(f.pts); return tt('net/friend.66', { l, v1: FNAME[l] }); };
const roomState = f => placeName(f.place) ? tt('net/friend.67', { v1: placeName(f.place) }) : isOn(f.on) ? tt('net/friend.51') : f.on ? ago(f.on) : '';
function roomHtml(B, f) {
  if (!B.querySelector('.fcv')) { B.innerHTML = tt('net/friend.68', { v1: FSW * 3, v2: FSH * 3, len: FRIEND.len }); fTalkRender(true); }
  B.querySelector('.frtg').innerHTML = roomTag(f); const s = B.querySelector('.frst'); s.textContent = roomState(f); s.classList.toggle('on', isOn(f.on)); /** @type {HTMLElement} */ (s).hidden = !s.textContent; B.querySelector('.frtop').innerHTML = roomTop(f);
  FR.on = true; FR.t0 = 0; requestAnimationFrame(friendLoop);
}
function friendLoop(now) { if (!FR.on) return; requestAnimationFrame(friendLoop); if (FR.t0 && now - FR.t0 < 30) return; FR.T += FR.t0 ? Math.min(0.1, (now - FR.t0) / 1000) : 0; FR.t0 = now; friendDraw(); }
/** 방 그림 한 프레임 (e2e 도 부름) */
export function friendDraw() {
  const c = /** @type {HTMLCanvasElement} */ (document.querySelector('.fcv')), f = fOf(FR.u); if (!c || !f) { FR.on = false; return; }
  const k = clamp(Math.round(c.clientWidth * Math.min(3, window.devicePixelRatio || 1) / FSW), 2, 10); if (c.width !== FSW * k) { c.width = FSW * k; c.height = FSH * k; }
  const g = c.getContext('2d'), T = FR.T, l = friendLv(f.pts); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.drawImage(friendBase(l), 0, 0); friendAir(g, l, T);
  const P = [{ x: 64, s: FR.me, ph: 0, n: (PV.me && PV.me.nickname) || '', h: f.sent }, { x: 112, s: FR.fr, ph: 2.6, n: f.nickname, h: f.got }], Y = 78;
  for (let i = 0; i < 2; i++) {
    const p = P[i], q = T - FR.hop[i], up = q >= 0 && q < 1.1 ? Math.abs(Math.sin(q * 8.4)) * 8 * (1 - q / 1.1) : (T * 0.45 + p.ph) % 5 < 0.25 ? Math.sin(((T * 0.45 + p.ph) % 5) / 0.25 * Math.PI) * 2 : 0; if (!p.s) continue; const s = p.s.h[0], b = p.s.b, bx = i ? 92 : 73;
    g.globalAlpha = 0.28; g.fillStyle = '#000'; g.fillRect(p.x - 7, Y - 1, 14, 2); if (b) g.fillRect(bx + 1, Y + 3, 10, 2); g.globalAlpha = 1; sprBlit(g, s, Math.round(p.x - s.W / 2), Math.round(Y - s.H - up)); if (b) sprBlit(g, b, bx, Y + 5 - b.H - Math.round(q >= 0 && q < 1.1 ? Math.abs(Math.sin(q * 8.4 + 1)) * 4 * (1 - q / 1.1) : 0));
  }
  // 날아가는 하트: 1 = 내가 보냄, -1 = 친구가 보냄
  FR.fly = FR.fly.filter(o => { const q = (T - o.t) / 0.85; if (q < 0) return true; const a = o.d > 0 ? P[0].x : P[1].x, b = o.d > 0 ? P[1].x : P[0].x; if (q >= 1) { FR.hop[o.d > 0 ? 1 : 0] = T; return false; } friendHeart(g, a + (b - a) * q, 54 - Math.sin(q * Math.PI) * 22, 1 + Math.sin(q * Math.PI)); return true; });
  // 이름 + 오늘 보낸 하트
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = `bold ${Math.round(k * 5.2)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = k * 1.5; g.strokeStyle = '#2b1b24';
  for (const p of P) { const y = (Y - 26) * k, x = p.x * k, w = g.measureText(p.n).width; g.strokeText(p.n, x, y); g.fillStyle = '#ffffff'; g.fillText(p.n, x, y); if (p.h) { g.setTransform(k, 0, 0, k, 0, 0); friendHeart(g, p.x + w / 2 / k + 6, Y - 26.5 + Math.sin(T * 3 + p.ph) * 0.8, 1); g.setTransform(1, 0, 0, 1, 0, 0); } }
}

// ---------- 쪽지 ----------
async function friendTalk() {
  clearTimeout(FR.poll); const u = FR.u, el = $('#friend'); if (!u || !el || el.hidden) return;
  try {
    const { data, error } = await SB.rpc('hb_friend_talk', { p_user: u, p_after: FR.last }); if (FR.u !== u) return; const f = fOf(u);
    if (!error && data && data.ok === false) { toast(fErr(data), 'warn'); FR.u = ''; await friendReload(); return; }
    if (!error && data && f) { const L = data.list || [], got = data.got && !f.got; f.new = 0; FR.said['m' + u] = 0; if (got) { FR.fly.push({ t: FR.T, d: -1 }); sfx('ding'); } const ch = got || f.pts !== data.pts || f.place !== data.place; Object.assign(f, { got: data.got, pts: data.pts, place: data.place, on: data.on }); if (ch) friendRender(); if (L.length) { FR.msgs = FR.msgs.concat(L).slice(-150); FR.last = L[L.length - 1].id; } fTalkRender(!FR.msgs.length); }
  } catch (e) { }
  clearTimeout(FR.poll); FR.poll = /** @type {any} */ (setTimeout(friendTalk, document.hidden ? 20000 : 5000));
}
function fTalkRender(empty) {
  const el = $('#frTalk'), f = fOf(FR.u); if (!el || !f) return; const near = el.scrollHeight - el.scrollTop - el.clientHeight < 60; let day = '';
  el.innerHTML = FR.msgs.length ? FR.msgs.map(m => { const d = new Date(m.at), k = d.toDateString(), hd = k !== day ? `<p class="gday">${d.toLocaleDateString(LANG, { month: 'long', day: 'numeric' })}</p>` : '', me = m.u === PV.uid; day = k;
    return hd + (m.k === 'chat' ? `<div class="gmsg${me ? ' me' : ''}"><p data-raw>${esc(m.b)}</p><small>${d.toLocaleTimeString(LANG, { hour: 'numeric', minute: '2-digit' })}</small></div>` : `<p class="gsys">${m.k === 'lv' ? tt('net/friend.69', { v1: Number(m.b) || 1, v2: FNAME[clamp(Number(m.b) || 1, 0, FRIEND_MAX)] }) : tt('net/friend.70')}</p>`); }).join('') : empty ? '' : tt('net/friend.71');
  if (near || !el.dataset.b) { el.scrollTop = el.scrollHeight; if (FR.msgs.length) el.dataset.b = '1'; }
}
async function friendSay() {
  const i = /** @type {HTMLInputElement} */ ($('#frIn')), t = i ? i.value.trim() : '', u = FR.u; if (!t || !u || FR.busy) return; FR.busy = true;
  try { if (await fCall('hb_friend_say', { p_user: u, p_body: t })) { i.value = ''; sfx('select'); plazaPing(u); await friendTalk(); const el = $('#frTalk'); if (el) el.scrollTop = el.scrollHeight; } } catch (e) { toast(pvErr(e), 'warn'); } finally { FR.busy = false; }
}

// ---------- 희수 정보 창의 친구 버튼 ----------
export function friendBtn(u) {
  if (FORCE_EASY || !PV.me || !u || u === PV.uid) return ''; const I = FR.I || {}, f = fOf(u), has = L => (L || []).some(x => x.user_id === u);
  return f ? tt('net/friend.72', { v1: esc(u), v2: heartURL(), v3: friendLv(f.pts) }) : has(I.asks) ? tt('net/friend.73', { v1: esc(u) }) : has(I.out) ? tt('net/friend.74') : tt('net/friend.75', { v1: esc(u) });
}
function btnPaint() { const el = $('#hcFr'); if (el) el.innerHTML = friendBtn(String(el.getAttribute('data-u'))); }
/** 정보 창이 열릴 때: 친구 목록이 오래됐으면 새로 받아서 버튼을 고침 */
export function friendPeek() { if (!FORCE_EASY && PV.me) friendFull(60000).then(btnPaint).catch(() => { }); }

// ---------- 누르기 ----------
/** 바쁠 때 두 번 안 눌리게 감싸고, 끝나면 다시 그림 */
async function fRun(f) { if (FR.busy) return; FR.busy = true; try { await f(); } catch (e) { toast(pvErr(e), 'warn'); } finally { FR.busy = false; } friendRender(); friendBadge(); btnPaint(); }
async function ask(args) {
  const d = await fCall('hb_friend_ask', args); if (!d) return false; sfx(d.friend ? 'lvl' : 'ding'); toast(d.friend ? tt('net/friend.76', { nickname: d.nickname }) : tt('net/friend.77', { nickname: d.nickname }), d.friend ? 'lvl' : 'sub'); plazaPing(d.user_id); await friendFull(); return true;
}
function friendAskNick() { const q = /** @type {HTMLInputElement} */ ($('#frQ')), t = q ? q.value.trim() : ''; if (!t) { toast(tt('net/friend.78'), 'warn'); return; } fRun(async () => { await ask({ p_nick: t }); }); }
/** 하트 보내기: u 가 없으면 모두에게 */
function heartGo(u) {
  const L = fList().filter(f => !f.sent && (!u || f.user_id === u)); if (!L.length) { toast(FERR.done, 'sub'); return; }
  fRun(async () => {
    const d = await fCall('hb_friend_heart', u ? { p_user: u } : {}); if (!d) { await friendFull(); return; } sfx('coin');
    for (const f of L) { f.sent = true; f.pts++; plazaPing(f.user_id); } if (FR.u) FR.fly.push({ t: FR.T, d: 1 }); else toast(L.length > 1 ? tt('net/friend.79', { length: L.length }) : tt('net/friend.80', { nickname: L[0].nickname }), 'lvl');
    const ups = (d.ups || []).map(o => ({ l: o.l, f: fOf(o.user_id) })).filter(o => o.f); if (ups.length) { sfx('lvl'); enhFx('brk', tt('net/friend.81', { l: ups[0].l }), tt('net/friend.82', { nickname: ups[0].f.nickname, v1: FNAME[ups[0].l], v2: FRIEND.gift[ups[0].l - 1] })); await claimGifts(G.pd || loadGame()); friendSet(FR.I, false); if (FR.u) friendTalk(); }
  });
}
function friendClick(e) {
  const b = e.target instanceof Element ? e.target.closest('[data-fr]') : null; if (!b || b.hasAttribute('disabled')) return; const k = String(b.getAttribute('data-fr')), v = String(b.getAttribute('data-v') || ''), f = fOf(FR.u);
  if (k === 'x') { sfx('select'); friendClose(); return; }
  if (k === 'open') { friendOpen(); return; }
  if (k === 'back') { sfx('select'); FR.u = ''; clearTimeout(FR.poll); friendRender(); return; }
  if (k === 'tab') { sfx('select'); FR.tab = v; friendRender(); friendReload(); return; }
  if (k === 'nick') { friendClose(); RK.joining = 'entry'; pvpNickBox(true); return; }
  if (k === 'room') { sfx('select'); if (!$('#friend') || $('#friend').hidden) { heroClose(); friendOpen(v); } else roomOpen(v); return; }
  if (k === 'heart') { heartGo(v); return; } if (k === 'all') { heartGo(''); return; } if (k === 'say') { friendSay(); return; } if (k === 'askN') { friendAskNick(); return; }
  if (k === 'ginv' && f) { fRun(async () => { if (await guildInvite(f.user_id)) f.ginv = true; else await friendFull(); }); return; }
  if (k === 'more') { FR.more = !FR.more; sfx('select'); friendRender(); return; }
  if (k === 'ask') { fRun(async () => { await ask({ p_user: v }); }); return; }
  if (k === 'cancel') { fRun(async () => { await fCall('hb_friend_act', { p_act: 'cancel', p_user: v }); await friendFull(); }); return; }
  if (k === 'yes' || k === 'no') { fRun(async () => { const a = ((FR.I && FR.I.asks) || []).find(x => x.user_id === v); if (await fCall('hb_friend_act', { p_act: k, p_user: v }) && k === 'yes') { sfx('lvl'); toast(tt('net/friend.83', { v1: (a && a.nickname) || '' }), 'lvl'); plazaPing(v); } delete FR.said['a' + v]; await friendFull(); }); return; }
  if (k === 'go' && f) { const p = f.place; sfx('select'); friendClose(); if (G.plaza) plazaGo(p); else plazaOpen(p); return; }
  if (k === 'cut' && f) { confirmBox(tt('net/friend.84', { nickname: f.nickname }), () => fRun(async () => { await fCall('hb_friend_act', { p_act: 'cut', p_user: f.user_id }); FR.u = ''; clearTimeout(FR.poll); await friendFull(); })); return; }
  if (k === 'rep' && f) { confirmBox(tt('net/friend.85', { nickname: f.nickname }), async () => { try { const { data, error } = await SB.rpc('hb_plaza_report', { p_target: f.user_id, p_nick: f.nickname, p_msgs: FR.msgs.filter(m => m.k === 'chat' && m.u === f.user_id).slice(-10).map(m => m.b).join('\n') }); if (error) throw error; toast(data ? tt('net/plaza.28') : tt('net/plaza.29'), data ? 'sub' : 'warn'); } catch (e2) { toast(pvErr(e2), 'warn'); } }); }
}
export function friendBoot() { if (!FORCE_EASY) document.addEventListener('click', friendClick); }
