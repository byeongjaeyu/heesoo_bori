// ===================== 다음 업데이트 예고 창 (12/28 사용자 「다음 주부터 고스펙 전용 신규 콘텐츠 예고 팝업 띄워놔」) =====================
// 로비에서 하루에 한 번(기기마다), until 이 지나면 저절로 안 뜸. 업데이트 소식·출석 같은 다른 창이 있으면 닫힌 뒤에.
// 새 예고 = TEASE 의 k·until·글(features/teaser.*)만 바꾸면 됨. 무엇이 나오는지 정해지기 전이라 그림은 「빛이 새어 나오는 문」만.
import { $ } from '../sys/dom.js';
import { tt } from '../sys/i18n.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { hasSave } from '../core/save.js';
import { todayKey } from '../core/util.js';
import { mkCanvas, sprBlit } from '../draw/sprite.js';
import { boriSpr, heeSet } from '../draw/render.js';

/** until = 2027년 1월 4일 0시(한국) — 이 뒤로는 「다음 주」가 틀린 말이 되니까 */
export const TEASE = { k: 'high1', until: Date.UTC(2027, 0, 3, 15) };
const KEY = 'hb_tease';
const read = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
/** 지금 띄울 때인지 */
export const teaseOn = (now = Date.now()) => now < TEASE.until && read(KEY) !== TEASE.k + '|' + todayKey() && read('hb_notes_seen') !== '9999'; // 9999 = 자동 검사

/** 밤하늘 아래 커다란 문, 틈으로 새는 빛, 그 앞의 희수와 보리 뒷모습 */
function teasePic() {
  const W = 180, H = 104, q = 2, c = mkCanvas(W * q, H * q), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(q, q);
  const R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, cx = W / 2, by = 84;
  ['#171233', '#1d173f', '#241c4b', '#2c2257', '#352963'].forEach((col, i) => R(col, 0, i * 18, W, 19));
  for (let i = 0; i < 34; i++) { const x = (i * 53 + i * i * 7) % W, y = (i * 29 + i * i * 3) % 62; R(i % 5 ? '#8d83c9' : '#fff3c4', x, y, 1, 1); if (i % 9 === 0) { R('#fff3c4', x - 1, y, 3, 1); R('#fff3c4', x, y - 1, 1, 3); } }
  R('#1a1430', 0, by, W, H - by); R('#251c40', 0, by, W, 2);
  // 땅에 깔린 빛
  for (let i = 0; i < 18; i++) { const w = 12 + i * 5; g.globalAlpha = 0.34 - i * 0.017; R('#ffd98a', cx - w / 2, by + i, w, 1); } g.globalAlpha = 1;
  // 문틀
  R('#0d0a1c', cx - 45, 8, 90, by - 8); R('#51457f', cx - 43, 10, 86, by - 10); R('#6a5c9c', cx - 43, 10, 86, 3); R('#3b3163', cx - 43, 13, 4, by - 13); R('#3b3163', cx + 39, 13, 4, by - 13);
  R('#0d0a1c', cx - 34, 19, 68, by - 19);
  for (const s of [-1, 1]) { const x = s < 0 ? cx - 32 : cx + 5; R('#3a2f5f', x, 21, 27, by - 21); R('#483b74', x + 1, 22, 25, 2); for (const y of [28, 55]) { R('#2b2249', x + 4, y, 19, 21); R('#322853', x + 5, y + 1, 17, 19); } R('#d9a441', s < 0 ? x + 23 : x + 2, 52, 2, 6); }
  // 틈으로 새는 빛
  for (const [w, col] of /** @type {[number, string][]} */ ([[10, '#6b4a5e'], [7, '#d08a4a'], [5, '#ffc95c'], [3, '#fff0b8'], [1, '#ffffff']])) R(col, cx - w / 2, 21, w, by - 21);
  g.globalAlpha = 0.13; for (let i = 0; i < 9; i++) R('#ffd98a', cx - 9 - i * 4, 24 + i * 6, 18 + i * 8, by - 24 - i * 6); g.globalAlpha = 1;
  // 문 위의 별 장식
  R('#ffd84a', cx - 1, 12, 3, 5); R('#ffd84a', cx - 3, 13, 7, 2);
  const h = heeSet().up[0], b = boriSpr('sit'); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(cx - 21, by + 13, 15, 2); g.fillRect(cx + 7, by + 13, 13, 2);
  sprBlit(g, h, cx - 14 - h.W / 2, by + 14 - h.H, 1); sprBlit(g, b, cx + 13 - b.W / 2, by + 14 - b.H, 1);
  return c.toDataURL();
}
export function teaseOpen() {
  let el = $('#teaser'); if (!el) { el = document.createElement('div'); el.id = 'teaser'; el.className = 'ovl'; document.body.appendChild(el); }
  el.innerHTML = `<div class="dbox e2box teasebox xbox"><div class="mhead rkhead"><b>${tt('features/teaser.1')}</b><button class="xbtn" id="teaseX" aria-label="${tt('html.87')}">✕</button></div><div class="xbody"><img class="tspic" src="${teasePic()}" alt=""><h3>${tt('features/teaser.2')}</h3><p>${tt('features/teaser.3')}</p><p class="tsnow">${tt('features/teaser.4')}</p></div></div>`;
  el.hidden = false; $('#teaseX').onclick = () => { sfx('select'); el.hidden = true; };
  try { localStorage.setItem(KEY, TEASE.k + '|' + todayKey()); } catch (e) { }
}
/** 게임을 켤 때: 로비가 조용해지면 한 번 */
export function teaseBoot() {
  if (FORCE_EASY || !hasSave() || !teaseOn()) return;
  const go = () => { if (!teaseOn()) return; if (G.state !== 'title' || document.querySelector('.ovl:not([hidden]):not(#title)') || !$('#tsheet').hidden) { setTimeout(go, 1200); return; } teaseOpen(); };
  setTimeout(go, 1900);
}
