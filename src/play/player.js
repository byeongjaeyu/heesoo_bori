// ===================== 필드: 엔티티·글자 효과·희수 이동/공격 =====================
// ---------- entities ----------


import { partyHit } from '../net/party.js';
import { fmtNumText } from '../sys/dom.js';
import { angDiff, choice, clamp, rand } from '../core/util.js';
import { on } from '../core/events.js';
import { sfx } from '../sys/audio.js';
import { INP, moveVec } from '../sys/input.js';
import { PHONE_WORDS } from '../core/data.js';
import { G } from '../core/state.js';
import { sk } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { killEnemy } from './enemies.js';
import { playerDie } from './zone.js';
import { JOB_BAL, jobTick } from '../core/job.js';
import { toast } from '../ui/dialog.js';
import { raidHit } from '../net/raid.js';
import { sandMul } from '../net/sand.js';
import { TR_SP } from '../core/trait.js';
import { trCut, trHit, trMul, trNow, trSet } from './trait.js';
import { tt } from '../sys/i18n.js';
import { jobAbsorb, jobCdRate, jobOnHit, jobRate, jobSpd, mindMul } from './jobskill.js';
import { boriNow, skEvo, skEvo2 } from '../core/chapter.js';
import { duelHit } from './duel.js';
import { solidPush } from '../draw/world.js';
import { barkTxt, boriAbsorb, boriBite, boriSpd } from './borimode.js';

export function newPlayer(x, y) { return { x, y, hp: G.st.hp, mp: G.st.mp, fx: 0, fy: 1, dir: 'down', walkT: 0, moving: false, idleT: 1, atkCd: 0, atkAnim: 0, punch: 0, inv: 0, flash: 0, cds: {}, buffs: {}, eatCd: 0, castT: 0, kbx: 0, kby: 0, phoneT: 0.5, wasPhone: false }; }
export function newBori(x, y) { return { x, y, t: 0, face: 1, biteCd: 0, barkCd: 3, zoomCd: 6, target: null, run: false, zoom: null, jump: 0 }; }
export const dirOf = (fx, fy) => Math.abs(fx) > Math.abs(fy) * 1.05 ? (fx > 0 ? 'right' : 'left') : (fy > 0 ? 'down' : 'up');
export function isOnPhone() { const P = G.P; return !!P && G.state === 'play' && !G.pvp && P.idleT > 0.3 && P.atkAnim <= 0 && P.castT <= 0 && !G.ult; }

export function collide(o, r) {
  const W = G.world;
  for (const s of W.solids) solidPush(o, s, r);
  if (W.box) { o.x = clamp(o.x, W.box.x0, W.box.x1); o.y = clamp(o.y, W.box.y0, W.box.y1); return; } // PvP 링 안
  o.x = clamp(o.x, 20, W.W - 20); o.y = clamp(o.y, W.top || 34, W.H - 14);
}
export function moveToward(e, tx, ty, sp, dt) { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 0.5) return; const s = Math.min(d, sp * dt); e.x += dx / d * s; e.y += dy / d * s; if (Math.abs(dx) > 1) e.face = dx > 0 ? 1 : -1; }
export function wander(e, sp, dt, ch) { e.wT -= dt; if (e.wT <= 0) { e.wT = rand(ch * 0.6, ch * 1.4); const a = rand(0, Math.PI * 2), go = Math.random() < 0.7; e.wx = go ? Math.cos(a) : 0; e.wy = go ? Math.sin(a) : 0; } e.x += e.wx * sp * dt; e.y += e.wy * sp * dt; if (e.wx) e.face = e.wx > 0 ? 1 : -1; }
export function moveAway(e, sp, dt) { const a = Math.atan2(e.y - G.P.y, e.x - G.P.x); e.x += Math.cos(a) * sp * dt; e.y += Math.sin(a) * sp * dt; e.face = Math.cos(a) > 0 ? 1 : -1; }
export function nearestEnemy(x, y, maxD) { let best = null, bd = maxD; for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < bd) { bd = d; best = e; } } return best; }

