// ===================== 필드: 보리 (공동 주인공 AI · 스타일 · 「보리 주세요!!」 합동기) =====================
// 보리 스킬 「언니줘!」: HP·MP가 기준 아래로 떨어지면 보리가 음식을 물어다 먹여줌 (최고급 음식 제외)
// 「보리 주세요!!」: 희수·보리 전투로 교감 게이지 100% 충전 → 매혹·기절 + 곰돌이컷 폭풍 우다다 + 직업별 합동 시너지!

import { choice, clamp, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { FOODS, PREMIUM } from '../core/data.js';
import { G } from '../core/state.js';
import { saveGame, sk } from '../core/save.js';
import { calcStats } from '../core/items.js';
import { jobOf } from '../core/job.js';
import { boriAddXp, boriStyleOf } from '../core/bori-core.js';
import { addText, bubble, burst, collide, dealDamage, isOnPhone, moveToward, word } from './player.js';
import { jobAddGold, jobBugStack, jobShieldFill, jobTasteAdd } from './jobskill.js';
import { eatFood, pickQuickFood, POT_EMERG, potBest, potHp } from './food.js';
import { toast } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';

export const boriFeeds = () => !!(sk('feed') && G.bori && !G.bori.hidden && G.pd.boriJoined);
const FEED_TH = [[0, 0], [0.4, 0.3], [0.5, 0.4], [0.6, 0.5]];
export function autoFeed(dt) {
  const lv = sk('feed'), P = G.P, B = G.bori, st = G.st; if (!boriFeeds() || !P || G.ult) return;
  G.feedCd = (G.feedCd || 0) - dt; if (G.feedCd > 0 || P.eatCd > 0) return;
  const supBonus = boriStyleOf(G.pd) === 'sup' ? 0.08 : 0;
  const [th0, tm] = FEED_TH[lv], th = Math.max(th0 + supBonus, potHp() / 100);
  for (const k of ['hp', 'mp']) {
    const cur = k === 'hp' ? P.hp / st.hp : P.mp / st.mp; if (cur >= (k === 'hp' ? th : tm + supBonus)) continue;
    const emerg = k === 'hp' && cur < POT_EMERG;
    const id = pickQuickFood(k, k === 'hp' ? st.hp - P.hp : st.mp - P.mp, emerg); if (!id || (PREMIUM.includes(id) && !emerg && !potBest())) continue;
    G.fx.push({ k: 'eat', icon: FOODS[id].icon, x: (B.x + P.x) / 2, y: (B.y + P.y) / 2 - 10, t: 0, dur: 0.5 });
    eatFood(id); G.feedCd = 1.2; bubble(B, choice([tt('play/bori.1'), tt('play/bori.2'), tt('play/bori.3')]), 1.2); return;
  }
}

/** 보리 교감 게이지 충전 (0~100) */
export function boriChargeBond(amt) {
  const B = G.bori; if (!B || B.hidden || G.plaza || G.pvp || !G.pd || !G.pd.boriJoined) return;
  const prev = B.bond || 0;
  B.bond = Math.min(100, prev + amt * ((G.st && G.st.bondMul) || 1));
  if (prev < 100 && B.bond >= 100) {
    B.jump = 0.5; sfx('ding');
    word(B.x, B.y - 24, tt('play/bori.10'), '#ff7ab8', 1.45);
    bubble(B, tt('play/bori.11'), 1.6);
  }
}

export const boriBondReady = () => !!(G.bori && !G.bori.hidden && !G.plaza && !G.pvp && G.pd && G.pd.boriJoined && (G.bori.bond || 0) >= 100);

/** 「보리 주세요!!」 합동기 발동 (교감 게이지 100% 소모 + 직업별 희수×보리 합동 시너지) */
export function tryBoriUlt() {
  const B = G.bori, P = G.P, pd = G.pd;
  if (!B || B.hidden || !P || !pd || !pd.boriJoined) return false;
  if (G.plaza || G.pvp) return false;
  if ((B.bond || 0) < 100) { toast(tt('play/bori.12', { pct: Math.floor(B.bond || 0) }), 'sub'); sfx('warn'); return false; }
  B.bond = 0; B.pleaseT = 1.6; B.jump = 0.7;
  sfx('bark'); sfx('ult'); G.shake = Math.max(G.shake, 6); G.flash = 0.14;
  word(B.x, B.y - 28, tt('play/bori.13'), '#ff7ab8', 2.0);
  bubble(B, tt('play/bori.14'), 2.0);
  G.fx.push({ k: 'ring', x: B.x, y: B.y - 5, r: 80, col: '#ff7ab8', t: 0, dur: 0.55 });
  G.fx.push({ k: 'ring', x: B.x, y: B.y - 5, r: 54, col: '#ffd84a', t: 0, dur: 0.45 });
  for (let i = 0; i < 16; i++) G.parts.push({ x: B.x + rand(-18, 18), y: B.y - rand(4, 18), vx: rand(-45, 45), vy: rand(-70, -25), life: 0.9, max: 0.9, col: i % 2 ? '#ff7ab8' : '#ffd84a', sz: 2, grav: 50, heart: true });

  const j = jobOf(pd);
  const giantMul = (B.giantT > 0 ? 1.5 : 1) * (j === 'cheer' ? 1.35 : 1);
  const baseDmg = G.st.atk * 4.5 * G.st.boriMul * giantMul;
  const targets = G.enemies.filter(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - P.x, e.y - P.y) < 165);
  targets.sort((a, b) => Math.hypot(a.x - B.x, a.y - B.y) - Math.hypot(b.x - B.x, b.y - B.y));
  const pts = targets.slice(0, 8).map(e => ({ x: e.x + rand(-4, 4), y: e.y + rand(-3, 3) }));
  pts.push({ x: P.x + 12, y: P.y + 3 });
  B.zoom = { t: 0, i: 0, pts, hit: new Set(), lv: 5, ult: true, dmg: baseDmg };

  for (const e of targets) {
    const bossBonus = (j === 'fish' && (e.boss || e.elite)) ? 1.5 : 1;
    dealDamage(e, baseDmg * 0.55 * bossBonus, { stun: 1.5, confuse: 2.5, bori: 1, critAdd: j === 'fish' ? 0.5 : 0.2, kb: 60, ang: Math.atan2(e.y - B.y, e.x - B.x) });
    if (j === 'dev') jobBugStack(e, 3, true);
    else if (j === 'career') jobAddGold(e, e.boss ? 0.15 : 0.6);
  }
  B.bond = 0;

  // 직업별 합동 시너지 효과
  if (j === 'dev') {
    bubble(B, tt('play/bori.15'), 1.8);
  } else if (j === 'career') {
    P.buffs.boriRush = { name: tt('play/bori.16'), t: 6, rate: 0.3, spd: 0.15, crit: 0.1 }; calcStats();
    bubble(B, tt('play/bori.17'), 1.8);
  } else if (j === 'cheer') {
    B.giantT = 10; B.barkCd = 0; B.zoomCd = 0;
    word(B.x, B.y - 40, tt('play/bori.18'), '#ffd84a', 1.8);
    bubble(B, tt('play/bori.19'), 1.8);
  } else if (j === 'bride') {
    const h = Math.max(1, Math.round(G.st.hp * 0.2)); P.hp = Math.min(G.st.hp, P.hp + h);
    addText(P.x, P.y - 32, '+' + h, 'heal'); jobShieldFill(1);
    bubble(B, tt('play/bori.20'), 1.8);
  } else if (j === 'fish') {
    jobTasteAdd(60);
    bubble(B, tt('play/bori.21'), 1.8);
  } else {
    const h = Math.max(1, Math.round(G.st.hp * 0.15)); P.hp = Math.min(G.st.hp, P.hp + h);
    addText(P.x, P.y - 32, '+' + h, 'heal');
  }

  const ups = boriAddXp(pd, 12);
  if (ups > 0) { calcStats(); saveGame(); toast(tt('play/bori.22', { lv: pd.bori.lv }), 'lvl'); }
  return true;
}

