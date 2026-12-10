// ===================== 실시간 2~4인 협동 보스 사냥 (Supabase Realtime 'plaza-boss-*' + AI 친구 파티) =====================
// 기존 비공개 Realtime RLS 정책(`realtime.topic() like 'plaza-%'`)을 그대로 활용!
// - 방 만들기: 4자리 방 코드 생성 → `plaza-boss-<dungId>-<CODE>` 채널 개설
// - 코드 참가: 친구가 공유한 4자리 코드로 같은 대기방 합류 (최대 4인)
// - 호스트 권위 보스 AI + 비호스트 클라이언트 로컬 회피 + 방장 이탈 시 자동 호스트 이관
// - AI 친구 파티(솔로 협동): 오프라인/혼자서도 3명의 직업 AI 친구 희수와 함께 4인 협동 보스전 즉시 출격

import { $ } from '../sys/dom.js';
import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { ITEMS } from '../core/data.js';
import { DUNGEONS } from '../core/chapter.js';
import { JOBS, jobOf } from '../core/job.js';
import { calcStats } from '../core/items.js';
import { addText, bubble, burst, dealDamage, word } from '../play/player.js';
import { jobBugStack } from '../play/jobskill.js';
import { dbossEnd, dbossInfo, dbossLeft, dbossOpen, startDboss } from '../play/dboss.js';
import { PV, SB, esc, pvErr, pvpLoadMe, pvpSnap, sbInit } from './pvp.js';
import { plazaLeave } from './plaza.js';
import { jobTag } from '../features/job.js';
import { toast } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';

export const COOP_MAX = 4;
export const COOP_HP_SCALE = [1, 1, 1.5, 2.0, 2.4];
export const COOP_ATK_BONUS = [0, 0, 0.1, 0.2, 0.3];
export const COOP_REW_BONUS = 0.2;
export const COOP_RESPAWN_SEC = 8;

const COOP_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COOP_AI_JOBS = ['dev', 'cheer', 'bride', 'career', 'fish'];
const COOP_AI_NAMES = [tt('net/coop.1'), tt('net/coop.2'), tt('net/coop.3'), tt('net/coop.4'), tt('net/coop.5')];
const COOP_AI_WPN = { dev: 'starstick', cheer: 'bat', bride: 'bouquet', career: 'goldpan', fish: 'net' };

/** 4자리 협동 방 코드 생성 (혼동 문자 O/0/I/1 제외) */
export function coopCodeGen() {
  let s = '';
  for (let i = 0; i < 4; i++) s += COOP_CHARS[Math.floor(Math.random() * COOP_CHARS.length)];
  return s;
}

/** 파티 인원수(1~4)별 보스 HP 스케일 */
export const coopHpScale = n => COOP_HP_SCALE[clamp(Math.round(n || 1), 1, COOP_MAX)];

/** 파티 공격력 시너지 보너스 (인원 보너스 + 서로 다른 직업당 +5%) */
export function coopAtkBonus(members) {
  const list = Array.isArray(members) ? members : [];
  const n = clamp(list.length, 1, COOP_MAX);
  const base = COOP_ATK_BONUS[n] || 0;
  const jobs = new Set(list.map(m => m && m.job).filter(Boolean));
  const jobSynergy = jobs.size >= 2 ? (jobs.size - 1) * 0.05 : 0;
  return Math.round((base + jobSynergy) * 100) / 100;
}

/** 호스트 자동 선정 (사람 파티원 중 uid 사전순 최솟값 → 호스트 이탈 시 자동 이관) */
export function coopHostOf(members) {
  const humans = (members || []).filter(m => m && !m.ai && m.u).map(m => m.u).sort();
  return humans[0] || null;
}

