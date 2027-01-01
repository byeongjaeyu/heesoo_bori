// ===================== 12장 이야기 속에서 직접 하는 장면 (1/2) =====================
// 쓰는 법은 playscene.js 와 같음 (컷신 단계 { play: () => bench({...}) }).
//   bench  보리의 기억 2: 의자에 앉은 보리가 되어 자리를 심사. 별로면 「에취!」 → 낚싯대 든 다리가 의자를 들고 옮김. 41번에서만 꼬리가 저절로 흔들림
//   marsh  마시멜로 굽기: 꾹 누르면 익고 떼면 꺼냄. 하나는 희수 것, 하나는 오빠 것 (구운 결과는 pd.ch12.pick.marsh 로 15장까지 감)
import { INP, hideJoy } from '../sys/input.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { DLG, dialog } from '../ui/dialog.js';
import { drawBench12, drawMarsh12 } from '../draw/ch12play.js';
import { CUT } from './story.js';
import { tt } from '../sys/i18n.js';

/** 화면 아래 단추 한두 개 (누르고 있기도 셈) */
function pads(list) {
  const e = document.createElement('div'); e.id = 'scUi'; e.innerHTML = `<div class="scn" hidden></div><div class="scr" hidden>${list.map((_, i) => `<button type="button" class="btn${i ? '' : ' pk'}" data-i="${i}"></button>`).join('')}</div>`; document.body.appendChild(e); G.cutJoy = 1;
  const n = /** @type {HTMLElement} */ (e.querySelector('.scn')), row = /** @type {HTMLElement} */ (e.querySelector('.scr')), B = /** @type {HTMLButtonElement[]} */ ([...e.querySelectorAll('.btn')]), U = { hit: -1, down: false, note(t) { if (n.textContent !== t) n.textContent = t; n.hidden = !t; }, show(on) { row.hidden = !on; if (!on) { U.hit = -1; U.down = false; } }, label(i, t) { if (B[i].textContent !== t) B[i].textContent = t; B[i].hidden = !t; }, take() { const h = U.hit; U.hit = -1; return h; }, end() { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); e.remove(); G.cutJoy = 0; INP.joy.on = false; hideJoy(); } };
  const up = () => { U.down = false; }; B.forEach((b, i) => { b.textContent = list[i]; b.onpointerdown = ev => { ev.stopPropagation(); ev.preventDefault(); U.down = true; }; b.onclick = ev => { ev.stopPropagation(); U.hit = i; }; b.oncontextmenu = ev => ev.preventDefault(); }); addEventListener('pointerup', up); addEventListener('pointercancel', up); return U;
}
const busy12 = () => !!DLG.cur, ok12 = () => { const h = INP.act.has('ok') || INP.act.has('kup'); if (h) INP.act.clear(); return h; };

