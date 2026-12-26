// ===================== 하드 보스 — 입장 창 내용·보상 (12/26). 규칙은 core/hard.js, 패턴은 play/hardboss.js·dbult.js, 전투 틀은 play/dboss.js =====================
import { G } from '../core/state.js';
import { ITEMS, MONS } from '../core/data.js';
import { DUNGEONS } from '../core/chapter.js';
import { HARD, hardAura, hardBest, hardClr, hardMark, hardN, hardOpen, hardRows } from '../core/hard.js';
import { rollSky } from '../core/loot.js';
import { calcStats } from '../core/items.js';
import { walkEst } from '../core/walk.js';
import { itemURL } from '../draw/render.js';
import { itA } from '../ui/itemcard.js';
import { esc } from '../net/pvp.js';
import { fmtGold, rewardCards } from '../net/rank.js';
import { raidBossURL } from '../net/raid.js';
import { giveItem } from './drops.js';
import { WEEK, dbossClr, dbossPity, dbossRand, dbossRoll, immP, weekDg, weekNo } from './dboss.js';
import { HARD_ULT } from './dbult.js';
import { tt } from '../sys/i18n.js';

export const secTxt = s => s >= 60 ? tt('play/hard.30', { v1: Math.floor(s / 60), v2: s % 60 ? tt('play/hard.1', { v1: Math.round(s % 60) }) : '' }) : tt('play/hard.2', { v1: Math.round(s) });
/** 지금 세기로 걸릴 시간 어림(초): 산책과 같은 초당 피해 어림 × 보스 피해 × 피하느라 못 때리는 시간(자동 전투로 잰 값에 맞춤) */
const HARD_UP = 0.7;
let HARD_EST = { key: '', dps: 1 };
export function hardDps(/** @type {SaveData} */ pd) {
  const key = [pd.job, pd.aw, pd.lv, JSON.stringify(pd.eq), JSON.stringify(pd.enh || {}).length, hardN(pd), JSON.stringify(pd.skl || {})].join('|'); if (HARD_EST.key === key && HARD_EST.dps > 1) return HARD_EST.dps;
  const p0 = G.pd, P0 = G.P, s0 = G.st; let v = 1; try { G.pd = pd; G.P = null; const st = calcStats(); v = walkEst(st, pd) * (st.bossMul || 1) * HARD_UP; } catch (e) { } G.pd = p0; G.P = P0; G.st = s0; HARD_EST = { key, dps: Math.max(1, v) }; return HARD_EST.dps;
}
/** 해볼 만한지: [글, 색 이름] */
export function hardFeel(/** @type {SaveData} */ pd, D) {
  const s = D.stat.hp / hardDps(pd), k = s / D.time; return k > 2 ? [tt('play/hard.3'), 'no'] : k > 1 ? [tt('play/hard.4'), 'low'] : [tt('play/hard.5', { v1: secTxt(Math.max(10, Math.round(s / 10) * 10)) }), k > 0.5 ? 'mid' : 'ok'];
}
const ULT_NAME = { half: tt('play/hard.6'), chase: tt('play/hard.7'), judge: tt('play/hard.8'), laser: tt('play/hard.9'), cells: tt('play/hard.10'), donut: tt('play/hard.11'), barrage: tt('play/hard.12'), wall: tt('play/hard.13') };
const HARD_ONLY = ['cells', 'donut', 'wall'];
/** 입장 창 (#dbossBody). o = { seg 보통|하드 줄, left 남은 도전, tries 하루 횟수(0 = 제한 없음), party 파티 단추 } */
export function hardInfoHtml(/** @type {SaveData} */ pd, D, o) {
  const m = MONS[D.k], dg = !!DUNGEONS[D.id], n = hardClr(pd, D.k), F = hardFeel(pd, D), R = D.reward, wk = dg && weekDg(pd) === D.id, pct = v => (Math.round(v * 1000) / 10).toString();
  return tt('play/hard.14', { v1: raidBossURL(D.boss), v2: esc(m.name), v3: fmtGold(D.stat.hp), v4: F[1], v5: F[0] }) + o.seg
    + tt('play/hard.15', { v1: Math.round(D.stat.pct * 100), eat: HARD.eat, v2: HARD_ULT[D.hard].pats.map(k => `<span class="${HARD_ONLY.includes(k) ? 'new' : ''}">${ULT_NAME[k]}</span>`).join('') })
    + tt('play/hard.31', { v1: n ? '' : tt('play/hard.16', { v1: pct(HARD.aura) }) })
    + (dg ? tt('play/hard.32', { v1: (R.gold * (wk ? WEEK.gold : 1)).toLocaleString(), v2: R.stones.toLocaleString(), v3: n ? '' : tt('play/hard.17', { v1: R.first.toLocaleString() }), dgDrop: HARD.dgDrop, v4: pct(immP(pd, D.id) * HARD.dgDrop), v5: pct(D.drop.myth * HARD.dgDrop), v6: pct(D.drop.leg * HARD.dgDrop) })
      : tt('play/hard.18', { v1: (n ? R.gold : R.firstGold).toLocaleString(), v2: (n ? R.stones : R.first).toLocaleString(), sky: HARD.sky, card: HARD.card })) + '</div>'
    + tt('play/hard.33', { v1: D.time / 60, v2: n ? tt('play/hard.19', { v1: secTxt(hardBest(pd, D.k)) }) : '' })
    + `<button class="btn pk dbgo hdgo" data-db="go"${o.left ? '' : ' disabled'}>${!o.left ? tt('play/hard.20') : o.tries ? tt('play/hard.21', { left: o.left }) : tt('play/hard.22')}</button>`
    + (o.party ? tt('play/hard.23') : '');
}
const hardGot = id => { const out = giveItem(id), it = ITEMS[id]; return `<div class="hdg r${it.rar}"${itA(id)}><img src="${itemURL(id)}" alt=""><span><b class="r${it.rar}">${esc(it.name)}</b><small>${out === 'new' ? tt('play/hard.24') : out === 'keep' ? tt('play/hard.25') : tt('play/hard.26')}</small></span></div>`; };
/** 이겼을 때 보상 → { html, imm 불멸이 나왔으면 그 장비, gold 받은 골드 }. sweep = 땅에 떨어진 골드 합 */
export function hardWin(/** @type {SaveData} */ pd, D, used, sweep) {
  const best0 = hardBest(pd, D.k), first = hardMark(pd, D.k, used), R = D.reward; let gold = sweep, stones = 0, imm = '', got = [], wkTxt = '';
  if (DUNGEONS[D.id]) {
    dbossClr(pd, D.id); const d = pd.dboss, wk = weekDg(pd) === D.id, wf = wk && d.wk !== weekNo(); d.clr[D.id] = (d.clr[D.id] || 0) + 1; gold += R.gold * (wk ? WEEK.gold : 1); stones = R.stones + (first ? R.first : 0) + (wf ? WEEK.stones : 0); if (wf) d.wk = weekNo();
    if (wk) wkTxt = tt('play/hard.34', { gold: WEEK.gold, v1: wf ? tt('play/hard.27', { stones: WEEK.stones }) : '' });
    const id = dbossRoll(pd, D.id, dbossRand(pd, D), HARD.dgDrop); dbossPity(pd, D, id); if (id) { got.push(id); if (ITEMS[id].rar === 6) { imm = id; document.body.classList.add('immWait'); } }
  } else {
    gold += first ? R.firstGold : R.gold; stones = first ? R.first : R.stones;
    got = (MONS[D.k].drops || []).filter(id => !ITEMS[id].bori || pd.boriJoined); const sky = rollSky(D.map, HARD.sky); if (sky) got.push(sky);
  }
  pd.gold += gold; pd.stones = (pd.stones || 0) + stones;
  const N = hardN(pd), all = hardRows().length, rec = !first && best0 && used < best0;
  const html = wkTxt + tt('play/hard.35', { v1: secTxt(used), v2: rec ? tt('play/hard.28', { v1: secTxt(best0) }) : '' })
    + (first ? tt('play/hard.29', { N, all, v1: (Math.round(hardAura(pd) * 1000) / 10) }) : '')
    + got.map(hardGot).join('') + rewardCards([{ kind: 'gold', amount: gold }, { kind: 'stones', amount: stones }], true);
  return { html, imm, gold };
}
/** 로비 칸에 쓸 것: 열린 보스 수 · 아직 안 깬 것 중 해볼 만한 수 */
export function hardLobby(/** @type {SaveData} */ pd) { const L = hardRows().filter(r => hardOpen(pd, r.k)); return { open: L.length, n: hardN(pd), all: hardRows().length }; }
