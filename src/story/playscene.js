// ===================== 이야기 속에서 직접 하는 장면 (11장부터, 12/31) =====================
// 컷신 한 단계 { play: () => stroll({...}) } 로 씀 (story.js CUT.play: tick(dt) 가 true 면 다음 단계, draw 가 화면 전체를 그림, end 가 화면 요소를 치움). 다시 보기에서도 그대로 됨.
//   stroll    탐문: 옆으로 걸어 다니며 사람들에게 말 걸기. 보리가 짖으면 처음 보는 사람, 얌전하면 전에 만난 사람
//   memory    보리의 기억: 보리 눈높이(사람은 무릎까지만). 날아가는 모자 쫓기
//   notebook  수첩 정리: 들은 말과 본 것을 두 장씩 잇기
import { $, ctx } from '../sys/dom.js';
import { INP, hideJoy, moveVec } from '../sys/input.js';
import { sfx } from '../sys/audio.js';
import { clamp } from '../core/util.js';
import { G } from '../core/state.js';
import { DLG, dialog } from '../ui/dialog.js';
import { faceURL } from '../ui/common.js';
import { FONT, drawBoriAt, drawHeeAt, drawHusRod, fr, husSpr, shadow, txt } from '../draw/render.js';
import { drawSpr } from '../draw/sprite.js';
import { drawFolk } from '../draw/folk.js';
import { hat11At, mess11, pawAt } from '../draw/ch11fx.js';
import { drawMemory11 } from '../draw/ch11play.js';
import { CUT } from './story.js';
import { tt } from '../sys/i18n.js';

/** 장면 위 단추·글: 가운데 아래 단추 하나 + 왼쪽 위 알림 */
function ui() {
  let e = $('#scUi'); if (!e) { e = document.createElement('div'); e.id = 'scUi'; e.innerHTML = '<div class="scn" hidden></div><button type="button" class="btn pk scb" hidden></button>'; document.body.appendChild(e); }
  const n = /** @type {HTMLElement} */ (e.querySelector('.scn')), b = /** @type {HTMLButtonElement} */ (e.querySelector('.scb')); let act = null; b.onclick = ev => { ev.stopPropagation(); if (act) act(); };
  return { note(t) { if (n.textContent !== t) n.textContent = t; n.hidden = !t; }, btn(t, f) { act = f; if (b.textContent !== t) b.textContent = t || ''; b.hidden = !t; }, end() { e.remove(); G.cutJoy = 0; INP.joy.on = false; hideJoy(); } };
}
const busy = () => !!DLG.cur;
/** 말풍선 (컷신 안) */
function say(x, y, s, col = '#ffffff') { ctx.font = `bold 8px ${FONT}`; const w = Math.min(ctx.measureText(s).width, 150) + 10, X = Math.round(x - w / 2); fr(X - 1, y - 13, w + 2, 15, '#2b1b24'); fr(X, y - 12, w, 13, col); fr(x - 2, y + 1, 5, 3, '#2b1b24'); fr(x - 1, y + 1, 3, 2, col); txt(s, x, y - 2, 8, '#2b1b24', null); }

