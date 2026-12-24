// ===================== 골드 소모 규칙: 강화석 교환소 값·재련 옵션 표·계산 — 실행·화면은 features/refine.js =====================

import { clamp, todayKey } from './util.js';
import { BSLOTS, ITEMS, SLOTS } from './data.js';
import { tt } from '../sys/i18n.js';

import { RULES } from './rules.js';
export const XCH_TIERS = RULES.stoneShop.tiers, XCH_MAX = RULES.stoneShop.max;
export const xchToday = pd => pd.xch && pd.xch.day === todayKey() ? pd.xch.n : 0;
/** 오늘 n0개 산 상태에서 k개 더 살 때 값 */
export function xchCost(n0, k) { let c = 0, lo = 0; const hi = n0 + k; for (const [cnt, p] of XCH_TIERS) { const a = Math.max(n0, lo), b = Math.min(hi, lo + cnt); if (b > a) c += (b - a) * p; lo += cnt; } return c; }
/** 지금 값 구간이 몇 개 남았는지 (다음 구간부터 비싸짐) */
export const xchTierLeft = n0 => { let lo = 0; for (const [cnt] of XCH_TIERS) { if (n0 < lo + cnt) return lo + cnt - n0; lo += cnt; } return 0; };
export const xchPriceNow = n0 => { let lo = 0; for (const [cnt, p] of XCH_TIERS) { if (n0 < lo + cnt) return p; lo += cnt; } return 0; };
/** k개를 사려 할 때 실제로 살 수 있는 개수와 값 (한도·골드 반영) */
export function xchPlan(pd, k) {
  const n0 = xchToday(pd); let want = Math.max(0, Math.min(k, XCH_MAX - n0)), n = 0, c = 0, g = Math.max(0, pd.gold || 0), lo = 0;
  for (const [cnt, p] of XCH_TIERS) { const a = Math.max(n0, lo), room = Math.max(0, lo + cnt - a); lo += cnt; if (!room || !want) continue; const m = Math.min(room, want, Math.floor(g / p)); n += m; c += m * p; g -= m * p; want -= m; if (m < Math.min(room, want + m)) break; }
  return { n, c };
}
const REF_OPT = {
  atkP: { n: tt('core/refine.1'), lo: 2, hi: 8 }, defP: { n: tt('core/refine.2'), lo: 2, hi: 8 }, hpP: { n: tt('core/refine.3'), lo: 3, hi: 10 },
  crit: { n: tt('core/refine.4'), lo: 1, hi: 4 }, critD: { n: tt('core/refine.5'), lo: 5, hi: 20 }, spdP: { n: tt('core/refine.6'), lo: 2, hi: 6 },
  bossP: { n: tt('core/refine.7'), lo: 3, hi: 12 }, goldP: { n: tt('core/refine.8'), lo: 5, hi: 20 }
};
/** 없앤 옵션 「보리 공격」 (12/24 사용자 「보리장비에 붙은 보리공격이 의미가 있어? 그냥 공격력으로 바꿔도 될 거 같은데」 — 실제 세이브 4개로 재 보니 보리 몫이 전체 피해의 10~20%라
 *  신화 여섯 줄이어도 +0~11%, 공격력 여섯 줄은 +37~70%). 예전 줄은 refUp 이 같은 등급·같은 자리의 공격력으로 바꿈 */
const REF_BORI = { lo: 3, hi: 12 };
/** 부위마다 붙을 수 있는 옵션 (12/22 사용자 「모든 장비에 공공공이면 무조건 이득 — 장비당 뜨는 옵션을 제한해줘」).
 *  공격력은 무기·장갑·보리 장비에만, 골드 획득은 신발·가방·보리 장난감에만. 같은 옵션 여러 줄(공공공)은 그 부위 안에서 그대로 가능.
 *  예전에 다른 부위에 붙은 줄은 효과 그대로 두고(소급 안 함) 다시 굴릴 때만 새 표로 나옴 — refOld */
