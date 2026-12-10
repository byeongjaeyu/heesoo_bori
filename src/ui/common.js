// ===================== 화면 공용 (얼굴·아이콘 그림 URL · 말하는 사람 표) =====================
// ===================== UI =====================



import { MONSPR } from '../draw/sprites.js';
import { ICONURL, iconURL, mkCanvas } from '../draw/sprite.js';
import { ART_BOSS, ART_PORTRAIT, artURL } from '../draw/assets.js';
import { G } from '../core/state.js';
import { broSpr } from '../draw/render.js';
import { kidNow } from '../core/chapter.js';
import { tt } from '../sys/i18n.js';

export const FINE = window.matchMedia && matchMedia('(pointer: fine)').matches;
/** 2배 도트 캔버스 일부를 정사각 아이콘(64px)으로 */
function hiURL(key, src, sx, sy, sw, sh) {
  if (ICONURL[key]) return ICONURL[key];
  const n = Math.max(sw, sh), k = Math.max(1, Math.floor(64 / n)), o = mkCanvas(64, 64), g = o.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(src, sx, sy, sw, sh, Math.round((64 - sw * k) / 2), Math.round((64 - sh * k) / 2), sw * k, sh * k);
  return ICONURL[key] = o.toDataURL();
}
export function faceURL(who) {
  if (who === 'kid' || ((who === 'hee' || who === 'heeMad') && kidNow())) return artURL('portraits/kid.png');
  if (ART_PORTRAIT[who]) return artURL('portraits/' + ART_PORTRAIT[who] + '.png');
  if (who === 'bro') return hiURL('face2_bro', broSpr(0).n, 0, 2, 28, 26);
  if (who === 'master') return artURL('bosses/' + ART_BOSS.mascot + '.png');
  if (who === 'kingbream') return artURL('bosses/' + ART_BOSS.kingbream + '.png');
  if (who === 'mon') return iconURL('face_mon', MONSPR.slime);
  return '';
}
export const SPEAK = { hee: { name: tt('ui/common.5'), face: 'hee' }, heePh: { name: tt('ui/common.5'), face: 'heePh' }, heeMad: { name: tt('ui/common.5'), face: 'heeMad' }, bori: { name: tt('ui/common.1'), face: 'bori' }, hus: { name: tt('ui/common.6'), face: 'hus' }, kid: { name: tt('ui/common.5'), face: 'kid' }, dad: { name: tt('ui/common.8'), face: 'dad' }, bro: { name: tt('ui/common.9'), face: 'bro' }, mon: { name: tt('ui/common.7'), face: 'mon' }, master: { name: tt('ui/common.10'), face: 'master' }, kingbream: { name: tt('ui/common.11'), face: 'kingbream' }, sys: {} };
