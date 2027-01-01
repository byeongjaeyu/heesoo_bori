// ===================== 챕터 등록부 (11/27 장 단위 묶기) =====================
// 장 하나 = src/chapters/chN.js 파일 하나. 그 파일이 스테이지·몬스터·보스 패턴·스테이지 배경·장비·도감 세트·헤어·업적·컷신을 모아
// 맨 아래에서 regChapter({...}) 로 등록하면, 공용 표(ZONES·MONS·ITEMS·BOOK_SETS·EQ_SETS·HAIRS)에 들어가고
// 보스 패턴(AI, game.js)·배경(THEME, world.js)·업적(ACH, achv.js)·컷신 장면(story.js)·이야기 다시보기(replay.js)가 CHAPTERS 를 읽어 씀.
// 새 장 추가 = chN.js 하나 만들고 build/hb-build.mjs ORDER 에 'chapters/chN' 넣기 (+ 서버 장비표 갱신).
// 진행도: 1장 pd.zone/pd.cleared, N장 pd['chN'] {zone, cleared, intro, seen}. 지금 고른 장 pd.chap. 스테이지 번호(ZONES 순번)는 장 순서대로 이어짐



import { BOOK_ALL, BOOK_SETS, EQ_SETS, HAIRS, ITEM_DEFS, MONS, SKILL_EVO, SKILL_EVO2, ZONES } from './data.js';
import { mus } from '../sys/music.js';
import { loopEff } from './loop.js';
import { tt } from '../sys/i18n.js';
import { G } from './state.js';

/** @typedef {{ c: number, name: string, title: string, pick: string[], lv: number, baseL: number, zones: any[], mons: Record<string, any>, ai?: Record<string, Function>,
 *   themes?: Record<string, any>, items?: Record<string, any>, book?: any, eqSets?: any[], hair?: any, ach?: any[],
 *   kid?: boolean, noBori?: boolean, slow?: number,
 *   onZone?: Function, gate?: Function,
 *   cut?: { scenes: string[], draw: Function, actors: Function }, story: { prologue: [string, any[]], stages: Record<number, [string, any[]]>, mid?: Record<number, any>, ending: [string, any[]] },
 *   end?: { stats: (lv: string) => string, again: string } }} ChapterDef */
