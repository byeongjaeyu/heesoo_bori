// ===================== 필드: 직업별 스킬 (12/22 사용자 「직업별로 멘헤라 나눠줘 · 직업별 스킬이 좀 확실했으면」) =====================
// 전직하면 스매싱·잔소리·집에 갈래·멘헤라 버튼이 그 직업 기술로 바뀜. 이름·설명·숫자는 core/job.js JOB_FORM·JF, 그림은 draw/jobfx.js.
// 개발자   키보드 샷건 · 에러 로그(유도) · 블루스크린(긴 기절) · 긴급 배포(맵 전체 코드 폭격)
// 커리어   아메리카노 투척(원거리 + 장판) · 전체 회신(튕기는 메일) · 먼저 퇴근합니다(뒤로 빠짐) · 퇴근길 급행열차(처형 + 쿨타임 초기화) — 도장은 전용 시스템 「결재 도장」에만
// 응원단장 풀스윙(+야구공) · 메가폰 함성(부채꼴) · 파도타기(3연속) · 만루홈런(4연타 + 보리)
// 새신부   반지 펀치(한 마리·회복) · 청첩장 돌리기(둘레 회전) · 웨딩 벨(보호막) · 부케 폭풍(회복 + 꽃잎)
// 낚시왕   참돔 싸대기(왕복) · 밑밥 투척(물고기 떼 장판) · 투망(끌어모으기) · 해일 폭풍(전부 끌어모아 쓸기)
// 멘헤라   심쿵(앞으로 뻗는 심장 박동) · 말없이 쳐다보기(보스부터 콕 집어 멈춤) · 싸늘한 정적(탄이 사라지는 자리) · 멘탈 붕괴(맵 전체 일렁임) — 12/23, 전부 기절
// 스킬 시전(trySkill) 동안 G.st.atk 에 스킬 위력이 곱해져 있음 → 나중에 터지는 피해는 시전 때 값(A)을 들고 있을 것.

import { angDiff, choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { G } from '../core/state.js';
import { healK } from '../core/duel.js';
import { JF, JF_COL, SKP, jobOf } from '../core/job.js';
import { calcStats } from '../core/items.js';
import { addText, burst, collide, dealDamage, nearestEnemy, word } from './player.js';
import { aimNearest } from './skills.js';
import { trCast, trNow, trSet } from './trait.js';
import { tt } from '../sys/i18n.js';

const jfLive = e => !e.dead && e.spawnT <= 0;
const jfFoes = (x, y, r) => G.enemies.filter(e => jfLive(e) && Math.hypot(e.x - x, e.y - y) < r + e.r);
/** 희수 앞 부채꼴 (half = 반쪽 각도, near = 이만큼 붙어 있으면 각도 상관없이 맞음) */
const jfCone = (P, a, r, half) => G.enemies.filter(e => { if (!jfLive(e)) return false; const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy); return d < r + e.r && (d < e.r + 8 || angDiff(Math.atan2(dy, dx), a) < half); });
/** t초 뒤에 fn (스테이지를 옮기면 G.fx 가 비워져서 저절로 취소) */
const jfLater = (t, fn) => G.fx.push({ k: 'jwait', x: 0, y: 0, t: 0, dur: t, onEnd: fn });
const jfRing = (x, y, r, col, dur) => G.fx.push({ k: 'ring', x, y, r, col, t: 0, dur: dur || 0.45 });
function jfStep(P, a, d) { P.x += Math.cos(a) * d; P.y += Math.sin(a) * d; collide(P, 5); }
function jfHeal(v) { const P = G.P, h = Math.max(1, Math.round(v * healK())); if (P.hp <= 0 || P.hp >= G.st.hp) return; P.hp = Math.min(G.st.hp, P.hp + h); addText(P.x, P.y - 30, '+' + h, 'heal'); }
/** 새신부 서약 보호막 바로 채우기 */
function jfVow() { const P = G.P; P.shield = P.shieldMax = Math.round(G.st.hp * 0.15 * healK()); P.vowT = 0; jfRing(P.x, P.y - 8, 24, '#ffd1e6'); }
/** 진화한 「집에 갈래」 자리 장판 (공용 우천취소와 같은 피해: 0.3초마다, 4초) */
function jfZone(skin, x, y, lv, A, o) { G.fx.push(Object.assign({ k: 'jzone', skin, x, y, r: 64, t: 0, dur: 4, tick: 0.2, dmg: A * SKP.zone(lv) * JF[jobOf(G.pd)].zone }, o || {})); }