/** 솔로 협동용 AI 친구 파티원 생성 (플레이어와 다른 직업 우선 배정) */
export function coopBuildAiBots(pd, count) {
  const myJob = jobOf(pd), n = clamp(count || 3, 1, COOP_MAX - 1);
  const pool = COOP_AI_JOBS.filter(j => j !== myJob);
  if (myJob) pool.push(myJob);
  const atkBase = Math.max(25, Math.round(((G.st && G.st.atk) || (pd.lv || 50) * 6) * 0.62));
  const hpBase = Math.max(400, Math.round(((G.st && G.st.hp) || (pd.lv || 50) * 30) * 1.1));
  const bots = [];
  for (let i = 0; i < n; i++) {
    const j = pool[i % pool.length];
    const wId = COOP_AI_WPN[j] || 'bat', wDef = (ITEMS[wId] && ITEMS[wId].w) || { reach: 20, rate: 1.7, mul: 1.0, arc: 110, style: 'swing' };
    bots.push({
      u: 'ai_' + i, ai: true, nick: COOP_AI_NAMES[i % COOP_AI_NAMES.length],
      lv: pd.lv || 50, job: j, x: 0, y: 0, ang: -Math.PI / 2, mv: 0, t: i * 1.3,
      hp: hpBase, maxHp: hpBase, atk: atkBase, atkCd: 0.6 + i * 0.25, skCd: 4 + i * 1.5,
      side: 0, flash: 0, spawnT: 0.5, stun: 0, dead: false, cast: null,
      snap: { lv: pd.lv || 50, job: j, w: Object.assign({ id: wId }, wDef), vis: pd.eq, eq: pd.eq }
    });
  }
  return bots;
}

const COOP_LOBBY = { ch: null, dungId: '', code: '', members: /** @type {Record<string, any>} */ ({}), ready: false, busy: false, chat: /** @type {string[]} */ ([]) };

function coopMyUid() { return (PV && PV.uid) || 'local_me'; }
function coopMyMeta() {
  const { snap, power } = pvpSnap();
  return {
    u: coopMyUid(),
    n: (PV && PV.me && PV.me.nickname) || tt('net/coop.6'),
    lv: (G.pd && G.pd.lv) || 1,
    aw: (G.pd && G.pd.aw) || 0,
    job: snap.job || null,
    pw: power || 0,
    vis: snap.vis || snap.eq,
    hair: snap.hair || null,
    ttl: snap.ttl || null
  };
}

/** 보스 던전 입장 창(#dboss) 하단에 삽입되는 협동 파티 섹션 HTML */
export function coopSectionHtml(dungId, canGo) {
  const dis = canGo ? '' : ' disabled';
  return `<div class="coopbox">`
    + `<div class="coophd"><b>${tt('net/coop.7')}</b><small>${tt('net/coop.8')}</small></div>`
    + `<p class="coopds">${tt('net/coop.9')}</p>`
    + `<div class="cooprow">`
    + `<button class="btn bl sm" data-db="coopHost"${dis}>${tt('net/coop.10')}</button>`
    + `<button class="btn gr sm" data-db="coopAi"${dis}>${tt('net/coop.11')}</button>`
    + `</div>`
    + `<div class="coopjoin">`
    + `<input id="coopCodeIn" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="${tt('net/coop.12')}">`
    + `<button class="btn wh sm" data-db="coopJoin"${dis}>${tt('net/coop.13')}</button>`
    + `</div></div>`;
}

