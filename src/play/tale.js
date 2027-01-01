// ===================== 이야기로 이어 보기 (1/1 사용자 「지금만들엉」) =====================
// 11장부터는 이신모찌만 겨우 깰 만큼 어려워서(core/diff.js), 거기서 막힌 사람도 이야기는 끝까지 볼 수 있게 하는 길.
//  · 쓰러진 창 「이야기로 이어 보기」 · 로비 모험 카드의 같은 버튼 → 그 장이 끝날 때까지 몬스터가 지금 내 세기에 맞춰 약해짐(보리 산책과 같은 어림 walkEst)
//  · 깬 것으로 안 침: 골드·경험치·장비·카드·처치 수·회차 없음, 3차 스킬·기념품·머리색도 나중에 제 힘으로 깰 때
//  · 진행은 pd.tale.at 에 따로라 진짜 진행(pd.chN.zone)·사냥터 열림은 그대로. 언제든 로비에서 「제 힘으로 도전」
// 지금 그 중인지 = taleNow()(core/diff.js), 권할 장인지 = taleCan()(core/chapter.js, 장 정의 slow). 새 장은 slow 만 적으면 저절로.
import { $ } from '../sys/dom.js';
import { tt } from '../sys/i18n.js';
import { G } from '../core/state.js';
import { CHAPTERS, chByTale, chOf, curZone, taleCan, taleOn, zoneCh } from '../core/chapter.js';
import { loadGame, saveGame } from '../core/save.js';
import { taleNow } from '../core/diff.js';
import { walkEst } from '../core/walk.js';
import { playCut } from '../story/story.js';
import { confirmBox } from '../ui/menu.js';
import { fadeTo } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { showTitle } from '../ui/lobby.js';
import { adventureGo } from './chapter-flow.js';
import { startZone } from './zone.js';

/** 몬스터 체력 = 지금 내 초당 피해 × 초, 한 대 = 최대 HP 의 비율 */
export const TALE = { mob: 0.45, boss: 22, mobHit: 0.03, bossHit: 0.05 };
/** 막 나온 몬스터를 내 세기에 맞춤 (play/enemies.js spawnEnemy) */
export function taleFit(e) { e.maxHp = e.hp = Math.max(1, Math.round(walkEst(G.st, G.pd) * (e.boss ? TALE.boss * (G.st.bossMul || 1) : TALE.mob))); e.def = 0; e.pct = e.boss ? TALE.bossHit : TALE.mobHit; e.pmin = 0; }
const taleSet = (pd, c, at) => { pd.tale = { c, at, d: (pd.tale && pd.tale.d) || {} }; };
/** 쓰러진 창 버튼: 지금 모험 중인 장을 권할 만하면 글, 아니면 '' */
export const taleHere = () => { const c = zoneCh(G.zone || 0); return !IS_V2 && !taleNow() && !G.inf && !G.tower && !G.dboss && taleCan(G.pd, c) ? tt('play/tale.1') : ''; };
/** 한 번 물어보고 시작 (쓰러진 자리의 스테이지부터) */
export function taleAskHere() { const c = zoneCh(G.zone); confirmBox(tt('play/tale.2', { c }), () => { taleSet(G.pd, c, G.zone); saveGame(); $('#death').hidden = true; fadeTo(() => startZone(G.zone)); }); }
/** 로비 모험 카드 아래 버튼 */
export function taleRow(pd) {
  const c = zoneCh(curZone(pd)); if (IS_V2 || chByTale(pd, c) || !(taleOn(pd, c) || taleCan(pd, c))) return '';
  return `<button class="btn wh ttale" id="tTale">${taleOn(pd, c) ? tt('play/tale.3') : tt('play/tale.1')}</button>`;
}
export function taleRowGo() {
  const pd = loadGame(); if (!pd) return; const c = zoneCh(curZone(pd));
  if (taleOn(pd, c)) { confirmBox(tt('play/tale.4', { c }), () => { pd.tale.c = 0; G.pd = pd; saveGame(); showTitle(); }); return; }
  confirmBox(tt('play/tale.2', { c }), () => { taleSet(pd, c, chOf(pd, c).zone); G.pd = pd; saveGame(); adventureGo(pd); });
}
/** 마지막 보스 뒤 출구 (play/chapter-flow.js chFinish): 엔딩을 보고 끝. 회차·클리어 기록은 안 바뀜 */
export function taleEnd(c) {
  const T = G.pd.tale; T.d = Object.assign({}, T.d, { [c]: 1 }); T.c = 0; G.pd.chap = c; saveGame();
  fadeTo(() => { showHUD(false); playCut(CHAPTERS[c].story.ending[1], () => taleEndScr(c), { hold: CHAPTERS[c].slow }); });
}
function taleEndScr(c) {
  G.state = 'end'; showHUD(false); $('#endScr h1').textContent = tt('play/tale.5', { c }); $('#endScr h2').textContent = CHAPTERS[c].title;
  $('#endStats').innerHTML = tt('play/tale.6', { c }) + (CHAPTERS[c + 1] && CHAPTERS[c + 1].slow ? tt('play/tale.8', { c: c + 1 }) : ''); $('#endBtns').innerHTML = `<button class="btn pk" id="eTitle">${tt('play/tale.7')}</button><button class="btn wh" id="eAgain">${tt('play/tale.3')}</button>`;
  $('#endScr').hidden = false; $('#eTitle').onclick = () => { $('#endScr').hidden = true; showTitle(); }; $('#eAgain').onclick = () => { $('#endScr').hidden = true; adventureGo(G.pd); };
}
