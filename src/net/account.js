// ===================== 계정 연결 (익명 → 구글·카카오 로그인) =====================
// - 지금 희수(익명 계정)에 구글/카카오를 「연결」하면 같은 계정 그대로 → 세이브·랭킹·선물 모두 유지
// - 다른 기기에서 「로그인해서 불러오기」→ 같은 계정으로 로그인 → 서버 세이브를 이 기기에 씀
// - 로그인한 계정은 시작할 때 서버 세이브가 더 최근이면 자동으로 받아옴 (여러 기기 번갈아 하기)
// Supabase 대시보드: Auth → Providers 에서 Google/Kakao 켜기 + "Allow manual linking" 켜기 + Redirect URL 에 게임 주소



import { $ } from '../sys/dom.js';
import { audioInit } from '../sys/audio.js';
import { G } from '../core/state.js';
import { SAVEKEY, loadGame } from '../core/save.js';
import { toast } from '../ui/dialog.js';
import { inApp, isIOS } from '../core/util.js';
import { confirmBox } from '../ui/menu.js';
import { showTitle } from '../ui/lobby.js';
import { PV, SB, SB_KEY, SB_URL, pvErr, rpcSafe, sbInit, setSBP } from './pvp.js';
import { CLOUD, cloudSync } from './cloud.js';
import { E2KEY } from '../minigame/ep2core.js';
import { tt } from '../sys/i18n.js';

