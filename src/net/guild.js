// ===================== 길드 (12/27 사용자 「길드시스템만들어줘」, 규칙 core/guild.js · 그림 draw/guildart.js · 서버 supabase/guild.sql + fn/hb_guild_*) =====================
// 로비 「소셜」 #tGuild → #guild. 길드가 없으면 목록(가입·신청)과 만들기, 있으면 아지트 | 길드전(net/sand.js, 여는 날부터) | 대화 | 길드원.
// 할 일은 둘(출석·골드 기부) → 길드 경험치 → 레벨 → 모두 공격력·HP·골드·경험치 +1%씩. 이번 주에 다 같이 잡은 몬스터 수로 상자(월요일 0시, 못 받은 건 서버가 선물함으로).
// 진짜 값은 서버에만. 세이브 pd.gd 는 효과·이름표용 사본(guildSet) — 광장·랭킹의 이름표는 hb_fighters.guild(서버가 씀)·광장 presence.
import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { clamp } from '../core/util.js';
import { G } from '../core/state.js';
import { loadGame } from '../core/save.js';
import { GCOL, GEMB, GUILD, GUILD_MAX, GUILD_PER, guildBoxes, guildLv, guildStep } from '../core/guild.js';
import { RULES } from '../core/rules.js';
import { sandOn } from '../core/sand.js';
import { ICONS } from '../draw/sprites.js';
import { iconURL, sprBlit } from '../draw/sprite.js';
import { FONT } from '../draw/render.js';
import { GFIRE, GSH, GSW, guildBase, guildEmbURL, guildFire, guildGlow, guildIconURL, guildSleep } from '../draw/guildart.js';
import { toast } from '../ui/dialog.js';
import { confirmBox, enhFx } from '../ui/menu.js';
import { heroA, heroOpen } from '../ui/herocard.js';
import { showTitle } from '../ui/lobby.js';
import { PV, SB, esc, nickBad, pvErr, pvpNickBox, sbInit } from './pvp.js';
import { RK, claimGifts, fighterSpr, fighterURL, fmtGold } from './rank.js';
import { tradeWithPd } from './trade.js';
import { cloudSync } from './cloud.js';
import { ago } from './board.js';
import { friendOpen } from './friend.js';
import { sandBannerHtml, sandClick, sandEnter, sandLoad, sandRank, sandRender, sandShow, sandTodo } from './sand.js';
import { plazaPing } from './plaza.js';
import { jobTag } from '../features/job.js';
import { LANG, tt } from '../sys/i18n.js';

/** 레벨마다 아지트에 생기는 것 (그림은 draw/guildart.js guildBase 와 같은 순서) */
const GBUILD = [tt('net/guild.1'), tt('net/guild.2'), tt('net/guild.3'), tt('net/guild.4'), tt('net/guild.5'), tt('net/guild.6'), tt('net/guild.7'), tt('net/guild.8'), tt('net/guild.9'), tt('net/guild.10')];
const GERR = /** @type {Record<string, string>} */ ({ auth: tt('net/guild.11'), nick: tt('net/guild.12'), in: tt('net/guild.13'), name: tt('net/guild.14'), bad: tt('net/guild.15'), dup: tt('net/guild.16'), gold: tt('net/guild.17'), none: tt('net/guild.18'),
  full: tt('net/guild.19'), asks: tt('net/guild.20'), lead: tt('net/guild.21'), gone: tt('net/guild.22'), done: tt('net/guild.23'), amount: tt('net/guild.24'), max: tt('net/guild.25'), mine: tt('net/guild.26'), ban: tt('net/guild.27'), len: tt('net/guild.28'), fast: tt('net/guild.29'),
  pal: tt('net/guild.109'), other: tt('net/guild.110'), invs: tt('net/guild.111'), cool: tt('net/guild.112') });
const GD = { I: /** @type {any} */ (null), list: /** @type {any[] | null} */ (null), pals: /** @type {any[] | null} */ (null), said: /** @type {Record<string, number>} */ ({}), tab: 'home', view: '', busy: false, err: '', give: 0, more: '', F: { name: '', e: 0, c: 0, intro: '', notice: '', open: true }, msgs: /** @type {any[]} */ ([]), last: 0, poll: 0, T: 0, t0: 0, on: false, pos: /** @type {any[]} */ ([]), sc: { lv: 1, e: 0, c: 0 }, hop: /** @type {Record<string, number>} */ ({}), at: 0, dirty: false, war: false };
const GIVES = [100000, 1000000, 10000000, 50000000];
/** 이만큼까지는 보리와 이름도 보임 */
const GWIDE = 9;
const gErr = d => GERR[d && d.reason] || tt('net/guild.30');
const gPd = () => G.pd || loadGame();

