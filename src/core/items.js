// ===================== 장비 (개별 장비 키·도감·능력치 계산 calcStats) =====================
// ---------- 개별 장비 ----------
// pd.inv·enh·ilv·iexp·ref·eq·beq 는 '장비 키' 기준. 같은 장비 첫 개는 키 = 장비 이름(예전 세이브 그대로),
// 둘째부터 '이름#xxxx'. ITEMS[키]는 원래 장비 정의를 돌려줌(data.js Proxy). 세이브 밖으로 나갈 땐 defOf로 이름만.


import { boostMul } from './boost.js';
import { cardAtk } from './card.js';
import { emit } from './events.js';
import { sfx } from '../sys/audio.js';
import { cosOn } from './costume.js';
import { AWK, AWK_CDR, AWK_CDR_MAX, BOOK_ALL, CRIT_OVER, BOOK_PER_HP, BOOK_SETS, BSLOTS, EQ_SETS, HAIRS, ITEMS, SLOTS, bookIds, defOf } from './data.js';
import { chClr, kidNow } from './chapter.js';
import { refSum } from './refine.js';
import { powerOf } from './rules.js';
import { trOf } from './trait.js';
import { G } from './state.js';
import { ILV_BONUS, ILV_NEED, sk } from './save.js';
import { ENH_FX, brkMul, fateMul } from './enhance.js';
import { awkLv, msGot, towerAura, towerBest } from './progress.js';
import { guildMul } from './guild.js';
import { sandBuff } from './sand.js';
import { hardAura } from './hard.js';
import { jobApply, jobFeedOk, jobSigDef } from './job.js';
import { walkApply, walkEst, walkOf } from './walk.js';
import { gritApply } from './novice.js';
import { boriApply } from './bori.js';
import { souvApply } from './souv.js';
import { tt } from '../sys/i18n.js';

