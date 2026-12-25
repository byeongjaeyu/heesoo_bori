// ===================== 보리 산책 — 진행 (12/22) =====================
// 로비 「도전」 → #tWalk → 산책 창 #walk(산책 | 도장 교환소) → startWalk → 갈림길·간식 고르기 #walkPick → 구간(몬스터 몰아내기) → … 5구간 대장 → 결과 #walkRes.
// 규칙·간식 표·값은 core/walk.js, 장소·몬스터·대장 패턴은 chapters/walk9.js. 상태는 G.walk (없으면 산책 아님).
// 가방 음식은 못 먹음(play/food.js) — 대신 고른 간식 효과(calcStats → walkApply). 자동사냥은 되지만 갈림길·간식은 직접 골라야 함.

import { $, VH, VW } from '../sys/dom.js';
import { choice, clamp, fmtTime, rand, randi, wpick } from '../core/util.js';
import { iconURL, mkCanvas, pCirc, pEll, pRect } from '../draw/sprite.js';
import { ICONS } from '../draw/sprites.js';
import { playBgm, sfx } from '../sys/audio.js';
import { mus } from '../sys/music.js';
import { INP } from '../sys/input.js';
import { ITEMS, SLOTNAME, awkNeed, xpNeed } from '../core/data.js';
import { DUNGEONS } from '../core/chapter.js';
import { SNACKS, WALK, WALK_DEF, snackIcon, snackRoll, walkEase, walkEst, walkGoods, walkLeft, walkMods, walkOf, walkOpen, walkPrice, walkStamp, walkStones } from '../core/walk.js';
import { buildWorld, solidNear } from '../draw/world.js';
import { G } from '../core/state.js';
import { loadGame, saveGame } from '../core/save.js';
import { calcStats, ownsDef } from '../core/items.js';
import { MAX_LV, gainXp } from '../core/progress.js';
import { addText, bubble, burst, dealDamage, newBori, newPlayer, word } from './player.js';
import { spawnAround } from './zone.js';
import { spawnEnemy } from './enemies.js';
import { giveItem } from './drops.js';
import { dbossOpen } from './dboss.js';
import { banner, dialog, fadeTo, toast } from '../ui/dialog.js';
import { showHUD, updateHUD } from '../ui/hud.js';
import { faceURL } from '../ui/common.js';
import { showTitle } from '../ui/lobby.js';
import { confirmBox } from '../ui/menu.js';
import { itemURL } from '../draw/render.js';
import { itA } from '../ui/itemcard.js';
import { esc } from '../net/pvp.js';
import { rewardCards } from '../net/rank.js';
import { raidBossURL } from '../net/raid.js';
import { dailyGold } from '../features/daily.js';
import { WK_HUS } from '../chapters/walk9.js';
import { tt } from '../sys/i18n.js';

const WKUI = { tab: 'go', dg: 'ev', busy: false, lockT: 0, acts: /** @type {Record<string, Function>} */ ({}) };
const PLACE = k => WALK_DEF.places[k];
const icImg = (ic, cls = '') => `<img class="${cls}" src="${iconURL('i_' + ic, ICONS[ic])}" alt="">`;
const stampIc = () => icImg('stamp9', 'wkst');

