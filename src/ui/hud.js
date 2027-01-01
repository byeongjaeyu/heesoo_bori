// ===================== 필드 HUD =====================
// ---------- HUD ----------


import { skCd, skMp, trLeft, trMods } from '../core/trait.js';
import { boostLeft } from '../core/boost.js';
import { boostTime } from '../features/jelly.js';
import { photoN10 } from '../chapters/ch10.js';
import { partyCount } from '../net/party.js';
import { sandBar, sandHud } from '../net/sand.js';
import { ICONS } from '../draw/sprites.js';
import { $ } from '../sys/dom.js';
import { iconURL } from '../draw/sprite.js';
import { FOODS, FOOD_ORDER, SKILLS, SKILL_EVO, ZONES, awkNeed, xpNeed } from '../core/data.js';
import { chCleared, DUNGEONS, isChLast } from '../core/chapter.js';
import { G } from '../core/state.js';
import { taleNow } from '../core/diff.js';
import { sk } from '../core/save.js';
import { zoneQuota } from '../core/loop.js';
import { pickQuickFood, POT_EMERG } from '../play/food.js';
import { boriFeeds } from '../play/bori.js';
import { MAX_LV } from '../core/progress.js';
import { itemURL } from '../draw/render.js';
import { FINE, faceURL } from './common.js';
import { HUNT, huntKills, huntStars } from '../core/hunt.js';
import { AUTO_BETA, autoLeft, mmss } from '../play/auto.js';
import { rageLeft } from '../play/rage.js';
import { buddyActive, buddyLeftTxt, buddyUsedToday } from '../net/buddy.js';
import { walkHud } from '../play/walk.js';
import { LANG, tt } from '../sys/i18n.js';
import { JOBS, JOB_SK, jobForm, jobOf } from '../core/job.js';
import { boriNow, skEvo, skEvoOpen } from '../core/chapter.js';
import { gritN, novice } from '../core/novice.js';
import { skUpOpen } from './menu.js';

