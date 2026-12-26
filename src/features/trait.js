// ===================== 스킬 강화 화면 (12/26, 규칙은 core/trait.js) =====================
// 메뉴 「성장」 → 「스킬」 탭 안 「스킬 강화」 칸.
// 12/26 다시 만듦(사용자 「전체 회신 3개 칸을 따로 강화하는 거랑 한 칸 풀강이랑 달라?」 → 「설명할 게 아니라 UI/UX 사용성 자체를 바꿔야 할 듯 개어렵다」):
// 예전엔 스킬마다 큰 칸 셋(갈래)이 나란히 있어서 따로 키우는 것처럼 보였음 → 쓰는 방식은 맨 위 스위치 하나로 다섯 스킬을 한 번에, 스킬 줄에는 [−] 단계 [+] 만.
// 한 스킬만 다르게 쓰기는 이름 아래 「벤티 사이즈 ▾」를 눌러야 나옴 — 갈래 칸을 다시 늘어놓지 말 것.
import { iconURL } from '../draw/sprite.js';
import { toast } from '../ui/dialog.js';
import { ICONS } from '../draw/sprites.js';
import { SKILLS } from '../core/data.js';
import { G } from '../core/state.js';
import { sfx } from '../sys/audio.js';
import { saveGame } from '../core/save.js';
import { JOB_SK, JOBS, jobForm, jobOf } from '../core/job.js';
import { TRAIT, TR_BASE, TR_IDS, TR_SPTXT, trAt, trCalc, trFill, trLeft, trList, trNext, trPick, trReset, trStyle, trStyleSet, trUp, trUsed } from '../core/trait.js';
import { tt } from '../sys/i18n.js';

/** 펼친 스킬 (이 스킬만 다르게 쓰기) */
let TR_OPEN = '';
/** 메뉴를 보고 있는 곳이 어디든(광장이어도) 직업 스킬 이름·아이콘 */
function trSkill(pd, id) { const j = jobOf(pd); if (id === 'job') return { name: JOB_SK[j].sk, icon: JOBS[j].icon }; const F = jobForm(pd, id); return F && !F.bori ? F : SKILLS[id]; }
export const trSegHtml = (seg, pd) => { const n = trLeft(pd); return tt('features/trait.1', { v1: seg === 'up' ? '' : ' on', v2: seg === 'up' ? ' on' : '', v3: n ? `<em>${n}</em>` : '' }); };

