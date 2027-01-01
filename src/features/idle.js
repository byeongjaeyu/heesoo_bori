// ===================== 방치 보상 =====================
// 게임을 안 하는 동안(타이틀·창 닫힘) 희수와 보리가 알아서 사냥한 몫. 최대 12시간, 10분부터 받기.
// 기준: 지금 스테이지·회차 몬스터를 시간당 IDLE_KPH 마리 (엔드급 자동사냥 약 4,000마리의 7~8%)



import { boostAway } from '../core/boost.js';
import { ICONS } from '../draw/sprites.js';
import { $ } from '../sys/dom.js';
import { iconURL } from '../draw/sprite.js';
import { audioInit, sfx } from '../sys/audio.js';
import { MONS, ZONES, awkNeed, xpNeed } from '../core/data.js';
import { realZone, zoneL } from '../core/chapter.js';
import { taleNow } from '../core/diff.js';
import { G } from '../core/state.js';
import { loadGame, saveGame } from '../core/save.js';
import { LM_GOLD, LM_XP } from '../core/loop.js';
import { MAX_LV } from '../core/progress.js';
import { toast } from '../ui/dialog.js';
import { AUTO_BETA, autoKph, autoLeft, mmss } from '../play/auto.js';
import { gainXp } from '../core/progress.js';
import { calcStats } from '../core/items.js';
import { dailyAdd } from './daily.js';
import { clamp } from '../core/util.js';
import { RULES } from '../core/rules.js';
import { TITLE_PD, showTitle } from '../ui/lobby.js';
import { PXI, rewardCards, seasonModalShow, setSmNext } from '../net/rank.js';
import { GUIDE_DONE } from './guide.js';
import { cardAway } from '../core/card.js';
import { huntAdd } from '../core/hunt.js';
import { giveItem } from '../play/drops.js';
import { tt } from '../sys/i18n.js';

const IDLE_MAX = 12 * 3600, IDLE_MIN = 600, IDLE_KPH = 300, IDLE_STONE = 0.03;
ICONS.chest = ['..KKKKKKK..', '.KDDDDDDDK.', 'KDdDDDDDdDK', 'KKKKKAKKKKK', 'KDDDKAKDDDK', 'KDdDKKKDdDK', 'KDDDDDDDDDK', 'KDdDDDDDdDK', 'KKKKKKKKKKK'];
/** 첫 걸음 가이드를 끝내야 쌓임 (Lv1로 만들어 두고 며칠 뒤 열면 12시간치를 받아 초반을 건너뛰던 문제, 11/23).
 * 가이드는 플레이 중에 끝나고 플레이 중엔 saveGame이 idleT를 계속 지금으로 갱신 → 끝낸 순간부터 쌓임 */
