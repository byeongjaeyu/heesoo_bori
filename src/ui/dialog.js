// ===================== 알림·배너·화면 전환·대화창 =====================
// ---------- toast / banner / fade ----------


import { $ } from '../sys/dom.js';
import { on } from '../core/events.js';
import { sfx } from '../sys/audio.js';
import { INP } from '../sys/input.js';
import { G } from '../core/state.js';
import { SPEAK, faceURL } from './common.js';

export function toast(msg, cls) {
  const box = $('#toasts'); const el = document.createElement('div'); el.className = 'toast ' + (cls || ''); el.textContent = msg; box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => el.classList.add('out'), 2300); setTimeout(() => el.remove(), 2800);
}
/** PC Esc = 맨 위에 떠 있는 창의 X (확인 창은 「취소」). 재련·강화 공방은 Esc 를 따로 씀 */
export function closeKey(e) {
  if (e.key !== 'Escape') return; const c = $('#confirm'); if (c && !c.hidden) { e.preventDefault(); e.stopImmediatePropagation(); $('#cfNo').click(); return; }
  const at = x => { const w = x.closest('.ovl,#forge,#smith,#cpk'); return w ? [+getComputedStyle(w).zIndex || 0, w.id] : [0, '']; };
  const L = [...document.querySelectorAll('.xbtn')].filter(x => /** @type {HTMLElement} */ (x).offsetParent).map(x => [x, ...at(x)]).sort((a, b) => b[1] - a[1]); if (!L.length || L[0][2] === 'forge' || L[0][2] === 'smith') return;
  e.preventDefault(); e.stopImmediatePropagation(); L[0][0].click();
}
let bannerTO = null;
export function banner(sub, main, cls) { const b = $('#banner'); b.hidden = true; void b.offsetWidth; b.className = cls || ''; b.querySelector('small').textContent = sub; b.querySelector('b').textContent = main; b.hidden = false; clearTimeout(bannerTO); bannerTO = setTimeout(() => b.hidden = true, 2700); }
export function fadeTo(cb, label) { const f = $('#fade'); f.textContent = label || ''; f.classList.add('on'); setTimeout(() => { try { cb(); } catch (e) { console.error(e); } setTimeout(() => f.classList.remove('on'), 200); }, 500); }

// ---------- dialog ----------
/** hold = 처음 보는 긴 이야기(11장부터): 자동사냥이어도 저절로 안 넘어감 */
export const DLG = { q: [], cur: null, shown: 0, cb: null, hold: false };
/** 자동사냥 중 대사 자동 넘김 (컷신·필드 대사 공통) */
let DLG_AUTO_T = 0;
export function dlgAuto(dt) { if (!G.auto || !DLG.cur || DLG.hold || DLG.cur.opts || $('#dlg').hidden) { DLG_AUTO_T = 0; return; } if (DLG.shown < DLG.cur.text.length) { DLG_AUTO_T = 0; return; } DLG_AUTO_T += dt; if (DLG_AUTO_T > 2.4) { DLG_AUTO_T = 0; dlgTap(); } }
/** 대사 한 줄 = {who, text, do?, when?() 거짓이면 건너뜀, opts? [고를 말, …] + pick(번호) → 이어질 대사들} */
export function dialog(lines, cb, hold) { DLG.q = lines.slice(); DLG.cb = cb; DLG.hold = !!hold; if (G.state === 'play') G.state = 'dialog'; INP.atk = false; nextLine(); }
function nextLine() {
  let l = DLG.q.shift(); while (l && l.when && !l.when()) l = DLG.q.shift(); dlgOpts(l);
  if (!l) { $('#dlg').hidden = true; DLG.cur = null; DLG.hold = false; if (G.state === 'dialog') G.state = 'play'; const cb = DLG.cb; DLG.cb = null; if (cb) cb(); return; }
  DLG.cur = l; DLG.shown = 0; const sp = SPEAK[l.who] || SPEAK.sys; const el = $('#dlg');
  el.hidden = false; el.className = l.who === 'sys' ? 'sys' : '';
  $('#dlgName').textContent = sp.name || ''; if (sp.face) $('#dlgFace').src = faceURL(sp.face);
  $('#dlgText').textContent = ''; if (l.do) l.do(); sfx('select');
}
/** 고르기 (11장부터): 대사 아래 단추. 고르기 전에는 안 넘어감 */
export function dlgOpts(l) {
  let b = $('#dlgOpts'); if (!l || !l.opts) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'dlgOpts'; $('#dlg .body').appendChild(b); }
  b.innerHTML = l.opts.map((t, i) => `<button type="button" class="btn" data-o="${i}">${t}</button>`).join('');
  b.onclick = e => { const x = /** @type {HTMLElement} */ (e.target).closest('[data-o]'); if (!x || DLG.cur !== l) return; e.stopPropagation(); const more = l.pick && l.pick(+(/** @type {HTMLElement} */ (x)).dataset.o); if (Array.isArray(more)) DLG.q.unshift(...more); sfx('ding'); nextLine(); };
}
export function dlgTap() { if (!DLG.cur) return; if (DLG.shown < DLG.cur.text.length) { DLG.shown = DLG.cur.text.length; $('#dlgText').textContent = DLG.cur.text; return; } if (DLG.cur.opts) return; nextLine(); }
export function updateDialog(dt) { if (!DLG.cur) return; if (DLG.shown < DLG.cur.text.length) { DLG.shown = Math.min(DLG.cur.text.length, DLG.shown + dt * 36); $('#dlgText').textContent = DLG.cur.text.slice(0, Math.floor(DLG.shown)); } }

on('toast', toast); // core 이벤트
