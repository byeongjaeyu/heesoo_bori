// ===================== 온라인 광장 (Supabase Realtime: Presence + Broadcast) =====================
// 비공개 채널 'plaza-1': 서버 정책(hb_plaza_ok)이 랭킹에 등록된·숨김/차단 아닌 희수만 들여보냄.
// 접속 표시(Presence) = 닉네임·꾸미기·칭호·처음 위치 / 이동(Broadcast 'mv', 움직일 때 초당 약 3번) / 채팅(Broadcast 'chat')



import { $, VH, VW, ctx, cv } from '../sys/dom.js';
import { clamp, rand, shadeHex } from '../core/util.js';
import { playBgm } from '../sys/audio.js';
import { chBgm } from '../core/chapter.js';
import { buildWorld, openPt } from '../draw/world.js';
import { TOWNS } from '../draw/town.js';
import { drawFolk } from '../draw/folk.js';
import { G } from '../core/state.js';
import { loadGame } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { newBori, newPlayer } from '../play/player.js';
import { JOBS } from '../core/job.js';
import { jobTag } from '../features/job.js';
import { FONT, W2S, achNameTag, drawHusRod, momSpr, papaSpr, roundRect, shadow, txt } from '../draw/render.js';
import { drawSpr } from '../draw/sprite.js';
import { momIdle, momOpen, momReady } from '../features/momq.js';
import { dadIdle, dadOpen, dadReady } from '../features/dadq.js';
/** 광장 NPC: 희수 엄마(레벨 30까지 순서 퀘스트, features/momq.js) · 희수 아빠(하루 3번 낚시 심부름 → 랜덤 상자, features/dadq.js). dx·dy = 시작 위치에서 */
// 광장 NPC 표 (11/30 잠깐 가렸다가 12/1 사용자 「엄마아빠 열어놓고」로 다시 켬)
const PLAZA_NPCS = () => [
  { id: 'mom', dx: 52, dy: -74, spr: momSpr, rod: false, name: tt('net/plaza.36'), ready: momReady, idle: momIdle, readySay: tt('net/plaza.35'), open: momOpen, btn: 'momTalk', label: tt('net/plaza.37') },
  { id: 'dad', dx: -58, dy: -74, spr: papaSpr, rod: true, name: tt('net/plaza.38'), ready: dadReady, idle: dadIdle, readySay: tt('net/plaza.39'), open: dadOpen, btn: 'dadTalk', label: tt('net/plaza.40') }
];
/** 맵 이어 가는 순서 (12/25 사용자 「광장 → 2스테이지 맵 → 3스테이지 맵 … 이렇게 맵 개념으로」): 희수 광장(에버랜드) ↔ 2장 마을 ↔ … ↔ 10장. 양옆 길로 걸어서 옆 맵으로, 맵마다 위쪽에 그 장의 보스 문.
 *  예전엔 희수 광장에 문 10개가 몰려 있고 에버랜드 광장(ev)이 따로 있었음 — 에버랜드 보스는 이제 희수 광장에서 바로 */