// ---------- 산책 창 (로비) ----------
export function walkLobby() {
  const saved = loadGame(); if (!saved) return;
  if (!walkOpen(saved)) { toast(tt('play/walk.1'), 'warn'); sfx('warn'); return; }
  G.pd = saved; G.P = null; G.bori = null; G.walk = null; calcStats();
  $('#title').hidden = true; showHUD(false); G.state = 'walkLobby'; playBgm(mus('walk')); WKUI.tab = 'go';
  walkRender(); $('#walk').hidden = false; $('#walkBody').scrollTop = 0;
}
function walkRender() {
  const pd = G.pd, d = walkOf(pd), left = walkLeft(pd), tab = (k, n) => `<button class="btn${WKUI.tab === k ? ' on' : ' wh'}" data-wk="tab" data-v="${k}">${n}</button>`;
  $('#walkTabs').innerHTML = tab('go', tt('play/walk.2')) + tab('shop', tt('play/walk.3'));
  $('#walkBody').innerHTML = WKUI.tab === 'shop' ? walkShopHtml(pd, d) : tt('play/walk.4', { v1: faceURL('bori'), v2: iconURL('i_sn_gum', ICONS.sn_gum), left })
    + tt('play/walk.5', { segs: WALK.segs, v1: WALK.rest * 100 })
    + tt('play/walk.6', { v1: stampIc(), v2: d.st.toLocaleString(), v3: d.clr.toLocaleString() })
    + `<button class="btn pk wkgo" data-wk="go"${left ? '' : ' disabled'}>${left ? tt('play/walk.7') : tt('play/walk.8')}</button>`;
}
/** 도장 교환소: 던전 고르기 → 그 던전 장비 (안 가진 것만) + 강화석 */
function walkShopHtml(pd, d) {
  const ids = Object.keys(DUNGEONS), dg = DUNGEONS[WKUI.dg] ? WKUI.dg : ids[0], ok = dbossOpen(pd, dg), D = DUNGEONS[dg];
  const chips = ids.map(k => `<button class="aucchip${k === dg ? ' on' : ''}${dbossOpen(pd, k) ? '' : ' lock'}" data-wk="dg" data-v="${k}">${esc(DUNGEONS[k].region)}</button>`).join('');
  const need = D.chNeed ? tt('play/walk.9', { chNeed: D.chNeed }) : tt('play/walk.10', { lv: D.lv });
  const rows = walkGoods(dg).map(id => { const it = ITEMS[id], own = ownsDef(pd, id), p = walkPrice(id);
    return `<div class="wkrow r${it.rar}"><img src="${itemURL(id)}"${itA(id)} alt=""><span${itA(id)}><b class="r${it.rar}">${esc(it.name)}</b><small>${it.rar === 4 ? tt('play/walk.11') : tt('play/walk.12')} · ${SLOTNAME[it.slot]}</small></span><button class="btn ${own || !ok || d.st < p ? 'wh' : 'pk'}" data-wk="buy" data-v="${id}"${own || !ok ? ' disabled' : ''}>${own ? tt('play/walk.13') : `${stampIc()}${p.toLocaleString()}`}</button></div>`; }).join('');
  return tt('play/walk.14', { v1: stampIc(), v2: d.st.toLocaleString() })
    + tt('play/walk.15', { v1: icImg('stone'), stoneN: WALK.stoneN, v2: d.st >= WALK.stoneSt ? 'pk' : 'wh', v3: stampIc(), stoneSt: WALK.stoneSt })
    + tt('play/walk.86', { chips, v1: ok ? tt('play/walk.16') : need, rows });
}
function walkBuy(id) {
  const pd = G.pd, d = walkOf(pd), p = walkPrice(id), it = ITEMS[id]; if (!p || !it || ownsDef(pd, id) || !dbossOpen(pd, it.dg)) return;
  if (d.st < p) { toast(tt('play/walk.17', { v1: p - d.st }), 'warn'); sfx('warn'); return; }
  confirmBox(tt('play/walk.18', { p, name: it.name, v1: d.st - p }), () => {
    const d2 = walkOf(G.pd); if (d2.st < p || ownsDef(G.pd, id)) return;
    d2.st -= p; giveItem(id); calcStats(); saveGame(); sfx('lvl'); walkRender();
  });
}
function walkBuyStone() {
  const d = walkOf(G.pd); if (d.st < WALK.stoneSt) { toast(tt('play/walk.17', { v1: WALK.stoneSt - d.st }), 'warn'); sfx('warn'); return; }
  d.st -= WALK.stoneSt; G.pd.stones = (G.pd.stones || 0) + WALK.stoneN; saveGame(); sfx('coin'); toast(tt('play/walk.19', { stoneN: WALK.stoneN }), 'lvl'); walkRender();
}