/** 전체 회신 메일 한 통 (PvP 에선 안 튕김 — 못 피하는 공격이라 한 번만): (x, y) 에서 가까운 적 하나로 날아가 맞히고, left 번 남았으면 다른 적에게 또 (혼자뿐이면 한 바퀴 돌아 같은 적에게) */
function jfMail(x, y, from, left, dmg, ev, i) {
  const near = G.enemies.filter(e => jfLive(e) && Math.hypot(e.x - x, e.y - y) < 150 + e.r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, 5), other = near.filter(e => e !== from), t = other.length ? other[(i + left) % other.length] : from && !from.dead ? from : null;
  if (!t) { if (!from) { const a = Math.atan2(G.P.fy, G.P.fx) + (i - 4) * 0.12; G.fx.push({ k: 'jmail', x, y, tx: x + Math.cos(a) * 110, ty: y + Math.sin(a) * 110, bend: 0, ev, t: 0, dur: 0.4 }); } return; } // 맞힐 적이 없으면 그냥 날아감
  const again = t === from; G.fx.push({ k: 'jmail', x, y, ent: t, tx: t.x, ty: t.y - t.h * 0.45, bend: (i % 2 ? 1 : -1) * (again ? 46 : 16 + (i % 3) * 8), ev, t: 0, dur: again ? 0.34 : 0.16 + Math.hypot(t.x - x, t.y - y) / 700, onEnd() {
    const hx = t.x, hy = t.y - t.h * 0.45; if (!t.dead) { dealDamage(t, dmg * (t.boss || t.duel ? JF.career.mailBoss : JF.career.mail), { kb: 18, ang: Math.atan2(hy - y, hx - x), confuse: ev ? 2.5 : 0 }); burst(hx, hy, '#ffffff', 3, 60); }
    if (left > 1) jfMail(hx, hy, t, left - 1, dmg, ev, i); } });
}