// ---------- 서버 ----------
/** 부르고 답이 ok 면 돌려줌, 아니면 이유를 알려 주고 null */
async function gCall(name, args) {
  await sbInit(); const { data, error } = await SB.rpc(name, args || {}); if (error) throw error;
  if (!data || data.ok === false) { toast(gErr(data), 'warn'); return null; } return data;
}
/** 세이브 사본(pd.gd)을 서버 값에 맞춤 — 능력치가 바뀜 */
function guildSet(I) {
  const g = I && I.g, pd = gPd(); if (!pd || !I || I.ok === false) return; const n = g ? { i: g.id, n: g.name, e: g.emb, c: g.col, l: guildLv(g.xp) } : null;
  const sb = I.sand || null; // 기강잡기 버프 (core/sand.js)
  if (JSON.stringify(pd.gd || null) === JSON.stringify(n) && JSON.stringify(pd.sb || null) === JSON.stringify(sb)) return; tradeWithPd(p => { if (n) p.gd = n; else delete p.gd; if (sb) p.sb = sb; else delete p.sb; }); GD.dirty = true;
}
/** 접속할 때·게임 중 5분에 한 번 (net/rank.js rankSyncNow): 내 길드·레벨·새 소식만 가볍게 */
export async function guildSync(force) {
  if (FORCE_EASY || (!force && Date.now() - GD.at < 300000)) return; GD.at = Date.now();
  const { data, error } = await SB.rpc('hb_guild_info', { p_full: false }); if (error || !data || data.ok === false) return;
  if (!$('#guild') || $('#guild').hidden) { GD.I = data; for (const v of data.invs || []) if (!GD.said[v.id]) { GD.said[v.id] = 1; toast(tt('net/guild.113', { by: v.by, name: v.name }), 'lvl'); } } guildSet(data); if (data.g && sandOn() && !GD.war) { GD.war = true; await sandLoad(); } guildBadge();
}
/** 할 일이 있으면 소셜 탭·길드 줄에 점: 출석 안 함 · 받을 상자 · 새 이야기 · 가입 신청 / 길드가 없으면 받은 초대 */
const gNews = I => !!(I && (I.g ? !I.att || guildBoxes(I) || I.new || I.nasks || sandTodo() : (I.invs || []).length));
export function guildBadge() {
  const I = GD.I, on = gNews(I); for (const el of [$('#tnav [data-nav="soc"]'), $('#tGuild')]) if (el) el.classList.toggle('gddot', on);
  const r = $('#tGuild'), q = r && guildRow(gPd()), s = r && r.querySelector('small'), t = r && r.querySelector('.tget'); if (s) s.textContent = q.sm; if (t) { t.className = q.tag ? 'tget' : 'tget off'; t.textContent = q.tag || '›'; }
}
/** 로비 소셜 시트의 길드 줄 글 */
export function guildRow(pd) {
  const g = pd && pd.gd, I = GD.I, V = (!g && I && I.invs) || []; if (!g) return V.length ? { sm: tt('net/guild.114', { by: V[0].by, name: V[0].name }), tag: tt('net/guild.115') + V.length } : { sm: tt('net/guild.31'), tag: '' };
  return { sm: `${g.n} · Lv.${g.l}` + (sandRank() ? tt('net/guild.127', { v1: sandRank() }) : ''), tag: I && I.g ? guildBoxes(I) ? tt('net/guild.32') : !I.att ? tt('net/guild.33') : sandTodo() ? tt('net/guild.128') : I.new ? tt('net/guild.34') + I.new : '' : '' };
}
async function guildLoad() {
  try {
    await sbInit(); const { data, error } = await SB.rpc('hb_guild_info', { p_full: true }); if (error) throw error; GD.I = data; GD.err = data && data.ok === false ? gErr(data) : ''; GD.at = Date.now(); guildSet(data);
    if (data && data.nick && !data.g) { const r = await SB.rpc('hb_guild_list', {}); if (r.error) throw r.error; GD.list = Array.isArray(r.data) ? r.data : []; if (GD.view === 'edit' || GD.view === 'inv') GD.view = ''; for (const v of data.invs || []) GD.said[v.id] = 1; }
    if (data && data.g) { if (GD.view === 'make') GD.view = ''; for (const m of data.mem || []) heroA(m); for (const m of data.asks || []) heroA(m); }
  } catch (e) { GD.err = tt('net/guild.35') + pvErr(e); }
  guildRender(); guildBadge();
}

