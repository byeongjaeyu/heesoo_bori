// ===================== 쿠폰 보상 넣기 (12/23) — 규칙만, 화면은 features/coupon.js · 서버는 supabase/coupon.sql =====================
// 쿠폰 하나 = 보상 여러 줄 [{ k: 종류, … }]. 종류는 CPN_KINDS (서버 hb_coupon_make 가 같은 목록으로 검사, 테스트가 비교).
//   gold·stones·lv·sp·stamp n / auto n(시간) / food id·n / item id·n·enh·ilv·ref([[옵션, 등급 0~3], …], 그 부위에 붙는 옵션만 — REF_POOL) / gear rar·n(그 등급 아무거나) / items rar(그 등급 전 부위)
//   hair id / title id(업적 표의 칭호) / look id(꾸미기 한 벌 옷 — core/costume.js COSTUMES) / dg n·walk n(오늘 하루 도전 +n) / pack n(1 뉴비·2 성장 패키지) / jelly n(젤리 — 서버 지갑) / bxp·bgold·bat n(경험치 부스터·골드 부스터·보조배터리)
// 새 종류를 더할 때: CPN_KINDS · cpnOk · cpnApply · features/coupon.js cpnCard · supabase/coupon.sql (hb_coupon_kinds · hb_coupon_make · 골드처럼 서버가 세는 값이면 hb_coupon_sum).
import { BOOST_KIND, boostGive } from './boost.js';
import { DUNGEONS } from './chapter.js';
import { cosGive, costumeOf } from './costume.js';
import { FOODS, HAIRS, ITEMS } from './data.js';
import { addItem, keysOf, ownsDef } from './items.js';
import { MAX_LV } from './progress.js';
import { refLineN, refPool, refRange } from './refine.js';
import { todayKey } from './util.js';
import { walkOf, walkStamp } from './walk.js';

export const CPN_KINDS = ['gold', 'stones', 'auto', 'lv', 'sp', 'food', 'item', 'gear', 'items', 'hair', 'title', 'look', 'stamp', 'dg', 'walk', 'pack', 'jelly', 'bxp', 'bgold', 'bat'];
/** 코드 다듬기: 띄어쓰기·줄표 빼고 대문자 (서버 hb_coupon_norm 과 같게) */
export const cpnNorm = s => String(s || '').normalize('NFC').replace(/[\s_-]/g, '').toUpperCase().slice(0, 24);

/** 이 판이 줄 수 있는 보상인지 (예전 판에서 새 장비 쿠폰을 넣으면 false → 새로고침 안내) */
export const cpnOk = r => !!r && CPN_KINDS.includes(r.k) && (r.k === 'item' ? !!ITEMS[r.id] : r.k === 'look' ? !!costumeOf(r.id) : r.k === 'food' ? !!FOODS[r.id] : r.k === 'hair' ? HAIRS.some(h => h.k === r.id) : true);