// ---------- text / fx helpers ----------
export function addText(x, y, txt, kind, z) { G.texts.push({ x: x + rand(-3, 3), y, txt: fmtNumText(txt), kind: kind || 'dmg', z: z || 0, t: 0, dur: kind === 'crit' ? 0.9 : 0.75 }); if (G.texts.length > 60) G.texts.shift(); }
export function bubble(ent, txt, dur) { if (ent && ent === G.P && boriNow()) txt = barkTxt(); G.bubbles = G.bubbles.filter(b => b.ent !== ent); G.bubbles.push({ ent, txt, t: 0, dur: dur || 1.6 }); }
export function burst(x, y, col, n, spd) { for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), s = rand(20, spd || 70); G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: rand(0.3, 0.6), max: 0.6, col, sz: Math.random() < 0.3 ? 2 : 1, grav: 120 }); } }
export function word(x, y, txt, col, size) { G.fx.push({ k: 'word', x, y, txt, col: col || '#fff', size: size || 1.6, t: 0, dur: 0.7 }); }

// ---------- player ----------
/** 11장 바람(G.world.wind {a 방향, k 세기 0~1}): 등 뒤에서 불면 빨라지고 맞바람이면 느려짐, 돌담 뒤(world.lee)는 안 붊 */
export function windSpd(P, x, y) { const w = G.world.wind; if (!w || w.k < 0.05 || (G.world.lee && G.world.lee(P.x, P.y))) return 1; return 1 + (x * Math.cos(w.a) + y * Math.sin(w.a)) * w.k * 0.5; }
export function updatePlayer(dt) {
  jobTick(dt);
  const P = G.P, st = G.st;
  const [mx, my] = moveVec(); const mag = Math.hypot(mx, my);
  P.moving = mag > 0.18 && P.castT <= 0;
  if (P.moving) {
    const sp = st.moveSpd * jobSpd() * (boriNow() ? boriSpd() : 1) * (P.atkAnim > 0 ? 0.62 : 1) * clamp(mag, 0.55, 1) * windSpd(P, mx / mag, my / mag);
    P.x += mx / mag * sp * dt; P.y += my / mag * sp * dt;
    if (P.atkAnim <= 0) { P.fx = mx / mag; P.fy = my / mag; P.dir = dirOf(P.fx, P.fy); }
    P.walkT += dt; P.idleT = 0;
  } else P.idleT += dt;
  { const w = G.world.wind; if (w && w.k > 0.05 && !(G.world.lee && G.world.lee(P.x, P.y))) { P.x += Math.cos(w.a) * w.k * 16 * dt; P.y += Math.sin(w.a) * w.k * 16 * dt; } } // 11장 바람에 조금씩 밀림
  if (P.kbx || P.kby) { P.x += P.kbx * dt; P.y += P.kby * dt; const k = Math.pow(0.002, dt); P.kbx *= k; P.kby *= k; if (Math.abs(P.kbx) + Math.abs(P.kby) < 2) P.kbx = P.kby = 0; }
  if (!P.zoomB) collide(P, 5); // 보리 우다다 중엔 소품에 안 걸림
  P.atkCd -= dt; P.atkAnim -= dt; P.inv -= dt; P.flash -= dt; P.castT -= dt; P.eatCd -= dt; if (P.cone9 > 0) P.cone9 -= dt;
  { const cr = jobCdRate(); for (const k in P.cds) if (P.cds[k] > 0) P.cds[k] -= k === 'job' ? dt : dt * cr; } // 야근 모드: 스킬 쿨타임 2배 빨리
  for (const k in P.buffs) { const b = P.buffs[k]; b.t -= dt; if (Math.random() < dt * 6) G.parts.push({ x: P.x + rand(-6, 6), y: P.y - rand(2, 18), vx: 0, vy: -20, life: 0.5, max: 0.5, col: b.crit ? '#ffd84a' : '#ff6b5a', sz: 1, grav: 0 }); if (b.t <= 0) { delete P.buffs[k]; if (b.after) P.buffs[b.after.id] = Object.assign({}, b.after); calcStats(); if (!b.quiet) toast(tt('play/player.1', { name: b.name }), 'sub'); } }
  if ((INP.atk || (G.auto && G.autoAtk)) && P.atkCd <= 0 && P.castT <= 0) doAttack();
  const onPhone = isOnPhone();
  const asB = boriNow(); if (onPhone && !P.wasPhone && !asB) { G.fx.push({ k: 'icon', x: P.x + 6, y: P.y - 14, icon: 'phonePop', t: 0, dur: 0.35 }); }
  P.wasPhone = onPhone;
  const wag = G.bori && Math.hypot(G.bori.x - P.x, G.bori.y - P.y) < 42 ? sk('wag') : 0;
  P.hp = Math.min(st.hp, P.hp + st.hp * (G.pvp ? 0 : 0.004 + (onPhone ? 0.012 : 0) + wag * 0.006) * dt);
  P.mp = Math.min(st.mp, P.mp + st.mp * (0.012 + (onPhone ? 0.03 : 0) + wag * 0.006) * dt);
  if (onPhone && !asB) { P.phoneT -= dt; if (P.phoneT <= 0) { P.phoneT = rand(1.1, 1.8); G.fx.push({ k: 'phone', x: P.x + rand(-4, 6), y: P.y - 25, txt: choice(PHONE_WORDS), t: 0, dur: 1.2 }); } }
}

