// ===================== 다음 업데이트 예고 창 (12/28 사용자 「다음 주부터 고스펙 전용 신규 콘텐츠 예고 팝업 띄워놔」) =====================
// 로비에서 하루에 하나(기기마다), until 이 지나면 저절로 안 뜸. 업데이트 소식·출석 같은 다른 창이 있으면 닫힌 뒤에.
// 예고가 여러 개면 돌아가며: 한 번도 안 본 것은 바로, 그다음부터는 오래 안 본 것부터 하루에 하나.
// 새 예고 = TEASES 에 한 줄(k · until · ok 볼 사람 · body 창 내용) + 글(features/teaser.*). 지금: 12~15장 예상 필요 전투력(11장을 깬 사람에게) · 「오빠 기강잡기」(1월 4일).
import { $ } from '../sys/dom.js';
import { tt } from '../sys/i18n.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { hasSave, loadGame } from '../core/save.js';
import { CH_POWER } from '../core/diff.js';
import { CHAPTERS, chClr } from '../core/chapter.js';
import { todayKey } from '../core/util.js';
import { mkCanvas, sprBlit } from '../draw/sprite.js';
import { FONT, boriSpr, heeSet } from '../draw/render.js';
import { artCanvas } from '../draw/monart.js';
import { parcel } from '../draw/sandart.js';
import { sandFrom } from '../core/sand.js';
import { pvpSnap } from '../net/pvp.js';
import { fmtGold } from '../net/rank.js';

/** @type {{ k: string, until: number, ok?: (pd: SaveData) => boolean, body: () => [string, string] }[]} until = 이 뒤로는 저절로 안 뜸, body = [머리글, 창 내용] */
export const TEASES = [
  { k: 'ch12', until: new Date('2027-02-15T00:00:00+09:00').getTime(), ok: pd => chClr(pd, 11) >= 1, body: () => [tt('features/teaser.5'), climbHtml()] },
  { k: 'sand', until: sandFrom(), body: () => [tt('features/teaser.1'), `<img class="tspic" src="${teasePic()}" alt=""><h3>${tt('features/teaser.2')}</h3><p>${tt('features/teaser.3')}</p><p class="tsnow">${tt('features/teaser.4')}</p>`] }
];
const KEY = 'hb_tease';
const read = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
/** 예고마다 마지막으로 본 날 (예전 기록은 「sand|날짜」 한 줄) */
const seenMap = () => { const t = read(KEY); if (t[0] === '{') try { return JSON.parse(t); } catch (e) { return {}; } const [k, d] = t.split('|'); return k && d ? { [k]: d } : {}; };
/** 지금 띄울 예고 — 없으면 null */
export function teaseNext(now = Date.now()) {
  if (read('hb_notes_seen') === '9999' || !hasSave()) return null; const pd = loadGame(), S = seenMap(), L = TEASES.filter(t => now < t.until && (!t.ok || (pd && t.ok(pd)))), today = todayKey(); // 9999 = 자동 검사
  const fresh = L.find(t => !S[t.k]); if (fresh) return fresh; if (L.some(t => S[t.k] === today)) return null;
  return L.sort((a, b) => S[a.k] < S[b.k] ? -1 : S[a.k] > S[b.k] ? 1 : 0)[0] || null;
}

