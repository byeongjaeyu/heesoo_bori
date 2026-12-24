// ===================== 실제 결제 — 충전소 (12/21, 토스페이먼츠) =====================
// 사용자 「실제 결제 시스템 도입」 → 토스페이먼츠 · 가맹 계약 전이라 테스트 결제로 먼저.
// 상품표·모드 = RULES.pay (core/rules.js, 서버 hb_pay_order 와 같은 표). 흐름:
//   젤리 상점 「충전」 탭(12/24 — 예전 「충전소」. 강화석·자동사냥은 이제 젤리로 삼) → hb_pay_order(상품) 서버가 주문(금액·이름) → 토스 결제창(v2 SDK, 리다이렉트) → 돌아오면 ?pay=ok&paymentKey&orderId&amount
//   → Edge Function hb-pay-confirm(토스 승인 · 시크릿 키) → hb_pay_settle 이 젤리는 지갑(hb_wallet), 패키지는 선물함(hb_grants)에 지급 → claimGifts 로 받음(패키지는 kind 'pack1'·'pack2').
// 테스트 모드: 충전소는 ?paytest=1 로 한 번 연 기기에서만 보이고(localStorage hb_paytest), 돈은 안 나가며, 보상은 서버 hb_pay_testers 에 넣은 희수만 받음.
// 실결제로 바꾸기: 토스 가맹 계약 → RULES.pay.mode 'live' · PAY_CK 를 live_ck… · Edge Function secret TOSS_SECRET_KEY 를 live_sk… · npm run sql → 운영 DB · 사업자 정보 PAY_BIZ.
import { $ } from '../sys/dom.js';
import { RULES } from '../core/rules.js';
import { G } from '../core/state.js';
import { loadGame } from '../core/save.js';
import { sfx } from '../sys/audio.js';
import { toast } from '../ui/dialog.js';
import { confirmBox } from '../ui/menu.js';
import { PV, SB, pvErr, sbInit } from '../net/pvp.js';
import { accGuest } from '../net/account.js';
import { claimGifts } from '../net/rank.js';
import { JELLY_UI, boostAct, jellyBuy, jellyIcon, jellyLoad, jellyN, jellyOn, jellyShopHtml, jellyWear } from './jelly.js';
import { tt } from '../sys/i18n.js';

/** 토스 클라이언트 키 — 문서용 테스트 키. 토스 개발자센터에 가입하면 내 테스트 키(test_ck…)로, 계약 후 live_ck… 로 바꿀 것 (시크릿 키는 여기 말고 Edge Function secret) */
export const PAY_CK = 'test_ck_D5GePWvyJnrK0W0k6q8gLzN97Eoq';
/** 사업자 정보 (실결제 전 채울 것 — 전자상거래법 표시 의무). 비어 있으면 안 보임 */
export const PAY_BIZ = { name: '', ceo: '', no: '', sale: '', addr: '', tel: '' };
const PAY_SDK = 'https://js.tosspayments.com/v2/standard';
const PAY_NAME = { pack1: tt('features/pay.27'), pack2: tt('features/pay.28'), je1: tt('features/pay.38'), je2: tt('features/pay.39'), je3: tt('features/pay.40'), je4: tt('features/pay.41'), je5: tt('features/pay.42') };
const W = /** @type {any} */ (window);
const PAY = { owned: /** @type {Record<string, boolean>} */ ({}), busy: false, tab: 'shop', guest: false };

export const payLive = () => !FORCE_EASY && RULES.pay.mode === 'live';
export const payTest = () => !FORCE_EASY && RULES.pay.mode === 'test' && (() => { try { return localStorage.getItem('hb_paytest') === '1'; } catch (e) { return false; } })();
/** 이 기기에서 충전소가 보이는지 */
export const payOn = () => payLive() || payTest();
const prodOf = id => RULES.pay.products.find(p => p[0] === id);
const won = n => '₩' + n.toLocaleString();
const payName = id => PAY_NAME[id] || (prodOf(id) || [])[2] || id;

/** 패키지 창 가격 줄 (실결제 때 features/pack.js) */
export function payPriceHtml(id) { const p = prodOf(id); return p ? `<div class="pkprice"><b>${won(p[1])}</b></div><button class="btn pk" id="packGo">${tt('features/pay.1', { v1: won(p[1]) })}</button></div>` : ''; }

