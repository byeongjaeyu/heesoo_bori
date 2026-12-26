// ===================== 보리 산책 — 규칙 (12/22 사용자 「일 2회 정도 가능한 컨텐츠」 → 「보리산책 한번 잘 넣어봐」) =====================
// 하루 2번(한국 날짜), 한 번에 5구간(4~5분). 구간마다 갈림길(공원·시장·강변) → 간식 고르기 → 몬스터 몰아내기 → … 마지막 구간엔 동네 대장.
// 간식 효과는 그 산책에서만. 몬스터 세기는 「지금 내 세기」에 맞춰져서(walkEst) 누구나 해볼 만함. 산책 도장을 모아 원하는 보스 던전 장비로 교환(확률 1%·4%의 다른 길).
// 여기는 표·계산만(화면 없음), 진행은 play/walk.js, 몬스터·배경·대장 패턴은 chapters/walk9.js(regWalk).

import { clamp, todayKey } from './util.js';
import { ITEMS, MONS } from './data.js';
import { DUNGEONS } from './chapter.js';
import { G } from './state.js';
import { trUsed } from './trait.js';
import { tt } from '../sys/i18n.js';

/** 산책 숫자 한 곳: 하루 횟수·구간 수·구간별 몰아낼 마리 수·몬스터 체력(내 초당 피해 × 초)·한 대 피해(최대 HP 비율) */
export const WALK = {
  tries: 2, segs: 5, goal: [24, 28, 32, 35, 24], max: [8, 9, 10, 11, 9],
  hp: [0.4, 0.5, 0.62, 0.78, 0.95], pct: [0.034, 0.04, 0.047, 0.054, 0.062],
  elite: 5, boss: { sec: 40, pct: 0.068 },
  finish: 3, rest: 0.2, // 끝까지 걸으면 도장 +3 · 구간을 지나면 HP 20% 회복
  stoneSt: 10, stoneN: 300, // 도장 10개 = 강화석 300개
  legSt: 60, legStep: 10, mythK: 2.5 // 던전 장비 값: 전설 60 + 던전 순서마다 10, 신화는 그 2.5배
};
/** 산책에 등록된 장소·배경·대장 패턴 (chapters/walk9.js 가 regWalk 로 채움) */
export const WALK_DEF = /** @type {{ places: Record<string, any>, themes: Record<string, any>, ai: Record<string, Function> }} */ ({ places: {}, themes: {}, ai: {} });
export function regWalk(def) { Object.assign(MONS, def.mons); Object.assign(WALK_DEF.places, def.places); Object.assign(WALK_DEF.themes, def.themes); Object.assign(WALK_DEF.ai, def.ai); }

/** 간식 14가지. up/down = 카드에 초록·빨강으로 보이는 효과 글, m = 효과(곱하기 atk·taken·bori·cd·spd / 더하기 나머지), max = 겹쳐 먹을 수 있는 수
 * @type {Record<string, { name: string, up: string, down?: string, m: Record<string, number>, max: number }>} */
export const SNACKS = {
  jerky: { name: tt('core/walk.1'), up: tt('core/walk.2'), m: { bori: 2.5 }, max: 3 },
  gum: { name: tt('core/walk.3'), up: tt('core/walk.4'), m: { bcd: 1, bori: 1.3 }, max: 2 },
  spicy: { name: tt('core/walk.5'), up: tt('core/walk.6'), down: tt('core/walk.7'), m: { atk: 2, taken: 1.7 }, max: 2 },
  sweet: { name: tt('core/walk.8'), up: tt('core/walk.9'), m: { taken: 0.7 }, max: 3 },
  ame: { name: tt('core/walk.10'), up: tt('core/walk.11'), m: { aspd: 0.35 }, max: 3 },
  tang: { name: tt('core/walk.12'), up: tt('core/walk.13'), m: { crit: 0.2, critMul: 0.4 }, max: 3 },
  bung: { name: tt('core/walk.14'), up: tt('core/walk.15'), m: { cd: 0.7 }, max: 2 },
  hott: { name: tt('core/walk.16'), up: tt('core/walk.17'), m: { regen: 0.03 }, max: 3 },
  odeng: { name: tt('core/walk.18'), up: tt('core/walk.19'), m: { taken: 0.9, heal: 1 }, max: 3 },
  cotton: { name: tt('core/walk.20'), up: tt('core/walk.21'), m: { spd: 1.25, dodge: 0.15 }, max: 2 },
  corn: { name: tt('core/walk.22'), up: tt('core/walk.23'), m: { pop: 1.6 }, max: 3 },
  nut: { name: tt('core/walk.24'), up: tt('core/walk.25'), m: { boss: 0.5 }, max: 3 },
  sikhye: { name: tt('core/walk.26'), up: tt('core/walk.27'), m: { mp: 1, atk: 1.15 }, max: 1 },
  bottle: { name: tt('core/walk.28'), up: tt('core/walk.29'), m: { life: 1 }, max: 1 },
  dal: { name: tt('core/walk.30'), up: tt('core/walk.31'), down: tt('core/walk.32'), m: { stamp: 3 }, max: 2 }
};
export const SNACK_IC = /** @type {Record<string, string>} */ ({ corn: 'popcorn' });
/** 간식 아이콘 이름 (ICONS) */
export const snackIcon = id => SNACK_IC[id] || 'sn_' + id;
const SN_MUL = { atk: 1, taken: 1, bori: 1, cd: 1, spd: 1 };
/** 먹은 간식 효과를 한데 모음 */
export function walkMods(list) {
  const m = /** @type {Record<string, number>} */ ({ atk: 1, taken: 1, bori: 1, cd: 1, spd: 1, aspd: 0, crit: 0, critMul: 0, regen: 0, dodge: 0, pop: 0, boss: 0, bcd: 0, mp: 0, life: 0, stamp: 0 });
  for (const id of list || []) { const s = SNACKS[id]; if (s) for (const k in s.m) { if (k === 'heal') continue; if (k in SN_MUL) m[k] *= s.m[k]; else m[k] += s.m[k]; } }
  return m;
}
/** 고를 간식 n개 (이미 최대로 먹은 건 빼고, 겹치지 않게) */
export function snackRoll(have, n, rnd = Math.random) {
  const cnt = id => (have || []).filter(x => x === id).length, pool = Object.keys(SNACKS).filter(id => cnt(id) < SNACKS[id].max), out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}