/** @type {ChapterDef[]} 장 번호로 찾음 (0번은 비어 있음) */
export const CHAPTERS = [];
/** 장마다 첫 스테이지 번호 · 시작 난이도 단계 · 이름 */
export const CH_Z0 = /** @type {Record<number, number>} */ ({}), CH_BASE_L = /** @type {Record<number, number>} */ ({}), CH_NAME = /** @type {Record<number, string>} */ ({});
/** 1장 스테이지 수 (운영자 선물 stage·할로윈·레이드는 1장 기준) */
export const CH1_N = 4;
/** @param {ChapterDef} def */
export function regChapter(def) {
  const c = def.c; CHAPTERS[c] = def; CH_Z0[c] = ZONES.length; CH_BASE_L[c] = def.baseL; CH_NAME[c] = def.name;
  for (const z of def.zones) ZONES.push(c > 1 ? Object.assign({ ch: c }, z) : z);
  Object.assign(MONS, def.mons);
  for (const [k, it] of Object.entries(def.items || {})) { ITEM_DEFS[k] = it; if (!it.start && !it.job && !it.quest) BOOK_ALL.push(k); }
  if (def.book) BOOK_SETS.push(Object.assign({ rar: -1, ch: c }, def.book));
  if (def.eqSets) EQ_SETS.push(...def.eqSets.map(S => Object.assign({ ch: c }, S)));
  if (def.hair) { const i = HAIRS.findIndex(h => h.k === 'silver'); HAIRS.splice(i < 0 ? HAIRS.length : i, 0, def.hair); } // 조건 헤어 사이(은발 앞)에 장 순서대로
}
/** 보스 던전 (12/7): 스테이지와 따로, 광장 → 지역 광장 → 보스 문으로 들어감. 던전 파일(chapters/dgN.js)이 regDungeon 으로 등록 */
export const DUNGEONS = /** @type {Record<string, any>} */ ({});
export function regDungeon(def) {
  DUNGEONS[def.id] = def; Object.assign(MONS, def.mons);
  for (const [k, it] of Object.entries(def.items || {})) { ITEM_DEFS[k] = Object.assign({ dg: def.id, bossOnly: 1 }, it); BOOK_ALL.push(k); }
  if (def.book) BOOK_SETS.push(Object.assign({ rar: -1, dg: def.id }, def.book));
  if (def.eqSets) EQ_SETS.push(...def.eqSets.map(S => S.imm ? S : Object.assign({ dg: def.id }, S)));
}
/** 장·던전에 안 묶인 장비 묶음 (12/25 템 개편 — 초월 하늘 세트·불멸 세트, chapters/sets.js). 일반 드롭 풀에 안 들어가게 모두 bossOnly, 어디서 나오는지는 core/loot.js 가 정함 */
export function regGear(def) {
  for (const [k, it] of Object.entries(def.items || {})) { ITEM_DEFS[k] = Object.assign({ bossOnly: 1 }, it); BOOK_ALL.push(k); }
  for (const b of def.books || []) BOOK_SETS.push(Object.assign({ rar: -1 }, b));
  if (def.eqSets) EQ_SETS.push(...def.eqSets);
}
export const chKeys = () => CHAPTERS.filter(Boolean).map(ch => ch.c);
/** 그 스테이지의 사냥 노래 (장마다 다름, 악보는 sys/music.js) */
export const chBgm = z => mus('f' + zoneCh(z));
export const zoneCh = z => { for (let c = CHAPTERS.length - 1; c > 1; c--) if (CHAPTERS[c] && z >= CH_Z0[c]) return c; return 1; };
const chLast = c => CH_Z0[c] + CHAPTERS[c].zones.length - 1;
export const isChLast = z => z >= chLast(zoneCh(z));
/** 2장 이상 진행도 키 */
export const chKey = c => 'ch' + c;
/** 그 장을 몇 번 깼는지 */
export const chClr = (pd, c) => c === 1 ? (pd.cleared || 0) : ((pd[chKey(c)] || {}).cleared || 0);
/** 열렸는지: 앞 장을 한 번 깨고 그 장 레벨 이상 (각성했으면 레벨 조건은 만족) */
export const chOpen = (pd, c) => { if (!pd) return false; if (c === 1) return true; const def = CHAPTERS[c]; return !!def && chClr(pd, c - 1) >= 1 && (pd.lv >= def.lv || (pd.aw || 0) > 0); };
/** 2장 이상 진행도 (없으면 만듦) */
export const chOf = (pd, c) => { const k = chKey(c); return pd[k] || (pd[k] = { zone: CH_Z0[c], cleared: 0 }); };
export const chCleared = (pd, z) => chClr(pd, zoneCh(z));
/** 그 스테이지의 난이도 단계 (몬스터 능력치·보상·드롭 등급) */
export const zoneL = (pd, z) => CH_BASE_L[zoneCh(z)] + loopEff(chCleared(pd, z));
/** 「모험 계속하기」로 갈 스테이지 */
export const curZone = pd => { const c = pd.chap || 1; return taleOn(pd, c) && chSee(pd, c) ? pd.tale.at : chByTale(pd, c) ? CH_Z0[c] : realZone(pd); };
/** 제 힘으로 온 스테이지 (이야기로 보는 중이어도 진짜 진행) — 방치 보상 계산용 */
export const realZone = pd => { let c = pd.chap || 1; while (c > 1 && !chOpen(pd, c)) c--; return c > 1 && chOpen(pd, c) ? chOf(pd, c).zone : (pd.zone || 0); };
export function setCurZone(pd, z) { const c = zoneCh(z); if (c === 1) pd.zone = z; else if (taleOn(pd, c)) pd.tale.at = z; else chOf(pd, c).zone = z; pd.chap = c; }
// 이야기로 이어 보기 (1/1, play/tale.js): 그 장을 지금 이야기로 보는 중인지 · 이야기로 끝까지 봤는지 · 권할 장인지(이야기가 긴 장 slow 에 들어가 봤고 아직 못 깼고 이야기로도 안 봄)
export const taleOn = (pd, c) => !!(pd && pd.tale && pd.tale.c === c);
export const taleDone = (pd, c) => !!(pd && pd.tale && pd.tale.d && pd.tale.d[c]);
/** 앞 장을 이야기로만 끝까지 본 사람: 다음 장도 이야기로 볼 수 있음 (제 힘으로 도전하려면 앞 장부터) */
export const chByTale = (pd, c) => { const def = CHAPTERS[c]; return !!def && !!def.slow && !chClr(pd, c - 1) && taleDone(pd, c - 1) && (pd.lv >= def.lv || (pd.aw || 0) > 0); };
/** 장 고르기에서 들어갈 수 있는지 */
export const chSee = (pd, c) => chOpen(pd, c) || chByTale(pd, c);
export const taleCan = (pd, c) => !!(CHAPTERS[c] && CHAPTERS[c].slow) && chOpen(pd, c) && !!(pd[chKey(c)] || {}).intro && !chClr(pd, c) && !taleOn(pd, c) && !taleDone(pd, c);
/** 지금 어린 시절 장(5장 `kid`) 필드에 있는지 — 어린 희수 그림·나무자재 추억 보정·아빠가 일으켜 주기. 컷신·로비·다른 모드에선 false */
export const kidNow = () => { if (!G.world || G.inf || G.tower || G.dboss || G.pvp || G.raid || G.plaza || G.walk || ['title', 'lobbyMenu', 'end', 'cut'].includes(G.state)) return false; const ch = CHAPTERS[zoneCh(G.zone || 0)]; return !!(ch && ch.kid); };
/** 지금 보리를 직접 움직이는 스테이지인지 (9장 마지막, zones 의 asBori) — G.P 가 보리로 그려지고 기술·공격이 보리 것(play/borimode.js). V2 는 자기 희수 그림을 써서 끔 */
export const boriNow = () => { if (IS_V2 || !G.P || !G.world || G.inf || G.tower || G.dboss || G.pvp || G.raid || G.plaza || G.walk || ['title', 'lobbyMenu', 'end'].includes(G.state)) return false; const z = ZONES[G.zone || 0]; return !!(z && z.asBori); };
/** 보리가 같이 안 다니는 스테이지: 장 전체(5장 noBori) · 스테이지 하나(9장 앞의 세 곳) · 보리를 직접 움직이는 곳 */
export const zoneNoBori = i => { const z = ZONES[i] || {}; return !!((CHAPTERS[zoneCh(i)] || /** @type {any} */ ({})).noBori || z.noBori || (z.asBori && !IS_V2)); };
export const zoneTitle = (pd, z) => { const c = chCleared(pd, z); return (c ? tt('core/chapter.1', { v1: c + 1 }) : '') + ZONES[z].name; };

/** 스킬 진화형을 쓸 수 있는지 (그 장 1번 클리어) */
export const skEvoOpen = (pd, id) => !!SKILL_EVO[id] && !!pd && chClr(pd, SKILL_EVO[id].ch) >= 1;
/** 지금 진화형으로 쓰는지 (스킬 탭에서 끈 것·PvP 제외) */
export const skEvo = (pd, id) => skEvoOpen(pd, id) && !(pd.evoOff || {})[id];
/** 2단 진화가 열렸나 (1단 진화 + 그 장 1번 클리어) — 켜고 끄기는 1단과 같은 pd.evoOff */
export const skEvo2Open = (pd, id) => !!SKILL_EVO2[id] && skEvoOpen(pd, id) && chClr(pd, SKILL_EVO2[id].ch) >= 1;
export const skEvo2 = (pd, id) => skEvo(pd, id) && skEvo2Open(pd, id);
