// ===================== 보스 타워 (도전 모드) =====================
// 층마다 스테이지 보스 1마리(1~10장 41마리가 차례로) · 제한 시간 60초(12/28 — 90초에서 줄이고 체력도 3분의 2로). 층이 오를수록 강해짐(난이도 단계 = towerL). 다음 층(최고 기록 +1)만 도전, 횟수 제한 없음
// 첫 돌파 보상(RULES.tower): 강화석(층 비례) · 5층마다 자동사냥 30분 · 10층마다 초월 장비 확정 + 강화석 2배 · 30층 한정 헤어. 칭호는 ACH tw10·tw30·tw50



import { souvNight } from '../core/souv.js';
import { $, VH, VW } from '../sys/dom.js';
import { choice, clamp } from '../core/util.js';
import { playBgm, sfx } from '../sys/audio.js';
import { mus } from '../sys/music.js';
import { INP } from '../sys/input.js';
import { MONS, ZONES } from '../core/data.js';
import { RULES } from '../core/rules.js';
import { zoneCh } from '../core/chapter.js';
import { buildWorld } from '../draw/world.js';
import { G } from '../core/state.js';
import { loadGame, saveGame } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { bubble, newBori, newPlayer } from './player.js';
import { loopMul } from '../core/loop.js';
import { spawnEnemy } from './enemies.js';
import { towerAura, towerBest } from '../core/progress.js';
import { banner, fadeTo, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { showTitle } from '../ui/lobby.js';
import { esc } from '../net/pvp.js';
import { AUTO_BETA, autoLeft, autoOff } from './auto.js';
import { rewardCards } from '../net/rank.js';
import { raidBossURL } from '../net/raid.js';
import { buddySpawn } from '../net/buddy.js';
import { achTag } from '../features/achv.js';
import { liftAsk, liftHtml } from './lift.js';
import { applyRewards, rwLabel } from '../features/goal.js';
import { tt } from '../sys/i18n.js';

const TOWER_TIME = 60;
/** 기념품 「고리 달린 랜턴」(12장)이 있으면 2초 더 */
const towerTime = () => TOWER_TIME + (G.pd ? souvNight(G.pd) : 0);
/** 층마다 나오는 보스 = 1장부터 마지막 장까지 스테이지 보스 전부를 순서대로 (12/28 — 예전엔 3장 야구장까지 12마리만 돌았음. 새 장을 만들면 저절로 들어감) */
export const towerBoss = f => ZONES[(f - 1) % ZONES.length].boss;
/** 층 난이도 단계 (회차 난이도와 같은 척도: 1장 n회차 = n-1). 10층까지는 완만하게 */
const towerL = f => f <= 10 ? Math.round(f * 0.7 * 10) / 10 : Math.round((7 + (f - 10) * 1.2) * 10) / 10;
/** 체력은 10층 이후 더 가파르게 (공격은 towerL 로 완만하게 → 한 방에 죽는 대신 딜 검사) */
const towerHpL = f => f <= 10 ? f * 0.7 : 7 + (f - 10) * 2;
/** 보스 기본 능력치는 층 기준으로 통일 (원래 보스마다 체력 차이가 커서). 낮은 층은 조금 약하게 */
const TOWER_REF = { hp: 20000, atk: 85, def: 18 };
const towerK = f => Math.min(1, 0.4 + f * 0.04);
/** 보스 체력 배수 (10층마다 대장 보스) */
const towerHpMul = f => f % 10 === 0 ? 1.6 : 1.3;
/** 200층부터는 층마다 체력이 5%씩 더 곱해짐 (12/28: 스킬 위력을 많이 올린 희수가 한 방에 끝없이 올라가서 — 200층까지는 예전 그대로) */
const TOWER_HARD = { from: 200, hp: 1.05 };
export const towerHp = f => Math.round(TOWER_REF.hp * towerK(f) * (1 + 0.6 * towerHpL(f)) * towerHpMul(f) * TOWER_HARD.hp ** Math.max(0, f - TOWER_HARD.from));
const towerZone = f => (f - 1) % ZONES.length;
/** f층 첫 돌파 보상 */
export function towerReward(f) {
  const R = RULES.tower, big = f % R.big[0] === 0, r = /** @type {[string, any][]} */ ([['stones', (R.st[0] + f * R.st[1]) * (big ? R.big[1] : 1)]]);
  if (f % R.auto[0] === 0) r.push(['auto', R.auto[1]]);
  if (big) r.push(['tr', 1]);
  if (f === 30) r.push(['hair', 'flame']);
  return r;
}
/** run = 「쭉 올라가기」 중 { from 시작 층, n 올라온 층 수, sum 받은 보상, ex 초월 장비 등 } (12/28 게시판 14번 이신모찌 「탑 등반도 다음 층 도전 기능」) */
export const TOWER = { busy: false, run: /** @type {{ from: number, n: number, sum: Record<string, number>, ex: Record<string, number> } | null} */ (null) };

// ---------- 로비 ----------
export function towerOpen() {
  const saved = loadGame(); if (!saved) return;
  if (!(saved.cleared >= 1)) { toast(tt('play/tower.1'), 'warn'); return; }
  G.pd = saved; G.P = null; calcStats(); G.pvp = null; G.raid = null; G.inf = null; G.tower = null;
  $('#title').hidden = true; showHUD(false); G.state = 'towerLobby'; playBgm(mus('duel'));
  towerRender(); $('#tower').hidden = false;
}
function towerRender() {
  const pd = G.pd, best = towerBest(pd), f = best + 1, b = towerBoss(f), m = MONS[b];
  const marks = [5, 10, 20, 30, 40, 50].filter(n => n > best).slice(0, 3);
  const next = marks.map(n => tt('play/tower.20', { n, v1: rwLabel(towerReward(n)), v2: n === 10 ? tt('play/tower.2') + achTag('tw10') : n === 30 ? tt('play/tower.2') + achTag('tw30') : n === 50 ? tt('play/tower.2') + achTag('tw50') : '' })).join('');
  const aura = Math.round(towerAura(pd) * 100), nextAura = (Math.floor(best / 10) + 1) * 10;
  $('#towerBody').innerHTML = tt('play/tower.3', { f, best })
    + tt('play/tower.21', { v1: raidBossURL(b), v2: f % 10 === 0 ? tt('play/tower.4') : '', v3: esc(m.name), v4: Math.round(towerL(f)) + 1, TOWER_TIME: towerTime(), ch: zoneCh(towerZone(f)) })
    + liftHtml(pd)
    + tt('play/tower.23', { aura, nextAura, v1: aura + 1 })
    + tt('play/tower.5', { f, v1: rewardCards(towerReward(f).filter(([k]) => k !== 'tr' && k !== 'hair').map(([kind, amount]) => ({ kind, amount }))) })
    + (towerReward(f).some(([k]) => k === 'tr' || k === 'hair') ? `<p class="twx">+ ${rwLabel(towerReward(f).filter(([k]) => k === 'tr' || k === 'hair'))}</p>` : '')
    + tt('play/tower.6', { f }) + tt('play/tower.25')
    + tt('play/tower.7', { TOWER_TIME: towerTime() })
    + (next ? tt('play/tower.8', { next }) : '');
}
/** 다음 층(최고 기록 + 1) 도전. run = 자동사냥을 켜고 이기면 바로 다음 층, 질 때까지 쭉 */
function towerGo(run) {
  if (TOWER.busy) return; TOWER.busy = true; setTimeout(() => { TOWER.busy = false; }, 800);
  const a = towerBest(G.pd); TOWER.run = run ? { from: a, n: 0, sum: {}, ex: {} } : null; $('#tower').hidden = true; $('#towerRes').hidden = true; towerFloor();
}
function towerFloor() { const f = towerBest(G.pd) + 1; fadeTo(() => { startTower(f); if (TOWER.run && (AUTO_BETA.free || autoLeft() > 0)) G.auto = true; }, tt('play/tower.9', { f })); }
/** 쭉 올라가기가 끝났을 때 모아 둔 보상 (여러 개인 초월 장비는 ×N) */
function runHtml(R) {
  const L = Object.keys(R.ex).map(x => R.ex[x] > 1 ? `${x} ×${R.ex[x]}` : x), more = L.length - 5;
  return tt('play/tower.27', { v1: R.from, v2: R.from + R.n, n: R.n }) + rewardCards(Object.entries(R.sum).map(([kind, amount]) => ({ kind, amount })), true) + (L.length ? `<p class="smsub">${L.slice(0, 5).join('<br>')}${more > 0 ? '<br>' + tt('play/tower.28', { more }) : ''}</p>` : '');
}

// ---------- 전투 ----------
function startTower(f) {
  G.pd = loadGame() || G.pd;
  G.tower = { f, L: towerL(f), t: towerTime(), T: towerTime(), over: false, n: TOWER.run && TOWER.run.n ? TOWER.run.n + 1 : 0 }; G.pvp = null; G.inf = null; G.raid = null; G.husUsed = false;
  G.zone = towerZone(f); G.world = buildWorld(G.zone); const W = G.world;
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = true; G.bossDefeated = false; G.exitOpen = false; G.spawnT = 99; G.ult = null; G.pendingEvent = null;
  G.P = null; calcStats(); G.P = newPlayer(W.start.x, W.start.y); G.P.fy = -1; G.P.dir = 'up';
  G.bori = G.pd.boriJoined ? newBori(W.start.x + 14, W.start.y + 3) : null; buddySpawn();
  const m0 = MONS[towerBoss(f)], e = spawnEnemy(towerBoss(f), W.start.x, W.start.y - 150);
  const LM = loopMul(), k = towerK(f); e.maxHp = towerHp(f); e.hp = e.maxHp;
  e.atk = TOWER_REF.atk * Math.min(1, 0.6 + f * 0.03) * (1 + 0.35 * LM.L); e.def = Math.round(TOWER_REF.def * k + LM.def); e.spawnT = 1.3; e.elite = false;
  if (f % 10 === 0) { e.sc *= 1.2; e.w *= 1.2; e.h *= 1.2; e.r = Math.round(e.r * 1.15); }
  e.m = Object.assign({}, m0, { name: tt('play/tower.22', { f, v1: f % 10 === 0 ? tt('play/tower.10') : '', name: m0.name }), drops: [] }); G.boss = e;
  G.cam.x = clamp(G.P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(G.P.y - 60 - VH / 2, 0, Math.max(0, W.H - VH));
  G.state = 'play'; showHUD(true); playBgm(mus('duel')); banner(tt('play/tower.9', { f }), m0.name, 'boss'); sfx('boss');
  bubble(G.P, choice([tt('play/tower.11'), tt('play/tower.12'), tt('play/tower.13')]), 1.6);
}
export function towerUpdate(dt) {
  const V = G.tower; if (!V || V.over || G.state !== 'play') return;
  V.t -= dt; if (V.t <= 0) { V.t = 0; towerEnd(false, tt('play/tower.14')); }
}
export function towerEnd(win, why) {
  const V = G.tower; if (!V || V.over) return; V.over = true; TOWER.busy = false; INP.atk = false; if (typeof autoOff === 'function') autoOff();
  const pd = G.pd, f = V.f, used = Math.round((V.T || TOWER_TIME) - V.t), R = TOWER.run;
  let body = '';
  if (win) {
    G.state = 'towerEnd'; G.boss = null; for (const o of G.enemies) if (!o.dead) { o.dead = true; o.deadT = 0.25; } G.projs = [];
    const first = f > towerBest(pd); pd.tower = Object.assign({}, pd.tower || {}, { best: Math.max(towerBest(pd), f) });
    if (first) { const r = applyRewards(pd, towerReward(f)); if (R) { for (const c of r.cards) R.sum[c.kind] = (R.sum[c.kind] || 0) + c.amount; for (const x of r.extra) R.ex[x] = (R.ex[x] || 0) + 1; } body = (r.extra.length ? `<p class="smsub">${r.extra.join('<br>')}</p>` : '') + rewardCards(r.cards, true);
      if (f % 10 === 0) { calcStats(); body = tt('play/tower.24', { v1: Math.round(towerAura(pd) * 100) }) + body; } }
    sfx('lvl'); G.shake = 6; saveGame();
    if (R) { R.n++; banner(tt('play/tower.26', { n: R.n }), tt('play/tower.15', { f }), 'boss'); setTimeout(() => { if (TOWER.run === R && G.state === 'towerEnd') towerFloor(); }, 800); return; }
    $('#towerResT').innerHTML = tt('play/tower.15', { f });
    $('#towerResS').innerHTML = tt('play/tower.16', { used, body });
  } else {
    G.state = 'towerEnd'; saveGame();
    const hp = G.boss && !G.boss.dead ? Math.max(0, G.boss.hp / G.boss.maxHp) : 0;
    $('#towerResT').textContent = why;
    $('#towerResS').innerHTML = (R && R.n ? runHtml(R) : '') + tt('play/tower.17', { f, v1: Math.ceil(hp * 100) }); TOWER.run = null;
  }
  $('#towerRes').querySelector('[data-tr="next"]').textContent = win ? tt('play/tower.18', { v1: f + 1 }) : tt('play/tower.19');
  setTimeout(() => { $('#towerRes').hidden = false; }, win ? 900 : 300);
}
/** 싸우지 않고 결과 창만 (100층 스킵권, play/lift.js) */
export function towerResult(title, body, next) { G.state = 'towerEnd'; $('#towerResT').textContent = title; $('#towerResS').innerHTML = body; $('#towerRes').querySelector('[data-tr="next"]').textContent = tt('play/tower.18', { v1: next }); $('#towerRes').hidden = false; }
function towerResAct(a) {
  $('#towerRes').hidden = true; G.tower = null; G.enemies = []; G.boss = null; G.bori = null; showHUD(false);
  if (a === 'next' || a === 'run') towerGo(a === 'run');
  else if (a === 'lobby') { G.state = 'towerLobby'; towerRender(); $('#tower').hidden = false; playBgm(mus('duel')); }
  else showTitle();
}
export function towerBoot() {
  if (FORCE_EASY) return;
  $('#tower').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-tw]'); if (!b) return; const a = b.getAttribute('data-tw');
    if (a === 'go' || a === 'run') towerGo(a === 'run'); else if (a === 'lift') liftAsk(); else if (a === 'close') { $('#tower').hidden = true; showTitle(); } });
  $('#towerRes').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-tr]'); if (b) towerResAct(b.getAttribute('data-tr')); });
}
