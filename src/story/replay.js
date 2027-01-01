// ===================== 이야기 다시보기 (11/25) =====================
// 메뉴 「이야기」 탭: 지금까지 본(깬) 장면만 장별로 모아서 다시 보기. 세이브는 안 바뀜.



import { $ } from '../sys/dom.js';
import { SND, playBgm, sfx } from '../sys/audio.js';
import { CHAPTERS, CH_Z0, chClr, chKey, chOpen, taleDone } from '../core/chapter.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { fadeTo } from '../ui/dialog.js';
import { showHUD } from '../ui/hud.js';
import { lobbyMenu, renderMenu, setMTab } from '../ui/menu.js';
import { showTitle } from '../ui/lobby.js';
import { playCut } from './story.js';
import { SOUV, souvOn } from '../core/souv.js';
import { giftCanvas } from '../draw/ch11fx.js';
import { tt } from '../sys/i18n.js';

/** 장별 [제목, 장면, 열렸는지(pd)] — 장 파일(src/chapters/chN.js)의 story 에서 만듦: 프롤로그 · 스테이지 입장 이야기 · 엔딩
 * @type {{c: number, name: string, list: [string, () => any[], (pd: any) => boolean][]}[]} */
const REPLAY = CHAPTERS.filter(Boolean).map(ch => { const c = ch.c, S = ch.story; return { c, name: ch.title, list: [
  [S.prologue[0], () => S.prologue[1], pd => c === 1 || !!(pd[chKey(c)] && pd[chKey(c)].intro)],
  ...Object.keys(S.stages).flatMap(i => { const m = S.mid && S.mid[i]; return /** @type {[string, () => any[], (pd: any) => boolean][]} */ ([[S.stages[i][0], () => S.stages[i][1], pd => rpSeen(pd, c, CH_Z0[c] + Number(i))], ...(m ? (typeof m[0] === 'string' ? [m] : m).map(q => [q[0], () => q[1], pd => rpSeen(pd, c, q[2])]) : [])]); }), // mid = 싸우는 도중 이야기 (10장 보정 희수)
  [S.ending[0], () => S.ending[1], pd => c === 1 ? (pd.cleared || 0) > 0 : rpClear(pd, c)]] }; });
const rpSeen = (pd, c, z) => { const P = pd[chKey(c)]; return chClr(pd, c) > 0 || !!(P && P.seen && P.seen[z]); };
const rpClear = (pd, c) => { const P = pd[chKey(c)]; return !!(P && P.cleared > 0) || taleDone(pd, c); };
/** 기념품 진열장: 밝혀진 것은 그림·이름·효과, 아직이면 그림자 */
function souvHtml(pd) {
  const got = SOUV.filter(s => souvOn(pd, s));
  return tt('story/replay.4', { length: got.length, v1: SOUV.map(s => `<span class="${souvOn(pd, s) ? 'on' : ''}"><img src="${giftCanvas(s.k, souvOn(pd, s)).toDataURL()}" alt=""><small>${souvOn(pd, s) ? s.name : '???'}</small></span>`).join(''), v2: got.length ? got.map(s => s.txt).join('<br>') : tt('story/replay.3') });
}
export function replayHtml(pd) {
  let n = 0;
  const body = REPLAY.map(ch => {
    const open = ch.c === 1 || chOpen(pd, ch.c) || ch.list.some(it => it[2](pd)); if (!open) return '';
    const rows = ch.list.map((it, i) => { const ok = it[2](pd); if (ok) n++;
      return `<button class="rprow${ok ? '' : ' lock'}" data-m="replay" data-v="${ch.c}:${i}" ${ok ? '' : 'disabled'}><b>${ok ? '▶' : '🔒'}</b><span>${it[0]}</span>${ok ? '' : tt('story/replay.1')}</button>`; }).join('');
    return `<h3>${ch.name}</h3><div class="rplist">${rows}</div>`;
  }).join('');
  return (IS_V2 || !chOpen(pd, 11) ? '' : souvHtml(pd)) + tt('story/replay.2', { n }) + body;
}
/** v = "장:번호" */
export function replayPlay(v) {
  const [c, i] = String(v).split(':').map(Number), ch = REPLAY.find(x => x.c === c), it = ch && ch.list[i];
  if (!it || !it[2](G.pd)) return;
  const fromLobby = G.state === 'lobbyMenu', song = SND.songName; if (fromLobby) saveGame();
  const back = () => {
    if (fromLobby) { G.state = 'title'; showTitle(); setTimeout(() => lobbyMenu('story'), 0); return; }
    G.state = 'menu'; showHUD(true); playBgm(song || 'field'); setMTab('story'); $('#menu').hidden = false; renderMenu(true);
  };
  sfx('select'); fadeTo(() => { $('#menu').hidden = true; playCut(it[1](), () => fadeTo(back), { replay: true }); }); // 메뉴는 화면이 다 어두워진 뒤에 닫음 (뒤에 있던 광장·필드가 잠깐 보이지 않게)
}