/** 자리마다 벌어지는 일 (그림) */
const KIND = { 3: 'ants', 4: 'light', 12: 'water', 25: 'smoke', 30: 'smoke', 40: 'smoke', 41: 'good' };
/** o.L = { a, spots: [{n, go, no}], good, wag, hook, rus, run } */
export function bench(o) {
  const L = o.L, U = pads([tt('story/playcamp.1'), tt('story/playcamp.2')]), S = { st: 'intro', i: -1, n: 0, q: 0, t: 0, sx: 0, kind: '', sneeze: 0, sleep: 0, legs: 'stand', lan: /** @type {any} */ (null), run: 0, rus: 0, bori: { x: 0, y: 0, off: 0 }, flash: 0, from: 0, clear: 0, moved: 0 };
  const go = st => { S.st = st; S.q = 0; }, talk = (l, then) => { U.show(false); if (l && l.length) dialog(l, then, CUT.hold); else if (then) then(); };
  const next = () => { S.from = S.n; S.i++; S.kind = ''; go('move'); sfx('swing'); }, sneeze = () => { S.sneeze = 0.5; sfx('bark'); };
  return {
    S,
    tick(dt) {
      S.t += dt; S.q += dt; if (S.sneeze > 0) S.sneeze -= dt; if (S.flash > 0) S.flash -= dt * 2; if (S.run > 0) S.run += dt * 0.95; U.note(S.n && !S.run ? tt('story/playcamp.3', { n: S.n }) : '');
      if (S.st === 'hook') S.sleep = Math.min(1, S.sleep + dt * 0.16); if (busy12()) return false; const P = L.spots[S.i];
      if (S.st === 'intro') { if (S.q > 0.7) { go('w0'); talk(L.a, next); } return false; }
      if (S.st === 'move') { S.sx += 130 * dt; const d = P.n - S.from, p = Math.min(1, S.q / (d > 4 ? 1.5 : 0.9)); S.n = Math.max(1, Math.round(S.from + d * p)); if (Math.floor(S.q * 4.5) !== S.moved) { S.moved = Math.floor(S.q * 4.5); sfx('pop'); } if (p >= 1) { S.n = P.n; S.kind = KIND[P.n]; go('sit'); sfx('slam'); } return false; }
      if (S.st === 'sit') { if (S.q > (S.kind === 'good' ? 0.6 : 0.35)) { go('see'); talk(P.go); } return false; }
      if (S.st === 'see') { if (S.q < (S.kind === 'smoke' ? 1.5 : S.kind === 'good' ? 1.6 : 0.9)) return false; go(S.kind === 'good' ? 'calm' : 'ask'); talk(S.kind === 'good' ? L.good : P.no); return false; }
      if (S.st === 'ask' || S.st === 'calm') {
        U.label(0, S.st === 'ask' ? tt('story/playcamp.1') : tt('story/playcamp.2')); U.label(1, S.st === 'ask' && !S.said ? tt('story/playcamp.2') : ''); U.show(true); let h = U.take(); if (ok12()) h = 0; if (h < 0) return false;
        if (S.st === 'calm') { S.clear = 1; go('wag'); sfx('lvl'); talk(L.wag, () => { S.legs = 'sit'; S.lan = { x: 24, y: -24 }; go('hook'); }); return false; }
        if (h === 1) { S.said = 1; U.show(false); S.fib = 1.1; go('fib'); sfx('ding'); return false; } sneeze(); go('sneeze'); U.show(false); return false;
      }
      if (S.st === 'fib') { if (S.q > 1.1) { sneeze(); go('sneeze'); } return false; } // 꼬리를 흔들려 했는데 재채기가 먼저 나옴
      if (S.st === 'sneeze') { if (S.q > 0.7) next(); return false; }
      if (S.st === 'hook') { S.lan.hook = S.q > 0.5 ? 1 : 0; if (S.q > 0.9) { S.sleep = Math.max(S.sleep, 0.05); go('hook2'); talk(L.hook); } return false; }
      if (S.st === 'hook2') { S.sleep = Math.min(1, S.sleep + dt * 0.5); if (S.q > 2.4) { S.sleep = 0; S.rus = 1; S.legs = 'stand'; sfx('warn'); go('rus'); talk(L.rus, () => { S.flash = 0.5; S.bori.off = 1; S.legs = 'gone'; S.lan = null; S.rus = 0; S.run = 0.01; G.shake = 8; sfx('gohome'); go('run'); }); } return false; }
      if (S.st === 'run') { if (S.q > 1.3) { go('last'); talk(L.run, () => { S.fin = 1; }); } return false; }
      return !!S.fin;
    },
    draw(SW, SH, gy, T, CS) { drawBench12(S, SW, SH, T, CS); },
    end: () => U.end()
  };
}

/** 마시멜로. o: intro · one [노릇, 까맘, 하얌] · talk · two · done(i) 오빠 것 결과 · end */
export function marsh(o) {
  const U = pads([tt('story/playcamp.4')]), S = { st: 'intro', h: 0, round: 0, in: 0, q: 0, t: 0, res: [] };
  const go = st => { S.st = st; S.q = 0; }, talk = (l, then) => { U.show(false); dialog(l, then, CUT.hold); }, grade = h => h < 0.5 ? 2 : h < 0.78 ? 0 : 1;
  const out = () => { const r = grade(S.h); S.res[S.round] = r; S.in = 0; U.show(false); go('look'); sfx(r ? r === 1 ? 'fizz' : 'pop' : 'lvl'); };
  return {
    S,
    tick(dt) {
      S.t += dt; S.q += dt; if (busy12()) return false;
      if (S.st === 'intro') { if (S.q > 0.5) { go('bake'); talk(o.intro); } return false; }
      if (S.st === 'bake') {
        U.show(true); U.note(tt('story/playcamp.5')); const held = U.down || INP.atk; if (held) { S.in = 1; S.h = Math.min(1, S.h + dt * (S.h < 0.5 ? 0.2 : 0.16)); if (Math.floor(S.h * 20) !== S.tk) { S.tk = Math.floor(S.h * 20); sfx('tick'); } if (S.h >= 1) out(); } else if (S.in && S.h > 0.12) out(); else { S.in = 0; if (ok12()) S.h += 0.05; } U.take(); return false;
      }
      if (S.st === 'look') { U.note(''); if (S.q < 0.7) return false; const r = S.res[S.round]; if (!S.round) { go('wait'); talk(o.one[r], () => talk(o.talk, () => { S.round = 1; S.h = 0; go('bake'); })); } else { o.done(r); go('wait'); talk(o.two[r], () => { go('end'); }); } return false; }
      if (S.st === 'end' && S.q > 0.4) { go('wait2'); talk(o.end, () => { S.fin = 1; }); } return !!S.fin;
    },
    draw(SW, SH, gy, T) { drawMarsh12(S, SW, SH, gy, T); },
    end: () => U.end()
  };
}