// ---------- 산책 시작 ----------
function walkGo() {
  if (WKUI.busy) return; const pd = G.pd; if (!walkLeft(pd)) { toast(tt('play/walk.20'), 'warn'); return; }
  WKUI.busy = true; setTimeout(() => { WKUI.busy = false; }, 900);
  walkOf(pd).n++; saveGame(); $('#walk').hidden = true; $('#walkRes').hidden = true; fadeTo(startWalk, tt('play/walk.21'));
}
function startWalk() {
  G.pd = loadGame() || G.pd; const pd = G.pd, first = !walkOf(pd).seen;
  G.pvp = null; G.inf = null; G.raid = null; G.tower = null; G.dboss = null; G.husUsed = false; G.autoNoFood = true; G.buddy = null;
  G.walk = { seg: 0, place: 'park', last: '', path: [], snacks: [], kills: 0, goal: 0, stamps: 0, base: 0, bossK: 1, ease: walkEase(pd), phase: 'pick', t: 0, sniff: null, clover: 0, life: 0, regenT: 0, over: false, raw: false };
  G.P = null; walkWorld('park'); G.enemies = [];
  $('#title').hidden = true; showHUD(true); playBgm(mus('walk')); G.state = 'play'; calcStats(); G.P.hp = G.st.hp; G.P.mp = G.st.mp;
  if (first) { walkOf(pd).seen = 1; saveGame();
    dialog([{ who: 'hee', text: tt('play/walk.22') }, { who: 'bori', text: tt('play/walk.23') }, { who: 'sys', text: tt('play/walk.24') }, { who: 'hus', text: tt('play/walk.25') }, { who: 'hee', text: tt('play/walk.26') }, { who: 'hus', text: tt('play/walk.27') }, { who: 'hee', text: tt('play/walk.28') }], () => walkFork());
  } else walkFork();
}
/** 그 장소 맵을 깔고 희수·보리를 시작 자리에 (HP·쿨타임은 이어짐) */
function walkWorld(place) {
  PLACE(place).seed = randi(1, 9999); G.zone = 0; G.world = buildWorld(place); const W = G.world;
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = true; G.bossDefeated = false; G.boss = null; G.exitOpen = false; G.spawnT = 0.6; G.ult = null; G.pendingEvent = null; G.shake = 0; G.flash = 0;
  if (!G.P) { calcStats(); G.P = newPlayer(W.start.x, W.start.y); }
  const P = G.P; P.x = W.start.x; P.y = W.start.y; P.kbx = P.kby = 0; P.fx = 0; P.fy = -1; P.dir = 'up'; P.inv = 1.2;
  G.bori = newBori(W.start.x + 14, W.start.y + 3);
  G.cam.x = clamp(P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(P.y - 12 - VH / 2, 0, Math.max(0, W.H - VH));
}

// ---------- 갈림길 · 간식 고르기 ----------
/** 고르기 창 띄우기: cards = [{ id, html, off }] — 누르자마자 진행. 싸우던 손가락이 잘못 누르지 않게 0.5초는 안 눌림 */
function walkAsk(title, sub, cards, cb) {
  const V = G.walk; G.state = 'walkPick'; INP.atk = false; WKUI.lockT = performance.now() + 500; WKUI.acts = {}; for (const c of cards) if (!c.off) WKUI.acts[c.id] = () => cb(c.id);
  const eaten = V.snacks.length ? tt('play/walk.29', { v1: snackRow(V.snacks) }) : '';
  $('#walkPickBox').innerHTML = `${pawRow(V)}<h2>${title}</h2><p class="wksub">${sub}</p><div class="wkcards">${cards.map(c => `<button class="wkcard${c.cls ? ' ' + c.cls : ''}" data-wp="${c.id}"${c.off ? ' disabled' : ''}>${c.html}</button>`).join('')}</div>${eaten}`;
  $('#walkPick').hidden = false; updateHUD(); sfx('select'); // 고르는 동안엔 update 가 안 돌아서 HUD 를 여기서 한 번
}
/** 구간 진행: 지나온 길은 발바닥, 남은 길은 흐리게 */
const pawRow = V => `<div class="wkpaws">${Array.from({ length: WALK.segs }, (_, i) => `<i class="${i < V.path.length ? 'on' : i === V.seg ? 'now' : ''}">${icImg('paw')}</i>`).join('')}</div>`;
const snackRow = list => { const n = {}; for (const id of list) n[id] = (n[id] || 0) + 1; return `<div class="wksnacks">${Object.keys(n).map(id => `<span title="${esc(SNACKS[id].name)}">${icImg(snackIcon(id))}${n[id] > 1 ? `<em>×${n[id]}</em>` : ''}</span>`).join('')}</div>`; };
function walkFork() {
  const V = G.walk; if (!V || V.over) return; V.phase = 'pick';
  const cards = Object.keys(WALK_DEF.places).map(k => { const p = PLACE(k), off = k === V.last;
    return { id: k, off, cls: 'pl', html: `<img src="${raidBossURL(p.ic)}" alt="" style="background:${p.col}"><span><b>${p.name}</b>${off ? tt('play/walk.30') : `<small class="up">${p.up}</small>${p.down ? `<small class="dn">${p.down}</small>` : ''}`}</span>` }; });
  walkAsk(V.seg === WALK.segs - 1 ? tt('play/walk.31') : tt('play/walk.32', { v1: V.seg + 1 }), V.seg === WALK.segs - 1 ? tt('play/walk.33') : tt('play/walk.34'), cards, k => { V.place = k; walkSnack(PLACE(k).pick || 1); });
}
function walkSnack(left) {
  const V = G.walk, n = 3 + (V.clover ? 1 : 0), ids = snackRoll(V.snacks, n); if (!ids.length) { walkEnter(); return; }
  const cards = ids.map(id => { const s = SNACKS[id], have = V.snacks.filter(x => x === id).length;
    return { id, html: `${icImg(snackIcon(id))}<span><b>${s.name}${have ? tt('play/walk.35', { v1: have + 1 }) : ''}</b><small class="up">${s.up}</small>${s.down ? `<small class="dn">${s.down}</small>` : ''}</span>` }; });
  walkAsk(left > 1 ? tt('play/walk.36') : tt('play/walk.37'), tt('play/walk.38', { name: PLACE(V.place).name }), cards, id => {
    V.snacks.push(id); V.clover = 0; calcStats(); if (SNACKS[id].m.heal) G.P.hp = G.st.hp; sfx('eat');
    if (left > 1) walkSnack(left - 1); else walkEnter();
  });
}
/** 구간 시작 */
function walkEnter() {
  $('#walkPick').hidden = true; const V = G.walk, pl = PLACE(V.place); G.state = 'walkMove';
  fadeTo(() => {
    if (!G.walk || V.over) return; walkWorld(V.place); const P = G.P;
    V.raw = true; calcStats(); V.base = Math.max(V.base, walkEst(G.st, G.pd)); V.bossK = G.st.bossMul || 1; V.raw = false; calcStats(); // 간식 없는 세기 기준 (중간에 장비를 바꿔도 낮아지지 않음)
    if (V.place === 'park') { P.hp = Math.min(G.st.hp, P.hp + G.st.hp * 0.4); }
    V.kills = 0; V.phase = 'go'; V.husSaid = false; V.eliteDone = V.seg === 0; V.goal = Math.round(WALK.goal[V.seg] * V.ease.n * (pl.more || 1)); walkSniffPut();
    for (let k = 0; k < 6; k++) { const e = walkSpawn(110, 200); if (e) e.spawnT = 0.2; }
    G.state = 'play'; banner(tt('play/walk.39', { v1: V.seg + 1, segs: WALK.segs }), pl.name, 'stage');
    bubble(G.bori, choice([tt('play/walk.40'), tt('play/walk.41'), tt('play/walk.42'), tt('play/walk.43')]), 1.4);
    if (V.place === 'river' && Math.random() < 0.6) setTimeout(() => { if (G.walk === V && G.state === 'play') bubble(G.P, choice([tt('play/walk.44'), tt('play/walk.45'), tt('play/walk.46')]), 1.6); }, 1600);
  }, tt('play/walk.47', { name: pl.name }));
}

// ---------- 싸움 ----------
function walkTune(e, kind) {
  const V = G.walk, h = PLACE(V.place).hard || 1, s = V.seg;
  e.hp = e.maxHp = Math.max(1, Math.round(V.base * h * (kind === 'boss' ? WALK.boss.sec * V.bossK * V.ease.n : WALK.hp[s] * (kind === 'elite' ? WALK.elite : 1)))); e.atk = 100; e.def = 0; e.elite = kind === 'elite';
  e.pct = h * V.ease.p * (kind === 'boss' ? WALK.boss.pct : WALK.pct[s] * (kind === 'elite' ? 1.35 : 1));
  if (kind === 'elite') { e.sc *= 1.35; e.w *= 1.35; e.h *= 1.35; e.r = Math.round(e.r * 1.2); }
  return e;
}
function walkSpawn(minD, maxD, kind) { const e = spawnAround(wpick(PLACE(G.walk.place).mons), minD, maxD); return e ? walkTune(e, kind || 'mob') : null; }
/** 대장이 부르는 몬스터 (chapters/walk9.js) */
export function walkCall(b, n) { if (!G.walk || G.walk.phase !== 'boss') return; for (let i = 0; i < n && G.enemies.filter(e => !e.dead).length < 8; i++) { const W = G.world, e = spawnEnemy(wpick(PLACE(G.walk.place).mons), clamp(b.x + rand(-50, 50), 30, W.W - 30), clamp(b.y + rand(-30, 40), (W.top || 34) + 16, W.H - 30)); walkTune(e, 'mob'); } }
export function walkUpdate(dt) {
  const V = G.walk, P = G.P, st = G.st; if (!V || V.over || G.state !== 'play') return;
  const m = walkMods(V.snacks); V.t += dt;
  if (m.regen) { V.regenT += dt; if (V.regenT >= 3) { V.regenT -= 3; if (P.hp < st.hp) { const h = Math.round(st.hp * m.regen); P.hp = Math.min(st.hp, P.hp + h); addText(P.x - 6, P.y - 26, '+' + h, 'heal'); } } }
  P.mp = m.mp ? st.mp : Math.min(st.mp, P.mp + st.mp * 0.02 * dt); // 음식이 없는 대신 MP 가 조금 더 빨리 참
  if (m.bcd && G.bori) { G.bori.barkCd -= dt * m.bcd; G.bori.zoomCd -= dt * m.bcd; }
  walkSniffTick();
  if (V.place === 'river' && !V.husSaid && Math.hypot(P.x - WK_HUS.x, P.y - WK_HUS.y) < 62) { V.husSaid = true; bubble({ x: WK_HUS.x, y: WK_HUS.y, h: 22 }, choice([tt('play/walk.48'), tt('play/walk.49'), tt('play/walk.50')]), 2.2); setTimeout(() => { if (G.walk === V && G.state === 'play') bubble(G.P, choice([tt('play/walk.51'), tt('play/walk.26'), tt('play/walk.52')]), 1.8); }, 1300); }
  if (V.phase === 'clear') { V.clearT -= dt; if (V.clearT <= 0) walkNext(); return; }
  if (V.phase === 'boss') return;
  G.spawnT -= dt; const alive = G.enemies.filter(e => !e.dead).length, left = V.goal - V.kills;
  if (G.spawnT <= 0 && alive < Math.min(Math.round(WALK.max[V.seg] * V.ease.n) + (PLACE(V.place).more ? 3 : 0), left)) { G.spawnT = 0.35; if (!V.eliteDone && V.kills >= V.goal / 2) { const e = walkSpawn(90, 160, 'elite'); if (e) { V.eliteDone = true; toast(tt('play/walk.53', { name: e.m.name }), 'sub'); } } else walkSpawn(90, 170); }
}
/** 몬스터가 쓰러짐 (killEnemy 끝 — 골드·경험치·드롭 없음) */
export function walkKill(e) {
  const V = G.walk; if (!V || V.over) return;
  const m = walkMods(V.snacks);
  if (m.pop && !e.popped) { // 갓 튀긴 팝콘: 펑! 터져 둘레에 피해 (이어서 터짐)
    e.popped = true; const r = 34 + 6 * Math.min(3, m.pop); G.fx.push({ k: 'ring', x: e.x, y: e.y - 4, r, col: '#fff3c0', t: 0, dur: 0.3 }); burst(e.x, e.y - 6, '#fff6d0', 10, 110);
    for (const o of G.enemies.slice()) if (!o.dead && o !== e && o.spawnT <= 0 && Math.hypot(o.x - e.x, o.y - e.y) < r + o.r) dealDamage(o, G.st.atk * m.pop, { kb: 40, ang: Math.atan2(o.y - e.y, o.x - e.x) });
  }
  if (e.boss) { G.boss = null; walkClear(); return; }
  if (V.phase !== 'go') return; V.kills++;
  if (V.kills >= V.goal) { if (V.seg === WALK.segs - 1) walkBoss(); else walkClear(); }
}
function walkBoss() {
  const V = G.walk, pl = PLACE(V.place), W = G.world, P = G.P; V.phase = 'boss'; for (const o of G.enemies) if (!o.dead) { o.dead = true; o.deadT = 0.25; burst(o.x, o.y - o.h / 2, o.col, 6); }
  const y = clamp(P.y - 110 > (W.top || 34) + 50 ? P.y - 110 : P.y + 110, (W.top || 34) + 50, W.H - 60), b = walkTune(spawnEnemy(pl.boss, clamp(P.x, 70, W.W - 70), y), 'boss'); b.spawnT = 1.2; G.boss = b;
  banner(tt('play/walk.54'), b.m.name, 'boss'); sfx('boss'); playBgm('boss'); G.shake = 6; G.fx.push({ k: 'ring', x: b.x, y: b.y - 10, r: 50, col: '#ff4d6d', t: 0, dur: 0.9 }); bubble(G.bori, tt('play/walk.55'), 1.6);
}
/** 구간을 지남: 남은 몬스터는 도망, 도장 바로 저장, HP 조금 회복 */
function walkClear() {
  const V = G.walk, pl = PLACE(V.place), n = 1 + (pl.stamp || 0), last = V.seg === WALK.segs - 1; V.phase = 'clear'; V.clearT = last ? 1.6 : 1.3;
  for (const o of G.enemies) if (!o.dead) { o.dead = true; o.deadT = 0.25; burst(o.x, o.y - o.h / 2, o.col, 6); } G.projs = G.projs.filter(p => !p.enemy);
  V.path.push(V.place); V.last = V.place; V.stamps += n; walkStamp(G.pd, n); G.P.hp = Math.min(G.st.hp, G.P.hp + G.st.hp * WALK.rest); saveGame();
  banner(last ? tt('play/walk.56') : tt('play/walk.57', { v1: V.seg + 1 }), tt('play/walk.58', { n }), 'stage'); sfx('lvl'); word(G.P.x, G.P.y - 34, tt('play/walk.59', { n }), '#ff7ab8', 1.5); if (G.bori) { G.bori.jump = 0.6; bubble(G.bori, choice([tt('play/walk.60'), tt('play/walk.61'), tt('play/walk.62')]), 1.3); }
}
function walkNext() { const V = G.walk; if (V.seg >= WALK.segs - 1) { walkEnd(true); return; } V.seg++; walkFork(); }

// ---------- 킁킁 자리 (구간마다 하나 — 직접 걸어가면 좋은 일) ----------
function dSniff() { const c = mkCanvas(18, 13), g = c.getContext('2d'); pEll(g, 9, 9, 8, 4, '#2b1b24'); pEll(g, 9, 9, 7, 3, '#a87440'); pCirc(g, 9, 6, 4, '#2b1b24'); pCirc(g, 9, 6, 3, '#c98f58'); pRect(g, 7, 3, 2, 1, '#e6c08a'); pRect(g, 5, 1, 1, 3, '#7ccf5a'); pRect(g, 12, 0, 1, 4, '#7ccf5a'); return c; }
function walkSniffPut() {
  const V = G.walk, W = G.world, P = G.P; V.sniff = null;
  for (let k = 0; k < 40; k++) { const a = rand(-Math.PI, 0), d = rand(80, 150), x = clamp(P.x + Math.cos(a) * d * 0.8, 40, W.W - 40), y = clamp(P.y + Math.sin(a) * d, (W.top || 34) + 26, W.H - 40);
    if (W.solids.some(s => solidNear(s, x, y, 16))) continue; const o = { img: dSniff(), x: Math.round(x), y: Math.round(y), r: 0, space: 10, glow: '#ffd84a', gy: 5 }; W.decor.push(o); V.sniff = { x, y, o, t: 0, said: false }; return; }
}
function walkSniffTick() {
  const V = G.walk, S = V.sniff, P = G.P; if (!S || V.phase === 'boss') return; const d = Math.hypot(P.x - S.x, P.y - S.y);
  if (G.time - S.t > 1.8) { S.t = G.time; G.fx.push({ k: 'ring', x: S.x, y: S.y - 3, r: 14, col: '#ffd84a', t: 0, dur: 0.7 }); }
  if (!S.said && d < 110 && G.bori) { S.said = true; bubble(G.bori, tt('play/walk.63'), 1.8); }
  if (d > 15) return; V.sniff = null; G.world.decor = G.world.decor.filter(o => o !== S.o); burst(S.x, S.y - 4, '#ffd84a', 16, 90); sfx('ding');
  const u = Math.random(), one = () => { V.stamps++; walkStamp(G.pd, 1); saveGame(); };
  if (u < 0.32) { one(); toast(tt('play/walk.64'), 'lvl'); }
  else if (u < 0.6) { const h = Math.round(G.st.hp * 0.3); P.hp = Math.min(G.st.hp, P.hp + h); addText(P.x, P.y - 28, '+' + h, 'heal'); toast(tt('play/walk.65'), 'lvl'); }
  else if (u < 0.85) { V.clover = 1; toast(tt('play/walk.66'), 'lvl'); }
  else { one(); bubble(P, tt('play/walk.67'), 1.8); toast(tt('play/walk.68'), 'lvl'); }
}

// ---------- 쓰러짐 · 끝 ----------
/** 산책 물통: 한 번 다시 일어남 (zone.js playerDie) */
export function walkRevive() {
  const V = G.walk, P = G.P; if (!V || V.life || !walkMods(V.snacks).life) return false;
  V.life = 1; P.hp = Math.round(G.st.hp * 0.6); P.inv = 2.5; P.kbx = P.kby = 0; G.fx.push({ k: 'ring', x: P.x, y: P.y - 8, r: 50, col: '#7ec8ff', t: 0, dur: 0.6 }); sfx('lvl'); word(P.x, P.y - 34, tt('play/walk.69'), '#7ec8ff', 1.6); toast(tt('play/walk.70'), 'lvl'); return true;
}
export function walkEnd(win, why) {
  const V = G.walk; if (!V || V.over) return; V.over = true; INP.atk = false; G.state = 'walkEnd'; G.boss = null; G.projs = []; for (const o of G.enemies) if (!o.dead) { o.dead = true; o.deadT = 0.25; }
  const pd = G.pd, d = walkOf(pd), n = V.path.length;
  if (win) { const plus = WALK.finish + walkMods(V.snacks).stamp; V.stamps += plus; walkStamp(pd, plus); d.clr++; }
  const s = walkStones(n, win), g = dailyGold(pd) * (n + (win ? 3 : 0)), x = Math.round((pd.lv >= MAX_LV ? awkNeed(pd.aw || 0) * 0.3 : xpNeed(pd.lv) * 0.8) * (win ? 1 : n * 0.12));
  pd.stones = (pd.stones || 0) + s; pd.gold += g; if (x) gainXp(x); saveGame(); sfx(win ? 'lvl' : 'warn'); playBgm(mus('walk'));
  $('#walkResT').textContent = win ? tt('play/walk.71') : why || tt('play/walk.72');
  $('#walkResS').innerHTML = `<div class="wkpaws">${Array.from({ length: WALK.segs }, (_, i) => `<i class="${i < n ? 'on' : ''}">${icImg('paw')}<small>${i < n ? PLACE(V.path[i]).name.split(' ').pop() : '·'}</small></i>`).join('')}</div>`
    + tt('play/walk.73', { v1: stampIc(), stamps: V.stamps, v2: d.st.toLocaleString() }) + rewardCards([{ kind: 'stones', amount: s }, { kind: 'gold', amount: g }, { kind: 'xp', amount: x }])
    + (V.snacks.length ? tt('play/walk.29', { v1: snackRow(V.snacks) }) : '') + `<p class="wksay">${win ? choice([tt('play/walk.74'), tt('play/walk.75'), tt('play/walk.76'), tt('play/walk.77')]) : choice([tt('play/walk.78'), tt('play/walk.79'), tt('play/walk.80')])} <small>${fmtTime(V.t)}</small></p>`;
  const left = walkLeft(pd), b = /** @type {HTMLButtonElement} */ ($('#walkRes [data-wr="again"]')); b.hidden = !left; b.textContent = tt('play/walk.81', { left });
  setTimeout(() => { if (G.walk === V) $('#walkRes').hidden = false; }, win ? 700 : 500);
}
function walkResAct(a) {
  $('#walkRes').hidden = true; G.walk = null; G.enemies = []; G.boss = null; G.bori = null; showHUD(false);
  if (a === 'again') walkGo(); else if (a === 'shop') { G.P = null; calcStats(); G.state = 'walkLobby'; WKUI.tab = 'shop'; walkRender(); $('#walk').hidden = false; } else showTitle();
}

// ---------- 화면에 보일 글 (ui/hud.js) ----------
export const walkHud = () => { const V = G.walk; return { zone: tt('play/walk.82', { name: PLACE(V.place).name }), quest: V.phase === 'boss' ? tt('play/walk.83') : V.phase === 'go' ? tt('play/walk.84', { v1: V.seg + 1, segs: WALK.segs, v2: Math.max(0, V.goal - V.kills) }) : tt('play/walk.85', { v1: V.seg + 1, segs: WALK.segs, stamps: V.stamps }), snacks: V.snacks.length ? snackRow(V.snacks) : '' }; };
export function walkBoot() {
  if (FORCE_EASY) return;
  $('#walk').addEventListener('click', e => { const b = /** @type {HTMLButtonElement} */ (/** @type {HTMLElement} */ (e.target).closest('[data-wk]')); if (!b || b.disabled) return; const a = b.dataset.wk, v = b.dataset.v;
    if (a === 'close') { $('#walk').hidden = true; sfx('select'); showTitle(); } else if (a === 'tab') { WKUI.tab = v; sfx('select'); walkRender(); $('#walkBody').scrollTop = 0; } else if (a === 'go') walkGo(); else if (a === 'dg') { WKUI.dg = v; sfx('select'); walkRender(); } else if (a === 'buy') walkBuy(v); else if (a === 'stone') walkBuyStone(); });
  const pick = id => { if (performance.now() < WKUI.lockT || G.state !== 'walkPick') return; const f = WKUI.acts[id]; if (f) { WKUI.acts = {}; f(); } };
  $('#walkPick').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-wp]'); if (b) pick(b.getAttribute('data-wp')); });
  window.addEventListener('keydown', e => { if (G.state === 'walkPick' && /^[1-4]$/.test(e.key)) { const b = document.querySelectorAll('#walkPick [data-wp]')[+e.key - 1]; if (b) pick(b.getAttribute('data-wp')); } });
  $('#walkRes').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-wr]'); if (b) walkResAct(b.getAttribute('data-wr')); });
}
