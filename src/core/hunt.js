// ===================== 사냥터 — 규칙 (12/25 사용자 「사냥터 개념이 무한던전 에버랜드 하나뿐인데 고쳐줘 · 스테이지별로 · 신화까지」) =====================
// 예전 「할로윈파티」(에버랜드 한 곳) 대신, 깬 스테이지는 모두 사냥터가 됨. 어디서 잡아도 경험치·골드 벌이는 비슷하고(난이도 = 내가 깬 가장 어려운 곳 기준) 나오는 장비가 다름.
//   나오는 것: 일반 ~ 신화. 그 장 신화 세트 중에서도 이 스테이지 보스가 주는 부위가 잘 나옴(HUNT.focus) + 장마다 하나뿐인 「단골 사은품」(신화, HUNT_GIFT). 초월·불멸은 안 나옴(모험 보스·보스 던전)
//   단골 도장: 사냥터마다 잡은 수를 셈 → 도장 1~5개, 도장마다 강화석 + 그 사냥터 장비가 더 잘 나옴. 도장 3개면 사은품 확정
// 진행은 play/inf.js(G.inf) · 고르는 창 ui/hunt.js · 드롭 굴리기 core/loot.js rollHunt
import { ITEMS, MONS, ZONES } from './data.js';
import { CHAPTERS, CH_Z0, chClr, chKey, chKeys, chOpen, zoneCh, zoneL } from './chapter.js';
import { loopEff } from './loop.js';
import { ownsDef } from './items.js';

export const HUNT = {
  /** 몇 마리마다 「한 판」(일일 미션·몰이 단계) · 몇 판마다 터줏대감(그 스테이지 보스) */
  wave: 40, bossEvery: 5,
  /** 사은품 확률(한 마리 — 도장 3개면 확정이라 겹쳐 나오는 몫, 12/28 1/30000 에서 줄임) · 신화·전설이 나올 때 이 스테이지 부위일 비율. 신화 확률은 모험과 같음(DROP_RATE — 예전 두 배는 없앰) */
  gift: 1 / 1000000, focus: 0.7,
  /** 모험보다 빽빽하게 몰려오므로 한 마리 값은 조금 낮게 (12/25 실제 세이브 네 개로 자동 사냥 — 벌이가 모험의 1.1~2배가 되게) */
  xp: 0.65, gold: 0.8,
  /** 단골 도장: 잡은 수 · 강화석 · 도장 하나마다 장비 드롭 +10% · 사은품 확정 도장 */
  star: [500, 3000, 10000, 30000, 80000], stone: [20, 60, 150, 300, 600], drop: 0.1, giftAt: 3
};
/** 세기: 내가 깬 가장 어려운 곳(단계) × m. ramp = 한 판마다 더 세지고 보상도 커짐 */
export const HUNT_MODES = [{ k: 'easy', m: 0.4 }, { k: 'mid', m: 0.7 }, { k: 'hard', m: 1 }, { k: 'ramp', m: 0.7, ramp: 1 }];
/** 장마다 하나뿐인 사은품. 10장은 아홉 가지 중 아직 없는 것 */
export const HUNT_GIFT = { 1: 'hg_cap', 2: 'hg_cooler', 3: 'hg_hammer', 4: 'hg_glove', 5: 'toy_caps', 6: 'hg_lens', 7: 'hg_vest', 8: 'hg_slip', 9: 'b_scarf9' };
/** 1·2장 신화(월급날 세트)는 보스가 안 주므로 스테이지마다 나눠 둠 (장 안 순서) */
const HUNT_C1 = [['cap_rainbow', 'toy_goldbone'], ['airshoes', 'b_xmas'], ['goosepad', 'glove_lace'], ['goldpan', 'limitbag', 'lens_heart']];

