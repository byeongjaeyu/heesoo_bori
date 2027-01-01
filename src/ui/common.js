// ===================== 화면 공용 (얼굴·아이콘 그림 URL · 말하는 사람 표) =====================
// ===================== UI =====================



import { HS } from '../draw/sprites.js';
import { B2PAL, BORI2, SPR2 } from '../draw/sprites2.js';
import { ICONURL, bossSpr, iconURL, inkURL, mkCanvas, monSpr } from '../draw/sprite.js';
import { cosOn } from '../core/costume.js';
import { heeLook } from '../draw/hee2.js';
import { folkPaint } from '../draw/folk.js';
import { G } from '../core/state.js';
import { boriSpr, broSpr, dadSpr, heeSet, husSpr, kidSet, momSpr, papaSpr } from '../draw/render.js';
import { kidNow } from '../core/chapter.js';
import { TITLE_PD } from './lobby.js';
import { updateSndBtn } from './menu.js';
import { SND, audioInit, setSound, sfx, volSet } from '../sys/audio.js';
import { tt } from '../sys/i18n.js';

/** 음악·효과음 크기 막대 (로비 설정 시트 · 메뉴 도움말). 움직이는 건 아래 'input' 하나로 */
export const volHtml = () => `<div class="volbox${SND.on ? '' : ' off'}">` + [tt('ui/common.35'), tt('ui/common.36')].map((n, i) => `<label class="volr"><b>${n}</b><input type="range" min="0" max="10" step="1" value="${SND.vol[i]}" data-vol="${i}" aria-label="${n}" style="--v:${SND.vol[i] * 10}%"><i>${SND.vol[i]}</i></label>`).join('') + '</div>';
document.addEventListener('input', e => {
  const el = /** @type {HTMLInputElement} */ (e.target), k = el && el.dataset ? el.dataset.vol : null; if (k == null) return;
  audioInit(); const v = +el.value; volSet(+k, v); el.style.setProperty('--v', v * 10 + '%'); if (el.nextElementSibling) el.nextElementSibling.textContent = String(v);
  if (!SND.on && v > 0) { setSound(true); updateSndBtn(); for (const b of document.querySelectorAll('.volbox')) b.classList.remove('off'); for (const b of document.querySelectorAll('#tSnd .tget')) { b.classList.remove('off'); b.textContent = 'ON'; } }
  if (k === '1') sfx('coin');
});

