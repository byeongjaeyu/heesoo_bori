// ===================== 로비(타이틀)·결과 화면 =====================
// ---------- screens ----------


import { trLeft } from '../core/trait.js';
import { cardPacks, cardPool } from '../core/card.js';
import { payOn, payOpen } from '../features/pay.js';
import { JELLY_UI, jellyGo, jellyIcon, jellyItem, jellyN, jellyOn } from '../features/jelly.js';
import { boostN } from '../core/boost.js';
import { cpnOpen } from '../features/coupon.js';
import { ICONS } from '../draw/sprites.js';
import { $ } from '../sys/dom.js';
import { fmtTime, inApp, isIOS } from '../core/util.js';
import { iconURL } from '../draw/sprite.js';
import { SND, audioInit, playBgm, setSound, sfx } from '../sys/audio.js';
import { mus } from '../sys/music.js';
import { INP, hideJoy } from '../sys/input.js';
import { boriNow, chByTale, curZone, DUNGEONS, setCurZone, taleOn, zoneCh, zoneTitle } from '../core/chapter.js';
import { taleNow } from '../core/diff.js';
import { taleAskHere, taleHere, taleRow, taleRowGo } from '../play/tale.js';
import { adventureGo, chapterDd, chapterDdBoot, chapterPick, chapterPickHtml } from '../play/chapter-flow.js';
import { ENDING, INTRO } from '../chapters/ch1.js';
import { GRIT, gritN, novice } from '../core/novice.js';
import { G } from '../core/state.js';
import { hasSave, loadGame, newPD, saveGame } from '../core/save.js';
import { calcStats, visEq } from '../core/items.js';
import { towerBest } from '../core/progress.js';
import { AUTO_REVIVE, batteryRevive, respawn, startZone } from '../play/zone.js';
import { JOBS, JOB_LV, jobOf } from '../core/job.js';
import { jobTag, jobTileHtml } from '../features/job.js';
import { closeKey, dlgTap, fadeTo, toast } from './dialog.js';
import { showHUD } from './hud.js';
import { confirmBox, lobbyMenu, menuClick, openMenu, updateSndBtn } from './menu.js';
import { PV, esc, pvpClick, pvpFaceURL, pvpNews, pvpNewsTxt, pvpNickSave, pvpOpen, pvpResClick, pvpSnap } from '../net/pvp.js';
import { infLeave } from '../play/inf.js';
import { huntWin } from './hunt.js';
import { huntStarSum } from '../core/hunt.js';
import { PXI, RK, entryRegister, fmtGold, rankClose, rankOpen, rankSync, rankTab, rewardCards, seasonModalShow, setSmNext } from '../net/rank.js';
import { cloudOpen } from '../net/cloud.js';
import { accGateShow, accLoginOpen, accOutside } from '../net/account.js';
import { aucOpen } from '../net/auction.js';
import { dailyAutoOpen, dailyClaimable, dailyOpen, dailyTakeAll } from '../features/daily.js';
import { shareOpen } from '../features/share.js';
import { RAID, raidBossURL, raidEnd, raidOpen } from '../net/raid.js';
import { sandOpen, sandShow, sandTile } from '../net/sand.js';
import { sandURL } from '../draw/sandart.js';
import { achTag } from '../features/achv.js';
import { idleClaim, idleReady, idleTake, idleTileHtml } from '../features/idle.js';
import { pack2Open, pack2Seen, packOpen, packSeen, packTileHtml } from '../features/pack.js';
import { msOpen, msReady, msTake, msTileHtml } from '../features/goal.js';
import { towerEnd, towerOpen } from '../play/tower.js';
import { plazaLeave, plazaOpen } from '../net/plaza.js';
import { boardBadge, boardOpen } from '../net/board.js';
import { guildBadge, guildOpen, guildRow } from '../net/guild.js';
import { friendBadge, friendOpen, friendRow } from '../net/friend.js';
import { guildEmbURL } from '../draw/guildart.js';
import { npcHint, questReady } from '../features/dadq.js';
import { endCut, playCut } from '../story/story.js';
import { E2KEY, e2Go, e2HideAll, e2MenuClick, e2Open, e2Pause, e2PauseClick, e2ResClick } from '../minigame/ep2core.js';
import { faceURL, volHtml } from './common.js';
import { WALK, walkLeft, walkOpen } from '../core/walk.js';
import { walkEnd, walkLobby } from '../play/walk.js';
import { tt, langNext, langToggle } from '../sys/i18n.js';
import { XCH_MAX } from '../core/refine.js';
import { lobbyTap } from './lobbyact.js';
import { RULES } from '../core/rules.js';
import { dbossEnd, dbossEndCard, dbossLeft, dbossLobby, dbossLvOk, dbossNew, dbossOpen, weekCardHtml, weekDg } from '../play/dboss.js';
import { hardClr, hardOpen } from '../core/hard.js';
import { NOTES, notesOpen } from '../features/notes.js';

