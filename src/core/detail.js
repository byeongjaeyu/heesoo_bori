// ===================== 희수 정보에 보이는 자세한 것 (12/25 사용자 「랭킹에서 캐릭터 클릭하면 현황·착용 장비·스킬·직업 볼 수 있는 창 · 광장에서 다른 사람 눌러도」) =====================
// 랭킹에 올리는 스냅샷(pvpSnap)에 det 로 같이 실림 → 창은 ui/herocard.js. 전투력·PvP 계산에는 안 씀(보이기만).
// 남이 보낸 값이므로 읽을 땐 꼭 readDet 를 거칠 것 — 모르는 장비·옵션은 버리고 숫자는 숫자로.
import { BOOK_ALL, BSLOTS, ITEMS, ITEM_DEFS, SKILLS, SLOTS, defOf } from './data.js';
import { chClr, chKeys } from './chapter.js';
import { isFate } from './enhance.js';
import { REF_KEYS, refOf } from './refine.js';
import { jobOf } from './job.js';
import { TRAIT, TR_IDS, trOf } from './trait.js';
import { cardAtk } from './card.js';
import { huntStarSum } from './hunt.js';
import { hardN } from './hard.js';

/** 기록 칸: 총 회차 · 깬 장 · 보스 타워 층 · 몰이 단계(새 사냥터만 — infBest 는 예전 할로윈 웨이브라 뜻이 다름) · 단골 도장 · 도감 칸 · 카드 공격력(0.1%) · 보스 던전 깬 수 · 깬 던전 종류 · 잡은 수 · 산책 완주 · 하드 훈장 · 기강 급수(번호 + 1) */
const DET_REC = ['lp', 'ch', 'tw', 'hu', 'st', 'bk', 'cd', 'dg', 'dk', 'kl', 'wk', 'hd', 'sg'];

/** 내 세이브 → { g: { 부위: [장비, 강화, 레벨, 운명, [[옵션, 등급, 값]…]] }, sk: { 스킬: 레벨 }, r: { 기록 }, bm: 보스 피해 } */
export function snapDet(/** @type {SaveData} */ pd, st) {
  const g = {}, put = (sl, k) => { if (!k || !ITEMS[k]) return; const R = refOf(pd, k); g[sl] = [defOf(k), (pd.enh || {})[k] || 0, (pd.ilv || {})[k] || 0, isFate(pd, k) ? 1 : 0, ((R && R.lines) || []).map(l => [l.k, l.g, l.v])]; };
  for (const sl of SLOTS) put(sl, pd.eq[sl]); if (pd.boriJoined) for (const sl of BSLOTS) put(sl, (pd.beq || {})[sl]);
  const sk = {}; for (const id in SKILLS) if ((pd.skills || {})[id]) sk[id] = pd.skills[id];
  const C = chKeys(), clr = (pd.dboss || {}).clr || {};
  const j = jobOf(pd), u = {}; if (j) for (const [id, l] of Object.entries(trOf(pd, j))) if (l) u[id] = l; // 스킬 강화 { 스킬: 레벨 } (12/26 하루 쓴 예전 칸 t 는 안 읽음)
  return { g, sk, u, bm: Math.round((st.bossMul || 1) * 1000) / 1000, r: { lp: C.reduce((a, c) => a + chClr(pd, c), 0), ch: C.filter(c => chClr(pd, c) > 0).length, tw: (pd.tower || {}).best || 0, hu: Math.max(0, ...Object.values((pd.hunt || {}).b || {})), st: huntStarSum(pd), bk: st.book || 0, cd: Math.round(cardAtk(pd) * 1000), dg: Object.values(clr).reduce((a, n) => a + n, 0), dk: Object.keys(clr).length, kl: (pd.stats || {}).kills || 0, wk: (pd.walk || {}).clr || 0, hd: hardN(pd), sg: ((pd.sand || {}).g ?? -1) + 1 } };
}

const dNum = (v, max = 1e12) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0; };
const dOwn = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** 스냅샷 → 화면에 쓸 값 (예전 스냅샷이면 full = false: 무기·보리 장난감 말고는 강화를 모름) */
export function readDet(/** @type {any} */ snap) {
  const s = snap && typeof snap === 'object' ? snap : {}, D = s.det && typeof s.det === 'object' ? s.det : null, G0 = (D && D.g) || {}, eq = s.eq || s.vis || {}, beq = s.beq || {};
  /** @type {Record<string, { id: string, e: number, l: number, f: boolean, r: { k: string, g: number, v: number, x: number }[] }>} */ const gear = {};
  for (const sl of [...SLOTS, ...BSLOTS]) {
    const a = Array.isArray(G0[sl]) ? G0[sl] : null, id = a ? a[0] : SLOTS.includes(/** @type {any} */ (sl)) ? eq[sl] : s.bori ? beq[sl] : null; if (!dOwn(ITEM_DEFS, id) || ITEMS[id].slot !== sl) continue;
    gear[sl] = { id, e: Math.floor(a ? dNum(a[1], 30) : dNum(sl === 'weapon' ? s.enh : sl === 'btoy' ? s.tenh : 0, 30)), l: Math.floor(a ? dNum(a[2], 9999) : 0), f: !!(a && a[3] && ITEMS[id].rar === 6),
      r: a && Array.isArray(a[4]) ? a[4].slice(0, 3).filter(l => Array.isArray(l) && REF_KEYS.includes(l[0])).map(l => ({ k: l[0], g: Math.min(3, Math.floor(dNum(l[1]))), v: dNum(l[2], 999), x: 1 })) : [] };
  }
  const sk0 = (D && D.sk) || s.sk || {}, sk = {}; for (const id in SKILLS) { const n = Math.min(SKILLS[id].max, Math.floor(dNum(sk0[id]))); if (n) sk[id] = n; }
  const u0 = (D && D.u) || {}, u = /** @type {Record<string, number>} */ ({}); for (const id of TR_IDS) { const l = Math.floor(dNum(u0[id], TRAIT.max)); if (l) u[id] = l; }
  const R0 = (D && D.r) || {}, r = /** @type {Record<string, number>} */ ({}); for (const k of DET_REC) r[k] = Math.floor(dNum(R0[k])); if (!D) { r.bk = Math.floor(dNum(s.book)); } r.ch = Math.min(chKeys().length, r.ch); r.bk = Math.min(BOOK_ALL.length, r.bk);
  const du = s.duel || {}, ev = Array.isArray(du.ev) ? du.ev : [], off = Array.isArray(du.off) ? du.off : [];
  return { full: !!D, gear, sk, u, r, bm: D ? dNum(D.bm, 99) : 0, ev: c => ev.includes(c), off: id => off.includes(id), lv: Math.floor(dNum(s.lv, 999)) || 1, aw: Math.floor(dNum(s.aw)), atk: dNum(s.atk), hp: dNum(s.hp), def: dNum(s.def), crit: dNum(s.crit, 1), cd: dNum(s.critMul, 99), spd: dNum(s.spd, 99), bmul: dNum(s.boriMul, 99), skm: dNum(s.skm, 999), achN: Math.floor(dNum(s.achN)), bori: !!s.bori };
}
