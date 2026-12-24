// ===================== 발바닥 젤리 (유료 재화) · 젤리 상점 (12/24) =====================
// 사용자 「유료재화 하나 만들어서(다이아는 뻔하니까 다른 걸로) 결제상점 하나 · 골드, 강화석, 경험치부스터, 골드부스터, 바로부활권 · 유료재화로 살 수 있는 코디 두 벌」
// 재화 = 「젤리」(보리 발바닥 젤리). 잔액은 세이브가 아니라 서버 지갑(hb_wallet, 충전한 것 paid · 덤 free)에만 있음 → 콘솔로 못 고침.
// 물건값·주는 것 = RULES.jelly.shop (서버 hb_jelly_buy 와 같은 표). 흐름: 상점 「사기」 → hb_jelly_buy(물건, 요청 번호) → 지갑에서 빼고 선물함(hb_grants) → claimGifts 로 바로 받음.
//   같은 요청 번호가 두 번 가도 한 번만 빠짐(답을 못 받고 끊겼을 때). 충전은 features/pay.js(토스) — 상점 창 #pay 의 「충전」 탭.
// 보이는 사람: 충전소가 보이는 기기(payOn) 또는 지갑에 젤리가 있던 적이 있는 희수(쿠폰·선물).
import { $ } from '../sys/dom.js';
import { RULES } from '../core/rules.js';
import { G } from '../core/state.js';
import { loadGame, saveGame } from '../core/save.js';
import { sfx } from '../sys/audio.js';
import { ICONS } from '../draw/sprites.js';
import { iconURL } from '../draw/sprite.js';
import { toast } from '../ui/dialog.js';
import { confirmBox, cosPic, renderMenu } from '../ui/menu.js';
import { cosOn, cosOwned, cosWear, costumeOf } from '../core/costume.js';
import { BOOST, boostLeft, boostN, boostUse } from '../core/boost.js';
import { calcStats } from '../core/items.js';
import { AUTO_BETA } from '../play/auto.js';
import { SB, pvErr, sbInit } from '../net/pvp.js';
import { claimGifts, fmtGold } from '../net/rank.js';
import { payOn, payOpen } from './pay.js';
import { tt } from '../sys/i18n.js';

ICONS.jelly = ['.....KK.KK.....', '....KTQKTQK....', '.KK.KQTKQTK.KK.', 'KTQKKTTKTTKKTQK', 'KQTTKTMKTMKTQTK', 'KTTMKKKKKKKTTMK', '.KKKKTQQTTKKKK.', '...KTQITTTTK...', '..KTQITTTTTTK..', '..KTQTTTTTTMK..', '..KTTTTTTTMMK..', '..KMTTKKTTMMK..', '...KKK..KKKK...'];
ICONS.battery = ['....KKKK....', '..KKGGGGKK..', '.KWWWWWWWWK.', '.KWWWWWWWgK.', '.KWWWAAWWgK.', '.KWWAAWWWgK.', '.KWAAAAAWgK.', '.KWWWAAWWgK.', '.KWWAAWWWgK.', '.KWWWWWWWgK.', '.K1111111gK.', '.K1111111gK.', '..KKKKKKKK..'];
ICONS.boostx = ['....V..V....', '...V..V.....', '....V..V....', '.KKKKKKKKK..', 'KDDDDDDDDDK.', 'KWWWWWWWWWKK', 'KWWVVVVVWWKK', 'KWWWVVVWWWKK', 'KWWWWVWWWWKK', 'KWWWWWWWWK..', '.KgWWWWWgK..', '..KKKKKKK...'];
ICONS.boostg = ['....KKK.....', '...KQQQK....', '....KKK..A..', '...KGGGK..A.', '..KKKKKKK...', '.KAAAAAAAK..', 'KAIAAAAAAaK.', 'KAIAAaAAAaK.', 'KAAAaAaAAaK.', 'KAAAAaAAAaK.', '.KAaaaaaaK..', '..KKKKKKK...'];

const JL = { paid: 0, free: 0, seen: false, busy: false };
export const jellyN = () => JL.paid + JL.free;
export const jellyOn = () => !FORCE_EASY && (payOn() || JL.seen);
const jIc = (k = 'jelly', c = '') => `<img src="${iconURL('i_' + k, ICONS[k])}" alt="" class="${c}">`;
export const jellyIcon = () => jIc();
const jPd = () => G.pd || loadGame();
export const jellyItem = id => RULES.jelly.shop.find(p => p[0] === id);
/** 옷을 파는 물건 (꾸미기 탭에서 바로 사기) */
export const jellyCosId = k => { const p = RULES.jelly.shop.find(x => x[2] === 'cos_' + k); return p ? String(p[0]) : ''; };
const jSet = d => { if (!d) return; JL.paid = Number(d.paid) || 0; JL.free = Number(d.free) || 0; if (jellyN() > 0 || d.used) JL.seen = true; const c = $('#tJel b'); if (c) c.textContent = jellyN().toLocaleString(); };
/** 지갑 잔액 (켤 때 한 번 · 상점을 열 때) */
export async function jellyLoad() {
  if (FORCE_EASY) return; const was = jellyOn(), n = jellyN();
  try { await sbInit(); const { data, error } = await SB.rpc('hb_jelly_mine'); if (error || !data || !data.ok) return; jSet(data); if ($('#pay') && !$('#pay').hidden) jellyRender(); else if ((was !== jellyOn() || n !== jellyN()) && G.state === 'title' && !$('#title').hidden && JELLY_UI.title) JELLY_UI.title(); } catch (e) { }
}
/** 로비·상점 창을 다시 그리는 함수 (ui/lobby.js · features/pay.js 가 넣음) */
export const JELLY_UI = { title: /** @type {null | (() => void)} */ (null), shop: /** @type {null | (() => void)} */ (null) };

