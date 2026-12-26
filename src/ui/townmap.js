// ===================== 광장 지도 (12/25 사용자 「맵 개념으로」) =====================
// 광장·마을에서 메뉴 아래 「지도」(#mapBtn) → 창 #tmap: 마을 10곳의 작은 그림·이름·보스 상태, 누르면 바로 감.
// 길로 걸어서 가는 건 net/plaza.js(PLAZA_ORDER). V2 는 자기 배경 그림을 써서 지도 단추가 안 나옴.
import { $ } from '../sys/dom.js';
import { tt } from '../sys/i18n.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { DUNGEONS } from '../core/chapter.js';
import { ICONS } from '../draw/sprites.js';
import { iconURL } from '../draw/sprite.js';
import { buildWorld } from '../draw/world.js';
import { dbossOpen, dbossLeft, dbossLvOk, weekDg } from '../play/dboss.js';
import { raidBossURL } from '../net/raid.js';
import { PLAZA_ORDER, PLAZA_REG, plazaGo } from '../net/plaza.js';

/** 맵 작은 그림 (한 번 만들면 다시 씀) */
const TM_PIC = /** @type {Record<string, string>} */ ({});
function townPic(id) {
  if (TM_PIC[id]) return TM_PIC[id]; const W = buildWorld(id), k = 0.5, c = document.createElement('canvas'); c.width = W.W * k; c.height = 470 * k; const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  g.scale(k, k); g.imageSmoothingEnabled = true; g.drawImage(W.ground, 0, 0);
  for (const d of W.decor.slice().sort((a, b) => (a.sy || a.y) - (b.sy || b.y))) if (d.img) g.drawImage(d.img, Math.round(d.x - d.img.width / 2), d.y - d.img.height);
  return TM_PIC[id] = c.toDataURL('image/jpeg', 0.86);
}
/** 보스 한 줄: 오늘 남은 횟수 · 잠겼으면 조건 */
function bossTxt(pd, id) { const D = DUNGEONS[id], l = dbossLeft(pd, id); return dbossOpen(pd, id) ? l ? tt('ui/lobby.116', { l }) : tt('ui/lobby.117') : dbossLvOk(pd, id) ? tt('ui/lobby.118', { chNeed: D.chNeed }) : tt('ui/lobby.103', { lv: D.lv }); }
export function townMapOpen() {
  const Z = G.plaza, pd = G.pd; if (!Z || !pd || Z.going) return; const REG = PLAZA_REG();
  $('#tmapBody').innerHTML = `<p class="tmlead">${tt('ui/townmap.1')}</p><div class="tmgrid">` + PLAZA_ORDER.map((id, i) => { const R = REG[id], here = Z.rg === id, ok = dbossOpen(pd, R.boss), l = dbossLeft(pd, R.boss), wk = weekDg(pd) === R.boss;
    return `<button class="tmc${here ? ' here' : ''}" data-tm="${id}"${here ? ' disabled' : ''}><span class="tmpic"${TM_PIC[id] ? ` style="background-image:url(${TM_PIC[id]})"` : ''}><em>${i + 1}</em>${here ? `<strong>${tt('ui/townmap.2')}</strong>` : ''}${wk ? tt('ui/townmap.5') : ''}</span><b>${R.name}</b><i class="${ok ? l ? '' : 'done' : 'lock'}"><img src="${raidBossURL(DUNGEONS[R.boss].boss)}" alt="">${bossTxt(pd, R.boss)}</i></button>`; }).join('') + '</div>';
  $('#tmap').hidden = false; const h = $('#tmapBody .here'); if (h) h.scrollIntoView({ block: 'center' });
  // 그림은 하나씩 (휴대폰에서 창이 늦게 뜨지 않게)
  const L = PLAZA_ORDER.filter(id => !TM_PIC[id]), step = () => { if ($('#tmap').hidden) return; const id = L.shift(); if (!id) return; const el = /** @type {HTMLElement} */ ($(`[data-tm="${id}"] .tmpic`)); if (el) el.style.backgroundImage = `url(${townPic(id)})`; setTimeout(step, 20); }; setTimeout(step, 60);
}
export function townMapBoot() {
  if (FORCE_EASY || IS_V2 || !$('#homeBtn')) return;
  const b = document.createElement('button'); b.id = 'mapBtn'; b.className = 'hb'; b.innerHTML = `<img src="${iconURL('i_townmap', ICONS.townmap)}" alt=""><span>${tt('ui/townmap.3')}</span>`; b.onclick = () => { sfx('select'); townMapOpen(); }; $('#homeBtn').after(b);
  const w = document.createElement('div'); w.id = 'tmap'; w.className = 'ovl'; w.hidden = true; w.innerHTML = `<div class="panel tmpanel"><div class="mhead rkhead"><b>${tt('ui/townmap.3')}</b><button class="xbtn" data-tm="x" aria-label="${tt('ui/townmap.4')}">✕</button></div><div id="tmapBody"></div></div>`; document.body.appendChild(w);
  w.addEventListener('click', e => { const q = /** @type {HTMLElement} */ (e.target).closest('[data-tm]'), k = q && q.getAttribute('data-tm'); if (e.target === w || k === 'x') { w.hidden = true; return; } if (k && G.plaza) { w.hidden = true; sfx('select'); plazaGo(k); } });
}