/** 탐문. o: w 길이 · from 시작 x · npcs [{k 사람 그림, x, bark 짖는 사람, lines() 대사들, again() 두 번째부터, name}] · bg(SW, SH, gy, T, cam, w) · need 꼭 만날 사람 수 · intro·outro 대사 · full 다 만나기 전에 끝으로 갔을 때 할 말 · look() 희수 모습 {hat, mess} · hide {x0, x1, at} 오빠가 숨는 자리 */
export function stroll(o) {
  const U = ui(), S = { x: o.from, dir: 'right', mv: 0, bx: o.from - 20, bf: 1, br: 0, hx: o.from - 40, st: 'intro', t: 0, msg: '', msgT: 0, bark: 0 }; G.cutJoy = 1; for (const n of o.npcs) { n.met = 0; n.heard = 0; } const spots = o.spots || [];
  const got = () => o.npcs.filter(n => !n.bark && n.met).length, near = () => o.npcs.filter(n => Math.abs(n.x - S.x) < 24).sort((a, b) => Math.abs(a.x - S.x) - Math.abs(b.x - S.x))[0];
  const talk = n => { S.dir = n.x < S.x ? 'left' : 'right'; U.btn(null); const L = n.met && n.again ? n.again() : n.lines(); dialog(L, () => { if (!n.met) { n.met = 1; if (!n.bark) sfx('ding'); } }, CUT.hold); };
  return {
    S, npcs: o.npcs, talk,
    tick(dt) {
      S.t += dt; if (S.msgT > 0) S.msgT -= dt; if (S.bark > 0) S.bark -= dt; if (busy()) { U.btn(null); S.mv = 0; return false; }
      if (S.st === 'intro') { if (S.t > 0.5) { S.st = 'walk'; dialog(o.intro, () => { S.hint = 7; }, CUT.hold); } return false; } if (S.st === 'out') return true; if (S.hint > 0) S.hint -= dt;
      const mx = moveVec()[0]; S.mv = Math.abs(mx) > 0.2 ? Math.sign(mx) : 0; if (S.mv) { S.dir = S.mv > 0 ? 'right' : 'left'; S.x = clamp(S.x + mx * 82 * dt, 24, o.w - 18); S.hint = Math.min(S.hint || 0, 2); }
      { const sp = spots.find(q => !q.done && Math.abs(q.x - S.x) < q.r); if (sp) { sp.done = 1; U.btn(null); S.mv = 0; dialog(sp.lines, null, CUT.hold); return false; } } const scare = spots.find(q => q.fear && Math.abs(q.x - S.x) < 62);
      const quiet = !scare && o.npcs.find(n => !n.bark && Math.abs(n.x - S.x) < 46), tb = scare ? S.x + (S.x < scare.x ? -21 : 21) : quiet ? quiet.x + (S.x < quiet.x ? -13 : 13) : S.x - (S.dir === 'left' ? -18 : 18), th = o.hide && S.x > o.hide.x0 && S.x < o.hide.x1 ? o.hide.at : S.x - (S.dir === 'left' ? -36 : 36);
      const d = tb - S.bx; S.br = Math.abs(d) > 3 ? 1 : 0; if (S.br) { S.bf = Math.sign(d); S.bx += Math.sign(d) * Math.min(Math.abs(d), 120 * dt); } else if (quiet) S.bf = quiet.x > S.bx ? 1 : -1; const e = th - S.hx; S.hm = Math.abs(e) > 3 ? 1 : 0; if (S.hm) S.hx += Math.sign(e) * Math.min(Math.abs(e), 92 * dt);
      for (const n of o.npcs) if (n.bark && !n.heard && Math.abs(n.x - S.x) < 58) { n.heard = 1; S.bark = 1.7; sfx('bark'); }
      const n = near(); U.btn(n ? tt('story/playscene.1', { name: n.name }) : null, n ? () => talk(n) : null); if (n && (INP.act.has('ok') || INP.act.has('kup'))) { INP.act.clear(); talk(n); return false; }
      U.note(tt('story/playscene.2', { n: got(), m: o.need }));
      if (S.x > o.w - 30) { if (got() >= o.need) { S.st = 'out'; U.btn(null); dialog(o.outro, null, CUT.hold); } else { S.x = o.w - 44; S.msg = o.full; S.msgT = 2.4; } }
      return false;
    },
    draw(SW, SH, gy, T) {
      const cam = Math.round(clamp(S.x - SW / 2, 0, Math.max(0, o.w - SW))), lk = o.look(); o.bg(SW, SH, gy, T, cam, o.w); const y = gy + 9;
      for (const n of o.npcs) { const x = n.x - cam; if (x < -30 || x > SW + 30) continue; shadow(x, gy + 1, 12); drawFolk(n.k, x, gy, { bob: T + n.x, flip: S.x < n.x }); if (n.met) pawOr(n, x, gy - 34, T); else if (!n.bark || n.heard) say(x, gy - 27, n.bark ? '!' : '…', n.bark ? '#ffe08a' : '#ffffff'); }
      const hx = S.hx - cam; shadow(hx, y - 2, 12); drawHusRod(hx, y - 2 - (S.hm ? Math.abs(Math.sin(T * 9)) : 0), T); drawSpr(husSpr(), hx, y - 2 - (S.hm ? Math.abs(Math.sin(T * 9)) : 0)); if (o.front) o.front(SW, SH, gy, T, cam);
      const bx = S.bx - cam, bk = S.bark > 0; shadow(bx, y + 2, 10); drawBoriAt(bx, y + 2, S.br && !bk ? 'run' : 'sit', S.bf, T, { jump: bk ? Math.round(Math.abs(Math.sin(T * 16)) * 4) : 0 }); if (bk) say(bx, y - 16, tt('story/playscene.3'), '#ffd8d8'); else if (o.npcs.some(n => !n.bark && Math.abs(n.x - S.x) < 46) && !S.br) txt('♪', bx + 9, y - 13 - Math.abs(Math.sin(T * 4)) * 3, 9, '#ff7ab8', '#ffffff');
      const x = S.x - cam; shadow(x, y, 12); drawHeeAt(x, y, S.mv ? 'walk' : 'idle', S.dir, T, {}); if (lk.hat) hat11At(x + (S.dir === 'right' ? 0.5 : -0.5), y); else if (lk.mess) mess11(x, y, T); if (S.msgT > 0) say(clamp(x, 60, SW - 60), y - 28, S.msg);
      if (S.hint > 0) { ctx.globalAlpha = Math.min(1, S.hint); const q = Math.sin(T * 5) * 4; for (const d of [-1, 1]) { const X = SW / 2 + d * (58 + q); for (let i = 0; i < 9; i++) { fr(X + d * -i, SH * 0.72 - i, 2, i * 2 + 1, '#2b1b24'); if (i > 0) fr(X + d * -i, SH * 0.72 - i + 1, 1, i * 2 - 1, '#ffffff'); } } txt(tt('story/playscene.4'), SW / 2, SH * 0.72 + 3, 8, '#ffffff', '#2b1b24'); ctx.globalAlpha = 1; }
    },
    end: () => U.end()
  };
  /** 다 물어본 사람 표시: 발자국은 희수가 까닭을 알아챈 뒤부터(o.paw) */
  function pawOr(n, x, y, T) { if (n.bark) return; if (o.paw) pawAt(x, y, 1); else txt('✓', x, y - Math.abs(Math.sin(T * 3)), 9, '#7cf07c', '#2b1b24'); }
}

