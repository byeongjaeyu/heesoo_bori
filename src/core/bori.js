// ===================== 보리 직접 조종 (9장 마지막 스테이지, 12/23) — 기술 이름·숫자·능력치 =====================
// 언제: core/chapter.js boriNow() (zones 의 asBori). 동작 play/borimode.js, 그림 draw/ch9fx.js.
// 세기: 무는 힘 = 지금 희수 무기의 초당 힘과 같게 + 보리 장비·각성(boriMul)만큼 더 → 직업·무기가 달라도 보리가 약해지지 않음.
import { boriNow } from './chapter.js';
import { SKP } from './job.js';
import { clamp } from './util.js';
import { tt } from '../sys/i18n.js';

/** 숫자는 여기서만: zoom 우다다 한 번(보스는 zoomBoss 번 지나감) · bark 짖기 한 물결(잡몹·보스) · beg 배 보이기 · heal 회복 · ult 거대 보리 짖기 세 번 · hee 뒤따르는 희수 공격 · guard 경계 모드 · base·per 무는 힘 배수 · cut 받는 피해(붙어서 싸워서 덜 아프게) */
export const BM = { rate: 2.6, base: 1.5, per: 0.14, cut: 0.7, zoom: 0.8, zoomN: 7, zoomBoss: 3, bark: 0.24, barkBoss: 0.44, beg: 1, heal: 0.08, ult: [[0.4, 0.4, 0.6], [0.45, 0.45, 0.7]], hee: 0.6, guardT: 6, guardAtk: 0.25, guardRate: 1.4 };
export const BORI_COL = ['#ff8a3c', '#ffd84a'];
const pct = v => Math.round(v * 100);
/** 스킬 버튼 4개가 보리 기술로 (직업 스킬 JOB_FORM 과 같은 꼴 + bori: 1) */
export const BORI_FORM = {
  smash: { bori: 1, color: '#d9822b', name: tt('core/bori.1'), tip: tt('core/bori.2'), short: tt('core/bori.1'), icon: 'bk_zoom', reach: 110, ex: tt('core/bori.3'),
    desc: (l, ev) => tt('core/bori.4', { v1: pct(SKP.smash(l, ev) * BM.zoom) }) },
  nag: { bori: 1, color: '#d9822b', name: tt('core/bori.5'), tip: tt('core/bori.6'), short: tt('core/bori.7'), icon: 'bk_bark', reach: 105, ex: tt('core/bori.8'),
    desc: (l, ev) => tt('core/bori.9', { v1: pct(SKP.nag(l, ev) * SKP.nagN(l) * BM.bark) }) },
  flash: { bori: 1, color: '#d9822b', name: tt('core/bori.10'), tip: tt('core/bori.11'), short: tt('core/bori.10'), icon: 'bk_beg', reach: 58, ex: tt('core/bori.12'),
    desc: (l, ev) => tt('core/bori.13', { v1: SKP.stun(l).toFixed(1), v2: pct(SKP.flash(l) * BM.beg), v3: pct(BM.heal * (ev ? 1.5 : 1)) }) },
  menhera: { bori: 1, color: '#d9822b', name: tt('core/bori.14'), tip: tt('core/bori.15'), short: tt('core/bori.14'), icon: 'bk_giant', reach: 0, ex: tt('core/bori.16'), ult: tt('core/bori.14'), ultEv: tt('core/bori.17'), sub: '!! WOOF WOOF WOOF !!',
    desc: (l, ev) => tt('core/bori.18', { v1: pct(SKP.ult(l, ev) * BM.ult[ev ? 1 : 0].reduce((a, b) => a + b, 0)) }) }
};
/** calcStats 끝에서 (필드에 있을 때만 — 랭킹 스냅샷·장비 비교는 G.P 없이 계산해서 안 붙음) */
export function boriApply(st) {
  if (!boriNow()) return; const w = st.weapon; st.heeW = w;
  st.weapon = { reach: 25, arc: 200, mul: w.mul * w.rate / BM.rate * clamp(BM.base + BM.per * (st.boriMul || 1), 1, 2.6), rate: BM.rate, kb: 60, style: 'bite' }; st.moveSpd *= 1.12; st.taken = (st.taken || 1) * BM.cut;
}
