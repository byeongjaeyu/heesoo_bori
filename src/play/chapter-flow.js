// ===================== 장 진행: 로비 장 고르기 · 모험 계속하기 · 스테이지 입장 이야기 · 장 클리어·엔딩 화면 =====================


import { $ } from '../sys/dom.js';
import { sfx } from '../sys/audio.js';
import { CHAPTERS, CH_Z0, chByTale, chClr, chKey, chKeys, chOf, chSee, curZone, setCurZone, taleDone, taleOn, zoneCh } from '../core/chapter.js';
import { taleEnd } from './tale.js';
import { G } from '../core/state.js';
import { CH_POWER } from '../core/diff.js';
import { fmtGold } from '../net/rank.js';
import { loadGame, saveGame } from '../core/save.js';
import { startZone } from './zone.js';
import { fadeTo, toast } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { showTitle } from '../ui/lobby.js';
import { playCut } from '../story/story.js';
import { dbossEndCard, dbossNudge } from './dboss.js';
import { tt } from '../sys/i18n.js';

/** 로비 챕터 고르기: 2장은 1장을 깨면, 그 뒤 장은 앞 장을 깨면 버튼이 보임 */
export function chapterPickHtml(pd) {
  if (FORCE_EASY || !pd || !pd.cleared) return '';
  const cur = chSee(pd, pd.chap || 1) ? (pd.chap || 1) : 1;
  const shown = chKeys().filter(c => c <= 2 || chClr(pd, c - 1) >= 1 || taleDone(pd, c - 1)), n = shown.length, sep = n >= 4 ? '<br>' : ' ';
  const btn = c => { const def = CHAPTERS[c], open = chSee(pd, c), fresh = c > 1 && open && !pd[chKey(c)], label = def.pick[n >= 3 ? 1 : 0];
    return tt('play/chapter-flow.1', { v1: cur === c ? ' on' : '', v2: open ? '' : ' lock', c, sep, label, v3: fresh ? ' <em>NEW</em>' : '', v4: open ? '' : `${sep}<small>Lv${def.lv}</small>` }); };
  if (n < 3) return `<div class="tchap">${shown.map(btn).join('')}</div>`;
  // 3장부터는 드롭다운(12/5 사용자 「장이 너무 많아져서 희수랑 보리가 가려짐」): 닫힌 버튼 = 지금 장 제목, 누르면 위로 장 목록
  const fresh = c => c > 1 && chSee(pd, c) && !pd[chKey(c)];
  const row = c => { const def = CHAPTERS[c], open = chSee(pd, c);
    return `<button class="tch${cur === c ? ' on' : ''}${open ? '' : ' lock'}" data-ch="${c}" type="button"><span>${def.title}</span>${fresh(c) ? '<em>NEW</em>' : ''}${open ? CH_POWER[c] && !chClr(pd, c) ? tt('play/chapter-flow.7', { v1: fmtGold(CH_POWER[c]) }) : '' : `<small>Lv${def.lv}</small>`}</button>`; };
  const newN = shown.filter(c => c !== cur && fresh(c)).length;
  return `<div class="tchap dd"><button class="tchsel" id="tChSel" type="button" aria-haspopup="listbox" aria-expanded="false"><span>${CHAPTERS[cur].title}</span>${newN ? '<em>NEW</em>' : ''}<i></i></button><div class="tchlist" id="tChList" role="listbox" hidden>${shown.map(row).join('')}</div></div>`;
}
/** 장 드롭다운 열기·닫기 (open 생략 = 뒤집기) */
export function chapterDd(open) {
  const l = $('#tChList'), b = $('#tChSel'); if (!l || !b) return;
  const on = open === undefined ? l.hidden : open; l.hidden = !on; b.classList.toggle('open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false');
  if (on) { const cur = l.querySelector('.tch.on'); if (cur) cur.scrollIntoView({ block: 'nearest' }); const nw = l.querySelector('.tch em'); if (nw) nw.closest('.tch').scrollIntoView({ block: 'nearest' }); }
}
let CH_DD_BOOT = false;
/** 드롭다운 바깥을 누르면 닫힘 (한 번만 등록) */
export function chapterDdBoot() {
  if (CH_DD_BOOT) return; CH_DD_BOOT = true;
  document.addEventListener('pointerdown', e => { const t = /** @type {HTMLElement} */ (e.target); if (!(t && t.closest && t.closest('.tchap.dd'))) chapterDd(false); }, true);
}
export function chapterPick(c) {
  const pd = loadGame(); if (!pd) return;
  if (!chSee(pd, c)) { toast(tt('play/chapter-flow.2', { c, lv: CHAPTERS[c].lv, v1: c - 1 }), 'sub'); return; }
  pd.chap = c; G.pd = pd; saveGame(); sfx('select'); showTitle();
}
/** 「모험 계속하기」: 2장 이상 처음이면 프롤로그부터 */
export function adventureGo(pd) {
  G.pd = pd; const z = curZone(pd), c = zoneCh(z); if (chByTale(pd, c) && !taleOn(pd, c)) { pd.tale = { c, at: z, d: (pd.tale && pd.tale.d) || {} }; saveGame(); }
  if (CHAPTERS[c].gate && CHAPTERS[c].gate(pd, z, () => adventureGo(loadGame() || pd))) return; // 장별 입장 조건 (5장: 첫 회차 나무자재)
  if (c > 1 && !chOf(pd, c).intro) { chOf(pd, c).intro = 1; saveGame(); $('#title').hidden = true; playCut(CHAPTERS[c].story.prologue[1], () => fadeTo(() => startZone(CH_Z0[c])), { hold: CHAPTERS[c].slow }); return; }
  $('#title').hidden = true; fadeTo(() => startZone(z));
}
/** 스테이지에 처음 들어갈 때 이야기 (스테이지별 한 번, 자동사냥이어도). 본 기록은 스테이지 번호(z)로 저장. 1장은 첫 회차에 문을 지나 들어갈 때만(zone.js startZone) */
export function chStageStory(z) {
  const c = zoneCh(z); if (c === 1 && !G.pd.ch1) G.pd.ch1 = {}; const P = G.pd[chKey(c)]; if (!P) return null;
  P.seen = P.seen || {}; const s = CHAPTERS[c].story.stages[z - CH_Z0[c]], story = s && s[1];
  if (!story || P.seen[z]) return null; P.seen[z] = 1; return story;
}
/** 2장 이상 마지막 보스를 잡고 출구로 */
export function chFinish(c) {
  if (taleOn(G.pd, c)) { taleEnd(c); return; } // 이야기로 이어 보기 (play/tale.js)
  const P = chOf(G.pd, c), first = !P.cleared, z0 = CH_Z0[c], END = CHAPTERS[c].story.ending[1]; P.cleared++; P.zone = z0; G.pd.chap = c;
  if (G.auto && !first) { saveGame(); fadeTo(() => { showHUD(false); playCut(END, () => fadeTo(() => { G.auto = true; startZone(z0); toast(tt('play/chapter-flow.3', { c, cleared: P.cleared, v1: P.cleared + 1 }), 'lvl'); dbossNudge(); })); }); return; }
  saveGame(); fadeTo(() => { showHUD(false); playCut(END, () => showEndCh(c), { hold: first && CHAPTERS[c].slow }); });
}
function showEndCh(c) {
  const def = CHAPTERS[c], P = chOf(G.pd, c), z0 = CH_Z0[c]; G.state = 'end'; const s = G.pd.stats; showHUD(false);
  $('#endScr h1').textContent = tt('play/chapter-flow.6', { c }); $('#endScr h2').textContent = def.title;
  const lv = tt('play/chapter-flow.4', { lv: G.pd.lv, v1: G.pd.aw ? ` ★${G.pd.aw}` : '', v2: s.kills.toLocaleString() });
  $('#endStats').innerHTML = def.end.stats(lv);
  $('#endBtns').innerHTML = tt('play/chapter-flow.5', { c, v1: P.cleared + 1, again: def.end.again });
  $('#endScr').hidden = false;
  $('#eAgain').onclick = () => { $('#endScr').hidden = true; setCurZone(G.pd, z0); saveGame(); fadeTo(() => startZone(z0)); };
  $('#eTitle').onclick = () => { $('#endScr').hidden = true; setCurZone(G.pd, z0); saveGame(); showTitle(); };
  dbossEndCard(c, () => { $('#endScr').hidden = true; setCurZone(G.pd, z0); saveGame(); });
}
