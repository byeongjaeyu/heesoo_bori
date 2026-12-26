// ===================== 사냥터 고르는 창 (12/25) — 로비 「도전」 칸 #tInf · 마을 사냥터 표지판에서 열림 =====================
// 장 → 스테이지(맵 그림·몬스터·잘 나오는 장비·단골 도장) → 「사냥」. 규칙·숫자는 core/hunt.js.
import { $ } from '../sys/dom.js';
import { tt } from '../sys/i18n.js';
import { audioInit, sfx } from '../sys/audio.js';
import { ITEMS, MONS, ZONES } from '../core/data.js';
import { CHAPTERS, chKeys, chOpen, zoneCh } from '../core/chapter.js';
import { G } from '../core/state.js';
import { loadGame } from '../core/save.js';
import { ownsDef } from '../core/items.js';
import { HUNT, HUNT_MODES, huntFocus, huntGifts, huntKills, huntL, huntLast, huntOpen, huntStars, huntZones } from '../core/hunt.js';
import { ICONS } from '../draw/sprites.js';
import { iconURL } from '../draw/sprite.js';
import { itemURL } from '../draw/render.js';
import { buildWorld } from '../draw/world.js';
import { monFaceURL } from './common.js';
import { itA } from './itemcard.js';
import { fadeTo } from './dialog.js';
import { plazaLeave } from '../net/plaza.js';
import { esc } from '../net/pvp.js';
import { startHunt } from '../play/inf.js';