const HC = {}; let HE = null;
function hset(k, fn, v) { if (HC[k] === v) return; HC[k] = v; fn(v); }
export function showHUD(on) { document.body.classList.toggle('inSand', !!(on && G.raid && G.raid.sand));
  $('#hud').hidden = !on; $('#ctrl').hidden = !on; $('#keyHint').hidden = !on || !FINE;
  if (on) { for (const k in HC) delete HC[k]; setHudImages(); }
}
const SKBTN = [['smash', 'bS1'], ['nag', 'bS2'], ['flash', 'bS3'], ['menhera', 'bULT']];
export function setHudImages() {
  const asB = boriNow(); $('#pfImg').src = faceURL(asB ? 'bori' : 'hee'); $('#boriImg').src = faceURL('bori'); $('#coinImg').src = iconURL('coin', ICONS.coin);
  const w = G.pd.eq.weapon; $('#atkImg').src = asB ? iconURL('sk_bk_bite', ICONS.bk_bite) : w === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(w);
  $('#ctrl .atk').classList.toggle('evo', !!skEvo(G.pd, 'fist') && sk('fist') > 0); // 등짝 강타: 공격 버튼 금테
  for (const [id, b] of SKBTN) { // 진화형이면 아이콘·이름표가 바뀜 (SKILL_EVO)
    const F = jobForm(G.pd, id), E = F || (skEvo(G.pd, id) ? SKILL_EVO[id] : null), ic = E ? E.icon : SKILLS[id].icon, el = $('#' + b), sm = $('#' + b + ' small'); // 전직했으면 직업 스킬 (12/22, core/job.js JOB_FORM)
    if (F) el.style.setProperty('--jc', F.color || JOBS[jobOf(G.pd)].color);
    $('#' + b + ' img').src = iconURL('sk_' + ic, ICONS[ic]); if (sm.dataset.base == null) sm.dataset.base = sm.textContent; sm.textContent = E ? E.short : sm.dataset.base; el.classList.toggle('evo', F ? skEvoOpen(G.pd, id) : !!E); el.classList.toggle('jf', !!F);
  }
}
/** HUD 골드: 큰 수는 줄여서 (12/7 사용자 스크린샷 — 40억대 골드가 HP·MP 막대를 덮음) — 백만 아래는 그대로, 1억 아래는 「1,234만」, 그 위는 「40.1억」 */
export function hudGold(n) {
  n = Math.floor(n || 0); if (n < 1e6) return n.toLocaleString();
  if (LANG !== 'ko') return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  return n < 1e8 ? Math.floor(n / 1e4).toLocaleString() + tt('ui/hud.25') : (Math.floor(n / 1e7) / 10).toLocaleString() + tt('ui/hud.26');
}
/** 켜 둔 부스터 (12/24, 젤리 상점): 왼쪽 보리 줄 아래 아이콘 + 남은 시간 */
function boostHud(pd) {
  const on = !G.plaza && !G.walk && !G.raid && !G.pvp, t = on ? [['x', 'boostx', tt('ui/hud.30')], ['g', 'boostg', tt('ui/hud.31')]].filter(([k]) => boostLeft(pd, k) > 0).map(([k, ic, n]) => ic + '|' + n + '|' + boostTime(boostLeft(pd, k))).join('/') : '';
  hset('boost', v => {
    let el = $('#boostHud'); if (!el) { if (!v) return; el = document.createElement('div'); el.id = 'boostHud'; $('#hud').appendChild(el); }
    el.hidden = !v; el.innerHTML = v ? v.split('/').map(q => { const [ic, n, s] = q.split('|'); return `<span title="${n}"><img src="${iconURL('i_' + ic, ICONS[ic])}" alt="${n}">${s}</span>`; }).join('') : '';
  }, t);
}
/** 스킬 버튼 귀퉁이의 강화 레벨 (12/26) — 급이 오르면 색이 바뀜 */
function lvTag(bid, T) {
  hset(bid + 'v', v => { const b = $('#' + bid); let el = /** @type {HTMLElement | null} */ (b.querySelector('.trlv')); if (!el) { if (!v) return; el = document.createElement('i'); b.appendChild(el); } el.hidden = !v; el.textContent = v.split(':')[0]; el.className = 'trlv t' + v.split(':')[1]; }, T.l && !IS_V2 ? T.l + ':' + T.tier : '');
}
/** 「강화」 표시: 각성해서 스킬을 강화할 수 있으면 오른쪽 위에. 누르면 바로 강화 화면 (자동사냥은 뒤에서 계속) */
function upChip(pd) {
  const n = G.plaza || G.pvp || G.walk || boriNow() || IS_V2 || G.state !== 'play' ? 0 : trLeft(pd);
  hset('up', v => { let el = $('#trChip'); if (!el) { if (!v) return; el = document.createElement('button'); el.id = 'trChip'; el.className = 'hb'; el.onclick = skUpOpen; ($('#homeBtn') || $('#hud')).parentElement.appendChild(el); } el.hidden = !v; el.innerHTML = tt('ui/hud.33', { v1: v }); if (v) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }, n);
}
export function updateHUD() {
  const P = G.P, st = G.st, pd = G.pd; if (!P || !st) return;
  if (!HE) HE = { lv: $('#lv'), hpF: $('#hpF'), hpT: $('#hpT'), mpF: $('#mpF'), mpT: $('#mpT'), xpF: $('#xpF'), gold: $('#goldT'), zone: $('#zoneT'), quest: $('#questT'), bossBar: $('#bossBar'), bossName: $('#bossName'), bossF: $('#bossF'), badge: $('#spBadge'), boriHud: $('#boriHud'), hp: $('#bHP'), mp: $('#bMP') };
  hset('lv', v => { HE.lv.textContent = v; HE.lv.classList.toggle('aw', v.length > 6); }, pd.aw ? 'Lv' + pd.lv + '★' + pd.aw : 'Lv.' + pd.lv);
  hset('hpF', v => HE.hpF.style.width = v + '%', Math.round(P.hp / st.hp * 1000) / 10);
  hset('hpT', v => HE.hpT.textContent = v, Math.ceil(P.hp) + '/' + st.hp);
  hset('mpF', v => HE.mpF.style.width = v + '%', Math.round(P.mp / st.mp * 1000) / 10);
  hset('mpT', v => HE.mpT.textContent = v, Math.floor(P.mp) + '/' + st.mp);
  hset('xpF', v => HE.xpF.style.width = v + '%', Math.round(Math.min(1, pd.xp / (pd.lv >= MAX_LV ? awkNeed(pd.aw || 0) : xpNeed(pd.lv))) * 1000) / 10);
  hset('gold', v => HE.gold.textContent = v, hudGold(pd.gold));
  hset('zone', v => HE.zone.textContent = v, G.plaza ? (G.plaza.rg && G.plaza.rg !== 'main' ? G.plaza.rgName + ' ' + G.plaza.no : tt('ui/hud.2', { no: G.plaza.no })) : G.raid ? (G.raid.sand ? sandHud().zone : tt('ui/hud.3')) : G.tower ? tt('ui/hud.4', { f: G.tower.f }) : G.dboss ? (G.dboss.hard ? tt('ui/hud.34') : '') + (G.dboss.def || DUNGEONS[G.dboss.id]).name : G.walk ? walkHud().zone : G.inf ? tt('ui/hud.5', { name: ZONES[G.zone].name }) + (G.inf.ramp ? tt('ui/hud.32', { wave: G.inf.wave }) : '') : (taleNow() ? tt('ui/hud.36') : '') + ZONES[G.zone].name + (chCleared(G.pd, G.zone) ? tt('ui/hud.6', { v1: chCleared(G.pd, G.zone) + 1 }) : ''));
  const Z = ZONES[G.zone];
  const zq = zoneQuota(Z); const q = !G.bossSpawned ? tt('ui/hud.7', { v1: Math.min(G.zoneKills, zq), zq }) : (G.boss ? tt('ui/hud.8') : (!isChLast(G.zone) ? tt('ui/hud.9') : tt('ui/hud.10')));
  hset('quest', v => HE.quest.textContent = v, G.plaza ? (G.plaza.ok ? tt('ui/hud.12', { v1: Object.keys(G.plaza.others).length + 1 }) : tt('ui/hud.13')) : G.raid && G.raid.sand ? sandHud().quest : G.raid ? tt('ui/hud.14', { v1: Math.ceil(G.raid.t), v2: Math.round(G.raid.dmg).toLocaleString() }) : G.tower ? (G.tower.n ? tt('ui/hud.35', { v1: Math.ceil(G.tower.t), n: G.tower.n }) : tt('ui/hud.15', { v1: Math.ceil(G.tower.t) })) : G.dboss ? tt('ui/hud.24', { v1: Math.ceil(G.dboss.t) }) + (G.dboss.party ? tt('ui/hud.27', { v1: partyCount() }) : '') : G.walk ? walkHud().quest : photoN10() != null ? q + tt('ui/hud.29', { v1: photoN10() }) : G.inf ? (G.boss && !G.boss.dead ? tt('ui/hud.16') : tt('ui/hud.17', { kills: G.inf.kills, v1: huntKills(pd, G.zone), v2: HUNT.star[huntStars(pd, G.zone)] || HUNT.star[4] })) : q);
  const b = G.boss && !G.boss.dead ? G.boss : null;
  hset('bossOn', v => HE.bossBar.hidden = !v, !!b);
  hset('bossDone', v => HE.bossBar.classList.toggle('done', v), !!(b && b.raidDone));
  if (b) { const rl = rageLeft(b); hset('bossName', v => HE.bossName.textContent = v, b.m.name + (rl < 0 ? '' : rl ? ' · ' + Math.floor(rl / 60) + ':' + String(rl % 60).padStart(2, '0') : ' · ' + tt('play/rage.2'))); hset('bossRage', v => HE.bossBar.classList.toggle('rage', v), rl >= 0 && rl <= 20); hset('bossF', v => HE.bossF.style.width = v + '%', Math.round((b.ra != null ? sandBar() : Math.max(0, b.hp) / b.maxHp) * 1000) / 10); }
  hset('badge', v => { HE.badge.hidden = !v; HE.badge.textContent = v; }, pd.sp > 0 ? String(pd.sp) : (pd.newItem || pd.newBori ? 'N' : trLeft(pd) > 0 ? '!' : ''));
  hset('bori', v => HE.boriHud.hidden = !v, !!pd.boriJoined && !G.pvp && !!G.bori); // 5장(어린 시절)엔 보리 없음
  const gn = gritN(pd), bt = (gn ? [tt('ui/hud.28', { n: gn })] : []).concat(Object.values(P.buffs || {}).filter(b => !b.hide).map(b => tt('ui/hud.18', { name: b.name, v1: Math.ceil(b.t) }))).join(' · ');
  hset('buff', v => { const el = $('#buffHud'); el.hidden = !v; el.textContent = v; }, bt);
  boostHud(pd); upChip(pd);
  const nov = novice(); // 처음 1장: 아직 레벨이 안 되는 스킬 버튼은 숨김
  for (const [id, bid] of SKBTN) {
    const S = SKILLS[id], lv = sk(id), cd = Math.max(0, P.cds[id] || 0), tot = lv ? skCd(pd, id, lv) : 1;
    const locked = !lv, nomp = !!lv && P.mp < skMp(pd, id), ready = id === 'menhera' && lv && cd <= 0 && !nomp;
    hset(bid + 'c', v => $('#' + bid).className = v, 'sk' + (locked ? ' locked' + (pd.lv < S.req || (nov && !pd.guide) ? (nov ? ' soon' : '') : pd.sp > 0 ? ' can' : '') : '') + (nomp ? ' nomp' : '') + (ready ? ' ready' : '') + ((jobForm(pd, id) ? skEvoOpen(pd, id) : skEvo(pd, id)) ? ' evo' : '') + (jobForm(pd, id) ? ' jf' : ''));
    hset(bid + 'l', v => $('#' + bid + ' .lock').textContent = v, locked ? (pd.lv < S.req ? 'Lv' + S.req : tt('ui/hud.19')) : '');
    hset(bid + 'd', v => $('#' + bid + ' .cd').style.setProperty('--cd', v), Math.round(cd / tot * 50) / 50);
    hset(bid + 't', v => $('#' + bid + ' .cdT').textContent = v, cd > 0 ? String(Math.ceil(cd)) : ''); lvTag(bid, trMods(pd, id));
  }
  { // 직업 전용 스킬 버튼 (Lv50 전직 후, 광장 제외)
    const j = jobOf(pd), show = !!j && !G.plaza && !boriNow(); hset('jobShow', v => $('#bJob').hidden = !v, show);
    if (show) { const cd = Math.max(0, P.cds.job || 0), nomp = P.mp < skMp(pd, 'job');
      hset('jobId', v => { const b = $('#bJob'); b.style.setProperty('--jc', JOBS[v].color); $('#bJob img').src = iconURL('jb_' + v, ICONS[JOBS[v].icon]); $('#bJob small').textContent = JOB_SK[v].short; }, j);
      hset('jobc', v => $('#bJob').className = v, 'sk' + (nomp ? ' nomp' : ''));
      hset('jobd', v => $('#bJob .cd').style.setProperty('--cd', v), Math.round(cd / skCd(pd, 'job') * 50) / 50);
      hset('jobt', v => $('#bJob .cdT').textContent = v, cd > 0 ? String(Math.ceil(cd)) : ''); lvTag('bJob', trMods(pd, 'job')); }
  }
  { const pd2 = G.pd, on = buddyActive(pd2); hset('buddyShow', v => $('#bBuddy').hidden = !v, !G.pvp && !G.walk && !FORCE_EASY); hset('buddyCls', v => $('#bBuddy').className = v, 'food buddyb' + (on ? ' on' : '') + (!on && buddyUsedToday(pd2) ? ' empty' : '')); hset('buddyT', v => $('#bBuddy span').textContent = v, on ? buddyLeftTxt(pd2.buddy.left) : buddyUsedToday(pd2) ? tt('ui/hud.20') : tt('ui/hud.21')); }
  { const left = autoLeft(); hset('autoShow', v => $('#bAuto').hidden = !v, !G.pvp); hset('autoCls', v => $('#bAuto').className = v, 'food auto' + (G.auto ? ' on' : '') + (left <= 0 && !AUTO_BETA.free ? ' empty' : '')); hset('autoT', v => $('#bAuto span').textContent = v, AUTO_BETA.free ? tt('ui/hud.22') : mmss(left)); }
  hset('walkSn', v => { const el = $('#walkHud'); el.hidden = !v; el.innerHTML = v; }, G.walk ? walkHud().snacks : '');
  hset('qhide', v => { $('#bHP').hidden = v; $('#bMP').hidden = v; }, !!G.walk || boriFeeds());
  for (const k of ['hp', 'mp']) {
    const pick = pickQuickFood(k, k === 'hp' ? st.hp - P.hp : st.mp - P.mp, k === 'hp' && P.hp < st.hp * POT_EMERG);
    const cnt = FOOD_ORDER.filter(id => FOODS[id][k] > 0).reduce((s, id) => s + (pd.foods[id] || 0), 0);
    hset(k + 'i', v => HE[k].querySelector('img').src = v, pick ? iconURL('f_' + pick, ICONS[FOODS[pick].icon]) : iconURL('f_' + (k === 'hp' ? 'persimmon' : 'popcorn') + 'g', ICONS[k === 'hp' ? 'persimmon' : 'popcorn'], { 3: '#888', 2: '#666', 1: '#999', R: '#888', I: '#bbb', A: '#999' }));
    hset(k + 'n', v => HE[k].querySelector('span').textContent = v, String(cnt));
  }
}
