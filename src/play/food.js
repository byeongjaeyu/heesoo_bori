// ===================== 필드: 음식 =====================
// ---------- food ----------


import { choice } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { FOODS, FOOD_ORDER, PREMIUM } from '../core/data.js';
import { G } from '../core/state.js';
import { calcStats } from '../core/items.js';
import { HARD } from '../core/hard.js';
import { addText, bubble } from './player.js';
import { toast } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';

const hardOn = () => !!(G.dboss && G.dboss.hard);
export function eatFood(id) {
  const pd = G.pd, P = G.P, f = FOODS[id]; if (G.walk || !pd.foods[id] || P.eatCd > 0) return false;
  pd.foods[id]--; P.eatCd = hardOn() ? HARD.eat : 0.5; P.idleT = 0; if (f.eatLine) bubble(P, choice(f.eatLine), 1.4);
  const m = G.st.foodMul, hp = Math.round(G.st.hp * f.hp * m), mp = Math.round(G.st.mp * f.mp * m);
  if (f.buff) { P.buffs[f.buff.id] = Object.assign({}, f.buff); calcStats(); toast(tt('play/food.1', { name: f.name, t: f.buff.t }) + [f.buff.atk ? tt('play/food.2', { v1: Math.round(f.buff.atk * 100) }) : '', f.buff.crit ? tt('play/food.3', { v1: Math.round(f.buff.crit * 100) }) : ''].filter(Boolean).join(' · '), 'lvl'); }
  P.hp = Math.min(G.st.hp, P.hp + hp); P.mp = Math.min(G.st.mp, P.mp + mp);
  if (hp) addText(P.x - 7, P.y - 26, '+' + hp, 'heal'); if (mp) addText(P.x + 7, P.y - 26, '+' + mp, 'mana');
  G.fx.push({ k: 'eat', x: P.x, y: P.y - 24, icon: f.icon, t: 0, dur: 0.8 });
  bubble(P, choice([tt('play/food.4'), tt('play/food.5'), tt('play/food.6'), tt('play/food.7'), tt('play/food.8')]), 1);
  sfx('eat'); pd.stats.eaten++; return true;
}
export function quickFood(kind) {
  if (G.walk) { toast(tt('play/food.11'), 'warn'); sfx('warn'); return; }
  if (hardOn() && G.P.eatCd > 0) { bubble(G.P, tt('play/food.12', { v1: Math.ceil(G.P.eatCd) }), 0.8); return; } // 하드 보스: 음식은 4초에 한 번
  const P = G.P, st = G.st, missing = kind === 'hp' ? st.hp - P.hp : st.mp - P.mp;
  const pick = pickQuickFood(kind, missing, kind === 'hp' && P.hp < st.hp * POT_EMERG);
  if (!pick) { toast(kind === 'hp' ? tt('play/food.9') : tt('play/food.10'), 'warn'); sfx('warn'); return; }
  eatFood(pick);
}
/** 물약(음식) 먹는 기준 (12/9 게시판 8·9번 이신모찌 「물약 충분한데 잘 안 먹어서 죽음 · 100% 차는 음식을 안 먹음 · 가장 좋은 것만 먹는 설정」)
 *  potHp = 자동사냥·보리 「언니줘!」가 먹는 HP %(기본 50) · potMode save = 모자란 만큼 맞는 작은 음식부터(최고급은 아낌) / best = 가장 많이 차는 음식부터(최고급 포함)
 *  HP 가 POT_EMERG(25%) 아래면 방식과 상관없이 가장 많이 차는 음식(최고급 포함) */
/** 음식 팔기 (12/9 사용자 「버리는 게 아니라 파는 것, 사는 값의 80% 정도」): 배달앱 값의 80%, 상점에 없는 음식(김밥·음료)은 비슷한 음식 값(70G) 기준 */
export const FOOD_SELL = 0.8;
// 음식 999개 제한(12/15 게시판 10번)은 12/19 게시판 12번 이신모찌 「물약 보유량이 너무 적어서 금방 쓰고 죽음 · 예전으로」로 없앰 — 정리는 음식 탭 「팔기」로
export const foodSellPrice = id => Math.max(1, Math.round((FOODS[id].price || 70) * FOOD_SELL));
export const POT_EMERG = 0.25, POT_HPS = [30, 40, 50, 60, 70];
export const potHp = (pd = G.pd) => (pd && pd.potHp) || 50;
export const potBest = (pd = G.pd) => !!pd && pd.potMode === 'best';
export function pickQuickFood(kind, missing, emerg) {
  if (G.walk) return null; // 보리 산책에선 가방 음식을 못 먹음
  const st = G.st, pd = G.pd, best = emerg || potBest(pd);
  const val = id => FOODS[id][kind] * (kind === 'hp' ? st.hp : st.mp) * st.foodMul;
  const has = id => pd.foods[id] > 0 && FOODS[id][kind] > 0;
  if (best) { const all = FOOD_ORDER.filter(has).sort((a, b) => val(b) - val(a) || (PREMIUM.includes(a) ? 1 : 0) - (PREMIUM.includes(b) ? 1 : 0)); return all[0] || null; }
  const cands = FOOD_ORDER.filter(id => has(id) && !PREMIUM.includes(id));
  if (!cands.length) return PREMIUM.find(id => pd.foods[id] > 0) || null;
  cands.sort((a, b) => val(a) - val(b));
  return cands.find(id => val(id) >= missing) || cands[cands.length - 1];
}