const JFC = {
  // ---------------------------------------------------------------- 개발자
  dev: {
    smash(lv, ev, A, T) {
      const P = G.P, a = aimNearest(50), S = SKP.smash(lv, ev) * A, R = (ev ? 46 : 36) * T.r;
      jfStep(P, a, 7); P.atkAnim = 0.3; P.castT = 0.15;
      const hx = P.x + Math.cos(a) * 16, hy = P.y - 6 + Math.sin(a) * 14;
      G.fx.push({ k: 'jkeyb', x: hx, y: hy, a, z: T.r, t: 0, dur: 0.5 });
      for (const e of jfCone(P, a, R, 1.45)) dealDamage(e, S * JF.dev.kb, { kb: 150, ang: a, stun: ev ? 0.8 : 0.6, critAdd: 0.1 });
      const n = JF.dev.capN[ev ? 1 : 0];
      for (let i = 0; i < n; i++) { const aa = a + rand(-0.9, 0.9), sp = rand(170, 250); G.projs.push({ k: 'keycap', x: hx, y: hy, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, r: 4, dmg: S * JF.dev.cap, life: 0.5 * T.r, pierce: 1, hit: new Set(), mine: true, rot: rand(0, 6), kb: 20, slow: 0.01, col: i % 4 === 0 ? '#e8414f' : '#f4f6fa' }); }
      G.shake = 5; G.hitstop = 0.06; sfx('keys'); sfx('smash'); word(hx, hy - 16, tt('play/jobform.1'), '#36f5a7', 2);
    },
    nag(lv, ev, A, T) {
      const P = G.P, a0 = aimNearest(150), n = Math.round(SKP.nagN(lv) * T.n);
      for (let i = 0; i < n; i++) { const a = a0 - 0.9 + 1.8 * i / (n - 1); G.projs.push({ k: 'errlog', x: P.x, y: P.y - 12, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 6, dmg: A * SKP.nag(lv, ev) * JF.dev.log, life: 1.5, pierce: ev ? 2 : 1, hit: new Set(), mine: true, home: 9, kb: 25, confuse: ev ? 2.5 : 0 }); }
      P.castT = 0.25; P.atkAnim = 0.25; G.shake = Math.max(G.shake || 0, 2); sfx('nag'); sfx('warn'); word(P.x, P.y - 30, tt('play/jobform.2'), '#ff4a5a', 1.7);
    },
    flash(lv, ev, A, T) {
      const P = G.P, r = (56 + 4 * lv) * T.r, st = SKP.stun(lv) * JF.dev.stun; P.castT = 0.4; P.dir = 'down';
      G.shake = 5; G.fx.push({ k: 'jblue', x: P.x, y: P.y, r, t: 0, dur: 0.55 });
      let n = 0; for (const e of jfFoes(P.x, P.y, r)) { dealDamage(e, A * SKP.flash(lv) * JF.dev.blue, { stun: st }); if (!e.dead && n++ < 8) G.fx.push({ k: 'jbsod', ent: e, x: e.x, y: e.y, t: 0, dur: Math.min(2.6, e.boss ? st * 0.35 + 0.4 : st) }); }
      if (ev) jfZone('bsod', P.x, P.y, lv, A, { r: 64 * T.r });
      sfx('thunder'); sfx('gohome'); word(P.x, P.y - 38, tt('play/jobform.3'), '#8ab4ff', 1.7);
    }
  },
  // ---------------------------------------------------------------- 커리어우먼
  career: {
    smash(lv, ev, A, T) { // 아메리카노 투척 (12/23 — 예전 결재 도장: 「도장도 승인 궁극기도 승인, 중복 같고 재미없어」)
      const P = G.P, t = nearestEnemy(P.x, P.y - 6, 130), a = aimNearest(130), S = SKP.smash(lv, ev) * A, r = (ev ? 46 : 37) * T.r;
      const x = t ? t.x : P.x + Math.cos(a) * 60, y = t ? t.y : P.y + Math.sin(a) * 60; P.castT = 0.15; P.atkAnim = 0.3;
      G.fx.push({ k: 'jcup', x: P.x, y: P.y - 14, tx: x, ty: y, ev, dark: T.s >= 2, z: T.r, t: 0, dur: 0.26, onEnd() {
        for (const e of jfFoes(x, y, r)) dealDamage(e, S * JF.career.cup, { kb: 60, ang: Math.atan2(e.y - y, e.x - x), stun: ev ? 0.8 : 0.6, critAdd: 0.1 });
        if (!T.re) G.fx = G.fx.filter(f => f.k !== 'jcoffee'); G.fx.push({ k: 'jcoffee', x, y, r, t: 0, dur: 3, tick: 0.3, dmg: S * JF.career.spill, ev, dark: T.s >= 2, z: T.r });
        burst(x, y - 6, '#8a5230', 14, 110); burst(x, y - 8, '#d8f4ff', 7, 90); G.shake = Math.max(G.shake || 0, 5); G.hitstop = 0.05; sfx('splash'); sfx('smash'); word(x, y - 26, tt('play/jobform.24'), '#ffcf8a', 1.8); } });
      sfx('swing');
    },
    nag(lv, ev, A, T) { // 전체 회신: 맞은 적에게서 옆 적으로 튕기는 메일
      const P = G.P, n = Math.round(SKP.nagN(lv) * T.n), dmg = A * SKP.nag(lv, ev); aimNearest(150); P.castT = 0.25; P.atkAnim = 0.25;
      for (let i = 0; i < n; i++) jfLater(0.01 + i * 0.045, () => { if (G.P === P) { jfMail(P.x, P.y - 14, null, G.pvp ? 1 : JF.career.hops[ev ? 1 : 0], dmg, ev, i); if (i % 3 === 0) sfx('pop'); } });
      sfx('select'); word(P.x, P.y - 32, tt('play/jobform.25'), '#8fd8ff', 1.8);
    },
    flash(lv, ev, A, T) {
      const P = G.P, W = G.world, r = (60 + 4 * lv) * T.r, t = nearestEnemy(P.x, P.y, 150), ox = P.x, oy = P.y;
      for (const e of jfFoes(P.x, P.y, r)) dealDamage(e, A * SKP.flash(lv) * JF.career.out, { stun: SKP.stun(lv), kb: 60, ang: Math.atan2(e.y - P.y, e.x - P.x) });
      jfRing(ox, oy - 8, r, '#7ef0b0', 0.5); G.fx.push({ k: 'jpaper', x: ox, y: oy, r, t: 0, dur: 0.8 });
      // 뒤로 쏙: 적 반대쪽으로, 벽이면 비켜서
      const back = t ? Math.atan2(P.y - t.y, P.x - t.x) : Math.atan2(-P.fy, -P.fx); let ba = back;
      for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) { const x = P.x + Math.cos(back + off) * 62, y = P.y + Math.sin(back + off) * 62; if (x > 36 && x < W.W - 36 && y > (W.top || 34) + 12 && y < W.H - 30) { ba = back + off; break; } }
      P.kbx = Math.cos(ba) * 390; P.kby = Math.sin(ba) * 390; P.inv = Math.max(P.inv, 0.5); P.castT = 0.1;
      P.buffs.clockout = { name: tt('play/jobform.5'), t: 2.5, spd: JF.career.back, quiet: 1 }; calcStats();
      if (ev) jfZone('paper', t ? t.x : ox, t ? t.y : oy, lv, A, { r: 64 * T.r });
      G.shake = 4; sfx('gohome'); word(ox, oy - 36, tt('play/jobform.6'), '#7ef0b0', 1.6);
    }
  },
  // ---------------------------------------------------------------- 응원단장
  cheer: {
    smash(lv, ev, A, T) {
      const P = G.P, a = aimNearest(54), S = SKP.smash(lv, ev) * A, R = (ev ? 52 : 42) * T.r;
      jfStep(P, a, 6); P.atkAnim = 0.35; P.castT = 0.18;
      G.fx.push({ k: 'jbat', x: P.x, y: P.y - 9, a, r: R, t: 0, dur: 0.36 });
      for (const e of jfCone(P, a, R, 1.9)) dealDamage(e, S * JF.cheer.bat, { kb: 330, ang: Math.atan2(e.y - P.y, e.x - P.x), stun: ev ? 0.8 : 0.6, critAdd: 0.12, sk: 1 });
      for (const off of ev ? [-0.24, 0, 0.24] : [0]) G.projs.push({ k: 'baseball', x: P.x + Math.cos(a) * 14, y: P.y - 10 + Math.sin(a) * 10, vx: Math.cos(a + off) * 310, vy: Math.sin(a + off) * 310, r: 8 * T.r, dmg: S * (ev ? JF.cheer.ballEv : JF.cheer.ball), life: 0.62, pierce: 99, hit: new Set(), mine: true, rot: 0, kb: 120, slow: 0.01 });
      G.shake = 6; G.hitstop = 0.07; sfx('bat'); sfx('smash'); word(P.x + Math.cos(a) * 20, P.y - 28, tt('play/jobform.7'), '#ffd84a', 2.2);
    },
    nag(lv, ev, A, T) {
      const P = G.P, a = aimNearest(120), len = 118 * T.r, tot = A * SKP.nag(lv, ev) * SKP.nagN(lv) / 3; P.castT = 0.42; P.atkAnim = 0.42;
      const shout = i => { if (G.P !== P) return; G.fx.push({ k: 'jcone', x: P.x + Math.cos(a) * 8, y: P.y - 12 + Math.sin(a) * 8, a, r: len, half: 0.55, t: 0, dur: 0.38, evo: ev, i });
        for (const e of jfCone(P, a, len, 0.62)) dealDamage(e, tot * (e.boss ? JF.cheer.megaBoss : JF.cheer.mega), { slow: 2, kb: 45, ang: a, confuse: ev ? 2.5 : 0 }); G.shake = Math.max(G.shake || 0, 3); sfx('nag'); };
      shout(0); jfLater(0.17, () => shout(1)); jfLater(0.34, () => shout(2)); word(P.x, P.y - 32, tt('play/jobform.8'), '#ff4e42', 1.9);
    },
    flash(lv, ev, A, T) {
      const P = G.P, R = (62 + 4 * lv) * T.r; P.castT = 0.3; P.dir = 'down';
      const wave = i => { if (G.P !== P) return; const r = R * [0.55, 0.8, 1.05][i]; jfRing(P.x, P.y - 6, r, i % 2 ? '#ffd84a' : '#ff4e42', 0.5); G.fx.push({ k: 'jfans', x: P.x, y: P.y, r, t: 0, dur: 0.55, i });
        for (const e of jfFoes(P.x, P.y, r)) dealDamage(e, A * SKP.flash(lv) * JF.cheer.wave, { stun: SKP.stun(lv), sk: 1 }); G.shake = Math.max(G.shake || 0, 3); sfx('punch'); };
      wave(0); jfLater(0.26, () => wave(1)); jfLater(0.52, () => wave(2)); if (G.bori && !G.bori.hidden) G.bori.jump = 0.5;
      if (ev) jfZone('cheer', P.x, P.y, lv, A, { follow: 1, r: 64 * T.r });
      sfx('gohome'); word(P.x, P.y - 38, tt('play/jobform.9'), '#ffd84a', 1.7);
    }
  },
  // ---------------------------------------------------------------- 새신부
  bride: {
    smash(lv, ev, A, T) {
      const P = G.P, t = nearestEnemy(P.x, P.y - 6, 52), a = aimNearest(52), S = SKP.smash(lv, ev) * A, side = (ev ? 34 : 24) * T.r;
      jfStep(P, a, 10); P.atkAnim = 0.3; P.castT = 0.15;
      const hx = P.x + Math.cos(a) * 16, hy = P.y - 8 + Math.sin(a) * 14; G.fx.push({ k: 'jgem', x: hx, y: hy, a, z: T.r, t: 0, dur: 0.5 });
      let hit = false; if (t && !t.dead && Math.hypot(t.x - P.x, t.y - P.y) < 40 * T.r + t.r) { dealDamage(t, S * JF.bride.ring, { kb: 200, ang: a, stun: ev ? 1 : 0.8, critAdd: 0.25 }); hit = true; }
      for (const e of jfFoes(hx, hy + 6, side)) if (e !== t) { dealDamage(e, S * JF.bride.ringSide, { kb: 120, ang: a, stun: 0.5 }); hit = true; }
      if (hit) jfHeal(G.st.hp * JF.bride.heal);
      G.shake = 5; G.hitstop = 0.07; sfx('smash'); sfx('ding'); word(hx, hy - 16, tt('play/jobform.10'), '#9fe8ff', 2);
    },
    nag(lv, ev, A, T) {
      const P = G.P; G.fx = G.fx.filter(f => f.k !== 'jorbit'); P.castT = 0.15; P.atkAnim = 0.2;
      G.fx.push({ k: 'jorbit', x: P.x, y: P.y, n: Math.round(JF.bride.invN(lv) * T.n), gap: 0.35 / T.n, r: ev ? 42 : 34, t: 0, dur: JF.bride.invT[ev ? 1 : 0] * T.t, dmg: A * SKP.nag(lv, ev) * JF.bride.inv, ev, cd: new Map() });
      sfx('swing'); sfx('ding'); word(P.x, P.y - 32, tt('play/jobform.11'), '#ff9fcf', 1.6);
    },
    flash(lv, ev, A, T) {
      const P = G.P, r = (58 + 4 * lv) * T.r; P.castT = 0.4; P.dir = 'down'; G.shake = 4;
      G.fx.push({ k: 'jbell', x: P.x, y: P.y - 30, t: 0, dur: 1 }); jfRing(P.x, P.y - 8, r, '#ffd966', 0.5); jfLater(0.22, () => jfRing(P.x, P.y - 8, r, '#ffffff', 0.5));
      for (const e of jfFoes(P.x, P.y, r)) dealDamage(e, A * SKP.flash(lv) * JF.bride.bell, { stun: SKP.stun(lv) });
      jfVow(); if (ev) jfZone('petal', P.x, P.y, lv, A, { heal: JF.bride.zoneHeal, r: 64 * T.r });
      sfx('bell'); sfx('ding'); word(P.x, P.y - 58, tt('play/jobform.12'), '#ffd966', 1.7);
    }
  },
  // ---------------------------------------------------------------- 낚시왕
  fish: {
    smash(lv, ev, A, T) {
      const P = G.P, a = aimNearest(52), S = SKP.smash(lv, ev) * A * JF.fish.slap, R = (ev ? 50 : 40) * T.r;
      jfStep(P, a, 7); P.atkAnim = 0.45; P.castT = 0.3;
      const slap = side => { if (G.P !== P) return; G.fx.push({ k: 'jfish', x: P.x, y: P.y - 9, a, r: R, side, t: 0, dur: 0.24 });
        for (const e of jfCone(P, a, R, 1.6)) { dealDamage(e, S, { kb: 90, ang: a + side * 0.9, stun: ev ? 0.8 : 0.6, critAdd: 0.1 }); burst(e.x, e.y - e.h / 2, '#7ec8ff', 4, 70); }
        G.shake = Math.max(G.shake || 0, 4); G.hitstop = 0.05; sfx('smash'); word(P.x + Math.cos(a) * 20, P.y - 24 - (side > 0 ? 8 : 0), side > 0 ? tt('play/jobform.14') : tt('play/jobform.13'), side > 0 ? '#ffe169' : '#7ec8ff', 1.8); };
      slap(-1); jfLater(0.22, () => slap(1));
    },
    nag(lv, ev, A, T) {
      const P = G.P, t = nearestEnemy(P.x, P.y, 130), a = aimNearest(130), x = t ? t.x : P.x + Math.cos(a) * 70, y = t ? t.y : P.y + Math.sin(a) * 70; P.castT = 0.25; P.atkAnim = 0.25;
      G.fx.push({ k: 'jbait', x: P.x, y: P.y - 12, tx: x, ty: y, t: 0, dur: 0.32, onEnd() { sfx('splash'); G.fx.push({ k: 'jschool', x, y, r: (ev ? 50 : 40) * T.r, t: 0, dur: 3.2 * T.t, tick: 0.1, dmg: A * SKP.nag(lv, ev) * SKP.nagN(lv) / 10, ev }); } });
      sfx('swing'); word(P.x, P.y - 30, tt('play/jobform.15'), '#ffe169', 1.5);
    },
    flash(lv, ev, A, T) {
      const P = G.P, r = (72 + 4 * lv) * T.r; P.castT = 0.4; P.dir = 'down'; G.shake = 4; G.fx.push({ k: 'jnet', x: P.x, y: P.y, r, t: 0, dur: 0.75 });
      for (const e of jfFoes(P.x, P.y, r)) { dealDamage(e, A * SKP.flash(lv) * JF.fish.net, { stun: SKP.stun(lv) }); if (!e.dead && !e.boss) { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > 26) { const aa = Math.atan2(P.y - e.y, P.x - e.x), v = (d - 22) * 6.2; e.kbx = Math.cos(aa) * v; e.kby = Math.sin(aa) * v; } } }
      if (ev) jfZone('net', P.x, P.y, lv, A, { pull: 1, r: 64 * T.r });
      sfx('gohome'); sfx('splash'); word(P.x, P.y - 38, tt('play/jobform.16'), '#7ef0ff', 1.7);
    }
  },
  // ---------------------------------------------------------------- 멘헤라 (12/23 「정신공격 느낌 · 파장 · 기절에 최적화 · 컨셉 안 겹치게」)
  mind: {
    smash(lv, ev, A, T) { // 심쿵: 심전도 줄이 앞으로 두 번 (움직임·피해는 아래 jbeat)
      const P = G.P, a = aimNearest(120), S = SKP.smash(lv, ev) * A; P.castT = 0.2; P.atkAnim = 0.3;
      const beat = i => { if (G.P !== P) return; const x = P.x + Math.cos(a) * 8, y = P.y - 9 + Math.sin(a) * 6;
        G.fx.push({ k: 'jbeat', x, y, a, len: (ev ? 142 : 112) * T.r, w: (ev ? 17 : 13) * T.r, i, ev, t: 0, dur: 0.42, hit: new Set(), dmg: S * JF.mind.beat[i], stun: JF.mind.stun[ev ? 1 : 0] });
        sfx('beat'); G.shake = Math.max(G.shake || 0, 3 + i * 2); word(x + Math.cos(a) * 22, y - 20 - i * 9, i ? tt('play/jobform.27') : tt('play/jobform.26'), i ? '#ff6fae' : '#ffffff', 1.9 + i * 0.3); };
      beat(0); jfLater(0.2, () => beat(1));
    },
    nag(lv, ev, A, T) { // 말없이 쳐다보기: 보스·정예부터 콕 집어서
      const P = G.P, n = Math.round(JF.mind.gazeN(lv) * T.n), hold = JF.mind.hold[ev ? 1 : 0] * T.t, tot = A * SKP.nag(lv, ev) * SKP.nagN(lv); aimNearest(150); P.castT = 0.3;
      const L = G.enemies.filter(e => jfLive(e) && Math.hypot(e.x - P.x, e.y - P.y) < 150 + e.r).map(e => ({ e, s: (e.boss ? 0 : e.elite ? 200 : 400) + Math.hypot(e.x - P.x, e.y - P.y) })).sort((p, q) => p.s - q.s).slice(0, n);
      G.fx.push({ k: 'jstare', x: P.x, y: P.y, t: 0, dur: 0.9 });
      for (const { e } of L) { dealDamage(e, tot * (e.boss ? JF.mind.gazeBoss : JF.mind.gaze) / 4, { stun: hold }); if (!e.dead) G.fx.push({ k: 'jgaze', ent: e, x: e.x, y: e.y, t: 0, dur: hold, tick: JF.mind.hold[ev ? 1 : 0] / 4, gap: JF.mind.hold[ev ? 1 : 0] / 4, n: Math.round(4 * T.t) - 1, dmg: tot * (e.boss ? JF.mind.gazeBoss : JF.mind.gaze) / 4, ev }); }
      sfx('stare'); word(P.x, P.y - 48, tt('play/jobform.28'), '#e6d0ff', 1.6);
    },
    flash(lv, ev, A, T) { // 싸늘한 정적: 조용한 자리 → 깨질 때 한꺼번에 멈춤
      const P = G.P, r = (58 + 4 * lv) * T.r, x = P.x, y = P.y, d = A * SKP.flash(lv), st = SKP.stun(lv); P.castT = 0.3; P.dir = 'down';
      for (const e of jfFoes(x, y, r)) dealDamage(e, d * JF.mind.hush, { slow: 2, stun: 0.4 });
      G.fx = G.fx.filter(f => f.k !== 'jhush'); G.fx.push({ k: 'jhush', x, y, r, t: 0, dur: JF.mind.hushT[ev ? 1 : 0] * T.t, onEnd() {
        G.fx.push({ k: 'jcrack', x, y, r, t: 0, dur: 0.55 }); for (const e of jfFoes(x, y, r + 6)) dealDamage(e, d * JF.mind.hushEnd, { stun: st });
        G.shake = Math.max(G.shake || 0, 5); G.hitstop = 0.05; sfx('crack'); } });
      sfx('hush'); word(x, y - 38, tt('play/jobform.29'), '#cfd6ff', 1.7);
    }
  }
};
/** trySkill 이 부름 (멘헤라 제외). ev = 그 스킬 진화가 열렸는지 */
export function jobFormCast(id, lv, ev, T) { JFC[jobOf(G.pd)][id](lv, ev, G.st.atk * T.d, T); } // T = 스킬 강화 (core/trait.js)

