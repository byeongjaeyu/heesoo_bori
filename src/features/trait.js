// ===================== 스킬 강화 화면 (12/26, 규칙은 core/trait.js · 위쪽 연습장은 play/trdemo.js) =====================
// 메뉴 「성장」 → 「스킬」 탭 안 「스킬 강화」 칸.
// 사용자 「개어렵다」 → 「별로야 · 업그레이드하는 맛이 많이 나야지 그래야 레벨업을 계속하지」: 고르는 것은 스킬 하나, 하는 일은 「강화」 버튼 하나.
//  · 누르면 바로 레벨이 오르고(꾹 누르면 연달아, 갈수록 빨라짐) 위 연습장에서 희수가 방금 강화한 스킬을 씀.
//  · 막대가 다 차면 「변신!」 — 화면 전체 연출, 꾹 누르고 있어도 잠깐 멈춰서 보여 줌.
//  · 누르는 동안 버튼·연습장이 다시 만들어지면 안 되므로 화면은 trPaint 가 칸마다 고쳐 씀(renderMenu 를 부르지 말 것).
import { $ } from '../sys/dom.js';
import { SND, sfx } from '../sys/audio.js';
import { iconURL } from '../draw/sprite.js';
import { ICONS } from '../draw/sprites.js';
import { SKILLS } from '../core/data.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { JOB_SK, JOBS, JOB_FORM, jobOf } from '../core/job.js';
import { TRAIT, TR_COL, TR_IDS, trCalc, trClosest, trIsBuff, trLeft, trLv, trNeed, trReset, trStage, trSteps, trTier, trUp, trUsed } from '../core/trait.js';
import { yardPick, yardShow } from '../play/trdemo.js';
import { confirmBox, renderMenu } from '../ui/menu.js';
import { tt } from '../sys/i18n.js';

/** 지금 고른 스킬 · 꾹 누르는 중 · 자동으로 올리는 중 */
const TRU = { id: '', hold: false, tm: 0, gap: 0, run: 0, ptr: false, saveT: 0 };
/** 메뉴를 보고 있는 곳이 어디든(광장이어도) 직업 스킬 이름·아이콘 */
function trSkill(pd, id) { const j = jobOf(pd); return id === 'job' ? { name: JOB_SK[j].sk, short: JOB_SK[j].short, icon: JOBS[j].icon } : JOB_FORM[j][id] || SKILLS[id]; }
const trIcon = S => iconURL('sk_' + S.icon, ICONS[S.icon]);
/** 레벨 l 까지 오른 몫 (%) */
const trPct = (pd, l) => trIsBuff(jobOf(pd), TRU.id) ? Math.round(TRAIT.amp * l * 1000) / 10 : Math.round(TRAIT.dmg * l * 100);
const trGain = (pd, l) => trIsBuff(jobOf(pd), TRU.id) ? tt('features/trait.20', { v1: trPct(pd, l) }) : tt('features/trait.21', { v1: trPct(pd, l) });
export const trSegHtml = (seg, pd) => { const n = trLeft(pd); return tt('features/trait.1', { v1: seg === 'up' ? '' : ' on', v2: seg === 'up' ? ' on' : '', v3: n ? `<em>${n}</em>` : '' }); };