const idleOn = pd => !!pd && (pd.guide || 0) >= GUIDE_DONE;
/** 쌓인 방치 시간(초). 시계를 뒤로 돌리면 0 */
const idleSec = pd => !idleOn(pd) || !pd.idleT ? 0 : Math.max(0, Math.min(IDLE_MAX, (Date.now() - pd.idleT) / 1000));
/** 방치 보상 계산 (G.pd 를 건드리지 않음) */
function idleCalc(pd, sec, kph = IDLE_KPH, z = realZone(pd), stone = IDLE_STONE, L0 = -1) {
  const Z = ZONES[z], L = L0 >= 0 ? L0 : zoneL(pd, z);
  let w = 0, xp = 0, gold = 0; for (const [id, nn] of Z.mons) { const m = MONS[id], n = Number(nn); w += n; xp += m.xp * n; gold += (m.gold[0] + m.gold[1]) / 2 * n; }
  const kills = Math.floor(sec / 3600 * kph), goldMul = 1 + 0.15 * ((pd.skills || {}).shop || 0);
  return { kills, xp: Math.round(kills * xp / w * (1 + LM_XP * L)), gold: Math.round(kills * gold / w * goldMul * (1 + LM_GOLD * L)), stones: Math.floor(kills * stone) };
}
/** 경험치를 세이브에 반영 (전투 연출 없이). 오른 레벨·각성 수 반환 */
function idleXp(pd, x) {
  let lv = 0, aw = 0;
  if (pd.lv < MAX_LV) { pd.xp += x; x = 0; while (pd.lv < MAX_LV && pd.xp >= xpNeed(pd.lv)) { pd.xp -= xpNeed(pd.lv); pd.lv++; pd.sp++; lv++; } if (pd.lv >= MAX_LV) { x = pd.xp; pd.xp = 0; } }
  if (pd.lv >= MAX_LV && x > 0) { pd.aw = pd.aw || 0; pd.ap = pd.ap || 0; pd.xp += x; while (pd.xp >= awkNeed(pd.aw)) { pd.xp -= awkNeed(pd.aw); pd.aw++; pd.ap++; aw++; } }
  return { lv, aw };
}
const idleLabel = s => s >= IDLE_MAX ? tt('features/idle.1') : tt('features/idle.2', { v1: Math.floor(s / 3600), v2: Math.floor(s % 3600 / 60) });
export function idleTileHtml(pd) {
  const s = idleSec(pd), ok = s >= IDLE_MIN, on = idleOn(pd);
  return tt('features/idle.13', { v1: ok ? ' ready' : '', v2: s >= IDLE_MAX ? ' full' : '', v3: iconURL('px_chest', ICONS.chest), v4: ok ? idleLabel(s) : on ? tt('features/idle.3') : tt('features/idle.4'), v5: ok ? tt('features/idle.14') : on ? tt('features/idle.6') : tt('features/idle.7'), v6: ok ? `<i class="tget">${tt('features/idle.5')}</i>` : '<i class="tget off">›</i>' });
}
/** 받을 수 있으면(10분 이상) 세이브에 반영하고 받은 양을 돌려줌, 아니면 null */
export function idleTake(pd) {
  const s = idleSec(pd); if (s < IDLE_MIN) return null;
  const r = idleCalc(pd, s); pd.gold += r.gold; pd.stones = (pd.stones || 0) + r.stones; pd.stats.kills += r.kills; const up = idleXp(pd, r.xp); pd.idleT = Date.now();
  return { r, up, s };
}
export const idleReady = pd => idleSec(pd) >= IDLE_MIN;
export function idleClaim() {
  const pd = loadGame(); if (!pd || G.state !== 'title') return;
  if (!idleOn(pd)) { toast(tt('features/idle.8'), 'sub'); return; }
  const s = idleSec(pd); if (s < IDLE_MIN) { toast(tt('features/idle.9'), 'sub'); return; }
  const { r, up } = idleTake(pd);
  G.pd = pd; saveGame(); sfx('lvl');
  const extra = [up.lv ? tt('features/idle.10', { lv: up.lv }) : '', up.aw ? tt('features/idle.11', { aw: up.aw }) : ''].filter(Boolean).join(' · ');
  $('#seasonModalBody').innerHTML = tt('features/idle.12', { v1: PXI('chest'), v2: idleLabel(s), v3: r.kills.toLocaleString(), v4: extra ? '<br><b>' + extra + '</b>' : '' })
    + rewardCards([{ kind: 'gold', amount: r.gold }, { kind: 'xp', amount: r.xp }, { kind: 'stones', amount: r.stones }], true) + '</div>';
  setSmNext(() => showTitle()); seasonModalShow();
}
export function idleBoot() {
  if (FORCE_EASY) return;
  setTimeout(awayLobby, 900);
  setInterval(() => { try { if (G.state === 'title' && $('#tIdle') && !$('#title').hidden) { const pd = TITLE_PD; if (pd) { const box = document.createElement('div'); box.innerHTML = idleTileHtml(pd); $('#tIdle').replaceWith(box.firstChild); $('#tIdle').onclick = () => { audioInit(); idleClaim(); }; } } } catch (e) { } }, 20000);
}