// ---------- 충전소 창 ----------
function payEnsureDom() {
  if ($('#pay')) return;
  const d = document.createElement('div'); d.id = 'pay'; d.className = 'ovl'; d.hidden = true;
  d.innerHTML = tt('features/pay.43', { v1: tt('features/pay.3') });
  document.body.appendChild(d); JELLY_UI.shop = () => { if (!d.hidden) payRender(); };
  d.addEventListener('click', e => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-pay]'); if (!b) return; const a = b.getAttribute('data-pay'), v = b.getAttribute('data-v') || '';
    if (a === 'close') { d.hidden = true; sfx('select'); if (G.state === 'title' && !$('#title').hidden && JELLY_UI.title) JELLY_UI.title(); }
    else if (a === 'buy') payBuy(v); else if (a === 'link') accGuest(true); else if (a === 'tab') { PAY.tab = v; sfx('select'); payRender(); $('#payBody').scrollTop = 0; }
    else if (a === 'jbuy') jellyBuy(v); else if (a === 'jwear') jellyWear(v); else if (a === 'boost' || a === 'batauto') { if (boostAct(a, v)) payRender(); }
  });
}
/** 충전 탭: 젤리 5가지 + 패키지 (실제 돈) */
function payChargeHtml() {
  const pd = G.pd || loadGame(), rows = RULES.pay.products;
  const own = id => PAY.owned[id] || (id === 'pack1' && pd && pd.pack && pd.pack.got) || (id === 'pack2' && pd && pd.pack2 && pd.pack2.got);
  const jel = rows.filter(p => String(p[0]).startsWith('je')).map((p, i) => { const R = /** @type {any[]} */ (p[3]), base = R[0][1], free = R[1] ? R[1][1] : 0;
    return tt('features/pay.50', { i, v1: p[0], v2: PAY.busy ? ' disabled' : '', v3: free ? `<em>+${Math.round(free / base * 100)}%</em>` : '', v4: jellyIcon().repeat(Math.min(3, 1 + Math.floor(i / 2))), v5: (base + free).toLocaleString(), v6: free ? tt('features/pay.44', { v1: base.toLocaleString(), v2: free.toLocaleString() }) : tt('features/pay.45'), v7: won(p[1]) }); }).join('');
  const pack = rows.filter(p => String(p[0]).startsWith('pack')).map(p => { const id = String(p[0]), o = own(id);
    return `<div class="paycard${o ? ' own' : ''}"><span><b>${payName(id)}</b><small>${tt('features/pay.4')}</small></span>` + (o ? `<i class="payown">${tt('features/pay.7')}</i>` : `<button class="btn pk paybuy" data-pay="buy" data-v="${id}"${PAY.busy ? ' disabled' : ''}>${won(p[1])}</button>`) + '</div>'; }).join('');
  const biz = PAY_BIZ.name ? `<p class="paybiz">${[PAY_BIZ.name, PAY_BIZ.ceo && tt('features/pay.8') + ' ' + PAY_BIZ.ceo, PAY_BIZ.no && tt('features/pay.9') + ' ' + PAY_BIZ.no, PAY_BIZ.sale && tt('features/pay.10') + ' ' + PAY_BIZ.sale, PAY_BIZ.addr, PAY_BIZ.tel].filter(Boolean).join(' · ')}</p>` : '';
  return (payLive() ? '' : `<div class="paytest">${tt('features/pay.11')}</div>`) + (PAY.guest ? `<button class="payguest" data-pay="link">${tt('features/pay.51')}</button>` : '') + tt('features/pay.46', { jel, v1: tt('features/pay.35'), pack }) + biz;
}
function payRender() {
  if (!payOn()) PAY.tab = 'shop'; const T = (k, n) => `<button class="btn${PAY.tab === k ? ' on' : ' wh'}" data-pay="tab" data-v="${k}">${n}</button>`;
  $('#payTabs').hidden = !payOn(); $('#payTabs').innerHTML = T('shop', tt('features/pay.47')) + T('charge', tt('features/pay.48'));
  $('#payJel').innerHTML = `${jellyIcon()}<b>${jellyN().toLocaleString()}</b>`; $('#payBody').classList.toggle('notab', !payOn());
  $('#payBody').innerHTML = PAY.tab === 'charge' ? payChargeHtml() : jellyShopHtml();
}
export async function payOpen(tab = 'shop') {
  if (!jellyOn()) return; payEnsureDom(); PAY.tab = tab; payRender(); $('#pay').hidden = false; $('#payBody').scrollTop = 0; sfx('select'); jellyLoad();
  if (!payOn()) return;
  accGuest().then(g => { PAY.guest = g; if (g && !$('#pay').hidden && PAY.tab === 'charge') payRender(); });
  try { await sbInit(); const { data } = await SB.rpc('hb_pay_mine'); PAY.owned = {}; for (const o of (Array.isArray(data) ? data : [])) PAY.owned[o.product] = true; if (!$('#pay').hidden && PAY.tab === 'charge') payRender(); } catch (e) { }
}