/** 이 사냥터에서 잘 나오는 부위 (등급 r) */
export function huntFocus(z, r) {
  const c = zoneCh(z), D = MONS[ZONES[z].boss].drops || [];
  if (r === 4 && c <= 2) return HUNT_C1[z - CH_Z0[c]] || [];
  return D.filter(id => ITEMS[id].rar === r);
}
/** 이 사냥터가 주는 사은품 (10장은 없는 것부터) — 다 가졌으면 겹쳐 나올 것 하나 */
export function huntGift(/** @type {SaveData} */ pd, z) {
  const c = zoneCh(z); if (HUNT_GIFT[c]) return HUNT_GIFT[c];
  const A = Object.values(HUNT_GIFT), no = A.filter(id => !ownsDef(pd, id)), L = no.length ? no : A; return L[Math.floor(Math.random() * L.length)];
}
export const huntGifts = z => HUNT_GIFT[zoneCh(z)] ? [HUNT_GIFT[zoneCh(z)]] : Object.values(HUNT_GIFT);

/** 내가 깬 가장 어려운 단계: 장마다 진행 중인 회차(첫 스테이지에 있으면 마지막으로 깬 회차)의 zoneL 중 최대 */
export function huntTop(/** @type {SaveData} */ pd) {
  const cl = pd.cleared || 0; let top = (pd.zone || 0) > 0 ? loopEff(cl) : cl > 0 ? loopEff(cl - 1) : 0;
  for (const c of chKeys()) {
    const o = pd[chKey(c)]; if (c === 1 || !o || !chOpen(pd, c)) continue;
    const n = o.cleared || 0, mid = (o.zone || CH_Z0[c]) > CH_Z0[c]; if (!mid && !n) continue; // 아직 시작 안 한 장
    top = Math.max(top, zoneL(pd, CH_Z0[c]) - loopEff(n) + loopEff(mid ? n : n - 1));
  }
  return top;
}
export const huntMode = k => HUNT_MODES.find(m => m.k === k) || HUNT_MODES[1];
export const huntL = (/** @type {SaveData} */ pd, k) => Math.round(huntTop(pd) * huntMode(k).m);
/** 열렸는지: 그 스테이지를 한 번 깼으면 (STAGE 1 은 처음부터) */
export function huntOpen(/** @type {SaveData} */ pd, z) {
  if (!pd || !ZONES[z]) return false; if (z === 0) return true; const c = zoneCh(z); if (!chOpen(pd, c)) return false;
  return chClr(pd, c) > 0 || z < (c === 1 ? pd.zone || 0 : (pd[chKey(c)] || {}).zone || 0);
}
export const huntZones = c => CHAPTERS[c].zones.map((_, i) => CH_Z0[c] + i);
/** 마지막으로 간 사냥터 — 없으면 열린 곳 중 가장 뒤 */
export function huntLast(/** @type {SaveData} */ pd) { const z = (pd.hunt || {}).z; if (z != null && huntOpen(pd, z)) return z; for (let i = ZONES.length - 1; i > 0; i--) if (huntOpen(pd, i)) return i; return 0; }

// ---------- 단골 도장 ----------
export const huntKills = (/** @type {SaveData} */ pd, z) => ((pd.hunt || {}).k || {})[z] || 0;
export const starsOf = n => HUNT.star.filter(s => n >= s).length;
export const huntStars = (/** @type {SaveData} */ pd, z) => starsOf(huntKills(pd, z));
/** 도장 모두 더한 수 (업적·로비) */
export const huntStarSum = (/** @type {SaveData} */ pd) => Object.values((pd.hunt || {}).k || {}).reduce((a, n) => a + starsOf(n), 0);
/** 잡은 수 더하기. 새로 찍힌 도장 목록 [{ star, stone, gift }] — 강화석은 여기서 바로, 사은품(gift = 장비 이름)은 부르는 쪽이 줌 */
export function huntAdd(/** @type {SaveData} */ pd, z, n = 1) {
  const H = pd.hunt = /** @type {NonNullable<SaveData['hunt']>} */ (pd.hunt || {}), K = H.k = H.k || {}; const a = starsOf(K[z] || 0); K[z] = (K[z] || 0) + n; const out = [];
  for (let s = a; s < starsOf(K[z]); s++) {
    const stone = HUNT.stone[s]; pd.stones = (pd.stones || 0) + stone; let gift = '';
    if (s + 1 === HUNT.giftAt) { const g = huntGift(pd, z); if (!ownsDef(pd, g)) gift = g; }
    out.push({ star: s + 1, stone, gift });
  }
  return out;
}