// ---------- 칸마다 HTML ----------
const trPart = {
  /** 연습장 위 글: 남은 횟수 · 스킬 이름 · 레벨 */
  top(pd) { const S = trSkill(pd, TRU.id), l = trLv(pd, TRU.id), T = trCalc(jobOf(pd), TRU.id, l); return tt('features/trait.22', { v1: trLeft(pd), name: S.name, l, v2: T.name ? ` ${T.name}` : '' }); },
  tabs(pd) { return TR_IDS.map(id => { const S = trSkill(pd, id), l = trLv(pd, id), n = trNeed(l), can = n && trLeft(pd) >= n - l; return `<button class="trtab t${trTier(trStage(l))}${id === TRU.id ? ' on' : ''}" data-m="trsel" data-v="${id}" aria-pressed="${id === TRU.id}"><span><img src="${trIcon(S)}" alt="">${can ? '<em>!</em>' : ''}</span><b>Lv.${l}</b><small>${S.short}</small></button>`; }).join(''); },
  /** 다음 변신 */
  next(pd) {
    const l = trLv(pd, TRU.id), n = trNeed(l), X = trSteps(jobOf(pd), TRU.id)[trStage(l)]; if (!n) return tt('features/trait.23');
    return tt('features/trait.24', { v1: n - l, name: X.name, txt: X.txt });
  },
  list(pd) { const l = trLv(pd, TRU.id), s = trStage(l); return trSteps(jobOf(pd), TRU.id).map(X => `<li class="${X.i < s ? 'on' : X.i === s ? 'nx' : ''}" style="--tc:${TR_COL[trTier(X.i + 1)]}"><em>Lv.${X.need}</em><b>${X.name}</b><span>${X.txt}</span></li>`).join(''); }
};
const trPrev = l => { const s = trStage(l); return s ? TRAIT.step[s - 1] : 0; };
const trFill = l => { const n = trNeed(l), p = trPrev(l); return n ? Math.max(3, Math.round((l - p) / (n - p) * 100)) : 100; };
/** 강화 버튼 두 개의 글과 켜짐 */
function trBtns(pd) {
  const l = trLv(pd, TRU.id), left = trLeft(pd), n = trNeed(l), max = l >= TRAIT.max, k = Math.min(left, (n || TRAIT.max) - l);
  return { up: max ? tt('features/trait.25') : left ? tt('features/trait.26', { v1: trGain(pd, l), v2: trPct(pd, l + 1) }) : tt('features/trait.27', { v1: (pd.aw || 0) + 1 }), off: max || !left, jump: k > 1 ? (left >= n - l ? tt('features/trait.28', { k }) : tt('features/trait.29', { k })) : '' };
}
export function traitHtml(/** @type {SaveData} */ pd) {
  const j = jobOf(pd); if (!j) return tt('features/trait.30');
  if (!TRU.id) { const C = trClosest(pd); TRU.id = C ? C.id : 'smash'; } const l = trLv(pd, TRU.id), B = trBtns(pd), tier = trTier(trStage(l));
  return `<div class="tru t${tier}" style="--tc:${TR_COL[tier]}"><div class="trstage${IS_V2 ? ' nocv' : ''}">${IS_V2 ? '' : `<canvas class="trcv" data-id="${TRU.id}"></canvas>`}<div class="trcap">${trPart.top(pd)}</div><div class="trfly"></div></div>`
    + `<div class="trtabs">${trPart.tabs(pd)}</div><div class="trbar"><i style="width:${trFill(l)}%"></i></div><div class="trnext">${trPart.next(pd)}</div>`
    + `<div class="trgo"><button class="btn pk trup" data-m="trup"${B.off ? ' disabled' : ''}>${B.up}</button><button class="btn trjump" data-m="trjump"${B.jump ? '' : ' hidden'}>${B.jump}</button></div>`
    + tt('features/trait.31', { v1: trPart.list(pd), v2: trUsed(pd) ? '' : ' disabled' });
}
/** 지금 화면의 글·막대·버튼만 고쳐 씀 (연습장 캔버스와 누르고 있는 버튼은 그대로) */
function trPaint() {
  const el = /** @type {HTMLElement | null} */ (document.querySelector('#menu .tru')), pd = G.pd; if (!el || !pd || !jobOf(pd)) return;
  const l = trLv(pd, TRU.id), B = trBtns(pd), tier = trTier(trStage(l)), q = (/** @type {string} */ s) => /** @type {any} */ (el.querySelector(s)), put = (s, h) => { const e = q(s); if (e.innerHTML !== h) e.innerHTML = h; };
  el.className = 'tru t' + tier; el.style.setProperty('--tc', TR_COL[tier]); if (q('.trcv')) q('.trcv').dataset.id = TRU.id;
  put('.trcap', trPart.top(pd)); put('.trtabs', trPart.tabs(pd)); put('.trnext', trPart.next(pd)); put('.trls', trPart.list(pd)); q('.trbar i').style.width = trFill(l) + '%';
  put('.trup', B.up); q('.trup').disabled = B.off; put('.trjump', B.jump); q('.trjump').hidden = !B.jump; q('[data-m="trreset"]').disabled = !trUsed(pd);
  const n = trLeft(pd), em = document.querySelector('#menu .lootseg [data-v="up"] em'), tab = document.querySelector('#menu .msub .tab.on em'), t = (pd.sp || 0) + n; if (em) { em.textContent = String(n); /** @type {HTMLElement} */ (em).hidden = !n; } if (tab) { tab.textContent = String(t); /** @type {HTMLElement} */ (tab).hidden = !t; }
}

