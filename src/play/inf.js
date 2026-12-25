// ===================== 무한던전 · 에버랜드: 할로윈파티 =====================
// 지금까지 깬 가장 높은 스테이지·회차의 몬스터가 끝없이 몰려옴. 얻은 골드·경험치·장비·강화는 그대로 저장.



import { $, VH, VW } from '../sys/dom.js';
import { choice, clamp, mulberry, rand, wpick } from '../core/util.js';
import { rowsToCanvas } from '../draw/sprite.js';
import { playBgm, sfx } from '../sys/audio.js';
import { mus } from '../sys/music.js';
import { ZONES } from '../core/data.js';
import { CH1_N, CH_Z0, chKey, chKeys, chOpen, zoneL } from '../core/chapter.js';
import { buildWorld, solidNear } from '../draw/world.js';
import { G } from '../core/state.js';
import { loadGame, saveGame } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { bubble, newBori, newPlayer } from './player.js';
import { loopEff } from '../core/loop.js';
import { spawnEnemy } from './enemies.js';
import { spawnAround } from './zone.js';
import { banner, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { showTitle } from '../ui/lobby.js';
import { dailyAdd } from '../features/daily.js';
import { buddySpawn } from '../net/buddy.js';
import { tt } from '../sys/i18n.js';

export const INF_WAVE_KILLS = 40;
/** 할로윈파티 기준 (11/28 사용자 요청 「1장만 보지 말고 전체로」): 맵·몬스터는 1장 진행 위치(에버랜드),
 *  난이도 단계는 1~4장 중 지금 가장 어려운 곳 — 장마다 진행 중인 회차(첫 스테이지에 있으면 마지막으로 깬 회차)의 난이도 zoneL 중 최대 */
export function infBasis(pd) {
  const cl = pd.cleared || 0, z = pd.zone || 0;
  const b = z > 0 ? { zone: z - 1, loop: loopEff(cl), real: cl, c: 1 } : cl > 0 ? { zone: CH1_N - 1, loop: loopEff(cl - 1), real: cl - 1, c: 1 } : { zone: 0, loop: 0, real: 0, c: 1, none: true };
  for (const c of chKeys()) {
    const o = pd[chKey(c)]; if (c === 1 || !o || !chOpen(pd, c)) continue;
    const ccl = o.cleared || 0, mid = (o.zone || CH_Z0[c]) > CH_Z0[c];
    if (!mid && !ccl) continue; // 그 장은 아직 시작 안 함
    const run = mid ? ccl : ccl - 1, L = zoneL(pd, CH_Z0[c]) - loopEff(ccl) + loopEff(run);
    if (L > b.loop) Object.assign(b, { loop: L, real: run, c, none: false });
  }
  return b;
}
const infBasisLabel = b => tt('play/inf.13', { c: b.c, v1: b.real + 1, name: ZONES[b.zone].name, v2: b.none ? tt('play/inf.1') : '' });
const PUMPKIN = [
  "....K1K....",
  "..KKK1KKK..",
  ".K3333333K.",
  "K33A333A33K",
  "K333333333K",
  "K33AAAAA33K",
  "K333A3A333K",
  ".K3333333K.",
  "..KKKKKKK.."];
function halloweenize(W) {
  W.tint = [60, 12, 80, 0.4]; W.glowA = 0.45;
  const img = rowsToCanvas(PUMPKIN), R = mulberry(31337);
  for (let k = 0, n = 0; k < 200 && n < 16; k++) {
    const x = 30 + R() * (W.W - 60), y = 80 + R() * (W.H - 140);
    if (W.solids.some(s => solidNear(s, x, y, 10)) || Math.hypot(x - W.start.x, y - W.start.y) < 40) continue;
    W.decor.push({ img, x: Math.round(x), y: Math.round(y), r: 0, space: 10, glow: '#ff9a3c' }); n++;
  }
}
export function startInfinite() {
  const saved = loadGame(); if (!saved) { toast(tt('play/inf.2'), 'warn'); return; }
  G.pd = saved; const b = infBasis(G.pd), pd = G.pd;
  G.pvp = null; G.husUsed = false; G.inf = { zone: b.zone, c: b.c, loop: b.loop, wave: 1, kills: 0, waveKills: 0 };
  G.zone = b.zone; G.world = buildWorld(b.zone); const W = G.world; halloweenize(W);
  G.enemies = []; G.projs = []; G.fx = []; G.drops = []; G.parts = []; G.texts = []; G.bubbles = [];
  G.zoneKills = 0; G.bossSpawned = true; G.bossDefeated = false; G.boss = null; G.exitOpen = false; G.spawnT = 0.8; G.ult = null; G.pendingEvent = null;
  G.P = null; calcStats(); G.P = newPlayer(W.start.x, W.start.y); G.P.fy = -1; G.P.dir = 'up';
  G.bori = pd.boriJoined ? newBori(W.start.x + 14, W.start.y + 3) : null; buddySpawn();
  for (let k = 0; k < 8; k++) { const e = spawnAround(wpick(ZONES[b.zone].mons), 120, 240); if (e) e.spawnT = 0; }
  G.cam.x = clamp(G.P.x - VW / 2, 0, Math.max(0, W.W - VW)); G.cam.y = clamp(G.P.y - 12 - VH / 2, 0, Math.max(0, W.H - VH));
  $('#title').hidden = true; G.state = 'play'; playBgm(mus('party')); showHUD(true);
  banner(tt('play/inf.3') + infBasisLabel(b), tt('play/inf.4'), 'boss');
  setTimeout(() => { if (G.inf && G.state === 'play') { toast(tt('play/inf.5'), 'lvl'); bubble(G.P, choice([tt('play/inf.6'), tt('play/inf.7'), tt('play/inf.8')]), 1.8); } }, 1600);
}
export function infSpawner(dt) {
  const V = G.inf, Z = ZONES[G.zone], L = V.loop;
  const alive = G.enemies.filter(e => !e.dead && !e.boss).length;
  const max = Math.min(28, Z.max * 2 + Math.min(6, 2 * L) + Math.floor(V.wave / 2));
  G.spawnT -= dt;
  if (G.spawnT <= 0 && alive < max) { G.spawnT = Z.spawnInt * 0.45 / (1 + 0.15 * L); spawnAround(wpick(Z.mons)); }
}
export function infKill(e) {
  const V = G.inf, pd = G.pd; V.kills++;
  if (e.boss) { G.boss = null; banner(`WAVE ${V.wave}`, tt('play/inf.9'), 'stage'); sfx('lvl'); return; }
  if (++V.waveKills >= INF_WAVE_KILLS) {
    V.waveKills = 0; V.wave++; pd.infBest = Math.max(pd.infBest || 0, V.wave); sfx('ding'); dailyAdd('wave');
    if (V.wave % 5 === 0) {
      const W = G.world, P = G.P, a = rand(0, 6.28); const b = spawnEnemy(ZONES[G.zone].boss, clamp(P.x + Math.cos(a) * 120, 60, W.W - 60), clamp(P.y + Math.sin(a) * 120, 120, W.H - 80));
      b.spawnT = 1.3; G.boss = b; G.husUsed = false; banner(`WAVE ${V.wave}`, tt('play/inf.10'), 'boss'); sfx('boss'); G.shake = 6;
    } else banner(tt('play/inf.11'), `WAVE ${V.wave}`, 'stage');
    saveGame();
  }
}
export const infWaveMul = () => G.inf ? { hp: 1 + 0.12 * (G.inf.wave - 1), atk: 1 + 0.06 * (G.inf.wave - 1), rew: 1 + 0.08 * (G.inf.wave - 1) } : { hp: 1, atk: 1, rew: 1 };
export function infLeave() { if (!G.inf) return; saveGame(); G.inf = null; $('#menu').hidden = true; showTitle(); toast(tt('play/inf.12'), 'sub'); }