/** 지금 내 전투력 (로비 카드와 같은 숫자) */
function myPower() { let p = 0; const keep = G.pd; try { G.pd = loadGame(); p = pvpSnap().power; } catch (e) { } G.pd = keep; G.st = null; return p; }
/** 아직 안 열린 장들 (12장부터) */
const NEXT_CH = () => Object.entries(CH_POWER).filter(([c]) => !CHAPTERS[+c]);
/** 다음 장들 예상 필요 전투력: 계단 그림 + 장마다 한 줄 */
function climbHtml() {
  const me = myPower(), rows = NEXT_CH().map(([c, v]) => `<li class="${me >= v ? 'on' : ''}"><b>${tt('features/teaser.7', { v: c })}</b><i></i><em>${fmtGold(v)}</em></li>`).join('');
  return `<img class="tspic" src="${climbPic()}" alt=""><h3>${tt('features/teaser.6')}</h3><div class="tspw"><small>${tt('features/teaser.8')}</small><ol>${rows}</ol></div><p>${tt('features/teaser.9', { v: me.toLocaleString() })}</p><p class="tsnow">${tt('features/teaser.10')}</p>`;
}
/** 밤하늘로 올라가는 다섯 계단, 맨 아래에서 올려다보는 희수와 보리 */
function climbPic() {
  const W = 180, H = 104, q = 2, c = mkCanvas(W * q, H * q), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(q, q);
  const R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  ['#1f1746', '#2a1d5a', '#3a266e', '#523284', '#74408f', '#a05596', '#d17a94', '#f0a68c'].forEach((col, i) => R(col, 0, i * 13, W, 13));
  for (let i = 0; i < 46; i++) { const x = (i * 71 + (i * i) % 37) % W, y = (i * 29 + (i % 5) * 7) % 62; R(i % 6 ? '#cfc4ff' : '#ffffff', x, y, 1, 1); if (i % 11 === 0) { R('#ffffff', x - 1, y, 3, 1); R('#ffffff', x, y - 1, 1, 3); } }
  // 먼 산
  for (let x = 0; x < W; x++) { const h = 22 + Math.round(8 * Math.sin(x / 17) + 5 * Math.sin(x / 7 + 1)); R('#5b3a80', x, H - 8 - h, 1, h); }
  // 장마다 계단 하나
  const N = NEXT_CH(), sx = 62, sw = Math.floor(116 / N.length); N.forEach(([n], i) => { const x = sx + i * sw, h = 20 + i * 14, y = H - h, w = i === N.length - 1 ? W - x : sw; R('#1b1230', x, y - 1, w, h + 1); R('#8d7bb8', x + 1, y, w - 1, 4); R('#b7a6de', x + 1, y, w - 1, 1); R('#5f4d8c', x + 1, y + 4, w - 1, h - 4); for (let k = 0; k * 9 + 12 < h; k++) R('#4d3d76', x + 1 + (k % 2) * 9, y + 11 + k * 9, w - 1 - (k % 2) * 9, 1); g.font = `bold 9px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#1b1230'; g.fillText(n, x + sw / 2 + 1.5, y + 15); g.fillStyle = '#ffe08a'; g.fillText(n, x + sw / 2 + 0.5, y + 14); });
  // 꼭대기의 물음표 상자
  const tx = sx + (N.length - 1) * sw + Math.floor(sw / 2) - 5, ty = H - (20 + (N.length - 1) * 14) - 15; for (let r = 15; r > 5; r -= 3) { g.fillStyle = 'rgba(255,224,138,.12)'; g.beginPath(); g.arc(tx + 8, ty + 7, r, 0, 7); g.fill(); } R('#1b1230', tx - 1, ty - 1, 18, 17); R('#ffc83d', tx, ty, 16, 15); R('#ffe79a', tx, ty, 16, 3); R('#d9952a', tx, ty + 12, 16, 3); g.font = `bold 12px ${FONT}`; g.fillStyle = '#7a3d10'; g.fillText('?', tx + 8, ty + 12);
  // 땅
  R('#2b1d49', 0, H - 8, sx, 8); R('#4a3573', 0, H - 8, sx, 2);
  const h = heeSet().up[0], b = boriSpr('sit'); sprBlit(g, h, 17 - h.W / 2 + 4, H - 4 - h.H, 1); sprBlit(g, b, 44 - b.W / 2, H - 4 - b.H, 1);
  return c.toDataURL();
}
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
/** 예고 창 열기 (안 정하면 지금 띄울 것, 그것도 없으면 첫 번째) */
export function teaseOpen(k = '') {
  const T = TEASES.find(t => t.k === k) || teaseNext() || TEASES[0], [head, body] = T.body();
  let el = $('#teaser'); if (!el) { el = document.createElement('div'); el.id = 'teaser'; el.className = 'ovl'; document.body.appendChild(el); }
  el.innerHTML = `<div class="dbox e2box teasebox xbox"><div class="mhead rkhead"><b>${head}</b><button class="xbtn" id="teaseX" aria-label="${tt('html.87')}">✕</button></div><div class="xbody">${body}</div></div>`;
  el.hidden = false; $('#teaseX').onclick = () => { sfx('select'); el.hidden = true; };
  try { localStorage.setItem(KEY, JSON.stringify({ ...seenMap(), [T.k]: todayKey() })); } catch (e) { }
}
/** 게임을 켤 때: 로비가 조용해지면 한 번 */
export function teaseBoot() {
  if (FORCE_EASY || !teaseNext()) return;
  const go = () => { if (!teaseNext()) return; if (G.state !== 'title' || document.querySelector('.ovl:not([hidden]):not(#title)') || !$('#tsheet').hidden) { setTimeout(go, 1200); return; } teaseOpen(); };
  setTimeout(go, 1900);
}