export let TITLE_PD = /** @type {any} */ (null);
export function setTitlePd(pd) { TITLE_PD = pd; }
/** 로비 오른쪽 버튼 줄(패키지·보상함)은 프로필 아래, 로고는 그 줄과 안 겹치게 글자 크기를 줄임 */
/** 로비 아래 버튼 묶음의 위 끝 (화면 px) — 희수·보리가 그 위에 서게 (story.js renderTitle) */
export let LOBBY_LIM = 0;
function titleLayout() {
  if (FORCE_EASY || $('#title').hidden) return;
  const T0 = $('#title'), tr = T0.getBoundingClientRect(), z = tr.width / T0.offsetWidth || 1, tb = ($('#tbar').getBoundingClientRect().bottom - tr.top) / z; // z = 큰 화면 확대(--uz). 옛 브라우저는 잰 값이 이미 나눠져 있어서 1
  const R0 = $('#tsideR'); R0.style.transform = ''; R0.classList.remove('tight'); R0.style.top = Math.round(tb + 8) + 'px';
  { const h1 = $('.ttl h1'); h1.style.fontSize = ''; const lr = h1.getBoundingClientRect(), cx = lr.left + lr.width / 2, rr = R0.getBoundingClientRect();
    const room = (R0.children.length ? Math.min(rr.left - cx, cx - (tr.width - rr.right)) : tr.width / 2 - 10) - 6, half = lr.width / 2;
    if (half > room && room > 20) h1.style.fontSize = (parseFloat(getComputedStyle(h1).fontSize) * room / half).toFixed(1) + 'px'; }
  // 오른쪽 줄이 아래 모험 카드에 닿으면 작게, 그래도 넘치면 비율로 줄임
  const lim = $('#tbtns').getBoundingClientRect().top - 6;
  if (R0.getBoundingClientRect().bottom > lim) R0.classList.add('tight');
  LOBBY_LIM = $('#tbtns').getBoundingClientRect().top;
  const b = R0.getBoundingClientRect(); if (b.bottom > lim && b.height > 0) { R0.style.transformOrigin = 'top right'; R0.style.transform = `scale(${Math.max(0.55, (lim - b.top) / b.height).toFixed(3)})`; }
}
// 타일 글이 바뀌어 높이가 달라질 때(방치 보상 시간·회차 보상 등)도 다시 맞춤
let TL_RAF = 0;
if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { cancelAnimationFrame(TL_RAF); TL_RAF = requestAnimationFrame(() => { try { titleLayout(); } catch (e) { } }); }); for (const id of ['#tbar', '#tbtns', '#tsideR']) { const el = $(id); if (el) ro.observe(el); } }
for (const k of ['resize', 'hb-fit']) addEventListener(k, () => { try { titleLayout(); } catch (e) { } });