const HW = { c: 1, m: 'mid' };
/** 세기 이름 · 설명 */
export const HUNT_NAME = { easy: tt('ui/hunt.10'), mid: tt('ui/hunt.11'), hard: tt('ui/hunt.12'), ramp: tt('ui/hunt.13') };
const HUNT_DESC = { easy: tt('ui/hunt.14'), mid: tt('ui/hunt.15'), hard: tt('ui/hunt.16'), ramp: tt('ui/hunt.17') };
const HW_PIC = /** @type {Record<number, string>} */ ({});
/** 맵 가운데를 작게 (한 번 만들면 다시 씀) */
function zonePic(z) {
  if (HW_PIC[z]) return HW_PIC[z]; const W = buildWorld(z), w = 300, h = 236, x0 = (W.W - w) / 2, y0 = Math.min(W.H - h, 210), k = 0.8, c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  g.scale(k, k); g.translate(-x0, -y0); g.imageSmoothingEnabled = true; g.drawImage(W.ground, 0, 0);
  for (const d of W.decor.slice().sort((a, b) => (a.sy || a.y) - (b.sy || b.y))) if (d.img) g.drawImage(d.img, Math.round(d.x - d.img.width / 2), d.y - d.img.height);
  if (W.tint) { const [r, gg, b, a] = W.tint; g.fillStyle = `rgba(${r},${gg},${b},${Math.min(0.35, a)})`; g.fillRect(x0, y0, w, h); }
  return HW_PIC[z] = c.toDataURL('image/jpeg', 0.84);
}
const huntPd = () => G.state === 'title' ? loadGame() : G.pd;
/** 세기 칩: 아직 깬 게 적어서 단계가 같으면 하나만 */
function modes(pd) { const seen = new Set(); return HUNT_MODES.filter(m => { const k = m.ramp ? 'r' : huntL(pd, m.k); if (seen.has(k)) return false; seen.add(k); return true; }); }
const stamps = n => `<span class="hst">${HUNT.star.map((_, i) => `<img class="${i < n ? 'on' : ''}" src="${iconURL('i_stamp', ICONS.stamp)}" alt="">`).join('')}</span>`;
function zoneCard(pd, z) {
  const Z = ZONES[z], ok = huntOpen(pd, z), n = huntKills(pd, z), s = huntStars(pd, z), next = HUNT.star[s], from = s ? HUNT.star[s - 1] : 0, F = huntFocus(z, 4).concat(huntFocus(z, 3));
  const mons = Z.mons.map(m => `<img src="${monFaceURL(MONS[m[0]].spr, false)}" alt="${esc(MONS[m[0]].name)}">`).join('');
  return `<div class="hz${ok ? '' : ' lock'}" data-hz="${z}"><div class="hzp"${HW_PIC[z] ? ` style="background-image:url(${HW_PIC[z]})"` : ''}><em>${z + 1}</em></div>
<div class="hzi"><b>${esc(Z.name)}</b>${ok ? `<div class="hzm">${mons}</div><div class="hzd">${F.map(id => `<span class="${ownsDef(pd, id) ? 'got' : ''}"${itA(id)}><img src="${itemURL(id)}" alt="${esc(ITEMS[id].name)}"></span>`).join('')}</div>` : `<small>${tt('ui/hunt.1', { n: z + 1 })}</small>`}</div>
${ok ? `<button class="btn pk hzgo" data-hunt="go" data-v="${z}">${tt('ui/hunt.2')}</button><div class="hzs">${stamps(s)}<i><u style="width:${next ? Math.min(100, Math.round((n - from) / (next - from) * 100)) : 100}%"></u></i><small>${next ? n.toLocaleString() + ' / ' + next.toLocaleString() : tt('ui/hunt.3', { v1: n.toLocaleString() })}</small></div>` : ''}</div>`;
}
function giftBox(pd, c) {
  const L = huntGifts(huntZones(c)[0]);
  return `<div class="hgift"><div class="hgl">${L.map(id => `<span class="${ownsDef(pd, id) ? 'got' : ''}"${itA(id)}><img src="${itemURL(id)}" alt=""></span>`).join('')}</div><p><b>${L.length > 1 ? tt('ui/hunt.4') : esc(ITEMS[L[0]].name)}</b><small>${L.length > 1 ? tt('ui/hunt.5', { n: HUNT.giftAt }) : tt('ui/hunt.6', { n: HUNT.giftAt })}</small></p></div>`;
}
function huntRender() {
  const pd = huntPd(); if (!pd) return; const M = modes(pd); if (!M.some(m => m.k === HW.m)) HW.m = M[0].k; if (!chOpen(pd, HW.c)) HW.c = 1;
  $('#huntBody').innerHTML = `<div class="hchs">${chKeys().map(c => `<button class="hch${c === HW.c ? ' on' : ''}" data-hunt="ch" data-v="${c}"${chOpen(pd, c) ? '' : ' disabled'}>${tt('ui/hunt.7', { c })}</button>`).join('')}</div>`
    + `<h4>${esc(CHAPTERS[HW.c].title)}</h4><div class="hmode"><div>${M.map(m => `<button class="hmd${m.k === HW.m ? ' on' : ''}" data-hunt="m" data-v="${m.k}">${HUNT_NAME[m.k]}</button>`).join('')}</div><p>${HUNT_DESC[HW.m]}</p></div>`
    + giftBox(pd, HW.c) + `<div class="hzs0">${huntZones(HW.c).map(z => zoneCard(pd, z)).join('')}</div><p class="hnote">${tt('ui/hunt.8')}</p>`;
  const on = $('#huntBody .hch.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  // 맵 그림은 하나씩 (휴대폰에서 창이 늦게 뜨지 않게)
  const c = HW.c, L = huntZones(c).filter(z => !HW_PIC[z] && huntOpen(pd, z)), step = () => { if ($('#hunt').hidden || HW.c !== c) return; const z = L.shift(); if (z == null) return; const el = /** @type {HTMLElement} */ ($(`[data-hz="${z}"] .hzp`)); if (el) el.style.backgroundImage = `url(${zonePic(z)})`; setTimeout(step, 20); }; setTimeout(step, 60);
}
/** 열기. c = 처음 보여 줄 장 (없으면 마지막으로 간 곳) */
export function huntWin(c = 0) {
  const pd = huntPd(); if (!pd) return; HW.c = c && chOpen(pd, c) ? c : zoneCh(huntLast(pd)); HW.m = (pd.hunt || {}).m || 'mid'; huntRender(); $('#hunt').hidden = false; $('#huntBody').scrollTop = 0;
}
export function huntBoot() {
  if (FORCE_EASY) return; const w = document.createElement('div'); w.id = 'hunt'; w.className = 'ovl'; w.hidden = true;
  w.innerHTML = `<div class="panel hpanel"><div class="mhead rkhead"><b>${tt('ui/hunt.9')}</b><button class="xbtn" data-hunt="x" aria-label="${tt('ui/townmap.4')}">✕</button></div><div id="huntBody"></div></div>`; document.body.appendChild(w);
  w.addEventListener('click', e => {
    const q = /** @type {HTMLElement} */ (e.target).closest('[data-hunt]'), k = q && q.getAttribute('data-hunt'), v = q && q.getAttribute('data-v'); if (e.target === w || k === 'x') { w.hidden = true; sfx('select'); return; } if (!k) return; audioInit();
    if (k === 'ch') { HW.c = Number(v); sfx('select'); huntRender(); } else if (k === 'm') { HW.m = String(v); sfx('select'); const y = $('#huntBody').scrollTop; huntRender(); $('#huntBody').scrollTop = y; }
    else if (k === 'go') { const z = Number(v), m = HW.m; w.hidden = true; sfx('open'); fadeTo(() => { if (G.plaza) plazaLeave(true); startHunt(z, m); }, ZONES[z].name); }
  });
}
