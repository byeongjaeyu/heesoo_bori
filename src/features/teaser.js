// ===================== 다음 업데이트 예고 창 (12/28 사용자 「다음 주부터 고스펙 전용 신규 콘텐츠 예고 팝업 띄워놔」) =====================
// 로비에서 하루에 한 번(기기마다), until 이 지나면 저절로 안 뜸. 업데이트 소식·출석 같은 다른 창이 있으면 닫힌 뒤에.
// 새 예고 = TEASE 의 k·until·글(features/teaser.*)과 그림 teasePic 만 바꾸면 됨. 지금은 「오빠 기강잡기」(1월 4일 월요일 0시, core/sand.js).
import { $ } from '../sys/dom.js';
import { tt } from '../sys/i18n.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { hasSave } from '../core/save.js';
import { todayKey } from '../core/util.js';
import { mkCanvas, sprBlit } from '../draw/sprite.js';
import { boriSpr, heeSet } from '../draw/render.js';
import { artCanvas } from '../draw/monart.js';
import { parcel } from '../draw/sandart.js';
import { sandFrom } from '../core/sand.js';

/** until = 여는 시각(한국 월요일 0시) — 이 뒤로는 저절로 안 뜸 */
export const TEASE = { k: 'sand', until: sandFrom() };
const KEY = 'hb_tease';
const read = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
/** 지금 띄울 때인지 */
export const teaseOn = (now = Date.now()) => now < TEASE.until && read(KEY) !== TEASE.k + '|' + todayKey() && read('hb_notes_seen') !== '9999'; // 9999 = 자동 검사

/** 거실 한가운데 샌드백 오빠와 수상한 택배, 그 앞의 희수와 보리 뒷모습 */
function teasePic() {
  const W = 180, H = 104, q = 2, c = mkCanvas(W * q, H * q), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(q, q);
  const R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, cx = W / 2, fl = 58;
  R('#f7e3c8', 0, 0, W, fl); for (let x = 6; x < W; x += 14) R('#f2d8b6', x, 0, 5, fl); R('#fffaf0', 0, fl - 4, W, 4); R('#c9a884', 0, fl, W, 1);
  R('#d9a878', 0, fl + 1, W, H - fl); for (let y = fl + 8; y < H; y += 9) { R('#c8935f', 0, y, W, 1); for (let x = (y % 2) * 17 + 9; x < W; x += 36) R('#c8935f', x, y - 8, 1, 8); }
  // 창문과 액자
  R('#8a5a3a', 13, 10, 32, 28); R('#9fd8ff', 15, 12, 28, 24); R('#ffffff', 18, 18, 10, 3); R('#ffffff', 31, 24, 9, 3); R('#8a5a3a', 28, 12, 2, 24); R('#8a5a3a', 15, 23, 28, 2); R('#8a5a3a', 141, 13, 25, 20); R('#fffaf0', 143, 15, 21, 16); R('#7ab8e0', 146, 21, 12, 5); R('#7ab8e0', 157, 19, 4, 9); R('#1b1418', 148, 22, 1, 1);
  // 러그
  for (let i = -13; i <= 13; i++) { const w = Math.round(74 * Math.sqrt(1 - (i / 14) ** 2)); R(Math.abs(i) > 11 ? '#ffd1e6' : '#ff9fc8', cx - w, 80 + i, w * 2, 1); }
  const put = (cv, x, y) => g.drawImage(cv, x - cv.width / 4, y - cv.height / 2, cv.width / 2, cv.height / 2);
  put(parcel(1), 34, 82); put(parcel(2), 150, 80); put(parcel(0), 128, 92); put(artCanvas('sandhus0@'), cx, 86);
  const h = heeSet().up[0], b = boriSpr('sit'); g.fillStyle = 'rgba(40,10,30,.25)'; g.fillRect(cx - 27, H - 5, 15, 2); g.fillRect(cx + 15, H - 5, 13, 2);
  sprBlit(g, h, cx - 20 - h.W / 2, H - 4 - h.H, 1); sprBlit(g, b, cx + 21 - b.W / 2, H - 4 - b.H, 1);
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