/** 해당 등급 장비 전 부위를 주고, 더 높은 등급이면 착용 (운영자 선물 'items' 와 같이 씀) */
export function giftItems(/** @type {SaveData} */ pd, r) {
  const ids = Object.keys(ITEMS).filter(id => { const it = ITEMS[id]; return it.rar === r && it.tier && !it.bossOnly; });
  pd.book = pd.book || {}; pd.beq = pd.beq || { bcloth: null, btoy: null };
  for (const id of ids) {
    const it = ITEMS[id], k = keysOf(pd, id)[0] || addItem(pd, id); pd.book[id] = 1;
    const cur = ITEMS[it.bori ? pd.beq[it.slot] : pd.eq[it.slot]];
    if (!cur || (cur.rar || 0) < r) { if (it.bori) pd.beq[it.slot] = k; else pd.eq[it.slot] = k; }
  }
  return ids;
}
/** 장비 1개 (강화·레벨·재련 옵션까지). 그 부위에 시작 장비를 끼고 있었으면 바로 낌 */
function giveGear(/** @type {SaveData} */ pd, id, r) {
  const it = ITEMS[id], k = addItem(pd, id, Math.floor(r.enh || 0)), eq = /** @type {any} */ (it.bori ? (pd.beq = pd.beq || { bcloth: null, btoy: null }) : pd.eq), cur = ITEMS[eq[it.slot]];
  if (r.ilv) (pd.ilv = pd.ilv || {})[k] = Math.floor(r.ilv);
  const ln = (Array.isArray(r.ref) ? r.ref : []).filter(l => refPool(it).includes(l[0])).slice(0, refLineN(it)).map(([o, g]) => { const R = refRange(o, g); return { k: o, g, v: Math.round((R[0] + Math.random() * (R[1] - R[0])) * 10) / 10, x: 1 }; });
  if (ln.length) (pd.ref = pd.ref || {})[k] = { lines: ln, n: 0 };
  if (!cur || cur.start) eq[it.slot] = k;
  if (it.bori) pd.newBori = true; else pd.newItem = true;
  return { k: 'item', id, n: 1, enh: Math.floor(r.enh || 0) };
}
/** 그 등급 아무 장비 하나 — 안 가진 것부터 (불멸은 보스 던전 것 포함, 그 아래는 보스 전용 빼고) */
function gearPick(/** @type {SaveData} */ pd, rar) {
  const all = Object.keys(ITEMS).filter(id => { const it = ITEMS[id]; return it.rar === rar && !it.start && !it.job && !it.quest && (rar >= 6 || !it.bossOnly) && (!it.bori || pd.boriJoined); });
  const no = all.filter(id => !ownsDef(pd, id)), L = no.length ? no : all; return L[Math.floor(Math.random() * L.length)];
}
/** 보상을 세이브에 넣고, 화면에 보여 줄 목록을 돌려줌. pack = 패키지 넣기 (features/pack.js packGrant) */
export function cpnApply(/** @type {SaveData} */ pd, rewards, pack = /** @type {(n: number) => any} */ (() => { })) {
  const out = /** @type {any[]} */ ([]);
  for (const r of rewards) {
    const n = Math.max(1, Math.floor(Number(r.n) || 1)), k = r.k;
    if (k === 'gold') pd.gold = (pd.gold || 0) + n;
    else if (k === 'stones') pd.stones = (pd.stones || 0) + n;
    else if (k === 'auto') pd.autoBonus = (pd.autoBonus || 0) + n * 3600;
    else if (k === 'sp') pd.sp = (pd.sp || 0) + n;
    else if (k === 'lv') { // 50을 넘는 만큼은 각성 단계로 (포인트도 같이)
      const a = pd.lv, w = pd.aw || 0;
      for (let i = 0; i < n; i++) if (pd.lv < MAX_LV) { pd.lv++; pd.sp = (pd.sp || 0) + 1; pd.xp = 0; } else { pd.aw = (pd.aw || 0) + 1; pd.ap = (pd.ap || 0) + 1; }
      if (pd.lv > a) out.push({ k: 'lv', n: pd.lv - a, to: pd.lv }); if ((pd.aw || 0) > w) out.push({ k: 'aw', n: (pd.aw || 0) - w, to: pd.aw }); continue;
    }
    else if (k === 'food') pd.foods[r.id] = (pd.foods[r.id] || 0) + n;
    else if (k === 'item') { for (let i = 0; i < n; i++) giveGear(pd, r.id, r); out.push({ k, id: r.id, n, enh: Math.floor(r.enh || 0) }); continue; }
    else if (k === 'gear') { for (let i = 0; i < n; i++) { const id = gearPick(pd, r.rar); if (id) out.push(giveGear(pd, id, r)); } continue; }
    else if (k === 'items') { out.push({ k, rar: r.rar, n: giftItems(pd, r.rar).length }); continue; }
    else if (k === 'hair') { (pd.hairs = pd.hairs || {})[r.id] = 1; if (!(pd.look && pd.look.hair) || pd.look.hair === 'base') pd.look = Object.assign({}, pd.look, { hair: r.id }); }
    else if (k === 'title') { pd.ach = Object.assign({}, pd.ach, { [r.id]: Date.now() }); if (!pd.title) pd.title = r.id; }
    else if (k === 'look') cosGive(pd, r.id);
    else if (k === 'stamp') walkStamp(pd, n);
    else if (k === 'walk') walkOf(pd).n -= n; // 오늘 하루 산책 +n
    else if (k === 'dg') { const d = pd.dboss = pd.dboss || /** @type {NonNullable<SaveData['dboss']>} */ ({}); if (d.day !== todayKey()) { d.day = todayKey(); d.t = {}; } const t = d.t = d.t || {}; for (const id in DUNGEONS) t[id] = (t[id] || 0) - n; }
    else if (k === 'pack') pack(n);
    else if (BOOST_KIND[k]) boostGive(pd, k, n);
    else if (k === 'jelly') { /* 지갑은 서버에 — hb_coupon_use 가 이미 넣음 (features/coupon.js 가 잔액을 다시 읽음) */ }
    else continue;
    out.push({ k, id: r.id, n });
  }
  return out;
}
