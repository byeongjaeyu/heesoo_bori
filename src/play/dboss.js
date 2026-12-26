// ===================== 보스 던전 (도전 모드, 12/7) =====================
// 스테이지와 따로 있는 보스. 광장 → 지역 광장(에버랜드 광장) → 보스 문 → 입장 창(#dboss) → 전투 → 결과(#dbossRes) → 지역 광장으로.
// 던전 표는 chapters/dgN.js 의 regDungeon (DUNGEONS). 하루 tries 번(던전마다) · 레벨 lv 이상(각성하면 통과) · 자동사냥 불가 · 제한 시간 time 초.
// 원래 4명이 같이 잡는 보스 — 혼자 또는 실시간 파티(12/21, net/party.js: 지역 광장에서 2~4명 모집), 능력치는 4인 기준 그대로.



import { $, VH, VW } from '../sys/dom.js';
import { choice, clamp, rand, todayKey } from '../core/util.js';
import { playBgm, sfx } from '../sys/audio.js';
import { mus } from '../sys/music.js';
import { INP } from '../sys/input.js';
import { ITEMS, MONS, SLOTNAME } from '../core/data.js';
import { DUNGEONS, chClr } from '../core/chapter.js';
import { buildWorld } from '../draw/world.js';
import { G } from '../core/state.js';
import { loadGame, saveGame } from '../core/save.js';
import { calcStats, ownsDef, tierTxt } from '../core/items.js';
import { IMM_PITY, immIds, immSet } from '../core/loot.js';
import { bubble, moveToward, newBori, newPlayer, word } from './player.js';
import { updateFx } from './fx.js';
import { spawnEnemy } from './enemies.js';
import { giveItem, pickup, spawnDrop } from './drops.js';
import { autoOff } from './auto.js';
import { banner, fadeTo, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { showTitle } from '../ui/lobby.js';
import { itemURL } from '../draw/render.js';
import { itA } from '../ui/itemcard.js';
import { immShow } from '../ui/gotshow.js';
import { esc } from '../net/pvp.js';
import { fmtGold, rewardCards } from '../net/rank.js';
import { raidBossURL } from '../net/raid.js';
import { buddySpawn } from '../net/buddy.js';
import { plazaLeave, plazaOpen } from '../net/plaza.js';
import { ULT_LV, dbultUpdate } from './dbult.js';
import { hardDef, hardOpen, hardClr } from '../core/hard.js';
import { hardTick } from './hardboss.js';
import { hardInfoHtml, hardWin } from './hard.js';
import { hardWinOpen } from '../ui/hard.js';
import { solidNear } from '../draw/world.js';
import { partyCancelQ, partyEnd, partyJoinQ, partyMates, partyQueued, partyRender, partyStartGo, partyUpdate } from '../net/party.js';
import { playCut } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const DB = { busy: false, id: '', coin: 0, /** 하드로 볼지 (12/26, 입장 창 보통|하드) */ hard: false };
const dgKey = id => DUNGEONS[id].boss;
/** 오늘 기록 (날짜가 바뀌면 도전 횟수 0) */
/** @param {SaveData} pd */
function dbOf(pd) { const d = pd.dboss = pd.dboss || /** @type {NonNullable<SaveData['dboss']>} */ ({}); if (d.day !== todayKey()) { d.day = todayKey(); d.t = {}; } d.t = d.t || {}; d.clr = d.clr || {}; d.seen = d.seen || {}; return d; }
export const dbossLeft = (pd, id) => Math.max(0, DUNGEONS[id].tries - (dbOf(pd).t[id] || 0));
export const dbossLvOk = (pd, id) => pd.lv >= DUNGEONS[id].lv || (pd.aw || 0) > 0;
/** 들어가려면 깨야 하는 장 (2번 던전부터, chNeed) */
export const dbossChOk = (pd, id) => !DUNGEONS[id].chNeed || chClr(pd, DUNGEONS[id].chNeed) >= 1;
/** 들어갈 수 있는지 (레벨·장) */
export const dbossOpen = (pd, id) => dbossLvOk(pd, id) && dbossChOk(pd, id);
export const dbossClr = (pd, id) => (dbOf(pd).clr[id] || 0);
/** 이번 주 던전 (12/25 — 서버 기록: 전투력 1등도 4번 던전부터 한 번도 안 가 봄): 월요일 0시(한국)마다 하나씩 돌아감. 불멸 확률·클리어 골드 배수 + 그 주 첫 클리어 강화석.
 *  ids = 4~10번을 쉬운 것·어려운 것 번갈아, 첫 칸이 from(12/21) 주 */
export const WEEK = { ids: ['wed', 'holi', 'snore', 'robo', 'bill', 'bath', 'stor'], from: 2973, imm: 2, gold: 2, stones: 500 };
const KST = 9 * 3600000, DAY = 86400000;
/** 한국 시간 월요일 0시에 1씩 늘어나는 주 번호 */
export const weekNo = (now = Date.now()) => Math.floor((Math.floor((now + KST) / DAY) + 3) / 7);
/** 이번 주가 끝날 때까지 남은 날 (오늘 포함, 월요일 = 7) */
export const weekDays = (now = Date.now()) => 7 - (Math.floor((now + KST) / DAY) + 3) % 7;
/** 내 이번 주 던전: 모두 같은 곳, 아직 못 들어가면 내가 갈 수 있는 가장 뒤 던전. hb_noweek = 끄기(자동 검사가 주마다 달라지지 않게) */
export function weekDg(/** @type {SaveData} */ pd, now = Date.now()) {
  if (FORCE_EASY || !pd) return ''; try { if (localStorage.getItem('hb_noweek')) return ''; } catch (e) { }
  const id = WEEK.ids[(((weekNo(now) - WEEK.from) % WEEK.ids.length) + WEEK.ids.length) % WEEK.ids.length]; if (dbossOpen(pd, id)) return id;
  return Object.keys(DUNGEONS).filter(k => dbossOpen(pd, k)).pop() || '';
}
/** 지금 불멸 확률 */
export const immP = (pd, id) => DUNGEONS[id].drop.imm * (weekDg(pd) === id ? WEEK.imm : 1);
/** 이번 주 첫 클리어 강화석을 아직 안 받았는지 */
const weekFirst = pd => dbOf(pd).wk !== weekNo();
const weekChips = pd => tt('play/dboss.41', { imm: WEEK.imm, gold: WEEK.gold }) + (weekFirst(pd) ? tt('play/dboss.42', { stones: WEEK.stones }) : '');
/** 로비 모험 카드 위 한 줄 (오늘 도전이 남았을 때만). V2 는 자기 로비라 안 넣음 */
export function weekCardHtml(pd) {
  const id = IS_V2 ? '' : weekDg(pd); if (!id || !dbossLeft(pd, id)) return ''; const D = DUNGEONS[id], n = weekDays();
  return tt('play/dboss.47', { v1: raidBossURL(D.boss), v2: n > 1 ? tt('play/dboss.43', { n }) : tt('play/dboss.44'), v3: esc(D.name), v4: weekChips(pd) });
}
/** 도전 횟수 1번 쓰기 (파티 출발 때 — 혼자일 땐 dbossGo) */
export function dbossUse(pd, id) { const d = dbOf(pd); d.t[id] = (d.t[id] || 0) + 1; }
/** 들어갈 수 있는데 아직 한 번도 안 가 본 던전 (12/22 「만들어 둔 던전을 잘 안 감」): 로비 NEW 표시·장 클리어 화면 안내 */
export const dbossNew = pd => Object.keys(DUNGEONS).filter(id => dbossOpen(pd, id) && !dbOf(pd).seen[id] && !dbossClr(pd, id));
/** 장을 깬 화면(THE END)의 버튼 줄 맨 위에 「새 보스 던전」 카드. leave = 화면을 닫고 진행을 저장하는 일 */
export function dbossEndCard(c, leave) {
  const id = FORCE_EASY ? '' : dbossNew(G.pd).find(k => DUNGEONS[k].ch === c); if (!id) return; const D = DUNGEONS[id];
  const b = document.createElement('button'); b.className = 'edg'; b.id = 'eDg'; b.type = 'button';
  b.innerHTML = tt('play/dboss.38', { v1: raidBossURL(D.boss), v2: esc(D.name) });
  b.onclick = () => { sfx('select'); leave(); showTitle(); dbossLobby(id); };
  $('#endBtns').prepend(b);
}
let nudged = false;
/** 자동사냥으로 회차를 계속 도는 사람은 장 클리어 화면을 안 보니 한 번만 알려 줌 */
export function dbossNudge() { if (nudged || FORCE_EASY) return; const n = dbossNew(G.pd).length; if (!n) return; nudged = true; setTimeout(() => toast(tt('play/dboss.39', { n }), 'item r4'), 3500); }
const setItems = def => Object.keys(def.items);
const legIds = def => setItems(def).filter(k => def.items[k].rar === 3);
const mythIds = def => setItems(def).filter(k => def.items[k].rar === 4 || def.items[k].rar === 5);
/** 불멸 칸: 이 던전이 떨구는 부위 · 같은 세트를 나눠 가진 다른 던전 · 천장 · 세트 효과 (12/25 — 세트 3개: 던전 1~3 · 4~6 · 7~10, chapters/sets.js) */
function immSecHtml(def, card) {
  const S = immSet(def), ids = Object.keys(DUNGEONS), slotTxt = d => immIds(d).map(k => SLOTNAME[ITEMS[k].slot]).join('·');
  const where = ids.filter(id => immSet(DUNGEONS[id]) === S).map(id => { const t = tt('play/dboss.31', { v1: ids.indexOf(id) + 1, v2: slotTxt(DUNGEONS[id]) }); return DUNGEONS[id] === def ? `<b>${t}</b>` : t; }).join(' · ');
  return tt('play/dboss.32', { v1: esc(S.name), v2: pctTxt(immP(G.pd, def.id)), v3: immIds(def).map(card).join(''), v4: slotTxt(def), where, v5: tt('play/dboss.40', { IMM_PITY, v1: pityOf(G.pd, def) }) + S.tiers.map(t => `<i class="eqtier">${esc(tierTxt(t))}</i>`).join('') });
}
/** 같은 불멸 세트 던전을 깨고도 불멸이 안 나온 횟수 (12/25 천장) */
const pityOf = (/** @type {SaveData} */ pd, def) => (dbOf(pd).pity || {})[immSet(def).imm] || 0;
/** 이번 클리어의 난수: 천장이면 0(= 불멸 확정). 굴린 뒤 dbossPity 로 기록 */
export const dbossRand = (/** @type {SaveData} */ pd, def) => pityOf(pd, def) >= IMM_PITY ? 0 : Math.random();
export function dbossPity(/** @type {SaveData} */ pd, def, got) { const d = dbOf(pd), k = immSet(def).imm; d.pity = d.pity || {}; d.pity[k] = got && ITEMS[got].rar === 6 ? 0 : (d.pity[k] || 0) + 1; }
const pctTxt = p => (Math.round(p * 1000) / 10).toString();

/** 클리어 보상 장비 굴리기 (12/10 사용자 「드롭률이 너무 높아」: 처음 클리어 전설 확정 없앰). r = 0~1 난수 */
export function dbossRoll(pd, id, r, k = 1) { // k = 확률 배수 (하드 3배)
  const def = DUNGEONS[id], pick = L0 => { const L = L0.filter(k => !ITEMS[k].bori || pd.boriJoined), nw = L.filter(k => !ownsDef(pd, k)); const P = nw.length ? nw : L; return P[Math.floor(Math.random() * P.length)]; };
  const im = immP(pd, id) * k;
  if (r < im) return pick(immIds(def));
  r -= im;
  if (r < def.drop.myth * k) return pick(mythIds(def));
  if (r < (def.drop.myth + def.drop.leg) * k) return pick(legIds(def));
  return null;
}

// ---------- 입장 창 ----------
/** 보통 | 하드 (던전 입장 창). 하드는 보통을 1번 깨야 — 그 전엔 자물쇠 */
const modeSeg = (pd, id) => { if (IS_V2) return ''; const ok = hardOpen(pd, dgKey(id)); return tt('play/dboss.49', { v1: DB.hard ? '' : 'on', v2: DB.hard ? ' on' : '', v3: ok ? '' : ' lock', v4: hardClr(pd, dgKey(id)) ? ' ✓' : '' }); };
/** 입장 창 열기. hard = 하드로 (12/26) */
export function dbossInfo(id, hard = false) {
  const def = DUNGEONS[id], pd = G.pd; if (!def || !pd) return; DB.id = id; DB.hard = !!hard && hardOpen(pd, def.boss);
  if (DB.hard && !partyQueued()) { hardShow(def.boss); return; }
  if (partyQueued()) { $('#dboss').hidden = false; partyRender(); return; } // 파티 모집 중이면 모집 화면
  const left = dbossLeft(pd, id), lvOk = dbossLvOk(pd, id), chOk = dbossChOk(pd, id), clr = dbossClr(pd, id), m = MONS[def.boss], S = def.eqSets[0], wk = weekDg(pd) === id;
  const card = k => `<div class="dbit"${itA(k)}><img src="${itemURL(k)}" alt=""><small class="r${ITEMS[k].rar}">${esc(ITEMS[k].name)}</small></div>`;
  $('#dbossBody').innerHTML = `<div class="dbtop"><img src="${raidBossURL(def.boss)}" alt=""><div><b>${esc(m.name)}</b><p>${esc(def.desc)}</p></div></div>` + modeSeg(pd, id)
    + (wk ? tt('play/dboss.45', { v1: weekChips(pd) }) : '')
    + tt('play/dboss.1', { v1: lvOk ? 'ok' : 'no', lv: def.lv, lv2: pd.lv, v2: pd.aw ? '★' + pd.aw : '', v3: left ? 'ok' : 'no', left, tries: def.tries, v4: def.time / 60, v5: (def.chNeed ? `<li class="${chOk ? 'ok' : 'no'}">${tt('play/dboss.23', { ch: def.chNeed })}</li>` : '') + (def.stat.pct ? `<li>${tt('play/dboss.27', { p: Math.round(def.stat.pct * 100) })}</li>` : '') })
    + tt('play/dboss.2', { v1: (def.reward.gold * (wk ? WEEK.gold : 1)).toLocaleString(), stones: def.reward.stones, first: def.reward.first, v2: Math.round(def.drop.myth * 100), v3: Math.round(def.drop.leg * 100) })
    + (ULT_LV[id] ? tt('play/dboss.37', { v1: ULT_LV[id], v2: ULT_LV[id] >= 2 ? tt('play/dboss.35') : '', v3: ULT_LV[id] >= 3 ? tt('play/dboss.36') : '' }) : '')
    + `<div class="dbsec"><b>${esc(S.name)}</b><div class="dbitems">${S.ids.map(card).join('')}</div>${S.tiers.map(t => `<i class="eqtier">${esc(tierTxt(t))}</i>`).join('')}</div>`
    + immSecHtml(def, card)
    + `<p class="dbrec">${clr ? tt('play/dboss.3', { clr }) : tt('play/dboss.4')}</p>`
    + `<button class="btn pk dbgo" data-db="go"${lvOk && chOk && left ? '' : ' disabled'}>${!lvOk ? tt('play/dboss.5', { lv: def.lv }) : !chOk ? tt('play/dboss.24', { ch: def.chNeed }) : left ? tt('play/dboss.6', { left }) : tt('play/dboss.7')}</button>`
    + (G.plaza && G.plaza.ok && lvOk && chOk && left ? tt('play/dboss.33') : '');
  $('#dbossT').textContent = tt('play/dboss.8') + def.name;
  $('#dboss').hidden = false;
}
/** 하드 입장 창 (던전·스테이지 보스 같은 창). k = 보스 종류 */
export function hardShow(k) {
  const pd = G.pd, D = hardDef(k); if (!pd || !D) return; const dg = !!DUNGEONS[D.id], left = dg ? dbossLeft(pd, D.id) : 1; DB.id = D.id; DB.hard = true; DB.k = k;
  $('#dbossBody').innerHTML = hardInfoHtml(pd, D, { seg: dg ? modeSeg(pd, D.id) : '', left, tries: dg ? D.tries : 0, party: !!(dg && G.plaza && G.plaza.ok && left) });
  $('#dbossT').textContent = tt('play/dboss.50') + D.name; $('#dboss').hidden = false; $('#dboss .panel').scrollTop = 0;
}
function hardGo() {
  const pd = G.pd, D = hardDef(DB.k), dg = D && !!DUNGEONS[D.id]; if (DB.busy || !D || !pd || !hardOpen(pd, DB.k) || (dg && !dbossLeft(pd, D.id))) return;
  DB.busy = true; setTimeout(() => { DB.busy = false; }, 1000); if (dg) dbossUse(pd, D.id); saveGame(); $('#dboss').hidden = true; plazaLeave(true); hardWinOpen(0); sfx('boss'); fadeTo(() => startBoss(hardDef(DB.k)), tt('play/dboss.50') + D.name);
}
function dbossGo() {
  if (DB.hard) { hardGo(); return; }
  const id = DB.id, def = DUNGEONS[id], pd = G.pd; if (DB.busy || !def || !pd) return;
  if (!dbossOpen(pd, id) || !dbossLeft(pd, id)) return;
  DB.busy = true; setTimeout(() => { DB.busy = false; }, 1000);
  const d = dbOf(pd); d.t[id] = (d.t[id] || 0) + 1; const first = !d.seen[id]; d.seen[id] = 1; saveGame();
  $('#dboss').hidden = true; plazaLeave(true);
  const go = () => fadeTo(() => startDboss(id), def.name);
  if (first && def.story) fadeTo(() => playCut(def.story, go)); else go();
}

// ---------- 전투 ----------
export const startDboss = (id, hard = false) => startBoss(hard ? hardDef(dgKey(id)) : DUNGEONS[id]);
/** 희수가 설 자리: 보스 아래 dy 만큼, 소품에 안 끼는 곳 */
function footAt(W, x, y) { for (let k = 0; k < 40; k++) for (const s of [0, 1, -1]) { const yy = y + s * k * 4; if (yy < W.H - 40 && yy > 120 && !W.solids.some(o => solidNear(o, x, yy, 9))) return yy; } return y; }
/** 던전 정의(DUNGEONS) 또는 하드 정의(core/hard.js hardDef)로 싸움 시작 */
export function startBoss(def) {
  const id = def.id; G.pd = loadGame() || G.pd; DB.id = id; DB.hard = !!def.hard; if (def.k) DB.k = def.k;
  G.dboss = { id, def, t: def.time, over: false, L: def.L, phase: 0, hard: def.hard || 0 }; G.pvp = null; G.inf = null; G.raid = null; G.tower = null; G.plaza = null; G.husUsed = false; G.auto = false; G.autoMove = null;
  G.zone = def.map; G.world = buildWorld(def.map); const W = G.world;
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = true; G.bossDefeated = false; G.exitOpen = false; G.spawnT = 99; G.ult = null; G.pendingEvent = null;
  G.P = null; calcStats(); const by = def.mid ? Math.max(290, (W.top || 34) + 90) : W.start.y - 160, px = def.mid ? W.W / 2 : W.start.x, py = def.mid ? footAt(W, px, Math.min(W.start.y, by + 165)) : W.start.y; // 하드 스테이지 보스는 맵 가운데(그 스테이지 보스가 나오던 자리)
  G.P = newPlayer(px, py); G.P.fy = -1; G.P.dir = 'up';
  G.bori = G.pd.boriJoined ? newBori(px + 14, py + 3) : null; buddySpawn();
  const e = spawnEnemy(def.boss, px, by), nm = MONS[def.boss].name;
  e.maxHp = def.stat.hp; e.hp = e.maxHp; e.atk = def.stat.atk || e.atk; e.def = def.stat.def || e.def; e.pct = def.stat.pct || 0; e.hard = def.hard || 0; e.spawnT = 1.5; e.elite = false; e.m = Object.assign({}, MONS[def.boss], { drops: [] }); G.boss = e;
  G.cam.x = clamp(G.P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(G.P.y - 60 - VH / 2, 0, Math.max(0, W.H - VH));
  $('#title').hidden = true; G.state = 'play'; showHUD(true); playBgm(mus('dg')); banner(def.hard ? tt('play/dboss.51') : tt('play/dboss.9'), nm, 'boss'); sfx('boss'); G.shake = def.hard ? 10 : 6;
  bubble(G.P, def.hard ? choice([tt('play/dboss.52'), tt('play/dboss.53'), tt('play/dboss.54')]) : tt('play/dboss.10'), 1.6);
}
export function dbossUpdate(dt) {
  const V = G.dboss; if (!V || V.over || G.state !== 'play') return;
  if (G.auto) autoOff(tt('play/dboss.11'));
  if (V.party) partyUpdate(dt);
  dbultUpdate(dt); if (V.hard) hardTick(dt);
  V.t -= dt; if (V.t <= 0) { V.t = 0; dbossEnd(false, tt('play/dboss.12')); }
}
/** 땅에 떨어진 것 다 줍기: 음식·강화석·장비는 바로, 골드는 합계를 돌려줌(결과 카드 하나로) */
function dbossSweep() { let g = 0; for (const d of G.drops) { if (d.gone) continue; if (d.kind === 'gold') g += d.amt; else pickup(d); d.gone = true; } G.drops = []; return g; }
/** 보스가 있던 자리에서 금화가 쏟아져 희수에게 (그림만 — 골드는 이미 들어감). base 가 클수록 많이 */
function dbossCoins(base, gold) {
  const P = G.P, b = G.enemies.find(e => e.boss && e.dead) || P, n = 24 + Math.round(base / 250000);
  for (let i = 0; i < n; i++) { spawnDrop('gold', null, 0, b.x, b.y - 10); const d = G.drops[G.drops.length - 1]; d.vz = rand(70, 170); d.vx *= rand(1.2, 3.4); d.vy *= rand(1.2, 3); d.wait = 0.55 + i / n * 0.45; }
  word(b.x, b.y - (b.h || 30) - 14, '+' + fmtGold(gold) + 'G', '#ffd84a', 2);
}
/** 이긴 뒤 결과 창이 뜨기 전 1.5초: 보스가 사라지고 금화가 날아옴 (main.js frame 'dbossEnd') */
export function dbossIdle(dt) {
  updateFx(dt); const P = G.P; if (!P) return;
  for (const e of G.enemies) if (e.dead) e.deadT -= dt; G.enemies = G.enemies.filter(e => !e.dead || e.deadT > 0);
  let got = 0; for (const d of G.drops) {
    d.t += dt; if (d.z > 0 || d.vz > 0) { d.vz -= 260 * dt; d.z += d.vz * dt; if (d.z <= 0) { d.z = 0; d.vz = Math.abs(d.vz) > 25 ? -d.vz * 0.4 : 0; } d.x += d.vx * dt; d.y += d.vy * dt; }
    if (d.t > d.wait) { d.vx = d.vy = 0; moveToward(d, P.x, P.y - 8, 220 + (d.t - d.wait) * 600, dt); if (Math.hypot(P.x - d.x, P.y - 8 - d.y) < 8) { d.gone = true; got++; } }
  }
  if (got) { G.drops = G.drops.filter(d => !d.gone); DB.coin = (DB.coin || 0) + got; if (DB.coin >= 4) { DB.coin = 0; sfx('coin'); } }
}
export function dbossEnd(win, why) {
  const V = G.dboss; if (!V || V.over) return; V.over = true; INP.atk = false;
  const mates = partyMates(); if (V.party) partyEnd(win);
  const pd = G.pd, def = V.def || DUNGEONS[V.id], used = Math.round(def.time - V.t), d = dbOf(pd), dg = !!DUNGEONS[V.id];
  G.state = 'dbossEnd'; let body = '', imm = '';
  if (win && V.hard) {
    G.boss = null; for (const o of G.enemies) if (!o.dead) { o.dead = true; o.deadT = 0.25; } G.projs = [];
    const R = hardWin(pd, def, used, dbossSweep()); imm = R.imm; body = R.html; if (mates.length) body += tt('play/dboss.34', { v1: mates.map(esc).join(', ') });
    sfx('lvl'); G.shake = 10; calcStats(); saveGame(); dbossCoins(def.reward.gold, R.gold); $('#dbossResT').textContent = tt('play/dboss.55');
  } else if (win) {
    G.boss = null; for (const o of G.enemies) if (!o.dead) { o.dead = true; o.deadT = 0.25; } G.projs = [];
    const first = !d.clr[V.id]; d.clr[V.id] = (d.clr[V.id] || 0) + 1;
    const wk = weekDg(pd) === V.id, wf = wk && weekFirst(pd), gold = def.reward.gold * (wk ? WEEK.gold : 1) + dbossSweep(); // 12/24 보스·부하가 떨어뜨린 것까지 전부 (예전엔 전투가 바로 끝나서 땅에 떨어진 골드·음식이 사라졌음)
    const rw = [{ kind: 'gold', amount: gold }, { kind: 'stones', amount: def.reward.stones + (first ? def.reward.first : 0) + (wf ? WEEK.stones : 0) }]; if (wf) d.wk = weekNo();
    pd.gold += gold; pd.stones = (pd.stones || 0) + rw[1].amount;
    const imP = immP(pd, V.id), got = dbossRoll(pd, V.id, dbossRand(pd, def)); dbossPity(pd, def, got); let gotHtml = '';
    if (got && ITEMS[got].rar === 6) { imm = got; document.body.classList.add('immWait'); } // 결과 창 앞에 큰 연출 (ui/gotshow.js) — 그 전에 알림으로 새지 않게
    if (got) { const out = giveItem(got); gotHtml = `<div class="dbgot r${ITEMS[got].rar}"${itA(got)}><img src="${itemURL(got)}" alt=""><b>${esc(ITEMS[got].name)}</b><small>${out === 'new' ? tt('play/dboss.13') : out === 'keep' ? tt('play/dboss.14') : tt('play/dboss.15')}</small></div>`; }
    else gotHtml = tt('play/dboss.30', { v1: pctTxt(imP), v2: Math.round(def.drop.myth * 100), v3: Math.round(def.drop.leg * 100) });
    body = tt('play/dboss.22', { used, v1: first ? tt('play/dboss.17') : '', gotHtml, v2: rewardCards(rw, true) });
    if (wk) body = tt('play/dboss.48', { gold: WEEK.gold, v1: wf ? tt('play/dboss.46', { stones: WEEK.stones }) : '' }) + body;
    if (mates.length) body += tt('play/dboss.34', { v1: mates.map(esc).join(', ') });
    sfx('lvl'); G.shake = 8; calcStats(); saveGame(); dbossCoins(def.reward.gold, gold);
    $('#dbossResT').textContent = tt('play/dboss.18', { name: def.name });
  } else {
    saveGame(); const hp = G.boss && !G.boss.dead ? Math.max(0, G.boss.hp / G.boss.maxHp) : 0;
    $('#dbossResT').textContent = why || tt('play/dboss.19');
    body = dg ? tt('play/dboss.20', { v1: Math.ceil(hp * 100), v2: dbossLeft(pd, V.id) }) : tt('play/dboss.56', { v1: Math.ceil(hp * 100) });
  }
  $('#dbossResS').innerHTML = body;
  { const B = $('#dbossRes').querySelectorAll('.tbtns .btn'), again = V.hard && !(V.party) && (!dg || dbossLeft(pd, V.id) > 0), set = (b, k, t) => { b.setAttribute('data-dr', k); b.textContent = t; }; // 하드는 「다시 도전」이 먼저 (12/26)
    if (V.hard) { set(B[0], again ? 'again' : 'hard', again ? tt('play/dboss.57') : tt('play/dboss.58')); set(B[1], again ? 'hard' : 'title', again ? tt('play/dboss.58') : tt('html.95')); } else { set(B[0], 'plaza', ''); set(B[1], 'title', tt('html.95')); } }
  if (!V.hard) $('#dbossRes [data-dr="plaza"]').textContent = tt('play/dboss.26', { region: def.region }); // 12/10 돌돔인데 「에버랜드 광장으로」라고 나오던 것
  const open = () => { $('#dbossRes').hidden = false; };
  setTimeout(() => { if (imm) immShow(imm, open); else open(); }, win ? 1500 : 300);
}
function dbossResAct(a) {
  const id = G.dboss ? G.dboss.id : DB.id, def = DUNGEONS[id], k = DB.k, hard = G.dboss ? G.dboss.hard : DB.hard;
  if (a === 'again' && hard) { if (def) { if (!dbossLeft(G.pd, id)) return; dbossUse(G.pd, id); saveGame(); } $('#dbossRes').hidden = true; G.boss = null; fadeTo(() => startBoss(hardDef(k)), tt('play/dboss.50') + MONS[k].name); return; }
  $('#dbossRes').hidden = true; G.dboss = null; G.enemies = []; G.boss = null; G.bori = null; showHUD(false);
  if (a === 'hard') { showTitle(); hardWinOpen(k); } else if (a === 'plaza') { showTitle(); plazaOpen(def ? def.rg || id : undefined, undefined, 'boss'); } else showTitle();
}
export function dbossBoot() {
  if (FORCE_EASY) return;
  $('#dboss').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-db]'); if (!b) return; const a = b.getAttribute('data-db');
    if (a === 'go') dbossGo(); else if (a === 'party') partyJoinQ(DB.id, DB.hard); else if (a === 'pstart') partyStartGo();
    else if (a === 'm0') { sfx('select'); dbossInfo(DB.id, false); } else if (a === 'm1') { if (!hardOpen(G.pd, dgKey(DB.id))) { toast(tt('play/dboss.59'), 'warn'); sfx('warn'); } else { sfx('select'); dbossInfo(DB.id, true); } }
    else if (a === 'pcancel') { partyCancelQ(); dbossInfo(DB.id, DB.hard); } else if (a === 'close') { partyCancelQ(); $('#dboss').hidden = true; } });
  $('#dbossRes').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-dr]'); if (b) dbossResAct(b.getAttribute('data-dr')); });
}
/** 로비 「도전」 바로가기: 광장의 그 던전 지역 광장으로 (id = 던전 = 지역 광장 키). 도착하면 입장 창이 저절로 뜸 (12/22 — 보스 문까지 걸어가지 않아도 됨) */
export function dbossLobby(id = 'ev') { const pd = loadGame(), def = DUNGEONS[id]; if (!pd || !def) return;
  if (!dbossLvOk(pd, id)) { toast(tt('play/dboss.21', { lv: def.lv }), 'warn'); return; }
  if (!dbossChOk(pd, id)) { toast(tt('play/dboss.24', { ch: def.chNeed }), 'warn'); return; }
  plazaOpen(def.rg || id, id); }