function doAttack() {
  if (boriNow()) { boriBite(); return; } // 9장 마지막: 보리가 뭄
  const P = G.P, w = G.st.weapon, fl = sk('fist'), evo = fl > 0 && skEvo(G.pd, 'fist'); // 1장 진화 「등짝 강타」
  const evo2 = evo && skEvo2(G.pd, 'fist'); // 6장 2단 진화 「신혼 등짝 스매싱」
  const fm = 1 + (evo2 ? 0.16 : evo ? 0.14 : 0.1) * fl, slap = evo && (P.fistN = (P.fistN || 0) + 1) % 4 === 0, sm = slap ? 1.5 : 1;
  const t = nearestEnemy(P.x, P.y - 6, w.reach + 28);
  if (t) { const a = Math.atan2((t.y - t.h * 0.35) - (P.y - 8), t.x - P.x); P.fx = Math.cos(a); P.fy = Math.sin(a); P.dir = dirOf(P.fx, P.fy); }
  P.atkCd = 1 / (w.rate * (1 + 0.03 * fl) * (G.st.rateMul || 1) * (1 + (G.st.aspd || 0)) * jobRate()); // 장갑 공격 속도
  P.atkAnim = 0.2; P.punch ^= 1; P.idleT = 0; // 12/21: 이 줄이 위 주석에 먹혀 있었음 — 공격 자세가 안 나오고, 제자리 공격 중에 「폰 보는 중」(빠른 회복)으로 쳐졌음
  const ang = Math.atan2(P.fy, P.fx);
  if (slap && evo2) husSmack(ang, G.st.atk * w.mul * fm * 2.2);
  if (w.style === 'throw') { const sp = 230; G.projs.push({ k: 'card', x: P.x, y: P.y - 10, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: 5, dmg: G.st.atk * w.mul * fm * sm, critAdd: slap ? 1 : 0, life: w.reach / sp + 0.08, pierce: G.st.pierce || 1, hit: new Set(), mine: true, rot: 0, slow: 0.01, hee: 1 }); sfx('swing'); return; }
  G.fx.push({ k: 'swing', x: P.x, y: P.y - 8, a: ang, reach: w.reach, arc: w.arc * Math.PI / 180, t: 0, dur: 0.18, style: w.style, wpn: G.pd.eq.weapon, side: P.punch });
  let hit = false;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const dx = e.x - P.x, dy = (e.y - e.h * 0.35) - (P.y - 8), d = Math.hypot(dx, dy);
    if (d < w.reach + e.r && (d < e.r + 5 || angDiff(Math.atan2(dy, dx), ang) < w.arc * Math.PI / 360 + 0.25)) {
      dealDamage(e, G.st.atk * w.mul * fm * sm, { kb: slap ? w.kb * 2.2 : w.kb, ang, hee: 1, critAdd: slap ? 1 : 0 }); hit = true;
      if (slap) G.fx.push({ k: 'slap', x: e.x, y: e.y - e.h / 2, a: ang, t: 0, dur: 0.4 });
    }
  }
  sfx(hit ? 'punch' : 'swing');
  if (hit) { G.hitstop = slap ? 0.07 : 0.03; G.shake = Math.max(G.shake, slap ? 4 : 1.2); }
  if (slap) { if (!G.pvp) word(P.x + Math.cos(ang) * 18, P.y - 26, tt('play/player.7'), '#ffd84a', 1.6); if (hit) sfx('smash'); } // PvP 는 둘이 같이 외쳐서 글자가 겹침 → 스킬 이름만
}

