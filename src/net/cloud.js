// ===================== 클라우드 세이브 + 기기 옮기기 (Supabase hb_saves / hb_transfer_codes) =====================
// - 저장할 때 1분에 한 번 서버에 백업 (1탄 세이브 + 2탄 세이브)
// - 기기 옮기기: 옛 기기에서 8자리 코드(10분·1회용) → 새 기기에서 입력하면 세이브·랭킹 닉네임·안 받은 선물이 넘어옴



import { $ } from '../sys/dom.js';
import { on } from '../core/events.js';
import { G } from '../core/state.js';
import { SAVEKEY, loadGame, saveGame, setSaveLock } from '../core/save.js';
import { toast } from '../ui/dialog.js';
import { confirmBox } from '../ui/menu.js';
import { PV, SB, pvErr, pvpNickBox, sbInit } from './pvp.js';
import { rankSync } from './rank.js';
import { accRender } from './account.js';
import { E2KEY } from '../minigame/ep2core.js';
import { tt } from '../sys/i18n.js';

export const CLOUD = { from: '', t: 0, p: /** @type {Promise<boolean>|null} */ (null), last: '', has: /** @type {boolean|null} */ (null), timer: 0 };
const CLOUD_LOADED_FLAG = 'heesu_bori_cloud_loaded';

function cloudPayload() {
  const data = G.pd || loadGame(); let ep2 = null;
  try { const s = localStorage.getItem(E2KEY); if (s) ep2 = JSON.parse(s); } catch (e) { }
  return { data, ep2 };
}
async function cloudPushNow() {
  if (FORCE_EASY) return false;
  const { data, ep2 } = cloudPayload(); if (!data && !ep2) return false;
  const body = JSON.stringify({ data, ep2 }); if (body === CLOUD.last) return true; // 바뀐 게 없으면 안 보냄
  await sbInit();
  // 서버가 지난 세이브와 비교해서 검사 (hb_save_push). 설명 안 되는 증가면 거절 + 마지막 정상 세이브를 돌려줌
  const { data: r, error } = await SB.rpc('hb_save_push', { p_data: data, p_ep2: ep2 }); if (error) throw error;
  if (r && r.ok === false) { if (r.data) cloudRevert(r); return false; }
  CLOUD.has = true; CLOUD.last = body; if (r && r.trim) cloudTrim(r.trim); return true;
}
const CLOUD_REVERT_FLAG = 'heesu_bori_cloud_revert', CLOUD_RV = 'hb_cloud_rv', RV_WAIT = [60000, 300000, 900000];
let rvTold = false;
/** 되돌린 지 얼마 안 됐는데 또 거절되면 새로고침하지 않음(1분 → 5분 → 15분) — 12/23 경매 연속 입찰 때 1초에 네 번씩 새로고침되던 것 */
function cloudRvOk() {
  let o = null; try { o = JSON.parse(sessionStorage.getItem(CLOUD_RV) || 'null'); } catch (e) { }
  const now = Date.now(), n = o && now - o.t < 1800000 ? o.n : 0;
  if (n && now - o.t < RV_WAIT[Math.min(n, RV_WAIT.length) - 1]) return false;
  try { sessionStorage.setItem(CLOUD_RV, JSON.stringify({ t: now, n: n + 1 })); } catch (e) { return false; }
  return true;
}
/** 짧은 시간에 너무 많이 늘어난 재화는 서버가 넘은 만큼만 뺌(12/28 — 예전엔 세이브를 통째로 되돌려서 보스 타워 층까지 날아갔음) → 이 기기에서도 같은 만큼 뺌 */
function cloudTrim(t) {
  const pd = G.pd || loadGame(); if (!pd) return; const L = [];
  for (const [k, f, n] of /** @type {[string, string, string][]} */ ([['gold', 'gold', tt('net/cloud.20')], ['stones', 'stones', tt('net/cloud.21')], ['auto', 'autoBonus', tt('net/cloud.22')]])) { const v = Number(t[k]) || 0; if (v > 0) { pd[f] = Math.max(0, (pd[f] || 0) - v); L.push(n); } }
  if (!L.length) return;
  if (G.pd) saveGame(); else try { localStorage.setItem(SAVEKEY, JSON.stringify(pd)); } catch (e) { }
  toast(tt('net/cloud.23', { v1: L.join(' · ') }), 'warn');
}
/** 서버가 거절한 세이브 → 마지막 정상 세이브로 되돌리고 새로고침 */
function cloudRevert(r) {
  if (!cloudRvOk()) { if (!rvTold) { rvTold = true; toast(tt('net/cloud.19'), 'warn'); } return; }
  setSaveLock(true); // 새로고침 전에 지금 값이 다시 저장되지 않게
  try {
    localStorage.setItem(SAVEKEY, JSON.stringify(r.data)); if (r.ep2) localStorage.setItem(E2KEY, JSON.stringify(r.ep2));
    sessionStorage.setItem(CLOUD_REVERT_FLAG, '1');
  } catch (e) { }
  location.reload();
}
/** 백업 (1분에 한 번으로 제한, force 면 바로) */
export function cloudSync(force) {
  if (FORCE_EASY) return Promise.resolve(false);
  if (!force && Date.now() - CLOUD.t < 60000) { if (!CLOUD.timer) CLOUD.timer = setTimeout(() => { CLOUD.timer = 0; cloudSync(); }, 60000 - (Date.now() - CLOUD.t)); return CLOUD.p || Promise.resolve(false); }
  CLOUD.t = Date.now(); CLOUD.p = cloudPushNow().catch(() => false).finally(() => { CLOUD.p = null; }); return CLOUD.p;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cloudSync(true); });

