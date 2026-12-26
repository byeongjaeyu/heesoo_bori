// ===================== 실시간 파티 보스 (보스 던전, 12/21) =====================
// 사용자 「온라인으로 사람들하고 같이 라이브 보스」: 지역 광장 보스 문 → 입장 창 「파티로 도전」 → 같은 지역 광장에서 기다리는 희수 2~4명이 모이면
// 방장(먼저 기다린 사람)이 출발 → 모두 같은 Realtime 채널(plaza-pt-<방>)로 같이 싸움.
// - 모집: 지역 광장 채널 Presence 에 pq(던전 id)·pqT(기다리기 시작한 시각)를 실음. 출발은 광장 채널 Broadcast 'pgo'.
// - 전투: 보스·패턴은 각자 화면에서 돌고(지연 걱정 없음), 체력만 같이 깎음 — 내 피해를 0.25초마다 'd' 로 보내고, 받은 피해를 내 보스에서 뺌.
//   방장은 보스 위치·체력을 0.2초마다 'b' 로 보냄 → 나머지는 보스를 그 위치로 끌어당기고 체력은 더 낮은 쪽으로 맞춤. 방장이 나가면 다음 사람이 방장.
//   다른 희수 위치·HP 는 'p'. 보스가 쓰러지면 'w'. 보상은 각자(혼자 깰 때와 같음), 도전 횟수도 각자 1번.
// - 보스 능력치는 원래 4인 기준이라 그대로(혼자도 같음) — 사람이 많을수록 쉬워짐.

import { $, ctx } from '../sys/dom.js';
import { clamp } from '../core/util.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { MONS } from '../core/data.js';
import { DUNGEONS } from '../core/chapter.js';
import { JOBS } from '../core/job.js';
import { hardOpen } from '../core/hard.js';
import { killEnemy } from '../play/enemies.js';
import { dbossLeft, dbossOpen, dbossUse, startDboss } from '../play/dboss.js';
import { fadeTo, toast } from '../ui/dialog.js';
import { W2S, achNameTag, txt } from '../draw/render.js';
import { PV, SB, drawRival, esc, pvpSnap } from './pvp.js';
import { raidBossURL } from './raid.js';
import { plazaLeave, plazaRetrack } from './plaza.js';
import { tt } from '../sys/i18n.js';

export const PARTY_MAX = 4;
/** 보낼 간격(초): 내 위치 · 피해 · 방장 보스 상태 · 방장 대신할 때까지 */
// 12/21 메시지 줄이기(무료 플랜 실시간 한도 초당 100개 — 보낸 것 + 받는 사람 수만큼 셈): 위치·HP·내 피해·(방장이면)보스 상태를 'p' 하나로 0.3초마다.
// 4명 기준 예전 초당 약 190개 → 약 53개. 예전 판이 보내는 'd'·'b' 도 계속 받음.
const PARTY_T = { p: 0.3, beat: 1, host: 6 };
const PTY = { q: /** @type {{id: string, t: number, hard: boolean} | null} */ (null) };
/** 모집 이름: 하드는 뒤에 '+h' — 예전 판은 모르는 이름이라 서로 안 섞임 (12/26) */
const qKey = q => q.id + (q.hard ? '+h' : '');

const myNick = () => (PV.me && PV.me.nickname) || tt('net/party.1');
/** 광장 Presence 에 실을 모집 정보 */
export const partyQ = () => PTY.q ? { pq: qKey(PTY.q), pqT: PTY.q.t } : { pq: null, pqT: 0 };
export const partyQueued = () => !!PTY.q;
/** 광장을 나갈 때 (다시 알릴 채널이 없으니 지우기만) */
export function partyQClear() { PTY.q = null; }

