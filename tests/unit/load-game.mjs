// 게임 전역 스크립트(src/*)를 테스트용으로 불러온다. main.js(init 실행)는 빼고(global-setup 에서 생성), 필요한 전역을 꺼내 돌려준다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_JS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../node_modules/.cache/hb-test/game.js');
const NAMES = ['G', 'WEEK', 'weekNo', 'weekDays', 'weekDg', 'immP', 'BOOST', 'boostGive', 'boostUse', 'boostN', 'boostLeft', 'boostMul', 'boostTick', 'boostAway', 'costumeOf', 'refLineTxt', 'refAimIt', 'SONGS', 'songBuild', 'melOf', 'chordOf', 'midiOf', 'INST', 'RH', 'MUS_LV', 'chBgm', 'mNote', 'musBus', 'monPose', 'monDiePose', 'monSpawnPose', 'MONART', 'artCanvas', 'monSpr', 'bossSpr', 'CARD', 'cardList', 'cardDef', 'cardSets', 'cardOfSet', 'cardN', 'cardStar', 'starOf', 'cardSetLv', 'cardAtk', 'cardMax', 'cardOdds', 'cardAdd', 'cardKill', 'cardAway', 'cardMet', 'cardDue', 'cardPacks', 'cardSync', 'cardPrice', 'cardBuy', 'cardPool', 'cardOpen', 'cardNext', 'cardTabHtml', 'chKeys', 'THEME', 'boriNow', 'zoneNoBori', 'BORI_FORM', 'BM', 'ICONS', 'FOLK', 'CPN_KINDS', 'cpnApply', 'cpnNorm', 'cpnOk', 'giftItems', 'ACH_BY', 'GRIT', 'FIRST_MON', 'novice', 'gritN', 'gritUp', 'STEPS', 'stepSrc', 'DUEL', 'skEvo', 'duelPow', 'duelEdge', 'duelFrac', 'duelFar', 'duelTier', 'pvpPts', 'rivalPd', 'WALK', 'WALK_DEF', 'SNACKS', 'snackIcon', 'snackRoll', 'walkMods', 'walkEst', 'walkEase', 'walkOf', 'walkLeft', 'walkOpen', 'walkStamp', 'walkPrice', 'walkGoods', 'walkStones', 'hairOk', 'MONSPR', 'towerAura', 'HUNT', 'HUNT_MODES', 'HUNT_GIFT', 'huntTop', 'huntL', 'huntOpen', 'huntZones', 'huntLast', 'huntFocus', 'huntGifts', 'huntGift', 'huntAdd', 'huntKills', 'huntStars', 'huntStarSum', 'huntAt', 'huntMul', 'infWaveMul', 'infFall', 'ch5NeedWood', 'ch5Sword', 'buyWood', 'woodBuyable', 'memoryKey', 'kidNow', 'WOOD', 'SWORD', 'WOOD_PRICE', 'canDismantle', 'bookStats', 'loopEff', 'CH1_N', 'tt', 'LANG', 'RULES', 'powerOf', 'pvpSnap', 'tryBreak', 'enhCap', 'brkOk', 'enhTop', 'ENH_CAP', 'brkCost', 'brkMul', 'BRK_MAX', 'BRK_STONE', 'BRK_P', 'ENH_MAX', 'calcStats', 'plazaClean', 'plazaWrap', 'nickBad', 'xpNeed', 'awkNeed', 'pack2Left', 'pack2Claim', 'PACK2', 'XP_EXP', 'AWK_BASE', 'LM_HP', 'loopsTotal', 'LOOP_MS', 'msList', 'msReady', 'msNext', 'msGot', 'giveTr', 'applyRewards', 'towerBest', 'towerBoss', 'towerL', 'towerHpMul', 'towerReward', 'TOWER_BOSSES', 'startTower', 'towerEnd', 'HAIRS', 'hairOk', 'ACH', 'achDone', 'ITEMS', 'SLOTS', 'BSLOTS', 'RARITY', 'ZONES', 'SKILLS', 'AWK', 'MAX_LV', 'ENH_MAX', 'ENH_P', 'ENH_DOWN', 'ENH_DEST', 'ENH_FX', 'DROP_RATE', 'DROP_MUL', 'STONE_YIELD', 'DUP_YIELD', 'ILV_NEED', 'ILV_BONUS', 'LOOP_CAP', 'SAVEKEY',
  'fmtNumText', 'numF', 'COSTUMES', 'cosOn', 'cosOwned', 'cosKey', 'cosMate', 'cosWear', 'cosBuy', 'cosGive', 'killStones', 'STONE_DROP', 'EQ_SETS', 'eqSetN', 'JOBS', 'TRAIT', 'TR_IDS', 'TR_BASE', 'TR_SPTXT', 'trPts', 'trUsed', 'trLeft', 'trOf', 'trLv', 'trUp', 'trReset', 'trStage', 'trNeed', 'trTier', 'TR_COL', 'trClosest', 'trFix', 'trSteps', 'trCalc', 'skMp', 'skCd', 'JOB_SK', 'snapDet', 'readDet', 'trTag', 'JOB_LV', 'JOB_COST', 'JOB_BETA', 'JOB_GIFT', 'jobOf', 'jobSet', 'jobApply', 'jobSigN', 'jobFeedOk', 'jobHtml', 'jobTag', 'jobTick', 'jobSigDef', 'JOB_FORM', 'JF', 'JF_COL', 'SKP', 'jobForm', 'ICONS', 'TRADE_MIN_RAR', 'tradableKey', 'newItemKey', 'defOf', 'addItem', 'dropItem', 'keysOf', 'ownsDef', 'visEqRaw', 'visEq', 'BAG_MAX', 'newPD', 'loadGame', 'saveGame', 'calcStats', 'enhCost', 'enhStoneCost', 'ENH_STONE_HIGH', 'enhReset', 'enhOdds', 'tryEnhance', 'enhTarget', 'rollLoot', 'rollSky', 'fieldIds', 'lootCh', 'whereOf', 'SKYSET', 'SKY_P', 'BOSS_SKY', 'IMM_PITY', 'skyGift', 'dbossRand', 'dbossPity', 'xferPlan', 'xferDo', 'tierTxt', 'wornSet', 'gearWorth', 'tryGear', 'lootHtml', 'lootAt', 'loopLv', 'loopMul', 'canDismantle', 'dismantle', 'stoneYield', 'feedEquip', 'ilvOf', 'gainXp', 'awkNeed', 'awkLv', 'xpNeed', 'autoLeft', 'AUTO_BETA', 'autoTick', 'pvpSnap', 'pickup', 'todayKey', 'ATT_REWARDS', 'MISSIONS', 'DAILY_ALL', 'dailyGold', 'dailyPicks', 'dailyState', 'dailyAdd', 'dailyAttend', 'dailyClaim', 'dailyClaimAll', 'dailyClaimable', 'dailyHtml', 'GUIDE', 'guideEv', 'guideCheck', 'BOOK_SETS', 'BOOK_ALL', 'BOOK_PER_HP', 'bookIds', 'bookStats', 'HAIRS', 'LOOK_SLOTS', 'visEq', 'hairOk', 'ACH', 'ACH_BY', 'ACH_REW', 'achvCheck', 'achGoal', 'achTag', 'idleSec', 'idleCalc', 'idleXp', 'IDLE_MAX', 'IDLE_MIN', 'packLeft', 'PACK', 'chOpen', 'chClr', 'isChLast', 'mergePlan', 'mergeDo', 'DUNGEONS', 'dbossRoll', 'immIds', 'immSet', 'FATE', 'fatePlan', 'fateDo', 'isFate', 'rarOf', 'canDismantle', 'tradableKey', 'mergePlan', 'IM_OLD', 'imMigrate', 'RARITY', 'enhCap', 'brkOk', 'dbossLeft', 'dbossLvOk', 'dbossOpen', 'dbossChOk', 'dbossClr', 'RULES', 'expEnhGold', 'MERGE_REFUND', 'CHAPTERS', 'CH_Z0', 'CH_BASE_L', 'regChapter', 'zoneL', 'curZone', 'setCurZone', 'bookIds', 'BOOK_SETS', 'MONS', 'xchCost', 'xchBuy', 'XCH_MAX', 'refine', 'refRun', 'refFrac', 'refRange', 'REF_POOL', 'refPool', 'refOld', 'refSlotsOf', 'REF_KEYS', 'refLock', 'refSum', 'refLineN', 'refCost', 'REF_GRADE', 'refRoll', 'refUp', 'calcStats', 'todayKey', 'dealDamage', 'zoneCh', 'AI'];;