/** 대기방 UI 렌더 (#dbossBody 교체) */
function coopRenderLobby() {
  if (!COOP_LOBBY.code || $('#dboss').hidden) return;
  const def = DUNGEONS[COOP_LOBBY.dungId]; if (!def) return;
  const list = Object.values(COOP_LOBBY.members);
  const hostUid = coopHostOf(list), isHost = hostUid === coopMyUid();
  const atkPct = Math.round(coopAtkBonus(list) * 100);
  const hpPct = Math.round(coopHpScale(list.length) * 100);
  const slots = [];
  for (let i = 0; i < COOP_MAX; i++) {
    const m = list[i];
    if (m) {
      slots.push(`<div class="coopmem${m.u === coopMyUid() ? ' me' : ''}">`
        + `<div class="cmtop"><b>${esc(m.n)}</b>${m.u === hostUid ? `<span class="cmhost">${tt('net/coop.14')}</span>` : ''}</div>`
        + `<div class="cmsub">${jobTag(m.job)} Lv.${m.lv}${m.aw ? ' ★' + m.aw : ''} · ${Number(m.pw || 0).toLocaleString()}</div>`
        + `</div>`);
    } else {
      slots.push(`<div class="coopmem empty"><span>${tt('net/coop.15')}</span></div>`);
    }
  }
  const pings = [tt('net/coop.16'), tt('net/coop.17'), tt('net/coop.18'), tt('net/coop.19')];
  $('#dbossBody').innerHTML = `<div class="coopro">`
    + `<div class="coopcode"><div><small>${tt('net/coop.20')}</small><b>${esc(COOP_LOBBY.code)}</b></div><button class="btn wh sm" data-db="coopCopy">${tt('net/coop.21')}</button></div>`
    + `<div class="coopsyn">${tt('net/coop.22', { n: list.length, max: COOP_MAX, atk: atkPct, hp: hpPct })}</div>`
    + `<div class="coopgrid">${slots.join('')}</div>`
    + `<div class="cooppings">${pings.map(p => `<button class="btn wh sm" data-db="coopPing" data-v="${esc(p)}">${esc(p)}</button>`).join('')}</div>`
    + (COOP_LOBBY.chat.length ? `<div class="cooplog">${COOP_LOBBY.chat.slice(-4).map(l => `<div>${esc(l)}</div>`).join('')}</div>` : '')
    + `<div class="coopacts">`
    + (isHost ? `<button class="btn pk" data-db="coopGo">${list.length >= 2 ? tt('net/coop.23', { n: list.length }) : tt('net/coop.24')}</button>` : `<button class="btn wh" disabled>${tt('net/coop.25')}</button>`)
    + `<button class="btn wh" data-db="coopLeave">${tt('net/coop.26')}</button>`
    + `</div></div>`;
  $('#dbossT').textContent = tt('net/coop.27', { name: def.name });
}

function coopSyncPresence() {
  if (!COOP_LOBBY.ch) return;
  const st = COOP_LOBBY.ch.presenceState(), prevHost = coopHostOf(Object.values(COOP_LOBBY.members));
  const next = /** @type {Record<string, any>} */ ({});
  for (const key in st) {
    const arr = st[key], m = arr && arr[arr.length - 1];
    if (m) next[key] = m;
  }
  if (!next[coopMyUid()]) next[coopMyUid()] = coopMyMeta();
  COOP_LOBBY.members = next;
  const newHost = coopHostOf(Object.values(next));
  // 전투 중 호스트 이관 처리
  if (G.coop && G.coop.active && !G.coop.aiOnly) {
    const wasHost = G.coop.isHost;
    G.coop.hostUid = newHost;
    G.coop.isHost = newHost === coopMyUid();
    if (!wasHost && G.coop.isHost && prevHost && prevHost !== newHost) {
      toast(tt('net/coop.28'), 'lvl');
    }
    // 나간 파티원 정리
    for (const k in G.coop.peers) if (!next[k]) delete G.coop.peers[k];
    for (const k in next) {
      if (k === coopMyUid() || G.coop.peers[k]) continue;
      const m = next[k];
      G.coop.peers[k] = coopMakePeer(m);
    }
  } else {
    coopRenderLobby();
  }
}

function coopMakePeer(m) {
  return {
    u: m.u, nick: String(m.n || tt('net/coop.6')).slice(0, 12), lv: m.lv || 50, job: m.job || null,
    x: G.P ? G.P.x : 280, y: G.P ? G.P.y : 680, tx: G.P ? G.P.x : 280, ty: G.P ? G.P.y : 680,
    ang: -Math.PI / 2, mv: 0, t: Math.random() * 4, hp: 100, maxHp: 100, dead: false,
    flash: 0, spawnT: 0, stun: 0, cast: null,
    snap: { lv: m.lv || 50, job: m.job || null, vis: m.vis, eq: m.vis, hair: m.hair, ttl: m.ttl }
  };
}