// ---------- 모집 (지역 광장) ----------
/** 같은 던전을 기다리는 희수 (기다린 순서) — 앞 4명이 한 파티, 맨 앞이 방장 */
export function partyWaiters(id) {
  const Z = G.plaza; if (!Z || !PTY.q || PTY.q.id !== id) return [];
  const L = [{ u: PV.uid, nick: myNick(), lv: G.pd.lv, aw: G.pd.aw || 0, t: PTY.q.t, me: true }];
  for (const o of Object.values(Z.others)) if (o.pq === qKey(/** @type {any} */ (PTY.q))) L.push({ u: o.u, nick: o.nick, lv: o.lv || 1, aw: o.aw || 0, t: +o.pqT || 0, me: false });
  return L.sort((a, b) => a.t - b.t || (a.u < b.u ? -1 : 1));
}
export function partyJoinQ(id, hard = false) {
  const Z = G.plaza, pd = G.pd; if (!DUNGEONS[id] || !pd) return;
  if (!Z || !Z.ok) { toast(tt('net/party.2'), 'warn'); return; }
  if (!dbossOpen(pd, id) || !dbossLeft(pd, id)) return;
  PTY.q = { id, t: Date.now(), hard: !!hard && hardOpen(pd, DUNGEONS[id].boss) }; plazaRetrack(); partyRender();
}
export function partyCancelQ() { if (!PTY.q) return; PTY.q = null; plazaRetrack(); }
/** 입장 창(#dboss)을 모집 화면으로 (광장 접속자가 바뀔 때마다 다시 그림) */
export function partyRender() {
  if (!PTY.q || $('#dboss').hidden) return;
  const id = PTY.q.id, def = DUNGEONS[id], m = MONS[def.boss], L = partyWaiters(id), grp = L.slice(0, PARTY_MAX), lead = !!(grp[0] && grp[0].me), n = grp.length;
  const rows = grp.map((o, i) => `<li class="${o.me ? 'me' : ''}"><b>${esc(o.nick)}</b><small>Lv.${o.lv}${o.aw ? '★' + o.aw : ''}</small>${i === 0 ? `<i>${tt('net/party.3')}</i>` : ''}</li>`).join('')
    + Array.from({ length: PARTY_MAX - n }, () => `<li class="empty">${tt('net/party.4')}</li>`).join('');
  $('#dbossBody').innerHTML = `<div class="dbtop"><img src="${raidBossURL(def.boss)}" alt=""><div><b>${PTY.q.hard ? tt('net/party.12') : ''}${esc(m.name)}</b><p>${esc(def.desc)}</p></div></div>`
    + `<div class="dbsec ptq"><b>${tt('net/party.5')}</b><ul class="ptlist">${rows}</ul>`
    + (L.length > PARTY_MAX ? `<p>${tt('net/party.6', { n: L.length - PARTY_MAX })}</p>` : '')
    + `<p>${tt('net/party.7')}</p></div>`
    + (lead ? `<button class="btn pk dbgo" data-db="pstart"${n >= 2 ? '' : ' disabled'}>${n >= 2 ? tt('net/party.8', { n }) : tt('net/party.9')}</button>` : `<p class="dbrec">${tt('net/party.10')}</p>`)
    + `<button class="btn dbgo" data-db="pcancel">${tt('net/party.11')}</button>`;
}
/** 방장이 출발 → 광장 채널로 'pgo' (방 이름·파티원·방장) */
export function partyStartGo() {
  const Z = G.plaza; if (!PTY.q || !Z || !Z.ok) return;
  const id = PTY.q.id, hard = PTY.q.hard, grp = partyWaiters(id).slice(0, PARTY_MAX); if (grp.length < 2 || !grp[0].me) return;
  const msg = { id: qKey(PTY.q), hard: hard ? 1 : 0, room: id + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), m: grp.map(o => o.u), n: grp.map(o => o.nick), host: PV.uid };
  Z.ch.send({ type: 'broadcast', event: 'pgo', payload: msg }).catch(() => { });
  partyGo(msg);
}
/** 'pgo' 받음 (방장은 직접 부름): 이 던전을 기다리는 중이고 파티원 목록에 내가 있으면 출발 */
export function partyGo(p) {
  if (!p || !PTY.q || qKey(PTY.q) !== p.id || !Array.isArray(p.m) || !p.m.includes(PV.uid)) return;
  const pd = G.pd, id = PTY.q.id, hard = PTY.q.hard, def = DUNGEONS[id];
  if (!dbossOpen(pd, id) || !dbossLeft(pd, id)) { partyCancelQ(); return; }
  PTY.q = null; dbossUse(pd, id); saveGame();
  const m = p.m.slice(0, PARTY_MAX).map(String), names = Array.isArray(p.n) ? p.n.slice(0, PARTY_MAX).map(s => String(s || '').slice(0, 12)) : [];
  const room = String(p.room || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || id, host = m.includes(String(p.host)) ? String(p.host) : m[0];
  $('#dboss').hidden = true; plazaLeave(true);
  fadeTo(() => { startDboss(id, hard); partyBegin(room, m, host, names); }, (hard ? tt('net/party.12') : '') + def.name);
}

// ---------- 전투 ----------
function partyMeta() {
  const { snap } = pvpSnap();
  return { u: PV.uid, n: myNick(), lv: G.pd.lv, aw: G.pd.aw || 0, ttl: snap.ttl || null, job: snap.job || null, vis: snap.vis || snap.eq, hair: snap.hair || null };
}
function partyBegin(room, m, host, names) {
  const V = G.dboss; if (!V || !G.world) return;
  const ch = SB.channel('plaza-pt-' + room, { config: { private: true, presence: { key: PV.uid }, broadcast: { self: false } } });
  const T = V.party = { room, m, host, ch, ok: false, gone: false, others: /** @type {Record<string, any>} */ ({}), names: /** @type {Record<string, string>} */ ({}), dmg: 0, pT: 0, bAge: 0, last: null, tb: null };
  m.forEach((u, i) => { T.names[u] = names[i] || tt('net/party.1'); });
  ch.on('presence', { event: 'sync' }, () => partySync(T))
    .on('presence', { event: 'leave' }, ({ key }) => partyLeft(T, key))
    .on('broadcast', { event: 'p' }, ({ payload }) => partyMove(T, payload))
    .on('broadcast', { event: 'd' }, ({ payload }) => partyDmg(T, payload))
    .on('broadcast', { event: 'b' }, ({ payload }) => partyBoss(T, payload))
    .on('broadcast', { event: 'w' }, ({ payload }) => partyWin(T, payload))
    .subscribe(async (st) => {
      if (!G.dboss || G.dboss.party !== T || T.gone) return;
      if (st === 'SUBSCRIBED') { T.ok = true; try { await ch.track(partyMeta()); } catch (e) { } }
    });
}
const isMember = (T, u) => !!u && u !== PV.uid && T.m.includes(u);
function partyOther(T, u) {
  let o = T.others[u]; if (o) return o; const W = G.world;
  o = T.others[u] = { u, x: W.start.x, y: W.start.y, tx: W.start.x, ty: W.start.y, ang: -Math.PI / 2, mv: 0, t: Math.random() * 5, spawnT: 0, flash: 0, stun: 0, dead: false, cast: null, hp: 1, seen: G.time, nick: T.names[u] || tt('net/party.1'), lv: 1, snap: {} };
  return o;
}
function partySync(T) {
  const st = T.ch.presenceState();
  for (const key in st) {
    if (!isMember(T, key)) continue; const mm = st[key][st[key].length - 1]; if (!mm) continue;
    const o = partyOther(T, key); o.nick = String(mm.n || o.nick).slice(0, 12); o.lv = mm.lv || 1; o.aw = mm.aw || 0;
    o.snap = { vis: mm.vis, eq: mm.vis, hair: mm.hair, ttl: mm.ttl, job: JOBS[mm.job] ? mm.job : null };
  }
}
/** 누가 나감: 그 희수는 안 그림, 방장이면 남은 사람 중 파티 순서 맨 앞이 방장 */
function partyLeft(T, key) {
  if (!isMember(T, key)) return; const o = T.others[key]; if (o) o.gone = true;
  if (T.host === key) partyNewHost(T);
}
function partyNewHost(T) {
  const was = T.host; T.host = T.m.find(u => u === PV.uid || (T.others[u] && !T.others[u].gone && !T.others[u].dead)) || PV.uid; T.bAge = 0;
  if (T.host === PV.uid && was !== PV.uid) T.pT = 0; // 방장이 되면 바로 보스 상태를 보냄
}
function partyMove(T, p) {
  if (!p || !isMember(T, p.u)) return; const o = partyOther(T, p.u), W = G.world;
  o.tx = clamp(+p.x || 0, 0, W.W); o.ty = clamp(+p.y || 0, 0, W.H); if (typeof p.a === 'number') o.ang = p.a;
  o.hp = clamp(+p.h || 0, 0, 1); o.seen = G.time; o.gone = false;
  if (p.v) partyDmg(T, { u: p.u, v: p.v }); // 그 사이 넣은 피해
  if (p.bhp != null) partyBoss(T, { u: p.u, x: p.bx, y: p.by, hp: p.bhp }); // 방장이 보낸 보스 상태 (방장 아니면 partyBoss 가 무시)
  if (p.k && !o.dead) { o.dead = true; if (T.host === p.u) partyNewHost(T); }
}
/** 다른 희수가 넣은 피해를 내 보스에서 뺌 */
function partyDmg(T, p) {
  const B = G.boss; if (!p || !isMember(T, p.u) || !B || B.dead || !G.dboss || G.dboss.over) return;
  const v = clamp(Math.round(+p.v || 0), 0, B.maxHp); if (!v) return;
  B.hp -= v; B.flash = Math.max(B.flash || 0, 0.06);
  const o = T.others[p.u]; if (o) o.dmgSum = (o.dmgSum || 0) + v;
  if (B.hp <= 0) killEnemy(B);
}
/** 방장이 보낸 보스 위치·체력 */
function partyBoss(T, p) {
  if (!p || p.u !== T.host || p.u === PV.uid) return; T.bAge = 0; T.tb = { x: +p.x || 0, y: +p.y || 0 };
  const B = G.boss; if (!B || B.dead || !G.dboss || G.dboss.over) return;
  const hp = +p.hp; if (isFinite(hp) && hp < B.hp) { B.hp = hp; if (B.hp <= 0) killEnemy(B); }
}
function partyWin(T, p) {
  const B = G.boss; if (!p || !isMember(T, p.u) || !B || B.dead || !G.dboss || G.dboss.over) return;
  B.hp = 0; killEnemy(B);
}
/** 내 피해 모으기 (player.js dealDamage) */
export function partyHit(e, dmg) { const V = G.dboss; if (V && V.party && !V.party.gone && e === G.boss) V.party.dmg += dmg; }
const partySend = (T, event, payload) => { if (T.ok && !T.gone) T.ch.send({ type: 'broadcast', event, payload: Object.assign({ u: PV.uid }, payload) }).catch(() => { }); };
/** 매 프레임 (dboss.js dbossUpdate) */
export function partyUpdate(dt) {
  const V = G.dboss, T = V && V.party, P = G.P; if (!T || T.gone || !P) return;
  // 'p' 하나에 내 위치·HP + 그 사이 피해(v) + 방장이면 보스 상태(bx·by·bhp): 움직였거나 줄 피해가 있거나 방장이면 0.3초마다, 아니면 1초마다
  const B = G.boss, host = T.host === PV.uid, bossOn = host && B && !B.dead;
  T.pT -= dt; const cur = { x: Math.round(P.x), y: Math.round(P.y) }, moved = !T.last || Math.abs(cur.x - T.last.x) + Math.abs(cur.y - T.last.y) >= 2;
  if (T.pT <= 0 && (moved || T.dmg > 0 || bossOn || T.pT <= PARTY_T.p - PARTY_T.beat)) {
    T.pT = PARTY_T.p; T.last = cur;
    const m = /** @type {Record<string, number>} */ ({ x: cur.x, y: cur.y, a: Math.atan2(P.fy || 0, P.fx || 0), h: Math.round(clamp(P.hp / P.maxHp, 0, 1) * 100) / 100 });
    if (T.dmg > 0) { m.v = Math.round(T.dmg); T.dmg = 0; }
    if (bossOn) { m.bx = Math.round(B.x); m.by = Math.round(B.y); m.bhp = Math.round(B.hp); }
    partySend(T, 'p', m);
  }
  if (!host) {
    T.bAge += dt;
    if (T.tb && B && !B.dead) { const k = Math.min(1, dt * 8); B.x += (T.tb.x - B.x) * k; B.y += (T.tb.y - B.y) * k; }
    if (T.bAge > PARTY_T.host) { const o = T.others[T.host]; if (o) o.gone = true; partyNewHost(T); } // 방장 소식이 6초 없으면 다음 사람이
  }
  for (const k in T.others) {
    const o = T.others[k], dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy);
    if (d > 300) { o.x = o.tx; o.y = o.ty; o.mv = 0; } else if (d > 0.5) { const kk = Math.min(1, dt * 5); o.x += dx * kk; o.y += dy * kk; o.mv = d * 5; o.ang = Math.atan2(dy, dx); } else o.mv = 0;
    o.t += dt;
  }
}
/** 전투 끝 (dboss.js dbossEnd): 이겼으면 'w', 졌으면 쓰러짐을 알리고 채널에서 나감 */
export function partyEnd(win) {
  const V = G.dboss, T = V && V.party; if (!T || T.gone) return;
  if (T.dmg > 0) partySend(T, 'd', { v: Math.round(T.dmg) }); T.dmg = 0;
  if (win) partySend(T, 'w', {}); else if (G.P) partySend(T, 'p', { x: Math.round(G.P.x), y: Math.round(G.P.y), h: 0, k: 1 });
  T.gone = true; const ch = T.ch; setTimeout(() => { try { ch.untrack().catch(() => { }); SB.removeChannel(ch); } catch (e) { } }, 300);
}
/** 결과 창에 쓸 함께한 희수 이름 */
export const partyMates = () => { const T = G.dboss && G.dboss.party; return T ? T.m.filter(u => u !== PV.uid).map(u => (T.others[u] && T.others[u].nick) || T.names[u]) : []; };
export const partyCount = () => { const T = G.dboss && G.dboss.party; return T ? 1 + Object.values(T.others).filter(o => !o.gone && !o.dead).length : 0; };

// ---------- 그리기 (plaza.js plazaDrawLayer·plazaOverlay 를 거쳐 render.js 에서) ----------
const partyShow = () => { const T = G.dboss && G.dboss.party; return T ? Object.values(T.others).filter(o => !o.gone && !o.dead) : []; };
export function partyDrawLayer(L) { for (const o of partyShow()) L.push({ y: o.y, f: () => drawRival(o) }); }
export function partyOverlay(U) {
  for (const o of partyShow()) {
    const [x, y] = W2S(o.x, o.y - 30); txt(o.nick, x, y, U * 4.2, '#9fe8ff', '#2b1b24'); achNameTag(o.snap, x, y - U * 0.8, U);
    const w = U * 12, h = Math.max(2, U * 1.1), bx = x - w / 2, by = y + U * 1.2;
    ctx.fillStyle = '#2b1b24'; ctx.fillRect(bx - 1, by - 1, w + 2, h + 2); ctx.fillStyle = '#5a4a54'; ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = o.hp > 0.3 ? '#4cd964' : '#ff4d6d'; ctx.fillRect(bx, by, w * clamp(o.hp, 0, 1), h);
  }
}
