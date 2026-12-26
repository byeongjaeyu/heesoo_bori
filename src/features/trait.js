// ===================== 스킬 강화 화면 (12/26, 규칙은 core/trait.js) =====================
// 메뉴 「성장」 → 「스킬」 탭 안 「스킬 강화」 칸. 스킬마다 갈래 셋 중 하나를 고르고 점수로 10단계까지 — 바꾸기·다시 찍기 무료.
import { iconURL } from '../draw/sprite.js';
import { toast } from '../ui/dialog.js';
import { ICONS } from '../draw/sprites.js';
import { SKILLS } from '../core/data.js';
import { G } from '../core/state.js';
import { sfx } from '../sys/audio.js';
import { saveGame } from '../core/save.js';
import { JOB_SK, JOBS, jobForm, jobOf } from '../core/job.js';
import { TRAIT, TR_BASE, TR_IDS, TR_SPTXT, trCalc, trLeft, trList, trNext, trOf, trPick, trPreset, trPts, trReset, trUp, trUsed } from '../core/trait.js';
import { tt } from '../sys/i18n.js';

/** 메뉴를 보고 있는 곳이 어디든(광장이어도) 직업 스킬 이름·아이콘 */
function trSkill(pd, id) { const j = jobOf(pd); if (id === 'job') return { name: JOB_SK[j].sk, icon: JOBS[j].icon }; const F = jobForm(pd, id); return F && !F.bori ? F : SKILLS[id]; }
export const trSegHtml = (seg, pd) => { const n = trLeft(pd); return tt('features/trait.1', { v1: seg === 'up' ? '' : ' on', v2: seg === 'up' ? ' on' : '', v3: n ? `<em>${n}</em>` : '' }); };

function trCard(pd, id) {
  const j = jobOf(pd), S = trSkill(pd, id), L = trList(j, id), o = trOf(pd)[id], l = o ? o[1] : 0, X = o ? L[o[0]] : null, left = trLeft(pd), can = X && left > 0 && l < TRAIT.max, many = Math.min(left, TRAIT.max - l);
  const pick = L.map(x => `<button class="trb${X === x ? ' on' : ''}" style="--tc:${x.col}" data-m="trpick" data-v="${id}:${x.i}"><small>${x.kind}</small><b>${x.name}</b></button>`).join('');
  const bar = Array.from({ length: TRAIT.max }, (_, i) => `<i class="${i < l ? 'on' : ''}${TRAIT.sp.includes(i + 1) ? ' sp' : ''}"></i>`).join('');
  const sp = X ? X.sp.map((k, q) => tt('features/trait.2', { v1: l >= TRAIT.sp[q] ? 'on' : '', v2: TRAIT.sp[q], v3: X.names[q], v4: TR_SPTXT[k]() })).join('') : '';
  const body = X ? `<div class="trg">${bar}</div><p class="trn">${l ? tt('features/trait.3', { v1: TR_BASE[X.base].txt(l) }) : ''}${l < TRAIT.max ? tt('features/trait.4', { v1: TR_BASE[X.base].txt(l + 1) }) : ''}</p><ul class="trs">${sp}</ul>`
    + (l < TRAIT.max ? tt('features/trait.5', { id, v1: can ? '' : ' disabled', v2: many > 1 ? `<button class="btn wh" data-m="trup" data-v="${id}:${many}">+${many}</button>` : '' }) : '') : tt('features/trait.6');
  return `<div class="trc${l >= TRAIT.max ? ' max' : ''}" style="--tc:${X ? X.col : '#b9a58c'}"><div class="trh"><img src="${iconURL('sk_' + S.icon, ICONS[S.icon])}" alt=""><b>${S.name}</b><em>${l >= TRAIT.max ? 'MAX' : `${l}<small>/${TRAIT.max}</small>`}</em></div><div class="trp">${pick}</div>${body}</div>`;
}
export function traitHtml(/** @type {SaveData} */ pd) {
  const j = jobOf(pd), aw = pd.aw || 0; if (!j) return tt('features/trait.7', { step: TRAIT.step });
  const pts = trPts(pd), left = trLeft(pd), nx = trNext(pd), used = trUsed(pd), w = nx ? Math.round((aw - (nx - TRAIT.step)) / TRAIT.step * 100) : 100;
  return tt('features/trait.12', { color: JOBS[j].color, left, used, pts, v1: TRAIT.top / TRAIT.step, w, v2: nx ? tt('features/trait.8', { aw, nx }) : tt('features/trait.9') })
    + tt('features/trait.10', { v1: used ? '' : ' disabled' })
    + TR_IDS.map(id => trCard(pd, id)).join('') + tt('features/trait.11');
}
/** 메뉴 누름 (menu.js 가 부름). 했으면 true */
export function trClick(m, v) {
  const pd = G.pd, [id, a] = String(v || '').split(':'), n = Number(a);
  if (m === 'trpick') { if (!trPick(pd, id, n)) return false; sfx('select'); }
  else if (m === 'trup') {
    const o = trOf(pd)[id], from = o ? o[1] : 0, k = trUp(pd, id, n); if (!k) return false; const X = trList(jobOf(pd), id)[o[0]]; sfx(from + k >= TRAIT.max ? 'lvl' : 'ding');
    TRAIT.sp.forEach((need, q) => { if (from < need && from + k >= need) toast(`${X.names[q]} · ${TR_SPTXT[X.sp[q]]()}`, 'item r5'); });
  }
  else if (m === 'trset') { trPreset(pd, Number(v)); sfx('lvl'); }
  else if (m === 'trreset') { trReset(pd); sfx('select'); }
  else return false;
  saveGame(); return true;
}
/** 희수 정보 창 한 줄: 「벤티 사이즈 +7」 */
export function trTag(j, id, o) { const X = o && o[1] && trList(j, id)[o[0]]; return X ? { t: `${X.name} +${o[1]}`, col: X.col, d: [TR_BASE[X.base].txt(o[1]), ...X.sp.filter((k, q) => o[1] >= TRAIT.sp[q]).map(k => TR_SPTXT[k]())].join(' · ') } : null; }
/** 스킬 카드에 보일 값 (광장에서도 — 싸울 때 값은 trMods) */
export function trShow(pd, id) { const o = trOf(pd)[id]; return trCalc(jobOf(pd), id, o ? o[0] : 0, o ? o[1] : 0); }