/** 실시간 협동 방 열기 (방 만들기 / 코드 참가 공통) */
async function coopConnect(dungId, code) {
  if (COOP_LOBBY.busy) return;
  const pd = G.pd; if (!pd || !dbossOpen(pd, dungId) || !dbossLeft(pd, dungId)) return;
  COOP_LOBBY.busy = true;
  try {
    await sbInit();
    if (!PV.me) await pvpLoadMe().catch(() => { });
    if (!PV.me) { toast(tt('net/coop.29'), 'warn'); return; }
    coopLeave(true);
    COOP_LOBBY.dungId = dungId; COOP_LOBBY.code = code; COOP_LOBBY.members = {}; COOP_LOBBY.chat = [];
    COOP_LOBBY.members[coopMyUid()] = coopMyMeta();
    const topic = 'plaza-boss-' + dungId + '-' + code;
    const ch = SB.channel(topic, { config: { private: true, presence: { key: coopMyUid() }, broadcast: { self: false } } });
    COOP_LOBBY.ch = ch;
    coopRenderLobby();
    ch.on('presence', { event: 'sync' }, () => coopSyncPresence())
      .on('broadcast', { event: 'ping' }, ({ payload }) => {
        if (!payload || !payload.txt) return;
        COOP_LOBBY.chat.push(payload.n + ': ' + payload.txt);
        if (G.coop && G.coop.active && G.coop.peers[payload.u]) bubble(G.coop.peers[payload.u], payload.txt, 1.8);
        else coopRenderLobby();
      })
      .on('broadcast', { event: 'go' }, ({ payload }) => {
        if (!payload || !COOP_LOBBY.ch) return;
        coopBeginBattle(payload.dungId || dungId, payload.fillAi);
      })
      .on('broadcast', { event: 'mv' }, ({ payload }) => coopRecvMove(payload))
      .on('broadcast', { event: 'dmg' }, ({ payload }) => coopRecvDmg(payload))
      .on('broadcast', { event: 'bs' }, ({ payload }) => coopRecvBoss(payload))
      .on('broadcast', { event: 'win' }, ({ payload }) => coopRecvEnd(true, payload))
      .on('broadcast', { event: 'fail' }, ({ payload }) => coopRecvEnd(false, payload))
      .subscribe(async status => {
        if (COOP_LOBBY.ch !== ch) return;
        if (status === 'SUBSCRIBED') {
          COOP_LOBBY.ready = true;
          try { await ch.track(coopMyMeta()); } catch (e) { }
          coopSyncPresence();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          toast(tt('net/coop.30'), 'warn');
        }
      });
  } catch (e) {
    toast(tt('net/coop.31') + pvErr(e), 'warn');
  } finally {
    COOP_LOBBY.busy = false;
  }
}