export const REF_POOL = {
  weapon: ['atkP', 'crit', 'critD', 'bossP'], glove: ['atkP', 'crit', 'critD', 'defP'], lens: ['crit', 'critD', 'bossP', 'hpP'],
  hat: ['crit', 'bossP', 'defP', 'hpP'], armor: ['bossP', 'defP', 'hpP', 'spdP'],
  shoes: ['spdP', 'goldP', 'defP', 'hpP'], bag: ['goldP', 'spdP', 'defP', 'hpP'],
  bcloth: ['atkP', 'defP', 'hpP'], btoy: ['atkP', 'bossP', 'goldP']
};
export const refPool = it => REF_POOL[it.slot] || REF_POOL.weapon;
/** 이 장비엔 이제 안 나오는 예전 옵션인지 */
export const refOld = (it, l) => !refPool(it).includes(l.k);
/** 옵션 k 가 붙는 부위들 */
export const refSlotsOf = k => Object.keys(REF_POOL).filter(sl => REF_POOL[sl].includes(k));
export const REF_KEYS = Object.keys(REF_OPT);
/** 옵션 등급 (확률 p · 값 = lo + (hi - lo) × [a, b]) — 12/15 사용자 「등급마다 격차를 좀 둬」: 일반은 그대로, 희귀·전설·신화를 크게 벌림 (공격 기준 일반 2~4.4 · 희귀 5~7.4 · 전설 8.3~11 · 신화 12.8~17) */
export const REF_GRADE = [{ n: tt('core/refine.10'), p: 0.70, a: 0, b: 0.4 }, { n: tt('core/refine.11'), p: 0.22, a: 0.5, b: 0.9 }, { n: tt('core/refine.12'), p: 0.07, a: 1.05, b: 1.5 }, { n: tt('core/refine.13'), p: 0.01, a: 1.8, b: 2.5 }];
/** 12/15 전 표 — 그때 뽑은 줄(x 없음)을 같은 자리 비율로 새 표 값으로 올림(`refUp`, 내려가지는 않음) */
const REF_GRADE_V1 = [{ a: 0, b: 0.4 }, { a: 0.4, b: 0.7 }, { a: 0.7, b: 0.95 }, { a: 1, b: 1.5 }];
const REF_COST = [50000, 100000, 200000, 400000, 800000, 1500000, 3000000];
export const refLineN = it => it.rar <= 1 ? 1 : it.rar <= 3 ? 2 : 3;
export const refOf = (pd, id) => { const r = (pd.ref && pd.ref[id]) || null; if (r) for (const l of r.lines || []) refUp(l); return r; };
export const refCost = (pd, id) => { const it = ITEMS[id], r = refOf(pd, id), locks = r ? r.lines.filter(l => l.lk).length : 0; return REF_COST[Math.min(6, it.rar)] * (1 + locks); };
export function refRoll(pool, used) {
  const ks = pool.filter(k => !used.includes(k)), k = ks[Math.floor(Math.random() * ks.length)], o = REF_OPT[k];
  let u = Math.random(), gi = 0; for (; gi < REF_GRADE.length - 1; gi++) { if (u < REF_GRADE[gi].p) break; u -= REF_GRADE[gi].p; }
  const G2 = REF_GRADE[gi], f = G2.a + Math.random() * (G2.b - G2.a);
  return /** @type {{ k: string, v: number, g: number, lk?: number, x?: number }} */ ({ k, v: Math.round((o.lo + (o.hi - o.lo) * f) * 10) / 10, g: gi, x: 1 });
}
/** 예전 표로 뽑은 줄(x 없음)을 새 표로 한 번 올림 — 그 등급 안에서의 자리(비율)는 그대로, 값은 내려가지 않음 */
export function refUp(l) {
  if (!l) return; const o = l.k === 'boriP' ? REF_BORI : REF_OPT[l.k], G1 = REF_GRADE_V1[l.g], G2 = REF_GRADE[l.g];
  if (!l.x) { l.x = 1; if (o && G1 && G2) { const f = (l.v - o.lo) / (o.hi - o.lo), t = Math.max(0, Math.min(1, (f - G1.a) / (G1.b - G1.a))); l.v = Math.max(l.v, Math.round((o.lo + (o.hi - o.lo) * (G2.a + t * (G2.b - G2.a))) * 10) / 10); } }
  if (l.k === 'boriP') { const n = REF_OPT.atkP; l.k = 'atkP'; l.v = Math.round((n.lo + (l.v - o.lo) / (o.hi - o.lo) * (n.hi - n.lo)) * 10) / 10; } // 없앤 「보리 공격」 → 같은 자리의 공격력
}
/** 세이브의 모든 재련 줄을 새 표로 (loadGame) */
export function refUpAll(pd) { for (const r of Object.values(pd.ref || {})) for (const l of (r && r.lines) || []) refUp(l); }
/** 착용 장비의 추가 옵션 합계 */
export function refSum(pd) {
  const s = {}; const ids = [...SLOTS.map(sl => pd.eq[sl]), ...(pd.boriJoined ? BSLOTS.map(sl => (pd.beq || {})[sl]) : [])];
  for (const id of ids) { const r = id && refOf(pd, id); if (r) for (const l of r.lines) s[l.k] = (s[l.k] || 0) + l.v; } // 거래로 받은 예전 줄은 refOf 가 올림
  return s;
}
/** 자동 재련 목표 (기본: 아무 옵션 · 전설↑ · 최대 200번) */
export const REF_AUTO_N = [50, 200, 1000];
export const refAim = pd => { const a = Object.assign({ k: 'any', g: 2, n: 200 }, pd.refAim || {}); if (a.k === 'boriP') a.k = 'atkP'; return a; };
/** 잠그지 않은 줄 중 목표(옵션·최소 등급)에 맞는 줄 */
export const refHit = (lines, aim) => (lines || []).find(l => !l.lk && l.g >= aim.g && (aim.k === 'any' || l.k === aim.k)) || null;
export const refOptName = k => REF_OPT[k].n;
/** 값이 그 옵션의 끝(신화 최고)까지 어디쯤인지 0~1 (게이지) */
export const refFrac = l => { const o = REF_OPT[l.k]; return o ? clamp((l.v - o.lo) / ((o.hi - o.lo) * REF_GRADE[3].b), 0.04, 1) : 0; };
/** 옵션 k 가 등급 g 로 나올 때 값 범위 */
export const refRange = (k, g) => { const o = REF_OPT[k], G2 = REF_GRADE[g], r = f => Math.round((o.lo + (o.hi - o.lo) * f) * 10) / 10; return [r(G2.a), r(G2.b)]; };
export const refLineTxt = l => { refUp(l); return `${REF_OPT[l.k].n} +${l.v}%`; }; // 경매장·교환 목록은 서버가 준 줄이라 여기서도