// ---------- 화면 ----------
const NAME = { bx1: tt('features/jelly.1'), bx5: tt('features/jelly.2'), bg1: tt('features/jelly.3'), bg5: tt('features/jelly.4'), ba1: tt('features/jelly.5'), ba10: tt('features/jelly.6'), go1: tt('features/jelly.7'), go2: tt('features/jelly.8'), go3: tt('features/jelly.9'), st1: tt('features/jelly.10'), st2: tt('features/jelly.11'), st3: tt('features/jelly.12'), au1: tt('features/jelly.13'), au2: tt('features/jelly.14'), au3: tt('features/jelly.15') };
export const jellyName = id => { const p = jellyItem(id), c = p && String(p[2]).startsWith('cos_') && costumeOf(String(p[2]).slice(4)); return c ? c.name : NAME[id] || (p ? String(p[5]) : id); };
const jPrice = (id, n, off) => `<button class="jlp" data-pay="jbuy" data-v="${id}"${off || JL.busy ? ' disabled' : ''}>${jIc()}<b>${n.toLocaleString()}</b></button>`;
const jlTime = s => s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const boostTime = jlTime;
/** 내 부스터·보조배터리 (상점 맨 위 · 메뉴 음식 탭). act = 버튼에 붙일 속성 이름 (상점 data-pay · 메뉴 data-m) */
export function boostMineHtml(pd, act) {
  if (!pd) return ''; const row = (k, ic, name) => { const n = boostN(pd, k), t = boostLeft(pd, k); return !n && !t ? '' : tt('features/jelly.71', { v1: jIc(ic), name, v2: t ? tt('features/jelly.16', { v1: jlTime(t) }) : tt('features/jelly.17'), n, v3: n ? `<button class="btn pk sm" data-${act}="boost" data-v="${k}">${t ? tt('features/jelly.18') : tt('features/jelly.19')}</button>` : '' }); };
  const b = boostN(pd, 'b'), au = !!(pd.boost && pd.boost.auto);
  const h = row('x', 'boostx', tt('features/jelly.20')) + row('g', 'boostg', tt('features/jelly.21'))
    + (b ? tt('features/jelly.72', { v1: jIc('battery'), b, v2: au ? ' on' : '', act, v3: au ? tt('features/jelly.22') : tt('features/jelly.23') }) : '');
  return h ? tt('features/jelly.24', { h }) : '';
}
export function boostAct(a, v) {
  const pd = jPd(); if (!pd) return false;
  if (a === 'batauto') { pd.boost = Object.assign({}, pd.boost); if (pd.boost.auto) delete pd.boost.auto; else pd.boost.auto = 1; sfx('select'); }
  else { if (!boostUse(pd, v === 'g' ? 'g' : 'x')) return false; if (G.pd === pd) calcStats(); sfx('lvl'); toast(v === 'g' ? tt('features/jelly.25') : tt('features/jelly.26'), 'lvl'); }
  jSave(pd); return true;
}
/** 로비에서는 G.pd 가 없을 수 있어서 */
function jSave(pd) { const keep = G.pd; G.pd = pd; try { saveGame(); } finally { G.pd = keep; } }
/** 상점 탭 */
export function jellyShopHtml() {
  const pd = jPd(), by = f => RULES.jelly.shop.filter(p => f(String(p[2]))), sec = (t, s) => `<b class="jlh">${t}${s ? `<small>${s}</small>` : ''}</b>`;
  const card = (p, ic, name, desc, bonus) => `<div class="jlc">${bonus ? `<em>${bonus}</em>` : ''}${jIc(ic, 'jli')}<b>${name}</b><small>${desc}</small>${jPrice(p[0], Number(p[1]), false)}</div>`;
  const cos = by(k => k.startsWith('cos_')).map(p => { const k = String(p[2]).slice(4), c = /** @type {any} */ (costumeOf(k)), own = pd && cosOwned(pd, k), on = pd && cosOn(pd, c.who) === k;
    return `<div class="jlcos">${cosPic(c.who, k, 3, true)}<b>${c.name}</b><small>${c.desc}</small>${own ? `<button class="btn ${on ? 'wh' : 'pk'} sm" data-pay="jwear" data-v="${k}"${on ? ' disabled' : ''}>${on ? tt('features/jelly.27') : tt('features/jelly.28')}</button>` : jPrice(p[0], Number(p[1]), !pd)}</div>`; }).join('');
  const one = (id, ic, name, desc, bonus) => { const p = jellyItem(id); return p ? card(p, ic, name, desc, bonus) : ''; };
  return boostMineHtml(pd, 'pay')
    + sec(tt('features/jelly.29'), tt('features/jelly.30')) + `<div class="jlcosg">${cos}</div>`
    + sec(tt('features/jelly.31'), tt('features/jelly.32', { v1: BOOST.sec / 3600 })) + '<div class="jlg">' + one('bx1', 'boostx', tt('features/jelly.20'), tt('features/jelly.33')) + one('bx5', 'boostx', tt('features/jelly.34'), tt('features/jelly.35'), tt('features/jelly.36')) + one('bg1', 'boostg', tt('features/jelly.21'), tt('features/jelly.37')) + one('bg5', 'boostg', tt('features/jelly.38'), tt('features/jelly.39'), tt('features/jelly.36')) + '</div>'
    + sec(tt('features/jelly.5'), tt('features/jelly.40')) + '<div class="jlg">' + one('ba1', 'battery', tt('features/jelly.41'), tt('features/jelly.42')) + one('ba10', 'battery', tt('features/jelly.43'), tt('features/jelly.44'), tt('features/jelly.45')) + '</div>'
    + sec(tt('features/jelly.46')) + '<div class="jlg t">' + ['go1', 'go2', 'go3'].map((id, i) => { const p = /** @type {any} */ (jellyItem(id)); return card(p, 'gcoin', fmtGold(p[3]) + 'G', [tt('features/jelly.47'), tt('features/jelly.48'), tt('features/jelly.49')][i], ['', tt('features/jelly.50'), tt('features/jelly.51')][i]); }).join('') + '</div>'
    + sec(tt('features/jelly.52')) + '<div class="jlg t">' + ['st1', 'st2', 'st3'].map((id, i) => { const p = /** @type {any} */ (jellyItem(id)); return card(p, 'stone', Number(p[3]).toLocaleString() + tt('features/jelly.53'), [tt('features/jelly.54'), tt('features/jelly.55'), tt('features/jelly.56')][i], ['', tt('features/jelly.57'), tt('features/jelly.58')][i]); }).join('') + '</div>'
    + (AUTO_BETA.free ? '' : sec(tt('features/jelly.59')) + '<div class="jlg t">' + ['au1', 'au2', 'au3'].map(id => { const p = /** @type {any} */ (jellyItem(id)); return card(p, 'alarm', Number(p[3]) / 3600 + tt('features/jelly.60'), tt('features/jelly.61')); }).join('') + '</div>');
}
/** 상점 창을 다시 그림 (features/pay.js 가 넣음) */
export const jellyRender = () => { if (JELLY_UI.shop) JELLY_UI.shop(); };