export function coopHost(dungId) { coopConnect(dungId, coopCodeGen()); }
export function coopJoin(dungId, rawCode) {
  const code = String(rawCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (code.length < 4) { toast(tt('net/coop.32'), 'warn'); sfx('warn'); return; }
  coopConnect(dungId, code);
}

export function coopCopyCode() {
  if (!COOP_LOBBY.code) return;
  try { navigator.clipboard.writeText(COOP_LOBBY.code); } catch (e) { }
  toast(tt('net/coop.33', { code: COOP_LOBBY.code }), 'lvl'); sfx('ding');
}

export function coopPing(txt) {
  const msg = String(txt || '').slice(0, 24); if (!msg) return;
  const n = (PV && PV.me && PV.me.nickname) || tt('net/coop.6');
  COOP_LOBBY.chat.push(n + ': ' + msg);
  if (COOP_LOBBY.ch) COOP_LOBBY.ch.send({ type: 'broadcast', event: 'ping', payload: { u: coopMyUid(), n, txt: msg } }).catch(() => { });
  if (G.coop && G.coop.active && G.P) bubble(G.P, msg, 1.8);
  else coopRenderLobby();
}

/** 방장이 출격 버튼 클릭 */
export function coopLaunch() {
  if (!COOP_LOBBY.code) return;
  const list = Object.values(COOP_LOBBY.members);
  const fillAi = list.length < 2;
  if (COOP_LOBBY.ch) {
    COOP_LOBBY.ch.send({ type: 'broadcast', event: 'go', payload: { dungId: COOP_LOBBY.dungId, fillAi } }).catch(() => { });
  }
  coopBeginBattle(COOP_LOBBY.dungId, fillAi);
}

/** AI 친구 파티(4인) 즉시 출격 — 오프라인/솔로 지원 */
export function coopStartAi(dungId) {
  const pd = G.pd; if (!pd || !dbossOpen(pd, dungId) || !dbossLeft(pd, dungId)) return;
  coopLeave(true);
  COOP_LOBBY.dungId = dungId;
  coopBeginBattle(dungId, true, true);
}

function coopBeginBattle(dungId, fillAi, aiOnly) {
  const pd = G.pd; if (!pd || !DUNGEONS[dungId]) return;
  const members = aiOnly ? [coopMyMeta()] : Object.values(COOP_LOBBY.members);
  const myUid = coopMyUid();
  const hostUid = aiOnly ? myUid : (coopHostOf(members) || myUid);
  const peers = /** @type {Record<string, any>} */ ({});
  for (const m of members) if (m.u !== myUid) peers[m.u] = coopMakePeer(m);
  const needAi = fillAi ? Math.max(0, COOP_MAX - members.length) : 0;
  const bots = needAi > 0 ? coopBuildAiBots(pd, needAi) : [];
  const allList = members.concat(bots);
  const dmg = /** @type {Record<string, number>} */ ({});
  const names = /** @type {Record<string, string>} */ ({});
  const jobs = /** @type {Record<string, string|null>} */ ({});
  for (const m of allList) {
    dmg[m.u] = 0;
    names[m.u] = m.n || m.nick || tt('net/coop.6');
    jobs[m.u] = m.job || null;
  }
  G.coop = {
    active: true, aiOnly: !!aiOnly, dungId, code: COOP_LOBBY.code || 'AI',
    ch: aiOnly ? null : COOP_LOBBY.ch, hostUid, isHost: hostUid === myUid,
    peers, bots, dmg, names, jobs,
    partyN: allList.length, atkBonus: coopAtkBonus(allList), hpScale: coopHpScale(allList.length),
    mvT: 0, bsT: 0, hudT: 0, respawnT: 0, totalDmg: 0
  };
  $('#dboss').hidden = true;
  plazaLeave(true);
  startDboss(dungId, G.coop);
  // 파티원 초기 배치
  if (G.P) {
    let idx = 0;
    for (const k in G.coop.peers) {
      const p = G.coop.peers[k]; idx++;
      p.x = p.tx = G.P.x + (idx % 2 ? -24 : 24) * Math.ceil(idx / 2);
      p.y = p.ty = G.P.y + 8;
    }
    for (let i = 0; i < G.coop.bots.length; i++) {
      const b = G.coop.bots[i];
      b.x = G.P.x + (i === 0 ? -28 : i === 1 ? 28 : 0);
      b.y = G.P.y + (i === 2 ? 16 : 6);
    }
  }
  const hud = $('#coopHud'); if (hud) hud.hidden = false;
  coopRenderHud();
}

export function coopLeave(silent) {
  if (COOP_LOBBY.ch) {
    try { COOP_LOBBY.ch.untrack().catch(() => { }); SB.removeChannel(COOP_LOBBY.ch); } catch (e) { }
  }
  const prevDung = COOP_LOBBY.dungId;
  COOP_LOBBY.ch = null; COOP_LOBBY.code = ''; COOP_LOBBY.members = {}; COOP_LOBBY.ready = false; COOP_LOBBY.chat = [];
  if (G.coop) { G.coop.active = false; G.coop.ch = null; }
  G.coop = null;
  const hud = $('#coopHud'); if (hud) { hud.hidden = true; hud.innerHTML = ''; }
  if (!silent && prevDung && !$('#dboss').hidden) dbossInfo(prevDung);
}

// ---------- 실시간 전투 동기화 ----------
function coopRecvMove(p) {
  const C = G.coop; if (!C || !C.active || !p || !p.u || p.u === coopMyUid()) return;
  const o = C.peers[p.u]; if (!o) return;
  o.tx = clamp(+p.x || 0, 0, (G.world && G.world.W) || 560);
  o.ty = clamp(+p.y || 0, 0, (G.world && G.world.H) || 760);
  if (typeof p.a === 'number') o.ang = p.a;
  if (typeof p.hp === 'number') o.hp = p.hp;
  if (typeof p.mhp === 'number') o.maxHp = Math.max(1, p.mhp);
  o.dead = !!p.dead;
}

function coopRecvDmg(p) {
  const C = G.coop; if (!C || !C.active || !p || !p.u || p.u === coopMyUid()) return;
  const dmg = Math.max(1, Math.round(+p.d || 0));
  C.dmg[p.u] = (C.dmg[p.u] || 0) + dmg;
  C.totalDmg += dmg;
  if (G.boss && !G.boss.dead) {
    G.boss.flash = 0.1;
    addText(G.boss.x + rand(-10, 10), G.boss.y - G.boss.h - 4, dmg, p.c ? 'crit' : 'dmg');
    if (C.isHost) {
      G.boss.hp = Math.max(0, G.boss.hp - dmg);
      if (G.boss.hp <= 0) {
        G.boss.hp = 0; G.boss.dead = true; G.boss.deadT = 0.25;
        dbossEnd(true);
      }
    }
  }
}

function coopRecvBoss(p) {
  const C = G.coop; if (!C || !C.active || C.isHost || !p || !G.boss || G.boss.dead) return;
  const B = G.boss;
  B.x += (clamp(+p.x || B.x, 10, (G.world && G.world.W) || 560) - B.x) * 0.45;
  B.y += (clamp(+p.y || B.y, 10, (G.world && G.world.H) || 760) - B.y) * 0.45;
  if (typeof p.hp === 'number') B.hp = Math.min(B.maxHp, Math.max(0, p.hp));
  if (typeof p.f === 'number') B.face = p.f;
  if (B.hp <= 0 && G.dboss && !G.dboss.over) dbossEnd(true);
}

function coopRecvEnd(win, p) {
  const C = G.coop; if (!C || !C.active || !G.dboss || G.dboss.over) return;
  if (p && p.dmg) Object.assign(C.dmg, p.dmg);
  dbossEnd(win, p && p.why);
}

/** 로컬 플레이어/봇이 보스에게 피해를 줬을 때 호출 */
export function coopOnDamage(dmg, crit, botId) {
  const C = G.coop; if (!C || !C.active) return;
  const uid = botId || coopMyUid();
  C.dmg[uid] = (C.dmg[uid] || 0) + dmg;
  C.totalDmg += dmg;
  if (!botId && C.ch) {
    C.ch.send({ type: 'broadcast', event: 'dmg', payload: { u: uid, d: Math.round(dmg), c: crit ? 1 : 0 } }).catch(() => { });
  }
}

/** 협동 보스전에서 플레이어 사망 시: 살아있는 파티원이 있으면 8초 부활 대기 (true 반환 → 즉시 패배 방지) */
export function coopOnPlayerDie() {
  const C = G.coop; if (!C || !C.active || !G.P) return false;
  const anyAlive = Object.values(C.peers).some(p => !p.dead) || C.bots.some(b => !b.dead);
  if (!anyAlive) return false;
  C.respawnT = COOP_RESPAWN_SEC;
  G.P.hp = 0;
  burst(G.P.x, G.P.y - 10, '#ffd84a', 14);
  toast(tt('net/coop.34', { sec: COOP_RESPAWN_SEC }), 'warn');
  sfx('hurt');
  return true;
}

/** 매 프레임 협동 동기화 & AI 파티원 전투 루프 */
export function coopUpdate(dt) {
  const C = G.coop; if (!C || !C.active || !G.P) return;
  const P = G.P, B = G.boss;

  // 사망 후 8초 자동 부활
  if (C.respawnT > 0) {
    C.respawnT -= dt;
    if (C.respawnT <= 0) {
      C.respawnT = 0;
      P.hp = G.st.hp; P.inv = 2.0;
      burst(P.x, P.y - 10, '#7cf07c', 16);
      word(P.x, P.y - 30, tt('net/coop.35'), '#7cf07c', 1.5);
      sfx('heal');
    }
  }

  // 내 위치 브로드캐스트 (초당 10회)
  C.mvT -= dt;
  if (C.ch && C.mvT <= 0) {
    C.mvT = 0.1;
    C.ch.send({ type: 'broadcast', event: 'mv', payload: { u: coopMyUid(), x: Math.round(P.x), y: Math.round(P.y), a: Math.atan2(P.fy || 0, P.fx || 0), hp: Math.round(P.hp), mhp: Math.round(G.st.hp), dead: C.respawnT > 0 ? 1 : 0 } }).catch(() => { });
  }

  // 호스트: 보스 위치·HP 브로드캐스트 (초당 8회)
  C.bsT -= dt;
  if (C.ch && C.isHost && B && !B.dead && C.bsT <= 0) {
    C.bsT = 0.12;
    C.ch.send({ type: 'broadcast', event: 'bs', payload: { x: Math.round(B.x), y: Math.round(B.y), hp: Math.round(B.hp), f: B.face } }).catch(() => { });
  }

  // 사람 파티원 부드러운 이동 보간
  for (const k in C.peers) {
    const o = C.peers[k], dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy);
    if (d > 260) { o.x = o.tx; o.y = o.ty; o.mv = 0; }
    else if (d > 0.5) { const s = Math.min(1, dt * 10); o.x += dx * s; o.y += dy * s; o.mv = d * 10; }
    else o.mv = 0;
    o.t += dt;
  }

  // AI 친구 파티원 전투 루프 (보스 공격 · 직업 서포트 · 장판 회피)
  for (let i = 0; i < C.bots.length; i++) {
    const b = C.bots[i];
    b.t += dt; b.atkCd -= dt; b.skCd -= dt;
    if (b.spawnT > 0) { b.spawnT -= dt; continue; }
    if (!B || B.dead) { b.mv = 0; continue; }
    const x0 = b.x, y0 = b.y;
    const orbitAng = (i * 2.1) + Math.sin(b.t * 0.8 + i) * 0.45;
    const reach = (b.snap.w && b.snap.w.reach) || 20;
    let gx = B.x + Math.cos(orbitAng) * (reach + B.r + 4);
    let gy = B.y + Math.sin(orbitAng) * (reach + B.r + 4);
    // 붉은 원 장판 회피
    for (const f of G.fx) {
      if (f.k === 'circle') {
        const fd = Math.hypot(b.x - f.x, b.y - f.y);
        if (fd < f.r + 14) {
          const a = Math.atan2(b.y - f.y, b.x - f.x);
          gx = f.x + Math.cos(a) * (f.r + 22); gy = f.y + Math.sin(a) * (f.r + 22);
          break;
        }
      }
    }
    const dx = gx - b.x, dy = gy - b.y, d = Math.hypot(dx, dy);
    if (d > 3) { const m = Math.min(d, 78 * dt); b.x = clamp(b.x + dx / d * m, 24, G.world.W - 24); b.y = clamp(b.y + dy / d * m, 36, G.world.H - 24); }
    b.mv = Math.hypot(b.x - x0, b.y - y0) / Math.max(dt, 1e-3);
    b.ang = Math.atan2(B.y - b.y, B.x - b.x);
    if (Math.hypot(B.x - b.x, B.y - b.y) <= reach + B.r + 16 && b.atkCd <= 0) {
      b.atkCd = 1 / ((b.snap.w && b.snap.w.rate) || 1.7);
      dealDamage(B, b.atk, { ang: b.ang, botId: b.u, coopBot: 1 });
      G.fx.push({ k: 'swing', ent: b, x: b.x, y: b.y - 10, a: b.ang, reach: reach, arc: 1.9, t: 0, dur: 0.18, style: 'swing', wpn: b.snap.w.id, side: (b.side ^= 1) });
    }
    // AI 파티원 직업 시그니처 서포트 (8~10초마다)
    if (b.skCd <= 0) {
      b.skCd = 8.5 + rand(0, 2);
      if (b.job === 'bride' && P.hp > 0 && P.hp < G.st.hp) {
        const heal = Math.max(1, Math.round(G.st.hp * 0.06));
        P.hp = Math.min(G.st.hp, P.hp + heal);
        addText(P.x, P.y - 30, '+' + heal, 'heal');
        G.fx.push({ k: 'ring', x: b.x, y: b.y - 4, r: 44, col: '#ff9fcf', t: 0, dur: 0.45 });
        bubble(b, tt('net/coop.36'), 1.4);
      } else if (b.job === 'dev') {
        jobBugStack(B, 2, false);
        dealDamage(B, b.atk * 1.8, { ang: b.ang, botId: b.u, coopBot: 1, col: 'crit' });
        bubble(b, tt('net/coop.37'), 1.3);
      } else if (b.job === 'cheer') {
        dealDamage(B, b.atk * 1.9, { ang: b.ang, botId: b.u, coopBot: 1 });
        G.fx.push({ k: 'ring', x: b.x, y: b.y - 4, r: 40, col: '#ffd84a', t: 0, dur: 0.4 });
        bubble(b, tt('net/coop.38'), 1.3);
      } else {
        dealDamage(B, b.atk * 2.1, { ang: b.ang, botId: b.u, coopBot: 1, critAdd: 0.5 });
        bubble(b, choice([tt('net/coop.39'), tt('net/coop.40')]), 1.3);
      }
    }
  }

  // 파티 HUD 갱신 (초당 4회)
  C.hudT -= dt;
  if (C.hudT <= 0) { C.hudT = 0.25; coopRenderHud(); }
}