/** 산책 중 간식 효과를 능력치에 더함 (calcStats 직업 다음). 랭킹 스냅샷(pvpSnap)은 G.P 없이 계산해서 안 붙음 */
export function walkApply(st) {
  const V = G.walk; if (!V || !G.P || V.raw) return;
  const m = walkMods(V.snacks);
  st.atk = Math.round(st.atk * m.atk); st.rateMul = (st.rateMul || 1) * (1 + m.aspd); st.crit += m.crit; st.critMul += m.critMul;
  st.cdMul = (st.cdMul || 1) * m.cd; st.spd *= m.spd; st.moveSpd *= m.spd; st.bossMul = (st.bossMul || 1) + m.boss; st.boriMul = (st.boriMul || 1) * m.bori;
  st.taken = m.taken; st.dodge = Math.min(0.4, m.dodge);
}
/** 간식 없는 지금 내 초당 피해 어림 (한 마리에게: 기본 공격 + 배운 공격 스킬 + 보리) — 몬스터 체력 기준.
 *  계수는 자동 전투로 잰 값(12/22): 스킬을 다 배우면 공격력 × 5 × 스킬 위력 ÷ 쿨타임, 직업이 있으면(전용 스킬·직업 기술·진화) 그 2.6배. 실제 세이브 4개·Lv4~50 에서 ±20% 안 */
const WK_TR = 0.0042; // 스킬 강화 1번마다 스킬 피해가 이만큼 는다고 봄 (12/26 시뮬레이션)
export function walkEst(st, pd) {
  const k = (id, n) => { const lv = (pd.skills || {})[id] || 0; return lv ? n * (0.3 + 0.7 * lv / 5) : 0; }, w = st.weapon || { mul: 1, rate: 2 }, cr = 1 + Math.min(1, st.crit) * (st.critMul - 1);
  const basic = w.mul * w.rate * (1 + 0.15 * ((pd.skills || {}).fist || 0)) * (st.rateMul || 1) * (1 + (st.aspd || 0));
  const skill = (st.skillMul || 1) / (st.cdMul || 1) * (k('smash', 1) + k('nag', 1.2) + k('flash', 0.5) + k('menhera', 2.6)) * (pd.job ? 2.6 * (1 + WK_TR * trUsed(pd)) : 1);
  return Math.max(4, st.atk * ((basic + skill) * cr + (0.6 + k('bite', 0.8) + k('bark', 0.2) + k('zoomies', 0.3)) * (st.boriMul || 1)));
}
/** 처음 하는 사람은 조금 쉽게, 직업까지 있는 사람은 조금 맵게: n = 한꺼번에 나오는 수·몰아낼 수 배수, p = 한 대 피해 배수 */
export function walkEase(pd) { const k = clamp((pd.lv || 1) / 50, 0, 1); return pd.job ? { n: 1.1, p: 2.5 } : { n: 0.6 + 0.35 * k, p: 0.42 + 0.33 * k }; }
/** 오늘 산책 기록 (한국 날짜가 바뀌면 횟수만 0). st 지금 도장 · tot 지금까지 모은 도장 · clr 끝까지 걸은 횟수 · seen 첫 이야기 */
export function walkOf(pd) {
  const d = pd.walk || (pd.walk = { day: todayKey(), n: 0, st: 0, tot: 0, clr: 0 });
  if (d.day !== todayKey()) { d.day = todayKey(); d.n = 0; }
  return d;
}
/** 보리를 만났으면 갈 수 있음 */
export const walkOpen = pd => !!(pd && pd.boriJoined);
export const walkLeft = pd => walkOpen(pd) ? Math.max(0, WALK.tries - walkOf(pd).n) : 0;
export function walkStamp(pd, n) { const d = walkOf(pd); d.st += n; d.tot += n; }
/** 도장으로 바꿀 수 있는 던전 장비 값 (불멸은 던전에서만) */
export function walkPrice(id) {
  const it = ITEMS[id]; if (!it || !it.dg || !DUNGEONS[it.dg] || it.rar < 3 || it.rar > 4) return 0;
  const n = Object.keys(DUNGEONS).indexOf(it.dg), leg = WALK.legSt + WALK.legStep * n;
  return it.rar === 4 ? Math.round(leg * WALK.mythK) : leg;
}
/** 그 던전에서 바꿀 수 있는 장비들 (신화 먼저) */
export const walkGoods = dg => Object.keys(DUNGEONS[dg].items || {}).filter(id => walkPrice(id) > 0).sort((a, b) => ITEMS[b].rar - ITEMS[a].rar);
/** n구간까지 걸었을 때 보상 배수 (강화석 = 구간마다 12 + 다 걸으면 20) */
export const walkStones = (n, win) => clamp(n, 0, WALK.segs) * 12 + (win ? 20 : 0);
