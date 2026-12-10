// ===================== 강화·강화석·한계 돌파 =====================
// ---------- 강화 (+20, 확률) · 강화석 ----------
// 강화: 모든 장비(보리 포함) +25까지. 0→+25 기댓값 약 500만G (+17 약 15만, +20 약 52만)


import { emit } from './events.js';
import { BSLOTS, ITEMS, defOf } from './data.js';
import { JOBS } from './job.js';
import { RULES } from './rules.js';
import { G } from './state.js';
import { ILV_NEED, saveGame } from './save.js';
import { calcStats, dropItem, ilvOf, keysOf } from './items.js';
import { tt } from '../sys/i18n.js';

export const ENH_MAX = 25;
// ---------- 등급별 강화 한도 (11/30 사용자 「장우산도 +25에 돌파까지 되는 게 이상함」) ----------
// 일반 +10 · 희귀 +15 · 영웅 +20 · 전설 +25 · 신화·초월 +25 → 한계 돌파 +30. 지금 직업의 대표 장비는 초월 취급(능력치도 초월로 올라가서).
// 예전에 한도보다 높게 올려 둔 장비는 그 단계 그대로 둠(소급해서 안 깎음) — 더 올리지만 못함.
export const ENH_CAP = RULES.enh.cap, BRK_RAR = RULES.enh.brkRar; // 서버 hb_save_push 도 같은 값으로 검사
const capRar = id => { const it = ITEMS[id]; if (!it) return 5; const j = G.pd && G.pd.job && JOBS[G.pd.job]; return j && j.sig.includes(defOf(id)) ? 5 : it.rar; };
/** 일반 강화 한도 */
export const enhCap = id => ENH_CAP[capRar(id)] ?? ENH_MAX;
/** 한계 돌파 가능 (신화·초월·직업 대표 장비) */
export const brkOk = id => capRar(id) >= BRK_RAR;
/** 이 장비가 갈 수 있는 끝 단계 */
export const enhTop = id => brkOk(id) ? BRK_MAX : enhCap(id);
const ENH_P    = [1, .95, .9, .85, .8, .75, .7, .65, .6, .55, .5, .45, .4, .38, .35, .33, .31, .3, .29, .28, .27, .26, .25, .24, .22];
const ENH_DOWN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .1, .1, .12, .14, .15, .15, .16, .17, .18, .2, .2, .2, .22, .24];
const ENH_DEST = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .01, .01, .015, .02, .02, .02, .025, .025, .03, .03, .035, .035, .04];
export const enhReset = lv => lv >= 20 ? 17 : 12; // 파괴 시 떨어지는 단계
export const enhCost = lv => Math.round(RULES.enh.cost.base * Math.pow(RULES.enh.cost.mul, lv));
// 강화석: +20 이상은 개수를 크게 올려 강화석이 병목이 되게 (강화석으로 +25 = 장비당 약 128만G + 약 2,700개)
const ENH_STONE_HIGH = [50, 80, 120, 160, 200];
export const enhStoneCost = lv => lv < 10 ? 1 : lv < 15 ? 3 : lv < 18 ? 6 : lv < 20 ? 10 : ENH_STONE_HIGH[lv - 20] || 200;
// 부위별 강화 1단계 효과
export const ENH_FX = {
  weapon: { atk: 2.5, crit: 0.01, txt: en => tt('core/enhance.1', { v1: +(2.5 * en).toFixed(1), en }) },
  hat:    { def: 1, hp: 12, txt: en => tt('core/enhance.2', { en, v1: 12 * en }) },
  armor:  { def: 1.5, hp: 20, txt: en => tt('core/enhance.3', { v1: +(1.5 * en).toFixed(1), v2: 20 * en }) },
  shoes:  { spd: 0.008, def: 0.5, txt: en => tt('core/enhance.4', { v1: +(0.8 * en).toFixed(1), v2: +(0.5 * en).toFixed(1) }) },
  bag:    { mp: 6, crit: 0.003, txt: en => tt('core/enhance.5', { v1: 6 * en, v2: +(0.3 * en).toFixed(1) }) },
  lens:   { crit: 0.0015, hp: 6, txt: en => tt('core/enhance.7', { v1: +(0.15 * en).toFixed(2), v2: 6 * en }) },
  glove:  { atk: 0.8, def: 0.4, txt: en => tt('core/enhance.8', { v1: +(0.8 * en).toFixed(1), v2: +(0.4 * en).toFixed(1) }) },
  bcloth: { boriMul: 0.03, txt: en => tt('core/enhance.6', { v1: 3 * en }) },
  btoy:   { boriMul: 0.03, txt: en => tt('core/enhance.6', { v1: 3 * en }) }
};
// 분해 강화석 (등급별, 화면에 숫자로 보임)
const STONE_YIELD = [1, 2, 4, 10, 25, 60];
// 사냥 중 주운 중복 장비 강화석 (평균값, 소수는 확률: 0.5 = 50%로 1개). 엔드급 자동사냥 시간당 약 350개 → 강화석으로 +25 1개 ≈ 사냥 8시간
const DUP_YIELD = [0.5, 1.5, 4, 10, 25, 60];
export const dupStones = id => { const v = DUP_YIELD[ITEMS[id].rar] || 1, w = Math.floor(v); return w + (Math.random() < v - w ? 1 : 0); };
export const stoneYield = id => STONE_YIELD[ITEMS[id].rar] || 1;
export function canDismantle(id) { const it = ITEMS[id], pd = G.pd; return !!(it && !it.start && !it.job && !it.quest && pd.inv[id] && pd.eq[it.slot] !== id && (pd.beq || {})[it.slot] !== id && !((pd.enh || {})[id] > 0) && !ilvOf(id) && !((pd.iexp || {})[id] > 0)); }
export function dismantle(ids) { let s = 0, n = 0; for (const id of ids) { if (!canDismantle(id)) continue; s += stoneYield(id); n++; dropItem(G.pd, id); } G.pd.stones = (G.pd.stones || 0) + s; return { n, s }; }
export function enhOdds(lv, useStone) { let p = ENH_P[lv], dn = ENH_DOWN[lv], ds = ENH_DEST[lv]; if (useStone) { const add = Math.min(0.1, 1 - p); p += add; const take = Math.min(add, dn); dn -= take; } return { p, dn, ds, protect: !!useStone }; }
const enhTarget = slot => BSLOTS.includes(slot) ? (G.pd.beq || {})[slot] : G.pd.eq[slot || 'weapon'];
/** 강화 장인의 기운 (0~100, 100 도달 시 다음 강화·돌파 100% 확정 성공) */
export const PITY_MAX = 100;
export const enhPityOf = (pd, id) => Math.min(PITY_MAX, Math.max(0, (pd && pd.pity && pd.pity[id]) || 0));
export const GEAR_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
/** 장비 계층 정보 (T1~T6 · 강화 한도 · 돌파 가능 여부) */
export function gearTierOf(id) {
  const it = ITEMS[id], r = it ? Math.min(5, Math.max(0, it.rar || 0)) : 0;
  const eff = capRar(id);
  return { t: r + 1, tag: GEAR_TIERS[r] || 'T1', rar: r, cap: enhCap(id), top: enhTop(id), brk: eff >= BRK_RAR };
}