function coopRenderHud() {
  const C = G.coop, el = $('#coopHud'); if (!C || !C.active || !el) return;
  const total = Math.max(1, C.totalDmg);
  const myUid = coopMyUid();
  const rows = [];
  const addRow = (u, nick, job, hpPct, dead, resp) => {
    const share = Math.round(((C.dmg[u] || 0) / total) * 100);
    rows.push(`<div class="chrow${u === myUid ? ' me' : ''}${dead ? ' dead' : ''}">`
      + `<span class="chnm">${job && JOBS[job] ? `<i style="background:${JOBS[job].color}"></i>` : ''}${esc(nick)}</span>`
      + `<span class="chhp"><b style="width:${clamp(Math.round(hpPct * 100), 0, 100)}%"></b></span>`
      + `<span class="chdp">${resp > 0 ? Math.ceil(resp) + 's' : share + '%'}</span>`
      + `</div>`);
  };
  addRow(myUid, C.names[myUid] || tt('net/coop.6'), jobOf(G.pd), G.P && G.st ? G.P.hp / G.st.hp : 1, C.respawnT > 0, C.respawnT);
  for (const k in C.peers) { const p = C.peers[k]; addRow(k, p.nick, p.job, p.hp / Math.max(1, p.maxHp), p.dead, 0); }
  for (const b of C.bots) addRow(b.u, b.nick, b.job, b.hp / Math.max(1, b.maxHp), b.dead, 0);
  el.innerHTML = `<div class="chhd">${tt('net/coop.41', { n: C.partyN, atk: Math.round(C.atkBonus * 100) })}</div>` + rows.join('');
}