// ---------- 올리기 ----------
const TR_SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const trSave = () => { clearTimeout(TRU.saveT); TRU.saveT = /** @type {any} */ (setTimeout(saveGame, 500)); };
/** n 레벨 올리고 연출. 변신했으면 2, 올랐으면 1, 못 올렸으면 0 */
function trPress(n = 1) {
  const pd = G.pd, id = TRU.id, a = trLv(pd, id), need = trNeed(a), k = trUp(pd, id, need ? Math.min(n, need - a) : n); if (!k) return 0;
  const b = a + k, morph = need && b >= need; yardShow(); trSave(); trPaint(); trFly(`+${trPct(pd, k)}%`);
  if (morph) { trMorph(pd, id, trStage(b)); return 2; }
  SND.up = TR_SCALE[Math.min(10, Math.floor((b - trPrev(b)) / Math.max(1, trNeed(b) - trPrev(b)) * 11))] || 0; sfx('up'); return 1;
}
/** 버튼에서 솟는 +1% · 막대·아이콘 톡 */
function trFly(txt) {
  const el = document.querySelector('#menu .trfly'), bar = document.querySelector('#menu .trbar'); if (!el || !bar) return; if (el.children.length > 7) el.firstElementChild.remove();
  if (txt) { const s = document.createElement('b'); s.textContent = txt; s.style.left = 30 + Math.random() * 40 + '%'; el.appendChild(s); setTimeout(() => s.remove(), 700); }
  bar.classList.remove('hit'); void (/** @type {HTMLElement} */ (bar)).offsetWidth; bar.classList.add('hit');
}
/** 변신 연출: 화면 전체 */
function trMorph(pd, id, s) {
  const S = trSkill(pd, id), X = trSteps(jobOf(pd), id)[s - 1], t = trTier(s), up = trTier(s) > trTier(s - 1), el = document.createElement('div'); el.className = `trmorph t${t}`; el.style.setProperty('--tc', TR_COL[t]);
  el.innerHTML = tt('features/trait.32', { v1: Array.from({ length: 10 + t * 2 }, (_, i) => `<i class="sp" style="--a:${i * 360 / (10 + t * 2)}deg;--d:${0.55 + (i % 3) * 0.15}s"></i>`).join(''), v2: trIcon(S), name: S.name, name2: X.name, txt: X.txt });
  document.querySelectorAll('.trmorph').forEach(e => e.remove()); document.body.appendChild(el); setTimeout(() => el.remove(), 1500); sfx(up ? 'myth' : 'lvl');
}
/** 꾹 누르기: 처음 0.35초 뒤부터 연달아, 갈수록 빨라짐. 변신하면 1.1초 쉬었다가 계속 */
function trHold() {
  if (!TRU.hold) return; const r = trPress(); if (!r) { trStop(); return; }
  TRU.gap = r === 2 ? 0.11 : Math.max(0.028, TRU.gap * 0.93); TRU.tm = /** @type {any} */ (setTimeout(trHold, r === 2 ? 1100 : TRU.gap * 1000));
}
function trStop() { TRU.hold = false; clearTimeout(TRU.tm); }
/** 한 번에 n 번 (약 0.7초 동안 차르륵) */
function trRun(n) {
  clearTimeout(TRU.run); const step = Math.max(1, Math.ceil(n / 18)), id = TRU.id; let left = n;
  const go = () => { if (TRU.id !== id || !document.querySelector('#menu:not([hidden]) .tru')) { if (left > 0) { trUp(G.pd, id, left); trSave(); } return; } const k = Math.min(step, left); left -= k; const r = trPress(k); if (r === 1 && left > 0) TRU.run = /** @type {any} */ (setTimeout(go, 40)); }; go();
}
/** 메뉴 누름 (menu.js 가 부름). 메뉴를 통째로 다시 그려야 하면 true */
export function trClick(m, v) {
  if (m === 'trsel') { trStop(); if (TRU.id !== v) { TRU.id = v; yardPick(v); trPaint(); sfx('select'); } return false; }
  if (m === 'trup') { if (TRU.ptr) TRU.ptr = false; else trPress(); return false; } // 손가락·마우스는 pointerdown 에서 이미 올림 — 여기는 키보드용
  if (m === 'trjump') { const pd = G.pd, l = trLv(pd, TRU.id); trRun(Math.min(trLeft(pd), (trNeed(l) || TRAIT.max) - l)); return false; }
  if (m === 'trreset') confirmBox(tt('features/trait.33'), () => { trReset(G.pd); TRU.id = ''; sfx('select'); saveGame(); renderMenu(); });
  return false;
}
export function traitBoot() {
  const m = $('#menu'); if (!m) return;
  m.addEventListener('pointerdown', e => { const b = /** @type {any} */ (e.target).closest('[data-m="trup"]'); if (!b || b.disabled || e.button) return; TRU.ptr = true; TRU.hold = true; TRU.gap = 0.11; clearTimeout(TRU.tm); if (trPress()) TRU.tm = /** @type {any} */ (setTimeout(trHold, 350)); });
  for (const k of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(k, () => { if (TRU.hold) trStop(); if (k !== 'pointerup') TRU.ptr = false; });
  m.addEventListener('contextmenu', e => { if (/** @type {any} */ (e.target).closest('.trgo')) e.preventDefault(); }); // 길게 눌러도 메뉴가 안 뜨게
}
/** 희수 정보 창 한 줄: 「Lv.37 샷 추가」 (남이 보낸 레벨 l) */
export function trTag(j, id, l) { const T = l ? trCalc(j, id, l) : null; return T && T.l ? { t: `Lv.${l}${T.name ? ' ' + T.name : ''}`, col: T.col || TR_COL[0], d: trSteps(j, id).slice(0, T.s).map(X => X.txt).join(' · ') } : null; }
/** 스킬 카드에 보일 값 (광장에서도 — 싸울 때 값은 trMods) */
export const trShow = (pd, id) => trCalc(jobOf(pd), id, trLv(pd, id));