export function tryEnhance(useStone, slot) {
  const pd = G.pd, wid = enhTarget(slot); if (!wid) return null; pd.enh = pd.enh || {}; const en = pd.enh[wid] || 0; if (en >= enhCap(wid)) return null;
  const cost = enhCost(en), sc = enhStoneCost(en); if (pd.gold < cost || (useStone && (pd.stones || 0) < sc)) return null;
  pd.gold -= cost; if (useStone) pd.stones -= sc; pd.stats.enhTry = (pd.stats.enhTry || 0) + 1;
  pd.pity = pd.pity || {};
  const pityFull = enhPityOf(pd, wid) >= PITY_MAX;
  const o = enhOdds(en, useStone), r = Math.random(); let res;
  if (pityFull || r < o.p) { pd.enh[wid] = en + 1; pd.pity[wid] = 0; res = 'up'; }
  else {
    pd.pity[wid] = Math.min(PITY_MAX, enhPityOf(pd, wid) + (en >= 20 ? 25 : 20));
    if (r < o.p + o.dn) { pd.enh[wid] = Math.max(0, en - 1); res = 'down'; }
    else if (r < o.p + o.dn + o.ds) { if (o.protect) { pd.enh[wid] = Math.max(0, en - 1); res = 'saved'; } else { pd.enh[wid] = Math.min(en, enhReset(en)); res = 'boom'; } }
    else res = 'keep';
  }
  emit('daily', 'enh'); if (res === 'up') emit('guide', 'enh');
  calcStats(); saveGame(); return { res, from: en, to: pd.enh[wid], id: wid, pity: pd.pity[wid] || 0 };
}
// ---------- 한계 돌파 (+26~+30): +25 장비만. 강화석이 많이 들고 성공률 낮음, 실패해도 하락·파괴 없음. 단계마다 장비 기본 능력치 +3% ----------
export const BRK_MAX = 30, BRK_STONE = RULES.enh.brkStone, BRK_P = [0.09, 0.07, 0.05, 0.04, 0.03], BRK_STEP = 0.03;
export const brkCost = en => ({ stones: BRK_STONE[en - ENH_MAX] || 0, gold: enhCost(en), p: BRK_P[en - ENH_MAX] || 0 });
export const brkMul = id => 1 + BRK_STEP * Math.max(0, ((G.pd.enh || {})[id] || 0) - ENH_MAX);
export function tryBreak(slot) {
  const pd = G.pd, wid = enhTarget(slot); if (!wid) return null; pd.enh = pd.enh || {}; const en = pd.enh[wid] || 0;
  if (en < ENH_MAX || en >= BRK_MAX || !brkOk(wid)) return null; const c = brkCost(en);
  if (pd.gold < c.gold || (pd.stones || 0) < c.stones) return null;
  pd.gold -= c.gold; pd.stones -= c.stones;
  pd.pity = pd.pity || {};
  const pityFull = enhPityOf(pd, wid) >= PITY_MAX;
  const up = pityFull || Math.random() < c.p;
  if (up) { pd.enh[wid] = en + 1; pd.pity[wid] = 0; }
  else pd.pity[wid] = Math.min(PITY_MAX, enhPityOf(pd, wid) + 15);
  pd.stats.brkTry = (pd.stats.brkTry || 0) + 1; emit('daily', 'enh');
  calcStats(); saveGame(); return { res: up ? 'up' : 'keep', from: en, to: pd.enh[wid], id: wid, pity: pd.pity[wid] || 0 };
}
export const sellPrice = id => { const it = ITEMS[id]; return it.price ? Math.floor(it.price * 0.3) : [40, 150, 400, 800, 1600, 3200][it.rar]; };

