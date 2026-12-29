// ===================== 오빠 기강잡기 (12/29 사용자 「길드 랭킹전 같은 느낌 · 샌드백 오빠를 때린 점수를 합산 · 1·2·3등 길드 주간 버프」) =====================
// 규칙·숫자 core/sand.js(RULES.sand) · 그림 draw/sandart.js · 서버 supabase/sand.sql + fn/hb_sand_*. 여는 날부터 로비 도전의 「월드 보스」 자리(#tRaid)를 대신함.
// 한 판 60초, 도전은 몇 번이든 — 하루에 가장 높은 점수 하나만 순위에 들어감(서버가 넘은 만큼만 더함). 오빠는 오뚝이라 다치지 않고, 희수도 안 다침. 싸움은 G.raid 로 돎(출구·부스터·골드·화면 꺼짐 몫 없음) — G.raid.sand 가 있으면 기강잡기.
//   말대꾸하는 동안 = 피해 두 배 · 보리가 막아서면 = 피해 0, 때리지 않고 곁에 가면(쓰다듬기) 비켜 줌 · 쉬지 않고 때리면 콤보(최대 +50%, 보리를 때리면 끊김)
import { $, VH, VW } from '../sys/dom.js';
import { playBgm, sfx } from '../sys/audio.js';
import { mus } from '../sys/music.js';
import { INP } from '../sys/input.js';
import { choice, clamp, rand } from '../core/util.js';
import { G } from '../core/state.js';
import { MONS } from '../core/data.js';
import { loadGame, saveGame } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { SAND, SAND_BUFF, SAND_MOOD, SBAG, SGA, sandGr, sandGrName, sandOn, sandScore, sandStep } from '../core/sand.js';
import { buildWorld } from '../draw/world.js';
import { sandURL } from '../draw/sandart.js';
import { guildEmbURL } from '../draw/guildart.js';
import { addText, bubble, burst, newBori, newPlayer, word } from '../play/player.js';
import { AI, poofAt, spawnEnemy } from '../play/enemies.js';
import { autoOff } from '../play/auto.js';
import { banner, fadeTo, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { showTitle } from '../ui/lobby.js';
import { heroA } from '../ui/herocard.js';
import { PV, SB, esc, pvErr, pvpLoadMe, sbInit } from './pvp.js';
import { MEDAL, claimGifts, fighterURL, fmtGold, rankJoin, rewardCards, seasonModalShow } from './rank.js';
import { tradeWithPd } from './trade.js';
import { guildClose, guildOpen } from './guild.js';
import { buddySpawn } from './buddy.js';
import { tt } from '../sys/i18n.js';

const SA = { I: /** @type {any} */ (null), err: '', busy: false, tab: 'all', at: 0 };
/** 태도 이름 (HUD 막대·결과) */
const SD_MOOD = [tt('net/sand.1'), tt('net/sand.2'), tt('net/sand.3'), tt('net/sand.4'), tt('net/sand.5')];
/** 끝났을 때의 태도 */
const SD_END = [tt('net/sand.6'), tt('net/sand.7'), tt('net/sand.8'), tt('net/sand.9'), tt('net/sand.10')];
/** 태도마다 하는 변명 */
const SD_SAY = [
  [tt('net/sand.11'), tt('net/sand.12'), tt('net/sand.13'), tt('net/sand.14'), tt('net/sand.15')],
  [tt('net/sand.16'), tt('net/sand.17'), tt('net/sand.18'), tt('net/sand.19')],
  [tt('net/sand.20'), tt('net/sand.21'), tt('net/sand.22'), tt('net/sand.23')],
  [tt('net/sand.24'), tt('net/sand.25'), tt('net/sand.26'), tt('net/sand.27')],
  [tt('net/sand.28'), tt('net/sand.29'), tt('net/sand.30'), tt('net/sand.31')]
];
MONS.sandhus = { name: tt('net/sand.32'), spr: 'sandhus0', scale: 3, crown: 0, hp: 1e15, atk: 0, def: 0, spd: 0, xp: 0, gold: [0, 0], r: 22, ai: 'sandhus', boss: 1, col: '#ffd84a', drops: [] };
AI.sandhus = () => { }; // 오뚝이: 제자리에서 흔들리기만 (sandUpdate)

/** 이 기기에서 미리 해 보기 (?sand=1 로 한 번 열면 켜짐, ?sand=0 끔) — 여는 날 전에는 연습만 */
const sdPreview = () => { try { return localStorage.getItem('hb_sand') === '1'; } catch (e) { return false; } };
/** 로비의 월드 보스 자리에 기강잡기를 보일지 */
export const sandShow = () => !FORCE_EASY && (sandOn() || sdPreview());
/** 오늘 가장 높은 점수 (0 = 아직 안 함, 모르면 -1) */
export const sandToday = () => SA.I && SA.I.me ? Number(SA.I.me.today) || 0 : -1;
/** 길드 아지트 줄에 보일 우리 길드 순위 (모르면 0) */
export const sandRank = () => { const b = SA.I && (SA.I.board || []).find(x => x.id && x.id === SA.I.gid); return b ? b.rk : 0; };

/** 길드 아지트의 기강잡기 줄 */
export function sandRowHtml() {
  if (!sandShow()) return ''; if (sandOn() && !SA.I && !SA.busy) { SA.busy = true; sandLoad().finally(() => { SA.busy = false; const el = $('#gdBody .sdlink small'); if (el) el.textContent = sdRowTxt(); }); }
  return tt('net/sand.112', { v1: sandURL(0), v2: sdRowTxt() });
}
const sdRowTxt = () => { const t = sandToday(), r = sandRank(); return t < 0 ? tt('net/sand.113') : (r ? tt('net/sand.114', { r }) : '') + (t ? tt('net/sand.115', { v1: t.toLocaleString() }) : tt('net/sand.116')); };

// ---------- 서버 ----------
/** 세이브 사본(버프·급수)을 서버 값에 맞춤 */
function sandSet(I) {
  if (!I || !I.me) return; SA.I = I; const pd = G.pd || loadGame(); if (!pd) return; const n = { g: I.me.gr, b: I.me.best, c: I.me.cap }, b = I.buff || null;
  if (JSON.stringify(pd.sand || null) === JSON.stringify(n) && JSON.stringify(pd.sb || null) === JSON.stringify(b)) return;
  tradeWithPd(p => { p.sand = n; if (b) p.sb = b; else delete p.sb; });
}
async function sandLoad() {
  try { await sbInit(); const { data, error } = await SB.rpc('hb_sand_info'); if (error) throw error; SA.err = ''; SA.at = Date.now(); sandSet(data); if (!PV.me) await pvpLoadMe().catch(() => { }); } catch (e) { SA.err = pvErr(e); }
}

// ---------- 창 ----------
function sandEl() {
  let el = $('#sand'); if (el) return el;
  el = document.createElement('div'); el.id = 'sand'; el.className = 'ovl'; el.hidden = true;
  el.innerHTML = tt('net/sand.33', { v1: tt('html.87') });
  document.body.appendChild(el); el.addEventListener('click', sandClick); return el;
}
export function sandOpen() {
  if (FORCE_EASY) return; if (!loadGame() && !G.pd) { toast(tt('net/sand.34'), 'warn'); return; }
  sandEl().hidden = false; SA.tab = 'all'; sandRender(); if (sandOn()) sandLoad().then(sandRender);
}
export function sandClose() { const el = $('#sand'); if (el) el.hidden = true; if (G.state === 'title') showTitle(); }
const sdLeft = I => { const s = Math.max(0, (new Date(I.ends).getTime() - Date.now()) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600); return d ? tt('net/sand.35', { d, h }) : tt('net/sand.36', { h, v1: Math.floor(s % 3600 / 60) }); };
const sdPct = v => Math.round(v * 100);
/** 급수 칸: 오빠 그림 + 내 급수 + 다음 급수까지 */
function sdGrade(I) {
  const m = (I && I.me) || { gr: -1, best: 0 }, g = Number(m.gr), nx = SAND.grade[g + 1], mood = g < 0 ? 0 : g < 10 ? 0 : g < SAND.kyu ? 1 : g < 23 ? 2 : 3;
  return tt('net/sand.107', { v1: sandURL(mood), v2: sandGrName(g), v3: (sandStep(Number(m.best) || 0) * 100).toFixed(1), v4: g < 0 ? tt('net/sand.37') : nx ? tt('net/sand.38', { v1: fmtGold(m.best), v2: sandGrName(g + 1), v3: fmtGold(nx) }) : tt('net/sand.39', { v1: fmtGold(m.best) }) });
}
const sdBuffTxt = (/** @type {{atk: number, gold: number}} */ b) => tt('net/sand.40', { v1: sdPct(b.atk), v2: sdPct(b.gold) });
function sdBoard(I) {
  const L = I.board || [], NPC = [tt('net/sand.41'), tt('net/sand.42'), tt('net/sand.43')], NE = [[2, 5], [4, 0], [5, 2]]; if (!L.length) return tt('net/sand.44');
  return `<div class="glist rk">${L.slice(0, 20).map(g => { const q = g.npc ? NE[g.npc - 1] : null; return `<div class="grow2${g.id && g.id === I.gid ? ' mine' : ''}${g.npc ? ' sdnpc' : ''}"><i class="grk">${g.rk <= 3 ? MEDAL(g.rk) : g.rk}</i><img class="gemb" src="${q ? guildEmbURL(q[0], q[1]) : guildEmbURL(g.emb, g.col)}" alt=""><span><em>${g.npc ? NPC[g.npc - 1] : esc(g.name)}</em><small>${g.npc ? tt('net/sand.45') : tt('net/sand.46', { n: g.n })}</small></span><b>${Number(g.total).toLocaleString()}</b></div>`; }).join('')}</div>`;
}
function sdMates(I) {
  if (!I.gid) return tt('net/sand.47');
  const L = I.mates || [];
  return `<div class="glist">${L.map((m, i) => `<div class="gmem${m.user_id === PV.uid ? ' mine' : ''}"><i class="grk">${m.score ? i < 3 ? MEDAL(i + 1) : i + 1 : '-'}</i><div class="gmw" ${heroA(m)}><img src="${fighterURL(m.snap)}" alt=""><span><em>${esc(m.nickname)}</em><small>${m.n ? tt('net/sand.48', { v1: sandGrName(Number(m.gr)), n: m.n }) : tt('net/sand.49')}</small></span></div><div class="gmn"><b>${Number(m.score || 0).toLocaleString()}</b></div></div>`).join('')}</div>`;
}
function sandRender() {
  const el = $('#sand'); if (!el || el.hidden) return; const I = SA.I, B = $('#sdBody'), on = sandOn(), y = B.scrollTop;
  const td = Math.max(0, sandToday()), can = on && I && I.nick;
  let h = sdGrade(I) + `<button class="btn pk sdgo" data-sd="${can ? 'go' : 'train'}">${can ? td ? tt('net/sand.51', { v1: td.toLocaleString() }) : tt('net/sand.50') : tt('net/sand.108', { v1: tt('net/sand.52') })}</button>`;
  if (!on) h += tt('net/sand.53');
  else if (!I) h += `<p class="sdno">${SA.err ? esc(SA.err) : tt('net/sand.54')}</p>`;
  else {
    if (!I.nick) h += tt('net/sand.55');
    if (I.buff) h += tt('net/sand.56', { r: I.buff.r, v1: sdBuffTxt(SAND_BUFF[I.buff.r - 1]) });
    h += tt('net/sand.57', { v1: sdLeft(I) })
      + tt('net/sand.58', { v1: SA.tab === 'all' ? 'pk' : 'wh', v2: SA.tab === 'my' ? 'pk' : 'wh' })
      + (SA.tab === 'all' ? sdBoard(I) : sdMates(I));
  }
  B.innerHTML = h; B.scrollTop = y;
}
function sdRewards() {
  const row = (ic, b, s) => `<div class="srw"><div class="srk"><i>${ic}</i><b>${b}</b></div>${s}</div>`, st = n => rewardCards([{ kind: 'stones', amount: n }]);
  $('#seasonModalBody').innerHTML = tt('net/sand.59')
    + SAND_BUFF.map((b, i) => row(MEDAL(i + 1), tt('net/sand.60', { v1: i + 1 }), tt('net/sand.61', { v1: sdPct(b.atk), v2: sdPct(b.gold) }))).join('')
    + tt('net/sand.62') + SAND.top.map((n, i) => row(MEDAL(i + 1), tt('net/sand.63', { v1: i + 1 }), st(n))).join('')
    + tt('net/sand.64') + row('', tt('net/sand.65'), rewardCards([{ kind: 'stones', amount: SAND.join.s }, { kind: 'gold', amount: SAND.join.g }])) + row('', tt('net/sand.66'), st(SAND.pay.kyu)) + row('', tt('net/sand.67'), st(SAND.pay.dan));
  seasonModalShow();
}
function sandClick(e) {
  const t = /** @type {HTMLElement} */ (e.target), b = t.closest('[data-sd]'); if (!b) return; const a = b.getAttribute('data-sd');
  if (a === 'x') { sfx('select'); sandClose(); } else if (a === 'go') sandGo(false); else if (a === 'train') sandGo(true); else if (a === 'rw') { sfx('select'); sdRewards(); } else if (a === 'join') { sandClose(); rankJoin(); }
  else if (a === 'guild') { sfx('select'); sandClose(); guildOpen(); } else if (a === 'tab') { sfx('select'); SA.tab = b.getAttribute('data-v') || 'all'; sandRender(); }
}
async function sandGo(train) {
  if (SA.busy) return; SA.busy = true;
  try {
    if (!train) {
      const { data, error } = await SB.rpc('hb_sand_start'); if (error) throw error;
      if (!data || !data.ok) { toast(data && data.reason === 'nick' ? tt('net/sand.69') : tt('net/sand.70'), 'warn'); await sandLoad(); sandRender(); return; }
    }
    sfx('select'); const q = $('#sand'); if (q) q.hidden = true; $('#sandRes') && ($('#sandRes').hidden = true); guildClose(); fadeTo(() => startSand(train), tt('net/sand.71'));
  } catch (e) { toast(tt('net/sand.72') + pvErr(e), 'warn'); } finally { SA.busy = false; }
}

// ---------- 60초 ----------
function startSand(train) {
  const pd = G.pd || loadGame(); if (!pd) { showTitle(); return; } G.pd = pd; $('#title').hidden = true; const q = $('#sand'); if (q) q.hidden = true;
  const V = { train: !!train, e: /** @type {any} */ (null), mood: 0, g: 0, comb: 0, best: 0, combT: 0, combCd: 0, ev: /** @type {any} */ (null), n: 0, next: 2.6, ra: 0, rv: 0, hitT: 0, fl: 0, pets: 0, lastSay: '', box: /** @type {any[]} */ ([]) };
  G.raid = { t: SBAG.time, dmg: 0, over: false, info: null, sand: V }; G.pvp = null; G.inf = null; G.tower = null; G.dboss = null; G.walk = null; G.plaza = null; G.husUsed = false;
  G.zone = 26; const W = G.world = buildWorld(G.zone); // 7장 신혼집 거실
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = true; G.bossDefeated = false; G.exitOpen = false; G.spawnT = 99; G.ult = null; G.pendingEvent = null;
  G.P = null; calcStats(); const cx = W.W / 2, cy = 316;
  W.decor = W.decor.filter(d => Math.hypot(d.x - cx, d.y - cy) > 118); W.solids = W.solids.filter(d => Math.hypot(d.x - cx, d.y - cy) > 112);
  G.P = newPlayer(cx, cy + 54); G.P.fy = -1; G.P.dir = 'up'; G.bori = pd.boriJoined ? newBori(cx + 16, cy + 58) : null; buddySpawn();
  const e = spawnEnemy('sandhus', cx, cy); e.raid = true; e.def = 0; e.elite = false; e.atkCd = 1e9; e.hp = e.maxHp = 1e15; e.ra = 0; e.m = Object.assign({}, MONS.sandhus); e.spawnT = 0.6; V.e = e; G.boss = e;
  V.box = [[-62, -14, 1], [60, -20, 2], [-54, 26, 0], [58, 30, 0]].map(([x, y, v]) => ({ x: cx + x, y: cy + y, v })); sdMood(V, 0, true);
  G.cam.x = clamp(G.P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(sandCam(G.P.y - 12 - VH / 2), 0, Math.max(0, W.H - VH));
  G.state = 'play'; showHUD(true); playBgm(mus('party')); banner(train ? tt('net/sand.73') : tt('net/sand.74'), tt('net/sand.71'), 'boss'); sfx('boss'); bubble(G.P, choice([tt('net/sand.75'), tt('net/sand.76'), tt('net/sand.77')]), 1.8);
}
/** 태도가 바뀜: 그림·이름이 바뀌고, 택배 상자를 하나씩 압수 */
function sdMood(V, i, quiet) {
  V.mood = i; V.e.m.spr = 'sandhus' + i; V.e.m.name = tt('net/sand.78') + SD_MOOD[i]; if (quiet) return;
  const b = V.box.shift(); if (b) { poofAt({ x: b.x, y: b.y, h: 16, col: '#c89a5e', id: i }); addText(b.x, b.y - 18, tt('net/sand.79'), 'gold'); }
  sfx('lvl'); burst(V.e.x, V.e.y - 30, '#ffd84a', 22); banner(tt('net/sand.80'), SD_MOOD[i], 'boss'); sdSay(V, 2);
}
/** 변명 한마디 (바로 앞에 한 말은 다시 안 함) */
function sdSay(V, sec) { const L = SD_SAY[V.mood].filter(s => s !== V.lastSay), s = choice(L); V.lastSay = s; bubble(V.e, s, sec); }
/** 한 대가 몇 배로 들어가는지 (dealDamage 가 부름). 0 = 안 들어감 */
export function sandMul(e, o) {
  const V = G.raid && G.raid.sand; if (!V || G.raid.over) return 1;
  if (V.ev && V.ev.k === 'block') { if (o.hee && V.combCd <= 0) { V.combCd = 0.6; if (V.comb > 4) addText(e.x, e.y - e.h - 6, tt('net/sand.81'), 'hurt'); V.comb = 0; if (G.bori) bubble(G.bori, choice([tt('net/sand.82'), tt('net/sand.83'), tt('net/sand.84')]), 0.8); sfx('bark'); } return 0; }
  return (V.ev && V.ev.k === 'talk' ? SBAG.mul : 1) * sdCombo(V.comb) * (1 + V.mood * SGA.mood);
}
const sdCombo = n => 1 + Math.min(SBAG.max, n * SBAG.per);
export function sandHit(e, dmg) {
  const R = G.raid, V = R.sand; if (R.over) return; e.hp = e.maxHp; R.dmg += dmg; V.combT = SBAG.keep; V.hitT = 0.14; if (V.fl > 0) e.flash = 0; else { V.fl = 0.3; e.flash = 0.07; } // 쉴 새 없이 맞아도 계속 하얗게 보이지 않게
  if (V.combCd <= 0) { V.combCd = 0.09; V.comb++; V.best = Math.max(V.best, V.comb); }
  V.rv = clamp(V.rv + (G.P && G.P.x > e.x ? -1 : 1) * rand(1.6, 3.2), -9, 9);
}
function sdEvent(V) {
  V.n++; const e = V.e;
  if (G.bori && V.n % 3 === 0) { V.ev = { k: 'block', t: 0, dur: SBAG.block, x: e.x + choice([-1, 1]) * 27, y: e.y + 9, pet: 0 }; bubble(e, choice([tt('net/sand.85'), tt('net/sand.86')]), 1.4); sfx('bark'); }
  else sdTalk(V);
}
function sdTalk(V) { V.ev = { k: 'talk', t: 0, dur: SBAG.talk }; sdSay(V, SBAG.talk - 0.2); sfx('warn'); }
export function sandUpdate(dt) {
  const R = G.raid, V = R.sand, e = V.e, P = G.P, ev = V.ev;
  V.rv += (-V.ra * 70 - V.rv * 4.2) * dt; V.ra = clamp(V.ra + V.rv * dt, -0.9, 0.9); e.ra = V.ra; e.atkCd = 1e9; e.face = 1; e.kbx = e.kby = 0; V.combCd -= dt; V.hitT -= dt; V.fl -= dt; e.m.spr = V.hitT > 0 && Math.abs(V.ra) > 0.12 ? 'sandhusH' : 'sandhus' + V.mood;
  e.x += (G.world.W / 2 - e.x) * Math.min(1, dt * 10); e.y += (316 - e.y) * Math.min(1, dt * 10); e.stun = Math.min(e.stun, 0.4); e.confuse = 0; e.fear = 0; // 끌려가거나 밀려도 제자리로
  if (P.hp < G.st.hp) P.hp = G.st.hp; // 희수도 안 다침
  if (ev) {
    ev.t += dt;
    if (ev.k === 'block') {
      const B = G.bori; if (B) { B.zoom = null; B.biteCd = 0.8; B.barkCd = Math.max(B.barkCd, 1); const k = Math.min(1, dt * 12); B.x += (ev.x - B.x) * k; B.y += (ev.y - B.y) * k; B.run = Math.hypot(ev.x - B.x, ev.y - B.y) > 3; B.face = P.x > B.x ? 1 : -1; }
      if (Math.hypot(P.x - ev.x, P.y - ev.y) < 25 && !INP.atk && !G.autoAtk && ev.t > 0.25) ev.pet += dt; else ev.pet = Math.max(0, ev.pet - dt);
      if (ev.pet >= SBAG.pet) { V.pets++; V.g += SGA.pet; V.ev = null; word(ev.x, ev.y - 20, '♥', '#ff7ab8', 2.2); burst(ev.x, ev.y - 12, '#ff9fc8', 14); sfx('ding'); if (G.bori) G.bori.jump = 0.5; bubble(e, tt('net/sand.87'), 1); sdTalk(V); return; }
    }
    if (V.ev && ev.t >= ev.dur) { V.ev = null; V.next = rand(SBAG.gap[0], SBAG.gap[1]); }
  } else if ((V.next -= dt) <= 0 && R.t > 2.5) sdEvent(V);
  if (!V.ev || V.ev.k !== 'block') { V.combT -= dt; if (V.combT <= 0) V.comb = 0; else V.g += dt * (V.ev ? SGA.talk : SGA.hit); }
  while (V.mood < SAND_MOOD.length && V.g >= SAND_MOOD[V.mood]) sdMood(V, V.mood + 1);
}
/** 카메라 위쪽 자리: 오빠 얼굴과 말풍선이 위쪽 막대에 가리지 않게, 희수가 가까이 있으면 오빠를 화면 위쪽 1/3에 (ty = 희수를 가운데 둘 때) */
export function sandCam(ty) { const e = G.raid.sand.e, top = e.y - (70 + Math.min(VH, 420) * 0.215); return Math.min(ty, Math.max(top, G.P.y - VH * 0.92)); }
/** 태도 막대: 다음 태도까지 찬 정도 0~1 */
export function sandBar() { const R = G.raid, V = R.sand, a = V.mood ? SAND_MOOD[V.mood - 1] : 0, b = SAND_MOOD[V.mood]; return b ? clamp((V.g - a) / (b - a), 0, 1) : 1; }
export function sandHud() { const R = G.raid, V = R.sand; return { zone: tt('net/sand.71'), quest: tt('net/sand.88', { v1: Math.ceil(R.t) }) + (V.comb > 4 ? tt('net/sand.89', { comb: V.comb, v1: sdCombo(V.comb).toFixed(2) }) : tt('net/sand.90', { v1: fmtGold(R.dmg) })) }; }

// ---------- 결과 ----------
function sdResEl() {
  let el = $('#sandRes'); if (el) return el; el = document.createElement('div'); el.id = 'sandRes'; el.className = 'ovl'; el.hidden = true; el.innerHTML = '<div class="dbox e2box sdres"><h2 id="sdResT"></h2><div id="sdResS"></div><div class="tbtns" id="sdResB"></div></div>'; document.body.appendChild(el);
  el.addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-sr]'); if (!b) return; const a = b.getAttribute('data-sr'); if (a === 'send') { sandSend(); return; } if (a === 'again' || a === 'train') { sandGo(a === 'train'); return; } el.hidden = true; G.raid = null; G.enemies = []; G.boss = null; showHUD(false); sfx('select'); showTitle(); if (a === 'rank') sandOpen(); });
  return el;
}
const SDR = { dmg: 0, train: false, mood: 0, comb: 0, st: '', d: /** @type {any} */ (null) };
export function sandEnd(why) {
  const R = G.raid, V = R && R.sand; if (!V || R.over) return; R.over = true; G.state = 'raidEnd'; INP.atk = false; autoOff(); showHUD(false);
  Object.assign(SDR, { dmg: Math.round(R.dmg), train: V.train, mood: V.mood, comb: V.best, st: V.train ? '' : 'send', d: null }); if (!V.train) G.pd.stats.raidBest = Math.max(G.pd.stats.raidBest || 0, SDR.dmg); saveGame(); sfx('lvl'); void why;
  sdResEl().hidden = false; sdResRender(); if (!V.train) sandSend();
}
function sdResRender() {
  const d = SDR.d, up = d && d.gr > d.was, n = v => Number(v).toLocaleString(); $('#sdResT').textContent = SD_END[SDR.mood];
  $('#sdResS').innerHTML = tt('net/sand.91', { v1: sandURL(SDR.mood), v2: sandScore(SDR.dmg).toLocaleString(), v3: fmtGold(SDR.dmg), comb: SDR.comb })
    + (SDR.train ? tt('net/sand.92', { v1: sandGrName(sandGr(SDR.dmg)) }) : SDR.st === 'send' ? tt('net/sand.93') : SDR.st === 'fail' ? tt('net/sand.94') : d ? (d.prev ? d.got > d.prev ? tt('net/sand.68', { v1: n(d.prev), v2: n(d.got) }) : tt('net/sand.100', { v1: n(d.prev) }) : '') + (up ? `<p class="sdup"><b>${sandGrName(d.was)} → ${sandGrName(d.gr)}</b>${d.pay ? tt('net/sand.95', { v1: Number(d.pay).toLocaleString() }) : ''}</p>` : tt('net/sand.96', { v1: sandGrName(d.gr) })) + tt('net/sand.109', { v1: Number(d.score).toLocaleString(), v2: d.rk ? tt('net/sand.97', { rk: d.rk }) : '' }) : '');
  $('#sdResB').innerHTML = (SDR.train ? tt('net/sand.98') : tt('net/sand.99', { v1: SDR.st === 'send' ? 'disabled' : '' })) + tt('net/sand.110', { v1: tt('net/sand.101') });
}
async function sandSend() {
  SDR.st = 'send'; sdResRender(); const dmg = SDR.dmg;
  for (let i = 0; i < 3; i++) {
    try {
      const { data, error } = await SB.rpc('hb_sand_report', { p_damage: dmg }); if (error) throw error;
      if (data && data.ok) { SDR.d = data; SDR.st = ''; sandSet(data.info); sdResRender(); if (data.pay) claimGifts(G.pd).catch(() => { }); return; }
      break; // 이미 받았거나 시간이 지난 도전
    } catch (e) { await new Promise(r => setTimeout(r, 1500)); }
  }
  SDR.st = 'fail'; sdResRender();
}
/** 지난주 결과 창 (선물함으로 받은 보상). gr = 길드 순위 · ir = 길드 안 순위 (0 = 없음) */
export function sandGotOpen(gr, ir, items) {
  const b = gr && SAND_BUFF[gr - 1];
  $('#seasonModalBody').innerHTML = tt('net/sand.111', { v1: gr && gr <= 3 ? MEDAL(gr) : `<img class="sdpic" src="${sandURL(4)}" alt="">`, v2: gr ? tt('net/sand.103', { gr }) : tt('net/sand.104'), v3: ir ? tt('net/sand.105', { ir }) : '', v4: b ? tt('net/sand.106', { v1: sdBuffTxt(b) }) : '', v5: rewardCards(items, true) });
  seasonModalShow(); sfx('lvl');
}
export function sandBoot() {
  if (FORCE_EASY) return; try { const q = new URLSearchParams(location.search).get('sand'); if (q === '1') localStorage.setItem('hb_sand', '1'); else if (q === '0') localStorage.removeItem('hb_sand'); } catch (e) { }
}
