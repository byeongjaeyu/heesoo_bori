// ===================== 하드 보스 — 입장 창 내용·보상 (12/26). 규칙은 core/hard.js, 패턴은 play/hardboss.js·dbult.js, 전투 틀은 play/dboss.js =====================
import { souvNight } from '../core/souv.js';
import { ITEMS, MONS } from '../core/data.js';
import { HARD, hardAura, hardBest, hardClr, hardMark, hardN, hardRows } from '../core/hard.js';
import { itemURL } from '../draw/render.js';
import { itA } from '../ui/itemcard.js';
import { esc } from '../net/pvp.js';
import { fmtGold, rewardCards } from '../net/rank.js';
import { raidBossURL } from '../net/raid.js';
import { giveItem } from './drops.js';
import { WEEK, dbossPity, dbossRand, dbossRoll, immP, weekDg, weekNo } from './dboss.js';
import { HARD_ULT } from './dbult.js';
import { tt } from '../sys/i18n.js';

export const secTxt = s => s >= 60 ? tt('play/hard.30', { v1: Math.floor(s / 60), v2: s % 60 ? tt('play/hard.1', { v1: Math.round(s % 60) }) : '' }) : tt('play/hard.2', { v1: Math.round(s) });
const ULT_NAME = { half: tt('play/hard.6'), chase: tt('play/hard.7'), judge: tt('play/hard.8'), laser: tt('play/hard.9'), cells: tt('play/hard.10'), donut: tt('play/hard.11'), barrage: tt('play/hard.12'), wall: tt('play/hard.13') };
const HARD_ONLY = ['cells', 'donut', 'wall'];
/** 입장 창 (#dbossBody). o = { seg 보통|하드 줄, left 남은 도전, party 파티 단추 } */
export function hardInfoHtml(/** @type {SaveData} */ pd, D, o) {
  const m = MONS[D.k], n = hardClr(pd, D.k), R = D.reward, wk = weekDg(pd) === D.id, pct = v => (Math.round(v * 1000) / 10).toString();
  return tt('play/hard.14', { v1: raidBossURL(D.boss), v2: esc(m.name), v3: fmtGold(D.stat.hp) }) + o.seg
    + tt('play/hard.15', { v1: Math.round(D.stat.pct * 100), eat: HARD.eat, v2: HARD_ULT[D.hard].pats.map(k => `<span class="${HARD_ONLY.includes(k) ? 'new' : ''}">${ULT_NAME[k]}</span>`).join('') })
    + tt('play/hard.31', { v1: n ? tt('play/hard.18', { n: hardN(pd), all: hardRows().length, v1: pct(hardAura(pd)) }) : tt('play/hard.16', { v1: pct(HARD.aura) }) })
    + tt('play/hard.32', { v1: (R.gold * (wk ? WEEK.gold : 1)).toLocaleString(), v2: R.stones.toLocaleString(), v3: n ? '' : tt('play/hard.17', { v1: R.first.toLocaleString() }), dgDrop: HARD.drop, v4: pct(immP(pd, D.id) * HARD.drop), v5: pct(D.drop.myth * HARD.drop), v6: pct(D.drop.leg * HARD.drop) }) + '</div>'
    + tt('play/hard.33', { v1: D.time + souvNight(pd), v2: n ? tt('play/hard.19', { v1: secTxt(hardBest(pd, D.k)) }) : '' })
    + `<button class="btn pk dbgo hdgo" data-db="go"${o.left ? '' : ' disabled'}>${o.left ? tt('play/hard.21', { left: o.left }) : tt('play/hard.20')}</button>`
    + (o.party ? tt('play/hard.23') : '');
}
const hardGot = id => { const out = giveItem(id), it = ITEMS[id]; return `<div class="hdg r${it.rar}"${itA(id)}><img src="${itemURL(id)}" alt=""><span><b class="r${it.rar}">${esc(it.name)}</b><small>${out === 'new' ? tt('play/hard.24') : out === 'keep' ? tt('play/hard.25') : tt('play/hard.26')}</small></span></div>`; };
/** 이겼을 때 보상 → { html, imm 불멸이 나왔으면 그 장비, gold 받은 골드 }. sweep = 땅에 떨어진 골드 합 */
export function hardWin(/** @type {SaveData} */ pd, D, used, sweep) {
  const best0 = hardBest(pd, D.k), first = hardMark(pd, D.k, used), R = D.reward, d = pd.dboss || (pd.dboss = {}), clr = d.clr || (d.clr = {}), wk = weekDg(pd) === D.id, wf = wk && d.wk !== weekNo(); let imm = '';
  clr[D.id] = (clr[D.id] || 0) + 1; if (wf) d.wk = weekNo(); const gold = sweep + R.gold * (wk ? WEEK.gold : 1), stones = R.stones + (first ? R.first : 0) + (wf ? WEEK.stones : 0), wkTxt = wk ? tt('play/hard.34', { gold: WEEK.gold, v1: wf ? tt('play/hard.27', { stones: WEEK.stones }) : '' }) : '';
  const id = dbossRoll(pd, D.id, dbossRand(pd, D), HARD.drop); dbossPity(pd, D, id); if (id && ITEMS[id].rar === 6) { imm = id; document.body.classList.add('immWait'); }
  pd.gold += gold; pd.stones = (pd.stones || 0) + stones;
  const N = hardN(pd), all = hardRows().length, rec = !first && best0 && used < best0;
  const html = wkTxt + tt('play/hard.35', { v1: secTxt(used), v2: rec ? tt('play/hard.28', { v1: secTxt(best0) }) : '' })
    + (first ? tt('play/hard.29', { N, all, v1: (Math.round(hardAura(pd) * 1000) / 10) }) : '')
    + (id ? hardGot(id) : '') + rewardCards([{ kind: 'gold', amount: gold }, { kind: 'stones', amount: stones }], true);
  return { html, imm, gold };
}