/** 보리의 기억. o.L = 대사 묶음 { a 첫머리, h1, h2, h3, tree, small, dog, dog2, none, sew, last, up, take, end } (저마다 [{who, text}]) */
export function memory(o) {
  const U = ui(), S = { x: 78, f: 1, mv: 0, j: 0, hats: 0, st: 'intro', t: 0, q: 0, hat: /** @type {any} */ (null), fear: 0, shut: 0, sew: 0, on: 0, gust: 0, trip: 0, legs: 'stand', wag: 0 }; G.cutJoy = 1;
  const go = st => { S.st = st; S.q = 0; }, talk = (L, then) => { U.btn(null); dialog(L, then, CUT.hold); }, throwHat = (x, o2) => { S.hat = Object.assign({ x: 44, y: 34, x0: 44, x1: x, t: 0, r: 0, land: 0, n: 0 }, o2 || {}); sfx('gohome'); S.gust = 0.8; }, lose = then => { S.hat = Object.assign(S.hat, { away: 0.01 }); S.hats++; S.gust = 1; sfx('gohome'); S.then = then; };
  return {
    S,
    tick(dt) {
      S.t += dt; S.q += dt; if (S.gust > 0) S.gust -= dt; if (S.shut > 0) S.shut -= dt; if (S.j > 0) S.j = Math.max(0, S.j - dt * 2.6); U.note(S.st === 'intro' ? '' : S.on ? tt('story/playscene.6') : tt('story/playscene.5', { n: S.hats }));
      const H = S.hat; if (H) { H.t += dt; if (H.away) { H.away += dt; H.x += (120 + H.away * 260) * dt; H.y += (60 + H.away * 60) * dt; H.r += dt * 9; if (H.away > 0.9) { S.hat = null; const f = S.then; S.then = null; if (f) f(); } } else if (!H.land) { const p = Math.min(1, H.t / H.dur || H.t / 0.9); H.x = H.x0 + (H.x1 - H.x0) * p; H.y = (H.top || 0) * p + 34 * (1 - p) + Math.sin(p * 3.14) * 30; H.r += dt * 8; if (p >= 1) H.land = 1; } else if (H.roll) { H.x = Math.min(H.x1 + 70, H.x + H.roll * dt); H.r += dt * 7; } }
      if (busy()) { S.mv = 0; return false; }
      if (S.st === 'intro') { if (S.q > 0.7) { go('wait'); talk(o.L.a, () => { throwHat(178); go('h1'); S.hint = 4; }); } return false; } if (S.hint > 0) S.hint -= dt;
      let mx = moveVec()[0]; if (S.st === 'fear') { S.fear = clamp(S.fear + (mx > 0.3 ? dt : -dt * 0.6), 0, 1.5); mx = 0; if (S.fear >= 1.5) { S.shut = 0.9; S.x += 74; S.fear = 0; go('past'); sfx('gohome'); } } if (S.st === 'sew' || S.st === 'wear') mx = 0;
      S.mv = Math.abs(mx) > 0.2 ? Math.sign(mx) : 0; if (S.mv) { S.f = S.mv; S.x = clamp(S.x + mx * 104 * dt, 20, 330); }
      const at = H && H.land && !H.away && Math.abs(H.x - S.x) < 13, jump = () => { if (S.j > 0) return; S.j = 1; sfx('swing'); if (S.st === 'tree' && H && !H.away && Math.abs(H.x - S.x) < 20 && ++H.n >= 2) lose(() => talk(o.L.small, () => { S.hats = 5; throwHat(230, { dur: 0.6 }); H2(); })); if (S.st === 'glad' && ++S.trip >= 3) go('take'); };
      const H2 = () => { go('small'); };
      if ((INP.act.has('ok') || INP.act.has('kup')) && (S.st === 'tree' || S.st === 'glad')) { INP.act.clear(); jump(); }
      if (S.st === 'h1' && at) lose(() => talk(o.L.h1, () => { throwHat(150, { roll: 46 }); go('h2'); }));
      if (S.st === 'h2' && at) lose(() => { throwHat(200, { roll: 30 }); go('h3'); });
      if (S.st === 'h3' && at) lose(() => talk(o.L.h3, () => { throwHat(214, { top: 44, tree: 1 }); go('tree'); }));
      if (S.st === 'tree') U.btn(H && H.land && Math.abs(H.x - S.x) < 34 ? tt('story/playscene.7') : null, jump); else if (S.st === 'glad') U.btn(tt('story/playscene.7'), jump); else U.btn(null);
      if (S.st === 'small' && H && H.land && !H.away && S.q > 0.6) lose(() => { S.dog = 1; throwHat(276, { dur: 1.2 }); go('dog'); });
      if (S.st === 'dog' && H && H.land && !H.away && S.x > 214) { go('fear'); S.fear = 0; talk(o.L.dog); }
      if (S.st === 'past' && S.shut <= 0 && H && !H.away) lose(() => talk(o.L.dog2, () => { S.dog = 0; S.x = 120; throwHat(300, { dur: 0.4 }); S.hats = 8; go('two'); }));
      if (S.st === 'two' && H && H.land && !H.away && S.q > 0.45) lose(() => { S.hats = 9; talk(o.L.none, () => { S.legs = 'sit'; S.x = 74; S.f = -1; go('sew'); }); });
      if (S.st === 'sew' && S.q > 1.4) talk(o.L.sew, () => { S.on = 1; S.legs = 'stand'; S.f = 1; go('wear'); talk(o.L.last, () => { S.gust = 2.6; sfx('gohome'); go('blow'); }); });
      if (S.st === 'blow') { S.mv = 0; if (S.q > 2.7) { go('glad'); talk(o.L.up); } }
      if (S.st === 'take') { S.f = 1; S.mv = 1; S.x += 96 * dt; if (S.q > 1.1) { S.mv = 0; go('last'); talk(o.L.take, () => { S.fin = 1; }); } }
      return !!S.fin;
    },
    draw(SW, SH, gy, T, CS) { drawMemory11(S, SW, SH, T, CS); if (S.hint > 0) { ctx.setTransform(CS, 0, 0, CS, 0, 0); ctx.globalAlpha = Math.min(1, S.hint); txt(tt('story/playscene.8'), SW / 2, SH * 0.76, 8, '#ffffff', '#2b1b24'); ctx.globalAlpha = 1; } if (S.st === 'fear') { ctx.setTransform(CS, 0, 0, CS, 0, 0); txt(tt('story/playscene.9'), SW / 2, SH * 0.76, 8, '#ffffff', '#2b1b24'); fr(SW / 2 - 30, SH * 0.76 + 6, 60, 5, '#2b1b24'); fr(SW / 2 - 29, SH * 0.76 + 7, 58 * S.fear / 1.5, 3, '#ff7ab8'); } },
    end: () => U.end()
  };
}

