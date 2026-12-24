// ===================== 온라인 광장 (Supabase Realtime: Presence + Broadcast) =====================
// 비공개 채널 'plaza-1': 서버 정책(hb_plaza_ok)이 랭킹에 등록된·숨김/차단 아닌 희수만 들여보냄.
// 접속 표시(Presence) = 닉네임·꾸미기·칭호·처음 위치 / 이동(Broadcast 'mv', 움직일 때 초당 약 3번) / 채팅(Broadcast 'chat')



import { $, VH, VW, ctx } from '../sys/dom.js';
import { clamp, rand } from '../core/util.js';
import { playBgm } from '../sys/audio.js';
import { chBgm } from '../core/chapter.js';
import { buildWorld } from '../draw/world.js';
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
/** 광장 지역 (12/7 보스 던전): 희수 광장(main) → 문 → 지역 광장(던전 id). 지역마다 따로 Realtime 채널(plaza-<지역>-N), 지역 광장 위쪽에 보스 문.
 *  문 at: 'gate' = 맵 위쪽 가운데(스테이지 출구 자리) · 'back' = 시작 위치 아래. to = 갈 지역 / boss = 보스 던전 입장 창 */
export const PLAZA_REG = () => ({
  main: { map: 0, name: tt('net/plaza.8'), npcs: true, doors: [{ to: 'ev', at: 'gate', dx: -80, label: tt('net/plaza.41'), col: '#b45cff' }, { to: 'sea', at: 'gate', dx: 0, label: tt('net/plaza.48'), col: '#3a78c0' }, { to: 'ball', at: 'gate', dx: 80, label: tt('net/plaza.51'), col: '#e8414f' }, { to: 'wed', at: 'gate', dx: -80, dy: 66, label: tt('net/plaza.54'), col: '#f28cc0' }, { to: 'snore', at: 'gate', dx: 0, dy: 66, label: tt('net/plaza.57'), col: '#7a5cd0' }, { to: 'bill', at: 'gate', dx: 80, dy: 66, label: tt('net/plaza.60'), col: '#d9a520' }, { to: 'robo', at: 'gate', dx: -80, dy: 132, label: tt('net/plaza.63'), col: '#5aa8c8' }, { to: 'holi', at: 'gate', dx: 0, dy: 132, label: tt('net/plaza.67'), col: '#d0503a' }, { to: 'bath', at: 'gate', dx: 80, dy: 132, label: tt('net/plaza.70'), col: '#7cc8b8' }, { to: 'stor', at: 'gate', dx: 0, dy: 198, label: tt('net/plaza.73'), col: '#8ab8ff' }] }, // 12/23 9번째 문 · 12/15 문 6개 → 3개씩 두 줄(dy), 12/22 셋째 줄 2개
  ev: { map: 3, name: tt('net/plaza.42'), doors: [{ boss: 'ev', at: 'gate', label: tt('net/plaza.43'), col: '#7a2fc0' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  // 12/10 보스 던전 2 (전설의 대왕 돌돔): 2장 낮낚시 맵
  sea: { map: 5, name: tt('net/plaza.49'), doors: [{ boss: 'sea', at: 'gate', label: tt('net/plaza.50'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  // 12/11 보스 던전 3 (9회말의 불펜 대마왕): 3장 매표소 맵
  ball: { map: 8, name: tt('net/plaza.52'), doors: [{ boss: 'ball', at: 'gate', label: tt('net/plaza.53'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  // 12/12 보스 던전 4 (7단 웨딩 케이크 대마왕): 4장 웨딩 스튜디오 맵
  wed: { map: 14, name: tt('net/plaza.55'), doors: [{ boss: 'wed', at: 'gate', label: tt('net/plaza.56'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  // 12/14 보스 던전 5 (오빠 코골이 대마왕): 5장 공터 맵
  snore: { map: 18, name: tt('net/plaza.58'), doors: [{ boss: 'snore', at: 'gate', label: tt('net/plaza.59'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  bill: { map: 22, name: tt('net/plaza.61'), doors: [{ boss: 'bill', at: 'gate', label: tt('net/plaza.62'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  // 12/18 보스 던전 7 (낚싯줄 먹은 로봇청소기 대마왕): 7장 부엌 맵
  robo: { map: 27, name: tt('net/plaza.64'), doors: [{ boss: 'robo', at: 'gate', label: tt('net/plaza.65'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  // 12/22 보스 던전 8 (명절 잔소리 대마왕): 8장 마당 윷놀이판 맵
  holi: { map: 32, name: tt('net/plaza.68'), doors: [{ boss: 'holi', at: 'gate', label: tt('net/plaza.69'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  // 12/23 보스 던전 9 (목욕 대마왕): 9장 눈 온 아파트 맵
  bath: { map: 33, name: tt('net/plaza.71'), doors: [{ boss: 'bath', at: 'gate', label: tt('net/plaza.72'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] },
  // 12/24 보스 던전 10 (저장 공간 부족 대마왕): 10장 정문 광장 맵
  stor: { map: 37, name: tt('net/plaza.74'), doors: [{ boss: 'stor', at: 'gate', label: tt('net/plaza.75'), col: '#1e1a24' }, { to: 'main', at: 'back', label: tt('net/plaza.44'), col: '#6fb8ff' }] }
});
import { dbossInfo } from '../play/dboss.js';
import { banner, fadeTo, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { confirmBox } from '../ui/menu.js';
import { showTitle } from '../ui/lobby.js';
import { PV, SB, drawRival, esc, pvErr, pvpLoadMe, pvpSnap, sbInit } from './pvp.js';
import { achTag } from '../features/achv.js';
import { tt } from '../sys/i18n.js';
import { partyDrawLayer, partyGo, partyOverlay, partyQ, partyQClear, partyRender } from './party.js';
import { BAD_WORDS } from '../core/rules.js';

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
  return { u: PV.uid, n: (PV.me && PV.me.nickname) || tt('net/plaza.1'), lv: G.pd.lv, aw: G.pd.aw || 0, ttl: snap.ttl || null, job: snap.job || null, vis: snap.vis || snap.eq, hair: snap.hair || null, b: !!G.pd.boriJoined, x: Math.round(P.x), y: Math.round(P.y), ...partyQ() };
}

// ---------- 들어가기 · 나가기 ----------
/** boss = 도착하면 바로 띄울 보스 던전 입장 창 (로비 「도전」·장 클리어 화면에서 올 때) */
export async function plazaOpen(rg, boss) {
  if (FORCE_EASY || PZ.busy) return; const saved = loadGame(); if (!saved) { toast(tt('net/plaza.2'), 'warn'); return; }
  PZ.busy = true; toast(tt('net/plaza.3'), 'sub');
  try {
    await sbInit(); if (!PV.me) await pvpLoadMe();
    if (!PV.me) { toast(tt('net/plaza.4'), 'warn'); return; }
    if (PV.me.hidden) { toast(tt('net/plaza.5'), 'warn'); return; }
    try { const { data } = await SB.rpc('hb_plaza_status'); if (data && data.banned) { toast(data.until ? tt('net/plaza.6', { v1: new Date(data.until).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) }) : tt('net/plaza.7'), 'warn'); return; } } catch (e) { }
    plazaBlockLoad(); const R = PLAZA_REG()[rg] ? rg : 'main'; fadeTo(() => { startPlaza(saved, R); if (boss && G.plaza) { G.plaza.openB = boss; G.plaza.openT = 2.5; } }, PLAZA_REG()[R].name);
  } catch (e) { toast(tt('net/plaza.9') + pvErr(e), 'warn'); }
  finally { setTimeout(() => { PZ.busy = false; }, 800); }
}
function startPlaza(saved, rg = 'main') {
  const R = PLAZA_REG()[rg] || PLAZA_REG().main;
  G.pd = loadGame() || saved; G.pvp = null; G.inf = null; G.raid = null; G.tower = null; G.dboss = null; G.walk = null; G.auto = false;
  G.zone = R.map; G.world = buildWorld(R.map); const W = G.world;
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = true; G.bossDefeated = false; G.exitOpen = false; G.spawnT = 99; G.ult = null; G.pendingEvent = null; G.boss = null;
  G.P = null; calcStats(); let sx = W.start.x + rand(-60, 60), sy = W.start.y - rand(40, 160);
  if (R.npcs && PLAZA_NPCS().some(n => Math.hypot(sx - (W.start.x + n.dx), sy - (W.start.y + n.dy)) < 56)) sy = W.start.y - rand(130, 160); // 엄마·아빠 바로 옆엔 안 나타남
  G.P = newPlayer(sx, sy); G.P.fy = -1; G.P.dir = 'up';
  G.bori = G.pd.boriJoined ? newBori(sx + 14, sy + 3) : null; G.buddy = null;
  G.cam.x = clamp(G.P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(G.P.y - 60 - VH / 2, 0, Math.max(0, W.H - VH));
  G.plaza = { others: /** @type {Record<string, any>} */ ({}), log: [], sendT: 0, last: null, chatT: 0, lastTxt: '', rep: 0, me: null, ok: false, ch: null, no: 1,
    npcs: R.npcs ? PLAZA_NPCS().map(n => Object.assign(n, { x: W.start.x + n.dx, y: W.start.y + n.dy, t: Math.random() * 3, say: null, sayT: 0, near: false })) : [], mom: null, dad: null,
    rg, rgName: R.name, openB: '', openT: 0, doors: R.doors.map(d => Object.assign({}, d, d.at === 'gate' ? { x: W.gate.x + (d.dx || 0), y: W.gate.y + 36 + (d.dy || 0) } : { x: W.start.x, y: Math.min(W.H - 24, W.start.y + 34) }, { near: false })), door: null };
  G.plaza.mom = G.plaza.npcs[0] || null; G.plaza.dad = G.plaza.npcs[1] || null;
  $('#title').hidden = true; G.state = 'play'; showHUD(true); document.body.classList.add('inPlaza'); $('#plazaUI').hidden = false; $('#plazaLog').innerHTML = ''; $('#plazaIn').value = '';
  playBgm(rg === 'main' ? 'home' : chBgm(R.map)); banner(R.name, rg === 'main' ? tt('net/plaza.10') : tt('net/plaza.45'), 'lvl');
  if (rg === 'main') { plazaSys(tt('net/plaza.11')); plazaSys(tt('net/plaza.34')); plazaSys(tt('net/plaza.46')); } // 엄마·아빠 안내
  else plazaSys(R.name + tt('net/plaza.47'));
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
    Z.ok = true; Z.err = false; try { await ch.track(plazaMeta()); } catch (e) { } plazaPeopleBtn(); if (no > 1) plazaSys(tt('net/plaza.12', { no }));
  };
  ch.on('presence', { event: 'sync' }, () => { if (Z.first && G.plaza && G.plaza.ch === ch) { enter(); return; } plazaSync(); })
    .on('presence', { event: 'join' }, ({ key, newPresences }) => { const m = newPresences && newPresences[0]; if (m && key !== PV.uid && G.plaza && G.plaza.ok) plazaSys(tt('net/plaza.13', { n: m.n })); })
    .on('presence', { event: 'leave' }, ({ key, leftPresences }) => { const m = leftPresences && leftPresences[0]; if (m && key !== PV.uid && G.plaza) plazaSys(tt('net/plaza.14', { n: m.n })); })
    .on('broadcast', { event: 'mv' }, ({ payload }) => plazaMove(payload))
    .on('broadcast', { event: 'chat' }, ({ payload }) => plazaRecv(payload))
    .on('broadcast', { event: 'pgo' }, ({ payload }) => { if (G.plaza && G.plaza.ch === ch) partyGo(payload); }) // 파티 보스 출발 (net/party.js)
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
  document.body.classList.remove('inPlaza'); $('#plazaUI').hidden = true; $('#plazaList').hidden = true; for (const id of ['momTalk', 'dadTalk', 'momq', 'dadq', 'doorGo']) { const el = $('#' + id); if (el) el.hidden = true; }
  if (!silent) showTitle();
}

// ---------- 동기화 ----------
function plazaSync() {
  const Z = G.plaza; if (!Z || !Z.ch) return; const st = Z.ch.presenceState(), seen = {};
  for (const key in st) {
    if (key === PV.uid) continue; const m = st[key][st[key].length - 1]; if (!m) continue; seen[key] = 1;
    let o = Z.others[key];
    if (!o) { o = Z.others[key] = { u: key, x: m.x, y: m.y, tx: m.x, ty: m.y, ang: Math.PI / 2, mv: 0, t: Math.random() * 5, spawnT: 0, flash: 0, stun: 0, dead: false, cast: null, chat: null, chatT: 0 }; }
    o.nick = String(m.n || tt('net/plaza.1')).slice(0, 12); o.lv = m.lv; o.aw = m.aw; o.pq = typeof m.pq === 'string' ? m.pq : null; o.pqT = +m.pqT || 0; o.snap = { vis: m.vis, eq: m.vis, hair: m.hair, ttl: m.ttl, job: JOBS[m.job] ? m.job : null };
  }
  for (const key in Z.others) if (!seen[key]) delete Z.others[key];
  plazaPeopleBtn(); if (!$('#plazaList').hidden) plazaListRender(); partyRender();
}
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
  // 문: 가까이 가면 「○○」 버튼
  let door = null; for (const D of Z.doors || []) { D.t = (D.t || 0) + dt; if (Math.hypot(P.x - D.x, P.y - D.y) < 34) door = D; }
  if (door !== Z.door) { Z.door = door; const b = $('#doorGo'); if (b) { b.hidden = !door; if (door) b.textContent = door.label; } }
  if (Z.me && (Z.meT -= dt) <= 0) Z.me = null;
  Z.chatT -= dt;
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
  $('#plazaListBody').innerHTML = (L.length ? L.map(o => `<div class="pzrow"><div><b>${esc(o.nick)}</b><small>Lv.${o.lv || 1}${o.aw ? '★' + o.aw : ''} ${o.snap && o.snap.ttl ? achTag(o.snap.ttl) : ''}${o.snap ? jobTag(o.snap.job) : ''}</small></div>`
    + tt('net/plaza.32', { v1: esc(o.u), v2: PZ.block[o.u] ? tt('net/plaza.21') : tt('net/plaza.22') })).join('')
    : tt('net/plaza.23'))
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
  if (D.boss) { dbossInfo(D.boss); return; }
  if (D.to) { const to = D.to, saved = G.pd; fadeTo(() => { plazaLeave(true); startPlaza(saved, to); }, PLAZA_REG()[to].name); }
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
  for (const D of (G.plaza && G.plaza.doors) || []) L.push({ y: D.y - 1, f: () => drawDoor(D) });
  for (const M of (G.plaza && G.plaza.npcs) || []) L.push({ y: M.y, f: () => { shadow(M.x, M.y, 10); const b = Math.round(Math.abs(Math.sin(M.t * 2)) * 1); if (M.rod) drawHusRod(M.x, M.y - b, M.t); drawSpr(M.spr(), M.x, M.y - b); } });
}
function plazaWrap(s, n) { const a = [...s], out = []; for (let i = 0; i < a.length && out.length < 3; i += n) out.push(a.slice(i, i + n).join('')); if (a.length > n * 3) out[2] = out[2].slice(0, n - 1) + '…'; return out; }
function plazaBubble(t, x, y, size) {
  const lines = plazaWrap(t, 12); ctx.font = `bold ${Math.round(size)}px ${FONT}`;
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.1, lh = size * 1.25, h = lines.length * lh + size * 0.55, bx = x - w / 2, by = y - h;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2b1b24'; ctx.lineWidth = Math.max(2, size * 0.16); roundRect(bx, by, w, h, size * 0.45); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2b1b24'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; lines.forEach((l, i) => ctx.fillText(l, x, by + size * 0.3 + lh * (i + 0.5)));
}
export function plazaOverlay(U) {
  const Z = G.plaza; if (!Z) { partyOverlay(U); return; }
  for (const o of plazaList()) {
    const [x, y] = W2S(o.x, o.y - 30); txt(o.nick, x, y, U * 4.2, '#ffffff', '#2b1b24'); achNameTag(o.snap, x, y - U * 0.8, U);
    if (o.chat) plazaBubble(o.chat, x, y - U * (o.snap && o.snap.ttl ? 9 : 5.5), U * 4.6);
  }
  if (Z.me && G.P) { const [x, y] = W2S(G.P.x, G.P.y - 30); plazaBubble(Z.me, x, y - U * 3, U * 4.6); }
  for (const D of Z.doors || []) { const [x, y] = W2S(D.x, D.y - 50); txt(D.label, x, y, U * 4, '#ffffff', '#2b1b24'); }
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