/** 로비 시트: 아래 탭(도전·상점·거래·소셜)·⚙ 설정·보상함. 로비 위 창을 닫고 돌아오면 열려 있던 시트를 다시 엶 */
let TSHEET = '';
const NAV_HI = { play: 'play', dg: 'play', shop: 'shop', soc: 'soc' };
function sheetShow(k) {
  TSHEET = k; const sh = $('#tsheet'); if (!sh) return; sh.hidden = !k;
  for (const p of sh.querySelectorAll('.tsp')) /** @type {HTMLElement} */ (p).hidden = /** @type {HTMLElement} */ (p).dataset.nav !== k;
  for (const b of document.querySelectorAll('#tnav .tnv')) b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.nav === (NAV_HI[k] || 'home'));
}
const sheetToggle = k => { sfx('select'); sheetShow(TSHEET === k ? '' : k); };
/** 받을 보상 수 (출석·미션 + 방치 + 회차 이정표) */
const rewCount = pd => pd ? dailyClaimable(pd) + (idleReady(pd) ? 1 : 0) + msReady(pd).length : 0;
/** 보상함 「모두 받기」: 출석·미션·방치·회차를 한 번에 */
function rewAll() {
  const pd = loadGame(); if (!pd) return;
  const b = { gold: pd.gold, stones: pd.stones || 0, auto: pd.autoBonus || 0 }, what = [], extra = [];
  if (dailyTakeAll(pd).length) what.push(tt('ui/lobby.40'));
  const ir = idleTake(pd); if (ir) { what.push(tt('ui/lobby.41')); if (ir.up.lv) extra.push(tt('features/idle.10', { lv: ir.up.lv })); if (ir.up.aw) extra.push(tt('features/idle.11', { aw: ir.up.aw })); }
  const mr = msTake(pd); if (mr) { what.push(tt('ui/lobby.42')); extra.push(...mr.extra); }
  if (!what.length) { toast(tt('ui/lobby.43'), 'sub'); return; }
  G.pd = pd; saveGame(); setTitlePd(pd); sfx('lvl');
  const cards = [{ kind: 'gold', amount: pd.gold - b.gold }, { kind: 'xp', amount: ir ? ir.r.xp : 0 }, { kind: 'stones', amount: (pd.stones || 0) - b.stones }, { kind: 'auto', amount: (pd.autoBonus || 0) - b.auto }].filter(c => c.amount > 0);
  $('#seasonModalBody').innerHTML = `<div class="sgot"><div class="sbig">${PXI('chest')}</div><h2>${tt('ui/lobby.44')}<br><em>${what.join(' · ')}</em></h2>`
    + (extra.length ? `<p class="smsub">${extra.join('<br>')}</p>` : '') + rewardCards(cards, true) + '</div>';
  setSmNext(() => showTitle()); seasonModalShow();
}
/** 도전 시트 (12/22 사용자 「도전 누르면 나오는 것들 너무 많아」): 줄 12개 → 타일 6개. 위 = 매일 횟수가 차는 것, 아래 = 언제든. 보스 던전 8개는 한 타일로 묶고 누르면 dgSheetHtml */
function playSheetHtml(saved, head, raidImg) {
  const tile = (id, cls, img, name, sm, off, nw, gd) => `<button class="tmode ${cls}${off ? ' off' : ''}" id="${id}">${img}<b>${name}</b><small>${sm}</small>${nw ? '<em class="tnew">NEW</em>' : ''}${gd ? `<i class="tgd">${gd}</i>` : ''}</button>`, I = k => `<img src="${iconURL('i_' + k, ICONS[k])}" alt="">`;
  const left = (n, max) => n ? tt('ui/lobby.99', { n }) : tt('ui/lobby.100'), wl = walkLeft(saved);
  const ids = Object.keys(DUNGEONS), nw = dbossNew(saved).length, open = ids.filter(id => dbossOpen(saved, id)), dl = open.reduce((a, id) => a + dbossLeft(saved, id), 0), D0 = DUNGEONS[ids[0]];
  const my = typeof RAID !== 'undefined' && RAID.info && RAID.info.my, rl = my ? Math.max(0, RULES.raid.tries - (my.tries_today || 0)) : -1;
  return tt('ui/lobby.119', { v1: head(tt('ui/lobby.49')) })
    + tile('tWalk', 'm-walk', `<img src="${faceURL('bori')}" alt="">`, tt('ui/lobby.95'), walkOpen(saved) ? left(wl) : tt('ui/lobby.101'), !wl)
    + tile('tDg', 'm-dg', `<img src="${raidBossURL(DUNGEONS[open.length ? open[open.length - 1] : ids[0]].boss)}" alt="">`, tt('ui/lobby.102'), open.length ? nw ? tt('ui/lobby.121', { nw }) : left(dl) : tt('ui/lobby.103', { lv: D0.lv }), !dl, nw)
    + (sandShow() ? tile('tRaid', 'm-raid', `<img src="${sandURL(0)}" alt="">`, tt('ui/lobby.144'), sandTile(), false, false, tt('ui/lobby.148')) : tile('tRaid', 'm-raid', `<img src="${raidImg}" alt="">`, tt('ui/lobby.104'), rl < 0 ? tt('ui/lobby.105', { tries: RULES.raid.tries }) : left(rl), !rl))
    + tt('ui/lobby.106')
    + tile('tInf', 'm-inf', I('net'), tt('ui/lobby.107'), huntStarSum(saved) ? tt('ui/lobby.108', { n: huntStarSum(saved) }) : tt('ui/lobby.109'))
    + tile('tTower', 'm-tower', I('tower'), tt('ui/lobby.110'), towerBest(saved) ? tt('ui/lobby.111', { v1: towerBest(saved) }) : tt('ui/lobby.112'))
    + tile('tPvp', 'm-pvp', I('swords'), tt('ui/lobby.113'), pvpNewsTxt() || tt('ui/lobby.114')) + '</div>' + '</div>';
}
/** 보스 던전 고르기: 8개를 두 칸씩. 남은 횟수 또는 여는 조건만 */
function dgSheetHtml(saved) {
  const nw = dbossNew(saved), wk = weekDg(saved);
  return tt('ui/lobby.115', { tries: DUNGEONS.ev.tries })
    + Object.keys(DUNGEONS).map((id, n) => { /* 이번 주 던전은 맨 위 두 칸 (CSS order) */ const D = DUNGEONS[id], ok = dbossOpen(saved, id), l = dbossLeft(saved, id);
      return `<button class="tdg${ok ? l ? '' : ' done' : ' lock'}${wk === id ? ' wk' : ''}" id="tDboss${n ? n + 1 : ''}" data-dg="${id}"><u class="tdbp"><img class="tdbimg" src="${raidBossURL(D.boss)}" alt="">${hardClr(saved, D.boss) ? '<s class="hdm1"></s>' : hardOpen(saved, D.boss) ? tt('ui/lobby.140') : ''}</u><span><b>${D.name}</b><i>${ok ? l ? tt('ui/lobby.116', { l }) : tt('ui/lobby.117') : dbossLvOk(saved, id) ? tt('ui/lobby.118', { chNeed: D.chNeed }) : tt('ui/lobby.103', { lv: D.lv })}</i></span>${wk === id ? tt('ui/lobby.137') : nw.includes(id) ? '<em class="tnew">NEW</em>' : ''}</button>`; }).join('') + '</div></div>';
}
/** 필드 「로비로」 버튼 (12/23 사용자 「사냥맵에서 바로 로비로 — 지금은 나가는 방법이 너무 어려워」): 사냥 중엔 저장하고 바로, 보스전·도전 중엔 한 번 물어보고(그 도전의 결과 처리까지) 나감 */
export function homeGo() {
  if (G.state !== 'play' || G.pvp || G.plaza) return; const why = tt('ui/lobby.124');
  const out = () => { if (G.inf) infLeave(); else { saveGame(); showTitle(); } sfx('select'); };
  const end = G.raid ? () => raidEnd(why) : G.tower ? () => towerEnd(false, why) : G.dboss ? () => dbossEnd(false, why) : G.walk ? () => walkEnd(false, why) : out;
  if (!(G.raid || G.tower || G.dboss || G.walk || G.inf || (G.boss && !G.boss.dead))) { out(); return; }
  G.state = 'menu'; INP.atk = false; INP.joy.on = false; hideJoy(); // 물어보는 동안 멈춤
  const back = f => () => { if (G.state === 'menu') G.state = 'play'; if (f && G.state === 'play') f(); };
  confirmBox(G.raid ? tt('ui/lobby.125') : G.walk ? tt('ui/lobby.126') : G.tower || G.dboss ? tt('ui/lobby.127') : G.inf ? tt('ui/lobby.128') : tt('ui/lobby.129'), back(end), back());
}
export function showTitle() {
  if (G.state !== 'title') TSHEET = ''; // 게임·메뉴에서 돌아오면 시트는 닫힌 채로
  if (typeof rankSync === 'function') { rankSync(); entryRegister(); dailyAutoOpen(); }
  if (G.plaza) plazaLeave(true);
  if (typeof accGateShow === 'function') setTimeout(accGateShow, 0);
  G.inf = null; G.raid = null; G.tower = null; G.dboss = null; G.walk = null; G.auto = false; G.autoMove = null; G.state = 'title'; showHUD(false); if (typeof e2HideAll === 'function') e2HideAll(); $('#title').hidden = false; $('#endScr').hidden = true; $('#death').hidden = true; $('#dlg').hidden = true; $('#skip').hidden = true; $('#mission').hidden = true;
  const saved = hasSave() ? loadGame() : null;
  let e2s = null; try { e2s = JSON.parse(localStorage.getItem(E2KEY) || 'null'); } catch (e) { }
  const e2n = e2s ? (e2s.stars || []).reduce((a, b) => a + (b || 0), 0) : 0;
  if (FORCE_EASY) {
    $('#tbar').innerHTML = $('#tsideR').innerHTML = $('#tnav').innerHTML = $('#tsheet').innerHTML = ''; $('#tsheet').hidden = true;
    $('#tbtns').innerHTML = tt('ui/lobby.33', { v1: e2s ? tt('ui/lobby.1') : tt('ui/lobby.2'), v2: e2s ? tt('ui/lobby.3') + e2n + '/24' : tt('ui/lobby.4'), v3: SND.on ? tt('ui/lobby.5') : tt('ui/lobby.6') });
    $('#tEp2').onclick = () => { audioInit(); e2Open(); };
    $('#tSnd').onclick = () => { audioInit(); setSound(!SND.on); showTitle(); };
    playBgm(mus('title')); return;
  }
  if (saved) { packSeen(saved); pack2Seen(saved); }
  TITLE_PD = saved; const I = (k, ic) => `<img src="${iconURL('i_' + k, ICONS[ic || k])}" alt="">`;
  // 상단: 내 희수(누르면 내 정보) · ⚙ 설정 / 골드·강화석
  let prof = '';
  if (saved) { let pw = 0; const keep = G.pd; try { G.pd = saved; pw = pvpSnap().power; } catch (e) { } G.pd = keep; G.st = null;
    const nick = (typeof PV !== 'undefined' && PV.me && PV.me.nickname) || tt('ui/lobby.7');
    prof = tt('ui/lobby.34', { v1: pvpFaceURL(visEq(saved), saved.look && saved.look.hair), v2: saved.title && (saved.ach || {})[saved.title] ? achTag(saved.title) : '', v3: (saved.gd ? `<img class="gpf" src="${guildEmbURL(saved.gd.e, saved.gd.c)}" alt="">` : '') + jobTag(jobOf(saved)), v4: esc(nick), lv: saved.lv, v5: saved.aw ? ' ★' + saved.aw : '', v6: saved.cleared ? ' · ' + (saved.cleared + 1) + tt('ui/lobby.8') : '', v7: pw.toLocaleString() }); }
  $('#tbar').innerHTML = prof + `<button class="ticon tgear" id="tGear" aria-label="${tt('ui/lobby.45')}">${I('gear')}</button>`
    + (saved ? `<div class="tcur"><span>${I('gcoin')}${fmtGold(saved.gold)}</span><span>${I('stone')}${(saved.stones || 0).toLocaleString()}</span>${jellyOn() ? `<button id="tJel" class="tjel">${jellyIcon()}<b>${jellyN().toLocaleString()}</b><i>+</i></button>` : ''}</div>` : '');
  // 오른쪽: 기간 한정(패키지·전직 가능) + 보상함
  const rn = rewCount(saved);
  $('#tsideR').innerHTML = saved ? packTileHtml(saved) + jobTileHtml(saved) + `<button class="ticon trew" id="tRew">${I('chest')}<small>${tt('ui/lobby.44')}</small>${rn ? `<em class="dot n">${rn}</em>` : ''}</button>` : '';
  // 아래: 장 고르기 + 모험 계속하기 (한 카드)
  $('#tbtns').innerHTML = saved ? weekCardHtml(saved) + `<div class="tadv">${chapterPickHtml(saved)}<button class="btn pk tstart" id="tCont"><span>${taleOn(saved, zoneCh(curZone(saved))) || chByTale(saved, zoneCh(curZone(saved))) ? tt('ui/lobby.149') : tt('ui/lobby.46')}</span><small>${zoneCh(curZone(saved)) === 2 ? tt('ui/lobby.24') : ''}${zoneTitle(saved, curZone(saved))} · Lv.${saved.lv}</small></button>${taleRow(saved)}</div>` : tt('ui/lobby.25') + `<button class="tlogin" id="tLogin">${inApp(navigator.userAgent) ? (isIOS(navigator.userAgent) ? tt('ui/lobby.138') : tt('ui/lobby.139')) : tt('net/account.36')}</button>`;
  // 맨 아래 탭
  const bagDot = saved && ((saved.lv >= JOB_LV && !JOBS[saved.job]) || saved.sp > 0 || trLeft(saved) > 0 || saved.newItem || saved.newBori || saved.achNew || (saved.ap || 0) > 0 || (cardPacks(saved) > 0 && cardPool(saved).length > 0));
  const nh = npcHint(saved);
  const nv = (k, id, ic, name, dot) => `<button class="tnv" data-nav="${k}" id="${id}">${I(ic)}<small>${name}</small>${dot ? '<em class="dot"></em>' : ''}</button>`;
  $('#tnav').innerHTML = nv('home', 'tHome', 'house', tt('ui/lobby.47')) + (saved ? nv('grow', 'tBag', 'bag', tt('ui/lobby.48'), bagDot) + nv('play', 'tPlay', 'swords', tt('ui/lobby.49'), walkLeft(saved) > 0 || dbossNew(saved).length > 0) + nv('shop', 'tShop', 'auc', tt('ui/lobby.50')) : '') + nv('soc', 'tSoc', 'chat', tt('ui/lobby.51'), nh.dot);
  // 시트 (도전·상점·거래·소셜·설정·보상함)
  const row = (id, img, b, sm, right = '<i class="tget off">›</i>') => `<button class="trow" id="${id}">${img}<span><b>${b}</b><small>${sm}</small></span>${right}</button>`;
  const head = (b, sm = '') => `<div class="tsh"><b>${b}</b>${sm ? `<small>${sm}</small>` : ''}</div>`;
  const rb = (typeof RAID !== 'undefined' && RAID.info && RAID.info.boss) || 'boss4';
  const dn = saved ? dailyClaimable(saved) : 0;
  $('#tsheet').innerHTML = `<div class="tsh-bg"></div><div class="tsh-box"><i class="tsh-grab"></i>`
    + (saved ? playSheetHtml(saved, head, raidBossURL(rb)) + dgSheetHtml(saved)
      + `<div class="tsp" data-nav="shop" hidden>${head(tt('ui/lobby.50'))}`
      + (jellyOn() ? row('tPay', jellyIcon(), tt('ui/lobby.131'), tt('ui/lobby.132'), `<i class="tjn">${jellyIcon()}${jellyN().toLocaleString()}</i>`) : '')
      + row('tXch', I('stone'), tt('ui/lobby.53'), tt('ui/lobby.54', { max: XCH_MAX.toLocaleString() }))
      + row('tAuc', I('auc'), tt('ui/lobby.55'), tt('ui/lobby.56'))
      + row('tXc', I('swords'), tt('ui/lobby.57'), tt('ui/lobby.58')) + '</div>' : '')
    + `<div class="tsp" data-nav="soc" hidden>${head(tt('ui/lobby.51'))}`
    + row('tRank', I('trophy'), tt('ui/lobby.59'), tt('ui/lobby.60'))
    + (saved ? row('tPlaza', I('chat'), tt('ui/lobby.61'), nh.sub || tt('ui/lobby.62'), nh.tag ? `<i class="tget">${nh.tag}</i>` : undefined) + (() => { const q = friendRow(); return row('tFriend', I('heart'), tt('ui/lobby.142'), q.sm, q.tag ? `<i class="tget">${q.tag}</i>` : undefined); })() + (() => { const q = guildRow(saved); return row('tGuild', saved.gd ? `<img src="${guildEmbURL(saved.gd.e, saved.gd.c)}" alt="">` : I('swords'), tt('ui/lobby.141'), q.sm, q.tag ? `<i class="tget">${q.tag}</i>` : undefined); })() + row('tShare', I('camera'), tt('ui/lobby.63'), tt('ui/lobby.64')) : '')
    + (FORCE_EASY ? '' : row('tBoard', I('bubble'), tt('ui/lobby.79'), tt('ui/lobby.80'))) + '</div>'
    + `<div class="tsp" data-nav="set" hidden>${head(tt('ui/lobby.45'))}`
    + row('tSnd', I('sound'), tt('ui/lobby.65'), tt('ui/lobby.66'), `<i class="tget${SND.on ? '' : ' off'}">${SND.on ? 'ON' : 'OFF'}</i>`) + volHtml()
    + `<button class="trow" id="tLang"><b class="tlg">${langNext().code}</b><span><b>${langNext().name}</b><small>${tt('ui/lobby.67')}</small></span><i class="tget off">›</i></button>`
    + (FORCE_EASY ? '' : row('tCpn', I('coupon'), tt('ui/lobby.122'), tt('ui/lobby.123'))) + row('tCloud', I('phone'), tt('ui/lobby.68'), tt('ui/lobby.69'))
    + (saved ? row('tInfo', I('cal'), tt('ui/lobby.70'), tt('ui/lobby.71')) : '') + (FORCE_EASY ? '' : row('tNotes', I('bubble'), tt('ui/lobby.88'), NOTES[0].date + tt('ui/lobby.89'))) + '</div>'
    + (saved ? `<div class="tsp" data-nav="rew" hidden>${head(tt('ui/lobby.44'), rn ? tt('ui/lobby.72', { rn }) : '')}`
      + row('tDaily', I('cal'), tt('ui/lobby.73'), dn ? tt('ui/lobby.74', { dn }) : tt('ui/lobby.75'), dn ? `<i class="tget">${tt('ui/lobby.76')}</i>` : undefined)
      + idleTileHtml(saved) + msTileHtml(saved)
      + (FORCE_EASY ? '' : row('tQuest', I('bubble'), tt('ui/lobby.82'), questReady(saved) ? tt('ui/lobby.83') : tt('ui/lobby.84'), questReady(saved) ? tt('ui/lobby.85') : undefined))
      + `<button class="btn pk trall" id="tRewAll"${rn ? '' : ' disabled'}>${rn ? tt('ui/lobby.77', { rn }) : tt('ui/lobby.78')}</button></div>` : '')
    + '</div>';
  sheetShow(TSHEET && $(`#tsheet .tsp[data-nav="${TSHEET}"]`) ? TSHEET : '');
  $('#tsheet .tsh-bg').onclick = () => sheetShow('');
  if (!IS_V2) for (const h of document.querySelectorAll('#tsheet .tsh')) { h.insertAdjacentHTML('beforeend', `<button class="xbtn" type="button" aria-label="${tt('html.87')}">✕</button>`); /** @type {HTMLElement} */ (h.lastChild).onclick = () => { sfx('select'); sheetShow(''); }; } // V2 는 자기 X 를 붙임
  for (const b of document.querySelectorAll('#tnav .tnv')) { const k = /** @type {HTMLElement} */ (b).dataset.nav;
    /** @type {HTMLElement} */ (b).onclick = () => { audioInit(); if (k === 'home') { sfx('select'); sheetShow(''); } else if (k === 'grow') { sfx('select'); sheetShow(''); lobbyMenu(); } else sheetToggle(k); }; }
  $('#tGear').onclick = () => { audioInit(); sheetToggle('set'); };
  if ($('#tRew')) $('#tRew').onclick = () => { audioInit(); sheetToggle('rew'); };
  if ($('#tRewAll')) $('#tRewAll').onclick = () => { audioInit(); rewAll(); };
  if ($('#tPack')) $('#tPack').onclick = () => { audioInit(); packOpen(); };
  if ($('#tJob')) $('#tJob').onclick = () => { audioInit(); lobbyMenu('job'); };
  if ($('#tPack2')) $('#tPack2').onclick = () => { audioInit(); pack2Open(); };
  if ($('#tIdle')) $('#tIdle').onclick = () => { audioInit(); idleClaim(); };
  if ($('#tQuest')) $('#tQuest').onclick = () => { audioInit(); sfx('select'); sheetShow(''); lobbyMenu('quest'); };
  if ($('#tGoal')) $('#tGoal').onclick = () => { audioInit(); sfx('select'); msOpen(); };
  if ($('#tTower')) $('#tTower').onclick = () => { audioInit(); towerOpen(); };
  if ($('#tCpn')) $('#tCpn').onclick = () => { audioInit(); cpnOpen(); };
  if ($('#tNotes')) $('#tNotes').onclick = () => { audioInit(); sfx('select'); notesOpen(); };
  if ($('#tWeek')) $('#tWeek').onclick = () => { audioInit(); sfx('select'); dbossLobby(weekDg(saved)); };
  if ($('#tWalk')) $('#tWalk').onclick = () => { audioInit(); sfx('select'); walkLobby(); };
  if ($('#tDg')) { $('#tDg').onclick = () => { audioInit(); sheetToggle('dg'); }; $('#tDgBack').onclick = () => sheetToggle('play'); }
  for (const b of document.querySelectorAll('.tdg')) /** @type {HTMLElement} */ (b).onclick = () => { audioInit(); dbossLobby(b.getAttribute('data-dg')); };
  if ($('#tXch')) $('#tXch').onclick = () => { audioInit(); sfx('select'); lobbyMenu('shop'); };
  if ($('#tXc')) $('#tXc').onclick = () => { audioInit(); aucOpen('xchg'); };
  if ($('#tPay')) $('#tPay').onclick = () => { audioInit(); payOpen(); }; if ($('#tJel')) $('#tJel').onclick = () => { audioInit(); payOpen(payOn() && !jellyN() ? 'charge' : 'shop'); };
  if ($('#tInfo')) $('#tInfo').onclick = () => { audioInit(); sfx('select'); lobbyMenu('info'); };
  if (saved) { $('#tRaid').onclick = () => { audioInit(); if (sandShow()) { sfx('select'); sandOpen(); } else raidOpen(); }; $('#tPvp').onclick = () => { audioInit(); pvpOpen(); }; $('#tInf').onclick = () => { audioInit(); sfx('select'); huntWin(); };
    $('#tShare').onclick = () => { audioInit(); shareOpen(); };
    $('.tprof').onclick = () => { audioInit(); sfx('select'); lobbyMenu('look'); };
    $('#tCont').onclick = () => { audioInit(); adventureGo(loadGame() || saved); };
    { const b = $('#tTale'); if (b) b.onclick = () => { audioInit(); sfx('select'); taleRowGo(); }; }
    for (const b of document.querySelectorAll('.tch')) /** @type {HTMLElement} */ (b).onclick = () => { audioInit(); chapterPick(+b.getAttribute('data-ch')); };
    if ($('#tChSel')) { chapterDdBoot(); $('#tChSel').onclick = () => { audioInit(); sfx('select'); chapterDd(); }; } }
  $('#tRank').onclick = () => { audioInit(); rankOpen('title'); };
  $('#tCloud').onclick = () => { audioInit(); cloudOpen('title'); };
  if ($('#tLang')) $('#tLang').onclick = () => langToggle();
  if ($('#tAuc')) $('#tAuc').onclick = () => { audioInit(); aucOpen(); };
  if ($('#tDaily')) $('#tDaily').onclick = () => { audioInit(); dailyOpen(); };
  if ($('#tPlaza')) $('#tPlaza').onclick = () => { audioInit(); sfx('select'); plazaOpen(); };
  if ($('#tBoard')) $('#tBoard').onclick = () => { audioInit(); sfx('select'); boardOpen(); };
  if ($('#tGuild')) $('#tGuild').onclick = () => { audioInit(); sfx('select'); guildOpen(); };
  if ($('#tFriend')) $('#tFriend').onclick = () => { audioInit(); sfx('select'); friendOpen(); };
  boardBadge(); pvpNews(); guildBadge(); friendBadge();
  if ($('#tNew')) $('#tNew').onclick = () => { audioInit(); newGame(); };
  if ($('#tLogin')) $('#tLogin').onclick = () => { audioInit(); sfx('select'); if (inApp(navigator.userAgent)) accOutside(); else accLoginOpen(); };
  $('#tSnd').onclick = () => { audioInit(); setSound(!SND.on); showTitle(); };
  titleLayout(); requestAnimationFrame(() => titleLayout()); setTimeout(() => { try { titleLayout(); } catch (e) { } }, 400); if (document.fonts) document.fonts.ready.then(() => { try { titleLayout(); } catch (e) { } });
  playBgm(mus('title'));
}
JELLY_UI.title = () => showTitle();
export function newGame() { G.pd = newPD(); saveGame(); $('#title').hidden = true; G.world = null; calcStats(); playCut(INTRO, () => startZone(0)); }
export function showDeath() {
  const gn = gritN(G.pd), ga = Math.round(GRIT.atk * gn * 100), gc = Math.round(GRIT.cut * gn * 100);
  $('#death p').innerHTML = gn ? tt('ui/lobby.120', { gn, ga, gc }) : G.inf ? tt('ui/lobby.27') : G.boss && G.boss.rage ? tt('ui/lobby.143') : taleNow() ? tt('ui/lobby.150') : boriNow() ? tt('ui/lobby.130') : tt('ui/lobby.28'); $('#death').hidden = false;
  const b = $('#reviveBtn'); if (!b.dataset.txt) b.dataset.txt = b.textContent; b.textContent = b.dataset.txt; clearInterval(G.reviveTimer);
  // 보조배터리 (12/24, 젤리 상점): 그 자리에서 바로 — 골드·보스 체력 그대로. 이야기로 보는 중엔 그냥 일어나도 잃는 게 없어서 안 권함. 없으면 젤리로 바로 하나 사서 꽂기. 「자동 꽂기」면 자동사냥 중 저절로
  let q = $('#batBtn'); if (!q) { q = document.createElement('button'); q.id = 'batBtn'; b.parentNode.insertBefore(q, b); }
  const bats = boostN(G.pd, 'b'), ba = jellyItem('ba1'), buy = !bats && jellyOn() && ba && jellyN() >= Number(ba[1]), self = !!(G.auto && bats && !taleNow() && G.pd.boost && G.pd.boost.auto);
  const label = s => `<img src="${iconURL('i_battery', ICONS.battery)}" alt=""><span><b>${bats ? tt('ui/lobby.133') : tt('ui/lobby.134')}${s || ''}</b><small>${bats ? tt('ui/lobby.135', { bats }) : tt('ui/lobby.136', { v1: ba ? ba[1] : 0 })}</small></span>`;
  q.hidden = !(bats || buy) || taleNow(); q.disabled = false; q.className = 'btn batbtn'; q.innerHTML = label();
  const plug = () => { clearInterval(G.reviveTimer); $('#death').hidden = true; batteryRevive(); };
  q.onclick = async () => { if (bats) { plug(); return; } q.disabled = true; clearInterval(G.reviveTimer); b.textContent = b.dataset.txt; if (await jellyGo('ba1') && G.state === 'dead' && !$('#death').hidden) plug(); else showDeath(); };
  { let w = $('#taleBtn'); if (!w) { w = document.createElement('button'); w.id = 'taleBtn'; w.className = 'btn wh'; b.parentNode.appendChild(w); } const s = taleHere(); w.hidden = !s; w.textContent = s; w.onclick = () => { clearInterval(G.reviveTimer); b.textContent = b.dataset.txt; taleAskHere(); }; } // 이야기로 이어 보기 (11장부터)
  if (!G.auto) return; let n = AUTO_REVIVE.sec; const tick = () => { const s = tt('ui/lobby.81', { txt: '', n }); if (self) q.innerHTML = label(s); else b.textContent = tt('ui/lobby.81', { txt: b.dataset.txt, n }); };
  tick(); G.reviveTimer = setInterval(() => { if (G.state !== 'dead' || $('#death').hidden) { clearInterval(G.reviveTimer); return; } if (--n <= 0) { if (self) plug(); else { clearInterval(G.reviveTimer); $('#death').hidden = true; respawn(); } } else tick(); }, 1000);
}
function showEnd() {
  G.state = 'end'; $('#endScr h1').textContent = tt('play/chapter-flow.6', { c: 1 }); $('#endScr h2').textContent = tt('ui/lobby.29'); const s = G.pd.stats; showHUD(false);
  $('#endStats').innerHTML = tt('ui/lobby.30', { lv: G.pd.lv, kills: s.kills, ults: s.ults, eaten: s.eaten, deaths: s.deaths, v1: fmtTime(s.time) });
  $('#endBtns').innerHTML = tt('ui/lobby.39', { v1: G.pd.cleared + 1, v2: G.pd.cleared >= 2 ? tt('ui/lobby.31') : (G.pd.cleared >= 1 ? tt('ui/lobby.32') : '') });
  $('#endScr').hidden = false;
  $('#eAgain').onclick = () => { $('#endScr').hidden = true; setCurZone(G.pd, 0); saveGame(); fadeTo(() => startZone(0)); };
  $('#eTitle').onclick = () => { $('#endScr').hidden = true; setCurZone(G.pd, 0); saveGame(); showTitle(); };
  dbossEndCard(1, () => { $('#endScr').hidden = true; setCurZone(G.pd, 0); saveGame(); });
}
export function startEnding() { showHUD(false); playCut(ENDING, () => { showEnd(); }); }