export const BAG_MAX = 300;
export const keysOf = (/** @type {SaveData} */ pd, id) => Object.keys(pd.inv || {}).filter(k => defOf(k) === id);
export const ownsDef = (/** @type {SaveData} */ pd, id) => keysOf(pd, id).length > 0;
/** 새 장비 키. 거래로 넘긴 키(pd.tkeys)는 서버가 묘비로 기억하니 다시 쓰지 않음 */
function newItemKey(/** @type {SaveData} */ pd, id) { const gone = pd.tkeys || []; if (!pd.inv[id] && !gone.includes(id)) return id; let k; do k = id + '#' + Math.random().toString(36).slice(2, 6); while (pd.inv[k] || gone.includes(k)); return k; }
/** 장비 1개 추가 → 키. 도감도 등록 */
export function addItem(/** @type {SaveData} */ pd, id, enh) {
  const k = newItemKey(pd, id); pd.inv[k] = 1; pd.book = pd.book || {}; pd.book[id] = 1;
  if (enh) { pd.enh = pd.enh || {}; pd.enh[k] = enh; } (pd.nk = pd.nk || {})[k] = 1; return k; // nk = 아직 안 본 새 장비 (장비 탭 「NEW」 표시)
}
/** 장비 1개 없애기 (강화·레벨·재련 기록도 같이) */
export function dropItem(/** @type {SaveData} */ pd, k) { delete pd.inv[k]; for (const m of [pd.enh, pd.ilv, pd.iexp, pd.ref, pd.fate, pd.nk]) if (m) delete m[k]; }
/** 같은 장비가 또 나오면 보관할지 (pd.keepDup = 이 등급 이상 보관, 없으면 강화석) */
export const keepDupOf = (/** @type {SaveData} */ pd, it) => pd.keepDup != null && it.rar >= pd.keepDup && Object.keys(pd.inv).length < BAG_MAX;
export const ilvOf = id => ((G.pd && G.pd.ilv) || {})[id] || 0;
const ilvMul = id => 1 + ILV_BONUS * ilvOf(id);
export function feedEquip(it) {
  const pd = G.pd, cur = it.bori ? (pd.beq || {})[it.slot] : pd.eq[it.slot], ci = ITEMS[cur];
  if (!ci || (ci.rar !== it.rar && !jobFeedOk(pd, cur, it))) return false;
  pd.ilv = pd.ilv || {}; pd.iexp = pd.iexp || {}; const n = (pd.iexp[cur] || 0) + 1;
  if (n >= ILV_NEED) {
    pd.iexp[cur] = 0; pd.ilv[cur] = (pd.ilv[cur] || 0) + 1; calcStats(); sfx('lvl');
    emit('toast', tt('core/items.1', { name: ci.name, v1: pd.ilv[cur], v2: Math.round(ILV_BONUS * 100 * pd.ilv[cur]) }), 'lvl');
    const who = it.bori ? G.bori : G.P; if (who) { G.fx.push({ k: 'lvl', x: who.x, y: who.y, t: 0, dur: 1.0 }); emit('bubble', who, it.bori ? tt('core/items.2') : tt('core/items.3'), 1.3); }
  } else { pd.iexp[cur] = n; emit('toast', tt('core/items.4', { name: it.name, name2: ci.name, n, ILV_NEED }), 'sub'); sfx('coin'); }
  return true;
}
/** 실제 착용 장비 이름 (개별 키 → 장비 이름) */
export function visEqRaw(/** @type {SaveData} */ pd) { const e = /** @type {Record<HeroSlot, ItemId>} */ ({}); for (const sl of SLOTS) e[sl] = defOf(pd.eq[sl]); return e; }
/** 화면에 보이는 모습: 낀 장비 + 꾸미기 한 벌 옷(cos). 예전 장비 겉모습(pd.look 의 부위 칸)은 12/23부터 안 씀 — 세이브 값은 그대로 둠 */
export function visEq(pd) {
  const e = /** @type {Record<HeroSlot, ItemId> & { cos?: string }} */ (visEqRaw(pd)), k = cosOn(pd, 'h'); if (k) e.cos = k;
  return e;
}
/** 지금 낀 장비 이름들 (세트 개수 세기용) */
export const wornSet = (/** @type {SaveData} */ pd) => new Set([...SLOTS.map(sl => defOf(pd.eq[sl])), ...BSLOTS.map(sl => pd.beq && pd.beq[sl] ? defOf(pd.beq[sl]) : '')]);
/** 착용 세트: 지금 끼고 있는 개수 */
export function eqSetN(pd, S, on = wornSet(pd)) { let n = 0; for (const id of S.ids) if (on.has(id)) n++; return n; }
/** 세트 효과 이름 (12/25): 표에 적는 키 → 화면 글. 세트 표(tiers)는 [개수, { 키: 값 }] */
const SET_FX = /** @type {Record<string, (v: number) => string>} */ ({
  atk: v => tt('core/items.5', { v1: v }), def: v => tt('core/items.6', { v1: v }), hp: v => tt('core/items.7', { v1: v }), crit: v => tt('core/items.8', { v1: v }), cd: v => tt('core/items.9', { v1: v }), boss: v => tt('core/items.10', { v1: v }),
  skill: v => tt('core/items.11', { v1: v }), aspd: v => tt('core/items.12', { v1: v }), spd: v => tt('core/items.13', { v1: v }), cdr: v => tt('core/items.14', { v1: v }), bori: v => tt('core/items.15', { v1: v }),
  gold: v => tt('core/items.16', { v1: v }), drop: v => tt('core/items.17', { v1: v }), xp: v => tt('core/items.18', { v1: v }), regen: v => tt('core/items.19', { v1: v })
});
/** 세트 단계 한 줄: 「4개: 공격 +10%」 */
export const tierTxt = ([n, m]) => tt('core/items.20', { n, v1: Object.keys(m).map(k => SET_FX[k](Math.round(m[k] * 1000) / 10)).join(' · ') });
for (const S of EQ_SETS) S.tierTxt = S.tiers.map(tierTxt); // V2 판(src-v2)이 S.tierTxt 를 그대로 읽음 — 새 세트는 이 파일보다 앞(ORDER)에서 등록할 것
export const hairPal = k => HAIRS.find(h => h.k === k) || HAIRS[0];
/** 헤어 색 해금 여부 */
export function hairOk(pd, h) {
  if (!h.need || (pd.hairs && pd.hairs[h.k])) return true; // hairs = 쿠폰으로 받은 헤어
  if (h.need === 'book10') return bookStats(pd).n >= 10;
  if (h.need === 'book25') return bookStats(pd).n >= 25;
  if (h.need === 'loop5') return (pd.cleared || 0) >= 4;
  if (h.need === 'enh25') return Object.values(pd.enh || {}).some(v => v >= 25);
  if (h.need === 'aw50') return (pd.aw || 0) >= 50;
  if (/^ch\d+$/.test(h.need)) return chClr(pd, +h.need.slice(2)) >= 1; // 장 클리어 헤어 (장 파일 hair)
  if (h.need === 'lp20') return msGot(pd, 20);
  if (h.need === 'lp50') return msGot(pd, 50);
  if (h.need === 'tw30') return towerBest(pd) >= 30;
  if (h.need === 'walk10') return walkOf(pd).clr >= 10;
  if (h.need === 'pack') return !!(pd.pack && pd.pack.got);
  return false;
}
/** 도감 상태 (보유·착용 중인 장비는 자동 등록) */
/** 도감 세트마다 들어가는 장비 이름 (장비표는 켜진 뒤 안 바뀌므로 한 번만 계산 — calcStats 의 대부분을 먹던 곳, 12/22) */
const BOOK_MEMO = new Map();
const bookIdsOnce = s => { let v = BOOK_MEMO.get(s.k); if (!v) BOOK_MEMO.set(s.k, v = bookIds(s)); return v; };
export function bookStats(pd) {
  const b = pd.book = pd.book || {};
  for (const k in pd.inv) if (ITEMS[k] && !ITEMS[k].start) b[defOf(k)] = 1;
  const n = BOOK_ALL.filter(id => b[id]).length, done = {};
  for (const s of BOOK_SETS) done[s.k] = bookIdsOnce(s).every(id => b[id]);
  return { n, done };
}
/** 5장(어린 시절 `kidNow`)에서 「추억의 나무자재」(memory) 를 들면: 가진 무기 중 가장 센 것의 능력치·강화·장비 레벨·돌파를 빌려 씀 (무기 모양·사거리는 나무자재 그대로). 그 밖엔 착용 무기 키 */
export function memoryKey(pd) {
  const w = pd.eq.weapon, it = ITEMS[w]; if (!it || !it.memory || !kidNow()) return w;
  let best = w, bv = -1;
  for (const k of Object.keys(pd.inv)) { const d = ITEMS[k]; if (!d || d.slot !== 'weapon' || d.memory || d.bori) continue; const v = (d.atk || 0) * ilvMul(k) * brkMul(k) * fateMul(k) + ENH_FX.weapon.atk * ((pd.enh || {})[k] || 0); if (v > bv) { bv = v; best = k; } }
  return best;
}
/** PvP 상대: 세이브 대신 랭킹 스냅샷 능력치(snapSt)를 그대로 쓰고 버프만 더함 (play/duel.js) */
function snapStats(pd, base) {
  const st = Object.assign({}, base), B = (G.P && G.P.buffs) || {}; let a = 0, c = 0; for (const k in B) { a += B[k].atk || 0; c += B[k].crit || 0; }
  st.atk = Math.round(st.atk * (1 + a)); st.crit = Math.min(1, st.crit + c); G.st = st; if (G.P) { G.P.hp = Math.min(G.P.hp, st.hp); G.P.mp = Math.min(G.P.mp, st.mp); } return st;
}
export function calcStats() {
  const pd = G.pd, lv = pd.lv; { const base = /** @type {any} */ (pd).snapSt; if (base) return snapStats(pd, base); }
  const st = { hp: 100 + (lv - 1) * 22, mp: 50 + (lv - 1) * 8, atk: 10 + (lv - 1) * 3.5, def: 2 + (lv - 1) * 1.2, spd: 1, crit: 0.08, critMul: 1.6 };
  const wk = memoryKey(pd), eqk = sl => sl === 'weapon' ? wk : pd.eq[sl]; // 5장 나무자재 추억 보정
  for (const slot of SLOTS) { const it = jobSigDef(pd, eqk(slot)) || ITEMS[eqk(slot)]; if (!it) continue; const m = ilvMul(eqk(slot)) * brkMul(eqk(slot)) * fateMul(eqk(slot)); st.hp += (it.hp || 0) * m; st.mp += (it.mp || 0) * m; st.atk += (it.atk || 0) * m; st.def += (it.def || 0) * m; st.spd += (it.spd || 0) * m; st.crit += (it.crit || 0) * m; st.critMul += (it.cd || 0) * m; st.aspd = (st.aspd || 0) + (it.aspd || 0) * m; }
  st.spd += 0.05 * sk('shop'); st.goldMul = 1 + 0.15 * sk('shop');
  st.hp = Math.round(st.hp * (1 + 0.05 * sk('mukbang'))); st.foodMul = 1 + 0.2 * sk('mukbang');
  st.enhs = {}; for (const sl of SLOTS) { const en = (pd.enh || {})[eqk(sl)] || 0; st.enhs[sl] = en; const f = ENH_FX[sl]; for (const k in f) if (k !== 'txt') st[k] += f[k] * en; } st.enh = st.enhs.weapon;
  for (const sl of BSLOTS) st.atk += ENH_FX[sl].atk * ((pd.enh || {})[(pd.beq || {})[sl]] || 0); // 보리 장비 강화 = 희수 공격도 (보리 공격은 아래에서)
  st.atk += AWK.atk.per * awkLv('atk'); st.def += AWK.def.per * awkLv('def'); st.crit += AWK.crit.per * awkLv('crit');
  st.skillMul = 1 + AWK.skill.per * awkLv('skill');
  const bk = bookStats(pd); st.book = bk.n;
  st.hp += BOOK_PER_HP * bk.n + (bk.done.r0 ? 80 : 0); if (bk.done.r1) st.atk += 12; if (bk.done.r2) st.def += 12; if (bk.done.r3) st.crit += 0.03;
  for (const s of BOOK_SETS) if (s.mul && bk.done[s.k]) { st.atk *= s.mul; st.def *= s.mul; } if (bk.done.r4) st.atk *= 1.05; if (bk.done.r5) { st.atk *= 1.05; st.def *= 1.05; st.hp *= 1.05; } st.hp = Math.round(st.hp);
  if (G.P && G.P.buffs) { let ba = 0, bc = 0; for (const k in G.P.buffs) { ba += G.P.buffs[k].atk || 0; bc += G.P.buffs[k].crit || 0; } st.atk *= 1 + ba; st.crit += bc; }
  // 재련 추가 옵션
  { const R = refSum(pd); st.atk *= 1 + (R.atkP || 0) / 100; st.def *= 1 + (R.defP || 0) / 100; st.hp = Math.round(st.hp * (1 + (R.hpP || 0) / 100)); st.crit += (R.crit || 0) / 100; st.critMul += (R.critD || 0) / 100;
    st.spd *= 1 + (R.spdP || 0) / 100; st.goldMul *= (1 + (R.goldP || 0) / 100) * boostMul(pd, 'g'); st.bossMul = 1 + (R.bossP || 0) / 100; }
  // 착용 세트: 끼고 있는 개수마다 단계별 효과 (chapters/sets.js · dgN.js, 효과 이름은 위 SET_FX)
  let setBori = 0, setCdr = 0; st.dropMul = 1; st.xpMul = 1;
  { const on = wornSet(pd); for (const S of EQ_SETS) { const n = eqSetN(pd, S, on); if (n < S.tiers[0][0]) continue; for (const [need, m] of S.tiers) if (n >= need) {
    st.atk *= 1 + (m.atk || 0); st.def *= 1 + (m.def || 0); st.hp = Math.round(st.hp * (1 + (m.hp || 0))); st.critMul += m.cd || 0; st.bossMul += m.boss || 0; st.crit += m.crit || 0;
    st.skillMul += m.skill || 0; st.aspd = (st.aspd || 0) + (m.aspd || 0); st.spd += m.spd || 0; st.goldMul *= 1 + (m.gold || 0); st.dropMul += m.drop || 0; st.xpMul += m.xp || 0; st.regen = (st.regen || 0) + (m.regen || 0); setBori += m.bori || 0; setCdr += m.cdr || 0; } } }
  // 탑의 기운: 보스 타워 10층마다 +1%
  { const ta = towerAura(pd); st.towerAura = ta; if (ta) { st.atk *= 1 + ta; st.def *= 1 + ta; st.hp = Math.round(st.hp * (1 + ta)); } }
  // 하드 훈장: 하드 보스를 처음 깰 때마다 공격력·최대 HP +0.5% (core/hard.js)
  { const ha = hardAura(pd); if (ha) { st.atk *= 1 + ha; st.hp = Math.round(st.hp * (1 + ha)); } }
  // 몬스터 카드: 모은 카드만큼 공격력 % (core/card.js)
  { const ca = cardAtk(pd); st.cardAtk = ca; st.atk *= 1 + ca; }
  // 길드: 레벨마다 공격력·최대 HP·골드·경험치 +1% (core/guild.js)
  { const gm = guildMul(pd); if (gm) { st.atk *= 1 + gm; st.hp = Math.round(st.hp * (1 + gm)); st.goldMul *= 1 + gm; st.xpMul += gm; } }
  // 기강잡기 1·2·3등 길드: 다음 주 내내 (core/sand.js)
  { const sb = sandBuff(pd); if (sb) { st.atk *= 1 + sb.atk; st.hp = Math.round(st.hp * (1 + sb.atk)); st.goldMul *= 1 + sb.gold; st.xpMul += sb.gold; } }
  // 각성 HP·MP: 1pt당 +0.5% (고정값보다 작으면 고정값), MP 는 스킬 쿨타임도 줄임
  { const h = awkLv('hp'), m = awkLv('mp'); st.hp = Math.round(st.hp + Math.max(AWK.hp.flat * h, st.hp * AWK.hp.per * h)); st.mp += Math.max(AWK.mp.flat * m, st.mp * AWK.mp.per * m); st.cdMul = (1 - Math.min(AWK_CDR_MAX, AWK_CDR * m)) * (1 - setCdr); }
  st.atk = Math.round(st.atk); st.def = Math.round(st.def); st.mp = Math.round(st.mp);
  st.weapon = ITEMS[pd.eq.weapon].w; souvApply(pd, st); st.moveSpd = 66 * st.spd;
  st.boriMul = 1 + AWK.bori.per * awkLv('bori'); for (const sl of BSLOTS) { const it = ITEMS[(pd.beq || {})[sl]]; if (it) st.boriMul += (it.bdmg || 0) * ilvMul(pd.beq[sl]) * brkMul(pd.beq[sl]); }
  for (const sl of BSLOTS) { const en = (pd.enh || {})[(pd.beq || {})[sl]] || 0; st.enhs[sl] = en; st.boriMul += ENH_FX[sl].boriMul * en; } st.toyEnh = st.enhs.btoy; st.clothEnh = st.enhs.bcloth; if (bk.done.bori) st.boriMul += 0.15; st.boriMul += setBori;
  jobApply(pd, st); gritApply(pd, st); walkApply(st); boriApply(st); // 보리 산책 간식 효과 (산책 중에만)
  if (st.crit > 1) { st.critOver = st.crit - 1; st.critMul += st.critOver * CRIT_OVER; } // 넘친 치명타 → 치명 피해 (12/10)
  st.crit = Math.min(1, st.crit); // 치명타는 100%까지 + 랭킹 서버 상한(snapMax.crit 1) — 렌즈로 넘을 수 있어서 11/29
  if (G.P && G.P.buffs) { let bb = 0, bd = 0; for (const k in G.P.buffs) { bb += G.P.buffs[k].bori || 0; bd += G.P.buffs[k].buddy || 0; } st.boriMul *= 1 + bb; st.buddyMul = (st.buddyMul || 1) * (1 + bd); } // 응원단장 떼창
  G.st = st;
  if (G.P) { G.P.hp = Math.min(G.P.hp, st.hp); G.P.mp = Math.min(G.P.mp, st.mp); }
  return st;
}
/** 이 장비를 끼면(en 을 주면 그 강화 단계로, id 가 비면 지금 그대로) 능력치가 어떻게 되는지. 지금 장비·능력치·HP 는 그대로 둠 (장비 탭 비교, 12/22) */
export function tryGear(/** @type {SaveData} */ pd, id, en) {
  const P0 = G.P, s0 = G.st; if (!id) { G.P = null; try { return calcStats(); } finally { G.P = P0; G.st = s0; } }
  const it = ITEMS[id], m = /** @type {any} */ (it.bori ? pd.beq || (pd.beq = /** @type {any} */ ({})) : pd.eq), had = it.slot in m, keep = m[it.slot], P = G.P, st0 = G.st, E = pd.enh = pd.enh || {}, hadE = id in E, e0 = E[id];
  G.P = null; m[it.slot] = id; if (en != null) E[id] = en;
  try { return calcStats(); } finally { if (had) m[it.slot] = keep; else delete m[it.slot]; if (hadE) E[id] = e0; else delete E[id]; G.P = P; G.st = st0; }
}
/** 능력치 → 전투력 (랭킹에 올리는 것과 같은 식 — 장비 비교는 이 숫자 하나로, 12/28) */
export const powSt = (st, pd) => { // 소수는 스냅샷(net/pvp.js pvpSnap)과 같은 자리로 — 로비·랭킹 숫자와 똑같이 나오게
  const r2 = v => Math.round((v || 1) * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  return powerOf({ atk: st.atk, hp: st.hp, def: st.def, crit: r3(st.crit), critMul: st.critMul, spd: r2(st.spd), bori: pd.boriJoined, boriMul: r2(st.boriMul), sk: pd.skills, skm: r2(st.skillMul), duel: { rm: r3(st.rateMul || 1), as: r3(st.aspd || 0), cd: r3(st.cdMul || 1) }, det: { bm: r3(st.bossMul || 1), u: trOf(pd) } });
};
/** 세기 어림 하나로: 초당 피해(치명 피해·공격 속도까지)와 버티는 힘을 섞음 — 처음 1장의 저절로 착용(noviceWear)만 씀. 메뉴 비교는 powSt */
export const gearWorth = (st, pd) => Math.pow(walkEst(st, pd) * (st.bossMul || 1) ** 0.4, 0.7) * Math.pow(st.hp * (1 + st.def / 250), 0.3);
