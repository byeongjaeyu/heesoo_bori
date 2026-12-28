// ===================== 스테이지 보스가 화남 (12/28, 숫자는 core/diff.js) =====================
// 5장부터 스테이지 보스를 정한 시간 안에 못 잡으면 화가 나서, 버틸 수 없는 기운이 점점 세게 퍼짐(20% → 32% → 44% …).
// 힘이 모자라면 몇 분씩 때리게 두지 않고 「키우고 다시 와」를 분명히. 이걸로 쓰러지면 골드는 안 잃음.
// 자동사냥이 같은 보스에게 두 번 이렇게 지면 저절로 바로 앞 사냥터로 옮겨서 계속 키움(밤새 지기만 하지 않게).
import { G } from '../core/state.js';
import { huntLast, huntOpen } from '../core/hunt.js';
import { saveGame } from '../core/save.js';
import { sfx } from '../sys/audio.js';
import { burst, hurtPlayer } from './player.js';
import { startHunt } from './inf.js';
import { banner, toast } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';

const RAGE = { gap: 2.5, first: 0.2, up: 0.12, spd: 1.3, auto: 2 };
let TOLD = false;
/** 보스가 나올 때 (zone.js spawnBoss) */
export function rageSet(b, sec) { b.rageAt = sec || 0; b.rT = 0; b.rage = 0; if (sec && !TOLD) { TOLD = true; toast(tt('play/rage.1', { m: Math.round(sec / 60) }), 'warn'); } }
/** 화나기까지 남은 초 — 화났으면 0, 이런 보스가 아니면 -1 */
export const rageLeft = b => !b || !b.rageAt ? -1 : b.rage ? 0 : Math.max(0, Math.ceil(b.rageAt - (b.rT || 0)));
export function rageTick(e, dt) {
  if (e.talk10) return; e.rT = (e.rT || 0) + dt; if (e.rT < e.rageAt) return;
  if (!e.rage) { e.rage = 1; e.rP = 1.2; e.spd *= RAGE.spd; banner(e.m.name, tt('play/rage.2'), 'boss'); toast(tt('play/rage.3'), 'warn'); sfx('boss'); G.shake = 8; burst(e.x, e.y - e.h / 2, '#ff4d6d', 26, 150); }
  e.rP -= dt; if (e.rP > 0) return; e.rP = RAGE.gap; const f = RAGE.first + RAGE.up * (e.rage++ - 1);
  for (const r of [90, 200, 320]) G.fx.push({ k: 'ring', x: e.x, y: e.y - 8, r, col: '#ff4d6d', t: 0, dur: 0.55 + r / 900 }); sfx('slam');
  hurtPlayer(1, { hpFrac: Math.min(1, f), force: 1, noKb: 1, x: e.x, y: e.y });
}
/** 다시 일어날 때 보스의 화를 풂. 화난 보스에게 진 거면 true */
export function rageCalm() { const b = G.boss, was = !!(b && b.rage); if (b && b.rageAt) { if (was) b.spd /= RAGE.spd; b.rT = 0; b.rage = 0; } return was; }
/** 화난 보스에게 져서 다시 일어난 뒤: 자동사냥이 같은 자리에서 두 번째면 사냥터로 옮김 */
export function rageLost() {
  const z = G.zone, R = G.rageN = G.rageN && G.rageN.z === z ? G.rageN : { z, n: 0 }; R.n++;
  if (!G.auto || R.n < RAGE.auto) return false;
  const pd = G.pd, h = huntOpen(pd, z - 1) ? z - 1 : huntLast(pd); G.rageN = null; saveGame(); startHunt(h, (pd.hunt || {}).m || 'mid'); G.auto = true;
  toast(tt('play/rage.4', { a: z + 1, b: h + 1 }), 'warn'); return true;
}