export function updateBori(dt) {
  const B = G.bori; if (!B || B.hidden) return; const P = G.P;
  const sy = boriStyleOf(G.pd);
  const giantMul = (B.giantT || 0) > 0 ? 2 : 1;
  B.t += dt; B.biteCd -= dt; B.barkCd -= dt; B.zoomCd -= dt;
  if (B.jump > 0) B.jump -= dt;
  if (B.giantT > 0) B.giantT = Math.max(0, B.giantT - dt);
  if (B.pleaseT > 0) B.pleaseT = Math.max(0, B.pleaseT - dt);

  // 보리 힐링 테라피 스타일: 6초마다 HP 3% · MP 4% 회복 파동
  if (sy === 'sup' && !G.plaza && !G.pvp) {
    B.healT = (B.healT == null ? 6 : B.healT) - dt;
    if (B.healT <= 0) {
      B.healT = 6;
      if (P.hp < G.st.hp || P.mp < G.st.mp) {
        const hh = Math.max(1, Math.round(G.st.hp * 0.03)), mm = Math.max(1, Math.round(G.st.mp * 0.04));
        P.hp = Math.min(G.st.hp, P.hp + hh); P.mp = Math.min(G.st.mp, P.mp + mm);
        addText(P.x, P.y - 28, '+' + hh, 'heal');
        G.fx.push({ k: 'ring', x: B.x, y: B.y - 4, r: 30, col: '#7cf07c', t: 0, dur: 0.4 });
      }
    }
  }

  if (B.zoom) {
    const z = B.zoom; z.t += dt; const pt = z.pts[z.i];
    if (pt) { moveToward(B, pt.x, pt.y, z.ult ? 285 : 230, dt); if (Math.hypot(pt.x - B.x, pt.y - B.y) < 5) z.i++; } else z.i = 999;
    for (const e of G.enemies) {
      if (e.dead || z.hit.has(e.id)) continue;
      if (Math.hypot(e.x - B.x, e.y - B.y) < e.r + (z.ult ? 12 : 7)) {
        z.hit.add(e.id);
        const dmg = z.ult ? z.dmg : G.st.atk * (1.2 + 0.4 * z.lv) * G.st.boriMul * giantMul;
        dealDamage(e, dmg, { kb: 80, ang: Math.atan2(e.y - B.y, e.x - B.x), bori: 1, critAdd: sy === 'dps' ? 0.2 : 0 });
      }
    }
    if (Math.random() < dt * 30) G.parts.push({ x: B.x, y: B.y, vx: rand(-15, 15), vy: rand(-10, 0), life: 0.35, max: 0.35, col: z.ult ? '#ff7ab8' : '#e8dcc8', sz: 2, grav: 0 });
    B.run = true; if (z.i >= z.pts.length || z.t > 2.2) B.zoom = null;
    collide(B, 3); return;
  }
  const bl = sk('bark');
  if (bl && B.barkCd <= 0) {
    const r = (45 + 5 * bl) * (sy === 'cc' ? 1.3 : 1);
    const ns = G.enemies.filter(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - B.x, e.y - B.y) < r + e.r);
    if (ns.length) {
      B.barkCd = 9 - 0.6 * (bl - 1); sfx('bark'); bubble(B, tt('play/bori.4'), 1);
      G.fx.push({ k: 'ring', x: B.x, y: B.y - 5, r, col: sy === 'cc' ? '#9a7aff' : '#ffd84a', t: 0, dur: 0.45 });
      for (const e of ns) dealDamage(e, G.st.atk * (0.6 + 0.2 * bl) * G.st.boriMul * giantMul, { fear: 1.6 + (sy === 'cc' ? 0.8 : 0), stun: sy === 'cc' ? 0.8 : 0, kb: 90, ang: Math.atan2(e.y - B.y, e.x - B.x), bori: 1 });
    }
  }
  const zl = sk('zoomies');
  if (zl && B.zoomCd <= 0) {
    const ns = G.enemies.filter(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - P.x, e.y - P.y) < 95);
    if (ns.length >= 2) {
      B.zoomCd = sy === 'dps' ? 9 : 12;
      ns.sort((a, b) => Math.hypot(a.x - B.x, a.y - B.y) - Math.hypot(b.x - B.x, b.y - B.y));
      const pts = ns.slice(0, 6).map(e => ({ x: e.x + rand(-4, 4), y: e.y + rand(-3, 3) })); pts.push({ x: P.x + 10, y: P.y + 3 });
      B.zoom = { t: 0, i: 0, pts, hit: new Set(), lv: zl }; bubble(B, tt('play/bori.5'), 1.2);
    }
  }
  let tgt = null;
  if (B.target && !B.target.dead && Math.hypot(B.target.x - P.x, B.target.y - P.y) < 115) tgt = B.target;
  else { tgt = null; let bd = 75; for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; if (Math.hypot(e.x - P.x, e.y - P.y) > 105) continue; const d = Math.hypot(e.x - B.x, e.y - B.y); if (d < bd) { bd = d; tgt = e; } } B.target = tgt; }
  if (tgt) {
    const d = Math.hypot(tgt.x - B.x, tgt.y - B.y);
    if (d > tgt.r + 6) { moveToward(B, tgt.x, tgt.y, 100, dt); B.run = true; }
    else {
      B.run = false; B.face = tgt.x > B.x ? 1 : -1;
      if (B.biteCd <= 0) {
        B.biteCd = sy === 'dps' ? 0.62 : 0.75;
        dealDamage(tgt, G.st.atk * (0.4 + 0.15 * sk('bite')) * G.st.boriMul * giantMul, { kb: 30, ang: Math.atan2(tgt.y - B.y, tgt.x - B.x), bori: 1, critAdd: sy === 'dps' ? 0.25 : 0 });
        G.fx.push({ k: 'bite', x: tgt.x, y: tgt.y - tgt.h * 0.5, t: 0, dur: 0.3 });
        if (Math.random() < 0.15) bubble(B, choice([tt('play/bori.6'), tt('play/bori.7'), tt('play/bori.8')]), 0.8);
      }
    }
  } else {
    const side = B.x < P.x ? -1 : 1; const tx = P.x + side * 13, ty = P.y + 3; const d = Math.hypot(tx - B.x, ty - B.y);
    if (d > 5) { moveToward(B, tx, ty, Math.max(G.st.moveSpd * 1.2, d > 60 ? 160 : 75), dt); B.run = d > 7; } else B.run = false;
    if (!B.run && isOnPhone()) B.face = P.x > B.x ? 1 : -1;
  }
  if (Math.hypot(P.x - B.x, P.y - B.y) > 220) { B.x = P.x - 12; B.y = P.y + 3; }
  B.x = clamp(B.x, 20, G.world.W - 20); B.y = clamp(B.y, G.world.top || 34, G.world.H - 14);
}
