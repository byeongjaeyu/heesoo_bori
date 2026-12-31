// ===================== 「나오는 곳」 — 도감 탭의 드롭 표 (12/25 템 개편). 확률·표는 core/loot.js 하나를 같이 씀 =====================
import { EQ_SETS, ITEMS, MONS, RARITY, ZONES } from '../core/data.js';
import { CHAPTERS, CH_Z0, DUNGEONS, chKeys, zoneL } from '../core/chapter.js';
import { DROP_RATE } from '../core/loop.js';
import { BOSS_SKY, IMM_PITY, MYTH_TOP, SKY_P, bossFirst, bossMythP, fieldIds, immIds, immSet, skyOf } from '../core/loot.js';
import { HUNT, huntGifts } from '../core/hunt.js';
import { ownsDef, tierTxt } from '../core/items.js';
import { G } from '../core/state.js';
import { monFaceURL } from '../ui/common.js';
import { itemURL } from '../draw/render.js';
import { itA } from '../ui/itemcard.js';
import { immP, weekDg } from '../play/dboss.js';
import { esc } from '../net/pvp.js';
import { tt } from '../sys/i18n.js';

/** 지금 보는 곳: 'c4' = 4장 · 'dwed' = 던전 */
let LOOT_AT = '';
export const lootAt = v => { LOOT_AT = v; };
const pctS = p => (p < 0.01 ? Math.round(p * 10000) / 100 : Math.round(p * 1000) / 10).toString();
/** 몇 마리에 하나 꼴 (100 단위로 다듬음) */
const perKill = p => { const n = 1 / p; return (n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10).toLocaleString(); };
const cell = (/** @type {SaveData} */ pd, id, tag = '') => `<div class="lcell${ownsDef(pd, id) ? ' got' : ''}"${itA(id)}>${tag ? `<i>${tag}</i>` : ''}<img src="${itemURL(id)}" alt=""><small class="r${ITEMS[id].rar}">${esc(ITEMS[id].name)}</small></div>`;
const grid = (pd, ids, tag = '') => `<div class="lgrid">${ids.map(id => cell(pd, id, tag)).join('')}</div>`;
const setBox = S => S ? tt('features/loot.1', { v1: esc(S.name), v2: S.tiers.map(t => `<i class="eqtier">${esc(tierTxt(t))}</i>`).join('') }) : '';

function chapterHtml(/** @type {SaveData} */ pd, c) {
  const L = zoneL(pd, CH_Z0[c]), mul = Math.min(1.6, 1 + 0.2 * L) * ((G.st && G.st.dropMul) || 1), S = EQ_SETS.find(s => s.ch === Math.min(c, MYTH_TOP)), sky = EQ_SETS.find(s => s.k === skyOf(c).k);
  const row = (r, name, need) => `<div class="lrow"><b class="r${r}">${RARITY[r]}</b><span>${esc(name)}</span><em>${need ? need : tt('features/loot.2', { v1: perKill(DROP_RATE[r] * mul) })}</em></div>`;
  let h = tt('features/loot.3')
    + row(5, sky.name, c === 1 && L < 2 ? tt('features/loot.4') : '') + grid(pd, fieldIds(c, 5))
    + row(4, EQ_SETS.find(s => s.ch === (c >= 3 ? Math.min(c, MYTH_TOP) : 1)).name, c === 1 && L < 1 ? tt('features/loot.5') : '') + grid(pd, fieldIds(c, 4))
    + row(3, c >= 2 ? tt('features/loot.6') : tt('features/loot.7'), '') + grid(pd, fieldIds(c, 3))
    + tt('features/loot.16', { v1: c >= 3 ? tt('features/loot.8') : tt('features/loot.9') });
  h += tt('features/loot.19', { n: HUNT.giftAt }) + grid(pd, huntGifts(CH_Z0[c])) + '</div>'; // 사냥터에서만 나오는 사은품
  const mp = pctS(bossMythP(mul)) + '%'; // 스테이지 보스 신화: 3장부터 처음만 확정
  h += tt('features/loot.10') + (c === 3 ? tt('features/loot.20', { mp }) : c > 3 ? tt('features/loot.21', { mp }) : '') + CHAPTERS[c].zones.map((z, i) => { const zi = CH_Z0[c] + i, m = MONS[ZONES[zi].boss], last = i === CHAPTERS[c].zones.length - 1, p = (last ? SKY_P.last : SKY_P.boss) * mul;
    return `<div class="lboss"><div class="lbh"><img src="${monFaceURL(m.spr, true)}" alt=""><span><small>STAGE ${zi + 1}</small><b>${esc(m.name)}</b></span></div><div class="lgrid">${(m.drops || []).map(id => cell(pd, id, c <= 2 ? tt('features/loot.11') : !bossFirst(pd, zi) ? mp : c === 3 ? tt('features/loot.11') : tt('features/loot.22'))).join('')}${cell(pd, BOSS_SKY[zi], pctS(p) + '%')}</div></div>`; }).join('') + '</div>';
  return h + setBox(S) + setBox(sky);
}
function dungeonHtml(/** @type {SaveData} */ pd, id) {
  const D = DUNGEONS[id], ks = Object.keys(D.items), I = immSet(D), pity = ((pd.dboss || {}).pity || {})[I ? I.imm : ''] || 0;
  const row = (r, name, p) => tt('features/loot.12', { r, v1: RARITY[r], v2: esc(name), v3: pctS(p) });
  return `<div class="lbox"><h4>${esc(D.name)}</h4>`
    + (I ? row(6, I.name, immP(pd, id)) + (weekDg(pd) === id ? tt('features/loot.18') : '') + grid(pd, immIds(D)) + tt('features/loot.13', { IMM_PITY, pity }) : '')
    + row(4, D.eqSets[0].name, D.drop.myth) + grid(pd, ks.filter(k => D.items[k].rar === 4)) + row(3, D.eqSets[0].name, D.drop.leg) + grid(pd, ks.filter(k => D.items[k].rar === 3))
    + '</div>' + setBox(I) + setBox(D.eqSets[0]);
}
/** 도감 탭 「나오는 곳」 */
export function lootHtml(/** @type {SaveData} */ pd) {
  const at = LOOT_AT || 'c' + (pd.chap || 1), dg = at[0] === 'd' ? at.slice(1) : '', c = dg ? 0 : +at.slice(1);
  const chip = (v, t) => `<button class="aucchip${at === v ? ' on' : ''}" data-m="lootat" data-v="${v}">${t}</button>`;
  return tt('features/loot.17', { v1: chKeys().map(k => chip('c' + k, k + tt('features/loot.14'))).join(''), v2: Object.keys(DUNGEONS).map((id, i) => chip('d' + id, i + 1 + tt('features/loot.15'))).join('') })
    + (dg && DUNGEONS[dg] ? dungeonHtml(pd, dg) : `<div class="lttl">${esc(CHAPTERS[c].title)}</div>` + chapterHtml(pd, c));
}