// ---------- 직업 필살기 ----------
/** 맵 전체 한 방: mul × 필살기 배수 (방어 무시). 보스에겐 치명타도 터짐 (12/27 — 치명 피해가 커질수록 필살기만 그대로라 보스에게 전체 회신 한 번보다 약했음. 잡몹까지 터지면 사냥이 1.5배 빨라져서 보스만) */
function jfUltHit(U, mul, o) {
  o = o || {}; const base = G.st.atk * (G.st.skillMul || 1) * SKP.ult(U.lv, U.evo) * mul * U.T.d, mt = U.evo ? 6 : 4; U.applied = true;
  for (const e of G.enemies) { if (e.dead) continue; e.spawnT = 0;
    if (o.exec && !e.boss && !e.elite && !e.rival && e.hp < e.maxHp * o.exec) { word(e.x, e.y - e.h - 8, tt('play/jobform.17'), '#ffd45c', 1); dealDamage(e, e.hp * 1.3 + 1, { trueDmg: true, noCrit: true, col: 'mental' }); continue; }
    dealDamage(e, base * (e.boss ? JF[U.job].boss || 1 : 1), { trueDmg: true, confuse: mt, stun: o.stun || 0, col: 'mental', noCrit: !e.boss, jobFx: o.small ? 1 : 0 }); if (!e.dead) e.mental = mt; }
  if (!o.small) { G.shake = 9; G.flash = 0.2; }
  U.blasts.push({ t: U.t, small: !!o.small });
}
const jfParts = (cols, n, heart) => { const P = G.P; for (let i = 0; i < n; i++) { const a = rand(0, 6.28), sp = rand(120, 320); G.parts.push({ x: P.x, y: P.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, life: rand(0.6, 1.1), max: 1.1, col: choice(cols), sz: 3, grav: 0, heart: !!heart && i % 3 === 0 }); } };
/** 직업마다 [언제, 무엇] 차례 (0.95초 = 모으기 끝) */
const JULT = {
  dev(U) { const C = JF.dev, q = [[0.95, () => { jfUltHit(U, C.ult); jfParts(JF_COL.dev, 34); sfx('keys'); sfx('thunder'); }]], n = Math.round(C.tickN[U.evo ? 1 : 0] * U.T.n), gap = (U.evo ? 0.13 : 0.24) / U.T.n;
    for (let i = 0; i < n; i++) q.push([1.2 + i * gap, () => { jfUltHit(U, C.tick, { small: 1 }); let k = 0; for (const e of G.enemies) { if (e.dead || k++ > 7) continue; G.fx.push({ k: 'jcode', x: e.x + rand(-5, 5), y: e.y, t: 0, dur: 0.32 }); } G.shake = Math.max(G.shake || 0, 3); sfx('keys'); }]);
    return q; },
  career(U) { const C = JF.career, run = (m, x) => () => { jfUltHit(U, m, { exec: x }); jfParts(['#ffc23a', '#ffffff', '#a99bff'], 26); sfx('slam'); sfx('train'); };
    return [[0.12, () => sfx('chime')], [0.95, () => { run(C.ult, C.exec)(); const P = G.P; for (const id of ['smash', 'nag', 'flash']) P.cds[id] = 0; word(P.x, P.y - 40, tt('play/jobform.18'), '#ffd45c', 1.5); }], ...(U.evo ? [[1.8, run(C.ult2, C.exec)]] : [])]; },
  cheer(U) { const M = JF.cheer.ult[U.evo ? 1 : 0], W = [tt('play/jobform.19'), tt('play/jobform.20'), tt('play/jobform.21'), tt('play/jobform.22')];
    return [0.95, 1.3, 1.65, 2.05].map((t, i) => [t, () => { jfUltHit(U, M[i]); U.base = { t: U.t, txt: W[i], i }; const P = G.P; jfParts(['#ff4e42', '#ffd84a', '#ffffff', '#5cd6ff'], i === 3 ? 40 : 18); sfx('bat'); if (i === 3) sfx('open');
      let k = 0; for (const e of G.enemies) { if (e.dead || k++ > 5) continue; G.fx.push({ k: 'jboom', x: e.x, y: e.y - e.h / 2, t: 0, dur: 0.7, s: k + i }); }
      if (i === 3) { P.buffs.slam = { name: tt('play/jobform.23'), t: 6, atk: 0.15, quiet: 1 }; calcStats(); const B = G.bori; if (B && !B.hidden) { B.barkCd = 0; B.zoomCd = 0; B.jump = 0.5; } } }]); },
  bride(U) { const C = JF.bride;
    return [[0.95, () => { jfUltHit(U, C.ult); jfParts(['#ff82b8', '#ffd1e6', '#ffd966', '#ffffff'], 40, 1); jfHeal(G.st.hp * C.ultHeal[U.evo ? 1 : 0]); jfVow(); sfx('bell'); const A = G.st.atk * (G.st.skillMul || 1);
      G.fx = G.fx.filter(f => f.k !== 'jpetals'); G.fx.push({ k: 'jpetals', x: G.P.x, y: G.P.y, r: 52, t: 0, dur: 6 * U.T.t, tick: 0.5, dmg: A * SKP.ult(U.lv, U.evo) * C.storm * U.T.d }); }], ...(U.evo ? [[2.45, () => { jfUltHit(U, C.ult2); jfParts(['#ff3a6a', '#7a2fc0', '#ffb3d9'], 30, 1); sfx('ult'); }]] : [])]; },
  fish(U) { const C = JF.fish, wave = m => () => { jfUltHit(U, m); jfParts(['#3dc4ff', '#d6f0ff', '#ffffff'], 34); sfx('splash'); sfx('slam'); };
    return [[0.95, () => { wave(C.ult)(); G.P.taste = 100; }], ...(U.evo ? [[2.45, wave(C.ult2)]] : [])]; },
  mind(U) { const C = JF.mind, fall = (m, s) => () => { jfUltHit(U, m, { stun: s }); jfParts(['#c98bff', '#ff6fae', '#ffffff', '#5a2a8a'], 34, 1); sfx('crack'); sfx('slam'); };
    return [[0.1, () => sfx('beat')], [0.42, () => sfx('beat')], [0.7, () => sfx('beat')], [0.95, fall(C.ult, C.ultStun)], ...(U.evo ? [[2.1, fall(C.ult2, C.ultStun * 0.6)]] : [])]; }
};
/** 멘헤라(공용 CAST.menhera 가 G.ult 를 만든 뒤)를 직업 필살기로 */
export function jobUltStart(ev, T) {
  const U = G.ult, j = jobOf(G.pd); U.T = T; U.job = j; U.evo = ev; U.dur = ev ? 3 : 2.6; U.blasts = []; U.q = JULT[j](U);
}
/** updateUlt 에서 매 프레임: 모으는 동안 할 일(낚시왕 끌어모으기) + 차례가 된 것 실행 */
export function jobUltTick(U, dt) {
  const P = G.P;
  if (U.job === 'fish' && U.t > 0.35 && U.t < 0.95) for (const e of G.enemies) { if (e.dead || e.boss || e.rival) continue; const dx = P.x + P.fx * 26 - e.x, dy = P.y + P.fy * 18 - e.y, d = Math.hypot(dx, dy); if (d > 20) { const k = Math.min(1, dt * 4.5); e.x += dx * k; e.y += dy * k; } }
  while (U.q.length && U.t >= U.q[0][0]) trCast(U.T, U.q.shift()[1]);
}