/** 신혼 등짝 스매싱: 희수가 오빠 등짝을 「짝!」 → 오빠가 앞으로 날아가며 일직선 적을 전부 꿰뚫음 */
function husSmack(ang, dmg) {
  const P = G.P, sp = 280, bag = G.raid && G.raid.sand && G.raid.sand.e;
  if (bag) { if (Math.hypot(bag.x - P.x, bag.y - P.y) > 130) return; G.fx.push({ k: 'slap', x: bag.x, y: bag.y - bag.h * 0.35, a: ang, t: 0, dur: 0.45 }); word(bag.x, bag.y - bag.h - 4, tt('play/player.8'), '#ff4d6d', 2); dealDamage(bag, dmg, { hee: 1, critAdd: 1 }); sfx('smash'); return; } // 기강잡기: 오빠가 둘이 되지 않게, 날리지 않고 샌드백을 바로 때림
  G.fx.push({ k: 'slap', x: P.x + Math.cos(ang) * 10, y: P.y - 12, a: ang, t: 0, dur: 0.45 });
  G.projs.push({ k: 'hus', x: P.x + Math.cos(ang) * 12, y: P.y - 10, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: 11, dmg, critAdd: 1, kb: 110, life: 0.62, pierce: 99, hit: new Set(), mine: true, rot: 0, slow: 0.01, hee: 1 });
  if (!G.pvp) word(P.x - Math.cos(ang) * 6, P.y - 34, tt('play/player.8'), '#ff4d6d', 1.8); if (!G.pvp) word(P.x + Math.cos(ang) * 34, P.y - 30, tt('play/player.9'), '#ffffff', 1.2);
  G.shake = Math.max(G.shake, 5); sfx('smash');
}

/** 기절 시간: 보스는 35%만 — 멘헤라는 st.stunBoss(75%), 대신 걸 때마다 내성이 쌓여서 짧아지고 시간이 지나면 풀림 */
function stunFor(e, s) {
  s *= G.st.stunMul || 1; if (!e.boss) return s; if (!G.st.stunBoss) return s * 0.35;
  const r = Math.max(0, (e.stunRes || 0) - (G.time - (e.stunAt || 0)) * JOB_BAL.mindResDown), v = s * G.st.stunBoss * (1 - r); if (v > (e.stun || 0) + 0.15) { e.stunRes = Math.min(0.75, r + JOB_BAL.mindRes); e.stunAt = G.time; } return v;
}
export function dealDamage(e, raw, o) {
  o = o || {}; if (e.dead) return 0; if (e.under || e.talk10) raw *= 0.3; if (e.duel) return duelHit(e, raw, o); // PvP: 양쪽 같은 식 (play/duel.js)
  const crit = !o.noCrit && Math.random() < G.st.crit + (o.critAdd || 0);
  let dmg = o.trueDmg ? raw : Math.max(raw * 0.2, raw - e.def * 0.5);
  if (e.boss || (G.walk && e.elite)) dmg *= G.st.bossMul || 1;
  const T = o.trn ? null : trNow(); dmg *= trMul(e, T); // 스킬 강화 (12/26, play/trait.js)
  if (e.ra != null) { const k = sandMul(e, o); if (!k) return 0; dmg *= k; } // 오빠 기강잡기: 말대꾸 두 배·콤보·보리가 막으면 0 (net/sand.js)
  if (G.world && G.world.lit && !G.world.lit(e.x, e.y)) dmg *= 0.5; // 12장 밤 숲: 불빛 밖에 있는 적은 절반만 맞음
  if (G.st.stunDmg && !o.link) dmg *= mindMul(e); // 멘헤라: 기절한 적·전염이 걸린 외톨이 보스에게 더 아프게
  dmg *= rand(0.9, 1.1); if (crit) dmg *= G.st.critMul * (T && T.sp.critd ? 1 + TR_SP.critd : 1); dmg = Math.max(1, Math.round(dmg));
  e.hp -= dmg; if (e.hpMin && e.hp < e.hpMin) e.hp = e.hpMin; e.flash = 0.12; if (e.raid) raidHit(e, dmg); partyHit(e, dmg);
  if (o.kb && !e.boss) { e.kbx += Math.cos(o.ang) * o.kb; e.kby += Math.sin(o.ang) * o.kb; }
  if (o.stun) e.stun = Math.max(e.stun, stunFor(e, o.stun));
  if (o.slow) e.slow = Math.max(e.slow, o.slow);
  if (o.fear) e.fear = Math.max(e.fear, e.boss ? 0 : o.fear);
  if (o.confuse) e.confuse = Math.max(e.confuse, e.boss ? o.confuse * 0.4 : o.confuse);
  addText(e.x, e.y - e.h - 2, dmg, o.col || (crit ? 'crit' : 'dmg'), T ? T.tier : 0); // 강화한 스킬은 숫자 색이 바뀜
  burst(e.x, e.y - e.h / 2, e.col, crit ? 7 : 3);
  if (crit) sfx('crit'); else sfx('hit');
  if (e.hp <= 0) killEnemy(e);
  if (T) trHit(e, dmg, T);
  const kT = trSet(null); jobOnHit(e, dmg, o, T); trSet(kT); // 직업 전용 시스템 (버그 스택·결재 도장·응원 콤보·손맛)
  return dmg;
}