/** 수첩 정리. o: pairs [{a 들은 말, b 본 것, c 희수의 결론}] · wrong(i, j) → 희수 말 · intro · done 글 */
export function notebook(o) {
  const n = o.pairs.length, X = o.extra, mix = [2, 0, 3, 1].slice(0, n).concat(X ? [9] : []), S = { a: -1, b: -1, ok: [], fin: false }; let w = document.createElement('div'); w.id = 'nb11';
  const card = (side, i) => `<button type="button" class="nbc" data-s="${side}" data-i="${i}">${i === 9 ? X.b : side === 'a' ? o.pairs[i].a : o.pairs[i].b}</button>`;
  w.innerHTML = `<div class="nbp"><div class="nbh"><b>${tt('story/playscene.10')}</b><button class="xbtn" type="button" aria-label="${tt('html.87')}">✕</button></div><div class="nbt"><b>${tt('story/playscene.11')}</b><b>${tt('story/playscene.12')}</b></div><div class="nbg"><div>${o.pairs.map((_, i) => card('a', i)).join('')}</div><div>${mix.map(i => card('b', i)).join('')}</div></div><div class="nbs"><img alt=""><p></p></div><button type="button" class="btn pk nbe" hidden>${tt('story/playscene.13')}</button></div>`;
  document.body.appendChild(w); const P = /** @type {HTMLElement} */ (w.querySelector('.nbs p')), I = /** @type {HTMLImageElement} */ (w.querySelector('.nbs img')), tell = (who, t) => { I.src = faceURL(who); P.textContent = t; }; tell('hee', o.intro);
  const paint = () => { for (const b of /** @type {any} */ (w.querySelectorAll('.nbc'))) { const i = +b.dataset.i, s = b.dataset.s; b.classList.toggle('on', S[s] === i); b.classList.toggle('ok', S.ok.includes(i)); } };
  w.onclick = e => {
    const t = /** @type {HTMLElement} */ (e.target); if (t.closest('.xbtn') || t.closest('.nbe')) { S.fin = true; sfx('select'); return; } const c = /** @type {HTMLElement|null} */ (t.closest('.nbc')); if (!c || c.classList.contains('ok')) return;
    const s = c.dataset.s, i = +c.dataset.i; if (i === 9) { S.b = -1; tell('hee', X.c); sfx('warn'); paint(); return; } S[s] = S[s] === i ? -1 : i; sfx('select');
    if (S.a >= 0 && S.b >= 0) { if (S.a === S.b) { S.ok.push(S.a); tell('hee', o.pairs[S.a].c); sfx('ding'); } else { const r = o.wrong(S.a, S.b); tell(r[0], r[1]); sfx('warn'); } S.a = S.b = -1; if (S.ok.length === n) { if (X) { const h = w.querySelector('[data-i="9"]'); if (h) h.classList.add('hold'); tell('hee', X.left); } /** @type {HTMLElement} */ (w.querySelector('.nbe')).hidden = false; sfx('lvl'); } }
    paint();
  };
  return { S, tick: () => S.fin, end() { if (w) { w.remove(); w = null; } } };
}