// ---------- 창 ----------
function guildEl() {
  let el = $('#guild'); if (el) return el;
  el = document.createElement('div'); el.id = 'guild'; el.className = 'ovl'; el.hidden = true;
  el.innerHTML = tt('net/guild.36', { v1: tt('html.87') });
  document.body.appendChild(el); el.addEventListener('click', guildClick);
  el.addEventListener('input', e => { const t = /** @type {HTMLInputElement} */ (e.target), k = t.getAttribute('data-gf'); if (k) /** @type {any} */ (GD.F)[k] = t.value; });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && /** @type {HTMLElement} */ (e.target).id === 'gdIn' && !e.isComposing) { e.preventDefault(); guildSay(); } });
  return el;
}
export function guildOpen(tab) {
  if (FORCE_EASY) return; if (!loadGame() && !G.pd) { toast(tt('net/guild.37'), 'warn'); return; }
  guildEl().hidden = false; GD.view = ''; GD.give = 0; GD.more = ''; GD.tab = tab || 'home'; GD.err = ''; if (!GD.I || !GD.I.mem) GD.I = null; GD.msgs = []; GD.last = 0; try { localStorage.setItem('hb_guild_seen', '1'); } catch (e) { }
  guildRender(); guildLoad(); if (tab === 'talk') guildTalk();
}
/** 로비로 돌아갈 때 로비를 다시 그리게 */
export const guildDirty = () => { GD.dirty = true; };
/** 길드원 목록 (창을 열었을 때 받은 것) */
export const guildMates = () => (GD.I && GD.I.g && GD.I.mem) || [];
export function guildClose() {
  const el = $('#guild'); if (el) el.hidden = true; GD.on = false; clearTimeout(GD.poll); if (GD.dirty && G.state === 'title') { GD.dirty = false; showTitle(); } guildBadge();
}
function guildRender() {
  const el = $('#guild'); if (!el || el.hidden) return; const I = GD.I, B = $('#gdBody'), T = $('#gdTabs'), g = I && I.g, y = B.scrollTop;
  $('#gdTitle').textContent = GD.view === 'make' ? tt('net/guild.38') : GD.view === 'edit' ? tt('net/guild.39') : GD.view === 'inv' ? tt('net/guild.116') : g ? g.name : tt('net/guild.40');
  T.hidden = !g || !!GD.view; if (g) T.innerHTML = [['home', tt('net/guild.41')], ...(sandShow() ? [['war', tt('net/guild.128')]] : []), ['talk', tt('net/guild.42')], ['mem', tt('net/guild.43')]].map(([k, n]) => `<button class="btn sm${GD.tab === k ? ' on' : ''}${(k === 'talk' && I.new && GD.tab !== 'talk') || (k === 'mem' && I.nasks) || (k === 'war' && sandTodo() && GD.tab !== 'war') ? ' gnew' : ''}" data-gd="tab" data-v="${k}">${n}</button>`).join('');
  B.className = g && !GD.view ? 'gb-' + GD.tab : ''; GD.on = false;
  if (GD.err) { B.innerHTML = `<p class="bdnote">${esc(GD.err)}</p>`; return; }
  if (!I) { B.innerHTML = tt('net/guild.44'); return; }
  if (!I.nick) { B.innerHTML = sandBannerHtml() + tt('net/guild.45'); return; }
  if (GD.view === 'inv') { B.innerHTML = palsHtml(); B.className = 'gb-mem'; B.scrollTop = y; return; }
  if (GD.view) { B.innerHTML = formHtml(); return; }
  if (!g) { B.innerHTML = sandBannerHtml() + listHtml(); B.className = 'gb-list'; B.scrollTop = y; if (document.querySelector('.gcv')) sceneStart(); return; }
  if (GD.tab === 'war') { if (!$('#sdBody')) B.innerHTML = '<div id="sdBody"></div>'; sandRender(); }
  else if (GD.tab === 'home') { B.innerHTML = homeHtml(I); B.scrollTop = y; sceneStart(); } else if (GD.tab === 'mem') { B.innerHTML = memHtml(I); B.scrollTop = y; } else if (!$('#gdTalk')) { B.innerHTML = tt('net/guild.46'); talkRender(); }
}

// ---------- 길드가 없을 때 ----------
function listHtml() {
  const I = GD.I, V = I.invs || [], L = GD.list && GD.list.filter(g => !V.some(v => v.id === g.id)), pd = gPd();
  const mk = tt('net/guild.47', { v1: fmtGold(GUILD.cost) }), one = `<div class="gscene"><canvas class="gcv" width="${GSW * 3}" height="${GSH * 3}"></canvas></div>`;
  if (V.length) return tt('net/guild.117') + V.map(v => tt('net/guild.118', { v1: guildEmbURL(v.emb, v.col), v2: esc(v.name), v3: guildLv(v.xp), v4: esc(v.by), n: v.n, max: GUILD.max, id: v.id })).join('') + '</div>'
    + (L && L.length ? tt('net/guild.119', { v1: L.map(g => gRowHtml(g, (I.asks || []).includes(g.id), pd)).join('') }) : '') + mk;
  return !L ? tt('net/guild.44') : !L.length ? one + tt('net/guild.104', { v1: esc((PV.me && PV.me.nickname) || tt('net/guild.48')) }) + mk : `<div class="glist">${L.map(g => gRowHtml(g, (I.asks || []).includes(g.id), pd)).join('')}</div>` + mk;
}
function gRowHtml(g, ask, pd) {
  const full = g.n >= GUILD.max, act = ask ? ['cancel', tt('net/guild.49'), 'wh'] : full ? ['', tt('net/guild.50'), 'wh'] : g.open ? ['join', tt('net/guild.51'), 'pk'] : ['join', tt('net/guild.52'), 'pk'];
  return tt('net/guild.53', { v1: pd && pd.gd && pd.gd.i === g.id ? ' mine' : '', v2: guildEmbURL(g.emb, g.col), v3: esc(g.name), v4: guildLv(g.xp), v5: g.intro ? `<q>${esc(g.intro)}</q>` : '', v6: esc(g.lead || '-'), n: g.n, max: GUILD.max, v7: act[2], v8: act[0] ? `data-gd="${act[0]}" data-v="${g.id}"` : 'disabled', v9: act[1] });
}
/** 랭킹 「길드」 탭: 길드 경험치 순. 누르면 길드 창 */
export function guildRank(L) {
  const pd = gPd(), my = pd && pd.gd ? pd.gd.i : 0; if (!L.length) return tt('net/guild.54');
  return `<div class="glist rk">${L.map((g, i) => tt('net/guild.55', { v1: my === g.id ? ' mine' : '', v2: i + 1, v3: guildEmbURL(g.emb, g.col), v4: esc(g.name), v5: guildLv(g.xp), v6: esc(g.lead || '-'), n: g.n, max: GUILD.max, v7: Number(g.pw || 0).toLocaleString() })).join('')}</div>`;
}
function formHtml() {
  const F = GD.F, ed = GD.view === 'edit', pd = gPd();
  return `<div class="gform"><div class="gpre"><img src="${guildEmbURL(F.e, F.c, 5)}" alt=""></div>`
    + tt('net/guild.56', { v1: GEMB.map((k, i) => `<button class="${i === F.e ? 'on' : ''}" data-gd="emb" data-v="${i}" aria-label="${i + 1}"><img src="${guildIconURL(i)}" alt=""></button>`).join('') })
    + `<div class="gcols">${GCOL.map((k, i) => `<button class="${i === F.c ? 'on' : ''}" style="background:${k}" data-gd="col" data-v="${i}" aria-label="${i + 1}"></button>`).join('')}</div>`
    + (ed ? '' : tt('net/guild.57', { v1: esc(F.name) }))
    + tt('net/guild.58', { v1: esc(F.intro) })
    + (ed ? tt('net/guild.59', { v1: esc(F.notice) }) : '')
    + tt('net/guild.60', { v1: F.open ? ' on' : '', v2: F.open ? '' : ' on' })
    + tt('net/guild.105', { v1: ed ? 'save' : 'create', v2: ed ? tt('net/guild.61') : tt('net/guild.62', { v1: fmtGold(GUILD.cost) }), v3: ed || !pd ? '' : tt('net/guild.63', { v1: fmtGold(pd.gold || 0) }) });
}