// ---------- 강화 계승 (Phase 4: 하위 티어 장비의 강화를 같은 부위 상위/새 장비로 계단식 이전) ----------
/** 강화 계승 계획: fromId → toId (같은 부위, 등급 차이에 따라 -1~-3 패널티, 최소 +1 보존) */
export function transferPlan(/** @type {SaveData} */ pd, fromId, toId) {
  if (!pd || !fromId || !toId || fromId === toId) return null;
  const a = ITEMS[fromId], b = ITEMS[toId];
  if (!a || !b || a.slot !== b.slot || !pd.inv[fromId] || !pd.inv[toId]) return null;
  const fromEnh = (pd.enh || {})[fromId] || 0, toEnh = (pd.enh || {})[toId] || 0;
  if (fromEnh <= 0) return null;
  const gap = Math.max(0, (b.rar || 0) - (a.rar || 0));
  const pen = gap === 0 ? 1 : gap === 1 ? 2 : 3;
  const cap = enhTop(toId);
  const nextEnh = Math.min(cap, Math.max(1, fromEnh - pen));
  if (nextEnh <= toEnh) return null;
  const gold = Math.round(enhCost(Math.min(nextEnh, ENH_MAX - 1)) * 2);
  const stones = Math.max(5, nextEnh * 2);
  const canPay = (pd.gold || 0) >= gold && (pd.stones || 0) >= stones;
  return { fromId, toId, fromEnh, toEnh, nextEnh, pen, gold, stones, canPay };
}
/** 현재 착용 중인 toId 에 계승할 수 있는 같은 부위 장비 후보 목록 (결과 단계 높은 순) */
export function transferList(/** @type {SaveData} */ pd, toId) {
  if (!pd || !toId || !ITEMS[toId]) return [];
  const sl = ITEMS[toId].slot, out = [];
  for (const k of Object.keys(pd.inv || {})) {
    if (k === toId || !ITEMS[k] || ITEMS[k].slot !== sl) continue;
    const p = transferPlan(pd, k, toId);
    if (p) out.push(p);
  }
  return out.sort((x, y) => y.nextEnh - x.nextEnh || y.fromEnh - x.fromEnh);
}
/** 강화 계승 실행 (fromId 강화 → 0, toId 강화 → nextEnh, 골드·강화석 소모) */
export function transferDo(/** @type {SaveData} */ pd, fromId, toId) {
  const p = transferPlan(pd, fromId, toId);
  if (!p || !p.canPay) return null;
  pd.gold -= p.gold; pd.stones = (pd.stones || 0) - p.stones;
  pd.enh = pd.enh || {};
  pd.enh[toId] = p.nextEnh;
  pd.enh[fromId] = 0;
  if (pd.pity) { pd.pity[fromId] = 0; pd.pity[toId] = 0; }
  if (G.pd === pd) { calcStats(); saveGame(); }
  return p;
}

