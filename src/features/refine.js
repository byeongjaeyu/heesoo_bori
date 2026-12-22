// ===================== 골드 소모처: 강화석 교환소 · 장비 재련 =====================
// 엔드급 골드 수입 ≈ 시간당 110만(11회차)~300만G(51회차). 교환소 하루 300개 전부 ≈ 210만G, 재련은 끝없는 골드 소모처.

// ---------- 강화석 교환소 (하루 300개, 100개마다 값이 두 배) ----------



import { ICONS } from '../draw/sprites.js';
import { todayKey } from '../core/util.js';
import { iconURL } from '../draw/sprite.js';
import { sfx } from '../sys/audio.js';
import { BSLOTS, ITEMS, SLOTNAME } from '../core/data.js';
import { REF_AUTO_N, REF_GRADE, REF_KEYS, refFrac, refRange, XCH_MAX, refAim, refCost, refHit, refLineN, refLineTxt, refOf, refOld, refOptName, refPool, refRoll, refSlotsOf, xchCost, xchPlan, xchPriceNow, xchTierLeft, xchToday } from '../core/refine.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { toast } from '../ui/dialog.js';
import { ENH_SEL } from '../ui/menu.js';
import { tt } from '../sys/i18n.js';

/** k개 사기 (k = Infinity 면 골드로 살 수 있는 만큼) */
export function xchBuy(k) {
  const pd = G.pd, n0 = xchToday(pd);
  if (XCH_MAX - n0 <= 0) { toast(tt('features/refine.1'), 'warn'); return; }
  const { n, c } = xchPlan(pd, k);
  if (n <= 0) { toast(tt('features/refine.2'), 'warn'); sfx('hurt'); return; }
  pd.gold -= c; pd.stones = (pd.stones || 0) + n; pd.xch = { day: todayKey(), n: n0 + n };
  saveGame(); sfx('coin'); toast(tt('features/refine.3', { n, v1: c.toLocaleString() }), 'lvl');
}
export function xchCardHtml(pd) {
  const n0 = xchToday(pd), left = XCH_MAX - n0, p = xchPriceNow(n0);
  return tt('features/refine.4', { v1: iconURL('i_stone', ICONS.stone), n0, XCH_MAX })
    + `<div class="ds">${left ? tt('features/refine.18', { v1: p.toLocaleString(), v2: xchTierLeft(n0).toLocaleString() }) : tt('features/refine.6')}</div>`
    + tt('features/refine.19', { v1: left ? '' : 'disabled', v2: xchCost(n0, Math.min(10, left)).toLocaleString() })
    + tt('features/refine.20', { v1: left ? '' : 'disabled', v2: xchCost(n0, Math.min(100, left)).toLocaleString() })
    + tt('features/refine.21', { v1: left ? '' : 'disabled' });
}

// ---------- 장비 재련 (추가 옵션) ----------
// 장비마다 추가 옵션 1~3줄 (일반·희귀 1줄 / 영웅·전설 2줄 / 신화·초월 3줄). 골드로 다시 굴림, 줄을 잠그면 잠근 줄 수만큼 값이 더 붙음
/** 재련 1회 (잠근 줄은 그대로). 성공하면 true */
export function refine(id) {
  const pd = G.pd, it = ITEMS[id]; if (!it || it.start) return false;
  const cost = refCost(pd, id); if (pd.gold < cost) { toast(tt('features/refine.2'), 'warn'); sfx('hurt'); return false; }
  refRollOnce(pd, id, cost); refCommit(); return true;
}
/** 골드를 내고 잠그지 않은 줄만 한 번 다시 굴림 (저장·능력치 계산은 부르는 쪽에서) */
function refRollOnce(pd, id, cost) {
  const it = ITEMS[id]; pd.gold -= cost; pd.ref = pd.ref || {}; const r = pd.ref[id] = pd.ref[id] || { lines: [], n: 0 }, N = refLineN(it), pool = refPool(it);
  const lines = [];
  for (let i = 0; i < N; i++) { const old = r.lines[i]; if (old && old.lk) { lines.push(old); continue; } lines.push(refRoll(pool, [])); } // 12/15 사용자 「중복 옵션 뜨게 — 공공공 가능하게」: 같은 옵션도 여러 줄
  r.lines = lines; r.n++; return lines;
}
/** 굴린 결과를 능력치·세이브에 반영 */
export function refCommit() { calcStats(); saveGame(); }
/** 자동 재련 한 판 (12/15 사용자 「한 번씩 몇백 번 누르기 너무 불편」 · 12/22 「한번에 50번 200번 민숭맹숭」 → 공방 화면 features/forge.js 가 step 을 한 번씩 부르며 보여 줌):
 *  목표 줄(옵션·최소 등급)이 나오거나 최대 횟수·골드가 다 되면 over. 지금 잠그지 않은 줄이 이미 목표면 안 굴림(좋은 줄을 날리지 않게).
 *  myth = 이번에 나온 목표 아닌 신화 줄 (화면이 멈추고 물어봄) */