// ---------- 기기 옮기기 화면 ----------
let cloudCodeT = 0;
export function cloudOpen(from) {
  if (FORCE_EASY) return;
  CLOUD.from = from; const has = !!loadGame();
  $('#cloudMk').disabled = !has; $('#cloudMkMsg').textContent = has ? tt('net/cloud.1') : tt('net/cloud.2');
  $('#cloudCode').hidden = true; $('#cloudIn').value = ''; $('#cloudUseMsg').textContent = '';
  $('#cloud').hidden = false; accRender();
}
function cloudClose() { $('#cloud').hidden = true; clearInterval(cloudCodeT); if (CLOUD.from === 'entry' && !PV.me && PV.notReg) pvpNickBox(true); }
async function cloudMakeCode() {
  const b = $('#cloudMk'); b.disabled = true; $('#cloudMkMsg').textContent = tt('net/cloud.3');
  try {
    if (!(await cloudSync(true))) throw new Error('백업 실패');
    const { data, error } = await SB.rpc('hb_make_transfer_code'); if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data, end = new Date(row.expires_at).getTime();
    $('#cloudCodeV').textContent = row.code.slice(0, 4) + ' ' + row.code.slice(4); $('#cloudCode').hidden = false;
    $('#cloudMkMsg').textContent = tt('net/cloud.4');
    clearInterval(cloudCodeT); const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); $('#cloudCodeT').textContent = s ? tt('net/cloud.5', { v1: Math.floor(s / 60), v2: String(s % 60).padStart(2, '0') }) : tt('net/cloud.6'); if (!s) clearInterval(cloudCodeT); };
    tick(); cloudCodeT = setInterval(tick, 1000);
  } catch (e) { $('#cloudMkMsg').textContent = tt('net/cloud.7') + pvErr(e); }
  b.disabled = false;
}
async function cloudUseCode() {
  const code = $('#cloudIn').value.replace(/[\s-]/g, '').toUpperCase(), msg = $('#cloudUseMsg');
  if (!/^[A-Z0-9]{8}$/.test(code)) { msg.textContent = tt('net/cloud.8'); return; }
  const here = loadGame();
  const go = async () => {
    msg.textContent = tt('net/cloud.9');
    try {
      await sbInit(); const { data, error } = await SB.rpc('hb_use_transfer_code', { p_code: code }); if (error) throw error;
      if (!data || !data.ok) { msg.textContent = data && data.reason === 'same' ? tt('net/cloud.10') : tt('net/cloud.11'); return; }
      try {
        if (data.data) localStorage.setItem(SAVEKEY, JSON.stringify(data.data));
        if (data.ep2) localStorage.setItem(E2KEY, JSON.stringify(data.ep2));
        if (data.nickname) localStorage.setItem('heesu_bori_pvp_reg', '1');
        sessionStorage.setItem(CLOUD_LOADED_FLAG, data.nickname || '1');
      } catch (e) { }
      location.reload();
    } catch (e) { msg.textContent = /too many/.test(String(e && e.message)) ? tt('net/cloud.12') : tt('net/cloud.13') + pvErr(e); }
  };
  if (here) confirmBox(tt('net/cloud.18', { lv: here.lv, v1: here.cleared ? ' · ' + (here.cleared + 1) + tt('net/cloud.14') : '' }), go); else go();
}
export function cloudBoot() {
  if (FORCE_EASY) return;
  let nick = null; try { nick = sessionStorage.getItem(CLOUD_LOADED_FLAG); sessionStorage.removeItem(CLOUD_LOADED_FLAG); } catch (e) { }
  let rv = null; try { rv = sessionStorage.getItem(CLOUD_REVERT_FLAG); sessionStorage.removeItem(CLOUD_REVERT_FLAG); } catch (e) { }
  if (rv) setTimeout(() => toast(tt('net/cloud.15'), 'warn'), 300);
  if (nick) setTimeout(() => toast(nick === '1' ? tt('net/cloud.16') : tt('net/cloud.17', { nick }), 'lvl'), 300);
  $('#pvpNickCloud').onclick = () => { $('#pvpNick').hidden = true; cloudOpen('entry'); };
  $('#cloudMk').onclick = cloudMakeCode; $('#cloudUse').onclick = cloudUseCode; $('#cloudX').onclick = cloudClose;
  $('#cloudIn').onkeydown = e => { if (e.key === 'Enter') cloudUseCode(); };
}

/** 저장할 때마다(core/save.js emit 'saved') 랭킹·클라우드 동기화 */
on('saved', () => { if (G.state === 'play' && !G.pvp) rankSync(); cloudSync(); });
