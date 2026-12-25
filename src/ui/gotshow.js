// ===================== 좋은 장비가 나온 순간 (12/25 「불멸 떴을 때 연출」) =====================
// immShow(장비, 끝나면): 불멸 — 던전 결과 창이 뜨기 전에 화면 전체. 검은 그림자가 두근두근 → 번쩍 → 장비·이름·세트. 누르면 넘어감.
// skyShow(장비, 알림 글): 초월 — 사냥을 멈추지 않는 작은 띠(2.8초, 안 눌림). 이야기 중이면 예전처럼 알림 한 줄.
import { $ } from '../sys/dom.js';
import { tt } from '../sys/i18n.js';
import { playBgm, sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { EQ_SETS, ITEMS, RARITY, SLOTNAME, defOf } from '../core/data.js';
import { ownsDef } from '../core/items.js';
import { inkURL, mkCanvas, sprBlit } from '../draw/sprite.js';
import { boriSpr, heeSet, itemURL } from '../draw/render.js';
import { mus } from '../sys/music.js';
import { esc } from '../net/pvp.js';
import { toast } from './dialog.js';

const calmUi = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
/** 그 장비의 세트 이름과 모은 수 (「첫 데이트 세트 2/9」) */
const setN = id => { const S = EQ_SETS.find(s => s.ids.includes(defOf(id))); return S ? `${esc(S.name)} ${S.ids.filter(k => ownsDef(G.pd, k)).length}/${S.ids.length}` : ''; };
/** 희수·보리 그림 한 장 (지금 입은 옷 그대로) */
const folkPic = (s, c) => { const q = s.sm ? 8 : 2, v = mkCanvas(s.W * q, s.H * q), g = v.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(q, q); sprBlit(g, s, 0, 0); return `<img class="${c}" src="${s.sm ? inkURL(v) : v.toDataURL()}" alt="" style="width:${s.W * 3.4}px">`; };

export function immShow(id, done) {
  const it = ITEMS[id], el = document.createElement('div'), calm = calmUi(); el.id = 'immshow'; el.className = 's1';
  const folk = IS_V2 ? '' : `<div class="imfolk">${folkPic(heeSet().down[0], 'h')}${G.pd.boriJoined ? folkPic(boriSpr('sitT'), 'b') : ''}</div>`;
  const sp = Array.from({ length: 28 }, (_, i) => `<i class="sp" style="--a:${Math.round(i * 360 / 28 + (i % 3) * 5)}deg;--r:${34 + (i * 37) % 28}vmin;--d:${(0.8 + (i % 4) * 0.18).toFixed(2)}s"></i>`).join('');
  el.innerHTML = tt('ui/gotshow.1', { v1: itemURL(id), sp }) + tt('ui/gotshow.2', { v1: RARITY[it.rar], v2: SLOTNAME[it.slot], v3: esc(it.name), v4: it.desc || '', v5: setN(id), folk }) + '<i class="flash"></i>';
  document.body.appendChild(el); document.body.classList.add('immOn'); document.body.classList.remove('immWait'); if (!IS_V2) playBgm('');
  let st = 1, at = performance.now(), T = /** @type {number[]} */ ([]);
  const open = () => { if (st !== 1) return; st = 2; at = performance.now(); T.forEach(clearTimeout); el.className = 's2'; sfx('slam'); sfx('myth'); setTimeout(() => sfx('lvl'), 520); };
  const end = () => { if (st === 3) return; st = 3; el.className = 's2 bye'; document.body.classList.remove('immOn'); sfx('select'); setTimeout(() => el.remove(), 260); if (!IS_V2) playBgm(mus('dg')); done(); };
  if (calm) open(); else { T = [150, 750, 1250, 1600].map(t => window.setTimeout(() => sfx('beat'), t)).concat(window.setTimeout(() => sfx('drum'), 1450), window.setTimeout(open, 2050)); }
  el.addEventListener('click', e => { e.stopPropagation(); const dt = performance.now() - at; if (st === 1) { if (dt > 300) open(); } else if (st === 2 && dt > 700) end(); }); // 전투 중에 두드리던 손가락이 바로 넘기지 않게
}

const SKY_Q = /** @type {string[]} */ ([]); let SKY_ON = false;
export function skyShow(id, msg) {
  if (G.state === 'cut') { toast(msg, 'item r5'); return; }
  SKY_Q.push(id); if (!SKY_ON) skyNext();
}
function skyNext() {
  const id = SKY_Q.shift(); SKY_ON = !!id; if (!id) return; const it = ITEMS[id];
  let el = $('#skyshow'); if (!el) { el = document.createElement('div'); el.id = 'skyshow'; document.body.appendChild(el); }
  el.innerHTML = tt('ui/gotshow.3', { v1: itemURL(id), v2: esc(it.name), v3: setN(id) });
  el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); sfx('myth');
  setTimeout(() => { el.hidden = true; skyNext(); }, 2800);
}