export const FINE = window.matchMedia && matchMedia('(pointer: fine)').matches;
/** 말하는 몬스터 (던전 보스) → 그림 이름 */
/** 배경 사람 얼굴로 말하는 사람 (10장: 직원·어르신·지나가던 분) */
const FOLK_FACE = { clerk10: 'clerk', elder10: 'granny', kind10: 'tourM', plan4: 'staff', friend7: 'fishB', mil8: 'mil8', air11: 'staff', taxi11: 'taxi11', pair11: 'tourF', juice11: 'juice11', hatm11: 'hatm11', tack11: 'fishC', rent11: 'rent11', gran11: 'gran11', mgr12: 'mgr12', next12: 'next12', shop12: 'shop12', kid12: 'kid12' };
const MON_FACE = { stor: 'storage', mirr: 'mirror10', phone10: 'storage', bath: 'bathtub', mon: 'slime', master: 'mascot', kingbream: 'kingbream', bullpen: 'bullpen', cake: 'weddingcake', snorer: 'snorer', cardbill: 'cardbill', robo: 'robovac', nagk: 'nagking', clown1: 'clown', bear1: 'bear', cutin3: 'cutter', cloud3: 'cloud', game4: 'gphone', clock5: 'clock', photo6: 'photo', glad6: 'gladiator', trophy7: 'trophyb', env8: 'envking', navi11: 'navi11', crate11: 'crate11', haru11: 'haru11', harub11: 'harub11', wind11: 'wind11', tent12: 'tent12', cool12: 'cool12', smoke12: 'smoke12', rust12: 'rust12' };
/** 말하는 일반 몬스터 (1~8장 이야기) */
const MOB_FACE = { balloon1: 'balloon', horse1: 'horse', box11: 'jbox11' };
/** 수첩 · 낚싯대 든 다리 (11장부터) — 직접 그리는 얼굴 [폭·높이 32 칸] */
const DRAW_FACE = {
  note11: r => { r(5, 2, 23, 28, '#2b1b24'); r(6, 3, 21, 26, '#ff9fc4'); r(9, 3, 18, 26, '#fffbe6'); r(9, 3, 18, 2, '#ffffff'); for (let i = 0; i < 6; i++) { r(12, 9 + i * 3, i % 3 === 2 ? 8 : 12, 1, '#c8a8b8'); r(4, 5 + i * 4, 4, 2, '#8a8296'); } r(12, 5, 9, 2, '#d8508a'); r(21, 17, 9, 3, '#2b1b24'); r(22, 18, 8, 1, '#ffd84a'); r(20, 18, 2, 1, '#2b1b24'); },
  leg11: r => { r(0, 0, 32, 32, '#f8e4c0'); r(0, 24, 32, 8, '#c4c890'); for (const x of [6, 17]) { r(x - 1, 0, 11, 25, '#2b1b24'); r(x, 0, 9, 24, '#4a4e5c'); r(x, 0, 3, 24, '#5e6374'); r(x - 2, 23, 14, 7, '#2b1b24'); r(x - 1, 24, 12, 4, '#f4f0e8'); r(x - 1, 28, 12, 1, '#c8b8a8'); r(x + 2, 24, 4, 1, '#e8606e'); } r(28, 0, 3, 30, '#2b1b24'); r(29, 0, 1, 29, '#c98a3a'); }
};
/** 몬스터 그림 전체를 정사각 그림 주소로 (대화 얼굴·카드) */
export function monFaceURL(spr, boss = true) {
  const key = 'mon_' + spr + (boss ? '@' : ''); if (ICONURL[key]) return ICONURL[key];
  const c = (boss ? bossSpr(spr) : monSpr(spr)).n, n = Math.max(c.width, c.height), o = mkCanvas(n, n); o.getContext('2d').drawImage(c, (n - c.width) >> 1, (n - c.height) >> 1); return ICONURL[key] = o.toDataURL();
}
/** 2배 도트 캔버스 일부를 정사각 아이콘(64px)으로 */
/** q = 도트보다 몇 배 잘게 그린 그림인지 (카툰 옷 — 크게·부드럽게) */
function hiURL(key, src, sx, sy, sw, sh, q) {
  if (ICONURL[key]) return ICONURL[key];
  if (q > 1) { const n = Math.max(sw, sh), k = Math.floor(64 / n) * 3, o = mkCanvas(192, 192), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, sx * q, sy * q, sw * q, sh * q, (192 - sw * k) / 2, (192 - sh * k) / 2, sw * k, sh * k); return ICONURL[key] = inkURL(o); }
  const n = Math.max(sw, sh), k = Math.max(1, Math.floor(64 / n)), o = mkCanvas(64, 64), g = o.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(src, sx, sy, sw, sh, Math.round((64 - sw * k) / 2), Math.round((64 - sh * k) / 2), sw * k, sh * k);
  return ICONURL[key] = o.toDataURL();
}
export function faceURL(who) {
  if (who === 'kid' || (who === 'hee' && kidNow())) return hiURL('face2_kid', kidSet().down[0].n, 0, 4, 28, 26); // 5장 어린 희수
  if (who === 'dad') return hiURL('face2_dad', dadSpr().n, 0, 0, 28, 30);
  if (who === 'mom') return hiURL('face2_mom', momSpr().n, 0, 0, 28, 30);
  if (who === 'papa') return hiURL('face2_papa', papaSpr().n, 0, 0, 28, 30);
  if (who === 'bro') return hiURL('face2_bro', broSpr(0).n, 0, 2, 28, 26);
  if (who === 'hee' || who === 'heePh') { const set = heeSet(), s = who === 'hee' ? set.down[0] : set.phone[0]; return hiURL('face2_' + who + JSON.stringify(heeLook(G.pd || (G.state === 'title' ? TITLE_PD : null))), s.n, 0, 0, 28, 32, s.R / 2); }
  if (who === 'fakeh') { const s = heeSet().down[0].n, c = mkCanvas(s.width, s.height), g = c.getContext('2d'), q = s.width / 28; g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,200,228,0.28)'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.scale(q, q); for (const [x, y, k] of /** @type {[number, number, string][]} */ ([[3, 6, '#ff7ab8'], [24, 4, '#ff7ab8'], [25, 22, '#ffd84a'], [2, 24, '#ffd84a']])) { g.fillStyle = k; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } return hiURL('face2_fakeh' + JSON.stringify(heeLook(G.pd)), c, 0, 0, 28, 32, q); } // 10장 보정 희수: 뽀얗고 반짝임
  if (who === 'bori') { const s = boriSpr('sit'); return hiURL('face2_bori' + (cosOn(G.pd || (G.state === 'title' ? TITLE_PD : null), 'b') || (G.pd && G.pd.beq && G.pd.beq.bcloth) || ''), s.n, 0, 0, 24, 24, s.R / 2); }
  if (who === 'hus') return hiURL('face2_hus', husSpr().n, 0, 0, 28, 32);
  if (who === 'vet' || who === 'groom') return hiURL('face2_' + who, folkPaint(who === 'vet' ? 'vet' : 'groomer', 'f', 0), 0, 0, 28, 30);
  if (DRAW_FACE[who]) { const k = 'face2_' + who; if (!ICONURL[k]) { const c = mkCanvas(32, 32), g = c.getContext('2d'); DRAW_FACE[who]((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }); ICONURL[k] = c.toDataURL(); } return ICONURL[k]; }
  if (FOLK_FACE[who]) return hiURL('face2_' + who, folkPaint(FOLK_FACE[who], 'f', 0), 0, 0, 28, 30);
  if (MON_FACE[who]) return monFaceURL(MON_FACE[who]); if (MOB_FACE[who]) return monFaceURL(MOB_FACE[who], false);
  if (who === 'bori2') return iconURL('face_bori2', BORI2.sit, B2PAL);
  if (who === 'somi') return iconURL('face_somi', BORI2.sit, { F: '#ffffff', f: '#d8d8e0', W: '#ffffff', w: '#e8e8f0', Y: '#ffffff', m: '#ffffff' });
  if (who === 'cat') return iconURL('face_cat', SPR2.cat);
  if (who === 'nurse') return iconURL('face_nurse', [...HS.headF, ...HS.bodyF.slice(0, 4)], { C: '#ffffff', c: '#e0e0e8', N: '#ff7ab8', W: '#bfe6ff', w: '#9cc8e8', G: '#bfe6ff', g: '#9cc8e8', H: '#5a3a2a' });
  return '';
}
export const SPEAK = { mgr12: { name: tt('ui/common.53'), face: 'mgr12' }, next12: { name: tt('ui/common.54'), face: 'next12' }, shop12: { name: tt('ui/common.55'), face: 'shop12' }, kid12: { name: tt('ui/common.56'), face: 'kid12' }, tent12: { name: tt('ui/common.57'), face: 'tent12' }, cool12: { name: tt('ui/common.58'), face: 'cool12' }, smoke12: { name: tt('ui/common.59'), face: 'smoke12' }, rust12: { name: tt('ui/common.60'), face: 'rust12' }, air11: { name: tt('ui/common.37'), face: 'air11' }, taxi11: { name: tt('ui/common.38'), face: 'taxi11' }, pair11: { name: tt('ui/common.39'), face: 'pair11' }, juice11: { name: tt('ui/common.40'), face: 'juice11' }, hatm11: { name: tt('ui/common.41'), face: 'hatm11' }, tack11: { name: tt('ui/common.42'), face: 'tack11' }, rent11: { name: tt('ui/common.43'), face: 'rent11' }, gran11: { name: tt('ui/common.44'), face: 'gran11' }, navi11: { name: tt('ui/common.45'), face: 'navi11' }, crate11: { name: tt('ui/common.46'), face: 'crate11' }, haru11: { name: tt('ui/common.47'), face: 'haru11' }, harub11: { name: tt('ui/common.48'), face: 'harub11' }, wind11: { name: tt('ui/common.49'), face: 'wind11' }, box11: { name: tt('ui/common.50'), face: 'box11' }, note11: { name: tt('ui/common.51'), face: 'note11' }, leg11: { name: tt('ui/common.52'), face: 'leg11' }, bori2: { name: tt('ui/common.1'), face: 'bori2' }, cat: { name: tt('ui/common.2'), face: 'cat' }, nurse: { name: tt('ui/common.3'), face: 'nurse' }, somi: { name: tt('ui/common.4'), face: 'somi' }, hee: { name: tt('ui/common.5'), face: 'hee' }, heePh: { name: tt('ui/common.5'), face: 'heePh' }, bori: { name: tt('ui/common.1'), face: 'bori' }, hus: { name: tt('ui/common.6'), face: 'hus' }, kid: { name: tt('ui/common.5'), face: 'kid' }, dad: { name: tt('ui/common.8'), face: 'dad' }, bro: { name: tt('ui/common.9'), face: 'bro' }, mon: { name: tt('ui/common.7'), face: 'mon' }, vet: { name: tt('ui/common.20'), face: 'vet' }, groom: { name: tt('ui/common.21'), face: 'groom' }, bath: { name: tt('ui/common.22'), face: 'bath' }, master: { name: tt('ui/common.10'), face: 'master' }, kingbream: { name: tt('ui/common.11'), face: 'kingbream' }, bullpen: { name: tt('ui/common.12'), face: 'bullpen' }, cake: { name: tt('ui/common.13'), face: 'cake' }, snorer: { name: tt('ui/common.14'), face: 'snorer' }, cardbill: { name: tt('ui/common.15'), face: 'cardbill' }, robo: { name: tt('ui/common.16'), face: 'robo' }, nagk: { name: tt('ui/common.17'), face: 'nagk' }, mom: { name: tt('ui/common.18'), face: 'mom' }, papa: { name: tt('ui/common.19'), face: 'papa' }, stor: { name: tt('ui/common.23'), face: 'stor' }, mirr: { name: tt('ui/common.24'), face: 'mirr' }, phone10: { name: tt('ui/common.25'), face: 'phone10' }, fakeh: { name: tt('chapters/ch10.196'), face: 'fakeh' }, clerk10: { name: tt('ui/common.26'), face: 'clerk10' }, elder10: { name: tt('ui/common.27'), face: 'elder10' }, kind10: { name: tt('ui/common.28'), face: 'kind10' }, balloon1: { name: tt('chapters/ch1.36'), face: 'balloon1' }, horse1: { name: tt('chapters/ch1.37'), face: 'horse1' }, bear1: { name: tt('chapters/ch1.40'), face: 'bear1' }, clown1: { name: tt('chapters/ch1.46'), face: 'clown1' }, cutin3: { name: tt('chapters/ch3.50'), face: 'cutin3' }, cloud3: { name: tt('chapters/ch3.62'), face: 'cloud3' }, plan4: { name: tt('ui/common.29'), face: 'plan4' }, game4: { name: tt('chapters/ch4.91'), face: 'game4' }, clock5: { name: tt('chapters/ch5.92'), face: 'clock5' }, photo6: { name: tt('ui/common.30'), face: 'photo6' }, glad6: { name: tt('chapters/ch6.115'), face: 'glad6' }, friend7: { name: tt('ui/common.31'), face: 'friend7' }, trophy7: { name: tt('ui/common.32'), face: 'trophy7' }, env8: { name: tt('ui/common.33'), face: 'env8' }, mil8: { name: tt('ui/common.34'), face: 'mil8' }, sys: {} };