const ACC_KEY = 'hb_acc_pending', ACC_PREV = 'hb_acc_prev', ACC_LOADED = 'hb_acc_loaded';
const ACC_NAME = { google: tt('net/account.1'), kakao: tt('net/account.2') };
const ACC = { prov: /** @type {string[]|null} */ (null), linked: /** @type {string|null} */ (null), email: '', busy: false, need: false };
/** 12/22: 처음 온 사람은 아무것도 안 묻고 바로 시작 → 어느 정도 키운 뒤(Lv10 또는 1장 클리어) 로비에서 저장을 권함, 「나중에」를 누르면 3일 뒤에 다시 */
const ACC_ASK = 'hb_acc_ask', ACC_ASK_LV = 10, ACC_ASK_GAP = 3 * 86400e3;
const accAskOk = pd => { if (!pd || !(pd.lv >= ACC_ASK_LV || pd.cleared)) return false; try { return Date.now() - (+localStorage.getItem(ACC_ASK) || 0) > ACC_ASK_GAP; } catch (e) { return false; } };
const accRedirect = () => location.href.split(/[?#]/)[0];

/** 서버에서 켜진 로그인 방법 (공개 설정) */
async function accFetchProv() {
  const r = await fetch(SB_URL + '/auth/v1/settings', { headers: { apikey: SB_KEY } }); if (!r.ok) return [];
  const j = await r.json(), ex = (j && j.external) || {}; return Object.keys(ACC_NAME).filter(k => ex[k] && !(k === 'google' && inApp(navigator.userAgent))); // 구글은 앱 안 브라우저 로그인을 막음
}
/** 앱 안 브라우저(유튜브·인스타·카톡…)는 세이브를 따로 두니까 「하던 희수」가 안 보임 → 진짜 브라우저로 열기. 못 여는 앱이면 주소를 복사해 줌 (12/26) */
export function accOutside() {
  let code = ''; try { code = localStorage.getItem('hb_cpn_code') || ''; } catch (e) { }
  const url = accRedirect() + (code ? '?c=' + encodeURIComponent(code) : ''), ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
  else if (isIOS(ua)) location.href = 'x-safari-' + url;
  else { const f = document.createElement('iframe'); f.hidden = true; f.src = `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`; document.body.appendChild(f); setTimeout(() => f.remove(), 3000); } // 못 여는 앱이면 에러 화면이 이 안에만 뜨게
  setTimeout(async () => {
    if (document.hidden) return; // 열렸음
    try { await navigator.clipboard.writeText(url); toast(tt('net/account.39'), 'lvl'); } catch (e) { toast(tt('net/account.40'), 'lvl'); }
  }, 1500);
}
/** 지금 계정에 연결된 로그인 (없으면 null) */
async function accState() {
  await sbInit(); const { data } = await SB.auth.getUser(); const u = data && data.user;
  const id = u && (u.identities || []).find(i => ACC_NAME[i.provider]);
  ACC.linked = id ? id.provider : null; ACC.email = (u && u.email) || (id && id.identity_data && id.identity_data.email) || '';
  return ACC.linked;
}
function accMsg(t) { const m = $('#accMsg'); if (m) m.textContent = t; const g = $('#agErr'); if (g && !$('#accGate').hidden) g.textContent = t; }
export async function accRender() {
  const box = $('#accBtns'); if (!box) return; box.innerHTML = ''; accMsg(tt('net/account.3'));
  try {
    if (!ACC.prov) ACC.prov = await accFetchProv().catch(() => []);
    await accState();
  } catch (e) { accMsg(tt('net/account.4')); return; }
  const P = ACC.prov || [];
  if (!P.length) { accMsg(tt('net/account.5')); return; }
  const btn = (op, p, t) => `<button class="btn ${op === 'link' ? 'pk' : 'wh'} acc-${p}" data-acc="${op}:${p}">${t}</button>`;
  if (ACC.linked) {
    accMsg(tt('net/account.6', { v1: ACC_NAME[ACC.linked], v2: ACC.email ? ` (${ACC.email})` : '' }));
    box.innerHTML = tt('net/account.7') + P.map(p => btn('login', p, tt('net/account.8', { v1: ACC_NAME[p] }))).join('');
  } else { // 버튼은 늘 2개: 세이브가 있으면 연결(그 계정에 하던 희수가 있으면 돌아와서 불러올지 물어봄), 없으면 로그인
    const here = loadGame(); accMsg(here ? tt('net/account.9') : tt('net/account.22'));
    box.innerHTML = P.map(p => here ? btn('link', p, tt('net/account.10', { v1: ACC_NAME[p] })) : btn('login', p, tt('net/account.8', { v1: ACC_NAME[p] }))).join('');
  }
  box.querySelectorAll('[data-acc]').forEach(b => { /** @type {HTMLElement} */ (b).onclick = () => { const [op, p] = String(/** @type {HTMLElement} */ (b).dataset.acc).split(':'); op === 'link' ? accLink(p) : accLogin(p); }; });
}
function accErr(e) {
  const m = String((e && (e.message || e.msg)) || e);
  if (/manual linking/i.test(m)) return tt('net/account.13');
  if (/already/i.test(m)) return tt('net/account.14');
  if (/provider is not enabled|unsupported provider/i.test(m)) return tt('net/account.15');
  return pvErr(e);
}
/** 지금 희수(익명 계정)에 로그인 연결 → 로그인 화면으로 갔다가 돌아옴 */
async function accLink(p) {
  if (ACC.busy) return; ACC.busy = true; accMsg(tt('net/account.16'));
  try {
    await cloudSync(true); // 돌아왔을 때 서버에 최신 세이브가 있게
    localStorage.setItem(ACC_KEY, JSON.stringify({ op: 'link', p }));
    const { error } = await SB.auth.linkIdentity({ provider: p, options: { redirectTo: accRedirect() } }); if (error) throw error;
  } catch (e) { localStorage.removeItem(ACC_KEY); ACC.busy = false; if (accTaken(e)) accAskLoad(p); else accMsg(tt('net/account.17') + accErr(e)); }
}
/** 연결하려는 계정에 이미 다른 희수가 있음 (서버: Identity is already linked to another user) */
const accTaken = e => /already/i.test(String((e && (e.message || e.msg)) || e));
/** → 그 희수를 불러올지 물어보고 로그인 */
function accAskLoad(p) { const here = loadGame(); confirmBox(tt('net/account.34', { v1: ACC_NAME[p], lv: here ? here.lv : 1 }), () => accLogin(p, true)); }
/** 다른 기기에서 연결해 둔 계정으로 로그인 → 그 희수를 이 기기로 (sure = 이미 물어봄) */
function accLogin(p, sure) {
  const here = loadGame();
  const go = async () => {
    if (ACC.busy) return; ACC.busy = true; accMsg(tt('net/account.18'));
    try {
      await sbInit(); const { data: { session } } = await SB.auth.getSession();
      if (session) localStorage.setItem(ACC_PREV, JSON.stringify({ a: session.access_token, r: session.refresh_token })); // 계정에 희수가 없으면 되돌아오려고
      localStorage.setItem(ACC_KEY, JSON.stringify({ op: 'login', p }));
      const { error } = await SB.auth.signInWithOAuth({ provider: p, options: { redirectTo: accRedirect() } }); if (error) throw error;
    } catch (e) { localStorage.removeItem(ACC_KEY); accMsg(tt('net/account.19') + accErr(e)); ACC.busy = false; }
  };
  if (here && !ACC.linked && !sure) confirmBox(tt('net/account.33', { lv: here.lv, v1: here.cleared ? ' · ' + (here.cleared + 1) + tt('net/account.20') : '' }), go); else go();
}
/** 서버 세이브를 이 기기에 쓰고 새로고침 */
function accApply(row, nick, why) {
  try {
    if (row.data) localStorage.setItem(SAVEKEY, JSON.stringify(row.data));
    if (row.ep2) localStorage.setItem(E2KEY, JSON.stringify(row.ep2));
    if (nick) localStorage.setItem('heesu_bori_pvp_reg', '1');
    sessionStorage.setItem(ACC_LOADED, why);
  } catch (e) { }
  location.replace(accRedirect());
}
// ---------- 로그인·저장 창 (11/24 필수 → 12/21 건너뛰기 → 12/22 사용자 「로그인 화면 버튼 4개 헷갈림 · 게스트로 하다가 나중에 저장해도 되지 않음?」) ----------
// 처음 온 사람(세이브 없음): 창 없음. 「모험 시작」 아래 작은 글 버튼 「하던 희수가 있어요 · 로그인」(#tLogin)을 눌렀을 때만 로그인 창.
// 하던 사람(연결 안 됨): 로비에서 가끔 저장 권하기 창(accAskOk). 어느 쪽이든 버튼은 구글·카카오 2개 + 닫기.
// 서버에 못 붙거나 켜진 로그인 방법이 없으면 안 띄움. 원터치판(FORCE_EASY)은 서버 기능이 없어서 제외.
/** 연결 상태 확인. 연결 안 됐으면 저장 권하기 (true = 연결 안 됨) */
async function accGate() {
  if (FORCE_EASY) return false;
  try {
    if (!ACC.prov) ACC.prov = await accFetchProv();
    if (!ACC.prov.length || await accState()) { ACC.need = false; $('#accGate').hidden = true; return false; }
  } catch (e) { return false; }
  ACC.need = true; accGateShow(); return true;
}
let ACC_NT = 0;
/** 저장 권하기: 로비에 다른 창·시트가 떠 있으면 닫힐 때까지 기다림 */
export function accGateShow() {
  clearTimeout(ACC_NT);
  if (!ACC.need || ACC.linked || G.state !== 'title' || $('#title').hidden || !accAskOk(loadGame())) return;
  if (document.querySelector('.ovl:not([hidden]):not(#title)') || !$('#tsheet').hidden) { ACC_NT = setTimeout(accGateShow, 1500); return; }
  accBoxShow(true);
}
/** 창 그리기: save = 지금 희수 저장(연결), 아니면 로그인해서 불러오기 */
function accBoxShow(save) {
  const P = ACC.prov || [], here = loadGame();
  $('#agT').textContent = save ? tt('net/account.23') : tt('net/account.24');
  $('#agMsg').innerHTML = save ? tt('net/account.21', { lv: here ? here.lv : 1 }) : tt('net/account.22');
  $('#agBtns').innerHTML = P.map(p => `<button class="btn wh acc-${p}" data-acc="${save ? 'link' : 'login'}:${p}">${save ? tt('net/account.25', { v1: ACC_NAME[p] }) : tt('net/account.8', { v1: ACC_NAME[p] })}</button>`).join('')
    + (save ? `<button class="aglater" id="agSkip" data-acc="skip">${tt('net/account.37')}</button>` : ''); $('#agX').onclick = () => accSkip(save);
  $('#agBtns').querySelectorAll('[data-acc]').forEach(b => { /** @type {HTMLElement} */ (b).onclick = () => { audioInit(); const [op, p] = String(/** @type {HTMLElement} */ (b).dataset.acc).split(':'); op === 'skip' ? accSkip(save) : op === 'link' ? accLink(p) : accLogin(p); }; });
  $('#agErr').textContent = ''; $('#accGate').hidden = false;
}
/** 「나중에 할게요」·X */
function accSkip(save) {
  $('#accGate').hidden = true;
  if (save) { try { localStorage.setItem(ACC_ASK, String(Date.now())); } catch (e) { } toast(tt('net/account.38'), 'sub'); }
}
/** 게스트인지 (연결할 수 있는 로그인이 있을 때만 true) — 젤리 충전 탭이 「저장해 두기」를 권할 때. open = 저장 창도 바로 띄움 */
export async function accGuest(open = false) {
  try { if (!ACC.prov) ACC.prov = await accFetchProv(); if (!(ACC.prov || []).length || await accState()) return false; } catch (e) { return false; }
  if (open) accBoxShow(true); return true;
}
/** 첫 화면 「하던 희수가 있어요 · 로그인」 */
export async function accLoginOpen() {
  try { if (!ACC.prov) ACC.prov = await accFetchProv(); } catch (e) { toast(tt('net/account.4'), 'warn'); return; }
  if (!ACC.prov.length) { toast(tt('net/account.5'), 'sub'); return; }
  accBoxShow(false);
}
const accUrlErr = () => { const s = new URLSearchParams(location.hash.slice(1) + '&' + location.search.slice(1)); return s.get('error_description') || s.get('error') || ''; };
export async function accBoot() {
  if (FORCE_EASY) return;
  let done = null; try { done = sessionStorage.getItem(ACC_LOADED); sessionStorage.removeItem(ACC_LOADED); } catch (e) { }
  if (done) setTimeout(() => toast(done === 'sync' ? tt('net/account.27') : tt('net/account.28'), 'lvl'), 300);
  let pend = null; try { pend = JSON.parse(localStorage.getItem(ACC_KEY) || 'null'); } catch (e) { }
  if (pend) {
    localStorage.removeItem(ACC_KEY); const uerr = accUrlErr();
    try {
      await sbInit(); history.replaceState(null, '', accRedirect());
      if (uerr && pend.op === 'link' && accTaken(uerr)) { accGate(); accAskLoad(pend.p); return; } // 그 계정에 하던 희수가 있음 → 불러올지 물어봄
      if (uerr) { toast((pend.op === 'link' ? tt('net/account.17') : tt('net/account.19')) + accErr(uerr), 'warn'); accGate(); return; }
      const linked = await accState();
      if (pend.op === 'link') { toast(linked ? tt('net/account.29', { v1: ACC_NAME[linked] }) : tt('net/account.30'), linked ? 'lvl' : 'sub'); if (linked) cloudSync(true); else accGate(); return; }
      // 로그인해서 불러오기
      const prev = JSON.parse(localStorage.getItem(ACC_PREV) || 'null'); localStorage.removeItem(ACC_PREV);
      const r = await SB.from('hb_saves').select('data,ep2,updated_at').eq('user_id', PV.uid).maybeSingle();
      if (linked && r.data && r.data.data) { const f = await SB.from('hb_fighters').select('nickname').eq('user_id', PV.uid).maybeSingle(); CLOUD.has = true; accApply(r.data, f.data && f.data.nickname, 'login'); return; }
      // 하던 희수가 없음 + 이 기기에도 세이브 없음(처음 온 사람) → 이 계정으로 그냥 새로 시작
      if (linked && !r.error && !loadGame()) { ACC.need = false; toast(tt('net/account.35', { v1: ACC_NAME[linked] }), 'lvl'); showTitle(); return; }
      // 이 계정엔 희수가 없음: 방금 생긴 빈 계정은 지우고(나중에 연결할 수 있게) 원래 계정으로 돌아감
      const rel = await rpcSafe('hb_acc_release'), freed = !!(prev && rel && rel.data === true);
      if (prev) await SB.auth.setSession({ access_token: prev.a, refresh_token: prev.r }); else await SB.auth.signOut();
      setSBP(null); await sbInit();
      toast(freed ? tt('net/account.11') : tt('net/account.31'), 'warn'); await accGate(); if (freed && ACC.need && loadGame()) accBoxShow(true); // 빈 계정을 지웠으니 이번엔 저장됨
    } catch (e) { toast(tt('net/account.32') + accErr(e), 'warn'); accGate(); }
    return;
  }
  // 로그인한 계정: 서버 세이브가 이 기기보다 최근이면 받아옴 (타이틀에서만)
  try {
    const here = loadGame();
    await accGate(); // 연결 안 됐으면 가끔 저장 권하기 — 게스트도 서버 저장·검사는 똑같이
    if (!here) return;
    if (ACC.linked) {
      const r = await SB.from('hb_saves').select('data,ep2,updated_at').eq('user_id', PV.uid).maybeSingle();
      const d = r.data && r.data.data;
      if (d && (d.svT || 0) > (here.svT || 0) + 5000 && G.state === 'title') { accApply(r.data, null, 'sync'); return; }
    }
    cloudSync(true); // 시작할 때 서버 검사 한 번 (기기에서 고친 값이면 여기서 되돌아감)
  } catch (e) { }
}