// ---------- 아지트 ----------
const boxIc = b => iconURL('i_' + (b.k === 'stones' ? 'stone' : b.k === 'bgold' ? 'gcoin' : 'bolt'), ICONS[b.k === 'stones' ? 'stone' : b.k === 'bgold' ? 'gcoin' : 'bolt']);
const boxTxt = b => b.k === 'stones' ? b.v.toLocaleString() + tt('net/guild.64') : b.k === 'bgold' ? tt('net/guild.65') : tt('net/guild.66');
function homeHtml(I) {
  const g = I.g, lv = guildLv(g.xp), st = guildStep(g.xp), left = GUILD.give.max - (I.give || 0), pd = gPd(), n = guildBoxes(I), pct = Math.round(lv * GUILD_PER * 100);
  const seg = GUILD.box.map((b, i) => { const a = i ? GUILD.box[i - 1].n : 0; return clamp((I.tot - a) / (b.n - a), 0, 1); });
  return `<div class="gscene"><canvas class="gcv" width="${GSW * 3}" height="${GSH * 3}"></canvas><div class="gsn"><img src="${guildEmbURL(g.emb, g.col)}" alt=""><b>Lv.${lv}</b></div>${g.notice ? `<p class="gntc">${esc(g.notice)}</p>` : ''}</div>`
    + tt('net/guild.106', { v1: st ? Math.min(100, st[0] / st[1] * 100).toFixed(1) : 100, v2: st ? tt('net/guild.67', { v1: lv + 1, v2: (st[1] - st[0]).toLocaleString(), v3: GBUILD[lv] }) : tt('net/guild.68'), pct })
    + `<div class="gdo"><button class="gact${I.att ? ' done' : ''}" data-gd="att"><b>${I.att ? tt('net/guild.69') : tt('net/guild.33')}</b><small>${I.att ? tt('net/guild.70') : tt('net/guild.71', { s: GUILD.att.s, xp: GUILD.att.xp })}</small></button>`
    + tt('net/guild.107', { v1: left <= 0 ? ' done' : '', v2: GD.give ? ' on' : '', v3: left <= 0 ? tt('net/guild.72') : tt('net/guild.73', { v1: fmtGold(left) }) })
    + (GD.give && left > 0 ? tt('net/guild.74', { v1: GIVES.map(v => `<button class="aucchip${GD.give === v ? ' on' : ''}" data-gd="amt" data-v="${v}">${fmtGold(v)}</button>`).join(''), v2: fmtGold(Math.min(GD.give, left)), v3: (Math.floor(Math.min(GD.give, left) / GUILD.give.unit) * GUILD.give.xp).toLocaleString(), v4: fmtGold((pd && pd.gold) || 0) }) : '')
    + tt('net/guild.75', { v1: Number(I.tot).toLocaleString(), v2: Number(I.mine).toLocaleString() })
    + `<div class="gsteps">${GUILD.box.map((b, i) => { const got = (I.got || []).includes(i + 1), ok = I.tot >= b.n; return `<div class="${got ? 'got' : ok ? 'ok' : ''}"><i class="gsb"><u style="width:${(seg[i] * 100).toFixed(1)}%"></u></i><span><img src="${boxIc(b)}" alt=""></span><b>${boxTxt(b)}</b><small>${fmtGold(b.n)}</small></div>`; }).join('')}</div>`
    + (n ? tt('net/guild.76', { n }) : I.mine < GUILD.mine && I.tot >= GUILD.box[0].n ? tt('net/guild.77', { mine: GUILD.mine }) : '') + '</div>';
}
/** 자리: 불 둘레부터 채움 (9명까지는 보리·이름까지 넓게, 그 뒤는 촘촘히) */
function slots(n) {
  if (n <= GWIDE) return [[86, 142], [154, 142], [58, 160], [178, 160], [118, 174], [26, 142], [212, 142], [26, 175], [210, 175]].slice(0, n);
  const L = []; for (const [y, xs] of /** @type {[number, number[]][]} */ ([[141, [90, 148, 66, 172, 42, 196]], [157, [78, 160, 54, 184, 30, 208]], [172, [120, 96, 144, 72, 168, 48, 192, 216]]])) for (const x of xs) L.push([x, y]); return L.slice(0, n);
}
function sceneStart() {
  const I = GD.I, me = PV.me || {}, M = I.g ? (I.mem || []).slice(0, GUILD.max) : [{ user_id: '', nickname: me.nickname || '', snap: me.snap || {}, att: true, role: 'lead' }], S = slots(M.length); GD.sc = I.g ? { lv: guildLv(I.g.xp), e: I.g.emb, c: I.g.col } : { lv: GUILD_MAX, e: 0, c: 0 }; GD.pos = M.map((m, i) => ({ m, x: S[i][0], y: S[i][1], s: fighterSpr(m.snap || {}), ph: i * 1.7 })); GD.on = true; GD.t0 = 0; requestAnimationFrame(sceneLoop);
}
function sceneLoop(now) {
  if (!GD.on) return; requestAnimationFrame(sceneLoop); if (GD.t0 && now - GD.t0 < 30) return; GD.T += GD.t0 ? Math.min(0.1, (now - GD.t0) / 1000) : 0; GD.t0 = now; sceneDraw();
}
/** 아지트 한 프레임 (e2e 도 부름) */
export function sceneDraw() {
  const c = /** @type {HTMLCanvasElement} */ (document.querySelector('.gcv')), Q = GD.sc; if (!c) { GD.on = false; return; }
  const k = clamp(Math.round(c.clientWidth * Math.min(3, window.devicePixelRatio || 1) / GSW), 2, 8); if (c.width !== GSW * k) { c.width = GSW * k; c.height = GSH * k; }
  const g = c.getContext('2d'), T = GD.T, P = GD.pos; g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.drawImage(guildBase(Q.lv, Q.e, Q.c), 0, 0);
  const D = P.map(p => ({ y: p.y, f: () => {
    const hs = p.s.h[0], wide = P.length <= GWIDE; if (!p.m.att) { guildSleep(g, hs, p.x, p.y, GCOL[Q.c], T + p.ph); for (let i = 0; i < 2; i++) { const t = (T * 0.45 + p.ph + i * 0.5) % 1; g.globalAlpha = Math.sin(t * Math.PI); zz(g, p.x + (wide ? 1 : -8) + t * 6, p.y - (wide ? 24 : 13) - t * 11, i ? 3 : 4); } g.globalAlpha = 1; }
    else { const h = GD.hop[p.m.user_id], q = h ? T - h : 9, up = q < 1.2 ? Math.abs(Math.sin(q * 7.8)) * 9 * (1 - q / 1.2) : (T * 0.5 + p.ph) % 6 < 0.28 ? Math.sin(((T * 0.5 + p.ph) % 6) / 0.28 * Math.PI) * 3 : 0; g.globalAlpha = 0.3; g.fillStyle = '#000'; g.fillRect(p.x - 6, p.y - 1, 12, 2); g.globalAlpha = 1; sprBlit(g, hs, Math.round(p.x - hs.W / 2), Math.round(p.y - hs.H - up)); }
    if (wide && p.s.b) { const b = p.s.b, x = p.x + (p.m.att ? 9 : 16); g.globalAlpha = 0.3; g.fillStyle = '#000'; g.fillRect(x, p.y - 1, 10, 2); g.globalAlpha = 1; sprBlit(g, b, x - 1, p.y - b.H + 1); }
  } })); D.push({ y: GFIRE.y + 3, f: () => guildFire(g, T) }); D.sort((a, b) => a.y - b.y).forEach(d => d.f()); guildGlow(g, T);
  // 이름 (또렷하게 화면 크기로)
  if (P.length <= GWIDE) { g.setTransform(1, 0, 0, 1, 0, 0); g.font = `bold ${Math.round(k * 6.4)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = k * 1.7; g.strokeStyle = '#2b1b24'; for (const p of P) { const y = (p.y - (p.m.att ? 26 : 18)) * k, x = p.x * k; g.strokeText(p.m.nickname || '', x, y); g.fillStyle = p.m.role === 'lead' ? '#ffe08a' : '#ffffff'; g.fillText(p.m.nickname || '', x, y); } }
}
function zz(g, x, y, n) { g.fillStyle = '#dfe8ff'; x = Math.round(x); y = Math.round(y); g.fillRect(x, y, n, 1); g.fillRect(x, y + n - 1, n, 1); for (let i = 1; i < n - 1; i++) g.fillRect(x + n - 1 - i, y + i, 1, 1); }

// ---------- 길드원 ----------
function memHtml(I) {
  const lead = I.role === 'lead', row = (m, act) => `<div class="gmem${m.user_id === PV.uid ? ' mine' : ''}"><div class="gmw"${heroA(m)}><img src="${fighterURL(m.snap || {}, 3)}" alt=""><span><em>${m.role === 'lead' ? tt('net/guild.78') : ''}${jobTag((m.snap || {}).job)}${esc(m.nickname || '?')}</em><small>Lv.${(m.snap && m.snap.lv) || '?'}${m.snap && m.snap.aw ? ' ★' + m.snap.aw : ''}${m.on ? ' · ' + (Date.now() - new Date(m.on).getTime() < 6e5 ? tt('net/guild.79') : ago(m.on)) : ''}</small></span></div>${act}</div>`;
  return (lead && (I.asks || []).length ? tt('net/guild.80', { length: I.asks.length }) + I.asks.map(m => row(m, tt('net/guild.81', { v1: esc(m.user_id) }))).join('') : '')
    + ((I.mem || []).length < GUILD.max ? tt('net/guild.120') : '')
    + tt('net/guild.82', { length: (I.mem || []).length, max: GUILD.max }) + (I.mem || []).map(m => row(m, tt('net/guild.83', { v1: Number(m.wk || 0).toLocaleString(), v2: Number(m.xp || 0).toLocaleString() })
      + (lead && m.user_id !== PV.uid ? `<button class="gdots" data-gd="more" data-v="${esc(m.user_id)}" aria-label="…">⋯</button>` : '')) + (lead && GD.more === m.user_id ? tt('net/guild.84', { v1: esc(m.user_id) }) : '')).join('')
    + tt('net/guild.108', { v1: lead ? tt('net/guild.85') : '' });
}

// ---------- 친구 초대 (12/28 사용자 「길드초대같은건 어케해 친구한텐 할 수 있어야할꺼아냐」) ----------
// 길드원이면 누구나 친구를 부를 수 있고, 불린 사람은 신청 없이 바로 들어옴. 부르는 곳: 길드원 탭 · 친구의 방(net/friend.js).
function palsHtml() {
  const L = GD.pals; if (!L) return tt('net/guild.44');
  if (!L.length) return tt('net/guild.121');
  return L.map(p => { const s = p.snap || {}, on = p.on && Date.now() - new Date(p.on).getTime() < 6e5; return `<div class="gmem${p.gn ? ' gno' : ''}"><div class="gmw"${heroA(p)}><img src="${fighterURL(s, 3)}" alt=""><span><em>${jobTag(s.job)}${esc(p.nickname || '?')}</em><small>Lv.${s.lv || '?'}${s.aw ? ' ★' + s.aw : ''}${p.on ? ' · ' + (on ? tt('net/guild.79') : ago(p.on)) : ''}</small></span></div>${p.gn ? tt('net/guild.122', { v1: esc(p.gn) }) : p.inv ? tt('net/guild.123', { v1: esc(p.user_id) }) : tt('net/guild.124', { v1: esc(p.user_id) })}</div>`; }).join('');
}
async function palsLoad() { try { const d = await gCall('hb_guild_pals'); GD.pals = d ? d.list || [] : []; for (const p of GD.pals) heroA(p); } catch (e) { GD.pals = []; toast(pvErr(e), 'warn'); } guildRender(); }
/** 친구를 우리 길드로 부름. 불렀으면 true */
export async function guildInvite(u) {
  try { const d = await gCall('hb_guild_inv', { p_user: u }); if (!d) return false; sfx(d.in ? 'lvl' : 'ding'); toast(d.in ? tt('net/guild.125', { nickname: d.nickname }) : tt('net/guild.126', { nickname: d.nickname }), 'lvl'); plazaPing(u); return true; } catch (e) { toast(pvErr(e), 'warn'); return false; }
}

// ---------- 대화 ----------
async function guildTalk() {
  clearTimeout(GD.poll); if (!$('#guild') || $('#guild').hidden || GD.tab !== 'talk') return;
  try { const { data, error } = await SB.rpc('hb_guild_talk', { p_after: GD.last }); if (!error && data && data.ok) { const L = data.list || []; if (GD.I) GD.I.new = 0; if (L.length) { GD.msgs = GD.msgs.concat(L).slice(-120); GD.last = L[L.length - 1].id; talkRender(); } else if (!GD.msgs.length) talkRender(); } } catch (e) { }
  clearTimeout(GD.poll); GD.poll = /** @type {any} */ (setTimeout(guildTalk, document.hidden ? 20000 : 5000));
}
function talkRender() {
  const el = $('#gdTalk'); if (!el) return; const near = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  const sys = m => { const n = `<b>${esc(m.n || '?')}</b>`; return m.k === 'made' ? tt('net/guild.86', { n }) : m.k === 'join' ? tt('net/guild.87', { n }) : m.k === 'out' ? tt('net/guild.88', { n }) : m.k === 'kick' ? tt('net/guild.89', { n }) : m.k === 'lead' ? tt('net/guild.90', { n }) : m.k === 'lv' ? tt('net/guild.91', { v1: Number(m.b) || 1, v2: GBUILD[(Number(m.b) || 1) - 1] || '' }) : m.k === 'give' ? tt('net/guild.92', { n, v1: fmtGold(Number(m.b) || 0) }) : m.k === 'sand' ? tt('net/guild.129', { n, v1: (Number(m.b) || 0).toLocaleString() }) : m.k === 'sandwk' ? tt('net/guild.130', { v1: Number(m.b) || 0 }) : ''; };
  let day = ''; el.innerHTML = GD.msgs.length ? GD.msgs.map(m => { const d = new Date(m.at), k = d.toDateString(), hd = k !== day ? `<p class="gday">${d.toLocaleDateString(LANG, { month: 'long', day: 'numeric' })}</p>` : ''; day = k; const tm = d.toLocaleTimeString(LANG, { hour: 'numeric', minute: '2-digit' });
    return hd + (m.k === 'chat' ? `<div class="gmsg${m.u === PV.uid ? ' me' : ''}">${m.u === PV.uid ? '' : `<b data-hero="${esc(m.u || '')}">${esc(m.n || '?')}</b>`}<p data-raw>${esc(m.b)}</p><small>${tm}</small></div>` : `<p class="gsys">${sys(m)}</p>`); }).join('') : tt('net/guild.93');
  if (near || !el.dataset.b) { el.scrollTop = el.scrollHeight; el.dataset.b = '1'; }
}
async function guildSay() {
  const i = /** @type {HTMLInputElement} */ ($('#gdIn')), t = i ? i.value.trim() : ''; if (!t || GD.busy) return; GD.busy = true;
  try { if (await gCall('hb_guild_say', { p_body: t })) { i.value = ''; sfx('select'); await guildTalk(); const el = $('#gdTalk'); if (el) el.scrollTop = el.scrollHeight; } } catch (e) { toast(pvErr(e), 'warn'); } finally { GD.busy = false; }
}

// ---------- 누르기 ----------
/** 길드 경험치를 올린 뒤: 레벨이 오르면 축하 */
function gained(d) {
  const I = GD.I; if (I && I.g) I.g.xp = d.xp; guildSet(I); if (d.l1 > d.l0) { sfx('lvl'); enhFx('brk', 'Lv.' + d.l1, tt('net/guild.94', { v1: GBUILD[d.l1 - 1], v2: Math.round(d.l1 * GUILD_PER * 100) })); }
}
/** 바쁠 때 두 번 안 눌리게 감싸고, 끝나면 다시 그림 */
async function gRun(f) { if (GD.busy) return; GD.busy = true; try { await f(); } catch (e) { toast(pvErr(e), 'warn'); } finally { GD.busy = false; } guildRender(); guildBadge(); }
/** 골드를 쓰는 것: 먼저 세이브를 올리고(서버가 서버 세이브에서 뺌) 성공하면 여기서도 뺌 */
async function gPay(name, args, cost) {
  const pd = gPd(); if (!pd || (pd.gold || 0) < cost) { toast(GERR.gold, 'warn'); return null; } if (!(await cloudSync(true))) { toast(tt('net/guild.95'), 'warn'); return null; }
  const d = await gCall(name, args); if (!d) return null; tradeWithPd(p => { p.gold = Math.max(0, (p.gold || 0) - Number(d.gold || cost)); }); cloudSync(true); GD.dirty = true; return d;
}
const mem = u => ((GD.I && [...(GD.I.mem || []), ...(GD.I.asks || [])]) || []).find(m => m.user_id === u) || { nickname: '?' };
function guildClick(e) {
  const t = /** @type {HTMLElement} */ (e.target); if (t.id === 'guild') { guildClose(); return; }
  if (t.classList.contains('gcv')) { const b = t.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * GSW, y = (e.clientY - b.top) / b.height * GSH, h = GD.pos.map(p => ({ p, d: Math.hypot(p.x - x, (p.y - (p.m.att ? 11 : 4) - y) * 0.8) })).filter(o => o.d < 15).sort((a, c) => a.d - c.d)[0]; if (h && h.p.m.user_id) heroOpen(h.p.m.user_id); return; }
  if (sandClick(t)) return;
  const b = t.closest('[data-gd]'); if (!b) return; const k = String(b.getAttribute('data-gd')), v = String(b.getAttribute('data-v') || ''), I = GD.I, F = GD.F, r = () => { sfx('select'); guildRender(); };
  if (k === 'x') { sfx('select'); if (GD.view) { GD.view = ''; guildRender(); } else guildClose(); return; }
  if (k === 'nick') { guildClose(); RK.joining = 'entry'; pvpNickBox(true); return; }
  if (k === 'tab') { GD.tab = v; GD.more = ''; clearTimeout(GD.poll); r(); if (v === 'talk') guildTalk(); else { if (v === 'war') sandEnter(); guildLoad(); } return; }
  if (k === 'make') { Object.assign(F, { name: '', e: 0, c: 0, intro: '', notice: '', open: true }); GD.view = 'make'; r(); return; }
  if (k === 'edit') { const g = I.g; Object.assign(F, { name: g.name, e: g.emb, c: g.col, intro: g.intro, notice: g.notice, open: g.open }); GD.view = 'edit'; r(); return; }
  if (k === 'back') { GD.view = ''; r(); return; }
  if (k === 'emb') { F.e = +v; r(); return; } if (k === 'col') { F.c = +v; r(); return; } if (k === 'open') { F.open = v === '1'; r(); return; }
  if (k === 'more') { GD.more = GD.more === v ? '' : v; r(); return; }
  if (k === 'giveOpen') { const left = GUILD.give.max - (I.give || 0); if (left <= 0) { toast(GERR.max, 'sub'); return; } GD.give = GD.give ? 0 : 1000000; r(); const q = document.querySelector('.ggive'); if (q) q.scrollIntoView({ block: 'nearest' }); return; }
  if (k === 'amt') { GD.give = +v; r(); return; }
  if (k === 'say') { guildSay(); return; }
  if (k === 'create') {
    const nm = F.name.trim().replace(/\s+/g, ' '); if (!/^[가-힣a-zA-Z0-9][가-힣a-zA-Z0-9 ]{0,8}[가-힣a-zA-Z0-9]$/.test(nm)) { toast(GERR.name, 'warn'); return; } if (nickBad(nm)) { toast(GERR.bad, 'warn'); return; } // i18n-keep
    gRun(async () => { const d = await gPay('hb_guild_make', { p_name: nm, p_emb: F.e, p_col: F.c, p_intro: F.intro, p_open: F.open }, GUILD.cost); if (!d) return; sfx('lvl'); GD.view = ''; GD.tab = 'home'; await guildLoad(); enhFx('brk', nm, '길드가 생겼어요!'); }); return;
  }
  if (k === 'save') { gRun(async () => { if (await gCall('hb_guild_edit', { p_emb: F.e, p_col: F.c, p_intro: F.intro, p_notice: F.notice, p_open: F.open })) { sfx('ding'); GD.view = ''; await guildLoad(); } }); return; }
  if (k === 'join') { gRun(async () => { const d = await gCall('hb_guild_join', { p_id: +v }); if (d) { sfx(d.in ? 'lvl' : 'ding'); if (d.in) { if (GD.tab === 'war' && sandShow()) sandEnter(); else GD.tab = 'home'; toast(tt('net/guild.96'), 'lvl'); } else toast(tt('net/guild.97'), 'sub'); } await guildLoad(); }); return; }
  if (k === 'invOpen') { GD.view = 'inv'; GD.pals = null; r(); palsLoad(); return; }
  if (k === 'pals') { guildClose(); friendOpen(); return; }
  if (k === 'inv') { gRun(async () => { const m = await guildInvite(v); if (m) { const p = (GD.pals || []).find(x => x.user_id === v); if (p) p.inv = true; } await guildLoad(); await palsLoad(); }); return; }
  if (k === 'uninv') { gRun(async () => { const d = await gCall('hb_guild_act', { p_act: 'uninv', p_user: v }); if (d) sfx('select'); await palsLoad(); }); return; }
  if (k === 'inno') { gRun(async () => { await gCall('hb_guild_act', { p_act: 'inno', p_id: +v }); await guildLoad(); }); return; }
  if (k === 'cancel') { gRun(async () => { await gCall('hb_guild_act', { p_act: 'cancel', p_id: +v }); await guildLoad(); }); return; }
  if (k === 'att') { if (I.att) { toast(GERR.done, 'sub'); return; } gRun(async () => { const d = await gCall('hb_guild_att'); if (!d) { await guildLoad(); return; } I.att = true; const m = mem(PV.uid); m.att = true; m.xp = (m.xp || 0) + GUILD.att.xp; GD.hop[PV.uid] = GD.T; sfx('jump'); gained(d); await claimGifts(gPd()); }); return; }
  if (k === 'give') { const n = Math.min(GD.give, GUILD.give.max - (I.give || 0)); gRun(async () => { const d = await gPay('hb_guild_give', { p_gold: n }, n); if (!d) return; I.give = (I.give || 0) + n; const m = mem(PV.uid); m.xp = (m.xp || 0) + Math.floor(n / GUILD.give.unit) * GUILD.give.xp; sfx('coin'); GD.hop[PV.uid] = GD.T; gained(d); toast(tt('net/guild.98', { v1: fmtGold(n), v2: (Math.floor(n / GUILD.give.unit) * GUILD.give.xp).toLocaleString() }), 'lvl'); if (I.give >= GUILD.give.max) GD.give = 0; }); return; }
  if (k === 'box') { gRun(async () => { const d = await gCall('hb_guild_box'); if (d) { sfx('ding'); await claimGifts(gPd()); GD.dirty = true; } await guildLoad(); }); return; }
  if (k === 'yes' || k === 'no') { gRun(async () => { if (await gCall('hb_guild_act', { p_act: k, p_user: v }) && k === 'yes') sfx('ding'); await guildLoad(); }); return; }
  const act = (msg, a, u) => confirmBox(msg, () => gRun(async () => { await gCall('hb_guild_act', a === 'leave' ? { p_act: a } : { p_act: a, p_user: u }); GD.more = ''; if (a === 'leave') { GD.tab = 'home'; GD.msgs = []; GD.last = 0; } await guildLoad(); }));
  if (k === 'lead') act(tt('net/guild.99', { nickname: mem(v).nickname }), 'lead', v);
  if (k === 'kick') act(tt('net/guild.100', { nickname: mem(v).nickname }), 'kick', v);
  if (k === 'leave') act((I.mem || []).length <= 1 ? tt('net/guild.101') : I.role === 'lead' ? tt('net/guild.102') : tt('net/guild.103'), 'leave', '');
}