export const PLAZA_ORDER = ['main', 'sea', 'ball', 'wed', 'snore', 'bill', 'robo', 'holi', 'bath', 'stor'];
/** 맵마다: ch 장 · map 그 장 스테이지(노래·V2 배경) · boss 보스 던전 · door 보스 문 이름표. 그림은 draw/town.js TOWNS(같은 이름). 채널은 맵마다 따로(plaza-<이름>-N) */
export const PLAZA_REG = () => /** @type {Record<string, any>} */ ({
  main: { ch: 1, map: 0, boss: 'ev', name: tt('net/plaza.8'), door: tt('net/plaza.43'), col: '#7a2fc0', npcs: true },
  sea: { ch: 2, map: 5, boss: 'sea', name: tt('net/plaza.49'), door: tt('net/plaza.50'), col: '#2f6fd0' },
  ball: { ch: 3, map: 8, boss: 'ball', name: tt('net/plaza.52'), door: tt('net/plaza.53'), col: '#e8414f' },
  wed: { ch: 4, map: 14, boss: 'wed', name: tt('net/plaza.55'), door: tt('net/plaza.56'), col: '#f26aa8' },
  snore: { ch: 5, map: 18, boss: 'snore', name: tt('net/plaza.58'), door: tt('net/plaza.59'), col: '#6a5ae0' },
  bill: { ch: 6, map: 22, boss: 'bill', name: tt('net/plaza.61'), door: tt('net/plaza.62'), col: '#d89a2a' },
  robo: { ch: 7, map: 27, boss: 'robo', name: tt('net/plaza.64'), door: tt('net/plaza.65'), col: '#3aa88a' },
  holi: { ch: 8, map: 32, boss: 'holi', name: tt('net/plaza.68'), door: tt('net/plaza.69'), col: '#d84a3a' },
  bath: { ch: 9, map: 33, boss: 'bath', name: tt('net/plaza.71'), door: tt('net/plaza.72'), col: '#4aa8d8' },
  stor: { ch: 10, map: 37, boss: 'stor', name: tt('net/plaza.74'), door: tt('net/plaza.75'), col: '#5a6ae8' }
});
/** 이 맵의 문: 위쪽 보스 문 + 양옆 길 (road -1 왼쪽 앞 마을 · 1 오른쪽 다음 마을) + 아래쪽 사냥터 표지판 (hunt = 장, ui/hunt.js) */
function plazaDoors(rg, W) {
  const L = PLAZA_REG(), R = L[rg], i = PLAZA_ORDER.indexOf(rg), s = TOWNS[rg].side, out = /** @type {any[]} */ ([{ boss: R.boss, label: R.door, col: R.col, x: W.gate.x, y: W.gate.y + 36 }]);
  const a = PLAZA_ORDER[i - 1], b = PLAZA_ORDER[i + 1];
  if (a) out.push({ to: a, road: -1, label: '← ' + L[a].name, col: L[a].col, x: 22, y: s.l }); if (b) out.push({ to: b, road: 1, label: L[b].name + ' →', col: L[b].col, x: W.W - 22, y: s.r });
  const [hx, hy] = rg === 'holi' ? [-52, 30] : rg === 'snore' ? [48, 52] : [52, 30]; out.push({ hunt: R.ch, label: tt('net/plaza.77'), col: '#3aa85a', x: W.start.x + hx, y: W.start.y + hy }); // 나무에 안 가리는 길가
  return out;
}
import { dbossInfo } from '../play/dboss.js';
import { huntWin } from '../ui/hunt.js';
import { banner, fadeTo, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { confirmBox } from '../ui/menu.js';
import { showTitle } from '../ui/lobby.js';
import { PV, SB, drawRival, esc, pvErr, pvpLoadMe, pvpSnap, sbInit } from './pvp.js';
import { achTag } from '../features/achv.js';
import { heroOpen } from '../ui/herocard.js';
import { tt } from '../sys/i18n.js';
import { partyDrawLayer, partyGo, partyOverlay, partyQ, partyQClear, partyRender } from './party.js';
import { BAD_WORDS } from '../core/rules.js';
import { GCOL, guildRead } from '../core/guild.js';
import { friendHere, friendLvOf, friendMark, friendPinged } from './friend.js';
import { guildEmb } from '../draw/guildart.js';

// 12/21 메시지 줄이기(무료 플랜 실시간 한도 초당 100개 — 보낸 것 + 받는 사람 수만큼 셈): 한 광장 30명 → 10명, 위치 0.33초 → 0.6초(받는 쪽은 부드럽게 따라감), 내 모습 다시 알림 20초 → 40초
const PLAZA_CAP = 10, PLAZA_MAX_CH = 40, PLAZA_SEND = 0.6, PLAZA_TRACK = 40, PLAZA_CHAT_MAX = 60, PLAZA_CHAT_GAP = 1.2, PLAZA_BUBBLE = 6, PLAZA_LOG = 60;
const PZ = { busy: false, block: /** @type {Record<string, string>} */ ({}) };

// ---------- 욕설 필터 (글자 사이에 띄어쓰기·숫자·기호를 넣어도 걸림) — 단어는 core/rules.js BAD_WORDS (서버 닉네임 검사와 같이 씀) ----------
const PLAZA_BAD_RE = new RegExp(BAD_WORDS.map(w => [...w].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\d._\\-*~!@#^]*')).join('|'), 'gi');
/** 욕설만 ♡로 (게시판 등 긴 글에도 씀) */
export const badClean = s => String(s || '').replace(PLAZA_BAD_RE, m => '♡'.repeat(Math.min(4, [...m].length)));
const plazaClean = s => String(s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, PLAZA_CHAT_MAX).replace(PLAZA_BAD_RE, m => '♡'.repeat(Math.min(4, [...m].length)));

function plazaBlockLoad() { try { PZ.block = JSON.parse(localStorage.getItem('hb_plaza_block') || '{}') || {}; } catch (e) { PZ.block = {}; } }
function plazaBlockSave() { try { localStorage.setItem('hb_plaza_block', JSON.stringify(PZ.block)); } catch (e) { } }

/** 내 희수 모습(다른 사람에게 보이는 정보) */
function plazaMeta() {
  const { snap } = pvpSnap(), P = G.P;
  return { u: PV.uid, n: (PV.me && PV.me.nickname) || tt('net/plaza.1'), lv: G.pd.lv, aw: G.pd.aw || 0, ttl: snap.ttl || null, job: snap.job || null, vis: snap.vis || snap.eq, hair: snap.hair || null, gd: G.pd.gd ? { n: G.pd.gd.n, e: G.pd.gd.e, c: G.pd.gd.c } : null, b: !!G.pd.boriJoined, x: Math.round(P.x), y: Math.round(P.y), ...partyQ() };
}

// ---------- 들어가기 · 나가기 ----------
/** boss = 도착하면 바로 띄울 보스 던전 입장 창 (로비 「도전」·장 클리어 화면에서 올 때) */
export async function plazaOpen(rg, boss, from = '') {
  if (FORCE_EASY || PZ.busy) return; const saved = loadGame(); if (!saved) { toast(tt('net/plaza.2'), 'warn'); return; }
  PZ.busy = true; toast(tt('net/plaza.3'), 'sub');
  try {
    await sbInit(); if (!PV.me) await pvpLoadMe();
    if (!PV.me) { toast(tt('net/plaza.4'), 'warn'); return; }
    if (PV.me.hidden) { toast(tt('net/plaza.5'), 'warn'); return; }
    try { const { data } = await SB.rpc('hb_plaza_status'); if (data && data.banned) { toast(data.until ? tt('net/plaza.6', { v1: new Date(data.until).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) }) : tt('net/plaza.7'), 'warn'); return; } } catch (e) { }
    plazaBlockLoad(); const R = PLAZA_REG()[rg] ? rg : 'main'; fadeTo(() => { startPlaza(saved, R, boss ? 'boss' : from); if (boss && G.plaza) { G.plaza.openB = boss; G.plaza.openT = 2.5; } }, PLAZA_REG()[R].name);
  } catch (e) { toast(tt('net/plaza.9') + pvErr(e), 'warn'); }
  finally { setTimeout(() => { PZ.busy = false; }, 800); }
}
/** from = 어디서 왔는지: 옆 맵 이름(그쪽 길 끝에서 시작) · 'boss' 보스 문 앞 · 없으면 아래 가운데 */
function startPlaza(saved, rg = 'main', from = '') {
  const REG = PLAZA_REG(); if (!REG[rg]) rg = 'main'; const R = REG[rg];
  G.pd = loadGame() || saved; G.pvp = null; G.inf = null; G.raid = null; G.tower = null; G.dboss = null; G.walk = null; G.auto = false;
  G.zone = R.map; G.world = buildWorld(IS_V2 ? R.map : rg); const W = G.world, doors = plazaDoors(rg, W); // V2 는 자기 배경 그림을 써서 스테이지 맵 그대로
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = true; G.bossDefeated = false; G.exitOpen = false; G.spawnT = 99; G.ult = null; G.pendingEvent = null; G.boss = null;
  G.P = null; calcStats(); let sx = W.start.x + rand(-60, 60), sy = W.start.y - rand(40, 160);
  if (R.npcs && PLAZA_NPCS().some(n => Math.hypot(sx - (W.start.x + n.dx), sy - (W.start.y + n.dy)) < 56)) sy = W.start.y - rand(130, 160); // 엄마·아빠 바로 옆엔 안 나타남
  const via = doors.find(d => from && d.to === from); if (via) { sx = via.x - via.road * 44; sy = via.y + rand(-8, 8); } else if (from === 'boss') { sx = doors[0].x + rand(-14, 14); sy = doors[0].y + 52; } else { const q = openPt(W, { x: sx, y: sy }, 7); sx = q.x; sy = q.y; }
  G.P = newPlayer(sx, sy); if (via) { G.P.fx = -via.road; G.P.fy = 0; G.P.dir = via.road < 0 ? 'right' : 'left'; } else { G.P.fy = -1; G.P.dir = 'up'; }
  G.bori = G.pd.boriJoined ? newBori(sx + 14, sy + 3) : null; G.buddy = null;
  G.cam.x = clamp(G.P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(G.P.y - 60 - VH / 2, 0, Math.max(0, W.H - VH));
  G.plaza = { others: /** @type {Record<string, any>} */ ({}), log: [], sendT: 0, last: null, chatT: 0, lastTxt: '', rep: 0, me: null, ok: false, ch: null, no: 1,
    npcs: R.npcs ? PLAZA_NPCS().map(n => Object.assign(n, { x: W.start.x + n.dx, y: W.start.y + n.dy, t: Math.random() * 3, say: null, sayT: 0, near: false })) : [], mom: null, dad: null,
    rg, rgName: R.name, openB: '', openT: 0, going: false, doors: doors.map(d => Object.assign(d, { near: false })), door: null,
    folk: IS_V2 ? [] : TOWNS[rg].folk.map(f => ({ k: f[0], x: f[1], y: f[2], x0: f[1], w: f[3], says: f[4], d: Math.random() < 0.5 ? -1 : 1, t: Math.random() * 5, wait: rand(0, 3), say: null, sayT: 0, near: false })) };
  G.plaza.mom = G.plaza.npcs[0] || null; G.plaza.dad = G.plaza.npcs[1] || null;
  $('#title').hidden = true; G.state = 'play'; showHUD(true); document.body.classList.add('inPlaza'); $('#plazaUI').hidden = false; $('#plazaLog').innerHTML = ''; $('#plazaIn').value = '';
  playBgm(rg === 'main' ? 'home' : chBgm(R.map)); if (rg === 'main') banner(R.name, tt('net/plaza.10'), 'lvl'); else banner(tt('net/plaza.45', { n: R.ch }), R.name, 'lvl');
  if (rg === 'main') { if (!via) { plazaSys(tt('net/plaza.11')); plazaSys(tt('net/plaza.34')); } plazaSys(tt('net/plaza.46')); } // 엄마·아빠 · 길 안내
  else plazaSys(tt('net/plaza.47', { name: R.name }));
  plazaJoin(1);
}
/** n번 광장에 들어감. 처음 받은 접속자 수가 PLAZA_CAP 이상이면 다음 번호 광장으로 (자동 분리) */
function plazaJoin(no) {
  const Z = G.plaza; if (!Z) return; Z.no = no; Z.ok = false; Z.others = {}; Z.first = true;
  const ch = SB.channel('plaza-' + (Z.rg && Z.rg !== 'main' ? Z.rg + '-' : '') + no, { config: { private: true, presence: { key: PV.uid }, broadcast: { self: false } } });
  Z.ch = ch;
  const enter = async () => {
    if (!G.plaza || G.plaza.ch !== ch || !Z.first) return; Z.first = false;
    const n = Object.keys(ch.presenceState()).filter(k => k !== PV.uid).length;
    if (n >= PLAZA_CAP && no < PLAZA_MAX_CH) { Z.ch = null; try { SB.removeChannel(ch); } catch (e) { } plazaJoin(no + 1); return; }
    Z.ok = true; Z.err = false; try { await ch.track(plazaMeta()); } catch (e) { } plazaPeopleBtn(); if (no > 1) plazaSys(tt('net/plaza.12', { no })); if (n) plazaSys(tt('net/plaza.78'));
  };
  ch.on('presence', { event: 'sync' }, () => { if (Z.first && G.plaza && G.plaza.ch === ch) { enter(); return; } plazaSync(); })
    .on('presence', { event: 'join' }, ({ key, newPresences }) => { const m = newPresences && newPresences[0]; if (m && key !== PV.uid && G.plaza && G.plaza.ok) plazaSys(tt('net/plaza.13', { n: m.n })); })
    .on('presence', { event: 'leave' }, ({ key, leftPresences }) => { const m = leftPresences && leftPresences[0]; if (m && key !== PV.uid && G.plaza) plazaSys(tt('net/plaza.14', { n: m.n })); })
    .on('broadcast', { event: 'mv' }, ({ payload }) => plazaMove(payload))
    .on('broadcast', { event: 'chat' }, ({ payload }) => plazaRecv(payload))
    .on('broadcast', { event: 'pgo' }, ({ payload }) => { if (G.plaza && G.plaza.ch === ch) partyGo(payload); }) // 파티 보스 출발 (net/party.js)
    .on('broadcast', { event: 'fr' }, ({ payload }) => { if (payload && payload.to === PV.uid) friendPinged(); }) // 친구 신청·하트·쪽지를 보냈다는 귀띔 (net/friend.js)
    .subscribe(async (status) => {
      if (!G.plaza || G.plaza.ch !== ch) return;
      if (status === 'SUBSCRIBED') {
        if (Z.first) setTimeout(enter, 1200); // 접속자 목록(sync)이 안 오면 그냥 들어감
        else if (!Z.ok) { Z.ok = true; Z.err = false; Z.trackT = 0; plazaSys(tt('net/plaza.66')); } // 12/21: 끊겼다 다시 붙음(라이브러리가 저절로 다시 붙임) → 바로 내 모습 다시 알림
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { G.plaza.ok = false; if (!Z.err) { Z.err = true; plazaSys(tt('net/plaza.15')); } }
    });
}
export function plazaLeave(silent) {
  const Z = G.plaza; if (!Z) return; G.plaza = null; partyQClear();
  try { if (Z.ch) { Z.ch.untrack().catch(() => { }); SB.removeChannel(Z.ch); } } catch (e) { }
  document.body.classList.remove('inPlaza'); $('#plazaUI').hidden = true; $('#plazaList').hidden = true; for (const id of ['momTalk', 'dadTalk', 'momq', 'dadq', 'doorGo', 'tmap']) { const el = $('#' + id); if (el) el.hidden = true; }
  if (!silent) { friendHere(''); showTitle(); }
}

// ---------- 동기화 ----------
function plazaSync() {
  const Z = G.plaza; if (!Z || !Z.ch) return; const st = Z.ch.presenceState(), seen = {};
  for (const key in st) {
    if (key === PV.uid) continue; const m = st[key][st[key].length - 1]; if (!m) continue; seen[key] = 1;
    let o = Z.others[key];
    if (!o) { o = Z.others[key] = { u: key, x: m.x, y: m.y, tx: m.x, ty: m.y, ang: Math.PI / 2, mv: 0, t: Math.random() * 5, spawnT: 0, flash: 0, stun: 0, dead: false, cast: null, chat: null, chatT: 0 }; }
    o.nick = String(m.n || tt('net/plaza.1')).slice(0, 12); o.lv = m.lv; o.aw = m.aw; o.gd = guildRead(m.gd); o.pq = typeof m.pq === 'string' ? m.pq : null; o.pqT = +m.pqT || 0; o.snap = { vis: m.vis, eq: m.vis, hair: m.hair, ttl: m.ttl, job: JOBS[m.job] ? m.job : null };
  }
  for (const key in Z.others) if (!seen[key]) delete Z.others[key];
  plazaPeopleBtn(); if (!$('#plazaList').hidden) plazaListRender(); partyRender();
}
/** 같은 광장에 있는 희수에게 귀띔: 친구 신청·하트·쪽지가 갔으니 확인해 보라고 (내용은 안 보냄) */
export function plazaPing(u) { const Z = G.plaza; if (Z && Z.ok && Z.ch && Z.others[u]) Z.ch.send({ type: 'broadcast', event: 'fr', payload: { u: PV.uid, to: u } }).catch(() => { }); }
/** 내 모습을 다시 알림 (파티 모집 시작·취소) */
export function plazaRetrack() { const Z = G.plaza; if (Z && Z.ok && Z.ch) Z.ch.track(plazaMeta()).catch(() => { }); }
function plazaMove(p) {
  const Z = G.plaza; if (!Z || !p || !p.u) return; const o = Z.others[p.u]; if (!o) return;
  o.tx = clamp(+p.x || 0, 0, G.world.W); o.ty = clamp(+p.y || 0, 0, G.world.H); if (typeof p.a === 'number') o.ang = p.a;
}
export function plazaUpdate(dt) {
  const Z = G.plaza; if (!Z || !G.P) return;
  // 내 위치 보내기: 움직였을 때만 초당 약 3번
  Z.sendT -= dt; const P = G.P, cur = { x: Math.round(P.x), y: Math.round(P.y) };
  if (Z.ok && Z.sendT <= 0 && (!Z.last || Math.abs(cur.x - Z.last.x) + Math.abs(cur.y - Z.last.y) >= 2)) {
    Z.sendT = PLAZA_SEND; Z.last = cur; const a = Math.atan2(P.fy || 0, P.fx || 0);
    Z.ch.send({ type: 'broadcast', event: 'mv', payload: { u: PV.uid, x: cur.x, y: cur.y, a } }).catch(() => { });
  }
  if (Z.ok) friendHere(Z.rg);
  if (Z.ok && (Z.trackT = (Z.trackT || 0) - dt) <= 0) { Z.trackT = PLAZA_TRACK; Z.ch.track(plazaMeta()).catch(() => { }); } // 새로 들어온 사람이 처음 위치를 보게
  for (const k in Z.others) {
    const o = Z.others[k], dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy);
    if (d > 300) { o.x = o.tx; o.y = o.ty; o.mv = 0; }
    else if (d > 0.5) { const k2 = Math.min(1, dt * 4); o.x += dx * k2; o.y += dy * k2; o.mv = d * 4; o.ang = Math.atan2(dy, dx); }
    else o.mv = 0;
    o.t += dt; if (o.chat && (o.chatT -= dt) <= 0) o.chat = null;
  }
  // 엄마·아빠: 가까이 가면 「○○랑 이야기」 버튼 + 한마디
  for (const M of Z.npcs) {
    M.t += dt; if (M.say && (M.sayT -= dt) <= 0) M.say = null;
    const near = Math.hypot(P.x - M.x, P.y - M.y) < 40;
    if (near !== M.near) { M.near = near; const b = $('#' + M.btn); if (b) b.hidden = !near; if (near && !M.say) { M.say = M.ready(G.pd) ? M.readySay : M.idle(); M.sayT = 4; } }
  }
  // 로비에서 던전을 골라 왔으면 입장 창을 바로 (광장에 붙은 뒤 — 파티 버튼이 보이게, 늦으면 2.5초 뒤)
  if (Z.openB && (((Z.openT -= dt) <= 0) || Z.ok)) { const b = Z.openB; Z.openB = ''; dbossInfo(b); }
  // 마을 사람: 짧은 거리를 오가다가, 가까이 가면 멈춰서 한마디
  for (const F of Z.folk) {
    F.t += dt; if (F.say && (F.sayT -= dt) <= 0) F.say = null; const near = Math.hypot(P.x - F.x, P.y - F.y) < 38;
    if (near !== F.near) { F.near = near; if (near && !F.say) { F.say = F.says[Math.floor(Math.random() * F.says.length)]; F.sayT = 5; } }
    F.go = !near && F.w > 0 && (F.wait -= dt) <= 0; if (F.go) { F.x += F.d * 15 * dt; if (Math.abs(F.x - F.x0) >= F.w) { F.x = F.x0 + F.d * F.w; F.d *= -1; F.wait = rand(1.5, 5); } }
  }
  // 보스 문: 가까이 가면 버튼 · 길: 끝까지 걸어가면 저절로 옆 맵으로
  let door = null; for (const D of Z.doors || []) { D.t = (D.t || 0) + dt; if (D.road) { if (!Z.going && Math.abs(P.y - D.y) < 34 && (D.road < 0 ? P.x < 32 : P.x > G.world.W - 32)) plazaGo(D.to, Z.rg); } else if (Math.hypot(P.x - D.x, P.y - D.y) < 34) door = D; }
  if (door !== Z.door) { Z.door = door; const b = $('#doorGo'); if (b) { b.hidden = !door; if (door) b.textContent = door.label; } }
  if (Z.me && (Z.meT -= dt) <= 0) Z.me = null;
  Z.chatT -= dt;
}
/** 화면의 이 자리(clientX·Y)에 서 있는 다른 희수 — 몸통을 톡 누르면 정보 창 */
export function plazaHit(cx, cy) {
  const b = cv.getBoundingClientRect(), k = cv.width / b.width, x = (cx - b.left) * k, y = (cy - b.top) * k; let hit = null, bd = 1e9;
  for (const o of plazaList()) { const [x0, y0] = W2S(o.x, o.y - 15), u = W2S(o.x + 1, o.y)[0] - x0, dx = Math.abs(x - x0) / u, dy = Math.abs(y - y0) / u; if (dx <= 13 && dy <= 23 && dx + dy < bd) { bd = dx + dy; hit = o; } }
  return hit;
}
const plazaList = () => G.plaza ? Object.values(G.plaza.others).filter(o => !PZ.block[o.u]) : [];

// ---------- 채팅 ----------
function plazaSend() {
  const Z = G.plaza, inp = /** @type {HTMLInputElement} */ ($('#plazaIn')); if (!Z) return;
  const t = plazaClean(inp.value); if (!t) return;
  if (!Z.ok) { plazaSys(tt('net/plaza.16')); return; }
  if (Z.chatT > 0) { plazaSys(tt('net/plaza.17')); return; }
  if (t === Z.lastTxt && ++Z.rep >= 2) { plazaSys(tt('net/plaza.18')); return; }
  if (t !== Z.lastTxt) Z.rep = 0;
  Z.lastTxt = t; Z.chatT = PLAZA_CHAT_GAP; inp.value = '';
  Z.ch.send({ type: 'broadcast', event: 'chat', payload: { u: PV.uid, n: (PV.me && PV.me.nickname) || tt('net/plaza.1'), t } }).catch(() => { });
  Z.me = t; Z.meT = PLAZA_BUBBLE; plazaAddLog((PV.me && PV.me.nickname) || tt('net/plaza.19'), t, true);
}
function plazaRecv(p) {
  const Z = G.plaza; if (!Z || !p || !p.u || PZ.block[p.u]) return; const t = plazaClean(p.t); if (!t) return;
  const o = Z.others[p.u], nick = o ? o.nick : String(p.n || tt('net/plaza.1')).slice(0, 12);
  if (o) { o.chat = t; o.chatT = PLAZA_BUBBLE; }
  plazaAddLog(nick, t, false, p.u);
}
function plazaAddLog(nick, t, mine, u) {
  const Z = G.plaza; if (!Z) return; Z.log.push({ nick, t, mine, u, at: Date.now() }); if (Z.log.length > PLAZA_LOG) Z.log.shift();
  const el = $('#plazaLog'), row = document.createElement('div'); row.className = 'pzl' + (mine ? ' me' : '');
  row.innerHTML = `<b>${esc(nick)}</b> ${esc(t)}`; el.appendChild(row); while (el.children.length > 30) el.removeChild(el.firstChild); el.scrollTop = el.scrollHeight;
}
function plazaSys(t) { const el = $('#plazaLog'); if (!el) return; const row = document.createElement('div'); row.className = 'pzl sys'; row.textContent = t; el.appendChild(row); while (el.children.length > 30) el.removeChild(el.firstChild); el.scrollTop = el.scrollHeight; }

// ---------- 접속자 목록 · 차단 · 신고 ----------
function plazaPeopleBtn() { const n = G.plaza ? Object.keys(G.plaza.others).length + 1 : 0; $('#plazaPeople').textContent = tt('net/plaza.20', { n }); }
function plazaListRender() {
  const Z = G.plaza; if (!Z) return; const L = Object.values(Z.others);
  $('#plazaListBody').innerHTML = (L.length ? L.map(o => tt('net/plaza.79', { v1: esc(o.u), v2: friendMark(o.u, esc(o.nick)), v3: o.lv || 1, v4: o.aw ? '★' + o.aw : '', v5: o.snap && o.snap.ttl ? achTag(o.snap.ttl) : '', v6: o.snap ? jobTag(o.snap.job) : '' })
    + tt('net/plaza.32', { v1: esc(o.u), v2: PZ.block[o.u] ? tt('net/plaza.21') : tt('net/plaza.22') })).join('')
    : tt('net/plaza.23'))
    + tt('net/plaza.80')
    + tt('net/plaza.24');
}
async function plazaAct(a, u) {
  const Z = G.plaza; if (!Z) return; const o = Z.others[u]; const nick = o ? o.nick : tt('net/plaza.1');
  if (a === 'blk') { if (PZ.block[u]) delete PZ.block[u]; else PZ.block[u] = nick; plazaBlockSave(); toast(PZ.block[u] ? tt('net/plaza.25', { nick }) : tt('net/plaza.26', { nick }), 'sub'); plazaListRender(); return; }
  if (a === 'rep') {
    const msgs = Z.log.filter(l => l.u === u).slice(-10).map(l => l.t).join('\n');
    confirmBox(tt('net/plaza.33', { nick, v1: Z.log.filter(l => l.u === u).length ? '' : tt('net/plaza.27') }), async () => {
      try { const { data, error } = await SB.rpc('hb_plaza_report', { p_target: u, p_nick: nick, p_msgs: msgs }); if (error) throw error; toast(data ? tt('net/plaza.28') : tt('net/plaza.29'), data ? 'sub' : 'warn'); }
      catch (e) { toast(tt('net/plaza.30') + pvErr(e), 'warn'); }
    });
  }
}

// ---------- 문 ----------
function plazaDoor() {
  const Z = G.plaza, D = Z && Z.door; if (!D) return;
  if (D.boss) dbossInfo(D.boss); else if (D.hunt) huntWin(D.hunt);
}
/** 다른 맵으로 (길 끝까지 걸어갔을 때 from = 지금 맵 · 지도에서 골랐을 때 없음) */
export function plazaGo(to, from) {
  const Z = G.plaza, R = PLAZA_REG()[to]; if (!Z || !R || Z.going) return; Z.going = true; const saved = G.pd;
  fadeTo(() => { if (G.plaza !== Z) return; plazaLeave(true); startPlaza(saved, to, from); }, R.name);
}
/** 길 끝 표시: 바닥에 흐르는 화살 세 개 */
function drawRoad(D) {
  const t = D.t || 0; ctx.save(); for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1, x = D.x - D.road * (34 - k * 34); ctx.globalAlpha = 0.9 * Math.sin(k * Math.PI); for (const [c, w] of /** @type {[string, number][]} */ ([['#2b1b24', 5], ['#fff2a8', 3]])) { ctx.fillStyle = c; for (let q = -9; q <= 9; q++) ctx.fillRect(Math.round(x + D.road * (4 - Math.abs(q) * 0.7) - w / 2), D.y + q, w, 1); } } ctx.restore();
}
/** 사냥터 표지판: 나무 기둥 + 화살표 판 + 매달린 도장 카드 (위아래로 통통 튀는 화살표) */
function drawSign(D) {
  const x = Math.round(D.x), y = Math.round(D.y), b = Math.round(Math.abs(Math.sin((D.t || 0) * 3)) * 2), r = (a, c, w, h, k) => { ctx.fillStyle = k; ctx.fillRect(x + a, y + c, w, h); }; shadow(x, y, 11);
  r(-3, -34, 6, 35, '#2b1b24'); r(-2, -33, 4, 33, '#a8703a'); r(-2, -33, 1, 33, '#c98e52'); r(-6, -2, 12, 3, '#2b1b24'); r(-5, -2, 10, 2, '#6a9a4a');
  for (const [y0, k, l, f] of /** @type {[number, string, string, number][]} */ ([[-32, '#e8b46a', '#f8d8a0', 1], [-19, '#7fc46a', '#b8e8a0', -1]])) { for (let i = -1; i < 10; i++) { const w = 13 + (i < 0 || i > 8 ? 0 : Math.round(4 - Math.abs(4 - i))); r(f > 0 ? -12 : 12 - 1 - w - 11, y0 + i, w + 12, 1, '#2b1b24'); } for (let i = 0; i < 9; i++) { const w = 12 + Math.round(4 - Math.abs(4 - i)); r(f > 0 ? -11 : 11 - 1 - w - 9, y0 + i, w + 10, 1, i < 2 ? l : k); } }
  r(-6, -29, 7, 1, '#7a4a20'); r(-6, -26, 10, 1, '#7a4a20'); r(-5, -16, 9, 1, '#2f6a30'); r(-3, -13, 7, 1, '#2f6a30');
  r(-2, -46 - b, 5, 4, '#2b1b24'); r(-4, -42 - b, 9, 1, '#2b1b24'); r(-1, -45 - b, 3, 4, '#ffd84a'); r(-3, -42 - b, 7, 1, '#ffd84a'); r(-2, -41 - b, 5, 1, '#ffd84a'); r(-1, -40 - b, 3, 1, '#ffd84a'); r(0, -39 - b, 1, 1, '#ffd84a');
}
function drawDoor(D) {
  const ctx2 = ctx, t = D.t || 0, x = D.x, y = D.y; shadow(x, y, 16);
  ctx2.save(); ctx2.globalAlpha = 0.9; ctx2.fillStyle = '#2b1b24'; ctx2.beginPath(); ctx2.ellipse(x, y - 22, 17, 24, 0, 0, Math.PI * 2); ctx2.fill();
  ctx2.fillStyle = D.col; ctx2.beginPath(); ctx2.ellipse(x, y - 22, 14, 21, 0, 0, Math.PI * 2); ctx2.fill();
  for (let i = 0; i < 3; i++) { const k = ((t * 0.6 + i / 3) % 1); ctx2.globalAlpha = 0.7 * (1 - k); ctx2.strokeStyle = '#ffffff'; ctx2.lineWidth = 1.5; ctx2.beginPath(); ctx2.ellipse(x, y - 22, 14 * k, 21 * k, 0, 0, Math.PI * 2); ctx2.stroke(); }
  ctx2.restore();
}

// ---------- 그리기 (render.js 에서 호출) ----------
export function plazaDrawLayer(L) {
  if (!G.plaza) { partyDrawLayer(L); return; } // 파티 보스 중엔 함께 싸우는 희수
  for (const o of plazaList()) L.push({ y: o.y, f: () => drawRival(o) });
  for (const D of (G.plaza && G.plaza.doors) || []) L.push(D.road ? { y: 0, f: () => drawRoad(D) } : { y: D.y - 1, f: () => D.hunt ? drawSign(D) : drawDoor(D) });
  for (const F of (G.plaza && G.plaza.folk) || []) L.push({ y: F.y, f: () => drawFolk(F.k, F.x, F.y, { v: F.go ? 's' : 'f', flip: F.go && F.d < 0, walk: F.go ? F.t : null, bob: F.t }) });
  for (const M of (G.plaza && G.plaza.npcs) || []) L.push({ y: M.y, f: () => { shadow(M.x, M.y, 10); const b = Math.round(Math.abs(Math.sin(M.t * 2)) * 1); if (M.rod) drawHusRod(M.x, M.y - b, M.t); drawSpr(M.spr(), M.x, M.y - b); } });
}
function plazaWrap(s, n) { const a = [...s], out = []; for (let i = 0; i < a.length && out.length < 3; i += n) out.push(a.slice(i, i + n).join('')); if (a.length > n * 3) out[2] = out[2].slice(0, n - 1) + '…'; return out; }
function plazaBubble(t, x, y, size) {
  const lines = plazaWrap(t, 12); ctx.font = `bold ${Math.round(size)}px ${FONT}`;
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.1, lh = size * 1.25, h = lines.length * lh + size * 0.55, bx = x - w / 2, by = y - h;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2b1b24'; ctx.lineWidth = Math.max(2, size * 0.16); roundRect(bx, by, w, h, size * 0.45); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2b1b24'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; lines.forEach((l, i) => ctx.fillText(l, x, by + size * 0.3 + lh * (i + 0.5)));
}
/** 발밑 길드 이름 (문장 + 이름) */
function guildName(g, wx, wy, U) {
  if (!g) return; const [x, y] = W2S(wx, wy + 5), sz = U * 3.5, h = sz * 1.45, w = h * 20 / 22; ctx.font = `bold ${Math.round(sz)}px ${FONT}`; const tw = ctx.measureText(g.n).width, x0 = x - (tw + w + U * 0.6) / 2;
  ctx.imageSmoothingEnabled = false; ctx.drawImage(guildEmb(g.e, g.c), Math.round(x0), Math.round(y - h / 2), Math.round(w), Math.round(h)); txt(g.n, x0 + w + U * 0.6 + tw / 2, y, sz, '#ffffff', shadeHex(GCOL[g.c], -0.45));
}
export function plazaOverlay(U) {
  const Z = G.plaza; if (!Z) { partyOverlay(U); return; }
  for (const o of plazaList()) {
    const [x, y] = W2S(o.x, o.y - 30); txt(o.nick, x, y, U * 4.2, friendLvOf(o.u) >= 0 ? '#ffb0d6' : '#ffffff', '#2b1b24'); achNameTag(o.snap, x, y - U * 0.8, U); guildName(o.gd, o.x, o.y, U);
    if (o.chat) plazaBubble(o.chat, x, y - U * (o.snap && o.snap.ttl ? 9 : 5.5), U * 4.6);
  }
  if (G.P) guildName(guildRead(G.pd.gd), G.P.x, G.P.y, U);
  if (Z.me && G.P) { const [x, y] = W2S(G.P.x, G.P.y - 30); plazaBubble(Z.me, x, y - U * 3, U * 4.6); }
  for (const D of Z.doors || []) { const [x, y0] = D.road ? W2S(D.x - D.road * 40, D.y - 31) : W2S(D.x, D.y - (D.hunt ? 50 : 52)), y = !D.road && W2S(D.x, D.y - 14)[1] > U * 62 ? Math.max(y0, U * 62) : y0; txt(D.label, x, y, U * 5, D.road ? '#ffe08a' : '#ffffff', '#2b1b24'); }
  for (const F of Z.folk) if (F.say) { const [x, y] = W2S(F.x, F.y - 26); plazaBubble(F.say, x, y - U * 2, U * 4.4); }
  for (const M of Z.npcs || []) { // 엄마·아빠 이름표 · 머리 위 「!」(받을 보상 있음)
    const [x, y] = W2S(M.x, M.y - 30), rd = M.ready(G.pd); txt(M.name, x, y, U * 4.2, '#ffe08a', '#2b1b24');
    if (rd) txt('!', x, y - U * (6 + Math.abs(Math.sin(M.t * 4)) * 1.5), U * 7, '#ffd84a', '#2b1b24');
    if (M.say) plazaBubble(M.say, x, y - U * (rd ? 13 : 5.5), U * 4.6);
  }
}

export function plazaBoot() {
  if (FORCE_EASY) return;
  for (const n of PLAZA_NPCS()) {
    const mt = document.createElement('button'); mt.id = n.btn; mt.className = 'btn pk npctalk'; mt.hidden = true; mt.textContent = n.label; mt.setAttribute('data-key', 'F');
    mt.onclick = () => n.open(); $('#plazaUI').insertBefore(mt, $('#plazaLog'));
  }
  { const dg = document.createElement('button'); dg.id = 'doorGo'; dg.className = 'btn pk npctalk doorgo'; dg.hidden = true; dg.setAttribute('data-key', 'F'); dg.onclick = () => plazaDoor(); $('#plazaUI').insertBefore(dg, $('#plazaLog')); }
  // 다른 희수를 톡(짧게, 안 끌고) 누르면 그 희수 정보. 조이스틱은 끌어야 움직이므로 안 겹침
  { const T = $('#touch'); let d = /** @type {{ x: number, y: number, t: number, id: number } | null} */ (null); T.addEventListener('pointerdown', e => { d = G.plaza && G.state === 'play' ? { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId } : null; });
    T.addEventListener('pointerup', e => { const q = d; d = null; if (!q || !G.plaza || e.pointerId !== q.id || Date.now() - q.t > 400 || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 10) return; const o = plazaHit(e.clientX, e.clientY); if (o) heroOpen(o.u); }); }
  $('#plazaSend').onclick = () => { plazaSend(); };
  $('#plazaIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); plazaSend(); } });
  $('#plazaExit').onclick = () => { fadeTo(() => plazaLeave(false), tt('net/plaza.31')); };
  $('#plazaPeople').onclick = () => { plazaListRender(); $('#plazaList').hidden = false; };
  $('#plazaListX').onclick = () => { $('#plazaList').hidden = true; };
  $('#plazaList').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-pz]'); if (b) plazaAct(b.getAttribute('data-pz'), b.getAttribute('data-u')); });
  window.addEventListener('pagehide', () => { if (G.plaza) plazaLeave(true); });
  // PC: Enter 로 채팅 입력, Esc 로 빠져나오기
  window.addEventListener('keydown', e => {
    if (!G.plaza || G.state !== 'play') return; const inp = /** @type {HTMLInputElement} */ ($('#plazaIn'));
    if (e.key === 'Enter' && document.activeElement !== inp) { e.preventDefault(); inp.focus(); }
    else if ((e.key === 'f' || e.key === 'F') && document.activeElement !== inp && G.plaza.npcs.some(n => n.near)) { e.preventDefault(); G.plaza.npcs.find(n => n.near).open(); }
    else if ((e.key === 'f' || e.key === 'F') && document.activeElement !== inp && G.plaza.door) { e.preventDefault(); plazaDoor(); }
    else if (e.key === 'Escape' && document.activeElement === inp) { inp.blur(); }
  });
}