export function refRun(id) {
  const pd = G.pd, it = ITEMS[id]; if (!it || it.start) return null;
  const aim = refAimIt(pd, it), r0 = refOf(pd, id);
  const R = { id, aim, n: 0, spent: 0, already: !!(r0 && refHit(r0.lines, aim)), hit: /** @type {any} */ (null), myth: /** @type {any} */ (null), broke: false, over: false,
    step() {
      if (R.over) return null; const c = refCost(pd, id); if (pd.gold < c) { R.broke = R.over = true; return null; }
      const lines = refRollOnce(pd, id, c); R.n++; R.spent += c; R.hit = refHit(lines, aim); R.myth = R.hit ? null : lines.find(l => !l.lk && l.g === 3) || null;
      if (R.hit || R.n >= aim.n) R.over = true; return lines;
    } };
  return R;
}
/** 이 장비에서 노릴 수 있는 목표로 (다른 부위에서 고른 옵션이면 「아무거나」 — 안 나오는 옵션을 노려 골드를 다 쓰지 않게) */
const refAimIt = (pd, it) => { const a = refAim(pd); return a.k === 'any' || refPool(it).includes(a.k) ? a : Object.assign(a, { k: 'any' }); };
/** 잠그지 않은 예전 옵션 중 전설 이상 (다시 굴리면 못 되찾음 → 확인 창, ui/menu.js) */
export const refOldLoose = id => { const r = refOf(G.pd, id); return (r && r.lines.find(l => !l.lk && l.g >= 2 && refOld(ITEMS[id], l))) || null; };
/** 부위별 옵션 표 (접어 둠) */
function refMapHtml(it) {
  return tt('features/refine.30', { v1: REF_KEYS.map(k => `<p><b>${refOptName(k)}</b><span>${refSlotsOf(k).map(sl => `<i${sl === it.slot ? ' class="on"' : ''}>${SLOTNAME[sl]}</i>`).join('')}</span></p>`).join('') });
}
/** 등급 표: 확률과 값 범위 (그 부위 첫 옵션 기준) */
const refGradeHtml = k => tt('features/refine.34', { v1: refOptName(k), v2: REF_GRADE.map((g, i) => { const [a, b] = refRange(k, i); return `<p class="g${i}"><em>${g.n}</em><i>${Math.round(g.p * 100)}%</i><span>${a}~${b}%</span></p>`; }).join('') });
/** 자동 재련 설정 줄 (목표 옵션 · 최소 등급 · 최대 횟수) */
function refAutoHtml(pd, id, it, cost) {
  const aim = refAimIt(pd, it), pool = refPool(it), k = aim.k;
  const FIRE = [tt('features/refine.35'), tt('features/refine.36'), tt('features/refine.37')];
  const chip = (m, v, on, t) => `<button class="invchip${on ? ' on' : ''}" data-m="${m}" data-v="${v}">${t}</button>`;
  return tt('features/refine.22')
    + tt('features/refine.28', { v1: chip('refAimK', 'any', k === 'any', tt('features/refine.23')), v2: pool.map(o => chip('refAimK', o, k === o, refOptName(o))).join('') })
    + tt('features/refine.24', { v1: [1, 2, 3].map(g => chip('refAimG', g, aim.g === g, REF_GRADE[g].n + (g < 3 ? '↑' : ''))).join('') })
    + tt('features/refine.29', { v1: REF_AUTO_N.map((n, i) => chip('refAimN', n, aim.n === n, `<span>${`<img src="${iconURL('i_fire', ICONS.fire)}" alt="">`.repeat(i + 1)}</span><b>${FIRE[i]}</b>` + tt('features/refine.38', { v1: n.toLocaleString() }))).join('') })
    + tt('features/refine.39', { id, v1: cost.toLocaleString(), v2: aim.n.toLocaleString() })
    + tt('features/refine.40');
}
export function refLock(id, i) { const r = refOf(G.pd, id); if (!r || !r.lines[i]) return; if (!r.lines[i].lk && r.lines.filter(l => l.lk).length >= r.lines.length - 1) { toast(tt('features/refine.8'), 'warn'); return; } r.lines[i].lk = r.lines[i].lk ? 0 : 1; saveGame(); }
export function refCardHtml(pd, slots) {
  const grp = slots === BSLOTS ? 'b' : 'h', bori = grp === 'b'; let sl = ENH_SEL[grp]; if (!slots.includes(sl)) sl = slots[0];
  const id = bori ? (pd.beq || {})[sl] : pd.eq[sl], it = ITEMS[id];
  if (!it || it.start) return tt('features/refine.9', { v1: SLOTNAME[sl] });
  const r = refOf(pd, id), N = refLineN(it), cost = refCost(pd, id);
  let old = 0; const rows = Array.from({ length: N }, (_, i) => { const l = r && r.lines[i]; const o = l && refOld(it, l); if (o) old++; return l ? `<div class="refl g${l.g}"><span>${refLineTxt(l)}${o ? tt('features/refine.31') : ''}<u><s style="width:${Math.round(refFrac(l) * 100)}%"></s></u></span><em>${REF_GRADE[l.g].n}</em><button class="lk${l.lk ? ' on' : ''}" data-m="refLock" data-v="${id}:${i}">${l.lk ? tt('features/refine.10') : tt('features/refine.11')}</button></div>` : tt('features/refine.12'); }).join('');
  return tt('features/refine.13', { v1: SLOTNAME[sl], rar: it.rar, name: it.name, N, rows })
    + tt('features/refine.32', { v1: SLOTNAME[sl], v2: refPool(it).map(k => `<i>${refOptName(k)}</i>`).join('') })
    + (old ? tt('features/refine.33') : '')
    + refGradeHtml(refPool(it)[0])
    + tt('features/refine.41', { v1: r ? tt('features/refine.14', { n: r.n.toLocaleString() }) : '' })
    + `<button class="btn pk" data-m="refine" data-v="${id}">${r ? tt('features/refine.15') : tt('features/refine.16')}<small>${cost.toLocaleString()}G</small></button>` + refAutoHtml(pd, id, it, cost) + refMapHtml(it) + '</div>';
}