const HTML = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/index.html'), 'utf8');

/** 그리기는 테스트 대상이 아니라 아무것도 안 하는 2D 컨텍스트로 대체 */
function fakeCtx(canvas) {
  const base = { canvas, measureText: t => ({ width: String(t).length * 6 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }), createLinearGradient: () => ({ addColorStop() { } }), createRadialGradient: () => ({ addColorStop() { } }), createPattern: () => ({}) };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => { }), set: (t, k, v) => { t[k] = v; return true; } });
}
function setupDom() {
  try { localStorage.setItem('hb_lang', 'ko'); localStorage.setItem('hb_noweek', '1'); } catch (e) { /* 없음 */ } // jsdom 브라우저 언어는 en-US — 테스트는 한국어 기준
  document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/, '').replace(/<\/html>[\s\S]*$/, '').replace(/<script>[\s\S]*?<\/script>/g, '');
  HTMLCanvasElement.prototype.getContext = function () { return this.__ctx || (this.__ctx = fakeCtx(this)); };
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
  globalThis.matchMedia = globalThis.matchMedia || (() => ({ matches: false, addEventListener() { }, addListener() { } }));
}

let cached = null;
/** 테스트 파일 하나당 한 번 로드 (vitest 는 파일마다 새 jsdom 전역) */
export function loadGame({ forceEasy = false } = {}) {
  if (cached) return cached;
  setupDom();
  const js = fs.readFileSync(GAME_JS, 'utf8');
  const pick = NAMES.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`).join(',');
  // 간접 eval = 전역 스코프 실행 (실제 배포본처럼 파일끼리 전역 공유)
  cached = (0, eval)(js.replace("'use strict';\n", `'use strict';\nconst FORCE_EASY = ${forceEasy}, IS_V2 = false;\n`) + `\n;({ ${pick} })`);
  return cached;
}