/** 보스전 종료 시 기여도 순위 + MVP 카드 HTML 생성 및 브로드캐스트 */
export function coopFinishHtml(win, why) {
  const C = G.coop; if (!C || !C.active) return '';
  if (C.ch && C.isHost) {
    C.ch.send({ type: 'broadcast', event: win ? 'win' : 'fail', payload: { dmg: C.dmg, why: why || '' } }).catch(() => { });
  }
  const total = Math.max(1, Object.values(C.dmg).reduce((a, b) => a + b, 0));
  const rank = Object.keys(C.dmg).map(u => ({
    u, nick: C.names[u] || tt('net/coop.6'), job: C.jobs[u], dmg: Math.round(C.dmg[u] || 0),
    pct: Math.round(((C.dmg[u] || 0) / total) * 100)
  })).sort((a, b) => b.dmg - a.dmg);
  const html = `<div class="coopmvp"><b>${win ? tt('net/coop.42') : tt('net/coop.43')}</b>`
    + rank.map((r, i) => `<div class="cmr${r.u === coopMyUid() ? ' me' : ''}">`
      + `<span>${i === 0 ? '👑 MVP ' : (i + 1) + '. '}${jobTag(r.job)} ${esc(r.nick)}</span>`
      + `<b>${r.dmg.toLocaleString()} (${r.pct}%)</b></div>`).join('')
    + (win ? `<small>${tt('net/coop.44', { pct: Math.round(COOP_REW_BONUS * 100) })}</small>` : '')
    + `</div>`;
  return html;
}