// ---------- 같은 장비 합치기 (12/7 게시판 7번 이신모찌 「거래소에서 산 무기가 가진 무기와 합쳐지지 않음 → 강화 높은 쪽으로 귀속, 쓴 강화석·골드 돌려주기」) ----------
// 같은 장비 여러 개 → 강화가 가장 높은 하나(같으면 레벨 높은 것·착용 중인 것)만 남김. 나머지는:
//  · 장비 레벨 경험치로 (그 장비의 레벨×5 + 쌓인 경험치 + 1개분)
//  · 강화 골드 환급 = 강화석 없이 그 단계까지 가는 기대 골드의 MERGE_REFUND(50%) — 다 돌려주면 「싼 사본을 강화→합치기」로 이득이 나서
//  · 한계 돌파 단계(+26~)는 단계마다 최소 비용(강화석 BRK_STONE·골드 enhCost) — 기대치(수만~수십만 개)를 주면 서버 세이브 검사 한도를 넘음
//  · 일반 강화에 쓴 강화석은 돌려주지 않음(썼는지 알 수 없고, 주면 강화석 무한 생산 길이 됨) · 재련 옵션은 사라짐
export const MERGE_REFUND = 0.5;
const EXP_GOLD = [0];
/** 강화석 없이 +0 → +L 기대 골드 (파괴·하락 포함, 마르코프 체인) */
export function expEnhGold(L) {
  L = Math.max(0, Math.min(ENH_MAX, L | 0)); if (EXP_GOLD[L] != null) return EXP_GOLD[L];
  const n = L, A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
  for (let l = 0; l < n; l++) { const o = enhOdds(l, false); A[l][l] += o.p + o.dn + o.ds; b[l] = enhCost(l); if (l + 1 < n) A[l][l + 1] -= o.p; if (o.dn) A[l][l - 1] -= o.dn; if (o.ds) A[l][Math.min(l, enhReset(l))] -= o.ds; }
  for (let i = 0; i < n; i++) { let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; if (!f) continue; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  return (EXP_GOLD[L] = b[0] / A[0][0]);
}
/** 합치기 계획 (같은 장비가 2개 이상일 때) — { id, keys, target, others, gold, stones, exp } */
export function mergePlan(/** @type {SaveData} */ pd, id) {
  const it = ITEMS[id]; if (!it || it.quest) return null;
  const keys = keysOf(pd, id); if (keys.length < 2) return null;
  const eqMap = /** @type {Record<string, string>} */ (it.bori ? (pd.beq || {}) : pd.eq), enh = pd.enh || {}, ilv = pd.ilv || {};
  const sc = k => (enh[k] || 0) * 1e4 + (ilv[k] || 0) * 10 + (eqMap[it.slot] === k ? 1 : 0);
  const target = keys.slice().sort((a, b) => sc(b) - sc(a))[0], others = keys.filter(k => k !== target);
  let gold = 0, stones = 0, exp = 0;
  for (const k of others) {
    const en = enh[k] || 0; gold += Math.round(MERGE_REFUND * expEnhGold(Math.min(en, ENH_MAX)));
    for (let l = ENH_MAX; l < en; l++) { stones += BRK_STONE[l - ENH_MAX] || 0; gold += enhCost(l); }
    exp += (ilv[k] || 0) * ILV_NEED + ((pd.iexp || {})[k] || 0) + 1;
  }
  return { id, keys, target, others, gold, stones, exp };
}
/** 합치기 실행 — 착용 중인 사본이 사라지면 남는 장비로 바꿔 낌 */
export function mergeDo(/** @type {SaveData} */ pd, id) {
  const m = mergePlan(pd, id); if (!m) return null;
  const it = ITEMS[id], eqMap = /** @type {Record<string, string>} */ (it.bori ? (pd.beq = pd.beq || /** @type {any} */ ({})) : pd.eq);
  if (eqMap[it.slot] && m.others.includes(eqMap[it.slot])) eqMap[it.slot] = m.target;
  for (const k of m.others) dropItem(pd, k);
  pd.gold = (pd.gold || 0) + m.gold; pd.stones = (pd.stones || 0) + m.stones;
  pd.ilv = pd.ilv || {}; pd.iexp = pd.iexp || {}; const e = (pd.iexp[m.target] || 0) + m.exp;
  pd.ilv[m.target] = (pd.ilv[m.target] || 0) + Math.floor(e / ILV_NEED); pd.iexp[m.target] = e % ILV_NEED;
  if (G.pd === pd) calcStats();
  return m;
}
