// ===================== 하드 보스 고르는 창 (12/26) — 로비 「도전」 → #tHard, 결과 창 「하드 보스 목록」 =====================
// 장 → 그 장의 보스들(스테이지 보스 + 던전 보스) → 누르면 입장 창 #dboss (play/dboss.js hardShow). 규칙·숫자는 core/hard.js.
import { $ } from '../sys/dom.js';
import { audioInit, sfx } from '../sys/audio.js';
import { MONS } from '../core/data.js';
import { CHAPTERS, chKeys } from '../core/chapter.js';
import { G } from '../core/state.js';
import { loadGame } from '../core/save.js';
import { hardAura, hardBest, hardClr, hardDef, hardN, hardOpen, hardRow, hardRows } from '../core/hard.js';
import { hardFeel, secTxt } from '../play/hard.js';
import { hardShow } from '../play/dboss.js';
import { toast } from './dialog.js';
import { esc } from '../net/pvp.js';
import { fmtGold } from '../net/rank.js';
import { raidBossURL } from '../net/raid.js';
import { tt } from '../sys/i18n.js';

const HB = { c: 1 };
function hardRowHtml(pd, r) {
  const D = hardDef(r.k), ok = hardOpen(pd, r.k), n = hardClr(pd, r.k), F = ok && !n ? hardFeel(pd, D) : null;
  return `<button class="hbr${ok ? '' : ' lock'}${n ? ' done' : ''}${r.dg ? ' dg' : ''}" data-hb="go" data-v="${r.k}"><img src="${raidBossURL(r.k)}" alt=""><span>${r.dg ? tt('ui/hard.1') : ''}<b>${esc(MONS[r.k].name)}</b><small>${!ok ? (r.dg ? tt('ui/hard.2') : tt('ui/hard.3', { c: r.c })) : tt('ui/hard.10', { v1: fmtGold(D.stat.hp), v2: F ? '' : tt('ui/hard.4', { v1: secTxt(hardBest(pd, r.k)) }) })}</small>${F ? `<i class="hdf ${F[1]}">${F[0]}</i>` : ''}</span><u>${n ? '<s></s>' : ok ? '›' : ''}</u></button>`;
}
function hardRender() {
  const pd = G.pd; if (!pd) return; const L = hardRows(), N = hardN(pd), pc = Math.round(hardAura(pd) * 1000) / 10, cnt = c => { const R = L.filter(r => r.c === c), n = R.filter(r => hardClr(pd, r.k)).length; return [n, R.length]; };
  $('#hardBody').innerHTML = tt('ui/hard.11', { N, length: L.length, v1: N ? tt('ui/hard.5', { pc }) : tt('ui/hard.6') })
    + `<div class="hchs">${chKeys().map(c => { const [n, m] = cnt(c); return `<button class="hch${c === HB.c ? ' on' : ''}" data-hb="ch" data-v="${c}">${tt('ui/hunt.7', { c })}${n ? ` <small>${n === m ? '✓' : n}</small>` : ''}</button>`; }).join('')}</div>`
    + `<h4>${esc(CHAPTERS[HB.c].title)}</h4><div class="hbl">${L.filter(r => r.c === HB.c).map(r => hardRowHtml(pd, r)).join('')}</div>`;
  const on = $('#hardBody .hch.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
}
/** 열기. k = 보스 종류(그 장을 보여 줌) · 없으면 아직 안 깬 보스가 남은, 열린 마지막 장 · 0 = 닫기 */
export function hardWinOpen(k) {
  const w = $('#hard'); if (!w) return; if (k === 0) { w.hidden = true; return; }
  const pd = G.state === 'title' ? loadGame() : G.pd; if (!pd) return; G.pd = pd; const R = k ? hardRow(k) : null, open = hardRows().filter(r => hardOpen(pd, r.k)), left = open.find(r => !hardClr(pd, r.k));
  HB.c = R ? R.c : left ? left.c : 1; hardRender(); w.hidden = false; $('#hardBody').scrollTop = 0;
}
export function hardBoot() {
  if (FORCE_EASY) return; const w = document.createElement('div'); w.id = 'hard'; w.className = 'ovl'; w.hidden = true;
  w.innerHTML = tt('ui/hard.7', { v1: tt('html.87') }); document.body.appendChild(w);
  w.addEventListener('click', e => {
    const q = /** @type {HTMLElement} */ (e.target).closest('[data-hb]'), k = q && q.getAttribute('data-hb'), v = q ? String(q.getAttribute('data-v')) : ''; if (e.target === w || k === 'x') { w.hidden = true; sfx('select'); return; } if (!k) return; audioInit();
    if (k === 'ch') { HB.c = Number(v); sfx('select'); hardRender(); $('#hardBody').scrollTop = 0; return; }
    const r = hardRow(v); if (!r) return; if (!hardOpen(G.pd, v)) { toast(r.dg ? tt('ui/hard.8') : tt('ui/hard.9', { c: r.c }), 'warn'); sfx('warn'); return; } sfx('select'); hardShow(v);
  });
}