// ---------- 사기 ----------
const jWhy = w => ({ short: tt('features/jelly.62'), owned: tt('features/jelly.63'), auth: tt('features/jelly.64'), item: tt('features/jelly.65'), many: tt('features/jelly.66') })[w] || tt('features/jelly.67');
/** 확인 창 → 사기. 모자라면 충전 탭으로 */
export function jellyBuy(id) {
  const p = jellyItem(id); if (!p || JL.busy) return; const price = Number(p[1]), n = jellyN();
  if (n < price) { sfx('warn'); toast(tt('features/jelly.68', { v1: (price - n).toLocaleString() }), 'warn'); if (payOn()) payOpen('charge'); return; }
  confirmBox(tt('features/jelly.69', { v1: jellyName(id), v2: price.toLocaleString(), v3: (n - price).toLocaleString() }), () => { jellyGo(id); });
}
/** 실제로 사기 → 됐으면 true (받은 물건은 이미 세이브에 들어감) */
export async function jellyGo(id) {
  if (JL.busy) return false; JL.busy = true; jellyRender();
  try {
    await sbInit(); const req = Date.now().toString(36) + Math.random().toString(36).slice(2, 10), call = () => SB.rpc('hb_jelly_buy', { p_item: id, p_req: req });
    let r = await call().catch(e => ({ data: null, error: e })); if (r.error) r = await call(); // 답을 못 받았으면 같은 번호로 한 번 더 (두 번 안 빠짐)
    if (r.error) throw r.error; const d = r.data; if (d) jSet(d);
    if (!d || !d.ok) { sfx('warn'); toast(jWhy(d && d.why), 'warn'); return false; }
    const pd = jPd(); await claimGifts(pd); sfx('lvl'); return true;
  } catch (e) { toast(tt('features/jelly.70') + pvErr(e), 'warn'); return false; }
  finally { JL.busy = false; jellyRender(); if (!$('#menu').hidden) renderMenu(); }
}
export function jellyWear(k) { const pd = jPd(), c = costumeOf(k); if (!pd || !c || !cosWear(pd, /** @type {'h'|'b'} */ (c.who), k)) return; sfx('ding'); jSave(pd); jellyRender(); }