// ---------- 매 프레임 (fx.js update) ----------
export function jobFormUpdate(dt) {
  const P = G.P; if (!P) return;
  // 유도탄(에러 로그): 안 맞힌 가까운 적 쪽으로 꺾음
  for (const p of G.projs) {
    if (!p.home || !p.mine) continue; let b = null, bd = 170; for (const e of G.enemies) { if (!jfLive(e) || p.hit.has(e.id)) continue; const d = Math.hypot(e.x - p.x, e.y - e.h * 0.4 - p.y); if (d < bd) { bd = d; b = e; } }
    if (!b) continue; const sp = Math.hypot(p.vx, p.vy), a = Math.atan2(p.vy, p.vx), w = Math.atan2(b.y - b.h * 0.4 - p.y, b.x - p.x); let da = w - a; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832;
    const na = a + clamp(da, -p.home * dt, p.home * dt); p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp;
  }
  const kT = trNow();
  for (const f of G.fx) {
    trSet(f.T);
    if (f.k === 'jzone') {
      if (f.follow) { f.x = P.x; f.y = P.y; }
      if (f.pull) for (const e of jfFoes(f.x, f.y, f.r)) if (!e.boss) { e.x += (f.x - e.x) * dt * 0.8; e.y += (f.y - e.y) * dt * 0.8; }
      f.tick -= dt; if (f.tick > 0) continue; f.tick = 0.3;
      if (f.heal && Math.hypot(P.x - f.x, P.y - f.y) < f.r) jfHeal(G.st.hp * f.heal);
      const ns = jfFoes(f.x, f.y, f.r); if (!ns.length) continue; const boss = ns.find(e => e.boss), pick = boss ? [boss] : []; // 보스 먼저, 한 번에 2마리까지
      for (let i = 0; i < 6 && pick.length < Math.min(2, ns.length); i++) { const e = choice(ns); if (!pick.includes(e)) pick.push(e); }
      for (const e of pick) { dealDamage(e, f.dmg, { stun: 0.3 }); burst(e.x, e.y - e.h / 2, JZ_COL[f.skin], 4, 60); }
    } else if (f.k === 'jschool') {
      for (const e of jfFoes(f.x, f.y, f.r)) if (!e.boss) { e.x += (f.x - e.x) * dt * 1.4; e.y += (f.y - e.y) * dt * 1.4; }
      f.tick -= dt; if (f.tick > 0) continue; f.tick = 0.32;
      for (const e of jfFoes(f.x, f.y, f.r)) dealDamage(e, f.dmg * (e.boss ? JF.fish.baitBoss : JF.fish.bait), { slow: 1, confuse: f.ev ? 1 : 0 });
    } else if (f.k === 'jcoffee') {
      f.tick -= dt; if (f.tick > 0) continue; f.tick = 0.4; for (const e of jfFoes(f.x, f.y, f.r)) dealDamage(e, f.dmg, { slow: 1 });
    } else if (f.k === 'jorbit') {
      f.x = P.x; f.y = P.y; for (const e of jfFoes(P.x, P.y, f.r + 8)) { if (f.t < (f.cd.get(e.id) || 0)) continue; f.cd.set(e.id, f.t + (f.gap || 0.35)); dealDamage(e, f.dmg, { kb: 35, ang: Math.atan2(e.y - P.y, e.x - P.x), slow: 1, confuse: f.ev ? 1.5 : 0 }); }
    } else if (f.k === 'jbeat') { // 심쿵: 박동이 지나간 자리의 적
      const L = f.len * Math.min(1, f.t / 0.3), c = Math.cos(f.a), s = Math.sin(f.a);
      for (const e of G.enemies) { if (!jfLive(e) || f.hit.has(e.id)) continue; const dx = e.x - f.x, dy = (e.y - e.h * 0.35) - f.y, al = dx * c + dy * s, off = Math.abs(dy * c - dx * s); if (al < -e.r - 6 || al > L + e.r || off > f.w + e.r) continue; f.hit.add(e.id); dealDamage(e, f.dmg, { stun: f.stun, critAdd: 0.1 }); }
    } else if (f.k === 'jgaze') {
      if (f.ent.dead) { f.t = f.dur; continue; } f.x = f.ent.x; f.y = f.ent.y; f.tick -= dt; if (f.tick > 0 || f.n <= 0) continue; f.tick = f.gap || f.dur / 4; f.n--;
      dealDamage(f.ent, f.dmg, { confuse: f.ev && f.n === 0 ? 2.5 : 0 });
    } else if (f.k === 'jhush') { // 정적: 들어온 적 탄은 사라지고 적은 느려짐
      const shots = G.pvp ? (G.pvp.cur ? G.pvp.cur.op.projs : []) : G.projs;
      for (const p of shots) if ((G.pvp || p.enemy) && p.life > 0 && Math.hypot(p.x - f.x, (p.y - f.y) / 0.72) < f.r + 4) { p.life = 0; G.fx.push({ k: 'jmute', x: p.x, y: p.y, t: 0, dur: 0.35 }); }
      for (const e of jfFoes(f.x, f.y, f.r)) if (!e.duel) e.slow = Math.max(e.slow, 0.25);
    } else if (f.k === 'jpetals') {
      f.x = P.x; f.y = P.y; f.tick -= dt; if (f.tick > 0) continue; f.tick = 0.5; for (const e of jfFoes(P.x, P.y, f.r)) dealDamage(e, f.dmg, { slow: 1 });
    }
  }
  trSet(kT);
}
const JZ_COL = { bsod: '#6fa8ff', paper: '#fff0c8', cheer: '#ffd84a', petal: '#ff9fcf', net: '#7ef0ff' };
