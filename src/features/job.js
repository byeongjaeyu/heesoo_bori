// ===================== 전직 (Lv50 · 4스킬 리워크 · 3갈래 특성 트리 · 보리 합동 시너지) =====================

import { ICONS } from '../draw/sprites.js';
import { numF } from '../sys/dom.js';
import { iconURL } from '../draw/sprite.js';
import { ART_CHAR, artURL } from '../draw/assets.js';
import { sfx } from '../sys/audio.js';
import { ITEMS, SLOTS, defOf } from '../core/data.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { calcStats, ownsDef } from '../core/items.js';
import { JOBS, JOB_SK, JOB_TALENTS, JOB_SKILL_KIT, JOB_BORI_SYN, JOB_BETA, JOB_COST, JOB_GIFT, JOB_LV, jobCanPay, jobOf, jobSet, jobSigN, jobTalOf, jobTalSet } from '../core/job.js';
import { itemURL } from '../draw/render.js';
import { toast } from '../ui/dialog.js';
import { confirmBox, renderMenu } from '../ui/menu.js';
import { tt } from '../sys/i18n.js';

export const jobTag = id => JOBS[id] ? `<span class="jtag" style="--jc:${JOBS[id].color}">${JOBS[id].name}</span>` : '';
export function jobAsk(id) {
  const pd = G.pd, J = JOBS[id]; if (!J) return;
  if (pd.lv < JOB_LV) { toast(tt('features/job.1', { JOB_LV }), 'warn'); return; }
  if (pd.job === id) return;
  if (pd.job && !jobCanPay(pd)) { toast(tt('features/job.2', { v1: numF(JOB_COST.stones), v2: numF(JOB_COST.gold) }), 'warn'); return; }
  const cost = JOB_BETA.free ? tt('features/job.3') : pd.job ? tt('features/job.4', { v1: numF(JOB_COST.stones), v2: numF(JOB_COST.gold) }) : tt('features/job.5');
  const gift = JOB_GIFT[id] && !(pd.jobGift || {})[id] ? tt('features/job.6', { v1: JOB_GIFT[id].map(i => ITEMS[i].name).join(' · ') }) : '';
  confirmBox(tt('features/job.27', { full: J.full, v1: pd.job ? tt('features/job.7') : tt('features/job.8'), cost, gift }), () => {
    const got = jobSet(pd, id); if (got === false) return;
    calcStats(); saveGame(); sfx('lvl'); renderMenu();
    toast(tt('features/job.9', { full: J.full, always: J.always }), 'lvl');
    if (got.length) setTimeout(() => toast(tt('features/job.10', { v1: got.map(k => ITEMS[k].name).join(' · ') }), 'item r4'), 600);
  });
}

/** 3갈래 패시브 특성 선택 핸들러 (무료 전환) */
export function jobTalPick(val) {
  const pd = G.pd; if (!pd) return;
  const [jid, tid] = String(val || '').split(':');
  if (!jobTalSet(pd, jid, tid)) return;
  calcStats(); saveGame(); sfx('ding'); renderMenu();
  const t = (JOB_TALENTS[jid] || []).find(x => x.id === tid);
  if (t) toast(tt('features/job.40', { name: t.name }), 'lvl');
}

export function jobHtml(pd) {
  const cur = jobOf(pd), lvOk = pd.lv >= JOB_LV;
  let h = tt('features/job.28', { v1: cur ? jobTag(cur) : '', v2: lvOk ? (JOB_BETA.free ? (cur ? tt('features/job.11', { full: JOBS[cur].full }) : tt('features/job.12')) : cur ? tt('features/job.13', { full: JOBS[cur].full, v1: numF(JOB_COST.stones), v2: numF(JOB_COST.gold) }) : tt('features/job.14')) : tt('features/job.15', { JOB_LV, lv: pd.lv }) });
  for (const id of Object.keys(JOBS)) {
    const J = JOBS[id], on = cur === id, n = jobSigN(pd, id), kit = JOB_SKILL_KIT[id];
    const sig = J.sig.map(i => { const it = ITEMS[i]; if (!it) return ''; const eq = SLOTS.some(sl => defOf(pd.eq[sl]) === i), own = ownsDef(pd, i);
      return `<span class="jsi${eq ? ' eq' : own ? ' own' : ''}" title="${it.name}"><img src="${itemURL(i)}" alt=""><small>${it.name}</small><em>${eq ? tt('features/job.16') : own ? tt('features/job.17') : (JOB_GIFT[id] || []).includes(i) ? tt('features/job.18') : tt('features/job.19')}</em></span>`; }).join('');
    const btn = !lvOk ? tt('features/job.20', { JOB_LV }) : on ? tt('features/job.21')
      : `<button class="btn pk sm" data-m="job" data-v="${id}">${cur ? tt('features/job.22') : tt('features/job.23')}</button>`;
    const jimg = ART_CHAR[id] ? artURL('chars/' + ART_CHAR[id] + '.png') : iconURL('jb_' + id, ICONS[J.icon]);
    const kitChips = kit ? `<div class="jrow"><span class="lb">${tt('features/job.41')}</span><span class="jkit">${['smash', 'nag', 'flash', 'menhera'].map(k => `<i title="${kit[k].desc}">${kit[k].name}</i>`).join('')}</span></div>` : '';
    const boriSyn = JOB_BORI_SYN[id] ? `<div class="jrow jbsyn"><span class="lb">${tt('features/job.42')}</span><span>${JOB_BORI_SYN[id]}</span></div>` : '';
    let talHtml = '';
    if (on && JOB_TALENTS[id]) {
      const sel = jobTalOf(pd, id);
      talHtml = `<div class="jtal"><div class="jtalh"><b>${tt('features/job.43')}</b><small>${tt('features/job.44')}</small></div><div class="jtalrow">`
        + JOB_TALENTS[id].map(t => `<button class="jtalb${sel === t.id ? ' on' : ''}" data-m="jobTal" data-v="${id}:${t.id}"><img src="${iconURL('jt_' + t.icon, ICONS[t.icon] || ICONS.bolt)}" alt=""><b>${t.name}</b><small>${t.desc}</small></button>`).join('')
        + `</div></div>`;
    }
    h += `<div class="jobc${on ? ' on' : ''}" style="--jc:${J.color}"><div class="jhd"><img src="${jimg}" alt=""><div><b>${J.full}</b><small>「${J.flavor}」</small></div>${btn}</div>`
      + tt('features/job.30', { sk: JOB_SK[id].sk, skTxt: JOB_SK[id].skTxt, mp: JOB_SK[id].mp, cd: JOB_SK[id].cd })
      + tt('features/job.31', { sys: JOB_SK[id].sys, sysTxt: JOB_SK[id].sysTxt })
      + kitChips + boriSyn + talHtml
      + tt('features/job.24', { always: J.always })
      + tt('features/job.29', { sigTxt: J.sigTxt, v1: ['cheer', 'fish', 'bride'].includes(id) ? tt('features/job.25', { v1: Math.min(id === 'bride' ? 3 : 5, n) }) : '' })
      + `<div class="jsig">${sig}</div></div>`;
  }
  return h;
}
export function jobTileHtml(pd) { return pd && pd.lv >= JOB_LV && !JOBS[pd.job] ? tt('features/job.26', { v1: iconURL('i_jobbadge', ICONS.jobbadge) }) : ''; }
