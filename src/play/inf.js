// ===================== 사냥터 — 진행 (규칙은 core/hunt.js · 고르는 창은 ui/hunt.js) =====================
// 12/25: 예전 「무한던전 · 에버랜드 할로윈파티」 한 곳 → 깬 스테이지 41곳이 모두 사냥터. 출구 없이 계속 몰려오고, 40마리마다 한 판·5판마다 터줏대감(그 스테이지 보스).
// 얻은 골드·경험치·장비·카드는 그대로 저장. 모험 진행(스테이지·회차)은 안 바뀜. 상태는 G.inf(이름은 예전 그대로 — 여러 곳이 「일반 스테이지 아님」 판정에 씀).
import { $, VH, VW } from '../sys/dom.js';
import { choice, clamp, rand, wpick } from '../core/util.js';
import { playBgm, sfx } from '../sys/audio.js';
import { mus } from '../sys/music.js';
import { MONS, ZONES } from '../core/data.js';
import { chBgm, zoneCh } from '../core/chapter.js';
import { buildWorld } from '../draw/world.js';
import { G } from '../core/state.js';
import { loadGame, saveGame } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { HUNT, huntAdd, huntL, huntLast, huntMode, huntOpen } from '../core/hunt.js';
import { bubble, newBori, newPlayer } from './player.js';
import { giveItem } from './drops.js';
import { spawnEnemy } from './enemies.js';
import { spawnAround } from './zone.js';
import { banner, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { HUNT_NAME } from '../ui/hunt.js';
import { showTitle } from '../ui/lobby.js';
import { dailyAdd } from '../features/daily.js';
import { buddySpawn } from '../net/buddy.js';
import { fmtGold } from '../net/rank.js';
import { tt } from '../sys/i18n.js';

/** 사냥 시작. z = 스테이지 번호, mk = 세기(HUNT_MODES) */
export function startHunt(z, mk) {
  const saved = loadGame(); if (!saved) { toast(tt('play/inf.2'), 'warn'); return; }
  G.pd = saved; const pd = saved, M = huntMode(mk); if (!huntOpen(pd, z)) z = huntLast(pd); const H = pd.hunt = /** @type {NonNullable<SaveData['hunt']>} */ (pd.hunt || {}); H.z = z; H.m = M.k;
  // 몰이는 이 사냥터 최고 기록의 절반부터 (처음부터 다시 올리지 않게)
  G.pvp = null; G.raid = null; G.tower = null; G.dboss = null; G.walk = null; G.plaza = null; G.husUsed = false; G.autoNoFood = false;
  G.inf = { zone: z, c: zoneCh(z), loop: huntL(pd, M.k), mode: M.k, ramp: !!M.ramp, wave: M.ramp ? Math.max(1, Math.floor(((H.b || {})[z] || 0) / 2)) : 1, n: 0, kills: 0, waveKills: 0, gold: pd.gold };
  G.zone = z; G.world = buildWorld(z); const W = G.world;
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = true; G.bossDefeated = false; G.boss = null; G.exitOpen = false; G.spawnT = 0.8; G.ult = null; G.pendingEvent = null;
  G.P = null; calcStats(); G.P = newPlayer(W.start.x, W.start.y); G.P.fy = -1; G.P.dir = 'up';
  G.bori = pd.boriJoined ? newBori(W.start.x + 14, W.start.y + 3) : null; buddySpawn();
  for (let k = 0; k < 8; k++) { const e = spawnAround(wpick(ZONES[z].mons), 120, 240); if (e) e.spawnT = 0; }
  G.cam.x = clamp(G.P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(G.P.y - 12 - VH / 2, 0, Math.max(0, W.H - VH));
  $('#title').hidden = true; G.state = 'play'; playBgm(M.ramp ? mus('party') : chBgm(z)); showHUD(true); saveGame();
  banner(tt('play/inf.3', { n: z + 1, v1: HUNT_NAME[M.k] }), ZONES[z].name, 'stage');
  setTimeout(() => { if (G.inf && G.state === 'play') bubble(G.P, choice([tt('play/inf.6'), tt('play/inf.7'), tt('play/inf.8')]), 1.8); }, 1600);
}
export function infSpawner(dt) {
  const V = G.inf, Z = ZONES[G.zone], L = V.loop;
  const alive = G.enemies.filter(e => !e.dead && !e.boss).length;
  const max = Math.min(28, Z.max * 2 + Math.min(6, 2 * L) + (V.ramp ? Math.floor(V.wave / 2) : 0));
  G.spawnT -= dt;
  if (G.spawnT <= 0 && alive < max) { G.spawnT = Z.spawnInt * 0.45 / (1 + 0.15 * L); spawnAround(wpick(Z.mons)); }
}
/** 단골 도장: 새로 찍히면 강화석 + 알림, 3개째는 사은품 */
function stamp(n = 1) {
  for (const s of huntAdd(G.pd, G.inf.zone, n)) {
    banner(tt('play/inf.14', { star: s.star }), ZONES[G.inf.zone].name, 'lvl'); toast(tt('play/inf.15', { v1: s.stone.toLocaleString(), v2: Math.round(HUNT.drop * s.star * 100) }), 'lvl'); sfx('lvl');
    if (s.gift) giveItem(s.gift); calcStats(); saveGame();
  }
}
export function infKill(e) {
  const V = G.inf, pd = G.pd; V.kills++; stamp();
  if (e.boss) { G.boss = null; banner(tt('play/inf.9'), e.m.name, 'clear'); sfx('lvl'); return; }
  if (++V.waveKills < HUNT.wave) return;
  V.waveKills = 0; V.n++; dailyAdd('wave');
  if (V.ramp) { V.wave++; const H = pd.hunt = /** @type {NonNullable<SaveData['hunt']>} */ (pd.hunt || {}), B = H.b = H.b || {}; B[V.zone] = Math.max(B[V.zone] || 0, V.wave); pd.infBest = Math.max(pd.infBest || 0, V.wave); }
  if (V.n % HUNT.bossEvery === 0) {
    const W = G.world, P = G.P, Z = ZONES[G.zone], a = rand(0, 6.28); const b = spawnEnemy(Z.boss, clamp(P.x + Math.cos(a) * 120, 60, W.W - 60), clamp(P.y + Math.sin(a) * 120, Math.max(120, (W.top || 34) + 70), W.H - 80));
    b.spawnT = 1.3; G.boss = b; G.husUsed = false; banner(tt('play/inf.10'), MONS[Z.boss].name, 'boss'); sfx('boss'); G.shake = 6;
  } else if (V.ramp) { banner(tt('play/inf.11', { wave: V.wave }), '', 'stage'); sfx('ding'); }
  saveGame();
}
/** 몰이: 단계마다 몬스터 체력 +12%·공격 +6%, 골드·경험치 +6%. 다른 세기는 늘 그대로 */
export const infWaveMul = () => { const w = G.inf && G.inf.ramp ? G.inf.wave - 1 : 0; const r = 1 + 0.06 * w; return G.inf ? { hp: 1 + 0.12 * w, atk: 1 + 0.06 * w, xp: r * HUNT.xp, gold: r * HUNT.gold } : { hp: 1, atk: 1, xp: 1, gold: 1 }; };
/** 몰이 중에 쓰러지면 조금 물러남 → 내 세기에 맞는 단계에서 계속 돌게 */
export function infFall() { const V = G.inf; if (!V || !V.ramp || V.wave <= 1) return; const w = Math.max(1, Math.floor(V.wave * 0.9) - 2); toast(tt('play/inf.16', { n: V.wave - w }), 'sub'); V.wave = w; V.waveKills = 0; }
export function infLeave() {
  const V = G.inf; if (!V) return; saveGame(); const got = Math.max(0, G.pd.gold - V.gold); G.inf = null; $('#menu').hidden = true; showTitle();
  toast(V.kills ? tt('play/inf.12', { v1: V.kills.toLocaleString(), v2: fmtGold(got) }) : tt('play/inf.17'), 'sub');
}