// ---------- 구매 ----------
function payLoadSdk() {
  if (typeof W.TossPayments === 'function') return Promise.resolve(W.TossPayments);
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = PAY_SDK; s.onload = () => typeof W.TossPayments === 'function' ? ok(W.TossPayments) : no(new Error('sdk')); s.onerror = () => no(new Error('sdk')); document.head.appendChild(s); });
}
export function payBuy(id) {
  const p = prodOf(id); if (!p || PAY.busy || !payOn()) return;
  confirmBox(tt('features/pay.14', { name: payName(id), v1: won(p[1]) }) + (payLive() ? '' : ' ' + tt('features/pay.15')), () => payGo(id));
}
async function payGo(id) {
  PAY.busy = true; if ($('#pay') && !$('#pay').hidden) payRender();
  try {
    await sbInit();
    const { data, error } = await SB.rpc('hb_pay_order', { p_product: id }); if (error) throw error;
    if (!data || !data.ok) { toast(tt('features/pay.16', { v1: payWhy(data && data.why) }), 'warn'); return; }
    const TP = await payLoadSdk(), back = location.origin + location.pathname;
    const payment = TP(PAY_CK).payment({ customerKey: String(PV.uid || 'anon_' + Date.now()).padEnd(22, '0') });
    await payment.requestPayment({ method: 'CARD', amount: { currency: 'KRW', value: data.amount }, orderId: data.order_id, orderName: data.name, successUrl: back + '?pay=ok', failUrl: back + '?pay=fail', card: { flowMode: 'DEFAULT' } });
  } catch (e) {
    const code = e && e.code; if (code === 'USER_CANCEL' || code === 'PAY_PROCESS_CANCELED') toast(tt('features/pay.17'));
    else toast(tt('features/pay.16', { v1: pvErr(e) }), 'warn');
  } finally { PAY.busy = false; if ($('#pay') && !$('#pay').hidden) payRender(); }
}
const payWhy = w => ({ owned: tt('features/pay.18'), off: tt('features/pay.19'), many: tt('features/pay.20'), auth: tt('features/pay.21'), product: tt('features/pay.22'), amount: tt('features/pay.22'), order: tt('features/pay.22'), toss: tt('features/pay.23') })[w] || tt('features/pay.23');

// ---------- 결제창에서 돌아옴 ----------
/** 시작할 때: ?paytest=1 기억 · ?pay=ok|fail 을 저장해 두고 주소를 지움 (승인은 서버 연결 뒤 payResume) */
export function payBoot() {
  if (FORCE_EASY) return;
  let q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
  if (q.get('paytest') === '1') { try { localStorage.setItem('hb_paytest', '1'); } catch (e) { } }
  if (q.get('paytest') === '0') { try { localStorage.removeItem('hb_paytest'); } catch (e) { } }
  const st = q.get('pay');
  if (st === 'ok' || st === 'fail') {
    const ret = st === 'ok' ? { st, paymentKey: q.get('paymentKey') || '', orderId: q.get('orderId') || '', amount: Number(q.get('amount')) } : { st, code: q.get('code') || '', message: q.get('message') || '' };
    try { localStorage.setItem('hb_pay_ret', JSON.stringify(ret)); } catch (e) { }
  }
  if (st || q.get('paytest')) { ['pay', 'paymentKey', 'orderId', 'amount', 'code', 'message', 'paytest', 'paymentType'].forEach(k => q.delete(k)); const s = q.toString(); try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); } catch (e) { } }
  setTimeout(() => { payResume(); if (loadGame()) jellyLoad(); }, 1200); // 처음 온 사람(세이브 없음)은 서버에 안 붙음
}
/** 저장해 둔 결제 결과 처리 (실패하면 남겨 두고 다음에 다시) */
export async function payResume() {
  let ret; try { ret = JSON.parse(localStorage.getItem('hb_pay_ret') || 'null'); } catch (e) { ret = null; }
  if (!ret || PAY.busy) return;
  if (ret.st === 'fail') { localStorage.removeItem('hb_pay_ret'); toast(ret.code === 'PAY_PROCESS_CANCELED' ? tt('features/pay.17') : tt('features/pay.16', { v1: String(ret.message || ret.code).slice(0, 60) }), 'warn'); return; }
  PAY.busy = true;
  try {
    await sbInit();
    const { data, error } = await SB.functions.invoke('hb-pay-confirm', { body: { paymentKey: ret.paymentKey, orderId: ret.orderId, amount: ret.amount } });
    let r = data; if (error) { try { r = await error.context.json(); } catch (e) { r = null; } }
    if (r && r.ok) {
      localStorage.removeItem('hb_pay_ret'); sfx('lvl');
      toast(r.granted === false ? tt('features/pay.24') : String(r.product).startsWith('je') ? tt('features/pay.49', { v1: payName(r.product) }) : tt('features/pay.25', { name: payName(r.product) }), 'lvl');
      PAY.owned[r.product] = true; if (String(r.product).startsWith('je')) await jellyLoad(); else if (G.pd || loadGame()) await claimGifts(G.pd || loadGame());
    } else if (r && r.why && r.why !== 'error' && r.why !== 'config') { localStorage.removeItem('hb_pay_ret'); toast(tt('features/pay.16', { v1: payWhy(r.why) + (r.message ? ' · ' + String(r.message).slice(0, 50) : '') }), 'warn'); }
    else toast(tt('features/pay.26'), 'warn'); // 서버에 못 닿음 — 남겨 두고 다음에 다시
  } catch (e) { toast(tt('features/pay.26'), 'warn'); }
  finally { PAY.busy = false; if ($('#pay') && !$('#pay').hidden) payRender(); }
}