// ===================== 화면 꺼진 동안 자동사냥 (12/1 사용자 「화면 멈춰도 자동사냥 돌아가게」) =====================
// 브라우저는 화면이 꺼지거나 다른 앱으로 가면 게임을 멈춤 → 멈춘 시간만큼 「그동안 자동사냥 했을 몫」을 돌아왔을 때 한 번에 줌.
// 몫 = 멈추기 전 최근 약 10분의 실제 처치 속도(autoKph, 시간당 300~6,000마리로 자름)로 지금 스테이지 몬스터를 잡은 셈 — 골드·경험치·강화석(처치당 0.05)·처치 수(일일 미션 포함). 장비 드롭은 없음. 최대 12시간.
// 골드·강화석은 서버 세이브 검사 한도의 80%까지.
// 화면이 돌아오면 게임 안에서 바로(awayEnd), 그 사이 앱이 꺼졌으면 다음에 로비에서(awayLobby). 받은 뒤엔 방치 보상 시간(idleT)을 지금으로 — 같은 시간을 두 번 안 받게.
// 베타가 끝나 자동사냥 시간이 유료면(AUTO_BETA.free = false) 남은 자동사냥 시간만큼만, 그만큼 깎음.
export const AWAY_MIN = 30, AWAY_STONE = 0.05, AWAY_KPH = [300, 6000];
/** 화면을 끌 때 자동사냥을 이어 받을 수 있는 상태인지: 일반 스테이지에서 자동사냥 중 (PvP·월드 보스·타워·광장 제외 — 사냥터는 됨, 12/25) */
export const awayOk = () => (G.state === 'play' || G.state === 'menu') && !!G.auto && !!G.P && !!G.pd && !G.pvp && !G.raid && !G.tower && !G.dboss && !G.walk && !G.plaza && !taleNow();
export function awayStart() {
  const t = Date.now(), kph = Math.round(clamp(autoKph() || 600, AWAY_KPH[0], AWAY_KPH[1]));
  const h = G.inf ? { h: G.inf.loop } : {}; // 사냥터에서 껐으면 그 세기로
  G.away = { t, sim: 0, kph, z: G.zone, ...h }; G.pd.autoAway = { t, kph, z: G.zone, ...h }; saveGame();
}
/** 남은 자동사냥 시간만큼 줄이고 실제로 쓴 초를 돌려줌 */
function awayUse(pd, sec) {
  if (AUTO_BETA.free) return sec;
  const left = autoLeft(); sec = Math.min(sec, left); let s = sec; const a = Math.min(pd.auto.left, s); pd.auto.left -= a; s -= a; pd.autoBonus = Math.max(0, (pd.autoBonus || 0) - s); return sec;
}
/** 화면 꺼진 동안 자동사냥 골드 한 번 최대 (서버 한도와 따로 — 12/24 서버 한도를 올릴 때 이 값은 그대로 둠) */
const AWAY_GOLD = 40000000, AWAY_AW = 24; // 각성도 한 번에 24단계까지
function awayGrant(pd, sec, kph, z, inGame, h = -1) {
  sec = awayUse(pd, Math.min(IDLE_MAX, sec)); const r = idleCalc(pd, sec, kph, ZONES[z] ? z : realZone(pd), AWAY_STONE, h);
  r.xp = Math.round(r.xp * boostAway(pd, 'x', sec)); r.gold = Math.round(r.gold * boostAway(pd, 'g', sec)); // 켜 둔 부스터 (젤리 상점)
  // 골드는 한 번에 AWAY_GOLD 까지. 각성은 AWAY_AW, 강화석은 서버 세이브 검사 한도(RULES.save 기본값)의 80%를 넘지 않게 — 넘으면 세이브가 거절돼서 통째로 되돌아감
  r.gold = Math.min(r.gold, AWAY_GOLD); r.stones = Math.min(r.stones, Math.floor(RULES.save.stones[0] * 0.8));
  if (pd.lv >= MAX_LV) { let cap = -(pd.xp || 0); for (let i = 0; i < AWAY_AW; i++) cap += awkNeed((pd.aw || 0) + i); r.xp = Math.max(0, Math.min(r.xp, cap)); } // 각성도 한도 80%까지
  pd.gold += r.gold; pd.stones = (pd.stones || 0) + r.stones; pd.stats.kills = (pd.stats.kills || 0) + r.kills; dailyAdd('kill', r.kills);
  if (h >= 0 && ZONES[z]) for (const s of huntAdd(pd, z, r.kills)) { r.stamp = s.star; if (s.gift) giveItem(s.gift); } // 단골 도장도 쌓임
  r.cards = cardAway(pd, ZONES[z] ? z : realZone(pd), r.kills); // 몬스터 카드 (화면 꺼진 몫은 절반)
  const up = inGame ? (gainXp(r.xp), null) : idleXp(pd, r.xp); pd.idleT = Date.now(); delete pd.autoAway;
  return { r, up, sec };
}
const awayLabel = s => s >= 3600 ? tt('features/idle.2', { v1: Math.floor(s / 3600), v2: Math.floor(s % 3600 / 60) }) : Math.max(1, Math.round(s / 60)) + tt('features/idle.15');
/** 그동안 나온 몬스터 카드 한 줄 */
const cardsTxt = r => { const n = (r.cards || []).reduce((a, c) => a + c.got, 0), g = (r.cards || []).reduce((a, c) => a + c.gain, 0); return n ? tt('features/idle.20', { n, v1: g > 0 ? tt('features/idle.19', { v1: Math.round(g * 100) / 100 }) : '' }) : ''; };
/** 화면이 돌아왔을 때 (게임 안) */
export function awayEnd() {
  const A = G.away; G.away = null; const pd = G.pd; if (!A || !pd) return;
  const sec = (Date.now() - A.t) / 1000 - A.sim; delete pd.autoAway;
  if (sec < AWAY_MIN || !G.auto || (G.state !== 'play' && G.state !== 'menu')) { saveGame(); return; }
  const { r, sec: used } = awayGrant(pd, sec, A.kph, A.z, true, A.h); calcStats(); saveGame();
  if (!r.kills) { if (!AUTO_BETA.free) toast(tt('features/idle.16'), 'sub'); return; }
  sfx('lvl'); toast(tt('features/idle.17', { v1: awayLabel(used), v2: r.kills.toLocaleString(), v3: r.gold.toLocaleString(), v4: r.xp.toLocaleString(), v5: r.stones.toLocaleString() }) + cardsTxt(r), 'lvl');
}
/** 화면이 꺼진 채 앱이 닫혔다가 다시 켰을 때 (로비) */
export function awayLobby() {
  if (FORCE_EASY || G.state !== 'title') return; const pd = loadGame(); if (!pd || !pd.autoAway) return;
  const A = pd.autoAway, sec = (Date.now() - A.t) / 1000; G.pd = pd;
  if (sec < AWAY_MIN) { delete pd.autoAway; saveGame(); return; }
  const { r, up, sec: used } = awayGrant(pd, sec, A.kph, A.z, false, A.h); saveGame();
  if (!r.kills) return; sfx('lvl');
  const extra = [up && up.lv ? tt('features/idle.10', { lv: up.lv }) : '', up && up.aw ? tt('features/idle.11', { aw: up.aw }) : ''].filter(Boolean).join(' · ');
  $('#seasonModalBody').innerHTML = tt('features/idle.18', { v1: PXI('chest'), v2: awayLabel(used), v3: r.kills.toLocaleString(), v4: (extra ? '<br><b>' + extra + '</b>' : '') + (cardsTxt(r) ? '<br><b>' + cardsTxt(r).replace(' · ', '') + '</b>' : '') })
    + rewardCards([{ kind: 'gold', amount: r.gold }, { kind: 'xp', amount: r.xp }, { kind: 'stones', amount: r.stones }], true) + '</div>';
  setSmNext(() => showTitle()); seasonModalShow();
}