export function setupUI() {
  $('#rankTabs').addEventListener('click', e => { const b = e.target.closest('[data-rt]'); if (b) { sfx('select'); rankTab(b.dataset.rt); } }); $('#rankClose').onclick = () => { sfx('select'); rankClose(); };
  window.addEventListener('keydown', closeKey, true);
  $('#pvp').addEventListener('click', pvpClick); $('#pvpRes').addEventListener('click', pvpResClick);
  $('#pvpNickOk').onclick = () => pvpNickSave(); $('#pvpNickNo').onclick = () => { $('#pvpNick').hidden = true; if (RK.joining) { RK.joining = false; return; } if (!PV.me) { $('#pvp').hidden = true; showTitle(); } };
  $('#pvpNickIn').addEventListener('keydown', e => { if (e.key === 'Enter') pvpNickSave(); });
  $('#menu').addEventListener('click', menuClick);
  $('#menuBtn').addEventListener('click', () => { audioInit(); openMenu(); });
  $('#homeBtn img').src = iconURL('sk_house', ICONS.house); $('#homeBtn').addEventListener('click', () => { audioInit(); homeGo(); });
  $('#sndBtn').addEventListener('click', () => { audioInit(); setSound(!SND.on); updateSndBtn(); });
  $('#dlg').addEventListener('pointerdown', e => { e.stopPropagation(); audioInit(); dlgTap(); });
  $('#skip').addEventListener('click', e => { e.stopPropagation(); if (G.state === 'cut') endCut(); });
  $('#reviveBtn').addEventListener('click', () => { clearInterval(G.reviveTimer); $('#death').hidden = true; respawn(); });
  $('#title').addEventListener('pointerdown', e => { audioInit(); lobbyTap(e); });
  updateSndBtn();
  $('#e2menu').addEventListener('click', e2MenuClick);
  $('#e2res').addEventListener('click', e2ResClick);
  $('#e2pauseBox').addEventListener('click', e2PauseClick);
  $('#e2start').addEventListener('click', () => { audioInit(); e2Go(); });
  $('#e2pause').addEventListener('click', () => e2Pause(true));
}