/** 스킬 한 줄 */
function trRow(pd, id) {
  const S = trSkill(pd, id), L = trList(jobOf(pd), id), [b, l] = trAt(pd, id), X = L[b], open = TR_OPEN === id, max = l >= TRAIT.max, q = TRAIT.sp.findIndex(n => l < n), txt = TR_BASE[X.base].txt;
  const bar = Array.from({ length: TRAIT.max }, (_, i) => `<i class="${i < l ? 'on' : ''}${TRAIT.sp.includes(i + 1) ? ' sp' : ''}"></i>`).join('');
  const now = l ? `<p>${txt(l)}</p>` : tt('features/trait.2', { v1: txt(1) }), next = q >= 0 && l === TRAIT.sp[q] - 1 && !open ? tt('features/trait.3', { v1: TRAIT.sp[q], v2: TR_SPTXT[X.sp[q]]() }) : '';
  const more = open ? tt('features/trait.18', { name: S.name, v1: L.map(x => `<button class="trb${x === X ? ' on' : ''}" style="--tc:${x.col}" data-m="trpick" data-v="${id}:${x.i}"><i></i><span><b>${x.name}</b><small>${TR_BASE[x.base].txt(l || 1)}</small></span></button>`).join(''), v2: X.sp.map((k, i) => tt('features/trait.4', { v1: l >= TRAIT.sp[i] ? 'on' : '', v2: TRAIT.sp[i], v3: X.names[i], v4: TR_SPTXT[k]() })).join('') }) : '';
  return `<div class="trw${max ? ' max' : ''}${open ? ' open' : ''}" data-tr="${id}" style="--tc:${X.col}"><div class="trh"><button class="trnm" data-m="tropen" data-v="${id}" aria-expanded="${open}"><img src="${iconURL('sk_' + S.icon, ICONS[S.icon])}" alt=""><span><b>${S.name}</b><small>${X.name} <i>${open ? '▴' : '▾'}</i></small></span></button>`
    + tt('features/trait.5', { id, v1: l ? '' : ' disabled', v2: max ? 'MAX' : l, v3: max || !trLeft(pd) ? ' disabled' : '', now, bar, next, more });
}
export function traitHtml(/** @type {SaveData} */ pd) {
  const j = jobOf(pd); if (!j) return tt('features/trait.6', { step: TRAIT.step });
  const left = trLeft(pd), nx = trNext(pd), st = trStyle(pd), used = trUsed(pd);
  const names = [tt('features/trait.7'), tt('features/trait.8'), tt('features/trait.9')], desc = [tt('features/trait.10'), tt('features/trait.11'), tt('features/trait.12')];
  return tt('features/trait.19', { left, v1: left ? tt('features/trait.13') : '', v2: nx ? tt('features/trait.14', { nx }) : tt('features/trait.15') })
    + `<div class="trsw" role="group">${names.map((n, i) => `<button class="${st === i ? 'on' : ''}" data-m="trset" data-v="${i}" aria-pressed="${st === i}">${n}</button>`).join('')}</div><p class="trsd">${st < 0 ? tt('features/trait.16') : desc[st]}</p></div>`
    + TR_IDS.map(id => trRow(pd, id)).join('') + tt('features/trait.17', { v1: used ? '' : ' disabled' });
}
/** 메뉴 누름 (menu.js 가 부름). 했으면 true */
export function trClick(m, v) {
  const pd = G.pd, [id, a] = String(v || '').split(':'), n = Number(a), j = jobOf(pd), lv = () => TR_IDS.map(k => trAt(pd, k)[1]);
  if (m === 'tropen') { TR_OPEN = TR_OPEN === id ? '' : id; sfx('select'); return true; }
  const L0 = lv();
  if (m === 'trpick') { if (!trPick(pd, id, n)) return false; sfx('select'); }
  else if (m === 'trup') { if (!trUp(pd, id, n)) return false; sfx(n < 0 ? 'select' : 'ding'); }
  else if (m === 'trset') { trStyleSet(pd, Number(v)); sfx('select'); }
  else if (m === 'trfill') { trFill(pd); sfx('lvl'); }
  else if (m === 'trreset') { trReset(pd); sfx('select'); }
  else return false;
  // 이번에 새로 열린 특별한 효과 알림 (한 번에 여러 개면 첫 것만)
  const L1 = lv(), hit = TR_IDS.map((k, i) => ({ k, q: TRAIT.sp.findIndex(x => L0[i] < x && L1[i] >= x) })).find(o => o.q >= 0); if (hit && m === 'trup') { const X = trList(j, hit.k)[trAt(pd, hit.k)[0]]; sfx('lvl'); toast(`${X.names[hit.q]} · ${TR_SPTXT[X.sp[hit.q]]()}`, 'item r5'); }
  saveGame(); return true;
}
/** 희수 정보 창 한 줄: 「벤티 사이즈 +7」 */
export function trTag(j, id, o) { const X = o && o[1] && trList(j, id)[o[0]]; return X ? { t: `${X.name} +${o[1]}`, col: X.col, d: [TR_BASE[X.base].txt(o[1]), ...X.sp.filter((k, q) => o[1] >= TRAIT.sp[q]).map(k => TR_SPTXT[k]())].join(' · ') } : null; }
/** 스킬 카드에 보일 값 (광장에서도 — 싸울 때 값은 trMods) */
export function trShow(pd, id) { const [b, l] = trAt(pd, id); return trCalc(jobOf(pd), id, b, l); }