export function hurtPlayer(raw, src) {
  const P = G.P; if ((P.inv > 0 && !(src && src.force)) || G.state !== 'play' || G.ult) return;
  if (G.st.dodge && !(src && src.force) && Math.random() < G.st.dodge) { P.inv = 0.4; addText(P.x, P.y - 24, tt('play/player.10'), 'mana'); return; } // 산책 간식 「솜사탕」
  // 12/14 사용자 「3번 던전부터 보스는 고정 피해 말고 퍼센트 피해로」: 보스(src.pct)는 최대 HP × pct × (피해 배수 = raw / 보스 공격) — 방어력 무시
  let dmg = src && src.pct && src.atk ? G.st.hp * src.pct * (raw / src.atk) : raw * 60 / (60 + G.st.def); if (src && src.pmin && src.atk) dmg = Math.max(dmg, G.st.hp * src.pmin * (raw / src.atk)); dmg = Math.max(1, Math.round(dmg * rand(0.9, 1.1)));
  if (src && src.hpFrac) dmg = Math.max(1, Math.round(G.st.hp * src.hpFrac)); // 12/21 보스 던전 필살기(play/dbult.js): 최대 HP × 비율 그대로 (50%·99%)
  if (src && (src.pct || src.hpFrac) && G.st.bossCut) dmg = Math.max(1, Math.round(dmg * G.st.bossCut)); // 새신부: 보스 퍼센트·필살기 피해 -25% (HP·방어로 못 막는 피해라서)
  if (G.st.taken) dmg = Math.max(1, Math.round(dmg * G.st.taken)); // 산책 간식 (떡꼬치·고구마)
  { const c = trCut(); if (c < 1) dmg = Math.max(1, Math.round(dmg * c)); } // 스킬 강화 「든든하게」
  dmg = boriAbsorb(jobAbsorb(dmg)); if (dmg <= 0) { P.inv = 0.4; return; } // 새신부 서약 보호막
  P.hp -= dmg; P.inv = 0.5; P.flash = 0.15;
  addText(P.x, P.y - 24, dmg, 'hurt'); G.shake = Math.max(G.shake, 3); sfx('hurt');
  if (src && !src.noKb) { const a = Math.atan2(P.y - src.y, P.x - src.x); P.kbx += Math.cos(a) * 70; P.kby += Math.sin(a) * 70; }
  if (Math.random() < 0.15) bubble(P, choice([tt('play/player.2'), tt('play/player.3'), tt('play/player.4'), tt('play/player.5'), tt('play/player.6')]), 1);
  if (P.hp <= 0) { P.hp = 0; playerDie(); }
}

on('bubble', bubble); // core 이벤트
on('text', addText); // core 이벤트 (글자 효과)
