import type { WeaponDef } from '../types';

export const WEAPONS: Record<string, WeaponDef> = {
  golden_rod: {
    id: 'golden_rod',
    name: { ko: '황금 낚싯대', en: 'Golden Fishing Rod' },
    desc: {
      ko: '찌를 던져 적을 살짝 끌어당기며 물보라 범위 피해',
      en: 'Casts a hook bobber that tugs foes and splashes AoE damage',
    },
    tags: ['sea', 'bori'],
    pattern: 'hook',
    baseDamage: 16,
    cooldownMs: 760,
    range: 175,
    projectileSpeed: 290,
    pierce: 1,
    color: 0x38bdf8,
    basePrice: 18,
  },
  cheer_sticks: {
    id: 'cheer_sticks',
    name: { ko: '응원봉 메가폰', en: 'Cheer Megaphone' },
    desc: {
      ko: '부채꼴 3발 음파를 빠르게 발사',
      en: 'Fires a rapid 3-way fan of sonic cheer notes',
    },
    tags: ['cheer', 'dash'],
    pattern: 'wave_fan',
    baseDamage: 9,
    cooldownMs: 560,
    range: 155,
    projectileSpeed: 270,
    pierce: 1,
    color: 0xf472b6,
    basePrice: 18,
  },
  cast_orb: {
    id: 'cast_orb',
    name: { ko: '물방울 투망', en: 'Bubble Cast Net' },
    desc: {
      ko: '착탄 시 터져 적을 둔화시키는 큰 물방울 구체 발사',
      en: 'Lobs a bubbling orb that bursts and slows nearby enemies',
    },
    tags: ['sea', 'snack'],
    pattern: 'net_orb',
    baseDamage: 20,
    cooldownMs: 1120,
    range: 185,
    projectileSpeed: 200,
    pierce: 1,
    color: 0x0ea5e9,
    basePrice: 22,
  },
  megaphone_beam: {
    id: 'megaphone_beam',
    name: { ko: '확성기 빔', en: 'Sonic Horn' },
    desc: {
      ko: '직선 적을 여러 명 꿰뚫는 강력한 관통 음파탄',
      en: 'Fires a piercing high-velocity sound wave through a line',
    },
    tags: ['cheer', 'bori'],
    pattern: 'megaphone_beam',
    baseDamage: 22,
    cooldownMs: 980,
    range: 210,
    projectileSpeed: 360,
    pierce: 4,
    color: 0xfb7185,
    basePrice: 24,
  },
  treat_toss: {
    id: 'treat_toss',
    name: { ko: '수제 간식 포격', en: 'Treat Launcher' },
    desc: {
      ko: '간식 폭탄을 투척해 폭발! 보리가 근처에 있으면 피해 +45%',
      en: 'Tosses exploding dog treats! +45% DMG if Bori is nearby',
    },
    tags: ['snack', 'bori'],
    pattern: 'treat_toss',
    baseDamage: 18,
    cooldownMs: 920,
    range: 165,
    projectileSpeed: 215,
    pierce: 1,
    color: 0xfbbf24,
    basePrice: 20,
  },
  boom_baton: {
    id: 'boom_baton',
    name: { ko: '부메랑 막대봉', en: 'Boomerang Baton' },
    desc: {
      ko: '돌아오는 부메랑! 왕복 관통 타격',
      en: 'Spinning baton that pierces out and returns to you',
    },
    tags: ['cheer', 'dash'],
    pattern: 'boom_baton',
    baseDamage: 15,
    cooldownMs: 880,
    range: 170,
    projectileSpeed: 255,
    pierce: 99,
    color: 0x34d399,
    basePrice: 22,
  },
  anchor_slam: {
    id: 'anchor_slam',
    name: { ko: '미니 닻 해머', en: 'Pocket Anchor' },
    desc: {
      ko: '가장 가까운 적 위치에 묵직한 닻을 떨어뜨려 광역 넉백',
      en: 'Drops a heavy anchor on the nearest enemy for AoE knockback',
    },
    tags: ['sea', 'dash'],
    pattern: 'anchor_slam',
    baseDamage: 28,
    cooldownMs: 1320,
    range: 145,
    projectileSpeed: 0,
    pierce: 99,
    color: 0x60a5fa,
    basePrice: 25,
  },
  star_orbit: {
    id: 'star_orbit',
    name: { ko: '보리 별빛 방울', en: 'Bori Star Bell' },
    desc: {
      ko: '보리 주변에서 빛나는 별빛 파동을 주기적으로 방출',
      en: 'Emits radiant star bursts directly around Bori',
    },
    tags: ['bori', 'snack'],
    pattern: 'star_orbit',
    baseDamage: 17,
    cooldownMs: 840,
    range: 190,
    projectileSpeed: 0,
    pierce: 99,
    color: 0xfacc15,
    basePrice: 24,
  },
};

export const WEAPON_LIST: WeaponDef[] = Object.values(WEAPONS);

export function weaponTierDamageMult(tier: number): number {
  return [1, 1.55, 2.3, 3.4][Math.max(0, Math.min(3, tier - 1))];
}

export function weaponTierCooldownMult(tier: number): number {
  return [1, 0.92, 0.84, 0.74][Math.max(0, Math.min(3, tier - 1))];
}

export function weaponTierPrice(def: WeaponDef, tier: number): number {
  return Math.round(def.basePrice * [1, 1.85, 3.1, 4.8][Math.max(0, Math.min(3, tier - 1))]);
}
