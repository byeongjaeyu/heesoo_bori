import { JOBS } from '../data/jobs';
import { RELICS, RELIC_LIST } from '../data/relics';
import { WEAPONS, WEAPON_LIST, weaponTierPrice } from '../data/weapons';
import type {
  BoriBranchId,
  ComputedStats,
  JobId,
  ShopCard,
  SynergyState,
  SynergyTag,
  WeaponInstance,
} from '../types';

const ALL_TAGS: SynergyTag[] = ['sea', 'cheer', 'snack', 'dash', 'bori'];

export function computeSynergies(weapons: WeaponInstance[], relicIds: string[]): SynergyState[] {
  const counts: Record<SynergyTag, number> = { sea: 0, cheer: 0, snack: 0, dash: 0, bori: 0 };

  for (const w of weapons) {
    const def = WEAPONS[w.defId];
    if (!def) continue;
    for (const tag of def.tags) counts[tag] += 1;
  }
  for (const rid of relicIds) {
    const def = RELICS[rid];
    if (!def) continue;
    for (const tag of def.tags) counts[tag] += 1;
  }

  return ALL_TAGS.map((tag) => {
    const count = counts[tag];
    const tier: 0 | 1 | 2 = count >= 4 ? 2 : count >= 2 ? 1 : 0;
    return { tag, count, tier };
  });
}

export function getSynergyTier(synergies: SynergyState[], tag: SynergyTag): 0 | 1 | 2 {
  return synergies.find((s) => s.tag === tag)?.tier ?? 0;
}

export function computeStats(
  jobId: JobId,
  level: number,
  weapons: WeaponInstance[],
  relicIds: string[],
  boriLevels: Record<BoriBranchId, number>,
): { stats: ComputedStats; synergies: SynergyState[] } {
  const job = JOBS[jobId];
  const synergies = computeSynergies(weapons, relicIds);

  let maxHp = job.baseStats.maxHp + (level - 1) * 6;
  let dmgPct = 0;
  let atkSpdPct = 0;
  let moveSpdPct = 0;
  let crit = job.baseStats.critChance + (level - 1) * 0.008;
  let pickupPct = 0;
  let armor = 0;
  let boriDmgPct = (level - 1) * 0.06;
  let boriCdPct = 0;
  let dashCdPct = 0;
  let goldPct = 0;
  let regenPerWave = 6;

  for (const rid of relicIds) {
    const r = RELICS[rid];
    if (!r) continue;
    const m = r.mods;
    if (m.maxHp) maxHp += m.maxHp;
    if (m.damagePct) dmgPct += m.damagePct;
    if (m.attackSpeedPct) atkSpdPct += m.attackSpeedPct;
    if (m.moveSpeedPct) moveSpdPct += m.moveSpeedPct;
    if (m.critChance) crit += m.critChance;
    if (m.pickupRangePct) pickupPct += m.pickupRangePct;
    if (m.armor) armor += m.armor;
    if (m.boriDamagePct) boriDmgPct += m.boriDamagePct;
    if (m.boriCooldownPct) boriCdPct += m.boriCooldownPct;
    if (m.dashCooldownPct) dashCdPct += m.dashCooldownPct;
    if (m.goldBonusPct) goldPct += m.goldBonusPct;
    if (m.regenPerWave) regenPerWave += m.regenPerWave;
  }

  // Apply Synergy bonuses
  if (getSynergyTier(synergies, 'cheer') >= 1) atkSpdPct += 0.18;
  if (getSynergyTier(synergies, 'snack') >= 1) maxHp += 20;
  if (getSynergyTier(synergies, 'dash') >= 1) {
    moveSpdPct += 0.15;
    dashCdPct += 0.25;
  }
  if (getSynergyTier(synergies, 'bori') >= 1) {
    boriDmgPct += 0.4;
    boriCdPct += 0.2;
  }

  // Bori passive branch bonuses
  if (boriLevels.treasure >= 1) {
    pickupPct += 0.85;
    goldPct += 0.25;
  }
  if (boriLevels.hunter >= 1) {
    boriDmgPct += 0.65;
  }

  const stats: ComputedStats = {
    maxHp: Math.round(maxHp),
    speed: Math.round(job.baseStats.speed * (1 + moveSpdPct)),
    damageMult: Number((job.baseStats.damageMult * (1 + dmgPct)).toFixed(3)),
    attackSpeed: Number((job.baseStats.attackSpeed * (1 + atkSpdPct)).toFixed(3)),
    critChance: Math.min(0.85, Number(crit.toFixed(3))),
    pickupRange: Math.round(job.baseStats.pickupRange * (1 + pickupPct)),
    armor,
    boriDamageMult: Number((1 + boriDmgPct).toFixed(3)),
    boriCmdCooldownMs: Math.max(2200, Math.round(5200 * Math.max(0.4, 1 - boriCdPct))),
    dashCooldownMs: Math.max(650, Math.round(1850 * Math.max(0.38, 1 - dashCdPct))),
    goldMult: Number((1 + goldPct).toFixed(3)),
    regenPerWave,
  };

  return { stats, synergies };
}

let cardSeq = 1;

export function rollShopCards(
  wave: number,
  ownedWeapons: WeaponInstance[],
  existingCards: ShopCard[],
  preserveLocked: boolean,
): ShopCard[] {
  const locked = preserveLocked ? existingCards.filter((c) => c.locked && !c.purchased) : [];
  const result: ShopCard[] = [...locked];

  while (result.length < 4) {
    const wantWeapon = result.length < 2 ? Math.random() < 0.65 : Math.random() < 0.4;
    if (wantWeapon) {
      // Bias slightly toward owned weapons so merges happen frequently and feel awesome!
      let def = WEAPON_LIST[Math.floor(Math.random() * WEAPON_LIST.length)];
      if (ownedWeapons.length > 0 && Math.random() < 0.42) {
        const owned = ownedWeapons[Math.floor(Math.random() * ownedWeapons.length)];
        if (owned.tier < 4 && WEAPONS[owned.defId]) def = WEAPONS[owned.defId];
      }
      const tier = wave >= 7 && Math.random() < 0.35 ? 2 : wave >= 4 && Math.random() < 0.2 ? 2 : 1;
      result.push({
        id: `card_${cardSeq++}`,
        kind: 'weapon',
        defId: def.id,
        tier,
        price: weaponTierPrice(def, tier),
        locked: false,
        purchased: false,
      });
    } else {
      const pool = RELIC_LIST.filter((r) => (wave <= 2 ? r.rarity <= 2 : true));
      const relic = pool[Math.floor(Math.random() * pool.length)];
      result.push({
        id: `card_${cardSeq++}`,
        kind: 'relic',
        defId: relic.id,
        tier: relic.rarity,
        price: relic.price,
        locked: false,
        purchased: false,
      });
    }
  }
  return result;
}
