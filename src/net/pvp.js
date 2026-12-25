// ===================== 희수 PvP: 서버 연결·내 스냅샷·대결 상대 고르기·결과 (싸움 자체는 play/duel.js, 규칙은 core/duel.js) =====================



import { snapDet } from '../core/detail.js';
import { $ } from '../sys/dom.js';
import { ICONS } from '../draw/sprites.js';
import { drawSpr, iconURL, inkURL, mkCanvas } from '../draw/sprite.js';
import { playBgm, sfx } from '../sys/audio.js';
import { mus } from '../sys/music.js';
import { INP } from '../sys/input.js';
import { ITEMS, defOf } from '../core/data.js';
import { curZone } from '../core/chapter.js';
import { G } from '../core/state.js';
import { loadGame, newPD, saveGame, sk } from '../core/save.js';
import { cosOn } from '../core/costume.js';
import { calcStats, visEq, visEqRaw } from '../core/items.js';
import { dirOf } from '../play/player.js';
import { drawDuelist, duelLeave, startDuel } from '../play/duel.js';
import { duelSnap, duelTier } from '../core/duel.js';
import { startZone } from '../play/zone.js';
import { jobOf } from '../core/job.js';
import { jobTag } from '../features/job.js';
import { enhAura, fr, heeSet, shadow } from '../draw/render.js';
import { fadeTo, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { showTitle } from '../ui/lobby.js';
import { RK, rankTab, seasonBar, seasonLoad } from './rank.js';
import { dailyAdd, dailyGold } from '../features/daily.js';
import { achTag } from '../features/achv.js';
import { BAD_WORDS, NICK_RESERVED, powerOf } from '../core/rules.js';
import { tt } from '../sys/i18n.js';

export const SB_URL = 'https://ujxuzduomfssguibnjux.supabase.co';
export const SB_KEY = 'sb_publishable_PcjuTpqwZMObF0YuHmTTjA_ifajvlMg';
export let SB = null, SBP = null;
/** 다른 파일에서 SBP 를 바꿀 때 (import 한 이름엔 대입 불가) */
export function setSBP(v) { SBP = v; }
export const PV = { me: null, uid: null, tab: 'find', list: /** @type {any[]} */ ([]), done: /** @type {any[]} */ ([]), news: 0, busy: false, notReg: /** @type {boolean|undefined} */ (undefined), moved: false };

export function sbInit() {
  if (SBP) return SBP;
  SBP = (async () => {
    const m = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    SB = m.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'heesu_bori_sb' } });
    let { data: { session } } = await SB.auth.getSession();
    if (!session) { const r = await SB.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
    PV.uid = session.user.id; return SB;
  })();
  SBP.catch(() => { SBP = null; });
  return SBP;
}
/** 서버 함수 부르기 — 끊겨도 던지지 않고 { data: null, error }. 진짜 SB.rpc(...) 는 then 만 있고 .catch 가 없어서(12/25 젤리 사기 에러) 뒤에 .catch 를 붙이지 말고 이걸 쓸 것 */
export async function rpcSafe(name, args) { try { return await SB.rpc(name, args); } catch (e) { return { data: null, error: /** @type {any} */ (e) }; } }
export function pvErr(e) { const m = (e && (e.message || e.msg)) || String(e); if (/anonymous/i.test(m)) return tt('net/pvp.1'); if (/import|fetch|network|Failed/i.test(m)) return tt('net/pvp.2'); if (/duplicate|unique/i.test(m)) return tt('net/pvp.3'); if (/hb:moved/.test(m)) return tt('net/pvp.4'); if (/hb:invalid/.test(m)) return tt('net/pvp.5'); if (/hb:badnick/.test(m)) return tt('net/pvp.58'); if (/hb:nickname/.test(m)) return tt('net/pvp.6'); if (/too fast|rate/i.test(m)) return tt('net/pvp.7'); return m.slice(0, 80); }
let NICK_BAD_RE = /** @type {RegExp|null} */ (null);
/** 닉네임에 욕설·운영자 사칭이 들어 있는지 (12/21 디시 공개 전 — 글자 사이 띄어쓰기·숫자·기호도 걸림, 서버 hb_submit_fighter 도 같은 단어로 거절) */
export function nickBad(s) {
  if (!NICK_BAD_RE) NICK_BAD_RE = new RegExp([...BAD_WORDS, ...NICK_RESERVED].map(w => [...w].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\d._\\-*~!@#^]*')).join('|'), 'i');
  return NICK_BAD_RE.test(String(s || ''));
}

// ---------- 내 희수 스냅샷 ----------
export function pvpSnap() {
  const keepP = G.P; G.P = null; const st = calcStats(); G.P = keepP; const pd = G.pd, w = st.weapon;
  const skl = {}; for (const id of ['fist', 'smash', 'nag', 'flash', 'menhera', 'mukbang', 'shop']) skl[id] = sk(id);
  const snap = { v: 1, lv: pd.lv, aw: pd.aw || 0, hp: st.hp, atk: st.atk, def: st.def, crit: Math.round(st.crit * 1000) / 1000, critMul: st.critMul, spd: Math.round(st.spd * 100) / 100, enh: st.enh || 0, tenh: st.toyEnh || 0,
    w: { id: defOf(pd.eq.weapon), mul: w.mul, rate: w.rate, reach: w.reach, arc: w.arc, style: w.style }, eq: visEqRaw(pd), sk: skl,
    job: jobOf(pd), bori: !!pd.boriJoined, beq: pd.boriJoined ? { bcloth: defOf(pd.beq.bcloth) || null, btoy: defOf(pd.beq.btoy) || null, cos: cosOn(pd, 'b') || undefined } : null, boriMul: Math.round((st.boriMul || 1) * 100) / 100, cleared: pd.cleared || 0, infBest: pd.infBest || 0, ttl: pd.title && pd.ach && pd.ach[pd.title] ? pd.title : null, achN: Object.keys(pd.ach || {}).length, skm: Math.round((st.skillMul || 1) * 100) / 100, duel: duelSnap(st, pd), sid: pd.sid || null, book: st.book || 0, vis: visEq(pd), hair: (pd.look && pd.look.hair) || 'base' };
  const power = powerOf({ atk: st.atk, hp: st.hp, def: st.def, crit: st.crit, spd: st.spd, bori: pd.boriJoined, boriMul: st.boriMul, sk: skl, skm: st.skillMul }); // 서버 hb_power 와 같은 식 (core/rules.js)
  /** @type {any} */ (snap).det = snapDet(pd, st); // 희수 정보 창(ui/herocard.js)에 보일 것 — 계산엔 안 씀
  if (keepP) calcStats();
  return { snap, power };
}
// 등록·갱신은 서버 함수로만: 전투력은 서버가 snap 으로 계산하고, 말이 안 되는 값·같은 세이브 중복 등록은 거절
export async function pvpUpload(nick) {
  await sbInit(); const { snap } = pvpSnap();
  const { data, error } = await SB.rpc('hb_submit_fighter', { p_snap: snap, p_nick: nick || null });
  if (error) throw error;
  if (data && data.ok === false) { if (data.reason === 'moved') PV.moved = true; throw new Error('hb:' + data.reason + (data.field ? ':' + data.field : '')); }
  await pvpLoadMe();
}
export async function pvpLoadMe() { await sbInit(); const { data, error } = await SB.from('hb_fighters').select('*').eq('user_id', PV.uid).maybeSingle(); if (error) throw error; PV.me = data; PV.notReg = !data; if (data) try { localStorage.setItem('heesu_bori_pvp_reg', '1'); } catch (e) { } return data; }

// ---------- 로비 UI ----------
export function pvpOpen() {
  const saved = loadGame(); if (!saved) { toast(tt('net/pvp.8'), 'warn'); return; }
  duelLeave(); G.pd = saved; G.P = null; calcStats(); G.pvp = null;
  $('#title').hidden = true; showHUD(false); G.state = 'pvpLobby'; playBgm('home');
  $('#pvp').hidden = false; $('#pvpSeason').innerHTML = ''; pvpRender(tt('net/pvp.9'));
  sbInit().then(seasonLoad).then(() => { $('#pvpSeason').innerHTML = seasonBar(); }).then(pvpLoadMe).then(async () => { if (!PV.me) { pvpNickBox(true); return; } await pvpUpload().catch(() => { }); await pvpPending(); pvpTab(PV.tab); }).catch(e => pvpRender(tt('net/pvp.10', { v1: esc(pvErr(e)) })));
}
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function pvpRender(html) {
  const me = PV.me;
  $('#pvpInfo').innerHTML = me ? tt('net/pvp.11', { v1: esc(me.nickname), rating: me.rating, wins: me.wins, losses: me.losses }) : '';
  for (const b of document.querySelectorAll(/** @type {'button'} */ ('#pvpTabs button'))) b.classList.toggle('on', b.dataset.t === PV.tab);
  $('#pvpList').innerHTML = html;
}
function pvpCard(f, btn) {
  const s = f.snap || {}, mine = f.user_id === PV.uid;
  return tt('net/pvp.57', { v1: mine ? ' mine' : '', v2: pvpFaceURL(s.vis || s.eq, s.hair), v3: achTag(s.ttl), v4: jobTag(s.job), v5: esc(f.nickname), v6: mine ? tt('net/pvp.12') : '', v7: s.lv || '?', power: f.power, rating: f.rating, v8: s.atk != null ? tt('net/pvp.56', { atk: s.atk, def: s.def, hp: s.hp, v1: s.enh ? tt('net/pvp.13') + s.enh : '', v2: s.tenh ? tt('net/pvp.14') + s.tenh : '' }) : '', v9: btn || '' });
}
/** 전투력 차이 이름표 */
const pvTier = f => { const k = duelTier(PV.me ? PV.me.power : 1, f.power); return `<i class="pvt t${k + 2}">${[tt('net/pvp.59'), tt('net/pvp.60'), tt('net/pvp.61'), tt('net/pvp.62'), tt('net/pvp.63')][k + 2]}</i>`; };
/** 오늘의 상대 한 장: 모습·이름·세기·걸린 점수·대결 버튼 */
function pvMatchCard(f, i) {
  const s = f.snap || {};
  return tt('net/pvp.64', { v1: pvpFaceURL(s.vis || s.eq, s.hair), v2: achTag(s.ttl), v3: jobTag(s.job), v4: esc(f.nickname), v5: s.lv || '?', v6: s.aw ? '★' + s.aw : '', power: f.power, v7: pvTier(f), win: f.win, lose: f.lose, i });
}
function pvFindHtml(D) {
  const d = D.def || { n: 0, held: 0 }, nw = PV.news || 0;
  let h = d.n ? tt('net/pvp.92', { v1: iconURL('i_swords', ICONS.swords), n: d.n, held: d.held, v2: nw ? tt('net/pvp.65', { nw }) : '' }) : '';
  h += tt('net/pvp.66', { left: D.left });
  h += PV.list.length ? PV.list.map(pvMatchCard).join('') : tt('net/pvp.67');
  if (PV.done.length) h += tt('net/pvp.68') + PV.done.map((f, i) => tt('net/pvp.93', { v1: pvpFaceURL((f.snap || {}).vis || (f.snap || {}).eq, (f.snap || {}).hair), v2: esc(f.nickname), v3: f.won == null ? tt('net/pvp.69') : f.won ? tt('net/pvp.70') : tt('net/pvp.71'), i })).join('');
  return h + tt('net/pvp.72');
}
async function pvpTab(t) {
  PV.tab = t; if (!PV.me) return; pvpRender(tt('net/pvp.15'));
  try {
    if (t === 'find') {
      const { data, error } = await SB.rpc('hb_pvp_list'); if (error) throw error; const D = data || {}; if (D.me) Object.assign(PV.me, D.me); PV.list = D.list || []; PV.done = D.done || [];
      pvpRender(pvFindHtml(D));
    } else if (t === 'rank') {
      const { data, error } = await SB.from('hb_fighters').select('user_id,nickname,snap,power,rating,wins,losses').eq('played', true).order('rating', { ascending: false }).order('power', { ascending: false }).limit(50); if (error) throw error;
      pvpRender((data || []).map((f, i) => `<div class="pvr${f.user_id === PV.uid ? ' mine' : ''}"><b>${i + 1}</b>${pvpCard(f)}</div>`).join('') || tt('net/pvp.19'));
    } else if (t === 'log') {
      const { data, error } = await SB.from('hb_battles').select('attacker,defender,attacker_won,delta,ddelta,created_at,a:hb_fighters!hb_battles_attacker_fkey(nickname),d:hb_fighters!hb_battles_defender_fkey(nickname)').or(`attacker.eq.${PV.uid},defender.eq.${PV.uid}`).order('created_at', { ascending: false }).limit(30); if (error) throw error;
      pvpSeen(); pvpRender((data || []).map(pvLogRow).join('') || tt('net/pvp.24'));
    }
  } catch (e) { pvpRender(tt('net/pvp.25', { v1: esc(pvErr(e)) })); }
}
/** 기록 한 줄: 내가 도전 / 도전받음 */
function pvLogRow(b) {
  const atk = b.attacker === PV.uid, won = atk ? b.attacker_won : !b.attacker_won, who = atk ? (b.d && b.d.nickname) : (b.a && b.a.nickname), d = atk ? b.delta : b.ddelta != null ? b.ddelta : -b.delta;
  const mi = Math.max(0, Math.round((Date.now() - new Date(b.created_at).getTime()) / 60000)), ago = mi < 60 ? tt('net/pvp.73', { mi }) : mi < 1440 ? tt('net/pvp.74', { v1: Math.floor(mi / 60) }) : tt('net/pvp.75', { v1: Math.floor(mi / 1440) });
  return `<div class="pvl ${won ? 'w' : 'l'}"><b>${won ? tt('net/pvp.20') : tt('net/pvp.21')}</b><span><em>${esc(who || '?')}</em><small>${atk ? tt('net/pvp.76') : won ? tt('net/pvp.77') : tt('net/pvp.78')} · ${ago}</small></span><i>${d > 0 ? '+' : ''}${d}</i></div>`;
}
export function pvpNickBox(first) {
  $('#pvpNick').hidden = false; $('#pvpNickNo').hidden = RK.joining === 'entry'; $('#pvpNickCloud').hidden = RK.joining !== 'entry'; const inp = $('#pvpNickIn'); inp.value = PV.me ? PV.me.nickname : ''; $('#pvpNickMsg').textContent = first ? tt('net/pvp.26') : tt('net/pvp.27');
  setTimeout(() => inp.focus(), 50);
}
export async function pvpNickSave() {
  const v = $('#pvpNickIn').value.trim(); if (v.length < 2 || v.length > 10) { $('#pvpNickMsg').textContent = tt('net/pvp.28'); return; }
  if (nickBad(v)) { $('#pvpNickMsg').textContent = tt('net/pvp.58'); return; }
  $('#pvpNickMsg').textContent = tt('net/pvp.29');
  const joining = RK.joining, keep = G.pd, pd = keep || loadGame() || newPD();
  try {
    G.pd = pd; try { await pvpUpload(v); } finally { if (keep !== pd) { G.pd = keep; if (keep) calcStats(); } }
    PV.notReg = false; $('#pvpNick').hidden = true; $('#pvpNickNo').hidden = false; toast(joining === 'entry' ? tt('net/pvp.30', { v1: v }) : joining ? tt('net/pvp.31') : tt('net/pvp.32'), 'item r2');
    if (joining) { RK.joining = false; if (!$('#rank').hidden) rankTab(RK.tab); } else pvpTab(PV.tab);
  }
  catch (e) { $('#pvpNickMsg').textContent = pvErr(e); }
}
export function pvpClick(e) {
  const b = e.target.closest('[data-pv],[data-t]'); if (!b) return; sfx('select');
  if (b.dataset.t) return pvpTab(b.dataset.t);
  const a = b.dataset.pv;
  if (a === 'fight') { const f = PV.list[+b.dataset.i]; if (f) pvpFight(f); }
  else if (a === 'free') { const f = PV.done[+b.dataset.i]; if (f) pvpFree(f); }
  else if (a === 'nick') pvpNickBox(false);
  else if (a === 'adv') { $('#pvp').hidden = true; G.pvp = null; fadeTo(() => startZone(curZone(G.pd))); }
  else if (a === 'title') { $('#pvp').hidden = true; G.pvp = null; showTitle(); }
}

// ---------- 대전 (싸움은 play/duel.js) ----------
/** 점수가 걸린 대결: 서버에 대결표를 받고 시작 (한 사람과 하루 한 번) */
async function pvpFight(opp) {
  if (PV.busy) return; PV.busy = true;
  try {
    const { data, error } = await SB.rpc('hb_pvp_start', { p_defender: opp.user_id }); if (error) throw error;
    if (!data || !data.ok) { toast(data && data.reason === 'today' ? tt('net/pvp.79') : tt('net/pvp.80'), 'warn'); pvpTab('find'); return; }
    pvpGo(opp, { match: data.match, win0: data.win, lose0: data.lose });
  } catch (e) { toast(pvErr(e), 'warn'); } finally { PV.busy = false; }
}
const pvpFree = opp => pvpGo(opp, { free: true });
function pvpGo(opp, o) { $('#pvp').hidden = true; $('#pvpRes').hidden = true; fadeTo(() => { showHUD(true); startDuel(opp, Object.assign({ me: PV.me }, o)); playBgm(mus('duel')); }); }
const PEND = 'hb_pvp_pend';
/** 결과를 못 보낸 대결이 있으면 다시 보냄 (인터넷이 끊겼을 때) */
async function pvpPending() { let p = null; try { p = JSON.parse(localStorage.getItem(PEND) || 'null'); } catch (e) { } if (!p) return; await pvpSend(p).catch(() => { }); }
async function pvpSend(p) {
  try { localStorage.setItem(PEND, JSON.stringify(p)); } catch (e) { }
  const { data, error } = await SB.rpc('hb_pvp_finish', { p_match: p.m, p_won: p.w, p_log: p.l }); if (error) throw error;
  try { localStorage.removeItem(PEND); } catch (e) { } return data || {};
}
export async function pvpEnd(won) {
  const V = G.pvp; if (!V || V.over) return; V.over = true; G.state = 'pvpEnd'; INP.atk = false; dailyAdd('pvp'); const pd = G.pd = V.A.pd;
  let gold = 0, stones = 0;
  if (!V.free) { if (won) pd.stats.pvpW = (pd.stats.pvpW || 0) + 1; gold = Math.round(dailyGold(pd) * (won ? 1 : 0.3)); stones = won ? 10 : 3; pd.gold += gold; pd.stones = (pd.stones || 0) + stones; saveGame(); }
  sfx(won ? 'open' : 'hurt'); $('#pvpRes').hidden = false; $('#pvpResT').textContent = won ? tt('net/pvp.49') : tt('net/pvp.50'); $('#pvpResT').className = won ? 'w' : 'l';
  const rounds = V.log.map(r => tt('net/pvp.81', { v1: r.w ? 'w' : 'l', h: r.h, v3: r.w ? tt('net/pvp.20') : tt('net/pvp.21'), t: r.t })).join('');
  $('#pvpResS').innerHTML = `<span class="prvs">${esc(V.A.nick)} <em>VS</em> ${esc(V.B.nick)}</span>${V.gave ? tt('net/pvp.82') : ''}${rounds ? `<span class="prr">${rounds}</span>` : ''}`
    + (V.free ? tt('net/pvp.83') : tt('net/pvp.84', { gold, stones }));
  $('#pvpResB').innerHTML = V.free ? tt('net/pvp.85') : tt('net/pvp.86');
  if (V.free) return;
  try {
    const d = await pvpSend({ m: V.match, w: won, l: V.log }), el = $('#pvpDelta');
    if (d.ok === false) { el.textContent = d.reason === 'odd' ? tt('net/pvp.87') : tt('net/pvp.88'); return; }
    el.innerHTML = tt('net/pvp.89', { rating: d.rating, v1: d.delta >= 0 ? 'up' : 'dn', v2: d.delta >= 0 ? '+' : '', delta: d.delta }); if (PV.me) PV.me.rating = d.rating; pvpLoadMe().catch(() => { });
  } catch (e) { $('#pvpDelta').textContent = tt('net/pvp.90'); }
}
export function pvpResClick(e) {
  const b = e.target.closest('[data-pr]'); if (!b) return; sfx('select'); $('#pvpRes').hidden = true; const opp = G.pvp && G.pvp.opp;
  if (b.dataset.pr === 'again' && opp) pvpFree(opp);
  else { duelLeave(); showHUD(false); G.state = 'pvpLobby'; $('#pvp').hidden = false; playBgm('home'); pvpTab('find'); }
}
// ---------- 도전받은 소식 (로비 「도전」 탭 점) ----------
const SEEN = 'hb_pvp_seen';
function pvpSeen() { PV.news = 0; try { localStorage.setItem(SEEN, new Date().toISOString()); } catch (e) { } }
function pvpDot() { const n = PV.news, tab = document.querySelector('#tnav [data-nav="play"]'), el = document.getElementById('tPvp'); if (tab && !tab.querySelector('.dot')) tab.classList.toggle('bddot', n > 0); if (el) { el.classList.toggle('bddot', n > 0); if (n) /** @type {HTMLElement} */ (el.querySelector('small')).textContent = pvpNewsTxt(); } }
/** 로비 PvP 칸 글: 새로 도전받은 수 (없으면 빈 글) */
export const pvpNewsTxt = () => (PV.news ? tt('net/pvp.91', { news: PV.news }) : '');
/** 마지막으로 본 뒤 누가 도전했는지 셈 → 로비 도전 탭 점·PvP 칸 글 */
export async function pvpNews() {
  if (FORCE_EASY) return; let at = null; try { at = localStorage.getItem(SEEN); } catch (e) { } if (!at) { pvpSeen(); return; }
  try { await sbInit(); const { data, error } = await SB.from('hb_battles').select('attacker_won,created_at').eq('defender', PV.uid).gt('created_at', at).limit(50); if (error) return; PV.news = (data || []).length; pvpDot(); } catch (e) { }
}

// ---------- 그리기 ----------
function heeSetFor(eq, hair) { const keep = G.pd; G.pd = /** @type {SaveData} */ (/** @type {unknown} */ ({ eq, look: { hair } })); /* 초상화 렌더용 임시 세이브 */ try { return heeSet(); } finally { G.pd = keep; } }
export function pvpFaceURL(eq, hair) {
  try { const set = heeSetFor(eq && ITEMS[eq.hat] && ITEMS[eq.armor] && ITEMS[eq.shoes] && ITEMS[eq.bag] ? eq : newPD().eq, hair); const s = set.down[0]; if (s.sm) return inkURL(s.n); const o = mkCanvas(s.W * 4, s.H * 4), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s.n, 0, 0, s.W * 4, s.H * 4); return o.toDataURL(); } catch (e) { return ''; }
}
export function drawRival(e) {
  if (e.duel) { drawDuelist(e); return; } // PvP 상대는 나와 같은 자세로 (play/duel.js)
  let eq = e.snap.vis || e.snap.eq; if (!eq || !ITEMS[eq.hat] || !ITEMS[eq.armor] || !ITEMS[eq.shoes] || !ITEMS[eq.bag]) eq = newPD().eq;
  const set = heeSetFor(eq, e.snap.hair); const d = dirOf(Math.cos(e.ang), Math.sin(e.ang)); const arr = set[d === 'left' ? 'right' : d];
  let s = arr[0]; if (e.mv > 8 && !e.cast) { const fi = Math.floor(e.t * 8) % 4; s = arr[[1, 0, 2, 0][fi]]; }
  shadow(e.x, e.y, 12); if (e.snap && !e.dead) enhAura(e.x, e.y, Math.max(e.snap.enh || 0, e.snap.tenh || 0), e.t || G.time);
  if (e.spawnT > 0) { const p = 1 - e.spawnT / 1.3; drawSpr(s, e.x, e.y - (1 - p) * 30, { alpha: p, white: Math.floor(G.time * 12) % 2 === 0, flip: d === 'left' }); return; }
  drawSpr(s, e.x, e.y, { flip: d === 'left', white: e.flash > 0 || e.dead, alpha: e.dead ? e.deadT / 0.25 : 1 });
  if (e.stun > 0 && !e.dead) for (let i = 0; i < 3; i++) { const a = G.time * 6 + i * 2.1; fr(e.x + Math.cos(a) * 6, e.y - 24 + Math.sin(a) * 2, 1, 1, '#ffd84a'); }
}
